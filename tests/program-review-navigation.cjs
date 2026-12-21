const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(file, 'utf8');
const html = read('index.html');
const app = read('js/app.js');
const auth = read('js/auth.js');
const nodes = new Map();
let links = [], writes = 0;
function node(id) {
  const classes = new Set(), attrs = new Map();
  const value = { id, hidden: true, dataset: {},
    classList: { toggle(k, on) { if (on) classes.add(k); else classes.delete(k); }, contains: k => classes.has(k) },
    setAttribute: (k, v) => attrs.set(k, v), removeAttribute: k => attrs.delete(k), attributes: attrs,
    closest: () => nodes.get('sbProgramReviewGroup') };
  nodes.set(id, value);
  return value;
}
const group = node('sbProgramReviewGroup');
group.open = /<details[^>]*id="sbProgramReviewGroup"[^>]*\bopen\b/.test(html);
const container = node('programReviewLinks');
let markup = '';
Object.defineProperty(container, 'innerHTML', {
  get: () => markup,
  set(value) {
    writes++; markup = value;
    links = [...value.matchAll(/<a\b[^>]*id="([^"]+)"[^>]*data-doc="([^"]+)"/g)].map(([, id, doc]) => {
      const link = node(id); link.dataset.doc = doc; return link;
    });
  }
});
container.querySelectorAll = () => links;
const context = { window: {}, document: { getElementById: id => nodes.get(id), querySelectorAll: () => links } };
for (const name of ['data', 'class-notes', 'exam-reviews', 'program-review']) {
  vm.runInNewContext(read(`js/${name}.js`), context);
}
const catalog = context.window.CodeWikiProgramReview;
const docs = context.window.WIKI_DOCS;
const ids = ['basic-session-review', 'exam-2026-12-01', 'exam-2026-11-30-2'];
assert.match(html, /id="sbProgramReviewGroup"/);
assert.match(html, /id="programReviewLinks"/);
assert.ok(!html.includes('id="sbBasicSessionItem"'), 'review links have one metadata-driven source');
const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
assert.ok(scripts.indexOf('js/program-review.js') > scripts.indexOf('js/exam-reviews.js'));
for (const consumer of ['js/app.js', 'js/admin-insights.js', 'js/telemetry.js', 'js/auth.js']) {
  assert.ok(scripts.indexOf('js/program-review.js') < scripts.indexOf(consumer));
}
assert.deepEqual(Array.from(catalog.getDocuments(), d => d.id), ids);
catalog.syncSidebar({ canView: true, enforceLocks: true, flags: { programReviewTabs: { [ids[0]]: false } } });
assert.equal(links[0].hidden, true);
assert.equal(links[1].hidden, false);
assert.equal(links[2].hidden, false, 'Exam 1-2 joins the sidebar without inheriting the original review lock');
assert.equal(group.hidden, false);
const before = writes;
catalog.syncSidebar();
assert.equal(writes, before, 'unchanged runtime refresh retains sidebar nodes and focus');

// Future reviews join both the navigation and flag catalog without editing a list.
docs['exam-future'] = { id: 'exam-future', title: '12/03 <img src=x onerror=alert(1)>', programReview: true, studentOnly: true };
docs['not-a-review'] = { id: 'not-a-review', title: 'Other menu', studentOnly: true };
docs['unsafe'] = { id: '../unsafe', title: 'Invalid route', programReview: true };
catalog.syncSidebar();
assert.deepEqual(Array.from(catalog.getDocuments(), d => d.id), [...ids, 'exam-future']);
assert.equal(links.at(-1).hidden, false, 'a new review is available by default');
assert.ok(markup.includes('&lt;img') && !markup.includes('<img'), 'review titles stay inert');
assert.equal(catalog.isEnabled('not-a-review', { programReviewTabs: { 'not-a-review': false }, sqlGuide: false }), true);
assert.equal(catalog.isEnabled(ids[0], { basicSession: false }), false, 'legacy lock preserved for the original review');
assert.equal(catalog.isEnabled(ids[1], { basicSession: false }), false);
assert.equal(catalog.isEnabled(ids[2], { basicSession: false }), true, 'new exam does not inherit the retired shared lock');
assert.equal(catalog.isEnabled('exam-future', { basicSession: false }), true, 'legacy shared lock does not lock future tabs');
assert.equal(catalog.isEnabled(ids[0], { basicSession: false, programReviewTabs: {} }), true, 'migrated map overrides retired shared flag');
assert.equal(catalog.isEnabled(ids[0], { programReviewTabs: { [ids[0]]: 'false' } }), true, 'only boolean false is a lock');
const snapshot = catalog.getTabFlags({ programReviewTabs: { [ids[0]]: false } });
snapshot[ids[0]] = true;
assert.equal(catalog.isEnabled(ids[0], { programReviewTabs: { [ids[0]]: false } }), false);
const locked = { programReviewTabs: Object.fromEntries([...ids, 'exam-future'].map(id => [id, false])) };
catalog.syncSidebar({ flags: locked });
assert.equal(group.hidden, true, 'empty locked parent disappears');
catalog.syncSidebar({ canView: true, enforceLocks: false });
assert.ok(links.every(link => !link.hidden), 'admin preview retains all reviews');
catalog.syncSidebar({ canView: false });
assert.ok(group.hidden && links.every(link => link.hidden), 'logout hides dynamic reviews');

// Active state remains correct when navigating among dynamically created links.
catalog.syncSidebar({ canView: true, enforceLocks: false });
const nav = { ...context, currentDocId: 'exam-future' };
vm.createContext(nav);
vm.runInContext(app.slice(app.indexOf('  function syncProgramReviewSidebar()'), app.indexOf('  // 좌측 고정 사이드바')), nav);
vm.runInContext('syncProgramReviewSidebar()', nav);
const futureLink = links.find(link => link.dataset.doc === 'exam-future');
assert.equal(futureLink.classList.contains('active'), true);
assert.equal(futureLink.attributes.get('aria-current'), 'page');
assert.equal(group.open, true);
group.open = false;
nav.currentDocId = ids[0];
vm.runInContext('syncProgramReviewSidebar()', nav);
assert.equal(group.open, false, 'highlighting a review respects a collapsed group');
assert.equal(links[0].classList.contains('active'), true);
assert.equal(futureLink.attributes.has('aria-current'), false);

// Direct URLs, inline links and search share the same document access guard.
let role = 'student', preview = false;
const access = { window: {
  CodeWikiAuth: { getCurrentUser: () => ({ role }), isAdminPreviewMode: () => preview },
  CodeWikiTelemetry: { isProgramReviewEnabled: id => catalog.isEnabled(id, { programReviewTabs: { [ids[0]]: false, 'exam-future': false } }) }
} };
vm.createContext(access);
vm.runInContext(app.slice(app.indexOf('  function isDocAccessible(doc)'), app.indexOf('  let pendingNavigation')), access);
for (const [id, expected] of [[ids[0], false], [ids[1], true], ['exam-future', false], ['not-a-review', true]]) {
  access.doc = docs[id];
  assert.equal(vm.runInContext('isDocAccessible(doc)', access), expected);
}
role = 'admin'; access.doc = docs['exam-future'];
assert.equal(vm.runInContext('isDocAccessible(doc)', access), false);
preview = true;
assert.equal(vm.runInContext('isDocAccessible(doc)', access), true);

// Authentication delegates role visibility for every current and future review.
const visibility = auth.slice(auth.indexOf('    const isApprovedStudent ='), auth.indexOf("    const sqlGuide = document.getElementById('sbSqlGuideItem');"));
for (const [user, previewing, visible] of [
  [{ role:'student', status:'approved' }, false, true],
  [{ role:'student', status:'pending' }, false, false],
  [{ role:'admin', status:'approved' }, false, false],
  [{ role:'admin', status:'approved' }, true, true], [null, false, false]
]) {
  catalog.syncSidebar({ flags: {} });
  vm.runInNewContext(visibility, { ...context, user, previewing });
  assert.equal(group.hidden, !visible);
  assert.ok(links.every(link => link.hidden === !visible));
}

// A runtime lock redirects only the current locked review, including deep/legacy routes.
const telemetry = read('js/telemetry.js'), opened = [];
const runtime = { session: { role:'student' }, DEFAULT_FLAGS: {},
  runtimeState: { feature_flags: { programReviewTabs: { [ids[0]]:false, 'exam-future':false }, dataGame:false, study:false, sqlGuide:false } },
  window: { location:{hash:'#doc/exam-future/details'}, WIKI_DOCS:docs,
    WIKI_DOC_REDIRECTS:{ 'old-review': 'exam-future' }, CodeWikiProgramReview:catalog,
    CodeWikiApp:{openDoc: id => opened.push(id)} },
  history: { replaceState(_a,_b,hash) { runtime.window.location.hash = hash; } }
};
vm.createContext(runtime);
vm.runInContext(telemetry.slice(telemetry.indexOf('  const featurePages ='), telemetry.indexOf('  let session =')), runtime);
vm.runInContext(telemetry.slice(telemetry.indexOf('  function featureForHash('), telemetry.indexOf('  function resolveCurrentContext(')), runtime);
vm.runInContext(telemetry.slice(telemetry.indexOf('  function applyFeatureFlags()'), telemetry.indexOf('  function renderSpotlight()')), runtime);
const apply = () => vm.runInContext('applyFeatureFlags()', runtime);
for (const hash of ['#doc/exam-future/details','#doc/old-review','#doc/basic-session-review']) {
  runtime.window.location.hash = hash; apply();
  assert.equal(runtime.window.location.hash, '#doc/welcome-abap');
  assert.equal(opened.at(-1), 'welcome-abap');
}
for (const hash of ['#doc/exam-2026-12-01', '#doc/not-a-review', '#data-game', '#study', '#map', '#doc/abap-sql-guide/classic']) {
  runtime.window.location.hash = hash; const count = opened.length; apply();
  assert.equal(opened.length, count, `${hash} stays available`);
}
runtime.session.role = 'admin'; runtime.window.location.hash = '#doc/exam-future'; apply();
assert.equal(runtime.window.location.hash, '#doc/exam-future');
console.log('PASS: metadata-driven review catalog/navigation, future tabs, independent locks, legacy migration, role/preview isolation and live deep-link blocking');
