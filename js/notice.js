/* Live announcement modal for approved student accounts. */
(() => {
  const STORAGE_PREFIX = 'codewiki_notice_seen_v1:';
  const memorySeen = new Set();

  let openUserId = null;
  let openLiveNoticeId = null;
  let activeLiveAck = null;
  let previousFocus = null;
  let keydownHandler = null;

  function esc(value) {
    if (window.CodeWikiLearning?.escape) return window.CodeWikiLearning.escape(value ?? '');
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // Rendering is shared with the administrator preview and has no notice lifecycle effects.
  function renderCard(notice, { preview = false } = {}) {
    const prefix = preview ? 'noticePreview' : 'siteNotice';
    const closeAttribute = preview ? ' data-notice-preview-close' : '';
    const paragraphs = String(notice.body || '')
      .split(/\n{2,}/)
      .map(block => block.trim())
      .filter(Boolean)
      .map(block => `<li class="site-notice-item"><p>${esc(block).replace(/\n/g, '<br>')}</p></li>`)
      .join('');

    return `
      <div class="toss-card site-notice-card"${preview ? '' : ' role="dialog" aria-modal="true" aria-labelledby="siteNoticeTitle"'}>
        <div class="site-notice-header">
          <div>
            ${notice.badge ? `<span class="site-notice-badge">${esc(notice.badge)}</span>` : ''}
            <h2 id="${prefix}Title" class="site-notice-title">${esc(notice.title)}</h2>
          </div>
          <button type="button" id="${prefix}CloseBtn" class="icon-btn" aria-label="공지사항 닫기"${closeAttribute}>✕</button>
        </div>
        <ul class="site-notice-list">${paragraphs}</ul>
        ${notice.cheer ? `<div class="site-notice-cheer">${esc(notice.cheer)}</div>` : ''}
        <div class="site-notice-footer">
          <span class="site-notice-hint">관리자가 발송한 실시간 공지입니다.</span>
          <button type="button" id="${prefix}ConfirmBtn" class="toss-primary-btn site-notice-confirm-btn"${closeAttribute}>확인</button>
        </div>
      </div>
    `;
  }

  function isEligibleStudent(user) {
    return Boolean(user && user.id != null && user.role === 'student' && user.status === 'approved');
  }

  function storageKey(noticeId, userId) {
    return `${STORAGE_PREFIX}${noticeId}:${String(userId)}`;
  }

  function hasSeen(noticeId, userId) {
    const key = storageKey(noticeId, userId);
    if (memorySeen.has(key)) return true;
    try {
      return localStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  }

  function markSeen(noticeId, userId) {
    const key = storageKey(noticeId, userId);
    memorySeen.add(key);
    try {
      localStorage.setItem(key, '1');
    } catch { /* Storage can be unavailable; memory fallback still prevents repeat popups. */ }
  }

  function getModal() {
    return document.getElementById('siteNoticeModal');
  }

  function isCoveredByHigherModal() {
    const dm = document.getElementById('directMessageModal');
    const maint = document.getElementById('maintenanceOverlay');
    return Boolean((dm && !dm.classList.contains('hidden')) || (maint && !maint.classList.contains('hidden')));
  }

  function close() {
    const wasOpen = Boolean(openUserId != null || openLiveNoticeId != null);
    const modal = getModal();
    if (keydownHandler) {
      document.removeEventListener('keydown', keydownHandler);
      keydownHandler = null;
    }
    if (modal) {
      modal.classList.add('hidden');
      modal.innerHTML = '';
      modal.onclick = null;
    }
    openUserId = null;
    openLiveNoticeId = null;
    activeLiveAck = null;
    const restore = previousFocus;
    previousFocus = null;
    if (restore && typeof restore.focus === 'function') {
      try { restore.focus(); } catch {}
    }
    if (wasOpen && typeof Event === 'function') {
      try { window.dispatchEvent?.(new Event('cw-notice-closed')); } catch {}
    }
  }

  function dismiss() {
    if (openLiveNoticeId) {
      const ackId = openLiveNoticeId;
      const ackFn = activeLiveAck;
      const uid = openUserId;
      const key = uid != null ? storageKey('live:' + ackId, uid) : '';
      if (key) memorySeen.add(key);
      close();
      if (typeof ackFn === 'function') {
        try {
          Promise.resolve(ackFn(ackId)).then(ok => {
            if (ok === false) {
              if (key) memorySeen.delete(key);
            } else if (uid != null) {
              markSeen('live:' + ackId, uid);
            }
          }).catch(() => {
            if (key) memorySeen.delete(key);
          });
        } catch {
          if (key) memorySeen.delete(key);
        }
      } else if (uid != null) {
        markSeen('live:' + ackId, uid);
      }
      return;
    }
    close();
  }

  function showLiveNotice(notice, onAck) {
    const user = window.CodeWikiAuth?.getCurrentUser?.();
    if (!notice?.id || !isEligibleStudent(user) || isCoveredByHigherModal()) return false;
    const userId = String(user.id);
    const liveKey = 'live:' + String(notice.id);
    if (hasSeen(liveKey, userId)) return false;
    const modal = getModal();
    if (!modal) return false;
    // Never interrupt another visible notice; caller retries on cw-notice-closed.
    if (!modal.classList.contains('hidden')) {
      return openLiveNoticeId === String(notice.id);
    }

    close();
    openUserId = userId;
    openLiveNoticeId = String(notice.id);
    activeLiveAck = typeof onAck === 'function' ? onAck : null;
    previousFocus = document.activeElement || null;

    modal.innerHTML = renderCard(notice);

    modal.classList.remove('hidden');

    const closeBtn = document.getElementById('siteNoticeCloseBtn');
    const confirmBtn = document.getElementById('siteNoticeConfirmBtn');
    closeBtn?.addEventListener('click', dismiss);
    confirmBtn?.addEventListener('click', dismiss);
    modal.onclick = e => {
      if (e.target === modal) dismiss();
    };
    keydownHandler = e => {
      if (e.key === 'Escape' && !isCoveredByHigherModal()) {
        e.preventDefault();
        dismiss();
      }
    };
    document.addEventListener('keydown', keydownHandler);
    confirmBtn?.focus?.();
    return true;
  }

  function setUser(user) {
    if (!isEligibleStudent(user) || (openUserId != null && String(user.id) !== openUserId)) {
      close();
    }
  }

  window.CodeWikiNotice = {
    renderCard,
    showLiveNotice,
    setUser,
    close
  };
})();
