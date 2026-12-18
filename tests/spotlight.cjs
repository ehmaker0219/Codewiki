const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { loadCatalog, withOrder } = require('../scripts/spotlight-order.cjs');
const read = name => fs.readFileSync(name, 'utf8');
const html = read('index.html');
assert.ok(html.includes('js/spotlight.js') && html.indexOf('js/spotlight.js') < html.indexOf('js/admin-insights.js'));
const window = loadCatalog();
const { CodeWikiSpotlight: links, WIKI_DOCS: docs } = window;
const rows = links.catalog();
const keys = Array.from(rows, row => row.key);
assert.equal(keys.length, new Set(keys).size);
assert.ok(keys.includes('page:alv'));
assert.ok(keys.includes('page:planner') && keys.indexOf('page:planner') < keys.indexOf('page:map'));
assert.ok(!keys.some(key => /^page:(admin|mentoring|fi|foundation)$/.test(key)));
const payload = row => ({ doc_id: row.id, section_id: row.section });
const target = key => payload(rows.find(row => row.key === key));
let opened;
window.location = { hash: '' };
window.CodeWikiPlanner = { open() { opened = 'page:planner'; } };
window.CodeWikiBoard = { openBoardView() { opened = 'page:board'; } };
window.CodeWikiApp = { openDoc(...args) { opened = args; } };
for (const row of rows) {
  const sp = payload(row);
  assert.equal(links.resolve(sp, rows), row);
  assert.ok(window.CodeWikiTelemetry.tabVisitLabel(row.key), 'unrecognized view ' + row.key);
  opened = null;
  assert.equal(links.open(sp), true, row.key);
  if (row.page) {
    assert.equal(opened || 'page:' + window.location.hash.slice(1), row.key);
    continue;
  }
  assert.deepEqual(opened, [row.id, row.tab, row.mode, null]);
  if (row.tab && row.tab !== 'all') {
    assert.ok(docs[row.id].sections.some(s => s.tab === row.tab &&
      (!row.mode || !s.mode || s.mode === 'both' || s.mode === row.mode)), 'empty tab ' + row.key);
  }
}
for (const doc of Object.values(docs).filter(doc => doc.track !== 'ui5' && !doc.adminOnly)) {
  assert.ok(links.resolve({doc_id:doc.id}, rows), 'old notices must still open ' + doc.id);
  for (const tab of doc.sectionTabs || []) {
    assert.ok(rows.some(row => row.id === doc.id && row.tab === tab.id), 'unlisted tab ' + tab.id);
  }
}
const locked = { programReviewTabs:{ 'basic-session-review':false } };
assert.equal(links.open(target('basic-session-review/all'), locked), false);
assert.equal(links.open({doc_id:'page:admin'}), false);
assert.equal(links.open({doc_id:'page:planner',section_id:'view:x'}), false);
assert.equal(links.open({doc_id:'unit-03',section_id:'examPanel'}), false);
assert.equal(links.open({doc_id:'unit-03',section_id:'view:missing'}), false);
assert.equal(links.open({doc_id:'__proto__'}), false);

// The HTML is already mounted on the student's screen. The real router must
// switch to the requested inner tab as well as the SQL syntax mode.
const app = read('js/app.js');
const applied = [];
window.location.hash = '#doc/abap-sql-guide/new';
window.CodeWikiBoard.closeIfActive = () => {};
window.scrollTo = () => {};
const ctx = vm.createContext({
  window, activeDocTabs: new Map(), activeDocModes: new Map(), currentDocId:'abap-sql-guide',
  articleContainer: { _applyDocView(tab, mode) { applied.push([tab, mode]); } },
  history: { pushState(a, b, hash) { window.location.hash = hash; } }
});
vm.runInContext(app.slice(app.indexOf('  function parseDocHash('), app.indexOf('  window.CodeWikiApp = {')) +
  'window.CodeWikiApp.openDoc = navigateTo;', ctx);
// A copied link must reopen the same published tab after a full page load.
for (const row of rows.filter(row => !row.page)) {
  const path = ctx.documentPath(docs[row.id], row.tab, row.mode);
  const parsed = ctx.parseDocHash(path);
  assert.equal(parsed.docId, row.id, row.key);
  if (row.tab) assert.equal(parsed.redirectTab, row.tab, row.key);
  if (row.mode) assert.equal(parsed.modeHint, row.mode, row.key);
  assert.equal(ctx.returnDestination('#doc/' + path), '#doc/' + path, row.key);
}
ctx.registerPage(['board', 'map', 'alv'], () => {});
for (const hash of ['#board', '#map']) assert.equal(ctx.returnDestination(hash), hash);
for (const hash of ['#alv', '#admin', '#doc/missing', '#doc/__proto__', '#missing']) {
  assert.equal(ctx.returnDestination(hash), '#doc/welcome-abap');
}
links.open(target('abap-sql-guide/new/join'));
links.open(target('abap-sql-guide/classic/dml'));
assert.deepEqual(applied, [['join','new'], ['dml','classic']]);
assert.equal(window.location.hash, '#doc/abap-sql-guide/classic/dml');

// A deployment can add a tab to an old course, change a label and remove a
// destination in one pass. No Git checkout, clock or manual ranking needed.
const source = read('js/spotlight.js');
assert.equal(withOrder(source, rows), source);
docs['unit-02'].sectionTabs.push({id:'new-tab', label:'New'});
docs['unit-03'].title = 'Changed';
delete docs['lesson-2026-11-11'];
const updated = withOrder(source, links.catalog());
vm.runInNewContext(updated, { window });
const next = window.CodeWikiSpotlight.catalog();
assert.deepEqual(Array.from(next, row => row.key), ['unit-02/new-tab', ...keys.filter(key => key !== 'lesson-2026-11-11')]);
assert.equal(withOrder(updated, next), updated);
console.log('PASS: ' + rows.length + ' Spotlight destinations, document and SQL tab routing, visibility and release order');
