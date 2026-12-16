const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { randomUUID } = require('node:crypto');

const source = fs.readFileSync('js/planner-resume.js', 'utf8');
const values = new Map(), records = new Map(), warnings = [];
const localStorage = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
  removeItem: key => values.delete(key)
};
const files = {
  async read(owner) {
    return structuredClone(records.get(owner) ?? { revision: null, files: [] });
  },
  async write(owner, expected, entries) {
    if ((records.get(owner)?.revision ?? null) !== expected) {
      throw Object.assign(new Error('conflict'), { code: 'conflict' });
    }
    const revision = randomUUID();
    records.set(owner, { revision, files: structuredClone(entries) });
    return revision;
  }
};

// Each tab has its own in-flight operations but sees the same two storage layers.
function tab() {
  const window = { CodeWikiPlannerFiles: files };
  vm.runInNewContext(source, { window, localStorage });
  return owner => window.CodeWikiPlannerResume.create(owner, () => warnings.push(owner));
}
const tick = () => new Promise(resolve => setImmediate(resolve));
const file = name => ({ id: randomUUID(), name, file: new Blob([name]) });
const names = record => Array.from(record.files, entry => entry.name);
function holdWrite() {
  const write = files.write;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  files.write = async (...args) => {
    files.write = write;
    await gate;
    return write(...args);
  };
  return release;
}

(async () => {
  const login = tab();
  assert.throws(() => login(''), /account-required/);
  const a = login('student:a'), b = login('student:b');
  const old = file('first.pdf'), second = file('second.png');
  const initial = await a.commit([old, second]);
  assert.equal(a.get('revision'), initial.revision);
  const restored = await login('student:a').read();
  assert.equal(await restored.files[0].file.text(), old.name);
  assert.deepEqual(names(await b.read()), []);
  a.put('view:' + old.id, { page: 7 });
  a.put('view:' + second.id, { page: 3 });
  const { write, read } = files;
  files.write = async () => { throw new DOMException('full', 'QuotaExceededError'); };
  const failed = a.commit([], new Set([old.id]));
  const reopening = login('student:a').read();
  await assert.rejects(failed, { name: 'QuotaExceededError' });
  assert.equal((await reopening).revision, initial.revision);
  assert.equal(a.get('revision'), initial.revision);
  assert.equal(a.get('view:' + old.id).page, 7);
  files.write = write;
  files.read = async () => { throw new Error('unavailable'); };
  await assert.rejects(a.read(), /unavailable/);
  files.read = read;
  assert.deepEqual(names(await a.read()), [old.name, second.name]);

  // A stale tab removes the second file as another tab replaces the first.
  const release = holdWrite();
  const stale = a.commit([file('third.pdf')], new Set([second.id]));
  await tick();
  const other = tab()('student:a');
  await other.commit([file('fourth.pdf')], new Set([old.id]));
  release();
  const merged = await stale;
  assert.deepEqual(names(merged), ['fourth.pdf', 'third.pdf']);
  assert.deepEqual(names(await other.read()), names(merged));
  assert.equal(a.get('view:' + old.id), null);
  assert.equal(a.get('view:' + second.id), null);
  assert.equal(other.get('revision'), merged.revision);

  let attempts = 0;
  files.write = async () => {
    if (++attempts > 4) throw new Error('unbounded retries');
    throw Object.assign(new Error('conflict'), { code: 'conflict' });
  };
  await assert.rejects(a.commit([file('pending.pdf')]), { code: 'conflict' });
  assert.ok(attempts > 1);
  assert.equal(a.get('revision'), merged.revision);
  files.write = write;

  // Reopening the same account waits for its save, while another account can read.
  const finish = holdWrite();
  const saving = a.commit([file('last.pdf')]);
  const back = login('student:a');
  const restoring = back.read();
  assert.equal(await Promise.race([restoring, tick()]), undefined);
  assert.deepEqual(names(await Promise.race([b.read(), tick()])), []);
  finish();
  assert.equal((await restoring).revision, (await saving).revision);
  assert.deepEqual(names(await back.read()), ['fourth.pdf', 'third.pdf', 'last.pdf']);

  // A queued deletion cannot overtake the upload or make a returning account
  // believe that all pending writes finished while the first one is still held.
  const releaseUpload = holdWrite();
  const pending = file('temporary.pdf');
  const uploading = a.commit([pending]);
  const removing = back.commit([], new Set([pending.id]));
  const returning = login('student:a').read();
  assert.equal(await Promise.race([returning, tick()]), undefined);
  releaseUpload();
  assert.ok(names(await uploading).includes(pending.name));
  assert.equal((await returning).revision, (await removing).revision);
  assert.deepEqual(names(await back.read()), ['fourth.pdf', 'third.pdf', 'last.pdf']);

  files.write = async () => {
    files.write = write;
    throw new Error('temporary failure');
  };
  const rejected = a.commit([pending]);
  const retry = back.commit([file('retry.pdf')]);
  await assert.rejects(rejected, /temporary failure/);
  assert.deepEqual(names(await retry), ['fourth.pdf', 'third.pdf', 'last.pdf', 'retry.pdf']);

  // UI state, deletion and local storage warnings stay with the correct account.
  assert.notEqual(a.revisionKey, b.revisionKey);
  a.put('cursor', 'screen');
  b.put('cursor', 'report');
  assert.equal(back.get('cursor'), 'screen');
  back.put('cursor', null);
  assert.equal(b.get('cursor'), 'report');
  assert.deepEqual(warnings, []);
  values.set(b.revisionKey, '{');
  assert.equal(b.get('revision'), null);
  assert.deepEqual(warnings, ['student:b']);
  localStorage.setItem = () => { throw new Error('quota'); };
  const saved = await a.commit([]);
  assert.equal((await back.read()).revision, saved.revision);
  assert.deepEqual(warnings, ['student:b', 'student:a']);
  assert.equal(b.get('cursor'), 'report');
  console.log('PASS: planner resume retries, conflict merge, pending saves, account state and warning isolation');
})().catch(error => { console.error(error); process.exitCode = 1; });
