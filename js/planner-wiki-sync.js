/* Live Wiki -> Planner Auto-Sync Engine.
 * Scans window.WIKI_DOCS on startup so any newly added/updated CodeWiki unit,
 * practice procedure, or flow+code guide automatically flows into Planner recipes,
 * natural-language search, stage ordering, and Part 1 deep links.
 */
(() => {
  'use strict';

  const SKIP_DOC_IDS = new Set([
    'welcome-abap', 'welcome-ui5', 'education-schedule', 'abap-textbook',
    'abap-error-guide', 'sap-gui-programs', 'sap-tcode-reference', 'abap-shortcuts'
  ]);

  // Procedures already covered in depth by the curated core 43 recipes.
  // Instead of duplicating them, we enrich the matching core recipe with any missing Part 1 link.
  const CORE_OVERLAP_RULES = [
    ['screen-grid', /^(?:Screen 0100의 Control Area 준비|ALV Grid Control 최초 표시)$/i],
    ['report-start', /실행\s*가능\s*Report\s*Program\s*만드는\s*법/i],
    ['structure', /SE11에서\s*Structure\s*조회|Global\s*Structure를\s*선택했다면\s*SE11/i],
    ['view', /SE11에서\s*View\s*만드는\s*법/i],
    ['screen-start', /Screen\s*Program\s*\(Module\s*Pool.*생성\s*절차/i],
    ['screen-radio', /Radio\s*Button\s*Group\s*구성\s*체크포인트/i],
    ['screen-back', /AT\s*EXIT-COMMAND\s*설정/i],
    ['screen-tabs-local', /Local\s*Tabstrip\s*만드는\s*방법/i],
    ['screen-tabs-pai', /PAI\s*Tabstrip\s*만드는\s*방법/i]
  ];

  const SKIP_EXERCISE_RE = /(?:핵심\s*확인\s*포인트|필수\s*체크포인트|디버깅\s*점검\s*체크리스트)/;
  const NEW_SYNTAX_RE = /@\w|DATA\(/i;
  const STOP_TOKENS = new Set([
    '에서', '하는', '만드는', '만들기', '생성', '절차', '방법', '확인', '순서', '단계', '설정',
    '조회', '연결', '추가', '기본', '실행', '체크포인트', '포인트', '사용', '위한', '으로',
    '입력', '변경', '데이터', '반영', '하고', '확인하고', '연결하는', '전에',
    '있는', '없는', '경우', '관련', '정리', '가이드', 'exercise', 'lesson', 'unit'
  ]);

  function plain(raw) {
    return String(raw || '')
      .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, '$2')
      .replace(/\[\[([^\]]+)\]\]/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapeRegExp(text) {
    return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hashKey(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36).slice(0, 7);
  }

  function courseInfo(doc, categoryOrder) {
    const id = String(doc.id || '');
    const cat = String(doc.categoryId || '');
    const title = String(doc.title || '');
    const courseMatch = title.match(/^(BC\d{3}|FI|RAP|UI5)\b/i) || id.match(/^(bc\d{3})-/i);
    if (courseMatch) {
      const code = courseMatch[1].toUpperCase();
      const descriptions = {
        BC401: 'Class · Interface · Event · Exception',
        BC414: 'Database Updates · INSERT · UPDATE · MODIFY · DELETE',
        BC405: 'Selection Screen · ALV Grid · Events · FOR ALL ENTRIES · Program 호출',
        BC410: 'Screen · GUI Status · Subscreen · Tabstrip',
        BC430: 'ABAP Dictionary · SE11 · Table · View · Search Help',
        BC400: 'ABAP Workbench · CTS · Package · Function Module · Class'
      };
      return {
        code,
        label: code,
        note: descriptions[code] || `${code} 과정 위키 자동 연동 레시피`,
        order: categoryOrder.has(cat) ? categoryOrder.get(cat) : 50
      };
    }
    if (id === 'screen-program-structure') {
      return {
        code: 'BC410',
        label: 'BC410',
        note: 'Screen · GUI Status · Subscreen · Tabstrip · 고정 루틴',
        order: categoryOrder.has('abap-bc410') ? categoryOrder.get('abap-bc410') : 2
      };
    }
    if (cat === '학습 가이드' || id === 'abap-thinking-flow' || id === 'abap-sql-guide') {
      return {
        code: 'GUIDE',
        label: '실습 루틴 · 가이드',
        note: 'Screen 고정 루틴 · Report 사고 흐름 · 공통 작업',
        order: 90
      };
    }
    return {
      code: 'WIKI',
      label: cat || '위키 레시피',
      note: '코드위키 문서에서 자동 추출된 실행 절차',
      order: 95
    };
  }

  function cleanLabel(rawTitle) {
    return plain(rawTitle)
      .replace(/^Exercise\s+\d+\s+/i, '')
      .replace(/\s*\(\d+\s*단계\)\s*$/, '')
      .replace(/\s*\(Function Module보다 먼저 생성\)\s*$/, '')
      .replace(/\s*체크포인트\s*$/, '')
      .replace(/\s*만드는\s*법$/, ' 만들기')
      .replace(/\s*생성\s*방법$/, ' 생성')
      .trim();
  }

  function shortDocLabel(doc) {
    const title = plain(doc.title || doc.id);
    const split = title.split(/\s*·\s*/);
    return split.length > 1 ? split.slice(1).join(' · ') : title;
  }

  function inferPhaseAndStage(doc, section, rawTitle, stepsText) {
    const head = `${rawTitle} ${section.title || ''}`;
    const bag = `${head} ${doc.id} ${doc.title} ${stepsText}`;
    if (/\bSHDB\b/i.test(head)) {
      return { phase: 'prepare', stage: 0, groupPrefix: 'SHDB · Recording' };
    }
    if (/\b(?:SUBMIT|ABAP Memory|CALL TRANSACTION)\b/i.test(head)) {
      return { phase: 'query', stage: /ABAP Memory/i.test(head) ? 6 : 5, groupPrefix: 'Program 호출' };
    }
    if (/^bc414-/.test(doc.id) && /\b(?:INSERT|UPDATE|MODIFY|DELETE)\b/i.test(head)) {
      return { phase: 'calc', stage: 7, groupPrefix: 'DB 변경' };
    }
    if (/\b(?:cl_gui_alv_grid|cl_salv_table|alv|field\s*catalog|layout\s*variant)\b/i.test(head)) {
      return { phase: 'display', stage: 8, groupPrefix: 'ALV · 출력' };
    }
    if (/\b(?:call\s+function|pattern)\b/i.test(head) && /호출/.test(head)) {
      return { phase: 'query', stage: 5, groupPrefix: 'SE37 · Function 호출' };
    }
    if (/\b(?:se41|gui\s*status|gui\s*title|pf-status|set\s+titlebar)\b/i.test(head)) {
      return { phase: 'display', stage: 11, groupPrefix: 'GUI Status · Interface' };
    }
    if (/\b(?:subscreen|se51|layout\s*editor|ok_code|screen\s*type|module\s*pool|dynpro|pbo|pai|새\s*screen)\b/i.test(head)) {
      return { phase: 'display', stage: 10, groupPrefix: 'Screen · Layout' };
    }
    if (/\b(?:se11|se14|sm30|domain|data\s*element|table\s*type|transparent\s*table|foreign\s*key|text\s*table|append\s*structure|maintenance\s*view|table\s*maintenance|search\s*help|where-used|lock\s*object)\b/i.test(head)) {
      return { phase: 'prepare', stage: 1, groupPrefix: 'SE11 · ABAP Dictionary' };
    }
    if (/\b(?:se09|se80|se91|se93|se37|se24|se38|snro|change\s*request|package|message\s*class|text\s*element|function\s*group|function\s*module|global\s*class|local\s*class|transaction\s*code|parameter\s*transaction)\b/i.test(head)) {
      return { phase: 'prepare', stage: 0, groupPrefix: 'Program · 객체 준비' };
    }
    if (/\b(?:cl_gui_alv_grid|cl_salv_table|alv)\b/i.test(bag)) {
      return { phase: 'display', stage: 8, groupPrefix: 'ALV · 출력' };
    }
    if (/background|sm36|sm37|submit\b|export\s+to\s+memory/i.test(bag)) {
      return { phase: 'display', stage: 15, groupPrefix: '실행 · 연동' };
    }
    if (/select|join|for\s+all\s+entries|group\s*by|having|logical\s*database|get\s+late/i.test(head)) {
      return { phase: 'query', stage: 6, groupPrefix: '데이터 조회' };
    }
    if (/^bc410-/.test(doc.id) || doc.id === 'screen-program-structure') {
      return { phase: 'display', stage: 10, groupPrefix: 'Screen · Layout' };
    }
    if (/^bc430-/.test(doc.id)) {
      return { phase: 'prepare', stage: 1, groupPrefix: 'SE11 · ABAP Dictionary' };
    }
    return { phase: 'prepare', stage: 0, groupPrefix: '위키 절차' };
  }

  const sapTerms = [
    'Change Request', 'CTS', 'Package', 'Parameter Transaction', 'Transaction Code',
    'Text Element', 'Text Symbol', 'Selection Text', 'Message Class',
    'Function Group', 'Function Module', 'CALL FUNCTION', 'Pattern', 'Global Class', 'Local Class', 'Method',
    'Domain', 'Data Element', 'Table Type', 'Transparent Table', 'Foreign Key', 'Check Table',
    'Text Table', 'Where-Used List', 'Database Utility', 'Append Structure',
    'Maintenance View', 'Table Maintenance Generator', 'Search Help', 'Lock Object',
    'GUI Status', 'GUI Title', 'SET PF-STATUS', 'SET TITLEBAR', 'Subscreen', 'Tabstrip',
    'OK_CODE', 'PBO', 'PAI', 'Flow Logic', 'Layout Editor', 'Screen',
    'CL_GUI_ALV_GRID', 'CL_SALV_TABLE', 'ALV Grid', 'ALV', 'Field Catalog', 'Layout Variant',
    'Background Processing', 'Logical Database', 'INNER JOIN', 'GROUP BY', 'HAVING', 'SUBMIT'
  ];

  function extractKeywords(doc, section, rawTitle, stepsText) {
    const primary = `${rawTitle} ${section.title || ''}`;
    const secondary = `${stepsText} ${doc.title || ''}`;
    const found = [];
    const add = value => {
      const clean = String(value || '').trim();
      if (!clean) return;
      if (!found.some(v => v.toLowerCase() === clean.toLowerCase())) found.push(clean);
    };

    for (const source of [primary, secondary]) {
      const tcodes = source.match(/\b(?:SE\d{2}|SM\d{2}|ST\d{2}|SU\d{2})\b/gi) || [];
      tcodes.forEach(code => add(code.toUpperCase()));
      const lower = source.toLowerCase();
      for (const term of sapTerms) {
        if (lower.includes(term.toLowerCase())) add(term);
      }
      if (found.length >= 4) break;
    }

    if (!found.length) {
      const tokens = plain(rawTitle).split(/[\s·,/()]+/).filter(tok => tok.length >= 2);
      tokens.slice(0, 4).forEach(add);
    }
    return found.slice(0, 5);
  }

  function buildPattern(label, sectionTitle, keywords, docAliases) {
    const terms = new Set();
    const pushTerm = raw => {
      const normalized = plain(raw).toLowerCase().replace(/\s+/g, '');
      if (normalized.length < 2 || STOP_TOKENS.has(normalized)) return;
      if (/^\d+$/.test(normalized)) return;
      terms.add(normalized);
    };

    for (const kw of keywords) {
      pushTerm(kw);
    }
    const titleWords = plain(`${label} ${sectionTitle}`).split(/[\s·,/()\-]+/);
    for (const w of titleWords) {
      const clean = w.toLowerCase().replace(/[^a-z0-9가-힣_]/g, '');
      if (clean.length < 2 || STOP_TOKENS.has(clean)) continue;
      if (/^(?:bc\d{3}|se\d{2}|sm\d{2})$/.test(clean)) continue;
      if (clean.length >= 3 || /[a-z]/.test(clean)) terms.add(clean);
    }
    // Add compact Korean/English phrases from label without generic verbs.
    const compactLabel = plain(label)
      .replace(/(?:에서|으로|만들기|생성|절차|방법|확인|설정|추가|연동|루틴)/g, ' ')
      .split(/\s+/)
      .map(s => s.toLowerCase().replace(/[^a-z0-9가-힣_]/g, ''))
      .filter(s => s.length >= 2 && !STOP_TOKENS.has(s));
    for (const tok of compactLabel) terms.add(tok);

    // Avoid overly generic single tokens that would hijack unrelated queries.
    for (const noisy of ['se11', 'se80', 'se38', 'se51', 'screen', 'table', 'program', 'report', 'abap', 'sap', 'data', 'type', 'view', 'code', 'list', 'group', 'input', 'output', 'field', 'fields', 'method', 'class', 'value', 'values', 'button', 'screen0100', 'pbo', 'pai', 'top', 'flow', 'layout', 'ok_code', 't-code', 'tcode', 'select',
      'local', 'global', 'set', 'selection', 'parameter', 'where', 'key', 'function', 'module', 'dictionary', 'check']) {
      terms.delete(noisy);
    }

    // Add paired T-Code + main noun (e.g. se11domain, se91message, sm30유지보수, se14database).
    const tcode = keywords.find(k => /^(?:SE|SM|ST)\d{2}$/i.test(k));
    if (tcode) {
      const specificKw = keywords.find(k => !/^(?:SE|SM|ST)\d{2}$/i.test(k));
      if (specificKw) terms.add((tcode + specificKw).toLowerCase().replace(/\s+/g, ''));
      if (['SE09', 'SE14', 'SE24', 'SE37', 'SE91', 'SM30'].includes(tcode.toUpperCase())) {
        terms.add(tcode.toLowerCase());
      }
    }

    // Include safe specific aliases from the doc when very targeted.
    for (const alias of (docAliases || [])) {
      const a = plain(alias).toLowerCase().replace(/\s+/g, '');
      if (a.length >= 4 && !STOP_TOKENS.has(a) && plain(label).toLowerCase().replace(/\s+/g, '').includes(a.slice(0, 4))) {
        terms.add(a);
      }
    }

    if (!terms.size) {
      const fallback = plain(label).toLowerCase().replace(/\s+/g, '');
      if (fallback) terms.add(fallback);
    }

    const sorted = [...terms].sort((a, b) => b.length - a.length).slice(0, 14);
    return new RegExp(sorted.map(escapeRegExp).join('|'), 'i');
  }

  function pickClassicCode(doc, section, label, steps, courseCode) {
    const secCodes = (section.blocks || []).filter(b => b.type === 'code' && !NEW_SYNTAX_RE.test(String(b.code || '')));
    if (secCodes.length) {
      return String(secCodes[0].code).trim();
    }
    const header = `" [${courseCode}] ${label}`;
    const lines = steps.map((s, idx) => {
      const action = plain(typeof s === 'string' ? s : s.action || s.title || s.label || '')
        .replace(/@(\w)/g, '$1')
        .replace(/DATA\(/gi, 'DATA (');
      return `" ${idx + 1}. ${action}`;
    });
    return [header, ...lines].join('\n');
  }

  function readStep(step) {
    const action = plain(typeof step === 'string' ? step : step.action || step.title || step.label);
    const detail = plain(step.detail || step.desc || step.body);
    return {
      action, detail, where: plain(step.where), check: plain(step.check),
      code: typeof step.code === 'string' ? step.code.trim() : ''
    };
  }

  function buildCheckText({ action, detail }) {
    if (!action) return detail;
    if (!detail || detail.length > 90 || detail.toLowerCase().startsWith(action.toLowerCase().slice(0, 14))) {
      return action;
    }
    return `${action} — ${detail}`;
  }

  // The section's first code block can be a different exercise or an outline
  // made of comments. Only show an excerpt when both action and code match.
  function selectionHelp(title, code) {
    const part = re => code.match(re)?.[0].trim();
    const declaration = 'Report · REPORT 다음 선언부';
    if (/^Text Symbols/.test(title)) return {
      where: declaration,
      before: '아래 줄을 쓰고 text-001을 더블클릭해 Text Symbols를 여세요. 같은 목록의 빈 행에 C01도 추가하세요.',
      code: part(/SELECTION-SCREEN BEGIN OF BLOCK [^.]+\./i)
    };
    if (/^Multiple Selection/.test(title)) return { where: declaration, code: part(/DATA gv_carr[^.]+\.\s+SELECT-OPTIONS so_car [^.]+\./i) };
    if (/^INITIALIZATION/.test(title)) return {
      where: 'Report · 선언부 다음 INITIALIZATION',
      code: part(/INITIALIZATION\.[\s\S]*?(?=\nSTART-OF-SELECTION\.|$)/i)
    };
    if (/^(Exclude Ranges|다른 탭)/.test(title)) return { where: 'Report · Activate 후 F8 → Selection Screen' };
    if (/^BEGIN OF BLOCK/.test(title)) return {
      where: 'Report · BEGIN OF BLOCK b1 바로 아래',
      before: 'Back으로 돌아와 앞에서 쓴 첫 줄 아래에 이어 쓰세요.',
      code: part(/SELECTION-SCREEN BEGIN OF LINE\.[\s\S]*?SELECTION-SCREEN END OF BLOCK [^.]+\./i)
    };
    if (/^COMMENT/.test(title)) return { where: 'Report · BEGIN OF LINE과 END OF LINE 사이', code: part(/SELECTION-SCREEN COMMENT [^.]+\./i) };
    if (/^(구분할 입력칸|같은 줄에 놓을 입력칸)/.test(title)) return { where: declaration };
    if (/^구분선 넣기/.test(title)) return {
      where: 'Report · 나눌 두 입력칸의 선언 사이', code: part(/SELECTION-SCREEN ULINE\./i)
    };
    if (/^한 줄 배치 시작/.test(title)) return {
      where: 'Report · 첫 항목의 선언 바로 위', code: part(/SELECTION-SCREEN BEGIN OF LINE\./i)
    };
    if (/^한 줄 배치 끝/.test(title)) return {
      where: 'Report · 마지막 항목의 선언 바로 아래', code: part(/SELECTION-SCREEN END OF LINE\./i)
    };
    if (/^(구분선 위치|한 줄 배치) 확인/.test(title)) return { where: 'Report · Activate 후 F8 → Selection Screen' };
    if (/^입력 항목을 Subscreen/.test(title)) return {
      where: declaration, code: part(/SELECTION-SCREEN BEGIN OF SCREEN [\s\S]*?(?=SELECTION-SCREEN BEGIN OF TABBED BLOCK)/i)
    };
    if (/^TABBED BLOCK/.test(title)) return {
      where: 'Report · 마지막 END OF SCREEN 다음', code: part(/SELECTION-SCREEN BEGIN OF TABBED BLOCK [\s\S]*?SELECTION-SCREEN END OF BLOCK [^.]+\./i)
    };
    if (/^LOW와 HIGH에 각각 ON VALUE-REQUEST/.test(title)) {
      const fields = part(/TYPES: BEGIN OF ts_carr[\s\S]*?SELECT-OPTIONS so_carr [^.]+\./i);
      const events = part(/AT SELECTION-SCREEN ON VALUE-REQUEST FOR so_carr-low\.[\s\S]*?PERFORM show_carr USING 'SO_CARR-HIGH'\./i);
      return {
        where: 'Report · 선언부 → AT SELECTION-SCREEN ON VALUE-REQUEST',
        before: '먼저 REPORT 아래에 목록과 입력칸을 선언하고, 선언부 아래에 두 Event를 작성하세요.',
        code: fields && events && fields + '\n\n' + events
      };
    }
    if (/^목록에서 돌려줄 필드/.test(title)) return {
      where: 'Report · PERFORM show_carr → FORM show_carr',
      before: 'PERFORM 뒤의 show_carr를 더블클릭해 Subroutine을 만들거나 여세요. 아래 예시와 USING 이름을 맞추고 이미 생긴 FORM과 ENDFORM 사이를 채우세요.',
      code: part(/^FORM show_carr [\s\S]*?^ENDFORM\./im)
    };
    if (/^DYNPROFIELD/.test(title)) return {
      where: 'FORM show_carr → CALL FUNCTION → EXPORTING',
      before: 'DYNPROFIELD에 pv_field를 연결하고, 두 PERFORM에서 넘기는 필드명이 대문자인지 확인한 뒤 Activate하세요.',
      code: part(/dynprofield\s*=\s*pv_field/i)
    };
    if (/^제어할 입력칸에 MODIF ID/.test(title)) return { where: declaration, code: part(/PARAMETERS: pa_more [^.]+MODIF ID flt\./i) };
    if (/^Checkbox에 USER-COMMAND/.test(title)) return {
      where: 'Report · 기존 PARAMETERS의 PA_MORE 행',
      before: 'AS CHECKBOX 뒤에 USER-COMMAND more가 한 번만 있는지 확인하세요.'
    };
    if (/^AT SELECTION-SCREEN OUTPUT/.test(title)) return {
      where: 'Report · 선언부 다음 AT SELECTION-SCREEN OUTPUT',
      code: part(/AT SELECTION-SCREEN OUTPUT\.[\s\S]*?ENDLOOP\./i),
      check: 'Activate 후 F8로 실행해서 Checkbox를 선택할 때만 항공편 번호를 입력할 수 있는지 확인하세요.'
    };
    return {};
  }

  function screenHelp(title, code) {
    const o01 = '현재 Program의 O01 Include';
    const i01 = '현재 Program의 I01 Include';
    const flow = 'Screen 0100 → Flow Logic';
    if (/^Attributes/.test(title)) return { where: 'Program → Screens → 해당 Screen → Attributes' };
    if (/^Subscreen 생성/.test(title)) return {
      where: 'Program → Screens → Create → Attributes',
      instruction: 'Program의 Screens에서 0110을 만들고 Screen Type을 Subscreen으로 지정하세요. Element List의 OK 칸은 비워 두세요.'
    };
    if (/^Element List/.test(title)) return { where: 'Screen → Element List → OK' };
    if (/^Main Screen Layout/.test(title)) return { where: 'Screen 0100 → Layout → Subscreen Area' };
    if (/^Layout에서 필요한/.test(title)) return {
      where: 'Screen → Layout → F6 → Get from Dictionary',
      instruction: '화면에 표시할 값과 직접 입력받을 값을 구분하세요. Layout에서 F6을 눌러 Dictionary/Program Fields를 여세요.',
      check: '예를 들어 SDYN_CONN을 조회해 필요한 필드를 선택하고 Layout에 배치하세요.'
    };
    if (/^Layout으로 돌아와/.test(title)) return {
      where: 'Screen → Layout → F6 → Get from Program',
      before: 'TOP Include를 Activate한 뒤 방금 선언한 변수를 불러와 배치하세요.'
    };
    if (/^(TOP Include에 gv_dynnr|화면에 쓸 이름을 TOP)/.test(title)) return {
      where: '현재 Program의 TOP Include',
      before: 'Main Program에서 INCLUDE 뒤에 있는 TOP Include 이름을 더블클릭하세요.',
      code: title.includes('gv_dynnr') ? 'DATA gv_dynnr TYPE sy-dynnr.' : undefined
    };
    if (/^Main Screen Flow Logic/.test(title)) return {
      where: flow,
      code: 'PROCESS BEFORE OUTPUT.\n  MODULE fill_dynnr.\n  CALL SUBSCREEN sub_area INCLUDING sy-cprog gv_dynnr.\nPROCESS AFTER INPUT.\n  CALL SUBSCREEN sub_area.',
      check: "fill_dynnr을 더블클릭해 O01에 MODULE을 만드세요. 0110을 만들었다면 MODULE 안에 gv_dynnr = '0110'. 을 작성하세요."
    };
    if (/^Screen Flow Logic에서 Status/.test(title)) return { where: flow + ' → PROCESS BEFORE OUTPUT', code: 'MODULE status_0100.' };
    if (/^더블클릭으로 O01/.test(title)) return { where: flow + ' → ' + o01 };
    if (/^SET PF-STATUS/.test(title)) return {
      where: o01 + ' · MODULE status_0100 OUTPUT',
      code: "SET PF-STATUS 'STATUS_0100'.\nSET TITLEBAR 'TITLE_0100'."
    };
    if (/^더블클릭으로 GUI Status/.test(title)) return {
      where: o01 + ' → Menu Painter',
      instruction: 'STATUS_0100을 더블클릭해 GUI Status를 만들고 Activate하세요. Back으로 돌아와 TITLE_0100을 더블클릭해 GUI Title을 만든 뒤 All Titles에서 Activate하세요.',
      check: '뒤로 가기 버튼을 쓴다면 GUI Status에 Function Code BACK을 지정하고 Activate하세요.'
    };
    if (/^Flow Logic으로 돌아가 PAI/.test(title)) return {
      where: flow + ' → PROCESS AFTER INPUT',
      instruction: '이미 있는 줄은 주석을 풀고, 없으면 아래 줄을 쓰세요. user_command_0100을 더블클릭해 I01에 MODULE을 만들거나 여세요.',
      code: 'MODULE user_command_0100.'
    };
    if (/^I01 Include에 Function Code/.test(title)) return {
      where: i01 + ' · MODULE user_command_0100 INPUT',
      before: 'TOP Include의 OK_CODE 선언과 Screen 0100의 Element List → OK 연결을 먼저 확인하세요.',
      code: code.match(/^MODULE user_command_0100 INPUT\.\r?\n([\s\S]*?)\r?\nENDMODULE\./im)?.[1].replace(/^  /gm, ''),
      check: '최상위 Program에서 전체 Activate 후 실행하세요. BACK을 누르면 이전 화면으로 돌아가거나 Program이 종료되어야 합니다.'
    };
    if (/^O01 .*I01/.test(title)) return {
      title: 'GUI Status와 GUI Title을 연결하고 명령 처리하기',
      where: o01 + ' → ' + i01,
      instruction: 'O01에서 SET PF-STATUS와 SET TITLEBAR 뒤의 이름을 각각 더블클릭해 GUI Status와 GUI Title을 만드세요. Subscreen이면 이 작업을 건너뛰세요. I01에서 Function Code의 대소문자를 맞춰 CASE ok_code로 분기하고 CLEAR ok_code로 비우세요.'
    };
    if (/^Flow Logic/.test(title)) return {
      where: 'Screen → Flow Logic',
      instruction: '0100 예시입니다. 화면 번호에 맞춰 기존 PBO와 PAI에 MODULE 줄을 하나씩 넣으세요. status_0100을 더블클릭해 O01에, user_command_0100을 더블클릭해 I01에 생성하세요.',
      code: 'PROCESS BEFORE OUTPUT.\n  MODULE status_0100.\nPROCESS AFTER INPUT.\n  MODULE user_command_0100.'
    };
    if (/^(SE80 최상위|최상위 Program)/.test(title)) return {
      title: '최상위 Program에서 전체 Activate 후 실행하기', where: '최상위 Program → Activate',
      instruction: 'Program을 우클릭하고 Activate를 눌러 Include, Screen, GUI Status와 GUI Title을 함께 활성화하세요. 첫 화면을 실행할 Transaction이 없으면 Program 우클릭 → Create → Transaction에서 Dialog Transaction을 선택하고 Program 이름과 첫 Screen 번호를 연결하세요.'
    };
    return {};
  }

  // Keep the source practice (including T-Code search terms) intact. The
  // checklist starts from the object the learner already has open.
  function workbenchHelp(topic, action) {
    if (topic.docId === 'unit-02' && /Report Transaction/.test(topic.label)) {
      if (/^SE93/.test(action)) return {
        title: '실행할 Report에서 Transaction 만들기', where: 'Repository Browser → Program',
        instruction: '실행할 Report를 더블클릭해 REPORT 뒤의 이름을 확인하세요. 왼쪽의 해당 Program을 우클릭해 Create → Transaction을 누르고 과제에서 지정한 이름을 입력하세요.'
      };
      return { where: 'Transaction → Report Transaction' };
    }
    if (topic.docId === 'unit-02' && /Package 만들기/.test(topic.label)) {
      if (/^SE80/.test(action)) return {
        title: '실습 Package 이름 입력하기', where: 'Repository Browser → Package',
        instruction: '왼쪽 목록에서 Package를 선택하고 과제에서 지정한 Package 이름을 입력한 뒤 Enter를 누르세요.'
      };
      if (/^Change Request/.test(action)) return {
        where: 'Package → Save', instruction: 'Own Requests에서 실습용 Workbench Request를 선택하고 저장하세요.'
      };
      return { where: 'Repository Browser → Package' };
    }
    if (topic.docId === 'unit-04' && /Function Group 만들기/.test(topic.label)) {
      if (/^SE80/.test(action)) return {
        title: '실습 Package에서 Function Group 만들기', where: 'Repository Browser → Package',
        instruction: '실습 Package를 우클릭하고 Create → Function Group을 선택하세요. ZFG_FLIGHT_##처럼 본인 번호를 넣어 이름을 정하세요.'
      };
      return { where: 'Repository Browser → Function Group' };
    }
    if (topic.docId === 'unit-03' && /Text Element/.test(topic.label)) {
      if (/^SE38/.test(action)) return {
        title: '코드에서 Text Symbol 만들기', where: 'Report · 문구를 출력할 위치',
        instruction: '아래 줄을 쓰고 text-001을 더블클릭하세요. 생성할지 물으면 Yes를 누르세요. 이미 쓰는 번호라면 빈 번호를 골라 주세요.',
        code: 'WRITE / text-001.'
      };
      return { where: 'Program → Text Elements' };
    }
    if (topic.docId === 'unit-03' && /Message Class/.test(topic.label)) {
      if (/^SE91/.test(action)) return {
        title: 'REPORT 문에서 Message Class 만들기', where: 'Report · 맨 위 REPORT 문',
        instruction: '기존 Program 이름과 마침표 사이에 아래 구문을 넣으세요. <Message Class 이름>을 과제에 맞게 바꾸고 그 이름을 더블클릭한 뒤 Yes를 누르세요.',
        code: 'MESSAGE-ID <Message Class 이름>',
        check: 'MESSAGE-ID가 이미 있다면 기존 이름을 더블클릭하세요. 다른 사람의 Message Class는 수정하지 마세요.'
      };
      if (/^Short Text/.test(action)) return {
        where: 'Message Class → Attributes',
        instruction: 'Short Text를 쓰고 저장하세요. Package와 Change Request를 묻는 창이 뜨면 지정한 뒤 Messages 탭을 여세요.'
      };
      if (/^저장/.test(action)) return {
        title: '문구를 저장하고 Program으로 돌아가기', where: 'Message Class → Messages',
        instruction: 'Ctrl + S로 저장하고 Back으로 돌아오세요. 나중에 REPORT 뒤의 Message Class 이름을 더블클릭하면 이 창을 다시 열 수 있어요.'
      };
      return { where: 'Message Class → Messages' };
    }
    if (topic.docId === 'unit-04' && /Pattern 호출/.test(topic.label)) {
      if (/^Pattern/.test(action)) return { where: 'Report → 호출할 줄 → Pattern (Ctrl + F6)' };
      if (/^SE37 Interface/.test(action)) return {
        title: '호출문에서 Function Module 열기', where: 'Report · CALL FUNCTION',
        instruction: '작은따옴표 안의 Function Module 이름을 더블클릭하세요. Import, Export, Changing, Tables에서 방향과 Associated Type을 보고, 필요한 타입 이름도 더블클릭해 정의를 확인하세요.'
      };
      if (/^동작이/.test(action)) return {
        title: '필요하면 F8로 단독 테스트하기', where: 'Function Builder → Test/Execute (F8)',
        instruction: 'UNIT_CONVERSION_SIMPLE처럼 데이터를 바꾸지 않는 실습용 Function Module만 테스트하세요. 입력값을 넣고 실행한 뒤 결과와 Exceptions를 확인하고 Back으로 돌아오세요.'
      };
      if (/^선언부/.test(action)) return { where: 'Report · 선언부 → CALL FUNCTION' };
      if (/^호출 직후/.test(action)) return { where: 'Report · CALL FUNCTION 바로 다음' };
    }
    if (topic.docId === 'unit-04' && /SE37에서 Function Module/.test(topic.label)) {
      if (/^SE37 실행/.test(action)) return {
        title: 'Function Group에서 Function Module 만들기', where: 'Repository Browser → Function Group',
        instruction: '먼저 만든 Function Group을 우클릭해 Create → Function Module을 누르세요. Z_GET_FLIGHT_##처럼 본인 번호를 넣어 이름을 정하세요.'
      };
      if (/^F8 단독/.test(action)) return {
        title: '단독 테스트 후 Report에 호출문 넣기', where: 'Function Builder → Report',
        instruction: 'F8로 실습 결과를 확인하세요. Report에서 호출할 줄에 커서를 두고 Pattern(Ctrl + F6) → CALL FUNCTION으로 호출문을 넣으세요. 이름을 더블클릭해 Interface를 확인하고 Back으로 돌아와 변수를 연결하세요. EXCEPTIONS와 sy-subrc 처리 예시는 Report Program 사고 흐름에서 확인하세요.'
      };
      return { where: 'Function Builder' };
    }
    if (topic.docId === 'unit-04' && /Global Class/.test(topic.label)) {
      if (/^SE24/.test(action)) return {
        title: 'Package에서 Global Class 만들기', where: 'Repository Browser → Package',
        instruction: '실습 Package를 우클릭하고 Create → Class Library → Class를 선택하세요. ZCL_ 또는 YCL_로 시작하는 이름을 적으세요.'
      };
      if (/^Attributes/.test(action)) return {
        title: 'PUBLIC SECTION에 Method 선언하기', where: 'Class Builder → Source Code · CLASS … DEFINITION',
        instruction: '아래는 항공사 코드를 받는 공개 Static Method 예시예요. PUBLIC SECTION 아래에 선언하세요.',
        code: 'CLASS-METHODS show_carrier IMPORTING iv_carrid TYPE scarr-carrid.'
      };
      if (/^Parameters/.test(action)) return {
        title: 'Method 이름을 더블클릭해 구현하기', where: 'CLASS … DEFINITION → CLASS … IMPLEMENTATION',
        instruction: '선언한 show_carrier를 더블클릭하세요. 생성된 METHOD show_carrier와 ENDMETHOD 사이에 입력값을 출력하는 줄을 넣으세요.',
        code: 'WRITE / iv_carrid.'
      };
      return { where: 'Class Builder' };
    }
    if (topic.docId === 'bc430-02' && /Domain 조회/.test(topic.label)) {
      if (/^SE11 실행/.test(action)) return {
        title: 'Data Element에서 Domain 열기', where: 'Data Element → Data Type → Elementary Type',
        instruction: 'Domain 칸에 사용할 이름을 적고 더블클릭하세요. Data Element가 아직 없다면 ABAP Dictionary에서 Domain을 선택하세요.'
      };
      if (/^Domain 선택/.test(action)) return {
        title: '조회할지 새로 만들지 확인하기', where: 'ABAP Dictionary → Domain',
        instruction: '예를 들어 S_CARR_ID는 조회만 하세요. 새로 입력한 본인 Z/Y 이름이면 생성 확인 창에서 Yes를 선택하세요.'
      };
      return { where: 'ABAP Dictionary → Domain' };
    }
    if (topic.docId === 'bc430-02' && /Data Element 조회/.test(topic.label)) {
      if (/^SE11 실행/.test(action)) return {
        title: '사용할 필드에서 Data Element 열기', where: 'Table → Fields → Data Element',
        instruction: '작업 중인 Table의 Data Element 칸에 이름을 쓰고 더블클릭하세요. Table이 아직 없다면 Package 우클릭 → Create → Dictionary object → Data Element를 선택하세요.'
      };
      if (/^Data Type\(Data Element\)/.test(action)) return {
        title: 'Data Element 이름과 설명 확인하기', where: 'ABAP Dictionary → Data Element',
        instruction: 'S_CARR_ID 같은 표준 이름은 조회만 하세요. ZDE_CARRID_##처럼 본인 이름으로 만들면 생성 확인 후 Short Text를 입력하세요.'
      };
      if (/^Data Type 설정/.test(action)) return {
        where: 'Data Element → Data Type → Elementary Type',
        check: '새 Domain이 필요하면 Domain 칸에 새 이름을 쓰고 더블클릭해 생성하세요. Activate 후 Back으로 돌아오세요.'
      };
      return { where: 'ABAP Dictionary → Data Element' };
    }
    if (topic.docId === 'bc430-02' && /Table Type 조회/.test(topic.label)) {
      if (/^SE11/.test(action)) return {
        title: '선언부에서 Table Type 확인하기', where: 'Report · REPORT 아래 선언부',
        instruction: 'TYPE 뒤에 사용할 이름을 적고 더블클릭하세요. 이미 선언한 변수가 있다면 그 줄에서 확인하세요.',
        code: 'DATA gt_flights TYPE bc400_t_flights.'
      };
      if (/^Data Type/.test(action)) return {
        title: '기존 Table Type을 쓸지 확인하기', where: 'ABAP Dictionary → Table Type',
        instruction: '기존 타입을 쓰면 다음 단계에서 속성만 확인하세요. 새로 만들 때는 실습 Package 우클릭 → Create → Dictionary object에서 Table Type을 선택하고 본인 이름을 입력하세요.',
        check: '새로 만든다면 Activate 후 선언문의 bc400_t_flights를 새 이름으로 바꾸세요.'
      };
      return { where: 'ABAP Dictionary → Table Type' };
    }
    if (topic.course === 'BC430') {
      const dictionary = '실습 Package → Create → Dictionary object';
      if (/^SE11 실행 후 Database Table|^SE11에서 Text Table/.test(action)) return {
        title: '실습 Package에서 Database Table 만들기', where: dictionary,
        instruction: /Text Table/.test(action) ? '본체 Table 이름을 확인하세요. Database Table을 선택하고 본체 이름 뒤에 T를 붙인 실습용 이름을 입력하세요.'
          : 'Database Table을 선택하고 ZCARRIER_##의 ##를 본인 번호로 바꾸어 입력하세요. 이미 있다면 Package에서 그 이름을 더블클릭하세요.'
      };
      if (/^Change Table|^SE11에서 Standard Table/.test(action)) return {
        title: 'Program에서 사용할 Table 열기', where: 'Report · 선언부 또는 SELECT의 FROM 뒤',
        instruction: 'TYPE 또는 FROM 뒤에 적은 Table 이름을 더블클릭하세요. ' + (/^Change Table/.test(action)
          ? '본인이 만든 Table이 맞는지 확인하고 Change → Fields를 선택하세요.' : '실습용으로 지정된 Table의 Fields를 Display로 확인하세요.')
      };
      if (/^SE11에서 대상 객체/.test(action)) return {
        title: '참조하는 필드에서 정의 열기', where: 'Table → Fields → Data Element',
        instruction: '필드 옆 Data Element 이름을 더블클릭하세요. Domain의 사용처를 찾으려면 Data Type 탭에서 Domain 이름도 더블클릭하세요.'
      };
      if (/^SE11에서 Search help/i.test(action)) return {
        title: 'Search Help 이름 지정하기', where: dictionary,
        instruction: 'Search Help를 선택하세요. 실습에서 정한 Z 또는 Y로 시작하는 이름을 입력하고 Create를 누르세요.'
      };
      if (/^SE11에서 Database Utility/.test(action)) return {
        title: '실습 Table에서 Database Utility 열기', where: 'Table → Utilities → Database Object',
        instruction: 'Package에서 본인의 실습 Table을 더블클릭하세요. 변경 대상과 데이터 보존 여부를 확인하고 Database Utility를 선택하세요.'
      };
      if (/^SE93에서/.test(action)) return {
        title: 'Parameter Transaction 만들기', where: 'Package → Create → Transaction',
        instruction: '실습용 이름을 입력하고 Start Object에서 Transaction with parameters를 선택하세요.'
      };
      if (/Parameter Transaction/.test(topic.label)) return { where: 'Transaction → Default Values' };
      if (/Search Help/.test(topic.label)) return { where: 'ABAP Dictionary → Search Help' };
      if (/Database Utility/.test(topic.label)) return { where: 'Table → Database Utility' };
      if (/Where-Used List/.test(topic.label)) return { where: 'ABAP Dictionary → Where-Used List' };
      return { where: 'ABAP Dictionary → Table' };
    }
    return {};
  }

  function wikiStep(topic, task) {
    if (topic?.source !== 'wiki-auto' || !Object.hasOwn(topic.wikiSteps || {}, task.key)) return null;
    const step = topic.wikiSteps[task.key];
    const { action, detail } = step;
    const hint = topic.docId === 'bc405-02' ? selectionHelp(action, topic.code)
      : topic.course === 'BC410' ? screenHelp(action, topic.code) : workbenchHelp(topic, action);
    return {
      title: hint.title || action || detail,
      instruction: hint.instruction || [hint.before, detail || action].filter(Boolean).join(' '),
      where: step.where || hint.where,
      code: step.code || hint.code,
      check: step.check || hint.check
    };
  }

  // The planner uses the existing procedure ID and sN keys for saved work.
  // Keep these short exam prompts apart from the full examples in wikiStep.
  const examGuides = new Map();
  function examGuide(id, displayLabel, rows, positions = []) {
    const hints = new Map(rows.map(([title, where, instruction, syntax], index) =>
      ['s' + (index + 1), syntax ? { title, where, instruction, syntax } : { title, where, instruction }]));
    const placement = Object.fromEntries(positions.map(([stage, part, snippet], i) => ['s' + (i + 1), { stage, part, snippet }]));
    examGuides.set(id, { displayLabel, hints, placement });
  }

  // Selection Screen
  const declarations = 'REPORT 아래 선언부';
  examGuide('wiki-bc405-02-1fjmb93', 'PUSHBUTTON으로 Selection Screen 입력칸 숨기기', [
    ['PUSHBUTTON과 Function Code 선언', declarations, 'TABLES SSCRFIELDS와 상태 변수를 선언하고 버튼에 USER-COMMAND를 지정하세요.', 'SELECTION-SCREEN PUSHBUTTON …'],
    ['버튼 문구 지정', 'INITIALIZATION', 'PUSHBUTTON에 사용한 이름에 표시할 문구를 넣으세요.'],
    ['SSCRFIELDS-UCOMM 확인', 'AT SELECTION-SCREEN', 'USER-COMMAND와 일치하는 Function Code를 받으면 숨김 상태를 저장하세요.', 'CASE sscrfields-ucomm …'],
    ['SCREEN-ACTIVE로 숨기기', 'AT SELECTION-SCREEN OUTPUT', '대상의 SCREEN-ACTIVE를 0으로 바꾸고 MODIFY SCREEN으로 반영하세요.', 'LOOP AT SCREEN …'],
    ['숨긴 입력칸 확인', 'Selection Screen · 실행', '버튼을 눌러 해당 MODIF ID를 가진 입력칸만 숨겨지는지 확인하세요.']
  ], [[2], [3], [4, 'validation'], [4, 'output'], [15]]);
  examGuide('wiki-bc405-02-1j2pn40', '제외 범위를 초기값으로 넣기', [
    ['Multiple Selection 허용하기', '선언부 · SELECT-OPTIONS', '제외 범위를 입력할 항목에 NO-EXTENSION이 없는지 확인하세요.'],
    ['제외 범위의 Default 값 지정하기', 'INITIALIZATION', "SIGN에 'E', OPTION에 'BT'를 지정하고 LOW와 HIGH를 채워 APPEND하세요."],
    ['Exclude Ranges 확인하기', 'Multiple Selection → Exclude Ranges', '실행 후 제외 범위의 시작값과 끝값이 요구사항과 일치하는지 확인하세요.']
  ]);
  examGuide('wiki-bc405-02-13l9ixf', 'Block 제목과 입력칸 설명 붙이기', [
    ['Text Symbol 만들기', declarations, '제목과 설명에 쓸 Text Symbol을 작성하고 각각 더블클릭해 문구를 등록하세요.', 'WITH FRAME TITLE text-…'],
    ['Block 범위 정하기', declarations, '함께 묶은 입력칸을 같은 이름의 Block 시작과 끝 사이에 두세요.', 'BEGIN OF BLOCK … / END OF BLOCK …'],
    ['COMMENT를 FOR FIELD로 연결하기', 'Block 안 · COMMENT', '설명의 시작 위치와 길이를 정하고 FOR FIELD 뒤에 해당 입력칸을 지정하세요.', 'COMMENT … FOR FIELD …']
  ]);
  examGuide('wiki-bc405-02-orw2ot', 'Selection Screen에 구분선 그리기', [
    ['구분할 입력칸 찾기', declarations, '나눌 입력칸을 확인하고 한 PARAMETERS 문에 묶여 있다면 두 문장으로 나누세요.'],
    ['ULINE으로 구분선 넣기', '선언부 · 나눌 두 입력칸의 선언 사이', '앞쪽 선언의 마침표 다음 줄에 SELECTION-SCREEN ULINE을 쓰세요.', 'SELECTION-SCREEN ULINE.'],
    ['ULINE 위치 확인하기', 'Selection Screen', 'Activate 후 F8로 실행해 두 입력칸 사이에 가로선이 보이는지 확인하세요.']
  ]);
  examGuide('wiki-bc405-02-1yfxmug', 'Selection Screen 입력칸을 같은 줄에 배치하기', [
    ['같은 줄에 놓을 입력칸 정하기', declarations, '함께 놓을 입력칸의 선언을 화면에 표시할 순서대로 모으세요.'],
    ['BEGIN OF LINE으로 배치 시작하기', '선언부 · 첫 항목 바로 위', '첫 항목의 선언 앞에 BEGIN OF LINE을 쓰세요.', 'SELECTION-SCREEN BEGIN OF LINE.'],
    ['END OF LINE으로 배치 끝내기', '선언부 · 마지막 항목 바로 아래', '마지막 항목의 선언 뒤에 END OF LINE을 쓰세요.', 'SELECTION-SCREEN END OF LINE.'],
    ['한 줄 배치 확인하기', 'Selection Screen', 'Activate 후 F8로 실행해 입력칸이 같은 줄에 순서대로 보이는지 확인하세요.']
  ]);
  examGuide('wiki-bc405-02-1z0u9mv', 'Report 탭 구성과 첫 탭 지정', [
    ['Subscreen 나누기', declarations, '탭별 입력칸을 각각 해당 Subscreen 안에 선언하세요.', 'BEGIN OF SCREEN … AS SUBSCREEN'],
    ['TABBED BLOCK에 Subscreen 연결하기', '선언부 · TABBED BLOCK', '탭마다 USER-COMMAND와 연결할 Subscreen 번호를 지정하세요.'],
    ['ACTIVETAB으로 첫 탭 지정하기', 'INITIALIZATION', '탭 제목을 정하고 처음 열릴 탭과 화면 번호를 지정하세요.'],
    ['탭 전환 확인하기', 'Selection Screen', '다른 탭을 눌렀다가 돌아왔을 때 입력값이 유지되는지 확인하세요.']
  ]);
  examGuide('wiki-bc405-02-10535cy', 'F4 선택값을 입력칸에 돌려주기', [
    ['F4에 ON VALUE-REQUEST 연결하기', 'AT SELECTION-SCREEN', 'F4가 필요한 칸마다 Event를 연결하고 PERFORM 뒤 이름을 더블클릭하세요.', 'ON VALUE-REQUEST FOR …'],
    ['RETFIELD에 반환 필드 지정하기', 'FORM 안 · F4 호출부', '목록에 표시할 필드와 선택 후 돌려줄 필드를 구분하세요.'],
    ['DYNPROFIELD 확인하기', 'EXPORTING · DYNPROFIELD', '대상 필드명을 대문자로 지정하고 F4를 누른 칸만 바뀌는지 확인하세요.']
  ]);
  examGuide('wiki-bc405-02-1u9jb6n', 'MODIF ID로 입력칸 제어하기', [
    ['MODIF ID로 입력칸 묶기', declarations, '같은 조건으로 제어할 입력칸에 같은 MODIF ID를 지정하세요.', 'MODIF ID …'],
    ['Checkbox에 USER-COMMAND 지정하기', '선언부 · Checkbox', '선택이 바뀌면 화면을 다시 그리도록 Checkbox에 USER-COMMAND를 붙이세요.'],
    ['SCREEN-INPUT으로 입력 제어하기', 'AT SELECTION-SCREEN OUTPUT', '해당 그룹만 찾아 조건에 맞게 바꾸고 MODIFY SCREEN으로 반영하세요.']
  ]);

  // ALV Grid
  examGuide('wiki-bc405-04-1yn7e2z', 'ALV Grid에 신호등과 색상 적용하기', [
    ['출력 행에 표시용 필드 추가하기', 'TOP Include · 출력용 Type 선언부', 'LIGHT 한 자리, COLOR 네 자리, CTAB TYPE LVC_T_SCOL을 추가하세요.'],
    ['행마다 신호등과 색상 지정하기', 'F01 · GET_DATA 후 SET_APPEARANCE', 'LOOP 안에서 표시용 필드를 CLEAR한 뒤 조건별로 값을 넣고 MODIFY하세요.', 'LOOP AT … INTO … / MODIFY …'],
    ['Layout에 표시용 필드명 연결하기', 'F01 · FORM set_layout', '기본 설정 아래 신호등은 LIGHT, 행 색은 COLOR, Cell 색은 CTAB으로 연결하세요.', "…-EXCP_FNAME = 'LIGHT'"],
    ['ALV Grid 최초 표시 확인하기', 'O01 · PBO · SET_TABLE_FOR_FIRST_DISPLAY', 'IS_LAYOUT과 IT_OUTTAB 연결 후 F8로 신호등과 행·Cell 색상을 확인하세요.']
  ], [[2], [7], [8], [15]]);
  examGuide('wiki-bc405-04-lqjbti', 'Field Catalog 직접 만들기', [
    ['출력 필드와 Field Catalog 선언하기', 'TOP Include · 출력용 Type 선언부', '출력 행에 필요한 필드를 추가하고 Field Catalog는 LVC_T_FCAT으로 선언하세요.'],
    ['열마다 속성 한 행씩 추가하기', 'F01 · FORM set_fieldcatalog', '열마다 CLEAR 후 FIELDNAME을 넣고 원본과 이름이 다르면 REF_FIELD도 지정하세요.', 'APPEND … TO …'],
    ['IT_FIELDCATALOG 연결하기', 'O01 · PBO · SET_TABLE_FOR_FIRST_DISPLAY', '기본 열은 I_STRUCTURE_NAME으로, 추가 설정은 IT_FIELDCATALOG로 넘기세요.', 'CHANGING IT_FIELDCATALOG = …']
  ], [[2], [13], [13]]);
  examGuide('wiki-bc405-04-isys5a', 'Global Structure로 Field Catalog 만들기', [
    ['출력 행과 Global Structure 비교하기', 'TOP Include · 출력용 Type 선언부', 'Global Structure의 필드와 출력 행에만 있는 추가 필드를 구분하세요.'],
    ['LVC_FIELDCATALOG_MERGE 호출하기', 'F01 · FORM set_fieldcatalog', 'I_STRUCTURE_NAME에 원본 이름을 넣고 CT_FIELDCAT으로 목록을 받으세요.'],
    ['기존 열의 속성 수정하기', 'F01 · MERGE 성공 직후', 'FIELDNAME으로 행을 찾은 경우에만 속성을 바꿔 같은 위치에 MODIFY하세요.', 'READ TABLE … WITH KEY …'],
    ['수정한 Field Catalog 전달하기', 'O01 · PBO · SET_TABLE_FOR_FIRST_DISPLAY', '최초 표시할 때 I_STRUCTURE_NAME을 빼고 IT_FIELDCATALOG로 목록을 넘기세요.']
  ], [[2], [13], [13], [13]]);
  examGuide('wiki-bc405-04-ze8dfn', 'HOTSPOT_CLICK으로 열 클릭 처리하기', [
    ['클릭할 열에 HOTSPOT 설정하기', 'F01 · FORM set_fieldcatalog', '클릭할 열의 FIELDNAME을 확인하고 HOTSPOT을 켜세요.', "…-HOTSPOT = 'X'"],
    ['HOTSPOT_CLICK 처리 Method 작성', 'C01 · DEFINITION → IMPLEMENTATION', '클릭을 받을 Method를 선언하고 같은 Include에서 클릭한 열과 행에 따라 동작을 구현하세요.', 'FOR EVENT hotspot_click OF …'],
    ['Grid에 이벤트 연결하기', 'O01 · PBO · Grid 생성 직후', 'Grid를 처음 만들 때 SET HANDLER로 등록하고 지정한 열을 클릭해 확인하세요.', 'SET HANDLER … FOR …']
  ], [[13], [2], [13]]);

  // Link each saved sN check to the matching practice step and copyable snippet.
  function gridGuide(title, label, keywords, pattern, rows) {
    const id = 'wiki-bc405-05-' + hashKey(title);
    examGuide(id, label, rows.map(row => row.slice(2)),
      rows.map(([part, snippet]) => [13, part, snippet && 'planner-alv-' + snippet]));
    Object.assign(examGuides.get(id), { keywords: [label, ...keywords, 'SET HANDLER', 'C01 Include', 'LCL_EVENT_HANDLER'], pattern });
  }
  const handlerDef = 'C01 · DEFINITION → PUBLIC SECTION';
  const handlerBind = 'O01 · INIT_ALV · Grid 생성 성공 후 최초 표시 직전';
  gridGuide('ALV Event Handler로 DOUBLE_CLICK과 HOTSPOT_CLICK 처리하기', 'ALV 더블클릭과 한 번 클릭 구분하기',
    ['DOUBLE_CLICK', 'ON_DOUBLE_CLICK', '더블클릭', 'ON_HOTSPOT', 'Event Handler', 'ES_ROW_NO', 'E_COLUMN_ID'],
    /double_?click|더블클릭|두번클릭|on_hotspot|sethandler|eventhandler|es_row_no|e_column_id/i, [
      ['gridCheck', 'init', '클릭할 Grid와 열 확인', 'O01 · INIT_ALV / F01 · Field Catalog', '출력 중인 Grid와 한 번 클릭으로 반응할 열 이름을 확인하세요.'],
      ['gridClick', 'double-click', '두 Event를 받을 Method 선언', handlerDef, '두 Method에 ES_ROW_NO와 각 Event의 열 정보를 선언하세요.', 'CLASS-METHODS … FOR EVENT … OF …'],
      ['gridClick', 'double-click', '클릭한 행과 열 구분', 'C01 · LCL_EVENT_HANDLER IMPLEMENTATION', '더블클릭은 E_COLUMN으로, 한 번 클릭은 E_COLUMN_ID로 열 이름을 읽으세요.', '…-FIELDNAME'],
      ['gridClick', 'hotspot', '한 번 클릭할 열만 HOTSPOT 켜기', 'F01 · SET_FIELDCATALOG의 APPEND 전', '한 번 클릭할 열의 FIELDNAME을 지정한 뒤 HOTSPOT을 켜세요.', "…-HOTSPOT = 'X'"],
      ['gridBind', 'hotspot', '두 Method를 같은 Grid에 등록', handlerBind, 'ON_DOUBLE_CLICK과 ON_HOTSPOT을 같은 Grid에 각각 등록하세요.', 'SET HANDLER … FOR …'],
      ['gridVerify', null, '클릭 방식과 행 번호 확인', 'F8 · ALV Grid', '일반 열을 두 번, HOTSPOT 열을 한 번 눌러 행과 열이 맞는지 확인하세요.']
    ]);
  gridGuide('ALV List에 Button 넣기', 'ALV List에 Button 넣기',
    ['ALV 버튼', 'ALV Button', 'List에 Button 넣기', 'List 안에 Button', '행마다 버튼', '셀 버튼', 'BUTTON_CLICK', 'ON_BUTTON_CLICK', 'BTN_TEXT', 'ITAB_BTN',
      'MC_STYLE_BUTTON', 'LVC_T_STYL', 'LVC_S_STYL', 'STYLEFNAME', 'ES_COL_ID', 'Invoice Detail'],
    /(?:list|리스트|목록|표안|grid안|(?<!실)행|각열|셀|cell|row|칸|줄마다)(?!.{0,8}(?:toolbar|툴바|상단)).{0,9}(?:button|버튼)|(?:button|버튼)(?:을|를)?(?:list|리스트|목록|행마다|셀에)|button_click|btn_text|itab_btn|mc_style_button|lvc_[ts]_styl|stylefname|es_col_id|invoicedetail/i, [
      ['gridCheck', 'init', '기존 Grid에 목록이 보이나요?', 'O01 · INIT_ALV의 최초 표시 호출', 'IT_OUTTAB에 연결된 출력 Table 이름을 확인하세요.'],
      ['gridRows', 'list-button', '문구 20자와 Style 목록 선언', 'TOP · 출력 행의 END OF 앞', 'BTN_TEXT는 20자로 선언하고 같은 행에 ITAB_BTN을 추가하세요.', '… TYPE c LENGTH 20, … TYPE lvc_t_styl'],
      ['gridRows', 'list-button', 'Style 한 건을 담을 변수 선언', 'F01 · FORM GET_DATA의 LOOP 앞', '한 Cell의 Style을 담을 Work Area를 선언하세요.', 'DATA … TYPE lvc_s_styl'],
      ['gridRows', 'list-button', '행마다 문구와 Button 모양 지정', 'F01 · 조회 후 LOOP AT … INTO 안', '문구를 채우고 Style의 FIELDNAME에 문구 열 이름을 넣은 뒤 모양을 지정하세요.', '…-STYLE = …=>MC_STYLE_BUTTON'],
      ['gridRows', 'list-button', '현재 행의 ITAB_BTN에 Style 넣기', 'F01 · 같은 LOOP에서 Style 지정 직후', 'LS_STYLE에 담은 Button 모양을 현재 행의 ITAB_BTN에 넣으세요.', 'INSERT … INTO TABLE …-ITAB_BTN'],
      ['gridRows', 'list-button', '변경한 두 필드를 출력 Table에 반영', 'F01 · GET_DATA의 ENDLOOP 직전', 'Work Area에서 바꾼 문구와 Style 목록을 현재 행에 돌려놓으세요.', 'MODIFY … FROM … TRANSPORTING …'],
      ['gridDisplay', 'button-layout', 'Layout에 Style 목록 이름 지정', 'F01 · SET_LAYOUT에서 CLEAR 후', 'STYLEFNAME에 각 행의 Style 목록 필드 이름을 넣으세요.', "…-STYLEFNAME = 'ITAB_BTN'"],
      ['gridDisplay', 'button-layout', '문구 열을 Field Catalog에 추가', 'F01 · SET_FIELDCATALOG의 기존 열 뒤', 'FIELDNAME, COLTEXT, COL_POS를 채우고 Field Catalog에 추가하세요.', "…-FIELDNAME = 'BTN_TEXT'"],
      ['gridDisplay', 'button-layout', 'Grid에 Button이 보이나요?', 'O01 · INIT_ALV의 첫 PBO', '두 FORM 실행 후 최초 표시 호출에 IS_LAYOUT과 IT_FIELDCATALOG를 넘기세요.'],
      ['gridPopup', 'button-click', '상세 Screen 준비', 'Screen Painter · 상세 Screen의 Attributes', '상세 Screen이 없으면 같은 Program에 Modal Dialog Box로 만드세요.'],
      ['gridPopup', 'button-click', '선택한 행의 상세 필드 배치', '상세 Screen · Layout → F6', 'TOP을 활성화한 뒤 Get from Program에서 출력 Work Area의 필드를 가져오세요.'],
      ['gridPopup', 'button-click', '상세 Screen 활성화 확인', 'Screen Painter · 상세 Screen', 'CALL SCREEN으로 열 상세 Screen이 Active 상태인지 확인하세요.'],
      ['gridClick', 'button-click', 'BUTTON_CLICK 받을 Method 선언', handlerDef, '기존 Local Class를 확인하고 ES_COL_ID와 ES_ROW_NO를 받도록 선언하세요.', 'FOR EVENT button_click OF …'],
      ['gridClick', 'button-click', 'Button 열인지 확인하고 해당 행 읽기', 'C01 · IMPLEMENTATION → ON_BUTTON_CLICK', '버튼 열이면 ES_ROW_NO-ROW_ID로 출력 Table에서 해당 행을 읽으세요.', 'READ TABLE … INDEX es_row_no-row_id'],
      ['gridClick', 'button-click', '행을 찾았을 때만 상세 Screen 열기', 'C01 · ON_BUTTON_CLICK의 READ TABLE 직후', '행을 읽는 데 성공하면 CALL SCREEN으로 상세 화면을 여세요.', 'CALL SCREEN … STARTING AT …'],
      ['gridBind', 'button-click', 'List Button · SET HANDLER 등록', handlerBind, 'ON_BUTTON_CLICK을 등록하고 FOR 뒤에 Button을 표시하는 Grid를 지정하세요.', 'SET HANDLER …=>on_button_click FOR …'],
      ['gridVerify', null, 'List Button 클릭 확인', 'F8 · 목록 → 상세 화면', 'Button을 눌러 클릭한 행의 값이 상세 화면에 표시되는지 확인하세요.']
    ]);
  gridGuide('ALV Toolbar에 Button 추가하기', 'ALV Toolbar에 Button 추가하기',
    ['ALV 버튼', 'ALV Button', 'Toolbar Button', '툴바 버튼', '상단 버튼', 'STB_BUTTON', 'MT_TOOLBAR', 'BUTN_TYPE', 'ON_TOOLBAR',
      'ON_USER_COMMAND', 'E_UCOMM'],
    /(?<!application)(?:toolbar|툴바|도구모음|상단).{0,9}(?:button|버튼)(?!.*(?:삭제|없애|숨기|제거))|stb_button|mt_toolbar|butn_type|on_toolbar|on_user_command|e_ucomm/i, [
      ['gridCheck', 'init', 'Grid 위에 Toolbar가 보이나요?', 'F01 · SET_LAYOUT / O01 · INIT_ALV', 'Grid의 NO_TOOLBAR 설정을 확인하고 Toolbar가 보이게 하세요.'],
      ['gridToolbar', 'toolbar', '모양과 동작을 맡을 Method 선언', handlerDef, 'TOOLBAR는 E_OBJECT를 받고 USER_COMMAND는 E_UCOMM을 받도록 선언하세요.', 'CLASS-METHODS … FOR EVENT … OF …'],
      ['gridToolbar', 'toolbar', '기본 기능 뒤에 구분선 추가', 'C01 · IMPLEMENTATION → ON_TOOLBAR', 'STB_BUTTON의 BUTN_TYPE을 구분선으로 설정하고 MT_TOOLBAR에 넣으세요.', '…-BUTN_TYPE = 3'],
      ['gridToolbar', 'toolbar', '글자와 Icon Button 각각 추가', 'C01 · ON_TOOLBAR에서 구분선 추가 후', '매번 CLEAR한 뒤 서로 다른 Function Code와 글자 또는 Icon을 넣고 추가하세요.', 'APPEND … TO e_object->mt_toolbar'],
      ['gridToolbar', 'toolbar', 'Function Code마다 동작 지정', 'C01 · IMPLEMENTATION → ON_USER_COMMAND', '각 Button의 FUNCTION과 일치하는 WHEN에 누를 때 할 일을 작성하세요.', 'CASE e_ucomm → WHEN …'],
      ['gridBind', 'toolbar', 'Toolbar · SET HANDLER 2개 등록', handlerBind, '표시용 ON_TOOLBAR와 클릭용 ON_USER_COMMAND를 같은 Grid에 각각 등록하세요.', 'SET HANDLER … FOR …'],
      ['gridVerify', null, '두 Button의 동작 확인', 'F8 · Grid Toolbar', '글자 Button과 Icon을 눌러 각각 지정한 Message가 표시되는지 확인하세요.']
    ]);

  gridGuide('ALV Grid에 Context Menu 추가하기', 'ALV Grid에 Context Menu 추가하기',
    ['Context Menu', 'CONTEXT_MENU_REQUEST', 'ON_CONTEXT_MENU_REQUEST', 'CL_CTMENU', 'LOAD_GUI_STATUS', '우클릭', '마우스 오른쪽 버튼'],
    /context_?menu|cl_ctmenu|load_gui_status|우클릭|오른쪽(?:버튼|클릭)/i, [
      ['gridContext', 'context-menu', '마우스 오른쪽 버튼을 받을 Method 선언', handlerDef, 'CONTEXT_MENU_REQUEST에서 E_OBJECT를 받도록 선언하세요.', 'FOR EVENT context_menu_request OF …'],
      ['gridContext', 'context-menu', 'Event Handler 구현 위치 만들기', 'C01 · IMPLEMENTATION', '선언한 Method 이름으로 METHOD와 ENDMETHOD를 작성하세요.', 'METHOD … → ENDMETHOD'],
      ['gridContext', 'context-menu', 'Grid에 Event 연결', handlerBind, 'ON_CONTEXT_MENU_REQUEST를 화면에 표시할 Grid에 등록하세요.', 'SET HANDLER … FOR …'],
      ['gridContext', null, 'Context Menu 만들기', 'Menu Painter · 현재 Program', 'Status 유형을 Context Menu로 선택하고 메뉴 항목을 넣은 뒤 Activate하세요.'],
      ['gridContext', 'context-menu', '만든 메뉴 불러오기', 'C01 · ON_CONTEXT_MENU_REQUEST', 'PROGRAM에 SY-CPROG, STATUS에 만든 이름, MENU에 E_OBJECT를 넘기세요.', 'cl_ctmenu=>load_gui_status …']
    ]);

  const entriesId = 'wiki-bc405-07-' + hashKey('FOR ALL ENTRIES로 항공편 조회하기');
  examGuide(entriesId, 'FOR ALL ENTRIES로 목록의 키를 한 번에 조회하기', [
    ['조회 기준의 중복 제거', '기준 목록을 채운 직후', '같은 필드 순서로 정렬하고 인접한 중복 행을 지우세요.', 'SORT … → DELETE ADJACENT DUPLICATES …'],
    ['빈 목록 검사', '두 번째 SELECT 직전', 'WHERE 전체가 무시되지 않도록 결과를 비우고 기준 목록에 행이 있을 때만 조회하세요.', 'CLEAR … → IF … IS NOT INITIAL'],
    ['연결 필드로 조회', 'IF 안 · 두 번째 SELECT', 'FOR ALL ENTRIES IN에 기준 목록을 넣고 WHERE에서 연결할 필드들을 각각 비교하세요.', 'FOR ALL ENTRIES IN … WHERE … = …-…']
  ], [[6], [6], [6]]);
  Object.assign(examGuides.get(entriesId), {
    scope: 'both', replacesAction: 'for-all-entries',
    keywords: ['FOR ALL ENTRIES', 'FAE', '목록의 키로 조회', '반복 조회 줄이기', '기준 목록의 키로 한 번에 조회하기', 'DELETE ADJACENT DUPLICATES'],
    pattern: /forallentries|^fae$|목록의키로|반복조회줄이기/i
  });

  // Program calls and DB changes use the Unit's practice title and step order.
  function practiceGuide(docId, title, keywords, pattern, rows, { positions, scope = 'report' } = {}) {
    const id = 'wiki-' + docId + '-' + hashKey(title);
    examGuide(id, title, rows, positions);
    Object.assign(examGuides.get(id), { keywords, pattern, scope });
  }
  practiceGuide('bc405-08', 'SUBMIT으로 Report 호출하기',
    ['SUBMIT', 'VIA SELECTION-SCREEN', 'AND RETURN', '다른 Report 호출', '다른 Program 실행', '선택조건 전달'],
    /submit|viaselection-screen|andreturn|다른(?:report|program|프로그램).*(?:호출|실행)|선택조건전달/i, [
      ['대상 Report의 입력 필드 확인', '대상 Report · Selection Screen 선언부', '실행할 Report의 입력 필드 이름과 타입을 확인하세요.'],
      ['WITH로 값 전달', '호출하는 Report · SUBMIT', 'WITH 뒤에 대상 필드 이름과 전달할 값을 적으세요.', 'SUBMIT … WITH … = …'],
      ['화면 표시와 복귀 지정', 'SUBMIT 끝', '화면을 보려면 VIA SELECTION-SCREEN을, 복귀하려면 AND RETURN을 붙이세요.', '… VIA SELECTION-SCREEN AND RETURN']
    ]);
  practiceGuide('bc405-08', 'ABAP Memory로 Internal Table 전달하기',
    ['ABAP Memory', 'MEMORY ID', 'EXPORT TO MEMORY ID', 'IMPORT FROM MEMORY ID', 'Program 간 데이터 전달', 'Internal Table 전달'],
    /abapmemory|memoryid|(?:program|프로그램)간데이터전달|internaltable전달/i, [
      ['전달할 Internal Table 채우기', '호출하는 Report · 조회 직후', '호출 전에 전달할 행이 들어 있는지 확인하세요.'],
      ['ABAP Memory에 저장', '호출하는 Report · SUBMIT 직전', '전달할 Internal Table을 정한 MEMORY ID로 내보내세요.', 'EXPORT … TO MEMORY ID …'],
      ['대상 Report 호출', '호출하는 Report · EXPORT 다음', '값을 받을 Report를 호출하고 돌아오도록 지정하세요.', 'SUBMIT … AND RETURN'],
      ['가져온 결과 확인', '호출된 Report · 데이터 사용 전', '같은 이름과 ID로 호환되는 변수에 가져오고 반환 코드를 확인하세요.', 'IMPORT … TO … FROM MEMORY ID …']
    ]);
  practiceGuide('bc405-08', 'SHDB로 화면 입력 녹화하기',
    ['SHDB', 'New Recording', 'BDC 녹화', '화면 녹화', '화면 입력 녹화'],
    /shdb|newrecording|(?:화면|bdc)(?:입력)?녹화/i, [
      ['새 Recording 열기', 'SHDB · 시작 화면', 'New Recording을 선택하세요.'],
      ['실습 환경에서 입력 녹화', 'New Recording → 대상 화면', '녹화 이름과 T-Code를 입력하고 실제 저장에 주의하며 화면을 조작하세요.'],
      ['녹화 결과 확인', 'SHDB · Recording 결과', '화면 번호와 필드명, 입력값, 명령을 순서대로 확인하세요.']
    ]);
  practiceGuide('bc405-08', 'BDCDATA로 CALL TRANSACTION 실행하기',
    ['CALL TRANSACTION', 'BDC', 'BDCDATA', 'BDC_OKCODE', 'DYNBEGIN', 'T-Code 호출', '화면 입력 재현'],
    /calltransaction|bdcdata|bdc_okcode|dynbegin|t-?code호출|화면입력재현/i, [
      ['BDCDATA 선언', '호출하는 Report · 선언부', 'BDCDATA 타입으로 Internal Table과 한 행을 선언하세요.'],
      ['화면 시작 행 추가', '화면마다 첫 행', '행을 비우고 PROGRAM, DYNPRO, DYNBEGIN을 채워 추가하세요.', "…-dynbegin = 'X'"],
      ['입력값과 명령 추가', '시작 행 다음 · 필드와 명령 순서대로', '매번 행을 비우고 FNAM과 FVAL을 채워 BDC_OKCODE까지 순서대로 추가하세요.', '…-fnam → …-fval → APPEND …'],
      ['호출 결과 확인', 'BDCDATA 완성 후 · CALL TRANSACTION', '실습 환경에서 화면 진행과 반환 코드, 실제 저장 결과를 확인하세요.', 'CALL TRANSACTION … USING … MODE …']
    ], { positions: [[2]] });
  practiceGuide('bc414-01', 'INSERT로 DB Table에 한 행 또는 여러 행 추가하기',
    ['DB INSERT', 'INSERT FROM TABLE', 'ACCEPTING DUPLICATE KEYS', 'DB Table에 행 추가', 'DB 중복 키', 'DB에 여러 행 삽입'],
    /dbinsert|insert.*fromtable|acceptingduplicatekeys|db(?:table)?.*(?:행추가|삽입|중복키)|insert로dbtable/i, [
      ['실습 대상과 Key 확인', 'INSERT 전 · DB Table과 입력값', '변경해도 되는 실습용 Table인지 확인하고 Key와 입력 행의 타입을 맞추세요.'],
      ['한 행 또는 여러 행 추가', '입력값 준비 직후 · INSERT', '여러 행 중 중복 Key를 건너뛸 때만 ACCEPTING DUPLICATE KEYS를 쓰세요.', 'INSERT … FROM … / FROM TABLE …'],
      ['추가 결과 확인', 'INSERT 바로 다음', '여러 행 중 중복 Key를 건너뛰면 반환 코드가 4여도 SY-DBCNT로 추가 건수를 확인하세요.']
    ], { scope: 'both' });
  practiceGuide('bc414-01', 'UPDATE로 DB Table의 기존 행 변경하기',
    ['DB UPDATE', 'UPDATE SET WHERE', 'UPDATE FROM TABLE', 'DB Table 행 변경'],
    /dbupdate|update.*(?:set.*where|fromtable)|db(?:table)?의?(?:기존)?행(?:을)?(?:변경|수정)|update로dbtable/i, [
      ['변경할 행 확인', 'UPDATE 전 · DB Table', '실습용 Table에서 변경할 행이 있는지 기본 키와 조건으로 조회하세요.'],
      ['필드 또는 행 전체 변경', '변경값 준비 직후 · UPDATE', '일부 필드만 바꾸면 SET과 WHERE를, 행 전체를 바꾸면 FROM을 쓰세요.', 'UPDATE … SET … WHERE … / FROM …'],
      ['변경 결과 확인', 'UPDATE 바로 다음', '반환 코드와 SY-DBCNT로 변경한 행 수를 확인하세요.']
    ], { scope: 'both' });
  practiceGuide('bc414-01', 'MODIFY로 있는 행은 변경하고 없는 행은 추가하기',
    ['DB MODIFY', 'MODIFY FROM TABLE', 'DB Table 변경 또는 추가'],
    /dbmodify|modify(?!.*transporting).*fromtable|db(?:table)?.*(?:변경또는추가|없으면추가)|modify로있는행/i, [
      ['기본 키와 전체 값 준비', 'MODIFY 전 · 전달할 행', '기존 행이 전달한 내용으로 바뀌므로 유지할 필드 값도 모두 채우세요.'],
      ['한 행 또는 여러 행 처리', '전달할 행 준비 직후 · MODIFY', 'Work Area는 FROM을, Internal Table은 FROM TABLE을 쓰세요.', 'MODIFY … FROM … / FROM TABLE …'],
      ['처리 결과 확인', 'MODIFY 바로 다음', '반환 코드와 SY-DBCNT로 처리한 행 수를 확인하세요.']
    ], { scope: 'both' });
  practiceGuide('bc414-01', 'DELETE로 DB Table의 행 삭제하기',
    ['DB DELETE', 'DELETE FROM WHERE', 'DB Table 행 삭제'],
    /dbdelete|deletefrom.*where|db(?:table)?의?행(?:을)?삭제|delete로dbtable/i, [
      ['삭제할 행 조회', 'DELETE 전 · DB Table', '실습용 Table에서 삭제할 조건이나 기본 키로 대상 행을 먼저 조회하세요.'],
      ['조건 또는 기본 키로 삭제', '삭제할 대상 확인 직후 · DELETE', '조건으로 지울 때는 WHERE가 있는지 다시 확인하세요.', 'DELETE FROM … WHERE … / DELETE … FROM …'],
      ['삭제 결과 확인', 'DELETE 바로 다음', '반환 코드와 SY-DBCNT로 삭제한 행 수를 확인하세요.']
    ], { scope: 'both' });

  practiceGuide('bc414-06', 'SNRO에서 Number Range Object 만들기',
    ['SNRO', 'Number Range Object', 'NUMBER_GET_NEXT', 'Number Length Domain', '채번', '번호 발급'],
    /snro|numberrange|number_get_next|numberlength|채번|번호(?:를)?(?:자동)?발급/i, [
      ['Object 이름 입력', 'SNRO · 첫 화면', '과제에서 지정한 Object 이름을 입력하고 Create를 누르세요.'],
      ['Number Length Domain 지정', 'SNRO · Object 속성', 'Data Type이 CHAR나 NUMC인 Domain과 Warning %를 입력하세요.'],
      ['번호 구간 추가', 'SNRO · Number Ranges', '구간 번호와 시작·끝 번호를 넣고 SAP이 발급하면 Ext를 비워 두세요.'],
      ['다음 번호 받기', 'Program · 저장하기 전', '구간 번호와 Object 이름을 넘기고 호출 직후 반환 코드를 확인하세요.', "CALL FUNCTION 'NUMBER_GET_NEXT' …"]
    ], { scope: 'both' });
  practiceGuide('bc401-02', 'LCL_VEHICLE Local Class 작성하기',
    ['Local Class 작성', 'CLASS DEFINITION', 'CLASS IMPLEMENTATION', 'LCL_VEHICLE', 'CLASS-DATA'],
    /localclass(?:를|을)?(?:작성|만들|선언|정의)|class.*(?:definition|implementation)|lcl_vehicle|class-data/i, [
      ['호출할 Method 선언', 'DEFINITION · PUBLIC SECTION', 'Object로 호출하면 METHODS, Class로 호출하면 CLASS-METHODS로 선언하세요.', 'METHODS … IMPORTING … TYPE …'],
      ['Attribute 선언', 'DEFINITION · PRIVATE SECTION', 'Object마다 다른 값은 DATA, 함께 쓰는 값은 CLASS-DATA로 선언하세요.'],
      ['Method 구현', 'DEFINITION 다음 · IMPLEMENTATION', '선언한 Method를 모두 구현하고 문법 검사를 실행하세요.', 'METHOD … ENDMETHOD']
    ], { scope: 'both' });
  practiceGuide('bc401-02', 'CREATE OBJECT로 LCL_VEHICLE Object 생성하기',
    ['CREATE OBJECT', 'Object 생성', 'Reference Variable 선언', 'TYPE REF TO'],
    /createobject|(?:object|객체)(?:를)?(?:생성|만들)|referencevariable|typerefto/i, [
      ['Reference Variable 선언', 'Class 다음 · 선언부', 'TYPE REF TO 뒤에 사용할 Class 이름을 적으세요.', 'DATA … TYPE REF TO …'],
      ['Object 생성', '실행부 · Method 호출 전', '선언한 변수에 Object를 생성한 뒤 Method를 호출하세요.', 'CREATE OBJECT …']
    ], { scope: 'both' });
  practiceGuide('bc401-02', 'CONSTRUCTOR로 Object를 만들면서 값 넣기',
    ['CONSTRUCTOR', 'Instance Constructor', 'Object 생성과 동시에 값 넣기', 'RAISE'],
    /^(?!.*(?:class_?constructor|static)).*constructor|(?:object|객체)(?:를)?(?:생성|만들).*(?:동시에|하면서|면서).*값/i, [
      ['CONSTRUCTOR 선언', 'DEFINITION · PUBLIC SECTION', '받을 값은 IMPORTING, 만들지 못한 이유는 EXCEPTIONS에 적으세요.', 'METHODS constructor IMPORTING …'],
      ['값 확인과 저장', 'IMPLEMENTATION · METHOD constructor', '조건에 맞지 않으면 RAISE로 끝내고 맞으면 Attribute에 저장하세요.', 'RAISE …'],
      ['Object를 만들며 값 전달', '실행부 · CREATE OBJECT', 'EXPORTING으로 값을 넘기고 바로 다음에 반환 코드를 확인하세요.', 'CREATE OBJECT … EXPORTING …']
    ], { scope: 'both' });
  practiceGuide('bc401-02', 'CLASS_CONSTRUCTOR로 Static Attribute 초기화하기',
    ['CLASS_CONSTRUCTOR', 'Static Constructor', 'Static Attribute 초기화'],
    /class_?constructor|staticconstructor|staticattribute(?:를)?초기화/i, [
      ['CLASS_CONSTRUCTOR 선언', 'DEFINITION · PUBLIC SECTION', '함께 쓸 Static Attribute와 Parameter 없는 Method를 선언하세요.', 'CLASS-METHODS …'],
      ['처음 넣을 값 작성', 'IMPLEMENTATION · 같은 이름의 METHOD', 'Static Attribute에 처음 넣을 값을 작성하세요.'],
      ['초기화 결과 확인', '실행부 · 첫 접근 위치', '직접 호출하지 말고 Static Attribute를 읽어 값을 확인하세요.', '…=>…']
    ], { scope: 'both' });

  // Screen Program
  const pbo = 'Flow Logic · PBO';
  const pai = 'Flow Logic · PAI';
  const layout = 'Screen · Layout Editor';
  examGuide('wiki-bc410-04-1blg1f9', 'POV로 Screen 필드에 F4 Help 연결하기', [
    ['F4 목록용 Internal Table 선언', 'TOP Include', '과제에서 지정한 필드를 포함하는 행 타입을 사용하세요.'],
    ['FIELD와 MODULE 연결', 'Flow Logic · PROCESS ON VALUE-REQUEST', 'PAI 아래에 POV를 작성하고 F4를 누를 Screen 필드에 MODULE을 연결하세요.', 'FIELD … MODULE …'],
    ['INPUT MODULE 생성', 'Flow Logic → I01 Include', 'MODULE 이름을 더블클릭하고 I01에서 선택할 목록을 조회하세요.'],
    ['F4 목록과 반환 필드 지정', 'I01 Include · SELECT 다음', 'Pattern에서 F4IF_INT_TABLE_VALUE_REQUEST로 목록과 반환 필드를 연결하세요.'],
    ['F4 선택값 확인', 'Screen · 실행', '예외 처리 후 Activate하고 F4로 고른 값이 해당 입력칸에 돌아오는지 확인하세요.']
  ], [[9], [12, 'pov'], [14, 'pov'], [14, 'pov'], [15]]);
  examGuide('wiki-bc410-02-r83a9t', 'GUI Status와 GUI Title 연결하기', [
    ['PBO에 MODULE 적기', pbo, '화면을 표시하기 전에 실행할 MODULE 이름을 작성하세요.', 'MODULE …'],
    ['OUTPUT MODULE 만들기', pbo, '작성한 MODULE 이름을 더블클릭하고 O01 Include를 선택하세요.'],
    ['SET PF-STATUS와 SET TITLEBAR 작성하기', 'O01 Include · OUTPUT MODULE', 'SET PF-STATUS와 SET TITLEBAR의 대상을 지정하세요.'],
    ['GUI Status와 GUI Title 만들기', 'O01 Include · SET 문', '각 이름을 더블클릭해 지정된 버튼과 제목을 등록하고 Activate하세요.'],
    ['INPUT MODULE 연결하기', pai, '입력을 처리할 MODULE 이름을 적고 더블클릭해 I01 Include에 연결하세요.'],
    ['Function Code별로 CASE 분기하기', 'I01 Include · INPUT MODULE', '버튼의 Function Code에 따라 동작을 나누고 처리한 값을 비우세요.', 'CASE … WHEN …']
  ]);
  examGuide('wiki-bc410-05-1vjwvg7', 'Main Screen에 Subscreen 넣기', [
    ['Screen Type을 Subscreen으로 지정하기', 'Screen · Attributes', '지정된 하위 화면의 Screen Type을 Subscreen으로 설정하세요.'],
    ['Subscreen Area 배치하기', 'Main Screen · Layout Editor', '지정된 위치에 Subscreen Area를 그린 뒤 이름을 지정하세요.'],
    ['Subscreen 번호 변수 선언하기', 'TOP Include', '표시할 Subscreen 번호를 담을 변수를 선언하고 Activate하세요.'],
    ['CALL SUBSCREEN 작성하기', 'Main Screen · Flow Logic', 'PBO와 PAI에서 같은 영역을 호출하고 PBO에만 표시할 화면을 지정하세요.', 'CALL SUBSCREEN …'],
    ['Subscreen 표시와 입력 확인하기', '최상위 Program', '관련 객체를 함께 Activate하고 지정한 영역의 표시와 입력을 확인하세요.']
  ]);
  examGuide('wiki-screen-program-structure-1dygz9m', '새 Screen 구성 확인하기', [
    ['Screen Type과 Next Screen 지정하기', 'Screen · Attributes', '요구한 화면 흐름에 맞춰 Screen Type과 Next Screen을 지정하세요.'],
    ['Function Code를 받을 필드 지정하기', 'Screen · Element List', '버튼 입력을 처리하는 화면이면 OK 칸에 Function Code를 받을 이름을 적으세요.'],
    ['Screen Element 배치하기', layout, '값을 표시할 칸과 입력받을 칸, 버튼을 구분해 배치하세요.'],
    ['Screen 필드와 같은 이름으로 선언하기', 'TOP Include', '화면과 값을 주고받을 항목을 화면의 필드명과 같은 이름으로 선언하세요.'],
    ['필수 입력과 Function Code 확인하기', layout, '각 입력칸의 필수 여부와 버튼의 Function Code를 요구사항과 대조하세요.'],
    ['처리할 MODULE 연결하기', 'Screen · Flow Logic', 'PBO와 PAI에 필요한 MODULE 이름을 적고 더블클릭해 생성하세요.'],
    ['PBO와 PAI 처리 나누기', 'O01 · I01 Include', 'O01에 GUI Status와 GUI Title을 지정하고 I01에 버튼별 동작을 작성하세요.'],
    ['Screen 실행하기', '최상위 Program', '관련 객체를 함께 Activate한 뒤 지정한 순서대로 화면이 이동하는지 확인하세요.']
  ]);

  // ABAP Dictionary
  const dictionary = 'Package → Create → Dictionary object';
  const tableFields = 'Table · Fields';
  const openType = ['TYPE 뒤의 Table Type 열기', '선언부 · TYPE 뒤', '지정한 타입 이름을 적고 더블클릭해 정의를 여세요.'];
  const activate = ['저장 후 Activate하기', 'ABAP Dictionary · 도구 모음', '입력한 속성을 저장한 뒤 Activate해서 다른 객체에서 참조할 수 있게 하세요.'];
  examGuide('wiki-bc430-02-1161bmd', 'Domain 조회 · 만들기', [
    ['Domain 열기', 'Data Element · Data Type', 'Domain 칸에 지정한 이름을 적고 더블클릭하세요.'],
    ['Domain 조회 또는 생성하기', 'ABAP Dictionary · Domain', '기존 Domain은 조회하고 과제에서 새로 요구한 경우에만 생성하세요.'],
    ['Data Type과 길이 지정하기', 'Domain · Definition', '요구사항과 대조해 Data Type과 길이, 필요한 소수 자릿수를 지정하세요.'],
    activate
  ]);
  examGuide('wiki-bc430-02-1tkf5l9', 'Data Element 조회 · 만들기', [
    ['Data Element 열기', tableFields, '대상 필드의 Data Element 칸에 지정된 이름을 적고 더블클릭하세요.'],
    ['Data Element 이름과 설명 확인하기', 'ABAP Dictionary · Data Element', '기존 정의를 확인하고 새로 만드는 경우 용도에 맞게 설명을 적으세요.'],
    ['Domain 연결하기', 'Data Type → Elementary Type', '지정된 Domain을 연결하고 새로 필요하면 이름을 더블클릭해 생성하세요.'],
    ['Field Label 등록하기', 'Data Element · Field Label', '주어진 필드 설명을 표시 길이별로 입력하세요.'],
    activate
  ]);
  examGuide('wiki-bc430-02-1q0s732', 'Table Type 조회 · 만들기', [
    openType,
    ['Table Type 확인하기', dictionary, '기존 Table Type은 조회하고 새로 필요하면 지정된 이름으로 생성하세요.'],
    ['Data Type에서 Table Type 선택하기', 'Data Type · 생성 창', 'Table Type을 선택하고 용도에 맞게 Short Description을 적으세요.'],
    ['Line Type 지정하기', 'Table Type · Line Type', '한 행을 구성하는 필드에 맞는 타입을 지정하세요.'],
    ['Access Mode 지정하기', 'Initialization and Access', '정렬과 검색 조건에 맞춰 Access Mode를 선택하세요.'],
    ['Primary Key 정하기', 'Table Type · Primary Key', '키를 구성할 필드와 중복 허용 여부를 지정한 뒤 Activate하세요.']
  ]);
  examGuide('wiki-bc430-03-1sem55e', 'Transparent Table 만들기', [
    ['Database Table 만들기', dictionary, 'Database Table을 선택하고 지정된 이름으로 생성하세요.'],
    ['Delivery Class와 유지보수 설정하기', 'Delivery and Maintenance', '용도에 맞는 Delivery Class와 데이터 조회·수정 허용 범위를 지정하세요.'],
    ['필드와 Key Field 정의하기', tableFields, '지정된 순서대로 필드와 타입을 입력하고 키에 해당하는 필드를 표시하세요.'],
    ['Currency/Quantity Fields 연결하기', 'Currency/Quantity Fields', '금액이나 수량이 있으면 대응하는 통화나 단위 필드를 연결하세요.'],
    ['Technical Settings 지정하기', 'Table · Technical Settings', 'Data Class와 Size Category를 정하고 Logging과 Buffering을 확인하세요.'],
    ['데이터 입력하기', 'Utilities → Table Contents', 'Table을 Activate한 뒤 과제에서 요구한 경우에만 주어진 데이터를 입력하세요.']
  ]);
  examGuide('wiki-bc430-05-smekwj', 'Foreign Key 설정하기', [
    ['대상 Table 열기', 'Program · TYPE 또는 FROM 뒤', 'Table 이름을 더블클릭해 변경할 대상을 확인하고 Fields를 여세요.'],
    ['Foreign Key 필드 선택하기', tableFields, '값을 검사할 필드에 커서를 두고 Foreign Keys를 누르세요.'],
    ['Check Table 연결하기', 'Foreign Keys · Check Table', '지정한 Check Table을 넣고 Create Proposal을 누르세요.'],
    ['Field Type과 Cardinality 확인하기', 'Foreign Keys · Cardinality', '필드 연결과 관계를 대조하고 Field Type과 Cardinality를 지정해 적용하세요.']
  ]);
  examGuide('wiki-bc430-05-sdhymq', 'Text Table 만들기', [
    ['Text Table 만들기', dictionary, '언어별 설명을 저장할 Table을 지정한 이름으로 만드세요.'],
    ['원본 Table의 Key Field 선언하기', tableFields, '설명을 연결할 원본 Table의 Key Field를 같은 타입으로 선언하세요.'],
    ['언어 필드를 Key에 추가하기', tableFields, '언어 필드를 키에 포함하고 언어별 설명을 담을 필드를 추가하세요.'],
    ['Foreign Key로 원본 Table 연결하기', 'Fields → Foreign Keys', '원본 Table을 연결하고 Key fields of a text table을 선택하세요.']
  ]);
  examGuide('wiki-bc430-06-z8staf', 'Where-Used List 확인하기', [
    ['Data Element 또는 Domain 열기', 'Table · Fields → Data Element', '사용처를 확인할 Data Element나 Domain의 이름을 더블클릭하세요.'],
    ['Where-Used List 검색 범위 정하기', '도구 모음 · Where-Used List', '사용처를 찾을 객체 종류를 선택하고 실행하세요.'],
    ['변경 영향 확인하기', 'Where-Used List · 결과', '목록에서 해당 정의를 참조하는 객체를 열어 어떤 항목이 영향을 받는지 확인하세요.']
  ]);
  examGuide('wiki-bc430-07-193g6oy', 'Database Utility로 Table 변경 반영하기', [
    ['Database Utility 열기', 'Table → Utilities → Database Object', '변경할 Table이 맞는지 확인하고 Database Utility를 여세요.'],
    ['Save data 선택 확인하기', 'Database Utility · Save data', '기존 데이터를 유지하는 Save data 옵션이 선택되어 있는지 확인하세요.'],
    ['Activate and adjust database 실행', 'Database Utility', '변경이 허용된 대상에만 Activate and adjust database를 실행하세요.']
  ]);
  examGuide('wiki-bc430-07-1b7941j', 'Append Structure로 필드 추가하기', [
    ['확장할 Table 확인하기', 'Program · TYPE 또는 FROM 뒤', '지정한 Standard Table 이름을 더블클릭해 필드를 확인하세요.'],
    ['Append Structure 만들기', 'Table · Append Structure', '지정한 이름으로 Append Structure를 생성하세요.'],
    ['Component Type 지정하기', 'Append Structure · Components', '추가할 필드명과 Component Type을 입력한 뒤 저장하고 Activate하세요.']
  ]);
  examGuide('wiki-bc430-08-16pevzl', 'Table Maintenance Generator 설정하기', [
    ['Table Maintenance Generator 열기', 'Table 또는 View → Utilities', '지정된 대상에서 Table Maintenance Generator를 여세요.'],
    ['Authorization Group 지정하기', 'Table Maintenance Generator', '지정된 Authorization Group과 Function Group을 입력하세요.'],
    ['Maintenance Type과 Screen 번호 지정하기', 'Maintenance type · Screen No.', 'One Step과 Two Step 중 하나를 선택하고 사용할 화면 번호를 지정하세요.'],
    ['Table View Maintenance 실행 확인하기', 'Table View Maintenance', '지정한 대상의 목록과 상세 화면이 설정대로 열리는지 확인하세요.']
  ]);
  examGuide('wiki-bc430-08-vvotd6', '유지보수용 Parameter Transaction 만들기', [
    ['Transaction with parameters 선택하기', 'Package → Create → Transaction', '지정된 이름을 넣고 Transaction with parameters를 선택하세요.'],
    ['Transaction과 첫 화면 설정하기', 'Transaction · Default values for', '호출할 Transaction을 지정하고 첫 화면을 건너뛸지 설정하세요.'],
    ['유지보수 대상의 Default 값 지정하기', 'Transaction · Default Values', '지정된 유지보수 대상과 조회 또는 수정 여부에 맞춰 Default 값을 입력하세요.']
  ]);
  examGuide('wiki-bc430-09-9kfnpc', 'Search Help 만들기', [
    ['Search Help 만들기', dictionary, 'Search Help를 선택하고 지정한 이름으로 생성하세요.'],
    ['Elementary 또는 Collective 선택하기', 'Search Help · 생성 창', '검색 기준을 직접 정하면 Elementary를, 여러 도움말을 묶으면 Collective를 고르세요.'],
    ['Selection Method 지정하기', 'Elementary · Selection Method', '목록에 표시할 값이 들어 있는 Table 또는 View를 지정하세요.'],
    ['Dialog Behavior 지정하기', 'Search Help · Dialog Behavior', 'F4를 눌렀을 때 조건 입력과 결과 목록 중 무엇을 먼저 보여 줄지 정하세요.'],
    ['LPos와 SPos로 필드 순서 지정하기', 'Search Help · Parameters', '결과 목록 순서는 LPos에, 조건 입력 순서는 SPos에 지정하세요.']
  ]);

  // Workbench
  const browserPackage = 'Repository Browser → Package';
  const saveDialog = '저장 창 · Package와 Change Request';
  examGuide('wiki-unit-02-wjxfsj', 'Change Request 만들기', [
    ['Change Request 생성 창 열기', 'Transport Organizer', '기존 요청을 먼저 확인하고 새 요청이 필요하면 Create를 누르세요.'],
    ['Workbench Request 선택하기', 'Create Request · 유형 선택', 'Program 등 개발 객체를 저장할 Workbench Request를 선택하세요.'],
    ['Short Description 입력하기', 'Create Request · Short Description', '주어진 이름 규칙에 맞춰 설명을 적고 저장하세요.'],
    ['하위 Task 확인하기', 'Transport Organizer · 요청 목록', '생성된 Change Request 아래에 본인의 Task가 있는지 확인하세요.']
  ]);
  examGuide('wiki-unit-02-5turye', 'Package 만들기', [
    ['Package 이름 입력하기', browserPackage, '지정한 Package 이름을 입력하고 Enter를 누르세요.'],
    ['새 Package 생성하기', 'Package · 생성 확인 창', '입력한 이름이 요구사항과 일치하는지 확인하고 생성을 선택하세요.'],
    ['Package Attributes 확인하기', 'Package · Attributes', '설명을 적고 Software Component와 Transport Layer를 확인하세요.'],
    ['Change Request 연결하기', '저장 창 · Own Requests', '본인의 Workbench Request를 선택해 Package를 저장하세요.']
  ]);
  examGuide('wiki-unit-02-1a2q1sc', 'Report Transaction 만들기', [
    ['Report에서 Transaction 만들기', 'Repository Browser → Program', '실행할 Report를 우클릭해 Create → Transaction을 선택하세요.'],
    ['Start Object 선택하기', 'Transaction · Start Object', '설명을 적고 Program and selection screen을 선택하세요.'],
    ['Program과 Selection Screen 지정하기', 'Report Transaction · Program', '실행할 Program과 Selection Screen을 지정하세요.'],
    ['Transaction Code로 실행 확인하기', saveDialog, '저장한 뒤 생성한 Transaction Code로 지정한 Report가 열리는지 확인하세요.']
  ]);
  examGuide('wiki-unit-03-ok8o1c', 'Text Element 만들기', [
    ['Text Symbol 열기', 'Program · 문구를 사용할 줄', 'Text Symbol을 적고 그 이름을 더블클릭하세요.', 'text-…'],
    ['Text Symbol 문구 입력하기', 'Text Elements → Text Symbols', '사용한 ID 옆에 지정한 문구를 입력하세요.'],
    ['Selection Texts 입력하기', 'Text Elements → Selection Texts', '입력 항목마다 지정된 설명을 적으세요.'],
    ['Text Elements Activate하기', 'Text Elements · 도구 모음', 'Text Elements를 따로 Activate한 뒤 실행 화면의 문구를 확인하세요.']
  ]);
  examGuide('wiki-unit-03-1isztyh', 'Message Class 생성 절차', [
    ['Message Class 만들기', 'Report · REPORT 문', 'MESSAGE-ID 뒤에 지정된 Message Class 이름을 적고 더블클릭하세요.', 'MESSAGE-ID …'],
    ['Short Text 입력하기', 'Message Class · Attributes', 'Short Text를 적고 Messages 탭을 여세요.'],
    ['Message 번호별 문구 작성하기', 'Message Class · Messages', '주어진 번호별 문구를 입력하고 바뀌는 값의 자리에 &를 넣으세요.'],
    ['문구 저장하기', saveDialog, '지정된 Package와 Change Request를 선택해 문구를 저장하세요.']
  ]);
  examGuide('wiki-unit-04-1m4lkxy', 'Function Group 만들기', [
    ['Function Group 생성하기', browserPackage, 'Package를 우클릭해 Create → Function Group을 선택하세요.'],
    ['Package와 Change Request 지정하기', saveDialog, '설명을 적고 지정된 Package와 Change Request에 저장하세요.'],
    ['Function Group 전체 Activate하기', 'Repository Browser → Function Group', 'Function Group을 우클릭해 관련 Include까지 함께 Activate하세요.']
  ]);
  examGuide('wiki-unit-04-hdcgq4', 'Function Module 만들고 호출하기', [
    ['Function Module 생성하기', 'Repository Browser → Function Group', '지정된 Function Group을 우클릭해 Create → Function Module을 선택하세요.'],
    ['Function Group과 Short Text 확인하기', 'Function Module · 생성 창', 'Function Group이 맞는지 확인하고 용도에 맞게 Short Text를 적으세요.'],
    ['Interface 정하기', 'Function Builder · Interface', '받을 값과 돌려줄 값, 변경할 값과 예외를 구분해 등록하세요.'],
    ['Source Code 작성하기', 'Function Builder · Source Code', '요구한 동작과 예외 처리를 작성한 뒤 관련 객체를 함께 Activate하세요.'],
    ['Test 후 CALL FUNCTION 작성하기', 'Test/Execute → Report · 호출할 줄', '테스트 결과를 확인한 뒤 Pattern에서 CALL FUNCTION을 선택하세요.']
  ]);
  examGuide('wiki-unit-04-dbh13l', 'Pattern으로 Function Module 연결하기', [
    ['Pattern으로 CALL FUNCTION 넣기', 'Program · 호출할 줄 → Pattern', 'CALL FUNCTION을 선택하고 지정된 Function Module을 찾으세요.'],
    ['Parameter의 Associated Type 확인하기', '호출문 → Function Module', '호출할 이름을 더블클릭해 각 Parameter의 방향과 Associated Type을 확인하세요.'],
    ['Test/Execute로 단독 실행하기', 'Function Builder → Test/Execute', '데이터를 바꾸지 않는 기능만 주어진 입력값으로 테스트하세요.'],
    ['Parameter에 변수 연결하기', '선언부 → CALL FUNCTION', '확인한 타입에 맞게 변수를 선언하고 각 Parameter의 오른쪽에 연결하세요.'],
    ['EXCEPTIONS 처리 결과 확인하기', 'CALL FUNCTION 바로 다음 줄', '예외 처리 결과를 확인하고 호출에 성공한 경우에만 반환값을 사용하세요.']
  ]);
  examGuide('wiki-unit-04-19zurtj', 'Global Class와 Method 만들기', [
    ['Global Class 생성하기', browserPackage, 'Package를 우클릭해 Create → Class Library → Class를 선택하세요.'],
    ['Class의 Instantiation 확인하기', 'Class Builder · Properties', '설명과 Instantiation을 확인하고 지정된 Package에 저장하세요.'],
    ['Method 선언하기', 'CLASS … DEFINITION', 'Visibility와 Level을 확인하고 해당 영역에 Method를 선언하세요.'],
    ['Method 구현하기', '선언부 → CLASS … IMPLEMENTATION', 'Parameter를 지정한 뒤 Method 이름을 더블클릭해 처리 내용을 작성하세요.'],
    ['Method 테스트하기', 'Class Builder → Test', 'Class를 Activate한 뒤 주어진 입력 조건으로 Method 결과를 확인하세요.']
  ]);

  function wikiHint(topic, task, _stage, _plan) {
    if (topic?.source !== 'wiki-auto' || !Object.hasOwn(topic.wikiSteps || {}, task?.key)) return null;
    const hint = examGuides.get(topic.id)?.hints.get(task.key);
    // Never leak authored examples into the checklist for a newly imported lesson.
    return hint ? { ...hint } : {
      title: '요구사항 확인하기',
      where: '연결된 문서 · ' + task.key.slice(1) + '단계',
      instruction: '연결된 문서에서 해당 순서를 확인하고 주어진 조건을 적용하세요.'
    };
  }

  function resolveDocTerm(doc, section, practiceTitle) {
    const docTitleLower = plain(doc.title || '').toLowerCase();
    const secTitle = plain(section.title || '');
    if (secTitle && secTitle.toLowerCase() !== docTitleLower) return secTitle;
    const pTitle = plain(practiceTitle || '');
    if (pTitle && pTitle.toLowerCase() !== docTitleLower) return pTitle;
    return secTitle || pTitle;
  }

  function extractSectionProcedures(doc, section) {
    const blocks = section.blocks || [];
    const results = [];
    const practices = blocks.filter(b => b.type === 'practice' && Array.isArray(b.steps) && b.steps.length >= 2);
    for (const p of practices) {
      const rawTitle = plain(p.title || section.title || doc.title);
      if (section.tab === 'ex' && SKIP_EXERCISE_RE.test(rawTitle) && p.steps.length <= 3) continue;
      results.push({ title: rawTitle, steps: p.steps, kind: 'practice', planner: p.planner });
    }
    // Secondary fallback for newer coding courses (e.g. BC405 ALV, BC401 OO) when a section has flow + Classic code without practice.
    if (!results.length && /^bc405-|^bc401-|^bc420-/i.test(doc.id)) {
      const flow = blocks.find(b => b.type === 'flow' && Array.isArray(b.steps) && b.steps.length >= 3);
      const hasCode = blocks.some(b => b.type === 'code' && !NEW_SYNTAX_RE.test(String(b.code || '')));
      if (flow && hasCode) {
        results.push({
          title: plain(flow.title || section.title || doc.title),
          steps: flow.steps,
          kind: 'flow'
        });
      }
    }
    return results;
  }

  function findLatestLesson(allDocs) {
    const lessons = allDocs
      .filter(d => /^lesson-\d{4}-\d{2}-\d{2}$/.test(d.id))
      .sort((a, b) => b.id.localeCompare(a.id));
    if (!lessons.length) return null;
    const latest = lessons[0];
    return {
      id: latest.id,
      date: latest.id.slice(7),
      title: plain(latest.title || latest.id),
      subtitle: plain(latest.subtitle || latest.summary || '')
    };
  }

  function buildTreeBranches(autoTopics) {
    if (!autoTopics.length) return [];
    const byCourse = new Map();
    for (const topic of autoTopics) {
      const key = topic.course;
      if (!byCourse.has(key)) {
        byCourse.set(key, {
          code: key,
          label: topic.courseLabel,
          note: topic.courseNote,
          order: topic.courseOrder,
          topics: []
        });
      }
      byCourse.get(key).topics.push(topic);
    }

    const groups = [...byCourse.values()].sort((a, b) => a.order - b.order);
    // A course with one practice opens directly instead of putting its only
    // task under another textbook. The one-course root unfolds its own children.
    const leaf = t => ({
      id: t.id,
      label: t.displayLabel,
      note: examGuides.has(t.id) ? t.keywords.filter(k => k !== 'OK_CODE').slice(0, 3).join(' · ') : t.courseLabel,
      topic: t
    });
    return groups.map(g => groups.length > 1 && g.topics.length === 1 ? leaf(g.topics[0]) : ({
      id: 'wiki-course-' + g.code.toLowerCase(),
      label: g.label,
      note: `${g.note} · ${g.topics.length}개`,
      question: `${g.label}에서 어떤 작업을 진행할까요?`,
      children: g.topics.map(leaf)
    }));
  }

  function sync(wikiDocsObj, coreTopics = [], categories = []) {
    const allDocs = Object.values(wikiDocsObj || {});
    const categoryOrder = new Map((categories || []).map((c, idx) => [c.id, idx]));
    const coreById = new Map((coreTopics || []).map(t => [t.id, t]));
    const coreIds = new Set(coreById.keys());

    const eligibleDocs = allDocs.filter(doc => {
      if (!doc || !doc.id) return false;
      if (doc.track === 'ui5' || doc.isHome || doc.programReview) return false;
      if (SKIP_DOC_IDS.has(doc.id)) return false;
      if (/^lesson-\d{4}-\d{2}-\d{2}$/.test(doc.id)) return false;
      return Array.isArray(doc.sections) && doc.sections.length > 0;
    });

    // Order docs newest-course-first using WIKI_CATEGORIES order so latest courses surface first.
    eligibleDocs.sort((a, b) => {
      const ca = courseInfo(a, categoryOrder).order;
      const cb = courseInfo(b, categoryOrder).order;
      if (ca !== cb) return ca - cb;
      return String(a.id).localeCompare(String(b.id));
    });

    const autoTopics = [];
    const seenTitles = new Set();
    const usedIds = new Set(coreIds);
    let syncedDocCount = 0;
    let enrichedCoreCount = 0;

    for (const doc of eligibleDocs) {
      const hasContent = doc.sections.some(s => Array.isArray(s.blocks) && s.blocks.length > 0);
      if (hasContent) syncedDocCount++;
      const course = courseInfo(doc, categoryOrder);

      for (const section of doc.sections) {
        if (!Array.isArray(section.blocks) || !section.blocks.length) continue;
        if (section.title === '관련 문서' || section.title === '필기와 참고 자료') continue;

        const procedures = extractSectionProcedures(doc, section);
        for (const proc of procedures) {
          const normTitle = proc.title.toLowerCase().replace(/\s+/g, '');
          if (!normTitle || seenTitles.has(normTitle)) continue;

          const docTerm = resolveDocTerm(doc, section, proc.title);
          const linkRef = {
            docId: doc.id,
            tab: section.tab || undefined,
            term: docTerm,
            label: shortDocLabel(doc)
          };

          // Deduplicate against curated core recipes and enrich them with Part 1 links if missing.
          const overlap = CORE_OVERLAP_RULES.find(([, re]) => re.test(proc.title));
          if (overlap) {
            seenTitles.add(normTitle);
            const targetCore = coreById.get(overlap[0]);
            if (targetCore && docTerm) {
              const exists = (targetCore.links || []).some(
                l => l.docId === linkRef.docId && (l.tab || '') === (linkRef.tab || '')
              );
              if (!exists) {
                targetCore.links = [...(targetCore.links || []), linkRef];
              }
              enrichedCoreCount++;
            }
            continue;
          }

          seenTitles.add(normTitle);
          const label = cleanLabel(proc.title);
          const steps = proc.steps.map(readStep);
          const stepsText = steps.map(buildCheckText).join(' ');
          // A Report Selection Screen can mention SELECT and Subscreen without being a DB query or a Module Pool.
          const { phase, stage, groupPrefix } = proc.planner || inferPhaseAndStage(doc, section, proc.title, stepsText);
          const baseId = `wiki-${doc.id}-${hashKey(proc.title)}`;
          let id = baseId;
          let suffix = 2;
          while (usedIds.has(id)) id = baseId + '-' + suffix++;
          usedIds.add(id);
          const exam = examGuides.get(id);
          const exactTerms = proc.planner?.keywords || exam?.keywords;
          const keywords = exactTerms || extractKeywords(doc, section, proc.title, stepsText);
          const code = pickClassicCode(doc, section, label, proc.steps, course.code);
          // Keep "line" as an exact search term without matching Header Line or LIKE LINE OF.
          const pattern = exam?.pattern || (proc.planner?.keywords
            ? new RegExp([...keywords.filter(term => !/^line$/i.test(term)), label]
              .map(term => escapeRegExp(term.replace(/\s+/g, ''))).join('|'), 'i')
            : buildPattern(label, section.title || '', keywords, doc.aliases));

          const checks = {};
          const wikiSteps = {};
          steps.forEach((source, idx) => {
            // The wiki can use a sample name. The planner follows the open Program.
            const step = course.code === 'BC410' ? { ...source,
              detail: source.detail.replace(/\s*\(MZSCREEN_F##(?:TOP|O01|I01|F01)\)/gi, '')
            } : source;
            const text = buildCheckText(step);
            if (!text) return;
            const key = `s${idx + 1}`;
            checks[key] = text;
            wikiSteps[key] = step;
          });
          if (!Object.keys(checks).length) continue;

          const group = {
            title: `${groupPrefix} · ${label}`,
            checks,
            doc: [linkRef.docId, linkRef.tab || '', linkRef.term, linkRef.label]
          };

          // A new lesson may use its example data in the title. Keep the
          // authored title searchable, but only surface known terms as hints.
          const term = keywords.find(k => k !== 'OK_CODE' && sapTerms.includes(k));
          const displayLabel = exam?.displayLabel ||
            (term ? term + ' 적용하기' : course.code + ' 실습 절차 확인하기');
          autoTopics.push({
            id,
            source: 'wiki-auto',
            scope: exam?.scope,
            replacesAction: exam?.replacesAction,
            exactTerms,
            course: course.code,
            courseLabel: course.label,
            courseNote: course.note,
            courseOrder: course.order,
            docId: doc.id,
            docTitle: plain(doc.title || doc.id),
            wikiStage: stage,
            wikiPlacement: exam?.placement,
            wikiSteps,
            phase,
            label,
            displayLabel,
            pattern,
            keywords,
            note: `${plain(doc.title)} 문서에서 자동 연동된 ${Object.keys(checks).length}단계 절차예요.`,
            groups: [group],
            steps: [group.title],
            code,
            links: docTerm ? [linkRef] : []
          });
        }
      }
    }

    const branches = buildTreeBranches(autoTopics);
    const latestLesson = findLatestLesson(allDocs);
    const courseCounts = [];
    const countsMap = new Map();
    for (const t of autoTopics) {
      countsMap.set(t.course, (countsMap.get(t.course) || 0) + 1);
    }
    for (const [code, count] of countsMap.entries()) {
      courseCounts.push({ code, count });
    }

    return {
      topics: autoTopics,
      branches,
      meta: {
        syncedDocs: syncedDocCount,
        coreCount: coreTopics.length,
        autoCount: autoTopics.length,
        totalCount: coreTopics.length + autoTopics.length,
        enrichedCoreCount,
        courses: courseCounts,
        latestLesson
      }
    };
  }

  window.CodeWikiPlannerWikiSync = { sync, wikiStep, wikiHint };
})();
