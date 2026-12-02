const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(file, 'utf8');
const data = { window: {} };
for (const name of ['data', 'class-notes', 'exam-reviews', 'textbook']) vm.runInNewContext(read(`js/${name}.js`), data);
const app = read('js/app.js');
const start = app.indexOf('    if (hasSectionTabs || hasSyntaxModes) {');
const end = app.indexOf('    const toggleReadBtn', start);
assert.ok(start >= 0 && end > start);

// Execute the actual view-switching block: clicks, keyboard, sidebar/search routing,
// and SQL widget views must all publish the view that is rendered.
function mount(id) {
  const doc = data.window.WIKI_DOCS[id];
  const calls = [];
  const node = dataset => ({ dataset, events: {}, classList: { toggle() {} },
    addEventListener(type, fn) { this.events[type] = fn; },
    setAttribute() {}, querySelector: () => null, focus() {} });
  const tabs = (doc.sectionTabs || []).map(t => node({ docTab: t.id }));
  const modes = (doc.syntaxModes || []).map(m => node({ docMode: m.id }));
  const sections = (doc.sections || []).map(s => node({ sectionTab: s.tab, sectionMode: s.mode }));
  const panels = (doc.syntaxModes || []).filter(m => m.widgetId)
    .map(m => node({ modePanel: m.id, lazyWidgetId: m.widgetId }));
  const article = node({});
  article.querySelectorAll = sel => sel.startsWith('.doc-tab-btn') ? tabs
    : sel.startsWith('.doc-syntax-btn') ? modes : sel.startsWith('.doc-mode-widget-panel') ? panels : sections;
  article.querySelector = () => node({});
  const ctx = {
    doc, articleContainer: article, sections: doc.sections || [],
    hasSectionTabs: Boolean(doc.sectionTabs?.length), hasSyntaxModes: Boolean(doc.syntaxModes?.length),
    initialMode: doc.defaultSyntaxMode || null, syntaxModeMap: new Map((doc.syntaxModes || []).map(m => [m.id, m])),
    activeDocTabs: new Map(), activeDocModes: new Map(),
    appShell: node({}), tocList: null, syncSidebarTabs() {}, syncSqlSidebarActive() {},
    document: { getElementById: () => null },
    window: { location: { hash: `#doc/${id}` }, CodeWikiTelemetry: {
      trackDocView: (docId, title, view) => calls.push({ docId, title, ...view })
    } },
    history: { replaceState(_state, _title, hash) { ctx.window.location.hash = hash; } }
  };
  vm.runInNewContext(app.slice(start, end), ctx);
  return { calls, tabs, modes, article, panels, sections, ctx };
}

const thinking = mount('abap-thinking-flow');
assert.equal(thinking.calls.at(-1).tabId, 'overview', 'initial sidebar tab is reported');
thinking.article._applyDocView('build-table');
assert.equal(thinking.calls.at(-1).tabId, 'build-table', 'new sidebar guide reports its own view');
assert.equal(thinking.ctx.window.location.hash, '#doc/abap-thinking-flow/build-table');
assert.ok(thinking.sections.some(s => s.dataset.sectionTab === 'build-table'));
for (const section of thinking.sections) {
  assert.equal(section.hidden, section.dataset.sectionTab !== 'build-table', 'build guide displays only its own sections');
}
thinking.article._applyDocView('selection-conditions');
assert.equal(thinking.calls.at(-1).tabId, 'selection-conditions', 'sidebar/back/search view switch is reported');
assert.equal(thinking.ctx.window.location.hash, '#doc/abap-thinking-flow/selection-conditions');
thinking.article._applyDocView('data-calculation');
assert.equal(thinking.calls.at(-1).tabId, 'data-calculation', 'calculation view reports its own presence');
assert.equal(thinking.ctx.window.location.hash, '#doc/abap-thinking-flow/data-calculation');
assert.ok(thinking.sections.some(s => s.dataset.sectionTab === 'data-calculation'));
for (const section of thinking.sections) {
  assert.equal(section.hidden, section.dataset.sectionTab !== 'data-calculation', 'calculation view displays only its own sections');
}

const review = mount('basic-session-review');
review.tabs.find(b => b.dataset.docTab === 'review').events.click();
assert.equal(review.calls.at(-1).tabId, 'review', 'in-page click reports the new view without a hash change');
assert.equal(review.ctx.window.location.hash, '#doc/basic-session-review');
let prevented = false;
review.tabs.find(b => b.dataset.docTab === 'review').events.keydown({ key: 'ArrowRight', preventDefault() { prevented = true; } });
assert.ok(prevented);
assert.equal(review.calls.at(-1).tabId, 'solution', 'keyboard tab switches are reported too');

const sql = mount('abap-sql-guide');
sql.article._applyDocView('filter', 'new');
assert.equal(sql.calls.at(-1).tabId, 'filter');
assert.equal(sql.calls.at(-1).modeId, 'new');
sql.modes.find(b => b.dataset.docMode === 'practice').events.click();
assert.equal(sql.calls.at(-1).modeId, 'practice', 'widget early-return still reports presence');
assert.equal(sql.calls.at(-1).tabId, undefined, 'widget does not report the hidden previous section tab');
assert.equal(sql.panels[0].hidden, false);
sql.modes.find(b => b.dataset.docMode === 'classic').events.click();
assert.equal(sql.calls.at(-1).modeId, 'classic');
assert.equal(sql.calls.at(-1).tabId, 'filter', 'returning from widget restores and reports the visible section');

const plain = mount('welcome-abap');
assert.equal(plain.calls.length, 1);
assert.equal(plain.calls[0].docId, 'welcome-abap', 'untabbed document tracking remains wired');
console.log('PASS: rendered sidebar/in-page/keyboard/SQL widget views publish current presence context');
