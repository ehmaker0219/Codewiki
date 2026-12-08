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
      title: '1. SE93 Dialog Transaction(Start object 1번)으로 Program + Screen 0100 시작',
      summary: 'Module Pool Program(Type M)은 F8로 바로 실행하지 않고, SE93에서 Start object 1번(Screen/Dialog Transaction)으로 만든 T-Code로 실행합니다. Main Program이 TOP/O01/I01(필요 시 F01) Include를 묶고, TOP의 전역 변수(sdyn_conn, ok_code, gv_gubun)를 메모리에 올린 뒤 Screen 0100을 호출합니다.',
      activeAbap: ['main', 'top'],
      activeScreen: ['flow-pbo'],
      transport: 'none',
      transportText: 'T-Code → Screen 0100 진입',
      abapMem: { carrid: "''", gubun: "'0'", ok: "''" },
      screenMem: { carrid: "''", ok: "''" },
      codeTitle: 'Main Program (SAPMZSCREEN_F##) + SE93 Dialog Transaction',
      code: `*& Module Pool       SAPMZSCREEN_F##\nINCLUDE mzscreen_f##top.    " Global Data (PROGRAM · sdyn_conn · ok_code · gv_gubun)\nINCLUDE mzscreen_f##o01.    " PBO-Modules\nINCLUDE mzscreen_f##i01.    " PAI-Modules\n* INCLUDE mzscreen_f##f01.  " FORM-Routines (필요 시 주석 해제)\n\n" SE93: Start object = 1번 (Program and screen), Program = SAPMZSCREEN_F##, Screen = 0100`
    },
    {
      id: 'pbo',
      num: 2,
      phase: 'PBO(O01)',
      tone: 'green',
      label: 'PBO 실행 (O01)',
      title: '2. PBO (Process Before Output) — gv_gubun 기준으로 화면 속성 제어',
      summary: '화면이 뜨기 직전에 Screen 0100의 Flow Logic이 PROCESS BEFORE OUTPUT 블록을 실행합니다. O01 Include의 MODULE modify_screen OUTPUT.이 ok_code가 아니라 gv_gubun 상태 변수를 기준으로 LOOP AT SCREEN. / MODIFY SCREEN.을 수행합니다.',
      activeAbap: ['o01', 'top'],
      activeScreen: ['flow-pbo'],
      transport: 'call-pbo',
      transportText: 'Flow Logic → O01 MODULE modify_screen',
      abapMem: { carrid: "'LH'", gubun: "'1'", ok: "''" },
      screenMem: { carrid: "''", ok: "''" },
      codeTitle: 'Screen 0100 Flow Logic → MZSCREEN_F##O01',
      code: `" [Screen 0100 Flow Logic]\nPROCESS BEFORE OUTPUT.\n  MODULE modify_screen.\n\n" [O01 Include: MZSCREEN_F##O01]\nMODULE modify_screen OUTPUT.\n  IF gv_gubun = '1'.\n    LOOP AT SCREEN.\n      IF screen-group1 = 'ADM'.\n        screen-input = gv_gubun.\n        MODIFY SCREEN.\n      ENDIF.\n    ENDLOOP.\n  ENDIF.\nENDMODULE.`
    },
    {
      id: 'to-screen',
      num: 3,
      phase: 'Screen 전송',
      tone: 'green',
      label: '변수 → Screen',
      title: '3. Identical Name으로 변수 값 Screen 전송 → 화면 대기',
      summary: 'PBO가 끝나면 SAP Runtime이 TOP Include 전역 변수(sdyn_conn 등)의 값을 이름이 완전히 같은(Identical Name) Screen Field로 자동 전송합니다. 이어서 Screen 0100 Layout이 표시되고 사용자 입력·버튼 클릭 대기 상태에 들어갑니다.',
      activeAbap: ['top'],
      activeScreen: ['layout'],
      transport: 'to-screen',
      transportText: 'ABAP 변수 값 ──▶ Screen Field 전송',
      abapMem: { carrid: "'LH'", gubun: "'1'", ok: "''" },
      screenMem: { carrid: "'LH'", ok: "''" },
      codeTitle: 'Identical Name + TOP 선행 Activate (SE51 F6 가져오기)',
      code: `" [TOP Include: MZSCREEN_F##TOP — 먼저 Activate 필수!]\nTABLES: sdyn_conn.\nDATA: ok_code  TYPE sy-ucomm,  " 타입만 참조 (값 자동 할당 X)\n      gv_gubun TYPE c.\n\n" [Screen 0100 Layout (F6 · Dictionary/Program Fields)]\n" SDYN_CONN-CARRID  <-- sdyn_conn-carrid 값 자동 전송`
    },
    {
      id: 'user',
      num: 4,
      phase: '화면 대기 · 입력',
      tone: 'blue',
      label: '버튼 클릭 (CHG)',
      title: '4. 화면 대기 → 사용자가 값 입력 후 Push Button(CHG) 클릭',
      summary: '사용자가 Screen 0100에 값을 입력하고 대문자 Function Code(\'CHG\')가 지정된 Push Button을 클릭합니다. 버튼을 누르는 순간 Screen Element List 맨 아래 OK 칸에 부여한 OK_CODE 필드에 \'CHG\'가 저장됩니다.',
      activeAbap: [],
      activeScreen: ['layout', 'ok'],
      transport: 'none',
      transportText: '화면 대기 → CHG 버튼 클릭 (OK_CODE = \'CHG\')',
      abapMem: { carrid: "'LH'", gubun: "'0'", ok: "''" },
      screenMem: { carrid: "'AA'", ok: "'CHG'" },
      codeTitle: 'Screen 0100 — Push Button(CHG) + Element List OK 칸(OK_CODE)',
      code: `" Screen 0100 Attributes: Normal, Next Screen = 0100 (0 = 뒤로/종료)\n" Push Button Function Code: 'CHG' (대문자 필수)\n" Element List 맨 아래 OK 칸 이름: OK_CODE\n"\n" 사용자가 CHG 버튼을 누르면 Screen 쪽 OK_CODE 에 'CHG' 가 기록됩니다.`
    },
    {
      id: 'to-abap',
      num: 5,
      phase: '변수 전송',
      tone: 'amber',
      label: 'Screen → 변수',
      title: '5. Screen 값과 OK_CODE가 TOP 변수로 자동 전송 (PAI 직전)',
      summary: 'PAI 모듈이 실행되기 직전에 SAP Runtime이 Screen 0100의 입력값과 OK_CODE(\'CHG\')를 이름이 같은(Identical Name) TOP Include 변수(sdyn_conn, ok_code)로 자동 전송합니다.',
      activeAbap: ['top'],
      activeScreen: ['layout', 'ok'],
      transport: 'to-abap',
      transportText: 'Screen 값 + OK_CODE ──▶ TOP 변수 전송',
      abapMem: { carrid: "'AA'", gubun: "'0'", ok: "'CHG'" },
      screenMem: { carrid: "'AA'", ok: "'CHG'" },
      codeTitle: 'Identical Name 자동 전송 결과 (PAI 진입 직전 메모리)',
      code: `" Screen 쪽 OK_CODE 와 TOP 쪽 ok_code 이름이 같아 자동 전송됩니다:\n" sdyn_conn-carrid = 'AA'\n" ok_code          = 'CHG'\n" (주의: TYPE sy-ucomm은 타입만 가져올 뿐 값을 자동 할당하지 않음!)`
    },
    {
      id: 'pai',
      num: 6,
      phase: 'PAI(I01)',
      tone: 'amber',
      label: 'PAI 실행 (I01)',
      title: '6. PAI(I01) — gv_gubun 토글 + CLEAR ok_code → 다음 Screen의 PBO로!',
      summary: 'PROCESS AFTER INPUT이 I01 Include의 user_command_0100을 실행해 \'CHG\'일 때 gv_gubun을 0↔1 토글하고 CLEAR ok_code.로 버튼 값을 비웁니다. 남은 PAI가 끝나면 Next Screen(또는 SET SCREEN 200 / 즉시 이동은 LEAVE TO SCREEN 200)의 PBO로 순환합니다.',
      activeAbap: ['i01', 'top'],
      activeScreen: ['flow-pai'],
      transport: 'call-pai',
      transportText: 'Flow Logic → I01 user_command_0100 (→ 다음 PBO)',
      abapMem: { carrid: "'AA'", gubun: "'1'", ok: "'' (CLEAR 완료)" },
      screenMem: { carrid: "'AA'", ok: "'CHG'" },
      codeTitle: 'Screen 0100 Flow Logic → MZSCREEN_F##I01',
      code: `" [I01 Include: MZSCREEN_F##I01]\nMODULE user_command_0100 INPUT.\n  CASE ok_code.\n    WHEN 'CHG'.\n      IF gv_gubun = '0' OR gv_gubun IS INITIAL.\n        gv_gubun = '1'.\n      ELSE.\n        CLEAR gv_gubun.\n      ENDIF.\n  ENDCASE.\n  CLEAR ok_code.  " PBO는 ok_code가 아니라 gv_gubun만 기준으로 유지!\nENDMODULE.`
    }
  ];

  const ABAP_TILES = [
    { id: 'main', name: 'Main Program', code: 'SAPMZSCREEN_F##', role: '4개 Include 조립' },
    { id: 'top', name: 'TOP Include', code: 'MZSCREEN_F##TOP', role: '선언부 (먼저 Activate)' },
    { id: 'o01', name: 'O01 Include (PBO)', code: 'MZSCREEN_F##O01', role: 'MODULE modify_screen' },
    { id: 'i01', name: 'I01 Include (PAI)', code: 'MZSCREEN_F##I01', role: 'user_command_0100' },
    { id: 'f01', name: 'F01 Include (FORM)', code: 'MZSCREEN_F##F01', role: '필요 시 주석 해제' }
  ];

  const SCREEN_TILES = [
    { id: 'flow-pbo', name: 'Flow Logic · PBO', code: 'PROCESS BEFORE OUTPUT', role: 'O01 MODULE 호출' },
    { id: 'layout', name: 'Screen Layout', code: 'SE51 · F6 · Push Button', role: '필드 · CHG 버튼' },
    { id: 'ok', name: 'Element List (OK)', code: 'OK 칸 → OK_CODE', role: 'Function Code 전달' },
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
                <code>sdyn_conn-carrid = ${esc(step.abapMem.carrid)} · gv_gubun = ${esc(step.abapMem.gubun)} · ok_code = ${esc(step.abapMem.ok)}</code>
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
                <code>SDYN_CONN-CARRID = ${esc(step.screenMem.carrid)} · OK_CODE = ${esc(step.screenMem.ok)}</code>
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
