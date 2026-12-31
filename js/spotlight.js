// Both the sender and the student resolve a target against the same shipped
// catalog. Use the IDs for routing, never a supplied URL or display label.
(() => {
  'use strict';
  // New keys are prepended at asset update time. Existing keys retain their
  // place when labels change or a course is reordered.
  const released = [
    // Begin generated Spotlight order
    "lesson-2026-12-31",
    "lesson-2026-12-29",
    "lesson-2026-12-30",
    "bc401-01/all", "bc401-01/l1", "bc401-01/l2", "bc401-01/ex",
    "bc401-02/all", "bc401-02/l1", "bc401-02/l2", "bc401-02/l3", "bc401-02/l4", "bc401-02/l5", "bc401-02/ex",
    "bc401-03/all", "bc401-03/l1", "bc401-03/l2", "bc401-03/l3", "bc401-03/l4", "bc401-03/ex",
    "bc401-04/all", "bc401-04/l1", "bc401-04/l2", "bc401-04/l3", "bc401-04/ex",
    "bc401-05/all", "bc401-05/l1", "bc401-05/l2", "bc401-05/ex",
    "bc401-06/all", "bc401-06/l1", "bc401-06/l2", "bc401-06/l3", "bc401-06/ex",
    "bc401-07/all", "bc401-07/l1", "bc401-07/l2", "bc401-07/ex",
    "bc401-08/all", "bc401-08/l1", "bc401-08/ex",
    "bc401-09/all", "bc401-09/l1", "bc401-09/l2", "bc401-09/l3", "bc401-09/ex",
    "bc401-10/all", "bc401-10/l1", "bc401-10/ex",
    "bc401-11/all", "bc401-11/l1", "bc401-11/l2", "bc401-11/l3", "bc401-11/ex",
    "bc401-12/all", "bc401-12/l1", "bc401-12/ex",
    "bc401-13/all", "bc401-13/l1",
    "bc401-14/all", "bc401-14/l1", "bc401-14/ex",
    "abap-textbook/bc401",
    "lesson-2026-12-28",
    "bc405-08/all", "bc405-08/l1",
    "bc414-01/all", "bc414-01/l1", "bc414-01/ex",
    "bc414-02/all", "bc414-02/l1", "bc414-02/ex",
    "bc414-03/all", "bc414-03/l1", "bc414-03/l2", "bc414-03/l3", "bc414-03/ex",
    "bc414-04/all", "bc414-04/l1", "bc414-04/l2", "bc414-04/l3", "bc414-04/ex",
    "bc414-05/all", "bc414-05/l1",
    "bc414-06/all", "bc414-06/l1", "bc414-06/l2", "bc414-06/ex",
    "bc414-07/all", "bc414-07/l1", "bc414-07/ex",
    "bc414-08/all", "bc414-08/l1",
    "bc414-09/all", "bc414-09/l1",
    "bc414-10/all", "bc414-10/l1",
    "lesson-2026-12-24",
    "abap-textbook/bc414",
    "lesson-2026-12-23",
    "lesson-2026-12-22",
    "lesson-2026-12-21",
    "page:alv",
    "lesson-2026-12-17",
    "screen-elements/pushbutton", "screen-elements/input", "screen-elements/range", "screen-elements/checkbox", "screen-elements/radio", "screen-elements/listbox", "screen-elements/layout", "screen-elements/attributes", "screen-elements/help", "screen-elements/validation", "screen-elements/subscreen", "screen-elements/tabstrip", "screen-elements/toolbar", "screen-elements/control",
    "sap-gui-programs/zbc405",
    "lesson-2026-12-16",
    "page:planner",
    "lesson-2026-12-15",
    "bc405-01/all", "bc405-01/l2",
    "bc405-02/all", "bc405-02/l1", "bc405-02/l2", "bc405-02/l3", "bc405-02/l4",
    "bc405-03/all", "bc405-03/l2", "bc405-03/l3",
    "bc405-04/all", "bc405-04/l1", "bc405-04/l2", "bc405-04/l3", "bc405-04/l4",
    "bc405-05/all", "bc405-05/l1", "bc405-05/l2", "bc405-05/l3", "bc405-05/l4",
    "bc405-07/all", "bc405-07/l1",
    "lesson-2026-12-10",
    "lesson-2026-12-11",
    "lesson-2026-12-14",
    "abap-textbook/bc405",
    "page:screen-map",
    "screen-program-structure/structure", "screen-program-structure/build",
    "lesson-2026-12-09",
    "bc410-01/all", "bc410-01/l1", "bc410-01/l2", "bc410-01/l3", "bc410-01/l4", "bc410-01/l5", "bc410-01/l6", "bc410-01/ex",
    "bc410-02/all", "bc410-02/l1", "bc410-02/l2", "bc410-02/ex",
    "bc410-03/all", "bc410-03/l1", "bc410-03/l3", "bc410-03/ex",
    "bc410-04/all", "bc410-04/l1", "bc410-04/l2", "bc410-04/ex",
    "bc410-05/all", "bc410-05/l1", "bc410-05/ex",
    "bc410-06/all", "bc410-06/l1", "bc410-06/l2", "bc410-06/ex",
    "lesson-2026-12-08",
    "abap-textbook/bc410",
    "sap-gui-programs/zbc400", "sap-gui-programs/zbc410",
    "abap-error-guide/editor", "abap-error-guide/dump",
    "abap-thinking-flow/data-calculation",
    "exam-2026-11-30-2",
    "abap-thinking-flow/build-table",
    "exam-2026-12-01",
    "abap-thinking-flow/overview", "abap-thinking-flow/flow", "abap-thinking-flow/decision-tree", "abap-thinking-flow/selection-conditions",
    "basic-session-review/all", "basic-session-review/highlights", "basic-session-review/review", "basic-session-review/solution", "basic-session-review/checklist",
    "lesson-2026-11-26",
    "abap-sql-guide/practice",
    "unit-01/all", "unit-01/l1",
    "unit-02/all", "unit-02/l1", "unit-02/l2", "unit-02/l3", "unit-02/l4", "unit-02/ex",
    "unit-03/all", "unit-03/l1", "unit-03/l2", "unit-03/l3", "unit-03/ex",
    "unit-04/all", "unit-04/l1", "unit-04/l2", "unit-04/l3", "unit-04/l5", "unit-04/l6", "unit-04/l8", "unit-04/ex",
    "unit-05/all", "unit-05/l1", "unit-05/l2", "unit-05/ex",
    "unit-06/all", "unit-06/l1", "unit-06/l2", "unit-06/l3", "unit-06/l4", "unit-06/ex",
    "unit-07/all", "unit-07/l1", "unit-07/l2", "unit-07/l3", "unit-07/ex",
    "unit-13/all", "unit-13/l1",
    "bc430-01/all", "bc430-01/l1",
    "bc430-02/all", "bc430-02/l1", "bc430-02/l2", "bc430-02/l3", "bc430-02/l4", "bc430-02/ex",
    "bc430-03/all", "bc430-03/l1", "bc430-03/l2", "bc430-03/ex",
    "bc430-04/all", "bc430-04/l1", "bc430-04/l2", "bc430-04/ex",
    "bc430-05/all", "bc430-05/l1", "bc430-05/l2", "bc430-05/l3", "bc430-05/ex",
    "bc430-06/all", "bc430-06/l1", "bc430-06/l2", "bc430-06/ex",
    "bc430-07/all", "bc430-07/l1", "bc430-07/l2", "bc430-07/ex",
    "bc430-08/all", "bc430-08/l1", "bc430-08/l2", "bc430-08/l3", "bc430-08/ex",
    "bc430-09/all", "bc430-09/l1", "bc430-09/l2", "bc430-09/ex",
    "abap-textbook/bc400", "abap-textbook/bc430",
    "lesson-2026-11-25",
    "abap-sql-guide/classic/all", "abap-sql-guide/classic/select", "abap-sql-guide/classic/filter", "abap-sql-guide/classic/join", "abap-sql-guide/classic/dml", "abap-sql-guide/classic/advanced", "abap-sql-guide/new/all", "abap-sql-guide/new/select", "abap-sql-guide/new/filter", "abap-sql-guide/new/join", "abap-sql-guide/new/dml", "abap-sql-guide/new/advanced",
    "lesson-2026-11-24",
    "lesson-2026-11-23",
    "lesson-2026-11-20",
    "page:map",
    "lesson-2026-11-19",
    "page:data-game",
    "lesson-2026-11-18",
    "page:study",
    "lesson-2026-11-11",
    "lesson-2026-11-12",
    "lesson-2026-11-13",
    "lesson-2026-11-16",
    "lesson-2026-11-17",
    "education-schedule",
    "welcome-abap",
    "abap-useful-syntax",
    "sap-gui-shortcuts",
    "sap-tcode-reference",
    "page:board",
    // End generated Spotlight order
  ];
  const rank = new Map(released.map((key, i) => [key, i]));
  function catalog(flags, { ignoreLocks = false } = {}) {
    const enabled = key => ignoreLocks || window.CodeWikiProgramReview?.isEnabled?.(key, flags) !== false;
    const rows = [];
    for (const [id, title] of window.CodeWikiTelemetry.spotlightPages()) {
      if (!enabled(id)) continue;
      rows.push({ key: id, id, title, section: '', page: true, primary: true });
    }
    for (const doc of Object.values(window.WIKI_DOCS || {})) {
      if (!doc?.id || doc.track === 'ui5' || doc.adminOnly ||
          !enabled(doc.id)) continue;
      const title = doc.isHome ? '코드위키 홈' : doc.title || doc.id;
      const modes = doc.syntaxModes?.length ? doc.syntaxModes : [null];
      const primaryMode = modes.find(m => m?.id === doc.defaultSyntaxMode) || modes[0];
      for (const mode of modes) {
        const tabs = mode?.widgetId || !doc.sectionTabs?.length ? [null] : [...doc.sectionTabs];
        const first = tabs[0];
        if (first && !doc.hideAllTab) tabs.unshift({ id: 'all', label: '전체 보기' });
        const primaryTab = tabs.find(t => t?.id === doc.defaultTab) || first;
        for (const tab of tabs) {
          const suffix = [mode?.id, tab?.id].filter(Boolean).join('/');
          if (suffix && !enabled(doc.id + '/' + suffix)) continue;
          const label = tab?.labelByMode?.[mode?.id] || tab?.label;
          const detail = tab?.kind === 'lesson' && tab.badge ? tab.badge + ' · ' + label : label;
          rows.push({
            key: suffix ? doc.id + '/' + suffix : doc.id, id: doc.id,
            title: [title, mode?.label, detail].filter(Boolean).join(' › '),
            section: suffix ? 'view:' + suffix : '',
            tab: tab?.id || null, mode: mode?.id || null,
            primary: mode === primaryMode && tab === primaryTab
          });
        }
      }
    }
    return rows.sort((a, b) => (rank.get(a.key) ?? -1) - (rank.get(b.key) ?? -1));
  }

  function resolve(sp, rows) {
    const id = sp?.doc_id, section = sp?.section_id || '';
    if (!id || typeof section !== 'string') return null;
    if (section.startsWith('view:')) return rows.find(row => row.id === id && row.section === section);
    // Existing notices supplied only a document or an actual section anchor.
    const target = rows.find(row => row.id === id && row.primary);
    if (!section) return target;
    if (!target || target.page || !/^sec-[1-9]\d*$/.test(section)) return null;
    const sec = window.WIKI_DOCS[id].sections?.[Number(section.slice(4)) - 1];
    if (!sec) return null;
    const row = rows.find(item => item.id === id && (!sec.tab || item.tab === sec.tab) &&
      (!sec.mode || sec.mode === 'both' || item.mode === sec.mode));
    return row && { ...row, anchor: section };
  }

  function open(sp, flags) {
    const target = resolve(sp, catalog(flags));
    if (!target) return false;
    if (!target.page) window.CodeWikiApp.openDoc(target.id, target.tab, target.mode, target.anchor || null);
    else if (target.id === 'page:planner') window.CodeWikiPlanner.open();
    else if (target.id === 'page:board') window.CodeWikiBoard.openBoardView();
    else window.location.hash = '#' + target.id.slice('page:'.length);
    return true;
  }

  window.CodeWikiSpotlight = { catalog, resolve, open };
})();
