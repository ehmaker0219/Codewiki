/**
 * ============================================================================
 * [코어 렌더링 엔진: js/app.js]
 * ----------------------------------------------------------------------------
 * 주제별·수업일별 목차, 본문 검색과 상호 링크를 렌더링합니다.
 * ============================================================================
 */
(function () {
  let currentTrack = "abap";
  let currentDocId = "welcome-abap";
  const defaultCategories = new Set((window.WIKI_CATEGORIES || [])
    .map(category => category.id).filter(id => /^abap-(?:bc\d+|curriculum)$/.test(id)));
  // 문서 데이터는 data.js 등에서 앱 시작 전에 로드됩니다. UI5 트랙(ui5-data.js)은
  // 준비 중이라 시작 시 로드하지 않습니다.
  const documents = Object.values(window.WIKI_DOCS || {});
  const aliases = [];
  const aliasesByStart = new Map();
  const exactAliases = new Map();
  const backlinks = new Map();
  let backlinksIndexed = false;
  for (const doc of documents) {
    if (doc.track === "ui5") continue;
    for (const alias of new Set([doc.title, ...(doc.aliases || [])])) {
      const clean = alias.trim();
      if (!clean) continue;
      aliases.push({ alias: clean, docId: doc.id, regex: buildAliasRegex(clean) });
      const key = clean.toLowerCase();
      if (!exactAliases.has(key)) exactAliases.set(key, doc.id);
    }
  }
  aliases.sort((a, b) => b.alias.length - a.alias.length);
  aliases.forEach((entry, order) => {
    entry.order = order;
    entry.lower = entry.alias.toLowerCase();
    const start = entry.lower[0];
    if (!aliasesByStart.has(start)) aliasesByStart.set(start, []);
    aliasesByStart.get(start).push(entry);
  });
  const searchIndex = window.CodeWikiLearning.indexDocuments(documents);

  const categoryNav = document.getElementById("categoryNav");
  const appShell = document.getElementById("appShell");
  const sidebarRight = document.getElementById("sidebarRight");
  const tocCardWrap = document.getElementById("tocCardWrap");
  const metaCardWrap = document.getElementById("metaCardWrap");
  const backlinkCardWrap = document.getElementById("backlinkCardWrap");
  const articleContainer = document.getElementById("articleContainer");
  const tocList = document.getElementById("tocList");
  const summarySpecBox = document.getElementById("summarySpecBox");
  const backlinkBox = document.getElementById("backlinkBox");
  const hoverPreviewCard = document.getElementById("hoverPreviewCard");
  const sbHomeItem = document.getElementById("sbHomeItem");
  const brandTrackToggle = document.getElementById("brandTrackToggle");

  const DEFAULT_PAGE_TITLE = "코드위키";
  let lastWorkspaceTitle = DEFAULT_PAGE_TITLE;

  function setPageTitle(label, { remember = true } = {}) {
    const clean = String(label || "").replace(/\s+/g, " ").trim();
    const next = clean || DEFAULT_PAGE_TITLE;
    if (remember) {
      lastWorkspaceTitle = next;
      const overlayOpen = ["authGateOverlay", "maintenanceOverlay"].some(id => {
        const overlay = document.getElementById(id);
        return overlay && !overlay.classList.contains("hidden");
      });
      if (overlayOpen) return next;
    }
    document.title = next;
    return next;
  }

  function restorePageTitle() {
    return setPageTitle(lastWorkspaceTitle, { remember: false });
  }

  function resolveDocumentPageTitle(doc, tabId = null, modeId = null) {
    if (!doc) return DEFAULT_PAGE_TITLE;
    if (doc.isHome || doc.id === "welcome-abap" || doc.id === "welcome-ui5") return "홈";
    const hasSectionTabs = Array.isArray(doc.sectionTabs) && doc.sectionTabs.length > 0;
    const hasSyntaxModes = Array.isArray(doc.syntaxModes) && doc.syntaxModes.length > 0;
    if (doc.sidebarTabs && hasSectionTabs) {
      const resolvedTab = tabId || activeDocTabs.get(doc.id) || doc.defaultTab;
      const tabMeta = doc.sectionTabs.find(t => t.id === resolvedTab) || doc.sectionTabs[0];
      if (tabMeta?.label) return tabMeta.label;
    }
    const base = doc.id === "abap-sql-guide"
      ? "ABAP SQL"
      : (doc.unitMeta?.koTitle || doc.title || DEFAULT_PAGE_TITLE);
    if (hasSyntaxModes) {
      const resolvedMode = modeId || activeDocModes.get(doc.id) || doc.defaultSyntaxMode || doc.syntaxModes[0].id;
      const modeMeta = doc.syntaxModes.find(m => m.id === resolvedMode);
      if (modeMeta?.label) return `${base} · ${modeMeta.label}`;
    }
    if (hasSectionTabs) {
      const resolvedTab = tabId || activeDocTabs.get(doc.id) || doc.defaultTab;
      if (resolvedTab && resolvedTab !== "all") {
        const tabMeta = doc.sectionTabs.find(t => t.id === resolvedTab);
        const tabLabel = doc.id === "abap-textbook" ? (tabMeta?.badge || tabMeta?.label) : tabMeta?.label;
        if (tabLabel) return `${base} · ${tabLabel}`;
      }
    }
    return base;
  }

  function isDocumentPending(doc) {
    if (doc.isCalendar) return false;
    return !(doc.sections || []).some(section =>
      !["관련 문서", "참고", "참고 자료", "필기와 참고 자료"].includes(section.title) &&
      (section.blocks || []).length > 0
    );
  }

  function getHomeDocId(track) {
    return track === "ui5" ? "welcome-ui5" : "welcome-abap";
  }

  function syncTrackChrome() {
    brandTrackToggle?.querySelectorAll("[data-track-switch]").forEach(btn => {
      btn.classList.toggle("active", btn.getAttribute("data-track-switch") === currentTrack);
    });

    const homeId = getHomeDocId(currentTrack);
    if (sbHomeItem) {
      sbHomeItem.setAttribute("href", `#doc/${homeId}`);
      sbHomeItem.setAttribute("data-doc", homeId);
    }
    const brandHomeLink = document.getElementById("brandHomeLink");

    if (brandHomeLink && window.location.hash !== "#planner") {
      brandHomeLink.setAttribute("href", `#doc/${homeId}`);
    }
  }

  function getCategoryName(categoryId) {
    const found = (window.WIKI_CATEGORIES || []).find(c => c.id === categoryId);
    return found ? found.name : categoryId;
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function buildAliasRegex(alias) {
    const escaped = escapeRegExp(alias);
    const leftBound = /^[A-Za-z0-9_$#]/.test(alias) ? "(?<![A-Za-z0-9_$#])" : "";
    const rightBound = /[A-Za-z0-9_#]$/.test(alias) ? "(?![A-Za-z0-9_#])" : "";
    return new RegExp(`${leftBound}${escaped}${rightBound}`, "gi");
  }

  // Running every alias RegExp over every string dominated startup. Look up the
  // few aliases that occur in the text first, keeping the longest-first order.
  function aliasesIn(text) {
    const lower = text.toLowerCase();
    const found = new Set();
    for (let i = 0; i < lower.length; i++) {
      for (const entry of aliasesByStart.get(lower[i]) || []) {
        if (lower.startsWith(entry.lower, i)) found.add(entry);
      }
    }
    return [...found].sort((a, b) => a.order - b.order);
  }

  function findDocIdByExactAlias(word) {
    return exactAliases.get(word.trim().toLowerCase()) || null;
  }

  // 인라인 문법 파서 + 나무위키식 자동 키워드 하이퍼링크 엔진
  function canLinkDoc(doc) {
    return isDocAccessible(doc);
  }

  function parseInline(text, sourceDocId = currentDocId, checkAccess = true) {
    if (!text) return "";
    const tokens = [];
    const stash = html => {
      const idx = tokens.length;
      tokens.push(html);
      return `\uE000${idx}\uE001`;
    };

    let out = String(text);
    // Existing HTML links and code are opaque; never link inside attributes.
    out = out.replace(/<(a|code|pre)\b[^>]*>[\s\S]*?<\/\1>/gi, stash);
    // Static labels can opt out of automatic links without changing their typography.
    out = out.replace(/<span data-no-autolink>[\s\S]*?<\/span>/gi, stash);
    // Allowlist only known formatting tags; escape literal angle brackets (e.g. <>, <fs_row>).
    out = out.replace(/<(?:br\s*\/?|\/?(?:strong|mark|span|small|em|del)\b[^>]*)>/gi, stash);

    const esc = window.CodeWikiLearning.escape;

    // 1) 수동 명시 링크 [[문서ID|표시이름]] 보호 및 변환
    out = out.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, targetId, label) => {
      const rawId = targetId.trim();
      const id = window.WIKI_DOC_REDIRECTS?.[rawId] || rawId;
      const tabHint = window.WIKI_DOC_REDIRECT_TABS?.[rawId] || "";
      const targetDoc = window.WIKI_DOCS[id];
      const textLabel = label ? label.trim() : targetDoc ? targetDoc.title : rawId;
      const codeLabel = /^`([^`]+)`$/.exec(textLabel);
      const plainLabel = codeLabel ? codeLabel[1] : textLabel;
      const labelHtml = codeLabel ? `<code>${esc(plainLabel)}</code>` : esc(plainLabel);
      const codeClass = codeLabel ? " code-wiki-link" : "";
      if (targetDoc?.track === "ui5" || id === sourceDocId || (checkAccess && targetDoc && !canLinkDoc(targetDoc))) return stash(labelHtml);
      if (!targetDoc) {
        if (window.CodeWikiAuth?.isAdminPreviewMode?.()) return stash(labelHtml);
        return stash(
          `<a href="#missing/${esc(rawId)}" class="wiki-link missing-wiki-link${codeClass}" data-missing-doc="${esc(plainLabel)}" title="아직 미작성된 문서입니다. 클릭하여 추가 건의하기">${labelHtml}</a>`
        );
      }
      return stash(`<a href="#doc/${esc(id)}${tabHint ? "/" + esc(tabHint) : ""}" class="wiki-link${codeClass}" data-doc="${esc(id)}"${tabHint ? ` data-doc-tab="${esc(tabHint)}"` : ""}>${labelHtml}</a>`);
    });

    // 2) 암기 모드 빈칸 토큰 {{키워드}} 보호
    out = out.replace(/\{\{(.+?)\}\}/g, (_, inner) =>
      stash(`<span class="quiz-token" title="클릭하여 정답 확인" tabindex="0" role="button">${esc(inner)}</span>`)
    );

    // 3) 인라인 코드 `코드` 변환 (만약 등록된 T-Code/개념 키워드라면 링크도 함께 연결!)
    out = out.replace(/`([^`]+)`/g, (_, codeStr) => {
      const matchedDocId = findDocIdByExactAlias(codeStr);
      const safeCode = esc(codeStr);
      if (matchedDocId && matchedDocId !== sourceDocId && (!checkAccess || canLinkDoc(window.WIKI_DOCS[matchedDocId]))) {
        return stash(
          `<a href="#doc/${esc(matchedDocId)}" class="wiki-link code-wiki-link" data-doc="${esc(matchedDocId)}"><code>${safeCode}</code></a>`
        );
      }
      return stash(`<code>${safeCode}</code>`);
    });

    // Escape remaining literal HTML characters before injecting generated markup.
    out = esc(out);

    // 4) 평문 속 등록 키워드(aliases) 자동 감지 → 하이퍼링크 연결 (현재 보고 있는 자기 자신 문서는 제외)
    for (const entry of aliasesIn(out)) {
      // Protect the whole term even on its own page, before shorter aliases run.
      out = out.replace(entry.regex, matchedText =>
        stash(entry.docId === sourceDocId || (checkAccess && !canLinkDoc(window.WIKI_DOCS[entry.docId])) ? matchedText :
          `<a href="#doc/${esc(entry.docId)}" class="wiki-link" data-doc="${esc(entry.docId)}">${matchedText}</a>`)
      );
    }

    // 5) 굵은 글씨 및 취소선 메모 적용
    out = out
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/~~(.+?)~~/g, '<del class="wiki-del" title="취소선 메모">$1</del>');

    // 6) 보호해 둔 토큰 복원
    let guard = 0;
    while (out.includes("\uE000") && guard < 5) {
      out = out.replace(/\uE000(\d+)\uE001/g, (_, idx) => tokens[Number(idx)] || "");
      guard++;
    }

    return out;
  }

  // 특정 문서를 참조하는 역링크(Backlinks) 자동 검색 (수동 [[링크]] + 자동 aliases 언급 모두 포함!)
  function computeBacklinks(targetId) {
    if (backlinksIndexed) return backlinks.get(targetId) || [];
    const targetDoc = window.WIKI_DOCS[targetId];
    if (!targetDoc) return [];

    // Derive backlinks from the same inline renderer as the visible content.
    // Metadata, code samples and aliases inside external URLs are not references.
    const inlineValues = doc => {
      const values = [doc.summary, ...Object.values(doc.specs || {}).map(String)];
      const walkNested = node => {
        if (!node) return;
        values.push(node.badge, node.title, node.desc);
        (node.items || []).forEach(item => values.push(item.name, item.sub));
        (node.children || []).forEach(walkNested);
      };
      const walk = block => {
        if (!block || typeof block !== "object") return;
        // Match only the fields passed to parseInline by renderBlock.
        switch (block.type) {
          case "text":
            values.push(...(block.paragraphs || []));
            break;
          case "practice":
            values.push(block.title);
            (block.steps || []).forEach(step => {
              values.push(step.where, step.action, step.detail);
              if (step.flow?.type === "flow") walk(step.flow);
            });
            break;
          case "flow":
            values.push(block.caption);
            (block.steps || []).forEach(step => values.push(step.title, step.desc));
            break;
          case "compare":
            (block.items || []).forEach(item => values.push(item.title, ...(item.points || [])));
            break;
          case "callout":
            values.push(block.title, block.body);
            break;
          case "table":
            values.push(...(block.headers || []));
            (block.rows || []).forEach(row => values.push(...row));
            break;
          case "nested":
            values.push(block.caption);
            walkNested(block.root);
            break;
          case "image":
            values.push(block.badge, block.title, block.caption);
            break;
          case "gallery":
            values.push(block.title);
            (block.items || []).forEach(item => values.push(item.badge, item.caption));
            break;
        }
      };
      (doc.sections || []).forEach(section => (section.blocks || []).forEach(walk));
      return values.filter(Boolean);
    };
    // Documents are immutable after startup. Parse each source once and invert its links.
    for (const doc of documents) {
      if (doc.track === "ui5") continue;
      const targets = new Set();
      for (const value of inlineValues(doc)) {
        for (const match of parseInline(value, doc.id, false).matchAll(/data-doc="([^"]+)"/g)) {
          if (match[1] !== doc.id && window.WIKI_DOCS[match[1]]) targets.add(match[1]);
        }
      }
      for (const id of targets) {
        if (!backlinks.has(id)) backlinks.set(id, []);
        backlinks.get(id).push(doc);
      }
    }
    backlinksIndexed = true;
    return backlinks.get(targetId) || [];
  }

  function renderDateNavigation() {
    const esc = window.CodeWikiLearning.escape;
    let lastWeek = null;
    return (window.WIKI_LESSON_DAYS || []).filter(day => day.track === currentTrack).map(day => {
      const validWeek = Number.isInteger(day.week) && day.week > 0;
      const divider = validWeek && day.week !== lastWeek
        ? '<div class="nav-week-divider" role="separator" aria-label="' + esc(day.week + '주차') + '"><span aria-hidden="true">' + esc(day.week + '주차') + '</span></div>'
        : '';
      if (validWeek) lastWeek = day.week;
      return divider +
        '<a href="#doc/' + esc(day.docId) + '" class="nav-doc-link ' + (day.docId === currentDocId ? 'active' : '') + '" data-doc="' + esc(day.docId) + '" title="' + esc(day.title) + '"><span class="nav-doc-title-text">' + esc(day.title) + '</span></a>';
    }).join('');
  }

  function textbookUnitLabel(doc) {
    if (!doc.textbookParts?.length) return '';
    const grouped = new Map();
    for (const part of doc.textbookParts) {
      const course = part.course || 'BC400';
      if (!grouped.has(course)) grouped.set(course, []);
      grouped.get(course).push(part.unit);
    }
    if (grouped.size === 1 && grouped.has('BC400')) {
      return '교재 Unit ' + grouped.get('BC400').join(' · ');
    }
    return [...grouped.entries()].map(([course, units]) => `${course} Unit ${units.join(' · ')}`).join(' · ');
  }

  function renderTextbookNavLabel(doc) {
    const label = textbookUnitLabel(doc);
    return label ? `<small class="nav-textbook-label">${window.CodeWikiLearning.escape(label)}</small>` : '';
  }

  function renderUnitMetaBanner(doc) {
    if (!doc.unitMeta) return '';
    const esc = window.CodeWikiLearning.escape;
    const m = doc.unitMeta;
    const pending = isDocumentPending(doc);
    const coursePrefix = m.course ? `${m.course} · ` : '';
    const textbookTab = (m.course || 'BC400').toLowerCase();
    const unitPillClass = textbookTab === 'bc400' ? 'is-unit' : 'is-' + esc(textbookTab);
    const textbookLinkLabel = `${m.course || 'BC400'} 교재 목차 →`;
    return `<div class="unit-meta-banner">
      <div class="unit-meta-pills">
        <span class="unit-meta-pill ${unitPillClass}">${esc(coursePrefix)}Unit ${esc(m.number)} · p. ${esc(m.page)}</span>
        <span class="unit-meta-pill">Lesson ${esc(m.lessonCount)}개</span>
        ${m.exerciseRange ? `<span class="unit-meta-pill is-exercise">${esc(m.exerciseRange)}</span>` : ''}
        ${m.dates ? `<span class="unit-meta-pill is-dates">수업일 ${esc(m.dates)}</span>` : (pending ? '<span class="unit-meta-pill is-pending">수업 예정 · 준비 중</span>' : '')}
      </div>
      <a href="#doc/abap-textbook/${esc(textbookTab)}" class="unit-meta-link wiki-link" data-doc="abap-textbook" data-doc-tab="${esc(textbookTab)}" data-doc-term="${esc(doc.title)}">${esc(textbookLinkLabel)}</a>
    </div>`;
  }

  function renderTextbookReferences(doc) {
    if (doc.hideTextbookReferences || doc.unitMeta || !doc.textbookParts?.length) return '';
    const esc = window.CodeWikiLearning.escape;
    const courses = [...new Set(doc.textbookParts.map(part => part.course || 'BC400'))];
    const textbookLinks = courses.map(course => {
      const tab = esc(course.toLowerCase());
      return `<a href="#doc/abap-textbook/${tab}" class="wiki-link" data-doc="abap-textbook" data-doc-tab="${tab}">${esc(course)} 교재 목차 보기</a>`;
    }).join(' · ');
    return `<details class="textbook-references">
      <summary>${esc(textbookUnitLabel(doc))}<span class="textbook-reference-hint">Lesson · 페이지 보기</span></summary>
      <div class="textbook-reference-body">
        ${doc.textbookParts.map(part => `<div class="textbook-reference-unit">
          <h3>Unit ${esc(part.unit)}: ${esc(part.title)}</h3>
          <ul>${part.entries.map(entry => `<li><span>${esc(entry.title)}</span><span class="textbook-page">p. ${esc(entry.page)}</span></li>`).join('')}</ul>
        </div>`).join('')}
        ${textbookLinks}
      </div>
    </details>`;
  }

  function syncSqlSidebarActive(modeId = null) {
    const isSql = currentDocId === 'abap-sql-guide';
    const sqlDoc = window.WIKI_DOCS?.['abap-sql-guide'];
    const activeMode = isSql
      ? (modeId || activeDocModes.get('abap-sql-guide') || sqlDoc?.defaultSyntaxMode || 'new')
      : null;
    document.querySelectorAll('.sb-sql-mode-link[data-doc-mode]').forEach(el => {
      el.classList.toggle('active', Boolean(isSql && el.dataset.docMode === activeMode));
    });
  }

  function syncSidebarTabs() {
    document.querySelectorAll('.sb-doc-tab-link[data-doc-tab]').forEach(link => {
      const docId = link.dataset.doc;
      const active = currentDocId === docId && link.dataset.docTab === (activeDocTabs.get(docId) || window.WIKI_DOCS[docId]?.defaultTab);
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  function syncProgramReviewSidebar() {
    window.CodeWikiProgramReview?.syncSidebar();
    document.querySelectorAll('#sbProgramReviewGroup .nav-doc-link[data-doc]').forEach(link => {
      const active = link.dataset.doc === currentDocId;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }

  // 좌측 고정 사이드바 렌더링 (불필요한 빈 요소 자동 숨김)
  function renderNavigation() {
    document.getElementById('sbScheduleItem')?.classList.toggle('active', currentDocId === 'education-schedule');
    syncSidebarTabs();
    syncProgramReviewSidebar();
    syncSqlSidebarActive();
    document.getElementById('sbTextbookItem')?.classList.toggle('active', currentDocId === 'abap-textbook');
    for (const id of ['sbErrorGuideItem', 'sbScreenElementsItem']) {
      const link = document.getElementById(id);
      if (!link) continue;
      const active = currentDocId === link.dataset.doc;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    syncTrackChrome();

    const homeId = getHomeDocId(currentTrack);
    if (sbHomeItem) {
      sbHomeItem.classList.toggle("active", currentDocId === homeId);
    }
    renderCategoryNavigation();
  }

  function renderCategoryNavigation() {
    const esc = window.CodeWikiLearning.escape;
    const navigationView = sidebarPrefs.byDate() ? 'date' : 'topic';
    const allDocs = Object.values(window.WIKI_DOCS).filter(
      d => (d.track || "abap") === currentTrack
    );
    const trackCategories = (window.WIKI_CATEGORIES || []).filter(
      c => (c.track || "abap") === currentTrack
    );

    document.querySelectorAll('[data-nav-view]').forEach(button => {
      const selected = button.dataset.navView === navigationView;
      button.setAttribute('aria-pressed', String(selected));
      button.onclick = () => {
        sidebarPrefs.save('byDate', button.dataset.navView === 'date');
        renderCategoryNavigation();
      };
    });
    categoryNav.innerHTML = (navigationView === 'date' ? renderDateNavigation() : '') + trackCategories
      .filter(cat => navigationView !== 'date' || (cat.id !== `${currentTrack}-curriculum` && !defaultCategories.has(cat.id)))
      .map(cat => {
        const docsInCat = allDocs.filter(d => d.categoryId === cat.id);
        const renderNavRow = d => {
          const pending = isDocumentPending(d);
          const labelTitle = d.unitMeta ? d.unitMeta.koTitle : d.title;
          const course = d.unitMeta?.course;
          const badgeClass = course && course !== 'BC400' ? ' is-' + esc(course.toLowerCase()) : '';
          const tooltip = d.unitMeta && d.unitMeta.koTitle !== d.unitMeta.enTitle ? `${d.title} (${d.unitMeta.enTitle})` : d.title;
          const unitDetail = d.unitMeta
            ? `p. ${d.unitMeta.page}${d.unitMeta.exerciseRange ? ` · ${d.unitMeta.exerciseRange}` : (d.unitMeta.lessonCount ? ` · Lesson ${d.unitMeta.lessonCount}개` : "")}`
            : "";
          const subMeta = d.unitMeta
            ? `<small class="nav-textbook-label">${esc(unitDetail)}${pending ? ' <span class="pending-doc-badge">준비 중</span>' : ""}</small>`
            : renderTextbookNavLabel(d);
          const titlePending = !d.unitMeta && pending ? ' <small class="pending-doc-badge">준비 중</small>' : "";
          return `
            <a href="#doc/${esc(d.id)}" class="nav-doc-link ${d.id === currentDocId ? "active" : ""}" data-doc="${esc(d.id)}" title="${esc(tooltip)}">
              ${d.stepNum ? `<span class="step-num-badge${badgeClass}">${esc(d.stepNum)}</span>` : ""}
              <span class="nav-doc-title-text"><span class="nav-doc-title-main">${esc(labelTitle)}${titlePending}</span>${subMeta}</span>
            </a>`;
        };
        const hasActiveChild = docsInCat.some(d => d.id === currentDocId);
        const isOpen = sidebarPrefs.get('category:' + cat.id, defaultCategories.has(cat.id) || hasActiveChild);

        return `
          <div class="sb-folder-group ${isOpen ? "open" : ""}">
            <button type="button" class="sb-folder-row ${hasActiveChild ? "has-active" : ""}" data-toggle-cat="${esc(cat.id)}" aria-expanded="${isOpen}">
              <svg class="sb-folder-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
              </svg>
              <span class="sb-folder-name">${esc(cat.name)}</span>
              ${
                docsInCat.length > 0
                  ? `<svg class="sb-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="9 18 15 12 9 6"></polyline>
                     </svg>`
                  : ""
              }
            </button>
            ${
              isOpen && docsInCat.length > 0
                ? `
              <div class="sb-folder-children">
                ${docsInCat.map(renderNavRow).join("")}
              </div>
            `
                : ""
            }
          </div>
        `;
      })
      .join("");

    syncMenuLocks();
    categoryNav.querySelectorAll("[data-toggle-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        const catId = btn.getAttribute("data-toggle-cat");
        sidebarPrefs.save('category:' + catId, btn.getAttribute('aria-expanded') !== 'true');
        renderCategoryNavigation();
        categoryNav.querySelector(`[data-toggle-cat="${catId}"]`)?.focus({ preventScroll: true });
      });
    });

  }

  function renderEditorCode(raw, abap = true, numbered = true) {
    const escape = value => value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const keywords = renderEditorCode._kw || (renderEditorCode._kw = new Set(('REPORT PROGRAM MESSAGE-ID DATA TYPES TYPE TYPE-POOLS LIKE VALUE CONSTANTS CLEAR WRITE COLOR COL_TOTAL RIGHT-JUSTIFIED EDIT MASK PARAMETERS MATCHCODE LISTBOX VISIBLE SELECT-OPTIONS OBLIGATORY MEMORY LOWER CHECK CHECKBOX RADIOBUTTON MODIF SIGN OPTION NO-EXTENSION NO INTERVALS BLOCK FRAME TITLE COMMENT PUSHBUTTON TABBED LINES TAB USER-COMMAND HELP-REQUEST VALUE-REQUEST RANGE FOR IN INITIALIZATION TABLES START-OF-SELECTION END-OF-SELECTION LOAD-OF-PROGRAM AT SELECTION-SCREEN OUTPUT INPUT PROCESS BEFORE AFTER MODULE ENDMODULE SCREEN SET GET PARAMETER ID CURSOR STARTING ENDING EXIT-COMMAND PF-STATUS EXCLUDING TITLEBAR LEAVE CASE WHEN OTHERS ENDCASE CHAIN ENDCHAIN FIELD REQUEST CHAIN-INPUT CHAIN-REQUEST CONTROLS TABSTRIP SUBSCREEN INCLUDING BEGIN OF END INCLUDE TABLE LINE STANDARD SORTED HASHED KEY UNIQUE NON-UNIQUE APPEND INSERT ACCEPTING DUPLICATE KEYS READ MODIFY UPDATE TRANSPORTING ASSIGNING FIELD-SYMBOL DELETE ADJACENT DUPLICATES COMPARING SORT ASCENDING DESCENDING CORRESPONDING FIELDS GROUP AS COUNT SUM AVG MIN MAX ORDER HAVING JOIN LEFT OUTER INNER ON IF ELSE ELSEIF ENDIF DO TIMES ENDDO WHILE ENDWHILE LOOP AT ENDLOOP EXIT CONTINUE RETURN MOD DIV IS NOT INITIAL AND OR BETWEEN CA CS NE EQ CONCATENATE INTO SEPARATED BY FORM ENDFORM PERFORM USING CHANGING SELECT SINGLE BYPASSING BUFFER FROM WHERE ENDSELECT SUBMIT VIA EXPORT IMPORT FREE CALL TRANSACTION MODE MESSAGES FUNCTION METHOD CLASS DEFINITION IMPLEMENTATION PUBLIC PRIVATE PROTECTED SECTION METHODS CLASS-METHODS CLASS-DATA READ-ONLY RECEIVING ADD EVENT EVENTS CLASS-EVENTS RAISE HANDLER ACTIVATION ALL ENTRIES INSTANCES ENDMETHOD ENDCLASS CREATE OBJECT REF TO IMPORTING EXPORTING RETURNING EXCEPTIONS TRY CATCH ENDTRY MESSAGE WITH LENGTH DECIMALS DEFAULT MOVE TRANSLATE CONDENSE ULINE UP ROWS PRIMARY BASE INHERITING').split(' ')));
    const tokens = /'(?:''|[^'])*'|`[^`]*`|\|[^|]*\||".*$|[a-zA-Z_][a-zA-Z0-9_-]*|[^a-zA-Z_'`|"&<>]+|[&<>]/g;
    const isString = token => ["'", '`', '|'].includes(token[0]);
    const comment = (text, note = false) =>
      '<span class="sap-code-comment' + (note ? ' sap-code-note' : '') + '">' + escape(text) + '</span>';

    function renderStarComment(line) {
      // Keep disabled ABAP on the code grid, including Korean string literals.
      if (!/[가-힣]/.test(line)) return comment(line);
      for (const [token] of line.matchAll(tokens)) {
        if (isString(token) || !/[가-힣]/.test(token)) continue;
        if (!token.startsWith('"')) return comment(line, true);
        // Some component rows have a quoted field name before the explanation.
        const start = line.length - token.length + token.lastIndexOf('"', token.search(/[가-힣]/));
        return comment(line.slice(0, start)) + comment(line.slice(start), true);
      }
      return comment(line);
    }

    return String(raw).split('\n').map((line,i) => {
      let body = escape(line);
      if (abap) {
        if (line.startsWith('*')) body = renderStarComment(line);
        else body = line.replace(tokens, token => {
          if (token.startsWith('"')) return comment(token, /[가-힣]/.test(token));
          const kind = isString(token) ? 'string' : keywords.has(token.toUpperCase()) ? 'keyword' : '';
          return kind ? '<span class="sap-code-' + kind + '">' + escape(token) + '</span>' : escape(token);
        });
      }
      return numbered
        ? '<span class="sap-code-line"><span class="sap-code-number" aria-hidden="true">' + (i+1) + '</span><span class="sap-code-source">' + body + '</span></span>'
        : '<span class="sap-code-line"><span class="sap-code-source">' + body + '</span></span>';
    }).join('\n');
  }

  // 개별 블록(Block) 렌더러 (8종 블록 지원: practice 따라하기 블록 포함)
  function renderBlock(block, blockIdx, sectionBlockIndex = null) {
    const esc = window.CodeWikiLearning.escape;
    // Keep anchors on existing roots: extra wrappers would change flow/table layouts.
    const targetAttr = Number.isInteger(sectionBlockIndex) ? ` data-doc-block="${sectionBlockIndex}"` : "";
    switch (block.type) {
      case "text":
        return (block.paragraphs || [])
          .map(p => `<p class="block-p"${targetAttr}>${parseInline(p)}</p>`)
          .join("");

      case "practice":
        return `
          <div class="block-practice"${targetAttr}>
            ${block.title ? `<div class="practice-header">🖥️ ${parseInline(block.title)}</div>` : ""}
            <div class="practice-steps">
              ${(block.steps || [])
                .map(
                  st => `
                <div class="practice-step-row">
                  <div class="practice-step-num">${esc(st.step)}</div>
                  <div class="practice-step-body">
                    ${st.where ? `<span class="flow-step-badge practice-step-where">${parseInline(st.where)}</span>` : ""}
                    <div class="practice-step-action">${parseInline(st.action)}</div>
                    ${st.detail ? `<div class="practice-step-detail">${parseInline(st.detail)}</div>` : ""}
                    ${st.flow?.type === "flow" ? renderBlock(st.flow, blockIdx) : ""}
                  </div>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        `;

      case "flow":
        return `
          <div class="block-flow"${targetAttr}>
            ${block.caption ? `<div class="flow-caption">${parseInline(block.caption)}</div>` : ""}
            <div class="flow-steps-row">
              ${(block.steps || [])
                .map(
                  (st, i, arr) => `
                  <div class="flow-step-card">
                    ${st.badge ? `<span class="flow-step-badge">${esc(st.badge)}</span>` : ""}
                    <div class="flow-step-title">${parseInline(st.title)}</div>
                    <div class="flow-step-desc">${parseInline(st.desc)}</div>
                  </div>
                  ${i < arr.length - 1 ? `<div class="flow-arrow">→</div>` : ""}
                `
                )
                .join("")}
            </div>
          </div>
        `;

      case "compare":
        return `
          <div class="block-compare-grid"${targetAttr}>
            ${(block.items || [])
              .map(
                item => `
                <div class="compare-card">
                  ${item.tag ? `<div class="compare-card-tag">${esc(item.tag)}</div>` : ""}
                  <div class="compare-card-title">${parseInline(item.title)}</div>
                  <ul class="compare-point-list">
                    ${(item.points || []).map(pt => `<li>${parseInline(pt)}</li>`).join("")}
                  </ul>
                </div>
              `
              )
              .join("")}
          </div>
        `;

      case "callout": {
        const style = /^[a-z-]+$/.test(block.style || "") ? block.style : "tip";
        return `
          <div class="block-callout type-${style}"${targetAttr}>
            <div class="callout-title">${parseInline(block.title)}</div>
            <div class="callout-body">${parseInline(block.body)}</div>
          </div>
        `;
      }

      case "table":
        return `
          <div class="block-table-wrap"${targetAttr}>
            <table class="toss-table">
              <thead>
                <tr>
                  ${(block.headers || []).map(h => `<th>${parseInline(h)}</th>`).join("")}
                </tr>
              </thead>
              <tbody>
                ${(block.rows || [])
                  .map(
                    row => `
                  <tr>
                    ${row.map((cell, col) => block.rowHeaders && col === 0 ? `<th scope="row">${parseInline(cell)}</th>` : `<td>${parseInline(cell)}</td>`).join("")}
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `;

      case "code":
        return `
          <div class="block-code-wrap"${targetAttr}>
            <div class="code-top-bar">
              <span>${esc(block.label || "ABAP Code")}</span>
              <button class="copy-code-btn" data-code="${encodeURIComponent(block.code || "")}">복사</button>
            </div>
            ${block.example ? '<div class="code-example-meta"><span>' + esc(block.example.kind) + '</span><span>' + esc(block.example.verification) + '</span></div>' : ''}
            <pre><code>${renderEditorCode(block.code || '', currentTrack === 'abap')}</code></pre>
            ${block.example ? '<details class="code-example-guide"><summary>실행 방법 · 예상 결과</summary><p>' + esc(block.example.placement) + '</p>' +
              (block.example.requirements ? '<p>' + esc(block.example.requirements) + '</p>' : '') +
              '<dl><dt>입력 예시</dt><dd>' + esc(block.example.input || '코드에 지정된 값') + '</dd><dt>예상 결과</dt><dd>' + esc(block.example.expected || '변수의 변화를 디버거에서 확인하세요.') + '</dd></dl></details>' : ''}
          </div>
        `;

      case "widget":
        return `<div class="block-widget-slot"${targetAttr} data-widget-id="${esc(block.widgetId)}" id="widget-slot-${blockIdx}"></div>`;

      case "nested": {
        const renderLayer = (node, depth) => {
          if (!node) return "";
          return `
            <div class="nested-box depth-${Math.min(depth, 4)}">
              <div class="nested-header">
                <div class="nested-title-group">
                  ${node.badge ? `<span class="nested-badge">${parseInline(node.badge)}</span>` : ""}
                  <span class="nested-title">${parseInline(node.title)}</span>
                </div>
                ${node.code ? `<span class="tcode-pill-badge">${esc(node.code)}</span>` : ""}
              </div>
              ${node.desc ? `<div class="nested-desc">${parseInline(node.desc)}</div>` : ""}
              ${node.snippet ? `<pre class="nested-abap-pre"><code>${renderEditorCode(node.snippet, true, false)}</code></pre>` : ""}
              ${
                node.items && node.items.length > 0
                  ? `
                <div class="nested-items-grid${node.layout === "stack" ? " layout-stack" : node.layout === "wide" ? " layout-wide" : ""}">
                  ${node.items
                    .map(
                      it => `
                    <div class="nested-leaf-chip">
                      <span class="nested-leaf-name">${parseInline(it.name)}${it.example ? ` <code>${esc(it.example)}</code>` : ""}</span>
                      ${it.sequence?.length ? `<ol class="nested-leaf-sequence" aria-label="선언 순서">${it.sequence.map(value => `<li><code>${esc(value)}</code></li>`).join("")}</ol>` : ""}
                      ${it.sub ? `<span class="nested-leaf-sub">${parseInline(it.sub)}</span>` : ""}
                      ${it.snippet ? `<pre class="nested-abap-pre"><code>${renderEditorCode(it.snippet, true, false)}</code></pre>` : ""}
                    </div>
                  `
                    )
                    .join("")}
                </div>
              `
                  : ""
              }
              ${(node.children || []).map(child => renderLayer(child, depth + 1)).join("")}
            </div>
          `;
        };

        return `
          <div class="block-nested-wrap"${targetAttr}>
            ${block.caption ? `<div class="nested-caption">${parseInline(block.caption)}</div>` : ""}
            ${renderLayer(block.root, 0)}
          </div>
        `;
      }

      case "image": {
        const header = (block.badge ? `<span class="figure-badge">${parseInline(block.badge)}</span>` : "") +
          (block.title ? `<span class="figure-title">${parseInline(block.title)}</span>` : "");
        return renderGuideFigure(block, header, `block-figure${block.compact ? " is-compact" : ""}`, targetAttr);
      }

      case "gallery": {
        const figures = (block.items || []).map(item => {
          const header = item.badge ? `<span class="figure-badge">${parseInline(item.badge)}</span>` : "";
          return renderGuideFigure({ ...item, title: "" }, header, "block-figure gallery-item");
        }).join("");
        if (!figures) return "";
        const colsClass = block.columns === 3 ? " cols-3" : block.columns === 1 ? " cols-1" : "";
        return `
          <div class="block-gallery-wrap"${targetAttr}>
            ${block.title ? `<div class="gallery-header">${parseInline(block.title)}</div>` : ""}
            <div class="block-gallery${colsClass}">${figures}</div>
          </div>
        `;
      }

      default:
        return "";
    }
  }

  // Only published guide captures can be shown; any other path renders nothing.
  function renderGuideFigure(image, header, className, attrs = "") {
    const src = image?.src;
    if (typeof src !== "string" || !/^assets\/guides\/[a-z0-9][a-z0-9._-]*\.(?:png|jpe?g|webp)$/i.test(src)) return "";
    const { escape: esc, plain } = window.CodeWikiLearning;
    const caption = image.caption || image.title || "";
    const alt = esc(image.alt || plain(caption || "SAP GUI 화면"));
    return `
      <figure class="${className}"${attrs}>
        ${header ? `<div class="figure-header">${header}</div>` : ""}
        <button type="button" class="figure-zoom-trigger" data-lightbox-src="${esc(src)}" data-lightbox-caption="${esc(plain(caption))}" aria-label="${alt} 크게 보기">
          <img src="${esc(src)}" alt="${alt}" loading="lazy" decoding="async" />
          <span class="figure-zoom-hint" aria-hidden="true">크게 보기</span>
        </button>
        ${image.caption ? `<figcaption class="figure-caption">${parseInline(image.caption)}</figcaption>` : ""}
      </figure>
    `;
  }

  // 메인 문서 렌더링
  const activeDocTabs = new Map();
  const activeDocModes = new Map();

  function resolveSyntaxMode(doc) {
    const modes = doc.syntaxModes || [];
    const known = id => modes.some(mode => mode.id === id);
    return [activeDocModes.get(doc.id), doc.defaultSyntaxMode].find(known) || modes[0]?.id || null;
  }

  function renderDocumentIntro(doc) {
    const esc = window.CodeWikiLearning.escape;
    const hasMetaTop = !doc.hideIntro && Boolean(doc.categoryId || doc.stepNum || doc.tcodes?.length);
    return `
      ${
        hasMetaTop
          ? `
        <div class="article-top-meta">
          <div style="display:flex; align-items:center; gap:8px;">
            ${doc.categoryId ? `<span class="category-crumb">${esc(getCategoryName(doc.categoryId))}</span>` : ""}
            ${doc.stepNum ? `<span class="tcode-pill-badge">${esc(doc.stepNum)}</span>` : ""}
          </div>
          <div class="tcode-badge-row">
            ${(doc.tcodes || [])
              .map(tc => {
                const tcDocId = findDocIdByExactAlias(tc);
                if (tcDocId && tcDocId !== doc.id) {
                  return `<a href="#doc/${esc(tcDocId)}" class="tcode-pill-badge wiki-link" data-doc="${esc(tcDocId)}" style="text-decoration:none;">${esc(tc)}</a>`;
                }
                return `<span class="tcode-pill-badge">${esc(tc)}</span>`;
              })
              .join("")}
          </div>
        </div>
      `
          : ""
      }

      ${doc.headerNotice && !doc.hideIntro ? '<div class="article-title-row">' : ''}
      <h1 class="${doc.hideIntro ? "visually-hidden" : "article-main-title"}">${esc(doc.title)}</h1>
      ${doc.headerNotice && !doc.hideIntro ? `
        <button type="button" class="article-help-btn" data-header-notice aria-haspopup="dialog" aria-controls="articleHelpDialog">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/></svg>
          <span>${esc(doc.headerNotice.label)}</span><span class="article-help-arrow" aria-hidden="true">→</span>
        </button>
      </div>
      <dialog id="articleHelpDialog" class="article-help-dialog" aria-labelledby="articleHelpTitle" aria-describedby="articleHelpMessage">
        <h2 id="articleHelpTitle">${esc(doc.headerNotice.label)}</h2>
        <p id="articleHelpMessage">${esc(doc.headerNotice.message)}</p>
        <button type="button" class="toss-chip-btn" data-header-notice-close autofocus>확인</button>
      </dialog>` : ''}
      ${doc.hideIntro ? "" : `
        ${doc.subtitle ? `<div class="article-subtitle">${esc(doc.subtitle)}</div>` : `<div style="margin-bottom:20px;"></div>`}
        ${renderUnitMetaBanner(doc)}
        ${renderTextbookReferences(doc)}
      `}

      ${
        doc.summary && !doc.hideIntro
          ? `
        <div class="summary-hero-box">
          <div class="summary-hero-text">${parseInline(doc.summary)}</div>
        </div>
      `
          : ""
      }
    `;
  }

  function renderSyntaxSwitch(doc, initialMode) {
    if (!doc.syntaxModes?.length) return "";
    const esc = window.CodeWikiLearning.escape;
    return `
        <div class="doc-syntax-panel" id="docSyntaxPanel" data-syntax-mode="${esc(initialMode)}">
          <div class="doc-syntax-header">
            <div class="doc-syntax-switch" role="tablist" aria-label="${esc(doc.title)} 탭 선택">
              ${doc.syntaxModes
                .map(
                  mode => `<a class="doc-syntax-btn" role="tab" id="docSyntax-${esc(mode.id)}" data-doc-mode="${esc(mode.id)}" aria-selected="false" tabindex="-1"><span class="doc-syntax-label">${esc(mode.label)}</span>${mode.badge ? `<span class="doc-syntax-badge">${esc(mode.badge)}</span>` : ""}</a>`
                )
                .join("")}
            </div>
            <span class="doc-syntax-current" id="docSyntaxCurrent"></span>
          </div>
          <p class="doc-syntax-desc" id="docSyntaxDesc"></p>
        </div>
        ${doc.syntaxModes
          .filter(m => m.widgetId)
          .map(m => `<div class="doc-mode-widget-panel" role="tabpanel" aria-labelledby="docSyntax-${esc(m.id)}" data-mode-panel="${esc(m.id)}" data-lazy-widget-id="${esc(m.widgetId)}" hidden></div>`)
          .join("")}
      `;
  }

  function renderSectionTabs(doc, sections) {
    if (!doc.sectionTabs?.length || doc.sidebarTabs) return "";
    const esc = window.CodeWikiLearning.escape;
    const hasCardTabs = doc.sectionTabStyle === 'cards';
    return `
        <div class="doc-tab-shell${hasCardTabs ? ' is-card-tabs' : ''}">
          <div class="doc-tab-bar" role="tablist" aria-label="${esc(doc.title)} 주제 탭">
            ${doc.hideAllTab ? "" : `<a class="doc-tab-btn" role="tab" id="docTab-all" data-doc-tab="all" aria-selected="false" tabindex="-1"><span class="doc-tab-label">전체 보기</span><span class="doc-tab-count">${sections.filter(sec => sec.tab).length || sections.length}</span></a>`}
            ${doc.sectionTabs
              .map(tab => {
                const count = sections.filter(sec => sec.tab === tab.id).length;
                const kindClass = tab.kind ? ` kind-${esc(tab.kind)}` : "";
                const pendingClass = tab.pending ? " is-pending" : "";
                if (hasCardTabs) {
                  const iconPath = tab.icon === 'alert'
                    ? '<path d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20h15.8a2 2 0 0 0 1.7-2.5L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/>'
                    : '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m9 9-3 3 3 3m6-6 3 3-3 3"/>';
                  return `<a class="doc-tab-btn${pendingClass}" role="tab" id="docTab-${esc(tab.id)}" data-doc-tab="${esc(tab.id)}" aria-label="${esc(tab.label)}"${tab.desc ? ` aria-describedby="docTabDesc-${esc(tab.id)}"` : ''} aria-selected="false" tabindex="-1">
                    <span class="doc-tab-card-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPath}</svg></span>
                    <span class="doc-tab-card-body">
                      ${tab.eyebrow ? `<span class="doc-tab-card-eyebrow">${esc(tab.eyebrow)}</span>` : ''}
                      <span class="doc-tab-label">${esc(tab.label)}</span>
                      ${tab.desc ? `<span class="doc-tab-card-description" id="docTabDesc-${esc(tab.id)}">${esc(tab.desc)}</span>` : ''}
                      ${tab.hideCount ? '' : `<span class="doc-tab-count">${count}</span>`}
                    </span>
                    <span class="doc-tab-card-check" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 8 3 3 5-6"/></svg></span>
                  </a>`;
                }
                return `<a class="doc-tab-btn${pendingClass}" role="tab" id="docTab-${esc(tab.id)}" data-doc-tab="${esc(tab.id)}" aria-selected="false" tabindex="-1">${tab.badge ? `<span class="doc-tab-kind${kindClass}${pendingClass}">${esc(tab.badge)}</span>` : ""}<span class="doc-tab-label">${esc(tab.label)}</span>${tab.hideCount ? "" : `<span class="doc-tab-count">${count}</span>`}</a>`;
              })
              .join("")}
          </div>
          <p class="doc-tab-desc" id="docTabDesc"></p>
        </div>
      `;
  }

  function renderSections(doc, sections, initialMode) {
    const esc = window.CodeWikiLearning.escape;
    const hasSectionTabs = Boolean(doc.sectionTabs?.length);
    const hasSyntaxModes = Boolean(doc.syntaxModes?.length);
    let widgetCounter = 0;
    return `
      <div class="doc-sections-wrap"${hasSectionTabs ? (doc.sidebarTabs ? ` role="region" aria-label="${esc(doc.title)}"` : ' role="tabpanel" id="docTabPanel"') : ""}${hasSyntaxModes ? ` data-active-mode="${esc(initialMode)}"` : ""}>
        ${
          sections.length === 0
            ? `
          <div style="padding:48px 20px; text-align:center; color:var(--text-muted); font-size:13.5px;">
            본문 준비 중입니다.
          </div>
        `
            : sections
                .map(
                  (sec, sIdx) => {
                    const secMode = sec.mode || "both";
                    const modePill = hasSyntaxModes
                      ? `<span class="doc-sec-mode-pill mode-${esc(secMode)}">${esc(secMode === "both" ? "공통" : (doc.syntaxModes.find(mode => mode.id === secMode)?.label || secMode))}</span>`
                      : "";
                    const unitPill = (sec.badge || sec.page)
                      ? `<span class="doc-sec-unit-pill${sec.kind === "exercise" ? " is-exercise" : ""}">${esc([sec.badge, sec.page].filter(Boolean).join(" · "))}</span>`
                      : "";
                    return `
          <section class="doc-section" id="sec-${sIdx + 1}"${sec.tab ? ` data-section-tab="${esc(sec.tab)}"` : ""}${hasSyntaxModes ? ` data-section-mode="${esc(secMode)}"` : ""}>
            <h2 class="${sec.hideTitle ? "visually-hidden" : "doc-sec-title"}">
              ${doc.hideSectionNumbers ? "" : `<span class="doc-sec-num">${sIdx + 1}.</span>`}
              ${unitPill}
              <span>${esc(sec.title)}</span>
              ${modePill}
            </h2>
            ${!(sec.blocks || []).length ? `<p class="pending-section-note">${esc(sec.pendingNote || "준비 중 · 본문을 작성하고 있습니다.")}</p>` : ""}
            ${(sec.blocks || [])
              .map((b, bIdx) => {
                widgetCounter++;
                return renderBlock(b, widgetCounter, bIdx);
              })
              .join("")}
            ${sec.tocAfter ? '<div data-section-toc-slot></div>' : ""}
          </section>
        `;
                  }
                )
                .join("")
        }
      </div>
    `;
  }

  // Tab, syntax-mode and TOC state for the document currently in the article.
  function mountDocumentViews(doc, sections, initialMode) {
    const hasSectionTabs = Boolean(doc.sectionTabs?.length);
    const hasSyntaxModes = Boolean(doc.syntaxModes?.length);
    const syntaxModeMap = new Map((doc.syntaxModes || []).map(mode => [mode.id, mode]));
    const tabButtons = [...articleContainer.querySelectorAll(".doc-tab-btn[data-doc-tab]")];
    const modeButtons = [...articleContainer.querySelectorAll(".doc-syntax-btn[data-doc-mode]")];
    const modePanels = [...articleContainer.querySelectorAll(".doc-mode-widget-panel[data-mode-panel]")];
    const sectionNodes = [...articleContainer.querySelectorAll(".doc-section")];
    const tabShell = articleContainer.querySelector(".doc-tab-shell");
    const sectionsWrap = articleContainer.querySelector(".doc-sections-wrap");
    const tabDesc = document.getElementById("docTabDesc");
    const tabPanel = document.getElementById("docTabPanel");
    const syntaxPanel = document.getElementById("docSyntaxPanel");
    const syntaxCurrent = document.getElementById("docSyntaxCurrent");
    const syntaxDesc = document.getElementById("docSyntaxDesc");
    const tabMap = hasSectionTabs ? new Map(doc.sectionTabs.map(t => [t.id, t])) : new Map();
    const allowAllTab = !doc.hideAllTab;
    const defaultTabId = hasSectionTabs
      ? ((allowAllTab && doc.defaultTab === "all") || tabMap.has(doc.defaultTab) ? doc.defaultTab : doc.sectionTabs[0].id)
      : "all";

    let currentMode = initialMode;
    let currentTab = hasSectionTabs
      ? (activeDocTabs.has(doc.id) && ((allowAllTab && activeDocTabs.get(doc.id) === "all") || tabMap.has(activeDocTabs.get(doc.id)))
          ? activeDocTabs.get(doc.id)
          : defaultTabId)
      : "all";

    const matchesMode = (secMode, modeId) => !hasSyntaxModes || !secMode || secMode === "both" || secMode === modeId;

    const enabledTab = (tab, mode) => window.CodeWikiTelemetry?.isMenuEnabled?.(doc.id, tab, mode) !== false;
    const firstEnabledTab = mode => doc.sectionTabs?.find(tab => enabledTab(tab.id, mode))?.id;
    const tabForMode = (id, mode) => enabledTab(id, mode) ? id : firstEnabledTab(mode);
    const syncTocVisibility = () => {
      if (!tocList) return;
      if (!doc.filterTocByTab) {
        tocList.querySelectorAll(".toc-link").forEach(link => {
          const target = document.getElementById(link.getAttribute("data-target"));
          link.hidden = !enabledTab(target?.dataset.sectionTab, currentMode);
        });
        return;
      }
      const inlineTocSlot = sectionNodes.filter(sec => !sec.hidden)
        .map(sec => sec.querySelector('[data-section-toc-slot]')).find(Boolean);
      const tocTarget = inlineTocSlot || document.getElementById("documentTocSlot");
      if (tocCardWrap && tocTarget && tocCardWrap.parentElement !== tocTarget) {
        tocTarget.append(tocCardWrap);
      }
      tocList.querySelectorAll(".toc-link").forEach(link => {
        const targetEl = document.getElementById(link.getAttribute("data-target"));
        link.hidden = Boolean(targetEl?.hidden);
      });
    };

    const applyDocView = (nextTabId, nextModeId, focusEl = null, push = false) => {
      closeWikiPreview();
      let activeModeMeta = null;
      const requestedTab = (allowAllTab && nextTabId === "all") || tabMap.has(nextTabId) ? nextTabId : defaultTabId;
      if (hasSyntaxModes) {
        const modeAvailable = mode => enabledTab(null, mode.id) && (mode.widgetId || !hasSectionTabs || firstEnabledTab(mode.id));
        currentMode = syntaxModeMap.has(nextModeId) ? nextModeId : initialMode;
        if (!modeAvailable(syntaxModeMap.get(currentMode))) currentMode = doc.syntaxModes.find(modeAvailable)?.id;
        if (!currentMode) return navigateTo("welcome-abap");
        activeDocModes.set(doc.id, currentMode);
        activeModeMeta = syntaxModeMap.get(currentMode);
        if (!activeModeMeta.widgetId) currentTab = tabForMode(requestedTab, currentMode);
        if (syntaxPanel) syntaxPanel.dataset.syntaxMode = currentMode;
        if (sectionsWrap) sectionsWrap.dataset.activeMode = currentMode;
        modeButtons.forEach(btn => {
          btn.hidden = !modeAvailable(syntaxModeMap.get(btn.dataset.docMode));
          btn.href = "#doc/" + documentPath(doc, tabForMode(currentTab, btn.dataset.docMode), btn.dataset.docMode);
          const active = btn.dataset.docMode === currentMode;
          btn.classList.toggle("active", active);
          btn.setAttribute("aria-selected", String(active));
          btn.tabIndex = active ? 0 : -1;
          if (active && focusEl === "mode") btn.focus();
        });
        if (syntaxCurrent && activeModeMeta) {
          syntaxCurrent.textContent = `현재 화면 · ${activeModeMeta.bannerTitle || activeModeMeta.label}`;
        }
        if (syntaxDesc && activeModeMeta) {
          syntaxDesc.textContent = activeModeMeta.desc || "";
        }
        if (doc.id === "abap-sql-guide") syncSqlSidebarActive(currentMode);
      }

      const isWidgetMode = Boolean(activeModeMeta?.widgetId);
      modePanels.forEach(panel => {
        const active = isWidgetMode && panel.dataset.modePanel === currentMode;
        panel.hidden = !active;
        if (active && !panel.dataset.widgetMounted) {
          const wId = panel.dataset.lazyWidgetId;
          if (window.WIKI_WIDGETS && typeof window.WIKI_WIDGETS[wId] === "function") {
            panel.dataset.widgetMounted = "1";
            window.WIKI_WIDGETS[wId](panel);
          }
        }
      });
      if (tabShell) tabShell.hidden = isWidgetMode;
      if (sectionsWrap) sectionsWrap.hidden = isWidgetMode;
      const isPracticeWide = isWidgetMode && activeModeMeta?.widgetId === "abap-sql-practice";
      articleContainer.classList.toggle("sql-practice-mode", isPracticeWide);
      appShell?.classList.toggle("sql-practice-wide", isPracticeWide);
      if (isWidgetMode) {
        syncDocAddress(doc, null, currentMode, push);
        syncTocVisibility();
        setPageTitle(resolveDocumentPageTitle(doc, currentTab, currentMode));
        window.CodeWikiTelemetry?.trackDocView?.(doc.id, doc.title, { modeId: currentMode });
        return;
      }

      const modeSections = sections.filter(sec => matchesMode(sec.mode || "both", currentMode) && enabledTab(sec.tab, currentMode));
      const tabbedModeSections = modeSections.filter(sec => sec.tab);
      const totalAllCount = tabbedModeSections.length || modeSections.length;

      if (hasSectionTabs) {
        if (!hasSyntaxModes) currentTab = tabForMode(requestedTab, currentMode);
        if (!currentTab || !firstEnabledTab(currentMode)) return navigateTo("welcome-abap");
        activeDocTabs.set(doc.id, currentTab);
        if (doc.sidebarTabs) syncSidebarTabs();
        syncDocAddress(doc, currentTab, currentMode, push);
        tabButtons.forEach(btn => {
          const id = btn.dataset.docTab;
          btn.hidden = !enabledTab(id, currentMode);
          btn.href = "#doc/" + documentPath(doc, id, currentMode);
          const active = id === currentTab;
          btn.classList.toggle("active", active);
          btn.setAttribute("aria-selected", String(active));
          btn.tabIndex = active ? 0 : -1;
          const labelNode = btn.querySelector(".doc-tab-label");
          const countNode = btn.querySelector(".doc-tab-count");
          if (id === "all") {
            if (countNode) countNode.textContent = String(totalAllCount);
          } else {
            const meta = tabMap.get(id);
            if (labelNode && meta) labelNode.textContent = (hasSyntaxModes && meta.labelByMode?.[currentMode]) || meta.label;
            if (countNode) countNode.textContent = String(modeSections.filter(sec => sec.tab === id).length);
          }
          if (active && focusEl === "tab") btn.focus();
        });
        if (tabPanel) tabPanel.setAttribute("aria-labelledby", `docTab-${currentTab}`);
        if (tabDesc) {
          const modePrefix = hasSyntaxModes ? `${syntaxModeMap.get(currentMode)?.label || ""} ` : "";
          const meta = tabMap.get(currentTab);
          tabDesc.textContent = currentTab === "all"
            ? `${modePrefix}전체 ${totalAllCount}개 항목을 한 번에 보고 있습니다.`
            : ((hasSyntaxModes && meta?.descByMode?.[currentMode]) || meta?.desc || "");
        }
      }

      sectionNodes.forEach(sec => {
        const modeOk = matchesMode(sec.dataset.sectionMode || "both", currentMode);
        const tabOk = !hasSectionTabs || currentTab === "all" || sec.dataset.sectionTab === currentTab;
        sec.hidden = !(modeOk && tabOk && enabledTab(sec.dataset.sectionTab, currentMode));
      });
      syncTocVisibility();
      setPageTitle(resolveDocumentPageTitle(doc, currentTab, currentMode));
      window.CodeWikiTelemetry?.trackDocView?.(doc.id, doc.title, { tabId: currentTab, modeId: currentMode });
    };
    articleContainer._applyDocView = (tabId, modeId) => applyDocView(tabId ?? currentTab, modeId ?? currentMode);
    articleContainer._syncTocVisibility = syncTocVisibility;

    const arrowTarget = (e, buttons, btn) => {
      const visible = buttons.filter(b => !b.hidden);
      const idx = visible.indexOf(btn);
      if (e.key === "ArrowRight") return visible[(idx + 1) % visible.length];
      if (e.key === "ArrowLeft") return visible[(idx + visible.length - 1) % visible.length];
      if (e.key === "Home") return visible[0];
      if (e.key === "End") return visible.at(-1);
    };
    // The table of contents above the tabs changes length with the selected tab.
    // Keep the pressed tab where it was on screen.
    const keepInPlace = (btn, change) => {
      const before = btn.getBoundingClientRect?.().top;
      change();
      const moved = btn.getBoundingClientRect?.().top - before;
      if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: "instant" });
    };
    const bindTabs = (buttons, select) => buttons.forEach(btn => {
      btn.addEventListener("click", e => {
        if (!activateInPlace(e)) return;
        e.preventDefault();
        keepInPlace(btn, () => select(btn, false));
      });
      btn.addEventListener("keydown", e => {
        if (!activateInPlace(e)) return;
        const next = e.key === " " ? btn : arrowTarget(e, buttons, btn);
        if (next) {
          e.preventDefault();
          keepInPlace(btn, () => select(next, true));
        }
      });
    });
    bindTabs(modeButtons, (btn, focus) => applyDocView(currentTab, btn.dataset.docMode, focus && "mode", true));
    bindTabs(tabButtons, (btn, focus) => applyDocView(btn.dataset.docTab, currentMode, focus && "tab", true));

    applyDocView(currentTab, currentMode);
  }

  function bindCodeCopy(docId) {
    articleContainer.querySelectorAll(".copy-code-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const raw = decodeURIComponent(btn.getAttribute("data-code"));
        const reset = label => {
          btn.textContent = label;
          clearTimeout(btn._copyTimer);
          btn._copyTimer = setTimeout(() => { btn.textContent = "복사"; }, 1400);
        };
        if (!navigator.clipboard?.writeText) { reset("복사 불가"); return; }
        navigator.clipboard.writeText(raw).then(() => {
          reset("복사됨 ✓");
          window.CodeWikiTelemetry?.trackCodeCopy?.(docId);
        }).catch(() => reset("복사 실패"));
      });
    });
  }

  function bindQuizTokens() {
    // 암기 모드 버튼: 현재 문서에 빈칸 토큰이 있을 때만 표시
    const quizTokens = articleContainer.querySelectorAll(".quiz-token");
    const quizModeBtn = document.getElementById("quizModeBtn");
    if (quizModeBtn) {
      quizModeBtn.classList.toggle("hidden", quizTokens.length === 0);
    }
    quizTokens.forEach(token => {
      token.addEventListener("click", () => {
        token.classList.toggle("revealed");
      });
      // Keyboard users reveal blanks with Enter/Space, like the mouse click.
      token.addEventListener("keydown", e => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        token.classList.toggle("revealed");
      });
    });
  }

  function renderSideCards(doc, sections) {
    const esc = window.CodeWikiLearning.escape;
    // 우측 보조 카드: 실제 내용이 있는 카드만 표시하고, 하나도 없으면 우측 컬럼 전체 숨김!
    const hasToc = !doc.hideToc && sections.length >= 2;
    const specEntries = Object.entries(doc.specs || {});
    const hasSpecs = specEntries.length > 0;
    const backlinks = computeBacklinks(doc.id).filter(isDocAccessible);
    const groups = window.CodeWikiLearning.relatedGroups(doc, backlinks, documents.filter(isDocAccessible));
    const hasBacklinks = groups.concepts.length + groups.dates.length > 0;

    tocCardWrap?.classList.toggle("hidden", !hasToc);
    metaCardWrap?.classList.toggle("hidden", !hasSpecs);
    backlinkCardWrap?.classList.toggle("hidden", !hasBacklinks);

    document.getElementById("documentTocSlot")?.append(tocCardWrap);
    const hasAnyRightCard = hasSpecs || hasBacklinks;
    sidebarRight?.classList.toggle("hidden", !hasAnyRightCard);
    appShell?.classList.toggle("single-col", !hasAnyRightCard);

    if (hasToc) {
      tocList.innerHTML = sections
        .map(
          (sec, sIdx) => sec.hideToc ? "" : `
          <a href="${esc(documentLink(doc, sec.tab || "all", sec.mode, { sectionId: "sec-" + (sIdx + 1) }))}" class="toc-link" data-target="sec-${sIdx + 1}">
            ${doc.hideSectionNumbers ? "" : `${sIdx + 1}. `}${esc(sec.title)}
          </a>
        `
        )
        .join("");

      tocList.querySelectorAll(".toc-link").forEach(link => {
        link.addEventListener("click", e => {
          if (!activateInPlace(e)) return;
          e.preventDefault();
          const sectionId = link.getAttribute("data-target");
          const sec = doc.sections[Number(sectionId.slice(4)) - 1];
          navigateTo(doc.id, sec.tab || "all", sec.mode, sectionId, { sectionId }, true);
        });
      });
      if (typeof articleContainer._syncTocVisibility === "function") {
        articleContainer._syncTocVisibility();
      }
    }

    if (hasSpecs) {
      summarySpecBox.innerHTML = specEntries
        .map(
          ([k, v]) => `
          <div class="spec-row">
            <span class="spec-key">${esc(k)}</span>
            <span class="spec-val">${parseInline(String(v))}</span>
          </div>
        `
        )
        .join("");
    }

    if (hasBacklinks) {
      const backlinkLabel = b => (b.unitMeta ? b.unitMeta.koTitle : b.title);
      const link = b => '<a href="#doc/' + esc(b.id) + '" class="backlink-pill wiki-link" data-doc="' + esc(b.id) + '" title="' + esc(b.title) + '">' + esc(backlinkLabel(b)) + '</a>';
      const group = (title, items) => !items.length ? '' : '<div class="related-group"><h3>' + title + '</h3>' + items.slice(0,5).map(link).join('') +
        (items.length > 5 ? '<details><summary>더 보기 (' + (items.length-5) + ')</summary>' + items.slice(5).map(link).join('') + '</details>' : '') + '</div>';
      backlinkBox.innerHTML = group('관련 개념', groups.concepts) + group('이 내용을 배운 날짜', groups.dates);
    }
  }

  function renderDocument(docId) {
    closeGuideLightbox(false);
    const parsed = parseDocHash(docId);
    if (parsed.redirectTab) activeDocTabs.set(parsed.docId, parsed.redirectTab);
    if (parsed.modeHint && window.WIKI_DOCS[parsed.docId]?.syntaxModes?.some(m => m.id === parsed.modeHint)) {
      activeDocModes.set(parsed.docId, parsed.modeHint);
    }
    docId = parsed.rawId;
    if ((docId === 'welcome-abap' || docId === 'welcome-ui5') && !window.CodeWikiAuth?.isAdminPreviewMode?.() && window.CodeWikiAdminMembers?.openHome()) return;
    if (parsed.docId !== docId && window.WIKI_DOCS[parsed.docId]) {
      docId = parsed.docId;
      history.replaceState(null, "", `#doc/${docId}`);
    }
    if (window.WIKI_DOCS[docId]?.studentOnly && window.CodeWikiAuth?.getCurrentUser?.()?.role === "admin" && !window.CodeWikiAuth?.isAdminPreviewMode?.()) {
      if (window.CodeWikiAdminMembers?.openHome()) return;
    }
    if (window.WIKI_DOCS[docId] && !isDocAccessible(window.WIKI_DOCS[docId]) && window.CodeWikiAuth?.getCurrentUser?.()?.role === "student") {
      docId = "welcome-abap";
      history.replaceState(null, "", "#doc/welcome-abap");
    }
    activateRoute();
    if (window.WIKI_DOCS[docId]?.track === "ui5") {
      docId = "welcome-abap";
      history.replaceState(null, "", "#doc/welcome-abap");
    }
    const allDocsObj = window.WIKI_DOCS || {};
    const doc = allDocsObj[docId] || allDocsObj[getHomeDocId(currentTrack)] || Object.values(allDocsObj)[0];
    if (!doc) return;
    if (doc.track) currentTrack = doc.track;
    currentDocId = doc.id;
    articleContainer._applyDocView = null;
    articleContainer._refreshMenu = false;
    articleContainer._syncTocVisibility = null;

    articleContainer.classList.toggle('calendar-article', Boolean(doc.isCalendar));
    articleContainer.classList.toggle('element-comparison', doc.id === 'screen-elements');
    if (doc.isCalendar) {
      setPageTitle(resolveDocumentPageTitle(doc));
      window.CodeWikiTelemetry?.trackDocView?.(doc.id, doc.title);
      // Keep the shared TOC alive when moving from an article to the calendar.
      if (tocCardWrap) sidebarRight?.prepend(tocCardWrap);
      sidebarRight?.classList.add('hidden');
      appShell?.classList.add('single-col');
      document.getElementById('quizModeBtn')?.classList.add('hidden');
      window.CodeWikiSchedule.render(articleContainer);
      renderNavigation();
      return;
    }

    const esc = window.CodeWikiLearning.escape;

    const sections = doc.sections || [];
    const initialMode = resolveSyntaxMode(doc);
    const showFooter = !doc.isHome && !window.CodeWikiAuth?.isAdminPreviewMode?.();

    // Preserve the shared TOC node before replacing the current document.
    if (tocCardWrap) sidebarRight?.prepend(tocCardWrap);
    appShell?.classList.remove("sql-practice-wide");
    articleContainer.classList.remove("sql-practice-mode");
    articleContainer.innerHTML = `
      ${doc.topWidgetId ? `<div class="doc-top-widget" data-widget-id="${esc(doc.topWidgetId)}"></div>` : ""}
      ${renderDocumentIntro(doc)}
      ${isDocumentPending(doc) ? '<div class="pending-doc-notice" role="status"><strong>준비 중</strong><p>아직 본문이 작성되지 않았습니다. 아래 학습 목차에 맞춰 내용을 보강할 예정입니다.</p></div>' : ""}
      ${doc.tabsAboveToc ? "" : '<div id="documentTocSlot"></div>'}
      ${renderSyntaxSwitch(doc, initialMode)}
      ${renderSectionTabs(doc, sections)}
      ${doc.tabsAboveToc ? '<div id="documentTocSlot"></div>' : ""}
      ${renderSections(doc, sections, initialMode)}

      ${
        showFooter
          ? `
        <div class="wikidocs-pager-wrap">
            <div class="read-complete-bar" style="justify-content:flex-start; flex-wrap:wrap; gap:10px;">
              <button id="suggestDocEditBtn" class="toss-chip-btn">
                <span>수정 건의</span>
              </button>
            </div>
        </div>
      `
          : ""
      }
    `;

    const headerNoticeDialog = articleContainer.querySelector('#articleHelpDialog');
    articleContainer.querySelector('[data-header-notice]')?.addEventListener('click', () => headerNoticeDialog.showModal());
    articleContainer.querySelector('[data-header-notice-close]')?.addEventListener('click', () => headerNoticeDialog.close());

    if (doc.sectionTabs?.length || doc.syntaxModes?.length) mountDocumentViews(doc, sections, initialMode);
    else {
      setPageTitle(resolveDocumentPageTitle(doc));
      window.CodeWikiTelemetry?.trackDocView?.(doc.id, doc.title);
    }

    const suggestDocEditBtn = document.getElementById("suggestDocEditBtn");
    if (suggestDocEditBtn) {
      suggestDocEditBtn.addEventListener("click", () => {
        if (window.CodeWikiBoard) window.CodeWikiBoard.openWriteModal(doc.id);
      });
    }

    articleContainer.querySelectorAll("[data-widget-id]").forEach(slot => {
      const wId = slot.getAttribute("data-widget-id");
      if (window.WIKI_WIDGETS && typeof window.WIKI_WIDGETS[wId] === "function") {
        window.WIKI_WIDGETS[wId](slot);
      }
    });

    bindCodeCopy(doc.id);
    bindQuizTokens();
    renderSideCards(doc, sections);
    renderNavigation();
  }

  // Normalize older document aliases as well as /tab and /mode/tab links.
  function parseDocHash(rawTarget) {
    const [rawId, part, sub] = String(rawTarget || "").split("?", 1)[0].split("/");
    const docId = Object.hasOwn(window.WIKI_DOC_REDIRECTS || {}, rawId) ? window.WIKI_DOC_REDIRECTS[rawId] : rawId;
    const doc = Object.hasOwn(window.WIKI_DOCS, docId) ? window.WIKI_DOCS[docId] : null;
    const mode = doc?.syntaxModes?.find(m => m.id === part);
    const tab = mode ? sub : part;
    const tabHint = !mode?.widgetId && (doc?.sectionTabs?.find(t => t.id === tab)?.id ||
      (tab === "all" && doc?.sectionTabs?.length && !doc.hideAllTab ? "all" : null));
    const aliasTab = Object.hasOwn(window.WIKI_DOC_REDIRECT_TABS || {}, rawId) && window.WIKI_DOC_REDIRECT_TABS[rawId];
    const redirectTab = aliasTab || tabHint || (doc?.sidebarTabs ? doc.defaultTab : null);
    return { rawId, docId, redirectTab, modeHint: mode?.id || null };
  }

  // The address contains only published ids. Private input and link search terms
  // stay out of history. A SQL widget has a mode but no active section tab.
  function documentPath(doc, tab, mode) {
    const syntax = doc.syntaxModes?.find(m => m.id === mode) ||
      doc.syntaxModes?.find(m => m.id === doc.defaultSyntaxMode) || doc.syntaxModes?.[0];
    const activeTab = !syntax?.widgetId && (doc.sectionTabs?.find(t => t.id === tab)?.id ||
      (doc.sectionTabs?.length && tab === "all" && !doc.hideAllTab && "all"));
    return [doc.id, syntax?.id, activeTab].filter(Boolean).join("/");
  }

  function activateInPlace(event) {
    return !(event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
  }

  // Only coordinates from published content belong in a bookmark. Keep the
  // user's query in memory for the richer in-page highlight.
  function sectionSuffix(point) {
    if (!point?.sectionId) return "";
    let suffix = "?section=" + point.sectionId;
    if (Number.isInteger(point.blockIndex)) suffix += "&block=" + point.blockIndex;
    if (Number.isInteger(point.rowIndex)) suffix += "&row=" + point.rowIndex;
    if (point.scenarioId) suffix += "&scenario=" + encodeURIComponent(point.scenarioId);
    return suffix;
  }

  function documentLink(doc, tab, mode, point) {
    return "#doc/" + documentPath(doc, tab, mode) + sectionSuffix(point);
  }

  function sectionPoint(doc, params) {
    const sectionId = params.get("section");
    if (!/^sec-[1-9]\d*$/.test(sectionId)) return null;
    const section = doc.sections?.[Number(sectionId.slice(4)) - 1];
    if (!section) return null;
    const tabId = section.tab || (doc.sectionTabs?.length && !doc.hideAllTab ? "all" : null);
    const modeId = section.mode && section.mode !== "both" ? section.mode : null;
    if (window.CodeWikiTelemetry?.isMenuEnabled?.(doc.id, tabId, modeId) === false) return null;
    const point = { sectionId, tabId, modeId };
    const blockIndex = params.get("block");
    const block = /^\d+$/.test(blockIndex) && section.blocks?.[Number(blockIndex)];
    if (block) {
      point.blockIndex = Number(blockIndex);
      const row = params.get("row");
      if (/^\d+$/.test(row) && block.rows?.[Number(row)]) point.rowIndex = Number(row);
      const scenario = params.get("scenario");
      if (scenario && block.scenarios?.some(s => s.id === scenario)) point.scenarioId = scenario;
    }
    return point;
  }

  function syncDocAddress(doc, tab, mode, push = false) {
    const current = window.location.hash;
    if (current.split(/[/?]/)[1] !== doc.id || !current.startsWith("#doc/")) return;
    const hash = "#doc/" + documentPath(doc, tab, mode);
    if (current === hash || (!push && current.startsWith(hash + "?section="))) return;
    if (push) history.pushState(null, "", hash);
    else history.replaceState(null, "", hash);
  }

  // Each feature supplies one synchronizer. On a transition only the outgoing
  // and incoming screens run. Session restore and replaceState use the same list.
  const pageRoutes = new Map();
  let currentPage = null;
  // Keep the exact destination in the address bar. Only the owning page
  // determines routing, menu access and the published visit-history key.
  function pageHash(hash) {
    if (hash.startsWith("#admin/")) return "#admin";
    if (hash.startsWith("#foundation/") && window.CodeWikiFoundation?.isPageHash?.(hash)) return "#foundation";
    if (hash.startsWith("#fi/") && window.CodeWikiFiStudy?.isPageHash?.(hash)) return "#fi";
    return hash;
  }
  function pageFor(hash) {
    return pageRoutes.get(pageHash(hash)) || null;
  }
  function registerPage(names, sync) {
    for (const name of [names].flat()) pageRoutes.set("#" + name, sync);
    if (pageFor(window.location.hash) === sync) currentPage = sync;
  }
  function activateRoute() {
    closeWikiPreview();
    const next = pageFor(window.location.hash);
    if (currentPage !== next) {
      const previous = currentPage;
      currentPage = next;
      previous?.();
    }
    return next;
  }
  function studentPage(hash) {
    const page = pageHash(hash);
    return page !== "#board" && page !== "#admin" && pageRoutes.has(page);
  }
  function returnDestination(hash) {
    if (hash.startsWith("#doc/")) {
      const {docId, redirectTab, modeHint} = parseDocHash(hash.slice(5));
      const doc = window.WIKI_DOCS[docId];
      if (isDocAccessible(doc)) {
        const point = hash.includes("?") ? sectionPoint(doc, new URLSearchParams(hash.split("?")[1])) : null;
        return documentLink(doc, point?.tabId || redirectTab, point?.modeId || modeHint, point);
      }
    } else {
      const page = pageHash(hash);
      if (page !== "#alv" && page !== "#admin" && pageRoutes.has(page) &&
          window.CodeWikiTelemetry?.isMenuEnabled?.("page:" + page.slice(1)) !== false) return hash;
    }
    return "#doc/welcome-abap";
  }
  function isDocAccessible(doc) {
    if (!doc?.id || doc.track === "ui5") return false;
    const role = window.CodeWikiAuth?.getCurrentUser?.()?.role;
    const previewing = Boolean(window.CodeWikiAuth?.isAdminPreviewMode?.());
    if ((doc.studentOnly || doc.isHome) && role === "admin" && !previewing) return false;
    if (role === "student") {
      if (window.CodeWikiTelemetry?.isMenuEnabled?.(doc.id) === false) return false;
      if (doc.programReview && window.CodeWikiTelemetry?.isProgramReviewEnabled?.(doc.id) === false) return false;
    }
    return true;
  }

  // Features share the document sidebar; clear both visual and accessible state.
  function clearDocumentSelection() {
    document.querySelectorAll('.docked-sidebar [data-doc].active, .docked-sidebar [data-doc][aria-current], .docked-sidebar .sidebar-menu-group.active').forEach(link => {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    });
  }

  function isDocumentViewHidden() {
    return Boolean(currentPage);
  }

  let pendingNavigation = null;
  let pendingSectionTarget = null;
  let sectionHighlightTimer = null;
  let renderedAdminRole = null;
  let incomingPoint = null;

  // Restore section bookmarks on reload. Legacy planner term hints are
  // resolved against this wiki's index and then removed from the address.
  function incomingDocTarget(hash) {
    const [path, hints] = hash.slice("#doc/".length).split("?", 2);
    incomingPoint = null;
    if (!hints) return path;
    const { rawId, docId, modeHint, redirectTab } = parseDocHash(path);
    const doc = window.WIKI_DOCS[docId];
    if (!isDocAccessible(doc)) return path;
    const params = new URLSearchParams(hints);
    const requestedTab = params.get("tab") || (path.includes("/") ? redirectTab : null);
    const tabId = doc.sectionTabs?.find(tab => tab.id === requestedTab)?.id || window.WIKI_DOC_REDIRECT_TABS?.[rawId];
    const modeId = doc.syntaxModes?.find(mode => mode.id === modeHint)?.id;
    const term = params.get("term")?.slice(0, 300);
    const point = term ? window.CodeWikiLearning.resolveLinkTarget(searchIndex, docId, term, {
      tabId, modeId, sectionId: params.get("section")
    }) : sectionPoint(doc, params);
    const tab = point?.tabId || tabId || redirectTab;
    if (tab) activeDocTabs.set(docId, tab);
    const target = documentPath(doc, tab, point?.modeId || modeId);
    const canonical = "#doc/" + target + (term ? "" : sectionSuffix(point));
    if (hash !== canonical) history.replaceState(null, "", canonical);

    // The auth gate scrolls to the top when restoring the session. Wait for
    // that reset and recheck access in case the user/route changed meanwhile.
    if (point && !(pendingSectionTarget?.docId === docId && pendingSectionTarget.sectionId === point.sectionId)) {
      incomingPoint = point;
      const reveal = () => requestAnimationFrame(() => {
        if (incomingPoint !== point) return;
        incomingPoint = null;
        if (window.location.hash !== canonical || currentDocId !== docId || isDocumentViewHidden() ||
            !document.body.classList.contains("authenticated") || !isDocAccessible(doc) ||
            window.CodeWikiTelemetry?.isMenuEnabled?.(docId, point.tabId, point.modeId) === false) return;
        focusDocumentSection(point.sectionId, point.tabId, point.modeId, point);
      });
      if (document.body.classList.contains("authenticated")) reveal();
      else window.addEventListener("cw-workspace-ready", reveal, { once: true });
    }
    return target;
  }

  function findDocumentPoint(section, point) {
    if (!Number.isInteger(point?.blockIndex) || point.blockIndex < 0) return section;
    let roots = [...(section.querySelectorAll?.(`[data-doc-block="${point.blockIndex}"]`) || [])];
    if (!roots.length) return section;
    const example = point.scenarioId ? roots[0]._selectDocScenario?.(point.scenarioId) : null;
    if (example) roots = [example];
    const normalize = value => String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
    const term = normalize(point.term);
    const matches = node => term && normalize(node.textContent).includes(term);
    const root = roots.find(matches) || roots[0];
    if (Number.isInteger(point.rowIndex) && point.rowIndex >= 0) {
      const row = root.querySelectorAll?.("tbody > tr")[point.rowIndex];
      if (row) return row;
    }
    // A block can be a long diagram or several paragraphs; highlight its explanation.
    const candidates = roots.flatMap(node => [node, ...(node.querySelectorAll?.(
      "p, li, tbody > tr, .practice-step-row, .flow-step-card, .compare-card, .nested-header, .nested-desc, .nested-leaf-chip, .callout-title, .callout-body, figcaption"
    ) || [])]);
    return candidates.filter(matches).sort((a, b) => a.textContent.length - b.textContent.length)[0] || root;
  }

  function focusDocumentSection(sectionId, tabId = null, modeId = null, point = null) {
    if (!sectionId) return false;
    const wrapHidden = Boolean(articleContainer?.querySelector?.(".doc-sections-wrap")?.hidden);
    const activeMode = modeId || (wrapHidden ? (window.WIKI_DOCS?.[currentDocId]?.defaultSyntaxMode || "new") : null);
    const el = document.getElementById(sectionId);
    if (!el) return false;
    if ((tabId || activeMode || el.hidden || wrapHidden) && typeof articleContainer?._applyDocView === "function") {
      articleContainer._applyDocView(el.dataset.sectionTab || tabId || "all", activeMode);
    }
    if (el.hidden) return false;
    const target = findDocumentPoint(el, point);
    for (let parent = target.parentElement; parent && parent !== el; parent = parent.parentElement) {
      if (parent.tagName === "DETAILS") parent.open = true;
    }
    document.querySelectorAll?.(".search-jump-highlight").forEach(node => node.classList.remove("search-jump-highlight", "link-jump-target"));
    target.classList?.add("link-jump-target");
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView?.({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });
    void target.offsetWidth;
    target.classList?.add("search-jump-highlight");
    clearTimeout(sectionHighlightTimer);
    sectionHighlightTimer = setTimeout(() => target.classList?.remove("search-jump-highlight", "link-jump-target"), 2200);
    return true;
  }

  function consumePendingSection(docId) {
    const target = pendingSectionTarget;
    if (!target || target.docId !== docId) return false;
    pendingSectionTarget = null;
    return focusDocumentSection(target.sectionId, target.tabId, target.modeId, target.point);
  }

  // Each history entry remembers where the document was being read. A new link
  // has no saved position, so it still opens at the top.
  let readingTimer = null;
  function saveReadingPosition() {
    clearTimeout(readingTimer);
    readingTimer = null;
    if (isDocumentViewHidden() || !/^(#doc\/|$)/.test(window.location.hash)) return;
    const top = window.scrollY || 0;
    // Measure from the current section: images and folded parts above it can
    // change height when the document is drawn again.
    let section = null;
    for (const el of articleContainer?.querySelectorAll?.(".doc-section") || []) {
      if (el.hidden) continue;
      if (el.getBoundingClientRect().top > 80) break;
      section = el;
    }
    history.replaceState({ ...history.state, cwReading: {
      top, section: section?.id || null, offset: section ? section.getBoundingClientRect().top : 0
    } }, "");
  }
  function restoreReadingPosition(saved) {
    const section = saved?.section ? document.getElementById(saved.section) : null;
    const top = section && !section.hidden
      ? (window.scrollY || 0) + section.getBoundingClientRect().top - saved.offset
      : Number(saved?.top) || 0;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    if (saved) saveReadingPosition();
  }

  function showDocument(docId, modeId = null, tabId = null) {
    const targetDoc = window.WIKI_DOCS[docId];
    const validMode = modeId && targetDoc?.syntaxModes?.some(m => m.id === modeId) ? modeId : null;
    const sidebarTab = targetDoc?.sidebarTabs ? (tabId || activeDocTabs.get(docId) || targetDoc.defaultTab) : null;
    const path = documentPath(targetDoc, sidebarTab || tabId, validMode || activeDocModes.get(docId));
    const hash = "#doc/" + path + (pendingSectionTarget?.docId === docId ? pendingSectionTarget.suffix : "");
    // Sidebar destinations get their own history entry; back/forward restores the view.
    if (sidebarTab && window.location.hash !== hash) {
      pendingNavigation = path;
      window.location.hash = hash;
      return;
    }
    if (docId === currentDocId && !isDocumentViewHidden()) {
      const changeView = (validMode || sidebarTab || tabId) && typeof articleContainer?._applyDocView === "function";
      if (changeView || pendingSectionTarget?.docId === docId) {
        if (window.location.hash !== hash) history.pushState(null, "", hash);
        // A section jump already activates its tab and syntax mode before scrolling.
        if (!consumePendingSection(docId)) {
          if (changeView) articleContainer._applyDocView(sidebarTab || tabId, validMode);
          window.scrollTo({ top: 0, behavior: "instant" });
        }
        if (!changeView) setPageTitle(resolveDocumentPageTitle(targetDoc));
        return;
      }
    }
    if (window.location.hash !== hash) {
      pendingNavigation = path;
      window.location.hash = hash;
      return;
    }
    renderDocument(path);
    if (!consumePendingSection(docId)) window.scrollTo({ top: 0, behavior: "instant" });
  }

  function navigateTo(docId, tabId = null, modeId = null, sectionId = null, point = null, bookmark = false) {
    const parsed = parseDocHash(docId);
    docId = parsed.docId;
    if (!window.WIKI_DOCS[docId]) return;
    if (!isDocAccessible(window.WIKI_DOCS[docId])) {
      pendingSectionTarget = null;
      // A stored return link can become inaccessible while another page is open.
      if (isDocAccessible(window.WIKI_DOCS["welcome-abap"])) return showDocument("welcome-abap");
      window.CodeWikiAdminMembers?.openHome?.();
      return;
    }
    const nextTab = tabId || parsed.redirectTab;
    const nextMode = modeId || parsed.modeHint;
    pendingSectionTarget = sectionId ? {
      docId, sectionId, tabId: nextTab || null, modeId: nextMode || null, point,
      suffix: bookmark ? sectionSuffix(point) : ""
    } : null;
    if (nextTab && (!sectionId || window.WIKI_DOCS[docId].sidebarTabs)) activeDocTabs.set(docId, nextTab);
    if (nextMode && window.WIKI_DOCS[docId].syntaxModes?.some(m => m.id === nextMode)) {
      activeDocModes.set(docId, nextMode);
    }
    showDocument(docId, nextMode, nextTab);
  }

  function selectTrack(track) {
    if (track === "ui5") return;
    currentTrack = "abap";
    const h = window.location.hash;
    if (pageFor(h)) return;
    if (h.startsWith("#doc/")) {
      const parsed = parseDocHash(h.replace("#doc/", ""));
      if (isDocAccessible(window.WIKI_DOCS[parsed.docId])) {
        if (parsed.redirectTab) activeDocTabs.set(parsed.docId, parsed.redirectTab);
        if (parsed.modeHint && window.WIKI_DOCS[parsed.docId]?.syntaxModes?.some(m => m.id === parsed.modeHint)) {
          activeDocModes.set(parsed.docId, parsed.modeHint);
        }
        showDocument(parsed.docId, parsed.modeHint, parsed.redirectTab);
        return;
      }
    }
    showDocument(getHomeDocId(currentTrack));
  }

  const menuTriggers = {
    openPlannerBtn: 'planner', openKnowledgeMapBtn: 'map', openScreenMapBtn: 'screen-map',
    openBoardBtn: 'board', suggestDocEditBtn: 'board', openObjectGameBtn: 'data-game', openStudyBtn: 'study',
    openMentoringBtn: 'mentoring', openFoundationBtn: 'foundation', openFiStudyBtn: 'fi'
  };
  function syncMenuLocks(changed = false) {
    const enabled = window.CodeWikiTelemetry?.isMenuEnabled;
    if (!enabled) return;
    for (const [id, page] of Object.entries(menuTriggers)) {
      document.getElementById(id)?.toggleAttribute('data-menu-locked', !enabled('page:' + page));
    }
    const plannerLocked = !enabled('page:planner');
    document.documentElement.toggleAttribute('data-planner-locked', plannerLocked);
    if (plannerLocked) window.CodeWikiExamChecklist?.closeForMenuLock?.();
    else if (!enabled('page:alv')) window.CodeWikiExamChecklist?.closeAlvForLock?.();
    document.querySelectorAll('.docked-sidebar [data-doc], .sidebar-right [data-doc]').forEach(link => {
      const { doc, docTab, docMode } = link.dataset;
      link.toggleAttribute('data-menu-locked', !enabled(doc, docTab, docMode));
    });
    for (const id of ['sbSqlGuideItem', 'sbProgramCatalogItem', 'sbThinkingFlowItem', 'sbScreenProgramItem', 'sbProgramReviewGroup']) {
      const group = document.getElementById(id);
      if (group) group.toggleAttribute('data-menu-locked', !group.querySelector('a.sb-menu-item:not([data-menu-locked]):not([hidden])'));
    }
    if (changed) {
      closeWikiPreview();
      closeGuideLightbox(false);
      document.getElementById('searchDropdown')?.classList.add('hidden');
      if (isDocumentViewHidden()) articleContainer._refreshMenu = true;
      else if (currentDocId && !enabled(currentDocId)) {
        // An open article may no longer match the URL (for example, an empty hash).
        history.replaceState(null, '', '#doc/welcome-abap');
        navigateTo('welcome-abap');
      } else articleContainer._applyDocView?.();
    }
  }

  window.CodeWikiApp = {
    registerPage, activateRoute, returnDestination, documentPath, pageHash,
    syncMenuLocks,
    openDoc: navigateTo,
    openDocLink,
    getSearchIndex: () => searchIndex,
    clearDocumentSelection,
    renderEditorCode,
    setPageTitle,
    restorePageTitle,
    getCurrentDocId: () => currentDocId,
    getCurrentDocView: () => ({
      id: currentDocId,
      tabId: activeDocTabs.get(currentDocId),
      modeId: activeDocModes.get(currentDocId)
    }),
    syncAccess: () => {
      closeGuideLightbox(false);
      const user = window.CodeWikiAuth?.getCurrentUser?.();
      if (sidebarPrefs.setUser(user?.id)) renderCategoryNavigation();
      const isAdmin = user?.role === "admin" && !window.CodeWikiAuth?.isAdminPreviewMode?.();
      const h = window.location.hash;
      activateRoute();
      const roleChanged = renderedAdminRole !== null && renderedAdminRole !== isAdmin;
      renderedAdminRole = isAdmin;
      if (isAdmin && h !== "#board" && !h.startsWith("#admin/") && (studentPage(h) || (window.WIKI_DOCS[currentDocId] && !isDocAccessible(window.WIKI_DOCS[currentDocId])))) {
        window.CodeWikiAdminMembers?.openHome?.();
        return;
      }
      if (!isAdmin && user?.role === "student" && user.status === "approved" && h.startsWith("#admin/")) {
        window.CodeWikiTelemetry?.trackSecurityProbe?.("admin_route_probe", h);
        showDocument(getHomeDocId(currentTrack));
        return;
      }
      if (roleChanged && !isDocumentViewHidden() && (!h || h.startsWith("#doc/")) && isDocAccessible(window.WIKI_DOCS[currentDocId])) {
        renderDocument(currentDocId);
      }
    }
  };

  let guideLightboxEl = null;
  let guideLightboxTrigger = null;
  let guideLightboxBackground = [];

  function closeGuideLightbox(restoreFocus = true) {
    if (!guideLightboxEl || guideLightboxEl.hidden) return;
    guideLightboxEl.hidden = true;
    document.body.classList.remove("guide-lightbox-open");
    guideLightboxBackground.forEach(el => { el.inert = false; });
    guideLightboxBackground = [];
    if (restoreFocus && guideLightboxTrigger?.isConnected && typeof guideLightboxTrigger.focus === "function") {
      guideLightboxTrigger.focus();
    }
    guideLightboxTrigger = null;
  }

  function openGuideLightbox(src, caption, triggerEl) {
    if (!src || !/^assets\/guides\/[a-z0-9][a-z0-9._-]*\.(?:png|jpe?g|webp)$/i.test(src)) return;
    if (!guideLightboxEl) {
      guideLightboxEl = document.createElement("div");
      guideLightboxEl.id = "guideLightboxModal";
      guideLightboxEl.className = "guide-lightbox-backdrop";
      guideLightboxEl.setAttribute("role", "dialog");
      guideLightboxEl.setAttribute("aria-modal", "true");
      guideLightboxEl.setAttribute("aria-label", "SAP GUI 화면 크게 보기");
      guideLightboxEl.hidden = true;
      guideLightboxEl.innerHTML = `
        <div class="guide-lightbox-dialog">
          <div class="guide-lightbox-bar">
            <span class="guide-lightbox-caption" id="guideLightboxCaption"></span>
            <button type="button" class="guide-lightbox-close" id="guideLightboxCloseBtn" aria-label="닫기">닫기 (Esc)</button>
          </div>
          <div class="guide-lightbox-stage">
            <img id="guideLightboxImg" src="" alt="" />
          </div>
        </div>
      `;
      document.body.appendChild(guideLightboxEl);
      guideLightboxEl.addEventListener("click", ev => {
        if (ev.target === guideLightboxEl || ev.target.closest?.("#guideLightboxCloseBtn")) closeGuideLightbox();
      });
      document.addEventListener("keydown", ev => {
        if (!guideLightboxEl || guideLightboxEl.hidden) return;
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          closeGuideLightbox();
        } else if (ev.key === "Tab") {
          // The close button is the lightbox's only interactive control.
          ev.preventDefault();
          guideLightboxEl.querySelector("#guideLightboxCloseBtn")?.focus();
        }
      }, true);
      document.addEventListener("focusin", ev => {
        if (!guideLightboxEl.hidden && !guideLightboxEl.contains(ev.target)) {
          guideLightboxEl.querySelector("#guideLightboxCloseBtn")?.focus();
        }
      });
    }
    const imgEl = guideLightboxEl.querySelector("#guideLightboxImg");
    const capEl = guideLightboxEl.querySelector("#guideLightboxCaption");
    const closeBtn = guideLightboxEl.querySelector("#guideLightboxCloseBtn");
    if (imgEl) {
      imgEl.src = src;
      imgEl.alt = caption || "SAP GUI 화면";
    }
    if (capEl) capEl.textContent = caption || "SAP GUI 화면";
    guideLightboxTrigger = triggerEl || null;
    if (guideLightboxEl.hidden) {
      // Restore only elements that this lightbox made inert; preserve other dialogs.
      guideLightboxBackground = Array.from(document.body.children).filter(el => el !== guideLightboxEl && !el.inert);
      guideLightboxBackground.forEach(el => { el.inert = true; });
    }
    guideLightboxEl.hidden = false;
    document.body.classList.add("guide-lightbox-open");
    closeBtn?.focus?.();
  }

  function initWikiLinks() {
    // Delegate once so newly rendered document/sidebar links need no rebinding.
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest?.('[data-doc], [data-missing-doc]');
      if (!link) return;
      e.preventDefault();
      if (link.hasAttribute('data-missing-doc')) window.CodeWikiBoard?.openWriteModal('', link.getAttribute('data-missing-doc') || '');
      else openDocLink(link);
    });
  }

  function openDocLink(link) {
    const docId = link.getAttribute('data-doc');
    const tabId = link.getAttribute('data-doc-tab');
    const modeId = link.getAttribute('data-doc-mode');
    // Navigation labels still open the document. Content links point at the explanation.
    const term = link.classList?.contains('wiki-link') ? (link.getAttribute('data-doc-term') || link.textContent) : null;
    const parsed = parseDocHash(docId);
    const explicitTab = tabId || window.WIKI_DOC_REDIRECT_TABS?.[parsed.rawId] ||
      (docId?.includes('/') ? parsed.redirectTab : null);
    const explicitMode = modeId || parsed.modeHint || null;
    const point = term && window.CodeWikiLearning?.resolveLinkTarget?.(
      searchIndex, parsed.docId, term,
      { tabId: explicitTab, modeId: explicitMode, sectionId: link.getAttribute('data-doc-section') }
    );
    navigateTo(docId, point?.tabId || tabId, point?.modeId || modeId, point?.sectionId || null, point || null);
  }

  function movePreviewCard(e) {
    const rect = hoverPreviewCard.getBoundingClientRect?.() || { width: 320, height: 160 };
    const width = rect.width || 320;
    const height = rect.height || 160;
    let x = e.clientX + 16;
    let y = e.clientY + 16;
    if (x + width + 8 > window.innerWidth) x = e.clientX - width - 16;
    if (y + height + 8 > window.innerHeight) y = e.clientY - height - 16;
    x = Math.max(8, Math.min(x, Math.max(8, window.innerWidth - width - 8)));
    y = Math.max(8, Math.min(y, Math.max(8, window.innerHeight - height - 8)));
    hoverPreviewCard.style.left = `${x}px`;
    hoverPreviewCard.style.top = `${y}px`;
  }

  function initWikiPreview() {
    const card = hoverPreviewCard;
    const linkAt = node => node?.closest?.('.wiki-link[data-doc]');
    const visible = link => link.isConnected && !link.closest('[hidden], [inert], [aria-hidden="true"]') &&
      link.getClientRects().length && link.checkVisibility?.({ visibilityProperty: true }) !== false;
    let active = null;

    // Removing or hiding the link can skip mouseout/focusout entirely. Watch just
    // its ancestor chain while open, never the whole document or the moving card.
    const observer = new MutationObserver(() => {
      if (active && (!visible(active.link) || active.link.getAttribute('data-doc') !== active.docId)) close();
    });
    function close() {
      if (!active) return;
      observer.disconnect();
      const { link, described } = active;
      active = null;
      if (described && link.getAttribute('aria-describedby') === card.id) link.removeAttribute('aria-describedby');
      card.classList.add('hidden');
      card.textContent = '';
      card.style.left = card.style.top = '';
    }
    function enter(e) {
      const focus = e.type === 'focusin';
      const link = linkAt(e.target);
      if (!link) {
        if (focus || !active?.focus) close();
        return;
      }
      if (link === linkAt(e.relatedTarget)) return;
      close();
      const docId = link.getAttribute('data-doc');
      const doc = window.WIKI_DOCS[docId];
      if (!doc || !isDocAccessible(doc) || document.hidden || !visible(link)) return;

      const esc = window.CodeWikiLearning.escape;
      const cat = getCategoryName(doc.categoryId);
      card.innerHTML = `
        ${cat ? `<span class="preview-cat-badge">${esc(cat)}</span>` : ''}
        <div class="preview-doc-title">${esc(doc.title)}</div>
        <div class="preview-doc-summary">${esc(window.CodeWikiLearning.plain(doc.summary || ''))}</div>
      `;
      active = { link, docId, focus, described: !link.hasAttribute('aria-describedby') };
      if (active.described) link.setAttribute('aria-describedby', card.id);
      card.classList.remove('hidden');
      if (focus) {
        const rect = link.getBoundingClientRect();
        movePreviewCard({ clientX: rect.left, clientY: rect.bottom });
      } else movePreviewCard(e);
      for (let node = link; node; node = node.parentElement) {
        observer.observe(node, { childList: true, attributeFilter: ['hidden', 'inert', 'aria-hidden', 'class', 'style', 'open', 'data-doc'] });
      }
    }
    function leave(e) {
      if (!active || active.focus !== (e.type === 'focusout')) return;
      if (linkAt(e.target) === active.link && linkAt(e.relatedTarget) !== active.link) close();
    }
    document.addEventListener('mouseover', enter, true);
    document.addEventListener('mouseout', leave, true);
    document.addEventListener('focusin', enter, true);
    document.addEventListener('focusout', leave, true);
    document.addEventListener('mousemove', e => {
      if (!active || active.focus) return;
      if (linkAt(e.target) === active.link) movePreviewCard(e);
      else close();
    }, true);
    // Capture also sees nested scrollers and controls that handle their own clicks.
    window.addEventListener('scroll', close, { capture: true, passive: true });
    for (const event of ['pointerdown', 'click', 'hashchange', 'popstate', 'pagehide', 'resize', 'blur']) {
      window.addEventListener(event, close, event === 'pointerdown' || event === 'click');
    }
    window.addEventListener('keydown', e => { if (e.key === 'Escape') close(); }, true);
    document.addEventListener('visibilitychange', close);
    return close;
  }

  function initSearch() {
    const searchInput = document.getElementById("searchInput");
    const searchDropdown = document.getElementById("searchDropdown");
    // Live suggestions are local. Record a selection or an explicit empty search once.
    let recorded = false;
    function recordSearch(count) {
      if (recorded) return;
      recorded = true;
      window.CodeWikiTelemetry?.trackSearch?.(searchInput.value, count);
    }

    window.addEventListener("keydown", e => {
      const modalOpen = Boolean(document.querySelector?.("dialog[open], .admin-modal-backdrop:not(.hidden), #guideLightboxModal:not([hidden]), #studyImageLightbox:not([hidden])"));
      if (e.key === "/" && !modalOpen && document.activeElement !== searchInput && !document.activeElement?.isContentEditable && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        if (window.matchMedia?.("(max-width: 800px)").matches && document.querySelector?.("#examPanel:not([hidden])")) return;
        const input = window.CodeWikiPlanner?.isActive?.() ? document.querySelector("#plannerPage .dp-search-input") : searchInput;
        if (!input) return;
        e.preventDefault();
        input.focus();
      } else if (e.key === "Escape" && !searchDropdown.classList.contains?.("hidden")) {
        e.preventDefault?.();
        const inDropdown = searchDropdown.contains?.(document.activeElement);
        searchDropdown.classList.add("hidden");
        if (inDropdown) searchInput.focus?.();
      }
    });

    document.querySelector('.search-box').addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229 || searchDropdown.classList.contains('hidden')) return;
      const items = [...searchDropdown.querySelectorAll('[data-search-doc]')];
      if (!items.length) {
        if (e.key === 'Enter' && document.activeElement === searchInput && searchInput.value.trim()) {
          e.preventDefault();
          recordSearch(0);
        }
        return;
      }
      const at = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const down = e.key === 'ArrowDown';
        const next = at < 0 ? (down ? 0 : items.length - 1) : (at + (down ? 1 : -1) + items.length) % items.length;
        items[next].focus();
      } else if (e.key === 'Enter' && document.activeElement === searchInput) { e.preventDefault(); items[0].click(); }
      else if (e.key === ' ' && at >= 0 && activateInPlace(e)) { e.preventDefault(); items[at].click(); }
    });
    searchInput.addEventListener("input", () => {
      recorded = false;
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        searchDropdown.classList.add("hidden");
        return;
      }

      const results = window.CodeWikiLearning.search(searchIndex, q).filter(({doc}) => isDocAccessible(doc))
        .map(result => {
          // Use the same hit that produced the visible snippet. Resolving the
          // term again can select a different occurrence in the same lesson.
          const { doc, sectionId, sectionTab, sectionMode, location } = result;
          return {
            ...result,
            point: {
              ...location, sectionId, term: result.matchedTerm || q,
              tabId: sectionTab || doc.defaultTab || doc.sectionTabs?.[0]?.id || null,
              modeId: sectionMode || doc.defaultSyntaxMode || null
            }
          };
        })
        .filter(({ doc, point }) => window.CodeWikiTelemetry?.isMenuEnabled?.(doc.id, point.tabId, point.modeId) !== false);
      if (!results.length) {
        searchDropdown.innerHTML = '<div class="search-item">일치하는 문서가 없습니다.</div>';
      } else {
        const {escape:esc, highlight} = window.CodeWikiLearning;
        searchDropdown.innerHTML = results.map(({doc:d, snippet, sectionTitle, point}) =>
          '<a class="search-item" data-search-doc="' + esc(d.id) + '" href="' + esc(documentLink(d, point.tabId, point.modeId, point)) + '"' +
          '><span><span class="search-item-title">' + highlight(d.title,q) +
          '</span>' +
          (sectionTitle ? '<span class="search-item-section">↳ ' + highlight(sectionTitle,q) + '</span>' : '') +
          '<span class="search-item-sub">' + highlight(snippet,point.term) + '</span></span><span class="tcode-pill-badge">' + (d.isDailyLesson ? '수업일' : '주제') + '</span></a>'
        ).join('');
        searchDropdown.querySelectorAll('[data-search-doc]').forEach((item, i) => item.addEventListener('click', e => {
          recordSearch(results.length);
          if (!activateInPlace(e)) return;
          e.preventDefault();
          searchDropdown.classList.add('hidden');
          searchInput.value = '';
          const { doc, point } = results[i];
          navigateTo(doc.id, point.tabId, point.modeId, point.sectionId, point, true);
        }));
      }
      searchDropdown.classList.remove("hidden");
    });

    document.addEventListener("click", e => {
      if (!e.target.closest(".search-box")) {
        searchDropdown.classList.add("hidden");
      }
    });
  }

  function initSidebarPreferences() {
    const appLayout = document.getElementById("appLayout");
    const toggleBtn = document.getElementById("sidebarToggleBtn");
    // Keep wheel gestures over the fixed sidebar from scrolling the document,
    // including its non-scrolling header/footer and short menu lists.
    const sidebar = document.querySelector('.docked-sidebar');
    const sidebarScroll = document.querySelector('.sidebar-scroll-body');
    sidebar?.addEventListener('wheel', e => {
      if (e.ctrlKey || !e.deltaY || !sidebarScroll) return;
      const atBoundary = e.deltaY < 0 ? sidebarScroll.scrollTop <= 0
        : sidebarScroll.scrollTop + sidebarScroll.clientHeight >= sidebarScroll.scrollHeight - 1;
      if (!sidebarScroll.contains(e.target) || atBoundary) e.preventDefault();
    }, {passive:false});

    // Save only explicit choices, separately so another tab cannot overwrite
    // unrelated folders. Keep the current view usable with storage disabled.
    let prefix = '';
    const choices = new Map();
    let legacyByDate = false;
    try { legacyByDate = localStorage.getItem('codewiki_nav_view') === 'date'; } catch {}
    function get(name, fallback) {
      if (prefix && !choices.has(name)) {
        let value;
        try { value = localStorage.getItem(prefix + name); } catch {}
        choices.set(name, value === '1' ? true : value === '0' ? false : undefined);
      }
      return choices.get(name) ?? fallback;
    }
    function save(name, value) {
      choices.set(name, value);
      if (!prefix) return;
      try { localStorage.setItem(prefix + name, value ? '1' : '0'); } catch {}
    }

    const groups = Array.from(document.querySelectorAll('.docked-sidebar details.sidebar-menu-group[id]'), group => {
      const name = 'group:' + group.id;
      const initial = group.open;
      group.addEventListener('toggle', () => {
        // Native toggle events are also queued when restoring another account.
        if (group.open !== get(name, initial)) save(name, group.open);
      });
      return () => { group.open = get(name, initial); };
    });

    const narrow = window.matchMedia?.("(max-width: 820px)");
    const setSidebarCollapsed = collapsed => {
      appLayout?.classList[collapsed ? "add" : "remove"]("sidebar-collapsed");
      if (!toggleBtn) return;
      toggleBtn.title = collapsed ? "사이드바 펼치기" : "사이드바 접기";
      toggleBtn.setAttribute("aria-expanded", String(!collapsed));
    };
    // A narrow overlay closes on navigation without changing the desktop layout.
    const restoreWidth = () => setSidebarCollapsed(narrow?.matches || get('collapsed', false));
    restoreWidth();
    narrow?.addEventListener?.("change", restoreWidth);
    toggleBtn?.addEventListener("click", () => {
      const collapsed = !appLayout?.classList.contains("sidebar-collapsed");
      if (!narrow?.matches) save('collapsed', collapsed);
      setSidebarCollapsed(collapsed);
    });
    sidebar?.addEventListener("click", e => {
      if (!narrow?.matches || e.button > 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (e.target.closest?.("a[href], [data-doc]")) setSidebarCollapsed(true);
    });

    return {
      get, save, byDate: () => get('byDate', legacyByDate),
      setUser(id) {
        const next = id ? 'codewiki_sidebar_v1:' + id + ':' : '';
        if (prefix === next) return false;
        prefix = next;
        choices.clear();
        groups.forEach(restore => restore());
        restoreWidth();
        return true;
      }
    };
  }

  function initControls() {
    const brandHomeLink = document.getElementById("brandHomeLink");

    // Native links handle Enter and new tabs. Keep Space for the learning tool tabs.
    for (const id of ["foundationPage", "fiStudyPage"]) {
      document.getElementById(id)?.addEventListener("keydown", e => {
        if (e.key !== " " || !activateInPlace(e) || !e.target.matches?.('a[role="tab"][href]')) return;
        e.preventDefault();
        if (!e.repeat) e.target.click();
      });
    }

    brandHomeLink?.addEventListener("click", e => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      // The wiki tab points back to the last workspace while the planner is open.
      if (window.CodeWikiPlanner?.isActive?.()) return;
      e.preventDefault();
      if (document.getElementById("openPlannerBtn")?.hidden === false) return;
      navigateTo(getHomeDocId(currentTrack));
    });

    brandTrackToggle?.querySelectorAll("[data-track-switch]").forEach(btn => {
      btn.addEventListener("click", () => {
        const nextTrack = btn.getAttribute("data-track-switch");
        if (nextTrack && nextTrack !== currentTrack) {
          selectTrack(nextTrack);
        }
      });
    });

    window.addEventListener("scroll", () => {
      clearTimeout(readingTimer);
      readingTimer = setTimeout(saveReadingPosition, 150);
    }, { passive: true });
    // Following a link right after scrolling must not lose the last position.
    document.addEventListener("click", () => { if (readingTimer) saveReadingPosition(); }, true);
    // The entry has already changed here; an old timer belongs to the last one.
    window.addEventListener("popstate", () => { clearTimeout(readingTimer); readingTimer = null; });

    window.addEventListener("hashchange", event => {
      closeGuideLightbox(false);
      const reading = window.history?.state?.cwReading || null;
      if (event?.newURL && new URL(event.newURL).hash !== window.location.hash) return;
      const h = window.location.hash;
      const requested = pendingNavigation;
      pendingNavigation = null;
      const isAdmin = window.CodeWikiAuth?.getCurrentUser?.()?.role === "admin" && !window.CodeWikiAuth?.isAdminPreviewMode?.();
      if (isAdmin && studentPage(h)) {
        window.CodeWikiAdminMembers?.openHome?.();
        return;
      }
      if (!isAdmin && window.CodeWikiAuth?.getCurrentUser?.()?.role === "student" && h.startsWith("#admin/")) {
        window.CodeWikiTelemetry?.trackSecurityProbe?.("admin_route_probe", h);
        history.replaceState(null, "", "#doc/welcome-abap");
        renderDocument("welcome-abap");
        window.scrollTo({ top: 0, behavior: "instant" });
        return;
      }
      const appHidden = isDocumentViewHidden();
      // A tab switch can reveal the existing article, including open sections
      // and unsaved exercises. An explicit document/section link still navigates.
      if (appHidden && !requested && !pendingSectionTarget && !isAdmin &&
          isDocAccessible(window.WIKI_DOCS[currentDocId]) &&
          window.CodeWikiPlanner?.resumeDocument?.(h)) {
        currentPage = null;
        // Reusing an article skips renderDocument's normal view update.
        if (articleContainer._refreshMenu) {
          articleContainer._refreshMenu = false;
          articleContainer._applyDocView?.();
        }
        window.CodeWikiTelemetry?.trackDocView?.(currentDocId, window.WIKI_DOCS[currentDocId].title, window.CodeWikiApp.getCurrentDocView());
        return;
      }
      const page = activateRoute();
      if (page) {
        pendingSectionTarget = incomingPoint = null;
        page(event);
        return;
      }
      if (h.startsWith("#doc/")) {
        const target = incomingDocTarget(h);
        // Back and forward return to the reading position, not to the section link.
        if (reading) incomingPoint = null;
        const parsed = parseDocHash(target);
        const resolved = parsed.docId;
        const targetDoc = window.WIKI_DOCS[resolved];
        const validMode = parsed.modeHint && targetDoc?.syntaxModes?.some(m => m.id === parsed.modeHint) ? parsed.modeHint : null;
        const tab = parsed.redirectTab;
        if (isAdmin && (!targetDoc || !isDocAccessible(targetDoc))) {
          window.CodeWikiAdminMembers?.openHome?.();
          return;
        }
        if (!isAdmin && !isDocAccessible(targetDoc)) {
          history.replaceState(null, "", "#doc/welcome-abap");
          renderDocument("welcome-abap");
          window.scrollTo({ top: 0, behavior: "instant" });
          return;
        }
        // Keep a mounted article (notably SQL practice) alive across features.
        if (resolved === currentDocId && parsed.rawId === resolved) {
          if (appHidden) {
            renderNavigation();
            articleContainer._refreshMenu = false;
            document.getElementById('quizModeBtn')?.classList.toggle('hidden', !articleContainer.querySelector('.quiz-token'));
          }
          if (!consumePendingSection(resolved)) {
            if (articleContainer._applyDocView) articleContainer._applyDocView(tab, validMode);
            else if (appHidden) {
              setPageTitle(resolveDocumentPageTitle(targetDoc));
              window.CodeWikiTelemetry?.trackDocView?.(resolved, targetDoc.title);
            }
            if (!incomingPoint) restoreReadingPosition(reading);
          }
          return;
        }
        renderDocument(target);
        if (!consumePendingSection(resolved) && !incomingPoint) restoreReadingPosition(reading);
      } else if (!h) {
        if (isAdmin) {
          window.CodeWikiAdminMembers?.openHome?.();
          return;
        }
        renderDocument(getHomeDocId(currentTrack));
        restoreReadingPosition(reading);
      }
    });

    const quizModeBtn = document.getElementById("quizModeBtn");
    quizModeBtn?.addEventListener("click", () => {
      const isQuiz = document.body.classList.toggle("quiz-mode");
      quizModeBtn.classList.toggle("active", isQuiz);
      const labelEl = quizModeBtn.querySelector("span:last-child");
      if (labelEl) labelEl.textContent = isQuiz ? "암기 모드 ON" : "암기 모드";
      if (!isQuiz) {
        document.querySelectorAll(".quiz-token.revealed").forEach(el => el.classList.remove("revealed"));
      }
    });

    const THEME_STORAGE_KEY = "codewiki_theme_v1";
    const themeToggleBtn = document.getElementById("themeToggleBtn");
    const applyTheme = next => {
      const theme = next === "dark" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", theme);
      const label = theme === "light" ? "다크 모드로 전환" : "라이트 모드로 전환";
      if (themeToggleBtn) {
        themeToggleBtn.title = label;
        themeToggleBtn.setAttribute("aria-label", label);
      }
    };
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark" || savedTheme === "light") applyTheme(savedTheme);
    } catch {}
    themeToggleBtn?.addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch {}
    });

    document.addEventListener("click", e => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const zoomBtn = e.target.closest?.(".figure-zoom-trigger[data-lightbox-src]");
      if (!zoomBtn) return;
      e.preventDefault();
      openGuideLightbox(zoomBtn.getAttribute("data-lightbox-src"), zoomBtn.getAttribute("data-lightbox-caption"), zoomBtn);
    });
  }

  const sidebarPrefs = initSidebarPreferences();
  const closeWikiPreview = initWikiPreview();

  function init() {
    initWikiLinks();
    initSearch();
    initControls();

    const hash = window.location.hash;
    if (hash.startsWith("#doc/")) {
      const target = incomingDocTarget(hash);
      const parsed = parseDocHash(target);
      if (Object.hasOwn(window.WIKI_DOCS, parsed.docId)) currentDocId = target;
    }

    renderDocument(currentDocId);
    renderedAdminRole = window.CodeWikiAuth?.getCurrentUser?.()?.role === "admin";
  }

  init();
})();
