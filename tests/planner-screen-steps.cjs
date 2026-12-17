// Every built-in Screen task must be usable without consulting the full recipe.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const window = {};
const ctx = vm.createContext({ window, document: {} });
for (const name of ['data', 'class-notes', 'decision-tree-data', 'selection-tree-data', 'learning-tools', 'exam-workflows', 'planner-topics', 'exam-guidance']) {
  vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), ctx, { filename: name });
}
const guide = window.CodeWikiExamGuidance;
const { screenStep, screenTaskID, screenHint } = window.CodeWikiExamWorkflows;
const topics = new Map(guide.topics.map(t => [t.id, t]));
const detail = (topic, key) => screenStep(topics.get(topic), { key });
let count = 0;
for (const topic of topics.values()) {
  if (!/^screen(?:-|$)/.test(topic.id)) continue;
  for (const task of guide.work({}, topic).tasks) {
    const label = topic.id + '.' + task.key;
    const step = screenStep(topic, task);
    assert.ok(step?.where && step.instruction, label);
    assert.notEqual(step.instruction, task.text, label);
    assert.doesNotMatch(JSON.stringify(step), /undefined|\[object Object\]/, label);
    assert.doesNotMatch(JSON.stringify([task.text, step]), /##|ZSCREEN/i, label);
    assert.doesNotMatch([task.text, step.where, step.instruction, step.check].join(' '), /\bSE(?:41|51|93)\b/, label);
    if (/Layout|Element List|Attributes|^SAP GUI|Transactions|Function Keys/.test(step.where)) {
      assert.ok(!step.code, 'GUI action must not expose unrelated code: ' + label);
    }
    if (step.code) {
      assert.notEqual(step.code, topic.code, label);
      assert.doesNotMatch(step.code, /PROCESS (?:BEFORE OUTPUT|AFTER INPUT)|ENDMODULE\./, label);
      if (/Flow Logic/.test(step.where)) {
        assert.doesNotMatch(step.code, /SELECT |DATA |CLEAR |CALL FUNCTION/, label);
        const moduleName = /\bMODULE (\w+)/.exec(step.code)?.[1];
        if (moduleName) {
          assert.ok(step.instruction.includes(moduleName.toUpperCase()), label);
          assert.match(step.instruction, /더블클릭/, label);
          assert.ok(step.instruction.includes(/PROCESS BEFORE OUTPUT/.test(step.where) ? 'O01 Include' : 'I01 Include'), label);
        }
      }
    }
    count++;
  }
}
assert.equal(detail('report-start', 'pool'), null);
assert.equal(detail('screen', 'extra-1'), null);
assert.equal(screenStep(topics.get('screen-start'), { key: 'command' }, 16), null);
assert.equal(screenStep({ id: 'screen-auto', source: 'wiki-auto' }, { key: 'pool' }), null);
const report = topics.get('report-start');
assert.doesNotMatch(JSON.stringify([report.note, report.code, report.groups]), /##|ZABAP_F/i);
assert.match(report.note, /생성된 REPORT 문은 그대로/);
assert.match(report.code, /^START-OF-SELECTION\.\s+WRITE /);
assert.match(detail('screen-radio', 'pool').instruction, /과제에서 지정한 이름.*Create with TOP Include/);
for (const role of ['O01', 'I01', 'F01']) {
  const include = detail('screen-start', role === 'F01' ? 'formInclude' : role.toLowerCase());
  assert.equal(include.code, 'INCLUDE <' + role + ' Include 이름>.');
  assert.match(include.instruction, new RegExp(role + ' Include.*더블클릭'));
  assert.match(include.instruction, /전체를.*실제 이름으로 바꿔/);
}
assert.match(detail('screen-start', 'create0100').instruction, /Program 우클릭 → Create → Screen/);
assert.match(detail('screen-start', 'create0100').check, /Short Description/);
assert.match(detail('screen-start', 'screen').instruction, /Next Screen.*0100/);
assert.match(detail('screen-start', 'activate').instruction, /Ctrl\+F3.*Activate/);
assert.match(detail('screen-start', 'activate').check, /TABLES sdyn_conn\./);
assert.match(detail('screen-start', 'ok').check, /Layout.*I01.*SELECT/);
assert.match(detail('screen-start', 'transaction').instruction, /Program 우클릭 → Create → Transaction/);
assert.match(detail('screen-start', 'transaction').instruction, /사용할 T-Code.*Start object.*1번 Dialog Transaction/);
assert.match(detail('screen-start', 'transaction').check, /현재 Main Program 이름.*0100/);
assert.equal(detail('screen-start', 'status').code, "SET PF-STATUS 'S0100'.");
assert.match(detail('screen-start', 'status').instruction, /S0100.*더블클릭.*GUI Status/);
assert.match(detail('screen-start', 'status').check, /Function Keys.*Back\(F3\).*BACK.*Normal/);
assert.equal(detail('screen-start', 'titlebar').code, "SET TITLEBAR 'T0100'.");
assert.match(detail('screen-start', 'titlebar').instruction, /T0100.*더블클릭.*GUI Title/);
assert.match(detail('screen-start', 'titlebar').check, /All Titles.*Activate/);
assert.match(detail('screen-start', 'active').check, /TOP.*O01.*I01.*0100.*GUI Status.*GUI Title/);
assert.match(detail('screen-start', 'launch').instruction, /\/n.*저장한 T-Code.*Back\(F3\)/);

// The two build procedures share a tab. Verify their actual destinations,
// including the per-Screen routine, not just the document's existence.
const start = topics.get('screen-start');
const { CodeWikiLearning: learning, WIKI_DOCS: docs } = window;
const index = learning.indexDocuments([docs['screen-program-structure'], docs['bc410-02']]);
const destinations = new Map();
for (const group of start.groups) {
  const [docId, tab, term] = group.doc;
  assert.ok(start.links.some(link => link.docId === docId && link.tab === tab && link.term === term));
  const point = learning.resolveLinkTarget(index, docId, term, { tabId: tab });
  assert.equal(point?.tabId, tab, group.title);
  const section = docs[docId].sections[Number(point.sectionId.slice(4)) - 1];
  for (const key of Object.keys(group.checks)) destinations.set(key, section);
}
assert.equal(destinations.get('pool').blocks[0].steps.length, 10);
assert.equal(destinations.get('ok').blocks[0].steps.length, 8);
assert.match(destinations.get('before').title, /PBO.*PAI/);
assert.match(destinations.get('status').title, /GUI Title.*GUI Status/);
function sequence(id, keys) {
  const tasks = Array.from(guide.work({}, topics.get(id)).tasks, t => t.key);
  assert.deepEqual(tasks.filter(k => keys.includes(k)), keys, id);
}
sequence('screen-start', ['before', 'after', 'status', 'titlebar']);
sequence('screen-back', ['before', 'exitLink', 'status', 'exitType', 'exitCode']);
sequence('screen-confirm', ['before', 'confirmExitFlow', 'status', 'cancelTypeE', 'callPopup']);
sequence('screen-dialog', ['modalBtn', 'after', 'callModal', 'modalCreate', 'closeModal']);
assert.match(detail('screen-dialog', 'callModal').code, /CALL SCREEN 110/);
assert.match(detail('screen-dialog', 'modalCreate').instruction, /110.*더블클릭.*Modal dialog box/);
assert.match(detail('screen-dialog', 'closeModal').instruction, /MODULE user_command_0110.*더블클릭.*I01/);
assert.equal(detail('screen-radio', 'command').code, 'DATA ok_code TYPE sy-ucomm.');
assert.match(detail('screen-radio', 'command').where, /현재 Program의 TOP Include/);
assert.match(detail('screen-radio', 'fields').instruction, /Get from Program/);
assert.match(detail('screen-radio', 'after').where, /Screen 0100.*Flow Logic.*PROCESS AFTER INPUT/);
assert.equal(detail('screen-radio', 'after').code, 'MODULE user_command_0100.');
assert.match(detail('screen-radio', 'initial').where, /현재 Program의 O01 Include.*STATUS_0100/);
assert.match(detail('screen-radio', 'initial').code, /IF gv_first IS INITIAL/);
assert.match(detail('screen-radio', 'previous').where, /WHEN 'AIR'/);
assert.match(detail('screen-fields', 'previous').code, /WHEN 'FIND'.\s+CLEAR gv_name/);
assert.match(detail('screen-radio', 'lh').where, /현재 Program의 I01 Include.*USER_COMMAND_0100.*WHEN gv_lh/);
assert.doesNotMatch(detail('screen-radio', 'lh').code, /'AA'/);
assert.match(detail('screen', 'navigate').code, /WHEN 'NEXT'\.\s+LEAVE TO SCREEN 0200\./);
assert.match(detail('screen-dialog', 'closeModal').where, /USER_COMMAND_0110/);
assert.match(detail('screen-chain', 'chainFlow').code, /CHAIN\.[\s\S]*sdyn_conn-fldate[\s\S]*ENDCHAIN\./);
assert.match(detail('screen-chain', 'chainSelect').where, /I01.*CHECK_SFLIGHT/);
assert.match(detail('screen-confirm', 'callPopup').code, /POPUP_TO_CONFIRM/);
assert.doesNotMatch(detail('screen-confirm', 'callPopup').code, /LEAVE/);
assert.match(detail('screen-confirm', 'checkYes').code, /sy-subrc = 0 AND gv_answer = '1'/);
assert.match(detail('screen-toggle', 'editApply').code, /^MODIFY SCREEN\.$/);
assert.match(detail('screen-tabs-local', 'localBefore').code, /area1 INCLUDING.*\nCALL SUBSCREEN area2 INCLUDING/);
assert.equal(detail('screen-tabs-pai', 'paiAfter').code, 'CALL SUBSCREEN sub_area.');
assert.match(detail('screen-tabs-pai', 'activeDyn').where, /O01.*FILL_DYNNR/);
assert.match(detail('screen-tabs-default', 'initialTab').code, /IF my_tab_strip-activetab IS INITIAL/);
assert.match(detail('screen-radio', 'test').check, /항공사명/);

// A single list can gain and lose goals between any two steps.
const withGoals = (...ids) => (topic, key) => screenStep(topics.get(topic), { key }, undefined, { ids: new Set(ids) });
assert.equal(screenTaskID('screen-back', 'exitLink'), 'dynpro:exitLink');
assert.equal(screenTaskID('screen-confirm', 'confirmExitFlow'), screenTaskID('screen-back', 'exitLink'));
for (const key of ['active', 'activate', 'fields', 'previous', 'extra-1']) {
  assert.equal(screenTaskID('screen-radio', key), undefined);
  assert.equal(screenTaskID('screen-fields', key), undefined);
}
assert.equal(screenTaskID('screen-start', 'confirmExitFlow'), undefined);
const radioData = ['buttons', 'default'].map(key => detail('screen-radio', key).code).join('\n');
assert.equal(radioData.match(/DATA gv_aa/g).length, 1);
assert.match(radioData, /gv_aa TYPE c LENGTH 1 VALUE 'X'\.\s+DATA gv_lh TYPE c LENGTH 1\./);
const commandGoals = ['screen', 'screen-start', 'screen-dialog', 'screen-radio', 'screen-fields', 'screen-tabs-pai'];
const combined = withGoals(...commandGoals);
const changes = [
  ['screen-start','clear'], ['screen-start','backNormal'], ['screen','navigate'], ['screen-dialog','callModal'],
  ['screen-tabs-pai','tabChoice'], ['screen-fields','previous'], ['screen-radio','air'], ['screen-radio','previous']
];
const snippets = changes.map(([id,key]) => combined(id,key).code);
const reversed = withGoals(...[...commandGoals].reverse());
assert.deepEqual(snippets, changes.map(([id,key]) => reversed(id,key).code));
assert.equal(snippets.join('\n').match(/CASE save_ok\./g).length, 1);
assert.equal(snippets.join('\n').match(/ENDCASE\./g).length, 1);
assert.equal(snippets.join('\n').match(/CLEAR gv_name\./g).length, 2, 'clear the result in both FIND and AIR');
assert.match(snippets[0], /^CLEAR ok_code\.\nCASE save_ok\./);
assert.deepEqual(snippets.slice(1, 7).map(code => code.split('\n')[0]), [
  "WHEN 'BACK'.", "WHEN 'NEXT'.", "WHEN 'DETAIL'.", "WHEN 'FC1' OR 'FC2'.", "WHEN 'FIND'.", "WHEN 'AIR'."
]);
assert.match(combined('screen-fields','previous').title, /FIND/);
assert.match(combined('screen-radio','previous').title, /AIR/);
assert.equal(detail('screen-toggle','clear').code, 'CLEAR ok_code.');
assert.match(combined('screen-radio','fields').instruction, /GV_CARRID, GV_NAME/);
assert.equal(combined('screen-fields','fields').instruction, combined('screen-radio','fields').instruction);
assert.equal(combined('screen-radio','active').code, undefined);
const exitGoals = withGoals('screen-start', 'screen-back', 'screen-confirm');
assert.equal(exitGoals('screen-back','exitLink').code, exitGoals('screen-confirm','confirmExitFlow').code);
assert.equal(exitGoals('screen-start','backNormal').code, undefined);
assert.match(exitGoals('screen-start','backNormal').title, /EXIT_0100/);
assert.doesNotMatch(exitGoals('screen-start','status').check, /Normal/);
assert.match(exitGoals('screen-back','exitType').instruction, /BACK.*Function Type.*E/);
assert.doesNotMatch(combined('screen-start','ok').check, /담으세요/);
assert.equal(withGoals('screen-start','screen-chain')('screen-start','activate').check, undefined);
assert.doesNotMatch(exitGoals('screen-start','clear').code, /CASE/);
assert.match(exitGoals('screen-back','exitCode').code, /IF ok_code = 'BACK'/);
assert.match(exitGoals('screen-confirm','callPopup').code, /IF ok_code = 'CANCEL'/);
const fields = withGoals('screen-fields','screen-toggle','screen-chain','screen-validate');
assert.deepEqual(fields('screen-fields','dictFirst'), fields('screen-chain','chainDict'));
assert.match(fields('screen-fields','checkName').check, /검사를 통과해야 FIND/);
assert.match(fields('screen-validate','retry').instruction, /^Checkbox/);
for (const scroll of ['screen-tabs-pai', 'screen-tabs-local']) {
  const tab = withGoals('screen-dialog', 'screen-tabs-default', scroll);
  assert.match(tab('screen-dialog','callModal').code, /CALL SCREEN 130/);
  assert.match(tab('screen-dialog','modalCreate').instruction, /130.*더블클릭.*0130/);
  assert.match(tab('screen-dialog','closeModal').where, /USER_COMMAND_0130/);
  assert.match(tab('screen-dialog','closeModal').instruction, /MODULE user_command_0130.*USER_COMMAND_0130.*더블클릭/);
  assert.match(tab(scroll,'subScreens').instruction, /0110.*0120/);
  assert.match(tab(scroll,'subScreens').check, /팝업.*0130/);
  const isPai = scroll === 'screen-tabs-pai';
  assert.match(tab('screen-tabs-default','initialTab').where, isPai ? /FILL_DYNNR$/ : /STATUS_0100$/);
  assert.match(tab('screen-tabs-default','firstSubscreen').instruction, isPai ? /FC2/ : /area2/);
  if (isPai) assert.equal(tab('screen-tabs-default','tabInit').code, undefined);
  else assert.equal(tab('screen-tabs-default','tabInit').code, 'MODULE status_0100.');
}
const local = withGoals('screen-start', 'screen-tabs-local', 'screen-tabs-default');
assert.equal(local('screen-tabs-default','tabInit').code, undefined, 'STATUS_0100 was already called');
const conflict = withGoals('screen-tabs-local', 'screen-tabs-pai');
assert.equal(conflict('screen-tabs-local','localBefore').code, undefined);
assert.equal(conflict('screen-tabs-pai','paiBefore').code, undefined);
assert.match(conflict('screen-tabs-pai','paiCodes').instruction, /PAI Scrolling.*Local Scrolling/);
assert.equal(conflict('screen-tabs-pai','tabs').code, 'CONTROLS my_tab_strip TYPE TABSTRIP.');
assert.match(detail('screen-dialog','callModal').code, /CALL SCREEN 110/, 'returning to a single goal leaves its example intact');

// The task keys and example recipes are deliberately retained for saved work.
// Only the short hint and its optional, unfilled syntax belong in the planner.
const screenTopics = Array.from(topics.values()).filter(t => /^screen(?:-|$)/.test(t.id));
const allIds = screenTopics.map(t => t.id);
const examples = /시험지|항공|비행|운항|예약|고객|사원|거리|두 번째|##|\d{3,}|\b(?:gv_|gs_|gt_|sy-dynnr|sdyn_|scarr|sflight|carrid|carrname|connid|fldate|sapmz|mzscreen|ok_code|save_ok|my_tab|sub_area|area\d|icon_status|icons-text|icon_green|fc\d|user_command_|fill_dynnr|check_carrid|check_sflight)|\b(?:AA|LH|AIR|FIND|NEXT|DETAIL)\b(?! Screen)/i;
const hintKeys = new Set();
let total = 0;
for (const topic of screenTopics) {
  assert.doesNotMatch([topic.displayLabel, topic.label].join(' '), examples, topic.id);
  const panel = guide.hint({ item: { planner: true, topic: topic.id }, topic, matches: [] });
  assert.doesNotMatch(panel, /<pre>|<code>/, topic.id);
  assert.doesNotMatch(panel.replace(/<[^>]*>/g, ''), examples, topic.id);
  for (const task of guide.work({}, topic).tasks) {
    const id = topic.id + '.' + task.key;
    hintKeys.add(task.key);
    total++;
    const plain = screenHint(topic, task);
    assert.ok(panel.includes(plain.title), id);
    for (const ids of [[topic.id], allIds, allIds.filter(k => k !== 'screen-tabs-pai'), allIds.filter(k => k !== 'screen-tabs-local')]) {
      const plan = { ids: new Set(ids) };
      const info = screenHint(topic, { ...task, text: '항공사 코드' }, undefined, plan);
      if (ids.length === 1) assert.deepEqual(info, plain, id);
      assert.ok(info.title && info.title.length <= 24 && info.where && info.instruction, id);
      assert.ok(info.instruction.length <= 60, id + ' length ' + info.instruction.length);
      assert.match(info.instruction, /^[^.!?\n]+세요\.$/, id);
      assert.ok(Object.keys(info).every(key => ['title','where','instruction','syntax'].includes(key)), id);
      assert.doesNotMatch(JSON.stringify(info), examples, id);
      if (id === 'screen-grid.gridControl') assert.match(info.instruction, /MY_CONTROL_AREA/);
      if (id === 'screen-grid.gridCreate') {
        assert.equal(info.syntax, "CREATE OBJECT go_container EXPORTING container_name = 'MY_CONTROL_AREA'.\nCREATE OBJECT go_alv_grid EXPORTING i_parent = go_container.");
      } else if (info.syntax) {
        if (id === 'screen-grid.gridRefs') assert.match(info.syntax, /go_container TYPE REF TO cl_gui_custom_container\.\nDATA go_alv_grid TYPE REF TO cl_gui_alv_grid\./);
        else if (id === 'screen-grid.gridGuard') assert.equal(info.syntax, 'IF go_container IS INITIAL.\nENDIF.');
        else if (id === 'screen-grid.gridRefresh') assert.match(info.syntax, /go_alv_grid->refresh_table_display/);
        else assert.match(info.syntax, /<[^>]+>/, id);
        assert.ok(info.syntax.split('\n').length <= 2, id);
      }
    }
  }
}
assert.equal(total, count);
assert.equal(screenHint(report, {key:'pool'}), null);
assert.equal(screenHint(start, {key:'extra-1'}), null);
assert.equal(screenHint(start, {key:'pool'}, 16), null);
assert.equal(screenHint({...start, source:'wiki-auto'}, {key:'pool'}), null);
const hint = (id, key, ...extra) => screenHint(topics.get(id), { key }, undefined, { ids: new Set([id, ...extra]) });
// Use SAP field names and ABAP syntax in the checklist. A Dynpro Radio Button
// starts from a DATA declaration, not a Selection Screen PARAMETERS statement.
const radioDefault = hint('screen-radio', 'default');
assert.equal(radioDefault.title, 'Default 값 지정');
assert.match(radioDefault.instruction, /Radio Button 하나.*DATA.*VALUE 'X'/);
assert.doesNotMatch(radioDefault.instruction, /PARAMETERS|DEFAULT 'X'/);
for (const [id, key, term] of [
  ['screen-start', 'command', 'Function Code'], ['screen-start', 'screen', 'Next Screen'],
  ['screen-start', 'before', 'PBO'], ['screen-start', 'after', 'PAI'],
  ['screen-fields', 'output', 'Output only'], ['screen-validate', 'fieldCheck', 'ON REQUEST'],
  ['screen-chain', 'chainFlow', 'ON CHAIN-REQUEST'], ['screen-toggle', 'editApply', 'MODIFY SCREEN'],
  ['screen-radio', 'group', 'Radio Button Group'], ['screen-icon', 'callIcon', 'ICON_CREATE'],
  ['screen-dialog', 'callModal', 'CALL SCREEN'], ['screen-confirm', 'callPopup', 'POPUP_TO_CONFIRM'],
  ['screen-tabs-default', 'initialTab', 'ACTIVETAB'], ['screen-tabs-pai', 'paiCodes', 'Subscreen Area']
]) {
  assert.ok(hint(id, key).title.includes(term), id + '.' + key);
}
assert.match(hint('screen-start', 'clear', 'screen-radio').title, /CLEAR.*CASE/);
assert.match(hint('screen-tabs', 'chooseScrolling', 'screen-tabs-local').title, /Subscreen Area/);
assert.match(hint('screen-start','before').instruction, /더블클릭.*O01/);
assert.match(hint('screen-start','after').instruction, /더블클릭.*I01/);
assert.match(hint('screen-start','status').instruction, /SET PF-STATUS.*더블클릭/);
assert.match(hint('screen-start','titlebar').instruction, /SET TITLEBAR.*더블클릭/);
assert.match(hint('screen-start','backNormal','screen-back').instruction, /이탈 MODULE/);
assert.deepEqual(hint('screen-back','exitLink'), hint('screen-confirm','confirmExitFlow'));
assert.deepEqual(hint('screen-fields','dictFirst','screen-chain'), hint('screen-chain','chainDict'));
assert.notEqual(hint('screen-radio','previous').where, hint('screen-fields','previous').where);
assert.match(hint('screen-tabs-default','firstSubscreen','screen-tabs-local').where, /PROCESS BEFORE OUTPUT/);
assert.match(hint('screen-tabs-default','initialTab','screen-tabs-pai').where, /Subscreen/);
assert.match(hint('screen-tabs-pai','paiBefore','screen-tabs-local').where, /담은 할 일/);
assert.equal(hint('screen-tabs-pai','paiBefore','screen-tabs-local').syntax, undefined);
for (const [query, expected] of [['입력한 항공사 코드 검사하기','screen-validate'],['Tabstrip과 두 개의 탭 만들기','screen-tabs'],
  ['gv_answer','screen-confirm'],['FC2','screen-tabs-default'],['ICONS-TEXT','screen-icon'],['LEAVE TO SCREEN 0','screen-back']]) {
  assert.equal(guide.matchAll(query,'screen')[0]?.id, expected, query);
}
console.log('PASS: Screen examples and neutral hints for ' + count + ' task occurrences (' + hintKeys.size + ' unique keys)');
