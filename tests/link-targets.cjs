const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = { window: {} };
for (const name of ['data', 'ui5-data', 'class-notes', 'exam-reviews', 'error-guide', 'lesson-days', 'textbook', 'example-notes', 'learning-tools',
  'decision-tree-data', 'decision-tree', 'selection-tree-data', 'selection-tree']) {
  vm.runInNewContext(fs.readFileSync(`js/${name}.js`, 'utf8'), context);
}
const { indexDocuments, resolveLinkTarget, search, plain } = context.window.CodeWikiLearning;
const docs = Object.values(context.window.WIKI_DOCS);
const index = indexDocuments(docs);
const resolve = (id, term, options) => resolveLinkTarget(index, id, term, options);
const section = (id, target) => context.window.WIKI_DOCS[id].sections[Number(target.sectionId.slice(4)) - 1];
for (const [oldTerm, screenMessage] of [
  ['Field is unknown', 'Field "GV_CARRID" is unknown.'],
  ['Type is unknown', 'Type "TS_FLIGHT" is unknown.'],
  ['Component · Internal Table 구분 오류', '"GT_FLIGHTS" is a table without a header line and therefore has no component called "CARRID".'],
  ['Activate 실패', 'Activation errors'],
  ['Host Variable @ 오류', 'The variable "GT_DATA" must be escaped using "@".'],
  ['SELECT 쉼표 오류', 'The elements in the "SELECT LIST" list must be separated using commas.'],
  ['INTO 위치', 'The INTO/APPENDING clause must be at the end of the SELECT.'],
  ['Inline DATA 오류', 'The INTO/APPENDING clause must be at the end of the SELECT.']
]) {
  const target = resolve('abap-error-guide', screenMessage);
  const legacyTarget = resolve('abap-error-guide', oldTerm);
  assert.ok(target, `${screenMessage}: actual diagnostic message can be located`);
  assert.ok(legacyTarget, `${oldTerm}: existing diagnostic links remain valid`);
  assert.equal(target.tabId, 'editor');
  assert.equal(legacyTarget.tabId, target.tabId);
  assert.equal(legacyTarget.sectionId, target.sectionId, `${oldTerm}: legacy and actual messages reach the same explanation`);
  assert.ok(section('abap-error-guide', target).title.startsWith(screenMessage), `${screenMessage}: link reaches its explanation instead of a category summary`);
}
for (const term of [
  'BCD_ZERODIVIDE', 'COMPUTE_FLOAT_ZERODIVIDE', 'COMPUTE_INT_ZERODIVIDE',
  'CONVT_NO_NUMBER', 'GETWA_NOT_ASSIGNED', 'OBJECTS_OBJREF_NOT_ASSIGNED',
  'CALL_FUNCTION_CONFLICT_TYPE', 'ITAB_DUPLICATE_KEY',
  'DATA_LENGTH_0', 'GEN_INCLUDE_NOT_EXEC', 'DYNPRO_NOT_FOUND', 'DYNPRO_SYNTAX_ERROR',
  'LOAD_PROGRAM_NOT_FOUND', 'SYNTAX_ERROR', 'TYPELOAD_NEW_VERSION',
  'COLLECT_OVERFLOW', 'COLLECT_OVERFLOW_TYPE_P', 'CALL_METHOD_CONFLICT_TYPE',
  'COMPUTE_BCD_OVERFLOW', 'COMPUTE_INT_PLUS_OVERFLOW', 'TABLE_ILLEGAL_STATEMENT', 'SAPSQL_PARSE_ERROR'
]) {
  const dumpTarget = resolve('abap-error-guide', term);
  assert.ok(dumpTarget, `${term}: Runtime Error link has a target`);
  assert.equal(dumpTarget.tabId, 'dump', `${term}: opens Short Dump`);
  const diagnostic = section('abap-error-guide', dumpTarget);
  assert.ok(diagnostic.title.split(' · ').includes(term) || diagnostic.aliases?.includes(term), `${term}: opens its own diagnostic instead of a similarly named error`);
  assert.equal(diagnostic.hideToc, undefined, `${term}: diagnostic is listed in the Short Dump contents`);
}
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
assertRow('bc405-05', 'GET_SELECTED_ROWS', 'ALV Grid Method · 현재 Cell과 선택한 Cell·행 구분하기', 'ET_ROW_NO', {tabId: 'l3'});
assertRow('sap-tcode-reference', 'SE37', 'Program과 화면 개발', 'Function Builder');
for (const [tcode, term, destination] of [
  ['SE37', 'LVC_FIELDCATALOG_MERGE', 'Global Structure로 Field Catalog 만들기'],
  ['SE24', 'HOTSPOT_CLICK', 'NAME 클릭 처리하기']
]) {
  const source = assertRow('sap-tcode-reference', tcode, 'Program과 화면 개발', term);
  assert.ok(section('sap-tcode-reference', source).blocks[source.blockIndex].rows[source.rowIndex].join(' ').includes(`[[bc405-04|${term}]]`));
  assert.equal(section('bc405-04', resolve('bc405-04', term)).title, destination);
}
for (const [tcode, term] of [['SE24', 'CONTEXT_MENU_REQUEST'], ['SE41', 'Context Menu']]) {
  const source = assertRow('sap-tcode-reference', tcode, 'Program과 화면 개발', term);
  assert.ok(section('sap-tcode-reference', source).blocks[source.blockIndex].rows[source.rowIndex].join(' ').includes(`[[bc405-05|${term}]]`));
  assert.equal(resolve('bc405-05', term).tabId, 'l4');
}
const gridProblem = section('abap-error-guide', resolve('abap-error-guide', 'ALV Grid 표시 오류'));
const gridCatalog = section('bc405-04', resolve('bc405-04', 'Field Catalog 직접 만들기'));
assert.match(JSON.stringify(gridProblem), /\[\[bc405-04\|Field Catalog 직접 만들기\]\]/);
assert.match(JSON.stringify(gridCatalog), /\[\[abap-error-guide\|ALV Grid 표시 오류\]\]/);
for (const [tab, alias] of [['l1','ALV 클릭 안 됨'],['l2','ALV Button 오류'],['l3','ALV 버튼 안 보임'],['l4','ALV Context Menu 안 보임']]) {
  const diagnostic = resolve('abap-error-guide', alias);
  assert.equal(diagnostic.tabId, 'editor');
  const help = JSON.stringify(section('abap-error-guide', diagnostic));
  assert.match(help, /BUTTON_CLICK.*STYLEFNAME.*ON_BUTTON_CLICK.*ES_ROW_NO-ROW_ID.*ON_USER_COMMAND/);
  if (tab === 'l4') assert.match(help, /ON_CONTEXT_MENU_REQUEST.*CL_CTMENU=>LOAD_GUI_STATUS.*SE41.*E_OBJECT/);
  const lesson = context.window.WIKI_DOCS['bc405-05'].sections.find(s => s.tab === tab);
  assert.ok(help.includes('[[bc405-05|' + lesson.title + ']]'));
  assert.equal(resolve('bc405-05', lesson.title).tabId, tab);
  assert.ok(JSON.stringify(lesson).includes('[[abap-error-guide|' + alias + ']]'));
}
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

// Extra search aliases must not reorder or rewrite the visible search corpus.
// Check all real blocks, including nested diagrams, tables and code samples.
function legacyBlockText(block) {
  if (typeof block === 'string') return [plain(block)];
  if (Array.isArray(block)) return block.flatMap(legacyBlockText);
  if (!block || typeof block !== 'object') return [];
  return Object.entries(block).filter(([key]) => !['type', 'style', 'id', 'widgetId', 'sourceDocId', 'example', 'src', 'alt'].includes(key))
    .flatMap(([key, value]) => {
      // Practice metadata contributes search terms, not internal stage IDs or group names.
      if (block.type === 'practice' && key === 'planner') return legacyBlockText(value?.keywords);
      return key === 'code' ? [String(value)] : legacyBlockText(value);
    });
}
for (const indexed of index) {
  const doc = indexed.doc;
  const originalText = [doc.summary, doc.subtitle, ...doc.sections.flatMap(s => [s.title, ...legacyBlockText(s.blocks)])]
    .map(raw => String(raw ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const visibleEntries = indexed.entries.filter(entry => entry.entryKind !== 'section-alias');
  assert.deepEqual(Array.from(visibleEntries, entry => entry.text), originalText, `${doc.id}: visible search text and ordering unchanged`);
}
for (const term of ['CHANGING', 'sy-subrc', 'lv_double', 'LZDEMOTOP']) {
  assert.ok(search(index, term).some(result => result.snippet.toLowerCase().includes(term.toLowerCase())));
}
console.log('PASS: semantic document targets, exact table rows, token boundaries, explicit views and preserved search corpus');
