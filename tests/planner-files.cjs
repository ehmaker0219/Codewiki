const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');

// Model serialized transactions across tabs, including a possible failure after put.
const source = fs.readFileSync('js/planner-files.js', 'utf8');
const records = new Map();
let queue = Promise.resolve(), failCommit = false, storeName;
const indexedDB = {
  open() {
    const request = { result: { close() {}, transaction, createObjectStore(name) { storeName = name; } } };
    queueMicrotask(() => {
      if (!storeName) request.onupgradeneeded();
      request.onsuccess();
    });
    return request;
  }
};
function transaction(store, mode) {
  assert.equal(store, storeName);
  let staged, aborted = false;
  const tx = {
    abort() { aborted = true; },
    objectStore() {
      return {
        get(key) {
          const request = {};
          queue = queue.then(() => {
            request.result = structuredClone(records.get(key));
            request.onsuccess();
          }).then(() => {
            if (staged && failCommit) {
              failCommit = false;
              tx.error = new DOMException('full', 'QuotaExceededError');
              tx.abort();
            }
            if (aborted) return tx.onabort();
            if (staged) records.set(...staged);
            tx.oncomplete();
          });
          return request;
        },
        put(value, key) {
          assert.equal(mode, 'readwrite');
          staged = [key, structuredClone(value)];
        }
      };
    }
  };
  return tx;
}
function tab() {
  const window = {};
  vm.runInNewContext(source, { window, indexedDB, crypto, Blob });
  return window.CodeWikiPlannerFiles;
}
const file = (name, data) => ({ id: crypto.randomUUID(), name, file: new Blob([data]) });

(async () => {
  const first = tab(), other = tab();
  const empty = await first.read('a');
  assert.equal(empty.revision, null);
  assert.equal(empty.files.length, 0);
  const pdf = file('과제.pdf', '%PDF-1.7');
  const image = file('그림.png', Uint8Array.of(0, 255, 123));
  await assert.rejects(first.read(''), /account-required/);
  await assert.rejects(first.write('a', null, [pdf, pdf]), /invalid-file/);
  await assert.rejects(first.write('a', null, [{ ...pdf, file: null }]), /invalid-file/);
  const upload = [{ ...pdf, url: 'blob:transient' }, image];
  const saving = first.write('a', null, upload);
  upload[0].name = 'changed';
  upload.pop();
  const revision = await saving;
  const restored = await other.read('a');
  assert.equal(restored.revision, revision);
  assert.deepEqual(Array.from(restored.files, f => [f.id, f.name]), [[pdf.id, pdf.name], [image.id, image.name]]);
  assert.ok(!('url' in restored.files[0]));
  assert.equal(await restored.files[0].file.text(), '%PDF-1.7');
  assert.deepEqual([...new Uint8Array(await restored.files[1].file.arrayBuffer())], [0, 255, 123]);
  assert.equal((await other.read('b')).files.length, 0);
  const separate = await other.write('b', null, [image]);

  const results = await Promise.allSettled([first.write('a', revision, [pdf]), other.write('a', revision, [image])]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(results.find(r => r.status === 'rejected').reason.code, 'conflict');
  const current = await first.read('a');
  assert.equal(current.revision, results.find(r => r.status === 'fulfilled').value);
  assert.notEqual(current.revision, revision);
  assert.equal(current.files[0].id, results[0].status === 'fulfilled' ? pdf.id : image.id);

  failCommit = true;
  await assert.rejects(first.write('a', current.revision, []), { name: 'QuotaExceededError' });
  const unchanged = await other.read('a');
  assert.equal(unchanged.revision, current.revision);
  assert.equal(unchanged.files[0].id, current.files[0].id);
  const cleared = await other.write('a', current.revision, []);
  assert.equal(typeof cleared, 'string');
  assert.notEqual(cleared, current.revision);
  await assert.rejects(first.write('a', null, [pdf]), { code: 'conflict' });
  await assert.rejects(first.write('a', current.revision, [pdf]), { code: 'conflict' });
  const after = await first.read('a');
  assert.equal(after.revision, cleared);
  assert.equal(after.files.length, 0);
  assert.equal((await first.read('b')).revision, separate);
  console.log('PASS: account-scoped planner files, original bytes, competing tabs, quota rollback and deletion');
})().catch(error => { console.error(error); process.exitCode = 1; });
