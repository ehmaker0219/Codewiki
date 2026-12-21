/* SAP FI (Financial Accounting) study roadmap for students with access (#fi). */
(() => {
  const OWNER_ID = window.CodeWikiFoundation?.OWNER_ID || '2eafc83d-09cd-4ea6-98a8-9bbb1ebdeb06';

  const STEPS = [
    {
      id: 'step1',
      num: 'Step 1',
      title: '회계 기초 & SAP FI 개요',
      goal: 'SAP ERP 안에서 FI가 맡는 역할과 기본 회계 용어 잡기',
      prompt: `너는 SAP FI 시니어 컨설턴트이자 1:1 튜터야. 나는 ABAP 개발(BC400/BC430/BC410)을 배우고 있는 SAP FI 입문자야.
오늘 공부할 범위는 [Step 1. 회계 기초 & SAP FI 개요]야:
1) SAP ERP와 FI 모듈의 역할 (FI / CO / MM / SD, 재무회계 vs 관리회계)
2) 재무제표와 복식부기 기초 (B/S 재무상태표, P/L 손익계산서, Debit / Credit, 계정과목)
3) FI 하위 모듈 구성 (FI-GL, FI-AR, FI-AP, FI-AA, FI-BL)

[설명 규칙]
- SAP 원어 용어(Debit, Credit, FI-GL 등)는 그대로 유지해 줘.
- 서론이나 교과서식 긴 설명은 빼고, ① 한 줄 뼈대 → ② 실생활·회사 거래 1건 예시 → ③ 비교표 순서로 핵심만 간결하게 설명해 줘.
- 한 번에 3개 주제를 다 쏟아내지 말고 **주제 1번부터 하나씩** 설명해 줘.
- 각 주제 설명이 끝나면 내가 진짜 이해했는지 확인하는 짧은 퀴즈 1~2문제를 내주고, 내가 답하면 피드백 후 다음 주제로 넘어가 줘.
- Step 1이 모두 끝나면 내 노트에 그대로 옮겨 적을 수 있게 5줄 핵심 요약을 만들어 줘.`,
      topics: [
        { id: '1-1', title: 'SAP ERP와 FI 모듈의 역할', keywords: ['FI', 'CO', 'MM', 'SD', '재무회계 vs 관리회계'] },
        { id: '1-2', title: '재무제표와 복식부기 기초', keywords: ['B/S 재무상태표', 'P/L 손익계산서', 'Debit / Credit', '계정과목'] },
        { id: '1-3', title: 'FI 하위 모듈 구성 한눈에 보기', keywords: ['FI-GL', 'FI-AR', 'FI-AP', 'FI-AA', 'FI-BL'] }
      ]
    },
    {
      id: 'step2',
      num: 'Step 2',
      title: 'FI 조직 구조 & 기본 설정',
      goal: '전표를 입력하기 전에 반드시 알아야 할 조직 단위와 4대 Variant',
      prompt: `너는 SAP FI 시니어 컨설턴트이자 1:1 튜터야. 나는 ABAP 개발자 관점으로 SAP FI를 입문 공부 중이야.
오늘 공부할 범위는 [Step 2. FI 조직 구조 & 기본 설정]이야:
1) Enterprise Structure 계층 (Client → Operating Concern → Controlling Area → Company Code(BUKRS) → Business Area)
2) Chart of Accounts (KTOPL, Operating / Group / Country CoA, Account Group)
3) Fiscal Year Variant(PERIV, K4, 특별기간 13~16) & Posting Period Variant(OB52)
4) Field Status Variant(Suppress / Required / Optional) & Tolerance Group

[설명 규칙]
- SAP 원어 용어와 필드명(BUKRS, KTOPL, PERIV 등)을 그대로 유지해 줘.
- 조직 계층은 "ABAP DB Table의 Primary Key 관계"처럼 상하 포함 구조와 1:N 관계를 먼저 그림/뼈대로 보여 줘.
- 4대 Variant는 단순 정의 말고 **"실무에서 이 설정이 없거나 틀리면 전표 입력 시 어떤 에러/제약이 생기는지"** 중심으로 설명해 줘.
- **주제 1번부터 하나씩** 진행하고, 매 주제 끝마다 확인 질문 1~2개로 이해도를 체크해 줘. Step 2 종료 시 노트용 5줄 요약으로 마무리해 줘.`,
      topics: [
        { id: '2-1', title: 'Enterprise Structure 계층 이해', keywords: ['Client', 'Operating Concern', 'Controlling Area', 'Company Code (BUKRS)', 'Business Area'] },
        { id: '2-2', title: 'Chart of Accounts (계정과목표)', keywords: ['KTOPL', 'Operating / Group / Country CoA', 'Account Group'] },
        { id: '2-3', title: 'Fiscal Year Variant & Posting Period Variant', keywords: ['PERIV', 'K4', '특별기간 13~16', 'OB52'] },
        { id: '2-4', title: 'Field Status Variant & Tolerance Group', keywords: ['Suppress / Required / Optional', '전기 한도'] }
      ]
    },
    {
      id: 'step3',
      num: 'Step 3',
      title: 'Master Data (기준정보)',
      goal: '총계정원장과 보조원장(고객·공급업체·자산)의 연결 구조 이해',
      prompt: `너는 SAP FI 시니어 컨설턴트이자 1:1 튜터야. 나는 ABAP(SE11 ABAP Dictionary, Transparent Table)을 아는 FI 입문자야.
오늘 공부할 범위는 [Step 3. Master Data (기준정보)]야:
1) G/L Account Master Data (FS00, CoA 영역 vs Company Code 영역, Reconciliation Account)
2) Customer(AR) · Vendor(AP) · Business Partner(BP) (XD01/XK01, S/4HANA BP, 조정계정 연동, Payment Terms)
3) Fixed Asset(AA) & House Bank 기초 (AS01, 감가상각, House Bank, Account ID)

[설명 규칙]
- SAP 원어 용어와 대표 T-Code(FS00, BP, AS01 등)는 그대로 표기해 줘.
- G/L Account의 영역 분리는 DB Table(SKA1 vs SKB1)에 왜 나뉘어 저장되는지 연결해서 설명해 줘.
- 특히 **"보조원장(고객/공급업체/자산)에 전표를 치면 Reconciliation Account를 통해 G/L 총계정원장에 자동 집계되는 흐름"**을 가장 직관적인 예시 1개로 잡아 줘.
- **주제 1번부터 하나씩** 설명하고, 매 주제 끝에 확인 퀴즈 1~2문제를 내줘. 끝나면 노트 정리용 5줄 요약 만들어 줘.`,
      topics: [
        { id: '3-1', title: 'G/L Account Master Data', keywords: ['FS00', 'CoA 영역', 'Company Code 영역', 'Reconciliation Account'] },
        { id: '3-2', title: 'Customer(AR) · Vendor(AP) · Business Partner(BP)', keywords: ['XD01 / XK01', 'S/4HANA BP', '조정계정 연동', 'Payment Terms'] },
        { id: '3-3', title: 'Fixed Asset(AA) & House Bank 기초', keywords: ['AS01', '감가상각', 'House Bank', 'Account ID'] }
      ]
    },
    {
      id: 'step4',
      num: 'Step 4',
      title: '전표(Document) · 분개 · 반제(Clearing)',
      goal: 'FI의 심장인 전표 구조, Document Type, Posting Key, 미결·반제 흐름',
      prompt: `너는 SAP FI 시니어 컨설턴트이자 1:1 튜터야. 나는 ABAP 개발을 배우는 FI 입문자야.
오늘 공부할 범위는 FI의 핵심인 [Step 4. 전표(Document) · 분개 · 반제(Clearing)]야:
1) Document Principle & 전표 구조 (Header / Line Item, BUKRS · BELNR · GJAHR, BLDAT vs BUDAT)
2) Document Type & Number Range (BLART: SA/KR/KZ/DR/DZ/WE/RE/RV, OBA7)
3) Posting Key & 차/대변 규칙 (BSCHL: 40/50, 01/15, 21/31, SHKZG)
4) Open Item · Cleared Item · 반제 & 역분개 (Clearing, AUGBL/AUGDT, FB50/FB03/FB08, FBL1N/3N/5N)

[설명 규칙]
- 원어 용어와 필드명(BUKRS, BELNR, GJAHR, BLART, BSCHL, SHKZG, AUGBL)을 그대로 써 줘.
- 외상 매입(또는 외상 매출) 1건이 **전표 생성(Open Item) → 대금 지급/입금으로 반제(Clearing) → 잘못 쳐서 역분개(FB08)** 되는 전체 생애주기를 실제 숫자와 차/대변 분개로 보여 줘.
- Document Type과 Posting Key가 각각 전표의 어느 레벨(Header vs Line Item)을 제어하는지 비교표로 정리해 줘.
- **주제 1번부터 하나씩** 진행하며 매 주제 끝에 짧은 실전 문제(예: "이 거래의 Document Type과 Posting Key는?") 1~2개를 내줘.`,
      topics: [
        { id: '4-1', title: 'Document Principle & 전표 구조', keywords: ['Header / Line Item', 'BUKRS · BELNR · GJAHR', 'BLDAT vs BUDAT'] },
        { id: '4-2', title: 'Document Type & Number Range', keywords: ['BLART', 'SA / KR / KZ / DR / DZ / WE / RE / RV', 'OBA7'] },
        { id: '4-3', title: 'Posting Key & 차/대변 규칙', keywords: ['BSCHL', '40 / 50', '01 / 15', '21 / 31', 'SHKZG'] },
        { id: '4-4', title: 'Open Item · Cleared Item · 반제 & 역분개', keywords: ['Clearing', 'AUGBL / AUGDT', 'FB50 / FB03 / FB08', 'FBL1N / 3N / 5N'] }
      ]
    },
    {
      id: 'step5',
      num: 'Step 5',
      title: '타 모듈 연계 & 결산 기초',
      goal: '물류(MM·SD) 이벤트가 FI 자동 분개로 이어지는 흐름과 CO·결산 파악',
      prompt: `너는 SAP FI/MM/SD 통합 시니어 컨설턴트이자 1:1 튜터야. 나는 ABAP 개발을 배우는 FI 입문자야.
오늘 공부할 범위는 [Step 5. 타 모듈 연계 & 결산 기초]야:
1) MM → FI 자동 분개 흐름 (P2P: ME21N → MIGO(WE) → MIRO(RE) → F-53(KZ), GR/IR, OBYC)
2) SD → FI 자동 분개 흐름 (O2C: VA01 → VL01N(WL) → VF01(RV) → F-28(DZ), VKOA)
3) FI ↔ CO 연계 기초 (Cost Element, Cost Center(KOSTL), Profit Center(PRCTR), Document Splitting)
4) 월말·연말 결산(Closing) 흐름 (AFAB 감가상각, FAGL_FCV 외화평가, FAGLGVTR 잔액 이월)

[설명 규칙]
- 원어 용어와 T-Code를 그대로 유지하고, P2P와 O2C는 **각 단계에서 물류 이벤트가 일어날 때 FI 전표가 생기는지 안 생기는지 + 생긴다면 차/대변 분개가 어떻게 찍히는지** 표로 한눈에 정리해 줘.
- 특히 MM의 GR/IR 계정이 MIGO에서 생겼다가 MIRO에서 어떻게 상계(Clearing)되는지 금액 예시로 보여 줘.
- **주제 1번부터 하나씩** 진행하고, 매 주제 끝마다 "이 시점에 전표가 생길까? 차/대변은?" 같은 확인 퀴즈 1~2문제를 내줘.`,
      topics: [
        { id: '5-1', title: 'MM → FI 자동 분개 흐름 (P2P)', keywords: ['ME21N', 'MIGO (WE)', 'MIRO (RE)', 'F-53 (KZ)', 'GR/IR', 'OBYC'] },
        { id: '5-2', title: 'SD → FI 자동 분개 흐름 (O2C)', keywords: ['VA01', 'VL01N (WL)', 'VF01 (RV)', 'F-28 (DZ)', 'VKOA'] },
        { id: '5-3', title: 'FI ↔ CO 연계 기초', keywords: ['Cost Element', 'Cost Center (KOSTL)', 'Profit Center (PRCTR)', 'Document Splitting'] },
        { id: '5-4', title: '월말·연말 결산(Closing) 흐름', keywords: ['AFAB 감가상각', 'FAGL_FCV 외화평가', 'FAGLGVTR 잔액 이월'] }
      ]
    },
    {
      id: 'step6',
      num: 'Step 6',
      title: 'ABAP 개발자 관점 FI 실전',
      goal: 'FI 테이블 조회·S/4HANA 변화·전표 생성 BAPI·확장 포인트 정리',
      prompt: `너는 SAP FI 전문 ABAP 테크니컬 아키텍트이자 1:1 튜터야. 나는 Classic ABAP(Open SQL, Internal Table, Function Module, BAPI, Screen Program)을 배우고 있어.
오늘 공부할 범위는 [Step 6. ABAP 개발자 관점 FI 실전]이야:
1) FI 핵심 DB Table 구조 (BKPF, BSEG, SKA1/SKB1/SKAT, BSIS/BSID/BSIK)
2) ECC vs S/4HANA Universal Journal (ACDOCA, RLDNR, HSL/TSL, Compatibility View)
3) ABAP에서 FI 데이터 조회 & 부호 처리 (SHKZG 'S'/'H', CURR/CUKY 참조 및 KRW 100배 함정, 지급기일 계산)
4) FI 전표 생성 BAPI & 확장 기법 (BAPI_ACC_DOCUMENT_POST, Validation OB28, Substitution OBBH, BTE)

[설명 규칙]
- ABAP 코드 예제는 **Classic Open SQL(쉼표·@ 없음, INTO가 WHERE 앞)** 기준으로 짧고 실무에 바로 쓸 수 있는 핵심 패턴만 보여 줘.
- 각 테이블은 **Primary Key + 실무에서 JOIN/WHERE에 꼭 넣어야 하는 필터 조건(BUKRS, GJAHR, RLDNR 등)**과 주의할 함정(BSEG 직접 대량 조회 주의, SHKZG 부호 처리, BAPI 호출 후 BAPI_TRANSACTION_COMMIT 필수 등) 중심으로 설명해 줘.
- **주제 1번부터 하나씩** 진행하고, 매 주제 끝마다 실무 디버깅/코딩 판단 퀴즈 1~2문제를 내줘.`,
      topics: [
        { id: '6-1', title: 'FI 핵심 DB Table 구조', keywords: ['BKPF', 'BSEG', 'SKA1 / SKB1 / SKAT', 'BSIS / BSID / BSIK'] },
        { id: '6-2', title: 'ECC vs S/4HANA Universal Journal', keywords: ['ACDOCA', 'RLDNR', 'HSL / TSL', 'Compatibility View'] },
        { id: '6-3', title: 'ABAP에서 FI 데이터 조회 & 부호 처리', keywords: ['SHKZG (S/H)', 'CURR / CUKY', '지급기일 계산'] },
        { id: '6-4', title: 'FI 전표 생성 BAPI & 확장 기법', keywords: ['BAPI_ACC_DOCUMENT_POST', 'Validation (OB28)', 'Substitution (OBBH)', 'BTE'] }
      ]
    }
  ];

  const TABS = [
    { id: 'all', label: '전체 로드맵' },
    ...STEPS.map(s => ({ id: s.id, label: `${s.num} · ${s.title}` }))
  ];
  const tabHash = id => id === 'all' ? '#fi' : '#fi/' + id;
  const tabByHash = new Map(TABS.map(tab => [tabHash(tab.id), tab.id]));
  const isPageHash = hash => tabByHash.has(hash);

  const host = document.getElementById('fiStudyPage');
  const shell = document.getElementById('appShell');
  const trigger = document.getElementById('openFiStudyBtn');

  let session = null;
  let renderedTab = null;
  const copyTimers = new WeakMap();
  const STEP_BY_ID = new Map(STEPS.map(s => [s.id, s]));

  function esc(value) {
    if (window.CodeWikiLearning?.escape) return window.CodeWikiLearning.escape(value ?? '');
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function hasGrant(student) {
    if (!student?.id || (student.status && student.status !== 'approved')) return false;
    return typeof student.tools?.fi === 'boolean' ? student.tools.fi : student.id === OWNER_ID;
  }

  function sessionAvailable() {
    return !window.CodeWikiAuth?.getSessionToken || Boolean(window.CodeWikiAuth.getSessionToken());
  }

  function canOpen() {
    return Boolean(session) && sessionAvailable() && window.CodeWikiTelemetry?.isMenuEnabled?.('page:fi') !== false;
  }

  function visible() {
    return isPageHash(window.location.hash) && canOpen();
  }

  function renderStepSection(step) {
    return `
      <section class="fi-section" data-fi-step="${esc(step.id)}">
        <div class="fi-section-head">
          <div class="fi-step-head-row">
            <span class="fi-step-pill">${esc(step.num)}</span>
            <h2>${esc(step.title)}</h2>
            <span class="fi-topic-count">${step.topics.length}개 주제</span>
          </div>
          <p>${esc(step.goal)}</p>
        </div>
        <ol class="fi-topic-list">
          ${step.topics.map(topic => `
            <li class="fi-topic-card">
              <div class="fi-topic-top">
                <span class="fi-topic-num">${esc(topic.id)}</span>
                <strong class="fi-topic-title">${esc(topic.title)}</strong>
                <span class="fi-topic-status">${topic.content ? '정리 완료' : '정리 예정'}</span>
              </div>
              <div class="fi-keyword-row">
                ${topic.keywords.map(kw => `<span class="fi-keyword-chip">${esc(kw)}</span>`).join('')}
              </div>
            </li>
          `).join('')}
        </ol>
        ${step.prompt ? `
          <div class="fi-prompt-box" data-fi-prompt="${esc(step.id)}">
            <div class="fi-prompt-head">
              <div class="fi-prompt-meta">
                <span class="fi-prompt-badge">AI 공부 프롬프트</span>
                <span class="fi-prompt-hint">복사해서 AI에 그대로 붙여넣고 주제별로 대화하며 공부하세요</span>
              </div>
              <button type="button" class="fi-prompt-copy-btn" data-fi-copy="${esc(step.id)}">프롬프트 복사</button>
            </div>
            <pre class="fi-prompt-text">${esc(step.prompt)}</pre>
          </div>
        ` : ''}
      </section>
    `;
  }

  function render(activeTab) {
    if (!host || !session) return;
    const totalTopics = STEPS.reduce((sum, s) => sum + s.topics.length, 0);
    const visibleSteps = activeTab === 'all' ? STEPS : STEPS.filter(s => s.id === activeTab);
    host.innerHTML = `
      <header class="fi-header">
        <div class="fi-header-top">
          <span class="fi-owner-badge">이은호 전용 · SAP FI 로드맵</span>
          <h1>FI 공부 (Financial Accounting)</h1>
          <p>입문부터 ABAP 연계까지 <strong>${STEPS.length}단계 · 총 ${totalTopics}개 주제</strong>로 나눈 자습 목차입니다. 각 단계 아래의 <strong>AI 공부 프롬프트</strong>를 복사해 AI와 대화하며 공부하고, 이해한 내용을 하나씩 채워 보세요.</p>
        </div>
        <div class="fi-tabs" role="tablist" aria-label="FI 공부 단계 선택">
          ${TABS.map(tab => `
            <a href="${tabHash(tab.id)}" class="fi-tab-btn${activeTab === tab.id ? ' active' : ''}" role="tab" aria-selected="${activeTab === tab.id}" data-fi-tab="${esc(tab.id)}">${esc(tab.label)}</a>
          `).join('')}
        </div>
        <span id="fiCopyStatus" class="visually-hidden" role="status" aria-live="polite"></span>
      </header>
      <div class="fi-body">
        ${visibleSteps.map(renderStepSection).join('')}
      </div>
    `;
  }

  async function copyPrompt(stepId, button) {
    const step = STEP_BY_ID.get(stepId);
    if (!step?.prompt) return;
    const status = host?.querySelector?.('#fiCopyStatus');
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(step.prompt);
        ok = true;
      }
    } catch {}
    if (!ok && typeof document !== 'undefined' && typeof document.createElement === 'function' && document.body?.appendChild) {
      const ta = document.createElement('textarea');
      ta.value = step.prompt;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select?.();
      try { ok = Boolean(document.execCommand?.('copy')); } catch {}
      ta.remove?.();
    }
    if (!ok) {
      if (status) status.textContent = '클립보드 복사에 실패했습니다. 프롬프트 텍스트를 직접 선택해 복사해 주세요.';
      return;
    }
    if (status) status.textContent = `${step.num} AI 공부 프롬프트를 복사했습니다.`;
    if (button) {
      const prevTimer = copyTimers.get(button);
      if (prevTimer) clearTimeout(prevTimer);
      button.textContent = '복사됨';
      button.classList.add('is-copied');
      copyTimers.set(button, setTimeout(() => {
        button.textContent = '프롬프트 복사';
        button.classList.remove('is-copied');
        copyTimers.delete(button);
      }, 1800));
    }
  }

  function route() {
    const open = visible();
    const entering = open && host?.hidden;
    if (host) host.hidden = !open;
    shell?.classList.toggle('fi-study-hidden', open);
    trigger?.classList.toggle('active', open);
    if (open) trigger?.setAttribute('aria-current', 'page');
    else trigger?.removeAttribute('aria-current');
    if (!open) return;
    window.CodeWikiApp?.clearDocumentSelection?.();
    window.CodeWikiApp?.setPageTitle?.('FI 공부');
    document.getElementById('quizModeBtn')?.classList.add('hidden');
    const tab = tabByHash.get(window.location.hash);
    if (renderedTab !== tab) {
      const focusTab = host?.contains?.(document.activeElement) && document.activeElement?.hasAttribute('data-fi-tab');
      renderedTab = tab;
      render(tab);
      if (focusTab) host.querySelector(`[data-fi-tab="${tab}"]`)?.focus({ preventScroll: true });
    }
    if (entering) host?.scrollIntoView?.({ block: 'start', behavior: 'auto' });
  }

  function setUser(user) {
    const hadSession = Boolean(session);
    const preview = user?.role === 'admin' && window.CodeWikiAuth?.isAdminPreviewMode?.();
    const student = preview ? window.CodeWikiAuth.getAdminPreviewStudent?.()
      : user?.role === 'student' && user.status === 'approved' ? user : null;
    const allowed = sessionAvailable() && hasGrant(student);
    const next = allowed ? { id: student.id, preview: Boolean(preview) } : null;
    if (!next || session?.id !== next.id || session.preview !== next.preview) {
      renderedTab = null;
      if (host) host.innerHTML = '';
    }
    session = next;
    if (trigger) trigger.hidden = !allowed;
    if (!allowed && (user || hadSession) && isPageHash(window.location.hash)) {
      try {
        history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
      } catch {}
    }
    route();
  }

  function openStudy() {
    if (!canOpen()) return;
    if (window.location.hash !== '#fi') window.location.hash = '#fi';
    else route();
  }
  trigger?.addEventListener('click', event => {
    if (!canOpen()) event.preventDefault();
  });

  host?.addEventListener('click', event => {
    if (!visible()) return;
    const copyBtn = event.target?.closest?.('[data-fi-copy]');
    if (copyBtn) {
      copyPrompt(copyBtn.dataset.fiCopy, copyBtn);
      return;
    }
  });

  window.CodeWikiFiStudy = {
    OWNER_ID,
    hasGrant,
    isPageHash,
    setUser,
    open: openStudy,
    leave() {
      if (isPageHash(window.location.hash)) {
        try {
          history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
        } catch {}
      }
      route();
    }
  };

  if (window.CodeWikiApp?.registerPage) window.CodeWikiApp.registerPage('fi', route);
  else window.addEventListener('hashchange', route);

  setUser(window.CodeWikiAuth?.getCurrentUser?.() || null);
})();
