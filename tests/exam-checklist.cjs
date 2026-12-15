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
  'selection-tree-data', 'selection-tree', 'learning-tools', 'exam-workflows', 'planner-topics', 'planner-wiki-sync', 'exam-guidance']) {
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

function mount(loadPaper = () => { throw Error('unexpected paper load'); }) {
  const nodes = {};
  const events = [];
  function node() {
    return {
      dataset: {}, hidden: false, value: '', children: [], parentElement: {}, classList: { toggle() {} },
      focus() {}, select() {}, scrollIntoView() {}, setAttribute() {}, contains() { return false; },
      append(n) { this.children.push(n); n.remove = () => this.children.splice(this.children.indexOf(n), 1); },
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
    getElementById(id) {
      assert.ok(html.includes('id="' + id + '"'), 'missing DOM element: ' + id);
      return nodes[id] ||= node();
    }
  };
  const window = { CodeWikiExamGuidance: guide, addEventListener() {}, dispatchEvent(e) { events.push(e.type); },
    CodeWikiExamPdf: {close() {}, load: loadPaper} };
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  vm.runInNewContext(source, { document, window, localStorage, crypto: { randomUUID }, confirm: () => true, Option: class {},
    CustomEvent: class { constructor(type) { this.type = type; } } });
  const api = window.CodeWikiExamChecklist;
  api.setUser(user);
  const submit = { preventDefault() {} };
  return { api, nodes, localStorage, submit, events };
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

(async () => {
  for (const page of [html, fs.readFileSync('planner.html', 'utf8')]) {
    assert.match(page, /id="examFile" accept="[^"]*application\/pdf,image\/png,image\/jpeg/);
  }
  const loaded = [];
  const paper = mount(file => loaded.push(file.type)).nodes;
  paper.examReader.showModal = () => { paper.examReader.open = true; };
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
  console.log('PASS: checklist planner bridge, shared progress, escaping, filters, drafts, account isolation, stale PDF and storage conflicts');
})().catch(e => { console.error(e); process.exitCode = 1; });
