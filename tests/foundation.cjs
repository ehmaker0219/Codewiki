const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const renderer = fs.readFileSync('js/app.js', 'utf8');
const renderEditorCode = vm.runInNewContext(renderer.slice(renderer.indexOf('  function renderEditorCode('),
  renderer.indexOf('  // 개별 블록(Block) 렌더러')) + '\nrenderEditorCode;');
const withoutExamples = html => html.replace(/<span class="foundation-example">[^<]*<\/span>/g, '');
const withoutMarks = html => withoutExamples(html).replace(/<\/?(?:mark|b)>/g, '')
  .replace(/<button [^>]*class="sap-code-number foundation-line-copy"[^>]*>(\d+)<\/button>/g,
    '<span class="sap-code-number" aria-hidden="true">$1</span>');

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
  const pages = new Map();
  const location = { hash: initialHash };
  let sessionToken = 'valid-token';
  const copied = [];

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
      addEventListener(type) { assert.notEqual(type, 'hashchange', 'registered pages rely on the common router'); },
      CodeWikiAuth: {
        getCurrentUser: () => null,
        getSessionToken: () => sessionToken
      },
      CodeWikiApp: {
        registerPage(name, route) {
          assert.equal(name, 'foundation');
          assert.equal(pages.has(name), false, 'register the page once');
          pages.set(name, route);
        },
        getCurrentDocId: () => 'welcome-abap',
        renderEditorCode
      }
    },
    document: {
      getElementById: id => nodes[id] || null,
      querySelectorAll: () => [],
      createElement: () => makeElement()
    },
    setTimeout,
    clearTimeout
  });

  for (const file of ['data', 'class-notes', 'alv-template', 'foundation']) {
    vm.runInContext(fs.readFileSync('js/' + file + '.js', 'utf8'), ctx);
  }
  return {
    api: ctx.window.CodeWikiFoundation,
    window: ctx.window,
    document: ctx.document,
    nodes,
    location,
    copied,
    fireHashchange: () => pages.get('foundation')(),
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

  for (const click of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
    h.nodes.openFoundationBtn.events.click({ ...click, preventDefault: assert.fail });
    assert.equal(h.location.hash, '#doc/welcome-abap');
  }
  h.nodes.openFoundationBtn.events.click({ preventDefault: assert.fail });
  h.location.hash = '#foundation';
  assert.equal(h.location.hash, '#foundation');
  h.fireHashchange();
  assert.equal(h.nodes.foundationPage.hidden, false);
  assert.equal(h.nodes.appShell.classList.contains('foundation-hidden'), true);
  assert.equal(h.nodes.openFoundationBtn.classList.contains('active'), true);
  assert.match(h.nodes.foundationPage.innerHTML, /파운데이션/);
  const alvHtml = h.nodes.foundationPage.innerHTML;
  assert.deepEqual([...alvHtml.matchAll(/<a href="([^"]+)"[^>]+data-foundation-mode="([^"]+)">([^<]+)<\/a>/g)].map(m => m.slice(1)), [
    ['#foundation', 'alv', 'Screen 0100 · ALV'], ['#foundation/screen', 'screen', 'Screen Program (Module Pool)'],
    ['#foundation/report', 'report', 'Report Program']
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
    const code = h.copied.at(-1);
    assert.doesNotMatch(code, /^\s*(?:MODULE \w+ (?:INPUT|OUTPUT)|FORM \w+|ENDMODULE|ENDFORM)\./im,
      id + ' should paste into an existing MODULE or FORM');
    assert.ok(withoutMarks(h.nodes.foundationPage.innerHTML).includes(renderEditorCode(code)),
      id + ' must display the same source as the clipboard');
    return code;
  };
  const switchMode = mode => {
    const href = h.nodes.foundationPage.innerHTML.match(new RegExp('<a href="([^"]+)"[^>]*data-foundation-mode="' + mode + '"'))[1];
    assert.ok(h.api.isPageHash(href));
    h.location.hash = href;
    h.fireHashchange();
    assert.ok(h.nodes.foundationPage.innerHTML.includes('aria-selected="true" data-foundation-mode="' + mode + '"'));
    assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /foundation-full|전체 복사|<button[^>]*>전체 코드|data-copy-target="(?:full"|screen-full"|planner-alv-)/);
    if (mode !== 'alv') assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /foundation-alv-tabs|data-doc-term="Layout Variant"/);
  };
  const plannerSnippets = {
    includes: 'main', events: 'e01', perform: 'e01', data: 'top',
    status: 'status', clear: 'clear', init: 'init', control: 'init',
    buttons: 'buttons', layout: 'layout', select: 'select', flow: 'flow', sort: 'sort', exclude: 'exclude',
    'booking-fields': 'booking-fields', fieldcatalog: 'fieldcatalog', merge: 'merge', hotspot: 'hotspot',
    'double-click': 'double-click', toolbar: 'toolbar', 'list-button': 'list-button',
    'button-layout': 'button-layout', 'button-click': 'button-click'
  };
  const removedBookingCards = ['booking-data', 'booking'];
  const removedTargets = ['full', 'screen-full', 'planner-alv-full', 'process-o01', 'process-i01', 'process-f01',
    ...removedBookingCards.flatMap(part => ['process-' + part, 'planner-alv-' + part]),
    ...Object.keys(plannerSnippets).map(key => 'planner-alv-' + key)];
  for (const id of [...removedTargets, 'unknown']) await copy(id);
  assert.equal(h.copied.length, 0, 'old whole-program and generic ALV buttons cannot copy');

  // Each MODULE and FORM body has its own copy button and destination.
  switchMode('alv');
  assert.match(alvHtml, /Screen 0100 · ALV Grid 기본 구성/);
  assert.doesNotMatch(withoutExamples(alvHtml), /\b(?:SCUSTOM|SBOOK|CARRID|BC400_S_FLIGHT|20260528|0017|TELNO|ZBC405_PROCESS)\b/i);
  assert.doesNotMatch(alvHtml, /Booking Lists · FORM 4개|고객 정보 · 아이콘|lt_customer|\bFORM set_fieldcatalog\./i);
  for (const part of removedBookingCards) assert.equal(h.api.isPageHash('#foundation/alv/process-' + part), false);
  const baseCards = html => withoutExamples(html).replace(/<nav class="foundation-alv-tabs"[\s\S]*?<\/nav>/, '').split('id="foundation-group-catalog"')[0];
  assert.doesNotMatch(baseCards(alvHtml), /\b(sbook|sflight|scarr|spfli|luggweight|invoice|customid|order_date|carrid|connid|fldate)\b/i);
  assert.match(alvHtml, /<mark>&lt;DDIC_TYPE&gt;<\/mark>/);
  assert.match(alvHtml, /<mark>&lt;DB_TABLE&gt;<\/mark>/);
  assert.match(alvHtml, /data-doc="bc405-04" data-doc-tab="l1"/);
  assert.doesNotMatch(alvHtml, /<details\b|foundation-group-planner-alv-|&lt;DDIC Structure&gt;/);
  const cards = [...alvHtml.matchAll(/<article class="foundation-snippet"[^>]*>([\s\S]*?)<\/article>/g)].map(m => m[1]);
  const bodyTitles = {
    status: 'O01 Include · MODULE STATUS_0100 OUTPUT',
    clear: 'O01 Include · MODULE CLEAR_OK_CODE OUTPUT',
    init: 'O01 Include · MODULE INIT_ALV OUTPUT',
    buttons: 'I01 Include · MODULE USER_COMMAND_0100 INPUT',
    range: 'F01 Include · FORM GET_DATA · Range Table',
    'flight-entries': 'F01 Include · FORM GET_DATA · FOR ALL ENTRIES',
    select: 'F01 Include · FORM GET_DATA',
    layout: 'F01 Include · FORM SET_LAYOUT',
    sort: 'F01 Include · FORM SET_SORT',
    exclude: 'F01 Include · FORM SET_EXCLUDE_FUNTIONS'
  };
  const events = ['hotspot', 'double-click', 'context-menu', 'toolbar', 'list-button', 'button-layout', 'button-click'];
  const handlers = {
    hotspot: ['on_hotspot'], 'double-click': ['on_double_click'],
    'context-menu': ['on_context_menu_request'],
    toolbar: ['on_toolbar','on_user_command'], 'button-click': ['on_button_click']
  };
  function partTargets(part) {
    const id = 'process-' + part;
    return [id, ...(events.includes(part) || part === 'range' || part === 'flight-entries' ? [id + '-declarations'] : []),
      ...(Object.hasOwn(handlers, part) ? [id + '-registration'] : [])];
  }
  const parts = ['main', 'e01', 'top', ...Object.keys(bodyTitles), 'flow', 'booking-fields', 'fieldcatalog', 'merge', ...events];
  const tabOrder = ['main', 'e01', 'top', 'flow', ...Object.keys(bodyTitles), 'fieldcatalog', 'booking-fields', 'merge', ...events];
  const listPages = ['list-button', 'button-layout', 'button-click'].map(part => '#foundation/alv/process-' + part);
  assert.equal(cards.length, parts.length);
  assert.deepEqual([...alvHtml.matchAll(/data-copy-target="([^"]+)"/g)].map(m => m[1]), parts.flatMap(partTargets));

  // Reuse the Planner's hashes. A declaration stays with the card that uses it.
  function checkAlvTabs(html, selected) {
    const nav = html.match(/<nav class="foundation-alv-tabs" aria-label="ALV 코드 선택"[^>]*>[\s\S]*?<\/nav>/);
    assert.ok(nav, 'ALV has a dedicated code picker');
    const variant = html.indexOf('data-doc-term="Layout Variant"');
    assert.ok(html.indexOf('data-foundation-mode="report"') < nav.index);
    assert.ok(nav.index + nav[0].length < variant && variant < html.indexOf('<article'), 'Layout Variant link follows the picker');
    const links = [...nav[0].matchAll(/<a ([^>]+)>([\s\S]*?)<\/a>/g)].map(([, attrs, label]) => ({
      href: attrs.match(/\bhref="([^"]+)"/)?.[1],
      current: attrs.includes('aria-current="page"'),
      label: label.replace(/<[^>]+>/g, '').trim()
    }));
    const expanded = listPages.includes(selected);
    assert.match(nav[0], /<span>Events<\/span>\s*<div>[^]*?Toolbar Button<\/a><a [^>]*>List Button<\/a>/);
    assert.doesNotMatch(nav[0], /<span>List Button<\/span>/);
    assert.equal(nav[0].includes('aria-current="location"'), expanded);
    assert.equal(nav[0].includes('class="foundation-alv-subtabs" role="group" aria-label="List Button"'), expanded);
    const main = ['#foundation', ...tabOrder.map(part => '#foundation/alv/process-' + part).filter(href => !listPages.includes(href))];
    assert.deepEqual(links.map(link => link.href), [...main, listPages[0], ...(expanded ? listPages : [])]);
    assert.equal(links[main.length].label, 'List Button');
    if (expanded) assert.deepEqual(links.slice(-3).map(link => link.label), [
      '1 · TS_DATA와 GET_DATA', '2 · Layout과 Field Catalog', '3 · BUTTON_CLICK'
    ]);
    assert.match(links[0].label, /전체/);
    assert.equal(new Set(links.map(link => link.label)).size, links.length);
    assert.ok(links.every(link => link.label && h.api.isPageHash(link.href)));
    assert.deepEqual(links.filter(link => link.current).map(link => link.href), [selected]);
    return links;
  }
  const alvTabs = checkAlvTabs(alvHtml, '#foundation');
  const listTab = alvTabs.at(-1);
  h.location.hash = listTab.href;
  h.fireHashchange();
  const expandedTabs = checkAlvTabs(h.nodes.foundationPage.innerHTML, listTab.href);
  alvTabs.push(...expandedTabs.slice(-2));
  switchMode('alv');

  const example = {}, raw = {};
  const optionalBindings = [];
  for (const [index, part] of parts.entries()) {
    const card = cards[index];
    assert.ok(card.includes('data-copy-target="process-' + part + '"'));
    assert.match(card, /<code>/);
    assert.match(card, /<a [^>]*data-doc="[^"]+"[^>]*>개념 보기/);
    const code = raw[part] = await copyCode('process-' + part);
    if (Object.hasOwn(handlers, part)) {
      assert.match(card, /TOP 다음, O01 앞에 C01 Include/);
      assert.match(card, /C01에 DEFINITION과 IMPLEMENTATION/);
      assert.match(card, /C01 구현 복사[\s\S]*C01 선언 복사[\s\S]*O01 · INIT_ALV · Grid 생성 성공 직후/);
      assert.doesNotMatch(card, /F01의 FORM 바깥|F01 구현 복사|TOP · GT_DATA 선언 다음에 Class 선언/);
    }
    if (bodyTitles[part]) {
      assert.ok(card.includes(bodyTitles[part]));
      assert.match(code, /^  \S/, part + ' preserves the first line of the body');
      assert.doesNotMatch(code, /^\s*(?:MODULE|FORM|ENDMODULE|ENDFORM)\b/im);
      assert.doesNotMatch(code, /^[ \t]+\*/m, part + ' preserves ABAP comments in column one');
    }
    if (part === 'main') {
      assert.match(card, /Include 5개/);
      assert.match(card, /E01 이름을 먼저 더블클릭/);
      assert.equal(code, 'INCLUDE : ' + ['top', 'o01', 'i01', 'f01', 'e01']
        .map(name => '<PROGRAM_NAME>_' + name).join(',\n          ') + '.', 'one chained INCLUDE statement');
    }
    if (part === 'e01') {
      assert.match(card, /F3.*각각 더블클릭/);
      assert.match(card, /PERFORM get_data\. 줄을 주석 처리/);
      assert.match(code, /^SELECT-OPTIONS :\n  so_car FOR gs_data-<FIELD_1>,/);
      assert.doesNotMatch(code, /" DEFAULT/);
      assert.match(code, /^\* INITIALIZATION\.[\s\S]*^\* AT SELECTION-SCREEN OUTPUT\.[\s\S]*^\* AT SELECTION-SCREEN\./m);
      assert.doesNotMatch(code, /pa_vari/i);
    }
    if (part === 'top') {
      assert.match(code, /^\*화면 생성용\nDATA:\n  go_container /m);
      assert.match(code, /^\* DATA gs_variant TYPE disvariant\./m);
      assert.match(code, /^\* DATA gs_itcol TYPE lvc_s_scol\./m);
      assert.match(code, /^\* DATA gt_uifunc TYPE ui_functions\./m);
      assert.ok(code.endsWith('gs_data LIKE LINE OF gt_data.\n\n* PARAMETERS pa_vari TYPE disvariant-variant.'));
    }
    if (part === 'init') {
      // ABAP treats * as a full-line comment only in column one.
      const initSource = code;
      const options = [...new Set([...initSource.matchAll(/^\* +([a-z_]+) +=/gm)].map(m => m[1]))];
      assert.deepEqual(options, [
        'parent', 'style', 'lifetime', 'repid', 'dynnr', 'no_autodef_progid_dynnr',
        'i_shellstyle', 'i_lifetime', 'i_appl_events', 'i_parentdbg', 'i_applogparent',
        'i_graphicsparent', 'i_name', 'i_fcat_complete',
        'i_buffer_active', 'i_bypassing_buffer', 'i_consistency_check',
        'is_variant', 'i_save', 'i_default', 'is_print', 'it_special_groups',
        'it_toolbar_excluding', 'it_hyperlink', 'it_alv_graphics', 'it_except_qinfo',
        'ir_salv_adapter', 'it_fieldcatalog', 'it_sort', 'it_filter'
      ]);
      assert.equal((initSource.match(/^\* +MESSAGE ID sy-msgid/gm) || []).length, 3);
      assert.match(initSource, /^\* +gs_variant-variant = pa_vari\./m);
      assert.doesNotMatch(initSource, /= *$/m);
      assert.deepEqual([...initSource.matchAll(/^\* +i_save += (\S+)/gm)].map(m => m[1]), ["'U'", "'X'", "'A'", "space"]);
      assert.match(initSource, /^\*    gs_variant-report = sy-cprog\.\n\*    gs_variant-variant = pa_vari\.\n\n\*    PERFORM set_layout\.\n\*    PERFORM set_sort\.\n\*    PERFORM set_exclude_funtions\.\n\*    PERFORM set_fieldcatalog\.\n\n    CALL METHOD go_alv_grid->set_table_for_first_display/m);
      assert.match(initSource, /^\* +it_fieldcatalog += gt_fcat\b/m);
      const firstPbo = initSource.split('CREATE OBJECT go_alv_grid')[1].split('CALL METHOD go_alv_grid->set_table_for_first_display')[0];
      const registered = [...firstPbo.matchAll(/^\* +SET HANDLER lcl_event_handler=>(\w+) FOR go_alv_grid\./gm)].map(m => m[1]);
      assert.deepEqual(registered, Object.values(handlers).flat(), 'all optional bindings appear once between Grid creation and first display');
      assert.equal(initSource.match(/SET HANDLER/g).length, registered.length);
      assert.match(initSource, /^\* +it_toolbar_excluding += gt_uifunc\b/m);
      assert.match(initSource, /^\* +it_sort += gt_sort\b/m);
      optionalBindings.push(...initSource.match(/it_(?:toolbar_excluding|sort|fieldcatalog) += \w+/gi));
      assert.doesNotMatch(initSource, /\bgt_exclude\b/i);
    }
    if (part === 'layout' || part === 'fieldcatalog') {
      const layout = part === 'layout';
      const variable = layout ? 'gs_layout' : 'ls_fcat';
      const names = new Set([...code.matchAll(new RegExp('^\\*? +"?' + variable + '-([\\w-]+)', 'gm'))].map(m => m[1]));
      assert.equal(names.size, layout ? 65 : 106, part + ' DDIC coverage including nested Components');
      const property = layout ? 'no_toolbar' : 'just';
      const line = code.split('\n').findIndex(row => row.startsWith('*  ' + variable + '-' + property + ' = ')) + 1;
      assert.ok(line && card.includes('data-copy-line="' + line + '" data-source="process-' + part + '"'));
      const button = makeElement('line');
      button.dataset = {copyLine: String(line), source: 'process-' + part};
      h.nodes.foundationPage.events.click({target: {closest: sel => sel === '[data-copy-line]' ? button : null}});
      await new Promise(resolve => setImmediate(resolve));
      assert.equal(h.copied.at(-1), code.split('\n')[line - 1]);
      assert.equal(button.textContent, '완료');
      assert.doesNotMatch(code, /^[ \t]+\*/m);
      if (layout) {
        assert.match(card, /&lt;GRID_TITLE&gt;.*?class="foundation-example">예 &#39;Booking Lists&#39;<\/span>/);
        assert.doesNotMatch(code, /Booking Lists|ZDE_LIGHT/);
        assert.deepEqual([...code.matchAll(/^\* +gs_layout-sel_mode = (\S+)\. +".+/gm)].map(m => m[1]), ['space',"'A'","'B'","'C'","'D'"]);
        for (const key of ['no_toolbar','no_headers','totals_bef','no_hgridln','no_vgridln']) {
          assert.ok(code.includes("*  gs_layout-" + key + " = 'X'."));
        }
        assert.equal([...names].filter(key => key.startsWith('s_dragdrop-')).length, 5);
        assert.doesNotMatch(code, /gs_layout-no_author\s*=/);
        optionalBindings.push(...code.match(/gs_layout-\w+_fname += '\w+'\./gi));
      } else {
        for (const [slot, value] of [['ALIAS_FIELD','TELNO'], ['ALIAS_TABLE','SCUSTOM'], ['REF_FIELD','TELEPHONE'], ['DDIC_TYPE','CHAR']]) {
          const row = card.split('\n').find(line => line.includes('&lt;' + slot + '&gt;'));
          assert.ok(row.includes('<span class="foundation-example">') && row.includes('&#39;' + value + '&#39;'), slot);
        }
        assert.doesNotMatch(code, /TELNO|SCUSTOM|TELEPHONE/);
        assert.match(code, /^  DATA ls_fcat TYPE lvc_s_fcat\.\s+CLEAR gt_fcat\./);
        const blocks = code.split('  CLEAR ls_fcat.').slice(1).map(s => s.split('  APPEND ls_fcat TO gt_fcat.')[0]);
        assert.equal(code.match(/APPEND ls_fcat TO gt_fcat\./g).length, 5);
        assert.deepEqual(blocks.map(s => [...s.matchAll(/^ +ls_fcat-(\w+) = /gm)].map(m => m[1])), [
          ['fieldname','ref_table','hotspot','col_pos'], ['fieldname','ref_table','ref_field','col_pos'],
          ['fieldname','icon','coltext','col_pos'], ['fieldname','no_out'], ['fieldname','coltext']
        ]);
        assert.doesNotMatch(code, /ls_fcat-(?:col_id|tech_col|tech_form|tech_comp)\s*=/);
        assert.deepEqual([...code.matchAll(/^\* +ls_fcat-just = (\S+)\. +".+/gm)].map(m => m[1]), ['space',"'L'","'C'","'R'"]);
        assert.match(code, /^\* +ls_fcat-cfieldname = '<CURRENCY_FIELD>'\./m);
        assert.match(code, /^\* +ls_fcat-qfieldname = '<UNIT_FIELD>'\./m);
      }
    }
    if (part === 'exclude') {
      const actions = [...code.matchAll(/^\* +APPEND cl_gui_alv_grid=>mc_(\w+) TO gt_uifunc\. +".+/gm)].map(m => m[1]);
      assert.deepEqual(actions.slice(0,5), ['fc_filter', 'fc_detail', 'fc_sum', 'fc_find', 'fc_excl_all']);
      assert.equal(new Set(actions).size, 37);
    }
    example[part] = code.replace(/^\s*\*.*$|".*$/gm, '')
      .replace(/\s+/g, ' ').replace(/ \./g, '.').trim().toUpperCase();
    assert.doesNotMatch(example[part], /\bMODULE GET_DATA\b/);
  }
  assert.equal(example.e01, [
    'SELECT-OPTIONS :',
    'SO_CAR FOR GS_DATA-<FIELD_1>,',
    'SO_CON FOR GS_DATA-<FIELD_2>,',
    'SO_FDT FOR GS_DATA-<FIELD_3>.',
    'START-OF-SELECTION.', 'PERFORM GET_DATA.', 'CALL SCREEN 100.'
  ].join(' '));
  assert.match(example.top, /\bOK_CODE (?:LIKE|TYPE) SY-UCOMM\b/);
  assert.match(example.top, /\bGO_CONTAINER TYPE REF TO CL_GUI_CUSTOM_CONTAINER\b/);
  assert.match(example.top, /\bGO_ALV_GRID TYPE REF TO CL_GUI_ALV_GRID\b/);
  assert.match(example.top, /\bTYPES *: BEGIN OF TS_DATA\. INCLUDE TYPE <DDIC_TYPE>\. TYPES *: LIGHT TYPE CHAR1, COLOR TYPE CHAR4, ITAB_COL TYPE LVC_T_SCOL, END OF TS_DATA\./);
  assert.match(example.top, /\bGT_DATA TYPE (?:STANDARD )?TABLE OF TS_DATA\b/);
  assert.match(example.top, /\bGS_DATA LIKE LINE OF GT_DATA\b/);
  assert.equal((example.top.match(/\bGT_DATA (?:TYPE|LIKE)\b/g) || []).length, 1);
  assert.equal((example.top.match(/\bGS_DATA (?:TYPE|LIKE)\b/g) || []).length, 1);
  assert.match(example.top, /\bGT_SORT TYPE LVC_T_SORT\b/);
  assert.match(example.top, /\bGS_LAYOUT TYPE LVC_S_LAYO\b/);
  assert.match(example.top, /\bGT_FCAT TYPE LVC_T_FCAT\b/);
  assert.doesNotMatch(example.top, /\b(?:PA_VARI|GS_ITCOL|GT_UIFUNC|GS_VARIANT)\b/);
  assert.equal(example.flow, 'PROCESS BEFORE OUTPUT. MODULE STATUS_0100. MODULE CLEAR_OK_CODE. MODULE INIT_ALV. PROCESS AFTER INPUT. MODULE USER_COMMAND_0100.');
  assert.equal(example.status, "SET PF-STATUS 'S100'. SET TITLEBAR 'T100'.");
  assert.equal(example.clear, 'CLEAR OK_CODE.');
  // Ignore nested SY-SUBRC checks when finding the end of the first PBO branch.
  assert.match(example.init, /^IF GO_CONTAINER IS INITIAL\./);
  const branches = example.init.replace(/IF SY-SUBRC\b.*?ENDIF\./g, '');
  const [firstPbo, nextPbo] = branches.split(' ELSEIF GO_ALV_GRID IS BOUND. ');
  assert.doesNotMatch(firstPbo, /REFRESH_TABLE_DISPLAY|ENDIF\./);
  assert.equal(nextPbo, 'GO_ALV_GRID->REFRESH_TABLE_DISPLAY( ). ENDIF.',
    'later PBOs refresh the existing grid without recreating it or querying again');
  assert.match(firstPbo, /CREATE OBJECT GO_CONTAINER\b.*CONTAINER_NAME *= *'<CONTROL_NAME>'.*CREATE OBJECT GO_ALV_GRID\b.*I_PARENT *= *GO_CONTAINER\b/);
  assert.match(firstPbo, /GO_ALV_GRID->SET_TABLE_FOR_FIRST_DISPLAY\b.*I_STRUCTURE_NAME *= *'<DDIC_TYPE>'.*IT_OUTTAB *= *GT_DATA\b/);
  assert.match(firstPbo, /I_PARENT = GO_CONTAINER\b.*CALL METHOD GO_ALV_GRID->SET_TABLE_FOR_FIRST_DISPLAY EXPORTING .*IS_LAYOUT = GS_LAYOUT CHANGING IT_OUTTAB = GT_DATA\b/);
  assert.doesNotMatch(example.init, /GS_VARIANT|I_SAVE|PA_VARI|PERFORM SET_SORT|PERFORM SET_EXCLUDE|GT_EXCLUDE|GT_UIFUNC|IT_TOOLBAR_EXCLUDING|IT_FIELDCATALOG|IT_SORT|IT_FILTER/);
  assert.equal(example.buttons, "CASE OK_CODE. WHEN 'BACK' OR 'CANCEL'. LEAVE TO SCREEN 0. WHEN 'EXIT'. LEAVE PROGRAM. ENDCASE.");
  assert.match(example.select, /^SELECT \* FROM <DB_TABLE> INTO CORRESPONDING FIELDS OF TABLE GT_DATA WHERE <FIELD_1> IN SO_CAR AND <FIELD_2> IN SO_CON AND <FIELD_3> IN SO_FDT\./);
  assert.doesNotMatch(example.select, /LOOP|MODIFY|GS_ITCOL/);
  assert.match(raw.select, /^\*  LOOP AT gt_data INTO gs_data\.[\s\S]*<HIGH_LIMIT>[\s\S]*<LOW_LIMIT>[\s\S]*<ROW_COLOR>[\s\S]*<CELL_FIELD>[\s\S]*<INVERSE>[\s\S]*^\*  ENDLOOP\./m);
  assert.equal(example.layout, "GS_LAYOUT-GRID_TITLE = '<GRID_TITLE>'. GS_LAYOUT-ZEBRA = 'X'. GS_LAYOUT-CWIDTH_OPT = 'X'. GS_LAYOUT-EXCP_FNAME = 'LIGHT'. GS_LAYOUT-EXCP_LED = 'X'. GS_LAYOUT-INFO_FNAME = 'COLOR'. GS_LAYOUT-CTAB_FNAME = 'ITAB_COL'.");
  assert.equal(example.sort, "DATA LS_SORT TYPE LVC_S_SORT. CLEAR GT_SORT. LS_SORT-FIELDNAME = '<SORT_FIELD_1>'. LS_SORT-UP = 'X'. APPEND LS_SORT TO GT_SORT. CLEAR LS_SORT. LS_SORT-FIELDNAME = '<SORT_FIELD_2>'. LS_SORT-DOWN = 'X'. APPEND LS_SORT TO GT_SORT.");
  assert.equal(example.exclude, 'CLEAR GT_UIFUNC.');
  assert.equal(example['booking-fields'], 'TYPES <FIELD_NAME> TYPE <DATA_ELEMENT>.');
  assert.match(example.merge, /LVC_FIELDCATALOG_MERGE.*<DDIC_TYPE>.*CT_FIELDCAT = GT_FCAT.*SY-SUBRC <> 0/);
  assert.doesNotMatch(example.merge, /READ TABLE|MODIFY|APPEND/);
  assert.match(raw.merge, /^\* +READ TABLE gt_fcat .*'<FIELD>'[\s\S]*^\* +MODIFY gt_fcat .*INDEX sy-tabix/m);
  assert.deepEqual([...new Set([...example.fieldcatalog.matchAll(/LS_FCAT-(\w+) =/g)].map(m => m[1]))],
    ['FIELDNAME','REF_TABLE','HOTSPOT','COL_POS','REF_FIELD','ICON','COLTEXT','NO_OUT']);
  assert.match(await copyCode('process-hotspot-declarations'), /FOR EVENT hotspot_click OF cl_gui_alv_grid\s+IMPORTING e_column_id es_row_no/);
  assert.match(example.hotspot, /METHOD ON_HOTSPOT\. MESSAGE I016\(BC405_408\) WITH ES_ROW_NO-ROW_ID E_COLUMN_ID-FIELDNAME\./);
  for (const [part, names] of Object.entries(handlers)) {
    const declarations = await copyCode('process-' + part + '-declarations');
    const registration = await copyCode('process-' + part + '-registration');
    assert.match(declarations, /^CLASS lcl_event_handler DEFINITION\./);
    assert.match(raw[part], /^CLASS lcl_event_handler IMPLEMENTATION\./);
    assert.deepEqual([...declarations.matchAll(/CLASS-METHODS (\w+)/g)].map(m => m[1]), names);
    assert.deepEqual([...raw[part].matchAll(/METHOD (\w+)\./g)].map(m => m[1]), names);
    assert.equal(registration, names.map(name => '    SET HANDLER lcl_event_handler=>' + name + ' FOR go_alv_grid.').join('\n'));
    for (const line of registration.split('\n')) assert.ok(raw.init.includes('*' + line));
  }
  assert.match(await copyCode('process-double-click-declarations'), /FOR EVENT double_click OF cl_gui_alv_grid\s+IMPORTING e_column es_row_no/);
  assert.match(example['double-click'], /METHOD ON_DOUBLE_CLICK\. MESSAGE I016\(BC405_408\) WITH ES_ROW_NO-ROW_ID E_COLUMN-FIELDNAME\./);
  assert.match(await copyCode('process-context-menu-declarations'), /FOR EVENT context_menu_request OF cl_gui_alv_grid\s+IMPORTING e_object\./);
  assert.match(example['context-menu'], /METHOD ON_CONTEXT_MENU_REQUEST\. CALL METHOD CL_CTMENU=>LOAD_GUI_STATUS EXPORTING PROGRAM = SY-CPROG STATUS = '<MENU_STATUS>' MENU = E_OBJECT\./);
  assert.match(cards[parts.indexOf('context-menu')], /예 &#39;ZMENU&#39;/);
  assert.match(await copyCode('process-toolbar-declarations'), /FOR EVENT toolbar OF cl_gui_alv_grid\s+IMPORTING e_object\.[\s\S]*FOR EVENT user_command OF cl_gui_alv_grid\s+IMPORTING e_ucomm\./);
  assert.match(example.toolbar, /LS_BUTTON TYPE STB_BUTTON.*BUTN_TYPE = 3.*APPEND LS_BUTTON TO E_OBJECT->MT_TOOLBAR.*CASE E_UCOMM/);
  assert.doesNotMatch(raw.toolbar, /READ TABLE|CHECK sy-subrc|중복 방지/i);
  assert.equal(example.toolbar.match(/APPEND LS_BUTTON TO E_OBJECT->MT_TOOLBAR/g).length, 3);
  for (const fc of ['FC1','FC2']) {
    assert.ok(example.toolbar.includes("LS_BUTTON-FUNCTION = '" + fc + "'."));
    assert.ok(example.toolbar.includes("WHEN '" + fc + "'."));
  }
  assert.match(await copyCode('process-list-button-declarations'), /btn_text TYPE c LENGTH 20,\s+itab_btn TYPE lvc_t_styl,$/);
  assert.match(example['list-button'], /LOOP AT GT_DATA INTO GS_DATA.*GS_DATA-BTN_TEXT = '<BUTTON_TEXT>'.*LS_STYLE-FIELDNAME = 'BTN_TEXT'.*CL_GUI_ALV_GRID=>MC_STYLE_BUTTON.*INSERT LS_STYLE INTO TABLE GS_DATA-ITAB_BTN.*MODIFY GT_DATA FROM GS_DATA TRANSPORTING BTN_TEXT ITAB_BTN.*ENDLOOP/);
  assert.equal(await copyCode('process-button-layout-declarations'), "  gs_layout-stylefname = 'ITAB_BTN'.");
  assert.doesNotMatch(raw['list-button'], /DELETE gs_data-itab_btn/i);
  assert.match(example['button-layout'], /LS_FCAT-FIELDNAME = 'BTN_TEXT'\. LS_FCAT-COLTEXT = '<BUTTON_TITLE>'\. LS_FCAT-COL_POS = <BUTTON_POSITION>\. APPEND LS_FCAT TO GT_FCAT/);
  assert.match(cards[parts.indexOf('button-layout')], /&lt;BUTTON_POSITION&gt;.*?class="foundation-example">"예 14<\/span>/);
  assert.match(await copyCode('process-button-click-declarations'), /FOR EVENT button_click OF cl_gui_alv_grid\s+IMPORTING es_col_id es_row_no/);
  assert.match(example['button-click'], /CASE ES_COL_ID-FIELDNAME.*WHEN 'BTN_TEXT'\. READ TABLE GT_DATA INTO GS_DATA INDEX ES_ROW_NO-ROW_ID.*IF SY-SUBRC = 0.*CALL SCREEN <DETAIL_SCREEN> STARTING AT 3 3/);
  assert.match(alvHtml, /class="foundation-example">"예 &#39;Invoice Detail&#39;<\/span>/);
  assert.match(alvHtml, /class="foundation-example">"예 0110<\/span>/);
  for (const part of events) {
    const tab = part === 'context-menu' ? 'l4' : part === 'toolbar' ? 'l3' : ['double-click','hotspot'].includes(part) ? 'l1' : 'l2';
    assert.ok(cards[parts.indexOf(part)].includes('href="#doc/bc405-05/' + tab + '"'));
  }

  // In-page switches keep keyboard focus in the picker and do not jump down to the code.
  const pickerPage = h.nodes.foundationPage;
  const query = pickerPage.querySelector;
  const priorScroll = h.window.scrollTo;
  const focused = [];
  h.document.activeElement = { hasAttribute: () => false, closest: sel => sel === '.foundation-alv-tabs' };
  pickerPage.contains = el => el === h.document.activeElement;
  pickerPage.querySelector = sel => {
    if (sel === '.foundation-alv-tab[aria-current="page"]') return {
      focus(options) { assert.equal(options.preventScroll, true); focused.push(h.location.hash); }
    };
    return query.call(pickerPage, sel);
  };
  h.window.scrollTo = assert.fail;
  for (const { href } of alvTabs.slice(1)) {
    h.location.hash = href;
    h.fireHashchange();
    const html = h.nodes.foundationPage.innerHTML;
    checkAlvTabs(html, href);
    const id = href.split('/').at(-1);
    assert.equal((html.match(/<article class="foundation-snippet"/g) || []).length, 1, id);
    const ids = partTargets(id.slice('process-'.length));
    assert.deepEqual([...html.matchAll(/data-copy-target="([^"]+)"/g)].map(m => m[1]), ids);
    for (const target of ids) await copyCode(target);
  }
  h.location.hash = alvTabs[0].href;
  h.fireHashchange();
  checkAlvTabs(h.nodes.foundationPage.innerHTML, '#foundation');
  assert.equal((h.nodes.foundationPage.innerHTML.match(/<article class="foundation-snippet"/g) || []).length, parts.length);
  assert.deepEqual(focused, [...alvTabs.slice(1), alvTabs[0]].map(link => link.href));
  h.window.scrollTo = priorScroll;
  h.document.activeElement = null;
  delete pickerPage.contains;
  pickerPage.querySelector = query;

  // Flex rows add a visual line break to the literal newline on native Ctrl+C.
  const css = fs.readFileSync('css/style.css', 'utf8');
  assert.match(css, /\.foundation-snippet-code \.sap-code-line,\s*\.foundation-snippet-code \.sap-code-number\s*\{\s*display:\s*inline-block;/);

  async function checkCustomerRange(id, inputKind) {
    const declaration = await copyCode(id + '-declarations');
    assert.ok(declaration.startsWith(inputKind + ': gv_fld1 TYPE <RANGE_FIELD>,'));
    assert.match(declaration, /gv_fld2 TYPE <RANGE_FIELD>\.\s+DATA: gr_cnum TYPE RANGE OF <RANGE_FIELD>,\s+gs_cnum LIKE LINE OF gr_cnum\.$/);
    const card = h.nodes.foundationPage.innerHTML.split('id="foundation-' + id + '"')[1].split('</article>')[0];
    assert.match(card, /WHERE id IN gr_cnum/);
    assert.match(card, /예 SCUSTOM-ID/);
    assert.match(card, /data-doc-tab="selection-conditions" data-doc-term="TYPE RANGE OF"/);
    assert.equal(await copyCode(id), raw.range);
  }
  const rangeBranches = raw.range.trim().split(/\s+(?:ELSE)?IF /);
  assert.equal(rangeBranches.shift(), 'CLEAR: gr_cnum, gs_cnum.');
  assert.equal(rangeBranches.length, 3);
  for (const [index, [condition, option, low]] of [
    ['gv_fld1 IS NOT INITIAL AND gv_fld2 IS NOT INITIAL', 'BT', 'gv_fld1'],
    ['gv_fld1 IS NOT INITIAL', 'GE', 'gv_fld1'],
    ['gv_fld2 IS NOT INITIAL', 'LE', 'gv_fld2']
  ].entries()) {
    assert.equal(rangeBranches[index].trim().replace(/\s+/g, ' '), [
      condition + '.', "gs_cnum-sign = 'I'.", "gs_cnum-option = '" + option + "'.",
      'gs_cnum-low = ' + low + '.', ...(option === 'BT' ? ['gs_cnum-high = gv_fld2.'] : []),
      'APPEND gs_cnum TO gr_cnum.', ...(option === 'LE' ? ['ENDIF.'] : [])
    ].join(' '));
  }
  async function checkFlightEntries(id) {
    const declaration = await copyCode(id + '-declarations');
    assert.match(declaration, /gt_spfli\s+TYPE TABLE OF <SOURCE_TABLE>,\s+gt_flights TYPE TABLE OF <DB_TABLE>\./);
    const code = await copyCode(id);
    assert.equal(code, raw['flight-entries']);
    assert.match(code, /SORT gt_spfli BY <FIELD_1> <FIELD_2>\.\s+DELETE ADJACENT DUPLICATES FROM gt_spfli COMPARING <FIELD_1> <FIELD_2>\./);
    assert.match(code, /CLEAR gt_flights\.\s+IF gt_spfli IS NOT INITIAL\.\s+SELECT \*\s+INTO TABLE gt_flights\s+FROM <DB_TABLE>\s+FOR ALL ENTRIES IN gt_spfli\s+WHERE <FIELD_1> = gt_spfli-<FIELD_1>\s+AND <FIELD_2> = gt_spfli-<FIELD_2>\.\s+ENDIF\.$/);
    const card = h.nodes.foundationPage.innerHTML.split('id="foundation-' + id + '"')[1].split('</article>')[0];
    assert.match(card, /예 SPFLI/);
    assert.match(card, /예 SFLIGHT/);
    assert.match(card, /data-doc-tab="l1" data-doc-term="FOR ALL ENTRIES"/);
  }
  await checkFlightEntries('process-flight-entries');
  await checkCustomerRange('process-range', 'DATA');
  // Module Pool and Report retain their own independently copyable snippets.
  switchMode('screen');
  await checkCustomerRange('screen-customer-range', 'DATA');
  await checkFlightEntries('screen-flight-entries');
  const originalFields = /\b(?:sflight|scarr|spfli|sdyn_conn|sairport|carrid|connid|fldate|carrname|airpfrom)\b/i;
  const lessonCode = (id, label) => h.window.WIKI_DOCS[id].sections
    .flatMap(section => section.blocks || []).find(block => block.label === label)?.code;
  assert.doesNotMatch(withoutExamples(h.nodes.foundationPage.innerHTML), originalFields);
  assert.match(withoutMarks(h.nodes.foundationPage.innerHTML), /&lt;SCREEN_STRUCTURE&gt;-&lt;FIELD_1&gt;/);
  assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /data-copy-target="process-|gv_gubun/);
  assert.match(h.nodes.foundationPage.innerHTML, /TOP 기본 선언 \(TABLES · OK_CODE\)/);
  assert.match(h.nodes.foundationPage.innerHTML, /STATUS_0100 \(GUI Status · GUI Title\)/);
  assert.match(h.nodes.foundationPage.innerHTML, /USER_COMMAND_0100 \(OK_CODE 분기 \+ CLEAR\)/);
  const screenTop = await copyCode('screen-top');
  assert.match(screenTop, /TABLES: <SCREEN_STRUCTURE>\.[\s\S]*ok_code\s+TYPE sy-ucomm[\s\S]*wa_data TYPE <DB_TABLE>\./);
  assert.match(await copyCode('screen-flow-logic'), /PROCESS BEFORE OUTPUT\.[\s\S]*PROCESS AFTER INPUT\./);
  assert.match(await copyCode('screen-status'), /SET PF-STATUS 'STATUS_0100'/);
  for (const id of ['screen-clear-ok', 'screen-modify', 'screen-tabstrip', 'screen-exit-command']) {
    assert.match(await copyCode(id), /^  \S/);
  }
  assert.equal(await copyCode('screen-cursor'), "  SET CURSOR FIELD '<SCREEN_STRUCTURE>-<FIELD_1>'.");
  const screenQuery = await copyCode('screen-get-data');
  assert.match(screenQuery, /^  SELECT SINGLE \*\s+INTO wa_data\s+FROM <DB_TABLE>[\s\S]*CLEAR wa_data\./);
  assert.match(await copyCode('screen-tabstrip-declarations'), /^CONTROLS:/);
  const chain = await copyCode('screen-field-chain');
  for (const n of [1, 2, 3]) {
    assert.ok(screenQuery.includes(`<FIELD_${n}> = <SCREEN_STRUCTURE>-<FIELD_${n}>`));
    assert.ok(chain.includes(`<SCREEN_STRUCTURE>-<FIELD_${n}>`));
  }
  assert.match(chain, /MODULE check_input ON CHAIN-REQUEST\./);
  const command = await copyCode('screen-user-command');
  assert.match(command, /CLEAR ok_code\./);
  assert.match(command, /CASE save_ok\./);
  assert.match(command, /LEAVE TO SCREEN 0\./);
  const pov = await copyCode('pov-flow');
  assert.match(pov, /TABLES <SCREEN_STRUCTURE>\.\s+DATA gt_airport TYPE TABLE OF <F4_TABLE>\./);
  assert.match(pov, /PROCESS ON VALUE-REQUEST\.\s+FIELD <SCREEN_STRUCTURE>-<FIELD_1> MODULE f4_airpfrom\./);
  assert.match(h.nodes.foundationPage.innerHTML, /I01 Include · MODULE F4_AIRPFROM/);
  const povModule = await copyCode('pov-module');
  assert.match(povModule, /^  SELECT \* FROM <F4_TABLE> INTO TABLE gt_airport\.[\s\S]*F4IF_INT_TABLE_VALUE_REQUEST/);
  assert.match(povModule, /retfield\s*= '<F4_KEY>'[\s\S]*dynprofield\s*= '<SCREEN_STRUCTURE>-<FIELD_1>'/);
  assert.match(lessonCode('bc410-04', 'F4IF_INT_TABLE_VALUE_REQUEST · 출발 공항 ID 반환'), /FROM sairport[\s\S]*SDYN_CONN-AIRPFROM/);

  switchMode('report');
  await checkCustomerRange('customer-range', 'PARAMETERS');
  await checkFlightEntries('flight-entries');
  assert.doesNotMatch(withoutExamples(h.nodes.foundationPage.innerHTML), originalFields);
  assert.match(withoutMarks(h.nodes.foundationPage.innerHTML), /&lt;DB_TABLE&gt;-&lt;FIELD_1&gt;/);
  assert.doesNotMatch(h.nodes.foundationPage.innerHTML, /data-copy-target="process-/);
  const tables = await copyCode('tables');
  assert.match(tables, /TYPES: BEGIN OF ts_data,/);
  assert.match(tables, /TYPES: BEGIN OF ts_output,/);
  assert.match(tables, /DATA gs_data LIKE LINE OF gt_data\./);
  assert.match(tables, /DATA gs_output LIKE LINE OF gt_output\./);
  assert.doesNotMatch(tables, /rt_carr|gv_begda|REPORT |PUSHBUTTON|F4IF_|TABBED BLOCK|VALUE-REQUEST/);
  for (const n of [1, 2, 3]) {
    assert.equal(tables.split(`<FIELD_${n}> TYPE <DB_TABLE>-<FIELD_${n}>`).length - 1, 2);
  }
  assert.match(await copyCode('selection'), /SELECT-OPTIONS:\s+so_carr FOR gs_data-<FIELD_1>,\s+so_date FOR gs_data-<FIELD_3>\./);
  assert.match(await copyCode('default-carrier'), /so_carr-low\s+= '<DEFAULT_VALUE>'/);
  assert.match(await copyCode('select'), /SELECT <FIELD_1> <FIELD_2> <FIELD_3>[\s\S]*FROM <DB_TABLE>\s+WHERE <FIELD_1> IN so_carr\s+AND <FIELD_3> IN so_date\./);
  assert.match(await copyCode('output'), /LOOP AT gt_data/);
  const rangeDeclarations = await copyCode('range-declarations');
  assert.match(rangeDeclarations, /DATA rt_carr TYPE RANGE OF <DB_TABLE>-<FIELD_1>\./);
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
    assert.ok(tabs.includes(`TYPE <DB_TABLE>-<FIELD_${n}>.`));
    assert.ok(tabs.includes('tab' + n + ' USER-COMMAND comm' + n + ' DEFAULT SCREEN 10' + n + '.'));
  }
  assert.match(await copyCode('selection-tabs'), /tabs-activetab\s*= 'TAB2'\.[\s\S]*tabs-dynnr\s*= '0102'\./);
  const f4Declaration = await copyCode('carrier-f4-declarations');
  assert.match(f4Declaration, /<F4_KEY>\s+TYPE <F4_TABLE>-<F4_KEY>,\s+<F4_TEXT> TYPE <F4_TABLE>-<F4_TEXT>/);
  assert.match(f4Declaration, /DATA gt_carr TYPE TABLE OF ts_carr\./);
  const reportF4 = await copyCode('carrier-f4');
  assert.match(reportF4, /ON VALUE-REQUEST FOR so_carr-low\.\s+SELECT <F4_KEY> <F4_TEXT> FROM <F4_TABLE> INTO TABLE gt_carr\./);
  assert.match(reportF4, /F4IF_INT_TABLE_VALUE_REQUEST[\s\S]*retfield\s*= '<F4_KEY>'[\s\S]*dynprofield\s*= 'SO_CARR-LOW'[\s\S]*value_tab\s*= gt_carr/);
  const hide = await copyCode('pushbutton-hide');
  assert.match(hide, /TABLES sscrfields\.[\s\S]*pa_con TYPE <DB_TABLE>-<FIELD_2>\./);
  assert.match(hide, /USER-COMMAND hid\.[\s\S]*WHEN 'HID'\./);
  assert.match(await copyCode('pushbutton-group'), /gv_conn TYPE <DB_TABLE>-<FIELD_2>\.[\s\S]*screen-group1 = 'CON'/);
  assert.match(lessonCode('bc405-02', 'PUSHBUTTON · HID로 PA_CON 숨기기'), /pa_con TYPE spfli-connid\./);

  // Validate the actual highlighted output of every copy target, including
  // optional declarations and the lesson snippets inserted at runtime.
  for (const mode of ['alv','report','screen']) {
    switchMode(mode);
    const html = h.nodes.foundationPage.innerHTML;
    for (const row of html.split('\n').filter(row => row.includes('<mark>') && row.includes('sap-code-line'))) {
      assert.match(row, /class="foundation-example">"?예 [^<]+<\/span>/, 'display an example next to each slot in ' + row.slice(0,190));
    }
    assert.doesNotMatch(baseCards(html), /\b(?:sbook|sflight|scarr|spfli|sdyn_conn|sairport)\b/i);
    assert.equal((html.match(/<mark>/g) || []).length,
      (html.match(/<mark>&lt;[A-Z][A-Z0-9_]*&gt;<\/mark>/g) || []).length);
    for (const [, id] of html.matchAll(/data-copy-target="([^"]+)"/g)) {
      const code = await copyCode(id);
      assert.doesNotMatch(code, /<mark>|&lt;|&gt;/);
      for (const slot of code.match(/<[A-Z][A-Z0-9_]*>/g) || []) {
        assert.ok(html.includes('<mark>&lt;' + slot.slice(1, -1) + '&gt;</mark>'), id + ': ' + slot);
      }
    }
  }

  // A Planner deep link must respect current identity, grant, session and menu locks.
  const jump = createHarness('#planner');
  const student = { id: 'active', role: 'student', status: 'approved', tools: { foundation: true } };
  let current = student;
  jump.window.CodeWikiAuth.getCurrentUser = () => current;
  jump.api.setUser(student);
  let enabled = false;
  jump.window.CodeWikiTelemetry = { isMenuEnabled: key => key !== 'page:foundation' || enabled };
  const open = () => jump.api.openSnippet('planner-alv-init');
  async function noPlannerCode() {
    assert.equal(jump.api.plannerCode('customer-range-declarations'), '');
    assert.equal(jump.api.plannerCode('radio-command'), '');
    assert.equal(jump.api.plannerFeature('SET CURSOR FIELD', 'screen'), null);
    assert.equal(jump.api.plannerComponent('NO_HEADERS'), null);
    assert.equal(await jump.api.copyPlannerCode('customer-range'), false);
  }
  assert.equal(open(), false, 'remote lock');
  await noPlannerCode();
  enabled = true;
  assert.match(jump.api.plannerCode('customer-range-declarations'), /PARAMETERS[\s\S]*<mark>&lt;RANGE_FIELD&gt;<\/mark>/);
  assert.equal(await jump.api.copyPlannerCode('customer-range'), true);
  assert.match(jump.copied.at(-1), /CLEAR: gr_cnum, gs_cnum\.[\s\S]*APPEND gs_cnum TO gr_cnum\./);
  assert.doesNotMatch(jump.copied.at(-1), /<mark>|<span/);
  assert.equal(jump.api.plannerCode('unknown'), '');
  assert.equal(jump.api.plannerFeature('SET CURSOR FIELD', 'screen').id, 'screen-cursor');
  assert.equal(jump.api.plannerFeature('SET CURSOR FIELD', 'report'), null);
  const headers = jump.api.plannerComponent('NO_HEADERS');
  assert.equal(headers.id, 'gs_layout-no_headers');
  assert.equal(jump.api.plannerComponent('GS_LAYOUT-NO_HEADERS').id, headers.id);
  assert.equal(await jump.api.copyPlannerCode(headers.id), true);
  assert.match(jump.copied.at(-1), /^gs_layout-no_headers = 'X'\./);
  assert.equal(jump.api.plannerComponent('LS_FCAT-JUST').choices, true);
  assert.equal(jump.api.plannerComponent('GS_LAYOUT-OBJECT_KEY'), null, 'documentation only');
  const quick = { window: jump.window };
  vm.runInNewContext(fs.readFileSync('js/planner-quick-guide.js','utf8'), quick);
  const actions = jump.window.CodeWikiPlannerQuickGuide;
  for (const program of ['report', 'screen']) {
    const domain = actions.lookup('도메인에 있는 Fixed Value를 옆 행에 표시하고 싶어', program);
    assert.equal(domain.id, 'domain');
    const other = actions.compare(domain.id, program, 'Fixed Value');
    assert.ok(other.steps.some(s => s.snippet === (program === 'report' ? 'domain-screen-loop' : 'domain-report-loop')));
    const parts = [];
    for (const {snippet} of domain.steps) if (snippet) {
      assert.ok(jump.api.plannerCode(snippet), snippet);
      assert.equal(await jump.api.copyPlannerCode(snippet), true);
      parts.push(jump.copied.at(-1));
    }
    const code = parts.join('\n');
    assert.match(code, /custtype\s+TYPE scustom-custtype,\s+custtype_txt TYPE dd07v-ddtext/);
    assert.match(code, /CALL FUNCTION 'GET_DOMAIN_VALUES'[\s\S]*'S_CUSTTYPE'[\s\S]*values_tab\s+= gt_domain[\s\S]*LOOP AT/);
    assert.match(code, /CLEAR gs_\w+-custtype_txt\.\s+READ TABLE gt_domain[\s\S]*domvalue_l = gs_\w+-custtype\.\s+IF sy-subrc = 0\.\s+gs_\w+-custtype_txt = gs_domain-ddtext\./);
    assert.match(code, /MODIFY gt_(output|data) FROM gs_\1 TRANSPORTING custtype_txt/);
    if (program === 'screen') assert.match(code, /LOOP AT gt_data[\s\S]*'CUSTTYPE'[\s\S]*'CUSTTYPE_TXT'[\s\S]*it_fieldcatalog = gt_fcat/);
    else assert.match(code, /LOOP AT gt_output/);
    for (const term of ['Range Table','라디오 버튼','PARAMETERS','ALV','ALV Grid','F4','SELECT-OPTIONS',
      'FOR ALL ENTRIES','DELETE ADJACENT DUPLICATES','Context Menu','우클릭','LOAD_GUI_STATUS','CONTEXT_MENU_REQUEST',
      'SELECT','NO_HEADERS','툴바 숨기기','List Button','BUTTON_CLICK','HOTSPOT_CLICK','COLLECT','SET_SORT','SET_LAYOUT','Field Catalog']) {
      const action = actions.lookup(term, program);
      assert.ok(action, program + ' ' + term);
      for (const {snippet} of action.steps) if (snippet) {
        assert.ok(jump.api.plannerCode(snippet), snippet);
      }
      const alt = actions.compare(action.id, program, term);
      if (['Range Table','라디오 버튼','PARAMETERS','ALV','ALV Grid','F4','SELECT-OPTIONS','FOR ALL ENTRIES'].includes(term)) {
        assert.ok(alt);
        assert.notEqual(alt.steps.map(row => row.snippet).join(), action.steps.map(row => row.snippet).join());
      } else assert.equal(alt, null);
    }
  }
  for (const id of ['full', 'screen-full', 'planner-alv-full']) assert.equal(jump.api.openSnippet(id), false);
  assert.equal(jump.api.openSnippet('unknown'), false);
  jump.setToken('');
  assert.equal(open(), false, 'expired token');
  await noPlannerCode();
  jump.setToken('live');
  current = { ...student, id: 'another' };
  assert.equal(open(), false, 'different signed-in student');
  await noPlannerCode();
  current = { ...student, tools: { foundation: false } };
  assert.equal(open(), false, 'revoked grant');
  await noPlannerCode();
  assert.equal(jump.location.hash, '#planner');
  current = student;
  for (const part of removedBookingCards) {
    assert.equal(jump.api.snippetHash('planner-alv-' + part), null);
    assert.equal(jump.api.openSnippet('planner-alv-' + part), false);
    assert.equal(jump.location.hash, '#planner');
  }
  let scrolled = '';
  let reveal;
  jump.window.requestAnimationFrame = callback => { reveal = callback; };
  const page = jump.nodes.foundationPage;
  page.querySelector = selector => page.innerHTML.includes('id="' + selector.slice(1) + '"') ? {
    focus() {},
    closest: () => ({ scrollIntoView() { scrolled = selector; } })
  } : null;
  assert.equal(open(), true);
  assert.equal(jump.location.hash, '#foundation/alv/process-init');
  jump.fireHashchange();
  checkAlvTabs(page.innerHTML, jump.location.hash);
  assert.doesNotMatch(page.innerHTML, /data-copy-target="process-(?!init")/);
  assert.equal(scrolled, '', 'Planner closes its dialog before focus moves');
  reveal();
  assert.equal(scrolled, '#foundation-process-init');
  const planner = { window: {} };
  vm.runInNewContext(fs.readFileSync('js/alv-template.js', 'utf8'), planner);
  vm.runInNewContext(fs.readFileSync('js/planner-alv.js', 'utf8'), planner);
  const steps = [...planner.window.CodeWikiReportAlv.steps.values()];
  // Only the setup fragments are shared. Foundation keeps the design options.
  const normalize = text => text.toUpperCase().replace(/".*$/gm, '').replace(/\s+/g, ' ').replace(/\s*:\s*/g, ': ');
  const syntax = normalize(steps.map(step => step.syntax).join('\n'));
  for (const fragment of [
    example.main.replaceAll('<PROGRAM_NAME>', 'ZBC405_PROCESS'),
    ...example.top.match(/\b(?:GT_DATA|GS_DATA) (?:TYPE|LIKE) [^,.]+/g),
    example.e01.split(' START-OF-SELECTION.')[0].replace(/>[:,.]/g, end => '> NO-EXTENSION NO INTERVALS' + end.slice(-1)),
    ...firstPbo.match(/(?:I_STRUCTURE_NAME|IT_OUTTAB) = \S+/g)
  ]) assert.ok(syntax.includes(normalize(fragment)), 'Missing ALV guide syntax: ' + fragment);
  assert.match(syntax, /TYPES TS_DATA TYPE <DDIC_TYPE>\./);
  assert.doesNotMatch(syntax, /GT_OUTPUT|GT_EXCLUDE|LS_FCAT|IT_FIELDCATALOG|SET_LAYOUT|GS_VARIANT|GET_DATA|IT_SORT/);
  assert.equal(optionalBindings.length, 6, 'Foundation still includes the optional design bindings');
  assert.doesNotMatch(example.fieldcatalog, /TELNO|TELEPHONE/);
  const targets = steps.map(step => step.snippet).filter(Boolean);
  for (const key of targets) assert.ok(Object.hasOwn(plannerSnippets, key.slice('planner-alv-'.length)), key);
  for (const [suffix, part] of Object.entries(plannerSnippets)) {
    const key = 'planner-alv-' + suffix;
    const setup = ['includes','events','data','status','clear','init','control','buttons','flow'];
    assert.equal(targets.includes(key), setup.includes(suffix), 'ALV setup link ' + key);
    scrolled = '';
    assert.equal(jump.api.openSnippet(key), true, key);
    assert.equal(jump.location.hash, '#foundation/alv/process-' + part);
    assert.equal(jump.api.snippetHash(key), jump.location.hash);
    assert.equal(jump.api.isPageHash(jump.location.hash), true);
    jump.fireHashchange();
    if (listPages.includes(jump.location.hash)) checkAlvTabs(page.innerHTML, jump.location.hash);
    reveal();
    assert.equal(scrolled, '#foundation-process-' + part, key);
  }
  scrolled = '';
  assert.equal(open(), true);
  jump.fireHashchange();
  const oldReveal = reveal;
  jump.api.openSnippet('planner-alv-sort');
  jump.fireHashchange();
  oldReveal();
  assert.equal(scrolled, '', 'a delayed jump cannot steal focus after switching snippets');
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

  for (const mode of ['screen', 'report']) {
    const direct = createHarness('#foundation/' + mode);
    direct.api.setUser(student);
    assert.ok(direct.nodes.foundationPage.innerHTML.includes('aria-selected="true" data-foundation-mode="' + mode + '"'));
    direct.api.setUser({ ...student, tools: { foundation: false } });
    assert.equal(direct.location.hash, '#doc/welcome-abap');
    assert.equal(direct.nodes.foundationPage.innerHTML, '');
  }
  const direct = createHarness('#foundation/alv/process-sort');
  const seen = [];
  direct.nodes.foundationPage.querySelector = sel => ({
    focus() {}, closest: () => ({ scrollIntoView: () => seen.push(sel) })
  });
  direct.api.setUser(student);
  direct.api.setUser(student);
  checkAlvTabs(direct.nodes.foundationPage.innerHTML, '#foundation/alv/process-sort');
  assert.match(direct.nodes.foundationPage.innerHTML, /data-copy-target="process-sort"/);
  assert.doesNotMatch(direct.nodes.foundationPage.innerHTML, /data-copy-target="process-(?!sort")/);
  assert.deepEqual(seen, ['#foundation-process-sort'], 'restore a specific card once without moving on session refresh');
  assert.equal(direct.api.snippetHash('missing'), null);
  for (const bad of ['#foundationx', '#foundation/constructor', '#foundation/report/foo', '#foundation/alv/not-a-card', '#foundation/alv/process-init/extra']) {
    assert.equal(direct.api.isPageHash(bad), false);
  }
  const nonOwnerReload = createHarness('#foundation/alv/process-top');
  nonOwnerReload.api.setUser({ id: '00000000-0000-4000-8000-000000000088', role: 'student', status: 'approved' });
  assert.equal(nonOwnerReload.nodes.foundationPage.hidden, true);
  assert.equal(nonOwnerReload.location.hash, '#doc/welcome-abap');
  assert.equal(nonOwnerReload.nodes.foundationPage.innerHTML, '');

  // 6. Static wiring checks
  const html = fs.readFileSync('index.html', 'utf8');
  assert.match(html, /<a [^>]*href="#foundation"[^>]*id="openFoundationBtn"[^>]*hidden/);
  assert.match(html, /id="foundationPage"[^>]*hidden/);
  assert.match(html, /src="js\/foundation\.js(?:\?v=[^"]+)?"/);
  for (const entry of [html, fs.readFileSync('planner.html','utf8')]) {
    const shared = entry.indexOf('src="js/alv-template.js');
    assert.ok(shared >= 0 && shared < entry.indexOf('src="js/planner-alv.js'));
    if (entry === html) assert.ok(shared < entry.indexOf('src="js/foundation.js'));
  }

  const authJs = fs.readFileSync('js/auth.js', 'utf8');
  assert.match(authJs, /CodeWikiFoundation\?\.setUser\?\.\(user\)/);

  const appJs = fs.readFileSync('js/app.js', 'utf8');
  assert.match(appJs, /\bregisterPage,\s*activateRoute\b/);
  assert.match(appJs, /renderEditorCode,/);

  const telemetryJs = fs.readFileSync('js/telemetry.js', 'utf8');
  assert.match(telemetryJs, /\['page:foundation', '파운데이션', 'foundation-hidden'\]/);

  console.log('PASS: Foundation grants, Report / Module Pool / Screen 0100 ALV, Planner links, clipboard copy, reload flow, static wiring');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
