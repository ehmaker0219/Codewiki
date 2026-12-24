const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ctx = {window: {}};
for (const name of ['data','class-notes','exam-reviews','lesson-days','textbook','example-notes','learning-tools','visualizers','decision-tree-data','decision-tree','selection-tree-data','selection-tree']) {
  vm.runInNewContext(fs.readFileSync(`js/${name}.js`, 'utf8'), ctx);
}
const {WIKI_DOCS:docs, CodeWikiLearning:learning, CodeWikiDecisionTree:tree, CodeWikiDecisionTreeData:data,
  CodeWikiInsertionTree:insertionTree, CodeWikiInsertionTreeData:insertionData} = ctx.window;
const doc = docs['abap-thinking-flow'];
assert.deepEqual(Array.from(doc.sectionTabs, t => t.id), ['overview','build-table','flow','decision-tree','selection-conditions','data-calculation']);
assert.equal(doc.hideAllTab, true, 'sidebar views without an extra all tab');
assert.equal(doc.sectionTabs.find(t => t.id === 'build-table').label, 'Internal Table 만들기');
assert.equal(doc.sectionTabs.find(t => t.id === 'decision-tree').label, '데이터 삽입');
assert.equal(doc.sectionTabs.find(t => t.id === 'selection-conditions').label, '검색조건');
assert.equal(doc.sectionTabs.find(t => t.id === 'data-calculation').label, '데이터 계산');
assert.equal(doc.sidebarTabs, true, 'views are selected in the sidebar, not by in-page tabs');
assert.equal(doc.defaultTab, 'overview');
assert.ok(doc.sections.every(s => doc.sectionTabs.some(t => t.id === s.tab)), 'no hidden orphan sections');
assert.equal(doc.sections.filter(s => s.tab === 'overview').length, 1);
assert.equal(doc.sections[0].blocks[0].root.title, 'INTERNAL TABLE');
assert.equal(doc.sections[0].blocks[0].root.children[0].title, 'WORK AREA');
assert.ok(doc.sections.some(s => s.tab === 'flow' && s.title === 'Report 구조별 사고 프로세스'));
assert.ok(doc.sections.some(s => s.tab === 'flow' && s.title.includes('전체 코드')));
const insertionSection = doc.sections.find(s => s.tab === 'decision-tree');
const calculationSection = doc.sections.find(s => s.blocks.some(b => b.widgetId === 'abap-calculation-tree'));
const columnsSection = doc.sections.find(s => s.title === '계산용 Internal Table의 칼럼 고르기');
assert.equal(columnsSection.tab, 'data-calculation', 'calculation column planning belongs to data calculation');
assert.equal(doc.sections.indexOf(columnsSection), doc.sections.indexOf(calculationSection) + 1, 'column reference follows the interactive calculation example');
const placementSections = doc.sections.filter(s => s.blocks.some(b => b.title === '언제, 어디서 처리할까?'));
assert.equal(placementSections.length, 1, 'processing-location guide is not duplicated');
assert.equal(placementSections[0].tab, 'data-calculation', 'processing-location guide belongs only to data calculation');
const placementSection = placementSections[0];
const functionSection = doc.sections.find(s => s.title === 'Function Module 계산 · 타입 확인과 변수 선언');
assert.equal(functionSection.tab, 'data-calculation');
assert.equal(doc.sections.indexOf(functionSection), doc.sections.indexOf(columnsSection) + 1, 'Function Module type preparation follows source-column planning');
assert.equal(doc.sections.indexOf(placementSection), doc.sections.indexOf(functionSection) + 1, 'execution-location guide follows preparation guides');
const placementBlockIndex = placementSection.blocks.findIndex(b => b.title === '언제, 어디서 처리할까?');
assert.match(placementSection.blocks[placementBlockIndex].body, /‘한 번만 실행한다’는 이유로 INITIALIZATION에 넣는 것은 아니에요/);
const placementTable = placementSection.blocks[placementBlockIndex + 1];
assert.equal(placementTable.type, 'table');
const placementText = JSON.stringify(placementTable);
for (const id of ['unit-05', 'unit-06', 'unit-07', 'exam-2026-12-01']) assert.ok(placementText.includes(`[[${id}|`), `processing guide links to ${id}`);
assert.match(placementText, /START-OF-SELECTION · 메인 LOOP 전, 한 번/);
assert.match(placementText, /READ TABLE gt_scarr INTO gs_scarr WITH KEY carrid = gs_spfli-carrid\./);
assert.match(placementText, /sy-subrc = 0/);
assert.match(placementText, /ENDLOOP.*CL_SALV_TABLE/);
assert.ok(JSON.stringify(docs['unit-07'].sections.find(s => s.title === 'Report 처리 순서')).includes('[[abap-thinking-flow|언제, 어디서 처리할까?]]'), 'event explanation links back to the exact guide block');
assert.equal(typeof ctx.window.WIKI_WIDGETS['knowledge-map-entry'], 'function', 'keep other widgets');
assert.equal(typeof ctx.window.WIKI_WIDGETS['abap-decision-tree'], 'function');
assert.equal(typeof ctx.window.WIKI_WIDGETS['abap-calculation-tree'], 'function');
assert.equal(typeof ctx.window.WIKI_WIDGETS['abap-selection-tree'], 'function');
assert.equal(insertionSection.blocks.find(b => b.widgetId === 'abap-decision-tree').scenarios, insertionData.scenarios, 'insertion search index owns only SELECT and JOIN examples');
assert.equal(calculationSection.blocks.find(b => b.widgetId === 'abap-calculation-tree').scenarios, data.scenarios, 'calculation search index owns its calculation examples');
assert.equal(calculationSection.tab, 'data-calculation');
assert.deepEqual(Array.from(insertionData.scenarios, s => s.id), ['select','join']);
assert.doesNotMatch(JSON.stringify(doc.sections.filter(s => s.tab === 'decision-tree')), /Work\s*Area|\bgs_/i, 'insertion explanations focus on DB columns without introducing Work Area');
for (const scenario of insertionData.scenarios) {
  assert.match(scenario.code, /SELECT[\s\S]+INTO[\s\S]+TABLE[\s\S]+WHERE/i, 'insertion queries filter DB data into a table');
  assert.doesNotMatch(JSON.stringify(scenario), /Work\s*Area|\bgs_/i, 'insertion examples avoid Work Area variables');
  assert.doesNotMatch(scenario.code, /\b(?:COLLECT|LOOP|MODIFY)\b/i, 'new-value calculation stays outside insertion examples');
  assert.doesNotMatch(scenario.code, /@|\bDATA\s*\(|\b(?:VALUE|NEW|COND|REDUCE)\s*#/i, 'Classic ABAP only');
}
assert.match(insertionData.scenarios.find(s => s.id === 'join').code, /INNER JOIN/);
const directSelect = insertionData.scenarios.find(s => s.id === 'select');
assert.ok(directSelect.reasoning.some(line => line.includes('IT_OUTTAB') && line.includes('gt_output')));
assert.ok(directSelect.checks.some(line => line.includes('IT_FIELDCATALOG') && line.includes('gt_fcat')));
const insertionFlow = insertionSection.blocks.find(b => b.type === 'flow');
assert.deepEqual(Array.from(insertionFlow.steps, step => step.title), ['원본 조회','검색조건','데이터 계산','결과 조건 확인 후 출력'], 'code planning starts with SELECT sources and then attaches search conditions');
assert.match(insertionFlow.steps[1].desc, /SELECT.*WHERE/);
assert.match(insertionFlow.steps[2].desc, /데이터 계산 · Decision Tree/);
assert.match(insertionFlow.steps[3].desc, /합계가 완성된 뒤/);
const executionOrderTip = insertionSection.blocks.find(b => b.type === 'callout' && b.title === '원본 조회를 구성한 뒤 검색조건을 붙여요');
assert.match(executionOrderTip.body, /코드를 생각하고 작성하는 순서/);
assert.match(executionOrderTip.body, /실행할 때는 WHERE를 붙인 SELECT가 조건에 맞는 원본만 가져와요/, 'planning order must not imply unfiltered retrieval before WHERE');

const nodeIds = new Set(tree.nodes.map(n => n.id));
const edges = new Map(tree.edges.map(e => [e.id, e]));
assert.equal(nodeIds.size, tree.nodes.length);
assert.equal(edges.size, tree.edges.length);
for (const edge of tree.edges) {
  assert.ok(nodeIds.has(edge.from) && nodeIds.has(edge.to), 'all graph edges connect real nodes');
}
const expectedBranches = {
  aggregate:'table', calculate:'values', condition:'values', api:'function'
};
assert.equal(data.scenarios.length, 4);
assert.deepEqual(Array.from(data.scenarios, s => s.id).sort(), ['aggregate','api','calculate','condition']);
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
  const expectedRoute = ['value',scenario.branch,scenario.id];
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
assert.throws(() => tree.getRoute({id:'direct',branch:'table',persist:'append'}));
assert.throws(() => tree.getRoute({id:'aggregate',branch:'unknown',persist:'modify'}));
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
assert.equal(placementTarget.tabId, 'data-calculation');
assert.equal(placementTarget.sectionId, `sec-${doc.sections.indexOf(placementSection) + 1}`, 'backlink points at the processing-location section, not just the tab');
const columnsTarget = learning.resolveLinkTarget(index, doc.id, columnsSection.title);
assert.equal(columnsTarget.tabId, 'data-calculation');
assert.equal(columnsTarget.sectionId, `sec-${doc.sections.indexOf(columnsSection) + 1}`);
assert.equal(learning.search(index, columnsSection.title).find(r => r.doc.id === doc.id).sectionTab, 'data-calculation');
const functionTarget = learning.resolveLinkTarget(index, doc.id, functionSection.title);
assert.equal(functionTarget.tabId, 'data-calculation');
assert.equal(functionTarget.sectionId, `sec-${doc.sections.indexOf(functionSection) + 1}`);
const interfaceTarget = learning.resolveLinkTarget(index, 'unit-04', '호출자와 함수의 방향');
assert.equal(interfaceTarget.tabId, 'l3', 'type preparation links back to Function Module Lesson');
for (const term of ['데이터 계산 · Decision Tree','여러 건 합치기','UNIT_CONVERSION_SIMPLE','Q1–Q4']) {
  const result = learning.search(index, term).find(r => r.doc.id === doc.id);
  assert.ok(result, `searchable: ${term}`);
  assert.equal(result.sectionTab, 'data-calculation', `calculation search opens its own view: ${term}`);
}
for (const scenario of insertionData.scenarios) {
  const target = learning.resolveLinkTarget(index, doc.id, scenario.goal, {tabId:'decision-tree'});
  assert.equal(target.tabId, 'decision-tree');
  assert.equal(target.scenarioId, scenario.id, 'insertion searches activate the relevant SELECT or JOIN example');
}
// Both guides share a document, but a search hit must open the relevant sidebar view.
for (const term of ['검색조건 · Decision Tree','gv_begda','NO-EXTENSION','pa_all']) {
  const result = learning.search(index, term).find(r => r.doc.id === doc.id);
  assert.ok(result, `selection guide is searchable: ${term}`);
  assert.equal(result.sectionTab, 'selection-conditions', `selection search opens its own view: ${term}`);
}
const selectionTree = ctx.window.CodeWikiSelectionTree;
const selectionData = ctx.window.CodeWikiSelectionTreeData;
const filterStageSection = doc.sections.find(s => s.title === '검색조건을 어디에서 적용할까?');
const selectionSection = doc.sections.find(s => s.blocks.some(b => b.widgetId === 'abap-selection-tree'));
assert.equal(doc.sections.find(s => s.tab === 'selection-conditions'), selectionSection, 'input-kind Decision Tree is the first section in the selection view');
assert.ok(doc.sections.indexOf(selectionSection) < doc.sections.indexOf(filterStageSection), 'filtering-stage detail follows the input-kind Decision Tree');
assert.equal(selectionSection.blocks.find(b => b.widgetId === 'abap-selection-tree').scenarios, selectionData.scenarios, 'selection examples remain searchable after their section moves');
for (const [term, tabId] of [
  ['검색조건을 어디에서 적용할까?', 'selection-conditions'],
  ['GS_DATA 사용 방식 · 읽기와 수정 반영', 'data-calculation'],
  ['데이터 계산 방법 고르기 · 1순위부터 확인', 'data-calculation']
]) {
  const target = learning.resolveLinkTarget(index, doc.id, term);
  const section = doc.sections.find(s => s.title === term);
  assert.equal(target.tabId, tabId);
  assert.equal(target.sectionId, `sec-${doc.sections.indexOf(section) + 1}`, 'cross-view links land on the exact new explanation');
}
const likeTarget = learning.resolveLinkTarget(index, doc.id, 'PARAMETERS · LIKE와 와일드카드로 이름 검색');
assert.equal(likeTarget.tabId, 'selection-conditions');
assert.equal(likeTarget.scenarioId, 'parameter-like', 'search can activate the new pattern example');
const selectionGroups = {
  parameters: ['parameter', 'parameter-like'],
  'select-options': ['options', 'no-extension', 'year'],
  radio: ['radio']
};
assert.deepEqual(Array.from(selectionTree.groups, group => group.id), Object.keys(selectionGroups), 'start with the three Selection Screen input kinds');
for (const group of selectionTree.groups) {
  assert.deepEqual(Array.from(group.cases), selectionGroups[group.id], `${group.id}: group contains the matching input examples`);
}
assert.equal(selectionTree.supplement.id, 'program', 'Program-built conditions are separate from screen-input groups');
assert.deepEqual(Array.from(selectionTree.supplement.cases), ['ranges']);
const selectionBranches = Object.fromEntries(Object.entries({...selectionGroups, program:['ranges']})
  .flatMap(([branch, ids]) => ids.map(id => [id, branch])));
assert.deepEqual(Array.from(selectionData.scenarios, scenario => scenario.id).sort(), Object.keys(selectionBranches).sort(), 'reclassification retains every existing example');
for (const scenario of selectionData.scenarios) {
  const path = selectionTree.getRoute(scenario);
  assert.equal(scenario.branch, selectionBranches[scenario.id]);
  assert.deepEqual(Array.from(path), ['input', selectionBranches[scenario.id], scenario.id], 'only the chosen input kind and case are highlighted');
  for (const id of scenario.related) assert.ok(docs[id], `selection guide link exists: ${id}`);
  assert.doesNotMatch(scenario.code, /@|\bDATA\s*\(|\b(?:VALUE|NEW|COND|REDUCE)\s*#/i);
  const target = learning.resolveLinkTarget(index, doc.id, scenario.goal, {tabId:'selection-conditions'});
  assert.equal(target.scenarioId, scenario.id, 'input-kind changes preserve search-to-example routing');
  assert.equal(target.sectionId, `sec-${doc.sections.indexOf(selectionSection) + 1}`, 'scenario search points at the reordered Decision Tree section');
}
assert.throws(() => selectionTree.getRoute({id:'year',branch:'parameters'}));
assert.throws(() => selectionTree.getRoute({id:'parameter-like',branch:'select-options'}));
assert.throws(() => selectionTree.getRoute({id:'ranges',branch:'radio'}));
assert.throws(() => selectionTree.getRoute({id:'unknown',branch:'program'}));
assert.throws(() => selectionTree.getRoute({id:'parameter',branch:'same'}), 'previous value-conversion groups are no longer accepted');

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
  for (const [, content] of slot.innerHTML.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)) {
    assert.doesNotMatch(content, /<a\b/, 'graph controls must not contain nested wiki links');
  }
  return slot;
}
function assertCommandDestinations(markup) {
  for (const [, docId, term] of markup.matchAll(/data-doc="([^"]+)" data-doc-term="([^"]+)"/g)) {
    assert.ok(docs[docId], `command document exists: ${docId}`);
    assert.ok(JSON.stringify(docs[docId].sections).toLowerCase().includes(term.toLowerCase()), `command has a real explanation: ${docId} / ${term}`);
    if (docId === 'bc405-02') {
      const target = learning.resolveLinkTarget(index, docId, term);
      assert.equal(target?.tabId, term.includes('F4') ? 'l3' : 'l1', `BC405 chip opens the relevant Lesson: ${term}`);
      assert.equal(docs[docId].sections[Number(target.sectionId.slice(4)) - 1].title, term);
    }
  }
}
for (const scenario of data.scenarios) {
  const slot = renderScenario(tree, data, scenario);
  const example = slot.querySelector('.dtree-example').innerHTML;
  assertCommandDestinations(example);
  assertCommandDestinations(slot.querySelector('.dtree-result').innerHTML);
}
for (const scenario of insertionData.scenarios) {
  const slot = renderScenario(insertionTree, insertionData, scenario);
  assertCommandDestinations(slot.querySelector('.dtree-example').innerHTML);
  if (scenario.id === 'join') {
    const target = 'FOR ALL ENTRIES · GT_SPFLI로 SFLIGHT 조회하기';
    assert.ok(slot.querySelector('.dtree-example').innerHTML.includes('data-doc="bc405-07" data-doc-term="' + target + '"'));
    assert.equal(learning.resolveLinkTarget(index, 'bc405-07', target).tabId, 'l1');
  }
  assert.doesNotMatch(slot.innerHTML + slot.querySelector('.dtree-example').innerHTML + slot.querySelector('.dtree-detail').innerHTML, /Work\s*Area|\bgs_/i);
  assert.match(slot.innerHTML, /DB Table/);
  assert.match(slot.innerHTML, /#doc\/abap-thinking-flow\/data-calculation/, 'missing DB values lead to the calculation view');
}
const selectionLayout = widgetSlot();
selectionTree.mount(selectionLayout);
assert.match(selectionLayout.innerHTML, /<strong>어떤 입력을 받았나요\?<\/strong>/, 'the first decision asks about the input kind');
const supplementStart = selectionLayout.innerHTML.indexOf('class="selection-tree-supplement"');
assert.ok(supplementStart > selectionLayout.innerHTML.indexOf('class="selection-tree-graph"'));
const inputLayout = selectionLayout.innerHTML.slice(0, supplementStart);
const programLayout = selectionLayout.innerHTML.slice(supplementStart);
assert.deepEqual(Array.from(inputLayout.matchAll(/data-selection-group="([^"]+)"/g), match => match[1]), Object.keys(selectionGroups), 'the main graph contains only the three screen-input groups');
assert.deepEqual(Array.from(programLayout.matchAll(/data-selection-group="([^"]+)"/g), match => match[1]), ['program'], 'Program-built ranges are in the separate area below');
assert.deepEqual(Array.from(programLayout.matchAll(/data-selection-case="([^"]+)"/g), match => match[1]), ['ranges']);
assert.match(inputLayout, /Radio Button도 선언할 때는 PARAMETERS/, 'input grouping does not misrepresent Radio Button declarations');
for (const scenario of selectionData.scenarios) {
  const example = renderScenario(selectionTree, selectionData, scenario).querySelector('.dtree-example').innerHTML;
  assertCommandDestinations(example);
  if (scenario.id === 'parameter') assert.match(example, /data-doc="unit-06" data-doc-term="WHERE 조건과 NULL"[^>]*><code>=<\/code>/, 'selection equality opens SQL comparison, not ABAP assignment');
  if (scenario.id === 'no-extension') {
    assert.match(example, /data-doc="bc405-02" data-doc-term="SELECT-OPTIONS 속성 · 기본 범위와 입력칸"[^>]*><code>NO INTERVALS<\/code>/);
    assert.match(example, /조건 추가 버튼.*NO-EXTENSION.*HIGH 입력칸.*NO INTERVALS/);
    assert.ok(!scenario.keywords.includes('NO INTERVALS'), 'comparison chips must not change Planner matching');
  }
  if (scenario.id === 'parameter') assert.match(example, /data-doc="bc405-02" data-doc-term="Input Check와 F1 · F4 요청 구분"[^>]*><code>F4<\/code>/);
  if (scenario.id === 'options') assert.ok(scenario.checks.some(c => c.includes("DEFAULT 'AA' TO 'LH'") && c.includes('두 줄')));
  if (scenario.id === 'year') assert.match(example, /<li><code>gv_begda · gv_endda<\/code><\/li>/, 'local variable names stay plain');
}
const unsafeKeyword = '<img src=x onerror="alert(1)">';
for (const [widget, dataset, field] of [[tree, data, 'firstThought'], [insertionTree, insertionData, 'firstThought'], [selectionTree, selectionData, null]]) {
  const scenario = {...dataset.scenarios[0], ...(field ? {[field]:{keywords:[unsafeKeyword]}} : {keywords:[unsafeKeyword]})};
  const example = renderScenario(widget, dataset, scenario).querySelector('.dtree-example').innerHTML;
  assert.ok(example.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'));
  assert.doesNotMatch(example, /<img\b/);
}
for (const [widget, dataset] of [[tree, data], [insertionTree, insertionData], [selectionTree, selectionData]]) {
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
assert.ok(html.indexOf('href="#doc/abap-thinking-flow/decision-tree"') < html.indexOf('href="#doc/abap-thinking-flow/selection-conditions"'));
assert.ok(html.indexOf('href="#doc/abap-thinking-flow/selection-conditions"') < html.indexOf('href="#doc/abap-thinking-flow/data-calculation"'), 'sidebar follows insertion, selection, calculation order');
assert.match(html, /<details class="sidebar-menu-group" id="sbThinkingFlowItem"/);

// Exercise the real router: same-document sidebar links and browser history
// switch sections without destroying the mounted Decision Tree.
const app = fs.readFileSync('js/app.js','utf8');
const router = app.slice(app.indexOf('  function parseDocHash('), app.indexOf('  window.CodeWikiApp = {'));
const hashStart = app.indexOf('    window.addEventListener("hashchange"');
const hashHandler = app.slice(hashStart, app.indexOf('    const quizModeBtn', hashStart));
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
  closeGuideLightbox(){}, closeWikiPreview(){},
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
nav.window.go(doc.id,'data-calculation');
handlers.hashchange();
assert.equal(nav.window.location.hash,'#doc/abap-thinking-flow/data-calculation');
assert.deepEqual(applied.at(-1),['data-calculation',null]);
assert.equal(rendered.length,0,'calculation sidebar view preserves mounted widgets');
nav.window.location.hash='#doc/abap-thinking-flow/overview';
handlers.hashchange();
assert.deepEqual(applied.at(-1),['overview',null],'back navigation restores section');
nav.window.go(doc.id,'flow',null,'sec-2');
assert.equal(nav.window.location.hash,'#doc/abap-thinking-flow/flow','search result uses its own section route');
handlers.hashchange();
assert.deepEqual(applied.at(-1),['flow',null]);
// Returning from the planner keeps the existing exercise and restores its
// document context even though renderDocument does not run again.
const resumedView = {id:doc.id, tabId:'flow'};
const visits = [];
nav.window.location.hash = '#planner';
nav.registerPage('planner', () => {});
nav.window.location.hash = '#doc/abap-thinking-flow/flow';
nav.window.CodeWikiPlanner = {resumeDocument: hash => hash === '#doc/abap-thinking-flow/flow'};
nav.window.CodeWikiApp = {getCurrentDocView: () => resumedView};
nav.window.CodeWikiTelemetry = {trackDocView: (...args) => visits.push(args)};
handlers.hashchange();
assert.equal(rendered.length, 0);
assert.deepEqual(visits, [[doc.id,doc.title,resumedView]]);
nav.appShell.classList.contains = () => false;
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
