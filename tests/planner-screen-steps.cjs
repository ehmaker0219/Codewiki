// Every built-in Screen task must be usable without consulting the full recipe.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const window = {};
const ctx = vm.createContext({ window, document: {} });
for (const name of ['decision-tree-data', 'selection-tree-data', 'learning-tools', 'exam-workflows', 'planner-topics', 'exam-guidance']) {
  vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), ctx, { filename: name });
}
const guide = window.CodeWikiExamGuidance;
const { screenStep } = window.CodeWikiExamWorkflows;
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
          assert.ok(step.instruction.includes(/PROCESS BEFORE OUTPUT/.test(step.where) ? 'MZSCREEN_F##O01' : 'MZSCREEN_F##I01'), label);
        }
      }
    }
    count++;
  }
}
assert.equal(detail('report-start', 'pool'), null);
assert.equal(detail('screen', 'extra-1'), null);
assert.equal(screenStep({ id: 'screen-auto', source: 'wiki-auto' }, { key: 'pool' }), null);
assert.match(detail('screen-radio', 'pool').instruction, /SAPMZSCREEN_F##.*Create with TOP Include/);
for (const suffix of ['o01', 'i01', 'f01']) {
  const include = detail('screen-start', suffix === 'f01' ? 'formInclude' : suffix);
  assert.equal(include.code, 'INCLUDE mzscreen_f##' + suffix + '.');
  assert.match(include.instruction, new RegExp('MZSCREEN_F##' + suffix.toUpperCase() + '.*더블클릭'));
}
assert.match(detail('screen-start', 'create0100').instruction, /Program 우클릭 → Create → Screen/);
assert.match(detail('screen-start', 'transaction').instruction, /Program 우클릭 → Create → Transaction/);
assert.equal(detail('screen-start', 'status').code, "SET PF-STATUS 'S0100'.");
assert.match(detail('screen-start', 'status').instruction, /S0100.*더블클릭.*GUI Status/);
assert.equal(detail('screen-start', 'titlebar').code, "SET TITLEBAR 'T0100'.");
assert.match(detail('screen-start', 'titlebar').instruction, /T0100.*더블클릭.*GUI Title/);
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
assert.match(detail('screen-radio', 'command').where, /MZSCREEN_F##TOP/);
assert.match(detail('screen-radio', 'fields').instruction, /Get from Program/);
assert.match(detail('screen-radio', 'after').where, /Screen 0100.*Flow Logic.*PROCESS AFTER INPUT/);
assert.equal(detail('screen-radio', 'after').code, 'MODULE user_command_0100.');
assert.match(detail('screen-radio', 'initial').where, /MZSCREEN_F##O01.*STATUS_0100/);
assert.match(detail('screen-radio', 'initial').code, /IF gv_first IS INITIAL/);
assert.match(detail('screen-radio', 'previous').where, /WHEN 'AIR'/);
assert.match(detail('screen-fields', 'previous').code, /WHEN 'FIND'.\s+CLEAR gv_name/);
assert.match(detail('screen-radio', 'lh').where, /MZSCREEN_F##I01.*USER_COMMAND_0100.*WHEN gv_lh/);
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
console.log('PASS: Screen instructions, exact locations and scoped ABAP examples for ' + count + ' task occurrences');
