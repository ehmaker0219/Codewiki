const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const app = fs.readFileSync('js/app.js', 'utf8');
const context = { window: {} };
for (const name of ['data', 'class-notes', 'exam-reviews', 'error-guide', 'lesson-days', 'textbook', 'example-notes', 'decision-tree-data', 'decision-tree', 'selection-tree-data', 'selection-tree', 'learning-tools']) {
  vm.runInNewContext(fs.readFileSync(`js/${name}.js`, 'utf8'), context);
}
const learning = context.window.CodeWikiLearning;
const docs = context.window.WIKI_DOCS;
const events = {}, visits = [];
const delegated = {
  window: context.window,
  searchIndex: learning.indexDocuments(Object.values(docs)),
  document: { addEventListener(name, handler) { events[name] = handler; } },
  hoverPreviewCard: { classList: { add() {} } },
  navigateTo(...args) { visits.push(args); }
};
vm.runInNewContext(app.slice(app.indexOf('  function parseDocHash('), app.indexOf('  const STUDENT_ONLY_HASHES')), delegated);
vm.runInNewContext(app.slice(app.indexOf('  function initWikiLinks()'), app.indexOf('  function movePreviewCard')), delegated);
delegated.initWikiLinks();
function click(docId, label, attrs = {}, isWikiLink = true, extras = {}) {
  const values = { 'data-doc': docId, ...attrs };
  const link = {
    textContent: label, classList: { contains: name => isWikiLink && name === 'wiki-link' },
    getAttribute: name => values[name] || null,
    hasAttribute: name => Object.hasOwn(values, name)
  };
  let prevented = false;
  events.click({ target: { closest: () => link }, preventDefault() { prevented = true; }, ...extras });
  return prevented;
}
click('abap-error-guide', 'CONVT_NO_NUMBER');
assert.equal(visits.at(-1)[1], 'dump', 'an error keyword opens its hidden category');
assert.ok(docs['abap-error-guide'].sections[Number(visits.at(-1)[3].slice(4))-1].title.includes('CONVT_NO_NUMBER'), 'error links point to the exact diagnostic section');
click('unit-05', 'READ TABLE');
assert.equal(visits.at(-1)[1], 'l2');
assert.equal(visits.at(-1)[3], 'sec-5');
const readPoint = visits.at(-1)[4];
assert.ok(docs['unit-05'].sections[4].blocks[readPoint.blockIndex].rows[readPoint.rowIndex][0].includes('READ TABLE'),
  'ordinary inline keywords reach the specific explanatory table row');
click('unit-03', '=', { 'data-doc-term': '변수 선언과 대입' });
assert.equal(visits.at(-1)[3], 'sec-1', 'widget hints select the intended meaning of ambiguous labels');
const syntaxIndex = docs['abap-useful-syntax'].sections.findIndex(s => s.title.startsWith('SELECT-OPTIONS 검사'));
const syntaxId = 'sec-' + (syntaxIndex + 1);
click('abap-useful-syntax', '유용한 함수', { 'data-doc-section': syntaxId,
  'data-doc-term': docs['abap-useful-syntax'].sections[syntaxIndex].title });
assert.equal(visits.at(-1)[3], syntaxId, 'planner results open the actual matching section');
click('unit-05', 'READ TABLE', { 'data-doc-section': 'sec-1' });
assert.equal(visits.at(-1)[3], 'sec-5', 'a stale positional hint falls back to the keyword');
click('abap-thinking-flow', '연도를 날짜 범위로 바꾸기');
assert.equal(visits.at(-1)[1], 'selection-conditions', 'implicit overview tab does not block a deeper matching explanation');
assert.equal(visits.at(-1)[4].scenarioId, 'year', 'dynamic examples retain the matching scenario');
click('abap-thinking-flow/flow', 'ALV');
assert.equal(visits.at(-1)[1], 'flow', 'explicit sidebar destinations constrain link resolution');
click('abap-sql-guide', 'WHERE', { 'data-doc-mode': 'classic' });
assert.equal(visits.at(-1)[1], 'filter');
assert.equal(visits.at(-1)[2], 'classic');
click('unit-05', 'READ TABLE', { 'data-doc-tab': 'l1' });
assert.equal(visits.at(-1)[1], 'l1');
assert.equal(visits.at(-1)[3], null, 'explicit views are not overridden by unrelated hits');
click('unit-05', '복합 데이터 객체', {}, false);
assert.equal(visits.at(-1)[3], null, 'sidebar navigation keeps its normal document behavior');
const count = visits.length;
assert.equal(click('unit-05', 'READ TABLE', {}, true, { ctrlKey: true }), false);
assert.equal(visits.length, count, 'modified clicks retain native browser navigation');

// Exercise the real section activation/point selection with a hidden table and
// multiple paragraphs, without a production account or network writes.
function element(text, tagName = 'DIV') {
  const classes = new Set();
  return { textContent: text, tagName, hidden: false, dataset: {}, offsetWidth: 1,
    classList: { add: (...names) => names.forEach(name => classes.add(name)), remove: (...names) => names.forEach(name => classes.delete(name)), contains: name => classes.has(name) },
    querySelectorAll: () => [], scrollIntoView(options) { this.scrolled = options; } };
}
const rowA = element('APPEND ... TO — add a row', 'TR');
const rowB = element('READ TABLE ... WITH KEY — find a row', 'TR');
const table = element(rowA.textContent + rowB.textContent);
table.querySelectorAll = () => [rowA, rowB];
const p1 = element('An introductory paragraph', 'P');
const p2 = element('FOR 뒤에는 참조할 변수의 이름을 씁니다.', 'P');
const scenarioExample = element('RANGES — 코드에서 검색조건 만들기');
const selected = [];
const widget = element('Decision Tree');
widget._selectDocScenario = id => { selected.push(id); return id === 'ranges' ? scenarioExample : null; };
const section = element('Teaching section', 'SECTION');
section.hidden = true;
section.dataset.sectionTab = 'l2';
section.querySelectorAll = selector => selector === '[data-doc-block="0"]' ? [table] : selector === '[data-doc-block="1"]' ? [p1, p2] : selector === '[data-doc-block="2"]' ? [widget] : [];
const details = { tagName: 'DETAILS', open: false, parentElement: section };
rowB.parentElement = details;
const applied = [], cleared = [], timers = [];
const nav = {
  window: { WIKI_DOCS: {}, location: { hash: '' }, matchMedia: () => ({ matches: false }) },
  document: { getElementById: id => id === 'sec-2' ? section : null, querySelectorAll: () => [rowA, rowB, section, p2] },
  articleContainer: { querySelector: () => ({ hidden: true }), _applyDocView(tab, mode) { applied.push([tab, mode]); section.hidden = false; } },
  setTimeout(fn) { timers.push(fn); return timers.length; }, clearTimeout(id) { cleared.push(id); }
};
vm.runInNewContext(app.slice(app.indexOf('  // When the hash changes, render once'), app.indexOf('  window.CodeWikiApp = {')), nav);
assert.equal(nav.focusDocumentSection('sec-2', 'l2', 'classic', { blockIndex: 0, rowIndex: 1, term: 'READ TABLE' }), true);
assert.deepEqual(applied, [['l2', 'classic']], 'hidden tab and syntax mode activate before scrolling');
assert.equal(details.open, true, 'a folded explanation opens before it is pointed to');
assert.equal(rowB.scrolled.block, 'start');
assert.equal(rowA.scrolled, undefined, 'other rows do not receive the scroll');
assert.ok(rowB.classList.contains('search-jump-highlight'));
nav.focusDocumentSection('sec-2', 'l2', null, { blockIndex: 1, term: 'FOR' });
assert.ok(p2.scrolled, 'text blocks with multiple roots choose the matching paragraph');
assert.ok(!rowB.classList.contains('search-jump-highlight'), 'only the current explanation stays highlighted');
timers.at(-1)();
assert.ok(!p2.classList.contains('search-jump-highlight'), 'highlight clears after its timeout');
assert.equal(nav.findDocumentPoint(section, { blockIndex: -1, term: 'READ' }), section);
assert.equal(nav.findDocumentPoint(section, { blockIndex: 99, term: 'READ' }), section, 'stale anchors safely fall back to the section');
assert.equal(nav.findDocumentPoint(section, { blockIndex: 2, scenarioId: 'ranges', term: 'RANGES' }), scenarioExample);
assert.deepEqual(selected, ['ranges'], 'matching dynamic example is selected before locating its text');
nav.window.matchMedia = () => ({ matches: true });
nav.focusDocumentSection('sec-2');
assert.equal(section.scrolled.behavior, 'instant', 'reduced motion disables animated scrolling');

const rendering = {
  window: context.window, currentTrack: 'abap', parseInline: learning.escape,
  renderEditorCode: learning.escape
};
vm.runInNewContext(app.slice(app.indexOf('  function renderBlock('), app.indexOf('  // 메인 문서 렌더링')), rendering);
const text = rendering.renderBlock({ type: 'text', paragraphs: ['first', 'second'] }, 7, 2);
assert.equal((text.match(/data-doc-block="2"/g) || []).length, 2, 'all text roots retain the same source block position');
assert.equal((text.match(/<div/g) || []).length, 0, 'block anchors do not add layout wrappers');
for (const block of [
  {type:'table', headers:['Command'], rows:[['APPEND']]},
  {type:'flow', steps:[{title:'Flow',desc:'Example'}]},
  {type:'code',code:'DATA gv_id TYPE i.'}, {type:'widget',widgetId:'test'},
  {type:'nested',root:{title:'Example'}}, {type:'callout',title:'Example',body:'Text'},
  {type:'practice',steps:[]}, {type:'compare',items:[]},
  {type:'image',src:'assets/guides/test.png'}, {type:'gallery',items:[{src:'assets/guides/test.png'}]}
]) {
  assert.ok(rendering.renderBlock(block, 7, 2).includes('data-doc-block="2"'), `${block.type}: stable block point`);
}
console.log('PASS: content link dispatch, explicit views, exact row/paragraph jumps, reduced motion and stable rendered points');
