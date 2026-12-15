// Walk the real Report check keys, including tasks whose key is a saved exam question.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const window = {};
const context = vm.createContext({window});
for (const name of ['decision-tree-data', 'selection-tree-data', 'learning-tools',
  'exam-workflows', 'planner-topics', 'exam-guidance']) {
  vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), context, {filename: name});
}
const guide = window.CodeWikiExamGuidance;
const { reportStep, reportPlan } = window.CodeWikiExamWorkflows;
const lessons = new Map();
let total = 0;
for (const topic of guide.topics) {
  const tasks = guide.work({ planner: true }, topic).tasks;
  if (topic.id.startsWith('screen')) {
    assert.equal(reportStep(topic, tasks[0]), null);
    continue;
  }
  const steps = [];
  for (const task of tasks) {
    const step = reportStep(topic, task);
    const label = topic.id + ' ' + task.key;
    assert.ok(step, label);
    assert.match(step.where, /^(현재 Report|Function Builder|SE80|Package 우클릭) · /, label);
    assert.doesNotMatch(step.where + step.instruction, /\bSE(11|37|38)\b/, label);
    if (task.key === 'reportVerify') {
      assert.ok(step.instruction && step.where, label);
      continue;
    }
    assert.ok(step.instruction.length >= 10, label);
    assert.doesNotMatch(JSON.stringify(step), /undefined|YDGESCH_F00|출생년도/, label);
    if (step.code) assert.match(step.code, /^.{2,}[\s\S]*\.$/, label);
    if (task.key === 'reportName' && topic.id !== 'report-start') {
      assert.match(step.code, /^REPORT zabap_f##_##\.[\s\S]*START-OF-SELECTION\./, label);
    } else {
      steps.push(step);
    }
    total++;
  }
  assert.equal(reportStep(topic, {key: 'extra-1'}, 16), null);
  lessons.set(topic.id, steps);
}
assert.equal(reportStep({ id: 'wiki-1', source: 'wiki-auto' }, {key: 'reportName'}), null);
const get = (id, index) => lessons.get(id)[index];
assert.equal(get('report-start', 0).code, '');
assert.match(get('report-start', 0).where, /^SE80/);
assert.match(get('report-start', 3).code, /^REPORT zabap_f##_##\./);
assert.match(get('options', 0).where, /^현재 Report · REPORT 아래/);
assert.match(get('options', 0).code, /DATA gv_fdt TYPE sflight-fldate\.\nDATA gt_output TYPE TABLE OF sflight\./);
assert.doesNotMatch(get('options', 0).code, /SELECT/);
assert.match(get('options', 1).code, /^SELECT-OPTIONS so_fdt FOR gv_fdt\.$/);
assert.match(get('options', 2).code, /^SELECT \* FROM sflight[\s\S]*WHERE fldate IN so_fdt\.$/);
assert.match(get('required', 0).code, /SELECT-OPTIONS so_fdt FOR gv_fdt\./);
assert.match(get('single-option', 2).code, /NO INTERVALS NO-EXTENSION\.$/);
assert.doesNotMatch(get('no-intervals', 1).code, /NO-EXTENSION/);
assert.match(get('initial', 1).code, /^INITIALIZATION\.[\s\S]*so_fdt-option = 'BT'/);
assert.match(get('required', 1).code, /^AT SELECTION-SCREEN\.[\s\S]*READ TABLE so_fdt/);
assert.match(get('required', 2).code, /^IF sy-subrc/);
assert.match(get('length', 2).code, /strlen\( pa_name \)/);
assert.match(get('year', 7).title, /FLDATE/);
assert.match(get('year', 7).code, /BETWEEN gv_begda AND gv_endda/);
assert.match(get('radio', 4).code, /WHEN pa_aa\.[\s\S]*WHEN pa_lh\./);
assert.match(get('radio', 6).code, /WHERE carrid IN rt_carr/);
for (const [id, table] of [['select', 'SCUSTOM'], ['join', 'SBOOK'], ['ranges', 'SFLIGHT'], ['domain', 'SBOOK']]) {
  assert.ok(get(id, 0).code.includes(table.toLowerCase()), id);
  assert.match(get(id, 0).instruction, new RegExp(table + '.*더블클릭'), id);
}
for (const id of ['select', 'join', 'ranges']) {
  const declarations = get(id, 0).code + '\n' + get(id, 1).code;
  assert.equal(declarations.match(/DATA:? gv_(id|carr)\b/g).length, 1, id);
}
assert.match(get('select', 1).code, /SELECT-OPTIONS so_id/);
assert.doesNotMatch(get('select', 1).code, /REPORT |START-OF-SELECTION|SELECT id/);
assert.match(get('join', 2).code, /INNER JOIN sbook/);
assert.match(get('join', 3).code, /^WHERE /);
assert.match(get('calculate', 1).code, /IF gs_output-seatsmax > 0/);
assert.match(get('calculate', 3).code, /^MODIFY gt_output/);
assert.match(get('aggregate', 6).where, /ENDLOOP 사이/);
assert.match(get('api', 0).instruction, /CALL FUNCTION.*UNIT_CONVERSION_SIMPLE.*더블클릭/);
assert.match(get('api', 1).where, /^Function Builder/);
assert.match(get('api', 5).code, /^CALL FUNCTION 'UNIT_CONVERSION_SIMPLE'/);
assert.match(get('api', 6).code, /IF sy-subrc <> 0\.[\s\S]*CONTINUE/);
assert.match(get('salv', 1).code, /^DATA go_salv/);
assert.match(get('salv', 4).code, /factory[\s\S]*t_table = gt_output\.[\s\S]*CATCH/);
assert.doesNotMatch(get('salv', 4).code, /display/);
assert.equal(get('salv', 7).code, 'go_salv->display( ).');
for (const [id, type] of [['view', 'View'], ['structure', 'Structure']]) {
  assert.match(get(id, 0).where, /^현재 Report · REPORT 아래/);
  assert.match(get(id, 0).code, /TYPE (TABLE OF )?sbook\./);
  assert.match(get(id, 0).instruction, /SBOOK.*더블클릭/);
  assert.match(get(id, 1).instruction, new RegExp('기존 ' + type + '.*더블클릭'));
  assert.equal(get(id, 2).where, 'Package 우클릭 · Create → Dictionary Object → ' + type);
  assert.match(get(id, 2).instruction, /새로 만들 때만 ZBC400_F##/);
  assert.match(get(id, 2).check, /Activate/);
  assert.match(get(id, 3).instruction, /더블클릭/);
}
assert.match(get('view', 1).code, /TYPE TABLE OF zv_booking_f##\./);
assert.match(get('view', 3).instruction, /Contents/);
assert.match(get('structure', 3).code, /TYPE TABLE OF zs_booking_f##\.\nDATA gs_output LIKE LINE OF gt_output\./);
function combined(ids) {
  const plan = reportPlan(new Set(ids));
  return ids.flatMap(id => {
    const topic = guide.topics.find(t => t.id === id);
    return guide.work({planner:true}, topic).groups.flatMap(group => {
      const stage = /^실행/.test(group.title) ? 15 : /^선언부/.test(group.title) ? 2
        : /^SE11/.test(group.title) ? 1 : /^SELECT/.test(group.title) ? 6 : 8;
      return group.tasks.map(task => reportStep(topic, task, stage, plan));
    });
  });
}
const period = combined(['salv','select','options']);
assert.doesNotMatch(JSON.stringify(period), /scarr|scustom|so_id/i);
assert.ok(period.some(step => /SFLIGHT를 더블클릭/.test(step.instruction)));
const code = period.map(step => step.code).join('\n');
assert.equal(code.match(/DATA gt_output /g).length, 1);
assert.equal(code.match(/SELECT \* FROM sflight/g).length, 1);
assert.match(code, /WHERE fldate IN so_fdt\./);
assert.match(code, /t_table = gt_output\./);
assert.match(JSON.stringify(combined(['join','salv'])), /t_table = gt_data\./);
assert.match(JSON.stringify(combined(['sum','salv'])), /t_table = gt_count\./);
assert.match(get('salv', 0).code, /scarr/, 'combined plans leave the standalone example intact');
console.log('PASS: ' + lessons.size + ' Report goals, ' + total + ' step locations and scoped examples');
