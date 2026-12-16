const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));

async function testNoticePreview() {
  const rpcCalls = [];
  const drafts = [];
  const messages = [];
  let notifications = 0;
  let storageCalls = 0;
  let session = { id: 'admin-preview-test', token: 'test-session' };
  let formPresent = true;
  let dialogVersion = 0;
  const table = { innerHTML: '' };
  const form = {
    id: 'adminPublishNoticeForm', valid: true,
    _fields: {
      title: '  <img src=x onerror="bad()"> 시험 공지  ',
      body: '  첫 줄\n둘째 줄\n\n<script>bad()</script>  ',
      badge: '  학습 <안내>  ', cheer: '  <b>화이팅</b>  ', target_class: '  6반  '
    },
    reportValidity() { return this.valid; }
  };
  const closeButtons = Array.from({ length: 3 }, () => ({
    events: {}, addEventListener(type, fn) { this.events[type] = fn; }, focus() {}
  }));
  const dialog = {
    open: false, innerHTML: '',
    showModal() { this.open = true; },
    querySelectorAll(selector) { return selector === '[data-notice-preview-close]' ? closeButtons : []; },
    querySelector() { return closeButtons[0]; }
  };
  const window = {
    WIKI_DOCS: {},
    CodeWikiLearning: { escape: value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) },
    CodeWikiTelemetry: { spotlightPages: () => [['page:planner', '코드플래너']], notifyRuntimeUpdate() { notifications++; } }
  };
  const ctx = {
    window,
    FormData: class { constructor(value) { this.fields = value._fields; } get(key) { return this.fields[key]; } },
    localStorage: { getItem() { storageCalls++; return null; }, setItem() { storageCalls++; } },
    document: { createElement() { return { innerHTML: '', firstElementChild: null }; } },
    setTimeout, clearTimeout
  };
  vm.runInNewContext(read('js/notice.js'), ctx);
  assert.equal(typeof window.CodeWikiNotice.renderCard, 'function');
  const renderCard = window.CodeWikiNotice.renderCard;
  window.CodeWikiNotice.renderCard = (draft, options) => {
    drafts.push({ draft: JSON.parse(JSON.stringify(draft)), options: JSON.parse(JSON.stringify(options)) });
    return renderCard(draft, options);
  };
  vm.runInNewContext(read('js/spotlight.js'), ctx);
  vm.runInNewContext(read('js/admin-insights.js'), ctx);
  const controller = window.CodeWikiAdminInsights.create({
    host: { querySelector: selector => selector === '#membersTable' ? table : selector === '#adminPublishNoticeForm' && formPresent ? form : null },
    getSession: () => session,
    getStudents: () => [{ id: 'student-test', status: 'approved', class_name: '6반' }],
    isActive: () => true,
    getCurrentTab: () => 'notices',
    callRpc: async (name, args) => {
      rpcCalls.push({ name, args: JSON.parse(JSON.stringify(args || {})) });
      if (name === 'cw_admin_controls_state') return { settings: {}, notices: [], direct_messages: [] };
      return { ok: true };
    },
    getDialog(labelledBy, wide) {
      assert.equal(labelledBy, 'adminNoticePreviewTitle');
      assert.equal(wide, true);
      return { dlg: dialog, version: ++dialogVersion };
    },
    getDialogVersion: () => dialogVersion,
    setDialogBusy() {},
    closeDialog() { dialog.open = false; dialog.innerHTML = ''; },
    onMessage: message => messages.push(message),
    onPresenceRefresh() {}
  });
  controller.ensureLoaded('notices');
  await flush();
  assert.ok(table.innerHTML.includes('<h3>전체공지 발송</h3>'));
  assert.match(table.innerHTML, /value="page:planner"/);
  assert.ok(!table.innerHTML.includes('배포 없는'));
  assert.match(table.innerHTML, /<button[^>]*type="button"[^>]*data-notice-preview[^>]*>[^<]*미리보기<\/button>/, 'preview button cannot submit the form');
  rpcCalls.length = 0;
  const clickPreview = () => controller.handleClick({ target: { closest: selector => selector === '[data-notice-preview]' ? {} : null } });
  const originalFields = structuredClone(form._fields);

  await clickPreview();
  assert.equal(dialog.open, true);
  assert.match(dialog.innerHTML, /전체공지 미리보기/);
  assert.match(dialog.innerHTML, /6반/);
  assert.match(dialog.innerHTML, /아직 발송되지 않은 미리보기/);
  assert.ok(dialog.innerHTML.includes('&lt;img src=x onerror=&quot;bad()&quot;&gt; 시험 공지'));
  assert.ok(dialog.innerHTML.includes('첫 줄<br>둘째 줄'));
  assert.ok(dialog.innerHTML.includes('&lt;script&gt;bad()&lt;/script&gt;'));
  assert.ok(dialog.innerHTML.includes('학습 &lt;안내&gt;'));
  assert.ok(dialog.innerHTML.includes('&lt;b&gt;화이팅&lt;/b&gt;'));
  assert.ok(!/<(?:script|img)\b/.test(dialog.innerHTML), 'draft content is text, never executable HTML');
  assert.equal((dialog.innerHTML.match(/class="site-notice-item"/g) || []).length, 2, 'blank lines split the same student-visible items');
  assert.deepEqual(drafts[0].options, { preview: true });
  assert.deepEqual(form._fields, originalFields, 'preview does not replace or reset the draft');
  assert.equal(rpcCalls.length, 0, 'preview performs no publication/read-ack RPC or load');
  assert.equal(notifications, 0, 'preview never wakes student browsers');
  assert.equal(storageCalls, 0, 'preview never marks a real notice as seen');
  closeButtons[0].events.click();
  assert.equal(dialog.open, false);
  assert.deepEqual(form._fields, originalFields, 'closing returns to the intact draft');

  form.valid = false;
  await clickPreview();
  assert.equal(dialog.open, false, 'native form validation blocks an invalid preview');
  assert.equal(drafts.length, 1);
  form.valid = true;
  form._fields.body = '   ';
  await clickPreview();
  assert.equal(dialog.open, false, 'whitespace-only body is not a valid notice');
  assert.ok(messages.length > 0);
  form._fields = structuredClone(originalFields);
  session = null;
  await clickPreview();
  assert.equal(dialog.open, false, 'logged-out administrators cannot open a draft preview');
  session = { id: 'admin-preview-test', token: 'test-session' };
  formPresent = false;
  await clickPreview();
  assert.equal(dialog.open, false, 'stale preview events without the form do nothing');
  formPresent = true;
  assert.equal(rpcCalls.length, 0, 'invalid previews also perform no writes');

  form._fields.badge = '';
  form._fields.target_class = '';
  await clickPreview();
  const finalDraft = drafts.at(-1).draft;
  assert.equal(finalDraft.badge, '실시간 공지');
  assert.equal(finalDraft.target_class, null);
  assert.match(dialog.innerHTML, /전체 반/);
  closeButtons[1].events.click();
  await controller.handleSubmit({ target: form, preventDefault() {} });
  const writes = rpcCalls.filter(call => call.name === 'cw_admin_publish_notice');
  assert.equal(writes.length, 1, 'only the explicit submit publishes one notice');
  assert.deepEqual(writes[0].args, {
    p_title: finalDraft.title, p_body: finalDraft.body, p_badge: finalDraft.badge,
    p_cheer: finalDraft.cheer, p_target_class: finalDraft.target_class
  }, 'the submitted values exactly match the preview');
  assert.equal(notifications, 1, 'student notification is sent only after successful publication');
  assert.equal(storageCalls, 0);
}

testNoticePreview().then(() => console.log('PASS: admin notice preview uses the live renderer, preserves drafts, escapes content and never publishes or acknowledges notices')).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
