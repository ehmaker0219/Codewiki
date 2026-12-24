const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const appSource = read('js/app.js');
const pageHash = vm.runInNewContext(appSource.slice(appSource.indexOf('  function pageHash('), appSource.indexOf('  function pageFor(')) + 'pageHash', {
  window: {
    CodeWikiFoundation: { isPageHash: h => ['#foundation/report', '#foundation/alv/process-init'].includes(h) },
    CodeWikiFiStudy: { isPageHash: h => h === '#fi/step2' }
  }
});
const flush = () => new Promise(resolve => setImmediate(resolve));
const featureTabs = [
  { key: 'page:planner', label: '코드플래너', visits: 10 },
  { key: 'page:alv', label: 'ALV 만들기', visits: 9 },
  { key: 'page:fi', label: 'FI 공부', visits: 8 },
  { key: 'page:screen-map', label: 'Screen Program', visits: 5 }
];

// 1. CSV formula-injection neutralization + BOM + RFC4180 quoting in admin-insights.js.
function testCsvAndInsightsUi() {
  const created = [];
  const urls = [];
  let savedBlobText = '';
  const window = {
    WIKI_DOCS: { 'basic-session-review': { id: 'basic-session-review', title: 'Basic Session Review' } },
    CodeWikiLearning: {
      escape: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
    }
  };
  const ctx = {
    window,
    Blob: class { constructor(parts) { savedBlobText = parts.join(''); } },
    URL: { createObjectURL: () => { urls.push('created'); return 'blob:test'; }, revokeObjectURL: () => urls.push('revoked') },
    document: {
      createElement: () => {
        const el = { click() { created.push(this.download); }, remove() {} };
        return el;
      },
      body: { appendChild() {} }
    },
    setTimeout: fn => fn()
  };
  vm.runInNewContext(read('js/admin-insights.js'), ctx);
  assert.equal(typeof window.CodeWikiAdminInsights.downloadCsv, 'function');
  window.CodeWikiAdminInsights.downloadCsv('test.csv', ['이름', '메모'], [
    ['홍길동', '=CMD()'],
    ['김철수', '+1+1, "quoted"'],
    ['이영희', '@SUM(A1)'],
    ['박민수', '|DDE()'],
    ['최지우', ' =LEADING_SPACE()']
  ]);
  assert.deepEqual(created, ['test.csv']);
  assert.deepEqual(urls, ['created', 'revoked']);
  assert.ok(savedBlobText.startsWith('\uFEFF'), 'CSV includes UTF-8 BOM for Excel');
  assert.ok(savedBlobText.includes("'=CMD()"), 'CSV neutralizes leading = formula');
  assert.ok(savedBlobText.includes(`"'+1+1, ""quoted"""`), 'CSV quotes commas/quotes and neutralizes leading +');
  assert.ok(savedBlobText.includes("'@SUM(A1)"), 'CSV neutralizes leading @ formula');
  assert.ok(savedBlobText.includes("'|DDE()"), 'CSV neutralizes leading pipe DDE');
  assert.ok(savedBlobText.includes("' =LEADING_SPACE()"), 'CSV neutralizes whitespace-prefixed formula');
  assert.equal(window.CodeWikiAdminInsights.docTitle('basic-session-review'), 'Basic Session Review');
  assert.equal(window.CodeWikiAdminInsights.docTitle('page:study'), '내 공부방');
  for (const { key, label } of featureTabs) assert.equal(window.CodeWikiAdminInsights.docTitle(key), label);
}

// 2. Student telemetry: runtime sync applies maintenance, feature flags, spotlight, live notice, 1:1 DM, and anonymous events.
async function testTelemetryAndLiveNotice() {
  const rpcCalls = [];
  const docEvents = {};
  const winEvents = {};
  const timers = new Map();
  let timerSeq = 0;
  let onShellChange;
  let openedDocs = [];
  let forcedLogoutMsg = '';
  let liveNoticeShown = null;
  const checklistLocks = [];
  let popupOpen = false;
  let dialogOpen = false;
  const nodes = new Map();

  function el(id) {
    if (!nodes.has(id)) {
      const classes = new Set(id.endsWith('Overlay') || id.endsWith('Modal') ? ['hidden'] : []);
      const listeners = new Map();
      nodes.set(id, {
        id,
        innerHTML: '',
        hidden: id.endsWith('Banner'),
        onclick: null,
        classList: {
          add: (...c) => c.forEach(x => classes.add(x)),
          remove: (...c) => c.forEach(x => classes.delete(x)),
          contains: c => classes.has(c)
        },
        addEventListener(type, fn) {
          if (!listeners.has(type)) listeners.set(type, []);
          listeners.get(type).push(fn);
        },
        click() {
          for (const fn of listeners.get('click') || []) fn({ target: this });
        },
        querySelector(sel) {
          if (sel === '[data-spotlight-go]') return el('spotlightGoBtn');
          if (sel === '[data-spotlight-dismiss]') return el('spotlightDismissBtn');
          return null;
        },
        querySelectorAll: () => [],
        focus() {}
      });
    }
    return nodes.get(id);
  }

  let broadcastCb = null;
  const subscribedTopics = [];
  const fakeChannel = {
    on(type, filter, cb) { if (type === 'broadcast' && filter?.event === 'runtime_update') broadcastCb = cb; return fakeChannel; },
    subscribe() { return fakeChannel; },
    async httpSend(event, payload) { rpcCalls.push({ name: 'broadcast:' + event, args: payload }); return { success: true }; }
  };

  let syncResponse = {
    data: {
      maintenance: { enabled: false, message: '' },
      feature_flags: { dataGame: false, programReviewTabs: { 'exam-2026-12-01': false } },
      spotlight: { active: true, doc_id: 'basic-session-review', section_id: 'sec-2', label: 'Basic Session Review', message: '지금 여기 보세요!', sent_at: '2026-11-27T08:00:00Z' },
      active_notice: { id: 'n-1', badge: '긴급', title: '라이브 공지', body: '첫 번째 안내\n\n두 번째 안내', cheer: '화이팅!' },
      direct_messages: [{ id: 'dm-1', title: '1:1 확인', body: '출석번호 확인해 주세요', created_at: '2026-11-27T08:00:00Z' }]
    }
  };

  const window = {
    innerWidth: 1280,
    location: { hash: '#doc/abap-basics' },
    WIKI_DOCS: {
      'abap-sql-guide': { id: 'abap-sql-guide', title: 'ABAP SQL',
        syntaxModes: [{ id:'classic', label:'구문법' }, { id:'new', label:'신문법' }],
        sectionTabs: [{ id:'select', label:'SELECT' }, { id:'filter', label:'WHERE' }] },
      'basic-session-review': { id: 'basic-session-review', title: 'Basic Session Review', programReview: true, sections:[{},{}] },
      'exam-2026-12-01': { id: 'exam-2026-12-01', title: '11/30 Exam 1-1', programReview: true }
    },
    addEventListener: (k, fn) => { winEvents[k] = fn; },
    CodeWikiApp: { pageHash, openDoc: (...args) => openedDocs.push(args) },
    CodeWikiExamChecklist: {
      setMaintenance(locked) {
        checklistLocks.push(locked);
        if (locked) popupOpen = false;
      }
    },
    CodeWikiNotice: {
      showLiveNotice: (notice, onAck) => {
        liveNoticeShown = { notice, onAck };
        el('siteNoticeModal').classList.remove('hidden');
        return true;
      },
      close: () => { el('siteNoticeModal').classList.add('hidden'); }
    },
    CodeWikiAuth: {
      getSessionToken: () => 'stu-tok',
      handleForcedLogout: msg => { forcedLogoutMsg = msg; },
      getSupabaseClient: () => ({
        rpc: async (name, args) => {
          rpcCalls.push({ name, args });
          if (name === 'cw_client_sync') return syncResponse;
          return { data: { ok: true } };
        },
        channel: topic => { subscribedTopics.push(topic); return fakeChannel; },
        removeChannel() {}
      })
    }
  };

  // Pre-hide mentor button as js/mentoring.js does for regular students; feature flags must NOT unhide it!
  el('openMentoringBtn').hidden = true;

  const storage = new Map();
  const ctx = {
    window,
    history: { replaceState(_a, _b, hash) { window.location.hash = hash; } },
    navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0)' },
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
    crypto: { randomUUID: () => '12345678-1234-4234-8234-1234567890ab' },
    AbortController,
    MutationObserver: class {
      constructor(callback) { onShellChange = callback; }
      observe() {}
      disconnect() { onShellChange = null; }
    },
    document: {
      hidden: false,
      body: el('body'),
      getElementById: el,
      querySelectorAll: selector => dialogOpen && selector === 'dialog[open]'
        ? [{close() { dialogOpen = false; }}] : [],
      addEventListener: (k, fn) => { docEvents[k] = fn; },
      removeEventListener() {}
    },
    setTimeout: (fn, ms) => { const id = ++timerSeq; timers.set(id, { fn, ms }); return id; },
    clearTimeout: id => timers.delete(id)
  };

  vm.runInNewContext(read('js/program-review.js'), ctx);
  vm.runInNewContext(read('js/spotlight.js'), ctx);
  vm.runInNewContext(read('js/search-privacy.js'), ctx);
  vm.runInNewContext(read('js/telemetry.js'), ctx);
  const tel = window.CodeWikiTelemetry;

  tel.setUser({ id: 'stu-1', role: 'student', status: 'approved' });
  await flush();

  assert.equal(subscribedTopics[0], 'cw:runtime-signal', 'telemetry uses dedicated runtime channel isolated from presence');
  assert.equal(rpcCalls[0].name, 'cw_client_sync');
  assert.equal(rpcCalls[0].args.p_client_id, '12345678-1234-4234-8234-1234567890ab');
  assert.equal(tel.isProgramReviewEnabled('exam-2026-12-01'), false, 'individual review lock applied');
  assert.equal(tel.isProgramReviewEnabled('basic-session-review'), true, 'another review remains available');
  assert.equal(el('body').classList.contains('cw-flag-off-dataGame'), false, 'retired broad flags do not hide other menus');
  assert.equal(el('openMentoringBtn').hidden, true, 'mentor-only button stays hidden for regular student');
  assert.equal(el('liveSpotlightBanner').hidden, false, 'spotlight banner shown');
  assert.ok(el('liveSpotlightBanner').innerHTML.includes('Basic Session Review'));
  assert.equal(liveNoticeShown?.notice?.id, 'n-1', 'live notice forwarded to CodeWikiNotice');
  assert.equal(el('directMessageModal').classList.contains('hidden'), true, '1:1 DM defers until live notice closes');
  await liveNoticeShown.onAck('n-1');
  el('siteNoticeModal').classList.add('hidden');
  winEvents['cw-notice-closed']?.();
  await flush();
  assert.ok(rpcCalls.some(c => c.name === 'cw_ack_notice' && c.args.p_notice_id === 'n-1'));

  // 1:1 DM modal opens cleanly AFTER live notice closes.
  assert.equal(el('directMessageModal').classList.contains('hidden'), false, '1:1 DM modal shown after notice closes');
  el('dmConfirmBtn').click();
  await flush();
  assert.ok(rpcCalls.some(c => c.name === 'cw_ack_direct_message' && c.args.p_message_id === 'dm-1'));
  assert.equal(el('directMessageModal').classList.contains('hidden'), true);
  el('spotlightGoBtn').click();
  assert.deepEqual(openedDocs, [['basic-session-review', null, null, 'sec-2']]);
  assert.equal(el('liveSpotlightBanner').hidden, true);
  const show = async (doc_id, section_id, sent_at) => {
    syncResponse.data.spotlight = { active:true, doc_id, section_id, sent_at, message:'<img src=x>' };
    await tel.syncNow(true);
    return !el('liveSpotlightBanner').hidden;
  };
  assert.equal(await show('exam-2026-12-01', '', 'locked'), false);
  assert.equal(await show('page:admin', '', 'admin'), false);
  assert.equal(await show('page:alv', '', 'alv'), true);
  assert.match(el('liveSpotlightBanner').innerHTML, /<strong>ALV 만들기<\/strong>/);
  el('spotlightGoBtn').click();
  assert.equal(window.location.hash, '#alv', 'the banner opens ALV directly');
  assert.equal(el('liveSpotlightBanner').hidden, true);
  window.location.hash = '#doc/abap-basics';
  const switchTab = hash => {
    window.location.hash = hash;
    winEvents.hashchange();
    return !el('liveSpotlightBanner').hidden;
  };
  assert.equal(await show('basic-session-review', '', 'waiting'), true);
  assert.equal(switchTab('#planner'), false, 'an existing banner disappears as soon as the planner opens');
  assert.equal(el('liveSpotlightBanner').innerHTML, '', 'the hidden banner leaves no actionable controls');
  window.location.hash = '#doc/abap-basics';
  onShellChange();
  assert.equal(el('liveSpotlightBanner').hidden, false, 'leaving via replaceState restores an unvisited link');
  assert.equal(switchTab('#planner'), false);
  assert.equal(await show('page:planner', '', 'planner'), false, 'new announcements stay hidden in the planner');
  assert.equal(switchTab('#doc/abap-basics'), true, 'the wiki shows the most recent active announcement');
  assert.match(el('liveSpotlightBanner').innerHTML, /<strong>코드플래너<\/strong>/, 'use the destination title when the label is missing');
  let opens = 0;
  window.CodeWikiPlanner = { open() { opens++; window.location.hash = '#planner'; } };
  assert.doesNotMatch(el('liveSpotlightBanner').innerHTML, /<img/);
  el('spotlightGoBtn').click();
  assert.equal(opens, 1);
  assert.equal(window.location.hash, '#planner', 'the wiki can still link to the planner');
  assert.equal(el('liveSpotlightBanner').innerHTML, '');
  winEvents.hashchange();
  assert.equal(switchTab('#doc/abap-basics'), false, 'returning to the wiki does not replay a visited link');
  assert.equal(await show('page:planner', '', 'planner'), false, 'a dismissed banner stays dismissed');
  assert.equal(switchTab('#planner'), false);
  assert.equal(await show('basic-session-review', '', 'stopped'), false);
  syncResponse.data.spotlight = { active: false };
  await tel.syncNow(true);
  assert.equal(switchTab('#doc/abap-basics'), false, 'a stopped announcement is never restored');

  // A live feature lock closes only the active route. A child lock leaves siblings accessible.
  const beforeLock = openedDocs.length;
  const flagId = window.CodeWikiProgramReview.flagId;
  const locks = syncResponse.data.feature_flags.programReviewTabs;
  switchTab('#planner');
  locks[flagId('page:planner')] = false;
  locks[flagId('abap-sql-guide/new/select')] = false;
  await tel.syncNow(true);
  assert.deepEqual(openedDocs.slice(beforeLock), [['welcome-abap']], 'the shared router replaces a locked planner with home once');
  assert.equal(window.location.hash, '#doc/welcome-abap');
  assert.equal(tel.isMenuEnabled('page:planner'), false);
  assert.equal(tel.isMenuEnabled('page:alv'), false);
  assert.equal(tel.isMenuEnabled('abap-sql-guide', 'select', 'new'), false);
  assert.equal(tel.isMenuEnabled('abap-sql-guide', 'filter', 'new'), true);
  assert.equal(tel.isMenuEnabled('abap-sql-guide', 'select', 'classic'), true);
  assert.equal(await show('page:planner', '', 'planner-locked'), false);
  assert.equal(await show('page:alv', '', 'alv-parent-locked'), false);
  locks[flagId('page:planner')] = true;
  syncResponse.data.spotlight = { active: false };
  await tel.syncNow(true);
  assert.equal(tel.isMenuEnabled('page:planner'), true);
  assert.equal(tel.isMenuEnabled('page:alv'), true);
  assert.equal(tel.isMenuEnabled('abap-sql-guide', 'select', 'new'), false);
  switchTab('#planner');
  locks[flagId('page:alv')] = false;
  await tel.syncNow(true);
  assert.equal(window.location.hash, '#planner', 'locking only ALV leaves the planner open');
  assert.equal(openedDocs.length, beforeLock + 1);
  switchTab('#alv');
  assert.equal(window.location.hash, '#doc/welcome-abap');
  assert.deepEqual(openedDocs.slice(beforeLock + 1), [['welcome-abap']]);
  for (const [hash, key] of [['#foundation/alv/process-init', 'page:foundation'], ['#fi/step2', 'page:fi']]) {
    locks[flagId(key)] = false;
    await tel.syncNow(true);
    switchTab(hash);
    assert.equal(window.location.hash, '#doc/welcome-abap', 'a subpage respects the remote menu lock');
    delete locks[flagId(key)];
  }

  // Anonymous search empty + quiz answer + sanitized client error telemetry.
  tel.trackSearch('없는키워드', 0);
  tel.trackSearch('ALV test@example.com 010-1234-5678', 3);
  tel.trackSearch('password=do-not-send', 0);
  tel.trackSearch('a '.repeat(38) + 'privatename@example.com', 1);
  const searchArgs = rpcCalls.filter(c => c.name === 'cw_track_event' && c.args.p_type.startsWith('search')).map(c => c.args);
  assert.equal(searchArgs.at(-3).p_target, 'alv [가림] [가림]');
  assert.equal(searchArgs.at(-2).p_target, '[가림]');
  assert.doesNotMatch(JSON.stringify(searchArgs), /example\.com|010-1234|do-not-send|priv/);
  tel.trackQuizAnswer('data-game', 'q1', 'lv_test', false);
  tel.trackClientError('window.error', 'Fail 12345678-1234-4234-8234-1234567890ab');
  await flush();
  assert.ok(rpcCalls.some(c => c.name === 'cw_track_event' && c.args.p_type === 'search_empty' && c.args.p_target === '없는키워드'));
  assert.ok(rpcCalls.some(c => c.name === 'cw_track_event' && c.args.p_type === 'quiz_answer' && c.args.p_meta.correct === false));
  const errCall = rpcCalls.find(c => c.name === 'cw_track_event' && c.args.p_type === 'client_error');
  assert.ok(errCall && errCall.args.p_meta.message.includes('[redacted]') && !errCall.args.p_meta.message.includes('12345678'), 'UUIDs stripped from error logs');

  // Maintenance mode locks student screen and sets appLayout inert.
  popupOpen = dialogOpen = true;
  syncResponse = { data: { maintenance: { enabled: true, message: '점검 중입니다' }, feature_flags: {}, spotlight: { active: false }, active_notice: null, direct_messages: [] } };
  await tel.syncNow(true);
  assert.equal(el('maintenanceOverlay').classList.contains('hidden'), false, 'maintenance overlay shown for student');
  assert.equal(el('appLayout').inert, true, 'background appLayout marked inert during maintenance');
  assert.equal(popupOpen, false, 'maintenance closes the checklist popup');
  assert.equal(dialogOpen, false, 'maintenance closes other dialogs');
  await tel.syncNow(true);
  assert.deepEqual(checklistLocks, [false, true], 'polling does not close the same checklist twice');
  syncResponse.data.maintenance.enabled = false;
  await tel.syncNow(true);
  assert.equal(checklistLocks.at(-1), false, 'ending maintenance releases the checklist');
  syncResponse.data.maintenance.enabled = true;
  await tel.syncNow(true);
  assert.equal(checklistLocks.at(-1), true);

  // Logout clears flag classes and unlocks inert.
  tel.setUser(null);
  assert.equal(el('body').classList.contains('cw-flag-off-dataGame'), false, 'flag classes cleared on logout');
  assert.equal(el('appLayout').inert, false, 'appLayout inert cleared on logout');
  assert.equal(checklistLocks.at(-1), false, 'a new account must not inherit the previous lock');

  // Re-login & Realtime runtime_update broadcast + CW_ADMIN_LOGOUT triggers forced logout.
  syncResponse = { data: { maintenance: { enabled: false, message: '' }, feature_flags: {}, spotlight: { active: false }, active_notice: null, direct_messages: [] } };
  tel.setUser({ id: 'stu-1', role: 'student', status: 'approved' });
  await flush();
  assert.equal(typeof broadcastCb, 'function', 'student subscribes to runtime_update broadcast');
  syncResponse = { error: { code: '42501', details: 'CW_ADMIN_LOGOUT' } };
  await tel.syncNow(true);
  assert.equal(forcedLogoutMsg, '관리자에 의해 로그아웃되었습니다.');

  // Admin notifyRuntimeUpdate uses httpSend on cw:runtime-signal.
  const sent = await tel.notifyRuntimeUpdate();
  assert.equal(sent, true);
  assert.ok(rpcCalls.some(c => c.name === 'broadcast:runtime_update'));
}

// Presence includes the active sub-tab, while learning telemetry keeps the parent document ID.
async function testSubtabPresence() {
  const docs = {
    'abap-basics': { title: 'ABAP 기초' },
    'abap-thinking-flow': {
      title: 'ABAP 사고 흐름', sidebarTabs: true, hideAllTab: true, defaultTab: 'overview',
      sectionTabs: [
        { id: 'overview', label: 'Internal Table 구조' },
        { id: 'flow', label: 'Report Program' },
        { id: 'decision-tree', label: '데이터 삽입' }
      ]
    },
    'basic-session-review': {
      title: '11/26 Basic Session', defaultTab: 'all',
      sectionTabs: [{ id: 'highlights', label: '강사님 강조점' }, { id: 'review', label: '놓친 포인트 8선' }]
    },
    'abap-sql-guide': {
      title: 'ABAP SQL', defaultSyntaxMode: 'classic',
      syntaxModes: [
        { id: 'classic', label: '구문법' }, { id: 'new', label: '신문법' },
        { id: 'practice', label: '연습문제', widgetId: 'abap-sql-practice' }
      ],
      sectionTabs: [{ id: 'select', label: 'SELECT · INTO' }, { id: 'filter', label: '조건 · 집계' }]
    }
  };

  async function makeHarness(hash = '#doc/abap-basics') {
    let now = 100000;
    let timerId = 0;
    const timers = new Map();
    const calls = [];
    const events = {};
    const window = {
      innerWidth: 1280, location: { hash }, WIKI_DOCS: docs,
      CodeWikiApp: { pageHash },
      addEventListener: (type, fn) => { events[type] = fn; },
      CodeWikiAuth: {
        getSessionToken: () => 'test-token',
        getSupabaseClient: () => ({ rpc: async (name, args) => {
          calls.push({ name, args });
          return { data: {} };
        } })
      }
    };
    vm.runInNewContext(read('js/telemetry.js'), {
      window, AbortController,
      Date: class extends Date { static now() { return now; } },
      navigator: { userAgent: 'Windows desktop' },
      localStorage: { getItem: () => 'test-client-1234', setItem() {} },
      document: {
        hidden: false, body: null, getElementById: () => null, querySelectorAll: () => [],
        addEventListener() {}, removeEventListener() {}
      },
      setTimeout: (fn, ms) => { const id = ++timerId; timers.set(id, { fn, ms }); return id; },
      clearTimeout: id => timers.delete(id)
    });
    const tel = window.CodeWikiTelemetry;
    tel.setUser({ id: 'student', role: 'student', status: 'approved' });
    await flush();
    return {
      tel, window, calls, timers, events,
      advance: ms => { now += ms; },
      syncCalls: () => calls.filter(call => call.name === 'cw_client_sync'),
      tracking: type => calls.filter(call => call.name === 'cw_track_event' && call.args.p_type === type),
      navTimers: () => [...timers].filter(([, timer]) => timer.ms === 900),
      async flushNavigation() {
        const pending = [...timers].filter(([, timer]) => timer.ms === 900);
        assert.equal(pending.length, 1, 'one debounced presence update is pending');
        const [id, timer] = pending[0];
        timers.delete(id);
        timer.fn();
        await flush();
        return this.syncCalls().at(-1).args;
      }
    };
  }

  for (const [hash, expectedId, label] of [
    ...featureTabs.map(({ key, label }) => [key.replace('page:', '#'), key, label]),
    ['#foundation', 'page:foundation', '파운데이션'],
    ['#foundation/report', 'page:foundation', '파운데이션'],
    ['#fi/step2', 'page:fi', 'FI 공부'],
    ['#doc/abap-sql-guide/new/filter?section=sec-3', 'abap-sql-guide/new/filter', '신문법'],
    ['#doc/abap-thinking-flow/decision-tree', 'abap-thinking-flow/decision-tree', '데이터 삽입'],
    ['#doc/abap-sql-guide/new', 'abap-sql-guide/new/select', '신문법'],
    ['#doc/abap-sql-guide/practice', 'abap-sql-guide/practice', '연습문제'],
    ['#doc/abap-sql-guide', 'abap-sql-guide/classic/select', '구문법']
  ]) {
    const fallback = await makeHarness(hash);
    assert.equal(fallback.syncCalls()[0].args.p_doc_id, expectedId, 'direct route works before document render');
    assert.ok(fallback.syncCalls()[0].args.p_doc_label.includes(label));
    fallback.tel.setUser(null);
  }

  const h = await makeHarness();
  const view = (id, options, hash = '#doc/' + id) => {
    h.window.location.hash = hash;
    h.tel.trackDocView(id, docs[id].title, options);
  };
  view('abap-thinking-flow', { tabId: 'overview' });
  let sync = await h.flushNavigation();
  assert.equal(sync.p_doc_id, 'abap-thinking-flow/overview');
  assert.equal(sync.p_doc_label, 'ABAP 사고 흐름 › Internal Table 구조');
  h.advance(4000);
  view('abap-thinking-flow', { tabId: 'flow' });
  sync = await h.flushNavigation();
  assert.equal(sync.p_doc_id, 'abap-thinking-flow/flow');
  h.advance(5000);
  view('abap-thinking-flow', { tabId: 'decision-tree' });
  sync = await h.flushNavigation();
  assert.equal(sync.p_doc_label, 'ABAP 사고 흐름 › 데이터 삽입');
  assert.equal(h.tracking('doc_view').length, 1, 'switching tabs does not create new document views');
  const syncCount = h.syncCalls().length;
  view('abap-thinking-flow', { tabId: 'decision-tree' });
  assert.equal(h.navTimers().length, 0, 'rendering the unchanged view schedules no extra request');
  assert.equal(h.syncCalls().length, syncCount);
  h.advance(7000);
  view('basic-session-review', { tabId: 'highlights' });
  sync = await h.flushNavigation();
  assert.equal(sync.p_doc_id, 'basic-session-review/highlights');
  const stay = h.tracking('doc_stay').find(call => call.args.p_target === 'abap-thinking-flow');
  assert.equal(stay?.args.p_meta.duration_sec, 16, 'same-document tab switches preserve the full stay duration');
  assert.ok(h.tracking('doc_view').every(call => !call.args.p_target.includes('/')), 'document statistics keep base IDs');

  view('basic-session-review', { tabId: 'review' });
  sync = await h.flushNavigation();
  assert.equal(h.window.location.hash, '#doc/basic-session-review', 'in-page tab keeps its base route');
  assert.equal(sync.p_doc_id, 'basic-session-review/review', 'in-page tab still updates live location');
  assert.equal(sync.p_doc_label, '11/26 Basic Session › 놓친 포인트 8선');
  h.window.location.hash = '#planner';
  h.events.hashchange();
  assert.equal((await h.flushNavigation()).p_doc_id, 'page:planner');
  h.advance(4000);
  view('basic-session-review', { tabId: 'review' });
  assert.equal((await h.flushNavigation()).p_doc_id, 'basic-session-review/review');
  assert.equal(h.tracking('doc_stay').at(-1).args.p_target, 'page:planner');
  h.advance(5000);
  view('abap-basics', {});
  assert.equal(h.tracking('doc_stay').at(-1).args.p_target, 'basic-session-review', 'resumed article time belongs to the wiki');
  h.window.location.hash = '#alv';
  h.events.hashchange();
  sync = await h.flushNavigation();
  assert.equal(sync.p_doc_id, 'page:alv');
  assert.equal(sync.p_doc_label, 'ALV 만들기');
  view('basic-session-review', { tabId: 'all' });
  sync = await h.flushNavigation();
  assert.equal(sync.p_doc_id, 'basic-session-review/all');
  assert.equal(sync.p_doc_label, '11/26 Basic Session › 전체 보기');

  view('abap-sql-guide', { modeId: 'classic', tabId: 'select' });
  sync = await h.flushNavigation();
  assert.equal(sync.p_doc_id, 'abap-sql-guide/classic/select');
  view('abap-sql-guide', { modeId: 'new', tabId: 'filter' });
  sync = await h.flushNavigation();
  assert.equal(sync.p_doc_id, 'abap-sql-guide/new/filter');
  assert.equal(sync.p_doc_label, 'ABAP SQL › 신문법 › 조건 · 집계');
  view('abap-sql-guide', { modeId: 'practice', tabId: 'filter' });
  sync = await h.flushNavigation();
  assert.equal(sync.p_doc_id, 'abap-sql-guide/practice', 'practice widget excludes its hidden content tab');
  assert.equal(sync.p_doc_label, 'ABAP SQL › 연습문제');
  view('abap-sql-guide', { modeId: 'practice', tabId: 'select' });
  assert.equal(h.navTimers().length, 0, 'hidden tab changes are not visible navigation');

  const beforeRapid = h.syncCalls().length;
  view('abap-thinking-flow', { tabId: 'overview' });
  view('abap-thinking-flow', { tabId: 'flow' });
  view('abap-thinking-flow', { tabId: 'decision-tree' });
  sync = await h.flushNavigation();
  assert.equal(h.syncCalls().length, beforeRapid + 1, 'rapid changes coalesce into one server sync');
  assert.equal(sync.p_doc_id, 'abap-thinking-flow/decision-tree');

  view('abap-thinking-flow', { tabId: 'private-note-title', modeId: 'untrusted-mode' });
  sync = await h.flushNavigation();
  assert.equal(sync.p_doc_id, 'abap-thinking-flow/overview', 'invalid tab IDs fall back to configured visible tab');
  assert.ok(!sync.p_doc_label.includes('private-note-title'));
  h.window.location.hash = '#study';
  h.events.hashchange();
  sync = await h.flushNavigation();
  assert.equal(sync.p_doc_id, 'page:study');
  assert.equal(sync.p_doc_label, '내 공부방', 'private note content never becomes a live location label');
  h.tel.setUser(null);
}

// 3. Static wiring checks across index.html, auth.js, app.js.
function testStaticWiring() {
  const html = read('index.html');
  assert.ok(html.includes('id="adminPreviewBanner"'), 'index.html mounts adminPreviewBanner');
  assert.ok(html.includes('id="liveSpotlightBanner"'), 'index.html mounts liveSpotlightBanner');
  assert.ok(html.includes('id="directMessageModal"'), 'index.html mounts directMessageModal');
  assert.ok(html.includes('id="maintenanceOverlay"'), 'index.html mounts maintenanceOverlay');
  assert.ok(html.includes('js/admin-insights.js'), 'index.html loads admin-insights.js');
  assert.ok(html.includes('js/telemetry.js'), 'index.html loads telemetry.js');
  assert.ok(html.indexOf('js/admin-insights.js') < html.indexOf('js/admin-members.js'), 'admin-insights.js loads before admin-members.js');
  assert.ok(html.indexOf('js/telemetry.js') < html.indexOf('js/auth.js'), 'telemetry.js loads before auth.js');

  const authJs = read('js/auth.js');
  assert.ok(authJs.includes('setAdminPreviewMode'), 'auth.js exposes admin preview toggle');
  assert.ok(authJs.includes('openAdminDashboardBtn'), 'auth.js adds 운영 관제실 sidebar link');
  assert.ok(authJs.includes('CodeWikiTelemetry?.setUser?.(user)'), 'auth.js wires telemetry lifecycle');

  const appJs = read('js/app.js');
  assert.ok(appJs.includes("!window.CodeWikiAuth?.isAdminPreviewMode?.() && window.CodeWikiAdminMembers?.openHome()"), 'admin preview mode does not bounce from welcome-abap');
  assert.ok(appJs.includes('!h.startsWith("#admin/")'), 'syncAccess preserves admin sub-tab routes on reload/refresh');
}

// 4. Unified top notification feed, multi-recipient 1:1 DM send, dashboard chart-first order, split analytics & security views.
async function testReorganizedAdminViews() {
  const tableEl = { innerHTML: '' };
  let activeTab = 'notices';
  const dmCalls = [];
  const settingCalls = [];
  let notifyCount = 0;
  let lastMessage = '';
  const confirmDialog = {
    open: false,
    innerHTML: '',
    confirmBtn: { disabled: false, events: {}, addEventListener(t, fn) { this.events[t] = fn; }, focus() {} },
    statusEl: { textContent: '' },
    showModal() { this.open = true; },
    close() { this.open = false; },
    querySelector(sel) {
      if (sel === '#confirmMaintenanceBtn') return this.confirmBtn;
      if (sel === '#maintConfirmStatus') return this.statusEl;
      return null;
    },
    querySelectorAll: () => []
  };
  const session = { id: 'adm-1', token: 'tok' };
  const sampleStudents = [
    { id: 's1', full_name: '김가', username: 'ga', class_name: '6반', status: 'approved' },
    { id: 's2', full_name: '김나', username: 'na', class_name: '6반', status: 'approved' },
    { id: 's3', full_name: '김다', username: 'da', class_name: '1반', status: 'pending' }
  ];
  const controlsPayload = {
    settings: { maintenance: { enabled: false, message: '' }, feature_flags: {}, spotlight: { active: false } },
    notices: [{ id: 'n1', title: '전체 공지 제목', body: '전체 공지 본문', target_class: null, active: true, target_count: 10, read_count: 6, created_at: '2026-11-27T09:00:00Z' }],
    direct_messages: [{ id: 'd1', full_name: '김가', username: 'ga', class_name: '6반', title: '개인 안내', body: '개별 본문', read_at: null, created_at: '2026-11-27T08:00:00Z' }]
  };
  const dashPayload = {
    summary: { total_students: 10, approved: 8, pending: 1, rejected: 1, dau_today: 5, active_7d: 7, avg_completed_docs: 4 },
    roster_classes: [{ class_name: '6반', roster_total: 10, registered_count: 8, approved_count: 8, pending_count: 0 }],
    unregistered_roster: [{ class_name: '6반', student_number: 9, full_name: '미가입' }],
    unit_progress: [
      { doc_id: 'unit-05', completed_count: 2 },
      { doc_id: 'bc430-03', completed_count: 6 }
    ],
    login_heatmap: [{ dow: 1, hour: 10, count: 4 }],
    daily_logins: [{ day: '2026-11-27', unique_students: 5, total_logins: 9 }],
    inactive_students: [],
    study_stats: { active_authors: 4, total_notes: 12, notes_updated_7d: 3 }
  };
  const insPayload = {
    view_summary: {
      total_views: 42, unique_docs: 4, recent_24h_views: 11,
      total_stay_sec: 5400, avg_stay_sec: 185, stay_sessions: 29,
      total_tab_visits: 65, active_viewers: 7
    },
    top_docs: [
      { doc_id: 'welcome-abap', views: 25, views_24h: 4, avg_stay_sec: 35, total_stay_sec: 875, unique_viewers: 7, copies: 0 },
      { doc_id: 'screen-program-structure', views: 18, views_24h: 7, avg_stay_sec: 210, total_stay_sec: 3780, unique_viewers: 6, copies: 2 },
      { doc_id: 'unit-05', views: 14, views_24h: 2, avg_stay_sec: 245, total_stay_sec: 2940, unique_viewers: 4, copies: 7 }
    ],
    top_tabs: [
      { tab_key: 'page:study', visits: 30, unique_students: 4, visits_24h: 5 },
      { tab_key: 'abap-thinking-flow/decision-tree', visits: 12, unique_students: 4, visits_24h: 3 },
      ...featureTabs.map(({ key, visits }) => ({ tab_key: key, visits, unique_students: 2, visits_24h: 0 }))
    ],
    feature_usage: [
      { page_key: 'page:study', visits: 30, unique_students: 4, visits_24h: 5 },
      { page_key: 'page:map', visits: 11, unique_students: 3, visits_24h: 2 },
      ...featureTabs.map(({ key, visits }) => ({ page_key: key, visits, unique_students: 2, visits_24h: 0 }))
    ],
    daily_views: [
      { day: '2026-12-08', views: 19, unique_docs: 4, stay_min: 48 },
      { day: '2026-12-09', views: 11, unique_docs: 3, stay_min: 32 }
    ],
    recent_trending: [
      { doc_id: 'screen-program-structure', views_48h: 12, views_24h: 7, unique_viewers: 6 }
    ],
    top_searches: [{ query: 'internal table legacy@example.com', count: 9 }],
    failed_searches: [{ query: 'alv grid 010-5555-6666', count: 3 }],
    top_copies: [{ doc_id: 'unit-05', count: 7 }],
    hardest_quizzes: [{ source: 'sql-practice', target_key: 'q1', label: 'JOIN 기초', attempts: 10, wrong_count: 4, wrong_rate: 40 }],
    device_breakdown: [{ device_type: 'desktop', count: 20 }],
    security_summary: {
      total_events: 5, alerts_24h: 3, critical_count: 2, high_count: 1, warn_count: 2, info_count: 0,
      login_failures: 2, rate_limit_blocks: 1, tamper_or_origin: 1, unauthorized_admin: 1, suspicious_inputs: 1,
      unique_sources: 1, targeted_accounts_count: 2
    },
    security_events: [
      { id: 10, severity: 'critical', event_type: 'suspicious_input', target_account: "' OR 1=1--", client_fp: 'a1b2c3d4e5f6', source: 'login', reason_code: 'CW_SUSPICIOUS_INPUT', summary: '로그인 입력창에 SQLi/XSS 의심 패턴 감지', details: { field: 'username', sample: "' OR 1=1--" }, created_at: '2026-11-27T09:10:00Z' },
      { id: 9, severity: 'high', event_type: 'origin_denied', target_account: '', client_fp: 'a1b2c3d4e5f6', source: 'edge-auth', reason_code: 'CW_ORIGIN_DENIED', summary: '허용되지 않은 Origin 접근 차단', details: { origin: 'https://evil.test', method: 'POST' }, created_at: '2026-11-27T09:05:00Z' },
      { id: 8, severity: 'warn', event_type: 'login_failed', target_account: 'ga', target_user_id: 's1', user_full_name: '김가', user_class_name: '6반', user_role: 'student', client_fp: 'a1b2c3d4e5f6', source: 'login', reason_code: 'CW_INVALID_CREDENTIALS', summary: '로그인 실패 — 등록 계정(김가 · @ga)', details: { account_exists: true, recent_15m_fails: 3 }, created_at: '2026-11-27T09:01:00Z' }
    ],
    targeted_accounts: [
      { target_account: 'ga', user_id: 's1', full_name: '김가', class_name: '6반', role: 'student', status: 'approved', total_events: 3, login_failures: 2, high_or_critical: 1, unique_sources: 1, event_types: ['login_failed'], last_seen_at: '2026-11-27T09:01:00Z' }
    ],
    attack_breakdown: [
      { event_type: 'login_failed', count: 2, high_or_critical: 0, last_seen_at: '2026-11-27T09:01:00Z' },
      { event_type: 'suspicious_input', count: 1, high_or_critical: 1, last_seen_at: '2026-11-27T09:10:00Z' }
    ],
    top_sources: [
      { client_fp: 'a1b2c3d4e5f6', total_events: 5, high_or_critical: 3, distinct_accounts: 4, event_types: ['login_failed', 'suspicious_input'], last_seen_at: '2026-11-27T09:10:00Z' }
    ],
    multi_device_alerts: [{ user_id: 's1', full_name: '김가', class_name: '6반', username: 'ga', distinct_devices: 2, switches_24h: 3, device_types: ['desktop', 'mobile'] }],
    rate_limits: [{ category: '계정 로그인 시도', attempts: 10, max_attempts: 10, remaining_sec: 180, blocked: true, resets_at: '2026-11-27T10:00:00Z' }],
    client_errors: [{ created_at: '2026-11-27T09:00:00Z', target_key: 'welcome-abap', source: 'error', message: 'boom', device_type: 'desktop' }],
    audit_logs: [
      { created_at: '2026-11-27T09:00:00Z', admin_name: '관리자', action: 'publish_notice', target_label: '전체', details: { target_class: '전체' } },
      { created_at: '2026-11-27T09:01:00Z', admin_name: '관리자', action: 'update_student_tools', target_label: '김가', details: { after: { fi: true } } }
    ]
  };
  let reportedSecBadgeCount = null;
  let secAckCalls = 0;

  const windowObj = {
    WIKI_DOCS: {
      'welcome-abap': { id: 'welcome-abap', title: 'CodeWiki 홈' },
      'screen-program-structure': { id: 'screen-program-structure', title: 'Screen Program 구조' },
      'unit-05': { id: 'unit-05', title: 'BC400 Unit 5 · 복합 데이터 객체', sectionTabs:[{id:'l2',label:'Table <img>'}] },
      'bc430-03': { id: 'bc430-03', title: 'BC430 Unit 3 · 데이터베이스 테이블' }
    },
    CodeWikiLearning: { escape: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) },
    CodeWikiTelemetry: {
      spotlightPages: () => [['page:planner', '코드플래너'], ['page:alv', 'ALV 만들기']],
      notifyRuntimeUpdate: () => { notifyCount++; },
      tabVisitLabel: key => ({ 'page:study': '내 공부방', 'page:map': 'ABAP 사고 흐름', 'abap-thinking-flow/decision-tree': 'ABAP 사고 흐름 › 결정 트리' }[key] || '')
    }
  };
  const ctx = {
    window: windowObj,
    FormData: class {
      constructor(form) { this._m = form._fields; }
      get(k) { return this._m[k]; }
    },
    document: { createElement: () => ({ innerHTML: '', firstElementChild: null }) },
    setTimeout,
    clearTimeout
  };
  vm.runInNewContext(read('js/spotlight.js'), ctx);
  vm.runInNewContext(read('js/search-privacy.js'), ctx);
  vm.runInNewContext(read('js/admin-insights.js'), ctx);
  const select = { value: '', innerHTML: '' };
  const host = {
    querySelector: sel => sel === '#membersTable' ? tableEl : sel === '#adminSpotlightTarget' ? select : null,
    querySelectorAll: () => []
  };
  const ctrl = windowObj.CodeWikiAdminInsights.create({
    host,
    callRpc: async (name, args) => {
      if (name === 'cw_admin_controls_state') return controlsPayload;
      if (name === 'cw_admin_learning_overview') return dashPayload;
      if (name === 'cw_admin_insights_and_security') return insPayload;
      if (name === 'cw_admin_ack_security_alerts') { secAckCalls++; return { ok: true, ack_at: '2026-11-27T09:15:00Z' }; }
      if (name === 'cw_admin_send_direct_message') { dmCalls.push(args); return { ok: true }; }
      if (name === 'cw_admin_update_setting') { settingCalls.push(args); return { ok: true, value: args.p_value }; }
      return {};
    },
    getSession: () => session,
    getStudents: () => sampleStudents,
    isActive: () => true,
    getCurrentTab: () => activeTab,
    getDialog: () => ({ dlg: confirmDialog, version: 1 }),
    getDialogVersion: () => 1,
    setDialogBusy: () => {},
    closeDialog: () => { confirmDialog.open = false; },
    onMessage: msg => { lastMessage = msg; },
    onPresenceRefresh: () => {},
    onSecurityAlertsChange: n => { reportedSecBadgeCount = n; }
  });

  // 1) Unified top notification feed on #admin/notices + multi-select 1:1 DM send
  ctrl.ensureLoaded('notices');
  await flush();
  const feedIdx = tableEl.innerHTML.indexOf('알림 발송 내역');
  const formIdx = tableEl.innerHTML.indexOf('전체공지 발송');
  assert.ok(feedIdx > -1 && formIdx > -1 && feedIdx < formIdx, 'unified notification feed renders at the very top');
  assert.ok(tableEl.innerHTML.includes('전체 공지 제목') && tableEl.innerHTML.includes('개인 안내'), 'both broadcast notices and 1:1 DMs appear in one feed box');

  // Filter feed to DM only
  await ctrl.handleClick({ target: { closest: sel => sel === '[data-notice-feed-filter]' ? { dataset: { noticeFeedFilter: 'dm' } } : null } });
  assert.ok(tableEl.innerHTML.includes('개인 안내'));
  assert.ok(!tableEl.innerHTML.includes('전체 공지 제목'), 'DM filter hides broadcast notices');

  // Select 2 recipients and submit inline DM form
  await ctrl.handleClick({ target: { closest: sel => sel === '[data-dm-select-visible]' ? {} : null } });
  await ctrl.handleSubmit({
    preventDefault() {},
    target: { id: 'adminInlineDmForm', _fields: { title: '복수 발송', body: '테스트 내용' } }
  });
  await flush();
  assert.deepEqual(dmCalls.map(c => c.p_target_id), ['s1', 's2'], 'multi-select sends 1:1 DM to every selected approved student');
  assert.equal(notifyCount, 1, 'triggers one realtime broadcast after batch DM send');
  assert.match(lastMessage, /2명에게 1:1 알림을 발송/);
  assert.match(tableEl.innerHTML, /value="page:planner"/);
  assert.match(tableEl.innerHTML, /value="page:alv">ALV 만들기<\/option>/);
  for (const value of ['ALV', 'alv 만들기', 'ALV만들기']) {
    ctrl.handleInput({target: {id:'adminSpotlightSearch', value}});
    assert.match(select.innerHTML, /value="page:alv">ALV 만들기<\/option>/, value);
    assert.doesNotMatch(select.innerHTML, /page:planner/);
  }
  assert.match(tableEl.innerHTML, /value="unit-05\/l2".*Table &lt;img&gt;/);
  ctrl.handleInput({target: {id:'adminSpotlightSearch',value:'BC400 table'}});
  assert.match(select.innerHTML, /value="unit-05\/l2"/);
  assert.doesNotMatch(select.innerHTML, /page:planner/);
  const send = key => ctrl.handleSubmit({preventDefault() {}, target:{
    id:'adminSpotlightForm', _fields:{doc_id:key, message:'  함께 봐요  '}
  }});
  await send('page:admin');
  assert.equal(settingCalls.length, 0, 'an invalid target does not reach the server');
  await send('unit-05/l2');
  await send('page:planner');
  await send('page:alv');
  assert.equal(settingCalls.at(-1).p_value.label, 'ALV 만들기');
  assert.deepEqual(settingCalls.map(({p_key, p_value:v}) => [p_key,v.doc_id,v.section_id,v.message]), [
    ['spotlight','unit-05','view:l2','함께 봐요'], ['spotlight','page:planner','','함께 봐요'],
    ['spotlight','page:alv','','함께 봐요']
  ]);
  settingCalls.length = 0;

  // 2) Dashboard: DAU & heatmap appear BEFORE 출석부 대조, and all learning completion metrics are removed
  activeTab = 'dashboard';
  ctrl.ensureLoaded('dashboard');
  await flush();
  const dauIdx = tableEl.innerHTML.indexOf('최근 14일 일별 순방문자');
  const heatIdx = tableEl.innerHTML.indexOf('접속 히트맵');
  const rosterIdx = tableEl.innerHTML.indexOf('출석부 대조 · 미가입자 현황');
  assert.ok(dauIdx > -1 && heatIdx > -1 && rosterIdx > -1 && dauIdx < rosterIdx && heatIdx < rosterIdx, 'DAU and heatmap appear above roster panel');
  assert.equal(tableEl.innerHTML.includes('평균 완료 문서'), false, 'average completed docs KPI is removed from dashboard');
  assert.equal(tableEl.innerHTML.includes('완료 문서'), false, 'completed docs column is removed from inactive students table');
  assert.equal(tableEl.innerHTML.includes('단원별 학습 완료율'), false, 'unit completion is removed');

  // 3) Learning analytics (#admin/insights): rich viewing intelligence (ranking, area breakdown, sub-tabs, tools, 48h trending, daily views) and NO completion metrics or security panels
  activeTab = 'insights';
  ctrl.ensureLoaded('insights');
  await flush();
  assert.match(tableEl.innerHTML, /internal table \[가림\]/);
  assert.match(tableEl.innerHTML, /alv grid \[가림\]/);
  assert.doesNotMatch(tableEl.innerHTML, /legacy@example\.com|010-5555-6666/);
  assert.equal(reportedSecBadgeCount, 3, 'viewing insights reports unread 24h security alerts without auto-clearing them');
  assert.equal(secAckCalls, 0, 'insights tab must not auto-ack security alerts');
  assert.equal(tableEl.innerHTML.includes('단원별 학습 완료율'), false, 'unit completion rate panel is removed from analytics');
  assert.equal(tableEl.innerHTML.includes('평균 단원 완료율'), false, 'average unit completion KPI is removed from analytics');
  assert.equal(tableEl.innerHTML.includes('고조회 · 저완료 병목 후보'), false, 'completion-based bottleneck radar is removed from analytics');
  assert.ok(tableEl.innerHTML.includes('총 문서 열람') && tableEl.innerHTML.includes('42회'), 'analytics shows total doc views KPI');
  assert.ok(tableEl.innerHTML.includes('누적 학습 체류') && tableEl.innerHTML.includes('1시간 30분'), 'analytics formats cumulative stay time in hours/minutes');
  assert.ok(tableEl.innerHTML.includes('무엇을 가장 많이 보나 · 문서별 상세 열람 랭킹'), 'analytics shows detailed doc ranking panel');
  assert.ok(tableEl.innerHTML.includes('영역별 열람 비중 &amp; 학습툴 활용 현황'), 'analytics shows area breakdown and feature tool usage');
  assert.ok(tableEl.innerHTML.includes('세부 탭 · 하위 메뉴 방문 TOP 25') && tableEl.innerHTML.includes('ABAP 사고 흐름 › 결정 트리'), 'analytics resolves sub-tab labels');
  for (const { key, label, visits } of featureTabs) {
    assert.ok(tableEl.innerHTML.includes(`<strong>${label}</strong><span>${visits}회 · 2명 이용</span>`), key + ' is named in feature usage');
    assert.ok(tableEl.innerHTML.includes(`<strong title="${key}">${label}</strong><span>${visits}회 · 2명</span>`), key + ' is named in the top tabs ranking');
  }
  assert.ok(tableEl.innerHTML.includes('최근 48시간 집중 열람') && tableEl.innerHTML.includes('일별 문서 열람 추이'), 'analytics shows 48h trending and daily viewing chart');
  assert.ok(tableEl.innerHTML.includes('평균 체류시간 TOP (고난도 · 집중 정독 구간)'), 'analytics shows longest dwell-time docs');
  assert.ok(tableEl.innerHTML.includes('검색 충족률'), 'analytics includes search fulfillment rate KPI');
  assert.equal(tableEl.innerHTML.includes('다중 기기 / 세션 전환 감지'), false, 'security panels are separated out of analytics');
  // Home is hidden from the ranking by default; toggling home & switching sort/category re-renders cleanly
  const rankTableHtml = () => {
    const start = tableEl.innerHTML.indexOf('admin-insights-rank-wrap');
    const end = tableEl.innerHTML.indexOf('</table>', start);
    return start >= 0 && end > start ? tableEl.innerHTML.slice(start, end) : '';
  };
  assert.equal(rankTableHtml().includes('CodeWiki 홈'), false, 'welcome-abap is excluded from ranking by default');
  assert.ok(rankTableHtml().indexOf('Screen Program 구조') < rankTableHtml().indexOf('BC400 Unit 5'), 'default sort orders by views descending');
  await ctrl.handleClick({ target: { closest: sel => sel === '[data-ins-doc-sort]' ? { dataset: { insDocSort: 'avg_stay' } } : null } });
  assert.ok(rankTableHtml().indexOf('BC400 Unit 5') < rankTableHtml().indexOf('Screen Program 구조'), 'avg_stay sort reorders ranking by average stay duration');
  await ctrl.handleClick({ target: { closest: sel => sel === '[data-ins-doc-cat]' ? { dataset: { insDocCat: 'bc410' } } : null } });
  assert.ok(rankTableHtml().includes('Screen Program 구조') && !rankTableHtml().includes('BC400 Unit 5 · 복합 데이터 객체'), 'category chip filters doc ranking table');
  await ctrl.handleClick({ target: { closest: sel => sel === '[data-ins-doc-cat]' ? { dataset: { insDocCat: 'all' } } : null } });
  await ctrl.handleClick({ target: { closest: sel => sel === '[data-ins-toggle-home]' ? {} : null } });
  assert.ok(rankTableHtml().includes('CodeWiki 홈'), 'toggling home filter reveals welcome-abap in ranking');

  // 4) Security inspection (#admin/security): viewing clears sidebar badge via cw_admin_ack_security_alerts;
  //    explicit confirm button immediately calms the threat banner.
  activeTab = 'security';
  ctrl.ensureLoaded('security');
  await flush();
  assert.equal(secAckCalls, 1, 'opening security tab auto-acknowledges unread sidebar alerts');
  assert.equal(reportedSecBadgeCount, 0, 'sidebar security alert badge clears immediately upon viewing security tab');
  assert.ok(tableEl.innerHTML.includes('악의적 접근 시도 또는 Rate Limit 차단이 감지되었습니다'), 'first visit still displays threat banner with confirm button');
  assert.ok(tableEl.innerHTML.includes('data-ack-security-alerts'), 'renders manual confirm & dismiss button');
  assert.ok(tableEl.innerHTML.includes('집중 표적 계정 TOP 10'));
  assert.ok(tableEl.innerHTML.includes('계정 대입 의심'), 'flags source probing >=3 accounts as credential stuffing suspect');
  assert.ok(tableEl.innerHTML.includes('실시간 보안 이벤트 타임라인'));
  assert.ok(tableEl.innerHTML.includes('CW_SUSPICIOUS_INPUT') && tableEl.innerHTML.includes('https://evil.test'));
  assert.equal(tableEl.innerHTML.includes('다중 기기 / 세션 전환 감지'), false, 'multi-device alert panel is removed');
  assert.ok(tableEl.innerHTML.includes('실시간 Rate Limit 버킷 모니터 (최근 1시간)'));
  assert.ok(tableEl.innerHTML.includes('10</strong> / 10회'));
  assert.ok(tableEl.innerHTML.includes('실시간 클라이언트 에러 수집기'));
  assert.ok(tableEl.innerHTML.includes('관리자 작업 감사 로그'));
  assert.ok(tableEl.innerHTML.includes('허용: FI 공부'));
  assert.equal(tableEl.innerHTML.includes('단원별 학습 완료율'), false, 'analytics panels are not duplicated in security view');

  // Clicking manual confirm button immediately switches banner from danger to confirmed/safe (when no active rate-limit block).
  const prevLimits = insPayload.rate_limits;
  insPayload.rate_limits = [];
  await ctrl.handleClick({ target: { closest: sel => sel === '[data-ack-security-alerts]' ? {} : null } });
  await flush();
  assert.equal(secAckCalls, 2);
  assert.ok(tableEl.innerHTML.includes('admin-sec-banner is-safe'), 'manual confirm switches banner to calm confirmed state');
  insPayload.rate_limits = prevLimits;

  // 4b) Up to 5 login failures on an account must stay 'safe' (non-risk); 6+ failures elevates to 'warn'.
  const origInsPayload = structuredClone(insPayload);
  ctrl.reset();
  Object.assign(insPayload, {
    security_ack_at: null,
    security_summary: {
      total_events: 5, alerts_24h: 0, unacked_alerts_24h: 0, unacked_high_or_critical: 0, critical_count: 0, high_count: 0, warn_count: 0, info_count: 5,
      login_failures: 5, rate_limit_blocks: 0, tamper_or_origin: 0, unauthorized_admin: 0, suspicious_inputs: 0,
      unique_sources: 1, targeted_accounts_count: 1
    },
    security_events: [],
    targeted_accounts: [
      { target_account: 'ga', user_id: 's1', full_name: '김가', class_name: '6반', role: 'student', status: 'approved', total_events: 5, login_failures: 5, high_or_critical: 0, unique_sources: 1, event_types: ['login_failed'], last_seen_at: '2026-11-27T09:01:00Z' }
    ],
    rate_limits: [],
    multi_device_alerts: [{ user_id: 's1', full_name: '김가', class_name: '6반', username: 'ga', distinct_devices: 3, switches_24h: 4, device_types: ['desktop', 'mobile'] }]
  });
  ctrl.ensureLoaded('security');
  await flush();
  assert.equal(reportedSecBadgeCount, 0, '5 login failures and multi-device activity produce 0 sidebar security alerts');
  assert.ok(tableEl.innerHTML.includes('admin-sec-banner is-safe'), '5 login failures stay safe');

  insPayload.targeted_accounts[0].login_failures = 6;
  insPayload.security_summary.login_failures = 6;
  ctrl.invalidate();
  ctrl.ensureLoaded('security');
  await flush();
  assert.ok(tableEl.innerHTML.includes('admin-sec-banner is-warn'), '6 login failures elevate banner to warn');

  Object.assign(insPayload, origInsPayload);
  delete insPayload.security_ack_at;
  ctrl.reset();
  ctrl.ensureLoaded('security');
  await flush();

  // Filter timeline to critical only & test live security search wiring
  await ctrl.handleClick({ target: { closest: sel => sel === '[data-sec-severity]' ? { dataset: { secSeverity: 'critical' } } : null } });
  assert.ok(tableEl.innerHTML.includes('CW_SUSPICIOUS_INPUT'));
  assert.ok(!tableEl.innerHTML.includes('https://evil.test'), 'critical filter hides high-severity origin_denied event');
  await ctrl.handleClick({ target: { closest: sel => sel === '[data-sec-severity]' ? { dataset: { secSeverity: '' } } : null } });
  assert.ok(read('js/admin-members.js').includes("e.target.id==='adminSecEventSearch'&&currentTab()==='security'"), 'admin-members.js forwards #adminSecEventSearch input events');
  assert.equal(ctrl.handleInput({ target: { id: 'adminSecEventSearch', value: 'evil.test' } }), true);
  assert.ok(tableEl.innerHTML.includes('https://evil.test'));
  assert.ok(!tableEl.innerHTML.includes('CW_SUSPICIOUS_INPUT'), 'live search narrows timeline to matching events');
  ctrl.handleInput({ target: { id: 'adminSecEventSearch', value: '' } });

  // 5) Controls (#admin/controls): Maintenance ON/OFF switch requires confirmation dialog before calling RPC
  activeTab = 'controls';
  ctrl.ensureLoaded('controls');
  await flush();
  assert.match(tableEl.innerHTML, /role="switch" aria-checked="false"[^>]*data-toggle-maintenance/);
  await ctrl.handleClick({ target: { closest: sel => sel === '[data-toggle-maintenance]' ? {} : null } });
  assert.equal(confirmDialog.open, true, 'clicking ON/OFF toggle opens confirmation modal');
  assert.equal(settingCalls.length, 0, 'no RPC fired before admin confirms');
  assert.match(confirmDialog.innerHTML, /원격 점검 모드를 켤까요/);
  await confirmDialog.confirmBtn.events.click();
  await flush();
  assert.equal(settingCalls.length, 1);
  assert.equal(settingCalls[0].p_key, 'maintenance');
  assert.equal(settingCalls[0].p_value.enabled, true);
  assert.equal(confirmDialog.open, false);
}

// 5. Program Review locks follow the document catalog, and each save patches one tab.
async function testProgramReviewLocks() {
  const table = { innerHTML: '' }, calls = [], messages = [];
  let session = { id: 'admin-1', token: 'token-1' }, active = true, tab = 'controls';
  let notifications = 0, resolveWrite = null, nextReply = null;
  const settings = { feature_flags: { programReviewTabs: { 'basic-session-review': false } } };
  const docs = {
    'basic-session-review': { id: 'basic-session-review', title: '11/26 Basic Session', programReview: true },
    'exam-2026-12-01': { id: 'exam-2026-12-01', title: '11/30 Exam 1-1', programReview: true },
    'abap-sql-guide': { id: 'abap-sql-guide', title: 'ABAP SQL' }
  };
  const window = {
    WIKI_DOCS: docs,
    CodeWikiTelemetry: { notifyRuntimeUpdate() { notifications++; } }
  };
  const ctx = { window, document: { getElementById: () => null }, setTimeout, clearTimeout };
  vm.runInNewContext(read('js/program-review.js'), ctx);
  vm.runInNewContext(read('js/admin-insights.js'), ctx);
  const ctrl = window.CodeWikiAdminInsights.create({
    host: { querySelector: selector => selector === '#membersTable' ? table : null },
    callRpc: async (name, args) => {
      if (name === 'cw_admin_controls_state') return { settings: structuredClone(settings) };
      if (name === 'cw_admin_update_setting') {
        calls.push(args);
        if (nextReply === 'pending') return new Promise(resolve => { resolveWrite = resolve; });
        if (nextReply === 'error') throw new Error('network');
        if (nextReply) return nextReply;
        Object.assign(settings.feature_flags.programReviewTabs, args.p_value.programReviewTabs);
        return { ok: true, value: structuredClone(settings.feature_flags) };
      }
      if (name === 'cw_admin_insights_and_security') return {
        audit_logs: [{ action: 'update_feature_flags', details: { programReviewTabs: { 'review-next': false } } }]
      };
      return {};
    },
    getSession: () => session, getStudents: () => [], isActive: () => active, getCurrentTab: () => tab,
    onMessage: message => messages.push(message)
  });
  const checkbox = (id, checked) => ({
    dataset: { programReviewFlag: id }, checked,
    closest(selector) { return selector === '[data-program-review-flag]' ? this : null; }
  });
  const checked = id => new RegExp(`data-program-review-flag="${id}" checked`).test(table.innerHTML);
  ctrl.ensureLoaded('controls');
  await flush();
  assert.equal(checked('basic-session-review'), false);
  assert.equal(checked('exam-2026-12-01'), true);
  assert.ok(!table.innerHTML.includes('data-feature-flag='), 'retired menu controls are absent');
  assert.ok(!table.innerHTML.includes('data-program-review-flag="abap-sql-guide"'), 'legacy review-only catalog still works without Spotlight');

  docs['review-next'] = { id: 'review-next', title: '12/02 Review <img src=x onerror=alert(1)>', programReview: true };
  ctrl.renderTab('controls');
  assert.equal(checked('review-next'), true, 'new catalog documents automatically appear, available by default');
  assert.ok(table.innerHTML.includes('12/02 Review &lt;img'), 'dynamic titles are escaped');
  assert.ok(!table.innerHTML.includes('<img'), 'dynamic title cannot inject HTML');

  const migratedFlags = settings.feature_flags;
  settings.feature_flags = { basicSession: false };
  ctrl.reset();
  ctrl.ensureLoaded('controls');
  await flush();
  assert.match(table.innerHTML, /탭별 잠금 설정을 사용하려면 서버 업데이트가 필요합니다/);
  assert.match(table.innerHTML, /data-program-review-flag="review-next" checked disabled/, 'unmigrated server disables every review control');
  await ctrl.handleChange({ target: checkbox('exam-2026-12-01', true) });
  assert.equal(calls.length, 0, 'no new payload is sent to an old server that would discard it and reset legacy locks');
  settings.feature_flags = migratedFlags;
  ctrl.reset();
  ctrl.ensureLoaded('controls');
  await flush();

  await ctrl.handleChange({ target: checkbox('exam-2026-12-01', false) });
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), {
    p_key: 'feature_flags', p_value: { programReviewTabs: { 'exam-2026-12-01': false } }
  }, 'save sends only the changed tab rather than a stale full map');
  assert.equal(checked('basic-session-review'), false, 'server result preserves another tab lock');
  assert.equal(checked('exam-2026-12-01'), false);
  assert.equal(checked('review-next'), true);
  assert.equal(notifications, 1);

  const beforeInvalid = calls.length;
  assert.equal(await ctrl.handleChange({ target: checkbox('abap-sql-guide', false) }), false);
  assert.equal(await ctrl.handleChange({ target: checkbox('__proto__', false) }), false);
  assert.equal(calls.length, beforeInvalid, 'unknown and unprefixed non-review keys never reach the setting RPC');

  nextReply = 'pending';
  const pending = ctrl.handleChange({ target: checkbox('review-next', false) });
  assert.match(table.innerHTML, /data-program-review-flag="review-next" checked disabled/, 'pending write disables controls');
  const beforeDouble = calls.length;
  const repeated = checkbox('basic-session-review', true);
  await ctrl.handleChange({ target: repeated });
  assert.equal(calls.length, beforeDouble, 'pending changes cannot send another write');
  assert.equal(repeated.checked, false, 'blocked repeated action restores persisted state');
  resolveWrite({ ok: true, value: { programReviewTabs: { 'basic-session-review': false, 'exam-2026-12-01': false, 'review-next': false } } });
  await pending;
  assert.equal(checked('review-next'), false);
  assert.equal(notifications, 2);

  nextReply = { ok: true, value: { basicSession: true, study: true } };
  await ctrl.handleChange({ target: checkbox('review-next', true) });
  assert.match(messages.at(-1), /아직 서버 DB에 적용되지 않았습니다/, 'old server cannot falsely report a successful per-tab save');
  assert.equal(checked('review-next'), false, 'unsupported server restores the previous checkbox state');
  assert.equal(notifications, 2, 'unsupported saves never announce a runtime update');
  nextReply = 'error';
  await ctrl.handleChange({ target: checkbox('review-next', true) });
  assert.match(messages.at(-1), /저장하지 못했습니다/);
  assert.equal(checked('review-next'), false, 'network failure leaves persisted state unchanged');

  nextReply = 'pending';
  const closing = ctrl.handleChange({ target: checkbox('review-next', true) });
  active = false;
  table.innerHTML = 'closed';
  const beforeClosedMessages = messages.length;
  resolveWrite({ ok: true, value: { programReviewTabs: { 'review-next': true } } });
  await closing;
  assert.equal(table.innerHTML, 'closed', 'a closed admin surface is not replaced by a late render');
  assert.equal(messages.length, beforeClosedMessages, 'late response does not display a message on another page');
  assert.equal(notifications, 3, 'successful server change still wakes student clients');
  active = true;
  ctrl.renderTab('controls');
  assert.equal(checked('review-next'), true, 'returning to controls uses the confirmed server state');

  const stale = ctrl.handleChange({ target: checkbox('review-next', false) });
  session = { id: 'admin-2', token: 'token-2' };
  ctrl.reset();
  ctrl.ensureLoaded('controls');
  await flush();
  const afterSwitch = table.innerHTML;
  resolveWrite({ ok: true, value: { programReviewTabs: { 'review-next': false } } });
  await stale;
  assert.equal(table.innerHTML, afterSwitch, 'previous administrator response cannot overwrite the current session');
  assert.equal(notifications, 3, 'stale response does not broadcast using the new administrator session');

  tab = 'security';
  ctrl.ensureLoaded('security');
  await flush();
  assert.ok(table.innerHTML.includes('잠금: 12/02 Review &lt;img'), 'audit logs resolve dynamic review names safely');
}

async function testStudentMenuLocks() {
  const window = require('../scripts/spotlight-order.cjs').loadCatalog();
  // If the map destination is locked, the native summary still needs a
  // label for the independently accessible child documents.
  const html = read('index.html');
  for (const title of ['Report Program', 'Screen Program']) {
    assert.ok(html.includes(`<span class="sb-menu-item sidebar-map-name">${title}</span>`));
  }
  const app = read('js/app.js');
  const sync = app.slice(app.indexOf('  const menuTriggers ='), app.indexOf('  window.CodeWikiApp ='));
  const unlocked = new Set(['welcome-abap']);
  const redirected = [];
  const sandbox = {
    window: { CodeWikiTelemetry: { isMenuEnabled: id => unlocked.has(id) } },
    document: { getElementById: () => null, querySelectorAll: () => [], documentElement: { toggleAttribute() {} } },
    history: { replaceState() {} }, closeGuideLightbox() {}, closeWikiPreview() {}, isDocumentViewHidden: () => false,
    articleContainer: {}, currentDocId: 'unit-02', navigateTo: id => redirected.push(id)
  };
  vm.runInNewContext(sync + '\nsyncMenuLocks(true);', sandbox);
  assert.deepEqual(redirected, ['welcome-abap'], 'the visible locked article closes even without a matching URL');
  const catalog = window.CodeWikiProgramReview;
  const menu = catalog.getMenu();
  const keys = new Set(menu.map(row => row.key));
  assert.equal(new Set(menu.map(row => row.setting)).size, menu.length, 'every menu has a unique setting');
  for (const row of menu) {
    assert.match(row.setting, /^[a-z0-9][a-z0-9_-]{0,119}$/);
    assert.ok(!row.parent || keys.has(row.parent), 'missing parent for ' + row.key);
    assert.equal(catalog.flagId(row.key), row.setting);
    assert.equal(catalog.isEnabled(row.key, { programReviewTabs: { [row.setting]: false } }), false);
  }
  for (const row of window.CodeWikiSpotlight.catalog()) {
    if (row.id !== 'welcome-abap') assert.ok(keys.has(row.key), row.key);
  }
  for (const id of ['page:planner', 'page:alv', 'page:fi', 'page:mentoring', 'page:foundation', 'abap-sql-guide/new', 'unit-02/l1']) {
    assert.ok(keys.has(id), id);
  }
  assert.ok(!keys.has('page:admin') && !keys.has('welcome-abap'));
  const doc = window.WIKI_DOCS['unit-02'];
  const future = { id: 'future_tab', label: '추가 <img src=x>' };
  doc.sectionTabs.push(future);
  const childId = catalog.flagId('unit-02/future_tab');
  assert.ok(catalog.getMenu().some(row => row.setting === childId), 'future children are discovered without a second list');
  assert.equal(catalog.keyFor('abap-sql-guide', 'select', 'new'), 'abap-sql-guide/new/select');
  const settings = { feature_flags: { programReviewTabs: { 'basic-session-review': false } } };
  const table = { innerHTML: '' }, calls = [], session = {};
  let tab = 'controls', signals = 0;
  window.CodeWikiTelemetry.notifyRuntimeUpdate = () => { signals++; };
  vm.runInNewContext(read('js/admin-insights.js'), { window, document: {}, setTimeout, clearTimeout });
  const ctrl = window.CodeWikiAdminInsights.create({
    host: { querySelector: selector => selector === '#membersTable' ? table : null },
    callRpc: async (name, args) => {
      if (name === 'cw_admin_controls_state') return { settings: structuredClone(settings) };
      if (name === 'cw_admin_update_setting') {
        calls.push(args.p_value.programReviewTabs);
        Object.assign(settings.feature_flags.programReviewTabs, args.p_value.programReviewTabs);
        return { ok: true, value: structuredClone(settings.feature_flags) };
      }
      if (name === 'cw_admin_insights_and_security') return {
        audit_logs: calls.map(programReviewTabs => ({ action: 'update_feature_flags', details: { menuPatch: true, programReviewTabs } }))
      };
      return {};
    },
    getSession: () => session, getStudents: () => [], isActive: () => true, getCurrentTab: () => tab, onMessage() {}
  });
  const change = (id, checked) => ctrl.handleChange({ target: {
    dataset: { programReviewFlag: id }, checked, closest: sel => sel === '[data-program-review-flag]' ? { dataset: { programReviewFlag: id }, checked } : null
  } });
  const search = value => ctrl.handleInput({ target: { id: 'adminFlagSearch', value } });
  const planner = catalog.flagId('page:planner');
  const alv = catalog.flagId('page:alv');
  assert.equal(menu.find(row => row.key === 'page:alv').parent, 'page:planner');
  assert.ok(window.CodeWikiSpotlight.catalog(settings.feature_flags).some(row => row.key === 'page:alv'));
  ctrl.ensureLoaded('controls');
  await flush();
  assert.ok(table.innerHTML.includes(`data-program-review-flag="${planner}" checked`));
  assert.ok(!table.innerHTML.includes(childId), 'the first panel stays compact');
  await change(planner, false);
  assert.deepEqual(Object.keys(calls[0]), [planner], 'send exactly one patch');
  assert.equal(calls[0][planner], false);
  assert.equal(settings.feature_flags.programReviewTabs['basic-session-review'], false);
  assert.ok(table.innerHTML.includes(`data-program-review-flag="${planner}"`), 'locked pages remain available to admins');
  assert.equal(catalog.isEnabled('page:planner', settings.feature_flags), false);
  assert.equal(catalog.isEnabled('page:alv', settings.feature_flags), false);
  assert.ok(!window.CodeWikiSpotlight.catalog(settings.feature_flags).some(row => row.key === 'page:alv'));
  assert.match(table.innerHTML, /data-program-review-flag="page_alv"\s+disabled/);
  await change(alv, true);
  assert.equal(catalog.isEnabled('page:study', settings.feature_flags), true);
  assert.ok(!window.CodeWikiSpotlight.catalog(settings.feature_flags).some(row => row.key === 'page:planner'));
  assert.ok(window.CodeWikiSpotlight.catalog(settings.feature_flags, {ignoreLocks:true}).some(row => row.key === 'page:planner'));
  assert.equal(await change('page_admin', false), false);
  assert.equal(await change('doc_welcome-abap', false), false);
  assert.equal(await change('doc_unit-02_unknown', false), false);
  assert.equal(calls.length, 1);
  search('future_tab');
  assert.match(table.innerHTML, /추가 &lt;img/);
  assert.ok(!table.innerHTML.includes('<img') && table.innerHTML.includes(childId));
  await change(childId, false);
  const parent = catalog.flagId('unit-02');
  await change(parent, false);
  assert.equal(catalog.isEnabled('unit-02/l1', settings.feature_flags), false);
  assert.match(table.innerHTML, /상위 메뉴 잠김/);
  await change(childId, true);
  assert.equal(calls.length, 3, 'a locked parent prevents edits to descendants');
  await change(parent, true);
  assert.equal(catalog.isEnabled('unit-02/l1', settings.feature_flags), true);
  assert.equal(catalog.isEnabled('unit-02/future_tab', settings.feature_flags), false);
  search('');
  await ctrl.handleChange({ target: { id: 'adminFlagGroup', value: '학습 가이드' } });
  const mode = catalog.flagId('abap-sql-guide/new');
  assert.ok(table.innerHTML.includes(mode));
  await change(mode, false);
  assert.equal(catalog.isEnabled('abap-sql-guide/new/select', settings.feature_flags), false);
  assert.equal(catalog.isEnabled('abap-sql-guide/classic/select', settings.feature_flags), true);
  const available = window.CodeWikiSpotlight.catalog(settings.feature_flags);
  assert.ok(!available.some(row => row.key.startsWith('abap-sql-guide/new/')));
  assert.ok(available.some(row => row.key === 'abap-sql-guide/classic/select'));
  await change(planner, true);
  await change(alv, false);
  assert.equal(catalog.isEnabled('page:planner', settings.feature_flags), true);
  assert.equal(catalog.isEnabled('page:alv', settings.feature_flags), false);
  assert.ok(!window.CodeWikiSpotlight.catalog(settings.feature_flags).some(row => row.key === 'page:alv'));
  await change(planner, false);
  await change(planner, true);
  assert.equal(catalog.isEnabled('page:alv', settings.feature_flags), false, 'reopening the planner preserves the ALV lock');
  assert.equal(signals, calls.length);
  tab = 'security';
  ctrl.ensureLoaded(tab);
  await flush();
  assert.match(table.innerHTML, /코드플래너 잠금/);
  assert.match(table.innerHTML, /ALV 만들기 잠금/);
  assert.match(table.innerHTML, /ABAP Workbench 공개/);
  assert.match(table.innerHTML, /추가 &lt;img src=x&gt; 잠금/);
}

async function testTelemetrySessionIsolation() {
  let token = 'token-a';
  let syncResult = { data: { active_notice: { id: 'notice-a', title: 'Notice' } } };
  const calls = [], tracking = [], notices = [];
  const window = {
    location: { hash: '#doc/welcome-abap' }, addEventListener() {},
    CodeWikiNotice: { showLiveNotice: (notice, ack) => { notices.push({ notice, ack }); return true; } },
    CodeWikiAuth: {
      getSessionToken: () => token,
      getSupabaseClient: () => ({ rpc(name, args) {
        calls.push({ name, args });
        if (name === 'cw_track_event') return new Promise(resolve => tracking.push(resolve));
        return Promise.resolve(name === 'cw_client_sync' ? syncResult : { data: { ok: true } });
      } })
    }
  };
  vm.runInNewContext(read('js/telemetry.js'), {
    window, AbortController,
    navigator: { userAgent: 'desktop' }, localStorage: { getItem: () => 'client-1234' },
    document: { hidden: false, getElementById: () => null, addEventListener() {}, removeEventListener() {} },
    setTimeout: () => 1, clearTimeout() {}
  });
  const tel = window.CodeWikiTelemetry;
  const student = id => ({ id, role: 'student', status: 'approved' });
  tel.setUser(student('a')); await flush();
  tel.trackQuizAnswer('quiz', 'a-question', 'Question', true);
  const oldAck = notices[0].ack;
  syncResult = { data: {} }; token = 'token-b';
  tel.setUser(student('b')); await flush();
  assert.equal(await oldAck('notice-a'), false, 'old notice cannot acknowledge under another student session');
  assert.equal(calls.some(c => c.name === 'cw_ack_notice'), false);
  tracking.shift()({ error: { code: 'PGRST202' } }); await flush();
  tel.trackQuizAnswer('quiz', 'b-question', 'Question', true);
  assert.equal(tracking.length, 1, 'late previous-session failure cannot disable current telemetry');
  tracking.shift()({ error: { code: 'PGRST202' } }); await flush();
  tel.trackQuizAnswer('quiz', 'b-disabled', 'Question', true);
  assert.equal(tracking.length, 0, 'unsupported endpoint remains suppressed for the current session');
  syncResult = { error: { code: 'PGRST202' } };
  await tel.syncNow(true);
  syncResult = { data: {} }; token = 'token-c';
  const syncCount = calls.filter(c => c.name === 'cw_client_sync').length;
  tel.setUser(student('c')); await flush();
  assert.equal(calls.filter(c => c.name === 'cw_client_sync').length, syncCount + 1, 'new session can recover after endpoint deployment');
  tel.trackQuizAnswer('quiz', 'c-question', 'Question', true);
  assert.equal(tracking.length, 1, 'new session retries telemetry support');
  tracking.shift()({ data: { ok: true } });
  tel.setUser(null);
}

(async () => {
  testCsvAndInsightsUi();
  await testTelemetryAndLiveNotice();
  await testTelemetrySessionIsolation();
  await testSubtabPresence();
  testStaticWiring();
  await testReorganizedAdminViews();
  await testProgramReviewLocks();
  await testStudentMenuLocks();
  console.log('PASS: admin command center CSV sanitization, telemetry sync, sub-tab presence and stable document metrics, live notice, spotlight, 1:1 DM, maintenance, student menu locks, unified feed, multi-DM, split analytics & security views');
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
