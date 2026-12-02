/* Local, data-driven guide: no requests or document-level event handlers. */
(function () {
  const nodes = [
    {id:'value', title:'출력 Work Area gs_output에 필요한 결과가 채워져 있나요?', detail:'출력용 테이블은 gt_output이에요. DB Table에만 있고 아직 읽지 않은 값은 ‘없다’에 해당해요.'},
    {id:'ready', title:'출력 Work Area에 있다 → 그대로 사용', detail:'출력용 gt_output에서 gs_output으로 읽은 값이 이미 완성된 결과예요.', scenario:'ready'},
    {id:'missing', title:'출력 Work Area에 없다 → 어디서 구하나요?', detail:'원본 위치와 계산 방법을 고른 뒤, 선언·SELECT 전에 계산용 테이블에 담을 칼럼을 정해요.'},
    {id:'table', title:'DB 원본 또는 계산용 테이블에서 찾기', detail:'아직 조회 전이면 DB 원본에서 가져올 칼럼을 정해요. 이미 조회했다면 계산용 테이블에서 읽어요.'},
    {id:'values', title:'출력 Work Area의 값으로 구하기', detail:'gs_output에 계산 재료가 이미 있으면 별도 계산용 테이블은 필요 없어요.'},
    {id:'function', title:'Function Module·Method로 구하기', detail:'Interface의 입력·출력 타입 확인 → 맞는 변수 선언. 입력값이 DB에만 있으면 계산용 칼럼으로 가져와요.'},
    {id:'direct', title:'DB 원본을 출력용 테이블에 가져오기', detail:'SELECT → 출력용 gt_output. 그대로 가져올 때는 계산용 테이블을 생략할 수 있어요.', scenario:'direct'},
    {id:'lookup', title:'계산용 테이블에서 한 행 찾기', detail:'출력 행과 연결할 키로 READ TABLE → gs_output의 빈 필드 채우기', scenario:'lookup'},
    {id:'aggregate', title:'계산용 테이블의 여러 행 합산', detail:'연결키·분기 기준·계산 재료를 준비 → LOOP로 gs_output에 누적', scenario:'aggregate'},
    {id:'calculate', title:'출력 Work Area의 필드 값 계산', detail:'+ · − · * · / → gs_output의 결과 필드에 대입', scenario:'calculate'},
    {id:'condition', title:'출력 Work Area의 값에 따라 결과 결정', detail:'IF … ELSEIF … ELSE / CASE → gs_output의 결과 필드에 대입', scenario:'condition'},
    {id:'api', title:'타입 확인 → 변수 선언 → 호출', detail:'Pattern으로 찾기 · SE37에서 확인 · 헷갈리면 F8로 계산 기능 테스트', scenario:'api'}
  ];
  const branches = [
    {id:'table', scenarios:['direct','lookup','aggregate']},
    {id:'values', scenarios:['calculate','condition']},
    {id:'function', scenarios:['api']}
  ];
  const edgeId = (from, to) => `${from}--${to}`;
  const pairs = [['value','ready'],['value','missing']];
  branches.forEach(branch => {
    pairs.push(['missing',branch.id]);
    branch.scenarios.forEach(id => pairs.push([branch.id,id]));
  });
  const edges = pairs.map(([from,to]) => ({id:edgeId(from,to),from,to}));
  const nodeMap = new Map(nodes.map(node => [node.id,node]));
  let selectedId = null;
  let disposeGraph = null;

  function getRoute(scenario) {
    const ready = scenario?.id === 'ready' && scenario.branch === 'ready' && scenario.persist === 'none';
    const branch = branches.find(item => item.id === scenario?.branch && item.scenarios.includes(scenario.id));
    if (!ready && (!branch || !['modify','append'].includes(scenario.persist))) {
      throw new Error('Invalid Decision Tree scenario');
    }
    const path = ready ? ['value','ready'] : ['value','missing',branch.id,scenario.id];
    return {nodes:path, edges:path.slice(1).map((to,i) => edgeId(path[i],to))};
  }

  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  // Keep command destinations explicit: the same word can mean an ABAP
  // operation or a SQL operation. Unknown commands remain escaped text.
  const keywordTargets = new Map([
    ['SELECT', ['unit-06', 'SELECT']],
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
  function renderKeywordLink(keyword) {
    const code = `<code>${escape(keyword)}</code>`;
    const target = keywordTargets.get(keyword);
    if (!target) return code;
    const [docId, term] = target;
    return `<a class="wiki-link code-wiki-link" data-doc="${escape(docId)}" data-doc-term="${escape(term)}" href="#doc/${escape(docId)}">${code}</a>`;
  }
  function renderTablePlan(plan) {
    if (!plan?.rows?.length) return '';
    return `<section class="dtree-table-plan" aria-label="계산용 테이블의 칼럼 정하기"><h3>선언·SELECT 전에, 계산용 칼럼부터 정하기</h3>
      <p class="dtree-table-plan-flow">Program을 작성할 때: 출력할 필드 확인 → gs_output에 결과가 있는지 확인 → 원본·계산 방법 선택 → 필요한 계산용 칼럼 결정. 이미 조회한 값은 다시 조회하지 않아요.</p>
      <table><thead><tr><th scope="col">확인할 것</th><th scope="col">이 예제에서 정할 것</th></tr></thead><tbody>${plan.rows.map(([question,answer])=>`<tr><th scope="row">${escape(question)}</th><td>${escape(answer)}</td></tr>`).join('')}</tbody></table>
      <p class="dtree-table-plan-note">${escape(plan.decision)}</p><p class="dtree-table-plan-next"><strong>Program 작성 순서</strong> ${escape(plan.next)}</p></section>`;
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
      <div class="dtree-source-branches">${renderNode('ready')}${renderNode('missing')}</div>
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
        // Route below both source cards, including the taller example button.
        const sourceBottom = edge.from === 'missing' ? Math.max(from.bottom,positions.get('ready').bottom) : from.bottom;
        const y = (sourceBottom+to.top)/2;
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
      <p class="dtree-note">gt_output은 화면에 보여줄 결과를 담는 출력용 테이블, gs_output은 출력 한 행을 채우는 Work Area예요. 계산용 테이블은 그 결과를 찾거나 계산할 재료를 담아요. 예제의 gt_carriers·gt_bookings·gt_routes가 그 역할이고, 다른 예제의 gt_data와 역할은 같아도 변수 이름은 달라요. DATA 선언만으로 DB 원본이 채워지지는 않아요. 0건도 계산이 끝난 결과일 수 있으니 IS INITIAL만으로 처리 여부를 판단하지 마세요.</p>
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
      slot.querySelector('.dtree-result').innerHTML = scenario.persist === 'none'
        ? '<strong>출력할 값이 완성됐다면</strong><span>gt_output의 각 행을 gs_output으로 읽어 화면에 표시해요. 값을 바꾸지 않으므로 MODIFY는 필요 없어요.</span>'
        : `<strong>gs_output에 결과를 채운 뒤</strong><span>${scenario.persist === 'modify' ? `${renderKeywordLink('MODIFY')}로 현재 LOOP가 읽은 gt_output의 행에 반영` : `${renderKeywordLink('APPEND')}로 gs_output의 내용을 gt_output에 새 행으로 추가`} → 완성된 gt_output을 화면에 표시. 이 예제의 MODIFY·APPEND는 DB Table을 변경하지 않아요.</span>`;
      const firstThought = scenario.firstThought;
      const thoughtHtml = firstThought?.keywords?.length ? `<div class="dtree-first-thought"><span>이럴 때 쓰는 명령어</span><ul>${firstThought.keywords.map(keyword=>`<li>${renderKeywordLink(keyword)}</li>`).join('')}</ul>${firstThought.hint ? `<p>${escape(firstThought.hint)}</p>` : ''}</div>` : '';
      slot.querySelector('.dtree-example').innerHTML = `${thoughtHtml}<div class="dtree-example-title"><span>예제로 보기</span><h3>${escape(scenario.goal)}</h3></div><dl><div><dt>원본 값과 저장 위치</dt><dd>${escape(scenario.input)}</dd></div><div><dt>gt_output에 담을 결과</dt><dd>${escape(scenario.output)}</dd></div></dl>`;
      const highlightedCode = window.CodeWikiApp?.renderEditorCode ? window.CodeWikiApp.renderEditorCode(scenario.code,true,false) : escape(scenario.code);
      const functionGuide = ['calculate', 'api'].includes(scenario.id)
        ? '<p class="dtree-function-guide"><a class="wiki-link" data-doc="abap-thinking-flow" data-doc-tab="decision-tree" data-doc-term="Function Module 계산 · 타입 확인과 변수 선언" href="#doc/abap-thinking-flow/decision-tree">Function Module로 계산한다면: 타입 확인·F8 테스트·변수 선언 보기 →</a></p>' : '';
      slot.querySelector('.dtree-detail').innerHTML = `${renderTablePlan(scenario.tablePlan)}${functionGuide}<div class="dtree-reasoning"><h3>코드 짜는 순서</h3><ol>${scenario.reasoning.map(item=>`<li>${escape(item)}</li>`).join('')}</ol></div>
        <div class="dtree-code"><div class="dtree-code-bar"><span>구문법 · 이 부분의 코드</span><button type="button" class="dtree-copy" aria-label="현재 예시 코드 복사">코드 복사</button></div><pre><code>${highlightedCode}</code></pre><p>${escape(scenario.placement)}</p></div>
        <div class="dtree-checks"><h3>다 썼다면 확인하세요</h3><ul>${scenario.checks.map(item=>`<li>${escape(item)}</li>`).join('')}</ul><p class="dtree-verification">SAP에서 직접 실행해 보지는 않았어요. 사용하는 시스템의 타입과 Interface를 확인해 주세요.</p></div>`;
      graph.schedule();
    }
    slot.onclick = async event => {
      const choice = event.target.closest?.('[data-scenario]');
      if (choice && slot.contains(choice)) {
        const scenario = scenarios.find(s=>s.id === choice.dataset.scenario);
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
  window.CodeWikiDecisionTree = {getRoute, nodes, edges, branches, mount};
  window.WIKI_WIDGETS = window.WIKI_WIDGETS || {};
  window.WIKI_WIDGETS['abap-decision-tree'] = mount;
  // Include the same examples in the document's full-text index without
  // duplicating their visible content. The generic widget renderer ignores it.
  const section = window.WIKI_DOCS?.['abap-thinking-flow']?.sections?.find(item => item.tab === 'decision-tree');
  const block = section?.blocks?.find(item => item.widgetId === 'abap-decision-tree');
  if (block) block.scenarios = window.CodeWikiDecisionTreeData?.scenarios || [];
})();
