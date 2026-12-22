// The browser remains the working copy for the checklist and current step.
(() => {
  'use strict';
  // jsonb does not preserve key order. Keep fingerprints instead of a second
  // full copy of the learner's work in localStorage.
  const canonical = value => JSON.stringify(value, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
  const same = (a, b) => canonical(a) === canonical(b);
  const snapshotLimit = 2 * 1024 * 1024;
  function blankReset(lists) {
    if (lists.length !== 1) return false;
    // The wiki leaves a blank list unassigned. An open planner immediately
    // chooses a Program. Keep any other change, including ALV progress.
    const {program, manualGoals, ...list} = lists[0];
    const unassigned = program === undefined && manualGoals === undefined;
    const assigned = ['report', 'screen'].includes(program) && manualGoals === true;
    return (unassigned || assigned) && same(list, {title:'과제 1', draft:'', items:[]});
  }
  async function fingerprint(value) {
    if (value == null) return null;
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(value)));
    return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
  }
  async function checkpoint(state, revision) {
    const {lists, screen} = state;
    return {
      revision, lists: await fingerprint(lists),
      generation: lists?.listGeneration ?? 0,
      rows: await Promise.all((lists?.lists || []).map(fingerprint)),
      screen: await fingerprint(screen)
    };
  }
  // Lists can have identical titles and contents. Use the positions recorded
  // by the delete action; never infer which row vanished from a content hash.
  function deletionPlan(history, here, base) {
    const count = here.generation - base.generation;
    if (!Number.isSafeInteger(count) || count < 1 || history?.generation !== here.generation ||
        !Array.isArray(history.indices) || count > history.indices.length || count > 32) return null;
    const remaining = Array.from(base.rows.keys()), removed = new Set();
    for (const index of history.indices.slice(-count)) {
      if (!Number.isInteger(index) || index < 0 || index >= remaining.length) return null;
      removed.add(remaining.splice(index, 1)[0]);
    }
    return {remaining, removed};
  }
  function replayDeletions(plan, local, here, remote, there, base) {
    if (!plan || there.generation !== base.generation || there.rows.length < base.rows.length) return null;
    for (const index of plan.removed) if (there.rows[index] !== base.rows[index]) return null;
    const survivors = plan.remaining.map(i => base.rows[i]);
    // Deleting the last list creates a blank placeholder in the editor.
    const reset = !survivors.length && blankReset(local.lists.lists);
    if (!reset && !same(here.rows, survivors)) return null;
    const lists = remote.lists.lists.filter((_, i) => !plan.removed.has(i));
    if (!lists.length) return local.lists;
    return {...remote.lists, lists, active:local.lists.active, listGeneration:here.generation,
      deletions:local.lists.deletions};
  }
  function merge(local, here, remote, there, base) {
    // A returning device may have both offline work and a newer server copy.
    // Keep distinct local lists as named recovery copies instead of guessing
    // whether two positional checkbox indices still refer to the same task.
    const result = {...remote};
    let recovered = false, deletionConflict = false;
    if (local.lists && (!remote.lists || there.lists === base.lists)) {
      result.lists = local.lists;
    } else if (local.lists && here.lists !== base.lists && here.lists !== there.lists) {
      let plan;
      if (base.lists && here.generation > (base.generation ?? 0)) {
        plan = deletionPlan(local.lists.deletions, here, base);
        const lists = replayDeletions(plan, local, here, remote, there, base);
        if (lists) return {result:{lists, screen:local.screen}, recovered, deletionConflict};
        deletionConflict = true;
      }
      const reset = deletionConflict && !plan?.remaining.length && blankReset(local.lists.lists);
      const keep = reset ? [] : local.lists.lists.filter((list, i) => {
        // An edited list can match a different assignment. Compare only its
        // own slot when a shared checkpoint provides the mapping.
        if (!base.lists || (deletionConflict && !plan)) return !there.rows.includes(here.rows[i]);
        const index = plan ? plan.remaining[i] : i;
        return here.rows[i] !== base.rows[index] &&
          (there.generation !== (base.generation ?? 0) || here.rows[i] !== there.rows[index]);
      });
      if (keep.length) {
        recovered = true;
        const copies = keep.map(list => ({...list, title: '복구본 · ' + list.title}));
        result.lists = {...remote.lists, lists: [...remote.lists.lists, ...copies]};
      }
    }
    if (local.screen && here.screen !== base.screen && (!remote.screen || there.screen === base.screen)
        && (!local.lists || same(local.lists, result.lists))) result.screen = local.screen;
    return {result, recovered, deletionConflict};
  }

  function create({owner, session, client, getToken, status, validate, changed, canImport}) {
    const token = getToken?.();
    if (!client?.rpc || !token || !session) return null;
    let server = null, rejected = null;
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
    // The last search belongs to this browser. Never sync draft text, even
    // when another device still sends screens from an older client.
    function sharedScreen(screen) {
      if (!screen) return null;
      const {query, ...shared} = screen;
      return shared;
    }
    function localState() {
      return {lists:JSON.parse(localStorage.getItem(owner)), screen:sharedScreen(session.get('screen', true))};
    }
    function readBase() {
      // A still-open older tab uses its own checkpoint to merge attachments.
      // Never rewrite that key or persist the account's attachment metadata here.
      const current = session.get('checklistCloud', true);
      const old = session.get('cloud', true);
      if (current && (!old || current.revision >= old.revision)) return current;
      if (!old) return null;
      const {revision, lists, rows, screen} = old;
      return {revision, lists, rows, screen};
    }
    function mark(value) {
      guard();
      session.put('checklistCloud', value, true);
    }
    function install(local, result, recovered) {
      guard();
      if (!canImport() || !same(local, localState())) conflict();
      // No awaits between the final local comparison and the local writes.
      if (!same(local.lists, result.lists)) localStorage.setItem(owner, JSON.stringify(result.lists));
      const previous = session.get('screen', true);
      const keepQuery = result.screen && typeof previous?.query === 'string' &&
        ['active','program','listGeneration'].every(key => previous[key] === result.screen[key]);
      session.put('screen', keepQuery ? {...result.screen, query:previous.query} : result.screen, true);
      changed(recovered);
    }
    async function sync(initial) {
      guard();
      let local = localState();
      if (local.lists) validate(local.lists);
      let base = readBase();
      if (!base && local.lists && !session.get('notice')) {
        status('intro');
        session.put('notice', true, true);
      }
      if (!base || (!local.lists && base.lists)) {
        // Clearing local storage must not delete the account's lists.
        base = await checkpoint({lists:null, screen:null}, 0);
        pull = true;
      }
      if (pull || initial || server?.revision !== base.revision) {
        if (retry && !canImport()) conflict();
        pull = false;
        const data = await rpc('cw_planner_read', {p_known:server?.revision === base.revision ? base.revision : 0});
        if (!data.owner || owner !== 'cw.exam.v1:' + data.owner) {
          stopped = true;
          status('offline');
          return;
        }
        const {revision, state} = data;
        if (!Number.isSafeInteger(revision) || revision < base.revision) throw Error('sync-revision');
        // A server upgrade may leave the learner's revision unchanged.
        // Only the explicit marker allows sending a checklist on its own.
        if (data.checklist_only === true) {
          server = {revision};
        } else if (revision === 0) {
          server = {revision, legacy:{selected:null, views:{}, files:[]}};
        } else if (state) {
          // Older servers prune omitted files. Echo their exact manifest
          // for the matching revision, without reading or writing any bytes.
          const {files, views, selected} = state;
          if (!Array.isArray(files) || !views || selected === undefined) throw Error('sync-state');
          server = {revision, legacy:{files, views, selected}};
        } else if (server?.revision !== revision || !server.legacy) {
          // A rollback may require a second read with no known revision.
          server = null;
          throw Error('sync-state');
        }
        if (revision !== base.revision) {
          if (!state || state.lists === undefined || state.screen === undefined) throw Error('sync-state');
          if (state.lists) validate(state.lists);
          const remote = {lists:state.lists, screen:sharedScreen(state.screen)};
          const there = await checkpoint(remote, revision);
          const {result, recovered, deletionConflict} = merge(local, await checkpoint(local, 0), remote, there, base);
          if (!same(local, result)) {
            install(local, result, recovered);
            local = result;
          }
          mark(there);
          if (deletionConflict) status('deletionConflict');
          base = there;
        }
      }
      const here = await checkpoint(local, base.revision);
      if (here.lists !== base.lists || here.screen !== base.screen) {
        if (initial) {
          pending = true;
          return;
        }
        if (!same(local, localState())) conflict();
        const payload = server.legacy ? {...local, ...server.legacy} : local;
        let response;
        try {
          // PostgreSQL measures the expanded jsonb text. A smaller request
          // can still exceed its limit and be rejected with SQLSTATE 22023.
          if (!same(here, rejected) && new TextEncoder().encode(JSON.stringify(payload)).length <= snapshotLimit) {
            response = await rpc('cw_planner_save', {p_expected:base.revision, p_state:payload});
          }
        } catch (error) {
          if (error.code !== '22023') throw error;
        }
        if (!response) {
          rejected = here;
          retry = 0;
          if (!pending) status('rejected');
          return;
        }
        if (response.ok === false) conflict();
        if (response.ok !== true || response.revision !== base.revision + 1) throw Error('sync-save');
        here.revision = response.revision;
        if (response.checklist_only === true) server = {revision:here.revision};
        else server.revision = here.revision;
        mark(here);
      } else if (base.generation === undefined) {
        // Upgrade older local checkpoints without publishing an extra revision.
        mark(here);
      }
      rejected = null;
      retry = 0;
      if (current() && !pending) status('saved');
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
      pending: () => pending || !!running || !!rejected,
      stop() { stopped = true; server = null; clearTimeout(timer); }
    };
  }
  window.CodeWikiPlannerSync = {create};
})();
