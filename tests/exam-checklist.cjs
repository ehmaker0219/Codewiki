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
  'selection-tree-data', 'selection-tree', 'learning-tools', 'exam-workflows', 'planner-topics', 'alv-template', 'planner-alv', 'planner-wiki-sync', 'exam-guidance']) {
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

function mount({resume, sync, hash} = {}) {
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
  nodes.alvPanel = node();
  nodes.alvPanel.hidden = true;
  const document = {
    body: node(), createElement: node, addEventListener() {},
    getElementById(id) {
      assert.ok(html.includes('id="' + id + '"'), 'missing DOM element: ' + id);
      return nodes[id] ||= node();
    }
  };
  const listeners = new Map();
  const emit = (type, event = {}) => listeners.get(type)?.forEach(fn => fn(event));
  const window = { location: {hash}, CodeWikiExamGuidance: guide, CodeWikiPlannerResume: resume, CodeWikiPlannerSync: sync,
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    dispatchEvent(e) { events.push(e.type); } };
  const store = data => ({
    get length() { return data.size; }, key: i => [...data.keys()][i] ?? null,
    getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  });
  const localStorage = store(storage);
  window.sessionStorage = store(new Map());
  vm.runInNewContext(source, { URL, document, window, localStorage, setTimeout, clearTimeout, crypto: { randomUUID }, confirm: () => true,
    Option: class { constructor(text, value) { this.text = this.textContent = text; this.value = String(value); } },
    CustomEvent: class { constructor(type) { this.type = type; } } });
  const api = window.CodeWikiExamChecklist;
  if (hash === '#alv') window.CodeWikiPlanner = {renderPanel: (_, plan) => plan.items};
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
  const key = 'cw.exam.v1:first';
  const {nodes, submit} = mount();
  nodes.examNew.onclick();
  nodes.examName.value = '두 번째 과제';
  nodes.examNameForm.onsubmit(submit);
  nodes.examDelete.onclick();
  assert.deepEqual(JSON.parse(storage.get(key)).deletions, {generation:1, indices:[1]});
  const second = mount();
  second.nodes.examDelete.onclick();
  const reset = JSON.parse(storage.get(key));
  assert.deepEqual(reset.deletions, {generation:2, indices:[1,0]});
  assert.equal(reset.lists.length, 1);
  assert.ok(!storage.get(key).includes('두 번째 과제'));
  storage.clear();
}

{
  // An active planner search is not a checklist edit. Both tabs can keep
  // adding to the same list, without silently moving a query to a new list.
  const key = 'cw.exam.v1:first';
  const a = mount();
  a.api.chooseProgram('report');
  assert.equal(a.api.plan().items.length, 0, 'choosing a Program only sets the scope');
  const b = mount();
  assert.equal(b.api.plan().items.length, 0, 'restoring an empty Report does not insert defaults');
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
  assert.deepEqual(Array.from(a.api.addGoals(choices)), ['report-start', 'parameter', 'select']);
  assert.equal(a.api.addGoals(choices).length, 0);
  assert.equal(saves, 1, 'bulk addition writes a single snapshot');
  assert.equal(a.events.length, events + 1, 'no partial or redundant list updates');
  b.emit('storage', {key});
  assert.equal(b.api.plan().items.at(-1).topic, 'select');
  assert.deepEqual(Array.from(b.api.plan().items.slice(1), item => item.topic), ['report-start', 'parameter', 'select']);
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

{
  const { api, events, nodes } = mount({ hash: '#planner' });
  api.chooseProgram('screen');
  const title = 'Radio Button으로 전체 예약과 취소 예약 전환하기';
  const first = {key:'extra-fa-screen-radio--0', text:'TOP · Radio Button 변수 선언', done:true};
  const last = {key:'extra-fa-screen-radio--1', text:'PAI · 선택한 값으로 조회', done:false};
  const before = events.length;
  assert.ok(!api.addAction(title, []) && !api.addAction('', [first]));
  assert.ok(!api.addAction(title, [first, first]));
  assert.ok(!api.addAction(title, [first, {...last, key:'direct'}]));
  assert.ok(api.addAction(title, [first, last]));
  assert.ok(!api.addAction('다른 제목', [first, last]), 'duplicates follow task keys, not titles');
  assert.equal(events.length, before + 1);
  assert.ok(nodes.examItems.children[0].firstElementChild.indeterminate);
  const restored = mount().api;
  const [goal] = restored.plan().items;
  assert.equal(goal.topic, 'direct-0');
  assert.equal(goal.text, title);
  assert.equal(goal.done, false);
  assert.deepEqual(Array.from(goal.tasks, ({key, text, done}) => ({key, text, done})), [first, last]);
  assert.ok(restored.setGoalTask(0, last.key, true));
  const finished = mount().api;
  assert.ok(finished.plan().items[0].done);
  assert.ok(finished.setTaskGroup([{index:0, key:first.key}], false));
  const reopened = mount().api;
  assert.deepEqual(Array.from(reopened.plan().items[0].tasks, t => t.done), [false, true]);
  assert.ok(!reopened.addAction(title, [first, last]), 're-adding cannot reset saved progress');
  assert.ok(reopened.removeGoal(0));
  assert.ok(reopened.addAction(title, [first, {...last, done:true}]));
  assert.ok(mount().api.plan().items[0].done);
  reopened.setUser(null);
  assert.ok(!reopened.addAction(title, [first]));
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

const settle = () => new Promise(resolve => setImmediate(resolve));

{
  const {api, nodes:n, window, document} = mount();
  const article = document.getElementById('articleContainer');
  const selection = {
    anchorNode:article, focusNode:article, isCollapsed:false,
    toString:() => '  SELECT\n SINGLE ', removeAllRanges() { this.isCollapsed = true; }
  };
  window.getSelection = () => selection;
  article.contains = node => node === article;
  api.startChecklist();
  n.examSelection.onclick();
  assert.equal(n.examItems.children[0].label.textContent, 'SELECT SINGLE');
  assert.ok(selection.isCollapsed);
  selection.isCollapsed = false;
  selection.focusNode = n.examPanel;
  n.examSelection.onclick();
  assert.equal(n.examItems.children.length, 1, 'only a selection entirely inside the wiki article is added');
  api.setUser(null);
  storage.clear();
}

async function checkWorkspaces() {
  const saved = new Map();
  const {api, nodes: n, window, submit} = mount({
    resume: { create: owner => ({
      get: key => saved.get(owner + '/' + key),
      put: (key, value) => saved.set(owner + '/' + key, value)
    }) }
  });
  window.CodeWikiPlanner = {
    renderPanel: (_, plan) => plan.items,
    remember: () => api.saveScreen({query: '검색 중', openPart: 'start', openTask: 'report:query'})
  };
  await settle();
  api.chooseProgram('report');
  api.addGoal('parameter');
  saved.set('cw.exam.v1:first/screen', {active:0, program:'report', query:'보존 검색어', panel:{mode:'panel'}});
  api.startChecklist();
  assert.ok(!n.examPanel.hidden && !n.examPlan.hidden);
  n.examText.value = '아직 입력 중';
  n.examText.oninput();
  n.examPending.checked = true;
  n.examPending.onchange();
  const scroll = n.examItems.parentElement;
  scroll.scrollTop = 213;
  api.switchWorkspace(true);
  assert.ok(!n.examPanel.hidden && n.examPending.checked && !n.examPlan.hidden);
  assert.equal(scroll.scrollTop, 213);
  assert.equal(api.readScreen().query, '보존 검색어', 'wiki actions preserve the planner search');
  assert.equal(api.readScreen().panel.mode, 'panel');
  assert.equal(api.readScreen().panel.pending, true);
  assert.equal(api.readScreen().openTask, 'report:query');

  // Old positions must still restore the checklist and never launch a window.
  n.examClose.onclick();
  api.restorePanel({mode:'preview', scroll:22});
  assert.ok(n.examPanel.hidden);
  api.restorePanel({mode:'reader', scroll:75, editing:true, pending:false});
  assert.ok(!n.examPanel.hidden && !n.examPlan.hidden);
  assert.equal(n.examHeading.textContent, '체크리스트', 'old edit mode cannot replace the guided checklist');
  assert.equal(scroll.scrollTop, 75);
  scroll.onscroll();
  assert.equal(api.readScreen().panel.mode, 'panel');
  const savedPanel = api.readScreen();
  api.setMaintenance(true);
  assert.ok(n.examPanel.hidden && n.examPanel.inert);
  api.restorePanel({mode:'panel'});
  api.startChecklist();
  api.startAlv();
  assert.ok(n.examPanel.hidden, 'late restoration stays behind maintenance');
  assert.equal(api.readScreen(), savedPanel);
  api.setMaintenance(false);
  assert.ok(!n.examPanel.inert && n.examPanel.hidden);
  api.startChecklist();
  assert.ok(!n.examPanel.hidden && !n.examPlan.hidden);
  assert.equal(scroll.scrollTop, 75);
  scroll.scrollTop = 317;
  const screen = api.readScreen();
  api.switchWorkspace(false);
  assert.ok(n.examPanel.hidden, 'wiki content replaces the checklist page');
  assert.ok(!n.examPending.checked);
  assert.equal(scroll.scrollTop, 317);
  assert.equal(api.readScreen(), screen, 'switching workspaces keeps the planner position');
  assert.equal(n.examText.value, '아직 입력 중');
  n.examPending.checked = true;
  n.examPending.onchange();
  api.switchWorkspace(true);
  scroll.scrollTop = 242;
  scroll.onscroll();
  api.switchWorkspace(false);
  api.switchWorkspace(false);
  assert.ok(n.examPanel.hidden, 'a subsequent wiki route does not reopen the panel');
  api.switchWorkspace(true);
  assert.ok(!n.examPanel.hidden && !n.examPlan.hidden);
  assert.equal(scroll.scrollTop, 242, 'returning to the planner keeps the last visible checklist position');
  assert.equal(n.examPending.checked, true);
  api.switchWorkspace(false);
  n.examClose.onclick();
  n.examNew.onclick();
  n.examNameForm.onsubmit(submit);
  api.switchWorkspace(true);
  assert.ok(n.examPanel.hidden, 'another list does not inherit the previous planner panel');
  api.setUser({...user, id:'second'});
  await settle();
  api.switchWorkspace(true);
  assert.ok(n.examPanel.hidden);
  assert.equal(n.examText.value, '');
  assert.equal(api.readScreen(), undefined);
  api.setUser(null);
  storage.clear();
}

async function checkAccountRestore() {
  const sessions = [];
  const {api, nodes:n, window, emit, document} = mount({
    resume: { create: () => ({get() {}, put() {}}) },
    sync: { create(options) {
      const job = { ...options, stopped:false, scheduled:0, flushes:0 };
      sessions.push(job);
      return {
        start: () => new Promise(resolve => { job.finish = resolve; }),
        stop: () => { job.stopped = true; },
        current: () => !job.stopped,
        schedule: () => { job.scheduled++; },
        flush: async () => { job.flushes++; },
        pending: () => false
      };
    } }
  });
  window.CodeWikiPlanner = {renderPanel: (_, plan) => plan.items};
  const [first] = sessions;
  assert.equal(first.owner, 'cw.exam.v1:first');
  assert.ok(api.isRestoring());
  api.startChecklist();
  api.startAlv();
  assert.ok(n.examPanel.hidden);
  api.setUser({...user, id:'second'});
  assert.ok(first.stopped);
  const second = sessions[1];
  assert.equal(second.owner, 'cw.exam.v1:second');
  first.finish();
  await settle();
  assert.ok(api.isRestoring(), 'the previous login cannot end an ongoing restore for another account');
  storage.set(second.owner, JSON.stringify({active:0,lists:[{
    title:'두 번째 계정 과제', draft:'두 번째 계정 초안', items:[{text:'할 일', done:true, planner:true, direct:true}]
  }]}));
  second.changed(false);
  second.finish();
  await settle();
  assert.ok(!api.isRestoring());
  assert.equal(n.examText.value, '두 번째 계정 초안');
  assert.equal(api.plan().title, '두 번째 계정 과제');
  assert.equal(n.examProgress.value, 1);
  api.addText('추가한 할 일');
  assert.ok(second.scheduled > 0, 'checklist edits still schedule account saves');
  const beforeFocus = second.scheduled;
  emit('focus');
  assert.ok(second.scheduled > beforeFocus);
  assert.equal(await api.flushAccount(), true);
  assert.equal(second.flushes, 1);
  second.status('rejected');
  assert.match(n.examSave.textContent, /기기에만 저장/);
  assert.match(document.body.children.at(-1).textContent, /최대 2 MB/);
  second.status('saved');
  assert.equal(n.examSave.textContent, '계정에 저장됨');
  assert.equal(document.body.children.length, 0, 'a successful save clears the capacity warning');
  second.status('deletionConflict');
  second.status('saved');
  assert.match(document.body.children.at(-1).textContent, /다시 삭제/, 'the conflict warning remains until dismissed');
  api.setUser(null);
  assert.equal(document.body.children.length, 0);
  assert.ok(second.stopped);
  assert.equal(api.plan(), null);
  assert.ok(n.examPanel.hidden);
  assert.equal(n.examText.value, '');
  storage.clear();
}

function checkPopup() {
  const {api, nodes:n, document, window, emit} = mount();
  const windows = [];
  const root = () => ({dataset:{theme:'dark'}, hasAttribute:() => false});
  document.documentElement = root();
  document.querySelectorAll = () => [];
  document.createComment = () => ({
    replaceWith(...nodes) { for (const node of nodes) node.ownerDocument = document; }
  });
  n.alvPanel.before = n.examPanel.before = () => {};
  window.screen = {availWidth:1400, availHeight:950};
  window.MutationObserver = class { observe() {} disconnect() {} };
  let focusedGoal;
  const renders = new Map();
  window.CodeWikiPlanner = {renderPanel: (slot, plan, pending, index, cursor) => {
    renders.set(slot, { pending, cursor });
    focusedGoal = index;
    return plan.items;
  }};
  window.open = (url, target, features) => {
    assert.equal(url, '');
    assert.match(features, /popup=yes/);
    const doc = {
      documentElement:root(), open() {}, write() {}, close() {}, addEventListener() {},
      getElementById:document.getElementById,
      body:{append(...nodes) { doc.controls = nodes; for (const node of nodes) node.ownerDocument = doc; }}
    };
    const events = {};
    const child = {
      features, document:doc, closed:false, focusCount:0, setInterval() {},
      focus() { this.focusCount++; },
      close() { this.closed = true; events.pagehide?.(); },
      addEventListener(type, callback) { events[type] = callback; }
    };
    windows.push(child);
    return child;
  };
  assert.ok(n.alvPanel.hidden, 'wiki login does not open the ALV guide');
  window.CodeWikiTelemetry = {isMenuEnabled: key => key !== 'page:planner'};
  api.startAlv();
  api.startAlv();
  api.switchWorkspace(true);
  assert.ok(n.alvPanel.hidden, 'the locked planner cannot open ALV');
  api.chooseProgram('report');
  assert.ok(api.addGoal('parameter'));
  const goalIndex = api.plan().items.find(item => item.topic === 'parameter').index;
  api.startChecklist();
  api.startChecklist();
  assert.equal(api.showGoal(goalIndex), false);
  assert.equal(api.editGoal(goalIndex), false);
  assert.ok(!windows.length && n.examPanel.hidden, 'the planner lock applies to both popup entry points');
  window.CodeWikiTelemetry = {isMenuEnabled: () => true};
  api.startChecklist();
  assert.ok(!n.examPanel.hidden && !windows.length);
  n.examPopup.onclick();
  const child = windows[0];
  assert.match(child.features, /resizable=yes/);
  assert.match(child.features, /width=4\d{2}\b/, 'the checklist opens in a narrow window');
  assert.deepEqual(child.document.controls, [n.examPanel]);
  assert.equal(n.examPanel.ownerDocument, child.document);
  assert.equal(child.document.documentElement.dataset.theme, 'dark');
  assert.ok(!n.examPanel.hidden && !n.examPlan.hidden);
  api.switchWorkspace(false);
  assert.ok(!n.examPanel.hidden && !child.closed, 'switching to the wiki leaves the checklist open');
  api.switchWorkspace(true);
  const focusCount = child.focusCount;
  api.startChecklist();
  api.startChecklist();
  assert.equal(windows.length, 1);
  assert.equal(child.focusCount, focusCount + 2);
  assert.ok(api.showGoal(goalIndex));
  assert.equal(focusedGoal, goalIndex, 'the existing popup switches to the requested goal');
  assert.equal(windows.length, 1);
  assert.equal(n.examPlan.hidden, false);
  api.switchWorkspace(false);
  api.startAlv();
  assert.ok(!n.alvPanel.hidden && !child.closed);
  assert.equal(child.document.title, '체크리스트 · 코드플래너');
  assert.equal(windows.length, 1, 'ALV stays inside the wiki');
  n.alvPending.checked = true;
  n.alvPending.onchange();
  assert.ok(!n.examPending.checked);
  n.alvClose.onclick();
  assert.ok(n.alvPanel.hidden && !child.closed);
  api.startAlv();
  assert.deepEqual(Array.from(api.plan().items, item => item.topic), ['parameter']);
  api.switchWorkspace(true);
  assert.ok(n.alvPanel.hidden && !child.closed);
  api.startChecklist();
  assert.equal(n.examHeading.textContent, '체크리스트');
  assert.equal(child.document.title, '체크리스트 · 코드플래너');
  assert.equal(n.examDelete.hidden, false);
  assert.equal(n.examCount.textContent, '0 / 1 완료');
  assert.equal(windows.length, 1);
  const link = {dataset:{doc:'unit-02'}};
  let openedDoc;
  window.focus = () => {};
  window.CodeWikiApp = {openDocLink: el => { openedDoc = el; }};
  const event = {target:{closest: () => link}, preventDefault() {}};
  n.examPanel.onclick({...event,ctrlKey:true});
  assert.equal(openedDoc, undefined, 'a modified click keeps native navigation');
  n.examPanel.onclick(event);
  assert.equal(openedDoc, link);
  assert.ok(!n.examPanel.hidden && !child.closed);
  child.close();
  assert.ok(n.examPanel.hidden && n.examPanel.ownerDocument === document);
  api.startChecklist();
  n.examPopup.onclick();
  assert.ok(!n.examPanel.hidden && windows.length === 2);
  api.setMaintenance(true);
  assert.ok(windows[1].closed && n.examPanel.hidden);
  api.setMaintenance(false);
  api.startChecklist();
  n.examPopup.onclick();
  emit('pagehide');
  assert.ok(windows[2].closed && n.examPanel.hidden);
  api.startChecklist();
  n.examPopup.onclick();
  n.examPanel.onkeydown({key:'Escape', isComposing:true});
  assert.ok(!windows[3].closed);
  n.examPanel.onkeydown({key:'Escape', preventDefault() {}});
  assert.ok(windows[3].closed && n.examPanel.hidden);
  api.startChecklist();
  n.examPopup.onclick();
  api.setUser(null);
  assert.ok(windows[4].closed && n.examPanel.hidden && n.examPanel.ownerDocument === document);
  api.setUser(user);
  api.startAlv();
  assert.equal(windows.length, 5);
  assert.ok(!n.alvPanel.hidden);
  api.switchWorkspace(true);
  assert.ok(n.alvPanel.hidden);
  api.startChecklist();
  n.examPopup.onclick();
  windows[5].document.hidden = true;
  api.startChecklist();
  assert.ok(windows[5].closed && !windows[6].closed);
  assert.equal(n.examPanel.ownerDocument, windows[6].document);
  n.examClose.onclick();
  api.switchWorkspace(false);
  api.startAlv();
  n.alvPopup.onclick();
  assert.equal(n.alvPanel.ownerDocument, windows[7].document);
  let wikiFocused = 0;
  window.focus = () => { wikiFocused++; };
  const snippet = {
    currentTarget: n.alvPanel,
    target: {closest: selector => selector === 'a[data-snippet]' ? {dataset: {snippet: 'planner-alv-init'}} : null}
  };
  for (const fields of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
    n.alvPanel.onclick({...snippet, ...fields});
  }
  assert.equal(wikiFocused, 0, 'native opens leave the current popup and wiki alone');
  n.alvPanel.onclick(snippet);
  assert.equal(wikiFocused, 1, 'a normal Foundation link focuses the main wiki and keeps the popup open');
  assert.ok(!windows[7].closed);
  assert.ok(api.startAlv(), 'reopening ALV focuses the existing guide popup');
  assert.equal(windows[7].focusCount, 2);
  api.switchWorkspace(true);
  api.startChecklist();
  n.examPopup.onclick();
  assert.ok(!windows[7].closed && !windows[8].closed);
  const cursor = renders.get(n.alvPlan).cursor;
  n.examPending.checked = true;
  renders.clear();
  api.refreshAccess();
  assert.equal(renders.get(n.examPlan).pending, true);
  assert.equal(renders.get(n.alvPlan).cursor, cursor);
  assert.equal(n.alvPanel.ownerDocument, windows[7].document);
  assert.equal(n.examPanel.ownerDocument, windows[8].document);
  assert.ok(!windows[7].closed && !windows[8].closed);
  n.alvClose.onclick();
  assert.ok(windows[7].closed && !windows[8].closed);
  n.examClose.onclick();
  window.open = () => null;
  api.startChecklist();
  n.examPopup.onclick();
  assert.ok(!n.examPlan.hidden && !n.examPanel.hidden);
  assert.match(n.examAlert.textContent, /팝업/);
  n.examClose.onclick();
  assert.ok(n.examAlert.hidden);
  api.switchWorkspace(false);
  api.startAlv();
  assert.ok(!n.alvPanel.hidden && n.examPanel.hidden);
  api.switchWorkspace(true);
  assert.ok(n.alvPanel.hidden, 'inline ALV stays out of the planner');
  api.restorePanel({alv:true,mode:'panel'});
  assert.ok(n.examPanel.hidden, 'a legacy ALV panel never opens in the planner');
  api.switchWorkspace(false);
  api.startAlv();
  window.CodeWikiTelemetry = {isMenuEnabled: () => false};
  api.closeForMenuLock();
  assert.ok(n.alvPanel.hidden && n.examPanel.hidden, 'a remote lock also closes the inline wiki guide');
  api.setUser(null);
  assert.ok(n.alvPanel.hidden);
  storage.clear();
}

(async () => {
  const standalone = fs.readFileSync('planner.html', 'utf8');
  assert.match(html, /<span>홈<\/span>\s*<\/a>\s*<details[^>]+id="sbThinkingFlowItem"/);
  assert.match(html, /<section id="alvPanel"[^>]* hidden>/);
  for (const page of [html, standalone]) {
    assert.doesNotMatch(page, /id="examAlvToggle"/);
    assert.match(page, /id="examPanel"/);
    assert.match(page, /id="examPlan"/);
    assert.doesNotMatch(page, /id="exam(?:Edit|Program|Open|File\w*|Reader|Pdf|Replace|Resume|RemoveFile|Back)"/);
    assert.doesNotMatch(page, /js\/(?:exam-pdf|planner-files|planner-sync-files)\.js/);
  }
  {
    const { nodes, window, document, api } = mount({ hash:'#planner' });
    window.CodeWikiPlanner = {renderPanel: (_, plan) => plan.items};
    const shell = new Set();
    nodes.appShell.classList.toggle = (name, active) => active ? shell.add(name) : shell.delete(name);
    let focused = false;
    document.activeElement = { isConnected:true, focus() { focused = true; } };
    api.switchWorkspace(true);
    assert.ok(api.startAlv());
    assert.ok(shell.has('alv-hidden'));
    nodes.alvClose.onclick();
    assert.ok(focused && nodes.alvPanel.hidden && !shell.has('alv-hidden'));
    assert.equal(window.location.hash, '#planner');
    assert.ok(api.startAlv());
    api.switchWorkspace(false);
    assert.ok(nodes.alvPanel.hidden && !shell.has('alv-hidden'), 'guide cannot cover wiki after leaving planner');
    assert.ok(api.startAlv());
    window.CodeWikiTelemetry = {isMenuEnabled: key => key !== 'page:alv'};
    api.closeAlvForLock();
    assert.ok(nodes.alvPanel.hidden && !api.startAlv());
    api.setUser(null);
  }
  {
    const {nodes, window, emit, api} = mount({hash:'#alv'});
    assert.equal(nodes.alvPanel.hidden, false);
    window.location.hash = '#doc/unit-02';
    emit('hashchange');
    assert.ok(nodes.alvPanel.hidden);
    window.location.hash = '#alv';
    emit('hashchange', {oldURL:'https://example.org/index.html#doc/unit-02'});
    assert.ok(!nodes.alvPanel.hidden);
    nodes.alvClose.onclick();
    assert.equal(window.location.hash, '#doc/unit-02');
    emit('hashchange');
    // A feature visited after a document must replace that stale return URL.
    for (const previous of ['#planner', '#map', '#board', '#doc/abap-sql-guide/new/join']) {
      window.location.hash = '#alv';
      emit('hashchange', {oldURL:'https://example.org/index.html' + previous});
      nodes.alvClose.onclick();
      assert.equal(window.location.hash, previous);
      emit('hashchange');
      assert.ok(nodes.alvPanel.hidden);
    }
    window.location.hash = '#alv';
    window.CodeWikiTelemetry = {isMenuEnabled: key => key !== 'page:alv'};
    emit('hashchange');
    assert.ok(nodes.alvPanel.hidden);
    assert.equal(window.location.hash, '#doc/welcome-abap');
    api.setUser(null);
  }
  await checkWorkspaces();
  await checkAccountRestore();
  checkPopup();
  let { api, nodes: n, submit } = mount();
  api.startChecklist();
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
  api.setUser(null);
  assert.ok(n.examPanel.hidden);
  assert.equal(n.examItems.children.length, 0);
  assert.equal(n.examText.value, '');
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
  console.log('PASS: checklist planner bridge, workspace switching, popup and fallback, shared progress, escaping, filters, drafts, account sync, isolation and storage conflicts');
})().catch(e => { console.error(e); process.exitCode = 1; });
