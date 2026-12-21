/**
 * ============================================================================
 * [우리 반 위키 수정·업데이트 건의 게시판: js/board.js]
 * ----------------------------------------------------------------------------
 * - 로그인한 우리 반 학생들이 공부하다가 추가/수정할 내용을 남기는 게시판입니다.
 * - 관리자(본인)는 건의글을 확인하고 [AI 요청용 복사]로 손쉽게 업데이트한 뒤,
 *   [반영 완료] 상태로 변경하거나 한 줄 답변을 남길 수 있습니다.
 * - Supabase RPC로 저장하며, 연결을 설정하지 않은 데모에서만 LocalStorage를 사용합니다.
 * ============================================================================
 */
(function () {
  let pendingRead = null;
  async function fetchPosts() {
    const client = window.CodeWikiAuth?.getSupabaseClient();
    const token = window.CodeWikiAuth?.getSessionToken();
    if (!client) throw new Error("서버 연결을 확인해 주세요.");
    if (!token) return [];
    if (pendingRead?.token === token) return pendingRead.promise;
    const request = {token};
    // Bound the read so a stalled request never pins every later badge/board load.
    const timed = window.CodeWikiLearning?.rpcWithTimeout;
    request.promise = Promise.resolve().then(() => timed
        ? timed(() => client.rpc("cw_list_posts", {p_token:token}))
        : client.rpc("cw_list_posts", {p_token:token}))
      .then(({data, error}) => { if (error) throw error; return data || []; })
      .finally(() => { if (pendingRead === request) pendingRead = null; });
    pendingRead = request;
    return request.promise;
  }

  let currentFilter = "all"; // 'all' | 'open' | 'done'
  let isBoardViewActive = false;
  let loadedPosts = null;
  let viewVersion = 0;
  let badgeVersion = 0;
  let modalVersion = 0;
  let suspendedPost = null;

  function formatPostTime(value) {
    const raw = String(value ?? "");
    if (!raw) return "";
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw)) return raw.slice(0, 16);
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return raw.slice(0, 16);
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false
    }).formatToParts(d).map(p => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day} ${parts.hour === "24" ? "00" : parts.hour}:${parts.minute}`;
  }

  function runTimedRpc(client, name, args) {
    const run = () => client.rpc(name, args);
    return window.CodeWikiLearning?.rpcWithTimeout ? window.CodeWikiLearning.rpcWithTimeout(run) : run();
  }

  const boardPage = document.getElementById("boardPage");
  const writeModal = document.getElementById("boardWriteModal");
  const openBoardBtn = document.getElementById("openBoardBtn");
  const boardOpenCountBadge = document.getElementById("boardOpenCountBadge");

  const boardLocked = () => window.CodeWikiTelemetry?.isMenuEnabled?.('page:board') === false;
  // The board remains readable in student preview. Every route into its
  // shared post form (including missing-document links) is read-only there.
  const postLocked = () => boardLocked() || window.CodeWikiAuth?.isAdminPreviewMode?.();

  // Check the live token as well. Another tab can change it before the
  // storage event clears this page's old account and buttons.
  function postActor() {
    const user = window.CodeWikiAuth?.getCurrentUser();
    if (!user?.id || boardUserKey !== `${user.id}:${user.role}` || !boardToken ||
        boardToken !== window.CodeWikiAuth.getSessionToken() || postLocked()) return null;
    return user;
  }

  // Only deletion also permits the approved author of that particular post.
  function canManagePost(deleting = null, user = postActor()) {
    return user?.role === 'admin' || (user?.status === 'approved' && deleting?.author_id === user.id);
  }

  // Keep the form in memory only. A dismissed, submitted or replaced draft
  // must not reappear when a later settings refresh unlocks the board.
  function syncMenuLock() {
    if (!writeModal) return;
    const writing = document.getElementById('boardWriteForm');
    if (!writing && !document.getElementById('replyForm')) return;
    const submit = document.getElementById(writing ? 'submitPostBtn' : 'saveReplyBtn');
    if (writing ? postLocked() : !canManagePost()) {
      if (!writeModal.classList.contains('hidden')) suspendedPost = modalVersion;
      submit.disabled = true;
      writeModal.classList.add('hidden');
    } else if (suspendedPost === modalVersion && !writeModal._saving &&
               !document.body?.classList.contains('maintenance-locked')) {
      suspendedPost = null;
      submit.disabled = false;
      writeModal.classList.remove('hidden');
      document.getElementById(writing ? 'postTitle' : 'replyNote')?.focus?.();
    }
  }

  // 상단 게시판 미반영 건수 배지 업데이트
  async function refreshBadge() {
    const version = ++badgeVersion, token = window.CodeWikiAuth?.getSessionToken();
    try {
      const posts = await fetchPosts();
      if (version === badgeVersion && token === window.CodeWikiAuth?.getSessionToken()) updateBadge(posts);
    } catch { /* Keep the last known count; the board provides a visible retry. */ }
  }

  function updateBadge(posts) {
    const openCount = posts.filter(p => p.status === "open").length;
    if (boardOpenCountBadge) {
      if (openCount > 0) {
        boardOpenCountBadge.textContent = openCount;
        boardOpenCountBadge.classList.remove("hidden");
      } else {
        boardOpenCountBadge.classList.add("hidden");
      }
    }
  }

  // 게시판 뷰 열기 (중앙 메인 영역을 건의 게시판으로 전환)
  function routeBoard() {
    if (window.location.hash !== '#board') return closeIfActive();
    if (boardUserKey && !boardLocked()) return openBoardView();
  }

  function backToWikiLink() {
    const app = window.CodeWikiApp;
    const view = app?.getCurrentDocView?.();
    const id = view?.id || app?.getCurrentDocId?.() || 'welcome-abap';
    const doc = window.WIKI_DOCS?.[id];
    const path = escapeHtml((doc && app?.documentPath?.(doc, view?.tabId, view?.modeId)) || id);
    return `<a id="backToWikiBtn" class="toss-chip-btn" href="#doc/${path}" data-doc="${path}">← 위키 문서로 돌아가기</a>`;
  }

  async function openBoardView() {
    if (boardLocked()) return;
    if (window.location && window.location.hash !== '#board') {
      window.location.hash = '#board';
      return;
    }
    const version = ++viewVersion, token = window.CodeWikiAuth?.getSessionToken();
    const isCurrent = () => version === viewVersion && isBoardViewActive && token === window.CodeWikiAuth?.getSessionToken();
    if (!isBoardViewActive) {
      boardPage.innerHTML = '<p role="status">건의 게시판을 불러오는 중입니다.</p>';
      window.scrollTo?.({ top: 0, behavior: 'instant' });
    }
    window.CodeWikiApp?.clearDocumentSelection?.();
    isBoardViewActive = true;
    window.CodeWikiApp?.setPageTitle?.("건의 게시판");
    if (openBoardBtn) openBoardBtn.classList.add("active");
    openBoardBtn?.setAttribute?.("aria-current", "page");
    document.querySelector(".app-shell")?.classList.add("board-mode-shell");

    document.getElementById("quizModeBtn")?.classList.add("hidden");

    let posts;
    try { posts = await fetchPosts(); }
    catch {
      if (!isCurrent()) return;
      boardPage.innerHTML = '<div class="board-header-wrap"><h1 class="article-main-title">건의 게시판</h1></div><p role="alert">게시글을 불러오지 못했습니다.</p><button id="retryBoardBtn" class="toss-chip-btn">다시 시도</button>' + backToWikiLink();
      document.getElementById('retryBoardBtn').addEventListener('click',openBoardView);
      return;
    }
    if (!isCurrent()) return;
    loadedPosts = posts;
    ++badgeVersion;
    updateBadge(posts);
    renderBoardPosts(posts);
  }

  function renderBoardPosts(posts) {
    const previewing = Boolean(window.CodeWikiAuth?.isAdminPreviewMode?.());
    const actor = postActor();
    const isAdmin = actor?.role === 'admin';
    const canAct = deleting => isBoardViewActive && loadedPosts === posts && canManagePost(deleting);

    const openCount = posts.filter(p => p.status === "open").length;
    const doneCount = posts.filter(p => p.status === "done").length;

    const filtered = posts.filter(p => {
      if (currentFilter === "open") return p.status === "open";
      if (currentFilter === "done") return p.status === "done";
      return true;
    });

    boardPage.innerHTML = `
      <div class="board-header-wrap">
        <div>
          <h1 class="article-main-title">건의 게시판</h1>
        </div>
        <button id="openWriteModalFromBoard" class="toss-primary-btn" style="width:auto; padding:0 20px; height:40px; margin-top:0;" ${previewing ? 'disabled title="학생 화면 미리보기에서는 읽기 전용입니다."' : ""}>
          + 글쓰기
        </button>
      </div>

      <div class="board-filter-bar">
        <div class="board-filter-tabs">
          <button class="toss-chip-btn ${currentFilter === "all" ? "active" : ""}" data-filter="all">
            전체 (${posts.length})
          </button>
          <button class="toss-chip-btn ${currentFilter === "open" ? "active" : ""}" data-filter="open">
            <span class="board-status-dot is-open" aria-hidden="true"></span> 반영 대기 (${openCount})
          </button>
          <button class="toss-chip-btn ${currentFilter === "done" ? "active" : ""}" data-filter="done">
            <span class="board-status-dot is-done" aria-hidden="true"></span> 반영 완료 (${doneCount})
          </button>
        </div>
        ${backToWikiLink()}
      </div>

      <div class="board-post-list">
        ${
          filtered.length === 0
            ? `<div class="admin-empty-box" style="padding:40px 20px;">등록된 건의글이 없습니다. 첫 의견을 남겨보세요!</div>`
            : filtered
                .map(post => {
                  const isDone = post.status === "done";
                  const canDelete = canManagePost(post, actor);
                  return `
                  <div class="board-post-card ${isDone ? "post-done" : ""}">
                    <div class="board-post-top">
                      <div class="board-post-badges">
                        <span class="status-pill ${isDone ? "done" : "open"}">
                          ${isDone ? "✓ 반영 완료" : "● 확인 대기 중"}
                        </span>
                        <span class="cat-type-pill">${escapeHtml(post.category)}</span>
                        ${
                          post.target_doc_id
                            ? `<a href="#doc/${escapeHtml(post.target_doc_id)}" class="doc-ref-pill" data-jump-doc="${escapeHtml(post.target_doc_id)}">
                                📄 ${escapeHtml(post.target_doc_title || post.target_doc_id)}
                               </a>`
                            : `<span class="doc-ref-pill">📄 전체 / 새 주제</span>`
                        }
                      </div>
                      <div class="board-post-meta">
                        ${post.author_class ? `<span style="opacity:0.8;">[${escapeHtml(post.author_class)}]</span> ` : ""}${post.author_mbti ? `<span class="toss-badge-blue" style="font-size:10.5px; padding:1px 6px; margin-right:4px;">${escapeHtml(post.author_mbti)}</span>` : ""}<strong>${escapeHtml(post.author_name)}</strong> · ${escapeHtml(formatPostTime(post.created_at))}
                      </div>
                    </div>

                    <h3 class="board-post-title">${escapeHtml(post.title)}</h3>
                    <p class="board-post-content">${escapeHtml(post.content)}</p>

                    ${
                      post.admin_note
                        ? `
                      <div class="board-admin-reply">
                        <span class="reply-badge">관리자 답변</span>
                        <span>${escapeHtml(post.admin_note)}</span>
                      </div>
                    `
                        : ""
                    }

                    <div class="board-post-actions">
                      ${
                        isAdmin
                          ? `
                        <button class="board-action-btn copy-prompt-btn" data-post-id="${escapeHtml(post.id)}" title="클릭 후 AI 채팅창에 그대로 붙여넣어 수정을 지시하세요!">
                          📋 AI 수정 요청용 복사
                        </button>
                        <button class="board-action-btn toggle-status-btn" data-post-id="${escapeHtml(post.id)}">
                          ${isDone ? "대기 상태로 되돌리기" : "✓ 반영 완료 처리"}
                        </button>
                        <button class="board-action-btn reply-note-btn" data-post-id="${escapeHtml(post.id)}">
                          💬 답변 메모
                        </button>
                      `
                          : ""
                      }
                      ${
                        canDelete
                          ? `
                        <button class="board-action-btn delete-post-btn" data-post-id="${escapeHtml(post.id)}">
                          삭제
                        </button>
                      `
                          : ""
                      }
                    </div>
                  </div>
                `;
                })
                .join("")
        }
      </div>
    `;

    // 필터 탭 이벤트 (캐시된 목록으로 즉시 재렌더링)
    boardPage.querySelectorAll("[data-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        currentFilter = btn.getAttribute("data-filter");
        renderBoardPosts(loadedPosts || posts);
      });
    });

    // 글쓰기 모달 열기
    document.getElementById("openWriteModalFromBoard")?.addEventListener("click", () => {
      openWriteModal("");
    });

    // 문서 바로가기 링크 클릭
    boardPage.querySelectorAll("[data-jump-doc]").forEach(link => {
      link.addEventListener("click", e => {
        if (browserHandlesLink(e)) return;
        e.preventDefault();
        const docId = link.getAttribute("data-jump-doc");
        closeBoardViewAndReturn(docId);
      });
    });

    // 관리자: AI 프롬프트 복사 버튼
    boardPage.querySelectorAll(".copy-prompt-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        if (!canAct()) return;
        const pid = Number(btn.getAttribute("data-post-id"));
        const post = posts.find(p => p.id === pid);
        if (!post) return;
        const promptText = `[코드위키 건의사항 반영 요청]\n- 구분: ${post.category}\n- 대상 문서: ${
          post.target_doc_title || "새 문서/전체"
        } (${post.target_doc_id || "신규"})\n- 건의 제목: ${post.title}\n- 상세 내용: ${post.content}\n\n위 건의 내용을 바탕으로 코드위키 문서를 알맞은 시각적 블록으로 업데이트해줘!`;
        const reset = label => {
          btn.textContent = label;
          clearTimeout(btn._copyTimer);
          btn._copyTimer = setTimeout(() => { btn.textContent = "📋 AI 수정 요청용 복사"; }, 2000);
        };
        if (!navigator.clipboard?.writeText) { reset("복사 불가"); return; }
        navigator.clipboard.writeText(promptText).then(() => reset("✓ 복사됨! AI에게 붙여넣기 하세요")).catch(() => reset("복사 실패"));
      });
    });

    // 관리자: 반영 완료 / 대기 토글
    boardPage.querySelectorAll(".toggle-status-btn").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!canAct()) return;
        const pid = Number(btn.getAttribute("data-post-id"));
        const target = posts.find(p => p.id === pid);
        if (!target) return;
        const nextStatus = target.status === "done" ? "open" : "done";

        await runPostAction(btn, () => changePost('cw_update_post', {
          p_post_id:pid, p_status:nextStatus, p_admin_note:target.admin_note || ''
        }));

      });
    });

    // 관리자: 한 줄 답변 메모 남기기
    boardPage.querySelectorAll(".reply-note-btn").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!canAct()) return;
        const pid = Number(btn.getAttribute("data-post-id"));
        const target = posts.find(p => p.id === pid);
        if (!target) return;
        openReplyModal(target, btn);
      });
    });

    // 삭제 버튼
    boardPage.querySelectorAll(".delete-post-btn").forEach(btn => {
      btn.addEventListener("click", async () => {
        const pid = Number(btn.getAttribute("data-post-id"));
        const target = posts.find(p => p.id === pid);
        if (!target || !canAct(target)) return;
        if (typeof window.confirm === "function" && !window.confirm("이 건의글을 삭제할까요?")) return;
        if (!canAct(target)) return;
        await runPostAction(btn, () => changePost('cw_delete_post', {p_post_id:pid}));

      });
    });
  }

  async function changePost(name, args) {
    const client = window.CodeWikiAuth?.getSupabaseClient();
    if (!client) throw new Error('서버 연결을 확인해 주세요.');
    const {error} = await runTimedRpc(client, name, {p_token:boardToken, ...args});
    if (error) throw error;
  }

  async function refreshAfterChange(version, token, showBoard = false) {
    // Never reuse a read started before a successful write.
    pendingRead = null;
    if (token !== window.CodeWikiAuth?.getSessionToken()) return;
    if (version === viewVersion && (isBoardViewActive || showBoard)) await openBoardView();
    else await refreshBadge();
  }

  async function runPostAction(button, operation) {
    if (button.disabled) return;
    const version = viewVersion, token = boardToken;
    button.disabled = true;
    try { await operation(); await refreshAfterChange(version,token); }
    catch { if (token === window.CodeWikiAuth?.getSessionToken()) window.alert('변경 내용을 저장하지 못했습니다. 다시 시도해 주세요.'); }
    finally { button.disabled = false; }
  }

  function openReplyModal(target, trigger) {
    if (!canManagePost() || suspendedPost === modalVersion) return;
    const modalRequest = ++modalVersion;
    writeModal._saving = false;
    writeModal.classList.remove("hidden");
    writeModal.innerHTML = `
      <div class="admin-modal-card toss-card" role="dialog" aria-modal="true" aria-labelledby="replyTitle" style="max-width:540px;">
        <div class="admin-modal-header">
          <h3 id="replyTitle" class="admin-modal-title">관리자 답변 메모</h3>
          <button type="button" id="closeReplyBtn" class="icon-btn" aria-label="답변 창 닫기">✕</button>
        </div>
        <p>${escapeHtml(target.title)}</p>
        <form id="replyForm" class="auth-form">
          <div class="auth-field">
            <label for="replyNote">답변 내용</label>
            <textarea id="replyNote" class="toss-textarea" rows="5" placeholder="작성자에게 전달할 답변을 입력하세요."></textarea>
          </div>
          <label><input id="replyDone" type="checkbox" ${target.status === "done" ? "checked" : ""}> 반영 완료로 표시</label>
          <p id="replyError" role="alert" style="color:var(--toss-red, #c53030);"></p>
          <button type="submit" id="saveReplyBtn" class="toss-chip-btn">답변 저장</button>
        </form>
      </div>`;
    const form = document.getElementById("replyForm");
    const input = document.getElementById("replyNote");
    const save = document.getElementById("saveReplyBtn");
    const close = document.getElementById("closeReplyBtn");
    let saving = false;
    input.value = target.admin_note || "";
    input.focus();
    const dismiss = () => {
      if (saving || modalRequest !== modalVersion) return;
      ++modalVersion;
      writeModal.classList.add("hidden");
      trigger?.focus();
    };
    close.addEventListener("click", dismiss);
    close.addEventListener("keydown", e => { if (e.key === "Escape") dismiss(); });
    form.addEventListener("keydown", e => { if (e.key === "Escape") dismiss(); });
    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (saving || modalRequest !== modalVersion || writeModal.classList.contains('hidden')) return;
      if (!canManagePost()) return syncMenuLock();
      saving = true;
      writeModal._saving = true;
      save.disabled = close.disabled = true;
      save.textContent = "저장 중…";
      const version = viewVersion, token = boardToken;
      const errorBox = document.getElementById("replyError");
      errorBox.textContent = "";
      try {
        const note = input.value.trim();
        const status = document.getElementById("replyDone").checked ? "done" : "open";
        const client = window.CodeWikiAuth?.getSupabaseClient();
        if (!client) throw new Error("서버 연결을 확인한 뒤 다시 시도해 주세요.");
        const { error } = await runTimedRpc(client, "cw_update_post", {
          p_token: token,
          p_post_id: target.id, p_status: status, p_admin_note: note
        });
        if (error) throw error;
        if (token !== window.CodeWikiAuth?.getSessionToken()) return;
        if (modalRequest !== modalVersion) {
          await refreshAfterChange(version, token);
          return;
        }
        suspendedPost = null;
        writeModal.classList.add("hidden");
        await refreshAfterChange(version,token);
      } catch (error) {
        if (modalRequest !== modalVersion || token !== window.CodeWikiAuth?.getSessionToken()) return;
        const raw = String(error?.message || "");
        const detail = (error?.code === "TIMEOUT" || raw === "TIMEOUT")
          ? "응답 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요."
          : /권한/.test(raw)
            ? "권한 오류가 발생했습니다. 다시 로그인한 뒤 시도해 주세요."
            : /서버 연결/.test(raw)
              ? raw
              : "잠시 후 다시 시도해 주세요.";
        errorBox.textContent = `답변을 저장하지 못했습니다. ${detail}`;
      } finally {
        saving = false;
        if (modalRequest === modalVersion) {
          writeModal._saving = false;
          save.disabled = close.disabled = false;
          save.textContent = "답변 저장";
          syncMenuLock();
        }
      }
    });
  }

  function closeBoardViewAndReturn(targetDocId) {
    const app = window.CodeWikiApp;
    if (!app) return;
    const normalized = window.WIKI_DOC_REDIRECTS?.[targetDocId] || targetDocId;
    if (normalized && window.WIKI_DOCS?.[normalized]) {
      app.openDoc(normalized, window.WIKI_DOC_REDIRECT_TABS?.[targetDocId]);
    } else {
      const view = app.getCurrentDocView?.();
      app.openDoc(view?.id || app.getCurrentDocId() || "welcome-abap", view?.tabId, view?.modeId);
    }
  }

  // 건의글 작성 모달 열기 (특정 문서 하단에서 누르면 preselectedDocId가 자동 선택됨!)
  function openWriteModal(preselectedDocId, missingTitle = "") {
    if (postLocked() || suspendedPost === modalVersion) return;
    const modalRequest = ++modalVersion;
    const currentUser = window.CodeWikiAuth?.getCurrentUser();
    const isAdmin = currentUser?.role === "admin";
    const docs = Object.values(window.WIKI_DOCS || {}).filter(d => d.track !== "ui5" && !((d.studentOnly || d.isHome) && isAdmin) &&
      window.CodeWikiTelemetry?.isMenuEnabled?.(d.id) !== false);
    const authorName = currentUser?.full_name || "익명 학생";
    const normalizedPreselect = window.WIKI_DOC_REDIRECTS?.[preselectedDocId] || preselectedDocId;

    writeModal._saving = false;
    writeModal.classList.remove("hidden");
    writeModal.innerHTML = `
      <div class="admin-modal-card toss-card" role="dialog" aria-modal="true" aria-labelledby="writeModalTitle" style="max-width:540px;">
        <div class="admin-modal-header">
          <div>
            <span class="toss-badge-blue">건의하기</span>
            <h3 id="writeModalTitle" class="admin-modal-title">수정 · 업데이트 의견 남기기</h3>
          </div>
          <button type="button" id="closeWriteModalBtn" class="icon-btn" aria-label="글쓰기 창 닫기">✕</button>
        </div>

        <form id="boardWriteForm" class="auth-form">
          <div class="auth-field">
            <label for="postAuthorName">작성자</label>
            <input id="postAuthorName" type="text" value="${escapeHtml(authorName)}" disabled style="opacity:0.7;" />
          </div>

          <div class="auth-field">
            <label for="postCategory">건의 유형</label>
            <select id="postCategory" class="toss-select">
              <option value="내용 추가">➕ 내용 추가 요청 (수업 내용 보충)</option>
              <option value="수정 요청">✏️ 기존 내용 수정 요청</option>
              <option value="오타·오류">🚨 오타 · 오류 제보</option>
              <option value="질문·기타">💬 질문 · 기타 의견</option>
            </select>
          </div>

          <div class="auth-field">
            <label for="postTargetDoc">관련 문서 (선택)</label>
            <select id="postTargetDoc" class="toss-select">
              <option value="">전체 / 새로운 문서 주제 건의</option>
              ${docs
                .map(
                  d => `
                <option value="${escapeHtml(d.id)}" ${d.id === normalizedPreselect ? "selected" : ""}>
                  ${d.stepNum ? `[${escapeHtml(d.stepNum)}] ` : ""}${escapeHtml(d.title)}
                </option>
              `
                )
                .join("")}
            </select>
          </div>

          <div class="auth-field">
            <label for="postTitle">제목</label>
            <input type="text" id="postTitle" placeholder="건의 제목을 입력하세요" required />
          </div>

          <div class="auth-field">
            <label for="postContent">상세 내용</label>
            <textarea id="postContent" class="toss-textarea" rows="4" placeholder="수업에서 배운 내용이나 고쳐야 할 부분을 편하게 적어주세요." required></textarea>
          </div>

          <p id="postError" role="alert" style="color:var(--toss-red, #c53030);"></p><button id="submitPostBtn" type="submit" class="toss-primary-btn">건의글 등록하기</button>
        </form>
      </div>
    `;

    const closeBtn = document.getElementById("closeWriteModalBtn");
    const form = document.getElementById("boardWriteForm");
    const titleInput = document.getElementById("postTitle");
    if (missingTitle && titleInput) titleInput.value = `${missingTitle} 문서 추가 건의`;
    let saving = false;
    const dismiss = () => {
      if (saving) return;
      ++modalVersion;
      writeModal.classList.add("hidden");
    };
    closeBtn.addEventListener("click", dismiss);
    closeBtn.addEventListener("keydown", e => { if (e.key === "Escape") dismiss(); });
    form.addEventListener("keydown", e => { if (e.key === "Escape") dismiss(); });
    titleInput?.focus?.();

    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (saving || modalRequest !== modalVersion || writeModal.classList.contains('hidden')) return;
      if (postLocked()) return syncMenuLock();
      saving = true;
      writeModal._saving = true;
      const submit = document.getElementById('submitPostBtn'), errorBox = document.getElementById('postError');
      const version = viewVersion, token = window.CodeWikiAuth?.getSessionToken();
      submit.disabled = closeBtn.disabled = true; errorBox.textContent = '';
      try {
        const category = document.getElementById("postCategory").value;
        const targetDocId = document.getElementById("postTargetDoc").value;
        const targetDocObj = window.WIKI_DOCS?.[targetDocId];
        const targetDocTitle = targetDocObj
          ? `${targetDocObj.stepNum ? `[${targetDocObj.stepNum}] ` : ""}${targetDocObj.title}`
          : "";
        const title = document.getElementById("postTitle").value.trim();
        const content = document.getElementById("postContent").value.trim();

        const client = window.CodeWikiAuth?.getSupabaseClient();
        if (!client) throw new Error("서버 연결을 확인해 주세요.");
        const {error} = await runTimedRpc(client, "cw_create_post", {
          p_token: token,
          p_category: category,
          p_target_doc_id: targetDocId || null,
          p_target_doc_title: targetDocTitle || null,
          p_title: title,
          p_content: content
        });
        if (error) throw error;

        if (token !== window.CodeWikiAuth?.getSessionToken()) return;
        if (modalRequest !== modalVersion) {
          await refreshAfterChange(version, token, false);
          return;
        }
        const interrupted = suspendedPost === modalRequest;
        suspendedPost = null;
        writeModal.classList.add("hidden");
        await refreshAfterChange(version, token, !interrupted);
      } catch (error) {
        if (modalRequest !== modalVersion || token !== window.CodeWikiAuth?.getSessionToken()) return;
        errorBox.textContent = (error?.code === "TIMEOUT" || error?.message === "TIMEOUT")
          ? '응답 시간이 초과되었습니다. 작성 내용은 유지됩니다. 다시 시도해 주세요.'
          : '등록하지 못했습니다. 작성 내용은 유지됩니다. 다시 시도해 주세요.';
      } finally {
        saving = false;
        if (modalRequest === modalVersion) {
          writeModal._saving = false;
          submit.disabled = closeBtn.disabled = false;
          syncMenuLock();
        }
      }
    });
  }

  function escapeHtml(str) {
    if (window.CodeWikiLearning?.escape) return window.CodeWikiLearning.escape(str ?? "");
    return String(str ?? "")
      .replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  writeModal?.addEventListener("click", e => {
    if (e.target === writeModal && !writeModal._saving) { ++modalVersion; writeModal.classList.add("hidden"); }
  });

  const browserHandlesLink = event => event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
  openBoardBtn?.addEventListener("click", event => {
    if (!isBoardViewActive || browserHandlesLink(event)) return;
    event.preventDefault();
    closeBoardViewAndReturn();
  });

  function closeIfActive() {
    ++viewVersion;
    if (isBoardViewActive) {
      isBoardViewActive = false;
      openBoardBtn?.removeAttribute?.("aria-current");
      boardPage.innerHTML = "";
      if (openBoardBtn) openBoardBtn.classList.remove("active");
      document.querySelector(".app-shell")?.classList.remove("board-mode-shell");
    }
  }

  let boardUserKey = null;
  let boardToken = null;
  let boardPreview = false;
  // Reset on logout, account switch (including another tab) and loss of approval,
  // so no previous user's posts, admin controls or unsent drafts stay in the DOM.
  function setUser(user) {
    const approved = Boolean(user && (user.status === "approved" || user.role === "admin"));
    const nextKey = approved ? `${user.id}:${user.role}` : null;
    boardToken = approved ? window.CodeWikiAuth?.getSessionToken() : null;
    // Entering or leaving preview keeps the same authenticated admin.
    const previewing = Boolean(window.CodeWikiAuth?.isAdminPreviewMode?.());
    const previewChanged = boardPreview !== previewing;
    boardPreview = previewing;
    if (nextKey === boardUserKey) {
      if (previewChanged && isBoardViewActive && loadedPosts) renderBoardPosts(loadedPosts);
      return syncMenuLock();
    }
    boardUserKey = nextKey;
    pendingRead = null;
    loadedPosts = null;
    ++badgeVersion;
    ++modalVersion;
    suspendedPost = null;
    if (writeModal) writeModal._saving = false;
    if (boardOpenCountBadge) {
      boardOpenCountBadge.textContent = "0";
      boardOpenCountBadge.classList.add("hidden");
    }
    if (writeModal) {
      writeModal.classList.add("hidden");
      writeModal.innerHTML = "";
    }
    const wasActive = isBoardViewActive;
    closeIfActive();
    if (approved && window.location?.hash === "#board") return routeBoard();
    if (wasActive) {
      const app = window.CodeWikiApp;
      app?.openDoc?.(app.getCurrentDocId?.() || "welcome-abap");
    }
  }

  window.CodeWikiBoard = {
    openBoardView,
    openWriteModal,
    syncMenuLock,
    closeIfActive,
    setUser,
    refreshBadge
  };

  window.CodeWikiApp?.registerPage?.("board", routeBoard);
  if (window.CodeWikiAuth?.getCurrentUser()) {
    setUser(window.CodeWikiAuth.getCurrentUser());
    refreshBadge();
  }
})();
