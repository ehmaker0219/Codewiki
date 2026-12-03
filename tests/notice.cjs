const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeNode(id = '') {
  const classes = new Set(id === 'siteNoticeModal' ? ['admin-modal-backdrop', 'hidden'] : []);
  const listeners = new Map();
  let focused = false;
  const node = {
    id,
    innerHTML: '',
    onclick: null,
    classList: {
      add: (...names) => names.forEach(n => classes.add(n)),
      remove: (...names) => names.forEach(n => classes.delete(n)),
      contains: name => classes.has(name)
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    click() {
      for (const fn of listeners.get('click') || []) fn({ target: node, preventDefault() {} });
      if (typeof node.onclick === 'function') node.onclick({ target: node });
    },
    focus() { focused = true; },
    isFocused: () => focused
  };
  return node;
}

function createHarness(storageImpl) {
  const modal = makeNode('siteNoticeModal');
  let closeBtn = null;
  let confirmBtn = null;
  const docListeners = new Map();
  const prevFocus = makeNode('prevFocus');
  const document = {
    activeElement: prevFocus,
    getElementById(id) {
      if (id === 'siteNoticeModal') return modal;
      if (id === 'siteNoticeCloseBtn') return closeBtn;
      if (id === 'siteNoticeConfirmBtn') return confirmBtn;
      return null;
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
    dispatchKey(key) {
      let prevented = false;
      for (const fn of [...(docListeners.get('keydown') || [])]) {
        fn({ key, preventDefault() { prevented = true; } });
      }
      return prevented;
    },
    keydownCount: () => (docListeners.get('keydown')?.size || 0)
  };
  Object.defineProperty(modal, 'innerHTML', {
    get() { return this._html || ''; },
    set(val) {
      this._html = String(val);
      closeBtn = this._html.includes('siteNoticeCloseBtn') ? makeNode('siteNoticeCloseBtn') : null;
      confirmBtn = this._html.includes('siteNoticeConfirmBtn') ? makeNode('siteNoticeConfirmBtn') : null;
    }
  });
  const store = new Map();
  const localStorage = storageImpl || {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); }
  };
  let currentUser = null;
  const window = { document, localStorage, CodeWikiAuth: { getCurrentUser: () => currentUser } };
  const ctx = vm.createContext({ window, document, localStorage });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'notice.js'), 'utf8'), ctx, { filename: 'js/notice.js' });
  return {
    notice: ctx.window.CodeWikiNotice,
    modal,
    document,
    prevFocus,
    store,
    setUser(user) { currentUser = user; ctx.window.CodeWikiNotice.setUser(user); },
    getConfirmBtn: () => confirmBtn,
    getCloseBtn: () => closeBtn
  };
}

const studentA = { id: 'stu-1', role: 'student', status: 'approved' };
const studentB = { id: 'stu-2', role: 'student', status: 'approved' };
const liveNotice = { id: 'live-1', title: '새 공지', body: '첫 번째 안내\n\n두 번째 안내' };

// 1. The retired announcement never appears, including accounts that never read it.
{
  const h = createHarness();
  const admin = { id: 'adm-1', role: 'admin', status: 'approved' };
  const pending = { id: 'stu-3', role: 'student', status: 'pending' };
  h.store.set('codewiki_notice_seen_v1:2026-11-26-basic-session-review:stu-2', '1');
  for (const user of [studentA, studentB, admin, pending, null]) {
    h.setUser(user);
  }
  assert.equal(h.modal.classList.contains('hidden'), true);
  assert.equal(h.modal.innerHTML, '');
  assert.equal(h.document.keydownCount(), 0);
  assert.equal(h.store.size, 1, 'no replacement seen flag is written');
}

// 2. Live announcements retain per-account persistence and do not duplicate listeners.
{
  const h = createHarness();
  for (const user of [null, { id: 'admin', role: 'admin', status: 'approved' }, { id: 'pending', role: 'student', status: 'pending' }]) {
    h.setUser(user);
    assert.equal(h.notice.showLiveNotice(liveNotice), false);
  }
  h.setUser(studentA);
  assert.equal(h.notice.showLiveNotice(liveNotice), true);
  assert.equal(h.modal.classList.contains('hidden'), false);
  assert.ok(h.modal.innerHTML.includes(liveNotice.title));
  assert.ok(h.modal.innerHTML.includes('첫 번째 안내'));
  assert.equal(h.document.keydownCount(), 1, 'single Escape listener attached');
  assert.equal(h.getConfirmBtn().isFocused(), true, 'confirm button receives focus');
  assert.equal(h.modal.classList.contains('hidden'), false);
  assert.equal(h.notice.showLiveNotice(liveNotice), true);
  assert.equal(h.notice.showLiveNotice({ ...liveNotice, id: 'other' }), false, 'another notice waits until the open notice closes');
  assert.equal(h.document.keydownCount(), 1);
  h.getConfirmBtn().click();
  assert.equal(h.modal.classList.contains('hidden'), true);
  assert.equal(h.document.keydownCount(), 0, 'Escape listener cleaned up on close');
  assert.equal(h.prevFocus.isFocused(), true, 'previous focus restored');
  assert.equal(h.notice.showLiveNotice(liveNotice), false);
  assert.equal(h.store.get('codewiki_notice_seen_v1:live:live-1:stu-1'), '1');
  h.setUser(studentB);
  assert.equal(h.notice.showLiveNotice(liveNotice), true, 'different student sees live notice once');
  assert.equal(h.document.dispatchKey('Escape'), true, 'Escape dismisses notice');
  assert.equal(h.modal.classList.contains('hidden'), true);
  assert.equal(h.notice.showLiveNotice(liveNotice), false, 'Escape marks live notice seen');
}

// 3. Logout closes an open live notice without acknowledging it.
{
  const h = createHarness();
  h.setUser(studentA);
  assert.equal(h.notice.showLiveNotice(liveNotice), true);
  h.setUser(null);
  assert.equal(h.modal.classList.contains('hidden'), true);
  assert.equal(h.document.keydownCount(), 0);
  h.setUser(studentA);
  assert.equal(h.notice.showLiveNotice(liveNotice), true, 're-login can show the unacknowledged live notice');
  h.modal.onclick({ target: h.modal });
  assert.equal(h.modal.classList.contains('hidden'), true);
  assert.equal(h.notice.showLiveNotice(liveNotice), false, 'backdrop dismiss marks live notice seen');
}

// 4. Throwing storage degrades safely to in-memory once-per-session suppression.
{
  const brokenStorage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); }
  };
  const h = createHarness(brokenStorage);
  h.setUser(studentA);
  assert.equal(h.notice.showLiveNotice(liveNotice), true);
  h.getCloseBtn().click();
  assert.equal(h.notice.showLiveNotice(liveNotice), false);
}

// 5. Live content is escaped rather than trusted as HTML.
{
  const h = createHarness();
  h.setUser(studentA);
  assert.equal(h.notice.showLiveNotice({ id: 'unsafe', title: '<img src=x>', body: '<script>x</script>', badge: '<b>', cheer: '<i>' }), true);
  assert.ok(h.modal.innerHTML.includes('&lt;script&gt;x&lt;/script&gt;'));
  assert.ok(!h.modal.innerHTML.includes('<img src=x>'));
  assert.ok(h.modal.innerHTML.includes('&lt;b&gt;'));
  assert.ok(h.modal.innerHTML.includes('&lt;i&gt;'));
}

// 6. Previews share the exact live rendering without touching session, DOM or read state.
{
  const isolated = { window: {} };
  for (const name of ['document', 'localStorage', 'fetch']) {
    Object.defineProperty(isolated, name, { get() { throw new Error(`preview accessed ${name}`); } });
  }
  Object.defineProperty(isolated.window, 'CodeWikiAuth', { get() { throw new Error('preview accessed session'); } });
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'notice.js'), 'utf8'), isolated);
  const notice = {
    id: 'draft', title: '<img src=x onerror=alert(1)>', badge: '<b>공지</b>',
    body: '첫 항목\n다음 줄\n\n<script>unsafe()</script>', cheer: '<em>응원</em>'
  };
  const preview = isolated.window.CodeWikiNotice.renderCard(notice, { preview: true });
  assert.ok(preview.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(preview.includes('&lt;b&gt;공지&lt;/b&gt;'));
  assert.ok(preview.includes('&lt;script&gt;unsafe()&lt;/script&gt;'));
  assert.ok(preview.includes('&lt;em&gt;응원&lt;/em&gt;'));
  assert.ok(!preview.includes('<script>') && !preview.includes('<img src=x'));
  assert.equal((preview.match(/class="site-notice-item"/g) || []).length, 2, 'blank lines create separate notice items');
  assert.ok(preview.includes('첫 항목<br>다음 줄'), 'single line breaks remain inside one item');
  assert.equal((preview.match(/data-notice-preview-close/g) || []).length, 2);
  assert.ok(preview.includes('id="noticePreviewTitle"'));
  assert.ok(!preview.includes('id="siteNotice') && !preview.includes('role="dialog"') && !preview.includes('aria-modal'), 'preview uses separate IDs and does not nest dialogs');

  const h = createHarness();
  const admin = { id: 'admin-preview', role: 'admin', status: 'approved' };
  let ackCount = 0;
  h.setUser(admin);
  h.notice.renderCard(notice, { preview: true });
  assert.equal(h.notice.showLiveNotice(notice, () => { ackCount++; }), false, 'rendering a preview does not bypass live student role gating');
  assert.equal(h.modal.innerHTML, '', 'preview rendering does not open the live notice');
  assert.equal(h.document.keydownCount(), 0);
  assert.equal(h.store.size, 0);
  h.setUser(studentA);
  assert.equal(h.notice.showLiveNotice(notice, () => { ackCount++; }), true, 'preview does not mark a notice as read');
  const liveMarkup = h.modal.innerHTML;
  assert.equal(liveMarkup, h.notice.renderCard(notice), 'live notice uses the shared renderer');
  h.notice.renderCard({ ...notice, title: '다른 초안' }, { preview: true });
  assert.equal(h.modal.innerHTML, liveMarkup, 'preview does not replace an open live notice');
  assert.equal(h.document.keydownCount(), 1, 'preview does not add or remove live keyboard handlers');
  assert.equal(ackCount, 0, 'preview never acknowledges a live notice');
  assert.equal(h.store.size, 0, 'preview never persists seen state');
  h.notice.close();
}

// 7. Static wiring checks across index.html and auth.js.
const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
assert.ok(indexHtml.includes('id="siteNoticeModal"'), 'index.html mounts notice modal');
assert.ok(indexHtml.indexOf('js/notice.js') > 0 && indexHtml.indexOf('js/notice.js') < indexHtml.indexOf('js/auth.js'),
  'notice.js loads before auth.js');
const authJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'auth.js'), 'utf8');
assert.ok(authJs.includes('CodeWikiNotice?.setUser?.(user)'), 'auth.js propagates logout/user changes to notice');
assert.doesNotMatch(authJs, /CodeWikiNotice?.maybeShow/, 'retired login hook is removed');

// 8. Failed acknowledgements allow retry; successful ones persist as seen.
(async () => {
  const h = createHarness();
  h.setUser(studentA);
  const acked = [];
  assert.equal(h.notice.showLiveNotice(liveNotice, id => { acked.push(id); return false; }), true);
  h.getConfirmBtn().click();
  await Promise.resolve();
  assert.deepEqual(acked, [liveNotice.id]);
  assert.equal(h.store.size, 0, 'failed acknowledgement must not persist seen state');
  assert.equal(h.notice.showLiveNotice(liveNotice, () => true), true, 'failed acknowledgement can retry');
  h.getConfirmBtn().click();
  await Promise.resolve();
  assert.equal(h.notice.showLiveNotice(liveNotice), false, 'successful acknowledgement suppresses repeats');
  assert.equal(h.store.get('codewiki_notice_seen_v1:live:live-1:stu-1'), '1');
  console.log('PASS: retired Basic Session notice stays hidden; live announcements retain acknowledgement, persistence, role gating, escaping and cleanup');
})().catch(error => { console.error(error); process.exitCode = 1; });
