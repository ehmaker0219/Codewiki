const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function node() {
  const classes = new Set();
  return {
    events: {}, value: '', textContent: '', disabled: false, focus() {},
    classList: {add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c)},
    addEventListener(type, callback) { this.events[type] = callback; }
  };
}

function setup(role = 'student') {
  const modal = node(), board = node(), nodes = new Map(), pending = [], actions = new Map();
  const post = {id: 7, title: 'test', status: 'open', admin_note: 'existing', author_id: 'student-a', target_doc_id: 'unit-01'};
  const trigger = node();
  const get = id => id === 'boardWriteModal' ? modal : id === 'boardPage' ? board : id === 'openBoardBtn' ? trigger : nodes.get(id);
  board.querySelectorAll = selector => {
    if (selector === '[data-jump-doc]' && board.jumpLink) return [board.jumpLink];
    if (!selector.startsWith('.') || !board.innerHTML.includes(selector.slice(1))) return [];
    const button = node();
    button.getAttribute = () => String(post.id);
    actions.set(selector, button);
    return [button];
  };
  Object.defineProperty(modal, 'innerHTML', {set(html) {
    nodes.clear();
    for (const [, id] of html.matchAll(/\bid="([^"]+)"/g)) nodes.set(id, node());
  }});
  let locked = false, previewing = false, user;
  const window = {
    CodeWikiTelemetry: {isMenuEnabled: key => key !== 'page:board' || !locked},
    CodeWikiAuth: {
      getSessionToken: () => user?.id, getCurrentUser: () => user,
      isAdminPreviewMode: () => previewing,
      getSupabaseClient: () => ({rpc: (name, args) => name === 'cw_list_posts'
        ? Promise.resolve({data: [post]}) : new Promise(resolve => pending.push({resolve, args, name}))})
    }
  };
  vm.runInNewContext(fs.readFileSync('js/board.js', 'utf8'), {
    window, document: {getElementById: get, querySelector: () => null}
  });
  const api = window.CodeWikiBoard;
  const login = id => api.setUser(user = id ? {id, role, status: 'approved'} : null);
  const lock = (value, sync = true) => { locked = value; if (sync) api.syncMenuLock(); };
  const preview = (value, sync = true) => { previewing = value; if (sync) api.setUser(user); };
  login(role === 'admin' ? 'admin' : 'student-a');
  api.openWriteModal('');
  get('postTitle').value = '제목';
  get('postContent').value = '초안';
  const submit = get('boardWriteForm').events.submit;
  return {api, login, lock, preview, pending, get, board, actions, window, hidden: () => modal.classList.contains('hidden'),
    submit: () => submit({preventDefault() {}})};
}

module.exports = {setup};
if (require.main === module) (async () => {
  const nav = setup();
  nav.get('closeWriteModalBtn').events.click();
  const visits = [];
  nav.window.WIKI_DOCS = {'unit-01': {id:'unit-01'}, 'abap-sql-guide': {id:'abap-sql-guide'}};
  nav.window.CodeWikiApp = {
    getCurrentDocView: () => ({id:'abap-sql-guide', modeId:'new', tabId:'join'}),
    documentPath: (doc, tab, mode) => [doc.id, mode, tab].join('/'),
    openDoc: (...args) => visits.push(args)
  };
  const jumpLink = nav.board.jumpLink = node();
  jumpLink.getAttribute = () => 'unit-01';
  await nav.api.openBoardView();
  assert.match(nav.board.innerHTML, /href="#doc\/abap-sql-guide\/new\/join" data-doc="abap-sql-guide\/new\/join"/);
  assert.match(nav.board.innerHTML, /href="#doc\/unit-01" class="doc-ref-pill"/);
  for (const extra of [{ctrlKey:true}, {metaKey:true}, {shiftKey:true}, {altKey:true}, {button:1}, {defaultPrevented:true}]) {
    jumpLink.events.click({...extra, preventDefault(){assert.fail('modified click should use the document link');}});
    nav.get('openBoardBtn').events.click({...extra, preventDefault(){assert.fail('modified click should leave the current board open');}});
  }
  assert.deepEqual(visits, []);
  let intercepted = false;
  jumpLink.events.click({button:0, preventDefault(){intercepted = true;}});
  assert.equal(intercepted, true);
  assert.deepEqual(visits, [['unit-01', undefined]]);
  nav.get('openBoardBtn').events.click({button:0, preventDefault(){}});
  assert.deepEqual(visits[1], ['abap-sql-guide', 'join', 'new']);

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
  const admin = setup('admin');
  admin.get('closeWriteModalBtn').events.click();
  admin.preview(true);
  for (const args of [[''], ['unit-01'], ['', '미작성 문서']]) {
    admin.api.openWriteModal(...args);
    assert.equal(admin.hidden(), true, 'student preview blocks board, document and missing-document entry points');
  }
  admin.preview(false);
  assert.equal(admin.hidden(), true, 'exiting preview does not reopen a dismissed form');

  const editing = setup('admin');
  editing.preview(true);
  assert.equal(editing.hidden(), true);
  editing.lock(true);
  editing.lock(false);
  assert.equal(editing.hidden(), true, 'a remote unlock cannot restore a form during preview');
  editing.preview(false);
  assert.equal(editing.hidden(), false);
  assert.equal(editing.get('postContent').value, '초안');
  editing.preview(true, false); // Preview flag changed immediately before submit.
  const blocked = editing.submit();
  assert.equal(editing.pending.length, 0, 'no RPC may be issued from a previously opened form');
  await blocked;
  assert.equal(editing.hidden(), true);
  editing.preview(false);
  const resumed = editing.submit();
  assert.equal(editing.pending.length, 1);
  assert.equal(editing.pending[0].args.p_content, '초안');
  editing.pending[0].resolve({data:true});
  await resumed;
  console.log('PASS: board menu and preview locks, draft restoration, pending writes and account isolation');
})().catch(error => { console.error(error); process.exitCode = 1; });
