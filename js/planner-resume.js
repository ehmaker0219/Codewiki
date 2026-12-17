// Keep the current step and sync checkpoint separate from the checklist.
(() => {
  'use strict';
  function create(owner, warn, changed) {
    if (!owner) throw new Error('account-required');
    const prefix = 'cw.planner.v1:' + encodeURIComponent(owner) + ':';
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
    return { get, put };
  }
  window.CodeWikiPlannerResume = { create };
})();
