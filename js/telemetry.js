/* Student runtime controls, anonymous learning metrics and the separate login-linked tab history. */
(() => {
  // Dedicated Realtime topic isolated from presence.js ('cw:session-signal') to prevent Phoenix join/leave collisions.
  const SIGNAL_CHANNEL = 'cw:runtime-signal';
  const RUNTIME_EVENT = 'runtime_update';
  const DEVICE_ID_KEY = 'codewiki_device_id_v1';
  const DEFAULT_FLAGS = Object.freeze({});
  // A feature counts as open when its view has taken over the document shell.
  // Only explicitly student-wide pages are eligible for an all-student link.
  const featurePages = [
    ['page:board', '건의 게시판', 'board-mode-shell', true],
    ['page:study', '내 공부방', 'study-hidden', true],
    ['page:mentoring', '멘토링', 'mentoring-hidden'],
    ['page:foundation', '파운데이션', 'foundation-hidden'],
    ['page:fi', 'FI 공부', 'fi-study-hidden'],
    ['page:planner', '코드플래너', 'planner-hidden', true],
    ['page:map', 'Report Program', 'map-hidden', true],
    ['page:screen-map', 'Screen Program', 'map-hidden', true],
    ['page:data-game', 'DATA 미니게임', 'object-game-hidden', true]
  ];

  let session = null;
  let pollTimer = null;
  let wakeTimer = null;
  let navSyncTimer = null;
  let searchTimer = null;
  let signalChannel = null;
  let signalClient = null;
  let currentDoc = { id: '', label: '', enteredAt: 0 };
  let runtimeState = {
    maintenance: { enabled: false, message: '' },
    feature_flags: { ...DEFAULT_FLAGS },
    spotlight: { active: false, doc_id: '', section_id: '', label: '', message: '', sent_at: null }
  };
  let dismissedSpotlightAt = null;
  let lastMaintenanceKey = '';
  let lastSpotlightKey = '';
  let pendingLiveNotice = null;
  let dmQueue = [];
  let activeDmId = null;
  let dmPrevFocus = null;
  let dmKeydown = null;
  let syncUnsupported = false;
  let trackUnsupported = false;
  let memoryClientId = '';
  const ackedDmIds = new Set();
  const recentErrors = new Map();
  const recentCopies = new Map();
  const recentProbes = new Map();

  function esc(value) {
    if (window.CodeWikiLearning?.escape) return window.CodeWikiLearning.escape(value ?? '');
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function getClientId() {
    if (memoryClientId) return memoryClientId;
    try {
      const saved = localStorage.getItem(DEVICE_ID_KEY);
      if (saved && saved.length >= 8 && saved.length <= 64) {
        memoryClientId = saved;
        return saved;
      }
      const next = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
        ? crypto.randomUUID()
        : 'cw-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      memoryClientId = next.slice(0, 64);
      localStorage.setItem(DEVICE_ID_KEY, memoryClientId);
      return memoryClientId;
    } catch {
      memoryClientId = 'cw-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      return memoryClientId.slice(0, 64);
    }
  }

  function getDeviceType() {
    try {
      const w = Number(window.innerWidth) || 1280;
      const ua = String(navigator?.userAgent || '').toLowerCase();
      if (/ipad|tablet/.test(ua) || (w > 680 && w <= 1024 && /android|mobile|touch/.test(ua))) return 'tablet';
      if (w <= 680 || /iphone|ipod|android.*mobile|mobile/.test(ua)) return 'mobile';
    } catch {}
    return 'desktop';
  }

  const KST_TIME_FMT = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
  });

  function formatKstTime(value) {
    const d = new Date(value);
    if (!value || Number.isNaN(d.getTime())) return '';
    return KST_TIME_FMT.format(d);
  }

  function isOverlayOpen(id) {
    const el = document.getElementById(id);
    return Boolean(el && !el.classList.contains('hidden'));
  }

  // Presence distinguishes views; learning events continue to use the base document ID.
  // Only declared view metadata is sent, never arbitrary URL text or private note content.
  function resolveDocContext(id, title = '', view = {}) {
    const doc = window.WIKI_DOCS?.[id];
    const parts = [id];
    const labels = [title || doc?.title || id];
    const modes = doc?.syntaxModes || [];
    const mode = modes.find(m => m.id === view.modeId)
      || modes.find(m => m.id === doc.defaultSyntaxMode) || modes[0];
    if (mode) {
      parts.push(mode.id);
      labels.push(mode.label);
    }
    const tabs = doc?.sectionTabs || [];
    if (tabs.length && !mode?.widgetId) {
      const allowAll = !doc.hideAllTab;
      const defaultTab = (allowAll && doc.defaultTab === 'all') || tabs.some(t => t.id === doc.defaultTab)
        ? doc.defaultTab : tabs[0].id;
      const tabId = (allowAll && view.tabId === 'all') || tabs.some(t => t.id === view.tabId)
        ? view.tabId : defaultTab;
      const tab = tabs.find(t => t.id === tabId);
      parts.push(tabId);
      labels.push(tabId === 'all' ? '전체 보기' : (tab.labelByMode?.[mode?.id] || tab.label));
    }
    return { id: parts.join('/').slice(0, 120), label: labels.join(' › ').slice(0, 120) };
  }

  function resolveCurrentContext() {
    const h = String(window.location?.hash || '');
    const page = featurePages.find(([id]) => h === '#' + id.slice(5));
    if (page) return { id: page[0], label: page[1] };
    if (h.startsWith('#admin/')) return { id: 'page:admin', label: '관리자 페이지' };
    if (document.getElementById('appShell')?.classList?.contains('board-mode-shell')) {
      return { id: 'page:board', label: '건의 게시판' };
    }
    if (h.startsWith('#doc/')) {
      const [id, viewId] = h.slice(5).split('/');
      if (currentDoc.id === id && currentDoc.presence) return currentDoc.presence;
      const doc = window.WIKI_DOCS?.[id];
      return resolveDocContext(id, doc?.title, { modeId: viewId, tabId: doc?.sidebarTabs ? viewId : undefined });
    }
    if (currentDoc.id) return { id: currentDoc.id, label: currentDoc.label || currentDoc.id };
    return { id: 'welcome-abap', label: '홈' };
  }

  // Round-trip against the shipped catalog. Neither the hash nor free-form strings
  // (search terms, titles, note or board contents) are sent to identified history.
  function tabVisitLabel(key) {
    if (typeof key !== 'string' || !key || key.length > 120) return '';
    const page = featurePages.find(([id]) => id === key);
    if (page) return page[1];
    const [id, part, next] = key.split('/');
    if (!Object.hasOwn(window.WIKI_DOCS || {}, id)) return '';
    const doc = window.WIKI_DOCS[id];
    const view = doc.syntaxModes?.length ? { modeId: part, tabId: next } : { tabId: part };
    const context = resolveDocContext(id, doc.title, view);
    return context.id === key ? context.label : '';
  }

  function visibleFeatureKey() {
    const shell = document.getElementById('appShell');
    if (shell?.classList.contains('map-hidden')) {
      return window.location?.hash === '#screen-map' ? 'page:screen-map' : 'page:map';
    }
    return featurePages.find(([, , className]) => shell?.classList.contains(className))?.[0] || '';
  }

  function displayedTabKey() {
    const feature = visibleFeatureKey();
    if (feature) return feature;
    const hash = window.location?.hash || '';
    if (hash && !hash.startsWith('#doc/')) return '';
    const view = window.CodeWikiApp?.getCurrentDocView?.();
    if (!view || !Object.hasOwn(window.WIKI_DOCS || {}, view.id)) return '';
    return resolveDocContext(view.id, window.WIKI_DOCS[view.id].title, view).id;
  }

  function queueVisit(key) {
    const s = session;
    if (!s?.workspaceReady || s.stopped || s.visitsDisabled || document.hidden ||
        runtimeState.maintenance?.enabled || !tabVisitLabel(key)) return;
    // Auth changes before the feature modules finish switching workspaces.
    if (window.CodeWikiAuth?.getSessionToken?.() !== s.token) return;
    if (s.lastVisit !== key && s.visits.length < 100) {
      s.visits.push({ key, at: Date.now() });
      s.lastVisit = key;
    }
    void writeVisits(s);
  }

  async function writeVisits(s) {
    if (s.writingVisits || !s.visits.length || s.visitsDisabled || s.stopped) return;
    const client = window.CodeWikiAuth?.getSupabaseClient?.();
    if (!client?.rpc) return;
    s.writingVisits = true;
    try {
      // Serialize navigation so A → B → A stays in order even on a slow connection.
      while (session === s && !s.stopped && s.visits.length) {
        const { key, at } = s.visits[0];
        // The DB timestamps arrivals. Do not replay old navigation after a long outage.
        if (Date.now() - at > 60000) {
          s.visits.shift();
          if (!s.visits.length) { s.lastVisit = ''; queueVisit(displayedTabKey()); }
          continue;
        }
        const request = client.rpc('cw_record_tab_visit', { p_token: s.token, p_tab_key: key });
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        s.visitController = controller;
        let timeout;
        const deadline = new Promise((_, reject) => {
          timeout = setTimeout(() => { controller?.abort(); reject(Error('tab-visit-timeout')); }, 12000);
        });
        let result;
        try { result = await Promise.race([controller && request.abortSignal ? request.abortSignal(controller.signal) : request, deadline]); }
        finally { clearTimeout(timeout); s.visitController = null; }
        if (session !== s) return;
        if (result?.error) {
          // An invalid tab key will never succeed on retry. Keep later visits in order.
          if (result.error.code === '22023') {
            s.visits.shift();
            continue;
          }
          s.visitsDisabled = ['PGRST202', '42501'].includes(result.error.code);
          if (s.visitsDisabled) s.visits.length = 0;
          return;
        }
        s.visits.shift();
      }
    } catch { /* A subsequent visible sync retries a transient failure. */ }
    finally { s.writingVisits = false; }
  }

  function teardownSignal() {
    clearTimeout(wakeTimer); wakeTimer = null;
    const ch = signalChannel, client = signalClient;
    signalChannel = null; signalClient = null;
    if (ch) {
      try { client?.removeChannel?.(ch); } catch {}
    }
  }

  function setupSignal(s) {
    teardownSignal();
    if (!s || s.role !== 'student') return;
    const client = window.CodeWikiAuth?.getSupabaseClient?.();
    if (typeof client?.channel !== 'function') return;
    try {
      const ch = client.channel(SIGNAL_CHANNEL);
      signalChannel = ch; signalClient = client;
      ch.on('broadcast', { event: RUNTIME_EVENT }, () => {
        if (session !== s || s.stopped) return;
        const now = Date.now();
        if (now - s.wakeAt < 3000) return;
        s.wakeAt = now;
        if (document.hidden) { s.needsSync = true; return; }
        s.needsSync = true;
        clearTimeout(wakeTimer);
        const jitter = 150 + Math.floor(Math.random() * 550);
        wakeTimer = setTimeout(() => {
          wakeTimer = null;
          if (session === s && !s.stopped) void syncNow(true);
        }, jitter);
      }).subscribe();
    } catch { teardownSignal(); }
  }

  async function notifyRuntimeUpdate() {
    const client = window.CodeWikiAuth?.getSupabaseClient?.();
    if (typeof client?.channel !== 'function') return false;
    let ch = null;
    try {
      ch = client.channel(SIGNAL_CHANNEL);
      if (typeof ch.httpSend === 'function') {
        const res = await ch.httpSend(RUNTIME_EVENT, { at: Date.now() });
        return res?.success === true || res === 'ok';
      }
      const status = await ch.send({ type: 'broadcast', event: RUNTIME_EVENT, payload: { at: Date.now() } });
      return status === 'ok';
    } catch { return false; }
    finally {
      if (ch) { try { client.removeChannel?.(ch); } catch {} }
    }
  }

  function renderMaintenance() {
    const overlay = document.getElementById('maintenanceOverlay');
    if (!overlay) return;
    const show = Boolean(session?.role === 'student' && runtimeState.maintenance?.enabled);
    const msg = runtimeState.maintenance?.message || '현재 사이트 점검 중입니다. 잠시 후 다시 이용해 주세요.';
    const nextKey = show ? `on:${msg}` : 'off';
    const layout = document.getElementById('appLayout');
    // The reader owns the checklist while open. Let it detach the panel before
    // closing other dialogs, and prevent a pending file restore from reopening it.
    if (!lastMaintenanceKey || show !== lastMaintenanceKey.startsWith('on:')) {
      window.CodeWikiExamChecklist?.setMaintenance?.(show);
    }
    if (!show) {
      if (lastMaintenanceKey !== 'off') {
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
        document.body?.classList?.remove('maintenance-locked');
        if (layout) layout.inert = false;
        lastMaintenanceKey = 'off';
        window.CodeWikiApp?.restorePageTitle?.();
      }
      return;
    }
    // Close any active student overlays/dialogs so Escape cannot dismiss hidden notices underneath.
    window.CodeWikiNotice?.close?.();
    closeDmModal();
    document.getElementById('boardWriteModal')?.classList?.add('hidden');
    try {
      document.querySelectorAll?.('dialog[open]')?.forEach?.(d => d.close?.());
    } catch {}
    document.body?.classList?.add('maintenance-locked');
    if (layout) layout.inert = true;
    if (lastMaintenanceKey === nextKey && !overlay.classList.contains('hidden')) return;
    lastMaintenanceKey = nextKey;
    overlay.innerHTML = `
      <div class="toss-card maintenance-card" role="alertdialog" aria-modal="true" aria-labelledby="maintenanceTitle">
        <span class="site-notice-badge">사이트 점검 안내</span>
        <h2 id="maintenanceTitle" class="maintenance-title">잠시 점검 중입니다</h2>
        <p class="maintenance-desc">${esc(msg).replace(/\n/g, '<br>')}</p>
        <div class="maintenance-actions">
          <button type="button" id="maintenanceRetryBtn" class="toss-primary-btn">다시 확인</button>
          <button type="button" id="maintenanceLogoutBtn" class="toss-chip-btn">로그아웃</button>
        </div>
      </div>`;
    overlay.classList.remove('hidden');
    window.CodeWikiApp?.setPageTitle?.('점검 중', { remember: false });
    const retryBtn = document.getElementById('maintenanceRetryBtn');
    retryBtn?.addEventListener('click', () => void syncNow(true));
    document.getElementById('maintenanceLogoutBtn')?.addEventListener('click', () => void window.CodeWikiAuth?.logout?.());
    retryBtn?.focus?.();
  }

  function applyFeatureFlags() {
    const flags = runtimeState.feature_flags || DEFAULT_FLAGS;
    window.CodeWikiProgramReview?.syncSidebar({ flags });
    if (session?.role !== 'student') return;
    window.CodeWikiBoard?.syncMenuLock?.();
    const h = String(window.location?.hash || '');
    const rawDocId = h.startsWith('#doc/') ? h.slice(5).split(/[/?]/)[0] : '';
    const docId = window.WIKI_DOC_REDIRECTS?.[rawDocId] || rawDocId;
    const page = window.CodeWikiTelemetry?.studentPages?.().find(([id]) => h === '#' + id.slice(5));
    const board = window.document?.getElementById('appShell')?.classList.contains('board-mode-shell');
    const blocked = window.CodeWikiProgramReview?.isEnabled(page?.[0] || docId, flags) === false ||
      (board && window.CodeWikiProgramReview?.isEnabled('page:board', flags) === false);
    if (blocked) {
      window.CodeWikiBoard?.closeIfActive?.();
      window.CodeWikiStudy?.leave?.();
      window.CodeWikiMentoring?.leave?.();
      window.CodeWikiFoundation?.leave?.();
      window.CodeWikiFiStudy?.leave?.();
      window.CodeWikiPlanner?.leave?.();
      window.CodeWikiObjectGame?.leave?.();
      window.CodeWikiKnowledgeMap?.leave?.();
      try { history.replaceState(null, '', '#doc/welcome-abap'); } catch {}
      window.CodeWikiApp?.openDoc?.('welcome-abap');
    }
  }

  function renderSpotlight() {
    const banner = document.getElementById('liveSpotlightBanner');
    if (!banner) return;
    const sp = runtimeState.spotlight;
    const spotlight = window.CodeWikiSpotlight;
    const target = session?.role === 'student' &&
      window.location?.hash !== '#planner' &&
      !runtimeState.maintenance?.enabled &&
      sp?.active &&
      sp.doc_id &&
      sp.sent_at &&
      dismissedSpotlightAt !== sp.sent_at &&
      spotlight?.resolve(sp, spotlight.catalog(runtimeState.feature_flags));
    if (!target) {
      if (lastSpotlightKey !== 'off') {
        banner.hidden = true;
        banner.innerHTML = '';
        lastSpotlightKey = 'off';
      }
      return;
    }
    const label = (typeof sp.label === 'string' && sp.label.trim()) || target.title;
    const msg = sp.message || '지금 함께 볼 화면을 열어 보세요.';
    const nextKey = `${sp.sent_at}|${sp.doc_id}|${sp.section_id || ''}|${label}|${msg}`;
    if (lastSpotlightKey === nextKey && !banner.hidden) return;
    lastSpotlightKey = nextKey;
    banner.innerHTML = `
      <div class="live-spotlight-inner" role="region" aria-label="수업 실시간 안내">
        <span class="live-spotlight-badge">LIVE 안내</span>
        <div class="live-spotlight-text">
          <strong>${esc(label)}</strong>
          <span>${esc(msg)}</span>
        </div>
        <div class="live-spotlight-actions">
          <button type="button" class="toss-primary-btn live-spotlight-go" data-spotlight-go>바로 이동</button>
          <button type="button" class="icon-btn live-spotlight-close" data-spotlight-dismiss aria-label="안내 닫기">✕</button>
        </div>
      </div>`;
    banner.hidden = false;
    const dismiss = () => {
      if (lastSpotlightKey !== nextKey) return;
      dismissedSpotlightAt = sp.sent_at;
      renderSpotlight();
    };
    banner.querySelector('[data-spotlight-go]')?.addEventListener('click', () => {
      if (session?.role !== 'student' || runtimeState.maintenance?.enabled || lastSpotlightKey !== nextKey ||
          !spotlight.open(sp, runtimeState.feature_flags)) return;
      dismiss();
    });
    banner.querySelector('[data-spotlight-dismiss]')?.addEventListener('click', dismiss);
  }

  function closeDmModal() {
    if (dmKeydown) {
      document.removeEventListener('keydown', dmKeydown);
      dmKeydown = null;
    }
    const modal = document.getElementById('directMessageModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.innerHTML = '';
      modal.onclick = null;
    }
    activeDmId = null;
    const restore = dmPrevFocus;
    dmPrevFocus = null;
    if (restore && typeof restore.focus === 'function') {
      try { restore.focus(); } catch {}
    }
  }

  function flushDeferredModals() {
    if (session?.role !== 'student' || runtimeState.maintenance?.enabled) return;
    if (isOverlayOpen('authGateOverlay')) return;
    if (pendingLiveNotice?.id && !isOverlayOpen('siteNoticeModal')) {
      const notice = pendingLiveNotice;
      const s = session;
      const shown = window.CodeWikiNotice?.showLiveNotice?.(notice, async noticeId => {
        if (session !== s || !s?.token) return false;
        const client = window.CodeWikiAuth?.getSupabaseClient?.();
        if (!client?.rpc) return false;
        const res = await client.rpc('cw_ack_notice', { p_token: s.token, p_notice_id: noticeId });
        return !res?.error && res?.data?.ok !== false;
      });
      if (shown) {
        pendingLiveNotice = null;
        return;
      }
      pendingLiveNotice = null;
    }
    if (!isOverlayOpen('siteNoticeModal')) showNextDm();
  }

  function showNextDm() {
    const modal = document.getElementById('directMessageModal');
    if (!modal || session?.role !== 'student' || runtimeState.maintenance?.enabled) return;
    if (isOverlayOpen('authGateOverlay') || isOverlayOpen('siteNoticeModal')) return;
    if (activeDmId || !dmQueue.length) return;
    const msg = dmQueue[0];
    const s = session;
    if (!msg?.id) return;
    activeDmId = msg.id;
    dmPrevFocus = document.activeElement || null;
    const bodyHtml = esc(msg.body || '').replace(/\n/g, '<br>');
    modal.innerHTML = `
      <div class="toss-card site-notice-card dm-notice-card" role="dialog" aria-modal="true" aria-labelledby="dmNoticeTitle">
        <div class="site-notice-header">
          <div>
            <span class="site-notice-badge dm-badge">관리자 1:1 알림</span>
            <h2 id="dmNoticeTitle" class="site-notice-title">${esc(msg.title)}</h2>
          </div>
          <button type="button" id="dmCloseBtn" class="icon-btn" aria-label="알림 닫기">✕</button>
        </div>
        <div class="dm-notice-body">${bodyHtml}</div>
        <div class="site-notice-footer">
          <span class="site-notice-hint">${esc(formatKstTime(msg.created_at))}</span>
          <button type="button" id="dmConfirmBtn" class="toss-primary-btn site-notice-confirm-btn">확인</button>
        </div>
      </div>`;
    modal.classList.remove('hidden');

    const ack = () => {
      if (session !== s || activeDmId !== msg.id) return;
      const targetId = msg.id;
      ackedDmIds.add(targetId);
      dmQueue = dmQueue.filter(item => item.id !== targetId);
      closeDmModal();
      if (s?.token) {
        const client = window.CodeWikiAuth?.getSupabaseClient?.();
        Promise.resolve(client?.rpc?.('cw_ack_direct_message', { p_token: s.token, p_message_id: targetId }))
          .then(res => { if (session === s && res?.error) ackedDmIds.delete(targetId); })
          .catch(() => { if (session === s) ackedDmIds.delete(targetId); });
      }
      flushDeferredModals();
    };
    document.getElementById('dmCloseBtn')?.addEventListener('click', ack);
    document.getElementById('dmConfirmBtn')?.addEventListener('click', ack);
    modal.onclick = e => { if (e.target === modal) ack(); };
    dmKeydown = e => {
      if (e.key === 'Escape' && !isOverlayOpen('maintenanceOverlay')) {
        e.preventDefault();
        ack();
      }
    };
    document.addEventListener('keydown', dmKeydown);
    document.getElementById('dmConfirmBtn')?.focus?.();
  }

  function applyRuntimeState(data) {
    if (!data || typeof data !== 'object') return;
    const previousFlags = runtimeState.feature_flags;
    runtimeState = {
      maintenance: data.maintenance || { enabled: false, message: '' },
      feature_flags: { ...DEFAULT_FLAGS, ...(data.feature_flags || {}) },
      spotlight: data.spotlight || { active: false, doc_id: '', section_id: '', label: '', message: '', sent_at: null }
    };
    renderMaintenance();
    applyFeatureFlags();
    renderSpotlight();

    if (session?.role === 'student' && data.student_tools && typeof data.student_tools === 'object') {
      window.CodeWikiAuth?.applyStudentTools?.(data.student_tools);
    }
    const changed = JSON.stringify(previousFlags) !== JSON.stringify(runtimeState.feature_flags);
    window.CodeWikiApp?.syncMenuLocks?.(changed);
    if (changed) window.CodeWikiPlanner?.refreshMenu?.();

    if (session?.role === 'student' && !runtimeState.maintenance?.enabled) {
      if (data.active_notice?.id) pendingLiveNotice = data.active_notice;
      if (Array.isArray(data.direct_messages) && data.direct_messages.length) {
        const known = new Set(dmQueue.map(m => m.id));
        for (const m of data.direct_messages) {
          if (m?.id && !known.has(m.id) && !ackedDmIds.has(m.id)) {
            dmQueue.push(m);
            known.add(m.id);
          }
        }
      }
      flushDeferredModals();
    }
  }

  function schedulePoll(s, delay = 90000) {
    clearTimeout(pollTimer);
    if (session === s && !s.stopped && !document.hidden && !syncUnsupported) {
      pollTimer = setTimeout(() => void syncNow(false), Math.max(5000, delay));
    }
  }

  async function syncNow(force = false) {
    const s = session;
    if (!s || s.stopped || syncUnsupported || s.role !== 'student') return;
    if (s.busy) {
      if (force) s.needsSync = true;
      return;
    }
    if (document.hidden && !force) return;
    const now = Date.now();
    if (!force && !s.needsSync && now - s.lastSyncAt < 25000) {
      schedulePoll(s, 90000 - (now - s.lastSyncAt));
      return;
    }
    s.needsSync = false;
    s.busy = true;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    s.controller = controller;
    let deadline;
    const ctx = resolveCurrentContext();
    try {
      const client = window.CodeWikiAuth?.getSupabaseClient?.();
      if (!client) return;
      const request = client.rpc('cw_client_sync', {
        p_token: s.token,
        p_doc_id: ctx.id,
        p_doc_label: ctx.label,
        p_device_type: getDeviceType(),
        p_client_id: getClientId()
      });
      const timeout = new Promise((_, reject) => {
        deadline = setTimeout(() => {
          controller?.abort?.();
          reject(Error('sync-timeout'));
        }, 15000);
      });
      const result = await Promise.race([
        controller && typeof request?.abortSignal === 'function' ? request.abortSignal(controller.signal) : request,
        timeout
      ]);
      if (session !== s) return;
      if (result.error) {
        if (result.error.code === 'PGRST202') {
          syncUnsupported = true;
          return;
        }
        if (result.error.code === '42501') {
          s.stopped = true;
          clearTimeout(pollTimer);
          teardownSignal();
          const detail = result.error.details || result.error.detail;
          if (detail === 'CW_ADMIN_LOGOUT' && typeof window.CodeWikiAuth?.handleForcedLogout === 'function') {
            window.CodeWikiAuth.handleForcedLogout('관리자에 의해 로그아웃되었습니다.', { reason: 'admin_logout' });
          } else if (detail === 'CW_SESSION_REPLACED' && typeof window.CodeWikiAuth?.handleForcedLogout === 'function') {
            window.CodeWikiAuth.handleForcedLogout('다른 곳에서 로그인되어 자동 로그아웃되었습니다.', { reason: 'another_login' });
          } else {
            void window.CodeWikiAuth?.refresh?.();
          }
          return;
        }
        return;
      }
      s.lastSyncAt = Date.now();
      applyRuntimeState(result.data);
      if (!document.hidden) void writeVisits(s);
    } catch {
      /* Transient network/timeout failures retry on next poll. */
    } finally {
      clearTimeout(deadline);
      s.busy = false;
      s.controller = null;
      if (session === s && !s.stopped) {
        schedulePoll(s, 90000);
        if (s.needsSync) void syncNow(true);
      }
    }
  }

  function sendEvent(type, target, meta = {}) {
    const s = session;
    if (!s || s.role !== 'student' || trackUnsupported) return;
    const cleanTarget = String(target || '').trim().slice(0, 200);
    if (!cleanTarget) return;
    const client = window.CodeWikiAuth?.getSupabaseClient?.();
    if (!client?.rpc) return;
    Promise.resolve(client.rpc('cw_track_event', {
      p_token: s.token,
      p_type: type,
      p_target: cleanTarget,
      p_meta: meta && typeof meta === 'object' ? meta : {},
      p_device_type: getDeviceType()
    })).then(res => {
      if (session === s && res?.error?.code === 'PGRST202') trackUnsupported = true;
    }).catch(() => {});
  }

  function flushDocStay() {
    if (!session || session.role !== 'student' || !currentDoc.id || !currentDoc.enteredAt) return;
    const elapsedSec = Math.round((Date.now() - currentDoc.enteredAt) / 1000);
    currentDoc.enteredAt = Date.now();
    if (elapsedSec >= 3 && elapsedSec <= 3600) {
      sendEvent('doc_stay', currentDoc.id, { duration_sec: elapsedSec });
    }
  }

  function trackDocView(docId, docTitle = '', view = {}) {
    const id = String(docId || '').trim();
    if (!id) return;
    if (currentDoc.id && currentDoc.id !== id) flushDocStay();
    const changed = currentDoc.id !== id;
    const presence = resolveDocContext(id, docTitle, view);
    const viewChanged = currentDoc.presence?.id !== presence.id || currentDoc.presence?.label !== presence.label;
    currentDoc = {
      id, label: String(docTitle || id).slice(0, 120), presence,
      enteredAt: changed ? Date.now() : currentDoc.enteredAt
    };
    if (!session || session.role !== 'student') return;
    if ((!window.location?.hash || window.location.hash.startsWith('#doc/')) && !visibleFeatureKey()) queueVisit(presence.id);
    if (changed) sendEvent('doc_view', id, {});
    if (!viewChanged) return;
    clearTimeout(navSyncTimer);
    navSyncTimer = setTimeout(() => {
      if (session && !session.stopped) void syncNow(true);
    }, 900);
  }

  function trackSearch(query, resultCount) {
    clearTimeout(searchTimer);
    if (!session || session.role !== 'student') return;
    const q = String(query || '').trim().toLowerCase();
    if (q.length < 2) return;
    searchTimer = setTimeout(() => {
      if (!session || session.role !== 'student') return;
      sendEvent(Number(resultCount) > 0 ? 'search' : 'search_empty', q.slice(0, 80), {
        results: Math.max(0, Number(resultCount) || 0)
      });
    }, 1200);
  }

  function trackCodeCopy(docId) {
    if (!session || session.role !== 'student' || !docId) return;
    const now = Date.now();
    if (now - (recentCopies.get(docId) || 0) < 10000) return;
    recentCopies.set(docId, now);
    sendEvent('code_copy', docId, {});
  }

  function trackQuizAnswer(source, targetKey, label, correct) {
    if (!session || session.role !== 'student' || !targetKey) return;
    sendEvent('quiz_answer', String(targetKey).slice(0, 120), {
      source: String(source || 'quiz').slice(0, 40),
      label: String(label || targetKey).slice(0, 120),
      correct: Boolean(correct)
    });
  }

  function sanitizeErrorText(text) {
    return String(text || '')
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '[redacted]')
      .slice(0, 260);
  }

  function trackClientError(source, message) {
    if (!session || session.role !== 'student') return;
    const clean = sanitizeErrorText(message);
    if (!clean) return;
    const now = Date.now();
    for (const [key, ts] of recentErrors) {
      if (now - ts > 60000) recentErrors.delete(key);
    }
    if (recentErrors.has(clean) || recentErrors.size >= 5) return;
    recentErrors.set(clean, now);
    const page = sanitizeErrorText(window.location?.hash || '#home').slice(0, 140);
    sendEvent('client_error', page, { source: String(source || 'error').slice(0, 40), message: clean });
  }

  function trackSecurityProbe(kind, target) {
    if (!session || session.role !== 'student') return;
    const cleanKind = String(kind || 'probe').trim().slice(0, 40);
    const cleanTarget = sanitizeErrorText(target || window.location?.hash || '').slice(0, 120);
    if (!cleanTarget) return;
    const now = Date.now();
    const key = `${cleanKind}|${cleanTarget}`;
    if (now - (recentProbes.get(key) || 0) < 15000) return;
    recentProbes.set(key, now);
    sendEvent('security_probe', cleanTarget, { kind: cleanKind });
  }

  function setUser(user) {
    const token = window.CodeWikiAuth?.getSessionToken?.() || '';
    if (session && user && session.id === user.id && session.token === token && session.role === user.role && session.status === user.status) {
      return;
    }
    flushDocStay();
    clearTimeout(pollTimer); clearTimeout(navSyncTimer); clearTimeout(searchTimer);
    session?.controller?.abort?.();
    session?.visitController?.abort();
    session?.featureObserver?.disconnect();
    teardownSignal();
    closeDmModal();
    dmQueue = [];
    ackedDmIds.clear();
    recentCopies.clear();
    recentErrors.clear();
    recentProbes.clear();
    pendingLiveNotice = null;
    syncUnsupported = false;
    trackUnsupported = false;
    currentDoc = { id: '', label: '', enteredAt: 0 };
    dismissedSpotlightAt = null;
    lastMaintenanceKey = '';
    lastSpotlightKey = '';
    runtimeState = {
      maintenance: { enabled: false, message: '' },
      feature_flags: { ...DEFAULT_FLAGS },
      spotlight: { active: false, doc_id: '', section_id: '', label: '', message: '', sent_at: null }
    };
    session = null;
    window.CodeWikiProgramReview?.syncSidebar({ flags: DEFAULT_FLAGS });
    window.CodeWikiApp?.syncMenuLocks?.(true);
    renderMaintenance();
    renderSpotlight();

    // Only approved student sessions need runtime control sync & anonymous telemetry.
    if (token && user?.role === 'student' && user.status === 'approved') {
      session = {
        id: user.id,
        role: user.role,
        status: user.status,
        token,
        lastSyncAt: 0,
        wakeAt: 0,
        needsSync: false,
        busy: false,
        stopped: false,
        controller: null,
        workspaceReady: false,
        visitsDisabled: false,
        writingVisits: false,
        visits: [],
        lastVisit: '',
        visitController: null
      };
      const shell = document.getElementById('appShell');
      if (shell && typeof MutationObserver === 'function') {
        const s = session;
        s.featureObserver = new MutationObserver(() => {
          if (session !== s) return;
          queueVisit(displayedTabKey());
          // Planner.leave() can restore the wiki via replaceState without a hashchange.
          if (lastSpotlightKey === 'off' && runtimeState.spotlight?.active) renderSpotlight();
        });
        s.featureObserver.observe(shell, { attributes: true, attributeFilter: ['class'] });
      }
      setupSignal(session);
      void syncNow(true);
    }
  }

  function isProgramReviewEnabled(docId) {
    if (!session || session.role !== 'student') return true;
    return window.CodeWikiProgramReview?.isEnabled(docId, runtimeState.feature_flags) !== false;
  }

  function isMenuEnabled(docId, tab, mode) {
    if (!session || !docId) return true;
    const menu = window.CodeWikiProgramReview;
    const key = menu?.keyFor?.(docId, tab, mode === 'both' ? null : mode) || docId;
    return menu?.isEnabled(key, runtimeState.feature_flags) !== false;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flushDocStay();
      clearTimeout(pollTimer);
    } else if (session && !session.stopped) {
      if (currentDoc.id) currentDoc.enteredAt = Date.now();
      session.lastVisit = ''; // Visibility may start a new server-side revisit.
      queueVisit(displayedTabKey());
      void syncNow(true);
    }
  });

  window.addEventListener('hashchange', () => {
    if (!session || session.role !== 'student') return;
    applyFeatureFlags();
    // Switching tabs hides the banner without acknowledging the active broadcast.
    if (runtimeState.spotlight?.active) renderSpotlight();
    const h = String(window.location?.hash || '');
    if (h.startsWith('#admin/')) {
      trackSecurityProbe('admin_route_probe', h);
    }
    if (!h.startsWith('#doc/')) {
      flushDocStay();
      const ctx = resolveCurrentContext();
      // Report and Screen maps share a shell class, so their transition
      // can leave the class observer idle. Only count a visible destination.
      if (ctx.id === visibleFeatureKey() && h === '#' + ctx.id.slice(5)) queueVisit(ctx.id);
      currentDoc = { id: ctx.id, label: ctx.label, enteredAt: Date.now() };
      clearTimeout(navSyncTimer);
      navSyncTimer = setTimeout(() => { if (session && !session.stopped) void syncNow(true); }, 900);
    }
  });

  window.addEventListener('cw-notice-closed', flushDeferredModals);
  window.addEventListener('online', () => {
    if (session) { session.lastVisit = ''; queueVisit(displayedTabKey()); }
  });
  window.addEventListener('cw-workspace-ready', () => {
    if (session) {
      session.workspaceReady = true;
      queueVisit(displayedTabKey());
    }
    flushDeferredModals();
  });

  window.addEventListener('error', event => {
    const msg = event?.message || event?.error?.message || '';
    if (msg) trackClientError('window.error', msg);
  });

  window.addEventListener('unhandledrejection', event => {
    const reason = event?.reason;
    const msg = typeof reason === 'string' ? reason : (reason?.message || '');
    if (msg && !/aborted|abort/i.test(msg)) trackClientError('unhandledrejection', msg);
  });

  window.CodeWikiTelemetry = {
    isMenuEnabled,
    setUser,
    syncNow,
    notifyRuntimeUpdate,
    trackDocView,
    tabVisitLabel,
    spotlightPages: () => featurePages.filter(([, , , shared]) => shared).map(([id, title]) => [id, title]),
    studentPages: () => featurePages.map(([id, title]) => [id, title]),
    trackSearch,
    trackCodeCopy,
    trackQuizAnswer,
    trackClientError,
    trackSecurityProbe,
    isProgramReviewEnabled,
    getFeatureFlags: () => ({ ...runtimeState.feature_flags,
      programReviewTabs: window.CodeWikiProgramReview?.getTabFlags(runtimeState.feature_flags) || {} }),
    getClientId,
    getDeviceType
  };
})();
