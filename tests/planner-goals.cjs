const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const app = fs.readFileSync('js/app.js', 'utf8');
const renderEditorCode = vm.runInNewContext(app.slice(app.indexOf('  function renderEditorCode('),
  app.indexOf('  // 개별 블록(Block) 렌더러')) + '\nrenderEditorCode;');

const student = { id: 'student', status: 'approved', role: 'student', tools: { foundation: true } };
const blocked = new Set();
const window = {
  location: { hash: '#planner' },
  CodeWikiApp: { renderEditorCode },
  addEventListener() {},
  CodeWikiAuth: { getCurrentUser: () => student },
  CodeWikiTelemetry: { isMenuEnabled: (id, tab) => !blocked.has(id) && !blocked.has(id + '/' + tab) }
};
const context = vm.createContext({ window, document: { getElementById: () => null } });
for (const file of ['data', 'class-notes', 'alv-template', 'planner-templates', 'foundation', 'planner-quick-guide', 'planner-basic-actions', 'planner-goals']) {
  vm.runInContext(fs.readFileSync('js/' + file + '.js', 'utf8'), context, { filename: file + '.js' });
}
const goals = window.CodeWikiPlannerGoals;
const foundation = window.CodeWikiFoundation;

// Use the live lesson templates and access checks. Only the checklist and the
// document/arrow presentation helpers are stand-ins for the surrounding page.
function workspace(program) {
  const plan = { program, items: [] };
  const lists = {
    addAction(text, tasks) {
      plan.items.push({ index: plan.items.length, text, tasks });
      return true;
    },
    setGoalTask(index, key, done) {
      const task = plan.items[index].tasks.find(t => t.key === key);
      assert.ok(task, key);
      task.done = done;
      return true;
    }
  };
  const ui = goals.create({
    esc: String, icon: () => '', lists,
    guide: { documentLink: link => '<a>' + link.term + '</a>' }
  });
  const click = (action, value) => ui.progress(plan, action, value);
  const render = () => ui.render(plan);
  return { plan, ui, click, render };
}

const displays = (html, id) => html.includes('data-road="pick" data-value="' + id + '"');
const checked = (html, i) => new RegExp('data-road="check" data-value="' + i + '"[^>]* checked').test(html);
{
  const { plan, click, render } = workspace('screen');
  plan.prepared = ['command', 'flow', 'keys', 'title', 'ok', 'clear', 'buttons'];
  click('pick', 'screen-tcode');
  assert.ok(!checked(render(), 0));
  plan.prepared.push('transaction');
  assert.ok(checked(render(), 0) && checked(render(), 1) && !checked(render(), 2), 'Setup already covers the T-Code');
  click('pick', 'screen-new');
  assert.doesNotMatch(render(), / checked/, 'Screen 0100 setup must not complete another Screen');
  click('pick', 'screen-buttons');
  for (const i of [0,1,3,4]) assert.ok(checked(render(), i));
  click('pick', 'grid-setup');
  const steps = goals.resolve(goals.choices('screen').find(a => a.id === 'grid-setup'), 'screen').steps;
  const ticked = id => checked(render(), steps.findIndex(s => s.snippet === id));
  assert.ok(ticked('process-buttons') && ticked('process-clear'));
  assert.ok(!ticked('process-status') && !ticked('process-flow'), 'SCH and INIT_ALV are additional work');
  click('save');
  click('check', String(steps.findIndex(s => s.snippet === 'process-buttons')));
  assert.ok(!ticked('process-buttons'), 'explicit task changes take priority over setup suggestions');
}
const shared = ['detail-select', 'detail-double', 'detail-hotspot',
  ...['setup', 'data', 'range', 'entries', 'layout', 'sort', 'columns', 'column', 'merge',
    'exclude', 'toolbar', 'list', 'button', 'context', 'hotspot', 'double'].map(id => 'grid-' + id)];

{
  const key = id => 'extra-fa-grid-setup--' + id;
  const item = { direct: true, done: true, extra: [
    { key: key(0), text: 'Main' },
    { key: key(1), text: 'Main Program · Include 아래 · 검색조건과 Event Block 작성하기' },
    { key: key(2), text: '내 TOP 메모' }
  ] };
  goals.splitReportSelection(item);
  assert.deepEqual(item.extra.map(t => t.key), [0, 2, 10, 1].map(key));
  assert.equal(item.extra[1].text, '내 TOP 메모');
  assert.match(item.extra[2].text, /^S01 Include/);
  assert.equal(item.done, false);
  assert.deepEqual(item.completed.other, [0, 1, 2].map(key));
  item.extra.splice(2, 1);
  goals.splitReportSelection(item);
  assert.equal(item.extra.length, 3, 'A manually removed S01 must not be restored');
}

const order = {};
for (const scope of ['report', 'screen']) {
  const { ui, render, click } = workspace(scope);
  const menu = render();
  const entries = goals.choices(scope);
  const ids = new Set(entries.map(a => a.id));
  assert.equal(ids.size, entries.length, 'No two actions may save the same key');
  assert.doesNotMatch(menu, /type="(?:search|text)"|dp-search-input/);
  assert.doesNotMatch(menu, /항공|예약|고객|노선|SPFLI|SCARR|SFLIGHT|SBOOK|SCUSTOM|CARRID|CONNID|FLDATE/);
  for (const id of shared) assert.ok(displays(menu, id), scope + ' ' + id);
  for (const basic of window.CodeWikiPlannerBasicActions) {
    assert.equal(displays(menu, basic.id), basic.scope === scope, scope + ' ' + basic.id);
  }

  // An action can be registered but unreachable when its group is omitted,
  // its keyword changes, or a Foundation snippet is renamed.
  for (const action of entries) {
    assert.ok(displays(menu, action.id), action.id);
    const goal = goals.resolve(action, scope);
    assert.ok(goal.steps.some(s => s.snippet) || action.id === scope + '-tcode', action.id + ' has no code');
    const keys = new Set();
    for (const step of goal.steps) {
      assert.ok(step.where && (step.instruction || step.label), action.id);
      assert.match(step.task, /^extra-fa-[\w-]+--\d+$/);
      assert.ok(!keys.has(step.task), step.task);
      keys.add(step.task);
      if (step.snippet) {
        const html = foundation.plannerCode(step.snippet);
        assert.ok(html, step.snippet);
        for (const line of html.split('\n')) {
          const body = line.replace(/<span class="foundation-example">[^<]*<\/span>/g, '');
          if (body.includes('<mark>')) assert.match(line, /class="foundation-example"/, step.snippet);
          assert.doesNotMatch(body, /SPFLI|SCARR|SFLIGHT|SBOOK|SCUSTOM|CARRID|CONNID|FLDATE|CARRNAME|GV_CNUM|CUSTTYPE|항공사|예약|고객/i, step.snippet);
        }
        assert.ok(ui.savedBody(step.task, scope).includes('data-quick-copy="' + step.snippet + '"'), step.task);
      }
    }
  }

  click('group', '검색조건');
  assert.ok(displays(render(), scope + '-range'));
  assert.ok(!displays(render(), 'grid-setup'));
  click('pick', scope + '-range');
  assert.match(render().replace(/<[^>]+>/g, ''), scope === 'report' ? /PARAMETERS:[\s\S]*START-OF-SELECTION/ : /DATA:[\s\S]*Layout · F6[\s\S]*I01 · PAI/);
  click('back');
  assert.ok(!displays(render(), 'grid-setup'), 'Back preserves the selected category');
  click('group', '');
  click('pick', 'grid-setup');
  assert.equal(render().includes('data-action="alv-guide"'), scope === 'report');
  assert.equal(render().includes('process-main'), scope === 'report');
  assert.equal(render().includes('조회 버튼을 누르면'), scope === 'screen');
  const stepsFor = id => goals.resolve(entries.find(a => a.id === id), scope).steps;
  const setup = stepsFor('grid-setup');
  assert.doesNotMatch(JSON.stringify(setup), /(?:\b|_)E01\b/i);
  const setupRefs = setup.map(s => s.snippet);
  for (const id of ['process-top', 'process-status', 'process-clear', 'process-buttons', 'process-flow', 'process-init']) {
    assert.ok(setupRefs.includes(id), id);
  }
  if (scope === 'report') {
    assert.deepEqual(Array.from(setupRefs.slice(0, 4)), ['process-main', 'process-top', 'process-s01', 'process-events']);
    assert.deepEqual(Array.from(setup, s => s.task.split('--').at(-1)), ['0','2','10','1','3','4','5','6','7','8','9']);
    assert.ok(setupRefs.includes('process-select'));
    assert.match(render(), /Selection Screen[\s\S]*Class/);
    assert.equal(foundation.plannerCode('planner-alv-includes'), foundation.plannerCode('process-main'));
    assert.equal(foundation.plannerCode('planner-alv-s01'), foundation.plannerCode('process-s01'));
    assert.match(foundation.plannerCode('process-s01'), /SELECT-OPTIONS[\s\S]*SO_FIELD_1[\s\S]*NO-EXTENSION/);
    assert.doesNotMatch(foundation.plannerCode('process-events'), /SELECT-OPTIONS/);
    assert.equal(foundation.plannerCode('planner-alv-events'), foundation.plannerCode('process-events'));
    assert.match(foundation.plannerCode('process-events'), /START-OF-SELECTION[\s\S]*get_data[\s\S]*SCREEN/);
    assert.match(ui.savedLabel(setup[0].task, scope, 'Main Program · REPORT 아래 · Include 5개 추가하기'), /Include 4개/);
    assert.match(ui.savedLabel(setup[3].task, scope, 'E01 · Event Block · 조회 후 Screen 0100 열기'), /^Main Program/);
    assert.equal(ui.savedLabel(setup[3].task, scope, '내 E01 작업'), '내 E01 작업');
    assert.match(stepsFor('grid-range')[1].where, /^Main Program/);
  } else {
    assert.ok(!setupRefs.includes('process-events') && !setupRefs.includes('process-select') && !setupRefs.includes('process-s01'));
    assert.ok(setupRefs.includes('grid-screen-select'));
    assert.doesNotMatch(foundation.plannerCode('grid-screen-select'), /WHERE|SO_FIELD/);
    assert.equal(stepsFor('grid-data')[1].snippet, 'grid-screen-display');
    assert.doesNotMatch(foundation.plannerCode('grid-screen-display'), /WHERE|SO_FIELD/);
    assert.equal(stepsFor('screen-setup')[0].snippet, 'ok-code-top');
    assert.ok(stepsFor('screen-status').some(s => s.snippet === 'process-status'));
    const buttons = stepsFor('screen-buttons').map(s => s.snippet).filter(Boolean);
    assert.deepEqual(Array.from(buttons), ['ok-code-top', 'process-clear', 'process-buttons']);
    assert.match(foundation.plannerCode('process-buttons'), /BACK[\s\S]*CANCEL[\s\S]*EXIT/);  }

  // A Module Pool cannot run with F8.
  for (const action of entries) for (const variant of ['row', 'carrier']) {
    const wheres = goals.resolve(action, scope, variant).steps.map(s => s.where);
    if (scope === 'screen') assert.ok(!wheres.some(w => w.includes('F8')), action.id);
    else assert.ok(!wheres.some(w => w.startsWith('T-Code 실행')), action.id);
  }
  // Every outcome that both Programs support must stay available in both.
  // Each entry is [report, screen]; the implementations may differ.
  for (const pair of [['default','default'], ['year','year'], ['fixed-range','fixed-range'], ['required','required'],
    ['cursor','cursor'], ['read-only','read-only'], ['check','check'], ['hide','hide'], ['hide-group','hide-group'],
    ['single','select'], ['select','conditions'], ['setup','setup'], ['status','status'], ['tcode','tcode'], ['layout','layout'], ['new','new'], ['buttons','buttons'],
    ['exit','exit'], ['confirm','confirm'], ['dialog','dialog'], ['delete','delete'], ['tabs','tabstrip'], ['f4','f4'],
    ['carrier','carrier'], ['range','range'], ['radio','radio'], ['entries','entries'], ['distinct','distinct'],
    ['collect','collect'], ['domain','domain'], ['tables','tables'], ['output','output']]) {
    const side = scope === 'report' ? 0 : 1;
    const id = scope + '-' + pair[side];
    assert.ok(ids.has(id), id);
    const [mine, other] = [pair[0], pair[1]].map((name, i) =>
      window.CodeWikiPlannerBasicActions.find(a => a.id === ['report-', 'screen-'][i] + name));
    assert.equal(mine.group, other.group, id + ' group');
    if (pair[0] !== 'tabs') assert.equal(mine.title, other.title, id + ' title');
    // Switching Program from a direct search finds the same outcome.
    if (entries.find(a => a.id === id).steps) {
      assert.ok(window.CodeWikiPlannerQuickGuide.compare(id, scope, pair[side]), id + ' has no counterpart');
    }
  }
  // Only these exist in one Program. Everything else lines up in the same order.
  const onlyHere = entries.filter(a => a.scope && !['options', 'salv'].includes(a.id.slice(7)));
  order[scope] = onlyHere.map(a => a.group + '/' + ({ single: 'select', select: 'conditions', tabs: 'tabstrip' }[
    scope === 'report' && a.id.slice(7)] || a.id.slice(7)));
  // Same popup and DELETE, different key transfer and entry point.
  const removeId = scope + '-delete';
  assert.deepEqual(Array.from(stepsFor(removeId).map(s => s.snippet).filter(Boolean)), scope === 'report' ?
    ['report-delete-confirm-declarations', 'report-delete-start', 'report-delete-confirm'] :
    ['screen-delete-confirm-declarations', 'ok-code-top', 'screen-delete-command', 'screen-delete-confirm']);
  assert.equal(foundation.plannerCode('report-delete-confirm'), foundation.plannerCode('screen-delete-confirm'));
  assert.match(foundation.plannerCode(removeId + '-confirm'), /ZTCONNECT_F##/);
  const quick = window.CodeWikiPlannerQuickGuide;
  for (const query of ['삭제 확인 팝업', '삭제 전에 확인', 'POPUP_TO_CONFIRM DELETE']) {
    assert.equal(quick.lookup(query, scope)?.id, removeId, query);
  }
  assert.equal(quick.compare(removeId, scope, '삭제 확인 팝업')?.id, scope === 'report' ? 'screen-delete' : 'report-delete');
  assert.notEqual(quick.lookup('삭제 결과 확인', scope)?.id, removeId);
  for (const name of ['cursor', 'read-only', 'check', 'hide', 'hide-group', 'required', 'default', 'confirm', 'setup', 'output']) {
    assert.equal(quick.compare(scope + '-' + name, scope, name)?.id, (scope === 'report' ? 'screen-' : 'report-') + name, name);
  }
  assert.equal(quick.lookup('LOAD-OF-PROGRAM', 'screen')?.id, 'screen-default');
  assert.match(foundation.plannerCode('screen-check-input'), /BACK[\s\S]*CANCEL[\s\S]*EXIT[\s\S]*RETURN[\s\S]*SELECT/i);
  for (const query of ['SE93', 'T-Code', 'tcode', 'Transaction Code']) assert.equal(quick.lookup(query, scope)?.id, scope + '-tcode', query);
  // The wiki's routine for one more Screen, in its order. Only the entry point differs.
  const added = stepsFor(scope + '-new').slice(scope === 'report' ? 1 : 0);
  assert.deepEqual(Array.from(added, s => s.snippet || ''), ['', '', '', 'screen-layout-top', '', '',
    'new-screen-flow', 'new-screen-status', 'process-buttons', 'new-screen-call', '']);
  assert.match(added.at(-1).instruction, scope === 'screen' ? /T-Code/ : /F8/);
  const layoutTop = stepsFor(scope + '-layout').find(s => s.snippet === 'screen-layout-top');
  assert.notEqual(layoutTop.shared, added[3].shared, 'Each Screen keeps its own layout checks');
  const routine = window.WIKI_DOCS['screen-program-structure'].sections.filter(s => s.tab === 'build').map(s => s.title);
  for (const s of [added[0], stepsFor(scope + '-layout').find(s => s.ref)]) assert.ok(routine.includes(s.ref.term), s.ref.term);
  const start = stepsFor(scope + '-tcode');
  if (scope === 'screen') assert.ok(routine.includes(start[1].ref.term));
  assert.match(start[1].instruction, scope === 'screen' ? /dialog transaction[\s\S]*0100/ : /report transaction[\s\S]*1000/);
  assert.ok(ui.savedBody(start[1].task, scope).includes('<a>'), 'SE93 step links to its lesson');
  assert.equal(quick.compare('report-single', 'report', '')?.id, 'screen-get-data');
  assert.equal(quick.compare('screen-get-data', 'screen', '')?.id, 'report-single');
  assert.equal(quick.compare('select', 'report', 'SELECT')?.id, 'screen-conditions');
  assert.equal(quick.compare('screen-conditions', 'screen', '')?.id, 'select');
  assert.equal(quick.compare('screen-popup-confirm', 'screen', '')?.id, 'report-confirm');
  assert.equal(quick.lookup('POPUP_TO_CONFIRM', 'report')?.id, 'report-confirm');
  // A step borrowed from the other Program keeps that lesson's lock.
  for (const [lock, id] of [['unit-07', 'screen-year'], ['bc410-04', 'report-confirm']]) {
    const available = () => goals.choices(id.split('-')[0]).some(a => a.id === id);
    assert.ok(available(), id);
    blocked.add(lock);
    assert.ok(!available(), lock);
    blocked.clear();
  }
  if (scope === 'screen') assert.equal(quick.lookup('POPUP_TO_CONFIRM', scope)?.id, 'screen-popup-confirm');
  for (const lock of ['bc414-01/l1', 'bc410-04']) {
    blocked.add(lock);
    assert.ok(!goals.choices(scope).some(a => a.id === removeId), lock);
    assert.equal(quick.lookup('삭제 확인 팝업', scope), null, lock);
    blocked.clear();
  }
  for (const [snippet, target] of Object.entries({
    'process-layout': 'grid-layout', 'process-fieldcatalog': 'grid-columns',
    'process-top': 'grid-setup', 'process-select': 'grid-data',
    'process-range': 'grid-range', 'process-booking-fields': 'grid-column'
  })) {
    const link = goals.fromSnippet(snippet, scope);
    assert.equal(link?.id, target, snippet);
    ui.choose(link.id, link.index);
    const source = scope === 'screen' && snippet === 'process-select' ? 'grid-screen-display' : snippet;
    assert.ok(render().includes('data-quick-copy="' + source + '"'), snippet);
  }
  assert.equal(goals.fromSnippet('process-selected-rows', scope)?.id, 'detail-select');
  assert.ok(!goals.fromSnippet('unknown-snippet', scope));
}

{
  const byGroup = list => Array.from(list, (id, i) => ({ id, i, group: id.split('/')[0] }))
    .sort((a, b) => a.group.localeCompare(b.group) || a.i - b.i).map(a => a.id);
  assert.deepEqual(byGroup(order.report), byGroup(order.screen), 'Same categories and order in both Programs');
}

{
  const { click, render, plan, ui } = workspace('screen');
  click('pick', 'detail-select');
  assert.match(render(), /process-selected-rows-declarations/);
  click('next', '0');
  assert.ok(checked(render(), 0));
  assert.match(render(), /data-road="toggle" data-value="1" aria-expanded="true"/);
  click('check', '2');
  click('source', 'carrier');
  assert.match(render(), /detail-top-carrier[\s\S]*<mark>&lt;GV_TEXT&gt;<\/mark>[\s\S]*foundation-example[^<]*gv_carrname/i);
  assert.ok(!checked(render(), 0), 'SCARR needs a different declaration');
  assert.ok(checked(render(), 2), 'Same DETAIL button for both data sources');
  click('save');
  assert.equal(plan.items.length, 1);
  const saved = plan.items[0];
  assert.ok(saved.tasks.every(s => s.key.startsWith('extra-fa-detail-select-carrier--')));
  assert.ok(saved.tasks[2].done);
  assert.match(render(), /data-show="0"/);
  click('save');
  assert.equal(plan.items.length, 1);
  click('check', '0');
  assert.ok(saved.tasks[0].done, 'After saving, changes update the checklist');
  saved.tasks[0].done = false;
  assert.ok(!checked(render(), 0), 'Changes in the checklist update the action');
  click('source', 'row');
  assert.ok(checked(render(), 0), 'Unsaved row checks are preserved across source switches');
  assert.match(render(), /data-road="save"/);
  ui.reset();
  click('pick', 'detail-select');
  assert.ok(!checked(render(), 0));
  assert.ok(checked(render(), 2), 'Saved shared checks survive a fresh action view');
  click('source', 'carrier');
  const removed = saved.tasks.splice(1, 1)[0];
  click('check', '1');
  assert.ok(!saved.tasks.includes(removed));
  assert.match(render(), /data-road="check" data-value="1"[^>]*disabled/);
}

{
  const { render, click, ui, plan } = workspace('report');
  click('pick', 'grid-double');
  click('save');
  const key = plan.items[0].tasks[0].key;
  assert.match(ui.savedBody(key, 'report'), /process-double-click-declarations/);
  blocked.add('bc405-05/l1');
  assert.ok(!displays(render(), 'grid-double'));
  assert.ok(!displays(render(), 'detail-hotspot'));
  assert.ok(displays(render(), 'detail-select'));
  assert.equal(ui.savedBody(key, 'report'), '');
  assert.ok(!goals.fromSnippet('process-double-click', 'report'));
  blocked.clear();
  ui.reset();
  blocked.add('page:alv');
  assert.ok(!displays(render(), 'grid-setup'));
  assert.ok(displays(render(), 'report-salv'));
  blocked.clear();
  for (const revoke of [
    () => blocked.add('page:foundation'),
    () => { student.tools.foundation = false; },
    () => { student.id = 'another'; }
  ]) {
    click('pick', 'grid-double');
    assert.match(render(), /process-double-click-declarations/);
    revoke();
    assert.equal(render(), '');
    assert.equal(ui.savedBody(key, 'report'), '');
    assert.ok(!goals.fromSnippet('process-layout', 'report'));
    assert.ok(!goals.fromSnippet('process-selected-rows', 'report'));
    blocked.clear();
    student.tools.foundation = true;
    student.id = 'student';
  }
}

// A direct query or component shortcut should not restore a locked action.
// Existing saved work is retained, and unlocks without a page reload.
for (const scope of ['report', 'screen']) {
  const quick = window.CodeWikiPlannerQuickGuide;
  const { click, ui, plan } = workspace(scope);
  click('pick', 'grid-list');
  click('save');
  const savedKey = plan.items[0].tasks[0].key;
  for (const [lock, queries, hidden] of [
    ['bc405-05/l1', ['DOUBLE_CLICK', 'HOTSPOT_CLICK'], ['grid-double', 'grid-hotspot']],
    ['bc405-05/l2', ['List Button'], ['grid-list']],
    ['bc405-04/l2', ['SET_SORT', 'SET_LAYOUT', 'gs_layout-no_headers'], ['grid-sort', 'grid-layout', 'grid-data']],
    ['bc405-04/l4', ['Field Catalog', 'ls_fcat-just', 'HOTSPOT_CLICK', 'List Button'],
      ['grid-columns', 'grid-column', 'grid-hotspot', 'detail-hotspot', 'grid-list']],
    ['bc405-05', ['DOUBLE_CLICK', 'List Button'], ['grid-double', 'grid-list']],
    ['page:alv', ['ALV Grid', 'INIT_ALV'], ['grid-setup']],
    ['page:foundation', ['List Button', 'SET_SORT', 'ALV Grid'], ['grid-list', 'grid-sort', 'grid-setup']]
  ]) {
    const before = goals.choices(scope);
    for (const query of queries) assert.ok(quick.lookup(query, scope), query);
    blocked.add(lock);
    for (const query of queries) assert.equal(quick.lookup(query, scope), null, lock + ' · ' + query);
    const visible = goals.choices(scope).map(a => a.id);
    for (const id of hidden) {
      assert.ok(before.some(a => a.id === id), id);
      assert.ok(!visible.includes(id), lock + ' · ' + id);
    }
    if (hidden.includes('grid-list')) assert.equal(ui.savedBody(savedKey, scope), '');
    if (lock === 'page:alv') {
      assert.ok(quick.lookup('SET_SORT', scope));
      assert.ok(quick.lookup('ALV', 'report'), 'SALV remains separate');
      assert.equal(quick.compare('salv', 'report', 'ALV'), null);
    }
    blocked.clear();
    assert.match(ui.savedBody(savedKey, scope), /process-list-button-declarations/);
    for (const query of queries) assert.ok(quick.lookup(query, scope), query);
  }
}

const copied = [];
window.CodeWikiLearning = { copyText: async text => { copied.push(text); return true; } };
(async () => {
  for (const id of ['detail-form-select-carrier', 'radio-condition', 'process-init', 'screen-delete-confirm',
    'report-delete-confirm-declarations', 'report-delete-start']) {
    assert.ok(await foundation.copyPlannerCode(id));
  }
  assert.match(copied[0], /FROM <LOOKUP_TABLE>[\s\S]*WHERE <LOOKUP_KEY> = <SCREEN_STRUCTURE>-<LOOKUP_KEY>/);
  assert.doesNotMatch(copied[0], /SPFLI|SCARR|CARRID|CARRNAME|"예|<mark>/i);
  assert.match(copied[1], /CASE 'X'\./i);
  assert.match(copied[2], /^\* +PERFORM set_layout\./mi);
  // Only the first button deletes, and only the row in the TABLES work area.
  assert.match(copied[3], /'Yes'\(001\)[\s\S]*answer\s+= lv_answer[\s\S]*IF lv_answer = '1'\.\n    DELETE <DB_TABLE>\.\n    IF sy-subrc = 0\./);
  assert.match(copied[3], /^\* Implement suitable error handling here$/m);
  assert.doesNotMatch(copied[3], /DELETE FROM|ZTCONNECT|<mark>/i);
  assert.match(copied[4], /^TABLES <DB_TABLE>\.\nPARAMETERS: <PA_FIELD_1> TYPE <DB_TABLE>-<FIELD_1>,/);
  assert.match(copied[5], /CLEAR <DB_TABLE>\.\n  <DB_TABLE>-<FIELD_1> = <PA_FIELD_1>\.\n[\s\S]*PERFORM delete_data\./);
  assert.match(foundation.plannerCode('gs_layout-grid_title'), /foundation-example[^<]*Booking Lists/);
  console.log('Planner action catalog, previews, template copies, shared checks, links and access checks passed.');
})().catch(err => { console.error(err); process.exitCode = 1; });
