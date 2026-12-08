/* Register the home entry without discarding widgets loaded before this file. */
(function () {
  window.WIKI_WIDGETS = window.WIKI_WIDGETS || {};
  window.WIKI_WIDGETS['knowledge-map-entry'] = function (slot) {
      slot.innerHTML = `
        <div class="kmap-home-entry">
          <div class="kmap-home-entry-copy">
            <span class="kmap-home-entry-eyebrow">REPORT PROGRAM MAP</span>
            <strong class="kmap-home-entry-title">ABAP 사고 흐름</strong>
            <span class="kmap-home-entry-desc">사용자에게 검색조건을 입력받는 단계부터 DB 조회·계산·ALV 출력까지, Report Program을 어떤 순서로 짜야 하는지 한눈에 따라가 보세요.</span>
          </div>
          <a href="#map" class="kmap-home-entry-btn">ABAP 사고 흐름 열기 →</a>
        </div>
      `;
  };

  const SCREEN_FLOW_STEPS = [
    {
      id: 'tcode',
      num: 1,
      phase: '시작',
      tone: 'blue',
      label: 'T-Code 실행',
      title: '1. SE93 Dialog Transaction으로 Program + Screen 0100 시작',
      summary: 'Module Pool Program(Type M)은 Report처럼 F8로 바로 실행하지 않고, SE93에서 만든 Dialog Transaction Code로 실행합니다. Main Program이 TOP/O01/I01(필요 시 F01) Include를 묶고, TOP Include의 전역 변수(sdyn_conn, wa_spfli)를 메모리에 올린 뒤 Screen 0100을 호출합니다.',
      activeAbap: ['main', 'top'],
      activeScreen: ['flow-pbo'],
      transport: 'none',
      transportText: 'T-Code → Screen 0100 진입',
      abapMem: { carrid: "''", connid: "''", city: "''" },
      screenMem: { carrid: "''", connid: "''", city: "''" },
      codeTitle: 'Main Program (SAPMZSCREEN_F##) + SE93 Dialog Transaction',
      code: `*& Module Pool       SAPMZSCREEN_F##\nINCLUDE mzscreen_f##top.    " Global Data (PROGRAM 선언 포함)\nINCLUDE mzscreen_f##o01.    " PBO-Modules\nINCLUDE mzscreen_f##i01.    " PAI-Modules\n* INCLUDE mzscreen_f##f01.  " FORM-Routines (필요 시 주석 해제)\n\n" SE93: Program = SAPMZSCREEN_F##, Screen Number = 0100`
    },
    {
      id: 'pbo',
      num: 2,
      phase: 'PBO(O01)',
      tone: 'green',
      label: 'PBO 실행 (O01)',
      title: '2. PBO (Process Before Output) — 화면 띄우기 직전 준비',
      summary: '화면이 사용자 눈에 보이기 직전에 Screen 0100의 Flow Logic이 PROCESS BEFORE OUTPUT 블록을 실행합니다. O01 Include의 MODULE ... OUTPUT으로 이동해 화면 표시용 값 세팅·초기화 로직을 실행합니다. (변수 선언은 TOP, PBO는 실행 로직!)',
      activeAbap: ['o01', 'top'],
      activeScreen: ['flow-pbo'],
      transport: 'call-pbo',
      transportText: 'Flow Logic → O01 MODULE OUTPUT',
      abapMem: { carrid: "'LH'", connid: "'0400'", city: "''" },
      screenMem: { carrid: "''", connid: "''", city: "''" },
      codeTitle: 'Screen 0100 Flow Logic → MZSCREEN_F##O01',
      code: `" [Screen 0100 Flow Logic]\nPROCESS BEFORE OUTPUT.\n  MODULE init_0100.\n\n" [O01 Include: MZSCREEN_F##O01]\nMODULE init_0100 OUTPUT.\n  " 화면 그리기 직전 표시용 값 세팅 / 초기화\nENDMODULE.`
    },
    {
      id: 'to-screen',
      num: 3,
      phase: 'Screen 전송',
      tone: 'green',
      label: '변수 → Screen',
      title: '3. 변수 값 Screen으로 전송 → 화면 대기',
      summary: 'PBO가 끝나면 SAP Runtime이 TOP Include 전역 변수(sdyn_conn, wa_spfli)의 값을 이름이 완전히 같은 Screen Field로 자동 전송합니다. 그 다음 사용자 화면에 Screen 0100 Layout이 표시되고 입력 대기 상태에 들어갑니다.',
      activeAbap: ['top'],
      activeScreen: ['layout'],
      transport: 'to-screen',
      transportText: 'ABAP 변수 값 ──▶ Screen Field 전송',
      abapMem: { carrid: "'LH'", connid: "'0400'", city: "''" },
      screenMem: { carrid: "'LH'", connid: "'0400'", city: "''" },
      codeTitle: '자동 전송 조건: MZSCREEN_F##TOP 먼저 Activate + 같은 이름 연결',
      code: `" [TOP Include: MZSCREEN_F##TOP — 먼저 Activate 필수!]\nTABLES: sdyn_conn.\nDATA: wa_spfli TYPE spfli.\n\n" [Screen 0100 Layout (Dictionary/Program Fields)]\n" SDYN_CONN-CARRID  <-- sdyn_conn-carrid 값 자동 전송\n" SDYN_CONN-CONNID  <-- sdyn_conn-connid 값 자동 전송`
    },
    {
      id: 'user',
      num: 4,
      phase: '화면 대기 · 입력',
      tone: 'blue',
      label: '사용자 입력',
      title: '4. 화면 대기 → 사용자가 값 입력 후 Enter',
      summary: '이 시점에 ABAP 프로그램은 화면 대기 상태이며, 사용자가 Screen 0100의 입력칸에 항공사 코드(CARRID)와 항공편 번호(CONNID)를 입력하고 Enter를 누릅니다.',
      activeAbap: [],
      activeScreen: ['layout'],
      transport: 'none',
      transportText: '화면 대기 → 사용자 입력 (AA / 0017)',
      abapMem: { carrid: "'LH'", connid: "'0400'", city: "''" },
      screenMem: { carrid: "'AA'", connid: "'0017'", city: "''" },
      codeTitle: 'Screen 0100 Attributes · Layout 기본 구성',
      code: `" Screen 0100 Attributes:\n"   Screen Type = Normal\n"   Next Screen = 0100\n"\n" 사용자가 화면 입력칸에 AA / 0017 을 입력하고 Enter를 누르면\n" 입력값을 ABAP으로 넘기고 PAI 단계가 시작됩니다.`
    },
    {
      id: 'to-abap',
      num: 5,
      phase: '변수 전송',
      tone: 'amber',
      label: 'Screen → 변수',
      title: '5. Screen 값 변수로 자동 전송 (PAI 실행 직전)',
      summary: 'PAI 모듈이 실행되기 직전에 SAP Runtime이 Screen 0100의 입력값을 이름이 같은 TOP Include 전역 변수(sdyn_conn)로 자동 전송합니다. 이제 I01 Include의 ABAP 코드에서 사용자가 입력한 값을 바로 읽을 수 있습니다.',
      activeAbap: ['top'],
      activeScreen: ['layout'],
      transport: 'to-abap',
      transportText: 'Screen 값 ──▶ ABAP 변수 전송',
      abapMem: { carrid: "'AA'", connid: "'0017'", city: "''" },
      screenMem: { carrid: "'AA'", connid: "'0017'", city: "''" },
      codeTitle: 'Screen → ABAP 자동 전송 결과 (PAI 진입 직전 메모리)',
      code: `" 사용자가 화면에 입력한 값이 TOP Include 전역 변수로 전송됩니다:\n" sdyn_conn-carrid = 'AA'\n" sdyn_conn-connid = '0017'`
    },
    {
      id: 'pai',
      num: 6,
      phase: 'PAI(I01)',
      tone: 'amber',
      label: 'PAI 실행 (I01)',
      title: '6. PAI(I01) — SELECT 처리 후 다음 Screen의 PBO로 순환',
      summary: 'Flow Logic의 PROCESS AFTER INPUT 블록이 I01 Include의 MODULE get_data_connection INPUT을 실행해 SPFLI를 조회합니다(SPFLI는 CARRID+CONNID, SFLIGHT는 +FLDATE). 처리 결과를 TOP 변수에 담은 뒤 다시 다음 Screen(0100)의 PBO로 돌아가 화면에 표시합니다.',
      activeAbap: ['i01', 'top'],
      activeScreen: ['flow-pai'],
      transport: 'call-pai',
      transportText: 'Flow Logic → I01 MODULE INPUT (→ 다음 PBO)',
      abapMem: { carrid: "'AA'", connid: "'0017'", city: "'NEW YORK'" },
      screenMem: { carrid: "'AA'", connid: "'0017'", city: "''" },
      codeTitle: 'Screen 0100 Flow Logic → MZSCREEN_F##I01',
      code: `" [Screen 0100 Flow Logic]\nPROCESS AFTER INPUT.\n  MODULE get_data_connection.\n\n" [I01 Include: MZSCREEN_F##I01]\nMODULE get_data_connection INPUT.\n  SELECT SINGLE * FROM spfli INTO wa_spfli\n    WHERE carrid = sdyn_conn-carrid\n      AND connid = sdyn_conn-connid.  " SFLIGHT는 +FLDATE\nENDMODULE.`
    }
  ];

  const ABAP_TILES = [
    { id: 'main', name: 'Main Program', code: 'SAPMZSCREEN_F##', role: '4개 Include 조립' },
    { id: 'top', name: 'TOP Include', code: 'MZSCREEN_F##TOP', role: '선언부 (먼저 Activate)' },
    { id: 'o01', name: 'O01 Include (PBO)', code: 'MZSCREEN_F##O01', role: 'MODULE ... OUTPUT' },
    { id: 'i01', name: 'I01 Include (PAI)', code: 'MZSCREEN_F##I01', role: 'MODULE ... INPUT' },
    { id: 'f01', name: 'F01 Include (FORM)', code: 'MZSCREEN_F##F01', role: '필요 시 주석 해제' }
  ];

  const SCREEN_TILES = [
    { id: 'flow-pbo', name: 'Flow Logic · PBO', code: 'PROCESS BEFORE OUTPUT', role: 'O01 MODULE 호출' },
    { id: 'layout', name: 'Screen Layout', code: 'SE51 · Screen 0100', role: 'Dictionary/Program Fields' },
    { id: 'flow-pai', name: 'Flow Logic · PAI', code: 'PROCESS AFTER INPUT', role: 'I01 MODULE 호출' }
  ];

  window.WIKI_WIDGETS['screen-program-flow'] = function (slot) {
    const esc = window.CodeWikiLearning?.escape || (v => String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));
    let currentIndex = 0;

    function render() {
      const step = SCREEN_FLOW_STEPS[currentIndex] || SCREEN_FLOW_STEPS[0];
      const activeAbapSet = new Set(step.activeAbap);
      const activeScreenSet = new Set(step.activeScreen);
      const dirClass = step.transport === 'to-screen'
        ? 'is-to-screen'
        : step.transport === 'to-abap'
          ? 'is-to-abap'
          : step.transport === 'call-pbo'
            ? 'is-call-pbo'
            : step.transport === 'call-pai'
              ? 'is-call-pai'
              : 'is-idle';
      const arrowSymbol = step.transport === 'to-screen'
        ? '━━▶'
        : step.transport === 'to-abap'
          ? '◀━━'
          : step.transport === 'call-pbo' || step.transport === 'call-pai'
            ? '◀━▶'
            : '• • •';

      slot.innerHTML = `
        <div class="spflow" data-step="${esc(step.id)}" data-tone="${esc(step.tone)}">
          <div class="spflow-head">
            <div class="spflow-tabs" role="tablist" aria-label="Screen Program 실행 사이클 단계">
              ${SCREEN_FLOW_STEPS.map((item, idx) => `
                <button type="button" class="spflow-step-btn${idx === currentIndex ? ' active' : ''}" role="tab" aria-selected="${idx === currentIndex}" data-spflow-idx="${idx}">
                  <span class="spflow-step-num">${item.num}</span>
                  <span class="spflow-step-label">${esc(item.label)}</span>
                </button>
              `).join('')}
            </div>
            <div class="spflow-nav">
              <button type="button" class="spflow-nav-btn" data-spflow-move="-1" aria-label="이전 단계" ${currentIndex === 0 ? 'disabled' : ''}>‹ 이전</button>
              <button type="button" class="spflow-nav-btn" data-spflow-move="1" aria-label="다음 단계">${currentIndex === SCREEN_FLOW_STEPS.length - 1 ? '2번 PBO로 순환 ↻' : '다음 ›'}</button>
            </div>
          </div>

          <div class="spflow-board">
            <div class="spflow-col spflow-col-abap">
              <div class="spflow-col-head">
                <span class="spflow-col-badge">ABAP Program</span>
                <strong>Package ZBC410_F##</strong>
              </div>
              <div class="spflow-tiles">
                ${ABAP_TILES.map(tile => {
                  const active = activeAbapSet.has(tile.id);
                  return `<div class="spflow-tile${active ? ' is-active' : ''}" data-tile="${esc(tile.id)}">
                    <div class="spflow-tile-top">
                      <strong>${esc(tile.name)}</strong>
                      <code>${esc(tile.code)}</code>
                    </div>
                    <span class="spflow-tile-role">${esc(tile.role)}</span>
                  </div>`;
                }).join('')}
              </div>
              <div class="spflow-mem">
                <span class="spflow-mem-label">ABAP 전역 메모리 (TOP)</span>
                <code>sdyn_conn-carrid = ${esc(step.abapMem.carrid)} · connid = ${esc(step.abapMem.connid)} · wa_spfli-cityfrom = ${esc(step.abapMem.city)}</code>
              </div>
            </div>

            <div class="spflow-bridge ${dirClass}" aria-live="polite">
              <span class="spflow-bridge-phase">${esc(step.phase)}</span>
              <span class="spflow-bridge-arrow" aria-hidden="true">${arrowSymbol}</span>
              <span class="spflow-bridge-text">${esc(step.transportText)}</span>
            </div>

            <div class="spflow-col spflow-col-screen">
              <div class="spflow-col-head">
                <span class="spflow-col-badge">Screen (Dynpro)</span>
                <strong>Screen 0100 (SE51)</strong>
              </div>
              <div class="spflow-tiles">
                ${SCREEN_TILES.map(tile => {
                  const active = activeScreenSet.has(tile.id);
                  return `<div class="spflow-tile${active ? ' is-active' : ''}" data-tile="${esc(tile.id)}">
                    <div class="spflow-tile-top">
                      <strong>${esc(tile.name)}</strong>
                      <code>${esc(tile.code)}</code>
                    </div>
                    <span class="spflow-tile-role">${esc(tile.role)}</span>
                  </div>`;
                }).join('')}
              </div>
              <div class="spflow-mem">
                <span class="spflow-mem-label">Screen 0100 화면 필드</span>
                <code>SDYN_CONN-CARRID = ${esc(step.screenMem.carrid)} · CONNID = ${esc(step.screenMem.connid)} · WA_SPFLI-CITYFROM = ${esc(step.screenMem.city)}</code>
              </div>
            </div>
          </div>

          <div class="spflow-detail">
            <div class="spflow-detail-copy">
              <span class="spflow-detail-pill">${esc(step.phase)}</span>
              <h4>${esc(step.title)}</h4>
              <p>${esc(step.summary)}</p>
            </div>
            <div class="spflow-detail-code">
              <span class="spflow-code-title">${esc(step.codeTitle)}</span>
              <pre><code>${esc(step.code)}</code></pre>
            </div>
          </div>
        </div>
      `;
    }

    slot.onclick = event => {
      const tabBtn = event.target?.closest?.('[data-spflow-idx]');
      if (tabBtn) {
        const idx = Number(tabBtn.dataset.spflowIdx);
        if (Number.isInteger(idx) && idx >= 0 && idx < SCREEN_FLOW_STEPS.length) {
          currentIndex = idx;
          render();
        }
        return;
      }
      const moveBtn = event.target?.closest?.('[data-spflow-move]');
      if (moveBtn) {
        const delta = Number(moveBtn.dataset.spflowMove);
        if (delta > 0 && currentIndex === SCREEN_FLOW_STEPS.length - 1) {
          currentIndex = 1; // Loop back from PAI to PBO!
        } else {
          currentIndex = Math.max(0, Math.min(SCREEN_FLOW_STEPS.length - 1, currentIndex + delta));
        }
        render();
      }
    };

    render();
  };
})();
