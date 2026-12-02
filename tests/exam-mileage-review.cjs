const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = { window: {} };
for (const name of ['data', 'ui5-data', 'class-notes', 'exam-reviews', 'lesson-days', 'textbook', 'example-notes', 'learning-tools', 'program-review']) {
  vm.runInNewContext(fs.readFileSync(`js/${name}.js`, 'utf8'), context, { filename: `js/${name}.js` });
}
const docs = context.window.WIKI_DOCS;
const id = 'exam-2026-11-30-2';
const review = docs[id];
assert.ok(review, 'the second exam review is registered');
assert.equal(review.title, '11/30 Exam 1-2');
assert.equal(review.studentOnly, true);
assert.equal(review.programReview, true);
assert.equal(review.specs['시험 일자'], '2026-11-30');
assert.ok(context.window.CodeWikiProgramReview.getDocuments().some(doc => doc.id === id), 'the review joins navigation and admin lock catalog automatically');

const blocks = review.sections.flatMap(section => section.blocks);
const codes = blocks.filter(block => block.type === 'code');
const original = codes.find(block => /^REPORT yexam_02_abap_f## MESSAGE-ID zmsgclass_##\./im.test(block.code));
assert.ok(original, 'instructor source remains available with only the student number generalized');
for (const block of codes) {
  for (const field of ['kind', 'placement', 'input', 'expected', 'verification']) {
    assert.ok(block.example?.[field], `${block.label}: ${field} explains original versus supplemental code`);
  }
  assert.equal(block.example.verification, 'SAP 실행 미확인');
  assert.doesNotMatch(block.code, /\b(?:DATA|VALUE)\s*\(/i, 'no inline declarations or constructor expressions');
  assert.doesNotMatch(block.code, /@[A-Za-z_]/, 'Classic SQL has no host-variable escape');
}

const source = original.code;
assert.match(source, /DATA: BEGIN OF gs_data,[\s\S]*id\s+TYPE scustom-id,[\s\S]*fldate\s+TYPE sbook-fldate,[\s\S]*distance\s+TYPE spfli-distance,[\s\S]*distid\s+TYPE spfli-distid,[\s\S]*gt_data LIKE TABLE OF gs_data\./i);
assert.match(source, /so_fdt FOR gs_data-fldate NO-EXTENSION\./i);
assert.match(source, /so_fdt-low\(4\) = sy-datum\(4\) - 1\./i);
assert.match(source, /READ TABLE so_fdt INDEX 1\.\s+IF so_fdt IS INITIAL\./i, 'original weak validation stays distinguishable from corrected validation');
for (const clause of [
  'INNER JOIN sbook AS b ON a~id = b~customid',
  'INNER JOIN spfli AS c ON b~carrid = c~carrid AND b~connid = c~connid',
  'a~id IN so_id', 'b~fldate IN so_fdt', 'a~name LIKE gv_name', "b~cancelled <> 'X'"
]) assert.ok(source.includes(clause), `instructor filter retained: ${clause}`);
assert.doesNotMatch(source, /SELECT\s+DISTINCT/i, 'equal-looking source rows must not lose bookings');
const position = needle => { const index = source.indexOf(needle); assert.ok(index >= 0, `source contains ${needle}`); return index; };
assert.ok(position("CALL FUNCTION 'UNIT_CONVERSION_SIMPLE'") < position("CALL FUNCTION 'HR_99S_GET_QUARTER'"));
assert.ok(position('CASE gs_quarter-q.') < position('COLLECT gs_output INTO gt_output.'));
assert.match(source, /gs_quarter TYPE p99sg_quarter\./i);
for (const [quarter, field] of [['01', 'quarter1'], ['02', 'quarter2'], ['03', 'quarter3'], ['04', 'quarter4']]) {
  assert.match(source, new RegExp(`WHEN '${quarter}'\\.[\\s\\S]*?gs_output-${field} = gs_output-mileage\\.`, 'i'));
}
assert.match(source, /gs_output-book_cnt = 1\.\s+COLLECT gs_output INTO gt_output\./i);
assert.ok(position('COLLECT gs_output INTO gt_output.') < position('LOOP AT gt_output INTO gs_output.'));
for (const [miles, bookings, grade] of [[100000, 50, 'P'], [50000, 30, 'D'], [30000, 20, 'G']]) {
  assert.match(source, new RegExp(`gs_output-mileage >= ${miles} OR gs_output-book_cnt >= ${bookings}\\.[\\s\\S]*?gs_output-grade = '${grade}'\\.`, 'i'));
}
assert.match(source, /MODIFY gt_output FROM gs_output TRANSPORTING grade grade_txt\./i);
assert.ok(position('MODIFY gt_output') < position('cl_salv_table=>factory'));
assert.match(source, /go_columns TYPE REF TO cl_salv_columns\./i);

const content = JSON.stringify(review);
const manualTargets = new Set();
for (const match of content.matchAll(/\[\[([a-zA-Z0-9_-]+)(?:\|[^\]]*)?\]\]/g)) {
  const target = context.window.WIKI_DOC_REDIRECTS[match[1]] || match[1];
  assert.ok(docs[target], `review link resolves: ${match[1]}`);
  manualTargets.add(target);
}
for (const target of ['exam-2026-12-01', 'basic-session-review', 'abap-thinking-flow', 'abap-sql-guide', 'unit-03', 'unit-04', 'unit-05', 'unit-06', 'unit-07', 'unit-09', 'sap-gui-programs', 'sap-tcode-reference', 'sap-gui-shortcuts', 'abap-textbook']) {
  assert.ok(manualTargets.has(target), `review links to ${target}`);
  assert.ok(JSON.stringify(docs[target]).includes(`[[${id}|`), `${target} links back to second review`);
}
const mappings = review.textbookParts.flatMap(part => part.entries.map(entry => `${part.course}:${part.unit}:${entry.page}`));
assert.deepEqual(Array.from(mappings), ['BC400:4:155', 'BC400:5:240', 'BC400:5:253', 'BC400:6:315', 'BC400:7:370', 'BC400:7:386', 'BC400:9:460']);
const tools = context.window.CodeWikiLearning;
const index = tools.indexDocuments(Object.values(docs));
for (const query of ['11/30 Exam 1-2', 'YCUST_MILEAGE_F##', 'HR_99S_GET_QUARTER']) {
  assert.ok(tools.search(index, query).some(hit => hit.doc.id === id), `search reaches second review: ${query}`);
}
assert.equal(tools.search(index, '11/30 Exam 1-2')[0].doc.id, id, 'exact title outranks backlink mentions');
console.log('PASS: Exam 1-2 instructor source, Classic SQL, aggregation order, example metadata, search, reciprocal links and textbook mapping');
