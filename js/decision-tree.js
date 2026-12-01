/* Local, data-driven guide: no requests or document-level event handlers. */
(function () {
  const nodes = [
    {id:'value', title:'필요한 값이 이미 들어 있나요?', detail:'지금 채우려는 칸을 기준으로 보세요.'},
    {id:'ready', title:'있다 → 그대로 쓰기', detail:'다시 찾거나 계산할 필요가 없어요.', scenario:'ready'},
    {id:'missing', title:'없다 → 어떻게 구할까요?', detail:'아래에서 맞는 방법을 골라보세요.'},
    {id:'table', title:'다른 Table에서 찾기', detail:'DB나 읽어 둔 Internal Table에 값이 있어요.'},
    {id:'values', title:'지금 가진 값으로 구하기', detail:'계산하거나 조건을 비교하면 구할 수 있어요.'},
    {id:'function', title:'만들어진 기능 쓰기', detail:'필요한 Function Module·Method가 있어요.'},
    {id:'direct', title:'DB에서 가져오기', detail:'SELECT → =', scenario:'direct'},
    {id:'lookup', title:'한 건 찾기', detail:'READ TABLE … WITH KEY', scenario:'lookup'},
    {id:'aggregate', title:'여러 건 합치기', detail:'CLEAR → LOOP AT … WHERE → ADD', scenario:'aggregate'},
    {id:'calculate', title:'계산하기', detail:'+ · − · * · /', scenario:'calculate'},
    {id:'condition', title:'조건으로 정하기', detail:'IF … ELSEIF … ELSE / CASE', scenario:'condition'},
    {id:'api', title:'Pattern으로 불러오기', detail:'CALL FUNCTION / CALL METHOD', scenario:'api'}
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
      <p class="dtree-note">칸만 만들어 둔 것과 값을 채운 것은 달라요. 다만 예약이 0건인 것처럼 0도 맞는 답일 수 있으니, IS INITIAL만 보고 값이 없다고 판단하지 마세요. 방법을 모르겠다면 문제에서 준 값과 조건을 다시 보세요.</p>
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
        ? '<strong>그다음에는?</strong><span>이미 채워진 값을 그대로 보여주면 돼요. 다시 계산하거나 MODIFY하지 않아도 돼요.</span>'
        : `<strong>값을 구했다면</strong><span>gs_output에 넣기 → ${scenario.persist === 'modify' ? '<code>MODIFY</code>로 gt_output의 원래 줄 바꾸기' : '<code>APPEND</code>로 gt_output에 새 줄 넣기'} → 화면에 보여주기</span>`;
      const firstThought = scenario.firstThought;
      const thoughtHtml = firstThought?.keywords?.length ? `<div class="dtree-first-thought"><span>이럴 때 쓰는 명령어</span><ul>${firstThought.keywords.map(keyword=>`<li><code>${escape(keyword)}</code></li>`).join('')}</ul>${firstThought.hint ? `<p>${escape(firstThought.hint)}</p>` : ''}</div>` : '';
      slot.querySelector('.dtree-example').innerHTML = `${thoughtHtml}<div class="dtree-example-title"><span>예제로 보기</span><h3>${escape(scenario.goal)}</h3></div><dl><div><dt>지금 있는 값</dt><dd>${escape(scenario.input)}</dd></div><div><dt>채울 값</dt><dd>${escape(scenario.output)}</dd></div></dl>`;
      const highlightedCode = window.CodeWikiApp?.renderEditorCode ? window.CodeWikiApp.renderEditorCode(scenario.code,true,false) : escape(scenario.code);
      slot.querySelector('.dtree-detail').innerHTML = `<div class="dtree-reasoning"><h3>코드 짜는 순서</h3><ol>${scenario.reasoning.map(item=>`<li>${escape(item)}</li>`).join('')}</ol></div>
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
