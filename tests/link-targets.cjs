const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = { window: {} };
for (const name of ['data', 'ui5-data', 'class-notes', 'exam-reviews', 'lesson-days', 'textbook', 'example-notes', 'learning-tools',
  'decision-tree-data', 'decision-tree', 'selection-tree-data', 'selection-tree']) {
  vm.runInNewContext(fs.readFileSync(`js/${name}.js`, 'utf8'), context);
}
const { indexDocuments, resolveLinkTarget, search, plain } = context.window.CodeWikiLearning;
const docs = Object.values(context.window.WIKI_DOCS);
const index = indexDocuments(docs);
const resolve = (id, term, options) => resolveLinkTarget(index, id, term, options);
const section = (id, target) => context.window.WIKI_DOCS[id].sections[Number(target.sectionId.slice(4)) - 1];
function assertRow(id, term, title, rowTerm, options) {
  const target = resolve(id, term, options);
  assert.ok(target, `${id}/${term}: has a document target`);
  const content = section(id, target);
  assert.equal(content.title, title);
  assert.ok(Number.isInteger(target.blockIndex), `${term}: block position present`);
  assert.ok(Number.isInteger(target.rowIndex), `${term}: row position present`);
  assert.ok(plain(content.blocks[target.blockIndex].rows[target.rowIndex].join(' ')).toUpperCase().includes(rowTerm.toUpperCase()));
  return target;
}
for (const term of ['READ TABLE', 'READ TABLE ... WITH KEY', 'LOOP', 'INSERT', 'MODIFY', 'APPEND']) {
  assertRow('unit-05', term, '행 추가·조회·수정·삭제', term.split(' ...')[0]);
}
assertRow('unit-06', 'INSERT', 'INSERT·UPDATE·MODIFY·DELETE', 'INSERT dbtab');
assertRow('unit-06', 'MODIFY', 'INSERT·UPDATE·MODIFY·DELETE', 'MODIFY dbtab');
assertRow('unit-06', 'IN', 'WHERE 조건과 NULL', 'IN (');
assertRow('unit-06', 'BETWEEN', 'WHERE 조건과 NULL', 'BETWEEN');
assertRow('unit-07', 'PARAMETERS', 'Classic ABAP Report와 Selection Screen', 'PARAMETERS');
assertRow('unit-07', 'SELECT-OPTIONS', 'Classic ABAP Report와 Selection Screen', 'SELECT-OPTIONS');
assertRow('sap-tcode-reference', 'SE37', 'Program과 화면 개발', 'Function Builder');
assert.equal(section('unit-06', resolve('unit-06', 'SELECT')).title, 'SELECT 기본 구조와 호스트 변수');
assert.equal(section('unit-05', resolve('unit-05', 'MOVE-CORRESPONDING')).title, 'Structure 간 MOVE-CORRESPONDING');
assert.equal(section('bc430-02', resolve('bc430-02', 'Domain')).title, 'Domain — Technical Attribute와 SE11 절차');
assert.equal(section('bc430-02', resolve('bc430-02', 'Data Element')).title, 'Data Element — Semantic Attribute와 SE11 절차');
const viewSectionTitle = 'Creating Database Views — View 생성 · Join 규칙 · Dynamic Attachment';
const viewTarget = assertRow('bc430-08', 'View', viewSectionTitle, 'Database view');
assert.equal(viewTarget.tabId, 'l1', 'bare View opens its explanation in the Database View lesson');
assert.equal(section('bc430-08', resolve('bc430-08', 'Views')).title, viewSectionTitle);
const viewCreation = resolve('bc430-08', 'SE11에서 View 만드는 법');
assert.equal(section('bc430-08', viewCreation).blocks[viewCreation.blockIndex].type, 'practice', 'creation links still open the step-by-step guide');
assert.equal(section('unit-03', resolve('unit-03', 'DATA TYPE')).title, '주요 기본 타입');
assert.equal(section('unit-05', resolve('unit-05', 'Internal Table')).title, 'Internal Table의 종류와 접근');
assert.equal(section('unit-04', resolve('unit-04', 'CALL FUNCTION')).title, 'Function Group과 Function Module');
const assignment = resolve('unit-03', '=');
assert.equal(section('unit-03', assignment).title, '변수 선언과 대입');
assert.equal(assignment.blockIndex, 1, 'assignment opens the explanatory paragraph instead of a different arithmetic example');
const forOperand = resolve('unit-07', 'FOR');
assert.ok(section('unit-07', forOperand).blocks[forOperand.blockIndex].paragraphs.some(text => text.startsWith('FOR 뒤에는')), 'FOR points to its operand explanation');
assert.equal(resolve('unit-07', 'RANGES'), null, 'a related-document mention is not an explanation in this document');
assert.equal(resolve('unit-05', context.window.WIKI_DOCS['unit-05'].title), null, 'whole-document navigation does not jump to an arbitrary mention');
assert.equal(resolve('missing-document', 'SELECT'), null);
assert.equal(resolve('unit-05', 'unknown-keyword'), null);
assert.equal(resolve('unit-05', '  '), null);

for (const [term, tabId, scenarioId] of [
  ['RANGES', 'selection-conditions', 'ranges'],
  ['출생연도', 'selection-conditions', 'year'],
  ['UNIT_CONVERSION_SIMPLE', 'data-calculation', 'api']
]) {
  const target = resolve('abap-thinking-flow', term, { tabId });
  assert.equal(target.tabId, tabId);
  assert.equal(target.scenarioId, scenarioId, `${term}: activate the example containing the match`);
  const widget = section('abap-thinking-flow', target).blocks[target.blockIndex];
  assert.equal(widget.type, 'widget');
  assert.ok(widget.scenarios.some(scenario => scenario.id === target.scenarioId), 'resolved example belongs to the target widget');
}
assert.equal(resolve('unit-05', 'READ TABLE').scenarioId, undefined, 'ordinary document targets do not carry a widget selection');

for (const modeId of ['classic', 'new']) {
  const where = resolve('abap-sql-guide', 'WHERE', { modeId });
  assert.equal(where.modeId, modeId);
  assert.equal(where.tabId, 'filter');
  assert.equal(section('abap-sql-guide', where).title, 'WHERE 조건 · SELECT-OPTIONS · LIKE · NULL');
  assert.equal(resolve('abap-sql-guide', 'GROUP BY', { tabId: 'filter', modeId }).modeId, modeId);
}
assert.equal(resolve('unit-05', 'READ TABLE', { tabId: 'l1' }), null, 'explicit tabs are not overridden by a keyword hint');
assert.equal(resolve('unit-05', 'READ TABLE', { tabId: 'all' }).tabId, 'l2');

const fixture = [{ id: 'fixture', title: 'Fixture', sections: [
  { title: '관련 문서', blocks: [{ type: 'text', paragraphs: ['IF ONLY_IN_RELATED'] }] },
  { title: 'ENDIF and INTO and SELECT-OPTIONS', blocks: [{ type: 'code', code: 'ENDIF. INTO TABLE lt_data. SELECT-OPTIONS so_id FOR gv_id.' }] },
  { title: 'An example', mode: 'new', blocks: [{ type: 'code', code: 'IF sy-subrc = 0. ENDIF.' }] },
  { title: 'Syntax', tab: 'filter', mode: 'classic', blocks: [{ type: 'table', headers: ['Statement', 'Meaning'], rows: [
    ['IF', '조건을 확인한다.'], ['IN', 'Selection Table을 적용한다.'], ['SELECT', 'DB에서 읽는다.'], ['=', '값을 대입한다.']
  ] }] },
  { title: 'COMMIT', tab: 'dml', mode: 'both', blocks: [{ type: 'text', paragraphs: ['COMMIT WORK'] }] }
]}];
const fixtureIndex = indexDocuments(fixture);
for (const [term, rowIndex] of [['IF', 0], ['IN', 1], ['SELECT', 2], ['=', 3]]) {
  const target = resolveLinkTarget(fixtureIndex, 'fixture', term);
  assert.equal(target.sectionId, 'sec-4', `${term}: whole-token explanation beats partial matches and incidental code`);
  assert.equal(target.rowIndex, rowIndex);
}
assert.equal(resolveLinkTarget(fixtureIndex, 'fixture', 'ONLY_IN_RELATED'), null);
assert.equal(resolveLinkTarget(fixtureIndex, 'fixture', 'COMMIT', { modeId: 'classic' }).modeId, 'classic', 'shared sections preserve requested syntax mode');
assert.equal(resolveLinkTarget(fixtureIndex, 'fixture', 'COMMIT').modeId, null, 'both is never returned as a selected mode');
assert.equal(resolveLinkTarget(fixtureIndex, 'fixture', 'IF', { modeId: 'new' }).sectionId, 'sec-3');

// Metadata must not reorder or rewrite the pre-existing search corpus. This
// checks all real blocks, including nested diagrams, tables and code samples.
function legacyBlockText(block) {
  if (typeof block === 'string') return [plain(block)];
  if (Array.isArray(block)) return block.flatMap(legacyBlockText);
  if (!block || typeof block !== 'object') return [];
  return Object.entries(block).filter(([key]) => !['type', 'style', 'id', 'widgetId', 'sourceDocId', 'example', 'src', 'alt'].includes(key))
    .flatMap(([key, value]) => key === 'code' ? [String(value)] : legacyBlockText(value));
}
for (const indexed of index) {
  const doc = indexed.doc;
  const originalText = [doc.summary, doc.subtitle, ...doc.sections.flatMap(s => [s.title, ...legacyBlockText(s.blocks)])]
    .map(raw => String(raw ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  assert.deepEqual(Array.from(indexed.entries, entry => entry.text), originalText, `${doc.id}: search text and ordering unchanged`);
}
for (const term of ['CHANGING', 'sy-subrc', 'lv_double', 'LZDEMOTOP']) {
  assert.ok(search(index, term).some(result => result.snippet.toLowerCase().includes(term.toLowerCase())));
}
console.log('PASS: semantic document targets, exact table rows, token boundaries, explicit views and preserved search corpus');
