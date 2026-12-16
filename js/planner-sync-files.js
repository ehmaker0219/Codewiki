// The sync session owns authentication and publishes metadata only after every
// chunk is saved. This adapter never mutates the caller's IndexedDB snapshot.
(() => {
  'use strict';
  const limits = Object.freeze({ maxBytes: 50 * 1024 * 1024, maxCount: 128 });
  const chunkSize = 512 * 1024;
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
  const types = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp',
    'image/gif', 'image/bmp', 'image/avif']);
  const utf8 = new TextEncoder();

  function fail(code = 'invalid-file') {
    throw Object.assign(new Error(code), { code });
  }

  function validate(files, local = false) {
    if (!Array.isArray(files)) fail();
    if (files.length > limits.maxCount) fail('quota');
    const ids = new Set();
    let bytes = 0;
    return Array.from(files, entry => {
      const { id, name, file } = entry || {};
      if (local && !(file instanceof Blob)) fail();
      // The picker normalizes Blob.type from the signature before storing it.
      const { type, size } = local ? file : entry || {};
      if (typeof id !== 'string' || !uuid.test(id) || ids.has(id) ||
          typeof name !== 'string' || !name || name.includes('\0') || name.length > 1024 ||
          utf8.encode(name).length > 1024 || !types.has(type) ||
          !Number.isSafeInteger(size) || size < 1) fail();
      ids.add(id);
      bytes += size;
      if (bytes > limits.maxBytes) fail('quota');
      return { id, name, type, size };
    });
  }

  function manifest(files) {
    return validate(files, true);
  }

  async function encode(blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (bytes.toBase64) return bytes.toBase64();
    let binary = '';
    for (let i = 0; i < bytes.length; i += 16384) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
    }
    return btoa(binary);
  }

  function decode(data, size) {
    if (typeof data !== 'string' || data.length !== 4 * Math.ceil(size / 3)) fail();
    let binary;
    try { binary = atob(data); } catch { fail(); }
    if (binary.length !== size || btoa(binary) !== data) fail();
    const bytes = new Uint8Array(size);
    for (let i = 0; i < size; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes]);
  }

  async function upload(rpc, localFiles, remoteManifest) {
    const next = manifest(localFiles);
    const known = new Map(validate(remoteManifest).map(entry => [entry.id, entry]));
    const missing = [];
    for (const [i, entry] of next.entries()) {
      const { id, name, type, size } = entry;
      const saved = known.get(id);
      if (!saved) missing.push({ id, type, file: localFiles[i].file });
      else if (name !== saved.name || size !== saved.size || type !== saved.type) fail();
    }
    for (const { file, type } of missing) {
      if (await window.CodeWikiExamChecklist.paperType(file) !== type) fail();
    }
    // Serialize requests so a session change or an error stops further chunks.
    for (const { id, file } of missing) {
      for (let start = 0; start < file.size; start += chunkSize) {
        const data = await encode(file.slice(start, start + chunkSize));
        const result = await rpc('cw_planner_put_chunk', {
          p_file: id, p_index: start / chunkSize, p_data: data
        });
        if (result?.ok !== true) fail();
      }
    }
    return next;
  }

  async function download(rpc, remoteManifest, localFiles) {
    const entries = validate(remoteManifest);
    const known = new Map(localFiles.map(({ id, name, file }) => [id, { name, file }]));
    const next = [];
    for (const { id, name, type, size } of entries) {
      const cached = known.get(id);
      if (cached?.name === name && cached.file instanceof Blob &&
          cached.file.size === size && cached.file.type === type &&
          await window.CodeWikiExamChecklist.paperType(cached.file) === type) {
        next.push({ id, name, file: cached.file });
        continue;
      }
      const parts = [];
      for (let start = 0; start < size; start += chunkSize) {
        const result = await rpc('cw_planner_get_chunk', { p_file: id, p_index: start / chunkSize });
        const part = decode(result?.data, Math.min(chunkSize, size - start));
        if (!start && await window.CodeWikiExamChecklist.paperType(part) !== type) fail();
        parts.push(part);
      }
      next.push({ id, name, file: new Blob(parts, { type }) });
    }
    return next;
  }

  window.CodeWikiPlannerSyncFiles = { limits, manifest, upload, download };
})();
