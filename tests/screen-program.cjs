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
assert.equal(doc.title, 'Screen Program 구조');
assert.equal(doc.studentOnly, true, 'Screen Program 구조 is student-only');

// 1. Top-down conceptual reading flow:
//    Report Program analogy -> Nested overview -> PBO/PAI flow -> Include roles -> 7-step workflow -> Screen Attributes details.
assert.ok(doc.sections[0].title.includes('Report Program'), 'first section introduces Screen Program by analogy to Report Program');
const nestedBlock = doc.sections[1].blocks.find(b => b.type === 'nested');
assert.ok(nestedBlock, 'second section includes the nested visual diagram');
assert.ok(doc.sections[2].blocks.some(b => b.type === 'widget' && b.widgetId === 'screen-program-flow'), 'third section explains runtime PBO <-> PAI flow');
assert.ok(doc.sections[3].title.includes('Include 4종'), 'fourth section summarizes Include 4 roles and caller hierarchy');
const fifthPractice = doc.sections[4].blocks.find(b => b.type === 'practice');
assert.ok(fifthPractice && fifthPractice.steps.length === 7, 'fifth section presents the 7-step hands-on workflow after conceptual overview');
assert.ok(doc.sections[5].title.includes('Screen Attributes'), 'sixth section covers detailed Screen Attributes and 3-letter Modification Groups');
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

// 2. Interactive PBO <-> PAI step visualizer mounts cleanly and cycles steps safely.
const widgetFn = ctx.window.WIKI_WIDGETS['screen-program-flow'];
assert.equal(typeof widgetFn, 'function', 'screen-program-flow widget is registered');
assert.ok(doc.sections.some(s => s.blocks.some(b => b.type === 'widget' && b.widgetId === 'screen-program-flow')), 'document mounts screen-program-flow widget');

const slot = { innerHTML: '', onclick: null };
widgetFn(slot);
assert.match(slot.innerHTML, /data-step="tcode"/);
assert.match(slot.innerHTML, /SAPMZSCREEN_F##/);
assert.match(slot.innerHTML, /MZSCREEN_F##TOP/);
assert.match(slot.innerHTML, /MZSCREEN_F##O01/);
assert.match(slot.innerHTML, /MZSCREEN_F##I01/);
assert.match(slot.innerHTML, /MZSCREEN_F##F01/);

// Click step 2 (PBO) -> step 3 (ABAP -> Screen) -> step 6 (PAI) -> Next loops back to step 2 (PBO)!
const clickIdx = idx => slot.onclick({ target: { closest: sel => sel === '[data-spflow-idx]' ? { dataset: { spflowIdx: String(idx) } } : null } });
const clickMove = delta => slot.onclick({ target: { closest: sel => sel === '[data-spflow-move]' ? { dataset: { spflowMove: String(delta) } } : null } });

clickIdx(1);
assert.match(slot.innerHTML, /data-step="pbo"/);
assert.match(slot.innerHTML, /is-call-pbo/);

clickIdx(2);
assert.match(slot.innerHTML, /data-step="to-screen"/);
assert.match(slot.innerHTML, /is-to-screen/);

clickIdx(4);
assert.match(slot.innerHTML, /data-step="to-abap"/);
assert.match(slot.innerHTML, /is-to-abap/);

clickIdx(5);
assert.match(slot.innerHTML, /data-step="pai"/);
assert.match(slot.innerHTML, /is-call-pai/);
assert.match(slot.innerHTML, /user_command_0100/);
assert.match(slot.innerHTML, /gv_gubun/);
assert.match(slot.innerHTML, /CLEAR ok_code/);

clickMove(1);
assert.match(slot.innerHTML, /data-step="pbo"/, 'next from step 6 (PAI) loops back to step 2 (PBO)');

// 2b. Core BC410 concepts from 261208 lesson and Report Program analogy are present.
const serializedDoc = JSON.stringify(doc);
assert.ok(serializedDoc.includes('TOP 먼저 Activate'), 'TOP pre-activation rule is documented');
assert.ok(serializedDoc.includes('Next Screen = 0100'), 'Screen 0100 attributes are documented');
assert.ok(serializedDoc.includes('Inactive Objects'), 'simultaneous activation via Inactive Objects popup is documented');
assert.ok(serializedDoc.includes('SPFLI') && serializedDoc.includes('FLDATE'), 'SPFLI vs SFLIGHT key difference is documented');
assert.ok(serializedDoc.includes('gv_gubun') && serializedDoc.includes('CLEAR ok_code'), 'OK_CODE / CHG / gv_gubun toggle pattern is documented');
assert.ok(serializedDoc.includes('SET SCREEN 200') && serializedDoc.includes('LEAVE TO SCREEN 200'), 'SET SCREEN vs LEAVE TO SCREEN is documented');
assert.ok(serializedDoc.includes('O01 (PBO)`이 끝난 직후') && serializedDoc.includes('다음 `PAI` 직전 상태'), 'Screen intervention timing and PAI->PBO->next PAI state are documented');
assert.ok(serializedDoc.includes('TOP`의 주인') && serializedDoc.includes('PERFORM`을 직접 쓸 수 없고'), 'Include caller hierarchy (SAPMZ->TOP, Screen->O01/I01, MODULE->F01 PERFORM) is documented');
assert.ok(serializedDoc.includes('assets/guides/se51-attributes-param-id.webp'), 'SE51 Dict Attributes & Parameter ID guide image is embedded');
assert.ok(doc.sections.some(s => s.title.includes('Report Program') && JSON.stringify(s).includes('START-OF-SELECTION')), 'Report Program analogy section maps familiar BC400 events to PBO/PAI');
assert.ok(doc.sections.some(s => s.title.includes('Screen Attributes') && JSON.stringify(s).includes('ADM') && JSON.stringify(s).includes('SEL') && JSON.stringify(s).includes('TRA') && JSON.stringify(s).includes('LOOP AT SCREEN')), 'Screen Attributes & 3-letter Modification Group section exists');
const compareBlocks = doc.sections.flatMap(s => s.blocks).filter(b => b.type === 'compare');
assert.ok(compareBlocks.length >= 3, 'PBO/PAI, Static/Dynamic Attributes, and Report/Screen compare blocks exist');
for (const block of compareBlocks) {
  assert.ok(Array.isArray(block.items) && block.items.length === 2, 'every compare block uses valid renderer schema (items[])');
  for (const item of block.items) {
    assert.ok(item.title && Array.isArray(item.points) && item.points.length >= 3, 'every compare card has title and points');
  }
}

// 3. Search, aliases, and reciprocal links across home, ZBC410 catalog, T-Code reference, and Unit 8.
const index = learning.indexDocuments(Object.values(docs));
for (const query of ['Screen Program 구조', 'SAPMZSCREEN_F##', 'SDYN_CONN', 'PBO', 'PAI', 'Flow Logic', 'TOP Include', 'O01 Include', 'I01 Include', 'F01 Include', 'OK_CODE', 'LOOP AT SCREEN', 'Dynamic Attribute', 'ADM', 'SEL', 'TRA']) {
  const hits = learning.search(index, query);
  assert.ok(hits.some(r => r.doc.id === 'screen-program-structure'), `search finds screen-program-structure for ${query}`);
}
assert.ok(JSON.stringify(docs['welcome-abap']).includes('[[screen-program-structure|Screen Program 구조]]'), 'home links to Screen Program 구조');
assert.ok(JSON.stringify(docs['sap-gui-programs']).includes('[[screen-program-structure|Screen Program 구조]]'), 'ZBC410 catalog links to Screen Program 구조');
assert.ok(JSON.stringify(docs['sap-gui-programs']).includes('SAPMZSCREEN_F##'), 'ZBC410 catalog lists SAPMZSCREEN_F##');
assert.ok(JSON.stringify(docs['sap-tcode-reference']).includes('[[screen-program-structure|Screen Program 구조]]'), 'T-Code reference links SE51 to Screen Program 구조');
assert.ok(JSON.stringify(docs['bc410-01']).includes('[[screen-program-structure|Screen Program 구조]]'), 'BC410 Unit 1 links to Screen Program 구조');
assert.ok(JSON.stringify(docs['unit-08']).includes('[[screen-program-structure|Screen Program 구조]]'), 'Unit 8 links to Screen Program 구조');

// 4. Sidebar placement right between ABAP 사고 흐름 and ABAP SQL.
const html = fs.readFileSync('index.html', 'utf8');
const flowEnd = html.indexOf('</details>', html.indexOf('id="sbThinkingFlowItem"'));
const screenAt = html.indexOf('id="sbScreenProgramItem"');
const sqlAt = html.indexOf('id="sbSqlGuideItem"');
assert.ok(flowEnd !== -1 && screenAt > flowEnd && screenAt < sqlAt, 'Screen Program 구조 sits as a sidebar tab between ABAP 사고 흐름 and ABAP SQL');
assert.ok(html.includes('href="#doc/screen-program-structure"'), 'sidebar tab points to #doc/screen-program-structure');

// 5. Wiki links inside nested badges (e.g. ZBC410_F## in TYPE M · ZBC410_F##) inherit badge contrast color.
const css = fs.readFileSync('css/style.css', 'utf8');
assert.match(css, /\.nested-badge\s+\.wiki-link\s*\{[^}]*color:\s*inherit;/, 'nested-badge wiki links inherit badge text color instead of blue-on-blue');

console.log('PASS: Screen Program 구조 nested diagram, interactive PBO/PAI visualizer, sidebar tab, search and reciprocal links');
