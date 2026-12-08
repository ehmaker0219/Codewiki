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

// 1. Nested diagram structure mirrors Internal Table 구조 depth hierarchy.
const nestedBlock = doc.sections[0].blocks.find(b => b.type === 'nested');
assert.ok(nestedBlock, 'first section includes a nested visual diagram');
assert.equal(nestedBlock.root.title, 'MODULE POOL PROGRAM');
assert.equal(nestedBlock.root.code, 'SAPMZBC410_F##');
const mainChild = nestedBlock.root.children.find(c => c.title.includes('MAIN PROGRAM'));
assert.ok(mainChild, 'Main Program card exists');
assert.equal(mainChild.items.length, 4, 'Main Program shows TOP/O01/I01/F01 Include cards');
for (const suffix of ['TOP', 'O01', 'I01', 'F01']) {
  assert.ok(mainChild.items.some(it => String(it.example || '').includes(suffix)), `Include card exists for ${suffix}`);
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
assert.match(slot.innerHTML, /SAPMZBC410_F##/);
assert.match(slot.innerHTML, /MZBC410_F##TOP/);
assert.match(slot.innerHTML, /MZBC410_F##O01/);
assert.match(slot.innerHTML, /MZBC410_F##I01/);
assert.match(slot.innerHTML, /MZBC410_F##F01/);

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
assert.match(slot.innerHTML, /CLEAR gv_ok_code/);

clickMove(1);
assert.match(slot.innerHTML, /data-step="pbo"/, 'next from step 6 (PAI) loops back to step 2 (PBO)');

// 3. Search, aliases, and reciprocal links across home, ZBC410 catalog, and Unit 8.
const index = learning.indexDocuments(Object.values(docs));
for (const query of ['Screen Program 구조', 'PBO', 'PAI', 'Flow Logic', 'TOP Include', 'O01 Include', 'I01 Include', 'F01 Include', 'OK_CODE']) {
  const hits = learning.search(index, query);
  assert.ok(hits.some(r => r.doc.id === 'screen-program-structure'), `search finds screen-program-structure for ${query}`);
}
assert.ok(JSON.stringify(docs['welcome-abap']).includes('[[screen-program-structure|Screen Program 구조]]'), 'home links to Screen Program 구조');
assert.ok(JSON.stringify(docs['sap-gui-programs']).includes('[[screen-program-structure|Screen Program 구조]]'), 'ZBC410 catalog links to Screen Program 구조');
assert.ok(JSON.stringify(docs['unit-08']).includes('[[screen-program-structure|Screen Program 구조]]'), 'Unit 8 links to Screen Program 구조');

// 4. Sidebar placement right between ABAP 사고 흐름 and ABAP SQL.
const html = fs.readFileSync('index.html', 'utf8');
const flowEnd = html.indexOf('</details>', html.indexOf('id="sbThinkingFlowItem"'));
const screenAt = html.indexOf('id="sbScreenProgramItem"');
const sqlAt = html.indexOf('id="sbSqlGuideItem"');
assert.ok(flowEnd !== -1 && screenAt > flowEnd && screenAt < sqlAt, 'Screen Program 구조 sits as a sidebar tab between ABAP 사고 흐름 and ABAP SQL');
assert.ok(html.includes('href="#doc/screen-program-structure"'), 'sidebar tab points to #doc/screen-program-structure');

console.log('PASS: Screen Program 구조 nested diagram, interactive PBO/PAI visualizer, sidebar tab, search and reciprocal links');
