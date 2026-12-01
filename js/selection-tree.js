/* Selection Screen -> WHERE. Local examples only; no queries or global listeners. */
(function () {
  'use strict';
  const groups = [
    {id:'same', title:'그대로 비교할 수 있어요', detail:'입력한 값과 DB의 칸이 같은 뜻이에요.', cases:['parameter','options','no-extension']},
    {id:'convert', title:'조건을 만들어야 해요', detail:'버튼 선택이나 연도를 DB에서 비교할 값으로 바꿔요.', cases:['radio','year','ranges']}
  ];
  const labels = {
    parameter:['값 하나를 입력했어요','PARAMETERS → ='],
    options:['여러 값·범위·제외를 골랐어요','SELECT-OPTIONS → IN'],
    'no-extension':['한 줄만 입력하게 했어요','NO-EXTENSION → 여전히 IN'],
    radio:['Radio Button을 골랐어요',"CASE 'X' → WHEN → 조건 만들기"],
    year:['출생연도로 검색해요','READ TABLE → 날짜 만들기 → BETWEEN'],
    ranges:['코드에서 조건을 정해요','RANGES → SIGN · OPTION · LOW · HIGH']
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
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
    const scenarios = window.CodeWikiSelectionTreeData?.scenarios || [];
    if (!scenarios.length) {
      slot.textContent = '검색조건 예제를 불러오지 못했어요. 새로고침해 주세요.';
      return;
    }
    let current = scenarios.find(item => item.id === selectedId) || scenarios[0];
    slot.innerHTML = `<div class="dtree selection-tree">
      <div class="dtree-intro"><p>‘예제 보기’를 누르면 해당 경로와 구문법 코드가 나와요.</p><span class="dtree-legend"><i aria-hidden="true"></i>고른 방법</span></div>
      <p class="dtree-announcement" aria-live="polite" aria-atomic="true"></p>
      <div class="selection-tree-graph" role="group" aria-label="입력한 검색조건을 WHERE에 넣는 흐름">
        <div class="selection-tree-root dtree-node is-path"><span class="dtree-step" aria-hidden="true">1</span><strong>입력한 값을 WHERE에 바로 쓸 수 있나요?</strong><span class="dtree-node-detail">항공사 코드처럼 같은 값인지, 연도 → 날짜처럼 바꿔야 하는지 보세요.</span></div>
        <div class="selection-tree-groups">${groups.map(group=>`<section class="selection-tree-group" data-selection-group="${group.id}" aria-label="${escape(group.title)}"><div class="dtree-node selection-tree-branch"><span class="dtree-step" aria-hidden="true"></span><strong>${escape(group.title)}</strong><span class="dtree-node-detail">${escape(group.detail)}</span></div><ul class="selection-tree-cases">${group.cases.map(renderChoice).join('')}</ul></section>`).join('')}</div>
      </div>
      <p class="dtree-note">NO-EXTENSION은 여러 줄을 추가하는 버튼을 숨겨요. 값 하나로 바꾸는 명령은 아니에요. 입력과 DB 값의 형식이 같으면 SELECT-OPTIONS를 그대로 IN으로 비교해요. 연도와 날짜처럼 다르면 먼저 변환하세요.</p>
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
      slot.querySelector('.dtree-example').innerHTML = `<div class="dtree-first-thought"><span>이럴 때 쓰는 명령어</span><ul>${scenario.keywords.map(keyword=>`<li><code>${escape(keyword)}</code></li>`).join('')}</ul><p>${escape(scenario.hint)}</p></div><div class="dtree-example-title"><span>예제로 보기</span><h3>${escape(scenario.goal)}</h3></div><dl><div><dt>입력한 조건</dt><dd>${escape(scenario.input)}</dd></div><div><dt>SELECT에 넣을 조건</dt><dd>${escape(scenario.output)}</dd></div></dl>`;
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
    select(current);
  }
  window.CodeWikiSelectionTree = {getRoute, groups, mount};
  window.WIKI_WIDGETS = window.WIKI_WIDGETS || {};
  window.WIKI_WIDGETS['abap-selection-tree'] = mount;
  const block = window.WIKI_DOCS?.['abap-thinking-flow']?.sections?.find(section => section.tab === 'selection-conditions')?.blocks?.find(item => item.widgetId === 'abap-selection-tree');
  if (block) block.scenarios = window.CodeWikiSelectionTreeData?.scenarios || [];
})();
