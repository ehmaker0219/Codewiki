const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const window = {};
const context = vm.createContext({ window });
for (const name of ['data', 'class-notes', 'exam-reviews', 'lesson-days', 'decision-tree-data',
  'selection-tree-data', 'learning-tools', 'exam-workflows', 'planner-topics', 'planner-wiki-sync', 'exam-guidance']) {
  vm.runInContext(fs.readFileSync('js/' + name + '.js', 'utf8'), context, { filename: name });
}
const { sync, wikiStep, wikiHint } = window.CodeWikiPlannerWikiSync;
const guide = window.CodeWikiExamGuidance;
const topics = guide.wikiSync.topics;
const step = (topic, key) => wikiStep(topic, { key }, topic.wikiStage);
const find = re => topics.find(t => re.test(t.label));

const sample = /시험(?:지|문제)|항공|고객|비행|예약|예시|예를 들어|##|\b(?:SFLIGHT|SCARR|SBOOK|SPFLI|SCUSTOM|CARRID|CONNID|OK_CODE|SY-SUBRC|SE\d\d|\d{3,4})\b|\b(?:GT|GS|GV|SO|PA|IV|Z[A-Z]*)_/i;
let count = 0;
for (const topic of topics) {
  assert.doesNotMatch(topic.displayLabel, sample);
  assert.ok(guide.matchAll(topic.displayLabel).includes(topic), topic.displayLabel);
  const panel = guide.hint({ item: { planner: true }, topic, matches: [] });
  assert.doesNotMatch(panel, /<pre\b|<code\b/);
  assert.doesNotMatch(panel.replace(/<[^>]+>/g, ''), sample);
  for (const task of guide.work({}, topic).tasks) {
    const hint = wikiHint(topic, task);
    assert.deepEqual(hint, wikiHint(topic, { key: task.key }, topic.wikiStage, {}));
    assert.ok(hint.title && hint.title !== '요구사항 확인하기', topic.id + ' ' + task.key);
    assert.ok(hint.title.length <= 32, hint.title);
    assert.ok(hint.where && hint.where.length <= 40, hint.where);
    assert.ok(hint.instruction.length <= 60, hint.instruction);
    assert.match(hint.instruction, /^[^.?!\n]+세요\.$/);
    assert.ok(Object.keys(hint).every(k => ['title', 'where', 'instruction', 'syntax'].includes(k)));
    assert.doesNotMatch(Object.values(hint).join(' '), sample);
    if (hint.syntax) {
      assert.ok(hint.syntax.length <= 40);
      if (hint.syntax.includes('…')) assert.doesNotMatch(hint.syntax, /[.\n]/);
      else assert.match(hint.syntax, /^SELECTION-SCREEN (?:ULINE|BEGIN OF LINE|END OF LINE)\.$/);
    }
    assert.ok(panel.includes(window.CodeWikiLearning.escape(hint.title)), hint.title);
    // Original examples are still available through the existing wiki API.
    const info = step(topic, task.key);
    assert.ok(info.title && info.instruction, topic.label + ' ' + task.key);
    assert.doesNotMatch(info.title + info.instruction, /\[\[|\]\]|\x60/);
    if (info.code) assert.doesNotMatch(info.code, /^REPORT\b|^" \[|^" \d+\./im);
    count++;
  }
}
assert.equal(step(guide.topics.find(t => t.id === 'radio'), 's1'), null);
assert.equal(step(topics[0], 'extra-123'), null);
assert.equal(wikiHint(guide.topics.find(t => t.id === 'radio'), { key: 's1' }), null);
assert.equal(wikiHint(topics[0], { key: 'extra-123' }), null);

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

// The shared exact alias presents both tasks, never a generic match on the word LINE.
const separator = find(/구분선 그리기/);
const inline = find(/입력칸을 같은 줄에 배치하기/);
const lineTasks = [separator, inline];
assert.deepEqual(Array.from(guide.matchAll('line', 'report')), lineTasks);
assert.ok(!guide.matchAll('line', 'screen').some(t => lineTasks.includes(t)));
for (const text of ['Header Line', 'LIKE LINE OF']) {
  assert.ok(!guide.resolve({text}).matches.some(t => lineTasks.includes(t)), text);
  assert.ok(!guide.matchAll(text, 'report').some(t => lineTasks.includes(t)), text);
}
for (const [topic, terms, statements] of [
  [separator, ['ULINE', '구분선'], ['SELECTION-SCREEN ULINE.']],
  [inline, ['BEGIN OF LINE', 'END OF LINE', '같은 줄'], ['SELECTION-SCREEN BEGIN OF LINE.', 'SELECTION-SCREEN END OF LINE.']]
]) {
  assert.equal(topic.docId, 'bc405-02');
  assert.equal(topic.links[0].tab, 'l1');
  assert.ok(topic.links[0].term.includes(terms[0]));
  assert.equal(topic.wikiStage, 2);
  assert.ok(topic.exactTerms.includes('line'));
  for (const term of terms) assert.deepEqual(Array.from(guide.matchAll(term, 'report')), [topic], term);
  assert.match(wikiHint(topic, {key: 's1'}).where, /REPORT.*선언부/);
  assert.equal(step(topic, 's1').code, undefined);
  statements.forEach((statement, index) => {
    const key = 's' + (index + 2);
    assert.equal(step(topic, key).code, statement);
    assert.equal(wikiHint(topic, {key}).syntax, statement);
  });
  const verify = 's' + (statements.length + 2);
  assert.match(wikiHint(topic, {key: verify}).instruction, /F8/);
  assert.equal(step(topic, verify).code, undefined);
}
assert.match(wikiHint(separator, {key: 's2'}).where, /선언 사이/);
assert.match(wikiHint(inline, {key: 's2'}).where, /바로 위/);
assert.match(wikiHint(inline, {key: 's3'}).where, /바로 아래/);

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
assert.match(step(gui, 's3').where, /현재 Program의 O01 Include/);
assert.match(step(gui, 's3').code, /SET PF-STATUS 'STATUS_0100'\.[\s\S]*SET TITLEBAR 'TITLE_0100'\./);
assert.match(step(gui, 's4').instruction, /STATUS_0100.*더블클릭.*TITLE_0100.*더블클릭/);
assert.match(step(gui, 's5').instruction, /user_command_0100.*더블클릭.*I01/);
assert.equal(step(gui, 's4').code, undefined);
assert.match(step(gui, 's6').where, /현재 Program의 I01 Include/);
assert.match(step(gui, 's6').code, /^CASE ok_code\.[\s\S]*CLEAR ok_code\.$/);
assert.doesNotMatch(step(gui, 's6').code, /PF-STATUS|MODULE/, 'double-click already created MODULE and ENDMODULE');
const sub = find(/Subscreen 임베드/);
assert.match(step(sub, 's3').where, /현재 Program의 TOP Include/);
assert.match(step(sub, 's4').code, /BEFORE OUTPUT[\s\S]*CALL SUBSCREEN[\s\S]*AFTER INPUT[\s\S]*CALL SUBSCREEN/);
assert.match(step(sub, 's4').check, /fill_dynnr.*더블클릭.*O01/);

// Navigation changes only the displayed guidance. Keep the authored checklist,
// T-Code search and original document anchor intact for existing saved work.
const message = find(/SE91에서 Message Class/);
assert.match(message.groups[0].checks.s1, /^SE91/);
assert.ok(guide.matchAll('SE91').some(topic => topic.id === message.id));
assert.match(step(message, 's1').code, /^MESSAGE-ID <Message Class 이름>$/);
assert.match(step(message, 's1').instruction, /<Message Class 이름>.*더블클릭/);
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
assert.match(wikiHint(message, { key: 's1' }).instruction, /MESSAGE-ID.*더블클릭/);
assert.match(wikiHint(gui, { key: 's2' }).instruction, /더블클릭.*O01 Include/);
assert.match(wikiHint(f4, { key: 's1' }).where, /AT SELECTION-SCREEN/);
assert.match(wikiHint(exclude, { key: 's2' }).where, /INITIALIZATION/);
assert.match(wikiHint(exclude, { key: 's2' }).title, /Default 값/);
assert.match(wikiHint(exclude, { key: 's2' }).instruction, /SIGN.*'E'.*OPTION.*'BT'.*LOW.*HIGH.*APPEND/);
assert.match(wikiHint(separator, { key: 's2' }).title, /ULINE/);
assert.match(wikiHint(gui, { key: 's3' }).title, /SET PF-STATUS.*SET TITLEBAR/);
assert.match(wikiHint(ddic, { key: 's4' }).title, /Field Label/);
assert.match(wikiHint(text, { key: 's3' }).title, /Selection Texts/);
assert.match(wikiHint(fn, { key: 's4' }).where, /Source Code/);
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
assert.equal(live.label, '항공사 코드 표시하기');
assert.doesNotMatch(live.displayLabel, sample);
assert.match(wikiHint(live, { key: 's2' }).where, /2단계/);
assert.doesNotMatch(JSON.stringify(wikiHint(live, { key: 's2' })), /항공사|gs_carr|AA|WRITE/);
console.log('PASS: ' + count + ' wiki tasks show short planner hints and preserve full wiki examples');
