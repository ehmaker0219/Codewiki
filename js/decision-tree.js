/* Local, data-driven guide: no requests or document-level event handlers. */
(function () {
  const nodes = [
    {id:'value', title:'현재 출력 Work Area의 필드에 필요한 값이 채워져 있나요?', detail:'예: gs_output-name. DB Table에만 있고 아직 읽지 않은 값은 ‘없다’에 해당해요.'},
    {id:'ready', title:'출력 필드에 있다 → 그대로 사용', detail:'gt_output에서 gs_output으로 읽은 값이 이미 완성된 결과예요.', scenario:'ready'},
    {id:'missing', title:'출력 필드에 없다 → 어디서 구하나요?', detail:'원본 값이 있는 위치와 계산 방법을 아래에서 고르세요.'},
    {id:'table', title:'원본 행을 Table에서 읽기', detail:'DB Table에만 있는지, SELECT로 이미 Internal Table에 읽었는지 구분해요.'},
    {id:'values', title:'Work Area의 값으로 구하기', detail:'gs_output 등 Work Area에 읽어 둔 값으로 계산하거나 조건을 비교해요.'},
    {id:'function', title:'Function Module·Method로 구하기', detail:'Work Area의 값을 입력으로 보내고 반환값을 변수에 받아요.'},
    {id:'direct', title:'DB Table에서 조회하기', detail:'SELECT로 Internal Table에 읽기 → gs_output에 대입', scenario:'direct'},
    {id:'lookup', title:'Internal Table에서 한 행 찾기', detail:'READ TABLE … WITH KEY → 찾은 행을 Work Area로 받기', scenario:'lookup'},
    {id:'aggregate', title:'Internal Table의 여러 행 합산', detail:'CLEAR → LOOP AT … WHERE → ADD로 gs_output에 누적', scenario:'aggregate'},
    {id:'calculate', title:'Work Area의 필드 값 계산', detail:'+ · − · * · / → gs_output의 결과 필드에 대입', scenario:'calculate'},
    {id:'condition', title:'Work Area의 값에 따라 결과 결정', detail:'IF … ELSEIF … ELSE / CASE → gs_output의 결과 필드에 대입', scenario:'condition'},
    {id:'api', title:'Pattern으로 호출문 넣기', detail:'CALL FUNCTION / CALL METHOD → 실행 시 반환값 받기', scenario:'api'}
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
      <p class="dtree-note">DATA 선언만으로 DB Table의 값이 Work Area에 채워지지는 않아요. 아래 예제의 SELECT … INTO TABLE은 DB Table에서 Internal Table로, READ TABLE … INTO·LOOP AT … INTO는 Internal Table에서 Work Area로 값을 읽어요. 0건도 계산이 끝난 결과일 수 있으니 IS INITIAL만으로 처리 여부를 판단하지 마세요.</p>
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
