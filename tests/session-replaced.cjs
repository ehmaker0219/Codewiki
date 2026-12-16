const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const flush = () => new Promise(resolve => setImmediate(resolve));

// 1. Auth: cw_me null + cw_session_end_reason='another_login' opens session-replaced popup & notice; fallback on error/null stays silent.
async function testAuthSessionReplacedPopup() {
  const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'auth.js'), 'utf8');
  const key = 'codewiki_supa_token_v1';

  async function runCase(reasonHandler) {
    const saved = new Map([[key, 'superseded-token']]);
    const nodes = new Map();
    const docListeners = new Map();
    let landingNotice = '';
    const get = id => {
      if (!nodes.has(id)) {
        const classes = new Set(id.endsWith('Modal') || id.endsWith('Overlay') ? ['hidden'] : []);
        const listeners = new Map();
        nodes.set(id, {
          id, innerHTML: '', onclick: null,
          classList: {
            add: (...n) => n.forEach(c => classes.add(c)),
            remove: (...n) => n.forEach(c => classes.delete(c)),
            contains: c => classes.has(c)
          },
          addEventListener(k, fn) { if (!listeners.has(k)) listeners.set(k, []); listeners.get(k).push(fn); },
          click() { for (const fn of listeners.get('click') || []) fn({ target: this }); },
          querySelectorAll: () => [],
          focus() {}
        });
      }
      return nodes.get(id);
    };
    const context = {
      onLandingNotice: msg => { landingNotice = msg || ''; },
      window: {
        location: { hash: '#doc/unit-01' },
        supabase: {
          createClient: () => ({
            rpc: async (name, args) => {
              if (name === 'cw_me') return { data: null };
              if (name === 'cw_session_end_reason') return reasonHandler(args);
              throw new Error('unexpected rpc ' + name);
            }
          })
        },
        scrollTo() {}
      },
      AbortController, setTimeout, clearTimeout,
      document: {
        getElementById: get,
        body: get('body'),
        addEventListener(k, fn) { if (!docListeners.has(k)) docListeners.set(k, new Set()); docListeners.get(k).add(fn); },
        removeEventListener(k, fn) { docListeners.get(k)?.delete(fn); }
      },
      localStorage: { getItem: k => saved.get(k), setItem: (k, v) => saved.set(k, v), removeItem: k => saved.delete(k) }
    };
    vm.runInNewContext(
      source.replace(/  renderAuthState\(\);\s*\}\)\(\);\s*$/, '  renderPreLoginLanding = msg => { onLandingNotice(msg); }; window.refresh = renderAuthState;\n})();'),
      context
    );
    await context.window.refresh();
    return { saved, get, landingNotice, docListeners };
  }

  // Case A: Replaced by another login -> explicit popup + notice banner.
  const replaced = await runCase(async args => {
    assert.equal(args.p_token, 'superseded-token');
    return { data: { reason: 'another_login' } };
  });
  assert.equal(replaced.saved.has(key), false);
  assert.equal(replaced.landingNotice, '다른 곳에서 로그인되어 자동 로그아웃되었습니다.');
  assert.equal(replaced.get('forcedLogoutModal').classList.contains('hidden'), false);
  assert.ok(replaced.get('forcedLogoutModal').innerHTML.includes('다른 곳에서 로그인되어 자동 로그아웃되었습니다.'));
  assert.ok(replaced.get('forcedLogoutModal').innerHTML.includes('다른 기기 또는 브라우저에서 같은 계정으로 로그인하여'));
  assert.ok(!replaced.get('forcedLogoutModal').innerHTML.includes('관리자에 의해 로그아웃되었습니다.'));
  replaced.get('forcedLogoutConfirmBtn').click();
  assert.equal(replaced.get('forcedLogoutModal').classList.contains('hidden'), true);
  assert.equal(replaced.docListeners.get('keydown')?.size || 0, 0);

  // Case B: Normal expiry (reason null) -> silent clean login screen.
  const expired = await runCase(async () => ({ data: null }));
  assert.equal(expired.saved.has(key), false);
  assert.equal(expired.landingNotice, '');
  assert.equal(expired.get('forcedLogoutModal').classList.contains('hidden'), true);

  // Case C: Missing RPC / error (PGRST202) -> silent clean login screen fallback.
  const fallback = await runCase(async () => ({ error: { code: 'PGRST202', message: 'not found' } }));
  assert.equal(fallback.saved.has(key), false);
  assert.equal(fallback.landingNotice, '');
  assert.equal(fallback.get('forcedLogoutModal').classList.contains('hidden'), true);
}

// 2. Presence: Per-account opaque wakeup channel + CW_SESSION_REPLACED triggers notice & cleans up channels.
async function testPresenceSessionReplacedWakeup() {
  let now = 3000000;
  let seq = 0;
  const timers = new Map();
  const requests = [];
  const forcedCalls = [];
  const channelsByTopic = new Map();
  const removedChannels = [];
  const sentBroadcasts = [];

  const document = { hidden: false, addEventListener() {} };
  const window = {
    location: { hash: '#doc/unit-01' },
    addEventListener() {},
    CodeWikiAdminMembers: { setPresence() {} },
    CodeWikiAuth: {
      getSessionToken: () => 'active-token',
      handleForcedLogout: (msg, opts) => forcedCalls.push({ msg, opts }),
      getSupabaseClient: () => ({
        rpc: (name, args) => new Promise(resolve => requests.push({ name, args, resolve })),
        channel: topic => {
          const ch = {
            topic,
            cb: null,
            on(type, filter, cb) { if (type === 'broadcast' && filter?.event === 'session_check') this.cb = cb; return this; },
            subscribe() { channelsByTopic.set(topic, this); return this; },
            async httpSend(event, payload) { sentBroadcasts.push({ topic, event, payload }); return { success: true }; }
          };
          return ch;
        },
        removeChannel: ch => removedChannels.push(ch.topic)
      })
    }
  };

  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'presence.js'), 'utf8'), {
    window, document, AbortController, TextEncoder, crypto: webcrypto,
    Date: { now: () => now },
    Math: { floor: Math.floor, max: Math.max, min: Math.min, random: () => 0 },
    setTimeout: (fn, ms) => { const id = ++seq; timers.set(id, { fn, ms }); return id; },
    clearTimeout: id => timers.delete(id)
  });

  const api = window.CodeWikiPresence;
  const userId = '11111111-2222-4333-8444-555555555555';
  api.setUser({ id: userId, role: 'student', status: 'approved' });
  assert.equal(requests.length, 1);
  requests.shift().resolve({ data: null });
  await flush();

  // This call awaits the active account's asynchronous Web Crypto setup.
  // Only subscribe() registers a channel, so a send-only fallback cannot pass.
  const sent = await api.notifyAccountSessionCheck(userId);
  const acctTopic = [...channelsByTopic.keys()].find(t => t.startsWith('cw:acct:'));
  assert.ok(acctTopic, 'subscribes to opaque per-account wakeup channel');
  assert.ok(!acctTopic.includes(userId), 'channel topic must not expose raw user UUID');

  // Sending notifyAccountSessionCheck reuses the active account channel (no removeChannel collision) and suppresses self-echo.
  assert.equal(sent, true);
  assert.equal(sentBroadcasts.length, 1);
  assert.equal(sentBroadcasts[0].topic, acctTopic);
  assert.equal(removedChannels.length, 0, 'reusing active account channel must not tear down own subscription');
  channelsByTopic.get(acctTopic).cb();
  assert.equal([...timers.values()].some(t => t.ms === 150), false, 'self-echo within 10s is suppressed');

  // After 11s, another login broadcast arrives -> heartbeat rejects with CW_SESSION_REPLACED -> notice popup + cleanup.
  now += 11000;
  channelsByTopic.get(acctTopic).cb();
  const wake = [...timers.entries()].find(([, t]) => t.ms === 150);
  assert.ok(wake, 'schedules jittered re-verification on account wakeup');
  timers.delete(wake[0]);
  wake[1].fn();
  assert.equal(requests.length, 1);
  requests.shift().resolve({ error: { code: '42501', details: 'CW_SESSION_REPLACED' } });
  await flush();

  assert.deepEqual(JSON.parse(JSON.stringify(forcedCalls)), [{ msg: '다른 곳에서 로그인되어 자동 로그아웃되었습니다.', opts: { reason: 'another_login' } }]);
  assert.ok(removedChannels.includes('cw:session-signal') && removedChannels.includes(acctTopic), 'tears down both realtime channels on session replacement');
}

// 3. Telemetry: cw_client_sync returning 42501 / CW_SESSION_REPLACED triggers session-replaced notice.
async function testTelemetrySessionReplaced() {
  const forcedCalls = [];
  const docListeners = {};
  const ctx = {
    window: {
      innerWidth: 1280,
      location: { hash: '#doc/unit-01' },
      addEventListener() {},
      WIKI_DOCS: { 'unit-01': { id: 'unit-01', title: 'Unit 1' } },
      CodeWikiAuth: {
        getSessionToken: () => 'old-token',
        handleForcedLogout: (msg, opts) => forcedCalls.push({ msg, opts }),
        getSupabaseClient: () => ({
          rpc: async name => {
            if (name === 'cw_client_sync') return { error: { code: '42501', details: 'CW_SESSION_REPLACED' } };
            return { data: null };
          }
        })
      }
    },
    document: { hidden: false, body: { classList: { add() {}, remove() {} } }, getElementById: () => null, addEventListener: (k, fn) => { docListeners[k] = fn; } },
    navigator: { userAgent: 'Mozilla/5.0' },
    localStorage: { getItem: () => 'cli-test-1234', setItem() {} },
    AbortController, setTimeout: () => 1, clearTimeout() {}, Date
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'telemetry.js'), 'utf8'), ctx);
  ctx.window.CodeWikiTelemetry.setUser({ id: 'u1', role: 'student', status: 'approved' });
  await flush();
  await flush();
  assert.deepEqual(JSON.parse(JSON.stringify(forcedCalls)), [{ msg: '다른 곳에서 로그인되어 자동 로그아웃되었습니다.', opts: { reason: 'another_login' } }]);
}

(async () => {
  await testAuthSessionReplacedPopup();
  await testPresenceSessionReplacedWakeup();
  await testTelemetrySessionReplaced();
  console.log('PASS: session-replaced popup, cw_session_end_reason fallback, opaque per-account wakeup, CW_SESSION_REPLACED handling');
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
