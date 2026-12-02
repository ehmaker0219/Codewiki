const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = { window: {} };
for (const name of ['data', 'ui5-data', 'class-notes', 'exam-reviews', 'lesson-days', 'textbook', 'example-notes', 'learning-tools']) {
  vm.runInNewContext(fs.readFileSync(`js/${name}.js`, 'utf8'), context, { filename: `js/${name}.js` });
}
const docs = context.window.WIKI_DOCS;
const review = docs['exam-2026-12-01'];
const tools = context.window.CodeWikiLearning;
assert.equal(review.title, '11/30 Exam 1-1');
assert.equal(review.studentOnly, true);
assert.equal(review.programReview, true);
assert.equal(review.specs['시험 일자'], '2026-11-30');
assert.match(review.specs['이번 리뷰'], /Level 6.*p\.11–13/);
assert.equal(docs['basic-session-review'].programReview, true);

const blocks = review.sections.flatMap(section => section.blocks);
const codes = blocks.filter(block => block.type === 'code');
assert.equal(codes.length, 8, 'all eight answer excerpts are present');
for (const block of codes) {
  for (const key of ['input', 'expected', 'placement', 'kind']) {
    assert.ok(block.example?.[key], `${block.label}: ${key} explains how to use the excerpt`);
  }
  assert.equal(block.example.verification, 'SAP 실행 미확인');
  assert.ok(!/\b(?:DATA|VALUE)\s*\(/i.test(block.code), `${block.label}: no inline declarations or constructor expressions`);
  assert.ok(!/@[A-Za-z_]/.test(block.code), `${block.label}: preserve Classic Open SQL style`);
  assert.ok(!/\.\./.test(block.code), `${block.label}: source duplicate period corrected`);
}
const excerpt = label => {
  const result = codes.find(block => block.label.includes(label));
  assert.ok(result, `missing excerpt: ${label}`);
  return result.code;
};

// Preserve the distinction between input preparation, source rows and completed output rows.
const source = excerpt('Classic SELECT');
assert.match(source, /SELECT \*\s+INTO TABLE GT_DATA\s+FROM YVSAWON_F00/);
for (const clause of ['PERNR IN SO_PERNR', 'ORGEH IN SO_ORGEH', 'ENAME LIKE GV_NAME', 'ORGTX LIKE GV_ORGTX', 'GESCH IN RT_GESCH', 'GBDAT BETWEEN GV_BEGDA AND GV_ENDDA']) {
  assert.ok(source.includes(clause), `source filter retained: ${clause}`);
}
assert.ok(!source.includes('BEGDA BETWEEN'), 'birth date filtering must not become hire date filtering');
const radio = excerpt('Radio Button');
assert.match(radio, /CASE 'X'\.[\s\S]*WHEN PA_MAN\.[\s\S]*RS_GESCH-LOW = '1'\.[\s\S]*WHEN PA_WON\.[\s\S]*RS_GESCH-LOW = '2'\./);
assert.ok(!radio.includes('WHEN PA_ALL'), 'all genders leaves the initially empty range unrestricted');
const year = excerpt('출생년도 첫 행');
assert.match(year, /READ TABLE SO_YEAR INDEX 1\.\s+IF SY-SUBRC <> 0\./);
assert.match(year, /GV_BEGDA = '19000101'\.\s+GV_ENDDA = '99991231'\./);
assert.match(year, /SO_YEAR-LOW && '0101'\./);
const common = excerpt('공통 Domain');
assert.match(common, /^INITIALIZATION\.\s+CALL FUNCTION 'GET_DOMAIN_VALUES'/);
assert.ok(!common.includes('LOOP AT'), 'input-independent code/text list is fetched outside the per-person loop');
const loop = excerpt('LOOP에서');
assert.match(loop, /^LOOP AT GT_DATA INTO GS_DATA\./);
assert.match(loop, /MOVE-CORRESPONDING GS_DATA TO GS_OUTPUT/);
assert.match(loop, /READ TABLE GT_GENTEXT INTO GS_GENTEXT\s+WITH KEY DOMVALUE_L = GS_DATA-GESCH\.\s+IF SY-SUBRC = 0\.\s+GS_OUTPUT-GESTX = GS_GENTEXT-DDTEXT\./);
assert.ok(!loop.includes("CALL FUNCTION 'GET_DOMAIN_VALUES'"), 'do not reload the common list for every person');
assert.match(loop, /IV_BIRTH = GS_DATA-GBDAT/);
assert.match(loop, /I_DATE_FROM = GS_DATA-BEGDA/);
assert.match(loop, /APPEND GS_OUTPUT TO GT_OUTPUT\.\s+CLEAR: GS_DATA, GS_OUTPUT\.\s+ENDLOOP\./);
const salv = excerpt('SALV 연결');
assert.match(salv, /T_TABLE = GT_OUTPUT/);
assert.ok(salv.indexOf('FACTORY') < salv.indexOf('SET_OPTIMIZE') && salv.indexOf('SET_OPTIMIZE') < salv.indexOf('DISPLAY'));

const content = JSON.stringify(review);
for (const caveat of ['SIGN·OPTION', 'NO-EXTENSION', '중복 마침표', '내부 구현이 없으므로', '입력 조건과 상관없는', 'Level 7', '11월 30일']) {
  assert.ok(content.includes(caveat), `source limitations remain visible: ${caveat}`);
}
const manualTargets = new Set();
for (const match of content.matchAll(/\[\[([a-zA-Z0-9_-]+)(?:\|[^\]]*)?\]\]/g)) {
  const target = context.window.WIKI_DOC_REDIRECTS[match[1]] || match[1];
  assert.ok(docs[target], `review link must resolve: ${match[1]}`);
  manualTargets.add(target);
}
for (const target of ['basic-session-review', 'abap-thinking-flow', 'abap-sql-guide', 'unit-03', 'unit-04', 'unit-05', 'unit-06', 'unit-07', 'unit-09', 'bc430-02', 'bc430-03', 'bc430-04', 'bc430-05', 'bc430-08', 'bc430-09', 'sap-gui-programs', 'sap-tcode-reference', 'sap-gui-shortcuts', 'abap-textbook']) {
  assert.ok(manualTargets.has(target), `review links to related document: ${target}`);
  assert.ok(JSON.stringify(docs[target]).includes('[[exam-2026-12-01|'), `related document links back: ${target}`);
}
const mappings = review.textbookParts.flatMap(part => part.entries.map(entry => `${part.course}:${part.unit}:${entry.page}`));
assert.deepEqual(Array.from(mappings), ['BC400:4:155', 'BC400:5:253', 'BC400:6:315', 'BC400:7:370', 'BC400:7:386', 'BC400:9:460', 'BC430:2:12', 'BC430:5:126', 'BC430:8:220', 'BC430:8:237', 'BC430:9:266']);
assert.equal(review.textbookParts.find(part => part.course === 'BC400' && part.unit === 9).entries[0].status, '준비 중', 'review mapping must not claim an unfinished lesson is complete');
const index = tools.indexDocuments(Object.values(docs));
for (const query of ['11/30 Exam 1-1', 'YVSAWON_F00']) {
  assert.ok(tools.search(index, query).some(hit => hit.doc.id === review.id), `exam is searchable: ${query}`);
}
assert.equal(tools.search(index, '11/30 Exam 1-1')[0].doc.id, review.id, 'the exact review title opens the review before backlink mentions');
const patternTarget = tools.resolveLinkTarget(index, 'unit-04', 'Pattern');
assert.ok(patternTarget && Number.isInteger(patternTarget.blockIndex), 'Pattern link reaches the exact explanatory block');
assert.equal(patternTarget.tabId, 'l3', 'Pattern opens the Function Module lesson');
const patternSection = docs['unit-04'].sections[Number(patternTarget.sectionId.slice(4)) - 1];
assert.equal(patternSection.title, '호출자와 함수의 방향');
assert.match(JSON.stringify(patternSection.blocks[patternTarget.blockIndex]), /Pattern.*SE37.*Interface/, 'Pattern points to type inspection guidance before connecting variables');
const selectTarget = tools.resolveLinkTarget(index, 'abap-sql-guide', '구문법 SELECT 절 순서');
assert.equal(selectTarget.modeId, 'classic', 'Classic SELECT link activates the correct SQL mode');
assert.equal(selectTarget.tabId, 'select');
assert.match(docs['abap-sql-guide'].sections[Number(selectTarget.sectionId.slice(4)) - 1].title, /구문법 SELECT 절 순서/);
console.log('PASS: 11/30 Exam 1-1 source fidelity, Classic ABAP excerpts, example metadata, search, reciprocal links and eleven textbook mappings');
