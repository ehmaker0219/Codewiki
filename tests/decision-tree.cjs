const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ctx = {window: {}};
for (const name of ['data','class-notes','exam-reviews','lesson-days','textbook','example-notes','learning-tools','visualizers','decision-tree-data','decision-tree','selection-tree-data','selection-tree']) {
  vm.runInNewContext(fs.readFileSync(`js/${name}.js`, 'utf8'), ctx);
}
const {WIKI_DOCS:docs, CodeWikiLearning:learning, CodeWikiDecisionTree:tree, CodeWikiDecisionTreeData:data} = ctx.window;
const doc = docs['abap-thinking-flow'];
assert.deepEqual(Array.from(doc.sectionTabs, t => t.id), ['overview','build-table','flow','decision-tree','selection-conditions']);
assert.equal(doc.hideAllTab, true, 'sidebar views without an extra all tab');
assert.equal(doc.sectionTabs.find(t => t.id === 'build-table').label, 'Internal Table 만들기');
assert.equal(doc.sectionTabs.find(t => t.id === 'decision-tree').label, '데이터 삽입');
assert.equal(doc.sectionTabs.find(t => t.id === 'selection-conditions').label, '검색조건');
assert.equal(doc.sidebarTabs, true, 'views are selected in the sidebar, not by in-page tabs');
assert.equal(doc.defaultTab, 'overview');
assert.ok(doc.sections.every(s => doc.sectionTabs.some(t => t.id === s.tab)), 'no hidden orphan sections');
assert.equal(doc.sections.filter(s => s.tab === 'overview').length, 1);
assert.equal(doc.sections[0].blocks[0].root.title, 'INTERNAL TABLE');
assert.equal(doc.sections[0].blocks[0].root.children[0].title, 'WORK AREA');
assert.ok(doc.sections.some(s => s.tab === 'flow' && s.title === 'Report 구조별 사고 프로세스'));
assert.ok(doc.sections.some(s => s.tab === 'flow' && s.title.includes('전체 코드')));
const insertionSection = doc.sections.find(s => s.tab === 'decision-tree');
const columnsSection = doc.sections.find(s => s.title === '계산용 Internal Table의 칼럼 고르기');
assert.equal(columnsSection.tab, 'decision-tree', 'calculation column planning belongs to data insertion');
assert.equal(doc.sections.indexOf(columnsSection), doc.sections.indexOf(insertionSection) + 1, 'column reference follows the interactive insertion example');
const placementSections = doc.sections.filter(s => s.blocks.some(b => b.title === '언제, 어디서 처리할까?'));
assert.equal(placementSections.length, 1, 'processing-location guide is not duplicated');
assert.equal(placementSections[0].tab, 'decision-tree', 'processing-location guide belongs only to data insertion');
const placementSection = placementSections[0];
const functionSection = doc.sections.find(s => s.title === 'Function Module 계산 · 타입 확인과 변수 선언');
assert.equal(functionSection.tab, 'decision-tree');
assert.equal(doc.sections.indexOf(functionSection), doc.sections.indexOf(columnsSection) + 1, 'Function Module type preparation follows source-column planning');
assert.equal(doc.sections.indexOf(placementSection), doc.sections.indexOf(functionSection) + 1, 'execution-location guide follows preparation guides');
const placementBlockIndex = placementSection.blocks.findIndex(b => b.title === '언제, 어디서 처리할까?');
assert.match(placementSection.blocks[placementBlockIndex].body, /‘한 번만 실행한다’는 이유로 INITIALIZATION에 넣는 것은 아니에요/);
const placementTable = placementSection.blocks[placementBlockIndex + 1];
assert.equal(placementTable.type, 'table');
const placementText = JSON.stringify(placementTable);
for (const id of ['unit-05', 'unit-06', 'unit-07', 'unit-09']) assert.ok(placementText.includes(`[[${id}|`), `processing guide links to ${id}`);
assert.match(placementText, /START-OF-SELECTION · 메인 LOOP 전, 한 번/);
assert.match(placementText, /READ TABLE gt_scarr INTO gs_scarr WITH KEY carrid = gs_spfli-carrid\./);
assert.match(placementText, /sy-subrc = 0/);
assert.match(placementText, /ENDLOOP.*CL_SALV_TABLE/);
assert.ok(JSON.stringify(docs['unit-07'].sections.find(s => s.title === 'Report 처리 순서')).includes('[[abap-thinking-flow|언제, 어디서 처리할까?]]'), 'event explanation links back to the exact guide block');
assert.equal(typeof ctx.window.WIKI_WIDGETS['knowledge-map-entry'], 'function', 'keep other widgets');
assert.equal(typeof ctx.window.WIKI_WIDGETS['abap-decision-tree'], 'function');
assert.equal(typeof ctx.window.WIKI_WIDGETS['abap-selection-tree'], 'function');

const nodeIds = new Set(tree.nodes.map(n => n.id));
const edges = new Map(tree.edges.map(e => [e.id, e]));
assert.equal(nodeIds.size, tree.nodes.length);
assert.equal(edges.size, tree.edges.length);
for (const edge of tree.edges) {
  assert.ok(nodeIds.has(edge.from) && nodeIds.has(edge.to), 'all graph edges connect real nodes');
}
const expectedBranches = {
  direct:'table', lookup:'table', aggregate:'table',
  calculate:'values', condition:'values', api:'function', ready:'ready'
};
assert.equal(data.scenarios.length, 7);
assert.equal(new Set(data.scenarios.map(s => s.id)).size, data.scenarios.length);
assert.deepEqual(Array.from(tree.branches, branch => branch.id), ['table','values','function']);
for (const branch of tree.branches) {
  for (const id of branch.scenarios) {
    assert.equal(expectedBranches[id], branch.id, 'each action belongs to the correct value source');
  }
}
for (const scenario of data.scenarios) {
  assert.equal(scenario.branch, expectedBranches[scenario.id]);
  const route = tree.getRoute(scenario);
  const expectedRoute = scenario.id === 'ready'
    ? ['value','ready']
    : ['value','missing',scenario.branch,scenario.id];
  assert.deepEqual(Array.from(route.nodes), expectedRoute);
  assert.equal(route.edges.length, route.nodes.length - 1);
  route.edges.forEach((id,i) => {
    const edge = edges.get(id);
    assert.ok(edge, `route edge exists: ${id}`);
    assert.equal(edge.from, route.nodes[i]);
    assert.equal(edge.to, route.nodes[i+1]);
  });
  for (const other of tree.branches.filter(branch => branch.id !== scenario.branch)) {
    assert.ok(!route.nodes.includes(other.id), 'only the selected value source is highlighted');
    assert.ok(other.scenarios.every(id => !route.nodes.includes(id)), 'unrelated actions stay inactive');
  }
}
assert.throws(() => tree.getRoute({id:'unknown',branch:'table',persist:'append'}));
assert.throws(() => tree.getRoute({id:'api',branch:'table',persist:'append'}));
assert.throws(() => tree.getRoute({id:'ready',branch:'values',persist:'none'}));
assert.throws(() => tree.getRoute({id:'lookup',branch:'unknown',persist:'modify'}));
for (const scenario of data.scenarios) {
  tree.getRoute(scenario);
  for (const field of ['label','goal','input','output','code','placement']) assert.ok(scenario[field], `${scenario.id}: ${field}`);
  assert.ok(scenario.reasoning.length && scenario.checks.length);
  for (const id of scenario.related) assert.ok(docs[id], `${scenario.id}: related document ${id}`);
  assert.doesNotMatch(scenario.code, /@|\bDATA\s*\(|\b(?:VALUE|NEW|COND|REDUCE)\s*#/i, 'Classic ABAP only');
}
const aggregate = data.scenarios.find(s => s.id === 'aggregate');
assert.equal(aggregate.branch, 'table');
assert.ok(aggregate.code.indexOf('CLEAR gs_output') < aggregate.code.indexOf('LOOP AT gt_bookings'));
assert.match(aggregate.code, /WHERE customid = gs_customer-id/);
assert.match(aggregate.code, /ENDLOOP\.\s+APPEND gs_output/, 'append after aggregation, including zero-booking customers');
assert.match(data.scenarios.find(s => s.id === 'lookup').code, /IF sy-subrc = 0\./);
const ready = data.scenarios.find(s => s.id === 'ready');
assert.equal(ready.persist, 'none');
assert.match(ready.code, /LOOP AT gt_output INTO gs_output\./);
assert.match(ready.code, /WRITE:/);
assert.doesNotMatch(ready.code, /\b(?:MODIFY|APPEND|SELECT)\b/i, 'prepared values need no rewrite or reload');

const index = learning.indexDocuments(Object.values(docs));
const buildSectionTitles = ['Internal Table 만들기', 'Local Structure 또는 Global Structure 준비', 'Internal Table과 Work Area 선언', '조회해서 채우고 확인하기'];
for (const title of buildSectionTitles) {
  const section = doc.sections.find(s => s.tab === 'build-table' && s.title === title);
  assert.ok(section, `build guide section exists: ${title}`);
  const target = learning.resolveLinkTarget(index, doc.id, title);
  assert.equal(target.tabId, 'build-table', `explicit section link opens build guide: ${title}`);
  assert.equal(target.sectionId, `sec-${doc.sections.indexOf(section) + 1}`, `explicit section link points to the exact position: ${title}`);
  const result = learning.search(index, title).find(r => r.doc.id === doc.id);
  assert.ok(result, `build guide is searchable: ${title}`);
  assert.equal(result.sectionTab, 'build-table', `search opens build guide: ${title}`);
}
const placementTarget = learning.resolveLinkTarget(index, doc.id, '언제, 어디서 처리할까?');
assert.equal(placementTarget.tabId, 'decision-tree');
assert.equal(placementTarget.sectionId, `sec-${doc.sections.indexOf(placementSection) + 1}`, 'backlink points at the processing-location section, not just the tab');
const columnsTarget = learning.resolveLinkTarget(index, doc.id, columnsSection.title);
assert.equal(columnsTarget.tabId, 'decision-tree');
assert.equal(columnsTarget.sectionId, `sec-${doc.sections.indexOf(columnsSection) + 1}`);
assert.equal(learning.search(index, columnsSection.title).find(r => r.doc.id === doc.id).sectionTab, 'decision-tree');
const functionTarget = learning.resolveLinkTarget(index, doc.id, functionSection.title);
assert.equal(functionTarget.tabId, 'decision-tree');
assert.equal(functionTarget.sectionId, `sec-${doc.sections.indexOf(functionSection) + 1}`);
const interfaceTarget = learning.resolveLinkTarget(index, 'unit-04', '호출자와 함수의 방향');
assert.equal(interfaceTarget.tabId, 'l3', 'type preparation links back to Function Module Lesson');
for (const term of ['Decision Tree','여러 건 합치기','UNIT_CONVERSION_SIMPLE','Q1–Q4']) {
  const result = learning.search(index, term).find(r => r.doc.id === doc.id);
  assert.ok(result, `searchable: ${term}`);
  assert.equal(result.sectionTab, 'decision-tree', `search opens the Decision Tree tab: ${term}`);
}
// Both guides share a document, but a search hit must open the relevant sidebar view.
for (const term of ['검색조건 · Decision Tree','gv_begda','NO-EXTENSION','pa_all']) {
  const result = learning.search(index, term).find(r => r.doc.id === doc.id);
  assert.ok(result, `selection guide is searchable: ${term}`);
  assert.equal(result.sectionTab, 'selection-conditions', `selection search opens its own view: ${term}`);
}
const selectionTree = ctx.window.CodeWikiSelectionTree;
const selectionData = ctx.window.CodeWikiSelectionTreeData;
for (const scenario of selectionData.scenarios) {
  const path = selectionTree.getRoute(scenario);
  assert.equal(path[0], 'input');
  assert.equal(path.at(-1), scenario.id);
  for (const id of scenario.related) assert.ok(docs[id], `selection guide link exists: ${id}`);
  assert.doesNotMatch(scenario.code, /@|\bDATA\s*\(|\b(?:VALUE|NEW|COND|REDUCE)\s*#/i);
}
assert.throws(() => selectionTree.getRoute({id:'year',branch:'same'}));
assert.throws(() => selectionTree.getRoute({id:'unknown',branch:'convert'}));

// Exercise the real widget renderers without running SVG layout in Node.
// Command chips participate in the shared wiki-link navigation; scenario
// buttons stay free of nested links and unknown text is always escaped.
ctx.window.requestAnimationFrame = () => 1;
ctx.window.cancelAnimationFrame = () => {};
function widgetSlot() {
  const elements = new Map();
  const slot = {
    innerHTML: '',
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, {innerHTML:'', textContent:'', querySelector:slot.querySelector, querySelectorAll:()=>[], append(){}});
      return elements.get(selector);
    },
    querySelectorAll: () => []
  };
  return slot;
}
function renderScenario(widget, dataset, scenario) {
  const original = dataset.scenarios;
  const slot = widgetSlot();
  try {
    dataset.scenarios = [scenario];
    widget.mount(slot);
  } finally {
    dataset.scenarios = original;
  }
  assert.doesNotMatch(slot.innerHTML, /<button\b[^>]*>[\s\S]*?<a\b/, 'graph controls must not contain wiki links');
  return slot;
}
function assertCommandDestinations(markup) {
  for (const [, docId, term] of markup.matchAll(/data-doc="([^"]+)" data-doc-term="([^"]+)"/g)) {
    assert.ok(docs[docId], `command document exists: ${docId}`);
    assert.ok(JSON.stringify(docs[docId].sections).toLowerCase().includes(term.toLowerCase()), `command has a real explanation: ${docId} / ${term}`);
  }
}
for (const scenario of data.scenarios) {
  const slot = renderScenario(tree, data, scenario);
  const example = slot.querySelector('.dtree-example').innerHTML;
  assertCommandDestinations(example);
  assertCommandDestinations(slot.querySelector('.dtree-result').innerHTML);
  if (scenario.id === 'direct') {
    assert.match(example, /data-doc="unit-06" data-doc-term="SELECT"[^>]*><code>SELECT<\/code>/);
    assert.match(example, /data-doc="unit-03" data-doc-term="변수 선언과 대입"[^>]*><code>=<\/code>/);
    assert.match(example, /data-doc="unit-05" data-doc-term="MOVE-CORRESPONDING"/);
  }
}
for (const scenario of selectionData.scenarios) {
  const example = renderScenario(selectionTree, selectionData, scenario).querySelector('.dtree-example').innerHTML;
  assertCommandDestinations(example);
  if (scenario.id === 'parameter') assert.match(example, /data-doc="unit-06" data-doc-term="WHERE 조건과 NULL"[^>]*><code>=<\/code>/, 'selection equality opens SQL comparison, not ABAP assignment');
  if (scenario.id === 'year') assert.match(example, /<li><code>gv_begda · gv_endda<\/code><\/li>/, 'local variable names stay plain');
}
const unsafeKeyword = '<img src=x onerror="alert(1)">';
for (const [widget, dataset, field] of [[tree, data, 'firstThought'], [selectionTree, selectionData, null]]) {
  const scenario = {...dataset.scenarios[0], ...(field ? {[field]:{keywords:[unsafeKeyword]}} : {keywords:[unsafeKeyword]})};
  const example = renderScenario(widget, dataset, scenario).querySelector('.dtree-example').innerHTML;
  assert.ok(example.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'));
  assert.doesNotMatch(example, /<img\b/);
}
for (const [widget, dataset] of [[tree, data], [selectionTree, selectionData]]) {
  const slot = widgetSlot();
  widget.mount(slot);
  const clickHandler = slot.onclick;
  for (const scenario of dataset.scenarios) {
    const target = slot._selectDocScenario(scenario.id);
    assert.equal(target, slot.querySelector('.dtree-example'), 'deep link returns the selected explanation');
    assert.ok(target.innerHTML.includes(learning.escape(scenario.goal)), `deep link selects the matching example: ${scenario.id}`);
    assert.ok(slot.querySelector('.dtree-detail').innerHTML.includes(learning.escape(scenario.code)), 'selected example and code stay in sync');
    assert.equal(slot.onclick, clickHandler, 'deep links preserve graph click handling');
  }
  const before = slot.querySelector('.dtree-example').innerHTML;
  assert.equal(slot._selectDocScenario('missing-scenario'), null);
  assert.equal(slot.querySelector('.dtree-example').innerHTML, before, 'unknown scenario does not change the selection');
  const original = dataset.scenarios;
  try {
    dataset.scenarios = [];
    widget.mount(slot);
    assert.equal(slot._selectDocScenario, null, 'failed remount clears the old scenario selector');
  } finally {
    dataset.scenarios = original;
  }
}
const html = fs.readFileSync('index.html','utf8');
assert.ok(html.indexOf('js/visualizers.js') < html.indexOf('js/decision-tree.js'));
assert.ok(html.indexOf('js/decision-tree-data.js') < html.indexOf('js/decision-tree.js'));
assert.ok(html.indexOf('js/decision-tree.js') < html.indexOf('js/app.js'));
assert.ok(html.indexOf('js/selection-tree-data.js') < html.indexOf('js/selection-tree.js'));
assert.ok(html.indexOf('js/selection-tree.js') < html.indexOf('js/app.js'));
for (const tab of doc.sectionTabs) {
  assert.ok(html.includes(`href="#doc/abap-thinking-flow/${tab.id}"`));
  assert.ok(html.includes(`data-doc="abap-thinking-flow" data-doc-tab="${tab.id}"`));
}
assert.match(html, /<details class="sidebar-menu-group" id="sbThinkingFlowItem"/);

// Exercise the real router: same-document sidebar links and browser history
// switch sections without destroying the mounted Decision Tree.
const app = fs.readFileSync('js/app.js','utf8');
const router = app.slice(app.indexOf('  // When the hash changes, render once'), app.indexOf('  window.CodeWikiApp = {'));
const hashHandler = app.slice(app.indexOf('    window.addEventListener("hashchange"'), app.indexOf('    const setSidebarCollapsed'));
const applied = [], rendered = [], handlers = {};
const nav = {
  window: {WIKI_DOCS:docs, location:{hash:'#doc/abap-thinking-flow/overview'}, scrollTo(){},
    CodeWikiAuth:{getCurrentUser:()=>({role:'student'})}, addEventListener(name,callback){handlers[name]=callback;}},
  currentDocId:doc.id, currentTrack:'abap', activeDocTabs:new Map([[doc.id,'overview']]), activeDocModes:new Map(),
  appShell:{classList:{contains:()=>false}},
  articleContainer:{_applyDocView(tab,mode){
    applied.push([tab,mode]);
    if(tab) nav.activeDocTabs.set(doc.id,tab);
  }},
  renderDocument:id=>rendered.push(id),
  closeGuideLightbox(){},
  history:{replaceState(_a,_b,hash){nav.window.location.hash=hash;}},
  getHomeDocId:()=> 'welcome-abap',
  document:{getElementById:()=>null,querySelectorAll:()=>[]}
};
vm.createContext(nav);
vm.runInContext(router + hashHandler + '\nwindow.go = navigateTo; window.parse = parseDocHash;',nav);
for(const tab of doc.sectionTabs) assert.equal(nav.window.parse(`${doc.id}/${tab.id}`).redirectTab,tab.id);
assert.equal(nav.window.parse(`${doc.id}/unknown`).redirectTab,'overview');
nav.window.go(doc.id,'decision-tree');
assert.equal(nav.window.location.hash,'#doc/abap-thinking-flow/decision-tree');
assert.equal(applied.length,0,'let hashchange handle navigation once');
handlers.hashchange();
assert.deepEqual(applied.at(-1),['decision-tree',null]);
assert.equal(rendered.length,0,'same document does not remount widgets');
nav.window.go(doc.id,'build-table');
handlers.hashchange();
assert.equal(nav.window.location.hash,'#doc/abap-thinking-flow/build-table');
assert.deepEqual(applied.at(-1),['build-table',null]);
assert.equal(rendered.length,0,'new build guide uses the shared same-document router');
nav.window.go(doc.id,'selection-conditions');
handlers.hashchange();
assert.equal(nav.window.location.hash,'#doc/abap-thinking-flow/selection-conditions');
assert.deepEqual(applied.at(-1),['selection-conditions',null]);
assert.equal(rendered.length,0,'switching guide preserves mounted widgets');
nav.window.location.hash='#doc/abap-thinking-flow/overview';
handlers.hashchange();
assert.deepEqual(applied.at(-1),['overview',null],'back navigation restores section');
nav.window.go(doc.id,'flow',null,'sec-2');
assert.equal(nav.window.location.hash,'#doc/abap-thinking-flow/flow','search result uses its own section route');
handlers.hashchange();
assert.deepEqual(applied.at(-1),['flow',null]);
nav.window.go('abap-sql-guide/classic');
assert.equal(nav.window.location.hash,'#doc/abap-sql-guide/classic','SQL mode routing is unchanged');
handlers.hashchange();
assert.equal(rendered.at(-1),'abap-sql-guide/classic');
// The column-planning step belongs before declarations/query execution, and
// its scenario-specific data must remain plain text in the rendered document.
for (const scenario of data.scenarios) {
  assert.ok(scenario.tablePlan?.rows?.length, `${scenario.id}: explain whether a calculation table is needed`);
  const detail = renderScenario(tree, data, scenario).querySelector('.dtree-detail').innerHTML;
  assert.ok(detail.indexOf('class="dtree-table-plan"') < detail.indexOf('class="dtree-reasoning"'), 'choose columns before writing code');
  assert.ok(detail.indexOf('class="dtree-reasoning"') < detail.indexOf('class="dtree-code"'));
  for (const [,answer] of scenario.tablePlan.rows) assert.ok(detail.includes(learning.escape(answer)), `${scenario.id}: matching plan displayed`);
  if (['calculate','api'].includes(scenario.id)) assert.ok(detail.includes(`data-doc-term="${functionSection.title}"`), 'calculation examples link to the exact type/test guide');
}
const unsafePlan = {
  ...data.scenarios[0],
  tablePlan: {rows:[[unsafeKeyword,unsafeKeyword]],decision:unsafeKeyword,next:unsafeKeyword}
};
const planHtml = renderScenario(tree,data,unsafePlan).querySelector('.dtree-detail').innerHTML;
assert.doesNotMatch(planHtml, /<img\b/);
assert.equal(planHtml.split(learning.escape(unsafeKeyword)).length - 1, 4, 'all plan text is escaped');
console.log('PASS: sidebar thinking views, deep links/history/search, Decision Tree routes and Classic examples');
