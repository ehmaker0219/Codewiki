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
  'planner-actions', 'planner-wiki-index', 'exam-guidance', 'exam-checklist', 'planner']) {
  vm.runInContext(fs.readFileSync(`js/${name}.js`, 'utf8'), ctx, { filename: name });
}
const guide = window.CodeWikiExamGuidance;
const goals = new Map(Array.from(guide.byId.values(), topic => [topic.id, {
  topic: topic.id, text: topic.label,
  tasks: guide.work({}, topic).groups.flatMap(g => g.tasks.map(t => ({ ...t, group: g.title })))
}]));
const ordered = (...ids) => window.CodeWikiPlanner.orderedTasks(ids.map(id => goals.get(id)));
const listButton = guide.suggest('List에 Button을 넣고 싶어', 'report').tasks[0];
const toolbar = guide.suggest('툴바에 버튼 넣기', 'screen').tasks[0];
const clickEvents = guide.suggest('DOUBLE_CLICK', 'report').tasks[0];
const eventTasks = ordered(toolbar.id, listButton.id, clickEvents.id, 'screen-grid');
for (const t of [listButton, toolbar, clickEvents]) {
  const rows = eventTasks.filter(r => r.goal.topic === t.id);
  assert.deepEqual(Array.from(rows, r => r.key), Object.keys(t.wikiSteps));
  assert.ok(rows.every(r => r.where === guide.taskHint(t, r).where));
  assert.equal(rows[0].part, 'gridCheck');
  assert.equal(eventTasks[rows[0].before].goal.topic, 'screen-grid');
  const methods = rows.filter(r => (r.part === 'gridToolbar' || r.part === 'gridClick') && !r.where.includes('SET_FIELDCATALOG'));
  assert.match(methods[0].where, /^C01 .*DEFINITION .*PUBLIC SECTION/);
  assert.match(methods[1].where, /^C01 .*IMPLEMENTATION/);
  assert.ok(methods.every(r => r.where.startsWith('C01 ')));
  assert.equal(rows.at(-2).part, 'gridBind');
  assert.match(rows.at(-2).where, /^O01 .*INIT_ALV/);
  assert.equal(rows.at(-1).part, 'gridVerify');
}
assert.match(ordered(clickEvents.id)[3].where, /^F01 .*SET_FIELDCATALOG/);
const nameClick = guide.suggest('HOTSPOT_CLICK', 'report').tasks[0];
assert.match(guide.taskHint(nameClick, { key: 's2' }).where, /^C01 .*DEFINITION.*IMPLEMENTATION/);
const listSteps = ordered(listButton.id);
assert.deepEqual(Array.from(listSteps, r => r.part), [
  'gridCheck', ...Array(5).fill('gridRows'), ...Array(3).fill('gridDisplay'),
  ...Array(3).fill('gridPopup'), ...Array(3).fill('gridClick'), 'gridBind', 'gridVerify'
]);
assert.match(listSteps[1].when, /20자/);
assert.match(listSteps[5].where, /ENDLOOP/);
assert.match(listSteps[10].where, /Layout → F6/);
assert.match(listSteps[15].where, /Grid 생성 성공 후 최초 표시 직전/);
assert.match(listSteps[15].when, /ON_BUTTON_CLICK/);
assert.match(ordered(toolbar.id).at(-2).when, /ON_TOOLBAR.*ON_USER_COMMAND/);
const contextMenu = guide.suggest('우클릭', 'screen').tasks[0];
const menuSteps = ordered(contextMenu.id);
assert.deepEqual(Array.from(menuSteps, step => step.where.split(' · ')[0]), ['C01', 'C01', 'O01', 'Menu Painter', 'C01']);
assert.ok(menuSteps.every(row => row.part === 'gridContext'));
assert.match(menuSteps.at(-1).when, /MENU에 E_OBJECT/);
for (const scope of ['report', 'screen']) {
  const topic = guide.suggest('FOR ALL ENTRIES', scope).tasks[0];
  const rows = window.CodeWikiPlanner.orderedTasks([goals.get(topic.id)], scope);
  assert.deepEqual(Array.from(rows, row => row.key), ['s1', 's2', 's3']);
  assert.ok(rows.every(row => row.part === (scope === 'report' ? 'start' : 'pai')));
  assert.match(guide.taskHint(topic, rows[1]).instruction, /WHERE 전체/);
}
assert.doesNotMatch(eventTasks.map(r => [r.title, r.when, r.where].join(' ')).join('\n'), /중복 표시|이전 설정만 지우고|정렬 후 두 행/);
const pov = guide.suggest('POV', 'screen').tasks[0];
const pushbutton = guide.suggest('SSCRFIELDS-UCOMM', 'report').tasks[0];
assert.deepEqual(Array.from(ordered(pov.id), r => r.part), ['9','pov','pov','pov','15']);
assert.deepEqual(Array.from(ordered('screen-report', pov.id).filter(r => r.goal.topic === pov.id), r => r.part),
  ['2','pov','pov','pov','15']);
assert.deepEqual(Array.from(ordered(pushbutton.id), r => r.part), ['2','init','output','validation','15']);
assert.deepEqual(Array.from(guide.byId.get('screen-grid').links.filter(l => l.docId === 'bc405-03'), l => l.tab), ['l2','l3']);
for (const topic of [pov, pushbutton]) {
  for (const row of ordered(topic.id)) {
    const hint = guide.taskHint(topic, row, row.stage, row.report);
    assert.doesNotMatch(JSON.stringify(hint), /요구사항 확인하기|AIRPFROM|SAIRPORT|PA_CON|SO_CON/);
  }
}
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

// A calculation can split the lesson examples without duplicating the
// checklist's WHERE IN step or absorbing other conditions and result checks.
const withRanges = ordered('report-start', 'options', 'no-extension', 'parameter', 'calculate');
const filterRow = withRanges.find(t => t.id === 'report:range-filter');
assert.deepEqual(Array.from(filterRow.owners).sort(), ['no-extension', 'options']);
assert.equal(filterRow.members.length, 2);
assert.equal(filterRow.stage, 6);
const hintFor = row => guide.taskHint(guide.byId.get(row.goal.topic), row, row.stage, row.report);
assert.equal(withRanges.filter(t => hintFor(t).title === 'WHERE에 IN 조건 적용').length, 1);
assert.match(hintFor(filterRow).syntax, /WHERE .* IN /);
assert.ok(withRanges.some(t => t.stage === 6 && hintFor(t).title === 'WHERE에서 단일 값 비교'));
assert.ok(withRanges.some(t => t.stage === 15 && t.goal.topic === 'no-extension'));
assert.ok(!ordered('options', 'calculate').some(t => t.id === 'report:range-filter'));
assert.ok(ordered('options', 'no-extension').some(t => t.id === 'report:query'));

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
  'names', 'group', 'function', 'before', 'initial', 'preserve', 'after', 'modules', 'keep', 'clear',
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

// The expanded event and "next task" must follow the exact same order.
const parts = rows => Array.from(rows, row => row.part).filter((key, i, all) => key !== all[i - 1]);
const reportEvents = ordered('salv', 'year', 'calculate', 'required', 'initial', 'report-start',
  'wiki-bc405-02-10535cy', 'wiki-bc405-02-1u9jb6n', 'action-write');
assert.deepEqual(parts(reportEvents), ['0', '2', 'init', 'output', 'value', 'validation', 'start', '15']);
const main = reportEvents.filter(t => t.part === 'start');
assert.deepEqual([...new Set(main.map(t => t.stage))], [5, 6, 7, 8]);
assert.equal(reportEvents.filter(t => t.part === 'value').length, 3);
const screenEvents = ordered('screen-start', 'screen-radio', 'screen-validate', 'action-get-parameter-id',
  'action-on-input', 'action-set-cursor', 'action-sort', 'wiki-bc410-02-r83a9t');
assert.deepEqual(parts(screenEvents), ['0', '9', 'load', '10', 'pbo', 'pai', '15']);
for (const [part, keys] of Object.entries({pbo: ['before','status','initial'], pai: ['fieldCheck','after','keep','air']})) {
  for (const key of keys) assert.equal(screenEvents.find(t => t.key === key).part, part, key);
}
const byTopic = id => screenEvents.filter(row => row.goal.topic === id);
assert.deepEqual(parts(byTopic('wiki-bc410-02-r83a9t')), ['pbo', 'pai']);
assert.equal(byTopic('action-get-parameter-id')[0].part, 'load');
assert.equal(byTopic('action-set-cursor')[0].part, 'pbo');
assert.equal(byTopic('action-on-input')[0].part, 'pai');
assert.equal(byTopic('action-sort')[0].part, 'pai');
assert.equal(ordered('report-start','action-sort').find(row => row.goal.topic === 'action-sort').part, 'start');
for (const program of ['report', 'screen']) {
  const topics = [...guide.topicsFor(program), ...Array.from(guide.byId.values()).filter(
    t => t.source === 'wiki-search' && (t.scope === 'both' || t.scope === program))];
  const all = ordered(...topics.map(t => t.id));
  assert.equal(parts(all).length, new Set(parts(all)).size, 'one contiguous section per block');
  assert.ok(all.every((t, i) => t.index === i && (t.before === undefined || t.before < i)));
  assert.deepEqual(Array.from(all, t => t.id), Array.from(ordered(...topics.reverse().map(t => t.id)), t => t.id));
}
console.log('PASS: Report and Screen event blocks, shared actions, stable ordering and prerequisite jumps');
