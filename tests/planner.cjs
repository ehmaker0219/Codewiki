const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const window = { WIKI_WIDGETS:{}, CODEWIKI_PLANNER_STANDALONE: true, addEventListener() {} };
const model = vm.createContext({ window, document: {querySelector: () => null} });
for (const name of ['data','class-notes','exam-reviews','lesson-days','decision-tree-data','decision-tree','selection-tree-data',
  'selection-tree','learning-tools','exam-workflows','planner-topics','alv-template','planner-alv','planner-wiki-sync','exam-guidance']) {
  vm.runInContext(fs.readFileSync('js/' + name + '.js','utf8'), model);
}
// Use the same task IDs, shared checks and saved progress as the real checklist.
class Element {
  children = []; dataset = {}; parentElement = {}; classList = { toggle() {}, remove() {} };
  firstElementChild = { setAttribute() {} }; lastElementChild = { setAttribute() {} };
  innerHTML = '';
  setAttribute() {}
  contains(target) { return Boolean(target); }
  focus() {}
  scrollIntoView() {}
  append(child) { this.children.push(child); child.remove = () => this.children.splice(this.children.indexOf(child), 1); }
  replaceChildren(...nodes) { this.children = nodes; }
  querySelector() { return new Element(); }
  querySelectorAll() { return []; }
}
const elements = new Map();
const panel = new Element();
elements.set('examPlan', panel);
model.document.getElementById = id => elements.get(id) || null;
const storage = new Map([['cw.exam.v1:planner-test', JSON.stringify({
  active: 0, lists: [{ title: '<img src=x>', draft: '', items: [] }]
})]]);
window.dispatchEvent = () => {};
vm.runInNewContext(fs.readFileSync('js/exam-checklist.js', 'utf8'), {
  window, Option: class { constructor(text, value) { this.textContent = text; this.value = String(value); } }, CustomEvent: class {},
  localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
  document: {
    addEventListener() {}, createElement: () => new Element(),
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, new Element());
      return elements.get(id);
    }
  }
});
const lists = window.CodeWikiExamChecklist;
lists.setUser({ id: 'planner-test' });
vm.runInContext(fs.readFileSync('js/planner-quick-guide.js','utf8'), model);
vm.runInContext(fs.readFileSync('js/planner.js','utf8'), model);
const { tree, orderedTasks } = window.CodeWikiPlanner;
assert.equal(window.WIKI_DOCS['welcome-abap'].topWidgetId, undefined, 'Part 2 planner must be separated from welcome-abap home document');
const mount = window.WIKI_WIDGETS['development-planner'];
const guide = window.CodeWikiExamGuidance;
for (const [query, stage, tab, fragment] of [
  ['Exclude Ranges', 3, 'l1', 'APPEND so_car.'],
  ['SELECTION-SCREEN COMMENT', 2, 'l1', 'FOR FIELD pa_carr'],
  ['TABBED BLOCK', 2, 'l2', "tabs-activetab = 'TAB2'"],
  ['F4IF_INT_TABLE_VALUE_REQUEST', 4, 'l3', 'SO_CARR-HIGH'],
  ['MODIF ID', 4, 'l4', 'MODIFY SCREEN.']
]) {
  const matched = guide.matchAll(query);
  if (query === 'F4IF_INT_TABLE_VALUE_REQUEST') {
    assert.deepEqual(Array.from(matched, t => t.docId), ['bc405-02', 'bc410-04']);
    assert.equal(matched[1].links[0].tab, 'l2');
  } else assert.equal(matched.length, 1, query);
  assert.equal(matched[0].docId, 'bc405-02');
  assert.equal(matched[0].wikiStage, stage);
  assert.equal(matched[0].links[0].tab, tab);
  assert.ok(matched[0].code.includes(fragment), query);
}
const slot = {querySelectorAll: () => [],querySelector: () => ({focus(){}}),contains: e => !!e,
  getBoundingClientRect:()=>({top:70})};
window.CodeWikiPlanner.mountStandalone(slot, {id:'planner-test'});
const clickOn = (host, dataset, expanded = false) => host.onclick({
  target: { closest: selector => selector.split(/,\s*/).includes('button') ? { dataset, getAttribute: () => String(expanded) } : null }
});
const click = dataset => clickOn(slot, dataset);
async function changeProgram() {
  assert.match(slot.innerHTML, /<button\b(?=[^>]*type="button")(?=[^>]*data-action="change-program")[^>]*>/);
  await click({ action: 'change-program' });
  assert.match(slot.innerHTML, /cp-program-picker[\s\S]*data-scope="report"[\s\S]*data-scope="screen"/);
  assert.doesNotMatch(slot.innerHTML, /data-action="cancel-program"|돌아가기/);
  assert.doesNotMatch(slot.innerHTML, /dp-search-input|cp-paper-picker/);
}
const panelClick = (dataset, expanded) => clickOn(panel, dataset, expanded);
const tick = (row, checked) => panel.onchange({ target: {
  matches: selector => selector === 'input[data-key]', checked,
  dataset: { owner: String(row.goal.index), key: row.key }
} });
function enterText(value) {
  slot.oninput({ target: { classList: { contains: c => c === 'dp-search-input' }, value } });
  let prevented = false;
  slot.onsubmit({ target: { classList: { contains: c => c === 'dp-search' } }, preventDefault() { prevented = true; } });
  assert.ok(prevented, 'Enter does not navigate away from the planner');
}
const go = id => click({ go: id });
const noDetails = () => assert.doesNotMatch(slot.innerHTML, /cp-step-detail|data-key=|dp-code|cp-tool|구문법 예시/);
const rows = mode => {
  const plan = lists.plan(mode);
  return orderedTasks(plan.items, plan.program);
};
const addedGoals = () => Array.from(lists.plan().items, g => g.topic);
const oneOpen = () => {
  assert.match(slot.innerHTML, /cp-landing[\s\S]*dp-search-input/);
  noDetails();
  assert.equal((panel.innerHTML.match(/data-part="[^"]+" aria-expanded="true"/g) || []).length, 1);
  assert.equal((panel.innerHTML.match(/data-step="\d+" aria-expanded="true"/g) || []).length, 1);
  assert.equal((panel.innerHTML.match(/class="cp-step-detail"/g) || []).length, 1);
};
const seen = new Set();
const goals = new Map();
async function visit(node) {
  assert.ok(!seen.has(node.id), node.id);
  seen.add(node.id);
  assert.doesNotMatch(slot.innerHTML, /<img|undefined/);
  if (node.children) {
    assert.ok(node.children.length > 1);
    for (const child of node.children) {
      const attr = child.topic ? 'data-add-topic' : 'data-go';
      assert.ok(slot.innerHTML.includes(attr + '="' + child.id + '"'), child.id);
      if (child.children) await go(child.id);
      await visit(child);
      if (child.children) await go(node.id);
    }
    return;
  }
  assert.equal(node.topic.id, node.id);
  const tasks = node.topic.groups.flatMap(group => Object.entries(group.checks).map(([key,text]) => {
    assert.ok(text && typeof text === 'string');
    return { key,text,group:group.title,done:false };
  }));
  goals.set(node.id,{index:goals.size,topic:node.id,text:node.label,tasks});
  assert.ok(tasks.length);
  assert.ok(node.topic.links.some(ref => guide.documentLink(ref)), node.id);
  assert.ok(!slot.innerHTML.includes('data-go="' + node.id + '"'), 'leaves collect work without opening a preview');
  noDetails();
}
(async()=>{
  assert.doesNotMatch(slot.innerHTML, /참고 ?자료|type="file"|data-action="papers|뒤로가기/);
  assert.equal(slot.ondrop, undefined);
  assert.match(slot.innerHTML, /cp-program-picker[\s\S]*data-scope="report"[\s\S]*data-scope="screen"/);
  assert.doesNotMatch(slot.innerHTML, /dp-search-input|data-go="wiki-sync"/);
  assert.equal(lists.plan().program, undefined);
  await click({ scope: 'report' });
  assert.match(slot.innerHTML, /cp-landing[\s\S]*Report Program[\s\S]*dp-search-input/);
  assert.doesNotMatch(slot.innerHTML, /cp-program-picker|data-scope=|data-remove=/);
  assert.match(slot.innerHTML, /직접 찾기[\s\S]*data-action="start">체크리스트 시작/);
  assert.deepEqual(addedGoals(), []);
  assert.equal(elements.get('examCount').textContent, '0 / 0 완료');
  assert.match(panel.innerHTML, /cp-empty-list[\s\S]*아직 담은 할 일이 없어요[\s\S]*\+ 담기/);
  assert.doesNotMatch(panel.innerHTML, /cp-finished|data-part=|INIT_ALV/);
  const preview = async sample => {
    const before = addedGoals();
    await click({ sample });
    assert.deepEqual(addedGoals(), before, 'previewing an action must not change the checklist');
    assert.match(slot.innerHTML, /class="cp-quick"/, sample);
    return slot.innerHTML.split('class="cp-quick"')[1].split('</section>')[0];
  };
  const range = await preview('Range Table');
  assert.match(range, /Report · 선언부[\s\S]*Range Table[\s\S]*START-OF-SELECTION[\s\S]*WHERE[\s\S]*IN/);
  assert.doesNotMatch(range, /data-quick-copy|Layout · F6/);
  window.CodeWikiFoundation = { plannerCode: id => '<span>' + id + '</span>' };
  assert.match(await preview('gr_cnum'), /data-quick-copy="customer-range-declarations"[\s\S]*data-quick-copy="customer-range"/);
  const fixedValues = await preview('도메인에 있는 Fixed Value를 옆 행에 표시하고 싶어');
  assert.match(fixedValues, /Screen Program 코드 보기[\s\S]*Value Range[\s\S]*domain-report-top[\s\S]*INITIALIZATION[\s\S]*domain-values[\s\S]*domain-report-loop/);
  assert.match(slot.innerHTML, /data-add-topic="domain"/);
  const list = await preview('List Button');
  assert.match(list, /TOP · TS_DATA[\s\S]*F01 · GET_DATA[\s\S]*SET_LAYOUT[\s\S]*SET_FIELDCATALOG[\s\S]*O01 · INIT_ALV/);
  assert.doesNotMatch(list, /BUTTON_CLICK|상세 Screen|IMPLEMENTATION/);
  assert.match(await preview('BUTTON_CLICK'), /C01 · DEFINITION[\s\S]*process-button-click-declarations[\s\S]*IMPLEMENTATION[\s\S]*process-button-click-registration/);
  assert.match(await preview('핫스팟'), /catalog-hotspot[\s\S]*process-hotspot-registration/);
  const menu = await preview('우클릭');
  assert.match(menu, /SE41[\s\S]*process-context-menu-declarations[\s\S]*IMPLEMENTATION[\s\S]*process-context-menu-registration/);
  assert.doesNotMatch(menu, /다른 Program|compare-code/);
  assert.match(await preview('FOR ALL ENTRIES'), /Screen Program 코드 보기[\s\S]*flight-entries-declarations[\s\S]*START-OF-SELECTION[\s\S]*data-quick-copy="flight-entries"/);
  const duplicates = await preview('DELETE ADJACENT DUPLICATES');
  assert.match(duplicates, /distinct-flight-keys/);
  assert.doesNotMatch(duplicates, /flight-entries-declarations/);
  assert.match(await preview('GET_SELECTED_ROWS'), /CL_GUI_ALV_GRID Method · GET_SELECTED_ROWS[\s\S]*ET_ROW_NO/);
  assert.match(await preview('GET_SELECTED_CELLS_ID'), /CL_GUI_ALV_GRID Method · GET_SELECTED_CELLS_ID[\s\S]*필기 보완/);
  const toolbarMethod = await preview('SET_TOOLBAR_INTERACTIVE');
  assert.match(toolbarMethod, /TOOLBAR Event를 다시 발생/);
  assert.doesNotMatch(toolbarMethod, /process-toolbar|\[\[/);
  assert.match(await preview('HIDE_FUNCTIONS'), /CL_CTMENU Method · HIDE_FUNCTIONS[\s\S]*ON_CONTEXT_MENU_REQUEST/);
  // Change locks with a preview open. A cached Method must follow its own tab.
  const locks = new Set();
  window.CodeWikiTelemetry = { isMenuEnabled: (id, tab) => !locks.has(id) && !locks.has(id + '/' + tab) };
  const quick = window.CodeWikiPlannerQuickGuide;
  locks.add('bc405-05/l4');
  window.CodeWikiPlanner.refreshMenu();
  assert.doesNotMatch(slot.innerHTML, /CL_CTMENU Method · HIDE_FUNCTIONS/);
  assert.equal(quick.lookup('hide functions', 'screen'), null);
  assert.match(await preview('GET_SELECTED_ROWS'), /ET_ROW_NO/);
  locks.add('bc405-05');
  window.CodeWikiPlanner.refreshMenu();
  assert.doesNotMatch(slot.innerHTML, /CL_GUI_ALV_GRID Method · GET_SELECTED_ROWS/);
  assert.equal(quick.lookup('GET_SELECTED_ROWS', 'report'), null);
  locks.delete('bc405-05');
  window.CodeWikiPlanner.refreshMenu();
  assert.match(slot.innerHTML, /CL_GUI_ALV_GRID Method · GET_SELECTED_ROWS/);
  assert.equal(quick.lookup('HIDE_FUNCTIONS', 'report'), null);
  locks.clear();
  assert.match(await preview('HIDE_FUNCTIONS'), /CL_CTMENU Method · HIDE_FUNCTIONS/);
  delete window.CodeWikiTelemetry;
  const reportRadio = await preview('Radio Button');
  assert.match(reportRadio, /radio-report-top[\s\S]*radio-condition[\s\S]*radio-select/);
  assert.match(reportRadio, /data-action="compare-code">Screen Program 코드 보기/);
  const compareBox = { querySelector: () => null };
  const originalSelector = slot.querySelector;
  slot.querySelector = name => name === '.dp-search-results' ? compareBox : originalSelector(name);
  await click({ action: 'compare-code' });
  assert.match(compareBox.innerHTML, /data-action="original-code"[\s\S]*radio-screen-top[\s\S]*radio-command/);
  assert.doesNotMatch(compareBox.innerHTML, /radio-report-top|data-add-topic/);
  await click({ action: 'original-code' });
  assert.match(compareBox.innerHTML, /radio-report-top/);
  assert.equal(lists.plan().program, 'report');
  assert.deepEqual(addedGoals(), []);
  slot.querySelector = originalSelector;
  assert.doesNotMatch(reportRadio, /<details|radio-screen-top|Layout · F6/);
  assert.match(await preview('ALV Grid'), /grid-report-start/);
  delete window.CodeWikiFoundation;
  assert.match(await preview('COLLECT'), /GS_OUTPUT[\s\S]*COLLECT gs_output INTO gt_output/);
  assert.match(await preview('라디오 버튼'), /RADIOBUTTON GROUP[\s\S]*CASE &#39;X&#39;[\s\S]*IN/);
  assert.match(await preview('SELECT-OPTIONS'), /참조 변수[\s\S]*WHERE/);
  assert.doesNotMatch(await preview('JOIN'), /Program 만들기|체크리스트 시작/);
  await click({ action: 'clear-query' });
  assert.doesNotMatch(slot.innerHTML, /class="cp-quick"/);
  await click({sample: 'Screen 100'});
  assert.match(slot.innerHTML, /dp-search-input" value="Screen 100"/);
  assert.deepEqual(addedGoals(), []);
  assert.match(slot.innerHTML, /data-add-topic="screen-report"(?![^>]*disabled)[^>]*>[\s\S]*\+ 담기/);
  await click({addTopic: 'screen-report'});
  assert.deepEqual(addedGoals(), ['screen-report']);
  assert.ok(!rows().some(row => row.key === 'gridFirst'), 'choosing Screen 0100 does not inject the ALV guide');
  await click({remove: '0'});
  await click({sample: 'GUI Status'});
  assert.match(slot.innerHTML, /data-add-topic="wiki-bc410-02-r83a9t"(?![^>]*disabled)[^>]*>[\s\S]*\+ 담기/);
  assert.doesNotMatch(slot.innerHTML, /기본 포함/);
  await click({addTopic: 'wiki-bc410-02-r83a9t'});
  assert.deepEqual(addedGoals(), ['wiki-bc410-02-r83a9t']);
  await click({remove: '0'});
  assert.doesNotMatch(slot.innerHTML, /data-filled|data-remove=|cp-basket/);
  await click({action: 'clear-query'});
  await click({action: 'browse'});
  await go('wiki-sync');
  await visit(tree.children.find(n => n.id === 'wiki-sync'));
  await click({ action: 'close-catalog' });
  await changeProgram();
  await click({ scope: 'screen' });
  assert.match(slot.innerHTML, /class="dp-wrap cp-wrap cp-landing"/);
  assert.match(await preview('Range Table'), /TOP · 선언부[\s\S]*Layout · F6[\s\S]*PAI · SELECT 직전/);
  assert.doesNotMatch(slot.innerHTML, /Domain 조회/);
  const radio = await preview('라디오 버튼');
  assert.match(radio, /TOP · 선언부[\s\S]*Get from Program[\s\S]*OK_CODE[\s\S]*CASE &#39;X&#39;/);
  assert.doesNotMatch(radio, /SE80|Module Pool 준비|SE93/);
  window.CodeWikiFoundation = { plannerCode: id => '<span>' + id + '</span>' };
  assert.match(await preview('Radio Button'), /radio-screen-top[\s\S]*Layout · F6[\s\S]*command-pai[\s\S]*radio-command/);
  assert.match(await preview('ALV Grid'), /grid-screen-start/);
  assert.match(await preview('DDTEXT'), /Report Program 코드 보기[\s\S]*domain-screen-top[\s\S]*F01 · GET_DATA[\s\S]*domain-values[\s\S]*domain-screen-loop[\s\S]*domain-catalog[\s\S]*catalog-change/);
  assert.match(slot.innerHTML, /data-add-topic="domain"/);
  delete window.CodeWikiFoundation;
  await click({ action: 'clear-query' });
  assert.match(slot.innerHTML, /data-action="change-program"/);
  assert.doesNotMatch(slot.innerHTML, /cp-brand|cpSearchNotice|<h1|data-filled|data-remove/);
  assert.doesNotMatch(slot.innerHTML, /Screen Program 만들기|cp-basket/);
  assert.match(slot.innerHTML, /data-action="start"/);
  assert.equal((slot.innerHTML.match(/<input\b/g) || []).length, 1);
  assert.deepEqual(addedGoals(), []);
  assert.equal(lists.removeGoal(0), false);
  assert.equal(lists.addGoal('radio'), false);
  const notes = () => Array.from(lists.plan().items, item => item.text);
  const directRows = () => rows().filter(row => row.stage === 16);

  // Enter collects one literal item, regardless of how many suggested actions match.
  const multi = '스크린 만들고 탭 2개 PAI로 전환하고 취소 시 확인 팝업';
  const note = '복습메모  "A&B" <img src=x>';
  assert.ok(guide.matchAll(multi).length > 1);
  assert.equal(guide.matchAll(note).length, 0);
  enterText('   ');
  assert.equal(notes().length, 0);
  enterText(multi);
  assert.deepEqual(notes(), [multi]);
  assert.match(slot.innerHTML, /cp-landing"[^>]* data-filled/, 'the first task moves the input above the list');
  assert.match(slot.innerHTML, /data-action="start">체크리스트 시작/);
  assert.match(slot.innerHTML, /dp-search-input" value=""/);
  noDetails();
  enterText(note);
  enterText('');
  assert.deepEqual(notes(), [multi, note]);
  assert.match(slot.innerHTML, /담은 할 일 2개/);
  assert.doesNotMatch(slot.innerHTML, /Screen Program 만들기|data-remove="2"/);
  assert.match(slot.innerHTML, /data-remove="0"[\s\S]*data-remove="1"/);
  assert.match(slot.innerHTML, /&quot;A&amp;B&quot; &lt;img src=x&gt;/);
  assert.doesNotMatch(slot.innerHTML, /<img/);
  noDetails();
  await click({ action: 'start' });
  oneOpen();
  await panelClick({ part: '16' });
  const direct = directRows();
  assert.equal(direct.length, 2);
  assert.equal(rows().length, 2, 'the checklist contains only the two added tasks');
  assert.ok(direct.every(row => row.stage === 16 && row.key === 'direct'));
  assert.deepEqual(Array.from(direct, row => row.text), [multi, note]);
  assert.doesNotMatch(panel.innerHTML, /<img|dp-code|data-jump=|data-show=|세부 작업 추가/);
  assert.match(panel.innerHTML, /&quot;A&amp;B&quot; &lt;img src=x&gt;/);
  tick(direct[0], true);
  assert.deepEqual(Array.from(directRows(), row => row.done), [true, false]);
  tick(direct[0], false);
  tick(direct[1], true);
  assert.deepEqual(Array.from(directRows(), row => row.done), [false, true]);
  tick(direct[1], false);
  await click({ remove: '0' });
  assert.deepEqual(notes(), [note]);
  assert.match(slot.innerHTML, /cp-landing"[^>]* data-filled/);
  await click({ remove: '0' });
  assert.deepEqual(addedGoals(), []);
  assert.match(panel.innerHTML, /cp-empty-list/);
  assert.equal(panel.onchange, null, 'the last task cannot be checked again after removal');
  assert.doesNotMatch(slot.innerHTML, /data-filled|cp-basket|Screen Program 만들기/, 'after the last extra task the field returns to the center');
  assert.match(slot.innerHTML, /data-action="start"/);
  await click({ action: 'browse' });
  assert.doesNotMatch(slot.innerHTML, /data-go="report"|data-add-topic="report-start"/);
  await visit(tree.children.find(n => n.id === 'dynpro'));
  assert.match(slot.innerHTML, /data-add-topic="screen-start"(?![^>]*disabled)[^>]*>[\s\S]*\+ 담기/);
  await click({ addTopic: 'screen-start' });
  assert.deepEqual(addedGoals(), ['screen-start']);
  assert.match(slot.innerHTML, /담은 할 일 1개[\s\S]*data-remove="0"/);
  await click({ remove: '0' });
  await click({ action: 'close-catalog' });
  assert.doesNotMatch(slot.innerHTML, /data-action="(?:programs|open-paper)"|참고 ?자료/);
  elements.get('examClose').onclick();
  await changeProgram();
  await click({ scope: 'report' });
  assert.deepEqual(addedGoals(), []);
  assert.doesNotMatch(slot.innerHTML, /Report Program 만들기|cp-basket/);
  assert.match(slot.innerHTML, /data-action="start"/);
  assert.equal(lists.plan().active, 0, 'changing an untouched default leaves one list');
  await click({ action: 'browse' });
  assert.doesNotMatch(slot.innerHTML, /data-go="dynpro"|data-add-topic="screen-start"/);
  await visit(tree.children.find(n => n.id === 'report'));
  assert.equal(goals.size, guide.topics.length);
  const items = ['screen','screen-radio'].map(id => goals.get(id));
  const ordered = orderedTasks(items);
  assert.equal(ordered.filter(t => t.key === 'ok').length,1);
  assert.equal(ordered.find(t => t.key === 'ok').uses,2);
  assert.equal(ordered[0].stage,0);
  assert.equal(ordered.at(-1).stage,15);
  const combined = orderedTasks([goals.get('screen-start'),goals.get('screen-radio')]);
  const top = combined.filter(t => t.stage === 9);
  assert.equal(top.at(-1).key,'activate');
  assert.ok(top.some(t => t.key === 'buttons'));
  const reversed = orderedTasks([goals.get('condition'),goals.get('collect'),goals.get('api')]);
  const calculation = reversed.filter(t => t.stage === 7);
  assert.equal(calculation[0].goal.topic,'api');
  assert.equal(calculation.at(-1).goal.topic,'condition');
  assert.match(slot.innerHTML, /data-add-topic="report-start"(?![^>]*disabled)[^>]*>[\s\S]*\+ 담기/);
  await click({ addTopic: 'report-start' });
  assert.deepEqual(addedGoals(), ['report-start']);
  assert.match(slot.innerHTML, /담은 할 일 1개[\s\S]*data-remove="0"/);
  assert.match(slot.innerHTML, /cp-catalog-view[\s\S]*data-add-topic="report-start" disabled/);
  await click({ addTopic: 'screen-report' });
  assert.deepEqual(addedGoals(), ['report-start', 'screen-report']);
  await go('input');
  await go('value');
  await click({ addTopic: 'parameter' });
  assert.match(slot.innerHTML, /data-go="value" aria-current="step"[\s\S]*data-add-topic="parameter-like"/);
  await click({ addTopic: 'parameter-like' });
  assert.deepEqual(addedGoals(), ['report-start', 'screen-report', 'parameter', 'parameter-like']);
  for (const remove of ['3','2','1','0']) await click({ remove });
  await click({ action: 'close-catalog' });
  await changeProgram();
  await click({ scope: 'screen' });
  assert.equal(lists.plan().active, 0, 'correcting a fresh Program choice reuses the empty list');
  assert.deepEqual(addedGoals(), []);
  await click({ sample: multi });
  assert.match(slot.innerHTML, /data-action="find"/);
  await click({ action: 'find' });
  assert.match(slot.innerHTML, /data-add-topic="screen-tabs-pai"/);
  assert.match(slot.innerHTML, /data-add-topic="screen-confirm"/);
  assert.doesNotMatch(slot.innerHTML, /data-add-topic="screen-tabs"|data-go=/);
  assert.deepEqual(addedGoals(), []);
  noDetails();
  assert.match(slot.innerHTML, /data-action="add-all"/);
  await click({ action: 'add-all' });
  assert.deepEqual(addedGoals().sort(), ['screen-confirm', 'screen-start', 'screen-tabs-pai']);
  assert.match(slot.innerHTML, /cp-landing[\s\S]*담은 할 일 3개/);
  noDetails();

  await click({ action: 'start' });
  assert.equal(elements.get('examPanel').hidden, false);
  assert.equal(panel.hidden, false);
  assert.match(panel.innerHTML, /class="cp-part [\s\S]*class="cp-step/);
  assert.doesNotMatch(panel.innerHTML, /cp-list-name|cp-progress-row|&lt;img src=x&gt;|data-action="(?:guide|steps|quick-add|edit)"/);
  assert.match(elements.get('examLists').children[0].textContent, /^<img src=x>/, 'the list title is plain option text');
  assert.equal(elements.get('examCount').textContent, '0 / ' + rows().length + ' 완료');
  assert.doesNotMatch(panel.innerHTML, /<img|dp-search-input|cp-basket|dp-panel|dp-code/);
  oneOpen();
  assert.match(panel.innerHTML, /cp-guide-where[^>]*>[^<]*(SE80|Package)/);
  assert.doesNotMatch(panel.innerHTML, /작성할 코드|<pre|SAPMZSCREEN/i);
  assert.match(panel.innerHTML, /class="dp-stage-links"[\s\S]*class="wiki-link"/);
  const first = rows()[0];
  assert.equal(first.key, 'pool');
  assert.equal(first.uses, 3);
  assert.match(panel.innerHTML, /data-action="step-done" data-task="pool"/);

  // Look ahead, but require the first outstanding preparation before marking a task done.
  const ok = rows().find(t => t.key === 'ok');
  assert.equal(ok.before, first.index);
  await panelClick({ part: ok.part });
  await panelClick({ step: String(ok.index) });
  oneOpen();
  assert.match(panel.innerHTML, /cp-guide-where[^>]*>[^<]*Element List/);
  assert.match(panel.innerHTML, /data-key="ok"[^>]*disabled/);
  assert.match(panel.innerHTML, /data-jump="0"/);
  assert.doesNotMatch(panel.innerHTML, /data-action="step-done"/);
  tick(ok, true);
  assert.ok(rows().every(row => !row.done), 'a synthetic change cannot skip preparation');
  await panelClick({ jump: String(ok.before) });
  oneOpen();
  assert.match(panel.innerHTML, /data-action="step-done" data-task="pool"/);
  // A round trip to the wiki preserves the merged step in the planner.
  window.CODEWIKI_PLANNER_STANDALONE = false;
  lists.switchWorkspace(true);
  lists.switchWorkspace(false);
  assert.ok(elements.get('examPanel').hidden);
  lists.switchWorkspace(true);
  assert.ok(!elements.get('examPanel').hidden && !panel.hidden);
  await panelClick({ action: 'step-done', task: first.key, owner: String(first.goal.index) });
  assert.ok(lists.plan().items.every(item => item.tasks.find(t => t.key === 'pool').done));
  assert.equal(rows().filter(t => t.done).length, 1, 'common work advances progress once');
  assert.equal(elements.get('examCount').textContent, '1 / ' + rows().length + ' 완료');
  assert.equal(elements.get('examProgress').value, 1);
  assert.equal(elements.has('examEdit'), false);
  const wikiSteps = panel.innerHTML;
  lists.switchWorkspace(true);
  window.CODEWIKI_PLANNER_STANDALONE = true;
  assert.equal(panel.innerHTML, wikiSteps);
  assert.equal(rows().find(t => t.key === 'ok').before, 1);
  assert.match(panel.innerHTML, /data-step="1" aria-expanded="true"/);
  oneOpen();

  const popup = rows().find(row => row.key === 'callPopup');
  await panelClick({ part: popup.part });
  await panelClick({ step: String(popup.index) });
  oneOpen();
  assert.match(panel.innerHTML, /cp-guide-where[^>]*>[^<]*(I01|PAI|EXIT)/);
  assert.match(panel.innerHTML.replace(/<[^>]+>/g, ' '), /POPUP_TO_CONFIRM|확인 팝업/);
  assert.doesNotMatch(panel.innerHTML, /class="dp-code"|<pre/);
  assert.match(panel.innerHTML, /data-part="pbo" aria-expanded="false"[\s\S]*PROCESS BEFORE OUTPUT/);
  assert.match(panel.innerHTML, /data-part="pai" aria-expanded="true"[\s\S]*PROCESS AFTER INPUT/);
  assert.doesNotMatch(panel.innerHTML.match(/<ul>[\s\S]*?<\/ul>/)[0], /PROCESS BEFORE OUTPUT/);
  await panelClick({ step: String(popup.index) }, true);
  assert.doesNotMatch(panel.innerHTML, /cp-step-detail|dp-code/);
  await panelClick({ part: popup.part }, true);
  assert.doesNotMatch(panel.innerHTML, /data-key=/);
  await panelClick({ action: 'resume' });
  oneOpen();
  assert.match(panel.innerHTML, /data-step="1" aria-expanded="true"/);
  elements.get('examClose').onclick();
  assert.equal(elements.get('examPanel').hidden, true);
  assert.match(slot.innerHTML, /cp-landing[\s\S]*dp-search-input[\s\S]*data-action="start"/);
  await click({ action: 'start' });
  assert.equal(elements.get('examPanel').hidden, false);
  assert.match(panel.innerHTML, /data-step="1" aria-expanded="true"/);
  tick(first, false);
  assert.match(panel.innerHTML, /data-step="0" aria-expanded="true"/);
  assert.ok(rows().every(row => !row.done));
  oneOpen();

  // The cursor crosses part boundaries and eventually leaves no open task.
  const allRows = rows();
  for (const row of allRows) {
    assert.ok(panel.innerHTML.includes('data-step="' + row.index + '" aria-expanded="true"'), row.key);
    assert.ok(panel.innerHTML.includes('data-action="step-done" data-task="' + row.key + '"'), row.key);
    await panelClick({ action: 'step-done', task: row.key, owner: String(row.goal.index) });
  }
  assert.ok(rows().every(row => row.done));
  assert.match(panel.innerHTML, /class="cp-finished"/);
  assert.doesNotMatch(panel.innerHTML, /cp-step-detail|data-action="step-done"|data-action="resume"/);
  await panelClick({ part: first.part });
  tick(first, false);
  assert.equal(rows().filter(row => !row.done).length, 1, 'undo retains other completed work');
  assert.match(panel.innerHTML, /data-step="0" aria-expanded="true"/);
  assert.ok(window.CodeWikiPlanner.stageMeta.length === 17 && window.CodeWikiPlanner.stageMeta.every(s => s.title && s.where && s.tcode && s.when), 'every stage declares WHAT/WHERE/WHEN metadata');

  // Returning to the picker from the input must not submit the typed query.
  elements.get('examClose').onclick();
  const savedLists = () => JSON.parse(storage.get('cw.exam.v1:planner-test'));
  const previous = savedLists();
  slot.oninput({target: {classList: {contains: c => c === 'dp-search-input'}, value: 'OK_CODE'}});
  await changeProgram();
  assert.match(slot.innerHTML, /새 목록으로 시작/);
  assert.match(slot.innerHTML, /data-scope="screen"[^>]*aria-current="true"[\s\S]*이어서 하기/);
  await click({scope: 'screen'});
  assert.match(slot.innerHTML, /cp-landing[\s\S]*dp-search-input" value="OK_CODE"/);
  assert.equal(lists.plan().program, 'screen');
  assert.equal(rows().filter(row => !row.done).length, 1);
  assert.deepEqual(savedLists(), previous, 'choosing the current Program resumes the same work');
  await changeProgram();
  await click({scope: 'report'});
  assert.equal(lists.plan().program, 'report');
  assert.deepEqual(addedGoals(), []);
  assert.match(slot.innerHTML, /cp-landing[\s\S]*dp-search-input" value=""/);
  assert.equal(lists.plan().active, 1);
  assert.deepEqual(savedLists().lists[0], previous.lists[0], 'a different Program preserves the existing work');

  // The ALV guide remains checkable, but its steps are not basket entries.
  window.CODEWIKI_PLANNER_STANDALONE = false;
  lists.switchWorkspace(false);
  assert.ok(!elements.has('examAlvToggle'), 'switching to the wiki does not create a separate ALV sidebar tab');
  const beforeGuide = savedLists();
  lists.startAlv();
  assert.ok(!elements.get('alvPanel').hidden);
  const alv = rows('alv');
  assert.deepEqual(savedLists(), beforeGuide, 'opening the guide alone must not alter the list');
  assert.ok(alv.some(row => row.key === 'gridFirst'));
  assert.equal(alv.at(-1).key, 'reportRun');
  assert.ok(!alv.some(row => ['gridLayout', 'gridVariant', 'gridSort', 'performData'].includes(row.key)));
  assert.equal(alv[0].key, 'reportPackage');
  elements.get('alvPlan').onchange({target:{matches:()=>true, dataset:{owner:String(alv[0].goal.index),key:alv[0].key},checked:true}});
  assert.ok(rows('alv')[0].done);
  assert.deepEqual(addedGoals(), []);
  assert.deepEqual(savedLists().lists[1].items, [], 'checking ALV never inserts checklist items');
  assert.equal(elements.get('alvCount').textContent, '1 / ' + alv.length + ' 완료');
  lists.switchWorkspace(true);
  window.CODEWIKI_PLANNER_STANDALONE = true;
  await click({ action: 'start' });
  assert.equal(elements.get('examHeading').textContent, '체크리스트');
  assert.equal(elements.get('examCount').textContent, '0 / 0 완료');
  assert.match(panel.innerHTML, /cp-empty-list/);
  elements.get('examClose').onclick();
  await click({ sample: 'Report Program 만들기' });
  await click({ addTopic: 'report-start' });
  assert.deepEqual(addedGoals(), ['report-start']);
  assert.ok(rows().every(row => !row.done), 'adding the same topic explicitly starts independently');
  await click({ action: 'start' });
  assert.equal(elements.get('examHeading').textContent, '체크리스트');
  assert.equal(elements.get('examCount').textContent, '0 / ' + rows().length + ' 완료');
  assert.doesNotMatch(panel.innerHTML, /INIT_ALV|data-part="initAlv"/);
  elements.get('examClose').onclick();
  lists.setUser(null);
  assert.ok(!lists.startAlv() && elements.get('alvPanel').hidden, 'signed-out users cannot reopen ALV');
  lists.setUser({id:'planner-test'});
  lists.startAlv();
  assert.deepEqual(addedGoals(), ['report-start']);
  assert.ok(rows('alv')[0].done && rows().every(row => !row.done), 'saved ALV and checklist progress survive reload separately');
  elements.get('examClose').onclick();

  // Dedicated full-page #planner route, access gating, and peer view transitions.
  function createPageHarness(initialHash = '#doc/welcome-abap') {
    let hash = initialHash;
    let preview = false;
    const peerLeaves = [];
    const titles = [];
    let clearedDocSelection = 0;
    const listeners = {};
    const makeEl = id => {
      const classes = new Set();
      const attrs = new Map();
      const el = {
        id,
        hidden: id === 'plannerPage' || id === 'openPlannerBtn',
        innerHTML: '',
        events: {},
        classList: {
          add: c => classes.add(c),
          remove: c => classes.delete(c),
          toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
          contains: c => classes.has(c)
        },
        setAttribute: (k, v) => attrs.set(k, String(v)),
        removeAttribute: k => attrs.delete(k),
        getAttribute: k => attrs.get(k) ?? null,
        addEventListener: (ev, fn) => { el.events[ev] = fn; },
        querySelectorAll: () => [],
        querySelector: () => ({ focus() {} }),
        contains: target => Boolean(target),
        getBoundingClientRect: () => ({ top: 70 }),
        scrollIntoView() {}
      };
      return el;
    };
    const nodes = {
      appLayout: makeEl('appLayout'),
      wikiSidebar: makeEl('wikiSidebar'),
      plannerPage: makeEl('plannerPage'),
      openPlannerBtn: makeEl('openPlannerBtn'),
      brandHomeLink: makeEl('brandHomeLink'),
      cpUserChip: makeEl('cpUserChip'),
      appShell: makeEl('appShell'),
      quizModeBtn: makeEl('quizModeBtn')
    };
    nodes.appLayout.querySelector = selector => selector === '.docked-sidebar' ? nodes.wikiSidebar : null;
    const plan = { title: '목록', items: [] };
    const pageWin = {
      WIKI_WIDGETS: {},
      scrollY: 0,
      scrollTo({top}) { this.scrollY = top; },
      location: {
        get hash() { return hash; },
        set hash(v) {
          const oldURL = 'https://example.invalid/index.html' + hash;
          hash = v.startsWith('#') ? v : '#' + v;
          if (pageWin.CodeWikiPlanner?.resumeDocument(hash)) return;
          listeners.hashchange?.forEach(fn => fn({oldURL}));
        }
      },
      addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
      CodeWikiAuth: {
        getCurrentUser: () => null,
        isAdminPreviewMode: () => preview
      },
      CodeWikiApp: {
        getCurrentDocId: () => 'welcome-abap',
        clearDocumentSelection: () => { clearedDocSelection++; },
        setPageTitle: t => titles.push(t)
      },
      CodeWikiBoard: { closeIfActive: () => peerLeaves.push('board') },
      CodeWikiAdminMembers: { leave: () => peerLeaves.push('admin') },
      CodeWikiStudy: { leave: () => peerLeaves.push('study') },
      CodeWikiMentoring: { leave: () => peerLeaves.push('mentoring') },
      CodeWikiFoundation: { leave: () => peerLeaves.push('foundation') },
      CodeWikiFiStudy: { leave: () => peerLeaves.push('fi') },
      CodeWikiObjectGame: { leave: () => peerLeaves.push('object-game') },
      CodeWikiKnowledgeMap: { leave: () => peerLeaves.push('map') },
      CodeWikiExamChecklist: { plan: () => plan, taskID: (t, k) => t + ':' + k,
        chooseProgram(program) { plan.program = program; return true; } }
    };
    const pageCtx = vm.createContext({
      window: pageWin, URL,
      document: {
        title: '읽던 문서',
        getElementById: id => nodes[id] || null,
        querySelector: () => null,
        activeElement: null
      },
      history: { replaceState: (_s, _t, u) => { hash = u; } }
    });
    pageWin.history = pageCtx.history;
    for (const name of ['data', 'class-notes', 'exam-reviews', 'lesson-days', 'decision-tree-data', 'decision-tree', 'selection-tree-data',
      'selection-tree', 'learning-tools', 'exam-workflows', 'planner-topics', 'alv-template', 'planner-alv', 'planner-wiki-sync', 'exam-guidance', 'planner']) {
      vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), pageCtx);
    }
    return {
      nodes,
      api: pageWin.CodeWikiPlanner,
      pageWin,
      peerLeaves,
      titles,
      getCleared: () => clearedDocSelection,
      getHash: () => hash,
      setHash: h => { pageWin.location.hash = h; },
      setPreview: v => { preview = v; }
    };
  }

  // 1. Unauthenticated / pending / non-preview admin cannot see or open #planner.
  const h = createPageHarness();
  assert.equal(h.nodes.openPlannerBtn.hidden, true);
  assert.equal(h.nodes.plannerPage.hidden, true);
  h.api.setUser({ id: 'u1', role: 'student', status: 'pending' });
  assert.equal(h.nodes.openPlannerBtn.hidden, true);
  h.setHash('#planner');
  assert.equal(h.nodes.plannerPage.hidden, true);
  assert.equal(h.nodes.appShell.classList.contains('planner-hidden'), false);
  h.api.setUser({ id: 'admin1', role: 'admin', status: 'approved' });
  assert.equal(h.nodes.openPlannerBtn.hidden, true);
  assert.equal(h.getHash(), '#doc/welcome-abap', 'disallowed user on #planner is redirected to doc hash');

  // 2. Admin preview mode unlocks #planner; approved student opens #planner and leaves peer views.
  h.setPreview(true);
  h.api.setUser({ id: 'admin1', role: 'admin', status: 'approved' });
  assert.equal(h.nodes.openPlannerBtn.hidden, false, 'admin preview unlocks 코드플래너');
  h.setPreview(false);
  h.api.setUser({ id: 'stu1', role: 'student', status: 'approved' });
  assert.equal(h.nodes.openPlannerBtn.hidden, false);
  h.api.open();
  assert.equal(h.getHash(), '#planner');
  assert.equal(h.nodes.plannerPage.hidden, false);
  assert.equal(h.nodes.appShell.classList.contains('planner-hidden'), true);
  assert.equal(h.nodes.openPlannerBtn.classList.contains('active'), true);
  assert.equal(h.nodes.openPlannerBtn.getAttribute('aria-current'), 'page');
  assert.equal(h.nodes.brandHomeLink.classList.contains('is-inactive'), true, '코드위키 brand dims while 코드플래너 is active');
  assert.match(h.nodes.plannerPage.innerHTML, /cp-program-picker[\s\S]*Report Program <small>\(Executable Program\)[\s\S]*Screen Program <small>\(Module Pool\)/);
  assert.doesNotMatch(h.nodes.plannerPage.innerHTML, /data-go="wiki-sync"|dp-search-input/);
  await clickOn(h.nodes.plannerPage, {scope: 'report'});
  assert.match(h.nodes.plannerPage.innerHTML, /cp-landing[\s\S]*Report Program[\s\S]*dp-search-input/);
  assert.doesNotMatch(h.nodes.plannerPage.innerHTML, /참고 ?자료|type="file"|cp-paper-picker/);
  assert.deepEqual(h.peerLeaves, [], 'planner must not tear down other workspaces itself');
  assert.equal(h.getCleared(), 0, 'the hidden sidebar retains its article selection');
  assert.equal(h.titles.at(-1), '코드플래너');
  assert.equal(h.nodes.quizModeBtn.classList.contains('hidden'), true);

  // 3. Leaving #planner cleanly restores shell and menu state.
  h.api.leave();
  assert.equal(h.getHash(), '#doc/welcome-abap');
  assert.equal(h.nodes.plannerPage.hidden, true);
  assert.equal(h.nodes.appShell.classList.contains('planner-hidden'), false);
  assert.equal(h.nodes.openPlannerBtn.classList.contains('active'), false);
  assert.equal(h.nodes.openPlannerBtn.getAttribute('aria-current'), null);
  assert.equal(h.nodes.brandHomeLink.classList.contains('is-inactive'), false, '코드위키 brand reactivates when leaving planner');

  // 4. Logout resets state and clears DOM; direct reload on #planner preserves hash until auth restores.
  h.api.open();
  h.api.setUser(null);
  assert.equal(h.nodes.openPlannerBtn.hidden, true);
  assert.equal(h.nodes.plannerPage.hidden, true);
  assert.equal(h.nodes.plannerPage.innerHTML, '');
  assert.equal(h.nodes.appShell.classList.contains('planner-hidden'), false);
  assert.equal(h.getHash(), '#doc/welcome-abap');

  for (const program of ['screen', 'report']) {
    const fromMap = createPageHarness('#planner/' + program);
    fromMap.api.setUser({ id: 'stu1', role: 'student', status: 'approved' });
    assert.equal(fromMap.getHash(), '#planner');
    assert.equal(fromMap.pageWin.CodeWikiExamChecklist.plan().program, program, 'a new tab retains the originating map');
  }
  const existing = createPageHarness('#planner/screen');
  existing.pageWin.CodeWikiExamChecklist.plan().program = 'report';
  existing.api.setUser({ id: 'stu1', role: 'student', status: 'approved' });
  assert.equal(existing.pageWin.CodeWikiExamChecklist.plan().program, 'report', 'opening a map link never replaces saved work');
  assert.match(existing.nodes.plannerPage.innerHTML, /cp-program-picker/);
  const reload = createPageHarness('#planner');
  assert.equal(reload.getHash(), '#planner', 'direct reload on #planner preserves hash during auth restore');
  const restoring = reload.pageWin.CodeWikiExamChecklist;
  restoring.isRestoring = () => true;
  reload.api.setUser({ id: 'stu1', role: 'student', status: 'approved' });
  assert.equal(reload.getHash(), '#planner');
  assert.equal(reload.nodes.plannerPage.hidden, false);
  assert.equal(reload.nodes.appShell.classList.contains('planner-hidden'), true);
  assert.match(reload.nodes.plannerPage.innerHTML, /이전 작업을 불러오는 중/);
  assert.equal(restoring.plan().program, undefined, 'do not save a starter before account sync finishes');
  restoring.plan().program = 'screen';
  restoring.isRestoring = () => false;
  reload.api.refreshMenu();
  assert.match(reload.nodes.plannerPage.innerHTML, /cp-program-picker[\s\S]*data-scope="screen"\s+aria-current="true"/);
  await clickOn(reload.nodes.plannerPage, {scope:'screen'});
  assert.match(reload.nodes.plannerPage.innerHTML, /Screen Program <small>\(Module Pool\)[\s\S]*dp-search-input/);

  const tabs = createPageHarness('#doc/abap-sql-guide/classic');
  let profile = { id: 'stu1', role: 'student', status: 'approved', full_name: '기존 이름' };
  tabs.pageWin.CodeWikiAuth.getCurrentUser = () => profile;
  tabs.api.setUser(profile);
  tabs.pageWin.scrollY = 517;
  tabs.api.open();
  assert.equal(tabs.nodes.cpUserChip.textContent, '기존 이름');
  assert.equal(tabs.nodes.brandHomeLink.getAttribute('href'), '#doc/abap-sql-guide/classic');
  assert.equal(tabs.nodes.appLayout.classList.contains('planner-active'), true);
  assert.equal(tabs.nodes.wikiSidebar.inert, true, 'the departing menu cannot receive focus');
  assert.equal(tabs.pageWin.scrollY, 0);
  tabs.pageWin.scrollY = 145;
  tabs.setHash(tabs.nodes.brandHomeLink.getAttribute('href'));
  assert.equal(tabs.nodes.wikiSidebar.inert, false, 'wiki navigation is available again on return');
  assert.equal(tabs.pageWin.scrollY, 517);
  assert.equal(tabs.titles.at(-1), '읽던 문서');
  assert.equal(tabs.nodes.brandHomeLink.getAttribute('aria-current'), 'page');
  // Saving a profile on the wiki replaces the auth cache without another sign-in.
  profile = { ...profile, full_name: '바뀐 이름' };
  tabs.api.open();
  assert.equal(tabs.nodes.cpUserChip.textContent, '바뀐 이름');
  assert.equal(tabs.nodes.cpUserChip.hidden, false);
  assert.equal(tabs.pageWin.scrollY, 145);
  tabs.setHash('#doc/abap-sql-guide/classic');
  tabs.pageWin.CodeWikiExamChecklist.plan = () => ({ active:0, program:'report', items:[] });
  tabs.api.changeProgram();
  assert.equal(tabs.getHash(), '#planner');
  assert.match(tabs.nodes.plannerPage.innerHTML, /cp-program-picker[\s\S]*data-scope="report"\s+aria-current="true"/);
  tabs.api.setUser(null);
  assert.equal(tabs.nodes.cpUserChip.textContent, '');
  assert.equal(tabs.nodes.cpUserChip.hidden, true);
  assert.equal(tabs.nodes.appLayout.classList.contains('planner-active'), false);
  assert.equal(tabs.nodes.wikiSidebar.inert, false, 'logout clears the planner menu lock');
  assert.equal(tabs.nodes.brandHomeLink.getAttribute('href'), '#doc/welcome-abap');

  // 5. Static HTML/CSS/JS hierarchy & wiring check: #openPlannerBtn sits beside 코드위키 in .brand-app-bar, NOT inside #primaryNavSection.
  const html = fs.readFileSync('index.html', 'utf8');
  const plannerCss = fs.readFileSync('css/planner.css', 'utf8');
  assert.match(html, /class="brand-app-bar"[\s\S]*?id="brandHomeLink"[\s\S]*?id="openPlannerBtn"[^>]*hidden/);
  const primaryNavStart = html.indexOf('id="primaryNavSection"');
  const openPlannerPos = html.indexOf('id="openPlannerBtn"');
  assert.ok(openPlannerPos > 0 && openPlannerPos < primaryNavStart, '#openPlannerBtn must be promoted beside 코드위키 brand title above sidebar menu list');
  assert.match(html, /id="plannerPage"[^>]*hidden/);
  assert.ok(html.indexOf('js/planner-wiki-sync.js') > 0 && html.indexOf('js/planner-wiki-sync.js') < html.indexOf('js/exam-guidance.js'), 'planner-wiki-sync loads before exam-guidance');
  assert.match(plannerCss, /#plannerPage\[hidden\][\s\S]*#openPlannerBtn\[hidden\][\s\S]*\.app-shell\.planner-hidden\s*\{\s*display:\s*none\s*!important/);
  assert.match(fs.readFileSync('js/auth.js', 'utf8'), /CodeWikiPlanner\?\.setUser\?\.\(user\)/);
  assert.ok(fs.readFileSync('js/planner.js', 'utf8').includes("registerPage('planner', routePage)"));

  // 6. Live Wiki update simulation: adding a new BC405 ALV procedure to WIKI_DOCS automatically creates a Planner recipe.
  const liveWin = { WIKI_WIDGETS: {}, addEventListener() {} };
  const liveCtx = vm.createContext({ window: liveWin, document: { querySelector: () => null } });
  for (const name of ['data', 'class-notes', 'exam-reviews', 'lesson-days', 'decision-tree-data', 'decision-tree',
    'selection-tree-data', 'selection-tree', 'learning-tools', 'exam-workflows', 'planner-topics']) {
    vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), liveCtx);
  }
  liveWin.WIKI_DOCS['bc405-03'].sections.push({
    tab: 'l2',
    title: 'CL_GUI_ALV_GRID와 Custom Container 생성',
    blocks: [
      {
        type: 'practice',
        title: 'SE51 Custom Container로 CL_GUI_ALV_GRID 띄우는 절차',
        steps: [
          { step: '1', action: 'SE51 Layout에 Custom Control(MY_CONTROL_AREA)을 배치한다', detail: 'Screen 0100에 컨테이너 영역을 그린다.' },
          { step: '2', action: 'PBO에서 CL_GUI_CUSTOM_CONTAINER와 CL_GUI_ALV_GRID 객체를 생성한다', detail: 'CREATE OBJECT로 최초 1회만 생성한다.' },
          { step: '3', action: 'SET_TABLE_FOR_FIRST_DISPLAY로 Internal Table을 출력한다', detail: 'I_STRUCTURE_NAME과 IT_OUTTAB을 연결한다.' }
        ]
      },
      {
        type: 'code',
        label: 'ALV Grid 생성 예시',
        code: 'CREATE OBJECT go_container EXPORTING container_name = \'MY_CONTROL_AREA\'.\nCREATE OBJECT go_alv_grid EXPORTING i_parent = go_container.'
      }
    ]
  });
  liveWin.CodeWikiExamChecklist = { plan: () => ({ title: '테스트', items: [] }), taskID: (t, k) => t + ':' + k };
  for (const name of ['planner-wiki-sync', 'exam-guidance', 'planner']) {
    vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), liveCtx);
  }
  const liveGuide = liveWin.CodeWikiExamGuidance;
  assert.equal(liveGuide.wikiSync.meta.autoCount, guide.wikiSync.meta.autoCount + 1, 'new WIKI_DOCS practice automatically increments planner auto recipes');
  const alvMatches = liveGuide.matchAll('Custom Container로 CL_GUI_ALV_GRID 띄우기');
  assert.ok(alvMatches.some(t => t.docId === 'bc405-03' && t.source === 'wiki-auto'), 'new BC405 ALV procedure is immediately searchable in natural language');
  const alvTopic = alvMatches.find(t => t.docId === 'bc405-03');
  assert.equal(alvTopic.wikiStage, 8, 'ALV recipe is automatically assigned to output stage');
  assert.equal(alvTopic.links[0].docId, 'bc405-03', 'ALV recipe deep-links back to Part 1 bc405-03');

  // 7. Standalone planner.html entry point, auth gating, and external Part 1 wiki link rewriting.
  const plannerHtml = fs.readFileSync('planner.html', 'utf8');
  assert.doesNotMatch(plannerHtml, /id="examToggle"/);
  assert.match(plannerHtml, /id="examPanel" aria-label="체크리스트"[\s\S]*?<h2 id="examHeading">체크리스트<\/h2>/);
  assert.doesNotMatch(plannerHtml, /목록 관리/);
  assert.match(html, /href="#planner"[^>]*id="openPlannerBtn"/, 'switch tabs without leaving the wiki document');
  assert.match(plannerHtml, /<title>코드플래너<\/title>/);
  assert.match(plannerHtml, /id="plannerStandaloneHost"[^>]*hidden/);
  assert.match(plannerHtml, /id="plannerAuthGate"[^>]*hidden/);
  assert.doesNotMatch(plannerHtml, /class="docked-sidebar"|js\/app\.js/, 'standalone planner.html must omit CodeWiki sidebar shell');
  assert.ok(plannerHtml.indexOf('js/planner-standalone.js') > 0 && plannerHtml.indexOf('js/planner-standalone.js') < plannerHtml.indexOf('js/exam-guidance.js'), 'planner-standalone flags standalone mode before exam-guidance');

  const saStorage = new Map();
  const saNodes = {
    plannerStandaloneHost: { hidden: true, innerHTML: '' },
    plannerAuthGate: { hidden: true, innerHTML: '', querySelector: () => null },
    cpUserChip: { hidden: true, textContent: '' },
    themeToggleBtn: { title: '', setAttribute() {}, addEventListener() {} }
  };
  let rpcReply = { data: null, error: null };
  let checklistUser = 'unset';
  let mountedStandalone = false;
  let unmountedStandalone = 0;
  const saWin = {
    supabase: { createClient: () => ({ rpc: async () => rpcReply }) },
    CodeWikiExamChecklist: { setUser: u => { checklistUser = u; } },
    CodeWikiPlanner: {
      mountStandalone: (el, user, client, getToken) => {
        mountedStandalone = el === saNodes.plannerStandaloneHost;
        assert.equal(user.id, checklistUser.id);
        assert.equal(typeof client.rpc, 'function');
        assert.equal(getToken(), saStorage.get('codewiki_supa_token_v1'));
      },
      unmountStandalone: () => { mountedStandalone = false; unmountedStandalone++; }
    },
    addEventListener() {}
  };
  const saCtx = vm.createContext({
    window: saWin,
    document: {
      readyState: 'loading',
      documentElement: { getAttribute: () => 'light', setAttribute() {} },
      getElementById: id => saNodes[id] || null,
      addEventListener() {}
    },
    localStorage: {
      getItem: k => saStorage.get(k) ?? null,
      setItem: (k, v) => saStorage.set(k, v),
      removeItem: k => saStorage.delete(k)
    },
    queueMicrotask: () => {}
  });
  for (const name of ['data', 'class-notes', 'exam-reviews', 'lesson-days', 'decision-tree-data', 'selection-tree-data',
    'learning-tools', 'exam-workflows', 'planner-topics', 'planner-wiki-sync', 'planner-standalone', 'exam-guidance']) {
    vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), saCtx);
  }
  assert.equal(saWin.CODEWIKI_PLANNER_STANDALONE, true);
  const extLink = saWin.CodeWikiExamGuidance.documentLink({ docId: 'bc410-06', tab: 'l2', term: 'Tabstrip', label: '탭 비교' });
  assert.match(extLink, /href="index\.html#doc\/bc410-06\/l2\?term=Tabstrip"[^>]*target="_blank" rel="noopener noreferrer"/, 'standalone wiki links preserve the lesson and topic in a new tab');

  await saWin.CodeWikiPlannerStandalone.syncSession();
  assert.equal(saNodes.plannerStandaloneHost.hidden, true, 'unauthenticated user is blocked on planner.html');
  assert.equal(saNodes.plannerAuthGate.hidden, false);
  assert.equal(checklistUser, null);

  const originalSupabase = saWin.supabase;
  saWin.supabase = null;
  saStorage.set('codewiki_supa_token_v1', 'tok-pending');
  await saWin.CodeWikiPlannerStandalone.syncSession();
  assert.equal(saStorage.get('codewiki_supa_token_v1'), 'tok-pending', 'unavailable SDK must not clear a session');
  assert.match(saNodes.plannerAuthGate.innerHTML, /연결 확인 필요/);
  saWin.supabase = originalSupabase;
  rpcReply = { data: { id: 'p1', role: 'student', status: 'pending', full_name: '대기학생' }, error: null };
  await saWin.CodeWikiPlannerStandalone.syncSession();
  assert.equal(saNodes.plannerStandaloneHost.hidden, true, 'pending student cannot access planner.html');
  assert.match(saNodes.plannerAuthGate.innerHTML, /승인 대기 중/);

  saStorage.set('codewiki_supa_token_v1', 'tok-ok');
  rpcReply = { data: { id: 's1', role: 'student', status: 'approved', full_name: '이은호' }, error: null };
  await saWin.CodeWikiPlannerStandalone.syncSession();
  assert.equal(saNodes.plannerStandaloneHost.hidden, false, 'approved student unlocks standalone planner.html');
  assert.equal(saNodes.plannerAuthGate.hidden, true);
  assert.equal(saNodes.cpUserChip.textContent, '이은호');
  assert.equal(checklistUser.id, 's1');
  assert.equal(mountedStandalone, true);

  saStorage.set('codewiki_supa_token_v1', 'tok-other');
  rpcReply = { data: { id: 's2', role: 'student', status: 'approved' }, error: null };
  const switching = saWin.CodeWikiPlannerStandalone.syncSession();
  assert.equal(mountedStandalone, false, 'unmount existing query before validating the next account');
  assert.equal(saNodes.plannerStandaloneHost.hidden, true);
  assert.equal(checklistUser, null);
  await switching;
  assert.equal(checklistUser.id, 's2');

  rpcReply = { data: { forced_logout: true }, error: null };
  await saWin.CodeWikiPlannerStandalone.syncSession();
  assert.equal(saStorage.has('codewiki_supa_token_v1'), false, 'forced logout clears stale session token');
  assert.equal(saNodes.plannerStandaloneHost.hidden, true);
  assert.ok(unmountedStandalone >= 1);

  // Verify planner.js loads cleanly on standalone planner.html even when window.WIKI_WIDGETS was never initialized by app.js.
  const noWidgetWin = {
    CodeWikiExamChecklist: { plan: () => ({ title: '테스트', items: [] }), taskID: (t, k) => t + ':' + k },
    addEventListener() {}
  };
  const noWidgetCtx = vm.createContext({
    window: noWidgetWin,
    document: { readyState: 'loading', getElementById: () => null, querySelector: () => null, addEventListener() {} }
  });
  for (const name of ['data', 'class-notes', 'exam-reviews', 'lesson-days', 'decision-tree-data', 'selection-tree-data',
    'learning-tools', 'exam-workflows', 'planner-topics', 'planner-wiki-sync', 'planner-standalone', 'exam-guidance', 'planner']) {
    vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), noWidgetCtx);
  }
  assert.equal(typeof noWidgetWin.CodeWikiPlanner?.mountStandalone, 'function', 'planner.js initializes cleanly without app.js/WIKI_WIDGETS');

  // Exercise the full picker with the actual per-account list store. The
  // setup guide also works for students without access to Foundation cards.
  assert.ok(html.indexOf('js/planner-setup.js') > html.indexOf('js/alv-template.js'));
  assert.ok(html.indexOf('js/planner-setup.js') < html.indexOf('js/planner.js'));
  for (const name of ['planner-basic-actions', 'planner-goals', 'planner-setup', 'planner']) {
    vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), model);
  }
  const prepHost = new Element();
  const prepClick = dataset => clickOn(prepHost, dataset);
  const prepLogin = id => {
    lists.setUser(null);
    lists.setUser({ id });
    window.CodeWikiPlanner.mountStandalone(prepHost, { id });
  };
  const firstRun = () => assert.match(prepHost.innerHTML, /data-prep="next" data-value="package"/);
  const prepNext = async value => {
    assert.ok(prepHost.innerHTML.includes('data-prep="next" data-value="' + value + '"'), value);
    await prepClick({ prep: 'next', value });
  };
  prepLogin('preparing');
  await prepClick({scope:'report'});
  firstRun();
  assert.doesNotMatch(prepHost.innerHTML, /data-road="pick"|dp-search-input|data-action="alv-guide"/);
  await prepClick({prep:'actions'});
  assert.match(prepHost.innerHTML, /어떤 기능을 추가할까요/);
  assert.equal(lists.plan().prepared.length, 0);
  await prepClick({prep:'prepare'});
  await prepNext('package');
  await prepNext('report');
  const lastReport = lists.plan();
  assert.ok(!lists.setPrepared(lastReport, 'flow', true));
  prepLogin('other-student');
  await prepClick({scope:'report'});
  firstRun();
  prepLogin('preparing');
  await prepClick({scope:'report'});
  await prepNext('save');
  assert.match(prepHost.innerHTML, /START-OF-SELECTION\./);
  await prepNext('event');
  await prepClick({prep:'go', value:'event'});
  await prepClick({prep:'undo', value:'event'});
  assert.equal(lists.plan().prepared.length, 3);
  await prepNext('event');
  await prepNext('activate');
  await prepNext('run');
  assert.match(prepHost.innerHTML, /기본 준비 <small>완료[\s\S]*어떤 기능을 추가할까요/);
  assert.equal(lists.plan().items.length, 0);
  assert.equal(lists.plan().prepared.length, 6);
  await prepClick({prep:'prepare'});
  await prepNext('package');
  assert.match(prepHost.innerHTML, /Executable Program/);
  await prepClick({action:'change-program'});
  await prepClick({scope:'screen'});
  assert.notEqual(lists.plan().active, lastReport.active);
  assert.ok(!lists.setPrepared(lastReport, 'package', false));
  firstRun();
  await prepClick({prep:'go', value:'run'});
  await prepNext('run');
  firstRun(); // a jump to the end cannot silently complete the other steps
  for (const id of ['package','pool','save','o01','i01','command','create0100','screen','ok','transaction',
    'flow','status','keys','title','clear','buttons','activate']) {
    assert.doesNotMatch(prepHost.innerHTML, /SAVE_OK|S0100|T0100|INIT_ALV|SELECT-OPTIONS/i);
    if (['command','flow','status','clear','buttons'].includes(id)) {
      assert.ok(prepHost.innerHTML.includes(window.CodeWikiLearning.escape(window.CodeWikiAlvTemplate.screen[id])));
    }
    await prepNext(id);
  }
  assert.match(prepHost.innerHTML, /기본 준비 <small>완료[\s\S]*어떤 기능을 추가할까요/);
  assert.equal(lists.plan().prepared.length, 18);
  assert.equal(lists.plan().items.length, 0);
  console.log('PASS: Program preparation, skip, undo, completion, saved progress and isolation');

  // Menu and tool changes must also reach already-open steps, even off the planner page.
  const learner = { id:'live-access', status:'approved', role:'student', tools:{foundation:true} };
  const blocked = new Set();
  window.location = { hash:'#planner' };
  window.CodeWikiAuth = { getCurrentUser: () => learner };
  window.CodeWikiTelemetry = { isMenuEnabled: (id, tab) => !blocked.has(id + '/' + tab) };
  for (const name of ['planner-templates', 'foundation']) {
    vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), model);
  }
  prepLogin(learner.id);
  await prepClick({scope:'report'});
  await prepClick({prep:'actions'});
  await prepClick({road:'pick', value:'grid-double'});
  await prepClick({road:'save'});
  assert.ok(lists.showGoal(0));
  const accessKey = 'cw.exam.v1:' + learner.id;
  const beforeLock = storage.get(accessKey);
  const snippet = /data-quick-copy="process-double-click-declarations"/;
  assert.match(panel.innerHTML, snippet);
  blocked.add('bc405-05/l1');
  window.CodeWikiPlanner.refreshMenu();
  assert.doesNotMatch(panel.innerHTML, snippet);
  blocked.clear();
  window.CodeWikiPlanner.refreshMenu();
  assert.match(panel.innerHTML, snippet);
  assert.equal(storage.get(accessKey), beforeLock);

  elements.get('examClose').onclick();
  assert.ok(lists.startAlv());
  const walkthrough = elements.get('alvPlan');
  await clickOn(walkthrough, {part:'includes'});
  const includes = /data-quick-copy="planner-alv-includes"/;
  assert.match(walkthrough.innerHTML, includes);
  prepHost.hidden = true;
  for (const granted of [false, true]) {
    learner.tools.foundation = granted;
    window.CodeWikiFoundation.setUser(learner);
    window.CodeWikiPlanner.refreshMenu();
    assert.equal(includes.test(walkthrough.innerHTML), granted);
  }
  assert.equal(storage.get(accessKey), beforeLock);
  console.log('PASS: Open checklist and ALV steps follow access changes without changing saved work');

  console.log('PASS: standalone planner.html + brand-level #planner, live wiki auto-sync (' + goals.size + ' total goals: ' + guide.wikiSync.meta.coreCount + ' core + ' + guide.wikiSync.meta.autoCount + ' wiki-auto), live BC405 update simulation, external wiki links and auth gating');
})().catch(e=>{console.error(e);process.exitCode=1;});
