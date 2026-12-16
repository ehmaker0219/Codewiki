// Verify Screen Program 구조 document, nested diagram, interactive PBO/PAI visualizer, sidebar wiring, and search/links.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const ctx = { window: {} };
for (const name of ['data', 'class-notes', 'exam-reviews', 'error-guide', 'lesson-days', 'textbook', 'example-notes', 'learning-tools', 'visualizers']) {
  vm.runInNewContext(fs.readFileSync(`js/${name}.js`, 'utf8'), ctx);
}

const docs = ctx.window.WIKI_DOCS;
const learning = ctx.window.CodeWikiLearning;
const doc = docs['screen-program-structure'];
assert.ok(doc, 'screen-program-structure document exists');
assert.equal(doc.title, 'Screen Program');
assert.equal(doc.studentOnly, true, 'Screen Program is student-only');
assert.equal(doc.sidebarTabs, true, 'Screen Program uses sidebar subtabs');
assert.equal(doc.defaultTab, 'structure', 'default tab opens Screen Program 구조');
assert.equal(doc.hideAllTab, true, 'hides combined all-tab view');
assert.equal(doc.filterTocByTab, true, 'filters TOC per sidebar subtab');
assert.deepEqual(Array.from(doc.sectionTabs, t => ({ id: t.id, label: t.label })), [
  { id: 'structure', label: 'Screen Program 구조' },
  { id: 'build', label: 'Screen Program 만들기' }
]);
assert.deepEqual(Array.from(doc.sections.slice(0, 4), s => s.tab), ['structure', 'structure', 'structure', 'structure'], 'first four sections belong to structure tab');
const [creation, routine] = doc.sections.filter(s => s.tab === 'build');
assert.ok(creation.title.includes('10단계') && routine.title.includes('고정 루틴'), 'overall Program setup precedes the per-Screen routine');
assert.match(doc.subtitle, /10단계.*8단계/);
const steps = routine.blocks[0].steps;
assert.equal(routine.blocks[0].type, 'practice');
assert.deepEqual(Array.from(steps, s => s.step), ['1','2','3','4','5','6','7','8']);
assert.match(steps[2].action, /Layout/);
assert.deepEqual(Array.from(steps[2].flow.steps, s => s.title), ['Get from Dictionary','TOP 선언 · Activate','Get from Program']);

// 1. Top-down conceptual reading flow (pure structure & order only — detailed Screen Attributes live in BC410 Unit 1):
//    Report Program analogy -> Nested overview -> PBO/PAI flow -> Include roles -> Program setup -> Screen routine.
assert.ok(doc.sections[0].title.includes('Report Program'), 'first section introduces Screen Program by analogy to Report Program');
const nestedBlock = doc.sections[1].blocks.find(b => b.type === 'nested');
assert.ok(nestedBlock, 'second section includes the nested visual diagram');
assert.ok(doc.sections[2].blocks.some(b => b.type === 'widget' && b.widgetId === 'screen-program-flow'), 'third section explains runtime PBO <-> PAI flow');
assert.ok(doc.sections[3].title.includes('Include 4종'), 'fourth section summarizes Include 4 roles and caller hierarchy');
const creationPractice = creation.blocks.find(b => b.type === 'practice');
assert.ok(creationPractice && creationPractice.steps.length === 10, 'build tab retains the 10-step Screen Program creation procedure');
assert.ok(JSON.stringify(creationPractice).includes('STATUS_0100') && JSON.stringify(creationPractice).includes('USER_COMMAND_0100') && JSON.stringify(creationPractice).includes('AT EXIT-COMMAND') && JSON.stringify(creationPractice).includes('clear_ok_code'), '10-step guide includes STATUS/USER_COMMAND, clear_ok_code, and AT EXIT-COMMAND guidance');
const routineText = JSON.stringify(routine);
assert.ok(routine.title.includes('고정 루틴') && routineText.includes('Get from Dictionary') && routineText.includes('Get from Program') && routineText.includes('OK_CODE') && routineText.includes('All Titles') && routineText.includes('CALL SUBSCREEN'), 'build tab includes the full 8-step Screen creation routine covering Attributes, OK_CODE, Layout/TOP, Flow Logic, O01/I01, and Activate');
assert.ok(!doc.sections.some(s => s.title.includes('Screen Attributes')), 'detailed Screen Attributes moved out of structure tab into BC410 main content');
assert.equal(nestedBlock.root.title, 'MODULE POOL PROGRAM');
assert.equal(nestedBlock.root.code, 'SAPMZSCREEN_F##');
const mainChild = nestedBlock.root.children.find(c => c.title.includes('MAIN PROGRAM'));
assert.ok(mainChild, 'Main Program card exists');
assert.equal(mainChild.items.length, 4, 'Main Program shows TOP/O01/I01/F01 Include cards');
for (const suffix of ['MZSCREEN_F##TOP', 'MZSCREEN_F##O01', 'MZSCREEN_F##I01', 'MZSCREEN_F##F01']) {
  assert.ok(mainChild.items.some(it => String(it.example || '') === suffix), `Include card exists for ${suffix}`);
}
const screenChild = nestedBlock.root.children.find(c => c.title.includes('SCREEN 0100'));
assert.ok(screenChild, 'Screen 0100 card exists');
const flowLogicChild = screenChild.children.find(c => c.title === 'FLOW LOGIC');
assert.ok(flowLogicChild, 'Flow Logic nested box exists');
assert.ok(flowLogicChild.children.some(c => c.title.includes('PBO')), 'PBO nested box exists');
assert.ok(flowLogicChild.children.some(c => c.title.includes('PAI')), 'PAI nested box exists');

// 2. Vertical PBO <-> PAI execution-skeleton visualizer mounts cleanly and loops back to Flow Logic (PBO).
const widgetFn = ctx.window.WIKI_WIDGETS['screen-program-flow'];
assert.equal(typeof widgetFn, 'function', 'screen-program-flow widget is registered');
assert.ok(doc.sections.some(s => s.blocks.some(b => b.type === 'widget' && b.widgetId === 'screen-program-flow')), 'document mounts screen-program-flow widget');

const slot = { innerHTML: '', onclick: null };
widgetFn(slot);
assert.match(slot.innerHTML, /data-step="start"/);
assert.match(slot.innerHTML, /SAPMZ Screen Program 실행/);
assert.match(slot.innerHTML, /TOP Include로 변수가 먼저 깔림/);
assert.match(slot.innerHTML, /설정된 Initial Screen으로 이동/);
assert.match(slot.innerHTML, /Screen의 Flow Logic대로 PBO부터 실행/);
assert.match(slot.innerHTML, /O01 Include에 있는 로직대로/);
assert.match(slot.innerHTML, /끝나면 사용자에게 창 띄움/);
assert.match(slot.innerHTML, /창에 유저가 액션/);
assert.match(slot.innerHTML, /F4 Help.*PROCESS ON VALUE-REQUEST/);
assert.match(slot.innerHTML, /PAI 실행/);
assert.match(slot.innerHTML, /I01 Include에 있는 로직대로/);
assert.match(slot.innerHTML, /Screen Attributes에 설정된 Next Screen으로 이동/);
assert.ok(!slot.innerHTML.includes('gv_gubun'), 'visualizer omits confusing gv_gubun state');

// Click steps and verify Step 8 (Next Screen) loops back to Step 4 (PBO)!
const clickIdx = idx => slot.onclick({ target: { closest: sel => sel === '[data-spflow-idx]' ? { dataset: { spflowIdx: String(idx) } } : null } });
const clickMove = delta => slot.onclick({ target: { closest: sel => sel === '[data-spflow-move]' ? { dataset: { spflowMove: String(delta) } } : null } });

clickIdx(3);
assert.match(slot.innerHTML, /data-step="pbo"/);

clickIdx(6);
assert.match(slot.innerHTML, /data-step="pai"/);

clickIdx(7);
assert.match(slot.innerHTML, /data-step="next"/);

clickMove(1);
assert.match(slot.innerHTML, /data-step="pbo"/, 'next from step 8 (Next Screen) loops back to step 4 (Flow Logic -> PBO)');

// 2b. Core BC410 concepts and Report Program analogy are present without gv_gubun clutter.
const serializedDoc = JSON.stringify(doc);
assert.ok(!serializedDoc.includes('gv_gubun'), 'screen-program-structure omits gv_gubun');
assert.ok(serializedDoc.includes('TOP 먼저 Activate'), 'TOP pre-activation rule is documented');
assert.ok(serializedDoc.includes('Next Screen = 0100'), 'Screen 0100 attributes are documented');
assert.ok(serializedDoc.includes('Inactive Objects'), 'simultaneous activation via Inactive Objects popup is documented');
assert.ok(serializedDoc.includes('SPFLI') && serializedDoc.includes('FLDATE'), 'SPFLI vs SFLIGHT key difference is documented');
assert.ok(serializedDoc.includes('CLEAR ok_code'), 'OK_CODE clear rule is documented');
assert.ok(serializedDoc.includes('SET SCREEN 200') && serializedDoc.includes('LEAVE TO SCREEN 200'), 'SET SCREEN vs LEAVE TO SCREEN is documented');
assert.ok(serializedDoc.includes('O01 (PBO)`이 끝난 직후') && serializedDoc.includes('다음 `PAI` 직전 상태'), 'Screen intervention timing and PAI->PBO->next PAI state are documented');
assert.ok(serializedDoc.includes('TOP`의 주인') && serializedDoc.includes('PERFORM`을 직접 쓸 수 없고'), 'Include caller hierarchy (SAPMZ->TOP, Screen->O01/I01, MODULE->F01 PERFORM) is documented');
assert.ok(doc.sections.some(s => s.title.includes('Report Program') && JSON.stringify(s).includes('START-OF-SELECTION')), 'Report Program analogy section maps familiar BC400 events to PBO/PAI');
const bc410Serialized = JSON.stringify(docs['bc410-01']);
assert.ok(bc410Serialized.includes('assets/guides/se51-attributes-param-id.webp'), 'SE51 Dict Attributes & Parameter ID guide image lives in BC410 Unit 1');
assert.ok(bc410Serialized.includes('ADM') && bc410Serialized.includes('SEL') && bc410Serialized.includes('TRA') && bc410Serialized.includes('LOOP AT SCREEN') && bc410Serialized.includes('DSP') && bc410Serialized.includes('BTN'), 'BC410 Unit 1 hosts detailed SCREEN System Table & 3-letter Modification Groups');
const compareBlocks = doc.sections.flatMap(s => s.blocks).filter(b => b.type === 'compare');
assert.ok(compareBlocks.length >= 2, 'Report/Screen and PBO/PAI compare blocks exist in structure tab');
for (const block of compareBlocks) {
  assert.ok(Array.isArray(block.items) && block.items.length === 2, 'every compare block uses valid renderer schema (items[])');
  for (const item of block.items) {
    assert.ok(item.title && Array.isArray(item.points) && item.points.length >= 3, 'every compare card has title and points');
  }
}

// 3. Search, aliases, and reciprocal links across home, ZBC410 catalog, T-Code reference, and BC410 Unit 1-2.
const index = learning.indexDocuments(Object.values(docs));
for (const query of ['Screen Program 사고 흐름', 'Screen Program 구조', 'Screen Program 만들기', 'SAPMZSCREEN_F##', 'SDYN_CONN', 'PBO', 'PAI', 'Flow Logic', 'TOP Include', 'O01 Include', 'I01 Include', 'F01 Include', 'OK_CODE']) {
  const hits = learning.search(index, query);
  assert.ok(hits.some(r => r.doc.id === 'screen-program-structure'), `search finds screen-program-structure for ${query}`);
}
for (const query of ['LOOP AT SCREEN', 'Dynamic Attribute', 'Modification Group', 'ADM', 'SEL', 'TRA']) {
  const hits = learning.search(index, query);
  assert.ok(hits.some(r => r.doc.id === 'bc410-01'), `search finds BC410 Unit 1 for ${query}`);
}
assert.ok(JSON.stringify(docs['welcome-abap']).includes('[[screen-program-structure|Screen Program]]'), 'home links to Screen Program');
assert.ok(JSON.stringify(docs['sap-gui-programs']).includes('[[screen-program-structure|Screen Program 구조]]'), 'ZBC410 catalog links to Screen Program 구조');
assert.ok(JSON.stringify(docs['sap-gui-programs']).includes('SAPMZSCREEN_F##'), 'ZBC410 catalog lists SAPMZSCREEN_F##');
assert.ok(JSON.stringify(docs['sap-tcode-reference']).includes('[[screen-program-structure|Screen Program 구조]]'), 'T-Code reference links SE51 to Screen Program 구조');
assert.ok(JSON.stringify(docs['bc410-01']).includes('[[screen-program-structure|Screen Program 구조]]'), 'BC410 Unit 1 links to Screen Program 구조');

// 4. Sidebar placement right between Report Program 사고 흐름 and ABAP SQL with structure & build subtabs.
const html = fs.readFileSync('index.html', 'utf8');
const flowEnd = html.indexOf('</details>', html.indexOf('id="sbThinkingFlowItem"'));
const screenAt = html.indexOf('id="sbScreenProgramItem"');
const screenEnd = html.indexOf('</details>', screenAt);
const screenStructureAt = html.indexOf('id="sbScreenStructureItem"');
const screenBuildAt = html.indexOf('id="sbScreenBuildItem"');
const sqlAt = html.indexOf('id="sbSqlGuideItem"');
assert.ok(flowEnd !== -1 && screenAt > flowEnd && screenEnd < sqlAt, 'Screen Program 사고 흐름 group sits between Report Program 사고 흐름 and ABAP SQL');
assert.ok(screenStructureAt > screenAt && screenStructureAt < screenBuildAt && screenBuildAt < screenEnd, 'Screen Program 구조 and Screen Program 만들기 appear in order inside Screen Program 사고 흐름');
assert.ok(html.includes('id="openScreenMapBtn"'), 'Screen Program parent title links to #screen-map');
assert.ok(html.includes('href="#screen-map"'), 'sidebar parent opens #screen-map');
assert.ok(html.includes('href="#doc/screen-program-structure/structure"'), 'structure subtab points to #doc/screen-program-structure/structure');
assert.ok(html.includes('href="#doc/screen-program-structure/build"'), 'build subtab points to #doc/screen-program-structure/build');

// 5. Wiki links inside nested badges (e.g. ZBC410_F## in TYPE M · ZBC410_F##) inherit badge contrast color.
const css = fs.readFileSync('css/style.css', 'utf8');
assert.match(css, /\.nested-badge\s+\.wiki-link\s*\{[^}]*color:\s*inherit;/, 'nested-badge wiki links inherit badge text color instead of blue-on-blue');

console.log('PASS: Screen Program 구조 nested diagram, interactive PBO/PAI visualizer, sidebar tab, search and reciprocal links');
