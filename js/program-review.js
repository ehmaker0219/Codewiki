/* One catalog for Program Review navigation and per-document remote locks. */
(() => {
  const validId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,119}$/.test(id) && !['constructor', 'prototype', '__proto__'].includes(id);
  const legacyIds = ['basic-session-review', 'exam-2026-12-01'];
  const legacyMenuIds = { 'basic-session-review': 'sbBasicSessionItem', 'exam-2026-12-01': 'sbExamReviewItem' };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const icon = '<svg class="sb-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h3M8 18h6"/></svg>';
  let sidebarState = { canView: false, enforceLocks: false, flags: {} };
  let renderedContainer = null;
  let renderedSignature = '';

  function getDocuments() {
    return Object.values(window.WIKI_DOCS || {}).filter(doc => doc?.programReview === true && doc.track !== 'ui5' && validId(doc.id));
  }

  function getTabFlags(flags = {}) {
    const map = flags?.programReviewTabs;
    if (map && typeof map === 'object' && !Array.isArray(map)) {
      return Object.fromEntries(Object.entries(map).filter(([id, value]) => validId(id) && typeof value === 'boolean'));
    }
    // Carry the old shared lock only to the two reviews that existed at migration.
    return flags?.basicSession === false ? Object.fromEntries(legacyIds.map(id => [id, false])) : {};
  }

  function isEnabled(docId, flags) {
    if (!window.WIKI_DOCS?.[docId]?.programReview) return true;
    const map = getTabFlags(flags);
    return !Object.hasOwn(map, docId) || map[docId] !== false;
  }

  function syncSidebar(options = {}) {
    sidebarState = { ...sidebarState, ...options };
    const group = document.getElementById('sbProgramReviewGroup');
    const container = document.getElementById('programReviewLinks');
    if (!group || !container) return;
    const docs = getDocuments();
    const signature = JSON.stringify(docs.map(doc => [doc.id, doc.title]));
    if (renderedContainer !== container || renderedSignature !== signature) {
      container.innerHTML = docs.map(doc => `<a href="#doc/${esc(doc.id)}" class="sb-menu-item nav-doc-link" id="${esc(legacyMenuIds[doc.id] || 'sbReview-' + doc.id)}" data-doc="${esc(doc.id)}" hidden>${icon}<span>${esc(doc.title)}</span></a>`).join('');
      renderedContainer = container;
      renderedSignature = signature;
    }
    let visible = 0;
    container.querySelectorAll('[data-doc]').forEach(link => {
      const show = sidebarState.canView && (!sidebarState.enforceLocks || isEnabled(link.dataset.doc, sidebarState.flags));
      link.hidden = !show;
      if (show) visible++;
    });
    group.hidden = visible === 0;
  }

  window.CodeWikiProgramReview = { getDocuments, getTabFlags, isEnabled, syncSidebar };
})();
