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
  const alvHtml = h.nodes.foundationPage.innerHTML;
  assert.deepEqual([...alvHtml.matchAll(/data-foundation-mode="([^"]+)">([^<]+)<\/button>/g)].map(m => [m[1], m[2]]), [
    ['alv', 'Screen 0100 · ALV'], ['screen', 'Screen Program (Module Pool)'], ['report', 'Report Program']
  ]);
  assert.match(alvHtml, /aria-selected="true" data-foundation-mode="alv"/);
  assert.doesNotMatch(alvHtml, /통합 템플릿|REPORT zabap/);

  // A removed copy target must not be reachable even via a stale button.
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
  const copyCode = async id => {
    assert.ok(h.nodes.foundationPage.innerHTML.includes('data-copy-target="' + id + '"'), id);
    const count = h.copied.length;
    const button = await copy(id);
    assert.equal(h.copied.length, count + 1, id);
    assert.equal(button.textContent, '복사됨');
    assert.equal(button.disabled, false);
    return h.copied.at(-1);
  };
  const switchMode = mode => {
    const modeBtn = makeElement('mode-' + mode);
    modeBtn.dataset.foundationMode = mode;
    h.nodes.foundationPage.events.click({
      target: { closest: sel => sel === '[data-foundation-mode]' ? modeBtn : null }
    });
    assert.ok(h.nodes.foundationPage.innerHTML.includes('aria-selected="true" data-foundation-mode="' + mode + '"'));
    assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /foundation-full|전체 복사|전체 코드|data-copy-target="(?:full"|screen-full"|planner-alv-)/);
  };
  const plannerFiles = {
    includes: 'main', events: 'e01', perform: 'e01', data: 'top',
    status: 'o01', clear: 'o01', init: 'o01', control: 'o01',
    buttons: 'i01', layout: 'f01', select: 'f01', flow: 'flow'
  };
  const removedTargets = ['full', 'screen-full', 'planner-alv-full', ...Object.keys(plannerFiles).map(key => 'planner-alv-' + key)];
  for (const id of [...removedTargets, 'unknown']) await copy(id);
  assert.equal(h.copied.length, 0, 'old whole-program and generic ALV buttons cannot copy');

  // Main, five Includes and Flow Logic are independently copyable.
  switchMode('alv');
  assert.match(alvHtml, /코드 예시 · ZBC405_PROCESS/);
  assert.match(alvHtml, /data-doc="bc405-04" data-doc-tab="l1"/);
  assert.doesNotMatch(alvHtml, /<details\b|foundation-group-planner-alv-|&lt;DDIC Structure&gt;/);
  const cards = [...alvHtml.matchAll(/<article class="foundation-snippet"[^>]*>([\s\S]*?)<\/article>/g)].map(m => m[1]);
  const parts = ['main', 'e01', 'top', 'o01', 'i01', 'f01', 'flow'];
  assert.equal(cards.length, parts.length);
  assert.deepEqual([...alvHtml.matchAll(/data-copy-target="([^"]+)"/g)].map(m => m[1]), parts.map(part => 'process-' + part));

  const example = {};
  const optionalBindings = [];
  for (const [index, part] of parts.entries()) {
    const card = cards[index];
    assert.ok(card.includes('data-copy-target="process-' + part + '"'));
    assert.match(card, /<code>/);
    assert.match(card, /<a [^>]*data-doc="[^"]+"[^>]*>개념 보기/);
    const code = await copyCode('process-' + part);
    if (part === 'main') {
      assert.match(card, /Include 5개/);
      assert.match(card, /E01 이름을 먼저 더블클릭/);
      assert.equal(code, ['top', 'e01', 'o01', 'i01', 'f01']
        .map(name => 'INCLUDE zbc405_process_' + name + '.').join('\n'), 'only five consecutive INCLUDE lines');
    }
    if (part === 'e01') {
      assert.match(card, /F3.*각각 더블클릭/);
      assert.match(card, /PERFORM get_data\. 줄을 주석 처리/);
      assert.match(code, /^INITIALIZATION\.\n\nAT SELECTION-SCREEN OUTPUT\./);
    }
    if (part === 'o01') {
      // ABAP treats * as a full-line comment only in column one.
      const initSource = code.match(/MODULE init_alv OUTPUT\.[\s\S]*?ENDMODULE\./)[0];
      const options = [...initSource.matchAll(/^\* +([a-z_]+) +=/gm)].map(m => m[1]);
      assert.deepEqual(options, [
        'parent', 'style', 'lifetime', 'repid', 'dynnr', 'no_autodef_progid_dynnr',
        'i_shellstyle', 'i_lifetime', 'i_appl_events', 'i_parentdbg', 'i_applogparent',
        'i_graphicsparent', 'i_name', 'i_fcat_complete',
        'i_buffer_active', 'i_bypassing_buffer', 'i_consistency_check',
        'i_default', 'is_print', 'it_special_groups',
        'it_toolbar_excluding', 'it_hyperlink', 'it_alv_graphics', 'it_except_qinfo',
        'ir_salv_adapter', 'it_fieldcatalog', 'it_sort', 'it_filter'
      ]);
      assert.equal((initSource.match(/^\* +MESSAGE ID sy-msgid/gm) || []).length, 3);
      assert.match(initSource, /^\* +PERFORM set_sorting\./m);
      assert.match(initSource, /^\* +CLEAR gt_uifunc\./m);
      assert.match(initSource, /^\* +APPEND cl_gui_alv_grid=>mc_fc_sum TO gt_uifunc\./m);
      assert.match(initSource, /^\* +it_toolbar_excluding += gt_uifunc\b/m);
      assert.match(initSource, /^\* +it_sort += gt_sort\b/m);
      optionalBindings.push(...initSource.match(/it_(?:toolbar_excluding|sort) += \w+/gi));
      assert.doesNotMatch(initSource, /\bgt_exclude\b/i);
      assert.doesNotMatch(initSource, /^ +\*/m);
      assert.ok(card.includes(h.window.CodeWikiApp.renderEditorCode(code)), 'O01 displays the complete copied source');
    }
    if (part === 'f01') {
      assert.match(code, /^\* +gs_layout-excp_fname += 'LIGHT'\./m);
      assert.match(code, /^\* +gs_layout-info_fname += 'COLOR'\./m);
      assert.match(code, /^\* +gs_layout-ctab_fname += 'ITAB_COL'\./m);
      optionalBindings.push(...code.match(/gs_layout-\w+_fname += '\w+'\./gi));
    }
    example[part] = code.replace(/^\s*\*.*$|".*$/gm, '')
      .replace(/\s+/g, ' ').replace(/ \./g, '.').trim().toUpperCase();
    assert.doesNotMatch(example[part], /\bMODULE GET_DATA\b/);
  }
  assert.equal(example.e01, [
    'INITIALIZATION.', 'AT SELECTION-SCREEN OUTPUT.', 'AT SELECTION-SCREEN.',
    'START-OF-SELECTION.', 'PERFORM GET_DATA.', 'CALL SCREEN 100.'
  ].join(' '));
  assert.match(example.top, /\bOK_CODE (?:LIKE|TYPE) SY-UCOMM\b/);
  assert.match(example.top, /\bGO_CONTAINER TYPE REF TO CL_GUI_CUSTOM_CONTAINER\b/);
  assert.match(example.top, /\bGO_ALV_GRID TYPE REF TO CL_GUI_ALV_GRID\b/);
  assert.match(example.top, /\bTYPES *: BEGIN OF TS_DATA\. INCLUDE TYPE SBOOK\. TYPES *: LIGHT TYPE CHAR1, COLOR TYPE CHAR4, ITAB_COL TYPE LVC_T_SCOL, END OF TS_DATA\./);
  assert.match(example.top, /\bGT_DATA TYPE (?:STANDARD )?TABLE OF TS_DATA\b/);
  assert.match(example.top, /\bGS_DATA LIKE LINE OF GT_DATA\b/);
  assert.equal((example.top.match(/\bGT_DATA (?:TYPE|LIKE)\b/g) || []).length, 1);
  assert.equal((example.top.match(/\bGS_DATA (?:TYPE|LIKE)\b/g) || []).length, 1);
  assert.match(example.top, /\bGT_SORT TYPE LVC_T_SORT\b/);
  assert.match(example.top, /\bGS_ITCOL TYPE LVC_S_SCOL\b/);
  assert.match(example.top, /\bGT_UIFUNC TYPE UI_FUNCTIONS\b/);
  assert.match(example.top, /\bGS_LAYOUT TYPE LVC_S_LAYO\b/);
  assert.match(example.top, /\bGS_VARIANT TYPE DISVARIANT\b/);
  assert.match(example.top, /\bPARAMETERS PA_VARI TYPE DISVARIANT-VARIANT\./);
  assert.equal(example.flow, 'PROCESS BEFORE OUTPUT. MODULE STATUS_0100. MODULE CLEAR_OK_CODE. MODULE INIT_ALV. PROCESS AFTER INPUT. MODULE USER_COMMAND_0100.');
  assert.match(example.o01, /MODULE STATUS_0100 OUTPUT\. SET PF-STATUS 'S100'\. SET TITLEBAR 'T100'\. ENDMODULE\./);
  assert.match(example.o01, /MODULE CLEAR_OK_CODE OUTPUT\. CLEAR OK_CODE\. ENDMODULE\./);
  // Ignore nested SY-SUBRC checks when finding the end of the first PBO branch.
  const init = example.o01.match(/MODULE INIT_ALV OUTPUT\. IF GO_CONTAINER IS INITIAL\. (.*?) ENDMODULE\./);
  assert.ok(init, 'INIT_ALV creates controls only on first display');
  const firstPbo = init[1].replace(/IF SY-SUBRC\b.*?ENDIF\./g, '').split(/\b(?:ELSE|ENDIF)\./)[0];
  assert.match(firstPbo, /CREATE OBJECT GO_CONTAINER\b.*CONTAINER_NAME *= *'MY_CONTROL_AREA'.*CREATE OBJECT GO_ALV_GRID\b.*I_PARENT *= *GO_CONTAINER\b/);
  assert.match(firstPbo, /GO_ALV_GRID->SET_TABLE_FOR_FIRST_DISPLAY\b.*I_STRUCTURE_NAME *= *'SBOOK'.*IT_OUTTAB *= *GT_DATA\b/);
  assert.match(firstPbo, /I_PARENT = GO_CONTAINER\b.*GS_VARIANT-REPORT = SY-CPROG\. GS_VARIANT-VARIANT = PA_VARI\. PERFORM SET_LAYOUT\. CALL METHOD GO_ALV_GRID->SET_TABLE_FOR_FIRST_DISPLAY EXPORTING .*IS_VARIANT = GS_VARIANT I_SAVE = 'U' IS_LAYOUT = GS_LAYOUT CHANGING IT_OUTTAB = GT_DATA\b/);
  assert.doesNotMatch(example.o01, /PERFORM SET_SORTING|GT_EXCLUDE|GT_UIFUNC|IT_TOOLBAR_EXCLUDING|IT_FIELDCATALOG|IT_SORT|IT_FILTER/);
  assert.match(example.i01, /MODULE USER_COMMAND_0100 INPUT\. CASE OK_CODE\. WHEN 'BACK' OR 'CANCEL'\. LEAVE TO SCREEN 0\. WHEN 'EXIT'\. LEAVE PROGRAM\. ENDCASE\. ENDMODULE\./);
  assert.match(example.f01, /FORM GET_DATA\. SELECT \* FROM SBOOK INTO CORRESPONDING FIELDS OF TABLE @?GT_DATA\. ENDFORM\./);
  assert.match(example.f01, /FORM SET_LAYOUT\. CLEAR GS_LAYOUT\. GS_LAYOUT-ZEBRA = 'X'\. GS_LAYOUT-CWIDTH_OPT = 'X'\. ENDFORM\./);

  // Flex rows add a visual line break to the literal newline on native Ctrl+C.
  const css = fs.readFileSync('css/style.css', 'utf8');
  assert.match(css, /\.foundation-snippet-code \.sap-code-line,\s*\.foundation-snippet-code \.sap-code-number\s*\{\s*display:\s*inline-block;/);

  // Module Pool and Report retain their own independently copyable snippets.
  switchMode('screen');
  assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /data-copy-target="process-|gv_gubun/);
  assert.match(h.nodes.foundationPage.innerHTML, /TOP 기본 선언 \(TABLES · OK_CODE\)/);
  assert.match(h.nodes.foundationPage.innerHTML, /STATUS_0100 \(GUI Status · GUI Title\)/);
  assert.match(h.nodes.foundationPage.innerHTML, /USER_COMMAND_0100 \(OK_CODE 분기 \+ CLEAR\)/);
  assert.match(await copyCode('screen-top'), /ok_code\s+TYPE sy-ucomm/);
  assert.match(await copyCode('screen-flow-logic'), /PROCESS BEFORE OUTPUT\.[\s\S]*PROCESS AFTER INPUT\./);
  assert.match(await copyCode('screen-status'), /SET PF-STATUS 'STATUS_0100'/);
  const command = await copyCode('screen-user-command');
  assert.match(command, /CLEAR ok_code\./);
  assert.match(command, /CASE save_ok\./);
  assert.match(command, /LEAVE TO SCREEN 0\./);
  assert.match(await copyCode('pov-flow'), /PROCESS ON VALUE-REQUEST\.[\s\S]*MODULE f4_airpfrom\./);
  assert.match(await copyCode('pov-module'), /F4IF_INT_TABLE_VALUE_REQUEST[\s\S]*SDYN_CONN-AIRPFROM/);

  switchMode('report');
  assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /data-copy-target="process-/);
  const tables = await copyCode('tables');
  assert.match(tables, /TYPES: BEGIN OF ts_data,/);
  assert.match(tables, /TYPES: BEGIN OF ts_output,/);
  assert.match(tables, /DATA gs_data LIKE LINE OF gt_data\./);
  assert.match(tables, /DATA gs_output LIKE LINE OF gt_output\./);
  assert.doesNotMatch(tables, /rt_carr|gv_begda|REPORT |PUSHBUTTON|F4IF_|TABBED BLOCK|VALUE-REQUEST/);
  assert.match(await copyCode('selection'), /SELECT-OPTIONS:[\s\S]*so_carr FOR gs_data-carrid/);
  assert.match(await copyCode('select'), /SELECT carrid connid fldate/);
  assert.match(await copyCode('output'), /LOOP AT gt_data/);
  const rangeDeclarations = await copyCode('range-declarations');
  assert.match(rangeDeclarations, /DATA rt_carr TYPE RANGE OF scarr-carrid\./);
  assert.doesNotMatch(rangeDeclarations, /APPEND/);
  const range = await copyCode('range');
  assert.match(range, /APPEND rs_carr TO rt_carr\./);
  assert.doesNotMatch(range, /DATA /);
  assert.match(await copyCode('year-declarations'), /gv_begda TYPE sy-datum/);
  const year = await copyCode('year');
  assert.match(year, /'0101' INTO gv_begda\./);
  assert.doesNotMatch(year, /DATA /);
  const salvDeclarations = await copyCode('salv-declarations');
  assert.match(salvDeclarations, /go_salv\s+TYPE REF TO cl_salv_table/);
  assert.match(salvDeclarations, /go_columns TYPE REF TO cl_salv_columns\./);
  const salv = await copyCode('salv');
  assert.match(salv, /t_table\s+= gt_output\./);
  assert.match(salv, /go_salv->display\( \)\./);
  assert.doesNotMatch(salv, /TYPE REF TO/);
  const tabs = await copyCode('selection-tabs-declarations');
  for (const n of [1,2,3]) {
    assert.ok(tabs.includes('BEGIN OF SCREEN 10' + n + ' AS SUBSCREEN.'));
    assert.ok(tabs.includes('tab' + n + ' USER-COMMAND comm' + n + ' DEFAULT SCREEN 10' + n + '.'));
  }
  assert.match(await copyCode('selection-tabs'), /tabs-activetab\s*= 'TAB2'\.[\s\S]*tabs-dynnr\s*= '0102'\./);
  assert.match(await copyCode('carrier-f4-declarations'), /DATA gt_carr TYPE TABLE OF ts_carr\./);
  assert.match(await copyCode('carrier-f4'), /ON VALUE-REQUEST FOR so_carr-low\.[\s\S]*F4IF_INT_TABLE_VALUE_REQUEST[\s\S]*dynprofield\s*= 'SO_CARR-LOW'[\s\S]*value_tab\s*= gt_carr/);
  assert.match(await copyCode('pushbutton-hide'), /USER-COMMAND hid\.[\s\S]*WHEN 'HID'\./);
  assert.match(await copyCode('pushbutton-group'), /screen-group1 = 'CON'/);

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
  for (const id of ['full', 'screen-full', 'planner-alv-full']) assert.equal(jump.api.openSnippet(id), false);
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
  assert.equal(scrolled, '#foundation-process-o01');
  const planner = { window: {} };
  vm.runInNewContext(fs.readFileSync('js/planner-alv.js', 'utf8'), planner);
  const steps = [...planner.window.CodeWikiReportAlv.steps.values()];
  // The walkthrough splits the copied Includes into smaller hints. Compare the
  // actual declarations and bindings, ignoring indentation and DATA chaining.
  const normalize = text => text.toUpperCase().replace(/\s+/g, ' ').replace(/\s*:\s*/g, ': ');
  const syntax = normalize(steps.map(step => step.syntax).join('\n'));
  for (const fragment of [
    example.top.match(/BEGIN OF TS_DATA\..*?END OF TS_DATA\./)[0],
    ...example.top.match(/\b(?:GT_DATA|GS_DATA|GT_SORT|GS_ITCOL|GT_UIFUNC) (?:TYPE|LIKE) [^,.]+/g),
    ...optionalBindings,
    example.f01.match(/SELECT .*?TABLE @?GT_DATA\./)[0],
    ...firstPbo.match(/(?:I_STRUCTURE_NAME|IT_OUTTAB) = \S+/g)
  ]) assert.ok(syntax.includes(normalize(fragment)), 'Missing ALV guide syntax: ' + fragment);
  assert.doesNotMatch(JSON.stringify(steps), /\b(?:gt_output|gt_exclude)\b/i);
  const targets = steps.map(step => step.snippet).filter(Boolean);
  for (const key of ['includes', 'data', 'buttons', 'init', 'layout', 'select']) assert.ok(targets.includes('planner-alv-' + key));
  for (const key of targets) assert.ok(Object.hasOwn(plannerFiles, key.slice('planner-alv-'.length)), key);
  for (const [suffix, part] of Object.entries(plannerFiles)) {
    const key = 'planner-alv-' + suffix;
    scrolled = '';
    assert.equal(jump.api.openSnippet(key), true, key);
    reveal();
    assert.equal(scrolled, '#foundation-process-' + part, key);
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
  assert.match(reloadHarness.nodes.foundationPage.innerHTML, /aria-selected="true" data-foundation-mode="alv"/);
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
