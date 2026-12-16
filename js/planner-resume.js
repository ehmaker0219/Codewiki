// Keep frequent cursor updates separate from the checklist and the original Blobs.
(() => {
  'use strict';
  const inFlight = new Map();
  function create(owner, warn, changed) {
    if (!owner) throw new Error('account-required');
    const prefix = 'cw.planner.v1:' + encodeURIComponent(owner) + ':';
    const files = window.CodeWikiPlannerFiles;
    function get(name, strict = false) {
      try { return JSON.parse(localStorage.getItem(prefix + name)); }
      catch (error) { warn(); if (strict) throw error; return null; }
    }
    function put(name, value, importing = false) {
      try {
        const raw = value === null ? null : JSON.stringify(value);
        if (localStorage.getItem(prefix + name) === raw) return;
        if (raw === null) localStorage.removeItem(prefix + name);
        else localStorage.setItem(prefix + name, raw);
        if (!importing) changed?.(name);
      } catch (error) { warn(); if (importing) throw error; }
    }
    async function read() {
      // The account can sign back in while the last transaction is committing.
      await inFlight.get(owner)?.catch(() => {});
      return files.read(owner);
    }
    async function update(added, removed) {
      // Reapply just this action to the newest file list. A stale tab must
      // neither drop another tab's additions nor resurrect deleted files.
      for (let attempt = 0; ; attempt++) {
        const snapshot = await files.read(owner);
        const kept = snapshot.files.filter(file => !removed.has(file.id));
        const next = [...kept, ...added];
        try {
          const revision = await files.write(owner, snapshot.revision, next);
          for (const id of removed) put('view:' + id, null);
          put('revision', revision);
          return { revision, files: next };
        } catch (error) {
          if (error?.code !== 'conflict' || attempt >= 3) throw error;
        }
      }
    }
    function commit(added, removed = new Set()) {
      // Preserve request order across a quick sign-out and return. The latest
      // promise must include every earlier save, even after a rejected write.
      const previous = inFlight.get(owner);
      const run = () => update(added, removed);
      const change = previous ? previous.then(run, run) : run();
      inFlight.set(owner, change);
      const done = () => { if (inFlight.get(owner) === change) inFlight.delete(owner); };
      change.then(done, done);
      return change;
    }
    return { get, put, read, commit, revisionKey: prefix + 'revision' };
  }
  window.CodeWikiPlannerResume = { create };
})();
