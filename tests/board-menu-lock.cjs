const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function node() {
  const classes = new Set();
  return {
    events: {}, value: '', textContent: '', disabled: false,
    classList: {add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c)},
    addEventListener(type, callback) { this.events[type] = callback; }
  };
}

function setup() {
  const modal = node(), nodes = new Map(), pending = [];
  const get = id => id === 'boardWriteModal' ? modal : nodes.get(id);
  Object.defineProperty(modal, 'innerHTML', {set(html) {
    nodes.clear();
    for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) nodes.set(id, node());
  }});
  let locked = false, user;
  const window = {
    CodeWikiTelemetry: {isMenuEnabled: key => key !== 'page:board' || !locked},
    CodeWikiAuth: {
      getSessionToken: () => user?.id, getCurrentUser: () => user,
      getSupabaseClient: () => ({rpc: (name, args) => name === 'cw_create_post'
        ? new Promise(resolve => pending.push({resolve, args})) : Promise.resolve({data: []})})
    }
  };
  vm.runInNewContext(fs.readFileSync('js/board.js', 'utf8'), {
    window, document: {getElementById: get, querySelector: () => null}
  });
  const api = window.CodeWikiBoard;
  const login = id => api.setUser(user = id ? {id, role: 'student', status: 'approved'} : null);
  const lock = (value, sync = true) => { locked = value; if (sync) api.syncMenuLock(); };
  login('student-a');
  api.openWriteModal('');
  get('postTitle').value = '제목';
  get('postContent').value = '초안';
  const submit = get('boardWriteForm').events.submit;
  return {api, login, lock, pending, get, hidden: () => modal.classList.contains('hidden'),
    submit: () => submit({preventDefault() {}})};
}

(async () => {
  const a = setup();
  a.lock(true, false); // The submit handler must also check the latest flag.
  await a.submit();
  a.lock(true);
  a.api.openWriteModal('');
  await a.submit();
  assert.equal(a.pending.length, 0);
  assert.equal(a.hidden(), true);
  assert.equal(a.get('submitPostBtn').disabled, true);
  a.lock(false);
  assert.equal(a.hidden(), false);
  assert.equal(a.get('submitPostBtn').disabled, false);
  assert.equal(a.get('postContent').value, '초안');
  a.get('closeWriteModalBtn').events.click();
  a.lock(true);
  a.lock(false);
  assert.equal(a.hidden(), true, 'unlock must not reopen dismissed forms');

  for (const success of [true, false]) {
    const b = setup();
    const saving = b.submit();
    b.lock(true);
    b.lock(false);
    assert.equal(b.hidden(), true, 'wait for the original request before restoring a draft');
    await b.submit();
    assert.equal(b.pending.length, 1);
    assert.equal(b.pending[0].args.p_content, '초안');
    b.pending[0].resolve(success ? {data: true} : {error: {code: 'TIMEOUT'}});
    await saving;
    b.lock(false);
    assert.equal(b.hidden(), success);
    if (!success) {
      assert.equal(b.get('postContent').value, '초안');
      assert.equal(b.get('submitPostBtn').disabled, false);
      assert.match(b.get('postError').textContent, /초과/);
    }
  }

  const c = setup();
  const old = c.submit();
  c.lock(true);
  c.login(null);
  c.login('student-b');
  c.lock(false);
  assert.equal(c.hidden(), true);
  assert.equal(c.get('boardWriteForm'), undefined);
  c.api.openWriteModal('');
  c.pending[0].resolve({error: {message: 'offline'}});
  await old;
  await c.submit(); // Detached form from the first account.
  assert.equal(c.pending.length, 1);
  assert.equal(c.get('postError').textContent, '');
  assert.equal(c.get('postContent').value, '');
  console.log('PASS: board menu lock, draft restoration, pending writes and account isolation');
})().catch(error => { console.error(error); process.exitCode = 1; });
