const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { randomUUID } = require('node:crypto');
const html = fs.readFileSync('index.html', 'utf8');
const source = fs.readFileSync('js/exam-checklist.js', 'utf8');
assert.ok(html.indexOf('js/exam-checklist.js') < html.indexOf('js/auth.js'));
assert.match(fs.readFileSync('js/auth.js', 'utf8'), /CodeWikiExamChecklist\?\.setUser\(canViewStudentUi \? user : null\)/);
const storage = new Map();
const user = { id: 'first', role: 'student', status: 'approved' };
const model = vm.createContext({ window: {} });
for (const name of ['data', 'class-notes', 'exam-reviews', 'decision-tree-data', 'decision-tree',
  'selection-tree-data', 'selection-tree', 'learning-tools', 'exam-workflows', 'planner-topics', 'planner-alv', 'planner-wiki-sync', 'exam-guidance']) {
  vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), model);
}
const guide = model.window.CodeWikiExamGuidance;
assert.ok(guide.wikiSync?.meta?.autoCount >= 20, 'wiki auto-sync must extract curriculum procedures automatically');
const learning = model.window.CodeWikiLearning;
const search = learning.indexDocuments(Object.values(model.window.WIKI_DOCS));
for (const t of guide.topics) {
  const tasks = guide.work({}, t).tasks;
  assert.ok(tasks.length > 0, t.id);
  assert.ok(tasks.every(task => typeof task.text === 'string' && task.text.trim()), t.id);
  assert.equal(new Set(tasks.map(task => task.key)).size, tasks.length, t.id);
  assert.ok(t.steps.length && t.keywords.length && t.code);
  assert.doesNotMatch(t.code, /@\w|DATA\(/i);
  for (const ref of t.links) {
    const target = learning.resolveLinkTarget(search, ref.docId, ref.term, { tabId: ref.tab, modeId: ref.mode });
    assert.ok(target?.sectionId, t.id + ' → ' + ref.term);
    if (ref.tab) assert.equal(target.tabId, ref.tab);
    if (ref.mode) assert.equal(target.modeId, ref.mode);
    if (t.scenarioId && ref === t.links[0]) assert.equal(target.scenarioId, t.scenarioId);
  }
}
for (const [text, id] of Object.entries({
  '성명에 입력한 문자가 포함': 'parameter-like', '3자리 미만 입력 시 오류': 'length',
  '모든 성별, 남성, 여성': 'radio', '성별을 문자로 표시': 'domain',
  '항공사 이름 가져오기': 'lookup', '고객별 마일리지 합산': 'collect', '마일 단위 변환': 'api',
  '분기별 합계': 'aggregate', '등급 부여': 'condition', '결과를 ALV로 표시': 'salv',
  '버튼 클릭 시 화면 이동': 'screen', '출생년도로 검색할 수 있도록 구현': 'year',
  'Local Structure 선언': 'data', '출력용 Structure 생성': 'structure',
  'SELECT-OPTIONS NO INTERVALS NO-EXTENSION': 'single-option',
  'SELECT-OPTIONS NO INTERVALS': 'no-intervals',
  'Tabstrip PAI Scrolling': 'screen-tabs-pai',
  'Tab strip에 두번째 탭 디폴트': 'screen-tabs-default',
  'tabstrip': 'screen-tabs',
  'CHAIN 묶음 검증': 'screen-chain',
  '취소 시 확인 팝업 띄우기': 'screen-confirm',
  'Modal Dialog Box 팝업 화면': 'screen-dialog',
  'Status Icon 신호등 표시': 'screen-icon',
  'Report Program 만들기': 'report-start'
})) assert.equal(guide.resolve({text}).topic?.id, id, text);
const multiHits = guide.matchAll('스크린 만들고 탭 2개 PAI로 전환하고 취소 시 확인 팝업').map(t => t.id);
assert.ok(multiHits.includes('screen-start') && multiHits.includes('screen-tabs-pai') && multiHits.includes('screen-confirm'), 'matchAll decomposes multi-intent natural language into multiple recipes');
assert.ok(!multiHits.includes('screen-tabs'), 'matchAll omits generic tabstrip when PAI scrolling matched');
const wikiHits = guide.matchAll('SE11 Transparent Table 만들고 SM30 유지보수 뷰와 Search Help 연결');
assert.ok(wikiHits.some(t => t.source === 'wiki-auto' && /Transparent Table/i.test(t.label)), 'matchAll finds auto-synced Transparent Table recipe');
assert.ok(wikiHits.some(t => t.source === 'wiki-auto' && /Maintenance View|SM30/i.test(t.label)), 'matchAll finds auto-synced SM30 Maintenance View recipe');
assert.ok(wikiHits.some(t => t.source === 'wiki-auto' && /Search Help/i.test(t.label)), 'matchAll finds auto-synced Search Help recipe');
const goal = {text:'라디오버튼을 통해서 표시할 데이터가 바뀌었으면 좋겠어', done:false};
const screen = guide.resolve(goal);
const report = guide.resolve({text:'Report 성별 검색조건 Radio Button'}).topic;
assert.equal(report.id, 'radio');
assert.equal(screen.topic.id, 'screen-radio');
const steps = guide.work(goal, screen.topic);
assert.equal(steps.groups.length, 8);
assert.equal(steps.tasks.length, 34);
const rendered = guide.hint({...screen, item:goal});
assert.match(rendered, /TOP Include[\s\S]*F6 → Get from Program[\s\S]*CLEAR ok_code[\s\S]*SELECT SINGLE carrname/);
guide.updateWork(goal, screen.topic, {key:'command', checked:true});
const restored = JSON.parse(JSON.stringify(goal));
assert.ok(guide.summary({item:restored, topic:screen.topic}).includes('1/' + steps.tasks.length));
assert.equal(restored.done, false);
guide.updateWork(restored, report, {restore:true});
assert.equal(guide.work(restored, report).count, 0);
guide.updateWork(restored, screen.topic, {restore:true});
assert.equal(guide.work(restored, screen.topic).count, 1);
restored.extra = [{key:'extra-123', text:'<img src=x>'}];
assert.doesNotMatch(guide.hint({...screen,item:restored}), /<img/);
guide.updateWork(restored, screen.topic, {all:true});
assert.equal(guide.work(restored, screen.topic).count, steps.tasks.length + 1);
assert.ok(restored.done);
guide.updateWork(restored, screen.topic, {key:'extra-123', checked:false});
assert.equal(restored.done, false);
guide.updateWork(restored, screen.topic, {all:false});
assert.equal(guide.work(restored, screen.topic).count, 0);
const year = guide.resolve({text:'출생년도 검색'});
assert.match(guide.hint({...year, item:{}}), /11\/30 Exam 1-1/);
model.window.CodeWikiTelemetry = { isProgramReviewEnabled: () => false };
assert.doesNotMatch(guide.hint({...year, item:{}}), /11\/30 Exam 1-1/);
assert.equal(guide.resolve({text:'직접 확인'}).phase, 'other');
for (const direct of [false, true]) {
  const item = { text: '직접 확인', direct, planner: direct };
  const info = { item, ...guide.resolve(item) };
  assert.equal(guide.summary(info), '세부 작업 추가');
  assert.doesNotMatch(guide.hint(info), /풀이|단계|추천|<select|exam-settings/);
  item.extra = [{key:'extra-1', text:'Where 절에 seatsmax = seatsocc'}];
  const manual = guide.hint(info);
  assert.match(manual, /seatsmax = seatsocc[\s\S]*세부 작업 직접 추가/);
  assert.doesNotMatch(manual, /<select|exam-settings/);
}
assert.match(rendered, /data-field="topic"/);
assert.equal(guide.resolve({text:'직접 확인',topic:'salv',phase:'init'}).phase, 'init');
const list = { grouped: true, items: ['등급 부여','출생년도 검색','ALV 출력','마일리지 합산','마일 단위 변환','분기별 집계']
  .map((text, i) => ({text, done:i === 2})) };
const ordered = pending => Array.from(guide.order(list, pending), r => r.index);
assert.deepEqual(ordered(false), [1,4,5,3,0,2]);
list.items[0].phase = 'prepare';
assert.deepEqual(ordered(true), [0,1,4,5,3]);
list.grouped = false;
assert.deepEqual(ordered(false), [0,1,2,3,4,5]);

function mount(loadPaper = () => { throw Error('unexpected paper load'); }, paperView, previews = {}) {
  const nodes = {};
  const events = [];
  function node() {
    return {
      dataset: {}, hidden: false, value: '', children: [], parentElement: {}, classList: { toggle() {} },
      focus() {}, select() {}, scrollIntoView() {}, setAttribute() {}, contains() { return false; },
      append(n) { this.children.push(n); n.remove = () => this.children.splice(this.children.indexOf(n), 1); },
      prepend(n) { this.children.unshift(n); },
      replaceChildren(...children) { this.children = children; },
      set innerHTML(template) {
        assert.ok(!template.includes('<img'));
        this.firstElementChild = node();
        this.lastElementChild = node();
        this.label = node();
        this.help = node();
        this.help.label = node();
      },
      querySelectorAll() { return []; },
      querySelector(selector) { return selector === '.exam-help' ? this.help : this.label; }
    };
  }
  const document = {
    createElement: node, addEventListener() {},
    querySelector(selector) { return selector === '.brand-app-bar' ? (nodes.workspaceTabs ||= node()) : null; },
    getElementById(id) {
      assert.ok(html.includes('id="' + id + '"'), 'missing DOM element: ' + id);
      return nodes[id] ||= node();
    }
  };
  const listeners = new Map();
  const emit = (type, event = {}) => listeners.get(type)?.forEach(fn => fn(event));
  const window = { CodeWikiExamGuidance: guide, CodeWikiPlannerResume: previews.resume,
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    dispatchEvent(e) { events.push(e.type); },
    CodeWikiExamPdf: {close() {}, load: loadPaper, view: paperView, thumbnail: previews.thumbnail} };
  const store = data => ({
    get length() { return data.size; }, key: i => [...data.keys()][i] ?? null,
    getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  });
  const localStorage = store(storage);
  window.sessionStorage = store(new Map());
  vm.runInNewContext(source, { document, window, localStorage, Blob, AbortController, URL: previews.URL, crypto: { randomUUID }, confirm: () => true,
    Option: class { constructor(text, value) { this.text = this.textContent = text; this.value = String(value); } },
    CustomEvent: class { constructor(type) { this.type = type; } } });
  const api = window.CodeWikiExamChecklist;
  Object.assign(nodes.examReader, {
    open: false,
    showModal() { assert.ok(!this.open); this.open = true; },
    close() { this.open = false; },
    before(panel) { this.children = this.children.filter(child => child !== panel); }
  });
  api.setUser(user);
  const submit = { preventDefault() {} };
  return { api, nodes, localStorage, sessionStorage: window.sessionStorage, submit, events, emit, document, window };
}

{
  const key = 'cw.exam.v1:first';
  const a = mount(), b = mount();
  b.api.addText('다른 탭에서 추가');
  b.nodes.examText.value = '입력 중';
  b.nodes.examText.oninput();
  a.emit('focus');
  assert.equal(a.api.plan().items[0].text, '다른 탭에서 추가');
  assert.equal(a.nodes.examText.value, '입력 중');
  const count = a.events.length;
  a.emit('pageshow');
  assert.equal(a.events.length, count, 'same snapshot does not trigger another redraw');
  b.nodes.examText.value = '수정한 초안';
  b.nodes.examText.oninput();
  a.emit('pageshow', {persisted: true});
  assert.equal(a.nodes.examText.value, '수정한 초안');
  b.api.addText('최신 내용');
  a.emit('storage', {key, oldValue: 'missed intermediate update'});
  assert.equal(a.api.plan().items[1].text, '최신 내용');
  a.nodes.examRename.onclick();
  a.nodes.examName.value = '작성 중인 이름';
  b.api.addText('다른 탭의 최종본');
  a.emit('focus');
  assert.equal(a.nodes.examName.value, '작성 중인 이름');
  assert.equal(a.nodes.examNameForm.hidden, false);
  a.nodes.examCancelName.onclick();
  a.document.activeElement = a.nodes.examText;
  a.emit('pageshow');
  assert.equal(a.api.plan().items.length, 2, 'active non-empty input stays intact');
  a.document.activeElement = null;
  a.emit('focus');
  assert.equal(a.api.plan().items[2].text, '다른 탭의 최종본');
  a.api.setUser(null);
  a.emit('pageshow');
  assert.equal(a.api.plan(), null);
  storage.clear();
}

{
  // An active planner search is not a checklist edit. Both tabs can keep
  // adding to the same list, without silently moving a query to a new list.
  const key = 'cw.exam.v1:first';
  const a = mount();
  a.api.chooseProgram('report');
  const b = mount();
  a.document.activeElement = { classList: { contains: c => c === 'dp-search-input' }, value: 'SELECT' };
  a.nodes.examItems.parentElement.scrollTop = 147;
  b.api.addText('다른 탭의 작업');
  a.emit('storage', {key});
  assert.equal(a.api.plan().warning, '');
  assert.equal(a.nodes.examItems.parentElement.scrollTop, 147);
  assert.equal(a.api.plan().items.at(-1).text, '다른 탭의 작업');
  const writes = a.localStorage.setItem;
  let saves = 0;
  a.localStorage.setItem = (id, raw) => { saves++; writes(id, raw); };
  const events = a.events.length;
  const choices = ['report-start','screen-start','parameter','select','select'].map(id => ({id}));
  assert.deepEqual(Array.from(a.api.addGoals(choices)), ['parameter', 'select']);
  assert.equal(a.api.addGoals(choices).length, 0);
  assert.equal(saves, 1, 'bulk addition writes a single snapshot');
  assert.equal(a.events.length, events + 1, 'no partial or redundant list updates');
  b.emit('storage', {key});
  assert.equal(b.api.plan().items.at(-1).topic, 'select');
  assert.equal(storage.size, 1, 'no unnecessary recovery copy');
  b.nodes.examNew.onclick();
  b.nodes.examNameForm.onsubmit(b.submit);
  a.nodes.examPending.checked = true;
  a.emit('storage', {key});
  assert.match(a.api.plan().warning, /다른 탭/);
  assert.equal(a.api.plan().active, 0);
  assert.ok(a.nodes.examPending.checked);
  a.document.activeElement = null;
  a.emit('focus');
  assert.equal(a.api.plan().active, 1);
  assert.equal(a.nodes.examPending.checked, false);
  assert.equal(a.api.plan().items.length, 0);
  storage.clear();
}

{
  const key = 'cw.exam.v1:first';
  const a = mount(), b = mount();
  b.api.addText('다른 탭 원본');
  const original = storage.get(key);
  a.api.addText('이 탭에서 추가');
  a.nodes.examText.value = '작성 중인 내용';
  a.nodes.examText.oninput();
  a.emit('storage', {key, oldValue: null});
  a.emit('pageshow');
  a.emit('focus');
  assert.match(a.nodes.examAlert.textContent, /다른 탭.*복구본/);
  assert.equal(a.nodes.examText.value, '작성 중인 내용');
  assert.equal(storage.get(key), original, 'the other tab owns the saved list');
  assert.equal(storage.size, 2, 'one recovery key for this tab across multiple edits');
  const copyKey = [...storage.keys()].find(id => id !== key);
  const c = mount();
  assert.equal(c.api.plan().items[0].text, '다른 탭 원본');
  assert.equal(c.nodes.examLists.children.length, 2);
  assert.match(c.nodes.examLists.children[1].text, /복구본/);
  assert.equal(storage.get(key), original, 'reading a recovery copy cannot write to the main list');
  c.api.setUser(null);
  c.api.setUser({ id: 'fir' });
  assert.equal(c.nodes.examLists.children.length, 1, 'a shorter account ID cannot see another user’s copy');
  c.api.setUser(user);
  a.nodes.examText.value = '더 최근의 초안';
  a.nodes.examText.oninput();
  const newer = storage.get(copyKey);
  c.nodes.examLists.selectedIndex = 1;
  c.nodes.examLists.onchange();
  assert.equal(c.api.plan().items[0].text, '이 탭에서 추가');
  assert.equal(c.nodes.examText.value, '작성 중인 내용');
  assert.equal(storage.get(copyKey), newer, 'an older restored version cannot remove a newer recovery copy');
  const d = mount();
  d.nodes.examLists.selectedIndex = 2;
  d.nodes.examLists.onchange();
  assert.equal(d.nodes.examText.value, '더 최근의 초안');
  assert.equal(storage.size, 1, 'the matching copy is cleaned up after a verified save');
  assert.equal(mount().nodes.examText.value, '더 최근의 초안');
  storage.clear();
}

{
  const key = 'cw.exam.v1:first';
  const a = mount();
  const put = a.localStorage.setItem;
  a.localStorage.setItem = (id, value) => {
    if (id === key) throw Error('save blocked');
    put(id, value);
  };
  a.api.addText('저장 실패 후 복구');
  assert.equal(storage.has(key), false);
  assert.match(a.api.plan().warning, /복구본/);
  a.api.setUser(null);
  a.api.setUser(user);
  a.localStorage.setItem = put;
  a.nodes.examLists.selectedIndex = 1;
  a.nodes.examLists.onchange();
  assert.equal(a.api.plan().items[0].text, '저장 실패 후 복구');
  assert.equal(storage.size, 1);
  assert.ok(storage.has(key));
  storage.clear();
}

{
  const a = mount();
  const put = a.localStorage.setItem;
  a.localStorage.setItem = () => { throw Error('quota'); };
  a.nodes.examText.value = '임시 초안';
  a.nodes.examText.oninput();
  assert.match(a.api.plan().warning, /이 탭에서만/);
  assert.equal(a.sessionStorage.length, 1);
  assert.equal(mount().nodes.examLists.children.length, 1, 'tab-only recovery is not shared');
  a.nodes.examText.value = '';
  a.nodes.examText.oninput();
  assert.equal(a.sessionStorage.length, 0, 'undoing the failed edit should not bring it back on reload');
  a.nodes.examText.value = '임시 초안';
  a.nodes.examText.oninput();
  a.api.setUser(null);
  a.api.setUser({ id: 'second' });
  assert.equal(a.nodes.examLists.children.length, 1);
  a.api.setUser(user);
  a.localStorage.setItem = put;
  a.nodes.examLists.selectedIndex = 1;
  a.nodes.examLists.onchange();
  assert.equal(a.nodes.examText.value, '임시 초안');
  assert.equal(a.sessionStorage.length, 0);
  a.localStorage.setItem = a.sessionStorage.setItem = () => { throw Error('blocked'); };
  a.nodes.examText.value = '저장 불가';
  a.nodes.examText.oninput();
  a.emit('focus');
  assert.match(a.api.plan().warning, /복사/);
  assert.equal(a.nodes.examText.value, '저장 불가');
  storage.clear();
}

{
  const {api, nodes: n, submit, events} = mount();
  n.examText.value = '라디오버튼으로 데이터 변경';
  n.examAdd.onsubmit(submit);
  assert.equal(api.plan().items.length, 0); // A matching free-text entry stays independent.
  const beforeDraft = events.length;
  n.examText.value = '작성 중인 내용';
  n.examText.oninput();
  assert.equal(events.length, beforeDraft);
  assert.ok(!api.addGoal('unknown', '없는 목표'));
  assert.ok(api.addGoal('screen-radio', '데이터 표시'));
  assert.equal(events.length, beforeDraft + 1);
  assert.ok(!api.addGoal('screen-radio', '중복'));
  assert.ok(n.examPanel.hidden);
  assert.equal(n.examText.value, '작성 중인 내용');
  const [first] = api.plan().items;
  assert.equal(first.index, 1);
  assert.equal(first.tasks.length, steps.tasks.length);
  assert.match(first.tasks[0].group, /SE80/);
  assert.equal(api.setGoalTask(0, 'command', true), false);
  assert.equal(api.setGoalTask(1, 'oops', true), false);
  assert.ok(api.setGoalTask(1, 'command', true));
  assert.ok(n.examItems.children[1].firstElementChild.indeterminate);
  assert.ok(!n.examItems.children[0].firstElementChild.indeterminate);
  assert.equal(api.removeGoal(0), false);
  assert.ok(api.showGoal(1));
  assert.ok(!n.examPanel.hidden && n.examItems.children[1].help.open);
  n.examItems.onchange({ target:{ type:'checkbox', checked:true, closest:() => n.examItems.children[1] } });
  assert.ok(api.plan().items[0].done);
  n.examPending.checked = true;
  n.examPending.onchange();
  assert.equal(n.examItems.children.length, 1);
  assert.ok(api.setGoalTask(1, 'command', false));
  assert.equal(n.examItems.children.length, 2);
  assert.equal(api.plan().items[0].tasks.filter(t => t.done).length, first.tasks.length - 1);
  assert.ok(api.addGoal('parameter', '한 값 받기'));
  const refreshed = mount().api;
  assert.equal(refreshed.plan().items[0].tasks.filter(t => t.done).length, first.tasks.length - 1);
  assert.ok(refreshed.removeGoal(1));
  assert.equal(refreshed.plan().items[0].index, 1);
  assert.equal(refreshed.plan().items[0].topic, 'parameter');
  refreshed.setUser(null);
  assert.equal(refreshed.plan(), null);
  assert.ok(!refreshed.addGoal('screen-radio') && !refreshed.showGoal());
  assert.ok(!refreshed.setGoalTask(1,'command',true) && !refreshed.removeGoal(1));
  refreshed.setUser({id:'unrelated'});
  assert.equal(refreshed.plan().items.length, 0);
  assert.ok(events.every(type => type === 'cw:planchange'));
  storage.clear();
}

for (const finishBoth of [false, true]) {
  const { api, nodes: n, submit } = mount();
  assert.ok(api.addText('JOIN'));
  assert.ok(api.showGoal(0));
  const closest = () => n.examItems.children[0];
  for (const value of ['A', 'B']) {
    n.examItems.onsubmit({ ...submit, target: { closest, querySelector: () => ({ value }) } });
  }
  const [a, b] = api.plan().items[0].tasks;
  assert.ok(api.setGoalTask(0, a.key, true));
  if (finishBoth) assert.ok(api.setGoalTask(0, b.key, true));
  assert.equal(api.plan().items[0].done, finishBoth);
  n.examItems.onchange({ target: { closest, dataset: { field: 'topic' }, value: 'join' } });
  for (const current of [api, mount().api]) {
    const [goal] = current.plan().items;
    assert.equal(goal.topic, 'join');
    assert.equal(goal.text, 'JOIN');
    assert.equal(goal.done, false, 'a new guide still needs its own steps');
    assert.ok(goal.tasks.length > 2);
    assert.deepEqual(Array.from(goal.tasks.filter(t => t.done), t => t.key), finishBoth ? [a.key, b.key] : [a.key]);
    assert.equal(goal.tasks.find(t => t.key === b.key).done, finishBoth);
  }
  storage.clear();
}

{
  const {api, nodes:n} = mount();
  assert.ok(api.addGoal('screen-radio'));
  assert.ok(api.setGoalTask(0, 'command', true));
  assert.ok(api.addGoal('screen-back'));
  assert.ok(api.addGoal('screen'));
  const count = task => api.plan().items.filter(item => item.tasks.some(t => t.key === task && t.done)).length;
  assert.equal(count('command'), 3);
  assert.ok(api.setGoalTask(1, 'command', false));
  assert.equal(count('command'), 0);
  n.examItems.onchange({target:{type:'checkbox', checked:true, closest:() => n.examItems.children[0]}});
  assert.equal(count('command'), 3);
  assert.equal(count('keep'), 2);
  assert.ok(n.examItems.children[2].firstElementChild.indeterminate);
  n.examItems.onchange({target:{type:'checkbox', checked:false, closest:() => n.examItems.children[2]}});
  assert.equal(count('command'), 0);
  assert.equal(count('keep'), 0);
  assert.equal(count('buttons'), 1);
  assert.equal(n.examProgress.value, 0);
  assert.ok(api.addGoal('no-intervals'));
  assert.ok(api.addGoal('single-option'));
  assert.ok(api.setGoalTask(3, 'whereIn', true));
  assert.equal(count('whereIn'), 2);
  assert.notEqual(api.taskID('parameter','command'), api.taskID('screen','command'));
  assert.equal(api.taskID('screen-radio','ok'), api.taskID('screen','ok'));
  n.examItems.onchange({target:{dataset:{field:'topic'},value:'domain',closest:() => n.examItems.children[0]}});
  assert.equal(api.plan().items[0].topic,'screen-radio');
  assert.ok(api.removeGoal(3));
  const again = mount().api.plan();
  assert.equal(again.items[3].topic,'single-option');
  assert.ok(again.items[3].tasks.find(t => t.key === 'whereIn').done);
  storage.clear();
}

async function checkPreviews() {
  const files = Array.from({length:7}, (_, i) =>
    Object.assign(new Blob(['%PDF-' + i], {type:'application/pdf'}), {name:'자료' + i + '.pdf'}));
  const jobs = new Map(), created = [], revoked = [], loads = [];
  let active = 0, peak = 0;
  const {api, nodes, events} = mount(file => loads.push(file), undefined, {
    thumbnail(file, signal) {
      peak = Math.max(peak, ++active);
      // Deliberately let aborted jobs finish late to exercise the queue's own guard.
      return new Promise((resolve, reject) => jobs.set(file, {signal, resolve, reject}))
        .finally(() => { active--; });
    },
    URL: {
      createObjectURL(blob) { return 'blob:preview-' + created.push(blob); },
      revokeObjectURL(url) { revoked.push(url); }
    }
  });
  const tick = () => new Promise(setImmediate);
  const job = index => jobs.get(files[index]);
  const bitmap = new Blob(['scaled image'], {type:'image/png'});
  const preview = {blob:bitmap, pages:4};
  const updates = () => events.filter(type => type === 'cw:paperpreview').length;
  await api.addPapers(files.slice(0, 6));
  assert.equal(jobs.size, 2);
  api.removePaper(1);
  assert.ok(job(1).signal.aborted);
  job(1).resolve(preview);
  await tick();
  assert.equal(created.length, 0);
  assert.equal(updates(), 0);
  assert.ok(job(2));
  assert.ok(!api.papers().some(paper => paper.name === files[1].name));

  job(0).resolve(preview);
  await tick();
  const ready = api.papers()[0];
  assert.equal(ready.pages, 4);
  assert.equal(ready.url, 'blob:preview-1');
  assert.equal(created[0], bitmap, 'only the smaller bitmap gets a preview URL');
  assert.ok(api.papers().every(paper => !Object.values(paper).some(value => value instanceof Blob)));
  api.removePaper(0);
  assert.deepEqual(revoked, [ready.url]);
  job(2).reject(new Error('invalid preview'));
  job(3).resolve(preview);
  await tick();
  assert.ok(api.papers()[0].failed && !api.papers()[0].url);
  assert.equal(api.papers()[1].url, 'blob:preview-2');
  assert.ok(api.openPaper(0));
  assert.equal(loads[0], files[2], 'preview failure keeps the original readable');
  assert.equal(jobs.size, 6);
  const beforeLogout = updates();
  api.setUser(null);
  assert.ok(job(4).signal.aborted && job(5).signal.aborted);
  assert.deepEqual(revoked, [ready.url, 'blob:preview-2']);
  assert.ok(!nodes.examReader.open && !nodes.examFilename.textContent && !api.openPaper(0));
  assert.equal(api.papers().length, 0);

  api.setUser({...user, id:'second'});
  await api.addPapers([files[6]]);
  job(4).resolve(preview);
  job(5).resolve(preview);
  await tick();
  assert.equal(updates(), beforeLogout, 'stale previews cannot update a different account');
  assert.equal(created.length, 2);
  assert.deepEqual(Array.from(api.papers(), paper => paper.name), [files[6].name]);
  job(6).resolve(null);
  await tick();
  assert.ok(api.papers()[0].failed);
  assert.equal(active, 0);
  assert.equal(peak, 2);
  api.setUser(null);
  assert.equal(revoked.length, created.length);
}

async function checkPaperRecovery() {
  const tick = () => new Promise(resolve => setImmediate(resolve));
  const files = [{ id: 'a', name: 'a.pdf', file: new Blob(['%PDF-'], { type: 'application/pdf' }) }];
  let revision = 'one', fail = true;
  const {api, nodes, emit} = mount(undefined, undefined, {
    resume: { create: () => ({
      get: key => key === 'revision' ? revision : null,
      read: async () => {
        if (fail) throw Error('temporary read error');
        return { revision, files };
      }
    }) }
  });
  await tick();
  assert.match(api.paperStatus().error, /불러오지 못했어요/);
  fail = false;
  emit('focus');
  await tick();
  assert.equal(api.papers()[0].name, 'a.pdf');
  assert.equal(api.paperStatus().error, '');
  assert.equal(api.plan().warning, '');
  assert.ok(nodes.examAlert.hidden);

  await api.addPapers([new Blob(['unreadable'])]);
  assert.match(api.paperStatus().error, /파일 1개/);
  revision = 'two';
  emit('pageshow');
  await tick();
  assert.match(api.plan().warning, /파일 1개/, 'a successful refresh keeps unrelated import errors');
  api.setUser(null);
  storage.clear();
}

async function checkPaperViewAcrossTabs() {
  const files = [{ id: 'a', name: 'a.pdf', file: new Blob(['%PDF-'], {type:'application/pdf'}) }];
  for (const [scenario, initial] of [
    ['legacy', {page:2, zoom:1.5, scrollTop:99, scrollLeft:33}],
    ['first open', null],
    ['current', {page:2, zoom:1.5, panX:-.5, panY:.25}]
  ]) {
    const saved = new Map([['view:a', initial]]);
    const resume = { create: () => ({
      get: key => saved.get(key), put: (key, value) => saved.set(key, value),
      read: async () => ({ revision: 1, files })
    }) };
    function tab() {
      let view;
      // Like the reader, return a fresh snapshot without legacy pixel offsets.
      const mounted = mount((file, restored) => {
        const {page = 1, zoom = 1, panX = 0, panY = 0} = restored || {};
        view = {page, zoom, panX, panY};
      }, () => ({...view}), {resume});
      return {...mounted, move: next => { view = next; }};
    }
    const idle = tab(), active = tab();
    await new Promise(resolve => setImmediate(resolve));
    assert.ok(idle.api.openPaper(0) && active.api.openPaper(0));
    assert.deepEqual(saved.get('view:a'), initial, scenario + ' must not write on open');
    const moved = {page:3, zoom:2, panX:.75, panY:-.5};
    active.move(moved);
    active.emit('cw:paperview');
    assert.deepEqual(saved.get('view:a'), moved, scenario + ' saves the active view');
    idle.emit('pagehide');
    idle.nodes.examResume.onclick();
    assert.deepEqual(saved.get('view:a'), moved, scenario + ' must not revert the active view');
    const dragged = {...moved, panY:.25};
    active.move(dragged);
    active.emit('pagehide');
    assert.deepEqual(saved.get('view:a'), dragged, scenario + ' flushes an unfinished drag');
    idle.api.setUser(null);
    active.api.setUser(null);
    storage.clear();
  }
}

async function checkWorkspaces() {
  const pdf = new Blob(['%PDF-'], {type:'application/pdf'});
  const files = ['one', 'two'].map(id => ({ id, name: id + '.pdf', file: pdf }));
  const saved = new Map([['selected', 'two']]);
  let view;
  const {api, nodes: n, window} = mount((file, position) => { view = position; }, () => view, {
    resume: { create: () => ({
      get: key => saved.get(key), put: (key, value) => saved.set(key, value),
      read: async () => ({ revision: 1, files })
    }) }
  });
  window.CodeWikiPlanner = {
    renderPanel: (_, plan) => plan.items,
    remember: () => api.saveScreen({query: '검색 중', openPart: 'start', openTask: 'report:query'})
  };
  await new Promise(resolve => setImmediate(resolve));
  api.chooseProgram('report');
  saved.set('screen', {active:0, program:'report', query:'보존 검색어', panel:{mode:'reader'}});
  n.examToggle.onclick();
  assert.ok(!n.examPanel.hidden && !n.examPlan.hidden && !n.examReader.open);
  n.examText.value = '아직 입력 중';
  n.examText.oninput();
  n.examPending.checked = true;
  n.examPending.onchange();
  const scroll = n.examItems.parentElement;
  scroll.scrollTop = 213;
  api.switchWorkspace(true);
  assert.ok(!n.examPanel.hidden && n.examPending.checked && !n.examPlan.hidden);
  assert.equal(scroll.scrollTop, 213);
  assert.equal(saved.get('screen').query, '보존 검색어', 'wiki actions preserve the planner search');
  assert.equal(saved.get('screen').panel.mode, 'reader');
  assert.equal(saved.get('screen').panel.pending, true);
  assert.equal(saved.get('screen').openTask, 'report:query');
  api.restorePanel({ mode:'reader', scroll:75, editing:true, pending:false });
  assert.ok(n.examReader.open && !n.examPlan.hidden);
  assert.equal(n.examHeading.textContent, '체크리스트', 'old edit mode cannot replace the guided checklist');
  assert.deepEqual(n.examReader.children, [n.examPanel], 'only the checklist moves into the reader');
  assert.equal(n.examFilename.textContent, 'two.pdf');
  assert.equal(scroll.scrollTop, 75);
  const savedPanel = saved.get('screen');
  api.setMaintenance(true);
  assert.ok(!n.examReader.open && n.examPanel.hidden && n.examPanel.inert);
  assert.ok(!n.examReader.children.includes(n.examPanel));
  assert.equal(api.openPaper(1), false);
  api.restorePanel({mode:'reader'});
  api.startChecklist();
  assert.ok(n.examPanel.hidden && !n.examReader.open, 'late reader restoration stays behind maintenance');
  assert.equal(saved.get('screen'), savedPanel);
  api.setMaintenance(false);
  assert.ok(!n.examPanel.inert && n.examPanel.hidden);
  api.startChecklist();
  assert.ok(n.examReader.open && n.examFilename.textContent === 'two.pdf');
  assert.equal(api.showGoal(0), false, 'the reference viewer cannot enter the basket editor');
  scroll.scrollTop = 317;
  view = {page:2, zoom:1.5, scrollTop:99, scrollLeft:33};
  const screen = saved.get('screen');
  const doc = {target:{closest: selector => selector === 'a[data-doc]'}};
  n.examPanel.onclick(doc);
  assert.ok(n.examReader.open, 'wait for the route change to capture the current paper');
  api.switchWorkspace(false);
  assert.ok(!n.examReader.open && !n.examPanel.hidden && !n.examPlan.hidden);
  assert.ok(!n.examPending.checked);
  assert.equal(scroll.scrollTop, 317);
  assert.equal(saved.get('view:two'), view, 'leaving via a wiki link flushes the current reader position');
  assert.equal(saved.get('screen'), screen, 'a workspace change is not a user closing the reader');
  assert.equal(n.examText.value, '아직 입력 중');
  n.examPending.checked = true;
  n.examPending.onchange();
  scroll.scrollTop = 242;
  scroll.onscroll();
  n.examClose.onclick();
  api.switchWorkspace(false);
  assert.ok(n.examPanel.hidden, 'a subsequent wiki route does not reopen the panel');
  api.openPaper(0);
  n.examPanel.onclick({...doc, ctrlKey:true});
  assert.ok(n.examReader.open, 'opening a second tab leaves this view alone');
  n.examPanel.onclick(doc);
  assert.ok(!n.examReader.open, 'wiki links fold the paper even on the same route');
  api.switchWorkspace(true);
  assert.ok(n.examReader.open && !n.examPlan.hidden);
  assert.equal(n.examFilename.textContent, 'two.pdf');
  assert.equal(view.scrollTop, 99);
  assert.equal(scroll.scrollTop, 242, 'closing the wiki panel keeps the last visible checklist position');
  assert.equal(n.examPending.checked, true);
  n.examResume.onclick();
  assert.ok(!n.examReader.open && !n.examPanel.hidden && !n.examPlan.hidden);
  assert.equal(saved.get('screen').panel.mode, 'panel');
  assert.equal(scroll.scrollTop, 242);
  assert.equal(n.examPending.checked, true);
  n.examOpen.onclick();
  assert.ok(n.examReader.open && n.examFilename.textContent === 'two.pdf');
  assert.equal(view.scrollTop, 99);
  n.examClose.onclick();
  assert.ok(!n.examReader.open && n.examPanel.hidden);
  api.startChecklist();
  n.examReader.oncancel({ preventDefault() {} });
  assert.ok(!n.examReader.open && !n.examPanel.hidden, 'Escape on the paper keeps the checklist');
  n.examClose.onclick();
  api.openPaper(0, true);
  n.examResume.onclick();
  assert.ok(n.examPanel.hidden && !n.examReader.open, 'a standalone preview returns to the file picker');
  api.openPaper(0, true);
  api.switchWorkspace(false);
  assert.ok(n.examPanel.hidden && !n.examReader.open);
  api.switchWorkspace(true);
  assert.ok(n.examReader.open && n.examFilename.textContent === 'one.pdf');
  window.CodeWikiPlanner.remember();
  assert.equal(saved.get('screen').panel.mode, 'preview');
  api.switchWorkspace(false);
  assert.ok(n.examPanel.hidden && !n.examReader.open);
  api.setUser({...user, id:'second'});
  await new Promise(resolve => setImmediate(resolve));
  api.switchWorkspace(true);
  assert.ok(!n.examReader.open && n.examPanel.hidden);
  assert.equal(n.examText.value, '');
  api.setUser(null);
  storage.clear();

  const late = mount(() => assert.fail('late upload opened the reader on the wiki'));
  late.api.switchWorkspace(true);
  late.api.startChecklist();
  late.api.switchWorkspace(false);
  assert.ok(late.nodes.examPanel.hidden);
  late.api.switchWorkspace(true);
  assert.ok(!late.nodes.examPanel.hidden, 'a docked planner panel resumes without any files');
  const adding = late.nodes.examFile.onchange({ target: { files: [pdf] } });
  late.api.switchWorkspace(false);
  await adding;
  assert.equal(late.api.papers().length, 1);
  assert.ok(!late.nodes.examReader.open && late.nodes.examPanel.hidden);
  late.nodes.examNew.onclick();
  late.nodes.examNameForm.onsubmit(late.submit);
  late.api.switchWorkspace(true);
  assert.ok(late.nodes.examPanel.hidden, 'another list does not inherit the previous planner panel');
  late.api.setUser(null);
  storage.clear();
}

async function checkPopup() {
  let loads = 0, preview = false;
  const {api, nodes:n, document, window, emit} = mount(() => { loads++; });
  n.examReader.classList.toggle = (name, active) => { if (name === 'exam-preview') preview = active; };
  const windows = [];
  const root = () => ({dataset:{theme:'dark'}, hasAttribute:() => false});
  document.documentElement = root();
  document.querySelectorAll = () => [];
  document.createComment = () => ({
    replaceWith(...nodes) { for (const node of nodes) node.ownerDocument = document; }
  });
  n.examPanel.before = () => {};
  window.screen = {availWidth:1400, availHeight:950};
  window.MutationObserver = class { observe() {} disconnect() {} };
  window.CodeWikiPlanner = {renderPanel: (_, plan) => plan.items};
  window.open = (url, target, features) => {
    assert.equal(url, '');
    assert.match(features, /popup=yes/);
    const doc = {
      documentElement:root(), open() {}, write() {}, close() {}, addEventListener() {},
      getElementById:document.getElementById,
      body:{append(...nodes) { for (const node of nodes) node.ownerDocument = doc; }}
    };
    const events = {};
    const child = {
      document:doc, closed:false, focusCount:0, setInterval() {},
      focus() { this.focusCount++; },
      close() { this.closed = true; events.pagehide?.(); },
      addEventListener(type, callback) { events[type] = callback; }
    };
    windows.push(child);
    return child;
  };
  api.switchWorkspace(true);
  await api.addPapers([Object.assign(new Blob(['%PDF-']), {name:'one.pdf'})]);
  n.examToggle.onclick();
  const child = windows[0];
  assert.equal(n.examReader.ownerDocument, child.document);
  assert.equal(child.document.documentElement.dataset.theme, 'dark');
  assert.ok(api.openPaper(0, true) && preview);
  api.chooseProgram('report');
  api.startChecklist();
  assert.ok(n.examReader.open && !preview && !n.examPanel.hidden && !n.examPlan.hidden,
    'starting from a popup preview reveals the guided checklist next to the same paper');
  n.examResume.onclick();
  assert.ok(api.openPaper(0, true) && preview);
  n.examToggle.onclick();
  assert.ok(n.examReader.open && !preview && !n.examPanel.hidden, 'the header also exits preview mode');
  assert.equal(loads, 1, 'switching views does not reload the PDF');
  api.switchWorkspace(false);
  assert.ok(n.examReader.open && !child.closed, 'switching to the wiki leaves the paper and checklist alone');
  api.switchWorkspace(true);
  n.examToggle.onclick();
  api.startChecklist();
  assert.equal(windows.length, 1);
  assert.equal(child.focusCount, 5);
  const link = {dataset:{doc:'unit-02'}};
  let openedDoc;
  window.focus = () => {};
  window.CodeWikiApp = {openDocLink: el => { openedDoc = el; }};
  n.examPanel.onclick({target:{closest: () => link}, preventDefault() {}});
  assert.equal(openedDoc, link);
  assert.ok(!n.examReader.open && !n.examPanel.hidden && !child.closed);
  child.close();
  assert.ok(n.examPanel.hidden && n.examPanel.ownerDocument === document);
  n.examToggle.onclick();
  assert.ok(n.examReader.open && windows.length === 2);
  api.setMaintenance(true);
  assert.ok(windows[1].closed && n.examPanel.hidden);
  api.setMaintenance(false);
  api.startChecklist();
  emit('pagehide');
  assert.ok(windows[2].closed && !n.examReader.open);
  window.open = () => null;
  api.startChecklist();
  assert.ok(n.examReader.open && !n.examPanel.hidden);
  assert.match(n.examAlert.textContent, /팝업/);
  n.examClose.onclick();
  assert.ok(n.examAlert.hidden);
  api.setUser(null);
  storage.clear();
}

async function checkCloseDuringAdd() {
  const file = name => Object.assign(new Blob(['%PDF-'], {type:'application/pdf'}), {name});
  for (const persistent of [true, false]) {
    const files = [];
    const resume = persistent && { create: () => ({
      get() {}, put() {},
      read: async () => ({revision: 0, files}),
      commit: async added => {
        files.push(...added);
        return {revision: files.length, files};
      }
    }) };
    const {api, nodes:n, window} = mount(() => {}, undefined, {resume:resume || undefined});
    window.CodeWikiPlanner = { renderPanel: (_, plan) => plan.items };
    await new Promise(resolve => setImmediate(resolve));
    api.switchWorkspace(true);
    api.chooseProgram('report');
    await api.addPapers([file('first.pdf')]);
    api.startChecklist();
    assert.ok(n.examReader.open);
    const adding = n.examFile.onchange({target:{files:[file('second.pdf')]}});
    n.examResume.onclick();
    assert.equal(await adding, 1);
    assert.equal(api.papers().length, 2, 'closing a reference must not cancel the save');
    assert.ok(!n.examReader.open && !n.examPanel.hidden && !n.examPlan.hidden, 'a late save cannot reopen a closed reference');
    n.examOpen.onclick();
    assert.equal(n.examFilename.textContent, 'first.pdf');
    n.examFiles.onchange({target:{selectedIndex:1}});
    assert.equal(n.examFilename.textContent, 'second.pdf');
    api.setUser(null);
    storage.clear();
  }
}

async function checkPapers() {
  const loads = [];
  let view;
  const {api, nodes: n} = mount((file, restored) => {
    loads.push(file.type);
    view = restored;
  }, () => view);
  const file = (name, header) => Object.assign(new Blob([Buffer.from(header, 'latin1')], {type:'application/pdf'}), {name});
  const pdf = file('1번 문제.pdf', '%PDF-');
  const png = file('참고 자료.png', '\x89PNG\r\n\x1a\n');
  const jpg = file('다음 문제.jpg', '\xff\xd8\xff');
  const bad = file('지원하지 않는 파일.pdf', '<svg />');
  const papers = (...names) => {
    assert.deepEqual(Array.from(api.papers(), entry => entry.name), names);
    assert.ok(api.papers().every(entry => !('file' in entry) && entry.kind));
  };
  const select = index => {
    n.examFiles.selectedIndex = index;
    n.examFiles.value = String(index);
    return n.examFiles.onchange({target:n.examFiles});
  };
  const active = (name, type) => {
    assert.ok(n.examReader.open);
    assert.equal(n.examFilename.textContent, name);
    assert.equal(api.papers()[n.examFiles.selectedIndex].name, name);
    assert.equal(n.examFiles.hidden, api.papers().length < 2);
    assert.equal(loads.at(-1), type);
  };
  const cleared = () => {
    papers();
    assert.ok(!n.examReader.open);
    assert.ok(!n.examFilename.textContent);
    assert.equal(n.examFiles.children.length, 0);
  };

  n.examText.value = '현재 작성 중인 항목';
  n.examText.oninput();
  const saved = [...storage];
  await api.addPapers([pdf, png]);
  papers(pdf.name, png.name);
  assert.equal(loads.length, 0, 'adding files to the planner does not start the reader');
  assert.ok(!n.examReader.open);
  assert.equal(mount().api.papers().length, 0, 'paper files are local to the open page');
  await api.openPaper(1);
  active(png.name, 'image/png');
  view = {page:1, zoom:1.5};
  await select(0);
  active(pdf.name, 'application/pdf');
  assert.ok(!view, 'newly opened files have their own view');
  view = {page:3, zoom:1};
  await select(1);
  assert.deepEqual(view, {page:1, zoom:1.5});
  await select(0);
  assert.deepEqual(view, {page:3, zoom:1});
  api.setUser({...user});
  papers(pdf.name, png.name);
  active(pdf.name, 'application/pdf');
  await n.examFile.onchange({target:{files:[bad]}});
  papers(pdf.name, png.name);
  active(pdf.name, 'application/pdf');

  // Keep old files and take only the supported members of a mixed selection.
  n.examResume.onclick();
  assert.ok(!n.examReader.open);
  const gif = file('그림.gif', 'GIF89a');
  const selection = {files:[jpg, bad, gif], value:'local files'};
  await n.examFile.onchange({target:selection});
  papers(pdf.name, png.name, jpg.name, gif.name);
  assert.ok(n.examReader.open);
  assert.equal(selection.value, '', 'selecting the same file again must be possible');
  assert.ok(!n.examAlert.hidden);
  assert.match(n.examAlert.textContent, /1개.*PDF.*이미지/);
  assert.ok([jpg.name, gif.name].includes(n.examFilename.textContent));
  await select(2);
  active(jpg.name, 'image/jpeg');
  await n.examRemoveFile.onclick();
  papers(pdf.name, png.name, gif.name);
  assert.ok(n.examReader.open && [pdf.name, png.name, gif.name].includes(n.examFilename.textContent));
  await select(1);
  await api.removePaper(0);
  papers(png.name, gif.name);
  active(png.name, 'image/png');
  n.examBack.onclick();
  cleared();
  assert.equal(n.examText.value, '현재 작성 중인 항목');
  assert.deepEqual([...storage], saved, 'files, file names and the current reader selection stay out of saved plans');

  await api.addPapers([bad, pdf]);
  papers(pdf.name);
  assert.ok(!n.examReader.open);
  await api.openPaper(0);
  active(pdf.name, 'application/pdf');
  await n.examRemoveFile.onclick();
  cleared();

  // A batch started before an account switch cannot overwrite the new reader.
  await api.addPapers([png, jpg]);
  await api.openPaper(0);
  let release;
  const wait = new Promise(resolve => { release = resolve; });
  const slow = file('늦게 들어온 첫 계정 파일.pdf', '%PDF-');
  const slice = slow.slice.bind(slow);
  slow.slice = (...args) => ({arrayBuffer: async () => {
    await wait;
    return slice(...args).arrayBuffer();
  }});
  const pending = api.addPapers([slow, pdf]);
  api.setUser({...user, id:'second'});
  cleared();
  await api.addPapers([gif]);
  await api.openPaper(0);
  release();
  await pending;
  papers(gif.name);
  active(gif.name, 'image/gif');
  api.setUser(null);
  cleared();
  await api.addPapers([pdf, png]);
  cleared();
  storage.clear();
}

(async () => {
  for (const page of [html, fs.readFileSync('planner.html', 'utf8')]) {
    const input = page.match(/<input\b[^>]*\bid="examFile"[^>]*>/)?.[0];
    assert.match(input, /accept="[^"]*application\/pdf,image\/png,image\/jpeg/);
    assert.match(input, /\bmultiple\b/);
    assert.match(page, /<select\b[^>]*\bid="examFiles"/);
    assert.match(page, /<button\b[^>]*\bid="examRemoveFile"/);
    const reader = page.slice(page.indexOf('<dialog id="examReader"'), page.indexOf('</dialog>', page.indexOf('<dialog id="examReader"')));
    assert.doesNotMatch(reader, /brand-app-bar/);
    const [top, bottom] = reader.split('<div class="exam-paging">');
    assert.doesNotMatch(page, /id="exam(?:Edit|Program)"/);
    assert.match(top, /id="examReplace"[^>]*>참고자료 추가<\/button>/);
    assert.match(top, /id="examResume"[^>]*aria-label="참고 자료 닫기"[^>]*>×<\/button>/);
    assert.doesNotMatch(top, /id="exam(?:RemoveFile|Back)"/);
    assert.match(bottom, /id="examMore"[\s\S]*?id="examRemoveFile"[\s\S]*?id="examBack"/);
  }
  const loaded = [];
  const paper = mount(file => loaded.push(file.type)).nodes;
  const choose = header => paper.examFile.onchange({
    target: {files:[new Blob([Buffer.from(header, 'latin1')], {type:'image/png'})]}
  });
  await choose('<svg />');
  assert.match(paper.examAlert.textContent, /PDF.*이미지/);
  assert.equal(loaded.length, 0);
  for (const header of ['%PDF-', '\x89PNG\r\n\x1a\n', '\xff\xd8\xff', 'RIFF1234WEBP',
    'GIF89a', 'BM', '1234ftypavif']) await choose(header);
  assert.deepEqual(loaded, ['application/pdf', 'image/png', 'image/jpeg', 'image/webp',
    'image/gif', 'image/bmp', 'image/avif']);
  await checkPapers();
  await checkCloseDuringAdd();
  await checkPreviews();
  await checkPaperRecovery();
  await checkPaperViewAcrossTabs();
  await checkWorkspaces();
  await checkPopup();
  let { api, nodes: n, submit } = mount();
  n.examToggle.onclick();
  n.examText.value = '검색조건\n\n <img src=x> \nSALV 출력';
  n.examText.oninput();
  n.examAdd.onsubmit(submit);
  assert.equal(n.examCount.textContent, '0 / 3 완료');
  assert.equal(n.examItems.children[1].label.textContent, '<img src=x>');
  n.examItems.onchange({ target: { type: 'checkbox', checked: true, closest: () => n.examItems.children[0] } });
  assert.equal(n.examProgress.value, 1);
  n.examPending.checked = true;
  n.examPending.onchange();
  assert.equal(n.examItems.children.length, 2);
  n.examNew.onclick();
  n.examName.value = '두 번째 문제';
  n.examNameForm.onsubmit(submit);
  assert.equal(n.examCount.textContent, '0 / 0 완료');
  n.examText.value = '작성 중인 항목';
  n.examText.oninput();
  const reload = mount();
  n = reload.nodes;
  api = reload.api;
  assert.equal(n.examText.value, '작성 중인 항목');
  n.examLists.selectedIndex = 0;
  n.examLists.onchange();
  assert.equal(n.examCount.textContent, '1 / 3 완료');
  assert.ok(n.examItems.children[0].firstElementChild.checked);
  const pending = n.examFile.onchange({target:{files:[new Blob(['%PDF-'])]}});
  api.setUser(null);
  await pending;
  assert.ok(n.examToggle.hidden && n.examPanel.hidden);
  assert.equal(n.examItems.children.length, 0);
  assert.ok(!n.examFilename.textContent);
  api.setUser({...user, id:'second'});
  assert.equal(n.examCount.textContent, '0 / 0 완료');
  reload.localStorage.setItem = () => { throw Error('quota'); };
  n.examText.value = '입력 보존';
  n.examText.oninput();
  assert.equal(n.examSave.textContent, '저장되지 않음');
  assert.equal(n.examText.value, '입력 보존');
  const other = mount();
  const [key] = storage.keys();
  storage.set(key, 'concurrent write');
  other.nodes.examDelete.onclick();
  assert.equal(storage.get(key), 'concurrent write');
  assert.match(other.nodes.examAlert.textContent, /다른 탭/);
  console.log('PASS: checklist planner bridge, workspace switching, shared progress, escaping, filters, drafts, multiple papers, reader switching, account isolation, stale PDF and storage conflicts');
})().catch(e => { console.error(e); process.exitCode = 1; });
