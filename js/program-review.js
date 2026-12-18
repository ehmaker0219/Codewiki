/* Stable keys for student menu locks. Keep the original Program Review IDs. */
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

  function keyFor(id, tab, mode) {
    return [id, mode, tab].filter(Boolean).join('/');
  }

  function flagId(key) {
    if (!key || typeof key !== 'string' || key === 'page:admin') return '';
    const page = key.startsWith('page:');
    const parts = (page ? key.slice(5) : key).split('/');
    if (parts.length > (page ? 1 : 3) || !parts.every(validId)) return '';
    const doc = !page && window.WIKI_DOCS?.[parts[0]];
    if (!page && (!doc || doc.adminOnly || doc.isHome || doc.id === 'welcome-abap' || doc.track === 'ui5')) return '';
    if (doc?.programReview && parts.length === 1) return doc.id;
    // The settings API permits only lowercase letters, digits, '_' and '-'.
    // A doubled underscore belongs to a segment, a single one separates segments.
    const id = (page ? 'page_' : 'doc_') + parts.map(s => s.replaceAll('_', '__')).join('_');
    return validId(id) ? id : '';
  }

  // ALV has its own address and switch but still inherits the planner lock.
  const featureParent = key => key === 'page:alv' ? 'page:planner' : '';

  function isEnabled(key, flags) {
    if (!key || typeof key !== 'string') return true;
    const map = flags?.programReviewTabs;
    const locks = map && typeof map === 'object' && !Array.isArray(map) ? map : getTabFlags(flags);
    let path = key;
    while (path) {
      const id = flagId(path);
      if (id && Object.hasOwn(locks, id) && locks[id] === false) return false;
      const slash = path.lastIndexOf('/');
      path = slash < 0 ? featureParent(path) : path.slice(0, slash);
    }
    return true;
  }

  // Use the unfiltered catalog so locked menus remain available for reopening.
  // Parent toggles preserve any individual locks below them.
  function getMenu() {
    const rows = new Map();
    const add = (row, group, parent = featureParent(row.key)) => {
      const setting = flagId(row.key);
      if (setting && !rows.has(row.key)) rows.set(row.key, { ...row, setting, group, parent });
    };
    const catalog = window.CodeWikiSpotlight?.catalog;
    const targets = catalog ? catalog(undefined, { ignoreLocks: true }) :
      getDocuments().map(doc => ({ key: doc.id, id: doc.id, title: doc.title || doc.id }));
    for (const row of targets) {
      if (row.page) {
        add(row, '기능 탭');
        continue;
      }
      const doc = window.WIKI_DOCS?.[row.id];
      if (!doc || !flagId(row.key)) continue;
      const group = doc.programReview ? 'Program Review' : doc.isDailyLesson ? '일자별 수업' : doc.course || '학습 가이드';
      const title = doc.title || doc.id;
      add({ key: doc.id, id: doc.id, title }, group);
      if (row.key === doc.id) continue;
      let parent = doc.id;
      if (row.mode && row.tab) {
        parent = keyFor(doc.id, null, row.mode);
        const label = doc.syntaxModes.find(m => m.id === row.mode)?.label || row.mode;
        add({ key: parent, id: doc.id, mode: row.mode, title: title + ' › ' + label }, group, doc.id);
      }
      add(row, group, parent);
    }
    for (const [id, title] of window.CodeWikiTelemetry?.studentPages?.() || []) {
      add({ key: id, id, title, page: true }, '기능 탭');
    }
    return Array.from(rows.values());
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

  window.CodeWikiProgramReview = { getDocuments, getTabFlags, isEnabled, syncSidebar, flagId, keyFor, getMenu };
})();
