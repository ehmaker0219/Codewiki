// The roadmap stores identifiers, never a copy of the learner's ABAP or HTML.
// Resolve templates, linked lessons and access again when a step is opened.
(() => {
  const foundation = () => window.CodeWikiFoundation;
  const quick = (term, scope) => window.CodeWikiPlannerQuickGuide.goalSteps(term, scope);
  const step = (where, instruction, snippet, note) => ({ where, instruction, snippet, note });
  const detail = (trigger, title, terms) => ({
    id: 'detail-' + trigger, group: '상세 화면', trigger, title,
    terms,
    requires: trigger === 'select' ? ['process-selected-rows'] :
      trigger === 'double' ? ['process-double-click'] : ['process-hotspot', 'process-fieldcatalog']
  });
  const grid = (id, group, title, terms, content) => ({
    id: 'grid-' + id, group, title, terms,
    ...(typeof content === 'string' ? { quick: content } : { build: content })
  });
  const reportSelection = step('S01 Include · Selection Screen', 'SELECT-OPTIONS로 검색조건 선언하기', 'process-s01');
  const reportEvents = step('Main Program · Include 아래', 'Event Block 작성하기', 'process-events');
  const setup = scope => {
    const report = scope === 'report';
    const steps = [
      ...(report ? [
        step('Main Program · REPORT 아래', '기본 Include 4개 연결하기', 'process-main'),
        reportEvents
      ] : []),
      step('TOP · 선언부', '출력용 GT_DATA와 Grid 선언하기', 'process-top',
        '이미 선언한 OK_CODE는 한 번만 두세요. INCLUDE TYPE에는 출력할 DDIC Structure나 DB Table 이름을 넣으세요.'),
      step('SE51 · 0100 · Layout', 'Custom Control 배치하기', null,
        (report ? 'CALL SCREEN 100의 100을 더블클릭해 Screen 0100을 만드세요. ' : '') +
        '이름을 INIT_ALV의 CONTAINER_NAME과 맞추고 Element List에서 OK 필드에 OK_CODE를 지정하세요.'),
      step('0100 · Flow Logic', 'PBO와 PAI에 MODULE 연결하기', 'process-flow', '빠진 MODULE만 추가하세요. 이름을 더블클릭해 PBO는 O01, PAI는 I01에 만드세요.'),
      step('O01 · STATUS_0100', '화면 제목과 버튼 연결하기', 'process-status',
        'S100과 T100이 없으면 더블클릭해 만드세요. S100에 BACK, CANCEL, EXIT' + (report ? '' : ', 조회 버튼 SCH') + '를 등록하세요.'),
      step('O01 · CLEAR_OK_CODE', '이전 버튼 명령 비우기', 'process-clear'),
      step('F01 · GET_DATA', '목록에 표시할 데이터 조회하기', report ? 'process-select' : 'grid-screen-select',
        report ? 'PERFORM get_data의 이름을 더블클릭해 F01에 FORM을 만드세요. WHERE의 필드는 SELECT-OPTIONS와 맞추세요.' :
          'F01에 FORM get_data를 만들어 넣으세요. 전체 조회가 필요하지 않으면 마침표 앞에 Screen 입력값으로 WHERE 조건을 넣으세요.'),
      step('O01 · INIT_ALV', '처음 열 때 Grid를 만들고 다음부터 갱신하기', 'process-init'),
      step('I01 · USER_COMMAND_0100', '뒤로·취소·종료 버튼 처리하기', 'process-buttons'),
      ...(report ? [] : [step('I01 · USER_COMMAND_0100', '조회 버튼을 누르면 GET_DATA 실행하기', 'grid-screen-start',
        '기존 CASE ok_code 안에 WHEN부터 PERFORM까지 추가하세요.')])
    ];
    if (!report) return steps;
    // Keep the original task numbers in saved lists when changing the display order.
    const [main, events, top, ...rest] = steps.map((s, slot) => ({ ...s, slot }));
    return [main, top, { ...reportSelection, slot: 10 }, events, ...rest];
  };
  const actions = [
    detail('select', '행을 선택하고 버튼으로 상세 화면 열기', ['GET_SELECTED_ROWS', '행 선택', '선택한 행', '선택한 데이터', '행을 선택', '상세 버튼']),
    detail('double', '행을 더블클릭해서 상세 화면 열기', ['DOUBLE_CLICK', '더블 클릭']),
    detail('hotspot', '특정 열을 클릭해 상세 화면 열기', ['HOTSPOT_CLICK']),
    ...window.CodeWikiPlannerBasicActions,
    grid('setup', 'ALV 구성', 'ALV 만들기',
      ['ALV 만들기', 'INIT_ALV', 'Custom Control', 'PBO', 'PAI', 'Flow Logic', 'Include', 'SET_TABLE_FOR_FIRST_DISPLAY'], setup),
    grid('data', 'ALV 구성', '조회 결과에 신호등과 색상 표시하기', ['GET_DATA', 'LIGHT', 'COLOR', 'ITAB_COL', '행 색상', '셀 색상'], scope => [
      step('TOP · TS_DATA', '신호등과 색상을 담을 필드 준비하기', 'process-top', '신호등은 LIGHT, 행 색상은 COLOR, Cell 색상은 ITAB_COL과 GS_ITCOL의 주석을 푸세요.'),
      step('F01 · GET_DATA', '조회 후 LOOP에서 각 행의 값 채우기', scope === 'screen' ? 'grid-screen-display' : 'process-select',
        'SELECT 아래에서 쓸 항목의 주석을 풀고 조건을 바꾸세요.'),
      ...quick('Layout', scope).slice(1)
    ]),
    grid('range', '데이터 조회', 'GET_DATA에서 두 입력값으로 조회 범위 만들기', ['Range Table', 'GV_FLD1', 'GV_FLD2'], scope => [
      step('TOP · 선언부', '입력값과 Range Table 선언하기', 'process-range-declarations'),
      scope === 'screen' ? step('0100 · Layout · F6', 'Get from Program으로 GV_FLD1과 GV_FLD2 배치하기') :
        step('Main Program · START-OF-SELECTION', 'GET_DATA를 호출하기 전에 GV_FLD1과 GV_FLD2에 입력값 넣기'),
      step('F01 · GET_DATA · SELECT 직전', '두 입력값으로 Range Table 채우기', 'process-range'),
      step('F01 · GET_DATA · WHERE', '조회할 필드에 IN 조건 적용하기', 'range-where')
    ]),
    grid('entries', '데이터 조회', 'GET_DATA에서 목록의 키로 관련 행 조회하기', ['FOR ALL ENTRIES'], () => [
      step('TOP · 선언부', '조회 조건과 결과를 담을 Internal Table 선언하기', 'process-flight-entries-declarations'),
      step('F01 · GET_DATA', '첫 번째 목록과 키가 일치하는 행 조회하기', 'process-flight-entries', '조건으로 사용할 목록을 채운 직후에 넣으세요.')
    ]),
    grid('layout', 'ALV 디자인', '제목과 열 너비 등 Layout 바꾸기', ['SET_LAYOUT', 'GS_LAYOUT', 'LVC_S_LAYO', 'ZEBRA'], 'Layout'),
    grid('sort', 'ALV 디자인', '여러 열을 원하는 순서로 정렬하기', ['IT_SORT', 'GT_SORT', '오름차순', '내림차순'], 'SET_SORT'),
    grid('columns', 'ALV 디자인', '열 제목과 표시 방식 바꾸기', ['LVC_S_FCAT', 'GT_FCAT', '열 숨기기', 'SET_FIELDCATALOG'], 'Field Catalog'),
    grid('column', 'ALV 디자인', '원본에 없는 열을 추가해서 표시하기', ['TS_DATA', '열 추가', '필드 추가', 'Field Catalog'], scope => [
      step('TOP · TS_DATA', 'INCLUDE TYPE 다음에 새 필드 추가하기', 'process-booking-fields'),
      step('F01 · GET_DATA', '조회 후 새 필드에 표시할 값 채우기', null, 'GT_DATA의 각 행에 값을 채운 다음 Grid에 넘기세요.'),
      ...quick('Field Catalog', scope)
    ]),
    grid('merge', 'ALV 디자인', 'Global Structure에서 열 목록 가져오기', ['MERGE', 'LVC_FIELDCATALOG_MERGE'], scope =>
      quick('Field Catalog', scope).map(s => s.snippet === 'process-fieldcatalog'
        ? step(s.where, 'Global Structure에서 Field Catalog 만들기', 'process-merge', 'INIT_ALV의 I_STRUCTURE_NAME은 주석 처리하고 MERGE에 Structure 이름을 넣으세요.') : s)),
    grid('exclude', 'ALV 디자인', 'Toolbar에서 특정 버튼 숨기기', ['IT_TOOLBAR_EXCLUDING', 'SET_EXCLUDE_FUNTIONS'], '툴바 일부 숨기기'),
    grid('toolbar', '버튼과 클릭', 'Toolbar에 버튼 추가하기', ['TOOLBAR · USER_COMMAND'], 'Toolbar Button'),
    grid('list', '버튼과 클릭', '목록의 각 행에 버튼 넣기', ['List Button · MC_STYLE_BUTTON'], 'List Button'),
    grid('button', '버튼과 클릭', '행 안의 버튼을 눌러 상세 화면 열기', ['BUTTON_CLICK'], 'BUTTON_CLICK'),
    grid('context', '버튼과 클릭', '우클릭 메뉴 만들기', ['Context Menu', 'CONTEXT_MENU_REQUEST'], '우클릭'),
    grid('hotspot', '버튼과 클릭', '클릭한 열과 행 확인하기', ['HOTSPOT_CLICK', '핫스팟'], 'HOTSPOT'),
    grid('double', '버튼과 클릭', '더블클릭한 행과 열 확인하기', ['DOUBLE_CLICK'], '더블클릭')
  ];

  const alvOpen = () => window.CodeWikiTelemetry?.isMenuEnabled?.('page:alv') !== false;

  function resolve(action, scope, source = 'row') {
    const f = foundation();
    if (!action || !f?.hasCurrentAccess() || (action.scope && action.scope !== scope)) return null;
    if (action.id === 'grid-setup' && !alvOpen()) return null;
    const steps = action.trigger ? f.detailSteps(action.trigger, source, scope) :
      action.steps || (action.quick ? quick(action.quick, scope) : action.build(scope));
    if (!steps?.length) return null;
    const refs = window.CodeWikiPlannerQuickGuide.snippetRefs(steps, scope, action.requires);
    if (!refs) return null;
    const key = action.id + (action.trigger ? '-' + source : '');
    const title = action.title + (action.trigger && source === 'carrier' ? ' · 다른 DB Table도 조회' : '');
    return { ...action, key, title, refs, steps: steps.map((s, i) => ({
      ...s, task: 'extra-fa-' + key + '--' + (s.slot ?? i),
      shared: s.key || (s.snippet ? [s.snippet, s.where, s.instruction].join('|') : key + '--' + (s.slot ?? i))
    })) };
  }

  function choices(scope) {
    if (!['screen', 'report'].includes(scope) || !foundation()?.hasCurrentAccess()) return [];
    return actions.filter(a => resolve(a, scope));
  }

  const groups = ['ALV 구성', '상세 화면', '버튼과 클릭', 'ALV 디자인', '화면 구성', '화면 이동',
    '검색조건', '입력 제어', '데이터 조회', '데이터 가공', '데이터 변경', '결과 표시'];
  const lookup = id => actions.find(a => a.id === id);
  const savedAction = (key, scope) => {
    const match = /^extra-fa-([\w-]+)--(\d+)$/.exec(key);
    if (!match) return null;
    const [, id] = match;
    const trigger = id.match(/^(detail-\w+)-(row|carrier)$/);
    const goal = resolve(lookup(trigger ? trigger[1] : id), scope, trigger?.[2]);
    const current = goal?.steps.find(s => s.task === key);
    return current && { goal, current };
  };
  // Generated step labels are persisted alongside personal notes. Only refresh
  // exact old defaults, keeping the original task keys, checks and custom text.
  const oldLabels = new Map([
    ['extra-fa-grid-setup--0', 'Main Program · REPORT 아래 · Include 5개 추가하기'],
    ['extra-fa-grid-setup--1', 'E01 · Event Block · 조회 후 Screen 0100 열기'],
    ['extra-fa-grid-range--1', 'E01 · START-OF-SELECTION · GET_DATA를 호출하기 전에 GV_FLD1과 GV_FLD2에 입력값 넣기']
  ]);
  // Split only the old generated Report step. Renaming it once also ensures
  // that removing S01 manually later doesn't bring it back on the next load.
  function splitReportSelection(item) {
    const rows = item.extra;
    if (!item.direct || !rows?.length || rows.some(t => t.key === 'extra-fa-grid-setup--10')) return;
    const index = rows.findIndex(t => t.key === 'extra-fa-grid-setup--1' &&
      (t.text === 'Main Program · Include 아래 · 검색조건과 Event Block 작성하기' || t.text === oldLabels.get(t.key)));
    if (index < 0) return;
    if (item.done) {
      item.completed = { ...item.completed, other: rows.map(t => t.key) };
      item.done = false;
    }
    const [event] = rows.splice(index, 1);
    event.text = reportEvents.where + ' · ' + reportEvents.instruction;
    const afterTop = rows[index]?.key === 'extra-fa-grid-setup--2' ? index + 1 : index;
    rows.splice(afterTop, 0, { key: 'extra-fa-grid-setup--10', text: reportSelection.where + ' · ' + reportSelection.instruction }, event);
  }
  function savedLabel(key, scope, text) {
    if (scope !== 'report' || oldLabels.get(key) !== text) return text;
    const step = savedAction(key, scope)?.current;
    return step ? step.where + ' · ' + step.instruction : text;
  }

  function fromSnippet(id, scope) {
    if (id === 'process-selected-rows') return resolve(lookup('detail-select'), scope) ? { id: 'detail-select' } : null;
    if (scope === 'screen' && id === 'process-select') id = 'grid-screen-display';
    // Prefer the focused action when a larger recipe includes the same snippet.
    const preferred = {
      'process-layout': 'grid-layout', 'process-fieldcatalog': 'grid-columns',
      'process-main': 'grid-setup', 'process-top': 'grid-setup', 'process-select': 'grid-data', 'process-range': 'grid-range',
      'process-flight-entries': 'grid-entries', 'process-booking-fields': 'grid-column'
    }[id];
    const matches = actions.map(a => resolve(a, scope)).filter(a => a?.steps.some(s => s.snippet === id));
    const goal = matches.find(a => a.id === preferred) || matches.sort((a,b) => a.steps.length - b.steps.length)[0];
    if (goal) return { id: goal.id, index: goal.steps.findIndex(s => s.snippet === id) };
  }

  // Only carry over identical actions. A Grid still needs INIT_ALV and SCH
  // even when the original Screen's Flow Logic and GUI Status are complete.
  const screenPrep = new Map([
    ['ok-code-top', 'command'], ['screen-ok-field', 'ok'],
    ['process-clear', 'clear'], ['process-buttons', 'buttons'],
    ['screen-transaction', 'transaction'], ['screen-transaction-target', 'transaction'], ['screen-transaction-run', 'run']
  ]);
  function create({ esc, icon, guide, lists }) {
    let group, selected, source = 'row', open;
    // Unsaved checks are local to this learner's current list. Once added, the
    // ordinary checklist is the only source of truth (including popup edits).
    const draft = new Map();
    function reset() {
      group = selected = open = undefined;
      source = 'row';
      draft.clear();
    }
    function choose(id, index, variant = 'row') {
      selected = id;
      source = variant;
      open = index;
    }
    function state(plan) {
      const goal = resolve(lookup(selected), plan.program, source);
      if (!goal) return null;
      const saved = plan.items.find(item => item.tasks.some(t => t.key.startsWith('extra-fa-' + goal.key + '--')));
      const checked = new Set();
      const savedGoals = new Map();
      for (const item of plan.items) for (const task of item.tasks) {
        if (!task.done || !task.key.startsWith('extra-fa-')) continue;
        const [id] = task.key.split('--');
        if (!savedGoals.has(id)) savedGoals.set(id, savedAction(task.key, plan.program)?.goal);
        const shared = savedGoals.get(id)?.steps.find(s => s.task === task.key)?.shared;
        if (shared) checked.add(shared);
      }
      const tasks = goal.steps.map(s => {
        const label = s.label || s.instruction || s.where;
        const stored = saved?.tasks.find(t => t.key === s.task);
        const prepared = plan.program === 'screen' && plan.prepared?.includes(screenPrep.get(s.key || s.snippet));
        const done = saved ? !!stored?.done : draft.get(s.shared) ?? (checked.has(s.shared) || !!prepared);
        return { ...s, label, done, missing: saved && !stored };
      });
      if (open === undefined) open = tasks.findIndex(t => !t.done);
      return { goal, tasks, saved };
    }

    function progress(plan, operation, value) {
      if (operation === 'group') { group = value; return; }
      if (operation === 'pick') { choose(value); return; }
      if (operation === 'back') { choose(undefined); return; }
      const view = state(plan);
      if (!view) return;
      const { goal, tasks, saved } = view;
      if (operation === 'source') { choose(selected, undefined, value); return; }
      if (operation === 'save' && !saved) {
        const steps = tasks.map(s => ({
          key: s.task, text: s.where + ' · ' + s.label, done: s.done
        }));
        if (lists.addAction(goal.title, steps)) tasks.forEach(s => draft.delete(s.shared));
        return;
      }
      const i = Number(value), task = tasks[i];
      if (!task) return;
      if (operation === 'toggle') { open = open === i ? -1 : i; return; }
      if (!['check', 'next'].includes(operation) || task.missing) return;
      if (saved) {
        if (!lists.setGoalTask(saved.index, task.task, !task.done)) return;
      } else draft.set(task.shared, !task.done);
      if (operation === 'next') {
        open = tasks.findIndex((s, j) => j > i && !s.done);
        if (open < 0) open = tasks.findIndex((s, j) => j !== i && !s.done);
      }
    }

    function stepBody(goal, s) {
      const ref = goal.refs.get(s.snippet) || goal.refs.get(goal.requires?.[0]) || s.ref;
      const link = ref?.term ? guide.documentLink({ docId: ref.doc, tab: ref.tab, term: ref.term, label: ref.label || ref.term }) : '';
      const code = s.snippet && foundation().plannerCode(s.snippet);
      const declaration = s.snippet?.endsWith('-declarations');
      const note = s.note || (s.label && s.instruction !== s.label ? s.instruction :
        declaration && s.where.startsWith('C01') ? ref?.declarationNote : goal.id === 'grid-setup' ? ref?.note : '');
      return `<div class="cp-action-body">
        ${note ? `<p>${esc(note)}</p>` : ''}
        ${code ? `<div class="cp-quick-code">
          <div class="cp-action-copy"><span>${code.includes('<mark>') ? '<mark>&lt;바꿀 값&gt;</mark>은 꺾쇠까지 바꾸세요. 초록색 예시는 복사되지 않아요.' : esc(s.where)}</span>
            <button type="button" data-quick-copy="${esc(s.snippet)}" aria-label="${esc(s.where)} 코드 복사">복사</button>
          </div><div class="block-code-wrap foundation-snippet-code foundation-components"><pre><code>${code}</code></pre></div>
        </div>` : ''}
        ${link ? `<span class="cp-concept">${link}</span>` : ''}
      </div>`;
    }
    function savedBody(key, scope) {
      const found = savedAction(key, scope);
      return found ? stepBody(found.goal, found.current) : '';
    }
    function detailView({ goal, tasks, saved }, plan) {
      const completed = tasks.filter(t => t.done).length;
      const full = completed === tasks.length;
      const choices = goal.trigger ? `<div class="cp-detail-source">
        <strong>상세 화면에 무엇을 표시할까요?</strong>
        <div>${['row','carrier'].map((id,i) => `<button type="button" data-road="source" data-value="${id}" aria-pressed="${source === id}">${i ? '다른 DB Table도 조회' : '현재 행의 값만'}</button>`).join('')}</div>
        <p>0100 목록 ${icon('arrow')} 선택한 한 행${source === 'carrier' ? ' + 추가 조회 결과' : ''} ${icon('arrow')} 0200 상세</p>
      </div>` : '';
      return `<section class="cp-road-detail">
        <button type="button" class="cp-back-btn" data-road="back">${icon('back')} 작업 목록</button>
        <header><h2 tabindex="-1">${esc(lookup(goal.id).title)}</h2>
          ${saved ? `<button type="button" class="cp-card-add" data-show="${saved.index}">담은 할 일 보기</button>` :
            '<button type="button" class="cp-card-add" data-road="save">+ 할 일에 담기</button>'}</header>
        ${goal.id === 'grid-setup' && plan.program === 'report' ?
          `<button type="button" class="cp-road-guide" data-action="alv-guide">Program 생성부터 빈 ALV까지 · 실습 체크리스트 열기 ${icon('arrow')}</button>` : ''}
        ${choices}
        <div class="cp-road-status" tabindex="-1" role="status"><strong>${full ? '모든 단계 완료' : '해야 할 일'}</strong>
          <progress max="${tasks.length}" value="${completed}"></progress><span>${completed} / ${tasks.length} 완료</span></div>
        <ol>${tasks.map((s, i) => `<li class="cp-road-step${open === i ? ' is-open' : ''}${s.done ? ' is-done' : ''}">
          <div class="cp-road-line">
            <input type="checkbox" data-road="check" data-value="${i}" aria-label="${esc(s.label)}" ${s.done ? 'checked' : ''} ${s.missing ? 'disabled' : ''}>
            <button type="button" data-road="toggle" data-value="${i}" aria-expanded="${open === i}">
              <span>${i + 1}. ${esc(s.where)}</span><strong>${esc(s.label)}</strong>${icon('right')}
            </button>
          </div>
          ${open === i ? stepBody(goal, s) + (s.missing ? '<p>담은 할 일에서 삭제한 단계예요.</p>' : s.done ? '' :
            `<button type="button" data-road="next" data-value="${i}" class="cp-primary">${completed + 1 === tasks.length ? '마지막 단계 완료' : '완료하고 다음으로'} ${icon('check')}</button>`) : ''}
        </li>`).join('')}</ol>
      </section>`;
    }

    function render(plan) {
      const view = state(plan);
      if (view) return detailView(view, plan);
      selected = undefined;
      const entries = choices(plan.program);
      if (!entries.length) return '';
      const visible = groups.filter(name => entries.some(a => a.group === name));
      if (!visible.includes(group)) group = '';
      const saved = plan.items.flatMap(item => item.tasks.map(t => t.key));
      const tile = a => {
        const added = saved.some(k => k.startsWith('extra-fa-' + a.id + (a.trigger ? '-' : '--')));
        const term = a.id === 'grid-setup' ? 'Screen 0100 · ALV Grid' : a.terms[0];
        return `<button type="button" data-road="pick" data-value="${a.id}">
          <span><strong>${esc(a.title)}</strong><small>${esc(term)}</small></span>
          ${added ? '<span class="cp-road-added">담김</span>' : icon('right')}</button>`;
      };
      return `<div class="cp-road-map">
        <nav aria-label="작업 분류">${['',...visible].map(name => `<button type="button" data-road="group" data-value="${esc(name)}"
          aria-pressed="${group === name}">${name || '전체 작업'}<span>${name ? entries.filter(a => a.group === name).length : entries.length}</span></button>`).join('')}</nav>
        <div class="cp-road-list">${visible.filter(n => !group || group === n).map(name =>
          `<section><h3>${esc(name)}</h3><div>${entries.filter(a => a.group === name).map(tile).join('')}</div></section>`).join('')}</div>
      </div>`;
    }
    return { render, progress, savedBody, savedLabel, reset, choose, selected: () => selected };
  }
  window.CodeWikiPlannerGoals = { choices, resolve, create, fromSnippet, alvOpen, splitReportSelection };
})();
