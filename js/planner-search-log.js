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

  function cleanQuery(text) {
    if (text.length > 2048) return '[가림]';
    const value = text.trim().replace(/\s+/g, ' ');
    // Mask before truncation so a cut-off credential can't leak its prefix.
    if (/(?:비밀번호|비번|패스워드|토큰|(?:password|passwd|pwd|pw|secret(?:[_ -]?key)?|token|api[_ -]?key|authorization|bearer)["']?[ :=]|-----BEGIN .*PRIVATE KEY)/i.test(value)) return '[가림]';
    const masked = value
      .replace(/\S+@\S+\.\S+/g, '[가림]')
      .replace(/\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/gi, '[가림]')
      .replace(/\b(?:\d{6}[- ]?[1-8]\d{6}|(?:\+?82[-. ]?|0)\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4})\b/g, '[가림]')
      .replace(/(?:(?:eyJ|sk-|sb_secret_|gh[pousr]_)[\w.-]{12,}|[\w-]{32,})/gi, '[가림]');
    return Array.from(masked).slice(0, 300).join('');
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
    if (!session || !query.trim() || !window.crypto?.randomUUID) return;
    if (!search) {
      search = {
        id: window.crypto.randomUUID(), query: cleanQuery(query), matches: new Set(matches.map(t => t.id)),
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
