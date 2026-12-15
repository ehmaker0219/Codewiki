const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const window = { WIKI_WIDGETS: {}, addEventListener() {} };
const ctx = vm.createContext({ window, document: {
  querySelector: () => null, addEventListener() {},
  getElementById: id => id.startsWith('exam') ? {} : null
} });
for (const name of ['data', 'class-notes', 'exam-reviews', 'lesson-days', 'decision-tree-data', 'decision-tree',
  'selection-tree-data', 'selection-tree', 'learning-tools', 'exam-workflows', 'planner-topics', 'planner-wiki-sync',
  'exam-guidance', 'exam-checklist', 'planner']) {
  vm.runInContext(fs.readFileSync(`js/${name}.js`, 'utf8'), ctx, { filename: name });
}
const guide = window.CodeWikiExamGuidance;
const goals = new Map(guide.topics.map(topic => [topic.id, {
  topic: topic.id, text: topic.label,
  tasks: guide.work({}, topic).groups.flatMap(g => g.tasks.map(t => ({ ...t, group: g.title })))
}]));
const ordered = (...ids) => window.CodeWikiPlanner.orderedTasks(ids.map(id => goals.get(id)));
for (const id of goals.keys()) {
  const tasks = ordered(id);
  assert.equal(tasks.length, goals.get(id).tasks.length, id);
  assert.ok(tasks.every(t => typeof t.when === 'string' && t.when && t.where), id);
}
for (const id of ['parameter', 'parameter-like', 'options', 'no-extension', 'single-option', 'no-intervals', 'ranges', 'radio']) {
  const tasks = ordered(id);
  const filter = tasks.find(t => /WHERE/.test(t.text));
  assert.equal(filter.stage, 6, id);
  assert.match(filter.where, /SELECT · WHERE/);
  assert.ok(tasks.some(t => t.stage === 2));
}
const api = ordered('api');
assert.equal(api[0].key, 'reportName');
assert.match(api[1].where, /Pattern/);
assert.match(api[2].where, /SE37/);
assert.ok(api[2].stage < api.find(t => t.stage === 2).stage);
const report = ordered('salv', 'api', 'parameter', 'report-start');
assert.deepEqual(Array.from(report.slice(0, 4), t => t.key), ['reportPackage', 'reportType', 'reportSave', 'reportName']);
assert.equal(report.filter(t => t.key === 'reportName').length, 1);
assert.equal(report.find(t => t.key === 'reportName').uses, 4);
assert.equal(ordered('structure').at(-1).stage, 2);
assert.equal(ordered('lookup').find(t => t.text.includes('목록을 LOOP 전에')).stage, 6);
const oldCheck = 'SELECT의 WHERE에서 = 로 비교하고 실제 값을 확인했나요?';
assert.ok(guide.work({completed: {parameter: [oldCheck]}}, guide.topics.find(t => t.id === 'parameter'))
  .tasks.find(t => t.key === oldCheck).done, 'a moved Report task retains saved completion');

function sequence(tasks, keys) {
  let previous = -1;
  for (const key of keys) {
    const position = tasks.findIndex(t => t.key === key);
    assert.ok(position > previous, keys.join(' → ') + ' at ' + key);
    previous = position;
  }
}
const radio = ordered('screen-radio');
sequence(radio, ['pool', 'i01', 'command', 'saveOk', 'activate', 'create0100', 'ok', 'fields',
  'names', 'group', 'function', 'before', 'after', 'modules', 'initial', 'keep', 'clear',
  'air', 'previous', 'branch', 'aa', 'lh', 'active', 'test']);
const combined = ordered('screen-radio', 'screen-fields', 'screen-validate', 'screen-back', 'screen-tabs-pai');
sequence(combined, ['dictFirst', 'fields', 'exitLink', 'paiAfter', 'fieldCheck', 'after', 'modules', 'keep', 'clear']);
assert.equal(combined.filter(t => t.key === 'pool').length, 1);
assert.equal(combined.find(t => t.key === 'status').stage, 13);
assert.equal(combined.find(t => t.key === 'fieldCheck').where, 'SE51 · Flow Logic · PAI');
assert.match(combined.find(t => t.key === 'transaction').where, /Program → Create → Transaction/);
sequence(ordered('screen-back'), ['before', 'status', 'exitType', 'exitCode']);
sequence(ordered('screen-confirm'), ['before', 'status', 'cancelTypeE', 'callPopup']);
sequence(ordered('screen-dialog'), ['modalBtn', 'after', 'keep', 'clear', 'callModal', 'modalCreate', 'closeModal']);
sequence(ordered('screen'), ['next', 'after', 'navigate', 'destination', 'travel']);
console.log('PASS: planner prerequisites, Report filters, Screen command sequence and existing checks');
