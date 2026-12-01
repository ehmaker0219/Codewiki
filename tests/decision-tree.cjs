const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ctx = {window: {}};
for (const name of ['data','class-notes','lesson-days','textbook','example-notes','learning-tools','visualizers','decision-tree-data','decision-tree','selection-tree-data','selection-tree']) {
  vm.runInNewContext(fs.readFileSync(`js/${name}.js`, 'utf8'), ctx);
}
const {WIKI_DOCS:docs, CodeWikiLearning:learning, CodeWikiDecisionTree:tree, CodeWikiDecisionTreeData:data} = ctx.window;
const doc = docs['abap-thinking-flow'];
assert.deepEqual(Array.from(doc.sectionTabs, t => t.id), ['overview','flow','decision-tree','selection-conditions']);
assert.equal(doc.hideAllTab, true, 'sidebar views without an extra all tab');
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
console.log('PASS: sidebar thinking views, deep links/history/search, Decision Tree routes and Classic examples');
