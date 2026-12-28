/* Local, data-driven guide: no requests or document-level event handlers. */
(function () {
  const nodes = [
    {id:'value', title:'조회한 원본으로 어떤 결과를 만들까요?', detail:'SELECT WHERE로 가져온 행이 계산 재료예요. 합계·비율·등급처럼 아직 없는 결과를 만드는 방법을 골라요.'},
    {id:'table', title:'계산용 테이블의 여러 행을 합쳐요', detail:'예약 한 건씩 읽어 고객별 합계·분기별 건수를 만들어요.'},
    {id:'values', title:'출력 Work Area의 값으로 구하기', detail:'gs_output에 계산 재료가 이미 있으면 별도 계산용 테이블은 필요 없어요.'},
    {id:'function', title:'Function Module·Method로 구하기', detail:'Interface의 입력·출력 타입 확인 → 맞는 변수 선언. 입력값이 DB에만 있으면 계산용 칼럼으로 가져와요.'},
    {id:'aggregate', title:'계산용 테이블의 여러 행 합산', detail:'연결키·분기 기준·계산 재료를 준비 → LOOP로 gs_output에 누적', scenario:'aggregate'},
    {id:'calculate', title:'출력 Work Area의 필드 값 계산', detail:'+ · − · * · / → gs_output의 결과 필드에 대입', scenario:'calculate'},
    {id:'condition', title:'출력 Work Area의 값에 따라 결과 결정', detail:'IF … ELSEIF … ELSE / CASE → gs_output의 결과 필드에 대입', scenario:'condition'},
    {id:'api', title:'타입 확인 → 변수 선언 → 호출', detail:'Pattern으로 찾기 · SE37에서 확인 · 헷갈리면 F8로 계산 기능 테스트', scenario:'api'}
  ];
  const branches = [
    {id:'table', scenarios:['aggregate']},
    {id:'values', scenarios:['calculate','condition']},
    {id:'function', scenarios:['api']}
  ];
  const edgeId = (from, to) => `${from}--${to}`;
  const pairs = [];
  branches.forEach(branch => {
    pairs.push(['value',branch.id]);
    branch.scenarios.forEach(id => pairs.push([branch.id,id]));
  });
  const edges = pairs.map(([from,to]) => ({id:edgeId(from,to),from,to}));
  const nodeMap = new Map(nodes.map(node => [node.id,node]));
  let selectedId = null;
  let disposeGraph = null;

  function getRoute(scenario) {
    const branch = branches.find(item => item.id === scenario?.branch && item.scenarios.includes(scenario.id));
    if (!branch || !['modify','append'].includes(scenario.persist)) {
      throw new Error('Invalid Decision Tree scenario');
    }
    const path = ['value',branch.id,scenario.id];
    return {nodes:path, edges:path.slice(1).map((to,i) => edgeId(path[i],to))};
  }

  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  // Keep command destinations explicit: the same word can mean an ABAP
  // operation or a SQL operation. Unknown commands remain escaped text.
  const keywordTargets = new Map([
    ['SELECT', ['unit-06', 'SELECT']],
    ['JOIN', ['unit-06', 'JOIN']],
    ['INNER JOIN', ['unit-06', 'JOIN']],
    ['FOR ALL ENTRIES', ['bc405-07', 'FOR ALL ENTRIES · GT_SPFLI로 SFLIGHT 조회하기']],
    ['WHERE', ['unit-06', 'WHERE']],
    ['IN', ['unit-07', 'SELECT-OPTIONS']],
    ['ADD', ['unit-03', '산술 연산']],
    ['=', ['unit-03', '변수 선언과 대입']],
    ['MOVE-CORRESPONDING', ['unit-05', 'MOVE-CORRESPONDING']],
    ['READ TABLE … WITH KEY', ['unit-05', 'READ TABLE']],
    ['sy-subrc', ['unit-03', 'sy-subrc']],
    ['+ · - · * · /', ['unit-03', '산술 연산']],
    ['IF', ['unit-03', 'IF']],
    ['CLEAR', ['unit-03', 'CLEAR']],
    ['LOOP AT … WHERE', ['unit-05', 'LOOP']],
    ['IF … ELSEIF … ELSE', ['unit-03', 'IF']],
    ['CASE', ['unit-03', 'CASE']],
    ['CALL FUNCTION / CALL METHOD', ['unit-04', 'CALL FUNCTION']],
    ['EXPORTING / IMPORTING', ['unit-04', 'EXPORTING']],
    ['SE37 · Interface', ['unit-04', 'Function Group과 Function Module']],
    ['WRITE', ['unit-03', 'WRITE']],
    ['MODIFY', ['unit-05', 'MODIFY']],
    ['APPEND', ['unit-05', 'APPEND']]
  ]);
  function renderKeywordLink(keyword, targets = keywordTargets) {
    const code = `<code>${escape(keyword)}</code>`;
    const target = targets.get(keyword);
    if (!target) return code;
    const [docId, term] = target;
    return `<a class="wiki-link code-wiki-link" data-doc="${escape(docId)}" data-doc-term="${escape(term)}" href="#doc/${escape(docId)}">${code}</a>`;
  }
  function renderTablePlan(plan) {
    if (!plan?.rows?.length) return '';
    return `<section class="dtree-table-plan" aria-label="계산용 테이블의 칼럼 정하기"><h3>선언·SELECT 전에, 계산용 칼럼부터 정하기</h3>
      <p class="dtree-table-plan-flow">코드를 작성할 때: 출력할 결과 확인 → 계산 방법 선택 → 원본·연결 키·계산 재료를 칼럼으로 준비. 실행할 때는 검색조건에 맞는 원본을 SELECT로 가져온 다음 계산해요.</p>
      <table><thead><tr><th scope="col">확인할 것</th><th scope="col">이 예제에서 정할 것</th></tr></thead><tbody>${plan.rows.map(([question,answer])=>`<tr><th scope="row">${escape(question)}</th><td>${escape(answer)}</td></tr>`).join('')}</tbody></table>
      <p class="dtree-table-plan-note">${escape(plan.decision)}</p><p class="dtree-table-plan-next"><strong>Program 작성 순서</strong> ${escape(plan.next)}</p></section>`;
  }
  function renderExample(scenario) {
    const thought = scenario.firstThought;
    const keywords = thought?.keywords?.length ? `<div class="dtree-first-thought"><span>이럴 때 쓰는 명령어</span><ul>${thought.keywords.map(keyword=>`<li>${renderKeywordLink(keyword)}</li>`).join('')}</ul>${thought.hint ? `<p>${escape(thought.hint)}</p>` : ''}</div>` : '';
    return `${keywords}<div class="dtree-example-title"><span>예제로 보기</span><h3>${escape(scenario.goal)}</h3></div><dl><div><dt>원본 값과 저장 위치</dt><dd>${escape(scenario.input)}</dd></div><div><dt>조회·처리 후 담을 결과</dt><dd>${escape(scenario.output)}</dd></div></dl>`;
  }
  function renderDetails(scenario, calculation = false) {
    const highlightedCode = renderCode(scenario.code);
    const functionGuide = calculation && ['calculate','api'].includes(scenario.id)
      ? '<p class="dtree-function-guide"><a class="wiki-link" data-doc="abap-thinking-flow" data-doc-tab="data-calculation" data-doc-term="Function Module 계산 · 타입 확인과 변수 선언" href="#doc/abap-thinking-flow/data-calculation">Function Module로 계산한다면: 타입 확인·F8 테스트·변수 선언 보기 →</a></p>' : '';
    return `${calculation ? renderTablePlan(scenario.tablePlan) : ''}${functionGuide}<div class="dtree-reasoning"><h3>코드 짜는 순서</h3><ol>${scenario.reasoning.map(item=>`<li>${escape(item)}</li>`).join('')}</ol></div>
      <div class="dtree-code"><div class="dtree-code-bar"><span>구문법 · 이 부분의 코드</span><button type="button" class="dtree-copy" aria-label="현재 예시 코드 복사">코드 복사</button></div><pre><code>${highlightedCode}</code></pre><p>${escape(scenario.placement)}</p></div>
      <div class="dtree-checks"><h3>다 썼다면 확인하세요</h3><ul>${scenario.checks.map(item=>`<li>${escape(item)}</li>`).join('')}</ul><p class="dtree-verification">SAP에서 직접 실행해 보지는 않았어요. 사용하는 시스템의 타입과 Interface를 확인해 주세요.</p></div>`;
  }
  function renderCode(code) {
    return window.CodeWikiApp?.renderEditorCode ? window.CodeWikiApp.renderEditorCode(code,true,false) : escape(code);
  }
  // One handler per mounted slot; remounting replaces it instead of stacking.
  function bindScenarioEvents(slot, scenarios, select, getCurrent, [selector, key] = ['[data-scenario]','scenario']) {
    slot.onclick = async event => {
      const choice = event.target.closest?.(selector);
      if (choice && slot.contains(choice)) {
        const scenario = scenarios.find(s=>s.id === choice.dataset[key]);
        if (scenario) select(scenario);
        return;
      }
      const copy = event.target.closest?.('.dtree-copy');
      if (!copy || !slot.contains(copy)) return;
      try {
        await navigator.clipboard.writeText(getCurrent().code);
        if (copy.isConnected) copy.textContent = '복사됨';
      } catch {
        if (copy.isConnected) copy.textContent = '코드를 직접 선택해 복사하세요';
      }
    };
    slot._selectDocScenario = id => {
      const scenario = scenarios.find(item=>item.id === id);
      if (!scenario) return null;
      select(scenario);
      return slot.querySelector('.dtree-example');
    };
  }
  function renderNode(id) {
    const node = nodeMap.get(id);
    const tag = node.scenario ? 'button' : 'div';
    const action = node.scenario ? ` type="button" data-scenario="${node.scenario}" aria-pressed="false" aria-controls="dtree-selected-example"` : '';
    const affordance = node.scenario ? '<span class="dtree-choice-action"><span class="dtree-choice-label">예제 보기</span><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path class="dtree-choice-arrow" d="m4 6 4 4 4-4"/><path class="dtree-choice-check" d="m3 8 3 3 7-7"/></svg></span>' : '';
    return `<${tag} class="dtree-node${node.scenario ? ' dtree-choice' : ''}" data-node-id="${id}"${action}><span class="dtree-step" aria-hidden="true"></span><strong>${escape(node.title)}</strong><span class="dtree-node-detail">${escape(node.detail)}</span>${affordance}</${tag}>`;
  }
  function renderFork() {
    return '<div class="dtree-rail" aria-hidden="true"></div>';
  }
  function renderGraph() {
    return `<div class="dtree-graph-scroll" role="region" aria-label="Decision Tree 전체 흐름" tabindex="0"><div class="dtree-graph">
      <div class="dtree-common">${renderNode('value')}</div>
      ${renderFork()}
      <div class="dtree-branches">${branches.map(branch=>`<div class="dtree-branch">${renderNode(branch.id)}<div class="dtree-actions">${branch.scenarios.map(renderNode).join('')}</div></div>`).join('')}</div>
      <svg class="dtree-connectors" aria-hidden="true" focusable="false">${edges.map(edge=>`<path data-edge-id="${edge.id}"/>`).join('')}</svg>
    </div></div>`;
  }

  // One unscaled SVG connects actual card bounds. Child actions connect from
  // the side so a branch never runs through another action's text.
  function connectGraph(graph) {
    const svg = graph.querySelector('.dtree-connectors');
    const cards = new Map([...graph.querySelectorAll('[data-node-id]')].map(card=>[card.dataset.nodeId,card]));
    const paths = new Map([...svg.querySelectorAll('[data-edge-id]')].map(path=>[path.dataset.edgeId,path]));
    const frame = window.requestAnimationFrame?.bind(window) || (callback=>setTimeout(callback,16));
    const cancelFrame = window.cancelAnimationFrame?.bind(window) || clearTimeout;
    let pendingFrame = null, observer = null, visibilityObserver = null, disposed = false;

    function dispose() {
      if (disposed) return;
      disposed = true;
      observer?.disconnect();
      visibilityObserver?.disconnect();
      if (pendingFrame !== null) cancelFrame(pendingFrame);
      if (!observer) window.removeEventListener?.('resize',schedule);
      if (disposeGraph === dispose) disposeGraph = null;
    }
    function draw() {
      pendingFrame = null;
      if (!graph.isConnected) { dispose(); return; }
      const bounds = graph.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const positions = new Map([...cards].map(([id,card])=> {
        const rect = card.getBoundingClientRect();
        return [id,{x:rect.left-bounds.left+rect.width/2,left:rect.left-bounds.left,top:rect.top-bounds.top,bottom:rect.bottom-bounds.top,mid:rect.top-bounds.top+rect.height/2}];
      }));
      svg.setAttribute('width',String(bounds.width));
      svg.setAttribute('height',String(bounds.height));
      for (const edge of edges) {
        const from = positions.get(edge.from), to = positions.get(edge.to);
        const y = (from.bottom+to.top)/2;
        const isAction = branches.some(branch=>branch.id === edge.from);
        const d = isAction
          ? `M${from.left+8} ${from.bottom}V${to.mid}H${to.left}`
          : `M${from.x} ${from.bottom}V${y}H${to.x}V${to.top}`;
        paths.get(edge.id).setAttribute('d',d);
      }
    }
    function schedule() {
      if (disposed || pendingFrame !== null) return;
      pendingFrame = frame(draw);
    }
    if (typeof window.ResizeObserver === 'function') {
      observer = new window.ResizeObserver(schedule);
      observer.observe(graph);
    } else {
      // Older browsers: redraw on resize and when this document section is
      // revealed. These listeners are removed on remount or disconnection.
      window.addEventListener?.('resize',schedule);
      if (typeof window.MutationObserver === 'function') {
        visibilityObserver = new window.MutationObserver(schedule);
        visibilityObserver.observe(graph.closest('.doc-section') || graph,{attributes:true,attributeFilter:['hidden','style','class']});
      }
    }
    schedule();
    return {schedule,dispose};
  }
  function mount(slot) {
    disposeGraph?.();
    slot._selectDocScenario = null;
    const scenarios = window.CodeWikiDecisionTreeData?.scenarios || [];
    if (!scenarios.length) {
      slot.textContent = 'Decision Tree 예시를 불러오지 못했습니다. 새로고침해 주세요.';
      return;
    }
    let current = scenarios.find(s=>s.id === selectedId) || scenarios[0];
    slot.innerHTML = `<div class="dtree">
      <div class="dtree-intro"><p>‘예제 보기’가 있는 칸을 눌러보세요. 아래에 설명과 코드가 나와요.</p><span class="dtree-legend"><i aria-hidden="true"></i>고른 방법</span></div>
      <p class="dtree-announcement" aria-live="polite" aria-atomic="true"></p>
      ${renderGraph()}
      <p class="dtree-note">gt_output은 화면에 보여줄 결과를 담는 출력용 테이블, gs_output은 출력 한 행을 채우는 Work Area예요. 계산용 테이블은 그 결과를 찾거나 계산할 재료를 담아요. 예제의 gt_bookings·gt_routes가 그 역할이고, 다른 예제의 gt_data와 역할은 같아도 변수 이름은 달라요. DATA 선언만으로 DB 원본이 채워지지는 않아요. 0건도 계산이 끝난 결과일 수 있으니 IS INITIAL만으로 처리 여부를 판단하지 마세요.</p>
      <div class="dtree-result"></div>
      <div class="dtree-example" id="dtree-selected-example"></div>
      <div class="dtree-detail"></div>
    </div>`;
    const graph = connectGraph(slot.querySelector('.dtree-graph'));
    disposeGraph = graph.dispose;

    function select(scenario) {
      current = scenario;
      selectedId = scenario.id;
      const route = getRoute(scenario);
      const activeNodes = new Set(route.nodes), activeEdges = new Set(route.edges);
      slot.querySelectorAll('[data-scenario]').forEach(button => {
        const selected = button.dataset.scenario === scenario.id;
        button.setAttribute('aria-pressed',String(selected));
        button.querySelector('.dtree-choice-label').textContent = selected ? '선택한 예제' : '예제 보기';
      });
      slot.querySelectorAll('[data-node-id]').forEach(node => {
        const active = activeNodes.has(node.dataset.nodeId);
        node.classList.toggle('is-path',active);
        node.querySelector('.dtree-step').textContent = active ? String(route.nodes.indexOf(node.dataset.nodeId)+1) : '';
      });
      slot.querySelectorAll('[data-edge-id]').forEach(edge => edge.classList.toggle('is-path',activeEdges.has(edge.dataset.edgeId)));
      const connectors = slot.querySelector('.dtree-connectors');
      connectors.querySelectorAll('.is-path').forEach(path=>connectors.append(path));
      slot.querySelector('.dtree-announcement').textContent = `${scenario.label} 선택. ${route.nodes.length}개 칸에 순서를 표시했어요. 아래에서 예제를 볼 수 있어요.`;
      slot.querySelector('.dtree-result').innerHTML = `<strong>gs_output에 결과를 채운 뒤</strong><span>${scenario.persist === 'modify' ? `${renderKeywordLink('MODIFY')}로 현재 LOOP가 읽은 gt_output의 행에 반영` : `${renderKeywordLink('APPEND')}로 gs_output의 내용을 gt_output에 새 행으로 추가`} → 완성된 gt_output을 화면에 표시. 이 예제의 MODIFY·APPEND는 DB Table을 변경하지 않아요.</span>`;
      slot.querySelector('.dtree-example').innerHTML = renderExample(scenario);
      slot.querySelector('.dtree-detail').innerHTML = renderDetails(scenario,true);
      graph.schedule();
    }
    bindScenarioEvents(slot,scenarios,select,()=>current);
    select(current);
  }
  let selectedInsertionId = null;
  function mountInsertion(slot) {
    slot._selectDocScenario = null;
    const scenarios = window.CodeWikiInsertionTreeData?.scenarios || [];
    if (!scenarios.length) {
      slot.textContent = '데이터 삽입 예시를 불러오지 못했습니다. 새로고침해 주세요.';
      return;
    }
    let current = scenarios.find(item=>item.id === selectedInsertionId) || scenarios[0];
    slot.innerHTML = `<div class="dtree insertion-tree">
      <div class="dtree-intro"><p>가져올 DB Table과 칼럼을 정한 뒤, 검색조건 탭에서 어떤 행을 가져올지 정해요. 아래 버튼에서는 조회 예제를 볼 수 있어요.</p></div>
      <p class="dtree-announcement" aria-live="polite" aria-atomic="true"></p>
      <div class="insertion-tree-diagram" role="group" aria-label="DB 원본 확인부터 조회까지">
        <div class="dtree-node insertion-tree-root"><strong>DB Table에 있는 칼럼(값)인가?</strong><span class="dtree-node-detail">이름·날짜처럼 DB에 저장된 원본인지, 총합·등급처럼 새로 구할 결과인지 확인해요.</span></div>
        <div class="insertion-tree-branches">
          <section class="insertion-tree-branch"><h3>있다 → 가져올 DB Table 정하기</h3><p>한 DB Table에 있나요, 여러 DB Table에 나뉘어 있나요?</p>
            ${scenarios.map(scenario=>`<button type="button" class="dtree-node dtree-choice" data-scenario="${escape(scenario.id)}" aria-pressed="false" aria-controls="insertion-selected-example"><strong>${escape(scenario.label)}</strong><span class="dtree-choice-action"><span class="dtree-choice-label">예제 보기</span><span aria-hidden="true">↓</span></span></button>`).join('')}
            <div class="insertion-tree-followup"><span aria-hidden="true">↓</span><p>가져올 원본을 정했나요? 이제 고객 ID·날짜 등 검색조건을 WHERE에 연결해요.</p><a class="wiki-link insertion-tree-next" data-doc="abap-thinking-flow" data-doc-tab="selection-conditions" data-doc-term="검색조건 · Decision Tree" href="#doc/abap-thinking-flow/selection-conditions">다음: 검색조건 정하기 →</a></div>
          </section>
          <section class="insertion-tree-branch"><h3>없다 → 필요한 원본으로 계산하기</h3><p>총 Mileage·분기별 건수·등급은 원본 칼럼을 그대로 가져오는 것만으로 완성되지 않아요. 계산에 필요한 원본을 정하고 조회한 뒤 결과를 만들어요.</p><a class="wiki-link insertion-tree-next" data-doc="abap-thinking-flow" data-doc-tab="data-calculation" data-doc-term="데이터 계산 · Decision Tree" href="#doc/abap-thinking-flow/data-calculation">데이터 계산으로 이동 →</a></section>
        </div>
      </div>
      <p class="dtree-note">SELECT의 WHERE로 조건에 맞는 행만 가져와요. 원본 조건을 나중에 걸려고 모든 행을 먼저 가져오지 않아요. 조회 결과가 이미 최종 결과라면 그대로 출력할 수 있어요.</p>
      <div class="dtree-example" id="insertion-selected-example"></div>
      <div class="dtree-detail"></div>
    </div>`;
    function select(scenario) {
      current = scenario;
      selectedInsertionId = scenario.id;
      slot.querySelectorAll('[data-scenario]').forEach(button=> {
        const selected = button.dataset.scenario === scenario.id;
        button.setAttribute('aria-pressed',String(selected));
        button.querySelector('.dtree-choice-label').textContent = selected ? '선택한 예제' : '예제 보기';
      });
      slot.querySelector('.dtree-announcement').textContent = `${scenario.label} 선택. 아래에서 설명과 코드를 볼 수 있어요.`;
      slot.querySelector('.dtree-example').innerHTML = renderExample(scenario);
      slot.querySelector('.dtree-detail').innerHTML = renderDetails(scenario);
    }
    bindScenarioEvents(slot,scenarios,select,()=>current);
    select(current);
  }
  window.CodeWikiDecisionTree = {getRoute, nodes, edges, branches, mount, escape, renderKeywordLink, renderCode, bindScenarioEvents};
  window.CodeWikiInsertionTree = {mount:mountInsertion};
  window.WIKI_WIDGETS = window.WIKI_WIDGETS || {};
  window.WIKI_WIDGETS['abap-decision-tree'] = mountInsertion;
  window.WIKI_WIDGETS['abap-calculation-tree'] = mount;
  // Include the same examples in the document's full-text index without
  // duplicating their visible content. The generic widget renderer ignores it.
  const datasets = new Map([
    ['abap-decision-tree',window.CodeWikiInsertionTreeData],
    ['abap-calculation-tree',window.CodeWikiDecisionTreeData]
  ]);
  for (const section of window.WIKI_DOCS?.['abap-thinking-flow']?.sections || []) {
    for (const block of section.blocks || []) {
      const data = datasets.get(block.widgetId);
      if (data) block.scenarios = data.scenarios || [];
    }
  }
})();
