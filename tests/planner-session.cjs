// Exercise planner.html in isolation. All credentials, storage, timers and RPCs stay in this VM.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const tokenKey = 'codewiki_supa_token_v1';
const storage = new Map([[tokenKey, 'session-a']]);
const events = {}, timers = new Map(), requests = [], mounts = [];
const host = {hidden: true, innerHTML: ''};
const gate = {hidden: true, innerHTML: '', querySelector: () => null};
const chip = {hidden: true, textContent: ''};
const nodes = {plannerStandaloneHost: host, plannerAuthGate: gate, cpUserChip: chip};
let now = 1_000_000, timerId = 0, owner = null, activeStep = '';
function on(name, handler) { (events[name] ||= []).push(handler); }
function emit(name, payload = {}) {
  for (const handler of events[name] || []) handler(payload);
}
function setTimeout(fn, delay) {
  timers.set(++timerId, {fn, due: now + delay});
  return timerId;
}
const clearTimeout = id => timers.delete(id);
function nextTimer() {
  const [id, timer] = [...timers].sort((a,b) => a[1].due - b[1].due)[0] || [];
  assert.ok(timer, 'a visible session schedules a new check');
  timers.delete(id);
  now = Math.max(now, timer.due);
  timer.fn();
}
function rpc(name, args) {
  // Even if the client aborts, a late network response can still arrive.
  const pending = new Promise(resolve => requests.push({name, args, resolve}));
  pending.abortSignal = () => pending;
  return pending;
}
const document = {
  readyState: 'loading', hidden: false, visibilityState: 'visible',
  addEventListener: on, getElementById: id => nodes[id] || null
};
let menuRefreshes = 0;
const window = {
  WIKI_DOCS: { 'bc405-05': { id: 'bc405-05', track: 'abap' } },
  addEventListener: on, setTimeout, clearTimeout, innerWidth: 1280,
  supabase: {createClient: () => ({rpc})},
  CodeWikiExamChecklist: {
    setUser(user) {
      if (owner !== user?.id) activeStep = '';
      owner = user?.id || null;
    }
  },
  CodeWikiPlanner: {
    refreshMenu() { menuRefreshes++; },
    mountStandalone(el, user) {
      mounts.push(user.id);
      el.innerHTML = 'mounted';
    },
    unmountStandalone() { host.innerHTML = ''; }
  }
};
const localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: key => storage.delete(key)
};
assert.match(fs.readFileSync('planner.html', 'utf8'), /js\/program-review\.js[\s\S]*js\/planner-standalone\.js/);
vm.runInNewContext(fs.readFileSync('js/program-review.js', 'utf8'), {window, document});
vm.runInNewContext(fs.readFileSync('js/planner-standalone.js', 'utf8'), {
  window, document, localStorage, AbortController, Date: {now: () => now},
  navigator: {userAgent: 'desktop'}, clearTimeout, setTimeout
});
const flush = () => new Promise(resolve => setImmediate(resolve));
const approved = (id, role = 'student') => ({data:{id, role, status:'approved', full_name:id}});
const revoked = {error: {code:'42501', details:'CW_ADMIN_LOGOUT'}};
function take(name, token) {
  const req = requests.shift();
  assert.equal(req?.name, name);
  assert.equal(req.args.p_token, token);
  if (name === 'cw_presence_heartbeat') assert.equal(req.args.p_list, false);
  if (name === 'cw_client_sync') assert.equal(req.args.p_doc_id, 'page:planner');
  assert.doesNotMatch(JSON.stringify(req.args), /private draft|private step/);
  return req;
}
async function reply(req, value) {
  req.resolve(value);
  await flush();
}
async function login(token, id, role = 'student') {
  await reply(take('cw_me', token), approved(id, role));
  await reply(take(role === 'admin' ? 'cw_presence_heartbeat' : 'cw_client_sync', token), {data:{}});
  assert.equal(owner, id);
  assert.equal(host.hidden, false);
  assert.equal(gate.hidden, true);
}
function changeSession(token) {
  const oldValue = storage.get(tokenKey);
  storage.set(tokenKey, token);
  emit('storage', {key: tokenKey, oldValue, newValue: token});
}
function locked() {
  assert.equal(owner, null);
  assert.equal(host.hidden, true);
  assert.equal(host.innerHTML, '');
  assert.equal(chip.textContent, '');
  assert.equal(activeStep, '');
}

(async () => {
  emit('DOMContentLoaded');
  await login('session-a', 'a');
  host.innerHTML = 'private draft';
  activeStep = 'private step';
  nextTimer();
  await reply(take('cw_client_sync', 'session-a'), {data:{}});
  assert.deepEqual(mounts, ['a']);
  assert.equal(host.innerHTML, 'private draft');
  assert.equal(activeStep, 'private step');

  const menuState = programReviewTabs => ({data: {feature_flags: {programReviewTabs}}});
  const tabLocked = menuState({'doc_bc405-05_l3': false});
  for (let i = 0; i < 2; i++) {
    nextTimer();
    await reply(take('cw_client_sync', 'session-a'), tabLocked);
    assert.equal(window.CodeWikiTelemetry.isMenuEnabled('bc405-05', 'l3'), false);
    assert.equal(window.CodeWikiTelemetry.isMenuEnabled('bc405-05', 'l4'), true);
  }
  assert.equal(menuRefreshes, 1, 'unchanged menu state must not redraw an active search');
  assert.equal(activeStep, 'private step');
  assert.deepEqual(mounts, ['a']);
  nextTimer();
  await reply(take('cw_client_sync', 'session-a'), menuState({}));
  assert.equal(menuRefreshes, 2);
  assert.equal(window.CodeWikiTelemetry.isMenuEnabled('bc405-05', 'l3'), true);

  nextTimer();
  await reply(take('cw_client_sync', 'session-a'), {error: {code:'NETWORK_ERROR'}});
  assert.equal(storage.get(tokenKey), 'session-a');
  assert.equal(host.hidden, false, 'a transient network error does not immediately lock the user');
  const failedAt = now;
  nextTimer();
  assert.equal(now - failedAt, 10_000, 'the first failure schedules a short retry');
  await reply(take('cw_client_sync', 'session-a'), {data:{}});
  assert.deepEqual(mounts, ['a']);
  assert.equal(host.innerHTML, 'private draft');
  assert.equal(activeStep, 'private step');

  document.hidden = true;
  document.visibilityState = 'hidden';
  emit('visibilitychange');
  now += 120_000;
  if ([...timers.values()].some(timer => timer.due <= now)) nextTimer();
  assert.equal(requests.length, 0, 'background tabs do not ping');
  document.hidden = false;
  document.visibilityState = 'visible';
  emit('visibilitychange');
  emit('focus');
  const late = take('cw_client_sync', 'session-a');
  assert.equal(requests.length, 0, 'focus and visibility events do not start duplicate checks');

  changeSession('session-b');
  locked();
  await login('session-b', 'b', 'admin');
  await reply(late, revoked);
  assert.equal(owner, 'b');
  assert.equal(storage.get(tokenKey), 'session-b');
  assert.equal(host.hidden, false, 'a stale denial cannot lock the next user');
  nextTimer();
  await reply(take('cw_presence_heartbeat', 'session-b'), {data:null});
  assert.equal(owner, 'b');
  assert.deepEqual(mounts, ['a', 'b']);

  // A delayed initial approval is also stale, even if the tab had no previous view.
  changeSession('session-x');
  const lateApproval = take('cw_me', 'session-x');
  changeSession('session-c');
  await login('session-c', 'c');
  await reply(lateApproval, approved('x'));
  assert.equal(owner, 'c');
  assert.deepEqual(mounts, ['a', 'b', 'c']);
  host.innerHTML = 'private draft';
  activeStep = 'private step';
  nextTimer();
  await reply(take('cw_client_sync', 'session-c'), revoked);
  locked();
  assert.equal(gate.hidden, false);
  assert.equal(timers.size, 0, 'revocation stops the session timer');

  changeSession('session-d');
  await reply(take('cw_me', 'session-d'), {data: {forced_logout: true}});
  locked();
  assert.equal(storage.has(tokenKey), false);

  changeSession('session-e');
  await login('session-e', 'e');
  host.innerHTML = 'private draft';
  activeStep = 'private step';
  emit('focus');
  await reply(take('cw_client_sync', 'session-e'), {
    data: {maintenance: {enabled:true, message:'점검 중 <안내>'}}
  });
  locked();
  assert.equal(gate.hidden, false);
  assert.match(gate.innerHTML, /점검 중 &lt;안내&gt;/);
  assert.match(gate.innerHTML, /cpGateRetry/);
  assert.equal(storage.get(tokenKey), 'session-e', 'maintenance does not invalidate credentials');
  changeSession('session-f');
  await reply(take('cw_me', 'session-f'), approved('f'));
  await reply(take('cw_client_sync', 'session-f'), menuState({page_planner: false}));
  locked();
  assert.match(gate.innerHTML, /코드플래너가 잠겨/);
  assert.equal(storage.get(tokenKey), 'session-f');
  assert.equal(timers.size, 0);
  assert.equal(requests.length, 0);
  console.log('PASS: standalone planner revalidation, user switching, step and draft retention, retry, forced logout and maintenance');
})().catch(error => { console.error(error); process.exitCode = 1; });
