/* Standalone CodePlanner (planner.html) bootstrapper.
 * Shares CodeWiki's RPC session token (codewiki_supa_token_v1), theme preference,
 * and account-scoped checklist storage without loading CodeWiki's sidebar shell.
 */
(() => {
  'use strict';

  const SUPABASE_URL = 'https://sqsvecjixslleecobunq.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_XXOOYP_L3cxHLqpgkj0b2Q_p8Kcqviu';
  const SUPA_TOKEN_KEY = 'codewiki_supa_token_v1';
  const THEME_KEY = 'codewiki_theme_v1';

  // Signal exam-guidance.js so Part 1 wiki links open index.html#doc/... in a new tab.
  window.CODEWIKI_PLANNER_STANDALONE = true;

  const esc = value => window.CodeWikiLearning?.escape
    ? window.CodeWikiLearning.escape(value)
    : String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function getToken() {
    try { return localStorage.getItem(SUPA_TOKEN_KEY) || ''; } catch { return ''; }
  }

  function clearToken() {
    try { localStorage.removeItem(SUPA_TOKEN_KEY); } catch {}
  }

  function initTheme() {
    const btn = document.getElementById('themeToggleBtn');
    const apply = next => {
      const theme = next === 'dark' ? 'dark' : 'light';
      document.documentElement?.setAttribute?.('data-theme', theme);
      const label = theme === 'light' ? '다크 모드로 전환' : '라이트 모드로 전환';
      if (btn) {
        btn.title = label;
        btn.setAttribute('aria-label', label);
      }
    };
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'light') apply(saved);
    } catch {}
    btn?.addEventListener?.('click', () => {
      const next = document.documentElement?.getAttribute?.('data-theme') === 'light' ? 'dark' : 'light';
      apply(next);
      try { localStorage.setItem(THEME_KEY, next); } catch {}
    });
  }

  function createClient() {
    if (!window.supabase?.createClient) return null;
    return window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      accessToken: async () => null
    });
  }

  async function request(name, args) {
    if (!client?.rpc) return { data: null, error: new Error('client-unavailable') };
    if (typeof AbortController !== 'function' || typeof setTimeout !== 'function') {
      return await client.rpc(name, args);
    }
    const controller = new AbortController();
    let timer;
    try {
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(Object.assign(new Error('auth-timeout'), { code: 'TIMEOUT' }));
        }, 15000);
      });
      const req = client.rpc(name, args);
      return await Promise.race([
        typeof req?.abortSignal === 'function' ? req.abortSignal(controller.signal) : req,
        timeout
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  let version = 0;
  let client = null;
  let mountedToken = '';
  let mountedProfile, checkTimer, checkingToken;
  let retrying = false;
  // The standalone page has no wiki telemetry loop. Use the flags from its
  // existing session check for the same document and tab filters as #planner.
  const menus = window.CodeWikiProgramReview;
  let menuFlags = {};
  function isMenuEnabled(docId, tab, mode) {
    if (!menus) return true;
    return menus.isEnabled(menus.keyFor(docId, tab, mode === 'both' ? null : mode), menuFlags);
  }
  window.CodeWikiTelemetry ??= { isMenuEnabled, isProgramReviewEnabled: isMenuEnabled };

  function stopTimer() {
    if (checkTimer !== undefined) clearTimeout(checkTimer);
    checkTimer = undefined;
  }

  function scheduleCheck(delay = 60000) {
    stopTimer();
    if (mountedToken && !document.hidden && typeof setTimeout === 'function') {
      checkTimer = setTimeout(recheck, delay);
    }
  }

  function recheck() {
    if (document.hidden) return stopTimer();
    if (mountedToken && !checkingToken) void syncSession(true);
  }

  function checkAccess(profile, token) {
    if (profile.role === 'admin') {
      return request('cw_presence_heartbeat', { p_token: token, p_list: false });
    }
    const width = window.innerWidth || 1280;
    return request('cw_client_sync', {
      p_token: token, p_doc_id: 'page:planner', p_doc_label: '코드플래너',
      p_device_type: width <= 680 ? 'mobile' : width <= 1024 ? 'tablet' : 'desktop'
    });
  }

  function renderGate(gate, { badge, title, desc, showRetry = false }) {
    if (!gate) return;
    gate.innerHTML = `<div class="cp-gate-card">
      <span class="cp-gate-badge">${esc(badge)}</span>
      <h1>${esc(title)}</h1>
      <p>${esc(desc)}</p>
      <div class="cp-gate-actions">
        <a href="index.html" class="cp-gate-primary">코드위키에서 로그인하기 →</a>
        ${showRetry ? '<button type="button" id="cpGateRetry" class="cp-gate-secondary">다시 확인</button>' : ''}
      </div>
    </div>`;
    gate.hidden = false;
    gate.querySelector('#cpGateRetry')?.addEventListener('click', () => void syncSession());
  }

  function lockView(host, gate, userChip, gateProps) {
    stopTimer();
    retrying = false;
    mountedToken = '';
    mountedProfile = null;
    menuFlags = {};
    window.CodeWikiPlanner?.unmountStandalone?.();
    window.CodeWikiExamChecklist?.setUser?.(null);
    if (host) {
      host.hidden = true;
      host.innerHTML = '';
    }
    if (userChip) {
      userChip.hidden = true;
      userChip.textContent = '';
    }
    renderGate(gate, gateProps);
  }

  async function syncSession(background = false) {
    stopTimer();
    const reqVersion = ++version;
    const host = document.getElementById('plannerStandaloneHost');
    const gate = document.getElementById('plannerAuthGate');
    const userChip = document.getElementById('cpUserChip');
    const token = getToken();
    checkingToken = token;

    if (!token) {
      lockView(host, gate, userChip, {
        badge: '코드플래너 · 로그인 필요',
        title: '코드위키 계정으로 로그인해 주세요',
        desc: '코드플래너는 코드위키 승인 계정과 동일한 로그인 세션을 공유합니다. 코드위키에서 로그인하면 이 화면이 자동으로 열립니다.'
      });
      return;
    }

    if (mountedToken && mountedToken !== token) {
      lockView(host, gate, userChip, {
        badge: '코드플래너', title: '로그인 상태 확인 중…', desc: '변경된 계정을 확인하고 있습니다.'
      });
    }
    if (gate && host?.hidden) {
      gate.innerHTML = '<div class="cp-gate-card"><span class="cp-gate-badge">코드플래너</span><h1>로그인 상태 확인 중…</h1><p>저장된 코드위키 세션을 확인하고 있습니다.</p></div>';
      gate.hidden = false;
    }

    if (!client) client = createClient();
    // Revalidate in place. A successful heartbeat must not reset the input,
    // the current step or the file the student is reading.
    let profile = background && token === mountedToken ? mountedProfile : null;
    let runtime = null;
    let error = null;
    try {
      if (!profile) ({ data: profile, error } = await request('cw_me', { p_token: token }));
      if (reqVersion !== version || getToken() !== token) return;
      if (!error && profile && !profile.forced_logout &&
          (profile.role === 'admin' || (profile.role === 'student' && profile.status === 'approved'))) {
        ({ data: runtime, error } = await checkAccess(profile, token));
      }
    } catch (cause) {
      error = cause;
    } finally {
      if (reqVersion === version) checkingToken = '';
    }
    if (reqVersion !== version || getToken() !== token) return;

    if (error && error.code !== '42501') {
      if (background && mountedToken && !retrying) {
        retrying = true;
        scheduleCheck(10000);
        return;
      }
      lockView(host, gate, userChip, {
        badge: '연결 확인 필요',
        title: '로그인 상태를 확인하지 못했습니다',
        desc: '네트워크 연결을 확인한 뒤 다시 시도해 주세요.',
        showRetry: true
      });
      return;
    }

    retrying = false;
    if (error?.code === '42501' || !profile || profile.forced_logout || runtime?.forced_logout) {
      clearToken();
      lockView(host, gate, userChip, {
        badge: '세션 만료',
        title: '다시 로그인해 주세요',
        desc: '로그인 세션이 만료되었거나 다른 기기에서 로그아웃되었습니다.'
      });
      return;
    }

    const allowed = (profile.role === 'student' && profile.status === 'approved') || profile.role === 'admin';
    if (!allowed) {
      lockView(host, gate, userChip, {
        badge: profile.status === 'rejected' ? '승인 반려됨' : '승인 대기 중',
        title: profile.status === 'rejected' ? '접근 승인이 반려되었습니다' : '관리자 승인 후 이용할 수 있어요',
        desc: '코드위키에서 계정 승인이 완료되면 코드플래너를 바로 사용할 수 있습니다.',
        showRetry: true
      });
      return;
    }

    if (profile.role === 'student' && runtime?.maintenance?.enabled) {
      lockView(host, gate, userChip, {
        badge: '코드플래너', title: '잠시 점검 중입니다',
        desc: runtime.maintenance.message || '잠시 후 다시 확인해 주세요.', showRetry: true
      });
      return;
    }
    const flags = profile.role === 'student' ? runtime?.feature_flags || {} : {};
    const changed = JSON.stringify(menuFlags) !== JSON.stringify(flags);
    menuFlags = flags;
    if (!isMenuEnabled('page:planner')) {
      lockView(host, gate, userChip, {
        badge: '코드플래너', title: '코드플래너가 잠겨 있습니다',
        desc: '관리자가 메뉴 잠금을 해제한 뒤 다시 확인해 주세요.', showRetry: true
      });
      return;
    }
    if (mountedToken === token && mountedProfile?.id === profile.id && mountedProfile.role === profile.role) {
      if (changed) window.CodeWikiPlanner?.refreshMenu?.();
      scheduleCheck();
      return;
    }
    if (gate) {
      gate.hidden = true;
      gate.innerHTML = '';
    }
    if (userChip) {
      userChip.textContent = profile.full_name || profile.username || '';
      userChip.hidden = !userChip.textContent;
    }
    window.CodeWikiExamChecklist?.setUser?.(profile, client, getToken);
    if (host) {
      mountedToken = token;
      mountedProfile = profile;
      host.hidden = false;
      window.CodeWikiPlanner?.mountStandalone?.(host, profile, client, getToken);
      scheduleCheck();
    }
  }

  function boot() {
    initTheme();
    void syncSession();
    document.addEventListener?.('visibilitychange', recheck);
    window.addEventListener?.('focus', recheck);
    window.addEventListener?.('pageshow', event => {
      if (event.persisted && !checkingToken) void syncSession(true);
    });
    window.addEventListener?.('storage', event => {
      if (event.key === THEME_KEY && (event.newValue === 'dark' || event.newValue === 'light')) {
        document.documentElement?.setAttribute?.('data-theme', event.newValue);
        return;
      }
      if (event.key === null || event.key === SUPA_TOKEN_KEY) {
        void syncSession();
      }
    });
  }

  window.CodeWikiPlannerStandalone = { syncSession, boot };
  if (document.readyState === 'loading') {
    document.addEventListener?.('DOMContentLoaded', boot);
  } else {
    // Wait until deferred inline sibling scripts (exam-guidance, exam-checklist, planner) finish executing.
    queueMicrotask(boot);
  }
})();
