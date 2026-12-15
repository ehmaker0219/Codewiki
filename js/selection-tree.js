/* Selection Screen -> WHERE. Local examples only; no queries or global listeners. */
(function () {
  'use strict';
  const groups = [
    {id:'parameters', title:'PARAMETERS로 받았어요', detail:'값 하나를 받았어요. DB 값 전체와 비교할지, 입력한 글자가 포함됐는지 찾아볼지 정해요.', cases:['parameter','parameter-like']},
    {id:'select-options', title:'SELECT-OPTIONS로 받았어요', detail:'포함·제외·범위가 담긴 조건 목록이에요. DB 필드와 같은 형식인지 먼저 확인해요.', cases:['options','no-extension','year']},
    {id:'radio', title:'Radio Button으로 받았어요', detail:'어느 버튼에 X가 들어갔는지 확인하고, 선택한 뜻에 맞는 DB 조회 조건을 만들어요.', cases:['radio']}
  ];
  const supplement = {id:'program', title:'화면 입력 없이 Program에서 조건 만들기', detail:'입력 종류와 별개로, Program이 정한 코드를 Range 조건 목록에 넣을 수도 있어요.', cases:['ranges']};
  const labels = {
    parameter:['입력 코드와 DB 코드가 같은 행을 찾아요','코드 완전 일치 → WHERE의 ='],
    'parameter-like':['입력한 글자가 이름에 들어 있는지 찾아요','PARAMETERS → %검색어% 만들기 → LIKE'],
    options:['DB 필드와 같은 형식으로 받았어요','포함·제외·범위 조건 전체 → WHERE ... IN'],
    'no-extension':['조건 한 줄과 입력칸 하나는 어떻게 다를까요?','NO-EXTENSION · NO INTERVALS → IN'],
    radio:['선택한 Radio Button을 DB 코드로 바꿔요',"CASE 'X' → Range에 조건 APPEND → IN"],
    year:['연도를 받았는데 DB에는 날짜가 있나요?','조건 한 줄 확인 → 날짜 범위로 변환 → BETWEEN'],
    ranges:['Program에서 DB 조회 조건을 정해요','RANGES에 조건 작성 → IN']
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  // Here '=' is a WHERE comparison, not an assignment to a Work Area.
  const keywordTargets = new Map([
    ['PARAMETERS', ['unit-07', 'PARAMETERS']],
    ['OBLIGATORY', ['bc405-02', 'PARAMETERS 속성 · 입력 형식과 기본값']],
    ['RADIOBUTTON GROUP', ['bc405-02', 'PARAMETERS 속성 · 입력 형식과 기본값']],
    ['F4', ['bc405-02', 'Input Check와 F1 · F4 요청 구분']],
    ['DEFAULT', ['bc405-02', 'SELECT-OPTIONS 속성 · 기본 범위와 입력칸']],
    ['Exclude Ranges', ['bc405-02', 'Multiple Selection · Exclude Ranges에서 제외 범위 확인하기']],
    ['NO-EXTENSION', ['bc405-02', 'SELECT-OPTIONS 속성 · 기본 범위와 입력칸']],
    ['NO INTERVALS', ['bc405-02', 'SELECT-OPTIONS 속성 · 기본 범위와 입력칸']],
    ['LIKE', ['unit-06', 'LIKE']],
    ['% · _', ['unit-06', 'LIKE']],
    ['CONCATENATE', ['abap-useful-syntax', 'CONCATENATE']],
    ['=', ['unit-06', 'WHERE 조건과 NULL']],
    ['SELECT-OPTIONS', ['unit-07', 'SELECT-OPTIONS']],
    ['IN', ['unit-06', 'IN']],
    ["CASE 'X'", ['unit-03', 'CASE']],
    ['WHEN', ['unit-03', 'CASE']],
    ['APPEND … TO', ['unit-05', 'APPEND']],
    ['READ TABLE', ['unit-05', 'READ TABLE']],
    ['sy-subrc = 0', ['unit-03', 'sy-subrc']],
    ['BETWEEN', ['unit-06', 'BETWEEN']],
    ['SIGN · OPTION · LOW · HIGH', ['unit-07', 'SIGN']],
    ['APPEND', ['unit-05', 'APPEND']]
  ]);
  function renderKeywordLink(keyword) {
    const code = `<code>${escape(keyword)}</code>`;
    const target = keywordTargets.get(keyword);
    if (!target) return code;
    const [docId, term] = target;
    return `<a class="wiki-link code-wiki-link" data-doc="${escape(docId)}" data-doc-term="${escape(term)}" href="#doc/${escape(docId)}">${code}</a>`;
  }
  let selectedId = 'parameter';

  function getRoute(scenario) {
    const group = [...groups,supplement].find(item => item.id === scenario?.branch && item.cases.includes(scenario.id));
    if (!group) throw new Error('Invalid selection condition scenario');
    return ['input', group.id, scenario.id];
  }
  function renderChoice(id) {
    const [title, detail] = labels[id];
    return `<li><button type="button" class="dtree-node dtree-choice" data-selection-case="${id}" aria-pressed="false" aria-controls="selection-tree-example"><span class="dtree-step" aria-hidden="true"></span><strong>${escape(title)}</strong><span class="dtree-node-detail">${escape(detail)}</span><span class="dtree-choice-action"><span class="dtree-choice-label">예제 보기</span><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path class="dtree-choice-arrow" d="m4 6 4 4 4-4"/><path class="dtree-choice-check" d="m3 8 3 3 7-7"/></svg></span></button></li>`;
  }
  function renderGroup(group) {
    return `<section class="selection-tree-group" data-selection-group="${group.id}" aria-label="${escape(group.title)}"><div class="dtree-node selection-tree-branch"><span class="dtree-step" aria-hidden="true"></span><strong>${escape(group.title)}</strong><span class="dtree-node-detail">${escape(group.detail)}</span></div><ul class="selection-tree-cases">${group.cases.map(renderChoice).join('')}</ul></section>`;
  }
  function mount(slot) {
    slot._selectDocScenario = null;
    const scenarios = window.CodeWikiSelectionTreeData?.scenarios || [];
    if (!scenarios.length) {
      slot.textContent = '검색조건 예제를 불러오지 못했어요. 새로고침해 주세요.';
      return;
    }
    let current = scenarios.find(item => item.id === selectedId) || scenarios[0];
    slot.innerHTML = `<div class="dtree selection-tree">
      <div class="dtree-intro"><p>‘예제 보기’를 누르면 해당 경로와 구문법 코드가 나와요.</p><span class="dtree-legend"><i aria-hidden="true"></i>고른 방법</span></div>
      <p class="dtree-announcement" aria-live="polite" aria-atomic="true"></p>
      <div class="selection-tree-graph" role="group" aria-label="PARAMETERS·SELECT-OPTIONS·Radio Button 입력별 검색조건 흐름">
        <div class="selection-tree-root dtree-node is-path"><span class="dtree-step" aria-hidden="true">1</span><strong>어떤 입력을 받았나요?</strong><span class="dtree-node-detail">원본을 조회할 SELECT를 정했다면, 선언부의 입력 종류부터 확인하고 WHERE 조건을 붙여요.</span></div>
        <div class="selection-tree-groups">${groups.map(renderGroup).join('')}</div>
      </div>
      <p class="dtree-note">Radio Button도 선언할 때는 PARAMETERS ... RADIOBUTTON GROUP을 써요. 여기서는 화면에서 입력받는 방식에 따라 세 갈래로 나눴어요. 입력 종류를 확인한 뒤, 어떤 DB 필드와 어떤 방식으로 비교할지 정하세요.</p>
      <div class="selection-tree-supplement">${renderGroup(supplement)}</div>
      <div class="dtree-example" id="selection-tree-example"></div>
      <div class="dtree-detail"></div>
    </div>`;
    function select(scenario) {
      const route = getRoute(scenario);
      current = scenario;
      selectedId = scenario.id;
      slot.querySelectorAll('[data-selection-group]').forEach(group => {
        const active = group.dataset.selectionGroup === route[1];
        group.classList.toggle('is-path',active);
        group.querySelector('.selection-tree-branch').classList.toggle('is-path',active);
        group.querySelector('.dtree-step').textContent = active ? '2' : '';
      });
      slot.querySelectorAll('[data-selection-case]').forEach(button => {
        const active = button.dataset.selectionCase === scenario.id;
        button.setAttribute('aria-pressed',String(active));
        button.classList.toggle('is-path',active);
        button.parentElement.classList.toggle('is-path',active);
        button.querySelector('.dtree-step').textContent = active ? '3' : '';
        button.querySelector('.dtree-choice-label').textContent = active ? '선택한 예제' : '예제 보기';
      });
      slot.querySelector('.dtree-announcement').textContent = `${scenario.label} 선택. 아래에 설명과 코드가 나와요.`;
      // Related options aid navigation without broadening CodePlanner's keyword matches.
      const commands = scenario.keywords.concat(scenario.inputOptions || []);
      slot.querySelector('.dtree-example').innerHTML = `<div class="dtree-first-thought"><span>이럴 때 쓰는 명령어</span><ul>${commands.map(keyword=>`<li>${renderKeywordLink(keyword)}</li>`).join('')}</ul><p>${escape(scenario.hint)}</p></div><div class="dtree-example-title"><span>예제로 보기</span><h3>${escape(scenario.goal)}</h3></div><dl><div><dt>Selection Screen 입력·Program 규칙</dt><dd>${escape(scenario.input)}</dd></div><div><dt>WHERE 조건·DB 조회 결과</dt><dd>${escape(scenario.output)}</dd></div></dl>`;
      const code = window.CodeWikiApp?.renderEditorCode ? window.CodeWikiApp.renderEditorCode(scenario.code,true,false) : escape(scenario.code);
      slot.querySelector('.dtree-detail').innerHTML = `<div class="dtree-reasoning"><h3>코드 짜는 순서</h3><ol>${scenario.reasoning.map(item=>`<li>${escape(item)}</li>`).join('')}</ol></div><div class="dtree-code"><div class="dtree-code-bar"><span>구문법 · 검색조건 예제</span><button type="button" class="dtree-copy" aria-label="검색조건 예제 코드 복사">코드 복사</button></div><pre><code>${code}</code></pre><p>${escape(scenario.placement)}</p></div><div class="dtree-checks"><h3>여기서 헷갈리지 마세요</h3><ul>${scenario.checks.map(item=>`<li>${escape(item)}</li>`).join('')}</ul><p class="dtree-verification">SAP에서 직접 실행해 보지는 않았어요. 사용하는 필드와 타입을 확인해 주세요.</p></div>`;
    }
    // One handler per mounted slot; remounting replaces it instead of stacking.
    slot.onclick = async event => {
      const choice = event.target.closest?.('[data-selection-case]');
      if (choice && slot.contains(choice)) {
        const scenario = scenarios.find(item => item.id === choice.dataset.selectionCase);
        if (scenario) select(scenario);
        return;
      }
      const copy = event.target.closest?.('.dtree-copy');
      if (!copy || !slot.contains(copy)) return;
      try {
        await navigator.clipboard.writeText(current.code);
        if (copy.isConnected) copy.textContent = '복사됨';
      } catch {
        if (copy.isConnected) copy.textContent = '코드를 직접 선택해 복사하세요';
      }
    };
    slot._selectDocScenario = id => {
      const scenario = scenarios.find(item => item.id === id);
      if (!scenario) return null;
      select(scenario);
      return slot.querySelector('.dtree-example');
    };
    select(current);
  }
  window.CodeWikiSelectionTree = {getRoute, groups, supplement, mount};
  window.WIKI_WIDGETS = window.WIKI_WIDGETS || {};
  window.WIKI_WIDGETS['abap-selection-tree'] = mount;
  const block = window.WIKI_DOCS?.['abap-thinking-flow']?.sections
    ?.filter(section => section.tab === 'selection-conditions')
    .flatMap(section => section.blocks || [])
    .find(item => item.widgetId === 'abap-selection-tree');
  if (block) block.scenarios = window.CodeWikiSelectionTreeData?.scenarios || [];
})();
