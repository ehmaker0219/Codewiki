// Exercise real goal definitions, persisted checks and the planner bridge without a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const storage = new Map();
class Element {
  children = [];
  dataset = {};
  parentElement = {};
  classList = { toggle() {}, add() {}, remove() {} };
  firstElementChild = { setAttribute() {} };
  lastElementChild = { setAttribute() {} };
  setAttribute() {}
  contains(target) { return Boolean(target); }
  focus() {}
  scrollIntoView() {}
  remove() {}
  append(child) { this.children.push(child); }
  replaceChildren(...nodes) { this.children = nodes; }
  queries = new Map();
  querySelector(selector) {
    if (!this.queries.has(selector)) this.queries.set(selector, new Element());
    return this.queries.get(selector);
  }
  querySelectorAll() { return []; }
}
const elements = new Map();
const listeners = new Map();
const window = {
  addEventListener(type, listener) { listeners.set(type, listener); },
  dispatchEvent(event) { listeners.get(event.type)?.(); },
  CODEWIKI_PLANNER_STANDALONE: true, location: { hash: '#screen' }
};
const context = vm.createContext({
  window, Option: class {}, CustomEvent: class { constructor(type) { this.type = type; } },
  localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
  document: {
    addEventListener() {}, createElement: () => new Element(), querySelector: () => null,
    getElementById(id) {
      if (!id.startsWith('exam') && !id.startsWith('alv') && id !== 'appLayout') return null;
      if (!elements.has(id)) elements.set(id, new Element());
      return elements.get(id);
    }
  }
});
for (const name of ['data','class-notes','exam-reviews','error-guide','lesson-days','decision-tree-data',
  'selection-tree-data', 'learning-tools', 'exam-workflows', 'planner-topics', 'alv-template', 'planner-alv', 'planner-wiki-sync',
  'exam-guidance', 'exam-checklist','report-map-data','screen-map-data','planner-concepts','planner']) {
  vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), context, { filename: name });
}
const guide = window.CodeWikiExamGuidance;
const api = window.CodeWikiExamChecklist;
const keys = id => Array.from(guide.work({}, guide.topics.find(t => t.id === id)).tasks, t => t.key);
function inOrder(id, required) {
  const all = keys(id);
  let previous = -1;
  for (const key of required) {
    const next = all.indexOf(key);
    assert.ok(next > previous, id + ' missing or out of order: ' + key);
    previous = next;
  }
}

for (const { id, links, code } of guide.topics.filter(t => /^screen(?:-|$)/.test(t.id))) {
  if (id === 'screen-report') inOrder(id, ['dynproTop', 'callScreen', 'create0100']);
  else if (id === 'screen-grid') inOrder(id, ['gridRefs', 'gridControl', 'gridCreate', 'gridFirst']);
  else inOrder(id, ['pool', 'create0100']);
  assert.ok(links.some(ref => ref.docId === 'screen-program-structure' && (id === 'screen-grid' || ref.tab === 'build')), id);
  if (keys(id).includes('ok')) {
    inOrder(id, ['command', 'activate', 'ok']);
    assert.match(code, /ok_code\s+TYPE sy-ucomm/i, id);
  }
  if (keys(id).includes('saveOk')) assert.match(code, /save_ok\s+TYPE sy-ucomm/i, id);
  if (keys(id).includes('keep')) inOrder(id, ['saveOk', 'activate', 'ok', 'after', 'keep', 'clear']);
}
inOrder('screen-radio', ['pool', 'o01', 'i01', 'buttons', 'default', 'fieldResult', 'command',
  'saveOk', 'activate', 'create0100', 'screen', 'ok', 'transaction', 'fields', 'names', 'group',
  'function', 'output', 'before', 'after', 'modules', 'keep', 'clear', 'air', 'previous', 'branch',
  'aa', 'lh', 'initial', 'preserve', 'active', 'test', 'enter']);
inOrder('screen-fields', ['create0100', 'dictFirst', 'fieldResult', 'activate', 'fields', 'findButton']);
for (const id of ['radio', 'screen-tabs-local', 'screen-validate', 'screen-chain', 'screen-icon']) {
  for (const key of ['command', 'saveOk', 'ok', 'keep', 'clear']) {
    assert.ok(!keys(id).includes(key), id + ' should not require ' + key);
  }
}
assert.ok(!keys('screen-icon').includes('i01'));
assert.ok(!keys('screen-confirm').includes('saveOk'));
assert.ok(!keys('screen-tabs-local').includes('i01'));
assert.ok(!keys('radio').includes('create0100'));

const state = (id, key, mode) => api.plan(mode).items.find(t => t.topic === id).tasks.find(t => t.key === key)?.done;
const set = (id, key, value) => assert.ok(api.setGoalTask(api.plan().items.find(t => t.topic === id).index, key, value));
const tasksFor = mode => {
  const plan = api.plan(mode);
  return window.CodeWikiPlanner.orderedTasks(plan.items, plan.program);
};
const setGuide = (key, checked) => {
  const row = tasksFor('alv').find(t => t.key === key);
  assert.ok(row, key);
  assert.ok(api.setTaskGroup(row.members, checked, 'alv'));
};

// A first visit to the wiki needs no planner visit or Program selection.
{
  const learner = { id: 'wiki-first' };
  const previousHash = window.location.hash;
  window.location.hash = '#alv';
  window.CODEWIKI_PLANNER_STANDALONE = false;
  api.setUser(learner);
  assert.ok(!elements.has('examAlvToggle'), 'legacy #alv opens without a sidebar trigger');
  assert.ok(!elements.get('alvPanel').hidden);
  assert.match(elements.get('alvPlan').innerHTML, /Program 생성/);
  setGuide('reportPackage', true);
  api.setUser(null);
  api.setUser(learner);
  assert.equal(elements.get('alvProgress').value, 1);
  window.location.hash = previousHash;
  assert.equal(api.plan().program, undefined);
  assert.equal(api.plan().items.length, 0);
  api.setUser(null);
  window.CODEWIKI_PLANNER_STANDALONE = true;
}

// The standalone ALV guide stops at an empty Grid and never populates the basket.
{
  const learner = { id: 'report-with-screen' };
  api.setUser(learner);
  assert.ok(api.chooseProgram('report'));
  assert.equal(api.plan().items.length, 0);
  assert.equal(api.plan('alv').program, 'report');
  assert.deepEqual(Array.from(api.plan('alv').items, i => [i.topic, i.setup]), [['report-start', true], ['screen-report', true]]);
  const defaults = tasksFor('alv');
  const hints = defaults.map(t => guide.taskHint(guide.byId.get(t.goal.topic), t, t.stage, t.report));
  const hint = key => hints[defaults.findIndex(t => t.key === key)];
  const opening = [...new Map(defaults.map(t => [t.part, t.block])).values()].slice(0, 6);
  assert.deepEqual(opening.map(b => b.number), ['0', '1', '2', '3', '4', '5']);
  const alv = window.CodeWikiAlvTemplate;
  assert.match(opening[1].title, /Include 4개/);
  assert.match(opening[2].title, /더블클릭/);
  assert.match(opening[3].title, /TOP Include/);
  assert.match(opening[4].caption, /S01.*Main Program/);
  assert.match(opening[5].title, /Screen 0100/);
  assert.equal(hint('dynproTop').snippet, 'planner-alv-includes');
  assert.equal(hint('dynproTop').syntax, alv.includes);
  assert.match(alv.includes, /^\* +<PROGRAM_NAME>_s01, "Selection Screen$/m);
  assert.match(alv.includes, /^\* +<PROGRAM_NAME>_c01, "Class$/m);
  assert.equal(alv.includes.split('\n').filter(line => !line.startsWith('*')).length, 4);
  assert.match(hint('dynproTop').instruction, /S01.*\*.*지우/);
  assert.match(hint('makeS01').instruction, /S01.*더블클릭.*Selection Screen/);
  assert.equal(hint('selectionS01').snippet, 'planner-alv-s01');
  assert.match(hint('selectionS01').where, /^S01 Include/);
  assert.equal(hint('selectionS01').syntax, alv.selection);
  assert.match(alv.selection, /^SELECT-OPTIONS[\s\S]*NO-EXTENSION/);
  assert.doesNotMatch(alv.selection, /INITIALIZATION|START-OF-SELECTION/);
  assert.doesNotMatch(JSON.stringify(hints), /(?:\b|_)E01\b/i);
  for (const key of ['reportName','callScreen','create0100']) assert.match(hint(key).where, /^Main Program/);
  assert.equal(hint('reportName').snippet, 'planner-alv-events');
  assert.match(hint('reportName').instruction, /PERFORM get_data.*주석/);
  assert.equal(hint('reportName').syntax, alv.events);
  assert.doesNotMatch(alv.events, /SELECT-OPTIONS/);
  assert.match(alv.events, /START-OF-SELECTION\.\n +PERFORM get_data\.\n +CALL SCREEN 100\./);
  assert.equal(hint('command').syntax, 'DATA ok_code LIKE sy-ucomm.');
  assert.match(hint('ok').title, /OK_CODE/);
  assert.equal(hint('callScreen').syntax, 'CALL SCREEN 100.');
  assert.match(hint('create0100').title, /Screen 0100/);
  assert.match(hint('status').instruction, /더블클릭.*Function Keys/);
  assert.match(hint('titleName').syntax, /SET TITLEBAR 'T100'/);
  assert.match(hint('makeInit').instruction, /O01.*OUTPUT/);
  assert.match(hint('gridGuard').instruction, /go_container/);
  assert.match(hint('gridGuard').syntax, /^IF go_container IS INITIAL\./);
  assert.match(hint('gridRefs').syntax, /^\*화면 생성용\nDATA:[\s\S]*go_alv_grid\s+TYPE REF TO cl_gui_alv_grid\./);
  assert.match(hint('gridStructure').where, /TOP.*TS_DATA.*전/);
  assert.match(hint('gridStructure').instruction, /Global Structure.*더블클릭/);
  assert.doesNotMatch(JSON.stringify(hints), /\b(?:SBOOK|SFLIGHT|SCARR|SPFLI|CARRID|CONNID|FLDATE|LUGGWEIGHT|INVOICE|CUSTOMID|ORDER_DATE)\b/i);
  assert.equal(hint('gridStructure').reference.tab, 'build-table');
  for (const key of ['gridRowType','gridTable']) {
    assert.match(hint(key).where, /^TOP Include/);
    assert.equal(hint(key).snippet, 'planner-alv-data');
  }
  assert.match(hint('gridStructure').instruction, /없으면 SE11.*Global Structure/);
  assert.equal(hint('gridRowType').syntax, alv.rowType);
  assert.match(hint('gridFirst').instruction, /I_STRUCTURE_NAME.*TS_DATA.*대문자/);
  assert.match(hint('gridFirst').syntax, /i_structure_name\s+= '<DDIC_TYPE>'[\s\S]*it_outtab\s+= gt_data\./);
  assert.match(hint('gridFirst').reference.term, /SET_TABLE_FOR_FIRST_DISPLAY/);
  assert.doesNotMatch(JSON.stringify(hints), /GT_OUTPUT|GT_EXCLUDE/i);
  assert.ok(!defaults.some(t => ['saveOk','keep','clear','layoutVars','gridLayoutDecl'].includes(t.key)));
  assert.doesNotMatch(JSON.stringify(hints), /save_ok|save ok|Get from Program/i);
  assert.match(hint('gridCreate').syntax, /CREATE OBJECT go_alv_grid\s+EXPORTING i_parent = go_container/);
  assert.doesNotMatch(JSON.stringify(hints), /PA_VARI|GS_VARIANT|GS_LAYOUT|GT_SORT|GT_FCAT|GT_UIFUNC|GS_ITCOL|SET_LAYOUT|FIELD CATALOG|HOTSPOT|신호등|색상|7단계/i);
  assert.equal(defaults.at(-1).key, 'reportRun');
  assert.match(hint('reportRun').title, /빈 ALV/);
  assert.equal(hint('backNormal').syntax, alv.screen.buttons);
  assert.match(hint('backNormal').syntax.trim(), /^CASE ok_code\.\s+WHEN 'BACK' OR 'CANCEL'\.\s+LEAVE TO SCREEN 0\./);
  assert.equal(hint('backNormal').snippet, 'planner-alv-buttons');
  assert.equal(hint('pboClear').syntax, 'CLEAR ok_code.');
  assert.ok(defaults.every(t => t.key !== 'transaction' && t.key !== 'pool'));
  assert.doesNotMatch(JSON.stringify(hints), /MODULE get_data|5\.8/i);
  for (const row of defaults.filter(t => t.part === '0')) setGuide(row.key, true);
  const beforeIncludes = tasksFor('alv');
  assert.equal(beforeIncludes[beforeIncludes.find(t => t.key === 'reportName').before].key, 'dynproTop');
  setGuide('dynproTop', true);
  const beforeMain = tasksFor('alv');
  assert.equal(beforeMain[beforeMain.find(t => t.key === 'reportName').before].key, 'makeTop');
  for (const row of defaults.filter(t => ['createIncludes','2'].includes(t.part))) setGuide(row.key, true);
  const beforeEvents = tasksFor('alv');
  assert.equal(beforeEvents[beforeEvents.find(t => t.key === 'reportName').before].key, 'selectionS01');
  setGuide('selectionS01', true);
  setGuide('reportName', true);
  const partial = tasksFor('alv');
  assert.equal(partial[partial.find(t => t.key === 'reportCheck').before].key, 'callScreen');
  assert.equal(partial.find(t => t.key === 'callScreen').part, 'events');
  setGuide('callScreen', true);
  assert.equal(api.plan().items.length, 0);
  const sequence = ['reportType','reportSave','dynproTop','makeTop','makeS01','o01','i01','f01',
    'command','gridRefs','gridStructure','gridRowType','gridTable','activate','selectionS01','reportName','callScreen',
    'create0100','ok','openLayout','gridControl','controlName',
    'vertical','horizontal','saveLayout','modules','before','statusName','status','keyBACK','keyEXIT','keyCANCEL',
    'titleName','titlebar','after','backNormal','callClear','makeClear','pboClear','callInit','makeInit',
    'gridGuard','gridCreate','gridFirst','reportCheck','reportRun'];
  const positions = sequence.map(key => defaults.findIndex(t => t.key === key));
  assert.ok(positions.every((pos,i) => pos >= 0 && (!i || pos > positions[i-1])), positions.join(','));
  assert.match(hint('create0100').instruction, /더블클릭/);
  assert.doesNotMatch(JSON.stringify(hints), /Module Pool|Type M|Dialog Transaction|T-Code|SE93/);

  // Manually added Report screens share prerequisites with BC410 recipes,
  // but matching checks in the standalone tutorial never cross that boundary.
  assert.ok(!api.addGoal('screen-start'));
  for (const id of ['screen-grid', 'wiki-bc410-02-r83a9t']) {
    assert.ok(api.addGoal(id));
    assert.ok(api.removeGoal(0));
  }
  const wiki = guide.topics.find(t => t.course === 'BC410' && t.id === 'wiki-bc410-05-1vjwvg7');
  const choices = ['report-start', 'screen-report', 'parameter', 'screen', wiki.id];
  assert.deepEqual(Array.from(api.addGoals(choices.map(id => ({id})))), choices);
  assert.deepEqual(Array.from(api.plan().items, i => i.topic), choices);
  assert.equal(state('report-start', 'reportName'), false);
  assert.equal(state('screen-report', 'callScreen'), false);
  set('screen-report', 'callScreen', true);
  const merged = tasksFor();
  for (const key of ['callScreen','create0100','before','after','status','command','reportCheck','reportRun']) {
    assert.equal(merged.filter(t => t.key === key).length, 1, key);
  }
  assert.ok(!merged.some(t => t.key === 'gridLayoutForm' || t.key === 'gridFirst'));
  assert.equal(merged.find(t => t.key === 'callScreen').done, true);
  set('screen-report', 'before', true);
  api.setUser(null);
  api.setUser(learner);
  assert.deepEqual(Array.from(api.plan().items, i => i.topic), choices);
  assert.equal(state('screen-report', 'callScreen', 'alv'), true);
  assert.equal(state('screen-report', 'before', 'alv'), false);
  assert.equal(state('report-start', 'reportName', 'alv'), true);
  for (const id of ['screen', 'screen-report', wiki.id]) assert.ok(state(id, 'before') && state(id, 'callScreen'));
  set(wiki.id, 'before', false);
  assert.equal(state('screen-report', 'before'), false);
  assert.ok(api.chooseProgram('screen'));
  assert.equal(api.plan().items.length, 0);
  assert.equal(api.addGoal('screen-report'), false);
  assert.ok(api.addGoal('screen-start'));
  assert.ok(api.addGoal('screen-grid'));
  assert.ok(tasksFor().some(row => row.key === 'pool'));
  assert.ok(!tasksFor().some(row => row.key === 'callScreen'));
  assert.ok(!tasksFor().some(row => row.key === 'gridVariantDecl'), 'PA_VARI belongs to the executable Report');
  api.setUser(null);
}
{
  const learner = { id: 'alv-layout-variant' };
  api.setUser(learner);
  assert.ok(api.chooseProgram('report'));
  const appearance = guide.topics.find(t => t.docId === 'bc405-04' && t.source === 'wiki-auto');
  assert.ok(api.addGoal(appearance.id));
  const rows = window.CodeWikiPlanner.orderedTasks(api.plan().items, 'report');
  const extra = rows.filter(t => t.goal.topic === appearance.id);
  assert.deepEqual(Array.from(extra, t => t.key), ['s1', 's2', 's3', 's4']);
  assert.equal(extra[2].part, 'start');
  assert.match(guide.taskHint(appearance, extra[2], extra[2].stage, extra[2].report).syntax, /EXCP_FNAME = 'LIGHT'/);
  assert.equal(rows.filter(t => t.key === 'gridLayoutForm').length, 0);
  assert.ok(!tasksFor('alv').some(t => t.key === 'gridLayoutForm'));
  setGuide('gridFirst', true);
  api.setUser(null);
  api.setUser(learner);
  assert.ok(state('screen-report', 'gridFirst', 'alv'));
  assert.deepEqual(Array.from(api.plan().items, i => i.topic), [appearance.id]);
  api.setUser(null);
}
api.setUser({ id: 'student' });
assert.ok(api.addGoal('screen-radio'));
const reusable = ['pool', 'i01', 'create0100', 'screen', 'command', 'saveOk', 'ok', 'fieldResult', 'output'];
const specific = ['activate', 'active', 'fields', 'previous'];
for (const key of [...reusable, ...specific]) set('screen-radio', key, true);
assert.ok(api.addGoal('screen-fields'));
for (const key of reusable) assert.equal(state('screen-fields', key), true, key);
for (const key of specific) assert.equal(state('screen-fields', key), false, key);
set('screen-fields', 'ok', false);
assert.equal(state('screen-radio', 'ok'), false);
assert.equal(state('screen-radio', 'command'), true);
assert.equal(state('screen-radio', 'active'), true);
assert.ok(api.addGoal('screen-start'));
set('screen-start', 'transaction', true);
assert.equal(state('screen-radio', 'transaction'), true);
api.setUser(null);
api.setUser({ id: 'student' });
assert.equal(state('screen-radio', 'transaction'), true);
assert.equal(state('screen-fields', 'active'), false);
assert.equal(state('screen-fields', 'ok'), false);

// Opening an older list must honor the prior combined Include checkbox.
const oldGoal = (topic, completed) => ({ topic, text: topic, planner: true, done: false, completed: { [topic]: completed } });
// An untouched starter disappears only on older lists. Manually adding the
// same task to an empty list must survive the next load and remain removable.
for (const program of ['report', 'screen']) {
  const id = 'legacy-default-' + program;
  const topic = program + '-start';
  const items = [{topic, text: guide.byId.get(topic).label, planner: true, done: false}];
  const original = JSON.stringify({active: 0, lists: [{title: '이전 목록', draft: '', program, items}]});
  storage.set('cw.exam.v1:' + id, original);
  api.setUser({id});
  assert.equal(api.plan().items.length, 0);
  assert.equal(storage.get('cw.exam.v1:' + id), original);
  assert.ok(api.addGoal(topic));
  api.setUser(null);
  api.setUser({id});
  assert.deepEqual(Array.from(api.plan().items, item => item.topic), [topic]);
  assert.ok(api.removeGoal(0));
  assert.equal(api.plan().items.length, 0);
  api.setUser(null);
}
for (const [name, items] of [
  ['progress', [oldGoal('report-start', ['reportPackage'])]],
  ['complete', [{...oldGoal('report-start', []), done: true}]],
  ['manual', [oldGoal('report-start', []), oldGoal('screen-report', ['status'])]]
]) {
  const id = 'legacy-report-' + name;
  const original = JSON.stringify({active: 0, lists: [{title: name, draft: '', program: 'report', items}]});
  storage.set('cw.exam.v1:' + id, original);
  api.setUser({id});
  assert.ok(api.chooseProgram('report'));
  assert.equal(storage.get('cw.exam.v1:' + id), original);
  assert.deepEqual(Array.from(api.plan().items, i => i.topic), items.map(i => i.topic));
  if (name === 'progress') assert.ok(state('report-start', 'reportPackage'));
  if (name === 'complete') assert.ok(api.plan().items.every(item => item.done));
  if (name === 'manual') {
    assert.ok(state('screen-report', 'status'));
    assert.ok(!api.plan().items[1].tasks.some(t => t.key === 'titlebar'));
    assert.ok(api.removeGoal(1));
  }
  api.setUser(null);
}
// Existing ALV work moves to the walkthrough without consuming a manual goal.
// Preserve personal subtasks and progress even on the next save and reload.
{
  const id = 'report-before-variant';
  const items = [oldGoal('report-start', ['reportName']),
    { ...oldGoal('screen-report', ['makeE01', 'gridRefs', 'gridCreate', 'gridFirst', 'extra-note']),
      setup: true, template: 'alv', extra: [{key: 'extra-note', text: '내가 추가한 확인 사항'}] },
    { text: '내 작업', planner: true, direct: true, done: false }];
  const original = JSON.stringify({ active: 0, lists: [{ title: '기존 ALV', draft: '', program: 'report', items }] });
  storage.set('cw.exam.v1:' + id, original);
  api.setUser({ id });
  assert.deepEqual(Array.from(api.plan().items, item => item.text), ['내 작업']);
  assert.equal(state('report-start', 'reportName', 'alv'), true);
  for (const key of ['gridRefs', 'gridCreate', 'gridFirst', 'extra-note']) assert.equal(state('screen-report', key, 'alv'), true);
  assert.equal(state('screen-report', 'makeE01', 'alv'), undefined);
  for (const key of ['makeS01', 'selectionS01', 'gridStructure', 'gridRowType']) {
    assert.equal(state('screen-report', key, 'alv'), false);
  }
  assert.equal(storage.get('cw.exam.v1:' + id), original);
  assert.ok(api.setGoalTask(0, 'direct', true));
  api.setUser(null);
  api.setUser({id});
  assert.equal(state('screen-report', 'extra-note', 'alv'), true);
  assert.equal(state('screen-report', 'gridFirst', 'alv'), true);
  assert.equal(api.plan().items.length, 1);
  assert.ok(api.plan().items[0].done);
  api.setUser(null);
}
// Keep completed Grid work while exposing only missing TOP and S01 steps.
for (const added of [[], ['gridStructure','gridRowType'], ['makeS01','selectionS01']]) {
  const id = 'alv-before-' + (added[0] || 'simplified');
  const previous = [...window.CodeWikiReportAlv.steps.keys()].filter(key => !added.includes(key));
  previous.push('gridOptions','gridLayoutForm','gridSort','gridVariant','gridCatalogBind','formSql');
  const alv = [
    { ...oldGoal('report-start', keys('report-start')), done: true },
    { ...oldGoal('screen-report', previous), done: true, setup: true, template: 'alv' }
  ];
  const raw = JSON.stringify({ active: 0, lists: [{ title: 'ALV', program: 'report', draft: '', items: [], alv }] });
  storage.set('cw.exam.v1:' + id, raw);
  api.setUser({id});
  assert.deepEqual(Array.from(tasksFor('alv').filter(row => !row.done), row => row.key), added);
  assert.equal(storage.get('cw.exam.v1:' + id), raw);
  if (added.length) setGuide(added[0], true);
  api.setUser(null);
  api.setUser({id});
  assert.deepEqual(Array.from(tasksFor('alv').filter(row => !row.done), row => row.key), added.slice(1));
  assert.equal(api.plan().items.length, 0);
  api.setUser(null);
}
// A prior Screen 0100 setup in progress must keep its original tasks, even
// if its owner subsequently adds a separate ALV Grid goal.
{
  const id = 'legacy-screen-in-progress';
  const items = [oldGoal('report-start', ['reportPackage']),
    { ...oldGoal('screen-report', ['status']), setup: true }];
  const original = JSON.stringify({ active: 0, lists: [{ title: '기존 과제', draft: '', program: 'report', items }] });
  storage.set('cw.exam.v1:' + id, original);
  api.setUser({ id });
  assert.equal(storage.get('cw.exam.v1:' + id), original);
  const setup = api.plan().items[1].tasks;
  assert.ok(setup.some(t => t.key === 'titlebar') && state('screen-report', 'status'));
  assert.ok(!setup.some(t => ['gridFirst', 'performData'].includes(t.key)));
  assert.ok(api.addGoal('screen-grid'));
  assert.equal(state('screen-grid', 'gridFirst'), false);
  assert.ok(state('screen-report', 'status'));
  api.setUser(null);
}
const original = JSON.stringify({ active: 0, lists: [{ title: 'A', draft: '', items: [
  oldGoal('screen-start', ['includes', 'pool', 'create0100']), oldGoal('screen-radio', ['buttons'])
] }, { title: 'B', draft: '', items: [oldGoal('screen-radio', [])] }] });
storage.set('cw.exam.v1:existing', original);
api.setUser({ id: 'existing' });
for (const key of ['o01', 'i01', 'pool', 'create0100', 'buttons']) assert.equal(state('screen-radio', key), true, key);
assert.equal(state('screen-radio', 'command'), false);
assert.equal(storage.get('cw.exam.v1:existing'), original, 'opening a list does not overwrite storage');
set('screen-radio', 'o01', false);
assert.equal(state('screen-start', 'o01'), false);
assert.equal(state('screen-start', 'i01'), true);
assert.deepEqual(JSON.parse(storage.get('cw.exam.v1:existing')).lists[1], JSON.parse(original).lists[1]);
console.log('PASS: screen prerequisites, independent checks, shared progress and saved Include compatibility');

// Use the real planner, checklist storage and planchange event together.
(async () => {
  const user = { id: 'walkthrough', role: 'student', status: 'approved' };
  api.setUser(user);
  const slot = new Element();
  slot.getBoundingClientRect = () => ({ top: 70 });
  window.CodeWikiPlanner.mountStandalone(slot, user);
  const checklist = context.document.getElementById('examPlan');
  const guideSlot = context.document.getElementById('alvPlan');
  const activePanel = () => elements.get('alvPanel').hidden ? checklist : guideSlot;
  const clickIn = host => dataset => host.onclick({ target: { closest: () => ({dataset, getAttribute: () => 'false'}) }, preventDefault() {} });
  const click = clickIn(slot);
  const clickPlan = data => clickIn(activePanel())(data);
  const step = () => activePanel().innerHTML.match(/data-action="step-done" data-task="([^"]+)" data-owner="(\d+)"/);
  const visible = () => activePanel().innerHTML.replace(/<[^>]*>/g, ' ');
  const selectStep = async row => {
    if (checklist.innerHTML.includes(`data-part="${row.part}" aria-expanded="false"`)) {
      await clickPlan({part: row.part});
    }
    if (checklist.innerHTML.includes(`data-step="${row.index}" aria-expanded="false"`)) {
      await clickPlan({step: String(row.index)});
    }
    assert.ok(checklist.innerHTML.includes(`data-step="${row.index}" aria-expanded="true"`), row.id);
  };
  const next = async key => {
    const row = step();
    assert.equal(row[1], key);
    await clickPlan({ action: 'step-done', task: key, owner: row[2] });
  };
  assert.doesNotMatch(slot.innerHTML, /참고 ?자료|type="file"/);
  assert.match(slot.innerHTML, /Screen Program <small>\(Module Pool\)[\s\S]*dp-search-input/, 'respect the explicit #screen link');
  assert.doesNotMatch(slot.innerHTML, /cp-program-picker/);
  window.location.hash = '';
  assert.doesNotMatch(slot.innerHTML, /data-sample=/);
  assert.match(slot.innerHTML, /data-action="browse">직접 찾기/);
  assert.equal(api.plan().items.length, 0);
  assert.ok(elements.get('alvPanel').hidden);
  const initialList = storage.get('cw.exam.v1:walkthrough');
  assert.ok(api.startAlv());
  assert.equal(elements.get('alvPanel').hidden, false);
  assert.equal(elements.get('examPanel').hidden, true);
  assert.match(visible(), /Program 생성/);
  assert.equal(storage.get('cw.exam.v1:walkthrough'), initialList, 'opening a guide does not write any tasks');
  await next('reportPackage');
  assert.equal(api.plan().program, 'screen');
  assert.equal(api.plan().items.length, 0);
  assert.ok(state('report-start', 'reportPackage', 'alv'));
  api.startChecklist();
  assert.equal(elements.get('examHeading').textContent, '체크리스트');
  assert.equal(elements.get('examDelete').hidden, false);
  assert.match(visible(), /아직 담은 할 일이 없어요/);
  assert.doesNotMatch(checklist.innerHTML, /cp-step-detail|모두 마쳤어요|INIT_ALV/);
  assert.equal(elements.get('examProgress').value, 0);
  elements.get('examClose').onclick();
  await click({ sample: '라디오버튼으로 화면 변경' });
  assert.match(slot.innerHTML, /data-add-topic="screen-radio"/);
  assert.match(slot.innerHTML, /index.html#doc\/bc410-03\/l3\?term=Radio%20Button%20Group/);
  assert.equal(api.plan().items.length, 0);
  await click({ addTopic: 'screen-radio' });
  assert.match(slot.innerHTML, /담은 할 일 1개/);
  assert.doesNotMatch(slot.innerHTML, /data-key=|cp-step-detail|<pre/);
  await click({ action: 'start' });
  assert.equal(elements.get('examPanel').hidden, false);
  assert.equal(checklist.hidden, false);
  assert.match(slot.innerHTML, /cp-landing[\s\S]*dp-search-input/);
  assert.doesNotMatch(slot.innerHTML, /cp-part|cp-step/);
  assert.match(checklist.innerHTML, /cp-part[\s\S]*cp-step[\s\S]*cp-guide-where[^>]*>[^<]*(SE80|Package)/);
  assert.match(visible(), /Module Pool|TOP Include/);
  assert.doesNotMatch(checklist.innerHTML, /<pre|data-action="(?:guide|steps|quick-add|edit)"/);
  await clickPlan({action:'step-done', task:'command', owner:'0'});
  assert.equal(state('screen-radio', 'command'), false, 'cannot bypass the preceding setup');
  for (const key of ['pool', 'o01', 'i01', 'command']) await next(key);
  assert.ok(api.startAlv());
  assert.equal(step()[1], 'reportType');
  assert.equal(elements.get('alvProgress').value, 1);
  assert.equal(api.plan().items.length, 1);
  assert.ok(api.startChecklist());
  assert.equal(step()[1], 'saveOk');
  assert.equal(elements.get('examProgress').value, 4);
  await click({ sample: 'OK_CODE' });
  await click({ addTopic: 'screen' });
  assert.match(slot.innerHTML, /담은 할 일 2개/);
  assert.equal(step()[1], 'saveOk');
  assert.match(checklist.innerHTML, /cp-guide-where[^>]*>[^<]*TOP/);
  assert.doesNotMatch(checklist.innerHTML, /작성할 코드|<pre|MZSCREEN_F##|MODULE user_command_0100 INPUT/);
  assert.equal(state('screen', 'command'), true);
  assert.equal((checklist.innerHTML.match(/data-key="command"/g) || []).length, 1);
  const owner = checklist.innerHTML.match(/data-key="command" data-owner="(\d+)"/)[1];
  checklist.onchange({target: { matches: selector => selector === 'input[data-key]', checked: false,
    dataset: {key: 'command', owner} }});
  assert.equal(step()[1], 'command');
  assert.equal(state('screen-radio', 'command'), false);
  await next('command');
  assert.equal(state('screen-radio', 'command'), true);
  const pending = elements.get('examPending');
  const progress = elements.get('examProgress');
  const completed = progress.value;
  pending.checked = true;
  pending.onchange();
  assert.doesNotMatch(checklist.innerHTML, /data-key="command"/);
  assert.equal(step()[1], 'saveOk');
  assert.equal(progress.value, completed);
  pending.checked = false;
  pending.onchange();
  assert.match(checklist.innerHTML, /data-key="command"/);
  // Finish by the same control a learner uses. Every answer advances by one.
  const total = tasksFor().filter(t => !t.done).length;
  for (let i = 0; i < total; i++) await next(step()[1]);
  assert.equal(step(), null);
  assert.match(checklist.innerHTML, /체크리스트를 모두 마쳤어요/);
  assert.equal(progress.value, tasksFor().length);
  assert.equal(progress.max, progress.value);
  assert.ok(api.plan().items.every(item => item.done));
  assert.match(slot.innerHTML, /dp-search-input" value="OK_CODE"/);
  elements.get('examClose').onclick();
  pending.checked = true;
  pending.onchange();
  await click({ show: '1' });
  assert.equal(pending.checked, false, 'a completed basket item can be reviewed even in pending-only mode');
  assert.equal(checklist.hidden, false);
  assert.match(checklist.innerHTML, /cp-step is-open is-done/);
  assert.equal(progress.value, total + completed);
  elements.get('examClose').onclick();
  await click({ action: 'change-program' });
  assert.match(slot.innerHTML, /새 목록으로 시작/);
  await click({ scope: 'report' });
  assert.equal(api.plan().active, 1);
  assert.ok(JSON.parse(storage.get('cw.exam.v1:walkthrough')).lists[0].items.every(item => item.done));
  assert.equal(api.plan().items.length, 0);
  assert.equal(state('report-start','reportPackage','alv'), false, 'another assignment has independent guide progress');
  await click({ sample: 'Radio Button' });
  assert.match(slot.innerHTML, /data-add-topic="radio"/);
  assert.doesNotMatch(slot.innerHTML, /data-add-topic="screen-radio"/);
  await click({ addTopic: 'radio' });
  await click({ action: 'start' });
  assert.doesNotMatch(checklist.innerHTML, /INIT_ALV|gridLayout|callScreen|reportPackage/);
  await next('reportName');
  assert.ok(api.addGoal('salv'));
  assert.equal(state('salv', 'reportName'), true);
  assert.notEqual(step()[1], 'reportName');
  console.log('PASS: scoped search, direct wiki link, prerequisites, undo and walkthrough completion');

  const student = { ...user, id: 'combined' };
  api.setUser(null);
  api.setUser(student);
  const rows = () => tasksFor();
  const byId = id => rows().find(row => row.id === id);
  const saved = () => storage.get('cw.exam.v1:combined');
  const checked = ({index, key}) => api.plan().items[index].tasks.find(t => t.key === key).done;
  const addFromPanel = value => {
    elements.get('examText').value = value;
    elements.get('examAdd').onsubmit({ preventDefault() {} });
  };
  assert.match(slot.innerHTML, /cp-program-picker/);
  await click({scope: 'report'});
  assert.equal(api.plan().program, 'report');
  assert.doesNotMatch(slot.innerHTML, /data-sample=/);
  assert.match(slot.innerHTML, /data-action="browse">직접 찾기/);
  await click({ sample: 'para' });
  await click({ addTopic: 'parameter' });
  await click({ action: 'start' });
  await next('reportName');
  await click({ sample: '기간 입력' });
  await click({ addTopic: 'options' });
  assert.equal(state('options', 'reportName'), true);
  assert.match(slot.innerHTML, /dp-search-input" value="기간 입력"/);
  assert.match(slot.innerHTML, /중복 \d+개 통합/);
  assert.equal(rows().filter(t => t.id === 'report:declarations').length, 1);
  const declaration = byId('report:declarations');
  await next(declaration.key);
  assert.ok(declaration.members.every(checked));
  await selectStep(byId('report:query'));
  assert.ok(api.addGoal('select'));
  assert.ok(api.addGoal('salv'));
  assert.equal(byId('report:declarations').done, false, 'new columns require reviewing the declaration');
  assert.ok(declaration.members.every(checked), 'previous per-goal progress is preserved');
  assert.equal((checklist.innerHTML.match(/class="cp-step-detail"/g) || []).length, 1);
  assert.match(visible(), /SELECT|WHERE/);
  assert.doesNotMatch(visible(), /SFLIGHT|SBOOK|SCARR|CARRID|FLDATE|pa_carr|so_fdt|작성할 코드/i);
  const query = byId('report:query');
  assert.ok(query.members.length >= 3);
  const combinedHint = row => guide.taskHint(guide.byId.get(row.goal.topic), row, row.stage, row.report);
  assert.match(combinedHint(query).where, /START-OF-SELECTION.*SELECT/);
  assert.ok(!rows().some(t => t.key === 'formSql'));
  assert.match(combinedHint(declaration).where, /REPORT 아래/);
  assert.ok(checklist.innerHTML.includes(`data-step="${query.index}" aria-expanded="true"`),
    'adding goals preserves the manually opened query even when its index changes');
  assert.ok(checklist.innerHTML.includes(`data-jump="${query.before}"`));
  assert.match(checklist.innerHTML, /data-action="resume"/);
  const before = saved();
  const salvIndex = api.plan().items.find(item => item.topic === 'salv').index;
  const firstSalv = rows().find(row => !row.done && row.owners.includes('salv') && !row.sources.some(source => source.setup));
  await click({ show: String(salvIndex) });
  assert.ok(checklist.innerHTML.includes(`data-step="${firstSalv.index}" aria-expanded="true"`));
  assert.equal(saved(), before);
  await selectStep(query);
  await clickPlan({ action: 'step-done', task: query.key, owner: String(query.goal.index) });
  assert.equal(saved(), before, 'new prerequisites gate the combined query');
  assert.equal(api.setTaskGroup([...query.members, {index: 99, key: 'bad'}], true), false);
  assert.equal(saved(), before, 'an invalid member must not partially update a group');
  await clickPlan({ jump: String(query.before) });
  assert.ok(checklist.innerHTML.includes(`data-step="${query.before}" aria-expanded="true"`));
  await selectStep(query);
  await clickPlan({ action: 'resume' });
  while (step() && step()[1] !== query.key) await next(step()[1]);
  await next(query.key);
  assert.ok(query.members.every(checked));
  const panel = elements.get('examItems');
  const member = query.members.at(-1);
  elements.get('examClose').onclick();
  assert.ok(slot.innerHTML.includes(`data-show="${member.index}"`));
  const beforeOpen = saved();
  await click({ show: String(member.index) });
  assert.equal(elements.get('examHeading').textContent, '체크리스트');
  assert.equal(checklist.hidden, false);
  assert.match(checklist.innerHTML, /cp-step is-open/);
  assert.equal(saved(), beforeOpen, 'opening a basket goal must not change progress');
  assert.ok(slot.innerHTML.includes(`data-edit-goal="${member.index}"`));
  await click({ editGoal: String(member.index) });
  assert.equal(elements.get('examHeading').textContent, '담은 할 일');
  assert.equal(checklist.hidden, true);
  panel.onchange({ target: { type: 'checkbox', checked: false, dataset: { task: member.key },
    closest: () => panel.children[member.index] } });
  assert.ok(query.members.every(m => !checked(m)), 'undoing a shared step in the panel undoes it in the planner');
  assert.ok(api.setGoalTask(member.index, member.key, true));
  assert.ok(query.members.every(checked));
  addFromPanel('PARAMETERS\n수기 확인 <abc>');
  assert.equal(byId('report:declarations').sources.length, 5);
  assert.equal(rows().filter(t => t.key === 'reportName').length, 1);
  assert.match(slot.innerHTML, /담은 할 일 6개/);
  assert.ok(api.addText('수기 확인 <abc>'));
  const manual = rows().find(row => row.key === 'direct');
  assert.equal(manual.members.length, 2);
  await click({ show: String(manual.members.at(-1).index) });
  assert.equal(elements.get('examHeading').textContent, '체크리스트');
  assert.equal(checklist.hidden, false);
  assert.ok(checklist.innerHTML.includes(`data-step="${manual.index}" aria-expanded="true"`),
    'the second copy of a goal jumps directly to its shared step, including from the editor');
  for (const html of [slot.innerHTML, checklist.innerHTML]) {
    assert.ok(!html.includes('<abc>') && html.includes('&lt;abc&gt;'));
  }
  await next('direct');
  assert.ok(manual.members.every(checked));

  // A matching URL resumes the same list without adding any starter tasks.
  const priorProgress = saved();
  window.CodeWikiPlanner.unmountStandalone();
  api.setUser(null);
  window.location.hash = '#report';
  api.setUser(student);
  window.CodeWikiPlanner.mountStandalone(slot, student);
  assert.doesNotMatch(slot.innerHTML, /cp-program-picker|cp-paper-picker/);
  assert.match(slot.innerHTML, /cp-landing[\s\S]*dp-search-input/);
  assert.equal(saved(), priorProgress);
  assert.ok(manual.members.every(checked));
  assert.ok(query.members.every(checked));
  console.log('PASS: direct entry resumes the saved Program and preserves progress');

  assert.equal(api.plan().program, 'report');
  assert.equal(api.plan().items[0].topic, 'parameter');
  assert.ok(api.removeGoal(api.plan().items.findIndex(item => item.text === 'PARAMETERS')));
  assert.equal(byId('report:declarations').done, true);
  assert.equal(byId('report:query').done, true);
  console.log('PASS: live task merging, stable panel selection, prerequisites, atomic checks, removal and reload');

  api.setUser(null);
  api.setUser({ ...student, id: 'multiple-hits' });
  await click({sample: '입력'});
  await click({addTopic: 'options'});
  assert.match(slot.innerHTML, /dp-search-input" value="입력"/);
  assert.match(slot.innerHTML, /data-add-topic="parameter"/);
  await click({addTopic: 'parameter'});
  assert.match(slot.innerHTML, /dp-search-input" value="입력"/);
  assert.deepEqual(Array.from(api.plan().items, t => t.topic), ['options', 'parameter']);
  await click({action: 'start'});
  await click({sample: 'para'});
  await click({addTopic: 'parameter'});
  assert.match(slot.innerHTML, /dp-search-input" value="para"/);
  assert.match(slot.innerHTML, /2개 담김/);
  assert.equal(api.plan().items.filter(t => t.topic === 'parameter').length, 2);
  assert.equal(rows().filter(t => t.id === 'report:declarations').length, 1);
  assert.equal(rows().filter(t => t.id === 'report:query').length, 1);
  assert.ok(api.addGoal('report-start'));
  assert.equal(api.addGoal('report-start'), false);
  assert.ok(api.removeGoal(api.plan().items.find(item => item.topic === 'report-start').index));
  await click({action: 'clear-query'});
  assert.match(slot.innerHTML, /dp-search-input" value=""/);
  console.log('PASS: consecutive selections keep search text, repeated goals share tasks, Program creation stays optional');

  window.location.hash = '';
  for (const scope of ['report', 'screen']) {
    api.setUser(null);
    api.setUser({ ...student, id: 'shared-structure-' + scope });
    assert.match(slot.innerHTML, /cp-program-picker/);
    await click({scope});
    await click({sample: 'Structure'});
    const badge = slot.innerHTML.match(/data-add-topic="structure"[^>]*>\s*<span[^>]*>([^<]+)<\/span>/);
    assert.equal(badge?.[1], scope === 'screen' ? 'Screen' : 'Report');
    await click({addTopic: 'structure'});
    await click({action: 'start'});
    const useStructure = rows().find(t => t.goal.topic === 'structure' && t.key.includes('TYPE TABLE OF'));
    await selectStep(useStructure);
    const where = scope === 'screen' ? 'TOP Include · 선언부' : 'REPORT 아래 · 첫 Event 앞';
    assert.ok(checklist.innerHTML.includes(`<div class="cp-guide-where">${where}</div>`), scope);
    assert.match(checklist.innerHTML, /<details class="cp-syntax"><summary>문법 힌트<\/summary><code>DATA &lt;[^<]+&gt; TYPE TABLE OF &lt;Structure&gt;\.<\/code>/);
    assert.ok(api.editGoal(useStructure.goal.index));
    const side = panel.children.find(row => Number(row.dataset.index) === useStructure.goal.index)
      .querySelector('.exam-help').querySelector('.exam-body');
    for (const text of [visible(), side.innerHTML.replace(/<[^>]*>/g, ' ')]) {
      assert.ok(text.includes(where), scope);
      assert.doesNotMatch(text, /SCUSTOM|SFLIGHT|SBOOK|SCARR|GT_OUTPUT|GS_OUTPUT|ZABAP|MZSCREEN|##|작성할 코드/i);
      if (scope === 'screen') assert.doesNotMatch(text, /REPORT/i);
    }
  }
  console.log('PASS: shared Structure hints follow the Program in both panels and keep syntax collapsed');

  // A previously mixed list retains all of its original work on first selection.
  const mixedKey = 'cw.exam.v1:legacy';
  const prior = { title: '기존 목록', draft: '초안', items: [
    oldGoal('screen-start', ['pool']), oldGoal('report-start', ['reportPackage']),
    {text: '직접 추가한 항목', planner: true, direct: true, done: true}
  ] };
  storage.set(mixedKey, JSON.stringify({active: 0, lists: [prior]}));
  api.setUser(null);
  api.setUser({ ...student, id: 'legacy' });
  assert.match(slot.innerHTML, /cp-program-picker/);
  assert.equal(JSON.parse(storage.get(mixedKey)).lists.length, 1, 'never silently fork a mixed legacy list');
  assert.ok(api.chooseProgram('screen'));
  assert.deepEqual(JSON.parse(storage.get(mixedKey)).lists[0], prior);
  assert.equal(api.plan().items.length, 2);
  assert.equal(api.plan().items[1].done, true);
  assert.equal(state('screen-start', 'pool'), true);
  assert.ok(api.chooseProgram('screen'));
  assert.equal(api.plan().items.length, 2);
  addFromPanel('라디오 버튼');
  assert.equal(api.plan().items.at(-1).topic, 'screen-radio');
  console.log('PASS: mixed list preservation, idempotent setup and selected Program in the side panel');

  // Enable screen persistence only here so the earlier lists predate any saved UI state.
  context.crypto = require('node:crypto');
  context.localStorage.removeItem = key => storage.delete(key);
  vm.runInContext(fs.readFileSync('js/planner-resume.js', 'utf8'), context, {filename: 'planner-resume'});
  window.location.hash = '';
  const login = async id => {
    window.CodeWikiPlanner.unmountStandalone();
    api.setUser(null);
    const account = {...student, id};
    api.setUser(account);
    window.CodeWikiPlanner.mountStandalone(slot, account);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(api.isRestoring(), false);
    assert.equal(api.plan().warning, '');
    if (!api.plan().program && !api.plan().items.length && !slot.innerHTML.includes('data-action="cancel-wiki"')) {
      assert.match(slot.innerHTML, /cp-program-picker/);
      await click({scope: 'report'});
    }
  };
  await login('legacy');
  assert.doesNotMatch(slot.innerHTML, /cp-program-picker/);
  assert.match(slot.innerHTML, /Screen Program <small>\(Module Pool\)[\s\S]*dp-search-input/);
  assert.equal(state('screen-start', 'pool'), true);

  await login('resume-a');
  assert.match(slot.innerHTML, /Report Program[\s\S]*dp-search-input/);
  assert.doesNotMatch(slot.innerHTML, /cp-program-picker/);
  assert.ok(api.addGoal('report-start'));
  await click({sample: 'Structure'});
  await click({addTopic: 'structure'});
  await click({action: 'start'});
  await next('reportPackage');
  pending.checked = true;
  pending.onchange();
  const hint = rows().find(t => t.goal.topic === 'structure' && t.key.includes('TYPE TABLE OF'));
  await selectStep(hint);
  panel.parentElement.scrollTop = 123;
  panel.parentElement.onscroll();
  slot.oninput({target: {classList: {contains: name => name === 'dp-search-input'}, value: '다음에 찾을 필드'}});

  await login('resume-b');
  assert.match(slot.innerHTML, /dp-search-input" value=""/);
  assert.doesNotMatch(slot.innerHTML, /다음에 찾을 필드/);
  assert.equal(api.plan().items.length, 0);
  assert.equal(elements.get('examPanel').hidden, true);
  assert.equal(pending.checked, false);
  await click({sample: '두 번째 검색어'});
  // Even a previously saved upload screen must resume the selected list directly.
  api.saveScreen({...api.readScreen(), pickingPapers: true});

  await login('resume-a');
  assert.equal(api.plan().program, 'report');
  assert.equal(state('report-start', 'reportPackage'), true);
  assert.match(slot.innerHTML, /dp-search-input" value="다음에 찾을 필드"/);
  assert.equal(elements.get('examPanel').hidden, false);
  assert.equal(checklist.hidden, false);
  assert.equal(pending.checked, true);
  assert.equal(panel.parentElement.scrollTop, 123);
  assert.ok(checklist.innerHTML.includes(`data-step="${hint.index}" aria-expanded="true"`));
  assert.match(checklist.innerHTML, /cp-syntax[\s\S]*TYPE TABLE OF &lt;Structure&gt;/);
  await login('resume-b');
  assert.match(slot.innerHTML, /dp-search-input" value="두 번째 검색어"/);
  assert.doesNotMatch(slot.innerHTML, /다음에 찾을 필드|cp-paper-picker/);
  await click({action: 'clear-query'});
  assert.equal('pickingPapers' in api.readScreen(), false);
  console.log('PASS: legacy first entry and account-scoped restoration of search, step, filter and scroll');

  // A guide's current step can resume without being treated as a selected goal.
  await login('alv-resume');
  assert.ok(api.addText('내 작업'));
  assert.ok(api.startAlv());
  await next('reportPackage');
  assert.ok(api.readScreen().alvPosition);
  await login('alv-other');
  assert.equal(state('report-start', 'reportPackage', 'alv'), false);
  assert.equal(elements.get('examHeading').textContent, '체크리스트');
  await login('alv-resume');
  assert.ok(elements.get('alvPanel').hidden);
  assert.ok(api.startAlv());
  assert.equal(step()[1], 'reportType');
  assert.deepEqual(Array.from(api.plan().items, item => item.text), ['내 작업']);
  await click({show: '0'});
  assert.equal(elements.get('examHeading').textContent, '체크리스트');
  assert.equal(step()[1], 'direct');
  await next('direct');
  assert.equal(progress.max, 1);
  assert.equal(progress.value, 1);
  assert.ok(api.startAlv());
  assert.equal(step()[1], 'reportType');
  console.log('PASS: independent ALV guide progress, account isolation and switching to a basket item');

  const opened = [];
  window.location.href = 'https://example.org/class/index.html?private=1#alv';
  window.CodeWikiFoundation = {
    isOwnerUser: () => true, openSnippet: id => opened.push(id),
    snippetHash: id => '#foundation/alv/' + id.replace('planner-alv-', 'process-')
  };
  const walkthrough = tasksFor('alv');
  const formLinks = {gridCreate:'control', gridFirst:'init', backNormal:'buttons'};
  for (const row of walkthrough.filter(row => !row.done)) {
    assert.doesNotMatch(guideSlot.innerHTML, /save_ok|save ok|Layout용 변수 확인|Screen 0100 입력 필드 확인/i);
    if (row.key === 'gridStructure') {
      assert.match(guideSlot.innerHTML, /data-doc="abap-thinking-flow" data-doc-term="Global Structure를 선택했다면 SE11에서 만들기"/);
    }
    if (['gridRowType','gridTable'].includes(row.key)) {
      assert.match(guideSlot.innerHTML, /data-snippet="planner-alv-data"/);
    }
    if (Object.hasOwn(formLinks, row.key)) {
      const snippet = 'planner-alv-' + formLinks[row.key];
      const href = 'https://example.org/class/index.html' + window.CodeWikiFoundation.snippetHash(snippet);
      assert.ok(guideSlot.innerHTML.includes('<a href="' + href + '" class="cp-foundation" data-snippet="' + snippet + '"'));
      for (const fields of [{ctrlKey:true}, {metaKey:true}, {shiftKey:true}, {button:1}]) {
        guideSlot.onclick({...fields, target: { closest: () => ({ dataset: {snippet} }) }, preventDefault: assert.fail });
      }
      await clickPlan({snippet});
    }
    if (['dynproTop', 'selectionS01', 'reportName'].includes(row.key)) {
      const button = guideSlot.innerHTML.match(/data-snippet="([^"]+)">파운데이션 · ([^<]+)/);
      assert.ok(button, row.key);
      assert.match(button[2], { dynproTop: /Include 4개/, selectionS01: /S01/, reportName: /Main Program/ }[row.key]);
      await clickPlan({snippet: button[1]});
    }
    await next(row.key);
  }
  assert.deepEqual(opened, ['planner-alv-includes','planner-alv-s01','planner-alv-events','planner-alv-buttons','planner-alv-control','planner-alv-init']);
  assert.match(visible(), /ALV 만들기를 모두 마쳤어요/);
  assert.equal(elements.get('alvProgress').value, walkthrough.length);
  assert.equal(api.plan().items.length, 1);
  await login('list-button-practice');
  const listGoal = guide.suggest('List에 Button을 넣고 싶어', 'report').tasks[0];
  await click({action: 'browse'});
  assert.match(slot.innerHTML, /data-go="grid-events"/);
  await click({go: 'grid-events'});
  assert.match(slot.innerHTML, /ALV List에 Button 넣기/);
  assert.match(slot.innerHTML, /ALV Toolbar에 Button 추가하기/);
  await click({addTopic: listGoal.id});
  await click({action: 'start'});
  assert.equal(rows().length, 17);
  assert.ok(!tasksFor('alv').some(row => row.goal.topic === listGoal.id));
  await next('s1');
  assert.match(visible(), /TOP · 출력 행의 END OF 앞[\s\S]*20자/);
  assert.match(checklist.innerHTML, /data-snippet="planner-alv-list-button"/);
  assert.match(checklist.innerHTML, /bc405-05\/l2\?term=/);
  assert.match(checklist.innerHTML, /data-doc-term="BTN_TEXT와 ITAB_BTN 추가"/);
  assert.match(visible(), /위키 · 2단계 보기/);
  await selectStep(rows()[15]);
  assert.match(checklist.innerHTML, /data-jump="1"/);
  assert.match(checklist.innerHTML, /data-snippet="planner-alv-button-click"/);
  await clickPlan({jump: '1'});
  for (let n = 2; n <= 6; n++) await next('s' + n);
  assert.match(checklist.innerHTML, /data-snippet="planner-alv-button-layout"/);
  await login('list-button-practice');
  assert.equal(rows().filter(row => row.done).length, 6);
  assert.equal(step()[1], 's7');
  for (let n = 7; n <= 17; n++) await next('s' + n);
  assert.match(visible(), /체크리스트를 모두 마쳤어요/);
  console.log('PASS: ALV List checklist, links, prerequisites, resume and completion stay independent of ALV creation');
  delete window.CodeWikiFoundation;
  delete window.location.href;
  console.log('PASS: ALV Include and Main Program events, direct OK_CODE handling, complete walkthrough');

  // A saved detail from the old calculation section must reopen inside the
  // new Event Block, even if a different section has the first unfinished step.
  await login('event-blocks');
  for (const addTopic of ['report-start', 'initial', 'required', 'select', 'calculate', 'salv']) await click({addTopic});
  await click({action: 'start'});
  await next('reportPackage');
  const calculation = rows().find(row => row.stage === 7);
  await selectStep(calculation);
  const eventView = api.readScreen();
  assert.equal(eventView.openTask, calculation.id);
  api.saveScreen({...eventView, openPart: '7'});
  await login('event-blocks');
  assert.equal(state('report-start', 'reportPackage'), true);
  assert.match(checklist.innerHTML, /INITIALIZATION[\s\S]*AT SELECTION-SCREEN[\s\S]*START-OF-SELECTION/);
  assert.match(checklist.innerHTML, /data-part="start" aria-expanded="true"/);
  assert.match(checklist.innerHTML, /cp-block-section[^>]*>데이터 조회[\s\S]*데이터 계산[\s\S]*결과 출력/);
  assert.ok(checklist.innerHTML.includes(`data-step="${calculation.index}" aria-expanded="true"`));
  assert.equal((checklist.innerHTML.match(/class="cp-step-detail"/g) || []).length, 1);
  assert.match(checklist.innerHTML, /data-jump="1"/);
  await clickPlan({jump: '1'});
  assert.match(checklist.innerHTML, /data-part="0" aria-expanded="true"/);
  console.log('PASS: saved pre-event checklist step reopens in the combined block with progress and prerequisite link');

  // Deletion can move an identically named list with the same Program into slot 0.
  context.confirm = () => true;
  for (const program of ['report', undefined]) {
    const id = program ? 'delete-search' : 'delete-wiki';
    const list = { title: '같은 제목', draft: '', program, items: program
      ? [{ topic: 'report-start', text: 'Report Program 만들기', planner: true, done: false }] : [] };
    storage.set('cw.exam.v1:' + id, JSON.stringify({active: 0, lists: [list, list]}));
    if (!program) {
      // A wiki task pending before the upgrade still requires an explicit choice.
      const pendingTopic = guide.wikiSync.topics.find(topic => topic.course === 'BC405').id;
      storage.set('cw.planner.v1:' + encodeURIComponent('cw.exam.v1:' + id) + ':screen',
        JSON.stringify({active: 0, programPickerMode: 'start', pendingTopic}));
    }
    await login(id);
    if (program) {
      await click({sample: '삭제 전 검색어'});
      await click({action: 'change-program'});
    } else {
      assert.match(slot.innerHTML, /data-action="cancel-wiki"/);
    }
    const view = api.readScreen();
    assert.ok(program ? view.query === '삭제 전 검색어' : view.pendingTopic);
    api.startChecklist();
    elements.get('examDelete').onclick();
    assert.equal(api.plan().active, 0);
    assert.doesNotMatch(slot.innerHTML, /삭제 전 검색어|data-action="cancel-wiki"/);
    if (!program) {
      assert.match(slot.innerHTML, /cp-program-picker/);
      await click({scope: 'report'});
    }
    assert.match(slot.innerHTML, /dp-search-input" value=""/);
    assert.equal(api.plan().items.length, 0);
    if (program) {
      // A suspended tab may still have the screen saved before deletion.
      storage.set('cw.planner.v1:' + encodeURIComponent('cw.exam.v1:' + id) + ':screen', JSON.stringify(view));
      await login(id);
      assert.match(slot.innerHTML, /dp-search-input" value=""/);
      assert.doesNotMatch(slot.innerHTML, /삭제 전 검색어/);
    }
  }
  console.log('PASS: deleted lists cannot pass a query or a pending wiki selection to the next list');

  // The wiki's ALV guide can be used before the planner first assigns Report.
  // Its position belongs to the assignment even when its Program changes.
  const wikiFirst = {...student, id: 'wiki-first-position'};
  window.CodeWikiPlanner.unmountStandalone();
  api.setUser(null);
  window.CODEWIKI_PLANNER_STANDALONE = false;
  window.location.hash = '#alv';
  window.CodeWikiPlanner.setUser(wikiFirst);
  api.setUser(wikiFirst);
  assert.equal(api.plan().program, undefined);
  await next('reportPackage');
  const alvFilter = elements.get('alvPending');
  alvFilter.checked = true;
  alvFilter.onchange();
  const selected = tasksFor('alv').find(row => row.key === 'gridFirst');
  await clickPlan({part: selected.part});
  await clickPlan({step: String(selected.index)});
  guideSlot.parentElement.scrollTop = 124;
  guideSlot.parentElement.onscroll();
  const oldView = api.readScreen();
  assert.equal(oldView.alvPosition.openTask, selected.id);
  elements.get('alvClose').onclick();
  window.location.hash = '';
  window.CODEWIKI_PLANNER_STANDALONE = true;
  window.CodeWikiPlanner.mountStandalone(slot, wikiFirst);
  assert.match(slot.innerHTML, /cp-program-picker/);
  await click({scope: 'report'});
  assert.equal(api.plan().program, 'report');
  await click({sample: 'Structure'});
  const checkPosition = (completed = 1) => {
    assert.equal(alvFilter.checked, true);
    assert.equal(guideSlot.parentElement.scrollTop, 124);
    assert.ok(guideSlot.innerHTML.includes(`data-step="${selected.index}" aria-expanded="true"`));
    assert.equal(elements.get('alvProgress').value, completed);
  };
  assert.ok(api.startAlv());
  checkPosition();
  assert.equal(pending.checked, false);
  assert.ok(api.chooseProgram('screen'));
  checkPosition();
  await login(wikiFirst.id);
  assert.ok(api.startAlv());
  checkPosition();
  await login('wiki-first-other');
  assert.ok(api.startAlv());
  assert.equal(alvFilter.checked, false);
  assert.equal(guideSlot.parentElement.scrollTop, 0);
  await login(wikiFirst.id);
  assert.ok(api.startAlv());
  checkPosition();
  api.startChecklist();
  elements.get('examDelete').onclick();
  storage.set('cw.planner.v1:' + encodeURIComponent('cw.exam.v1:' + wikiFirst.id) + ':screen', JSON.stringify(oldView));
  await login(wikiFirst.id);
  assert.ok(api.startAlv());
  assert.equal(alvFilter.checked, false);
  assert.equal(guideSlot.parentElement.scrollTop, 0);
  assert.equal(step()[1], 'reportPackage');

  // A planner edit can be the first action after upgrading the old ALV panel.
  const legacyGuide = 'wiki-first-legacy-position';
  storage.set('cw.planner.v1:' + encodeURIComponent('cw.exam.v1:' + legacyGuide) + ':screen', JSON.stringify({
    active: 0, openPart: selected.part, openTask: selected.id, panel: {alv: true, pending: true, scroll: 124}
  }));
  await login(legacyGuide);
  await click({sample: 'Structure'});
  assert.ok(api.startAlv());
  checkPosition(0);
  assert.ok(api.addText('과제별 저장'));
  assert.ok(api.chooseProgram('screen'));
  assert.equal(api.plan().active, 1);
  assert.equal(alvFilter.checked, false);
  assert.equal(guideSlot.parentElement.scrollTop, 0);
  assert.equal(step()[1], 'reportPackage');
  console.log('PASS: ALV position survives Program selection and changes without crossing accounts or a reused list index');

  // Deleting the final assignment redraws the planner, which immediately
  // assigns a Program to the empty replacement before the cloud sees it.
  Object.assign(context, {TextEncoder, setTimeout, clearTimeout});
  context.document.body = new Element();
  vm.runInContext(fs.readFileSync('js/planner-sync.js', 'utf8'), context, {filename:'planner-sync'});
  for (const program of ['report', 'screen']) {
    const account = {...student, id:'delete-last-' + program};
    const original = {title:'과제 1', program, manualGoals:true, draft:'', items:[{text:'삭제할 일', done:false}]};
    const added = {...original, title:'과제 2', items:[{text:'다른 기기의 새 할 일', done:false}]};
    let revision = 1, snapshot = {lists:{active:0, lists:[original]}, screen:null};
    const client = {async rpc(name, args) {
      if (name === 'cw_planner_read') return {data:{owner:account.id, revision, state:structuredClone(snapshot), checklist_only:true}};
      assert.equal(name, 'cw_planner_save');
      assert.equal(args.p_expected, revision);
      snapshot = structuredClone(args.p_state);
      return {data:{ok:true, revision:++revision, checklist_only:true}};
    }};
    window.CodeWikiPlanner.unmountStandalone();
    api.setUser(null);
    window.location.hash = '#' + program;
    api.setUser(account, client, () => account.id);
    assert.ok(await api.flushAccount());
    window.CodeWikiPlanner.mountStandalone(slot, account);
    api.startChecklist();
    snapshot.lists.lists.push(added);
    revision++;
    elements.get('examDelete').onclick();
    assert.equal(api.plan().program, program);
    assert.equal(api.plan().items.length, 0);
    window.dispatchEvent({type:'online'});
    assert.ok(await api.flushAccount());
    assert.deepEqual(snapshot.lists.lists, [added]);
    assert.equal(api.plan().title, added.title);
    api.setUser(null);
  }
  console.log('PASS: actual Report and Module Pool last-list resets keep only a concurrent addition');
})().catch(err => { console.error(err); process.exitCode = 1; });
