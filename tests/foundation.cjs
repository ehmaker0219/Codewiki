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

  for (const file of ['data', 'class-notes', 'foundation']) {
    vm.runInContext(fs.readFileSync('js/' + file + '.js', 'utf8'), ctx);
  }
  return {
    api: ctx.window.CodeWikiFoundation,
    window: ctx.window,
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

  // Screen 0100 in an Executable Program is separate from both prior modes.
  assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /data-copy-target="planner-alv-/);
  switchMode('alv');
  const alvHtml = h.nodes.foundationPage.innerHTML;
  assert.match(alvHtml, /aria-selected="true" data-foundation-mode="alv">Screen 0100 · ALV/);
  assert.deepEqual([...alvHtml.matchAll(/<h2 id="foundation-group-planner-alv-\w+">(\d+) · /g)].map(m => Number(m[1])), [0,1,2,3,4,5,6,7]);
  assert.match(alvHtml, /Vertical과 Horizontal[\s\S]*Function Keys에 BACK, EXIT, CANCEL[\s\S]*All Titles/);
  assert.match(alvHtml, /6 · F8 · 빈 ALV Grid 확인[\s\S]*7 · 데이터 조회 연결/);
  assert.match(alvHtml, /&lt;DDIC Structure&gt;/);
  assert.doesNotMatch(alvHtml, /<DDIC Structure>|data-copy-target="(?:screen-full|full)"/);
  const eventBlocks = 'INITIALIZATION.\n\nAT SELECTION-SCREEN OUTPUT.\n\nAT SELECTION-SCREEN.\n\nSTART-OF-SELECTION.';
  for (const suffix of ['events','includes','data','control','flow','status','buttons','clear','init','perform','select','full']) {
    const target = 'planner-alv-' + suffix;
    assert.ok(alvHtml.includes('data-copy-target="' + target + '"'), target);
    const count = h.copied.length;
    await copy(target);
    assert.equal(h.copied.length, count + 1);
    const code = h.copied.at(-1);
    if (suffix === 'events') assert.equal(code, eventBlocks + '\n  CALL SCREEN 100.');
    if (suffix === 'includes') assert.equal(code.match(/^INCLUDE /gm).length, 4);
    if (['status','buttons','clear','init','select'].includes(suffix)) {
      assert.doesNotMatch(code, /\b(?:MODULE|ENDMODULE|FORM|ENDFORM)\b/i, 'only copy the body of auto-created blocks');
    }
    if (suffix === 'control') assert.equal(code, 'MY_CONTROL_AREA');
    if (suffix === 'perform') assert.equal(code, 'PERFORM get_data.');
  }
  const assembled = h.copied.at(-1);
  assert.match(assembled, /go_alv_grid\s+TYPE REF TO cl_gui_alv_grid/);
  assert.match(assembled, /IF go_container IS INITIAL\.\s+CREATE OBJECT go_container[\s\S]*?CREATE OBJECT go_alv_grid[\s\S]*?go_alv_grid->set_table_for_first_display[\s\S]*?ELSE\.\s+go_alv_grid->refresh_table_display/);
  assert.doesNotMatch(assembled, /\bgo_grid\b/i);
  assert.ok(assembled.includes(eventBlocks + '\n  PERFORM get_data.\n  CALL SCREEN 100.'));
  assert.match(assembled, /PROCESS BEFORE OUTPUT\.\s+MODULE status_0100\.\s+MODULE clear_ok_code\.\s+MODULE init_alv\.\s+PROCESS AFTER INPUT\.\s+MODULE user_command_0100\./);
  assert.match(assembled, /O01 Include · PBO[\s\S]*SET PF-STATUS 'S100'\.\s+SET TITLEBAR 'T100'\.[\s\S]*MODULE clear_ok_code OUTPUT\.\s+CLEAR ok_code\.[\s\S]*MODULE init_alv OUTPUT\.[\s\S]*'MY_CONTROL_AREA'[\s\S]*set_table_for_first_display[\s\S]*I01 Include · PAI[\s\S]*MODULE user_command_0100 INPUT\.[\s\S]*'BACK'[\s\S]*'EXIT' OR 'CANCEL'/);
  assert.match(assembled, /F01 Include[\s\S]*FORM get_data\.\s+SELECT <필드 목록>[\s\S]*TABLE gt_output[\s\S]*ENDFORM\./);
  assert.doesNotMatch(assembled, /MODULE get_data|SFLIGHT|SBOOK|cl_salv|MODULE init_alv INPUT/i);

  // Each class example copies one complete ABAP source, independent of the generic snippets.
  assert.match(alvHtml, /ZBC405_PROCESS/i);
  const example = {};
  for (const part of ['main', 'top', 'o01', 'i01', 'f01', 'flow']) {
    const id = 'process-' + part;
    assert.ok(alvHtml.includes('data-copy-target="' + id + '"'), id);
    const count = h.copied.length;
    await copy(id);
    assert.equal(h.copied.length, count + 1, id);
    example[part] = h.copied.at(-1).replace(/^\s*\*.*$|".*$/gm, '')
      .replace(/\s+/g, ' ').replace(/ \./g, '.').trim().toUpperCase();
    assert.doesNotMatch(example[part], /\bMODULE GET_DATA\b/);
  }
  assert.equal(example.main, [
    'INCLUDE ZBC405_PROCESS_TOP.', 'INCLUDE ZBC405_PROCESS_O01.',
    'INCLUDE ZBC405_PROCESS_I01.', 'INCLUDE ZBC405_PROCESS_F01.',
    'INITIALIZATION.', 'AT SELECTION-SCREEN OUTPUT.', 'AT SELECTION-SCREEN.',
    'START-OF-SELECTION.', 'PERFORM GET_DATA.', 'CALL SCREEN 100.'
  ].join(' '));
  assert.match(example.top, /\bOK_CODE (?:LIKE|TYPE) SY-UCOMM\b/);
  assert.match(example.top, /\bGO_CONT TYPE REF TO CL_GUI_CUSTOM_CONTAINER\b/);
  assert.match(example.top, /\bGO_ALV TYPE REF TO CL_GUI_ALV_GRID\b/);
  assert.match(example.top, /\bGT_DATA TYPE (?:STANDARD )?TABLE OF SBOOK\b/);
  assert.match(example.top, /\bGS_DATA LIKE LINE OF GT_DATA\b/);
  assert.equal(example.flow, 'PROCESS BEFORE OUTPUT. MODULE STATUS_0100. MODULE CLEAR_OK_CODE. MODULE INIT_ALV. PROCESS AFTER INPUT. MODULE USER_COMMAND_0100.');
  assert.match(example.o01, /MODULE STATUS_0100 OUTPUT\. SET PF-STATUS 'S100'\. SET TITLEBAR 'T100'\. ENDMODULE\./);
  assert.match(example.o01, /MODULE CLEAR_OK_CODE OUTPUT\. CLEAR OK_CODE\. ENDMODULE\./);
  // Ignore nested SY-SUBRC checks when finding the end of the first PBO branch.
  const init = example.o01.match(/MODULE INIT_ALV OUTPUT\. IF GO_CONT IS INITIAL\. (.*?) ENDMODULE\./);
  assert.ok(init, 'INIT_ALV creates controls only on first display');
  const firstPbo = init[1].replace(/IF SY-SUBRC\b.*?ENDIF\./g, '').split(/\b(?:ELSE|ENDIF)\./)[0];
  assert.match(firstPbo, /CREATE OBJECT GO_CONT\b.*CONTAINER_NAME *= *'MY_CONTROL_AREA'.*CREATE OBJECT GO_ALV\b.*I_PARENT *= *GO_CONT\b/);
  assert.match(firstPbo, /GO_ALV->SET_TABLE_FOR_FIRST_DISPLAY\b.*I_STRUCTURE_NAME *= *'SBOOK'.*IT_OUTTAB *= *GT_DATA\b/);
  assert.match(example.i01, /MODULE USER_COMMAND_0100 INPUT\. CASE OK_CODE\. WHEN 'BACK' OR 'CANCEL'\. LEAVE TO SCREEN 0\. WHEN 'EXIT'\. LEAVE PROGRAM\. ENDCASE\. ENDMODULE\./);
  assert.match(example.f01, /FORM GET_DATA\. SELECT \* FROM SBOOK INTO CORRESPONDING FIELDS OF TABLE @?GT_DATA\. ENDFORM\./);
  switchMode('report');
  assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /data-copy-target="process-/);
  await copy('full');
  assert.equal(h.copied.at(-1), fullCode);
  assert.doesNotMatch(fullCode, /PUSHBUTTON|F4IF_INT_TABLE_VALUE_REQUEST/i);
  await copy('pushbutton-hide');
  assert.match(h.copied.at(-1), /USER-COMMAND hid\.[\s\S]*WHEN 'HID'\./);
  await copy('pushbutton-group');
  assert.match(h.copied.at(-1), /screen-group1 = 'CON'/);
  switchMode('screen');
  assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /data-copy-target="process-/);
  await copy('pov-flow');
  assert.match(h.copied.at(-1), /PROCESS ON VALUE-REQUEST\.[\s\S]*MODULE f4_airpfrom\./);
  await copy('pov-module');
  assert.match(h.copied.at(-1), /F4IF_INT_TABLE_VALUE_REQUEST[\s\S]*SDYN_CONN-AIRPFROM/);

  // A Planner deep link must respect current identity, grant, session and menu locks.
  const jump = createHarness('#planner');
  const student = { id: 'active', role: 'student', status: 'approved', tools: { foundation: true } };
  let current = student;
  jump.window.CodeWikiAuth.getCurrentUser = () => current;
  jump.api.setUser(student);
  let enabled = false;
  jump.window.CodeWikiTelemetry = { isMenuEnabled: key => key !== 'page:foundation' || enabled };
  const open = () => jump.api.openSnippet('planner-alv-init');
  assert.equal(open(), false, 'remote lock');
  enabled = true;
  assert.equal(jump.api.openSnippet('screen-full'), false);
  assert.equal(jump.api.openSnippet('unknown'), false);
  jump.setToken('');
  assert.equal(open(), false, 'expired token');
  jump.setToken('live');
  current = { ...student, id: 'another' };
  assert.equal(open(), false, 'different signed-in student');
  current = { ...student, tools: { foundation: false } };
  assert.equal(open(), false, 'revoked grant');
  assert.equal(jump.location.hash, '#planner');
  current = student;
  let scrolled = '';
  let reveal;
  jump.window.requestAnimationFrame = callback => { reveal = callback; };
  const page = jump.nodes.foundationPage;
  page.querySelector = selector => page.innerHTML.includes('id="' + selector.slice(1) + '"') ? {
    focus() {},
    closest: () => ({ scrollIntoView() { scrolled = selector; } })
  } : null;
  assert.equal(open(), true);
  assert.equal(jump.location.hash, '#foundation');
  jump.fireHashchange();
  assert.equal(scrolled, '', 'Planner closes its dialog before focus moves');
  reveal();
  assert.equal(scrolled, '#foundation-planner-alv-init');
  const planner = { window: {} };
  vm.runInNewContext(fs.readFileSync('js/planner-alv.js', 'utf8'), planner);
  const targets = [...planner.window.CodeWikiReportAlv.steps.values()].map(step => step.snippet).filter(Boolean);
  for (const key of ['includes', 'data', 'buttons', 'init', 'select']) assert.ok(targets.includes('planner-alv-' + key));
  for (const key of targets) {
    assert.equal(jump.api.openSnippet(key), true, key);
    reveal();
    assert.equal(scrolled, '#foundation-' + key);
  }
  scrolled = '';
  assert.equal(open(), true);
  jump.api.setUser(null);
  reveal();
  assert.equal(scrolled, '', 'logout cancels a pending jump');
  assert.equal(open(), false);
  assert.equal(page.innerHTML, '');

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

  console.log('PASS: Foundation grants, Report / Module Pool / Screen 0100 ALV, Planner links, clipboard copy, reload flow, static wiring');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
