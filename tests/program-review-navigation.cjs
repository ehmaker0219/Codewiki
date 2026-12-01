const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const app = read('js/app.js');
const auth = read('js/auth.js');

// Both reviews are sibling routes, and content is available before link/search enrichment.
const menu = html.match(/<details[^>]+id="sbProgramReviewGroup"[\s\S]*?<\/details>/)?.[0];
assert.ok(menu, 'Program Review sidebar group exists');
for (const [id, label] of [['basic-session-review', '11/26 Basic Session'], ['exam-2026-12-01', '11/30 Exam 1-1']]) {
  assert.match(menu, new RegExp(`<a[^>]+href="#doc/${id}"[^>]+data-doc="${id}"[^>]*>[\\s\\S]*?<span>${label}</span>[\\s\\S]*?</a>`));
}
const scripts = [...html.matchAll(/<script src="([^"?]+)/g)].map(match => match[1]);
const examScript = scripts.indexOf('js/exam-reviews.js');
assert.ok(examScript > scripts.indexOf('js/class-notes.js'));
for (const file of ['js/textbook.js', 'js/example-notes.js', 'js/learning-tools.js']) {
  assert.ok(examScript < scripts.indexOf(file), `Exam content precedes ${file}`);
}

// Switching between reviews updates both visual and accessible active state.
const group = { open: false };
function makeLink(id) {
  const classes = new Set();
  const attributes = new Map();
  return {
    dataset: { doc: id }, attributes,
    classList: { toggle(name, on) { if (on) classes.add(name); else classes.delete(name); }, contains: name => classes.has(name) },
    setAttribute(name, value) { attributes.set(name, value); },
    removeAttribute(name) { attributes.delete(name); },
    closest: () => group
  };
}
const links = [makeLink('basic-session-review'), makeLink('exam-2026-12-01')];
const nav = {
  currentDocId: 'exam-2026-12-01',
  document: { querySelectorAll: () => links }
};
vm.createContext(nav);
vm.runInContext(app.slice(app.indexOf('  function syncProgramReviewSidebar()'), app.indexOf('  // 좌측 고정 사이드바')), nav);
vm.runInContext('syncProgramReviewSidebar()', nav);
assert.equal(group.open, true, 'Entering the exam opens its sidebar group');
assert.equal(links[1].classList.contains('active'), true);
assert.equal(links[1].attributes.get('aria-current'), 'page');
assert.equal(links[0].classList.contains('active'), false);
nav.currentDocId = 'basic-session-review';
vm.runInContext('syncProgramReviewSidebar()', nav);
assert.equal(links[0].classList.contains('active'), true);
assert.equal(links[1].attributes.has('aria-current'), false, 'Old route loses accessible active state');

// Shared feature gating must apply to direct links, not just sidebar CSS.
let role = 'student', previewing = false, enabled = true;
const access = {
  window: {
    CodeWikiAuth: { getCurrentUser: () => ({ role }), isAdminPreviewMode: () => previewing },
    CodeWikiTelemetry: { isFeatureEnabled: key => key === 'basicSession' ? enabled : true }
  }
};
vm.createContext(access);
vm.runInContext(app.slice(app.indexOf('  function isDocAccessible(doc)'), app.indexOf('  let pendingNavigation')), access);
const docs = [
  { id: 'basic-session-review', studentOnly: true },
  { id: 'exam-2026-12-01', studentOnly: true, programReview: true },
  { id: 'future-program-review', studentOnly: true, programReview: true }
];
for (const doc of docs) {
  access.doc = doc;
  role = 'student'; enabled = true;
  assert.equal(vm.runInContext('isDocAccessible(doc)', access), true);
  enabled = false;
  assert.equal(vm.runInContext('isDocAccessible(doc)', access), false, `${doc.id} respects shared disabled flag`);
  role = 'admin'; previewing = false;
  assert.equal(vm.runInContext('isDocAccessible(doc)', access), false, `${doc.id} stays out of admin workspace`);
  previewing = true;
  assert.equal(vm.runInContext('isDocAccessible(doc)', access), true, 'Admin preview follows existing student-review behavior');
  previewing = false;
}

// Auth role changes hide both children and do not leave an empty parent visible.
const visibilitySource = auth.slice(auth.indexOf('    const isApprovedStudent ='), auth.indexOf("    const sqlGuide = document.getElementById('sbSqlGuideItem');"));
function visibleMenu(user, preview, missing = []) {
  const nodes = new Map(['sbThinkingFlowItem', 'sbProgramCatalogItem', 'sbBasicSessionItem', 'sbExamReviewItem', 'sbProgramReviewGroup']
    .filter(id => !missing.includes(id)).map(id => [id, { hidden: true }]));
  vm.runInNewContext(visibilitySource, { user, previewing: preview, document: { getElementById: id => nodes.get(id) || null } });
  return nodes;
}
for (const [user, preview, hidden] of [
  [{ role: 'student', status: 'approved' }, false, false],
  [{ role: 'student', status: 'pending' }, false, true],
  [{ role: 'admin', status: 'approved' }, false, true],
  [{ role: 'admin', status: 'approved' }, true, false],
  [null, false, true]
]) {
  const nodes = visibleMenu(user, preview);
  for (const id of ['sbBasicSessionItem', 'sbExamReviewItem', 'sbProgramReviewGroup']) assert.equal(nodes.get(id).hidden, hidden);
}
assert.equal(visibleMenu({ role: 'student', status: 'approved' }, false, ['sbBasicSessionItem', 'sbExamReviewItem']).get('sbProgramReviewGroup').hidden, true);

// Runtime flag updates also redirect a review that is already open.
const telemetry = read('js/telemetry.js');
const openedDocs = [];
const classes = new Set();
const runtime = {
  session: { role: 'student' },
  runtimeState: { feature_flags: { basicSession: true } },
  DEFAULT_FLAGS: { basicSession: true },
  FLAG_KEYS: ['basicSession'],
  clearFeatureFlagClasses() { classes.clear(); },
  document: {
    body: { classList: { add: value => classes.add(value), remove: value => classes.delete(value) } },
    getElementById: () => null
  },
  window: {
    location: { hash: '#doc/exam-2026-12-01' },
    WIKI_DOCS: { 'exam-2026-12-01': { programReview: true } },
    WIKI_DOC_REDIRECTS: { 'old-exam-route': 'exam-2026-12-01' },
    CodeWikiApp: { openDoc: id => openedDocs.push(id) }
  },
  history: { replaceState(_state, _title, hash) { runtime.window.location.hash = hash; } }
};
vm.createContext(runtime);
vm.runInContext(telemetry.slice(telemetry.indexOf('  function applyFeatureFlags()'), telemetry.indexOf('  function renderSpotlight()')), runtime);
const applyFlags = () => vm.runInContext('applyFeatureFlags()', runtime);
applyFlags();
assert.equal(openedDocs.length, 0, 'Enabled review stays open');
runtime.runtimeState.feature_flags.basicSession = false;
applyFlags();
assert.equal(runtime.window.location.hash, '#doc/welcome-abap', 'Disabling Program Review redirects the current exam view');
assert.equal(openedDocs.at(-1), 'welcome-abap');
assert.equal(classes.has('cw-flag-off-basicSession'), true);
for (const hash of ['#doc/basic-session-review', '#doc/exam-2026-12-01/insights', '#doc/old-exam-route']) {
  runtime.window.location.hash = hash;
  applyFlags();
  assert.equal(runtime.window.location.hash, '#doc/welcome-abap', `${hash} respects runtime disabling`);
}
for (const hash of ['#doc/unknown', '#doc/basic-session-review-extra', '#doc/', '#study', '#doc/%', '']) {
  runtime.window.location.hash = hash;
  const before = openedDocs.length;
  applyFlags();
  assert.equal(openedDocs.length, before, `Unrelated or unrecognized route ${hash} is left alone`);
}
runtime.window.location.hash = '#data-game';
runtime.runtimeState.feature_flags.dataGame = false;
applyFlags();
assert.equal(runtime.window.location.hash, '#doc/welcome-abap', 'Existing non-review feature disabling is unaffected');
runtime.session.role = 'admin';
runtime.window.location.hash = '#doc/exam-2026-12-01';
applyFlags();
assert.equal(runtime.window.location.hash, '#doc/exam-2026-12-01', 'Student flags do not interrupt admin preview');
assert.equal(classes.size, 0);

console.log('PASS: Program Review routes, content load order, active sidebar, shared feature gate, role visibility and runtime disabling');
