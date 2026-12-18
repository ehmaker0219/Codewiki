const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = name => fs.readFileSync(`js/${name}.js`, 'utf8');
const window = { CODEWIKI_PLANNER_STANDALONE: true, location: {} };
const context = vm.createContext({ window, URLSearchParams });
for (const name of ['data', 'class-notes', 'exam-reviews', 'error-guide', 'lesson-days', 'textbook',
  'example-notes', 'decision-tree-data', 'decision-tree', 'selection-tree-data', 'selection-tree',
  'table-build-tree', 'learning-tools', 'report-map-data', 'screen-map-data', 'exam-workflows',
  'planner-topics', 'alv-template', 'planner-alv', 'planner-wiki-sync', 'exam-guidance']) {
  vm.runInContext(source(name), context, { filename: name });
}
const { WIKI_DOCS: docs, CodeWikiLearning: learning, CodeWikiExamGuidance: guidance } = window;
const frames = [], visits = [], events = {};
let ready = false;
window.addEventListener = (name, cb) => { events[name] = cb; };
Object.assign(context, {
  searchIndex: learning.indexDocuments(Object.values(docs)),
  activeDocTabs: new Map(), activeDocModes: new Map(),
  document: { body: { classList: { contains: name => ready && name === 'authenticated' } } },
  requestAnimationFrame: cb => frames.push(cb),
  history: { replaceState(_state, _title, hash) { window.location.hash = hash; } },
  initWikiLinks() {}, initSearch() {}, initControls() {},
  renderDocument(target) { context.currentDocId = context.parseDocHash(target).docId; }
});
const app = source('app');
vm.runInContext(app.slice(app.indexOf('  function parseDocHash('), app.indexOf('  window.CodeWikiApp = {')) +
  app.slice(app.indexOf('  function init() {'), app.lastIndexOf('  init();')), context);
context.focusDocumentSection = (section, tab, mode, point) => visits.push({ section, tab, mode, point });

function open(link) {
  const html = guidance.documentLink({ label: '문서 열기', ...link });
  window.location.hash = html.match(/href="index\.html(#[^"]+)"/)[1].replaceAll('&amp;', '&');
  context.init();
  assert.equal(context.currentDocId, link.docId);
  assert.ok(!window.location.hash.includes('?'), 'routing metadata is removed before other features read the hash');
}
open({ docId: 'bc410-06', tab: 'l2', term: 'Tabstrip' });
assert.equal(context.activeDocTabs.get('bc410-06'), 'l2', 'non-sidebar tab is selected on first render');
assert.equal(frames.length, 0, 'do not scroll behind the login gate');
ready = true;
events['cw-workspace-ready']();
assert.equal(visits.length, 0, 'wait for the auth scroll reset');
frames.shift()();
assert.equal(visits.pop().tab, 'l2');

// Pre-existing links from standalone windows still support tab query hints.
window.location.hash = '#doc/bc410-06?tab=l2&term=Tabstrip';
context.init();
assert.equal(window.location.hash, '#doc/bc410-06/l2');
frames.shift()();
assert.equal(visits.pop().tab, 'l2');

const links = [window.CodeWikiReportMapData, window.CodeWikiScreenMapData].flatMap(map =>
  map.stages.flatMap(stage => [stage, ...stage.branches].map(item => item.link)));
for (const { reference } of window.CodeWikiReportAlv.steps.values()) {
  if (reference) links.push(reference);
}
for (const link of links) {
  open(link);
  const target = learning.resolveLinkTarget(context.searchIndex, link.docId, link.term, { tabId: link.tab });
  assert.ok(target?.sectionId, link.term);
  assert.equal(context.activeDocTabs.get(link.docId), link.tab);
  frames.shift()();
  assert.deepEqual(visits.pop().point, target, link.term);
}
open({ docId: 'abap-sql-guide', tab: 'filter', mode: 'classic', term: 'WHERE' });
assert.equal(window.location.hash, '#doc/abap-sql-guide/classic/filter');
frames.shift()();
assert.equal(visits.pop().mode, 'classic');
open({ docId: 'abap-thinking-flow', tab: 'selection-conditions', term: '연도를 날짜 범위로 바꾸기' });
frames.shift()();
assert.equal(visits.pop().point.scenarioId, 'year');
open({ docId: 'unit-05', tab: 'l2', term: 'READ TABLE' });
window.location.hash = '#study';
frames.shift()();
assert.equal(visits.length, 0, 'changing page cancels the jump');
open({ docId: 'exam-2026-12-01', term: 'YVSAWON_F00' });
window.CodeWikiAuth = { getCurrentUser: () => ({ role: 'student' }) };
window.CodeWikiTelemetry = { isProgramReviewEnabled: () => false };
frames.shift()();
assert.equal(visits.length, 0, 'a newly locked review is not focused');
console.log(`PASS: ${links.length} planner map and ALV links preserve wiki tabs and points, auth restore, access and stale navigation`);
