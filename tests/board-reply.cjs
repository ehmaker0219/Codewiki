const assert = require('node:assert/strict');
const {setup} = require('./board-menu-lock.cjs');

async function board(role = 'admin') {
  const b = setup(role);
  b.get('closeWriteModalBtn').events.click();
  await b.api.openBoardView();
  return b;
}

async function reply() {
  const b = await board();
  await b.actions.get('.reply-note-btn').events.click();
  assert.equal(b.get('replyNote').value, 'existing');
  b.get('replyNote').value = 'new reply';
  const submit = b.get('replyForm').events.submit;
  b.save = () => submit({preventDefault() {}});
  return b;
}

(async () => {
  const a = await reply();
  a.api.closeIfActive();
  a.preview(true, false); // Preview flag changes just before the normal UI update.
  await a.save();
  assert.equal(a.hidden(), true);
  assert.equal(a.get('saveReplyBtn').disabled, true);
  a.preview(true);
  a.lock(true);
  a.lock(false);
  await a.save();
  assert.equal(a.pending.length, 0);
  assert.equal(a.hidden(), true);
  a.preview(false);
  assert.equal(a.hidden(), false);
  assert.equal(a.get('replyNote').value, 'new reply');
  a.get('closeReplyBtn').events.click();
  a.preview(true);
  a.preview(false);
  assert.equal(a.hidden(), true);

  for (const success of [true, false]) {
    const b = await reply();
    const saving = b.save();
    b.preview(true);
    b.preview(false);
    assert.equal(b.hidden(), true, 'wait for in-flight save before restoring a draft');
    await b.save();
    assert.equal(b.pending.length, 1);
    const request = b.pending[0];
    assert.equal(request.name, 'cw_update_post');
    assert.equal(request.args.p_admin_note, 'new reply');
    assert.equal(request.args.p_status, 'open');
    request.resolve(success ? {data: true} : {error: {message: '권한 오류'}});
    await saving;
    assert.equal(b.hidden(), success);
    if (!success) {
      assert.equal(b.get('replyNote').value, 'new reply');
      assert.match(b.get('replyError').textContent, /권한 오류/);
      assert.equal(b.get('saveReplyBtn').disabled, false);
    }
  }

  const c = await reply();
  c.lock(true);
  assert.equal(c.hidden(), true);
  c.login('other-admin');
  c.lock(false);
  await c.save();
  assert.equal(c.pending.length, 0, 'detached form cannot submit for another admin');
  assert.equal(c.get('replyForm'), undefined);

  const changed = await reply();
  changed.window.CodeWikiAuth.getSessionToken = () => 'session-in-another-tab';
  await changed.save();
  assert.equal(changed.pending.length, 0, 'do not use a token replaced before the storage event');
  assert.equal(changed.hidden(), true);

  const d = await board();
  d.preview(true);
  assert.doesNotMatch(d.board.innerHTML, /reply-note-btn|toggle-status-btn|delete-post-btn|copy-prompt-btn/);
  for (const button of d.actions.values()) await button.events.click();
  assert.equal(d.pending.length, 0, 'old action buttons are read-only in preview');
  assert.equal(d.get('replyForm'), undefined);
  d.preview(false);
  d.window.confirm = () => { d.preview(true); return true; };
  await d.actions.get('.delete-post-btn').events.click();
  assert.equal(d.pending.length, 0, 'permission is checked again after confirmation');

  const author = await board('student');
  const deleting = author.actions.get('.delete-post-btn').events.click();
  assert.equal(author.pending[0].name, 'cw_delete_post');
  author.pending[0].resolve({data: true});
  await deleting;
  console.log('PASS: reply drafts, preview and menu locks, save success/failure, account isolation and post action permissions');
})().catch(error => { console.error(error); process.exitCode = 1; });
