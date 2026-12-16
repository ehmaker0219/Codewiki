const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const OWNER_ID = '2eafc83d-09cd-4ea6-98a8-9bbb1ebdeb06';
const ADMIN_ID = 'a56f9325-c658-4be4-893a-4b2c1fd0a1f5';

function makeClassList(initial = []) {
  const set = new Set(initial);
  return {
    add: (...cls) => cls.forEach(c => set.add(c)),
    remove: (...cls) => cls.forEach(c => set.delete(c)),
    toggle: (c, force) => {
      const next = force === undefined ? !set.has(c) : Boolean(force);
      if (next) set.add(c);
      else set.delete(c);
      return next;
    },
    contains: c => set.has(c)
  };
}

function makeElement(id = '') {
  return {
    id,
    hidden: id === 'foundationPage' || id === 'openFoundationBtn',
    innerHTML: '',
    textContent: '',
    dataset: {},
    style: {},
    events: {},
    classList: makeClassList(),
    addEventListener(type, fn) { this.events[type] = fn; },
    replaceChildren() { this.innerHTML = ''; this.textContent = ''; },
    querySelector(sel) {
      if (sel === '#foundationCopyStatus') return this._statusEl ??= makeElement('foundationCopyStatus');
      return null;
    },
    querySelectorAll() { return []; },
    remove() {}
  };
}

function createHarness(initialHash = '#doc/welcome-abap') {
  const nodes = {
    foundationPage: makeElement('foundationPage'),
    openFoundationBtn: makeElement('openFoundationBtn'),
    appShell: makeElement('appShell'),
    quizModeBtn: makeElement('quizModeBtn')
  };
  const winEvents = {};
  const location = { hash: initialHash };
  let sessionToken = 'valid-token';
  const copied = [];
  const peerLeaves = [];

  const ctx = vm.createContext({
    history: {
      replaceState(_s, _t, hash) { location.hash = hash; }
    },
    navigator: {
      clipboard: {
        writeText: async text => { copied.push(text); }
      }
    },
    window: {
      location,
      scrollTo() {},
      addEventListener(type, fn) { winEvents[type] = fn; },
      CodeWikiAuth: {
        getCurrentUser: () => null,
        getSessionToken: () => sessionToken
      },
      CodeWikiApp: {
        getCurrentDocId: () => 'welcome-abap',
        renderEditorCode: raw => String(raw).split('\n').map((line, i) =>
          `<span class="sap-code-line"><span class="sap-code-number" aria-hidden="true">${i + 1}</span><span class="sap-code-source">${line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span></span>`
        ).join('\n')
      },
      CodeWikiBoard: { closeIfActive() { peerLeaves.push('board'); } },
      CodeWikiAdminMembers: { leave() { peerLeaves.push('admin'); } },
      CodeWikiStudy: { leave() { peerLeaves.push('study'); } },
      CodeWikiMentoring: { leave() { peerLeaves.push('mentoring'); } },
      CodeWikiObjectGame: { leave() { peerLeaves.push('object-game'); } },
      CodeWikiKnowledgeMap: { leave() { peerLeaves.push('map'); } }
    },
    document: {
      getElementById: id => nodes[id] || null,
      querySelectorAll: () => [],
      createElement: () => makeElement()
    },
    setTimeout,
    clearTimeout
  });

  vm.runInContext(fs.readFileSync('js/foundation.js', 'utf8'), ctx);
  return {
    api: ctx.window.CodeWikiFoundation,
    nodes,
    location,
    copied,
    peerLeaves,
    fireHashchange: () => winEvents.hashchange?.(),
    setToken: next => { sessionToken = next; }
  };
}

(async () => {
  // 1. Strict owner-only gating
  const h = createHarness('#doc/welcome-abap');
  assert.equal(h.api.OWNER_ID, OWNER_ID);
  assert.equal(h.nodes.openFoundationBtn.hidden, true);
  assert.equal(h.nodes.foundationPage.hidden, true);

  const deniedUsers = [
    null,
    { id: OWNER_ID, role: 'student', status: 'pending' },
    { id: OWNER_ID, role: 'admin', status: 'approved' },
    { id: ADMIN_ID, role: 'admin', status: 'approved' },
    { id: '00000000-0000-4000-8000-000000000099', role: 'student', status: 'approved', full_name: '다른학생' }
  ];
  for (const user of deniedUsers) {
    h.api.setUser(user);
    assert.equal(h.nodes.openFoundationBtn.hidden, true);
    assert.equal(h.nodes.foundationPage.hidden, true);
    assert.equal(h.nodes.appShell.classList.contains('foundation-hidden'), false);
    h.location.hash = '#foundation';
    h.fireHashchange();
    assert.equal(h.nodes.foundationPage.hidden, true);
    assert.equal(h.nodes.foundationPage.innerHTML, '');
  }

  // Missing token must fail closed even for owner
  h.setToken('');
  h.api.setUser({ id: OWNER_ID, role: 'student', status: 'approved', full_name: '이은호' });
  assert.equal(h.nodes.openFoundationBtn.hidden, true);
  assert.equal(h.nodes.foundationPage.hidden, true);

  // Valid owner session unlocks sidebar button and #foundation page
  h.setToken('live-owner-token');
  h.location.hash = '#doc/welcome-abap';
  h.api.setUser({ id: OWNER_ID, role: 'student', status: 'approved', full_name: '이은호' });
  assert.equal(h.nodes.openFoundationBtn.hidden, false);
  assert.equal(h.nodes.foundationPage.hidden, true);

  h.nodes.openFoundationBtn.events.click();
  assert.equal(h.location.hash, '#foundation');
  h.fireHashchange();
  assert.equal(h.nodes.foundationPage.hidden, false);
  assert.equal(h.nodes.appShell.classList.contains('foundation-hidden'), true);
  assert.equal(h.nodes.openFoundationBtn.classList.contains('active'), true);
  assert.deepEqual(h.peerLeaves, ['board', 'admin', 'study', 'mentoring', 'object-game', 'map']);
  assert.match(h.nodes.foundationPage.innerHTML, /파운데이션/);
  assert.match(h.nodes.foundationPage.innerHTML, /전체 복사 코드/);
  assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /통합 템플릿|REPORT zabap/);

  // Full copy assembles the default flow; feature declarations copy separately.
  const copy = async id => {
    const button = makeElement('copy-' + id);
    button.textContent = '복사';
    button.dataset.copyTarget = id;
    h.nodes.foundationPage.events.click({
      target: { closest: sel => sel === '[data-copy-target]' ? button : null }
    });
    await new Promise(resolve => setImmediate(resolve));
    return button;
  };
  const fullButton = await copy('full');
  const fullCode = h.copied[0];
  assert.match(fullCode, /TYPES: BEGIN OF ts_data,/);
  assert.match(fullCode, /TYPES: BEGIN OF ts_output,/);
  assert.match(fullCode, /DATA gs_data LIKE LINE OF gt_data\./);
  assert.match(fullCode, /DATA gs_output LIKE LINE OF gt_output\./);
  assert.match(fullCode, /go_columns TYPE REF TO cl_salv_columns\./);
  assert.ok(fullCode.indexOf('go_columns TYPE REF TO') < fullCode.indexOf('INITIALIZATION.'));
  for (const event of ['INITIALIZATION.', 'AT SELECTION-SCREEN.', 'START-OF-SELECTION.']) {
    assert.equal(fullCode.split(event).length - 1, 1, event + ' appears once');
  }
  assert.match(fullCode, /START-OF-SELECTION\.[\s\S]*SELECT carrid connid fldate[\s\S]*LOOP AT gt_data[\s\S]*go_salv->display\( \)\./);
  assert.doesNotMatch(fullCode, /rt_carr|gv_begda|REPORT /);
  assert.equal(fullButton.textContent, '복사됨');
  assert.equal(fullButton.disabled, false);
  await copy('range-declarations');
  assert.match(h.copied[1], /DATA rt_carr TYPE RANGE OF scarr-carrid\./);
  assert.doesNotMatch(h.copied[1], /APPEND/);
  await copy('range');
  assert.match(h.copied[2], /APPEND rs_carr TO rt_carr\./);
  assert.doesNotMatch(h.copied[2], /DATA /);
  await copy('year-declarations');
  assert.match(h.copied[3], /gv_begda TYPE sy-datum/);
  await copy('year');
  assert.match(h.copied[4], /'0101' INTO gv_begda\./);
  assert.doesNotMatch(h.copied[4], /DATA /);
  await copy('salv-declarations');
  assert.match(h.copied[5], /go_salv\s+TYPE REF TO cl_salv_table/);
  await copy('salv');
  assert.match(h.copied[6], /t_table\s+= gt_output\./);
  assert.doesNotMatch(h.copied[6], /TYPE REF TO/);
  await copy('unknown');
  assert.equal(h.copied.length, 7, 'unknown targets do not copy');

  // 3b. Switch to Screen Program (Module Pool) mode and verify OK_CODE / PBO / PAI / Dialog snippets
  const switchMode = mode => {
    const modeBtn = makeElement('mode-' + mode);
    modeBtn.dataset.foundationMode = mode;
    h.nodes.foundationPage.events.click({
      target: { closest: sel => sel === '[data-foundation-mode]' ? modeBtn : null }
    });
  };
  switchMode('screen');
  assert.match(h.nodes.foundationPage.innerHTML, /Screen Program 기본 뼈대 전체 복사/);
  assert.match(h.nodes.foundationPage.innerHTML, /TOP 기본 선언 \(TABLES · OK_CODE\)/);
  assert.match(h.nodes.foundationPage.innerHTML, /STATUS_0100 \(GUI Status · GUI Title\)/);
  assert.match(h.nodes.foundationPage.innerHTML, /USER_COMMAND_0100 \(OK_CODE 분기 \+ CLEAR\)/);
  assert.ok(!h.nodes.foundationPage.innerHTML.includes('gv_gubun'), 'Screen Program Foundation omits gv_gubun');
  await copy('screen-top');
  assert.match(h.copied[7], /ok_code\s+TYPE sy-ucomm/);
  await copy('screen-user-command');
  assert.match(h.copied[8], /CLEAR ok_code\./);
  assert.match(h.copied[8], /LEAVE TO SCREEN 0\./);
  await copy('screen-full');
  assert.match(h.copied[9], /PROCESS BEFORE OUTPUT\.[\s\S]*SET PF-STATUS 'STATUS_0100'[\s\S]*CASE save_ok\./);
  switchMode('report');
  assert.match(h.nodes.foundationPage.innerHTML, /전체 복사 코드/);
  assert.doesNotMatch(fullCode, /TABBED BLOCK|F4IF_|VALUE-REQUEST/, 'optional Selection Screen snippets stay out of the starter');
  await copy('selection-tabs-declarations');
  const tabs = h.copied.at(-1);
  for (const n of [1,2,3]) {
    assert.ok(tabs.includes(`BEGIN OF SCREEN 10${n} AS SUBSCREEN.`));
    assert.ok(tabs.includes(`tab${n} USER-COMMAND comm${n} DEFAULT SCREEN 10${n}.`));
  }
  await copy('selection-tabs');
  assert.match(h.copied.at(-1), /tabs-activetab\s*= 'TAB2'\.[\s\S]*tabs-dynnr\s*= '0102'\./);
  await copy('carrier-f4-declarations');
  assert.match(h.copied.at(-1), /DATA gt_carr TYPE TABLE OF ts_carr\./);
  await copy('carrier-f4');
  assert.match(h.copied.at(-1), /ON VALUE-REQUEST FOR so_carr-low\.[\s\S]*F4IF_INT_TABLE_VALUE_REQUEST[\s\S]*dynprofield\s*= 'SO_CARR-LOW'[\s\S]*value_tab\s*= gt_carr/);

  // 4. Leave & logout cleanup
  h.api.leave();
  assert.equal(h.nodes.foundationPage.hidden, true);
  assert.equal(h.nodes.appShell.classList.contains('foundation-hidden'), false);
  assert.equal(h.location.hash, '#doc/welcome-abap');

  // 5. Deep-link reload preservation for owner vs cleanup for non-owner
  const reloadHarness = createHarness('#foundation');
  assert.equal(reloadHarness.location.hash, '#foundation', 'initial null user preserves deep-link hash');
  reloadHarness.api.setUser({ id: OWNER_ID, role: 'student', status: 'approved', full_name: '이은호' });
  assert.equal(reloadHarness.nodes.foundationPage.hidden, false);
  assert.equal(reloadHarness.location.hash, '#foundation');

  const nonOwnerReload = createHarness('#foundation');
  nonOwnerReload.api.setUser({ id: '00000000-0000-4000-8000-000000000088', role: 'student', status: 'approved' });
  assert.equal(nonOwnerReload.nodes.foundationPage.hidden, true);
  assert.equal(nonOwnerReload.location.hash, '#doc/welcome-abap');

  // 6. Static wiring checks
  const html = fs.readFileSync('index.html', 'utf8');
  assert.match(html, /id="openFoundationBtn"[^>]*hidden/);
  assert.match(html, /id="foundationPage"[^>]*hidden/);
  assert.match(html, /src="js\/foundation\.js(?:\?v=[^"]+)?"/);

  const authJs = fs.readFileSync('js/auth.js', 'utf8');
  assert.match(authJs, /CodeWikiFoundation\?\.setUser\?\.\(user\)/);

  const appJs = fs.readFileSync('js/app.js', 'utf8');
  assert.match(appJs, /"#foundation"/);
  assert.match(appJs, /foundation-hidden/);
  assert.match(appJs, /CodeWikiFoundation\?\.leave\?\.\(\)/);
  assert.match(appJs, /renderEditorCode,/);

  const telemetryJs = fs.readFileSync('js/telemetry.js', 'utf8');
  assert.match(telemetryJs, /\['page:foundation', '파운데이션', 'foundation-hidden'\]/);

  console.log('PASS: owner-only Foundation gating, short standalone snippets, clipboard copy, reload flow, static wiring');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
