const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const window = { addEventListener() {}, WIKI_WIDGETS: {} };
const context = vm.createContext({ window, document: { querySelector: () => null } });
function load(name) {
  const file = 'js/' + name + '.js';
  vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
}
for (const name of ['data', 'class-notes', 'exam-reviews', 'error-guide', 'lesson-days',
  'decision-tree-data', 'selection-tree-data', 'learning-tools', 'exam-workflows',
  'planner-topics', 'planner-wiki-sync', 'exam-guidance', 'report-map-data',
  'screen-map-data', 'planner-concepts']) load(name);

const { matchAll, resolve, order, hint } = window.CodeWikiExamGuidance;
const ids = (query, scope) => Array.from(matchAll(query, scope), t => t.id);
for (const [goal, scope, inputs] of [
  ['report-start', 'report', ['리포', '리포트', '레포', '레포트', '리포트 프로', '레포트 프로그램 만들기',
    ' 리 포 트   프 로 그 램 ', 'Rep', 'Report', 'rEpOrT   PrO']],
  ['screen-start', 'screen', ['스크', '스크린', '스크린 프로', '스 크 린  프 로 그 램', 'Scr', '모듈 풀']],
  ['parameter', 'report', ['파라', '파 라 미', 'para', 'PARA', 'param', 'p a r a', 'parameters']],
  ['screen-tabs', 'screen', ['탭스', '탭 스트', 'Tabst']],
  ['screen-toggle', 'screen', ['체크박', '체크 박']],
  ['salv', 'report', ['결과를 표', '결 과 를  표', 'SAL']],
]) {
  for (const input of inputs) {
    assert.equal(ids(input)[0], goal, input);
    assert.equal(ids(input, scope)[0], goal, input);
    const shared = ['screen-tabs','screen-toggle'].includes(goal);
    assert.equal(ids(input, scope === 'report' ? 'screen' : 'report').includes(goal), shared, input);
  }
}
assert.ok(matchAll('Function Mod').some(t => t.displayLabel?.startsWith('Function Module')));
for (const query of ['para', 'PARA', 'parameters']) assert.deepEqual(ids(query), ['parameter']);
assert.deepEqual(ids('리포'), ['report-start']);
for (const input of ['', ' ', '리', 'ㅅ', '스크래치', '리포트와 무관한 문장']) assert.deepEqual(ids(input), [], input);
for (const input of ['리포', '리포트 프로', '스크', '파라', 'para']) assert.equal(resolve({ text: input }).topic, undefined);
assert.deepEqual(ids('SELECT OPTIONS'), ['options']);
assert.deepEqual(ids('NO INTERVALS NO-EXTENSION'), ['single-option']);
assert.deepEqual(ids('Radio Button', 'report'), ['radio']);
assert.deepEqual(ids('Radio Button', 'screen'), ['screen-radio']);
assert.deepEqual(ids('Local Scrolling'), ['screen-tabs-local']);

// The side panel uses the same scope as its list. Manual choices and direct
// Enter submissions remain independent of automatic matches.
const automatic = { text: '라디오 버튼', done: false };
const personal = { text: '입력칸', direct: true, planner: true, done: false };
const manual = { text: '라디오 버튼', topic: 'screen-radio', phase: 'check', done: false };
const list = { items: [automatic, personal, manual] };
const saved = JSON.stringify(list);
assert.equal(resolve(automatic).topic.id, 'screen-radio');
assert.equal(resolve({ text: '프로그램 만들기' }).topic, undefined);
for (const [scope, radio, field, excluded] of [
  ['report', 'radio', 'parameter', 'screen-start'],
  ['screen', 'screen-radio', 'screen-fields', 'parameter']
]) {
  const [inferred, direct, selected] = order(list, false, scope);
  assert.equal(inferred.topic.id, radio);
  assert.equal(resolve(automatic, scope).topic, inferred.topic);
  assert.equal(direct.topic, undefined);
  assert.equal(direct.matches[0].id, field);
  const choices = hint(direct);
  assert.ok(choices.includes('value="' + field + '"'));
  assert.ok(!choices.includes('value="' + excluded + '"'));
  assert.equal(selected.topic.id, manual.topic);
  assert.equal(selected.phase, manual.phase);
  assert.ok(hint(selected).includes('value="screen-radio" selected'));
}
assert.equal(JSON.stringify(list), saved);

// A suggestion must appear under the field on input alone, without submitting a search.
let logged = 0;
window.CodeWikiPlannerSearchLog = { setUser() {}, reset() {}, record() { logged++; } };
window.CodeWikiExamChecklist = { plan: () => ({ title: '연습', program: 'report', items: [] }) };
load('planner');
const results = {};
const slot = { querySelector: selector => selector === '.dp-search-results' ? results : null };
window.CodeWikiPlanner.mountStandalone(slot, { id: 'test', status: 'approved', role: 'student' });
for (const [value, id, label] of [
  ['리', undefined], ['리포', 'report-start', 'Report Program 만들기'],
  ['리포트 프로', 'report-start', 'Report Program 만들기'], ['para', 'parameter', '값 하나 입력']
]) {
  slot.oninput({ target: { value, classList: { contains: cls => cls === 'dp-search-input' } } });
  assert.equal(results.innerHTML.match(/data-add-topic="([^"]+)"/)?.[1], id);
  if (id) assert.ok(results.innerHTML.includes(label));
}
assert.equal(logged, 0);
console.log('PASS: planner prefix suggestions, scoped matching, unchanged classification and local typing');
