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
        BC405: 'ALV Grid · ALV Design · Events · Background Job',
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
    if (/\b(?:se09|se80|se91|se93|se37|se24|se38|change\s*request|package|message\s*class|text\s*element|function\s*group|function\s*module|global\s*class|transaction\s*code|parameter\s*transaction)\b/i.test(head)) {
      return { phase: 'prepare', stage: 0, groupPrefix: 'Program · 객체 준비' };
    }
    if (/\b(?:cl_gui_alv_grid|cl_salv_table|alv)\b/i.test(bag)) {
      return { phase: 'display', stage: 8, groupPrefix: 'ALV · 출력' };
    }
    if (/background|sm36|sm37|submit\b|export\s+to\s+memory/i.test(bag)) {
      return { phase: 'display', stage: 15, groupPrefix: '실행 · 연동' };
    }
    if (/select|join|group\s*by|having|logical\s*database|get\s+late/i.test(head)) {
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

  function extractKeywords(doc, section, rawTitle, stepsText) {
    const primary = `${rawTitle} ${section.title || ''}`;
    const secondary = `${stepsText} ${doc.title || ''}`;
    const found = [];
    const add = value => {
      const clean = String(value || '').trim();
      if (!clean) return;
      if (!found.some(v => v.toLowerCase() === clean.toLowerCase())) found.push(clean);
    };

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
    const o01 = 'MZSCREEN_F##O01';
    const i01 = 'MZSCREEN_F##I01';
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
      where: 'Main Program → MZSCREEN_F##TOP',
      before: 'INCLUDE 뒤의 MZSCREEN_F##TOP을 더블클릭하세요.',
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
        instruction: '왼쪽 목록에서 Package를 선택하고 ZBC400_F##를 입력한 뒤 Enter를 누르세요. Screen Program 실습이면 ZBC410_F##를 사용하세요. ##는 본인 번호예요.'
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
        instruction: '기존 Program 이름과 마침표 사이에 아래 구문을 넣고 ##를 본인 번호로 바꾸세요. zmsg_f## 이름을 더블클릭하고 생성 창에서 Yes를 누르세요.',
        code: 'MESSAGE-ID zmsg_f##',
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
    // Planner tree invariant: every branch node has >= 2 children.
    const multiGroups = [];
    const singletons = [];
    for (const g of groups) {
      if (g.topics.length >= 2) multiGroups.push(g);
      else singletons.push(...g.topics);
    }
    if (singletons.length >= 2) {
      multiGroups.push({
        code: 'EXTRA',
        label: '기타 위키 절차',
        note: '위키 문서에서 자동 연동된 추가 절차',
        order: 99,
        topics: singletons
      });
    } else if (singletons.length === 1) {
      if (multiGroups.length) multiGroups[multiGroups.length - 1].topics.push(singletons[0]);
      else multiGroups.push({
        code: singletons[0].course,
        label: singletons[0].courseLabel,
        note: singletons[0].courseNote,
        order: 99,
        topics: singletons
      });
    }

    return multiGroups.map(g => ({
      id: 'wiki-course-' + g.code.toLowerCase(),
      label: g.label,
      note: `${g.note} · ${g.topics.length}개`,
      question: `${g.label}에서 어떤 작업을 진행할까요?`,
      children: g.topics.map(t => ({
        id: t.id,
        label: t.displayLabel,
        note: t.keywords.slice(0, 3).join(' · ') || t.docTitle,
        topic: t
      }))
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
          const keywords = proc.planner?.keywords || extractKeywords(doc, section, proc.title, stepsText);
          const code = pickClassicCode(doc, section, label, proc.steps, course.code);
          const pattern = proc.planner?.keywords
            ? new RegExp([...keywords, label].map(term => escapeRegExp(term.replace(/\s+/g, ''))).join('|'), 'i')
            : buildPattern(label, section.title || '', keywords, doc.aliases);

          let id = `wiki-${doc.id}-${hashKey(proc.title)}`;
          let suffix = 2;
          while (usedIds.has(id)) {
            id = `wiki-${doc.id}-${hashKey(proc.title)}-${suffix++}`;
          }
          usedIds.add(id);

          const checks = {};
          const wikiSteps = {};
          steps.forEach((step, idx) => {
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

          autoTopics.push({
            id,
            source: 'wiki-auto',
            exactTerms: proc.planner?.keywords,
            course: course.code,
            courseLabel: course.label,
            courseNote: course.note,
            courseOrder: course.order,
            docId: doc.id,
            docTitle: plain(doc.title || doc.id),
            wikiStage: stage,
            wikiSteps,
            phase,
            label,
            displayLabel: label.replace(/^SE\d\d(?:에서)?\s+/, ''),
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

  window.CodeWikiPlannerWikiSync = { sync, wikiStep };
})();
