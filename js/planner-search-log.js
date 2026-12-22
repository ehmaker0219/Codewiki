/* A submitted search and subsequent checklist additions share one opaque ID.
 * Keep only the current search in memory. No drafts, checklist text or files. */
(() => {
  'use strict';
  const maxLoggedCount = 8;
  let session = null;
  let search = null;

  function setUser(user, client = window.CodeWikiAuth?.getSupabaseClient?.(),
                   getToken = window.CodeWikiAuth?.getSessionToken) {
    const token = user?.role === 'student' && user.status === 'approved' && user.id &&
      client?.rpc && getToken?.();
    if (token && session?.token === token && session.userId === user.id) return false;
    const changed = Boolean(session || token);
    session = token ? { userId: user.id, client, getToken, token } : null;
    search = null;
    return changed;
  }

  async function send(owner, payload, retry = true) {
    let timer;
    try {
      if (session !== owner || owner.getToken() !== owner.token) return;
      const request = owner.client.rpc('cw_log_planner_search', { p_token: owner.token, ...payload });
      if (typeof request.abortSignal === 'function') {
        const controller = new AbortController();
        timer = setTimeout(() => controller.abort(), 8000);
        request.abortSignal(controller.signal);
      }
      const { error, status } = await request;
      if (!error || (status !== 0 && !(status >= 500))) return;
    } catch {
      // A network failure must never prevent a search or a checklist update.
    } finally {
      clearTimeout(timer);
    }
    if (retry && session === owner) setTimeout(() => void send(owner, payload, false), 1200);
  }

  function record(query, matches, added = []) {
    if (!session || !query.trim() || !window.crypto?.randomUUID || !window.CodeWikiSearchPrivacy) return;
    if (!search) {
      search = {
        id: window.crypto.randomUUID(), query: window.CodeWikiSearchPrivacy.cleanQuery(query), matches: new Set(matches.map(t => t.id)),
        added: new Set(), sent: -1
      };
    }
    // A user can pick any result. Only the two RPC counts are limited to eight.
    for (const id of added) if (search.matches.has(id)) search.added.add(id);
    const count = Math.min(search.added.size, maxLoggedCount);
    if (search.sent === count) return;
    search.sent = count;
    void send(session, {
      p_search_id: search.id, p_query: search.query,
      p_match_count: Math.min(search.matches.size, maxLoggedCount), p_added_count: count
    });
  }

  window.CodeWikiPlannerSearchLog = {
    setUser, record, reset() { search = null; },
    get enabled() { return Boolean(session); }
  };
})();
