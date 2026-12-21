const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const OWNER_ID = '2eafc83d-09cd-4ea6-98a8-9bbb1ebdeb06';

function createHarness(initialHash = '#doc/welcome-abap') {
  const classes = new Map();
  const classList = id => {
    const set = classes.get(id) || new Set();
    classes.set(id, set);
    return {
      add: name => set.add(name),
      remove: name => set.delete(name),
      contains: name => set.has(name),
      toggle: (name, force) => (force ? set.add(name) : set.delete(name))
    };
  };
  const makeEl = id => {
    const attrs = {};
    const events = {};
    return {
      id,
      hidden: id === 'fiStudyPage' || id === 'openFiStudyBtn',
      innerHTML: '',
      textContent: '',
      classList: classList(id),
      events,
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: k => attrs[k] ?? null,
      removeAttribute: k => { delete attrs[k]; },
      addEventListener: (k, fn) => { events[k] = fn; },
      querySelector: sel => (sel === '#fiCopyStatus' ? statusEl : null),
      scrollIntoView() {}
    };
  };
  const statusEl = { textContent: '' };
  const nodes = {
    fiStudyPage: makeEl('fiStudyPage'),
    openFiStudyBtn: makeEl('openFiStudyBtn'),
    appShell: makeEl('appShell'),
    quizModeBtn: makeEl('quizModeBtn')
  };
  const copied = [];
  const peerLeaves = [];
  const titles = [];
  let previewMode = false;
  let previewStudent = null;
  let hash = initialHash;
  const winEvents = {};
  const location = {
    get hash() { return hash; },
    set hash(v) { hash = v; winEvents.hashchange?.(); }
  };
  const window = {
    location,
    addEventListener: (k, fn) => { winEvents[k] = fn; },
    CodeWikiAuth: {
      getCurrentUser: () => null,
      isAdminPreviewMode: () => previewMode,
      getAdminPreviewStudent: () => previewStudent
    },
    CodeWikiApp: {
      getCurrentDocId: () => 'welcome-abap',
      clearDocumentSelection: () => peerLeaves.push('clear'),
      setPageTitle: t => titles.push(t),
      renderEditorCode: code => `<span class="code-line">${code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`
    },
    CodeWikiBoard: { closeIfActive: () => peerLeaves.push('board') },
    CodeWikiAdminMembers: { leave: () => peerLeaves.push('admin') },
    CodeWikiStudy: { leave: () => peerLeaves.push('study') },
    CodeWikiMentoring: { leave: () => peerLeaves.push('mentoring') },
    CodeWikiFoundation: { leave: () => peerLeaves.push('foundation') },
    CodeWikiObjectGame: { leave: () => peerLeaves.push('game') },
    CodeWikiKnowledgeMap: { leave: () => peerLeaves.push('map') }
  };
  const ctx = vm.createContext({
    window,
    document: { getElementById: id => nodes[id] || null },
    navigator: { clipboard: { writeText: async text => copied.push(text) } },
    history: { replaceState: (_a, _b, next) => { hash = next; } },
    setTimeout: fn => { fn(); return 1; },
    clearTimeout() {}
  });
  vm.runInContext(fs.readFileSync('js/fi-study.js', 'utf8'), ctx, { filename: 'js/fi-study.js' });
  return {
    api: ctx.window.CodeWikiFiStudy,
    window,
    nodes,
    statusEl,
    copied,
    peerLeaves,
    titles,
    getHash: () => hash,
    setHash: v => { location.hash = v; },
    setPreview: (on, student = null) => { previewMode = on; previewStudent = student; }
  };
}

(async () => {
  const h = createHarness();
  assert.equal(h.api.OWNER_ID, OWNER_ID);
  assert.equal(h.nodes.openFiStudyBtn.hidden, true);
  assert.equal(h.nodes.fiStudyPage.hidden, true);

  // A grant is valid only in an approved student session or its admin preview.
  for (const user of [
    null,
    { id: 'other-student', role: 'student', status: 'approved', full_name: '다른 학생' },
    { id: 'other-student', role: 'student', status: 'pending', tools: { fi: true } },
    { id: 'other-student', role: 'student', status: 'approved', tools: { fi: 'true', foundation: true } },
    { id: OWNER_ID, role: 'student', status: 'approved', tools: { fi: false } },
    { id: OWNER_ID, role: 'student', status: 'pending', full_name: '이은호' },
    { id: 'admin-1', role: 'admin', status: 'approved', full_name: '관리자' }
  ]) {
    h.api.setUser(user);
    assert.equal(h.nodes.openFiStudyBtn.hidden, true);
    h.setHash('#fi');
    assert.equal(h.nodes.fiStudyPage.hidden, true);
    assert.equal(h.nodes.fiStudyPage.innerHTML, '');
  }

  // An explicit grant overrides the default. Losing it clears the mounted page.
  const granted = { id: 'other-student', role: 'student', status: 'approved', tools: { fi: true, foundation: false } };
  const live = createHarness('#fi');
  live.api.setUser(granted);
  assert.equal(live.nodes.openFiStudyBtn.hidden, false);
  assert.equal(live.nodes.fiStudyPage.hidden, false);
  live.api.setUser({ ...granted, tools: { fi: false } });
  assert.equal(live.nodes.fiStudyPage.innerHTML, '');
  assert.equal(live.nodes.openFiStudyBtn.hidden, true);
  assert.equal(live.getHash(), '#doc/welcome-abap');
  live.api.open();
  assert.equal(live.getHash(), '#doc/welcome-abap');
  live.window.CodeWikiTelemetry = { isMenuEnabled: key => key !== 'page:fi' };
  live.api.setUser(granted);
  let blocked = false;
  live.nodes.openFiStudyBtn.events.click({ preventDefault: () => { blocked = true; } });
  assert.ok(blocked);
  assert.equal(live.getHash(), '#doc/welcome-abap');
  live.setHash('#fi/step4');
  assert.equal(live.nodes.fiStudyPage.hidden, true);
  live.window.CodeWikiTelemetry = null;
  live.window.CodeWikiAuth.getSessionToken = () => '';
  live.api.setUser(granted);
  assert.equal(live.nodes.openFiStudyBtn.hidden, true);
  assert.equal(live.nodes.fiStudyPage.hidden, true);

  // A preview follows the selected student, including the legacy owner default.
  h.setPreview(true, { id: 'other-student', full_name: '다른 학생' });
  h.api.setUser({ id: 'admin-1', role: 'admin', status: 'approved' });
  assert.equal(h.nodes.openFiStudyBtn.hidden, true);

  h.setPreview(true, { id: OWNER_ID, full_name: '이은호' });
  h.api.setUser({ id: 'admin-1', role: 'admin', status: 'approved' });
  assert.equal(h.nodes.openFiStudyBtn.hidden, false, 'admin preview of 이은호 unlocks FI Study');

  // Direct login as 이은호 exposes the sidebar link and all FI steps.
  h.setPreview(false, null);
  h.api.setUser({ id: OWNER_ID, role: 'student', status: 'approved', full_name: '이은호' });
  assert.equal(h.nodes.openFiStudyBtn.hidden, false);
  assert.equal(h.nodes.fiStudyPage.hidden, true);

  for (const click of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
    h.nodes.openFiStudyBtn.events.click({ ...click, preventDefault: assert.fail });
    assert.equal(h.getHash(), '#doc/welcome-abap');
  }
  h.nodes.openFiStudyBtn.events.click({ preventDefault: assert.fail });
  h.setHash('#fi');
  assert.equal(h.getHash(), '#fi');
  assert.equal(h.nodes.fiStudyPage.hidden, false);
  assert.equal(h.nodes.appShell.classList.contains('fi-study-hidden'), true);
  assert.equal(h.titles.at(-1), 'FI 공부');
  assert.match(h.nodes.fiStudyPage.innerHTML, /6단계 · 총 22개 주제/);
  assert.match(h.nodes.fiStudyPage.innerHTML, /Step 1/);
  assert.match(h.nodes.fiStudyPage.innerHTML, /Step 6/);
  assert.match(h.nodes.fiStudyPage.innerHTML, /정리 예정/);
  const tabHref = id => h.nodes.fiStudyPage.innerHTML.match(new RegExp('<a href="([^"]+)"[^>]*data-fi-tab="' + id + '"'))[1];
  assert.equal(tabHref('all'), '#fi');
  for (const stepId of ['step1', 'step2', 'step3', 'step4', 'step5', 'step6']) {
    assert.equal(tabHref(stepId), '#fi/' + stepId);
    assert.equal(h.api.isPageHash(tabHref(stepId)), true);
    assert.ok(h.nodes.fiStudyPage.innerHTML.includes(`data-fi-copy="${stepId}"`), `${stepId} renders AI study prompt copy button`);
    const fresh = createHarness(tabHref(stepId));
    fresh.api.setUser(granted);
    assert.equal(fresh.getHash(), tabHref(stepId));
    assert.equal(fresh.nodes.fiStudyPage.hidden, false);
    assert.ok(fresh.nodes.fiStudyPage.innerHTML.includes('aria-selected="true" data-fi-tab="' + stepId + '"'));
    assert.equal(fresh.nodes.fiStudyPage.innerHTML.match(/data-fi-step=/g).length, 1);
    fresh.api.setUser({ ...granted, tools: { fi: false } });
    assert.equal(fresh.getHash(), '#doc/welcome-abap');
    assert.equal(fresh.nodes.fiStudyPage.innerHTML, '');
  }
  for (const bad of ['#fi2', '#fi/', '#fi/step7', '#fi/step1/extra']) assert.equal(h.api.isPageHash(bad), false);

  // Filter to a single Step tab and verify only that step's topics and AI prompt render + copy works.
  h.setHash(tabHref('step4'));
  assert.match(h.nodes.fiStudyPage.innerHTML, /Document Principle/);
  assert.match(h.nodes.fiStudyPage.innerHTML, /4-4/);
  assert.match(h.nodes.fiStudyPage.innerHTML, /AI 공부 프롬프트/);
  assert.ok(!h.nodes.fiStudyPage.innerHTML.includes('data-fi-step="step1"'), 'step4 tab filters out other steps');
  const copyBtn = { dataset: { fiCopy: 'step4' }, textContent: '프롬프트 복사', classList: { add() {}, remove() {} } };
  h.nodes.fiStudyPage.events.click({ target: { closest: sel => sel === '[data-fi-copy]' ? copyBtn : null } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.copied.length, 1);
  assert.match(h.copied[0], /Step 4\. 전표\(Document\)/);
  assert.match(h.copied[0], /Posting Key/);
  assert.match(h.statusEl.textContent, /Step 4 AI 공부 프롬프트를 복사했습니다/);

  h.setHash(tabHref('step6'));
  assert.match(h.nodes.fiStudyPage.innerHTML, /ACDOCA/);
  assert.match(h.nodes.fiStudyPage.innerHTML, /BAPI_ACC_DOCUMENT_POST/);
  assert.match(h.nodes.fiStudyPage.innerHTML, /Classic Open SQL/);

  // Logout clears DOM and resets #fi route immediately.
  h.api.setUser(null);
  assert.equal(h.nodes.openFiStudyBtn.hidden, true);
  assert.equal(h.nodes.fiStudyPage.hidden, true);
  assert.equal(h.nodes.fiStudyPage.innerHTML, '');
  assert.equal(h.getHash(), '#doc/welcome-abap');

  // Reloading directly on #fi preserves the hash until auth restores 이은호's session.
  const reloadHarness = createHarness('#fi');
  assert.equal(reloadHarness.getHash(), '#fi', 'initial unauthenticated load preserves #fi hash during session restore');
  assert.equal(reloadHarness.nodes.fiStudyPage.hidden, true);
  reloadHarness.api.setUser({ id: OWNER_ID, role: 'student', status: 'approved', full_name: '이은호' });
  assert.equal(reloadHarness.getHash(), '#fi');
  assert.equal(reloadHarness.nodes.fiStudyPage.hidden, false);

  // Static wiring checks.
  const html = fs.readFileSync('index.html', 'utf8');
  assert.match(html, /<a [^>]*href="#fi"[^>]*id="openFiStudyBtn"[^>]*hidden/);
  assert.match(html, /id="fiStudyPage"[^>]*hidden/);
  const css = fs.readFileSync('css/style.css', 'utf8');
  assert.match(css, /#fiStudyPage\[hidden\][\s\S]*display:\s*none\s*!important/, 'fiStudyPage[hidden] must override .fi-study-page display:flex');
  assert.match(fs.readFileSync('js/auth.js', 'utf8'), /CodeWikiFiStudy\?\.setUser\?\.\(user\)/);
  assert.ok(fs.readFileSync('js/fi-study.js','utf8').includes("registerPage('fi', route)"));

  console.log('PASS: FI Study grants, revocation, legacy default, menu locks, prompt copy, admin preview and logout cleanup');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
