/* Small copy-ready ABAP snippets for students with Foundation access. */
(() => {
  const OWNER_ID = '2eafc83d-09cd-4ea6-98a8-9bbb1ebdeb06';
  const GROUPS = [
  {
    id: "declarations",
    title: "선언부",
    note: "REPORT 문 아래, 첫 이벤트보다 위에 넣으세요.",
    features: [
      {
        id: "tables",
        title: "계산용 · 출력용 Internal Table",
        note: "SFLIGHT와 CARRID·CONNID·FLDATE를 본인 DB Table·Structure와 필드에 맞게 바꾸세요.",
        doc: "unit-05",
        term: "TYPE TABLE OF",
        code: `TYPES: BEGIN OF ts_data,
         carrid TYPE sflight-carrid,
         connid TYPE sflight-connid,
         fldate TYPE sflight-fldate,
       END OF ts_data.

TYPES: BEGIN OF ts_output,
         carrid TYPE sflight-carrid,
         connid TYPE sflight-connid,
         fldate TYPE sflight-fldate,
       END OF ts_output.

DATA gt_data TYPE TABLE OF ts_data.
DATA gs_data LIKE LINE OF gt_data.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.`
      },
      {
        id: "selection",
        title: "검색조건 선언",
        note: "위에서 선언한 gs_data의 필드 타입을 사용합니다.",
        doc: "unit-07",
        term: "SELECT-OPTIONS",
        code: `SELECT-OPTIONS:
  so_carr FOR gs_data-carrid,
  so_date FOR gs_data-fldate.`
      }
    ]
  },
  {
    id: "initialization",
    title: "INITIALIZATION",
    event: "INITIALIZATION.",
    note: "Selection Screen을 표시하기 전 기본값을 설정합니다. 아래 코드를 INITIALIZATION. 아래에 넣으세요.",
    features: [
      {
        id: "default-carrier",
        title: "항공사 기본값",
        note: "기본값 AA를 바꾸세요. Selection Screen에서 다시 변경할 수 있습니다.",
        doc: "unit-07",
        term: "INITIALIZATION",
        code: `CLEAR so_carr.
so_carr-sign   = 'I'.
so_carr-option = 'EQ'.
so_carr-low    = 'AA'.
APPEND so_carr.`
      },
      {
        id: "year",
        title: "올해 시작일 · 종료일",
        optional: true,
        note: "고정된 올해 기간이 필요할 때 사용하세요. SELECT에서는 WHERE fldate BETWEEN gv_begda AND gv_endda로 연결합니다.",
        doc: "unit-07",
        term: "INITIALIZATION",
        declarations: `DATA: gv_begda TYPE sy-datum,
      gv_endda TYPE sy-datum.`,
        code: `CONCATENATE sy-datum(4) '0101' INTO gv_begda.
CONCATENATE sy-datum(4) '1231' INTO gv_endda.`
      }
    ]
  },
  {
    id: "validation",
    title: "AT SELECTION-SCREEN",
    event: "AT SELECTION-SCREEN.",
    note: "입력한 검색조건을 검사합니다. 아래 코드를 AT SELECTION-SCREEN. 아래에 넣으세요.",
    features: [
      {
        id: "required-condition",
        title: "검색조건 입력 검사",
        note: "항공사와 날짜가 모두 비어 있으면 입력 화면에서 안내합니다.",
        doc: "unit-07",
        term: "AT SELECTION-SCREEN",
        code: `IF so_carr[] IS INITIAL AND so_date[] IS INITIAL.
  MESSAGE '검색조건을 하나 이상 입력하세요.' TYPE 'E'.
ENDIF.`
      }
    ]
  },
  {
    id: "start",
    title: "START-OF-SELECTION",
    event: "START-OF-SELECTION.",
    note: "실행 후 SELECT → LOOP → ALV 순서로 처리합니다. 아래 코드를 START-OF-SELECTION. 아래에 넣으세요.",
    features: [
      {
        id: "range",
        title: "Range 조건 만들기",
        optional: true,
        note: "SELECT 전에 실행하세요. SCARR-CARRID와 AA를 바꾸고, 조회 조건을 WHERE carrid IN rt_carr로 바꾸면 됩니다.",
        doc: "abap-thinking-flow",
        tab: "selection-conditions",
        term: "TYPE RANGE OF",
        declarations: `DATA rt_carr TYPE RANGE OF scarr-carrid.
DATA rs_carr LIKE LINE OF rt_carr.`,
        code: `CLEAR rt_carr.
CLEAR rs_carr.
rs_carr-sign   = 'I'.
rs_carr-option = 'EQ'.
rs_carr-low    = 'AA'.
APPEND rs_carr TO rt_carr.`
      },
      {
        id: "select",
        title: "DB Table 조회",
        note: "조회할 Table·필드·검색조건을 바꾸세요. 결과는 gt_data에 담깁니다.",
        doc: "unit-06",
        term: "SELECT",
        code: `SELECT carrid connid fldate
  INTO CORRESPONDING FIELDS OF TABLE gt_data
  FROM sflight
  WHERE carrid IN so_carr
    AND fldate IN so_date.

IF gt_data IS INITIAL.
  MESSAGE '조회된 데이터가 없습니다.' TYPE 'S' DISPLAY LIKE 'E'.
  RETURN.
ENDIF.`
      },
      {
        id: "output",
        title: "출력용 Internal Table 채우기",
        note: "gt_data를 조회한 뒤 실행하세요. 필드 이름이 같으면 MOVE-CORRESPONDING으로 옮길 수 있습니다.",
        doc: "unit-05",
        term: "MOVE-CORRESPONDING",
        code: `CLEAR gt_output.
LOOP AT gt_data INTO gs_data.
  CLEAR gs_output.
  MOVE-CORRESPONDING gs_data TO gs_output.

  " 행마다 필요한 계산은 여기에서 gs_output에 반영

  APPEND gs_output TO gt_output.
ENDLOOP.`
      },
      {
        id: "salv",
        title: "ALV 출력",
        note: "gt_output을 모두 채운 뒤 실행하세요.",
        doc: "abap-thinking-flow",
        term: "CL_SALV_TABLE",
        declarations: `DATA:
  go_salv    TYPE REF TO cl_salv_table,
  go_columns TYPE REF TO cl_salv_columns.`,
        code: `TRY.
    CALL METHOD cl_salv_table=>factory
      IMPORTING
        r_salv_table = go_salv
      CHANGING
        t_table      = gt_output.
    go_columns = go_salv->get_columns( ).
    go_columns->set_optimize(
      value = abap_true ).
    go_salv->display( ).
  CATCH cx_salv_msg.
ENDTRY.`
      }
    ]
  }
];

  const SNIPPETS = GROUPS.flatMap(group => group.features);
  const FULL_CODE = [
    ...GROUPS[0].features.map(feature => feature.code),
    ...SNIPPETS.filter(feature => !feature.optional && feature.declarations).map(feature => feature.declarations),
    ...GROUPS.filter(group => group.event).map(group => [
      group.event,
      group.features.filter(feature => !feature.optional).map(feature =>
        feature.code.split('\n').map(line => line ? '  ' + line : '').join('\n')
      ).join('\n\n')
    ].join('\n'))
  ].join('\n\n');
  const COPY_TARGETS = new Map([
    ['full', { title: '전체 코드', code: FULL_CODE }],
    ...SNIPPETS.map(feature => [feature.id, feature]),
    ...SNIPPETS.filter(feature => feature.declarations).map(feature => [
      feature.id + '-declarations', { title: feature.title + ' 변수 선언', code: feature.declarations }
    ])
  ]);

  const host = document.getElementById('foundationPage');
  const trigger = document.getElementById('openFoundationBtn');
  const shell = document.getElementById('appShell');

  let session = null;
  let mounted = false;
  const copyTimers = new WeakMap();

  function esc(value) {
    if (window.CodeWikiLearning?.escape) return window.CodeWikiLearning.escape(value ?? '');
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function renderCodeHtml(raw) {
    const renderer = window.CodeWikiApp?.renderEditorCode;
    if (typeof renderer === 'function') return renderer(raw, true, true);
    return esc(raw);
  }

  function hasFoundationGrant(subject) {
    if (!subject || !subject.id) return false;
    if (subject.tools && typeof subject.tools === 'object' && typeof subject.tools.foundation === 'boolean') {
      return subject.tools.foundation;
    }
    return subject.id === OWNER_ID;
  }

  function resolveAccess(user) {
    if (!user) return null;
    if (window.CodeWikiAuth && typeof window.CodeWikiAuth.getSessionToken === 'function' && !window.CodeWikiAuth.getSessionToken()) {
      return null;
    }
    if (user.role === 'student' && user.status === 'approved' && hasFoundationGrant(user)) {
      return { id: user.id, name: user.full_name || '학생', preview: false };
    }
    if (user.role === 'admin' && Boolean(window.CodeWikiAuth?.isAdminPreviewMode?.())) {
      const previewStu = window.CodeWikiAuth?.getAdminPreviewStudent?.();
      if (hasFoundationGrant(previewStu)) {
        return { id: previewStu.id, name: previewStu.full_name || '학생', preview: true };
      }
    }
    return null;
  }

  function isEligible(user) {
    return Boolean(resolveAccess(user));
  }

  function visible() {
    return Boolean(session) && window.location.hash === '#foundation';
  }

  async function copyText(text) {
    if (navigator?.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
    if (typeof document.createElement === 'function' && document.body && typeof document.execCommand === 'function') {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select?.();
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    }
    return false;
  }

  function announceStatus(message) {
    const el = host?.querySelector('#foundationCopyStatus');
    if (el) el.textContent = message;
  }

  function flashButton(btn, successText) {
    if (!btn) return;
    const prev = btn.dataset.origLabel || btn.textContent;
    btn.dataset.origLabel = prev;
    btn.textContent = successText;
    btn.classList.add('is-copied');
    const prevTimer = copyTimers.get(btn);
    if (prevTimer) clearTimeout(prevTimer);
    copyTimers.set(btn, setTimeout(() => {
      btn.textContent = btn.dataset.origLabel || prev;
      btn.classList.remove('is-copied');
    }, 1800));
  }

  function renderFeature(feature) {
    return `
      <article class="foundation-snippet" aria-labelledby="foundation-${feature.id}">
        <div class="foundation-snippet-head">
          <h3 id="foundation-${feature.id}">${esc(feature.title)}${feature.optional ? ' <small>필요할 때</small>' : ''}</h3>
          <button type="button" class="toss-chip-btn" data-copy-target="${feature.id}" aria-label="${esc(feature.title)} 코드 복사">${feature.declarations ? '실행 코드 복사' : '복사'}</button>
        </div>
        <p class="foundation-snippet-note">${esc(feature.note)}</p>
        ${feature.declarations ? `
          <div class="foundation-declarations">
            <div class="foundation-declarations-head">
              <strong>필요한 변수 선언</strong>
              <button type="button" class="toss-chip-btn" data-copy-target="${feature.id}-declarations" aria-label="${esc(feature.title)} 변수 선언 복사">선언 복사</button>
            </div>
            <p class="foundation-declarations-note">이 선언 코드는 Program 위쪽 선언부에 한 번 넣으세요.</p>
            <div class="block-code-wrap foundation-snippet-code"><pre><code>${renderCodeHtml(feature.declarations)}</code></pre></div>
          </div>
        ` : ''}
        <div class="block-code-wrap foundation-snippet-code"><pre><code>${renderCodeHtml(feature.code)}</code></pre></div>
        <a class="foundation-snippet-link wiki-link" href="#doc/${feature.doc}${feature.tab ? '/' + feature.tab : ''}" data-doc="${feature.doc}"${feature.tab ? ' data-doc-tab="' + feature.tab + '"' : ''} data-doc-term="${esc(feature.term)}">개념 보기 →</a>
      </article>
    `;
  }

  function render() {
    if (!host || !session) return;
    mounted = true;
    host.innerHTML = `
      <header class="foundation-header">
        <h1>파운데이션</h1>
        <p>이벤트 순서대로, 필요한 기능만 골라 복사하세요.</p>
        <span id="foundationCopyStatus" class="foundation-copy-status" role="status" aria-live="polite"></span>
      </header>
      <section class="foundation-full-card" aria-labelledby="foundation-full-title">
        <div class="foundation-snippet-head">
          <h2 id="foundation-full-title">전체 복사 코드</h2>
          <button type="button" class="toss-chip-btn" data-copy-target="full" aria-label="전체 코드 복사">전체 코드 복사</button>
        </div>
        <p class="foundation-snippet-note">새 Program의 REPORT 문 아래 붙여넣으세요. 기본 선언·검색조건·SELECT·LOOP·ALV를 포함합니다. SFLIGHT와 필드명, 기본값 AA를 바꾸세요.</p>
        <details class="foundation-full">
          <summary>전체 코드 보기</summary>
          <div class="block-code-wrap foundation-snippet-code"><pre><code>${renderCodeHtml(FULL_CODE)}</code></pre></div>
        </details>
      </section>
      ${GROUPS.map((group, index) => `
        <section class="foundation-group" aria-labelledby="foundation-group-${group.id}">
          <header class="foundation-group-head">
            <h2 id="foundation-group-${group.id}">${String(index + 1).padStart(2, '0')} · ${group.event ? `<code class="foundation-group-code">${esc(group.event)}</code>` : esc(group.title)}</h2>
            <p>${esc(group.note)}</p>
          </header>
          <div class="foundation-snippets">${group.features.map(renderFeature).join('')}</div>
        </section>
      `).join('')}
    `;
  }

  function route() {
    if (!host || !trigger) return;
    const open = visible();
    const entering = open && host.hidden;
    host.hidden = !open;
    shell?.classList.toggle('foundation-hidden', open);
    trigger.classList.toggle('active', open);
    if (!open) return;

    window.CodeWikiBoard?.closeIfActive?.();
    window.CodeWikiAdminMembers?.leave?.();
    window.CodeWikiStudy?.leave?.();
    window.CodeWikiMentoring?.leave?.();
    window.CodeWikiObjectGame?.leave?.();
    window.CodeWikiKnowledgeMap?.leave?.();
    window.CodeWikiApp?.clearDocumentSelection?.();
    window.CodeWikiApp?.setPageTitle?.('파운데이션');
    document.getElementById('quizModeBtn')?.classList.add('hidden');
    if (!mounted) render();
    if (entering) window.scrollTo?.({ top: 0, behavior: 'instant' });
  }

  function setUser(user) {
    const next = resolveAccess(user);
    if (next && session?.id === next.id && session.preview === next.preview) {
      if (trigger) trigger.hidden = false;
      route();
      return;
    }
    session = next;
    mounted = false;
    if (trigger) {
      trigger.hidden = !session;
      trigger.classList.remove('active');
    }
    if (!session) {
      if (host) {
        host.hidden = true;
        host.replaceChildren();
      }
      shell?.classList.remove('foundation-hidden');
      // Only clear #foundation once a signed-in non-owner is confirmed, preserving deep-link reload for the owner.
      if (user && window.location.hash === '#foundation') {
        try {
          history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
        } catch {}
      }
      return;
    }
    route();
  }

  function leave() {
    if (window.location.hash === '#foundation') {
      try {
        history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
      } catch {}
    }
    route();
  }

  host?.addEventListener('click', e => {
    if (!visible()) return;
    const copyBtn = e.target?.closest?.('[data-copy-target]');
    if (!copyBtn || copyBtn.disabled) return;
    const snippet = COPY_TARGETS.get(copyBtn.dataset.copyTarget);
    if (!snippet) return;
    const copyingSession = session;
    copyBtn.disabled = true;
    void copyText(snippet.code).then(ok => {
      if (session !== copyingSession || !visible()) return;
      if (ok) {
        flashButton(copyBtn, '복사됨');
        announceStatus(`${snippet.title} 복사 완료`);
      } else {
        announceStatus('복사하지 못했습니다. 코드를 직접 선택해 복사해 주세요.');
      }
    }).catch(() => {
      if (session === copyingSession && visible()) {
        announceStatus('복사하지 못했습니다. 코드를 직접 선택해 복사해 주세요.');
      }
    }).finally(() => { copyBtn.disabled = false; });
  });

  trigger?.addEventListener('click', () => {
    if (!session) return;
    if (window.location.hash === '#foundation') {
      route();
      return;
    }
    window.location.hash = '#foundation';
  });

  window.addEventListener('hashchange', route);

  window.CodeWikiFoundation = {
    OWNER_ID,
    setUser,
    leave,
    isOwnerUser: isEligible
  };

  setUser(window.CodeWikiAuth?.getCurrentUser?.() || null);
})();
