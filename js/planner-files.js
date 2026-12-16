// Keep the original Blobs and their ordered metadata in one record per account.
(() => {
  'use strict';
  const store = 'accounts';

  function open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('codewiki-planner-files', 1);
      let blocked = false;
      request.onupgradeneeded = () => request.result.createObjectStore(store);
      request.onerror = () => reject(request.error);
      request.onblocked = () => {
        blocked = true;
        reject(new Error('storage-blocked'));
      };
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) return db.close();
        db.onversionchange = () => db.close();
        resolve(db);
      };
    });
  }

  async function transact(key, update) {
    if (typeof key !== 'string' || !key.trim()) throw new TypeError('account-required');
    const db = await open();
    try {
      return await new Promise((resolve, reject) => {
        const tx = update
          ? db.transaction(store, 'readwrite', { durability: 'strict' })
          : db.transaction(store, 'readonly');
        let result, failure;
        // Even a successful put can still be rolled back at commit, e.g. on quota failure.
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(failure || tx.error || new Error('storage-aborted'));
        const records = tx.objectStore(store);
        const request = records.get(key);
        request.onsuccess = () => {
          const current = request.result ?? { revision: null, files: [] };
          if (!update) {
            result = current;
            return;
          }
          try {
            // Compare inside this write transaction so concurrent tabs cannot both win.
            if (current.revision !== update.expectedRevision) {
              throw Object.assign(new Error('conflict'), { code: 'conflict' });
            }
            result = crypto.randomUUID();
            // An empty array still has a revision to prevent stale tabs restoring deleted files.
            records.put({ revision: result, files: update.files }, key);
          } catch (error) {
            failure = error;
            tx.abort();
          }
        };
      });
    } finally {
      db.close();
    }
  }

  async function write(key, expectedRevision, files) {
    if (!Array.isArray(files)) throw new TypeError('files-required');
    const ids = new Set();
    // Snapshot before opening the database. Do not persist preview URLs or reader state.
    const snapshot = Array.from(files, ({ id, name, file }) => {
      if (!id || typeof id !== 'string' || ids.has(id) || typeof name !== 'string' || !(file instanceof Blob)) {
        throw new TypeError('invalid-file');
      }
      ids.add(id);
      return { id, name, file };
    });
    return transact(key, { expectedRevision, files: snapshot });
  }

  window.CodeWikiPlannerFiles = { read: key => transact(key), write };
})();
