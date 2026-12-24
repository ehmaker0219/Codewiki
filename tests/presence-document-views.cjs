const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(file, 'utf8');
const data = { window: {} };
for (const name of ['data', 'class-notes', 'exam-reviews', 'error-guide', 'textbook']) vm.runInNewContext(read(`js/${name}.js`), data);
const app = read('js/app.js');
const start = app.indexOf('    if (hasSectionTabs || hasSyntaxModes) {');
const end = app.indexOf('    const suggestDocEditBtn', start);
assert.ok(start >= 0 && end > start);

// Execute the actual view-switching block: clicks, keyboard, sidebar/search routing,
// and SQL widget views must all publish the view that is rendered.
function mount(id) {
  const doc = data.window.WIKI_DOCS[id];
  const calls = [];
  const node = dataset => ({ dataset, events: {}, classList: { toggle() {} },
    addEventListener(type, fn) { this.events[type] = fn; },
    setAttribute() {}, querySelector: () => null, focus() {} });
  const tabs = (doc.sidebarTabs ? [] : doc.sectionTabs || []).map(t => node({ docTab: t.id }));
  if (tabs.length && !doc.hideAllTab) tabs.unshift(node({ docTab: 'all' }));
  const modes = (doc.syntaxModes || []).map(m => node({ docMode: m.id }));
  const sections = (doc.sections || []).map(s => node({ sectionTab: s.tab, sectionMode: s.mode }));
  const tocSlot = () => ({ append(el) { el.parentElement = this; } });
  const defaultTocSlot = tocSlot();
  const tocCard = { parentElement: defaultTocSlot };
  const tocLinks = sections.map((s, i) => ({ getAttribute: () => `sec-${i + 1}`, hidden: false }));
  sections.forEach((section, i) => {
    section.tocSlot = doc.sections[i].tocAfter ? tocSlot() : null;
    section.querySelector = selector => selector === '[data-section-toc-slot]' ? section.tocSlot : null;
  });
  const panels = (doc.syntaxModes || []).filter(m => m.widgetId)
    .map(m => node({ modePanel: m.id, lazyWidgetId: m.widgetId }));
  const article = node({});
  article.querySelectorAll = sel => sel.startsWith('.doc-tab-btn') ? tabs
    : sel.startsWith('.doc-syntax-btn') ? modes : sel.startsWith('.doc-mode-widget-panel') ? panels : sections;
  article.querySelector = () => node({});
  const ctx = {
    closeWikiPreview() { ctx.previewClosed = true; },
    doc, articleContainer: article, sections: doc.sections || [],
    hasSectionTabs: Boolean(doc.sectionTabs?.length), hasSyntaxModes: Boolean(doc.syntaxModes?.length),
    initialMode: doc.defaultSyntaxMode || null, syntaxModeMap: new Map((doc.syntaxModes || []).map(m => [m.id, m])),
    activeDocTabs: new Map(), activeDocModes: new Map(),
    appShell: node({}), tocCardWrap: tocCard, tocList: { querySelectorAll: () => tocLinks }, syncSidebarTabs() {}, syncSqlSidebarActive() {},
    document: { getElementById: id => id === 'documentTocSlot' ? defaultTocSlot : /^sec-\d+$/.test(id) ? sections[Number(id.slice(4)) - 1] : null },
    window: { location: { hash: `#doc/${id}` }, CodeWikiTelemetry: {
      trackDocView: (docId, title, view) => calls.push({ docId, title, ...view })
    } },
    history: { pushState(_state, _title, hash) { ctx.window.location.hash = hash; }, replaceState(_state, _title, hash) { ctx.window.location.hash = hash; } }
  };
  vm.runInNewContext(app.slice(app.indexOf('  function documentPath('), app.indexOf('  const pageRoutes')) + app.slice(start, end), ctx);
  ctx.previewClosed = false;
  return { calls, tabs, modes, article, panels, sections, ctx, tocCard, defaultTocSlot, tocLinks };
}

const errorGuide = mount('abap-error-guide');
const editorIntro = errorGuide.sections.find(section => section.tocSlot && section.dataset.sectionTab === 'editor');
const dumpIntro = errorGuide.sections.find(section => section.tocSlot && section.dataset.sectionTab === 'dump');
assert.equal(errorGuide.tocCard.parentElement, editorIntro.tocSlot, 'Editor TOC follows its screenshots and reading steps');
errorGuide.article._applyDocView('dump');
assert.ok(errorGuide.ctx.previewClosed, 'a tab switch dismisses previews even without a hashchange');
assert.equal(errorGuide.tocCard.parentElement, dumpIntro.tocSlot, 'Short Dump TOC follows its reading guide');
errorGuide.tocLinks.forEach((link, i) => assert.equal(link.hidden, errorGuide.sections[i].dataset.sectionTab !== 'dump'));
errorGuide.article._applyDocView('message');
assert.equal(errorGuide.calls.at(-1).tabId, 'editor', 'a retired category falls back to Editor');
assert.equal(errorGuide.tocCard.parentElement, editorIntro.tocSlot, 'retired category links keep the TOC visible in the default view');
errorGuide.article._applyDocView('dump');
assert.equal(errorGuide.tocCard.parentElement, dumpIntro.tocSlot, 'returning through navigation preserves the same TOC node');
errorGuide.article._applyDocView('editor');
assert.equal(errorGuide.tocCard.parentElement, editorIntro.tocSlot, 'returning to Editor restores its position after the reading steps');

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

// Every generated tab (including card tabs and SQL syntax modes) exposes the
// destination before any click. Opening a new tab must leave this view intact.
const click = (node, props = {}) => {
  let prevented = false;
  node.events.click({ preventDefault() { prevented = true; }, ...props });
  return prevented;
};
assert.ok(!/<button[^>]+class="doc-(?:syntax|tab)-btn/.test(app));
for (const doc of Object.values(data.window.WIKI_DOCS).filter(doc => doc.sectionTabs?.length && !doc.sidebarTabs)) {
  const { tabs, modes, ctx, calls } = mount(doc.id);
  const hash = ctx.window.location.hash;
  for (const link of [...tabs, ...modes]) {
    const {docMode, docTab} = link.dataset;
    const mode = doc.syntaxModes?.find(m => m.id === (docMode || doc.defaultSyntaxMode));
    const tab = mode?.widgetId ? null : docTab || calls[0].tabId;
    assert.equal(link.href, ['#doc', doc.id, mode?.id, tab].filter(Boolean).join('/'));
    for (const mods of [{ctrlKey:true},{metaKey:true},{altKey:true},{shiftKey:true},{button:1},{button:2},{defaultPrevented:true}]) {
      assert.equal(click(link, mods), false, link.href);
    }
  }
  assert.equal(ctx.window.location.hash, hash);
  assert.equal(calls.length, 1);
}

const review = mount('basic-session-review');
assert.ok(click(review.tabs.find(b => b.dataset.docTab === 'review')));
assert.equal(review.calls.at(-1).tabId, 'review', 'in-page click reports the new view without a hash change');
assert.equal(review.ctx.window.location.hash, '#doc/basic-session-review/review');
let prevented = false;
review.tabs.find(b => b.dataset.docTab === 'review').events.keydown({ key: 'ArrowRight', preventDefault() { prevented = true; } });
assert.ok(prevented);
assert.equal(review.ctx.window.location.hash, '#doc/basic-session-review/solution');
assert.equal(review.calls.at(-1).tabId, 'solution', 'keyboard tab switches are reported too');
review.tabs.find(b => b.dataset.docTab === 'review').events.keydown({ key:' ', preventDefault() {} });
assert.equal(review.calls.at(-1).tabId, 'review', 'Space retains button-like tab activation');

const sql = mount('abap-sql-guide');
sql.article._applyDocView('filter', 'new');
assert.equal(sql.calls.at(-1).tabId, 'filter');
assert.equal(sql.ctx.window.location.hash, '#doc/abap-sql-guide/new/filter');
assert.equal(sql.calls.at(-1).modeId, 'new');
assert.equal(sql.modes.find(b => b.dataset.docMode === 'classic').href, '#doc/abap-sql-guide/classic/filter');
assert.equal(sql.tabs.find(b => b.dataset.docTab === 'join').href, '#doc/abap-sql-guide/new/join');
click(sql.modes.find(b => b.dataset.docMode === 'practice'));
assert.equal(sql.calls.at(-1).modeId, 'practice', 'widget early-return still reports presence');
assert.equal(sql.calls.at(-1).tabId, undefined, 'widget does not report the hidden previous section tab');
assert.equal(sql.panels[0].hidden, false);
assert.equal(sql.ctx.window.location.hash, '#doc/abap-sql-guide/practice');
click(sql.modes.find(b => b.dataset.docMode === 'classic'));
assert.equal(sql.calls.at(-1).modeId, 'classic');
assert.equal(sql.calls.at(-1).tabId, 'filter', 'returning from widget restores and reports the visible section');
assert.equal(sql.tabs.find(b => b.dataset.docTab === 'join').href, '#doc/abap-sql-guide/classic/join');
sql.ctx.window.CodeWikiTelemetry.isMenuEnabled = (doc, tab, mode) => !(tab === 'filter' && mode === 'new');
sql.article._applyDocView('filter', 'classic');
assert.equal(sql.modes.find(b => b.dataset.docMode === 'new').href, '#doc/abap-sql-guide/new/select', 'mode link skips a locked subsection');

const plain = mount('welcome-abap');
assert.equal(plain.calls.length, 1);
assert.equal(plain.calls[0].docId, 'welcome-abap', 'untabbed document tracking remains wired');
console.log('PASS: rendered sidebar/in-page/keyboard/SQL widget views publish current presence context');
