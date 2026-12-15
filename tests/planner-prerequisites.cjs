// Exercise real goal definitions, persisted checks and the planner bridge without a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const storage = new Map();
class Element {
  children = [];
  dataset = {};
  parentElement = {};
  classList = { toggle() {} };
  firstElementChild = { setAttribute() {} };
  lastElementChild = { setAttribute() {} };
  setAttribute() {}
  append(child) { this.children.push(child); }
  replaceChildren(...nodes) { this.children = nodes; }
  querySelector() { return new Element(); }
  querySelectorAll() { return []; }
}
const elements = new Map();
const listeners = new Map();
const window = {
  addEventListener(type, listener) { listeners.set(type, listener); },
  dispatchEvent(event) { listeners.get(event.type)?.(); },
  CodeWikiExamPdf: { close() {} }, CODEWIKI_PLANNER_STANDALONE: true, location: { hash: '#screen' }
};
const context = vm.createContext({
  window, Option: class {}, CustomEvent: class { constructor(type) { this.type = type; } },
  localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
  document: {
    addEventListener() {}, createElement: () => new Element(), querySelector: () => null,
    getElementById(id) {
      if (!id.startsWith('exam') && id !== 'appLayout') return null;
      if (!elements.has(id)) elements.set(id, new Element());
      return elements.get(id);
    }
  }
});
for (const name of ['data','class-notes','exam-reviews','error-guide','lesson-days','decision-tree-data',
  'selection-tree-data', 'learning-tools', 'exam-workflows', 'planner-topics', 'planner-wiki-sync',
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
  inOrder(id, ['pool', 'create0100']);
  assert.ok(links.some(ref => ref.docId === 'screen-program-structure' && ref.tab === 'build'), id);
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

const state = (id, key) => api.plan().items.find(t => t.topic === id).tasks.find(t => t.key === key)?.done;
const set = (id, key, value) => assert.ok(api.setGoalTask(api.plan().items.find(t => t.topic === id).index, key, value));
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
  slot.contains = target => Boolean(target);
  slot.getBoundingClientRect = () => ({ top: 70 });
  window.CodeWikiPlanner.mountStandalone(slot, user);
  const click = dataset => slot.onclick({ target: { closest: () => ({dataset}) } });
  const step = () => slot.innerHTML.match(/data-action="step-done" data-task="([^"]+)" data-owner="(\d+)"/);
  const next = async key => {
    const row = step();
    assert.equal(row[1], key);
    await click({ action: 'step-done', task: key, owner: row[2] });
  };
  assert.match(slot.innerHTML, /data-scope="screen" aria-pressed="true"/);
  await click({ sample: '라디오버튼으로 화면 변경' });
  assert.match(slot.innerHTML, /data-add-topic="screen-radio"/);
  assert.match(slot.innerHTML, /index.html#doc\/bc410-03\?tab=l3&amp;term=Radio%20Button%20Group/);
  assert.equal(api.plan().items.length, 0);
  await click({ addTopic: 'screen-radio' });
  assert.match(slot.innerHTML, /담은 할 일 1개/);
  assert.doesNotMatch(slot.innerHTML, /data-key=|cp-step-detail|<pre/);
  await click({ action: 'start' });
  assert.match(slot.innerHTML, /<dt>위치<\/dt><dd>SE80 · Package ZBC410_F##<\/dd>[\s\S]*<dt>시점<\/dt>/);
  assert.match(slot.innerHTML, /Create with TOP Include/);
  assert.doesNotMatch(slot.innerHTML, /<pre/);
  await click({action:'step-done', task:'command', owner:'0'});
  assert.equal(state('screen-radio', 'command'), false, 'cannot bypass the preceding setup');
  for (const key of ['pool', 'o01', 'i01', 'command']) await next(key);
  await click({ action: 'edit' });
  await click({ sample: 'OK_CODE' });
  await click({ addTopic: 'screen' });
  assert.match(slot.innerHTML, /담은 할 일 2개/);
  await click({ action: 'start' });
  assert.equal(step()[1], 'saveOk');
  assert.match(slot.innerHTML, /MZSCREEN_F##TOP[\s\S]*DATA save_ok TYPE sy-ucomm\./);
  assert.doesNotMatch(slot.innerHTML, /MODULE user_command_0100 INPUT/);
  assert.equal(state('screen', 'command'), true);
  assert.equal((slot.innerHTML.match(/data-key="command"/g) || []).length, 1);
  set('screen', 'command', false);
  assert.equal(step()[1], 'command');
  await next('command');
  assert.equal(state('screen-radio', 'command'), true);
  // Finish by the same control a learner uses. Every answer advances by one.
  const total = window.CodeWikiPlanner.orderedTasks(api.plan().items).filter(t => !t.done).length;
  for (let i = 0; i < total; i++) await next(step()[1]);
  assert.equal(step(), null);
  assert.match(slot.innerHTML, /체크리스트를 모두 마쳤어요/);
  assert.ok(api.plan().items.every(item => item.done));
  await click({ action: 'edit' });
  await click({ scope: 'report' });
  await click({ sample: 'Radio Button' });
  assert.match(slot.innerHTML, /data-add-topic="radio"/);
  assert.doesNotMatch(slot.innerHTML, /data-add-topic="screen-radio"/);
  await click({ addTopic: 'radio' });
  await click({ action: 'start' });
  await next('reportName');
  assert.ok(api.addGoal('salv'));
  assert.equal(state('salv', 'reportName'), true);
  assert.notEqual(step()[1], 'reportName');
  console.log('PASS: scoped search, direct wiki link, prerequisites, undo and walkthrough completion');
})().catch(err => { console.error(err); process.exitCode = 1; });
