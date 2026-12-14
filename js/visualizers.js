/* Register the home entry without discarding widgets loaded before this file. */
(function () {
  window.WIKI_WIDGETS = window.WIKI_WIDGETS || {};
  window.WIKI_WIDGETS['knowledge-map-entry'] = function (slot) {
    const isHome = Boolean(slot?.closest?.('.doc-top-widget'));
    slot.innerHTML = `
      <div class="kmap-home-entry">
        <div class="kmap-home-entry-copy">
          <span class="kmap-home-entry-eyebrow">${isHome ? 'ABAP THINKING MAPS' : 'REPORT PROGRAM MAP'}</span>
          <strong class="kmap-home-entry-title">${isHome ? 'Report · Screen Program 사고 흐름 지도' : 'Report Program'}</strong>
          <span class="kmap-home-entry-desc">${isHome
            ? '지금 하려는 작업을 고르면 Report Program(검색조건 → 조회 → 계산 → ALV)과 Screen Program(TOP → Layout → GUI Status → PBO/PAI → 화면 이동)에서 알맞은 단계로 바로 안내해 드려요.'
            : '사용자에게 검색조건을 입력받는 단계부터 DB 조회·계산·ALV 출력까지, Report Program을 어떤 순서로 짜야 하는지 한눈에 따라가 보세요.'}</span>
        </div>
        <div class="kmap-home-entry-actions">
          <a href="#map" class="kmap-home-entry-btn">Report Program 지도 열기 →</a>
          ${isHome ? '<a href="#screen-map" class="kmap-home-entry-btn is-secondary">Screen Program 지도 열기 →</a>' : ''}
        </div>
      </div>
    `;
  };
  window.WIKI_WIDGETS['screen-map-entry'] = function (slot) {
    slot.innerHTML = `
      <div class="kmap-home-entry">
        <div class="kmap-home-entry-copy">
          <span class="kmap-home-entry-eyebrow">SCREEN PROGRAM MAP</span>
          <strong class="kmap-home-entry-title">Screen Program 행동별 사고 흐름 지도</strong>
          <span class="kmap-home-entry-desc">Module Pool 시작부터 TOP 선행 Activate · Layout(F6) · GUI Status/Title · PBO 동적 제어 · PAI 분기 · 팝업 호출 · 전체 Activate까지 하려는 작업별로 바로 찾아가세요.</span>
        </div>
        <a href="#screen-map" class="kmap-home-entry-btn">Screen Program 지도 열기 →</a>
      </div>
    `;
  };

  const INIT_STEPS = [
    {
      id: 'start',
      num: 1,
      tone: 'blue',
      badge: '시작',
      title: 'SAPMZ Screen Program 실행',
      sub: 'SE93 Dialog T-Code로 Module Pool Program(SAPMZSCREEN_F##) 시작'
    },
    {
      id: 'top',
      num: 2,
      tone: 'blue',
      badge: 'TOP',
      title: 'TOP Include로 변수가 먼저 깔림',
      sub: 'MZSCREEN_F##TOP의 전역 변수 · TABLES · OK_CODE 메모리 준비'
    },
    {
      id: 'initial',
      num: 3,
      tone: 'blue',
      badge: '진입',
      title: '설정된 Initial Screen으로 이동',
      sub: 'T-Code에 지정된 첫 Screen(예: Screen 0100)으로 진입'
    }
  ];

  const LOOP_STEPS = [
    {
      id: 'pbo',
      num: 4,
      tone: 'green',
      badge: 'PBO',
      title: 'Screen의 Flow Logic대로 PBO부터 실행',
      sub: 'PROCESS BEFORE OUTPUT 블록을 위에서 아래로 순차 실행',
      modules: [
        { order: '첫 번째 MODULE 실행', target: 'O01 Include에 있는 로직대로', file: 'MZSCREEN_F##O01' },
        { order: '두 번째 MODULE 실행', target: 'O01 Include에 있는 로직대로', file: 'MZSCREEN_F##O01' },
        { order: '···', target: '등록된 PBO MODULE 순서대로 계속 실행', file: '' }
      ]
    },
    {
      id: 'display',
      num: 5,
      tone: 'blue',
      badge: '화면 출력',
      title: '끝나면 사용자에게 창 띄움',
      sub: 'ABAP 변수 값이 Screen으로 전송되고 화면 대기 상태 진입'
    },
    {
      id: 'action',
      num: 6,
      tone: 'blue',
      badge: '유저 액션',
      title: '창에 유저가 액션',
      sub: 'Input 입력 및 버튼 누르기 (Function Code → OK_CODE)'
    },
    {
      id: 'pai',
      num: 7,
      tone: 'amber',
      badge: 'PAI',
      title: 'PAI 실행',
      sub: 'Screen 입력값과 OK_CODE가 ABAP 변수로 전달된 뒤 PROCESS AFTER INPUT 실행',
      modules: [
        { order: '첫 번째 MODULE 실행', target: 'I01 Include에 있는 로직대로', file: 'MZSCREEN_F##I01' },
        { order: '두 번째 MODULE 실행', target: 'I01 Include에 있는 로직대로', file: 'MZSCREEN_F##I01' },
        { order: '···', target: '등록된 PAI MODULE 순서대로 계속 실행', file: '' }
      ]
    },
    {
      id: 'next',
      num: 8,
      tone: 'purple',
      badge: '화면 이동',
      title: '끝나면 Screen Attributes에 설정된 Next Screen으로 이동',
      sub: 'Next Screen(또는 SET / LEAVE TO SCREEN)으로 이동 · 0이면 종료'
    }
  ];

  const ALL_STEPS = [...INIT_STEPS, ...LOOP_STEPS];
  const LOOP_START_INDEX = INIT_STEPS.length; // index 3 = Step 4 (PBO)

  window.WIKI_WIDGETS['screen-program-flow'] = function (slot) {
    const esc = window.CodeWikiLearning?.escape || (v => String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));
    let currentIndex = 0;

    function renderNode(step, idx) {
      const active = idx === currentIndex;
      const modulesHtml = step.modules
        ? `<ul class="spflow-sublist">${step.modules.map(mod => `
            <li class="spflow-subitem">
              <span class="spflow-suborder">${esc(mod.order)}</span>
              <span class="spflow-subarrow" aria-hidden="true">→</span>
              <span class="spflow-subtarget">${esc(mod.target)}</span>
              ${mod.file ? `<code class="spflow-subfile">${esc(mod.file)}</code>` : ''}
            </li>
          `).join('')}</ul>`
        : '';
      return `
        <button type="button" class="spflow-node tone-${esc(step.tone)}${active ? ' is-active' : ''}" data-spflow-idx="${idx}" aria-pressed="${active}">
          <div class="spflow-node-head">
            <span class="spflow-node-num">${step.num}</span>
            <span class="spflow-node-badge">${esc(step.badge)}</span>
            <strong class="spflow-node-title">${esc(step.title)}</strong>
          </div>
          <p class="spflow-node-sub">${esc(step.sub)}</p>
          ${modulesHtml}
        </button>
      `;
    }

    function render() {
      const step = ALL_STEPS[currentIndex] || ALL_STEPS[0];
      const isLast = currentIndex === ALL_STEPS.length - 1;

      slot.innerHTML = `
        <div class="spflow" data-step="${esc(step.id)}" data-tone="${esc(step.tone)}">
          <div class="spflow-head">
            <div class="spflow-head-copy">
              <span class="spflow-head-pill">실행 흐름 뼈대</span>
              <span class="spflow-head-hint">단계를 클릭하거나 <strong>다음</strong>을 눌러 순환을 따라가 보세요</span>
            </div>
            <div class="spflow-nav">
              <button type="button" class="spflow-nav-btn" data-spflow-move="-1" aria-label="이전 단계" ${currentIndex === 0 ? 'disabled' : ''}>‹ 이전</button>
              <button type="button" class="spflow-nav-btn is-primary" data-spflow-move="1" aria-label="다음 단계">${isLast ? 'Flow Logic부터 반복 ↻' : '다음 ›'}</button>
            </div>
          </div>

          <div class="spflow-spine">
            <div class="spflow-init-group" aria-label="프로그램 초기 시작 단계">
              ${INIT_STEPS.map((item, i) => `
                ${i > 0 ? '<div class="spflow-arrow" aria-hidden="true">↓</div>' : ''}
                ${renderNode(item, i)}
              `).join('')}
            </div>

            <div class="spflow-arrow is-loop-entry" aria-hidden="true">↓</div>

            <div class="spflow-loop-box" aria-label="Flow Logic 반복 구간">
              <div class="spflow-loop-rail" aria-hidden="true">
                <span class="spflow-loop-rail-arrow">↑</span>
                <span class="spflow-loop-rail-line"></span>
                <span class="spflow-loop-rail-label">반복</span>
              </div>
              <div class="spflow-loop-body">
                <div class="spflow-loop-head">
                  <span class="spflow-loop-badge">↻ Flow Logic · 반복</span>
                  <span class="spflow-loop-caption">Next Screen이 0이 될 때까지 계속 순환</span>
                </div>
                <div class="spflow-loop-steps">
                  ${LOOP_STEPS.map((item, i) => `
                    ${i > 0 ? '<div class="spflow-arrow" aria-hidden="true">↓</div>' : ''}
                    ${renderNode(item, LOOP_START_INDEX + i)}
                  `).join('')}
                </div>
                <button type="button" class="spflow-loop-return" data-spflow-idx="${LOOP_START_INDEX}">
                  <span>↻ 이동한 Screen의 <strong>Flow Logic (PBO)</strong>부터 다시 반복</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    slot.onclick = event => {
      const idxBtn = event.target?.closest?.('[data-spflow-idx]');
      if (idxBtn) {
        const idx = Number(idxBtn.dataset.spflowIdx);
        if (Number.isInteger(idx) && idx >= 0 && idx < ALL_STEPS.length) {
          currentIndex = idx;
          render();
        }
        return;
      }
      const moveBtn = event.target?.closest?.('[data-spflow-move]');
      if (moveBtn) {
        const delta = Number(moveBtn.dataset.spflowMove);
        if (delta > 0 && currentIndex === ALL_STEPS.length - 1) {
          currentIndex = LOOP_START_INDEX; // Loop back to Step 4 (Flow Logic -> PBO)!
        } else {
          currentIndex = Math.max(0, Math.min(ALL_STEPS.length - 1, currentIndex + delta));
        }
        render();
      }
    };

    render();
  };
})();
