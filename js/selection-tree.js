/* Selection Screen -> WHERE. Local examples only; no queries or global listeners. */
(function () {
  'use strict';
  const groups = [
    {id:'same', title:'DB 필드와 입력값을 그대로 비교해요', detail:'Selection Screen의 입력값과 DB Table 필드의 의미·형식이 같아요.', cases:['parameter','options','no-extension']},
    {id:'convert', title:'DB 필드에 맞는 조건을 먼저 만들어요', detail:'Radio Button 선택·입력 연도·Program 규칙을 WHERE에서 사용할 조건으로 바꿔요.', cases:['radio','year','ranges']}
  ];
  const labels = {
    parameter:['입력 코드와 DB 코드가 같은 행을 찾아요','코드 완전 일치 → WHERE의 ='],
    options:['입력한 포함·제외 조건을 DB 조회에 써요','SELECT-OPTIONS 조건 목록 → IN'],
    'no-extension':['Selection Screen에서 조건 한 줄만 받아요','NO-EXTENSION → 조건 목록은 IN'],
    radio:['선택한 Radio Button을 DB 코드로 바꿔요',"CASE 'X' → Range에 조건 APPEND → IN"],
    year:['입력 연도를 DB 날짜 범위로 바꿔요','연도 조건 READ TABLE → 날짜 만들기 → BETWEEN'],
    ranges:['Program에서 DB 조회 조건을 정해요','RANGES에 조건 작성 → IN']
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  // Here '=' is a WHERE comparison, not an assignment to a Work Area.
  const keywordTargets = new Map([
    ['PARAMETERS', ['unit-07', 'PARAMETERS']],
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
  let selectedId = 'year';

  function getRoute(scenario) {
    const group = groups.find(item => item.id === scenario?.branch && item.cases.includes(scenario.id));
    if (!group) throw new Error('Invalid selection condition scenario');
    return ['input', group.id, scenario.id];
  }
  function renderChoice(id) {
    const [title, detail] = labels[id];
    return `<li><button type="button" class="dtree-node dtree-choice" data-selection-case="${id}" aria-pressed="false" aria-controls="selection-tree-example"><span class="dtree-step" aria-hidden="true"></span><strong>${escape(title)}</strong><span class="dtree-node-detail">${escape(detail)}</span><span class="dtree-choice-action"><span class="dtree-choice-label">예제 보기</span><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path class="dtree-choice-arrow" d="m4 6 4 4 4-4"/><path class="dtree-choice-check" d="m3 8 3 3 7-7"/></svg></span></button></li>`;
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
      <div class="selection-tree-graph" role="group" aria-label="Selection Screen 입력과 Program 규칙을 DB 조회 조건으로 만드는 흐름">
        <div class="selection-tree-root dtree-node is-path"><span class="dtree-step" aria-hidden="true">1</span><strong>DB Table을 조회할 검색조건은 어떻게 만들까요?</strong><span class="dtree-node-detail">비교할 DB 필드를 먼저 정하고, Selection Screen의 입력값을 그대로 쓸지 변환할지 확인해요. 직접 입력받지 않는 조건은 Program에서 만들어요.</span></div>
        <div class="selection-tree-groups">${groups.map(group=>`<section class="selection-tree-group" data-selection-group="${group.id}" aria-label="${escape(group.title)}"><div class="dtree-node selection-tree-branch"><span class="dtree-step" aria-hidden="true"></span><strong>${escape(group.title)}</strong><span class="dtree-node-detail">${escape(group.detail)}</span></div><ul class="selection-tree-cases">${group.cases.map(renderChoice).join('')}</ul></section>`).join('')}</div>
      </div>
      <p class="dtree-note">SELECT는 WHERE 조건을 만족하는 DB Table의 행을 읽어 결과 Internal Table(gt_output)에 담아요. SELECT-OPTIONS·Range에는 조회 결과가 아니라 검색조건이 들어 있어요. NO-EXTENSION을 붙여도 조건 목록이므로 IN으로 비교해요. 입력 연도와 DB 날짜처럼 의미·형식이 다르면 먼저 조건을 변환하세요.</p>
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
      slot.querySelector('.dtree-example').innerHTML = `<div class="dtree-first-thought"><span>이럴 때 쓰는 명령어</span><ul>${scenario.keywords.map(keyword=>`<li>${renderKeywordLink(keyword)}</li>`).join('')}</ul><p>${escape(scenario.hint)}</p></div><div class="dtree-example-title"><span>예제로 보기</span><h3>${escape(scenario.goal)}</h3></div><dl><div><dt>Selection Screen 입력·Program 규칙</dt><dd>${escape(scenario.input)}</dd></div><div><dt>WHERE 조건·DB 조회 결과</dt><dd>${escape(scenario.output)}</dd></div></dl>`;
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
  window.CodeWikiSelectionTree = {getRoute, groups, mount};
  window.WIKI_WIDGETS = window.WIKI_WIDGETS || {};
  window.WIKI_WIDGETS['abap-selection-tree'] = mount;
  const block = window.WIKI_DOCS?.['abap-thinking-flow']?.sections?.find(section => section.tab === 'selection-conditions')?.blocks?.find(item => item.widgetId === 'abap-selection-tree');
  if (block) block.scenarios = window.CodeWikiSelectionTreeData?.scenarios || [];
})();
