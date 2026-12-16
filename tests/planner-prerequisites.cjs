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
  slot.getBoundingClientRect = () => ({ top: 70 });
  window.CodeWikiPlanner.mountStandalone(slot, user);
  const checklist = context.document.getElementById('examPlan');
  const clickIn = host => dataset => host.onclick({ target: { closest: () => ({dataset, getAttribute: () => 'false'}) } });
  const click = clickIn(slot);
  const clickPlan = clickIn(checklist);
  const step = () => checklist.innerHTML.match(/data-action="step-done" data-task="([^"]+)" data-owner="(\d+)"/);
  const visible = () => checklist.innerHTML.replace(/<[^>]*>/g, ' ');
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
  assert.match(slot.innerHTML, /참고 자료가 있나요/);
  await click({action: 'papers-next'});
  assert.match(slot.innerHTML, /data-scope="screen"[\s\S]*코드위키에서 선택한 Program/);
  assert.doesNotMatch(slot.innerHTML, /dp-search-input/);
  await click({ scope: 'screen' });
  assert.doesNotMatch(slot.innerHTML, /data-sample=/);
  assert.match(slot.innerHTML, /data-action="browse">직접 찾기/);
  assert.equal(api.plan().items[0].topic, 'screen-start');
  assert.ok(api.plan().items[0].setup);
  assert.equal(api.addGoal('screen-start'), false);
  await click({ sample: '라디오버튼으로 화면 변경' });
  assert.match(slot.innerHTML, /data-add-topic="screen-radio"/);
  assert.match(slot.innerHTML, /index.html#doc\/bc410-03\?tab=l3&amp;term=Radio%20Button%20Group/);
  assert.equal(api.plan().items.length, 1);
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
  for (const key of ['pool', 'o01', 'i01', 'formInclude', 'command']) await next(key);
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
  const total = window.CodeWikiPlanner.orderedTasks(api.plan().items).filter(t => !t.done).length;
  for (let i = 0; i < total; i++) await next(step()[1]);
  assert.equal(step(), null);
  assert.match(checklist.innerHTML, /체크리스트를 모두 마쳤어요/);
  assert.equal(progress.value, window.CodeWikiPlanner.orderedTasks(api.plan().items).length);
  assert.equal(progress.max, progress.value);
  assert.ok(api.plan().items.every(item => item.done));
  assert.match(slot.innerHTML, /dp-search-input" value="OK_CODE"/);
  elements.get('examClose').onclick();
  await click({ action: 'change-program' });
  assert.match(slot.innerHTML, /새 목록으로 시작/);
  await click({ scope: 'report' });
  assert.equal(api.plan().active, 1);
  assert.ok(JSON.parse(storage.get('cw.exam.v1:walkthrough')).lists[0].items.every(item => item.done));
  assert.deepEqual(Array.from(api.plan().items, item => item.topic), ['report-start']);
  await click({ sample: 'Radio Button' });
  assert.match(slot.innerHTML, /data-add-topic="radio"/);
  assert.doesNotMatch(slot.innerHTML, /data-add-topic="screen-radio"/);
  await click({ addTopic: 'radio' });
  await click({ action: 'start' });
  const prepareReport = async () => {
    for (const key of ['reportPackage', 'reportType', 'reportSave', 'reportName']) await next(key);
  };
  await prepareReport();
  assert.ok(api.addGoal('salv'));
  assert.equal(state('salv', 'reportName'), true);
  assert.notEqual(step()[1], 'reportName');
  console.log('PASS: scoped search, direct wiki link, prerequisites, undo and walkthrough completion');

  const student = { ...user, id: 'combined' };
  api.setUser(null);
  api.setUser(student);
  await click({action: 'papers-next'});
  const rows = () => window.CodeWikiPlanner.orderedTasks(api.plan().items);
  const byId = id => rows().find(row => row.id === id);
  const saved = () => storage.get('cw.exam.v1:combined');
  const checked = ({index, key}) => api.plan().items[index].tasks.find(t => t.key === key).done;
  const addFromPanel = value => {
    elements.get('examText').value = value;
    elements.get('examAdd').onsubmit({ preventDefault() {} });
  };
  await click({ scope: 'report' });
  assert.doesNotMatch(slot.innerHTML, /data-sample=/);
  assert.match(slot.innerHTML, /data-action="browse">직접 찾기/);
  await click({ sample: 'para' });
  await click({ addTopic: 'parameter' });
  await click({ action: 'start' });
  await prepareReport();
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
  assert.ok(checklist.innerHTML.includes(`data-step="${query.index}" aria-expanded="true"`),
    'adding goals preserves the manually opened query even when its index changes');
  assert.ok(checklist.innerHTML.includes(`data-jump="${query.before}"`));
  assert.match(checklist.innerHTML, /data-action="resume"/);
  const before = saved();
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
  await click({ show: String(member.index) });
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
  elements.get('examClose').onclick();
  await click({ action: 'start' });
  assert.equal(elements.get('examHeading').textContent, '체크리스트');
  assert.equal(checklist.hidden, false);
  await selectStep(manual);
  for (const html of [slot.innerHTML, checklist.innerHTML]) {
    assert.ok(!html.includes('<abc>') && html.includes('&lt;abc&gt;'));
  }
  await next('direct');
  assert.ok(manual.members.every(checked));

  // A matching URL and saved Program must not bypass the choice on re-entry.
  const priorProgress = saved();
  window.location.hash = '#report';
  for (const attach of [true, false]) {
    window.CodeWikiPlanner.unmountStandalone();
    api.setUser(null);
    api.setUser(student);
    window.CodeWikiPlanner.mountStandalone(slot, student);
    assert.match(slot.innerHTML, /참고 자료가 있나요/);
    assert.equal(api.papers().length, 0);
    if (attach) {
      const file = Object.assign(new Blob(['%PDF-1.7'], {type: 'application/pdf'}), {name: '과제.pdf'});
      await slot.onchange({ target: { matches: selector => selector === '[data-paper-files]', files: [file] } });
      assert.match(slot.innerHTML, /과제\.pdf/);
    }
    assert.match(slot.innerHTML, attach ? /data-action="papers-next"[^>]*>\s*다음/ : /data-action="papers-next"[^>]*>\s*없음/);
    await click({action: 'papers-next'});
    assert.match(slot.innerHTML, /data-scope="report"/);
    assert.match(slot.innerHTML, /data-scope="screen"/);
    assert.doesNotMatch(slot.innerHTML, /dp-search-input/);
    await click({scope: 'report'});
    assert.match(slot.innerHTML, /cp-landing[\s\S]*dp-search-input/);
    assert.deepEqual(Array.from(api.papers(), paper => paper.name), attach ? ['과제.pdf'] : []);
    assert.equal(saved(), priorProgress);
    assert.ok(manual.members.every(checked));
    assert.ok(query.members.every(checked));
  }
  console.log('PASS: returning learners choose Program after adding or skipping files and keep their progress');

  assert.equal(api.plan().program, 'report');
  assert.equal(api.plan().items[0].setup, true);
  assert.equal(api.removeGoal(0), false);
  assert.ok(api.removeGoal(5));
  assert.equal(byId('report:declarations').done, true);
  assert.equal(byId('report:query').done, true);
  console.log('PASS: live task merging, stable panel selection, prerequisites, atomic checks, removal and reload');

  api.setUser(null);
  api.setUser({ ...student, id: 'multiple-hits' });
  await click({action: 'papers-next'});
  await click({scope: 'report'});
  await click({sample: '입력'});
  await click({addTopic: 'options'});
  assert.match(slot.innerHTML, /dp-search-input" value="입력"/);
  assert.match(slot.innerHTML, /data-add-topic="parameter"/);
  await click({addTopic: 'parameter'});
  assert.match(slot.innerHTML, /dp-search-input" value="입력"/);
  assert.deepEqual(Array.from(api.plan().items, t => t.topic), ['report-start', 'options', 'parameter']);
  await click({action: 'start'});
  await click({sample: 'para'});
  await click({addTopic: 'parameter'});
  assert.match(slot.innerHTML, /dp-search-input" value="para"/);
  assert.match(slot.innerHTML, /2개 담김/);
  assert.equal(api.plan().items.filter(t => t.topic === 'parameter').length, 2);
  assert.equal(rows().filter(t => t.id === 'report:declarations').length, 1);
  assert.equal(rows().filter(t => t.id === 'report:query').length, 1);
  assert.equal(api.addGoal('report-start', '', true), false);
  await click({action: 'clear-query'});
  assert.match(slot.innerHTML, /dp-search-input" value=""/);
  console.log('PASS: consecutive selections keep search text, repeated goals share tasks, default stays unique');

  for (const scope of ['report', 'screen']) {
    api.setUser(null);
    api.setUser({ ...student, id: 'shared-structure-' + scope });
    await click({action: 'papers-next'});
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
    assert.ok(api.showGoal(useStructure.goal.index));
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
  const originals = new Map();
  context.Blob = Blob;
  context.crypto = require('node:crypto');
  context.localStorage.removeItem = key => storage.delete(key);
  window.CodeWikiPlannerFiles = {
    async read(key) { return originals.get(key) ?? {revision: null, files: []}; },
    async write(key, expected, files) {
      assert.equal(originals.get(key)?.revision ?? null, expected);
      const revision = context.crypto.randomUUID();
      originals.set(key, {revision, files: structuredClone(files)});
      return revision;
    }
  };
  vm.runInContext(fs.readFileSync('js/planner-resume.js', 'utf8'), context, {filename: 'planner-resume'});
  window.location.hash = '';
  const login = async id => {
    window.CodeWikiPlanner.unmountStandalone();
    api.setUser(null);
    const account = {...student, id};
    api.setUser(account);
    window.CodeWikiPlanner.mountStandalone(slot, account);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(api.paperStatus().restoring, false);
    assert.equal(api.paperStatus().error, '');
  };
  await login('legacy');
  assert.match(slot.innerHTML, /참고 자료가 있나요/);
  await click({action: 'papers-next'});
  assert.match(slot.innerHTML, /cp-program-picker/);
  assert.doesNotMatch(slot.innerHTML, /dp-search-input/);
  await click({scope: 'screen'});
  assert.equal(state('screen-start', 'pool'), true);

  await login('resume-a');
  assert.match(slot.innerHTML, /참고 자료가 있나요/);
  await click({action: 'papers-next'});
  assert.match(slot.innerHTML, /cp-program-picker/);
  await click({scope: 'report'});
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
  assert.match(slot.innerHTML, /참고 자료가 있나요/);
  assert.doesNotMatch(slot.innerHTML, /다음에 찾을 필드/);
  assert.equal(api.plan().items.length, 0);
  assert.equal(elements.get('examPanel').hidden, true);
  assert.equal(pending.checked, false);
  const pdf = Object.assign(new Blob(['%PDF-1.7'], {type: 'application/pdf'}), {name: '별도 자료.pdf'});
  await slot.onchange({target: {matches: selector => selector === '[data-paper-files]', files: [pdf]}});
  assert.match(slot.innerHTML, /별도 자료\.pdf/);

  await login('resume-a');
  assert.equal(api.papers().length, 0);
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
  assert.match(slot.innerHTML, /별도 자료\.pdf/);
  assert.doesNotMatch(slot.innerHTML, /다음에 찾을 필드/);
  console.log('PASS: legacy first entry and account-scoped restoration of search, step, filter, scroll and files');

  // A saved detail from the old calculation section must reopen inside the
  // new Event Block, even if a different section has the first unfinished step.
  await login('event-blocks');
  await click({action: 'papers-next'});
  await click({scope: 'report'});
  for (const addTopic of ['initial', 'required', 'select', 'calculate', 'salv']) await click({addTopic});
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
    await login(id);
    await click({action: 'papers-next'});
    if (program) {
      await click({scope: program});
      await click({sample: '삭제 전 검색어'});
      await click({action: 'change-program'});
    } else {
      await click({go: 'wiki-sync'});
      await click({addTopic: guide.wikiSync.topics.find(topic => topic.course === 'BC405').id});
      assert.match(slot.innerHTML, /data-action="cancel-wiki"/);
    }
    const view = api.readScreen();
    assert.ok(program ? view.query === '삭제 전 검색어' : view.pendingTopic);
    elements.get('examToggle').onclick();
    elements.get('examDelete').onclick();
    assert.equal(api.plan().active, 0);
    assert.doesNotMatch(slot.innerHTML, /삭제 전 검색어|data-action="cancel-wiki"/);
    if (program) assert.match(slot.innerHTML, /dp-search-input" value=""/);
    else await click({scope: 'report'});
    assert.deepEqual(Array.from(api.plan().items, t => t.topic), ['report-start']);
    if (program) {
      // A suspended tab may still have the screen saved before deletion.
      storage.set('cw.planner.v1:' + encodeURIComponent('cw.exam.v1:' + id) + ':screen', JSON.stringify(view));
      await login(id);
      assert.match(slot.innerHTML, /참고 자료가 있나요/);
      await click({action: 'papers-next'});
      await click({scope: program});
      assert.doesNotMatch(slot.innerHTML, /삭제 전 검색어/);
    }
  }
  console.log('PASS: deleted lists cannot pass a query or a pending wiki selection to the next list');
})().catch(err => { console.error(err); process.exitCode = 1; });
