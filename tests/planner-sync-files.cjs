const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const window = {};
const context = vm.createContext({ window, Blob, TextEncoder, atob, btoa });
const checker = fs.readFileSync('js/exam-checklist.js', 'utf8')
  .match(/async function paperType\(file\) \{[\s\S]*?\n  \}/)[0];
vm.runInContext(checker + '\nwindow.CodeWikiExamChecklist = {paperType};', context);
vm.runInContext(fs.readFileSync('js/planner-sync-files.js', 'utf8'), context);
const { manifest, upload, download, limits } = window.CodeWikiPlannerSyncFiles;
const chunkSize = 512 * 1024;
const paper = (type, bytes, name = '참고 자료') => ({
  id: randomUUID(), name, file: new Blob([bytes], { type })
});
const pdf = size => paper('application/pdf', Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(size - 5, 255)]));
const invalid = { code: 'invalid-file' }, quota = { code: 'quota' };
const none = () => assert.fail('unexpected RPC');

(async () => {
  // Include an exact boundary and a final 1-byte chunk. Simulate a browser
  // without native base64 encoding to cover the bounded fallback as well.
  vm.runInContext('Uint8Array.prototype.toBase64 = undefined;', context);
  const files = [
    pdf(2 * chunkSize + 1), pdf(chunkSize),
    paper('image/png', Buffer.from('89504e470d0a1a0a', 'hex'), '다른 확장자.pdf'),
    paper('image/jpeg', Buffer.from('ffd8ff', 'hex')),
    paper('image/webp', 'RIFF1234WEBP'),
    paper('image/gif', 'GIF89a'),
    paper('image/bmp', 'BM'),
    paper('image/avif', '0000ftypavif')
  ];
  files[0].url = 'blob:temporary';
  const chunks = new Map(), calls = [];
  let busy = false;
  async function rpc(name, { p_file, p_index, p_data }) {
    assert.equal(busy, false);
    busy = true;
    const key = p_file + '/' + p_index;
    calls.push(key);
    await Promise.resolve();
    busy = false;
    if (name === 'cw_planner_get_chunk') {
      assert.equal(p_data, undefined);
      return { data: chunks.get(key) };
    }
    assert.equal(name, 'cw_planner_put_chunk');
    chunks.set(key, p_data);
    return { ok: true };
  }
  const remote = await upload(rpc, files, []);
  assert.deepEqual(Object.keys(remote[0]).sort(), ['id', 'name', 'size', 'type']);
  assert.deepEqual(calls.slice(0, 4), [0, 1, 2].map(i => files[0].id + '/' + i).concat(files[1].id + '/0'));
  assert.equal(calls.length, files.length + 2);
  assert.equal(atob(chunks.get(files[0].id + '/0')).length, chunkSize);
  assert.equal(atob(chunks.get(files[0].id + '/2')).length, 1);
  const restored = await download(rpc, remote, []);
  for (const [i, { file, name, id }] of restored.entries()) {
    assert.equal(id, files[i].id);
    assert.equal(name, files[i].name);
    assert.equal(file.type, files[i].file.type);
    assert.equal(Buffer.compare(Buffer.from(await file.arrayBuffer()), Buffer.from(await files[i].file.arrayBuffer())), 0);
  }
  assert.deepEqual(await upload(none, files, remote), remote);
  const picked = await download(none, [remote[4], remote[1]], restored);
  assert.equal(picked.length, 2);
  assert.equal(picked[0].file, restored[4].file);
  assert.equal(picked[1].file, restored[1].file);
  const extra = pdf(8);
  calls.length = 0;
  const changed = await upload(rpc, [extra, files[0]], remote);
  assert.deepEqual(calls, [extra.id + '/0']);
  await download(rpc, changed, restored);
  assert.deepEqual(calls, [extra.id + '/0', extra.id + '/0']);
  // Metadata alone cannot make a damaged cached copy a valid PDF.
  const broken = { ...extra, file: new Blob(['12345678'], { type: 'application/pdf' }) };
  const [repaired] = await download(rpc, [changed[0]], [broken]);
  assert.notEqual(repaired.file, broken.file);
  assert.equal(await repaired.file.text(), await extra.file.text());

  // Validate the whole manifest before requesting even the first file.
  for (const bad of [null, {}, [null], [remote[0], remote[0]], ...[
    { type: 'image/svg+xml' }, { id: 'A' + remote[0].id.slice(1) }, { id: {} },
    { name: '' }, { name: '가'.repeat(342) }, { name: 'a\0b' }, { size: 0 },
    { size: 0.5 }, { size: '1' }
  ].map(fields => [remote[0], { ...remote[1], ...fields }])]) {
    await assert.rejects(download(none, bad, []), invalid);
  }
  assert.throws(() => manifest([null]), invalid);
  assert.throws(() => manifest([{ ...extra, file: {} }]), invalid);
  assert.throws(() => manifest([extra, extra]), invalid);
  assert.throws(() => manifest(Array(limits.maxCount + 1).fill(extra)), quota);
  await assert.rejects(download(none, [{ ...remote[0], size: limits.maxBytes }, remote[1]], []), quota);
  await assert.rejects(upload(none, [extra, paper('image/png', '%PDF-')], []), invalid);
  await assert.rejects(upload(none, [{ ...files[0], name: 'mismatch' }], remote), invalid);
  await assert.rejects(upload(async () => ({ ok: false }), [extra], []), invalid);

  // An interrupted transfer never returns a partial file list or edits a
  // local snapshot. Wrong signatures fail before requesting further chunks.
  let attempts = 0;
  const stale = Object.assign(Error('session'), { code: 'session' });
  await assert.rejects(upload(async () => {
    if (++attempts === 2) throw stale;
    return { ok: true };
  }, files, []), stale);
  assert.equal(attempts, 2);
  const cache = [restored[3]];
  await assert.rejects(download(async (name, args) => {
    if (args.p_index === 1) throw stale;
    return rpc(name, args);
  }, remote, cache), stale);
  assert.equal(cache.length, 1);
  for (const data of [undefined, 23, '!!!!', 'QQ==', btoa('XY'), 'Qk1=']) {
    await assert.rejects(download(async () => ({ data }), [remote[6]], []), invalid);
  }
  calls.length = 0;
  await assert.rejects(download(rpc, [{ ...remote[0], type: 'image/jpeg' }], []), invalid);
  assert.equal(calls.length, 1);
  console.log('PASS: planner attachment round trips, ordered reuse, quotas, signatures, malformed chunks and interrupted transfers');
})().catch(error => { console.error(error); process.exitCode = 1; });
