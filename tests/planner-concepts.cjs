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
for (const [query, path] of [
  ['Screen 생성', 'top/top-activate'], ['PBO', 'activate/pbo-pai-cycle'], ['PAI', 'activate/pbo-pai-cycle'],
  ['CALL SCREEN', 'navigation'], ['SET CURSOR FIELD', 'pbo/cursor-position'],
  ['PAI Scrolling', 'navigation/subscreen-tabstrip'], ['LEAVE TO SCREEN', 'navigation/set-vs-leave']
]) {
  const hits = search(query, 'report');
  assert.ok(hits.some(hit => hit.id === 'screen/' + path), 'Report + Dynpro · ' + query);
  assert.ok(hits.every(hit => hit.scope === 'report' || hit.dynpro), query);
}
for (const query of ['Module Pool', 'SE93', 'Type M', 'T-Code', 'Activate']) {
  const hits = search(query, 'report');
  assert.ok(!hits.some(hit => hit.stageId === 'setup' || hit.id === 'screen/activate/activate-all'), query);
}
for (const query of ['', '   ', '????', 'NOT_A_REAL_IDENTIFIER', 'constructor']) assert.equal(search(query).length, 0);

// A reading link can have no checklist. Don't turn a loose overlap (e.g.
// '입력' in a BC430 title) into an unrelated implementation task.
const { matchAll, topics, topicsFor } = model.window.CodeWikiExamGuidance;
const ids = (query, scope) => Array.from(matchAll(query, scope), hit => hit.id);
// The same beginner wording should lead to a task and related reading for
// the selected Program. Keep exact textbook searches and shared tools intact.
for (const [queries, reportTask, reportPath, screenTask, screenPath] of [
  [['라디오 버튼', 'Radio Button'], 'radio', 'inputs/radio', 'screen-radio', 'layout/layout-fields'],
  [['입력', '입력칸', '입력 칸', '입력칸 만들기', '입력값'], 'parameter', 'inputs/parameter', 'screen-fields', 'layout/layout-fields'],
  [['버튼', '버튼을 추가', 'Button'], 'radio', 'inputs/radio', 'screen', 'pai/ok-code-case'],
  [['프로그램 만들기', '프로그램 생성', 'Program 만들기', '프로그램을 만들고 싶어요'], 'report-start', 'events', 'screen-start', 'setup'],
  [['화면', '화면 만들기'], 'screen-report', 'top/top-activate', 'screen-start', 'setup'],
  [['필드', '입력 필드', '필드 추가'], 'parameter', 'inputs/parameter', 'screen-fields', 'layout/layout-fields'],
  [['필드 검사', '입력값 검증'], 'required', 'events/validation', 'screen-validate', 'pai/field-check']
]) {
  for (const [scope, task, path] of [['report', reportTask, reportPath], ['screen', screenTask, screenPath]]) {
    for (const query of queries) {
      assert.equal(ids(query, scope)[0], task, scope + ' · ' + query);
      const links = search(query, scope);
      assert.equal(links[0]?.id, (task.startsWith('screen') ? 'screen' : scope) + '/' + path, query);
      assert.ok(links.every(hit => (hit.scope === scope || scope === 'report' && hit.dynpro) && all.includes(hit)));
      assert.equal(new Set(links).size, links.length);
    }
  }
}
assert.equal(topicsFor(), topics);
assert.equal(topicsFor('all'), topics);
for (const topic of topics) {
  // A Grid on a Dynpro can belong to a Report or to a Module Pool.
  const shared = topic.course === 'BC430' || ['structure', 'view', 'domain'].includes(topic.id) ||
    (topic.docId === 'bc405-05' && ['l1', 'l2', 'l3', 'l4'].includes(topic.links[0].tab)) ||
    (topic.docId === 'bc414-01' && topic.links[0].tab === 'l1' && /INSERT|UPDATE|MODIFY|DELETE/.test(topic.label)) ||
    // Number Range Objects and Local Classes work the same in either Program type.
    ['bc414-06', 'bc401-02'].includes(topic.docId) ||
    (topic.docId === 'bc405-07' && topic.links[0].tab === 'l1' && topic.label.includes('FOR ALL ENTRIES'));
  const isScreen = topic.id.startsWith('screen') || topic.course === 'BC410';
  for (const scope of ['report', 'screen']) {
    const allowed = topicsFor(scope);
    const expected = scope === 'report' ? topic.id !== 'screen-start' :
      shared || (isScreen && topic.id !== 'screen-report');
    assert.equal(allowed.includes(topic), expected, scope + ' · ' + topic.id);
    for (const result of matchAll(topic.displayLabel || topic.label, scope)) {
      assert.ok(allowed.includes(result), scope + ' · ' + result.id);
    }
  }
}
for (const scope of ['report', 'screen']) {
  assert.ok(matchAll('Search Help', scope).some(hit => hit.course === 'BC430'));
  assert.ok(ids('Structure', scope).includes('structure'));
  for (const term of ['도메인에 있는 Fixed Value를 옆 행에 표시하고 싶어', '코드 옆에 설명 표시하기',
    'Fixed Values', 'GET_DOMAIN_VALUES', 'DDTEXT', 'DOMVALUE_L', 'Domain 고정값']) {
    assert.equal(ids(term, scope)[0], 'domain', term);
  }
  const guide = model.window.CodeWikiExamGuidance;
  const topic = guide.topicFor('domain', scope);
  const tasks = guide.work({planner: true}, topic).tasks;
  const hints = tasks.map(t => guide.taskHint(topic, t, undefined, {program: scope}));
  assert.ok(hints.every(h => h.title && h.where && h.instruction));
  const locations = hints.map(h => h.where).join(' ');
  if (scope === 'screen') {
    assert.match(locations, /SE11.*TOP Include.*GET_DATA.*SET_FIELDCATALOG.*INIT_ALV/);
    assert.doesNotMatch(locations, /REPORT|INITIALIZATION|START-OF-SELECTION/i);
  } else assert.match(locations, /SE11.*INITIALIZATION.*LOOP/);
}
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
  ['Checkbox', 'screen-toggle'], ['READ TABLE WITH KEY', 'lookup']
]) assert.deepEqual(ids(query), [recipe], query);
assert.deepEqual(ids('CALL SCREEN'), ['screen-dialog']);
assert.deepEqual(ids('CALL SCREEN', 'report'), ['screen-report', 'screen-dialog']);
assert.deepEqual(ids('CALL SCREEN', 'screen'), ['screen-dialog']);
assert.deepEqual(ids('Radio Button', 'report'), ['radio']);
assert.deepEqual(ids('Radio Button', 'screen'), ['screen-radio']);
assert.deepEqual(ids('기간 입력', 'screen'), []);
assert.ok(ids('입력칸 배치', 'report').includes('screen-fields'));
assert.ok(ids('Local Scrolling', 'report').includes('screen-tabs-local'));
assert.deepEqual(ids('커서 위치'), []);
assert.deepEqual(ids('SET CURSOR FIELD'), []);
for (const query of ['LOOP AT SCREEN', 'MODIFY SCREEN']) {
  assert.deepEqual(ids(query, 'screen'), ['screen-toggle']);
  assert.ok(ids(query, 'report').includes(ids('MODIF ID')[0]));
  assert.equal(matchAll(query, 'report')[0].course, 'BC405');
  assert.equal(matchAll(query).length, 2);
}

// Check every distinct destination, including shared sections beyond the first three.
model.window.CODEWIKI_PLANNER_STANDALONE = true;
model.window.CodeWikiExamChecklist = { plan: () => ({ program: 'report', title: '연습', items: [] }) };
vm.runInContext(fs.readFileSync('js/planner.js', 'utf8'), model, { filename: 'js/planner.js' });
const results = {querySelector: () => null};
const slot = { contains: () => true, querySelector: selector => selector === '.dp-search-results' ? results : null };
model.window.CodeWikiPlanner.mountStandalone(slot, { id: 'test', status: 'approved', role: 'student' });
function visibleReportLinks(value) {
  slot.oninput({ target: { value, classList: { contains: name => name === 'dp-search-input' } } });
  while (results.innerHTML.includes('data-more="documents"')) {
    const before = results.innerHTML;
    slot.onclick({target: {closest: s => s === 'button' ? {dataset: {more: 'documents'}} : null}});
    assert.notEqual(results.innerHTML, before, 'load the next group of documents');
  }
  const hrefs = Array.from(results.innerHTML.matchAll(/href="(index\.html#doc\/[^"]+)"/g), m => m[1]);
  assert.equal(new Set(hrefs).size, hrefs.length, value);
  return hrefs.map(href => {
    const [path, params] = href.replaceAll('&amp;', '&').split('?');
    const [, docId, tab] = path.split('/');
    const query = new URLSearchParams(params);
    return { docId, tab: tab || query.get('tab'), term: query.get('term') };
  });
}
assert.ok(visibleReportLinks('검색조건').length > 3, 'keep all matching sections');
// Report overview captions live in the map renderer, separately from stage titles.
const captions = fs.readFileSync('js/knowledge-map.js', 'utf8')
  .match(/const reportOverviewLabels\s*=\s*(\[[\s\S]*?\]);/);
const overview = vm.runInNewContext(captions[1]);
assert.equal(overview.length, report.stages.length);
let reportCount = 0;
for (const [i, stage] of report.stages.entries()) {
  for (const node of [stage, ...stage.branches]) {
    reportCount++;
    const label = node.title || node.label;
    const { docId, tab, term } = node.link;
    const queries = [label, node.link.label, term, ...node.keywords];
    if (node === stage) queries.push(stage.prompt, stage.overviewLabel || overview[i]);
    for (const input of new Set(queries)) {
      const visible = visibleReportLinks(input);
      assert.ok(visible.some(link => link.docId === docId && link.tab === tab && link.term === term),
        stage.id + '/' + node.id + ' not visible for ' + input);
      if (input === label) assert.ok(results.innerHTML.includes(learning.escape(label)), label);
    }
  }
}
console.log(`Planner concept search passed (${count} map entries, ${reportCount} Report entries checked in the planner).`);
