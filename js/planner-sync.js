// The browser remains the working copy. A server revision is published only
// after the original files are complete, never from a partial download.
(() => {
  'use strict';
  const files = window.CodeWikiPlannerSyncFiles;
  const empty = () => ({lists:null, screen:null, selected:null, views:{}, files:[]});
  // jsonb does not preserve key order. Keep fingerprints instead of a second
  // full copy of the learner's work in localStorage.
  const canonical = value => JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
  const same = (a, b) => canonical(a) === canonical(b);
  async function fingerprint(value) {
    if (value == null) return null;
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(value)));
    return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
  }
  async function checkpoint(state, revision) {
    const {lists, screen, views, selected} = state;
    return {
      revision, selected, files: state.files,
      lists: await fingerprint(lists),
      rows: await Promise.all((lists?.lists || []).map(fingerprint)),
      screen: await fingerprint(screen),
      views: Object.fromEntries(await Promise.all(Object.entries(views).map(async ([id, view]) =>
        [id, await fingerprint(view)])))
    };
  }
  function merge(local, here, remote, there, base) {
    // A returning device may have both offline work and a newer server copy.
    // Keep distinct local lists as named recovery copies instead of guessing
    // whether two positional checkbox indices still refer to the same task.
    const result = {...remote, views:{}};
    let recovered = false;
    if (local.lists && (!remote.lists || there.lists === base.lists)) {
      result.lists = local.lists;
    } else if (local.lists && here.lists !== base.lists && here.lists !== there.lists) {
      const keep = local.lists.lists.filter((list, i) =>
        !base.rows.includes(here.rows[i]) && !there.rows.includes(here.rows[i]));
      if (keep.length) {
        recovered = true;
        const copies = keep.map(list => ({...list, title: '복구본 · ' + list.title}));
        result.lists = {...remote.lists, lists: [...remote.lists.lists, ...copies]};
      }
    }
    if (local.screen && here.screen !== base.screen && (!remote.screen || there.screen === base.screen)
        && (!local.lists || same(local.lists, result.lists))) result.screen = local.screen;

    // File IDs are immutable. Absence means deletion only for previously
    // synchronized IDs. Local additions survive a remote delete and vice versa.
    const synced = new Set(base.files.map(f => f.id));
    const present = new Set(local.files.map(f => f.id));
    result.files = remote.files.filter(f => !synced.has(f.id) || present.has(f.id));
    for (const file of local.files) {
      if (!synced.has(file.id) && !result.files.some(f => f.id === file.id)) result.files.push(file);
    }
    for (const {id} of result.files) {
      const view = here.views[id] !== base.views[id] ? local.views[id] : remote.views[id];
      if (view) result.views[id] = view;
    }
    if (local.selected && local.selected !== base.selected) result.selected = local.selected;
    if (!result.files.some(f => f.id === result.selected)) result.selected = null;
    return {result, recovered};
  }

  function create({owner, session, client, getToken, status, validate, changed, canImport}) {
    const token = getToken?.();
    if (!client?.rpc || !token || !session || !files) return null;
    let stopped = false, running, timer, pending = false, retry = 0, pull = true;
    const current = () => !stopped && getToken() === token;
    const guard = () => { if (!current()) throw Error('session-changed'); };
    const conflict = () => { throw Object.assign(Error('changed'), {code:'conflict'}); };
    async function rpc(name, args) {
      guard();
      const req = client.rpc(name, {...args, p_token:token});
      const response = await (req.abortSignal && AbortSignal.timeout
        ? req.abortSignal(AbortSignal.timeout(name.endsWith('_read') ? 9000 : 25000)) : req);
      guard();
      if (response?.error || !response?.data) throw response?.error || Error('sync-response');
      return response.data;
    }
    function localState(snapshot) {
      const read = name => session.get(name, true);
      const state = {lists:JSON.parse(localStorage.getItem(owner)), screen:read('screen'),
        selected:read('selected'), views:{}, files:[]};
      for (const {id, name, file} of snapshot.files) {
        state.files.push({id, name, type:file.type, size:file.size});
        const view = read('view:' + id);
        if (view) state.views[id] = view;
      }
      if (!state.files.some(f => f.id === state.selected)) state.selected = null;
      return state;
    }
    function mark(value) {
      guard();
      session.put('cloud', value, true);
    }
    async function install(snapshot, local, result, recovered, remote) {
      const check = () => {
        guard();
        if (!canImport() || !same(local, localState(snapshot))) conflict();
      };
      check();
      let next = snapshot;
      if (!same(result.files, local.files)) {
        // The server quota applies to downloads, not additional local-only files.
        const cached = new Map(snapshot.files.map(entry => [entry.id, entry]));
        const ids = new Set(result.files.map(f => f.id));
        const incoming = remote.files.filter(entry => ids.has(entry.id));
        for (const entry of await files.download(rpc, incoming, snapshot.files)) cached.set(entry.id, entry);
        const nextFiles = result.files.map(entry => cached.get(entry.id));
        check();
        const revision = await window.CodeWikiPlannerFiles.write(owner, snapshot.revision, nextFiles);
        guard();
        session.put('revision', revision, true);
        next = {revision, files:nextFiles};
        check();
      }
      // No awaits between the final local comparison and the local writes.
      if (!same(local.lists, result.lists)) localStorage.setItem(owner, JSON.stringify(result.lists));
      session.put('screen', result.screen, true);
      session.put('selected', result.selected, true);
      for (const id of new Set([...Object.keys(local.views), ...Object.keys(result.views)])) {
        session.put('view:' + id, result.views[id] || null, true);
      }
      changed(next, recovered);
      return next;
    }
    // Older installations had no file quota. Leave excess originals on this
    // device and continue syncing the checklist and already uploaded papers.
    function withinLimit(state, base) {
      const published = new Set(base.files.map(f => f.id));
      const {maxBytes, maxCount} = files.limits;
      let count = 0, bytes = 0;
      for (const f of state.files) if (published.has(f.id)) { bytes += f.size; count++; }
      const kept = state.files.filter(f => {
        if (published.has(f.id)) return true;
        if (bytes + f.size > maxBytes || count >= maxCount) return false;
        bytes += f.size;
        count++;
        return true;
      });
      if (kept.length === state.files.length) return state;
      const ids = new Set(kept.map(f => f.id));
      return {...state, files:kept, selected:ids.has(state.selected) ? state.selected : null,
        views:Object.fromEntries(Object.entries(state.views).filter(([id]) => ids.has(id)))};
    }
    async function sync(initial) {
      guard();
      let snapshot = await session.read();
      guard();
      let local = localState(snapshot);
      if (local.lists) validate(local.lists);
      let base = session.get('cloud', true);
      if (!base && (local.lists || local.files.length) && !session.get('notice')) {
        status('intro');
        session.put('notice', true, true);
      }
      if (!base || (!snapshot.revision && base.files.length) || (!local.lists && base.lists)) {
        // A cleared browser database is not an explicit "delete all".
        base = await checkpoint(empty(), 0);
        pull = true;
      }
      if (pull || initial) {
        if (retry && !canImport()) conflict();
        pull = false;
        const data = await rpc('cw_planner_read', {p_known:base.revision});
        if (!data.owner || owner !== 'cw.exam.v1:' + data.owner) {
          stopped = true;
          status('offline');
          return;
        }
        if (!Number.isSafeInteger(data.revision) || data.revision < base.revision) throw Error('sync-revision');
        if (data.revision !== base.revision) {
          const remote = data.state;
          if (!remote || !Array.isArray(remote.files) || !remote.views) throw Error('sync-state');
          if (remote.lists) validate(remote.lists);
          const there = await checkpoint(remote, data.revision);
          const {result, recovered} = merge(local, await checkpoint(local, 0), remote, there, base);
          if (!same(local, result)) {
            snapshot = await install(snapshot, local, result, recovered, remote);
            local = result;
          }
          mark(there);
          base = there;
        }
      }
      const target = withinLimit(local, base);
      const here = await checkpoint(target, base.revision);
      if (!same(here, base)) {
        if (initial) {
          // Restoring the page needn't wait for a large first-time upload.
          pending = true;
          return;
        }
        const ids = new Set(target.files.map(f => f.id));
        await files.upload(rpc, snapshot.files.filter(f => ids.has(f.id)), base.files);
        const response = await rpc('cw_planner_save', {p_expected:base.revision, p_state:target});
        if (response.ok === false) conflict();
        if (response.ok !== true || response.revision !== base.revision + 1) throw Error('sync-save');
        here.revision = response.revision;
        mark(here);
      }
      retry = 0;
      if (current() && !pending) status(target === local ? 'saved' : 'quota');
    }
    function run(initial = false) {
      if (!current()) return Promise.resolve();
      clearTimeout(timer);
      if (running) return running;
      pending = false;
      status('syncing');
      const work = () => sync(initial);
      const locks = window.navigator?.locks;
      running = (locks ? locks.request('cw.sync:' + owner, work) : work())
        .catch(error => {
          if (!current()) return;
          pull = pending = true;
          retry = error.code === 'conflict' ? Math.min(8000, Math.max(350, retry * 2)) :
            Math.min(60000, Math.max(4000, retry * 2));
          status(error.code === 'conflict' ? 'syncing' : 'offline');
        }).finally(() => {
          running = null;
          if (current() && pending) timer = setTimeout(run, retry || 200);
        });
      return running;
    }
    function schedule(refresh = false) {
      if (!current()) return;
      if (refresh) pull = true;
      pending = true;
      status('syncing');
      if (running) return;
      clearTimeout(timer);
      timer = setTimeout(run, refresh ? 0 : 350);
    }
    async function flush() {
      if (running) await running;
      if (current() && pending) await run();
    }
    return {
      start: () => run(true), current, schedule, flush,
      pending: () => pending || !!running,
      stop() { stopped = true; clearTimeout(timer); }
    };
  }
  window.CodeWikiPlannerSync = {create};
})();
