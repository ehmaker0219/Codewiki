const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const model = vm.createContext({ window: { WIKI_WIDGETS: {}, addEventListener() {} }, document: { querySelector: () => null } });
for (const name of ['data', 'ui5-data', 'class-notes', 'exam-reviews', 'error-guide',
  'lesson-days', 'textbook', 'example-notes', 'decision-tree-data', 'decision-tree',
  'selection-tree-data', 'selection-tree', 'table-build-tree', 'learning-tools',
  'report-map-data', 'screen-map-data', 'planner-concepts',
  'exam-workflows', 'planner-topics', 'planner-wiki-sync', 'exam-guidance']) {
  const filename = `js/${name}.js`;
  vm.runInContext(fs.readFileSync(filename, 'utf8'), model, { filename });
}
const { CodeWikiPlannerConcepts: { all, search }, CodeWikiLearning: learning, WIKI_DOCS: docs,
  CodeWikiReportMapData: report, CodeWikiScreenMapData: screen } = model.window;
const index = learning.indexDocuments(Object.values(docs));

// Check the entire source set, including future branches and keywords, without
// maintaining a separate list of destinations in the planner.
let count = 0;
for (const [scope, map] of Object.entries({ report, screen })) {
  for (const stage of map.stages) {
    for (const node of [stage, ...stage.branches]) {
      const id = `${scope}/${stage.id}` + (node === stage ? '' : '/' + node.id);
      const hit = all[count++];
      assert.equal(hit.id, id);
      assert.equal(hit.kind, node === stage ? 'stage' : 'branch');
      assert.equal(hit.scope, scope);
      assert.equal(hit.stageId, stage.id);
      assert.equal(hit.step, stage.step);
      assert.equal(hit.label, node.label || node.title);
      assert.equal(hit.context, stage.prompt);
      assert.equal(hit.link, node.link);
      const { docId, tab, term } = hit.link;
      const dest = learning.resolveLinkTarget(index, docId, term, { tabId: tab });
      assert.ok(dest?.sectionId && dest.tabId === tab, id + ' must open a specific section in ' + docId);
      for (const query of [hit.label, ...node.keywords]) {
        assert.ok(search(query, scope).includes(hit), id + ' missing for ' + query);
      }
    }
  }
}
assert.equal(count, all.length);
assert.equal(count, new Set(all.map(hit => hit.id)).size);

for (const [query, expected] of [
  ['기간', 'report/inputs/select-options'],
  ['기간입력', 'report/inputs/select-options'],
  ['라디오버튼을 통해서 표시할 데이터가 바뀌었으면 좋겠어', 'screen/layout/layout-fields'],
  ['두번째 탭을 기본으로 할래', 'screen/navigation/subscreen-tabstrip'],
  ['SELECT-OPTIONS로 기간을 입력하고 싶어요', 'report/inputs/select-options'],
  ['no extension', 'report/inputs/select-options'],
  ['계산용 테이블에 어떤 칼럼을 넣어야 해요?', 'report/output/ingredients'],
  ['like line of', 'report/types/declaration'],
  ['JOIN', 'report/select/join'],
  ['collect', 'report/calculate/aggregate'],
  ['입력칸 배치', 'screen/layout/layout-fields'],
  ['화면에 입력칸을 배치하고 싶어요', 'screen/layout/layout-fields'],
  ['버튼 동작', 'screen/pai/ok-code-case'],
  ['커서위치', 'screen/pbo/cursor-position'],
  ['탭을 전환하고 싶어요', 'screen/navigation/subscreen-tabstrip'],
  ['PAI Scrolling', 'screen/navigation/subscreen-tabstrip'],
  ['loop at screen', 'screen/pbo/loop-screen'],
  ['POPUP TO CONFIRM', 'screen/pai/exit-command']
]) assert.equal(search(query)[0]?.id, expected, query);

assert.equal(search('라디오버튼', 'report')[0].id, 'report/inputs/radio');
assert.equal(search('라디오 버튼', 'screen')[0].id, 'screen/layout/layout-fields');
assert.ok(search('화면').length > 6, 'do not truncate broad searches in the data layer');
assert.ok(search('IN').every(hit => hit.stageId !== 'events'));
assert.ok(search('SELECT').every(hit => hit.stageId !== 'inputs'));
assert.ok(search('LOOP AT SCREEN').every(hit => hit.id.startsWith('screen/pbo')));
assert.equal(search('PBO', 'report').length, 0);
for (const query of ['', '   ', '????', 'NOT_A_REAL_IDENTIFIER', 'constructor']) assert.equal(search(query).length, 0);

// A reading link can have no checklist. Don't turn a loose overlap (e.g.
// '입력' in a BC430 title) into an unrelated implementation task.
const { matchAll } = model.window.CodeWikiExamGuidance;
const ids = (query, scope) => Array.from(matchAll(query, scope), hit => hit.id);
for (const [query, recipe] of [
  ['날짜를 입력받고 싶어', 'options'], ['시작일과 종료일 입력', 'options'],
  ['버튼을 눌러 다른 화면을 열고 싶어요', 'screen'], ['입력칸을 만들고 싶어요', 'screen-fields'],
  ['표로 보여줘', 'salv'], ['날짜를 비워두면 오류가 나게', 'required'],
  ['라디오버튼으로 화면 변경', 'screen-radio'], ['라디오버튼으로 표시 데이터 변경', 'screen-radio'],
  ['기간 입력', 'options'], ['기간을 입력하고 싶어요', 'options'], ['기간', 'options'],
  ['SELECT-OPTIONS', 'options'], ['SELECT OPTIONS', 'options'], ['PARAMETERS', 'parameter'],
  ['NO EXTENSION', 'no-extension'], ['NO INTERVALS', 'no-intervals'],
  ['NO INTERVALS NO-EXTENSION', 'single-option'], ['JOIN', 'join'], ['SALV', 'salv'],
  ['입력칸 배치', 'screen-fields'], ['버튼 동작', 'screen'], ['OK_CODE', 'screen'],
  ['탭 전환', 'screen-tabs'], ['Local Scrolling', 'screen-tabs-local'], ['PAI Scrolling', 'screen-tabs-pai'],
  ['Checkbox', 'screen-toggle'], ['CALL SCREEN', 'screen-dialog'], ['READ TABLE WITH KEY', 'lookup']
]) assert.deepEqual(ids(query), [recipe], query);
assert.deepEqual(ids('Radio Button', 'report'), ['radio']);
assert.deepEqual(ids('Radio Button', 'screen'), ['screen-radio']);
assert.deepEqual(ids('기간 입력', 'screen'), []);
assert.deepEqual(ids('입력칸 배치', 'report'), []);
assert.deepEqual(ids('Local Scrolling', 'report'), []);
assert.deepEqual(ids('커서 위치'), []);
assert.deepEqual(ids('SET CURSOR FIELD'), []);
for (const query of ['LOOP AT SCREEN', 'MODIFY SCREEN']) {
  assert.deepEqual(ids(query, 'screen'), ['screen-toggle']);
  assert.deepEqual(ids(query, 'report'), ids('MODIF ID'));
  assert.equal(matchAll(query, 'report')[0].course, 'BC405');
  assert.equal(matchAll(query).length, 2);
}
console.log(`Planner concept search passed (${count} map entries).`);
