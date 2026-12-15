const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const window = {};
const context = vm.createContext({ window });
for (const name of ['data', 'class-notes', 'exam-reviews', 'lesson-days', 'decision-tree-data',
  'selection-tree-data', 'learning-tools', 'exam-workflows', 'planner-topics', 'planner-wiki-sync', 'exam-guidance']) {
  vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), context, { filename: name });
}
const { sync, wikiStep } = window.CodeWikiPlannerWikiSync;
const guide = window.CodeWikiExamGuidance;
const topics = guide.wikiSync.topics;
const step = (topic, key) => wikiStep(topic, { key }, topic.wikiStage);
const find = re => topics.find(t => re.test(t.label));

let count = 0;
for (const topic of topics) {
  for (const task of guide.work({}, topic).tasks) {
    const info = step(topic, task.key);
    assert.ok(info.title && info.instruction, topic.label + ' ' + task.key);
    assert.doesNotMatch(info.title + info.instruction, /\[\[|\]\]|\x60/);
    if (info.code) assert.doesNotMatch(info.code, /^REPORT\b|^" \[|^" \d+\./im);
    count++;
  }
}
assert.equal(step(guide.topics.find(t => t.id === 'radio'), 's1'), null);
assert.equal(step(topics[0], 'extra-123'), null);

// Long instructions were previously omitted from the compact checkbox label.
const fn = find(/SE37에서 Function Module/);
assert.doesNotMatch(fn.groups[0].checks.s5, /EXCEPTIONS/);
assert.match(step(fn, 's5').instruction, /Ctrl \+ F6.*EXCEPTIONS.*sy-subrc.*Report Program 사고 흐름/);
const ddic = find(/Data Element 조회/);
assert.match(ddic.code, /REPORT/);
assert.equal(step(ddic, 's3').code, undefined, 'SE11 actions do not show the unrelated Report in the same section');
assert.equal(step(find(/SE91에서 Message Class/), 's3').code, undefined);

const exclude = find(/항공사 제외/);
assert.match(step(exclude, 's1').code, /SELECT-OPTIONS so_car/);
assert.doesNotMatch(step(exclude, 's1').code, /INITIALIZATION/);
assert.match(step(exclude, 's2').code, /^INITIALIZATION\.[\s\S]*APPEND so_car\.$/);
assert.equal(step(exclude, 's3').code, undefined);
const block = find(/Block에 제목/);
assert.match(step(block, 's1').where, /REPORT 다음 선언부/);
assert.match(step(block, 's1').instruction, /text-001.*더블클릭.*Text Symbols/);
assert.match(step(block, 's1').code, /BEGIN OF BLOCK b1 .*text-001\./);
assert.doesNotMatch(step(block, 's2').code, /BEGIN OF BLOCK/);
assert.match(step(block, 's2').code, /FOR FIELD pa_carr/);
const tabs = find(/Report에 탭/);
assert.doesNotMatch(step(tabs, 's1').code, /TABBED BLOCK/);
assert.match(step(tabs, 's2').code, /^SELECTION-SCREEN BEGIN OF TABBED BLOCK/);
assert.match(step(tabs, 's3').code, /tabs-activetab = 'TAB2'/);
assert.doesNotMatch(step(tabs, 's3').code, /START-OF-SELECTION/);
const f4 = find(/F4로 항공사/);
assert.match(step(f4, 's1').code, /SELECT-OPTIONS[\s\S]*'SO_CARR-LOW'[\s\S]*'SO_CARR-HIGH'/);
assert.doesNotMatch(step(f4, 's1').code, /HELP-REQUEST|CALL FUNCTION/);
assert.match(step(f4, 's2').code, /^FORM show_carr[\s\S]*F4IF_INT_TABLE_VALUE_REQUEST[\s\S]*ENDFORM\.$/);
assert.match(step(f4, 's2').instruction, /PERFORM.*show_carr.*더블클릭/);
assert.match(step(f4, 's3').where, /EXPORTING/);
const modif = find(/MODIF ID/);
assert.doesNotMatch(step(modif, 's1').code, /LOOP/);
assert.match(step(modif, 's3').code, /^AT SELECTION-SCREEN OUTPUT\.[\s\S]*MODIFY SCREEN\./);

const gui = find(/GUI Status · GUI Title/);
assert.match(step(gui, 's1').where, /PROCESS BEFORE OUTPUT/);
assert.match(step(gui, 's3').where, /MZSCREEN_F##O01/);
assert.match(step(gui, 's3').code, /SET PF-STATUS 'STATUS_0100'\.[\s\S]*SET TITLEBAR 'TITLE_0100'\./);
assert.match(step(gui, 's4').instruction, /STATUS_0100.*더블클릭.*TITLE_0100.*더블클릭/);
assert.match(step(gui, 's5').instruction, /user_command_0100.*더블클릭.*I01/);
assert.equal(step(gui, 's4').code, undefined);
assert.match(step(gui, 's6').where, /MZSCREEN_F##I01/);
assert.match(step(gui, 's6').code, /^CASE ok_code\.[\s\S]*CLEAR ok_code\.$/);
assert.doesNotMatch(step(gui, 's6').code, /PF-STATUS|MODULE/, 'double-click already created MODULE and ENDMODULE');
const sub = find(/Subscreen 임베드/);
assert.match(step(sub, 's3').where, /MZSCREEN_F##TOP/);
assert.match(step(sub, 's4').code, /BEFORE OUTPUT[\s\S]*CALL SUBSCREEN[\s\S]*AFTER INPUT[\s\S]*CALL SUBSCREEN/);
assert.match(step(sub, 's4').check, /fill_dynnr.*더블클릭.*O01/);

// Navigation changes only the displayed guidance. Keep the authored checklist,
// T-Code search and original document anchor intact for existing saved work.
const message = find(/SE91에서 Message Class/);
assert.match(message.groups[0].checks.s1, /^SE91/);
assert.ok(guide.matchAll('SE91').some(topic => topic.id === message.id));
assert.match(step(message, 's1').code, /^MESSAGE-ID zmsg_f##$/);
assert.match(step(message, 's1').instruction, /zmsg_f##.*더블클릭/);
assert.match(message.links[0].term, /SE91/);
const text = find(/SE38에서 Text Element/);
assert.equal(step(text, 's1').code, 'WRITE / text-001.');
assert.match(step(text, 's1').instruction, /text-001.*더블클릭/);
assert.match(step(find(/Pattern 호출/), 's2').instruction, /Function Module 이름을 더블클릭/);
const globalClass = find(/SE24에서 Global Class/);
assert.match(step(globalClass, 's3').code, /^CLASS-METHODS show_carrier/);
assert.match(step(globalClass, 's4').instruction, /show_carrier.*더블클릭/);
assert.match(step(ddic, 's1').instruction, /Data Element.*더블클릭/);
assert.match(step(find(/SE11에서 Domain 조회/), 's1').instruction, /Domain.*더블클릭/);
assert.match(step(find(/Table Type 조회/), 's1').code, /TYPE bc400_t_flights\./);
assert.match(step(find(/Foreign Key 설정/), 's1').instruction, /TYPE.*더블클릭/);
assert.match(step(find(/Report Transaction Code/), 's1').instruction, /더블클릭.*Create → Transaction/);
assert.equal(message.displayLabel, 'Message Class 생성 절차');
assert.match(guide.hint({item:{planner:true}, topic:message, matches:[]}), /REPORT 문에서 Message Class 만들기/);
for (const t of [gui, block, f4, message, text, fn, globalClass]) {
  for (const key of Object.keys(t.groups[0].checks)) {
    const info = step(t, key);
    assert.doesNotMatch([info.where, info.title, info.instruction].join(' '), /\bSE\d\d\b/);
  }
}

// Future practices can include their own precise per-step metadata.
const [live] = sync({ sample: {
  id: 'bc405-sample', title: 'BC405', sections: [{ title: '항공사 출력', blocks: [
    { type: 'practice', title: '항공사 코드 표시하기', steps: [
      '항공사 목록 확인하기',
      { action: '한 줄 쓰기', detail: '항공사 코드를 표시합니다.', where: 'SE38 · LOOP',
        code: 'WRITE / gs_carr-carrid.', check: 'AA가 보이나요?' }
    ] },
    { type: 'code', code: 'WRITE / sy-datum.' }
  ] }]
} }).topics;
assert.equal(step(live, 's1').code, undefined);
assert.equal(step(live, 's2').where, 'SE38 · LOOP');
assert.equal(step(live, 's2').code, 'WRITE / gs_carr-carrid.');
assert.equal(step(live, 's2').check, 'AA가 보이나요?');
console.log('PASS: ' + count + ' imported wiki tasks keep practice instructions and step-specific examples');
