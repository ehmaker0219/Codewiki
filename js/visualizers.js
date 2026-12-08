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
      summary: 'Module Pool Program(Type M)은 Report처럼 F8로 바로 실행하지 않고, SE93에서 만든 Dialog Transaction Code로 실행합니다. Main Program이 4개 Include를 한 프로그램처럼 묶고, TOP Include의 전역 변수를 메모리에 올린 뒤 초기 Screen 0100을 호출합니다.',
      activeAbap: ['main', 'top'],
      activeScreen: ['flow-pbo'],
      transport: 'none',
      transportText: 'T-Code → Screen 0100 진입',
      abapMem: { carrid: "''", connid: "''", ok: "''" },
      screenMem: { carrid: "''", connid: "''", ok: "''" },
      codeTitle: 'Main Program (SAPMZBC410_F##) + SE93 Dialog Transaction',
      code: `PROGRAM sapmzbc410_f##.\n\nINCLUDE mzbc410_f##top.  " 전역 변수 (gs_sflight, gv_ok_code)\nINCLUDE mzbc410_f##o01.  " PBO Modules\nINCLUDE mzbc410_f##i01.  " PAI Modules\nINCLUDE mzbc410_f##f01.  " FORM Subroutines\n\n" SE93: Program = SAPMZBC410_F##, Screen Number = 0100`
    },
    {
      id: 'pbo',
      num: 2,
      phase: 'PBO',
      tone: 'green',
      label: 'PBO 실행 (O01)',
      title: '2. PBO (Process Before Output) — 화면 띄우기 직전 준비',
      summary: '화면이 사용자 눈에 보이기 전에 Screen 0100의 Flow Logic이 PROCESS BEFORE OUTPUT 블록을 위에서 아래로 실행합니다. MODULE status_0100.을 만나면 O01 Include의 MODULE status_0100 OUTPUT.으로 이동해 메뉴/버튼(GUI Status), 제목(GUI Title), 초기값을 준비합니다.',
      activeAbap: ['o01', 'top'],
      activeScreen: ['flow-pbo'],
      transport: 'call-pbo',
      transportText: 'Flow Logic → O01 MODULE OUTPUT',
      abapMem: { carrid: "'LH'", connid: "'0400'", ok: "''" },
      screenMem: { carrid: "''", connid: "''", ok: "''" },
      codeTitle: 'Screen 0100 Flow Logic → MZBC410_F##O01',
      code: `" [Screen 0100 Flow Logic]\nPROCESS BEFORE OUTPUT.\n  MODULE status_0100.\n\n" [O01 Include: MZBC410_F##O01]\nMODULE status_0100 OUTPUT.\n  SET PF-STATUS 'STATUS_100'.\n  SET TITLEBAR  'TITLE_100'.\nENDMODULE.`
    },
    {
      id: 'to-screen',
      num: 3,
      phase: '데이터 전송',
      tone: 'green',
      label: 'ABAP → Screen',
      title: '3. PBO 종료 직후 — 같은 이름의 변수가 화면으로 자동 복사',
      summary: 'PBO 블록이 모두 끝나면 SAP Runtime이 TOP Include의 전역 변수(ABAP Memory) 값을 이름이 완전히 같은 Screen Field로 자동 복사합니다. 그 다음 비로소 사용자 화면에 Screen 0100 Layout과 GUI Status 버튼이 그려집니다.',
      activeAbap: ['top'],
      activeScreen: ['layout'],
      transport: 'to-screen',
      transportText: 'ABAP 전역 변수 ──▶ Screen Field 자동 복사',
      abapMem: { carrid: "'LH'", connid: "'0400'", ok: "''" },
      screenMem: { carrid: "'LH'", connid: "'0400'", ok: "''" },
      codeTitle: '자동 전송 조건: TOP 변수 이름 = Screen Element List 이름',
      code: `" [TOP Include]\nDATA: gs_sflight TYPE sflight,\n      gv_ok_code TYPE sy-ucomm.\n\n" [Screen 0100 Layout / Element List]\n" 입력필드 이름: GS_SFLIGHT-CARRID  <-- gs_sflight-carrid 값 자동 표시\n" 입력필드 이름: GS_SFLIGHT-CONNID  <-- gs_sflight-connid 값 자동 표시`
    },
    {
      id: 'user',
      num: 4,
      phase: '사용자 입력',
      tone: 'blue',
      label: '입력 · 버튼 클릭',
      title: '4. 사용자가 화면에 값을 입력하고 버튼(또는 Enter) 클릭',
      summary: '이 시점에 ABAP 프로그램은 잠시 멈춰 있고(대기), 사용자가 Screen 0100에서 항공사·항공편을 입력한 뒤 [조회](Function Code: READ) 같은 버튼을 누릅니다. 버튼을 누르는 순간 화면의 OK_CODE 필드에 해당 Function Code가 담깁니다.',
      activeAbap: [],
      activeScreen: ['layout', 'ok'],
      transport: 'none',
      transportText: '사용자 액션 대기 → 버튼 클릭 (READ)',
      abapMem: { carrid: "'LH'", connid: "'0400'", ok: "''" },
      screenMem: { carrid: "'AA'", connid: "'0017'", ok: "'READ'" },
      codeTitle: 'Screen 0100 Element List — Type OK 필드 연결',
      code: `" Screen 0100 Element List 맨 아래 Type = 'OK' 행에 이름 입력:\n" Name: GV_OK_CODE   Type: OK\n"\n" 사용자가 [조회] 버튼(Function Code = 'READ')을 클릭하면\n" 화면의 GV_OK_CODE 에 'READ' 가 기록되고 PAI가 시작됩니다.`
    },
    {
      id: 'to-abap',
      num: 5,
      phase: '데이터 전송',
      tone: 'amber',
      label: 'Screen → ABAP',
      title: '5. PAI 시작 직전 — 사용자가 입력한 값이 ABAP 변수로 자동 복사',
      summary: 'PAI 모듈이 실행되기 직전에 SAP Runtime이 Screen 0100의 필드 값과 OK_CODE를 이름이 같은 TOP Include 전역 변수(gs_sflight, gv_ok_code)로 자동 복사합니다. 이제 ABAP 코드에서 사용자가 친 값을 읽을 수 있습니다.',
      activeAbap: ['top'],
      activeScreen: ['layout', 'ok'],
      transport: 'to-abap',
      transportText: 'Screen Field ──▶ ABAP 전역 변수 자동 복사',
      abapMem: { carrid: "'AA'", connid: "'0017'", ok: "'READ'" },
      screenMem: { carrid: "'AA'", connid: "'0017'", ok: "'READ'" },
      codeTitle: 'Screen → ABAP 자동 전송 결과 (PAI 진입 직전 메모리)',
      code: `" 사용자가 화면에 입력한 값이 TOP Include 전역 변수로 들어옵니다:\n" gs_sflight-carrid = 'AA'\n" gs_sflight-connid = '0017'\n" gv_ok_code        = 'READ'`
    },
    {
      id: 'pai',
      num: 6,
      phase: 'PAI',
      tone: 'amber',
      label: 'PAI 실행 (I01 · F01)',
      title: '6. PAI (Process After Input) — 버튼 분기, DB 처리 후 다시 PBO로!',
      summary: 'Flow Logic의 PROCESS AFTER INPUT 블록이 I01 Include의 MODULE user_command_0100 INPUT.을 호출합니다. 먼저 gv_ok_code를 gv_save_ok에 옮기고 CLEAR gv_ok_code.로 비운 뒤, CASE로 분기해 F01 Include의 FORM(DB 조회·저장)을 실행합니다. LEAVE TO SCREEN 0이 아니면 처리 결과를 들고 다시 2번 PBO로 돌아가 화면을 갱신합니다.',
      activeAbap: ['i01', 'f01', 'top'],
      activeScreen: ['flow-pai'],
      transport: 'call-pai',
      transportText: 'Flow Logic → I01 MODULE INPUT → F01 FORM',
      abapMem: { carrid: "'AA'", connid: "'0017'", ok: "'' (CLEAR 완료)" },
      screenMem: { carrid: "'AA'", connid: "'0017'", ok: "'READ'" },
      codeTitle: 'Screen 0100 Flow Logic → MZBC410_F##I01 → MZBC410_F##F01',
      code: `" [I01 Include: MZBC410_F##I01]\nMODULE user_command_0100 INPUT.\n  gv_save_ok = gv_ok_code.\n  CLEAR gv_ok_code.\n  CASE gv_save_ok.\n    WHEN 'BACK' OR 'EXIT' OR 'CANC'.\n      LEAVE TO SCREEN 0.\n    WHEN 'READ'.\n      PERFORM get_flight_data.  " F01 Include에서 SELECT 실행\n  ENDCASE.\nENDMODULE.`
    }
  ];

  const ABAP_TILES = [
    { id: 'main', name: 'Main Program', code: 'SAPMZBC410_F##', role: '4개 Include 조립' },
    { id: 'top', name: 'TOP Include', code: 'MZBC410_F##TOP', role: '전역 변수 · OK_CODE' },
    { id: 'o01', name: 'O01 Include (PBO)', code: 'MZBC410_F##O01', role: 'MODULE ... OUTPUT' },
    { id: 'i01', name: 'I01 Include (PAI)', code: 'MZBC410_F##I01', role: 'MODULE ... INPUT' },
    { id: 'f01', name: 'F01 Include (FORM)', code: 'MZBC410_F##F01', role: 'Subroutine 로직' }
  ];

  const SCREEN_TILES = [
    { id: 'flow-pbo', name: 'Flow Logic · PBO', code: 'PROCESS BEFORE OUTPUT', role: 'O01 MODULE 호출' },
    { id: 'layout', name: 'Screen Layout', code: 'SE51 · Screen 0100', role: '입출력 필드 · 버튼' },
    { id: 'ok', name: 'Element List (OK)', code: 'Type OK · GV_OK_CODE', role: '클릭한 Function Code' },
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
                <code>gs_sflight-carrid = ${esc(step.abapMem.carrid)} · connid = ${esc(step.abapMem.connid)} · gv_ok_code = ${esc(step.abapMem.ok)}</code>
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
                <code>GS_SFLIGHT-CARRID = ${esc(step.screenMem.carrid)} · CONNID = ${esc(step.screenMem.connid)} · OK_CODE = ${esc(step.screenMem.ok)}</code>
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
