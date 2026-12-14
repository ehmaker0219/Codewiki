/* Owner-only SAP FI (Financial Accounting) step-by-step study roadmap (#fi). */
(() => {
  const OWNER_ID = window.CodeWikiFoundation?.OWNER_ID || '2eafc83d-09cd-4ea6-98a8-9bbb1ebdeb06';

  const STEPS = [
    {
      id: 'step1',
      num: 'Step 1',
      title: '회계 기초 & SAP FI 개요',
      goal: 'SAP ERP 안에서 FI가 맡는 역할과 기본 회계 용어 잡기',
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

  const host = document.getElementById('fiStudyPage');
  const shell = document.getElementById('appShell');
  const trigger = document.getElementById('openFiStudyBtn');

  let session = null;
  let activeTab = 'all';
  let mounted = false;

  function esc(value) {
    if (window.CodeWikiLearning?.escape) return window.CodeWikiLearning.escape(value ?? '');
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function isOwnerSubject(user) {
    if (!user) return false;
    if (user.role === 'admin' && window.CodeWikiAuth?.isAdminPreviewMode?.()) {
      const target = window.CodeWikiAuth.getAdminPreviewStudent?.();
      return Boolean(target && target.id === OWNER_ID);
    }
    return user.role === 'student' && user.status === 'approved' && user.id === OWNER_ID;
  }

  function visible() {
    return Boolean(session && window.location.hash === '#fi');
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
      </section>
    `;
  }

  function render() {
    if (!host || !session) return;
    mounted = true;
    const totalTopics = STEPS.reduce((sum, s) => sum + s.topics.length, 0);
    const visibleSteps = activeTab === 'all' ? STEPS : STEPS.filter(s => s.id === activeTab);
    host.innerHTML = `
      <header class="fi-header">
        <div class="fi-header-top">
          <span class="fi-owner-badge">이은호 전용 · SAP FI 로드맵</span>
          <h1>FI 공부 (Financial Accounting)</h1>
          <p>입문부터 ABAP 연계까지 <strong>${STEPS.length}단계 · 총 ${totalTopics}개 주제</strong>로 나눈 자습 목차입니다. 공부한 주제를 하나씩 채워 넣어가며 나만의 FI 노트로 완성해 보세요.</p>
        </div>
        <div class="fi-tabs" role="tablist" aria-label="FI 공부 단계 선택">
          ${TABS.map(tab => `
            <button type="button" class="fi-tab-btn${activeTab === tab.id ? ' active' : ''}" role="tab" aria-selected="${activeTab === tab.id}" data-fi-tab="${esc(tab.id)}">${esc(tab.label)}</button>
          `).join('')}
        </div>
      </header>
      <div class="fi-body">
        ${visibleSteps.map(renderStepSection).join('')}
      </div>
    `;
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
    window.CodeWikiBoard?.closeIfActive?.();
    window.CodeWikiAdminMembers?.leave?.();
    window.CodeWikiStudy?.leave?.();
    window.CodeWikiMentoring?.leave?.();
    window.CodeWikiFoundation?.leave?.();
    window.CodeWikiObjectGame?.leave?.();
    window.CodeWikiKnowledgeMap?.leave?.();
    window.CodeWikiApp?.clearDocumentSelection?.();
    window.CodeWikiApp?.setPageTitle?.('FI 공부');
    document.getElementById('quizModeBtn')?.classList.add('hidden');
    if (!mounted) render();
    if (entering) host?.scrollIntoView?.({ block: 'start', behavior: 'auto' });
  }

  function setUser(user) {
    const hadSession = Boolean(session);
    const allowed = isOwnerSubject(user);
    const nextKey = allowed ? String(user.id) + ':' + Boolean(window.CodeWikiAuth?.isAdminPreviewMode?.()) : '';
    if (!allowed || session?.key !== nextKey) {
      mounted = false;
      activeTab = 'all';
      if (host) host.innerHTML = '';
    }
    session = allowed ? { id: OWNER_ID, key: nextKey } : null;
    if (trigger) trigger.hidden = !allowed;
    if (!allowed && (user || hadSession) && window.location.hash === '#fi') {
      try {
        history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
      } catch {}
    }
    route();
  }

  trigger?.addEventListener('click', () => {
    if (!session) return;
    if (window.location.hash !== '#fi') window.location.hash = '#fi';
    else route();
  });

  host?.addEventListener('click', event => {
    if (!visible()) return;
    const tabBtn = event.target?.closest?.('[data-fi-tab]');
    if (tabBtn) {
      const next = tabBtn.dataset.fiTab;
      if (TABS.some(t => t.id === next) && next !== activeTab) {
        activeTab = next;
        render();
      }
    }
  });

  window.addEventListener('hashchange', route);

  window.CodeWikiFiStudy = {
    OWNER_ID,
    setUser,
    open() {
      if (!session) return;
      if (window.location.hash !== '#fi') window.location.hash = '#fi';
      else route();
    },
    leave() {
      if (window.location.hash === '#fi') {
        try {
          history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
        } catch {}
      }
      route();
    }
  };

  setUser(window.CodeWikiAuth?.getCurrentUser?.() || null);
})();
