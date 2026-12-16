// Walk the real Report check keys, including tasks whose key is a saved exam question.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const window = {};
const context = vm.createContext({window});
for (const name of ['data', 'class-notes', 'decision-tree-data', 'selection-tree-data', 'learning-tools',
  'exam-workflows', 'planner-topics', 'planner-wiki-sync', 'exam-guidance']) {
  vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), context, {filename: name});
}
const guide = window.CodeWikiExamGuidance;
const { reportStep, reportPlan, reportTaskID, reportHint } = window.CodeWikiExamWorkflows;
const lessons = new Map();
const reportTasks = new Map();
const fixedExamples = /시험지|항공|비행|고객|탑승|운항|예약|좌석|출생|생년|마일|작년|오늘|기간|성별|3자|199\d|20\d\d|##|(?:^|\W)(?:AA|LH|MI|KM|Flight|SCARR|SCUSTOM|SBOOK|SPFLI|SFLIGHT|CARRID|CONNID|FLDATE|CUSTOMID|DD07V|DDTEXT|GET_DOMAIN_VALUES|UNIT_CONVERSION_SIMPLE|(?:G[SVTO]|TS|PA|SO|R[TS]|GR|ZABAP)_\w+)\b/i;
function checkHint(value, label) {
  assert.ok(value, label);
  const { title, where, instruction, syntax } = value;
  assert.deepEqual(Object.keys(value).sort(), syntax ? ['instruction', 'syntax', 'title', 'where'] : ['instruction', 'title', 'where'], label);
  assert.ok(title && title.length <= 32 && where, label);
  assert.match(instruction, /^[^.!?\n]+세요\.$/, label + ' ' + instruction);
  assert.ok(instruction.length <= 60, label + ' ' + instruction);
  assert.doesNotMatch(JSON.stringify(value), fixedExamples, label);
  if (syntax) {
    assert.ok(syntax.split('\n').length <= 2, label);
    assert.match(syntax, /<[^<>]+>/, label);
    assert.doesNotMatch(syntax, /(?:REPORT|START-OF-SELECTION|ENDLOOP|ENDIF)\b/i, label);
  }
}
let total = 0;
for (const topic of guide.topics) {
  const tasks = guide.work({ planner: true }, topic).tasks;
  if (topic.id.startsWith('screen') || topic.source === 'wiki-auto') {
    assert.equal(reportStep(topic, tasks[0]), null);
    assert.equal(reportHint(topic, tasks[0]), null);
    continue;
  }
  reportTasks.set(topic.id, {topic, tasks});
  const singlePlan = reportPlan(new Set([topic.id]));
  const steps = [];
  for (const task of tasks) {
    const step = reportStep(topic, task);
    const label = topic.id + ' ' + task.key;
    const hint = reportHint(topic, task);
    checkHint(hint, label);
    if (!['year', 'aggregate'].includes(topic.id)) assert.doesNotMatch(JSON.stringify(hint), /날짜|연도|시작일|종료일/, label);
    assert.deepEqual(reportHint(topic, task, undefined, singlePlan), hint, label);
    assert.deepEqual(reportHint(topic, {...task, text: 'SFLIGHT·GT_OUTPUT'}), hint, 'never display a saved sample question');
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
      assert.equal(step.code, 'START-OF-SELECTION.', label);
      assert.match(step.where, /REPORT 문 바로 아래/, label);
      assert.match(step.instruction, /REPORT 문.*그대로/, label);
      assert.doesNotMatch(task.text + JSON.stringify(step), /zabap_f/i, label);
    } else {
      steps.push(step);
    }
    total++;
  }
  assert.equal(reportStep(topic, {key: 'extra-1'}, 16), null);
  assert.equal(reportHint(topic, {key: 'extra-1'}, 16), null);
  assert.equal(reportHint(topic, {key: 'direct'}), null);
  lessons.set(topic.id, steps);
}
const hintFor = (id, index, plan) => {
  const {topic, tasks} = reportTasks.get(id);
  return reportHint(topic, tasks.filter(t => t.key !== 'reportName')[index], undefined, plan);
};
assert.match(hintFor('report-start', 0).instruction, /Package.*Create → Program/);
assert.match(hintFor('report-start', 1).instruction, /Executable Program/);
assert.doesNotMatch(hintFor('report-start', 2).instruction, /수업용/);
assert.match(hintFor('report-start', 3).instruction, /Ctrl \+ F2.*Ctrl \+ F3/);
assert.match(hintFor('options', 0).syntax, /DATA <변수> TYPE <Table>-<필드>/);
assert.match(hintFor('options', 1).syntax, /SELECT-OPTIONS.*FOR/);
assert.match(hintFor('required', 1).where, /AT SELECTION-SCREEN/);
assert.match(hintFor('initial', 1).where, /INITIALIZATION/);
assert.match(hintFor('initial', 1).title, /SIGN.*OPTION/);
assert.match(hintFor('initial', 2).title, /LOW.*HIGH/);
assert.equal(hintFor('radio', 1).title, 'Default 값 지정');
assert.match(hintFor('radio', 1).instruction, /DEFAULT 'X'/);
assert.match(hintFor('radio', 2).title, /Range Table.*Work Area/);
assert.match(hintFor('parameter', 0).title, /PARAMETERS/);
assert.match(hintFor('options', 1).title, /SELECT-OPTIONS/);
assert.match(hintFor('join', 2).title, /JOIN.*ON/);
assert.match(hintFor('lookup', 3).title, /READ TABLE/);
assert.match(hintFor('salv', 6).title, /SET_OPTIMIZE/);
assert.match(hintFor('year', 7).syntax, /BETWEEN/);
assert.match(hintFor('join', 2).where, /JOIN.*ON/);
assert.match(hintFor('view', 1).instruction, /더블클릭/);
assert.match(hintFor('structure', 0).instruction, /지정된 Table.*TYPE.*더블클릭.*출력 필드/);
assert.match(hintFor('structure', 2).where, /Package.*Create.*Structure/);
for (const id of ['view', 'structure']) {
  for (const scope of [{program:'screen'}, reportPlan(new Set(['screen-start', id]))]) {
    assert.equal(hintFor(id, 0, scope).where, 'TOP Include · 선언부');
    assert.equal(hintFor(id, 1, scope).where, 'TOP Include · 선언부');
    assert.equal(hintFor(id, 2, scope).where, hintFor(id, 2).where);
    if (id === 'structure') assert.equal(hintFor(id, 3, scope).where, 'TOP Include · 선언부');
  }
  assert.match(hintFor(id, 0).where, /^REPORT 아래/);
}
assert.ok(guide.topics.find(t => t.id === 'screen-radio').links.some(link =>
  link.docId === 'bc410-01' && link.term === 'OK_CODE' && link.label === '명령 변수 연결'));
assert.match(hintFor('salv', 7).instruction, /DISPLAY/);
const mergedHintIDs = new Set();
function checkMergedHints(ids) {
  const plan = reportPlan(new Set(ids));
  assert.doesNotMatch(plan.warnings.join(' '), fixedExamples, ids.join(', '));
  const sharedHints = new Map();
  for (const id of ids) {
    const {topic, tasks} = reportTasks.get(id);
    for (const task of tasks) {
      const key = reportTaskID(id, task.key, plan);
      if (!key) continue;
      const hint = reportHint(topic, task, undefined, plan);
      checkHint(hint, key);
      if (sharedHints.has(key)) assert.deepEqual(hint, sharedHints.get(key), key);
      sharedHints.set(key, hint);
      mergedHintIDs.add(key);
    }
  }
  return sharedHints;
}
const reportIds = [...reportTasks.keys()];
for (let i = 0; i < reportIds.length; i++) {
  for (const other of reportIds.slice(0, i)) checkMergedHints([reportIds[i], other]);
}
assert.deepEqual([...mergedHintIDs].sort(), ['report:date-input','report:declarations','report:query','report:source','report:validation']);
const goals = ['report-start','parameter','options','select','salv'];
const mergedHints = checkMergedHints(goals);
assert.deepEqual(checkMergedHints(goals.slice().reverse()), mergedHints);
assert.match(mergedHints.get('report:declarations').instruction, /PARAMETERS.*SELECT-OPTIONS/);
assert.match(mergedHints.get('report:query').syntax, /WHERE.*=.*\n.*AND.*IN/);
assert.match(checkMergedHints(['join','select','options']).get('report:query').instruction, /ON.*WHERE/);
assert.match(checkMergedHints(['length','required']).get('report:validation').instruction, /필수.*길이/);
assert.equal(reportStep({ id: 'wiki-1', source: 'wiki-auto' }, {key: 'reportName'}), null);
const get = (id, index) => lessons.get(id)[index];
assert.equal(get('report-start', 0).code, '');
assert.match(get('report-start', 0).where, /^SE80/);
assert.match(get('report-start', 0).instruction, /과제에서 지정한 Package.*Create → Program/);
assert.match(get('report-start', 1).instruction, /과제에서 지정한 Program 이름.*TOP Include.*Title.*Executable Program/);
assert.match(get('report-start', 1).check, /Status.*Test Program.*Save/);
assert.match(get('report-start', 2).instruction, /앞에서 연 Package.*Workbench Request/);
assert.match(get('report-start', 2).check, /Local Object\(\$TMP\)/);
assert.match(get('report-start', 3).instruction, /REPORT 문.*그대로/);
assert.match(get('report-start', 3).code, /^START-OF-SELECTION\.\s+WRITE/);
assert.doesNotMatch(JSON.stringify(lessons.get('report-start')), /zabap_f|ZBC400_F##/i);
assert.match(get('report-start', 4).instruction, /Shift \+ F1.*Pretty Printer.*Ctrl \+ S.*Ctrl \+ F2.*Ctrl \+ F3/);
assert.match(get('report-start', 5).instruction, /F8/);
const starter = guide.topics.find(topic => topic.id === 'report-start');
const starterKeys = ['reportPackage', 'reportType', 'reportSave', 'reportName', 'reportCheck', 'reportRun'];
const savedStart = guide.work({planner:true, completed: {'report-start': starterKeys}}, starter);
assert.deepEqual(Array.from(savedStart.tasks, t => t.key), starterKeys);
assert.ok(savedStart.tasks.every(task => task.done));
const workbench = window.WIKI_DOCS['unit-02'];
const [docId, tab, term] = starter.groups[0].doc;
const target = window.CodeWikiLearning.resolveLinkTarget(window.CodeWikiLearning.indexDocuments([workbench]), docId, term, {tabId:tab});
const practice = workbench.sections[Number(target.sectionId.slice(4)) - 1].blocks[target.blockIndex];
assert.equal(practice.type, 'practice');
assert.match(practice.title, /실행 가능 Report Program 만드는 법/);
assert.equal(target.tabId, 'l3');
assert.equal(starter.links.filter(ref => ref.docId === docId && ref.tab === tab && ref.term === term).length, 1);
assert.ok(starter.links.some(ref => ref.tab === 'ex' && ref.term.startsWith('Exercise 2:')));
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
  assert.match(get(id, 2).instruction, /새로 만들 때만 과제에서 지정한 Package/);
  assert.match(get(id, 2).check, /Activate/);
  assert.match(get(id, 3).instruction, /더블클릭/);
}
assert.match(get('view', 1).code, /TYPE TABLE OF <View 이름>\./);
assert.match(get('view', 3).instruction, /Contents/);
assert.match(get('structure', 3).code, /TYPE TABLE OF <Structure 이름>\.\nDATA gs_output LIKE LINE OF gt_output\./);
function combined(ids) {
  const plan = reportPlan(new Set(ids));
  const rows = new Map();
  for (const id of ids) {
    const topic = guide.topics.find(t => t.id === id);
    for (const group of guide.work({planner:true}, topic).groups) {
      const stage = /^실행/.test(group.title) ? 15 : /^(선언부|Selection Screen)/.test(group.title) ? 2
        : /^SE11/.test(group.title) ? 1 : /^(SELECT|조회 ·)/.test(group.title) ? 6
        : /^AT SELECTION-SCREEN/.test(group.title) ? 4 : 8;
      for (const task of group.tasks) {
        const shared = reportTaskID(id, task.key, plan);
        const key = shared || (task.key === 'reportName' ? task.key : id + ':' + task.key);
        const step = reportStep(topic, task, stage, plan);
        assert.ok(step, key);
        if (stage === 15) assert.equal(shared, undefined, 'keep result checks per goal');
        if (shared) {
          assert.ok(step.title && step.where && step.instruction, shared);
          assert.equal(stage, {'report:source':1, 'report:declarations':2, 'report:date-input':2, 'report:validation':4, 'report:query':6}[shared]);
          if (rows.has(key)) assert.deepEqual(step, rows.get(key), key);
        }
        rows.set(key, step);
      }
    }
  }
  return Array.from(rows.values());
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
function composedCode(...ids) {
  const code = combined(ids).map(step => step.code).filter(Boolean);
  const reverse = combined(ids.slice().reverse()).map(step => step.code).filter(Boolean);
  assert.deepEqual(code.slice().sort(), reverse.sort(), 'goal order does not change the examples');
  return code.join('\n');
}
const dates = composedCode('options', 'initial', 'required', 'select', 'salv', 'no-extension');
assert.equal(dates.match(/DATA gv_fdt /g).length, 1);
assert.equal(dates.match(/SELECT-OPTIONS so_fdt /g).length, 1);
assert.match(dates, /SELECT-OPTIONS so_fdt FOR gv_fdt NO-EXTENSION\./);
assert.doesNotMatch(dates, /so_date/);
assert.match(dates, /DATA gv_year TYPE n LENGTH 4\./);
assert.match(dates, /APPEND so_fdt\./);
assert.match(dates, /READ TABLE so_fdt INDEX 1/);
const newReport = combined(['report-start', 'parameter', 'options', 'select', 'salv']);
assert.doesNotMatch(JSON.stringify(newReport), /WRITE |Flight/);
assert.equal(newReport.filter(step => step.code === 'START-OF-SELECTION.').length, 1);
assert.doesNotMatch(JSON.stringify(newReport), /zabap_f/i);
assert.ok(newReport.some(step => /SELECT-OPTIONS so_fdt/.test(step.code) && /앞에서 선언한 GV_FDT/.test(step.instruction)));
assert.ok(newReport.some(step => /완성한 Report/.test(step.title) && /GT_OUTPUT/.test(step.instruction)));
assert.match(composedCode('report-start'), /WRITE.*Flight/);
const wikiReport = guide.topics.find(topic => topic.source === 'wiki-auto' && topic.course === 'BC405');
for (const id of ['select', 'salv', 'view', 'structure', wikiReport.id]) {
  const plan = reportPlan(new Set(['report-start', id]));
  const header = reportStep(starter, {key:'reportName'}, 0, plan);
  const execute = reportStep(starter, {key:'reportRun'}, 15, plan);
  assert.equal(header.code, 'START-OF-SELECTION.');
  assert.match(header.instruction, /REPORT 문.*그대로/);
  assert.doesNotMatch(JSON.stringify([header, execute]), /WRITE |Flight/, id);
}
const filtered = composedCode('parameter', 'options', 'select', 'output', 'salv');
assert.equal(filtered.match(/DATA gt_output /g).length, 1);
assert.equal(filtered.match(/SELECT \* FROM /g).length, 1);
assert.match(filtered, /PARAMETERS pa_carr TYPE sflight-carrid OBLIGATORY\./);
assert.match(filtered, /WHERE fldate IN so_fdt\s+AND carrid = pa_carr\./);
assert.match(filtered, /DATA gs_output LIKE LINE OF gt_output\./);
const joined = composedCode('join', 'options', 'select', 'data', 'salv');
assert.doesNotMatch(joined, /sflight|gt_output/);
assert.equal(joined.match(/DATA gt_data /g).length, 1);
assert.equal(joined.match(/gv_fdt TYPE sbook-fldate/g).length, 1);
assert.equal(joined.match(/SELECT-OPTIONS so_fdt /g).length, 1);
assert.equal(joined.match(/INNER JOIN sbook/g).length, 1);
assert.match(joined, /WHERE a~id IN so_id\s+AND b~fldate IN so_fdt\s+AND b~cancelled <> 'X'\./);
assert.match(joined, /t_table = gt_data\./);
const names = composedCode('parameter-like', 'length', 'select', 'salv');
assert.equal(names.match(/PARAMETERS pa_name /g).length, 1);
assert.match(names, /strlen\( pa_name \)/);
assert.match(names, /WHERE id IN so_id\s+AND name LIKE gv_name\./);
const validation = composedCode('initial', 'required', 'length');
assert.equal(validation.match(/AT SELECTION-SCREEN\./g).length, 1);
assert.equal(validation.match(/SELECT-OPTIONS so_fdt /g).length, 1);
assert.match(validation, /READ TABLE so_fdt INDEX 1\.\s+IF sy-subrc <> 0\./);
assert.match(validation, /strlen\( pa_name \) < 3/);
const totals = composedCode('sum', 'options', 'ranges', 'salv');
assert.match(totals, /WHERE fldate IN so_fdt\s+AND carrid IN gr_carr\s+GROUP BY carrid\./);
assert.match(totals, /t_table = gt_count\./);
const single = composedCode('single-option', 'options', 'salv');
assert.match(single, /SELECT-OPTIONS so_carr FOR gv_carr NO INTERVALS NO-EXTENSION\./);
assert.match(single, /WHERE fldate IN so_fdt\s+AND carrid IN so_carr\./);
const many = composedCode('no-intervals', 'select', 'salv');
assert.match(many, /SELECT-OPTIONS so_carr FOR gv_carr NO INTERVALS\./);
assert.match(many, /SELECT \* FROM scarr/);
const grouped = composedCode('aggregate', 'condition', 'salv');
assert.equal(grouped.match(/DATA gt_output /g).length, 1);
assert.equal(grouped.match(/BEGIN OF ts_output/g).length, 1);
assert.match(grouped, /grade TYPE c LENGTH 1/);
assert.match(grouped, /q4 TYPE i/);
const booked = composedCode('aggregate', 'condition', 'options', 'initial', 'required', 'select', 'salv');
assert.equal(booked.match(/DATA gt_output /g).length, 1);
assert.equal(booked.match(/DATA gv_fdt /g).length, 1);
assert.match(booked, /grade TYPE c LENGTH 1/);
assert.match(booked, /INTO CORRESPONDING FIELDS OF TABLE gt_bookings\s+WHERE fldate IN so_fdt\./);
assert.doesNotMatch(booked, /BETWEEN '2026|FROM sflight/);
assert.equal(composedCode('output', 'salv').match(/DATA gt_output /g).length, 1);
for (const kind of ['year', 'api', 'domain', 'calculate', 'collect']) {
  const output = composedCode('output', kind, 'salv');
  assert.equal(output.match(/DATA gt_output /g).length, 1, kind);
  assert.equal(output.match(/DATA gs_output /g).length, 1, kind);
}
const dictionary = composedCode('view', 'structure', 'aggregate', 'salv');
assert.equal(dictionary.match(/DATA gt_output /g).length, 1);
assert.equal(dictionary.match(/DATA gt_bookings /g).length, 1);
assert.match(dictionary, /DATA gt_view_bookings TYPE TABLE OF <View 이름>/);
assert.match(dictionary, /DATA gt_structure TYPE TABLE OF <Structure 이름>/);
const conflict = reportPlan(new Set(['single-option', 'no-intervals']));
assert.ok(conflict.warnings.some(w => w.includes('Multiple Selection')));
assert.equal(reportTaskID('single-option', 'hideMultiple', conflict), undefined);
assert.equal(reportTaskID('no-intervals', 'keepMultiple', conflict), undefined);
assert.equal(reportTaskID('options', 'extra-1', conflict), undefined);
assert.equal(reportTaskID('options', 'reportVerify', conflict), undefined);
assert.ok(reportPlan(new Set(['join', 'sum'])).warnings.length);
assert.equal(reportPlan(new Set(['options', 'select', 'salv'])).warnings.length, 0);
assert.equal(reportPlan(new Set(['options'])).steps.size, 0);
assert.match(composedCode('options', 'radio'), /AND carrid IN rt_carr\./);
assert.match(get('salv', 0).code, /scarr/, 'combined plans leave the standalone example intact');
const hintCount = [...reportTasks.values()].reduce((sum, entry) => sum + entry.tasks.length, 0);
const pairCount = reportIds.length * (reportIds.length - 1) / 2;
console.log('PASS: ' + lessons.size + ' Report goals, ' + total + ' scoped examples, ' +
  hintCount + ' standalone hints and ' + pairCount + ' goal pairs');
