/* One tree for choosing goals. The checklist owns all per-user data and progress. */
(() => {
  'use strict';
  const guide = window.CodeWikiExamGuidance;
  const lists = window.CodeWikiExamChecklist;
  const searches = window.CodeWikiPlannerSearchLog;
  const esc = window.CodeWikiLearning.escape;
  const byId = guide.byId;
  const goal = (id, label, note) => ({ id, label, note, topic: byId.get(id) });
  const ask = (id, label, note, question, children) => ({ id, label, note, question, children });
  const wikiSync = guide.wikiSync || { branches: [], meta: { syncedDocs: 0, coreCount: guide.topics.length, autoCount: 0, totalCount: guide.topics.length, courses: [], latestLesson: null } };
  const wikiRootBranch = (() => {
    const branches = wikiSync.branches || [];
    if (!branches.length) return null;
    const coursesText = (wikiSync.meta?.courses || []).map(c => c.code).join(' · ') || '위키 문서';
    const note = `${coursesText} (${wikiSync.meta?.autoCount || 0}개) · 코드위키 업데이트 시 자동 반영`;
    if (branches.length === 1) {
      return ask('wiki-sync', '위키 자동 연동', note, '코드위키에서 자동 연동된 어떤 작업을 진행할까요?', branches[0].children);
    }
    return ask('wiki-sync', '위키 자동 연동', note, '어느 과정의 자동 연동 레시피를 볼까요?', branches);
  })();
  const tree = ask('root', '처음', '', '어떤 프로그램을 만들까요?', [
    ask('report', 'Report Program', 'F8로 실행하고 필요하면 CALL SCREEN으로 Screen을 열어요.', '어떤 작업부터 할까요?', [
      goal('report-start', 'Program 만들기', '실습 Package에서 생성하고 첫 실행까지'),
      goal('screen-report', 'Report에서 Screen 생성', 'CALL SCREEN · PBO · PAI'),
      ask('input', '입력값 받기', '값 하나, 범위, 선택지, 기본값', '어떤 방식으로 입력받을까요?', [
        ask('value', '값 하나 입력받기', 'PARAMETERS', '입력값과 어떻게 비교할까요?', [
          goal('parameter', '정확히 일치하는 값 찾기', 'PARAMETERS · ='),
          goal('parameter-like', '입력한 글자가 포함된 값 찾기', 'PARAMETERS · LIKE · %')
        ]),
        ask('range', '범위나 여러 값 입력받기', 'SELECT-OPTIONS', '여러 조건을 추가할 수 있게 할까요?', [
          ask('many', '네, 여러 조건을 받을게요', '다중 선택 버튼 표시', '첫 화면에 끝값 입력칸도 표시할까요?', [
            goal('options', '네, 시작값과 끝값 모두 표시', '기본 SELECT-OPTIONS'),
            goal('no-intervals', '아니요, 첫 화면에는 한 칸만 표시', 'NO INTERVALS · 다중 선택 가능')
          ]),
          ask('one', '아니요, 조건 한 줄만 받을게요', 'NO-EXTENSION', '끝값 입력칸도 표시할까요?', [
            goal('no-extension', '네, 범위 한 줄 받기', 'NO-EXTENSION'),
            goal('single-option', '아니요, 한 칸만 표시', 'NO INTERVALS · NO-EXTENSION')
          ])
        ]),
        goal('radio', '여러 선택지 중 하나 고르기', 'Radio Button · CASE · Range'),
        goal('initial', '처음 열 때 날짜 채워두기', 'INITIALIZATION · LOW · HIGH'),
        goal('year', '연도로 날짜 검색하기', '연도를 시작일과 종료일로 변환'),
        goal('ranges', '코드에서 조건 목록 만들기', 'Range · SIGN · OPTION · LOW')
      ]),
      ask('validation', '입력값 검사하기', '빈 조건과 짧은 검색어', '어떤 입력을 막을까요?', [
        goal('required', '날짜 조건을 비우고 실행한 경우', 'READ TABLE · SY-SUBRC'),
        goal('length', '검색어가 너무 짧은 경우', 'STRLEN · MESSAGE')
      ]),
      ask('storage', '데이터 담을 공간 만들기', 'Structure와 Internal Table', '어떤 데이터를 담을까요?', [
        goal('structure', '여러 Program에서 쓸 출력 한 행', 'ABAP Dictionary · Structure'),
        goal('data', '계산에 필요한 원본 데이터', 'GT_DATA · GS_DATA'),
        goal('output', '화면에 표시할 최종 결과', 'GT_OUTPUT · GS_OUTPUT')
      ]),
      ask('read', 'DB에서 데이터 가져오기', '원본 조회와 Table 연결', '데이터가 어디에 있나요?', [
        goal('select', '한 Table에서 가져오기', 'SELECT · WHERE'),
        goal('join', '여러 Table을 연결해 가져오기', 'INNER JOIN · ON'),
        goal('view', '조회에 쓸 View 준비하기', '연결할 Table과 키 확인')
      ]),
      ask('process', '데이터 가공하기', '집계, 계산, 값 찾기, 조건 분기', '어떤 결과가 필요한가요?', [
        ask('total', '여러 행을 합산하고 싶어요', 'DB 집계 또는 ABAP에서 누적', '언제 합산할 수 있나요?', [
          goal('sum', 'DB에서 바로 집계할 수 있어요', 'GROUP BY · COUNT · SUM'),
          goal('collect', '가공한 후 같은 키끼리 합쳐요', 'COLLECT'),
          goal('aggregate', '분기별로 나눠서 누적해요', 'LOOP · WHERE · CASE · ADD')
        ]),
        goal('calculate', '각 행의 비율 계산하기', 'LOOP · MODIFY'),
        goal('api', '단위 변환하기', 'Function Module'),
        goal('condition', '합계에 따라 등급 정하기', 'IF · ELSEIF · MODIFY'),
        goal('lookup', '다른 목록에서 한 건 찾기', 'READ TABLE · WITH KEY'),
        goal('domain', '코드 옆 열에 설명 표시하기', 'Domain Fixed Value · GET_DOMAIN_VALUES')
      ]),
      goal('salv', '결과를 표로 출력하기', 'CL_SALV_TABLE · 열 너비 조정')
    ]),
    ask('dynpro', 'Screen Program', 'TOP, PBO, PAI에서 화면과 입력을 처리해요.', '화면에서 무엇을 하고 싶나요?', [
      goal('screen-start', 'Program과 첫 화면 만들기', 'Module Pool · Screen'),
      goal('screen-grid', 'Screen에 ALV Grid 표시하기', 'Custom Control · CL_GUI_ALV_GRID'),
      ask('screen-elements', '입력칸 · 결과 · 아이콘 배치하기', 'Get from Dictionary → TOP → Get from Program · Status Icon', '어떤 화면 요소를 배치할까요?', [
        goal('screen-fields', '입력칸과 조회 결과 배치하기', 'Get from Dictionary → TOP → Get from Program'),
        goal('screen-icon', 'Status Icon 동적으로 표시하기', 'ICON_CREATE · PBO · Status Icon')
      ]),
      ask('interaction', '선택에 따라 화면 바꾸기', 'Radio Button과 Checkbox', '어떤 동작이 필요한가요?', [
        goal('screen-radio', 'Radio Button으로 표시 데이터 바꾸기', '선택 즉시 PAI에서 다시 조회'),
        goal('screen-toggle', 'Checkbox로 입력칸 켜고 끄기', 'PBO · LOOP AT SCREEN')
      ]),
      ask('screen-validation', '입력한 코드 검사하기', '단일 FIELD · 묶음 CHAIN', '필드 하나만 검사할까요, 여러 필드를 묶어서 검사할까요?', [
        goal('screen-validate', '필드 하나만 검사하기', 'FIELD · MODULE · ON REQUEST'),
        goal('screen-chain', '여러 필드 묶음 검사하기', 'CHAIN · ENDCHAIN · ON CHAIN-REQUEST')
      ]),
      ask('navigation', '화면 이동과 팝업 처리하기', '화면 전환 · Modal 팝업 · 뒤로가기 · 확인 팝업', '어떤 이동이나 팝업이 필요한가요?', [
        goal('screen', '버튼으로 다른 화면 열기', 'OK_CODE · LEAVE TO SCREEN'),
        goal('screen-dialog', 'Modal Dialog Box 팝업 화면 열기', 'CALL SCREEN · STARTING AT / ENDING AT'),
        goal('screen-back', '필수 입력 없이 돌아가기', 'AT EXIT-COMMAND · Function Type E'),
        goal('screen-confirm', '취소·종료 전 확인 팝업 띄우기', 'POPUP_TO_CONFIRM · AT EXIT-COMMAND')
      ]),
      ask('tabs', '탭으로 화면 나누기', 'Tabstrip · Subscreen', '탭에서 무엇을 설정할까요?', [
        goal('screen-tabs', '탭과 공통 화면 만들기', 'Tabstrip · Subscreen'),
        ask('scrolling', '탭을 눌렀을 때 동작 정하기', 'Local Scrolling · PAI Scrolling', '탭을 누를 때마다 PAI를 실행할까요?', [
          goal('screen-tabs-local', '아니요, 화면만 바로 바꿔요', 'Local Scrolling'),
          goal('screen-tabs-pai', '네, 버튼을 누를 때 처리해요', 'PAI Scrolling')
        ]),
        goal('screen-tabs-default', '처음 보여줄 탭 지정하기', 'ACTIVETAB')
      ])
    ]),
    ...(wikiRootBranch ? [wikiRootBranch] : [])
  ]);
  const scopeLabels = { report: 'Report Program', screen: 'Screen Program' };
  // The Type to choose in SE80, shown next to the everyday name.
  const programTypes = { report: 'Executable Program', screen: 'Module Pool' };
  const programName = program => `${scopeLabels[program]} <small>(${programTypes[program]})</small>`;
  // The catalog and its breadcrumbs use the same topic set as live search.
  // Include the shared Dictionary tasks on the Screen side as well.
  function catalogFor(program) {
    const eligible = new Set(guide.topicsFor(program).map(topic => topic.id));
    function filter(node) {
      if (!node.children) return eligible.has(node.id) ? node : null;
      const children = node.children.map(filter).filter(Boolean);
      return children.length ? { ...node, children } : null;
    }
    const root = filter(tree);
    const paths = new Map();
    function index(node, ancestors) {
      const path = [...ancestors, node];
      paths.set(node.id, path);
      node.children?.forEach(child => index(child, path));
    }
    if (program === 'screen') {
      const common = root.children.find(n => n.id === 'report')?.children.flatMap(n => n.children) || [];
      root.children = root.children.filter(n => n.id !== 'report');
      if (common.length) root.children[0].children.push(ask('dictionary', 'ABAP Dictionary', 'Structure · View · Domain',
        '어떤 작업을 할까요?', common));
    } else if (program === 'report') {
      const dynpro = root.children.find(n => n.id === 'dynpro');
      root.children = root.children.filter(n => n !== dynpro);
      root.children[0].children.push({ ...dynpro, id: 'report-dynpro', label: 'Screen 기능 추가',
        note: 'ALV Grid · Layout · PBO · PAI · Tabstrip' });
    }
    if (program !== 'all') {
      const [branch, wiki] = root.children;
      const events = guide.topicsFor(program).filter(t => t.docId === 'bc405-05' && t.source === 'wiki-auto');
      if (events.length) branch.children.push(ask('grid-events', 'ALV에 클릭 동작 추가', 'List Button · Toolbar · 더블클릭 · Context Menu',
        '이미 표시된 ALV에서 어디를 누를까요?', events.map(t => goal(t.id, t.displayLabel))));
      if (wiki) {
        const count = guide.topicsFor(program).filter(t => t.source === 'wiki-auto').length;
        branch.children.push({ ...wiki, note: scopeLabels[program] + '에서 사용할 수 있는 할 일 ' + count + '개' });
      }
      index(branch, []);
    } else index(root, []);
    return { paths, count: eligible.size };
  }
  const catalogs = Object.fromEntries(['all', 'report', 'screen'].map(program => [program, catalogFor(program)]));

  // Put tasks shared by multiple goals in one place, even when added in reverse order.
  // Each stage answers WHERE (exact SAP GUI tool / Include / Event block) and WHEN (dependency timing).
  const stageMeta = [
    { title: 'Program 준비', where: 'SE80 · Program / 공통 객체', tcode: 'SE80 · SE38', when: '가장 먼저 — Main Program과 Include·CTS·Package 등 기본 뼈대를 먼저 생성', tone: 'prep' },
    { title: 'ABAP Dictionary', where: 'ABAP Dictionary', tcode: 'SE11 · SM30 · SE14', when: '선언부·Layout에서 참조하기 전에 객체를 Activate하세요.', tone: 'ddic' },
    { title: '선언부', where: 'SE38 · Report 상단 선언부', tcode: 'TABLES · TYPES · DATA', when: '이벤트 블록 작성 전 — Internal Table·Work Area·PARAMETERS·SELECT-OPTIONS 일괄 선언', tone: 'report' },
    { title: '초기값 설정', where: 'SE38 · INITIALIZATION 블록', tcode: 'INITIALIZATION', when: 'Selection Screen 표시 직전 — 기본 날짜(LOW/HIGH)·Domain 고정값을 최초 1회 세팅', tone: 'report' },
    { title: '입력 검사', where: 'SE38 · AT SELECTION-SCREEN 블록', tcode: 'AT SELECTION-SCREEN', when: '화면을 그리기 전에는 OUTPUT, F1·F4를 누르면 HELP-REQUEST·VALUE-REQUEST, 실행 전에는 입력 조건을 검사해요.', tone: 'check' },
    { title: '조회 준비', where: 'SE38 · START-OF-SELECTION (조회 전)', tcode: 'START-OF-SELECTION', when: 'SELECT 직전 — 연도→날짜 변환·Range 구성·Function Module 파라미터 준비', tone: 'report' },
    { title: '데이터 조회', where: 'SE38 · START-OF-SELECTION (SELECT)', tcode: 'SELECT · JOIN', when: '전처리 직후 — DB에서 필요한 최소 원본만 Internal Table로 조회', tone: 'query' },
    { title: '데이터 계산', where: 'SE38 · START-OF-SELECTION (LOOP)', tcode: 'LOOP · COLLECT · MODIFY', when: 'SELECT 완료 후 — 단위 변환 → 누적(COLLECT) → 2차 LOOP 비율·등급 순으로 가공', tone: 'calc' },
    { title: '결과 출력', where: 'SE38 / Screen · ALV 출력', tcode: 'CL_SALV_TABLE · ALV', when: '모든 계산 완료 후 마지막 — 완성된 GT_OUTPUT을 ALV로 표시', tone: 'output' },
    { title: 'TOP Include', where: '현재 Program의 TOP Include', tcode: 'TOP Include', when: 'SE51 Layout 열기 전 필수! — 화면 변수·CONTROLS·OK_CODE 선언 후 반드시 먼저 Activate', tone: 'top' },
    { title: 'Screen · Layout', where: 'SE51 · Screen Attributes · Element List · Layout(F6)', tcode: 'SE51 · F6', when: 'TOP Activate 직후 — Attributes/OK_CODE 입력 → Get from Dictionary → Get from Program 배치', tone: 'screen' },
    { title: 'GUI Status', where: 'O01 Include · SET PF-STATUS', tcode: 'SE41', when: 'STATUS_0100에 작성한 이름을 더블클릭해 GUI Status를 만들고 Activate하세요.', tone: 'gui' },
    { title: 'Flow Logic', where: 'Screen · Flow Logic', tcode: 'SE51 · Flow Logic', when: 'Layout을 준비하고 PBO와 PAI에 MODULE을 적은 뒤 이름을 더블클릭하세요.', tone: 'flow' },
    { title: 'O01 · PBO', where: '현재 Program의 O01 Include · OUTPUT', tcode: 'O01 Include', when: '화면을 사용자에게 띄우기 직전 실행 — SET PF-STATUS/TITLEBAR·ACTIVETAB·LOOP AT SCREEN 작성', tone: 'pbo' },
    { title: 'I01 · PAI', where: '현재 Program의 I01 Include · INPUT', tcode: 'I01 Include', when: '유저 액션 직후 실행 — save_ok = ok_code → CLEAR ok_code → CASE·SELECT·POPUP 처리', tone: 'pai' },
    { title: '실행 확인', where: 'SE80 전체 Activate · SE93 / F8 테스트', tcode: 'SE80 · SE93 · F8', when: '마지막 단계 — 최상위 Program 우클릭 전체 동시 Activate 후 실제 화면·경계값 검증', tone: 'run' },
    { title: '직접 추가', where: '사용자 추가 작업', tcode: 'Custom', when: '진행 중 함께 점검할 개인 체크 항목', tone: 'prep' }
  ];
  const pboFlow = new Set(['before', 'localBefore', 'paiBefore', 'editModule', 'iconFlow', 'tabInit']);
  const paiFlow = new Set(['after', 'localAfter', 'paiAfter', 'fieldCheck', 'chainFlow', 'exitLink', 'confirmExitFlow']);
  function taskLocation({ key, group = '', text = '' }, stage) {
    if (stage === 0) {
      if (/^Pattern/.test(text)) return 'SE38 · Pattern';
      if (/\bSE37\b/.test(group)) return 'SE37 · Function Builder';
      if (/\bSE09\b/.test(group)) return 'SE09 · CTS';
      if (/\bSE91\b/.test(group)) return 'SE91 · Message Class';
      if (/\bSE93\b/.test(group)) return 'SE93 · T-Code';
      if (/\bSE24\b/.test(group)) return 'SE24 · Class Builder';
      if (/ABAP Editor|\bSE38\b/.test(group) || /^Text Symbols/.test(text)) return 'SE38 · ABAP Editor';
      return 'SE80 · Repository Browser';
    }
    if (stage === 1) {
      if (/Parameter Transaction/.test(group)) return 'SE93 · Parameter Transaction';
      if (/^SM30/.test(text)) return 'SM30 · View';
      if (/SE14/.test(group) && !text.startsWith('SE11')) return 'SE14 · Database Utility';
      return 'SE11 · ABAP Dictionary';
    }
    if (stage === 4 && /VALUE-REQUEST/.test(group)) return 'SE38 · ON VALUE-REQUEST';
    if (stage === 4 && /OUTPUT/.test(group)) return 'SE38 · AT SELECTION-SCREEN OUTPUT';
    if (stage === 6) {
      if (/WHERE|BETWEEN/.test(text)) return 'SE38 · SELECT · WHERE';
      if (/JOIN/.test(group)) return 'SE38 · SELECT · JOIN';
      if (/키별 집계/.test(group)) return 'SE38 · SELECT · GROUP BY';
    }
    if (stage === 7) {
      if (/^COLLECT/.test(text)) return 'SE38 · LOOP · COLLECT';
      if (/^MODIFY/.test(text)) return 'SE38 · LOOP · MODIFY';
      if (/거리 변환/.test(group)) return 'SE38 · LOOP · CALL FUNCTION';
    }
    if (stage === 10) {
      if (key === 'transaction') return 'Program → Create → Transaction';
      if (key === 'ok' || /^Element List/.test(text)) return 'SE51 · Element List (OK)';
      if (['create0100', 'screen', 'subScreens', 'modalCreate', 'destination'].includes(key) || /^(Attributes|Subscreen 생성)/.test(text)) return 'SE51 · Attributes';
      return 'SE51 · Layout (F6)';
    }
    if (stage === 12) {
      if (pboFlow.has(key)) return 'SE51 · Flow Logic · PBO';
      if (paiFlow.has(key)) return 'SE51 · Flow Logic · PAI';
    }
    if (stage === 13 && key === 'titlebar') return 'O01 · STATUS_0100 · SET TITLEBAR';
    if (stage === 13 && ['exitType', 'cancelTypeE'].includes(key)) return 'O01 · SET PF-STATUS → Function Keys';
    if (stage === 15) {
      if (key === 'active' || /^SE80/.test(text)) return 'SE80 · Activate';
      if (key === 'reportCheck') return 'SE38 · Syntax Check · Activate';
      if (/^최상위 Program/.test(text)) return 'SE80 · Activate';
      if (/연결 결과/.test(group) && /^실제 조회/.test(text)) return 'SE11 · View · F8';
      if (key === text || key.startsWith('report') || ['checkSingle','checkMany'].includes(key) ||
          /^(Exclude Ranges|다른 탭을)/.test(text)) return 'SE38 · F8';
      return 'SAP GUI · T-Code 실행';
    }
    return ({
      2: 'SE38 · 선언부', 3: 'SE38 · INITIALIZATION', 4: 'SE38 · AT SELECTION-SCREEN',
      5: 'SE38 · START-OF-SELECTION', 6: 'SE38 · SELECT', 7: 'SE38 · LOOP',
      8: 'SE38 · CL_SALV_TABLE', 9: 'SE80 · TOP Include', 11: 'SE41 · Menu Painter',
      12: 'SE51 · Flow Logic', 13: 'SE80 · O01 Include', 14: 'SE80 · I01 Include'
    })[stage] || stageMeta[stage]?.where;
  }

  const timing = {
    pool: 'Package를 정한 뒤 가장 먼저', o01: 'PBO에서 MODULE을 연결하기 전', i01: 'PAI에서 MODULE을 연결하기 전',
    command: 'Element List에 OK_CODE를 연결하기 전', saveOk: '입력 명령을 보관할 변수를 준비할 때',
    activate: 'TOP 선언을 마치고 F6로 변수를 불러오기 전', create0100: 'Main Program을 만든 뒤',
    screen: 'Screen 0100을 만든 직후', ok: 'TOP의 OK_CODE를 Activate한 뒤', transaction: '시작 Screen 번호를 정한 뒤',
    dictFirst: 'Get from Program으로 변수를 추가하기 전', fields: 'TOP Include를 Activate한 뒤',
    names: 'F6로 두 변수를 불러온 뒤', group: 'Radio Button을 모두 배치한 뒤', function: '같은 그룹으로 묶은 뒤',
    tabLayout: 'Subscreen과 탭 이름을 정한 뒤', localCode: '탭을 직접 전환하도록 설정할 때',
    paiCodes: 'PAI에서 전환할 탭을 공용 영역에 연결할 때', status: 'STATUS_0100을 O01에 만든 뒤',
    exitType: 'S0100을 더블클릭해 연 뒤', cancelTypeE: 'S0100을 더블클릭해 연 뒤',
    modalCreate: 'CALL SCREEN을 작성한 뒤', destination: 'LEAVE TO SCREEN을 작성한 뒤',
    before: '화면 표시 전에 실행할 MODULE을 연결할 때', after: '입력값 검사와 Subscreen 처리를 마친 뒤',
    fieldCheck: 'USER_COMMAND를 처리하기 전', chainFlow: '여러 입력값을 묶어서 검사할 때',
    exitLink: '필수 입력값을 검사하기 전', confirmExitFlow: '필수 입력값을 검사하기 전',
    paiAfter: 'USER_COMMAND에서 탭을 바꾸기 전', modules: 'Flow Logic에 MODULE을 적은 뒤',
    initial: '첫 PBO에서만', preserve: 'PAI 이후 다음 PBO에서', keep: 'USER_COMMAND에 들어오자마자',
    clear: 'SAVE_OK에 명령을 보관한 직후', air: 'OK_CODE를 비운 뒤', previous: '새로 조회하기 직전',
    branch: 'AIR 명령을 확인한 뒤', aa: 'AA를 선택했을 때', lh: 'LH를 선택했을 때',
    active: '관련 객체를 모두 저장한 뒤', reportName: 'Report에 첫 선언을 작성하기 전',
    reportCheck: '코드를 저장한 뒤', reportRun: 'Activate한 뒤'
  };
  function taskTiming({ key, group = '', text = '' }, stage) {
    if (stage === 16) return '작업 중 직접 확인할 때';
    if (timing[key]) return timing[key];
    if (stage === 0 && /SE37/.test(group)) return '호출에 쓸 변수를 선언하기 전';
    if (stage === 2 && /TYPE TABLE OF/.test(text)) return '한 행의 타입을 정하고 Activate한 뒤';
    if (stage === 2 && /LIKE LINE OF/.test(text)) return 'Internal Table의 타입을 정한 뒤';
    if (stage === 2 && /FOR 뒤/.test(text)) return 'SELECT-OPTIONS를 선언하기 전';
    if (stage === 3 && /^APPEND/.test(text)) return '초기 조건 한 행을 모두 채운 뒤';
    if (stage === 4 && /SY-SUBRC/.test(text)) return 'READ TABLE 직후';
    if (stage === 4 && /OUTPUT/.test(group)) return 'Selection Screen을 다시 그릴 때마다';
    if (stage === 4 && /VALUE-REQUEST/.test(group)) return '입력칸에서 F4를 누를 때';
    if (stage === 6 && /WHERE|BETWEEN/.test(text)) return '조회할 원본과 검색조건을 정한 뒤';
    if (stage === 6 && /^참조할 목록/.test(text)) return '원본을 한 행씩 처리하기 전';
    if (stage === 7 && /^MODIFY/.test(text)) return '현재 행의 계산을 마친 직후';
    if (stage === 7 && /출력 행을 추가/.test(text)) return '현재 고객의 마지막 예약을 더한 뒤';
    if (stage === 7 && /SY-SUBRC/.test(text)) return '조회나 호출이 끝난 직후';
    if (stage === 7 && /등급|집계 후/.test(group)) return '모든 합계를 구한 뒤';
    if (stage === 7 && /거리 변환/.test(group)) return '각 행의 거리를 합산하기 전';
    if (stage === 7 && /^COLLECT/.test(text)) return '한 행에 넣을 값을 모두 채운 뒤';
    if (stage === 8 && /^GET_COLUMNS/.test(text)) return 'FACTORY에서 참조를 받은 뒤';
    if (stage === 8 && /^DISPLAY/.test(text)) return '열 너비 설정을 마친 뒤';
    if (stage === 13 && (key === 'titlebar' || text.startsWith('더블클릭으로 GUI'))) return 'O01에서 이름을 지정한 뒤';
    return [
      'Program을 준비할 때', '코드에서 타입을 참조하기 전', '첫 이벤트 블록을 작성하기 전',
      'Selection Screen을 처음 표시하기 전', '입력 후 실행을 요청할 때', '검색조건 검사 후 SELECT 직전',
      '계산에 쓸 원본을 읽을 때', '조회한 각 행을 처리할 때', '출력용 테이블을 완성한 뒤',
      'Layout에서 참조하기 전', 'Screen의 입력칸과 버튼을 정할 때', '버튼에 명령을 연결할 때',
      'Screen과 MODULE을 연결할 때', '화면을 보여주기 직전', '사용자가 명령을 실행한 뒤',
      'Activate 후 결과를 확인할 때'
    ][stage];
  }

  function stageOf(id, task) {
    const { key, group = '', text = '' } = task;
    if (key === 'direct' || key.startsWith('extra-')) return 16;
    if (key === 'callScreen') return 8;
    if (['reportCheck', 'reportRun', 'checkSingle', 'checkMany'].includes(key) || /^실행/.test(group)) return 15;
    // A practice imported from the wiki can span several tools/events.
    const metaStage = byId.get(id)?.wikiStage;
    if (Number.isInteger(metaStage)) {
      if (/^SE37/.test(group)) {
        if (/^선언부/.test(text)) return 2;
        return /^호출 직후/.test(text) ? metaStage : 0;
      }
      if (metaStage >= 2 && metaStage <= 4) {
        if (/^Text Symbols/.test(text)) return 0;
        if (/^INITIALIZATION/.test(text)) return 3;
        if (/^(Exclude Ranges|다른 탭을|구분선 위치 확인|한 줄 배치 확인)/.test(text)) return 15;
        if (/^(Multiple Selection|제어할 입력칸|Checkbox)/.test(text)) return 2;
      }
      if (metaStage === 10 || metaStage === 11) {
        if (/^SE80|^최상위 Program/.test(text)) return 15;
        if (/^(화면에 쓸 이름을 )?TOP Include/.test(text)) return 9;
        if (/^(Screen Flow Logic|Flow Logic|Main Screen Flow Logic)/.test(text)) return 12;
        if (/^(더블클릭으로 (O01|GUI)|SET PF-STATUS|O01)/.test(text)) return 13;
        if (/^I01/.test(text)) return 14;
      }
      return metaStage;
    }
    if (/^(SE80|ABAP Editor|SE37)/.test(group)) return 0;
    if (id.startsWith('screen')) {
      if (/^TOP/.test(group)) return 9;
      if (['before','after','modules'].includes(key)) return 12;
      if (['keep','clear','previous','exitCode','modalCreate','destination'].includes(key)) return 14;
      if (['exitType','cancelTypeE'].includes(key)) return 13;
      if (/^GUI/.test(group) && key !== 'status') return 11;
      if (/^Flow/.test(group)) return 12;
      if (/^O01/.test(group) || key === 'status') return 13;
      if (/^(I01|PAI)/.test(group)) return 14;
      return 10;
    }
    if (/^SE11/.test(group)) return 1;
    if (/^(선언부|Selection Screen)/.test(group)) return 2;
    if (/^INITIALIZATION/.test(group)) return 3;
    if (/^AT SELECTION-SCREEN/.test(group)) return 4;
    if (/^조회 전/.test(group)) return 5;
    if (/^(SELECT|조회 ·)/.test(group)) return 6;
    return id === 'salv' ? 8 : 7;
  }
  // Sort prerequisites before consumers even when goals were added in reverse.
  const priority = new Map([
    ['dynproTop', 1], ['callScreen', 100],
    ['reportPackage', -40], ['reportType', -30], ['reportSave', -20], ['reportName', -10],
    ['pool', -100], ['o01', -80], ['i01', -70], ['formInclude', -60],
    ['command', -20], ['saveOk', -10], ['activate', 100], ['subScreens', -15], ['tabLayout', -10],
    ['create0100', -60], ['screen', -50], ['ok', -40], ['dictFirst', -30], ['fields', -20], ['transaction', 100],
    ['chosenTab', 10], ['before', -60], ['paiBefore', -55], ['tabInit', -52], ['localBefore', -50], ['editModule', -50],
    ['initialTab', -20], ['activeDyn', -10], ['firstSubscreen', 10],
    ['iconFlow', -49], ['exitLink', -40], ['confirmExitFlow', -40], ['localAfter', -30], ['paiAfter', -30], ['after', 50], ['modules', 100],
    ['status', -50], ['exitCode', -50], ['keep', -20], ['clear', -10], ['active', -50], ['launch', -40],
    ['destination', 10], ['modalCreate', 10], ['closeModal', 20],
    ['reportCheck', -50], ['reportRun', -40]
  ]);
  function taskOrder(t) {
    if (t.id === 'report:declarations') return -5;
    if (t.id === 'report:query') return -1;
    if (priority.has(t.key)) return priority.get(t.key);
    if (t.stage === 0 && /SE09.*Change Request/.test(t.group)) return -120;
    if (t.stage === 0 && /SE80.*Package/.test(t.group)) return -110;
    if (t.stage === 1 && /SE11에서 Domain/.test(t.group)) return -20;
    if (t.stage === 1 && /SE11에서 Data Element/.test(t.group)) return -10;
    if (t.stage === 0 && /SE37/.test(t.group)) return 10;
    if (t.stage === 2) return ({ data:-3, output:-2, structure:-1, options:-1, salv:2 })[t.goal.topic] || 0;
    if (t.stage === 6 && t.goal.topic === 'options') return -1;
    if (t.stage === 6 && /WHERE|BETWEEN/.test(t.text)) return 1;
    if (t.stage === 7) return ({ api:-2, calculate:-1, condition:2 })[t.goal.topic] || 0;
    return 0;
  }

  // Stages still describe the individual instructions. The final checklist
  // follows the blocks the learner actually edits, with one heading per block.
  const blocks = {
    init:       { rank: 3, title: 'INITIALIZATION', caption: 'Selection Screen 최초 표시 전', tone: 'report' },
    output:     { rank: 3.1, title: 'AT SELECTION-SCREEN OUTPUT', caption: 'Selection Screen 표시 전', tone: 'report' },
    help:       { rank: 3.2, title: 'AT SELECTION-SCREEN ON HELP-REQUEST', caption: 'F1 도움말', tone: 'report' },
    value:      { rank: 3.3, title: 'AT SELECTION-SCREEN ON VALUE-REQUEST', caption: 'F4 Input Help', tone: 'report' },
    validation: { rank: 4, title: 'AT SELECTION-SCREEN', caption: '입력값 검사', tone: 'check' },
    start:      { rank: 5, title: 'START-OF-SELECTION', caption: '실행 본문', tone: 'report' },
    dictionary: { rank: 8.5, title: 'Screen · Dictionary 필드 배치', tone: 'screen' },
    load:       { rank: 9.5, title: 'LOAD-OF-PROGRAM', caption: 'Program을 불러올 때', tone: 'top' },
    flow:       { rank: 12, title: 'Flow Logic · PBO / PAI 공통', tone: 'flow' },
    pbo:        { rank: 13, title: 'PROCESS BEFORE OUTPUT', caption: 'PBO · 화면 표시 전', tone: 'pbo' },
    pai:        { rank: 14, title: 'PROCESS AFTER INPUT', caption: 'PAI · 사용자 입력 후', tone: 'pai' },
    pov:        { rank: 14.4, title: 'PROCESS ON VALUE-REQUEST', caption: 'POV · Screen F4 Help', tone: 'pai' },
    reading:    { rank: 14.5, title: '관련 문서 확인', tone: 'prep' },
    gridCheck:  { rank: 14.51, title: '기존 ALV Grid 확인', caption: '기능을 추가하기 전', tone: 'prep' },
    gridRows:   { rank: 14.52, title: '행마다 Button 넣기', caption: 'TOP → F01 · GET_DATA', tone: 'top' },
    gridDisplay:{ rank: 14.53, title: 'Button 열 표시', caption: 'F01 → O01 · 최초 표시', tone: 'pbo' },
    gridPopup:  { rank: 14.54, title: '상세 Screen 준비', caption: 'Screen Painter', tone: 'screen' },
    gridClick:  { rank: 14.55, title: '클릭한 행과 열 처리', caption: 'C01 · Event Handler', tone: 'flow' },
    gridToolbar:{ rank: 14.56, title: 'Toolbar 모양과 동작', caption: 'C01 · Event Handler', tone: 'flow' },
    gridContext:{ rank: 14.565, title: '마우스 오른쪽 버튼으로 메뉴 열기', caption: 'C01 · O01 · SE41', tone: 'flow' },
    gridBind:   { rank: 14.57, title: 'Grid에 Event 연결', caption: 'O01 · INIT_ALV', tone: 'pbo' },
    gridVerify: { rank: 14.58, title: '클릭 결과 확인', caption: 'F8 · 실행 후', tone: 'check' }
  };

  function taskPart(topic, task, stage, dictionaryFirst) {
    if (stage === 16 || stage === 15) return String(stage);
    if (dictionaryFirst && ['create0100', 'screen', 'dictFirst', 'chainDict'].includes(task.key)) return 'dictionary';
    // Reading suggestions without a specific code location are not instructions
    // to paste the linked example into an executable event.
    if (topic?.id.startsWith('ref-')) {
      const title = topic.label;
      if (/^SELECT-OPTIONS (입력 )?검사/.test(title)) return 'validation';
      if (/\bPBO\b/.test(title) && /\bPAI\b/.test(title)) return 'flow';
      if (/\b(PBO|SET PF-STATUS|ICON_CREATE)\b/.test(title)) return 'pbo';
      if (/\b(PAI|AT EXIT-COMMAND)\b/.test(title)) return 'pai';
      if (![1, 2, 6].includes(topic.wikiStage)) return 'reading';
    }
    if (stage === 3) return 'init';
    if (stage === 4) {
      if (/VALUE-REQUEST/.test(task.group)) return 'value';
      if (/HELP-REQUEST/.test(task.group)) return 'help';
      if (/OUTPUT/.test(task.group)) return 'output';
      return 'validation';
    }
    if (stage >= 5 && stage <= 8) return 'start';
    if (topic?.id === 'action-get-parameter-id') return 'load';
    if (topic?.course === 'BC410') {
      // Keep the prerequisites that alternate between Layout and TOP in their
      // original order. A single instruction covering both events appears once.
      if (stage === 9 && topic.wikiPlacement?.[task.key]) return '9';
      if (stage === 9 || stage === 10) return '10';
      if (stage === 12 || stage === 13) {
        const where = guide.taskHint(topic, task, stage).where || '';
        if (/O01.*I01/.test(where)) return 'flow';
        if (/PAI/.test(where)) return 'pai';
        if (/PBO/.test(where)) return 'pbo';
        if (stage === 12) return 'flow';
      }
    }
    if (stage === 12) {
      if (pboFlow.has(task.key)) return 'pbo';
      // Check both MODULE links after the second connection has been made.
      if (paiFlow.has(task.key) || task.key === 'modules' || topic?.id === 'action-on-input') return 'pai';
      return 'flow';
    }
    if (stage === 13 || stage === 11) return 'pbo';
    if (stage === 14) return 'pai';
    return String(stage);
  }
  // Some steps are shared forever (e.g. the same Include). Others must be
  // repeated when the contents change. Combine the latter for this plan only.
  function mergedID(goal, task, report) {
    const workflows = window.CodeWikiExamWorkflows;
    const { topic } = goal;
    const { key } = task;
    if (key === 'direct') return 'manual:' + task.text;
    if (key.startsWith('extra-')) return 'manual-step:' + key;
    if (topic.startsWith('screen')) {
      if (['activate', 'fields', 'active'].includes(key)) return 'screen-work:' + key;
      if ((key === 'dictFirst' || key === 'chainDict') && report.ids.has('screen-fields')) return 'screen-work:dictionary';
    }
    return workflows.reportTaskID?.(topic, key, report) || lists.taskID(topic, key);
  }

  const topicOrder = new Map([...new Set(['report-start', 'screen-start', 'screen-report', 'screen-fields', ...byId.keys()])]
    .map((id, i) => [id, i]));
  function orderedTasks(items, program) {
    const unique = new Map();
    const ids = new Set(items.map(item => item.topic));
    if ((program === 'report' || ids.has('report-start')) &&
        items.some(item => guide.topicFor(item.topic, 'report')?.dynproSetup)) ids.add('screen-report');
    const report = window.CodeWikiExamWorkflows.reportPlan(ids);
    report.program = program || (ids.has('screen-start') ? 'screen' : 'report');
    report.defaultScreen = items.some(item => item.setup && item.topic === 'screen-report');
    report.alvSetup = report.defaultScreen && items.some(item => item.setup && item.alvSetup);
    const template = report.alvSetup && window.CodeWikiReportAlv;
    const dictionaryFirst = !template && ids.has('screen-fields');
    if (ids.has('screen-tabs-local') && ids.has('screen-tabs-pai')) {
      report.warnings.push('같은 탭에는 Local Scrolling과 PAI Scrolling 중 하나만 사용할 수 있어요. 체크리스트를 닫고 담은 할 일에서 한 가지만 남겨 주세요.');
    }
    // Resolve shared instructions in a stable order, independent of the order
    // in which goals were added. Personal notes retain their insertion order.
    const sorted = [...items].sort((a, b) => (topicOrder.get(a.topic) ?? topicOrder.size) - (topicOrder.get(b.topic) ?? topicOrder.size));
    for (const goal of sorted) for (const task of goal.tasks) {
      const source = guide.topicFor(goal.topic, report.program);
      const topic = guide.checkTopic(source, task.key);
      const id = mergedID(topic === source ? goal : { topic: topic.id }, task, report);
      let row = unique.get(id);
      if (!row) {
        const placement = topic?.wikiPlacement?.[task.key];
        let st = placement?.stage ?? stageOf(topic?.id || goal.topic, task);
        if (ids.has('screen-report') && (topic?.id.startsWith('screen') || topic?.course === 'BC410' && placement)) {
          if (st === 9) st = 2;
          if (['o01','i01'].includes(task.key)) st = 10;
        }
        if (report.program === 'screen' && (topic?.scope === 'both' || topic?.id === 'structure')) {
          if (st === 2) st = 9;
          else if (st === 6 || st === 7) st = 14;
        }
        const step = template && goal.setup ? template.steps.get(task.key) : null;
        const part = step?.part ?? placement?.part ?? taskPart(topic, task, st, dictionaryFirst);
        const block = template && template.parts[part];
        if (step) st = block.stage;
        const rank = block?.rank ?? blocks[part]?.rank ?? Number(part);
        const hint = step || (placement?.part && guide.taskHint(topic, task, st, report));
        row = { ...task, id, stage: st, part, rank, report, block, step, placement, where: hint?.where || taskLocation(task, st),
          when: hint?.instruction || taskTiming(task, st), goal, owners: [], sources: [], members: [], done: true };
        unique.set(id, row);
      }
      row.done = row.done && !!task.done;
      row.members.push({ index: goal.index, key: task.key });
      if (!row.sources.includes(goal)) row.sources.push(goal);
      if (!row.owners.includes(goal.topic)) row.owners.push(goal.topic);
    }
    // Calculate dependency pointers only after rows are in visible checklist order.
    function withinBlock(row) {
      if (row.block) {
        // Follow the walkthrough order, keeping TOP activation after declarations.
        if (row.key === 'activate') return 10000;
        if (row.step) return row.step.order;
        return row.stage * 100 + taskOrder(row) + 20;
      }
      return (['start','pbo','pai'].includes(row.part) ? row.stage * 1000 : 0) + taskOrder(row);
    }
    const rows = Array.from(unique.values()).sort((a,b) => a.rank - b.rank || withinBlock(a) - withinBlock(b));
    const firstPending = new Map();
    rows.forEach((row, index) => {
      row.index = index;
      row.uses = row.sources.length;
      if (row.stage === 16) return;
      const dependsOn = row.owners.slice();
      // The ALV walkthrough alternates between two saved goals in one sequence.
      if (template && row.step) dependsOn.push('report-start', 'screen-report');
      if (report.defaultScreen && (row.key === 'reportCheck' || row.key === 'reportRun')) dependsOn.push('screen-report');
      if (report.ids.has('screen-report') && row.owners.some(id => guide.topicFor(id, 'report')?.dynproSetup || id === 'screen-report')) {
        dependsOn.push('report-start');
        if (!template && row.key === 'callScreen' && report.producer) dependsOn.push(report.producer);
      }
      if (row.owners.includes('screen-grid') && report.program === 'screen') dependsOn.push('screen-start');
      if (row.part === 'gridCheck') dependsOn.push('screen-grid');
      if (row.owners.includes('salv') && row.stage >= 2 && report.producer) dependsOn.push(report.producer);
      if (row.owners.includes('select') && row.stage >= 2 && report.dates) dependsOn.push('options');
      for (const owner of dependsOn) {
        const earlier = firstPending.get(owner);
        if (earlier !== undefined && (row.before === undefined || earlier < row.before)) row.before = earlier;
      }
      if (!row.done || row.before !== undefined) {
        for (const owner of row.owners) firstPending.set(owner, row.before ?? index);
      }
    });
    return rows;
  }
  const pageEl = document.getElementById?.('plannerPage') || null;
  const triggerEl = document.getElementById?.('openPlannerBtn') || null;
  const brandHomeEl = document.getElementById?.('brandHomeLink') || null;
  const layoutEl = pageEl && document.getElementById('appLayout');
  const wikiSidebar = layoutEl?.querySelector?.('.docked-sidebar');
  const userChip = document.getElementById?.('cpUserChip');
  const shellEl = document.getElementById?.('appShell') || null;
  let wikiTab = null, plannerScroll = 0, mapScope = null;
  let savedResults = null;
  const incomingScope = pageEl && /^#planner\/(report|screen)$/.exec(window.location?.hash);
  if (incomingScope) {
    mapScope = incomingScope[1];
    window.history.replaceState(null, '', '#planner');
  }
  let allowedUser = false, chipOwner = null;
  let pageMounted = false;
  let standaloneHost = null;
  let current = 'root', query = '', catalogOpen = false;
  let road, preparation, pendingAction, directInput = false;
  let activeList, updating = false;
  const checklistStep = { openPart: null, openTask: null };
  let programPickerMode = null, pendingWiki = null, pickerRequested = false;
  let resumePending = true, restoringScreen = false;
  const programHint = () => mapScope || (['#report', '#screen'].includes(window.location?.hash) ? window.location.hash.slice(1) : 'all');
  const switchingScope = program => !!program && programHint() !== 'all' && programHint() !== program;
  let matches = [], concepts = [], related = [], scope = 'all';
  const quickGuide = window.CodeWikiPlannerQuickGuide;
  let quick = null;
  // Keep the search index intact for logging and repeated additions. Only
  // the active card needs its instructions, source text and highlighted code.
  let cards = [], taskCount = 0;
  const pageSize = 6;
  const initialResults = () => ({ open: 0, compare: false, tasks: 3, documents: 3, related: 3 });
  let resultsView = initialResults();
  const destination = link => [link.docId, link.tab, link.mode, link.term].join('|');
  function featuredTopic() {
    if (!quick) return null;
    return matches.find(t => t.id === quick.id) || matches.find(t =>
      (quick.id === 'process-init' && t.id === 'screen-grid') ||
      (quick.id === 'process-fieldcatalog' && t.exactTerms?.includes('Field Catalog')) ||
      (quick.id === 'carrier-f4' && t.exactTerms?.includes('F4')) ||
      (['customer-range', 'screen-customer-range', 'screen-options'].includes(quick.id) && t.id === 'ranges') ||
      (quick.id === 'single-report' && t.id === 'parameter') ||
      (quick.id === 'process-context-menu' && t.exactTerms?.includes('CONTEXT_MENU_REQUEST')) ||
      (['flight-entries', 'screen-flight-entries'].includes(quick.id) && t.exactTerms?.includes('FOR ALL ENTRIES')) ||
      (quick.id === 'process-list-button' && t.docId === 'bc405-05' && t.label.includes('List에 Button'))
    );
  }
  function prepareCards(refresh) {
    const previous = refresh && cards[resultsView.open];
    const featured = featuredTopic();
    cards = quick ? [{ key: 'guide:' + quick.id, topic: featured, guide: quick }] : [];
    const covered = new Set();
    for (const topic of matches) {
      if (topic !== featured) cards.push({ key: topic.id, topic });
      if (topic.id.startsWith('ref-')) covered.add(destination(topic.links[0]));
    }
    taskCount = cards.length;
    for (const reading of concepts) {
      const key = destination(reading.link);
      if (!covered.has(key)) cards.push({ key: 'doc:' + key, reading });
    }
    const restored = previous ? cards.findIndex(card => card.key === previous.key) : -1;
    if (restored < 0) resultsView = initialResults();
    else {
      resultsView.open = restored;
      if (restored < taskCount) resultsView.tasks = Math.max(resultsView.tasks, restored + 1);
      else resultsView.documents = Math.max(resultsView.documents, restored - taskCount + 1);
    }
  }
  function changeQuery(value, nextScope = scope, refresh = false) {
    if (!refresh && query === value && nextScope === scope) return;
    query = value;
    scope = nextScope;
    const term = query.trim();
    const destinations = new Set();
    const results = term ? guide.suggest(term, scope) : {tasks: [], reading: [], related: []};
    related = results.related;
    const map = term ? window.CodeWikiPlannerConcepts?.search(term, scope) || [] : [];
    concepts = [...map, ...results.reading].filter(({link}) => {
      const route = destination(link);
      if (destinations.has(route) || !guide.documentLink(link)) return false;
      destinations.add(route);
      return true;
    });
    matches = results.tasks;
    quick = term && scope !== 'all' ? quickGuide?.lookup(term, scope) : null;
    if (['screen-options', 'screen-customer-range', 'customer-range'].includes(quick?.id)) {
      // "Range" also matches DDIC Value Range, which is unrelated to these inputs.
      matches = matches.filter(t => t.id === 'ranges');
      related = [];
      const link = byId.get('ranges')?.links[0];
      concepts = link && guide.documentLink(link) ? [{ id: 'range-condition', scope, step: 'WHERE', label: link.term, link }] : [];
    }
    prepareCards(refresh);
    if (!refresh) searches?.reset();
  }
  function recordSearch(added) {
    const hits = [...matches, ...concepts];
    if (!hits.length && quick) hits.push(quick);
    searches?.record(query, hits, added);
  }
  function resetPlanner() {
    road?.reset();
    preparation?.reset();
    directInput = false;
    current = 'root';
    changeQuery('', 'all');
    programPickerMode = null;
    pendingWiki = null;
    activeList = undefined;
    catalogOpen = false;
    savedResults = null;
  }
  // The results are redrawn after adding a task or returning from a document.
  // Keep long lists at the same item, but only for the same query and program.
  function resultPosition(slot) {
    if (!slot.querySelectorAll || (!query && !road?.selected())) return null;
    return { query, scope, key: cards[resultsView.open]?.key,
      rest: slot.querySelector?.('.cp-quick-rest')?.open,
      offsets: Array.from(slot.querySelectorAll('.cp-quick-code pre'), el => [el.scrollTop, el.scrollLeft]) };
  }
  function restoreResults(slot, view) {
    if (!view || view.query !== query || view.scope !== scope || view.key !== cards[resultsView.open]?.key) return;
    const rest = slot.querySelector?.('.cp-quick-rest');
    if (rest && view.rest) rest.open = true;
    slot.querySelectorAll('.cp-quick-code pre').forEach((el, i) => {
      if (view.offsets[i]) [el.scrollTop, el.scrollLeft] = view.offsets[i];
    });
  }
  // Save on user actions, never on passive redraws or session teardown.
  function remember() {
    if (restoringScreen) return;
    if (!standaloneHost && !isPageOpen()) {
      if (allowedUser) lists.saveScreen?.({...checklistStep});
      return;
    }
    if (resumePending) return;
    lists.saveScreen?.({
      programPickerMode, query, catalogOpen, current,
      pendingTopic: pendingWiki?.id, ...checklistStep
    });
  }
  function restoreStep(view) {
    checklistStep.openPart = typeof view?.openPart === 'string' ? view.openPart : null;
    checklistStep.openTask = typeof view?.openTask === 'string' ? view.openTask : null;
  }
  function readScreen(plan) {
    if (switchingScope(plan.program)) {
      programPickerMode = 'change';
      return;
    }
    const view = lists.readScreen?.();
    if (!view || view.active !== plan.active || view.program !== plan.program ||
        view.listGeneration !== plan.listGeneration) return;
    if (!plan.program && byId.get(view.pendingTopic)?.source === 'wiki-auto') pendingWiki = byId.get(view.pendingTopic);
    // Restore unfinished selections before applying an explicit entry request.
    programPickerMode = pendingWiki ? 'start' : view.programPickerMode === 'change' ? 'change' : null;
    if (plan.program && typeof view.query === 'string') changeQuery(view.query, plan.program);
    if (view.catalogOpen && catalogs[scope]?.paths.get(view.current)?.at(-1)?.children) {
      catalogOpen = true;
      current = view.current;
    }
    restoreStep(view);
    return view.panel;
  }
  const isPageOpen = () => Boolean(allowedUser && typeof window !== 'undefined' && window.location?.hash === '#planner' &&
    window.CodeWikiTelemetry?.isMenuEnabled?.('page:planner') !== false);
  function canUsePlanner(user) {
    if (!user) return false;
    if (user.role === 'student' && user.status === 'approved') return true;
    return Boolean(user.role === 'admin' && window.CodeWikiAuth?.isAdminPreviewMode?.());
  }
  function showUserChip(user) {
    if (!pageEl || !userChip) return;
    chipOwner = user?.id ?? null;
    userChip.textContent = user?.full_name || user?.username || '';
    userChip.hidden = !userChip.textContent;
  }
  // Keep the wiki article mounted. The wiki router handles all other destinations
  // (maps, other workspaces, and explicit links to a particular section).
  function captureWiki(oldURL) {
    const hash = new URL(oldURL).hash;
    const article = !hash || hash.startsWith('#doc/');
    const home = '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap');
    return {
      hash: hash && hash !== '#planner' ? hash : home, article,
      top: window.scrollY, title: document.title,
      quizHidden: document.getElementById('quizModeBtn')?.classList.contains('hidden')
    };
  }
  function resumeDocument(hash) {
    if (!allowedUser || pageEl?.hidden !== false || !wikiTab?.article ||
        (hash && hash !== wikiTab.hash)) return false;
    const { title, top, quizHidden } = wikiTab;
    routePage();
    window.CodeWikiApp?.setPageTitle?.(title);
    document.getElementById('quizModeBtn')?.classList.toggle('hidden', quizHidden);
    window.scrollTo({ top, behavior: 'instant' });
    return true;
  }
  function setPlannerLayout(open) {
    layoutEl?.classList.toggle('planner-active', open);
    // Block focus as soon as the menu starts moving out of view.
    if (wikiSidebar) wikiSidebar.inert = open;
  }
  function routePage(event) {
    if (!pageEl) return;
    const open = isPageOpen();
    const entering = open && pageEl.hidden;
    const leaving = !open && !pageEl.hidden;
    if (entering && !mapScope && !savedResults && !pendingAction) pickerRequested = 'entry';
    if (entering && event?.oldURL) wikiTab = captureWiki(event.oldURL);
    if (leaving) {
      plannerScroll = window.scrollY || 0;
      savedResults = resultPosition(pageEl);
    }
    pageEl.hidden = !open;
    setPlannerLayout(open);
    shellEl?.classList?.toggle?.('planner-hidden', open);
    triggerEl?.classList?.toggle?.('active', open);
    brandHomeEl?.classList?.toggle?.('is-inactive', open);
    if (!open) {
      triggerEl?.removeAttribute?.('aria-current');
      brandHomeEl?.setAttribute?.('aria-current', 'page');
      if (leaving) {
        lists.switchWorkspace?.(false);
        brandHomeEl?.setAttribute?.('href', '#doc/welcome-abap');
        wikiTab = null;
      }
      return;
    }
    triggerEl?.setAttribute?.('aria-current', 'page');
    brandHomeEl?.removeAttribute?.('aria-current');
    brandHomeEl?.setAttribute?.('href', wikiTab?.hash || '#doc/welcome-abap');
    if (!wikiTab?.article) window.CodeWikiApp?.clearDocumentSelection?.();
    window.CodeWikiApp?.setPageTitle?.('코드플래너');
    document.getElementById?.('quizModeBtn')?.classList?.add?.('hidden');
    lists.switchWorkspace?.(true);
    if (!pageMounted) {
      mount(pageEl);
      pageMounted = true;
    } else {
      draw(pageEl);
    }
    if (entering) {
      // A profile edit updates the auth cache without restarting the planner session.
      const current = window.CodeWikiAuth?.getCurrentUser?.();
      if (current?.id === chipOwner && canUsePlanner(current)) showUserChip(current);
      restoreResults(pageEl, savedResults);
      window.scrollTo?.({ top: plannerScroll, behavior: 'instant' });
    }
  }
  function setUser(user) {
    const wasAllowed = allowedUser;
    const changed = searches?.setUser(user);
    allowedUser = canUsePlanner(user);
    showUserChip(allowedUser ? user : null);
    if (wasAllowed && (changed || !allowedUser)) {
      wikiTab = mapScope = null;
      plannerScroll = 0;
    }
    if (changed || !allowedUser) {
      pickerRequested = false;
      resumePending = true;
      resetPlanner();
    }
    if (triggerEl) triggerEl.hidden = !allowedUser;
    if (!allowedUser) {
      pendingAction = null;
      pageMounted = false;
      if (pageEl) {
        pageEl.hidden = true;
        pageEl.innerHTML = '';
      }
      shellEl?.classList?.remove?.('planner-hidden');
      setPlannerLayout(false);
      triggerEl?.classList?.remove?.('active');
      triggerEl?.removeAttribute?.('aria-current');
      brandHomeEl?.classList?.remove?.('is-inactive');
      brandHomeEl?.setAttribute?.('aria-current', 'page');
      brandHomeEl?.setAttribute?.('href', '#doc/welcome-abap');
      if ((user || wasAllowed) && window.location?.hash === '#planner') {
        try {
          history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
        } catch {}
      }
      return;
    }
    routePage();
  }
  function openPlanner(program) {
    if (!allowedUser || window.CodeWikiTelemetry?.isMenuEnabled?.('page:planner') === false) return;
    if (program === 'report' || program === 'screen') {
      mapScope = program;
      if (switchingScope(lists.plan()?.program)) {
        programPickerMode = 'change';
        catalogOpen = false;
      }
    }
    if (window.location?.hash !== '#planner') window.location.hash = '#planner';
    else routePage();
  }
  function openFoundationAction(id) {
    const user = window.CodeWikiAuth?.getCurrentUser?.();
    if (!road || !canUsePlanner(user) || !window.CodeWikiFoundation?.hasCurrentAccess() ||
        window.CodeWikiTelemetry?.isMenuEnabled?.('page:planner') === false) return false;
    const group = id === 'screen' || id === 'report';
    const program = group ? id : lists.plan()?.program || 'report';
    const action = group ? {} : window.CodeWikiPlannerGoals.fromSnippet(id, program);
    if (!action) return false;
    pendingAction = { ...action, program, user: user.id };
    if (window.location.hash === '#planner') routePage();
    else if (window.location.hash.startsWith('#foundation')) window.location.replace('#planner');
    else window.location.hash = '#planner';
    return true;
  }
  function leavePlanner() {
    if (window.location?.hash === '#planner') {
      try {
        history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
      } catch {}
    }
    routePage();
  }
  function mountStandalone(el, user, client, getToken) {
    if (!el) return;
    const changed = searches?.setUser(user, client, getToken);
    if (changed) {
      resumePending = true;
      resetPlanner();
    }
    const isNew = standaloneHost !== el;
    standaloneHost = el;
    if (isNew || changed) programPickerMode = switchingScope(lists.plan()?.program) ? 'change' : null;
    if (isNew) {
      const currentLink = document.querySelector?.('.cp-standalone-current');
      if (currentLink) currentLink.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        focusOn(el, '.dp-search-input, .dp-node h2');
      };
      mount(el);
    }
    else draw(el);
  }
  function unmountStandalone() {
    // A hash written by the departing user is not a request by the next one.
    if (standaloneHost && programHint() !== 'all' && window.history?.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    standaloneHost = null;
    resumePending = true;
    searches?.setUser(null);
    resetPlanner();
  }
  triggerEl?.addEventListener?.('click', event => {
    if (!allowedUser) {
      event.preventDefault?.();
      return;
    }
    if (isPageOpen() && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault?.();
      changeProgram();
    }
  });
  if (window.CodeWikiApp?.registerPage) window.CodeWikiApp.registerPage('planner', routePage);
  else window.addEventListener('hashchange', event => {
    if (!standaloneHost) return routePage(event);
    if (programPickerMode !== 'start') programPickerMode = switchingScope(lists.plan()?.program) ? 'change' : null;
    catalogOpen = false;
    pendingWiki = null;
    draw(standaloneHost);
  });
  function changeProgram() {
    if (pageEl && !standaloneHost && !isPageOpen()) {
      if (!allowedUser) return;
      // Apply the request after the planner restores its saved screen.
      pickerRequested = true;
      openPlanner();
      return;
    }
    const slot = standaloneHost || (isPageOpen() ? pageEl : document.querySelector?.(selector));
    if (!slot || !lists.plan()) return;
    pickerRequested = true;
    draw(slot);
  }
  window.CodeWikiPlanner = { tree, orderedTasks, stageMeta, renderPanel, restoreStep, mount, mountStandalone, unmountStandalone, changeProgram, remember, setUser, open: openPlanner, openFoundationAction, leave: leavePlanner,
    resumeAccount() { resumePending = true; },
    resumeDocument, isActive: () => !!standaloneHost || isPageOpen(),
    refreshMenu() {
      // A detached checklist or ALV guide can outlive the planner page.
      lists.refreshAccess?.();
      if (query) changeQuery(query, scope, true);
      if (!programPickerMode && ((standaloneHost && !standaloneHost.hidden) || (pageMounted && isPageOpen()))) refreshPlan();
    }
  };
  const art = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    edit: '<path d="M15 5l4 4M3 21l5-1L20 8a2.83 2.83 0 0 0-4-4L4 16Z"/>',
    close: '<path d="M6 6l12 12M6 18 18 6"/>',
    back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
    check: '<path d="m4 13 5 5L20 6"/>',
  };
  const icon = name => `<svg aria-hidden="true" class="dp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${art[name]}</svg>`;
  road = window.CodeWikiPlannerGoals?.create({ esc, icon, guide, lists });
  preparation = window.CodeWikiPlannerSetup?.create({ esc, icon, guide, lists });
  function illustration(id) {
    if (id === 'wiki-sync') {
      return `<svg viewBox="0 0 156 86" aria-hidden="true" class="dp-art" fill="currentColor">
        <rect x="14" y="10" width="54" height="64" rx="7" fill="var(--bg-card)" stroke="currentColor" stroke-width="1.7"/>
        <path d="M24 26h34M24 38h28M24 50h30M24 62h20" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".55"/>
        <path d="M74 36h18m-5-5 5 5-5 5M92 52H74m5-5-5 5 5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="98" y="10" width="46" height="64" rx="7" fill="var(--bg-card)" stroke="currentColor" stroke-width="1.7"/>
        <path d="M108 27l3 3 6-6M108 43l3 3 6-6M108 59l3 3 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M123 27h13M123 43h13M123 59h10" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".5"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 156 86" aria-hidden="true" class="dp-art" fill="currentColor">
      <rect x="18" y="12" width="108" height="68" rx="7" opacity=".10"/>
      <rect x="24" y="6" width="108" height="68" rx="6" fill="var(--bg-card)" stroke="currentColor" stroke-width="1.6"/>
      <path d="M24 21h108" stroke="currentColor" opacity=".3"/>
      <circle cx="33" cy="14" r="2"/><circle cx="40" cy="14" r="2" opacity=".55"/><circle cx="47" cy="14" r="2" opacity=".3"/>
      ${id === 'report' ? `<rect x="32" y="28" width="92" height="10" rx="2" opacity=".26"/>
        <path fill="none" stroke="currentColor" opacity=".28" d="M32 48h92M32 57h92M55 28v38M79 28v38M103 28v38"/>
        <g stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M35 43h12m-12 9h9m-9 10h12" opacity=".7"/><path d="M60 43h12m-12 9h7m-7 10h10" opacity=".35"/></g>
        <rect x="91" y="39" width="48" height="39" rx="6"/><path d="M103 68V58m12 10V51m12 17V47" stroke="white" stroke-linecap="round" stroke-width="5"/>` :
        `<rect x="34" y="29" width="88" height="10" rx="2" opacity=".16"/>
        <rect x="34" y="46" width="51" height="6" rx="2" opacity=".45"/>
        <circle cx="39" cy="62" r="4" fill="none" stroke="currentColor"/><circle cx="39" cy="62" r="2"/>
        <circle cx="61" cy="62" r="4" fill="none" stroke="currentColor"/>
        <rect x="86" y="55" width="36" height="12" rx="3"/>
        <path d="m108 59 27 8-10 4 6 10-5 3-7-10-6 8Z" stroke="var(--bg-card)" stroke-width="2" stroke-linejoin="round"/>`}
    </svg>`;
  }

  function choices(node, plan) {
    return `<div class="dp-choices">${node.children.map((child,i) => {
      const added = plan?.items.some(g => g.topic === child.id);
      if (child.topic?.source === 'wiki-auto' && child.topic.links.every(ref =>
        window.CodeWikiTelemetry?.isMenuEnabled?.(ref.docId, ref.tab, ref.mode) === false)) return '';
      const action = child.topic ? `data-add-topic="${esc(child.id)}" ${added || !plan ? 'disabled' : ''}` : `data-go="${esc(child.id)}"`;
      return `<button type="button" class="dp-option dp-${esc(child.id)}" ${action}>
        <span class="dp-num">${added ? icon('check') : String(i+1).padStart(2,'0')}</span>
        <span class="dp-copy"><strong>${esc(child.topic?.source === 'wiki-auto' ? child.topic.displayLabel : child.label)}</strong>${child.topic?.source === 'wiki-auto' ? '' : `<span>${esc(child.note)}</span>`}</span>
        ${child.topic ? `<span class="dp-start-link">${added ? '담김' : '+ 담기'}</span>` : icon('right')}
      </button>`;
    }).join('')}</div>`;
  }

  const counter = tasks => tasks.filter(t => t.done).length;
  function stepGuide(row) {
    if (row.stage === 16) return { title: road?.savedLabel?.(row.key, row.report.program, row.text) || row.text };
    return guide.taskHint(byId.get(row.goal.topic), row, row.stage, row.report);
  }
  function stepLinks(row) {
    if (row.stage === 16) return '';
    const snippet = row.step?.snippet || row.placement?.snippet;
    const topic = guide.topicFor(row.goal.topic, row.report.program);
    const practice = topic?.docId === 'bc405-05' && topic.wikiSteps?.[row.key];
    const link = row.step?.reference || (practice && topic.links[0] && {
      ...topic.links[0], term: practice.action, label: '위키 · ' + row.key.slice(1) + '단계 보기'
    });
    const reference = link && guide.documentLink(link);
    const stepDoc = reference ? `<div class="dp-stage-links">${reference}</div>` : '';
    const snippetHash = snippet && window.CodeWikiFoundation?.snippetHash?.(snippet);
    if (snippetHash && window.CodeWikiFoundation.isOwnerUser(window.CodeWikiAuth?.getCurrentUser?.()) &&
        window.CodeWikiTelemetry?.isMenuEnabled?.('page:foundation') !== false) {
      const destination = {
        'planner-alv-includes': 'Include 4개', 'planner-alv-s01': 'S01 · Selection Screen',
        'planner-alv-events': 'Main Program · Event Block'
      }[snippet];
      const label = destination ? '파운데이션 · ' + destination : '파운데이션';
      // The guide can move into an about:blank popup. Keep a link to the wiki
      // itself even there, without carrying the opener's search or fragment.
      const href = (window.location.href?.split(/[?#]/, 1)[0] || '') + snippetHash;
      return `<a href="${esc(href)}" class="cp-foundation" data-snippet="${esc(snippet)}">${label} ↗</a>` + stepDoc;
    }
    if (stepDoc) return stepDoc;
    const doc = topic.groups.find(g => g.title === row.group)?.doc;
    const refs = [];
    const seen = new Set();
    const related = row.step && (row.part === '10' || row.part === 'initAlv' || row.key.startsWith('grid'))
      ? ['screen-grid'] : row.owners;
    for (const id of related) for (const link of guide.topicFor(id, row.report.program)?.links || []) {
      const key = JSON.stringify([link.docId, link.tab, link.term, link.mode]);
      if (!seen.has(key)) refs.push(link);
      seen.add(key);
    }
    const ref = doc && refs.findIndex(l => l.docId === doc[0] && l.term === doc[2]);
    if (ref > 0) refs.unshift(...refs.splice(ref, 1));
    const links = refs.map(guide.documentLink).filter(Boolean);
    if (!links.length) return '';
    if (links.length === 1) return `<div class="dp-stage-links">${links[0]}</div>`;
    return `<details class="dp-stage-links"><summary>관련 문서 ${links.length}개</summary><div>${links.join('')}</div></details>`;
  }

  function stepCode(row, info) {
    const snippet = row.step?.snippet;
    const code = snippet && window.CodeWikiFoundation?.plannerCode?.(snippet);
    if (!code) return info.syntax ? `<details class="cp-syntax"><summary>문법 힌트</summary><code>${esc(info.syntax)}</code></details>` : '';
    return `<details class="cp-syntax"><summary>파운데이션 코드</summary>
      <div class="cp-quick-code"><div class="cp-action-copy">
        <span>여러 단계가 함께 들어 있어요. 이미 넣은 줄은 빼고 사용하세요.</span>
        <button type="button" data-quick-copy="${esc(snippet)}">복사</button>
      </div><div class="block-code-wrap foundation-snippet-code foundation-components"><pre><code>${code}</code></pre></div></div>
    </details>`;
  }
  function renderStep(row, tasks, expanded, next) {
    const info = stepGuide(row);
    const title = info.title;
    const before = tasks[row.before];
    const blocked = before && !row.done;
    const owner = row.goal.index;
    const label = [...new Set(row.sources.map(goal => goal.text))].join(' · ');
    const hint = !expanded ? '' : row.stage === 16 ? road?.savedBody(row.key, row.report.program) || '' : `
      ${info.where ? `<div class="cp-guide-where">${row.step ? esc(row.step.number) + ' · ' : ''}${esc(info.where)}</div>` : ''}
      ${info.instruction ? `<p>${esc(info.instruction)}</p>` : ''}
      ${stepCode(row, info)}`;
    return `<li class="cp-step${expanded ? ' is-open' : ''}${row.done ? ' is-done' : ''}" ${row === next ? 'aria-current="step"' : ''}>
      <div class="cp-step-line">
        <input type="checkbox" data-key="${esc(row.key)}" data-owner="${owner}" aria-label="${esc(title)}" ${row.done ? 'checked' : ''} ${blocked ? 'disabled title="먼저 확인할 항목이 있어요"' : ''}>
        <button type="button" class="cp-step-toggle" data-step="${row.index}" aria-expanded="${expanded}">
          <span>${esc(title)}${row.uses > 1 ? ` <small class="cp-common" title="${esc(label)}">공통 ${row.uses}개</small>` : ''}</span>${icon('right')}
        </button>
      </div>
      ${expanded ? `<div class="cp-step-detail">
        ${blocked ? `<button type="button" class="cp-before" data-jump="${before.index}"><b>먼저 확인</b> ${esc(stepGuide(before).title)} ${icon('arrow')}</button>` : ''}
        ${hint}
        <div class="cp-step-footer">
          ${!row.done && !blocked ? `<button type="button" class="cp-primary" data-action="step-done" data-task="${esc(row.key)}" data-owner="${owner}">
            ${tasks.some(t => !t.done && t !== row) ? '완료하고 다음' : '마지막 항목 완료'} ${icon('check')}</button>` : ''}
          ${stepLinks(row)}
        </div>
      </div>` : ''}
    </li>`;
  }
  const warning = plan => plan?.warning ? `<p class="cp-warning" role="alert">${esc(plan.warning)}</p>` : '';

  function taskSummary(tasks) {
    const merged = tasks.reduce((count, row) => count + row.members.length - 1, 0);
    return `작업 ${tasks.length}개${merged ? ` · 중복 ${merged}개 통합` : ''}`;
  }

  function renderBlockSteps(lines, tasks, selected, next, pending) {
    const visible = pending ? lines.filter(row => !row.done) : lines;
    // Keep long event blocks scannable without adding another accordion.
    const sections = visible.map(({ part, stage, block, step }) => {
      if (block && step) {
        if (step.number.startsWith('5.4.2')) return '5.4.2 · GUI Status';
        if (step.number.startsWith('5.4.3')) return '5.4.3 · GUI Title';
        if (part === 'start') return step.where.startsWith('Main Program') ? 'Main Program' : 'F01 Include · FORM get_data';
        return '';
      }
      if (part === 'start') return stageMeta[stage].title;
      if (part === 'pbo' || part === 'pai') {
        if (stage === 12) return 'Flow Logic';
        return part === 'pbo' ? 'O01 Include' : 'I01 Include';
      }
      return '';
    });
    const split = new Set(sections).size > 1;
    return visible.map((row, i) => {
      const heading = split && sections[i] && sections[i] !== sections[i - 1]
        ? `<li class="cp-block-section" role="presentation">${esc(sections[i])}</li>` : '';
      return heading + renderStep(row, tasks, row === selected, next);
    }).join('');
  }

  // The checklist and hints share a single, independently scrollable side panel.
  function renderPanel(slot, plan, pending, goalIndex, cursor = checklistStep) {
    const tasks = orderedTasks(plan.items, plan.program);
    if (!tasks.length) {
      cursor.openPart = cursor.openTask = null;
      slot.onchange = slot.onclick = null;
      slot.innerHTML = `<div class="cp-empty-list" role="status">
        <strong>아직 담은 할 일이 없어요.</strong>
        <p>코드플래너에서 할 일을 검색해 <b>+ 담기</b>를 누르거나 직접 입력하고 Enter를 누르세요.</p>
      </div>`;
      return tasks;
    }
    const next = tasks.find(row => !row.done);
    if (goalIndex !== undefined) {
      // Shared steps can belong to a different primary owner. Prefer the goal's
      // own work over the common Program setup, keeping prerequisite links.
      const matching = tasks.filter(row => row.members.some(member => member.index === goalIndex));
      const specific = matching.filter(row => !row.sources.some(source => source.setup));
      const target = specific.find(row => !row.done) || matching.find(row => !row.done) || specific[0] || matching[0];
      cursor.openPart = target?.part ?? null;
      cursor.openTask = target?.id ?? null;
    }
    const parts = new Map();
    for (const row of tasks) {
      if (!parts.has(row.part)) parts.set(row.part, []);
      parts.get(row.part).push(row);
    }
    // null follows the next task, '' explicitly collapses the current view.
    const restored = cursor.openTask && tasks.find(t => t.id === cursor.openTask && !(pending && t.done));
    if (cursor.openTask && !restored) cursor.openTask = cursor.openPart = null;
    // Older saved panels used the stage number or a wiki topic as their key.
    if (restored) cursor.openPart = restored.part;
    else if (cursor.openPart && !parts.has(cursor.openPart)) {
      cursor.openPart = tasks.find(t => String(t.stage) === cursor.openPart || t.goal.topic === cursor.openPart)?.part ?? null;
    }
    if (pending && parts.get(cursor.openPart)?.every(t => t.done)) cursor.openTask = cursor.openPart = null;
    const part = cursor.openPart ?? next?.part;
    const rows = parts.get(part) || [];
    const selected = cursor.openTask === '' ? null : rows.find(t => t.id === cursor.openTask) || rows.find(t => !t.done) || rows[0];
    const conflicts = tasks[0]?.report.warnings || [];
    slot.innerHTML = `
      ${conflicts.map(line => `<p class="cp-advice" role="status">${esc(line)}</p>`).join('')}
      ${!next ? `<div class="cp-finished" tabindex="-1">${icon('check')} ${plan.view === 'alv' ? 'ALV 만들기를 모두 마쳤어요.' : '체크리스트를 모두 마쳤어요.'}</div>`
        : selected !== next ? `<button type="button" class="cp-resume" data-action="resume">다음 할 일로 이동 ${icon('arrow')}</button>` : ''}
      ${Array.from(parts, ([key, lines], seq) => {
        const meta = lines[0].block || blocks[key] || stageMeta[Number(key)];
        const sub = meta.number?.startsWith('5.');
        const complete = counter(lines);
        if (pending && complete === lines.length) return '';
        const expanded = key === part;
        return `<section class="cp-part dp-tone-${meta.tone}${sub ? ' cp-subpart' : ''}${expanded ? ' is-open' : ''}${complete === lines.length ? ' is-done' : ''}">
          <h2><button type="button" data-part="${esc(key)}" aria-expanded="${expanded}">
            <span class="cp-part-num">${complete === lines.length ? icon('check') : meta.number ?? (tasks[0]?.report.alvSetup ? '＋' : seq + 1)}</span>
            <span class="cp-block-title">${esc(meta.title)}${meta.caption ? ` <span class="cp-block-caption">${esc(meta.caption)}</span>` : ''}</span>
            <small>${complete} / ${lines.length}</small>${icon('right')}</button></h2>
          ${expanded ? `<ul>${renderBlockSteps(lines, tasks, selected, next, pending)}</ul>` : ''}
        </section>`;
      }).join('')}`;
    const complete = (owner, key, checked) => {
      const row = tasks.find(t => t.goal.index === Number(owner) && t.key === key);
      if (!row || row.done === checked || (checked && row.before !== undefined)) return;
      cursor.openPart = cursor.openTask = null;
      // Saving refreshes the panel and the main input's basket together.
      if (lists.setTaskGroup(row.members, checked, plan.view)) {
        followTask(slot);
        remember();
      }
    };
    slot.onchange = ({ target }) => {
      if (target.matches('input[data-key]')) complete(target.dataset.owner, target.dataset.key, target.checked);
    };
    slot.onclick = event => {
      const button = event.target.closest('button, a[data-snippet]');
      if (!button || button.disabled || !slot.contains(button)) return;
      const { action, task, owner, part, step, jump } = button.dataset;
      if (button.dataset.quickCopy || button.dataset.copyLine) return copyFoundation(button);
      if (button.dataset.snippet) {
        if (event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (!window.CodeWikiFoundation?.openSnippet?.(button.dataset.snippet)) event.stopPropagation();
        return;
      }
      if (action === 'step-done') return complete(owner, task, true);
      if (action === 'resume') {
        cursor.openPart = cursor.openTask = null;
        renderPanel(slot, plan, pending, undefined, cursor);
        followTask(slot);
      } else if (part !== undefined) {
        cursor.openPart = button.getAttribute('aria-expanded') === 'true' ? '' : part;
        cursor.openTask = null;
        renderPanel(slot, plan, pending, undefined, cursor);
        focusOn(slot, `[data-part="${part}"]`);
      } else if (step !== undefined || jump !== undefined) {
        const target = tasks[Number(jump ?? step)];
        if (!target) return;
        cursor.openPart = target.part;
        cursor.openTask = step !== undefined && button.getAttribute('aria-expanded') === 'true' ? '' : target.id;
        renderPanel(slot, plan, pending, undefined, cursor);
        focusOn(slot, `[data-step="${target.index}"]`);
      }
      remember();
    };
    return tasks;
  }

  function programPicker(plan) {
    const hint = programHint();
    const cards = tree.children.filter(child => child !== wikiRootBranch).map(child => {
      const program = child.id === 'dynpro' ? 'screen' : child.id;
      const disabled = pendingWiki && !catalogs[program]?.paths.has(pendingWiki.id);
      const fresh = plan?.newListFor?.includes(program);
      const selected = plan?.program === program;
      const action = `data-scope="${program}"`;
      return `<button type="button" class="dp-option dp-${child.id}" ${action}
        ${disabled ? 'disabled' : ''} ${selected ? 'aria-current="true"' : ''}>
        ${illustration(child.id)}
        <span class="dp-copy"><strong>${programName(program)}</strong><span>${esc(child.note)}</span></span>
        <span class="dp-start-link">${disabled ? '지원하지 않는 할 일' : selected ? '이어서 하기' : fresh ? '새 목록으로 시작' :
          hint === program ? '코드위키에서 선택한 Program' : ''}${icon('right')}</span>
      </button>`;
    }).join('');
    return `<section class="dp-wrap cp-wrap cp-program-picker" aria-label="코드플래너 Program 선택">
      <div class="cp-catalog-body dp-node">
        <h2 tabindex="-1">${tree.question}</h2>
        ${pendingWiki ? `<p class="cp-pick-note">‘${esc(pendingWiki.displayLabel || pendingWiki.label)}’을 함께 담을게요.
          <button type="button" data-action="cancel-wiki">선택 취소</button></p>` : ''}
        <div class="dp-choices dp-start">${cards}</div>
        ${plan?.newListFor?.length ? `<p class="cp-pick-note">새 목록으로 시작해도 ‘${esc(plan.title)}’의 기록은 그대로 남아요.</p>` : ''}
      </div>
      ${plan?.program ? warning(plan) : basket(plan)}
    </section>`;
  }

  function startButton(plan) {
    const started = plan.items.some(item => counter(item.tasks));
    return scopeLabels[plan.program] ? `<button type="button" class="cp-primary" data-action="start">${started ? '체크리스트로 돌아가기' : '체크리스트 시작'} ${icon('arrow')}</button>` : '';
  }

  function basket(plan) {
    if (!plan?.items?.length) return warning(plan);
    const items = plan.items;
    return `<section class="cp-basket" aria-label="담은 할 일">
      <div class="cp-basket-head"><h2 aria-live="polite">담은 할 일 ${items.length}개</h2>
        ${catalogOpen ? startButton(plan) : ''}
      </div>
      <div class="cp-tags">${items.map(item => `<span class="cp-tag">
        <button type="button" class="cp-tag-open" data-show="${item.index}" aria-label="${esc(item.text)} ${plan.program ? '체크리스트에서 보기' : '수정'}" title="${plan.program ? '체크리스트에서 보기' : '내용 수정 및 세부 작업 추가'}">${esc(item.text)}</button>
        ${plan.program ? `<button type="button" class="cp-tag-edit" data-edit-goal="${item.index}" title="내용 수정 및 세부 작업 추가" aria-label="${esc(item.text)} 수정">${icon('edit')}</button>` : ''}
        <button type="button" class="cp-tag-remove" data-remove="${item.index}" aria-label="${esc(item.text)} 빼기">${icon('close')}</button>
      </span>`).join('')}</div>
      ${items.length > 1 ? `<small class="cp-basket-summary">${taskSummary(orderedTasks(plan.items, plan.program))}</small>` : ''}
      ${warning(plan)}
    </section>`;
  }

  function quickStep({ where, instruction, snippet, syntax, note }, index) {
    const source = snippet && window.CodeWikiFoundation?.plannerCode?.(snippet);
    const hint = source ? note || instruction : instruction;
    const code = source || (syntax && (window.CodeWikiApp?.renderEditorCode?.(syntax, true, true) || esc(syntax)));
    const copy = source ? `data-quick-copy="${esc(snippet)}"` : `data-copy-step="${index}"`;
    return `<li><span class="cp-quick-number" aria-hidden="true">${index + 1}</span>
      <strong>${esc(where)}</strong>
      ${hint ? `<p>${esc(hint)}</p>` : ''}
      ${code ? `<div class="cp-quick-code"><button type="button" aria-label="${esc(where)} 코드 복사" ${copy}>복사</button>
        <div class="block-code-wrap foundation-snippet-code foundation-components"><pre><code>${code}</code></pre></div></div>` : ''}
    </li>`;
  }

  function currentGuide() {
    const card = cards[resultsView.open];
    if (!card || !quickGuide) return {};
    const active = card.guide || (card.reading ? quickGuide.fromReading(card.reading, scope, query)
      : quickGuide.fromTopic(card.topic, scope, orderedTasks, query));
    const program = active?.id === 'screen-radio' ? 'screen' : scope;
    const other = active && quickGuide.compare(active.id, program, query);
    const compare = resultsView.compare && !!other;
    return { showing: compare ? other : active, compare, other, program };
  }

  function renderMatches(plan) {
    if (!query.trim()) return `<button type="button" data-action="browse">직접 찾기 ${icon('right')}</button>`;
    const { showing, compare, other, program } = currentGuide();
    const alternate = program === 'screen' ? 'Report Program' : 'Screen Program';
    const added = new Map();
    for (const goal of plan?.items || []) added.set(goal.topic, (added.get(goal.topic) || 0) + 1);

    function addButton(topic) {
      if (!topic || compare) return '';
      const count = added.get(topic.id) || 0;
      const kind = topic.course || (topic.source?.startsWith('wiki-') ? '코드위키' : scope === 'screen' ? 'Screen' : 'Report');
      const label = topic.displayLabel || topic.label;
      return `<button type="button" class="cp-card-add" data-add-topic="${esc(topic.id)}" ${plan ? '' : 'disabled'}>
        <span class="visually-hidden">${esc(kind)}</span><span class="visually-hidden">${esc(label)} </span>${count ? count + '개 담김 · ＋' : '+ 담기'}</button>`;
    }

    function cardAt(i) {
      const { topic, reading, guide: featured } = cards[i];
      const open = i === resultsView.open && !!showing;
      const label = (open && showing.title) || featured?.title || topic?.displayLabel || topic?.label ||
        (reading?.kind && reading.label) || reading?.link.term || reading?.label;
      const title = topic?.id.startsWith('ref-') ? label.replace(/(확인|요|하기) 확인하기$/, '$1') : label;
      const heading = compare ? alternate + ' · ' + title : title;
      const titleButton = `<h3 tabindex="-1"><button type="button" class="cp-card-title" data-card="${i}" aria-expanded="${open}">${esc(heading)}${icon('right')}</button></h3>`;
      const add = addButton(topic);
      const link = !compare && (reading?.link || (open && topic?.links?.find(l => guide.documentLink(l))));
      const doc = link && guide.documentLink(link);
      const reference = doc ? `<span class="cp-concept">${doc}</span>` : '';
      if (!open) return `<section class="cp-quick" data-collapsed>
        <header>${titleButton}${add || reference}</header></section>`;
      const rows = showing.steps.map(quickStep);
      const limit = showing.steps.some(s => s.snippet) ? rows.length : 5;
      return `<section class="cp-quick" aria-label="작업 순서">
        <header>${titleButton}
          ${other ? `<button type="button" class="cp-compare" data-action="${compare ? 'original-code' : 'compare-code'}">${compare ? '← 원래 코드로' : alternate + ' 코드 보기 →'}</button>` : ''}
        </header>
        <ol>${rows.slice(0, limit).join('')}</ol>
        ${rows.length > limit ? `<details class="cp-quick-rest"><summary>나머지 ${rows.length - limit}단계 보기</summary>
          <ol start="${limit + 1}">${rows.slice(limit).join('')}</ol></details>` : ''}
        ${reference || add ? `<footer>${reference}${add}</footer>` : ''}
      </section>`;
    }
    if (compare) return cardAt(resultsView.open);

    function more(group, remaining) {
      return remaining > 0 ? `<button type="button" class="cp-more" data-more="${group}">${Math.min(remaining, pageSize)}개 더 보기 ${icon('right')}</button>` : '';
    }
    function group(name, start, end) {
      const shown = Math.min(end, start + resultsView[name]);
      let html = '';
      for (let i = start; i < shown; i++) html += cardAt(i);
      return html + more(name, end - shown);
    }
    const pending = matches.filter(t => !added.has(t.id));
    const addAll = pending.length > 1 && matches.length <= 3 && plan
      ? `<button type="button" class="dp-add-all" data-action="add-all">${icon('plus')} ${pending.length}개 모두 담기</button>` : '';
    const suggestions = related.length ? `<div class="cp-related">
      <span>연관 검색어</span>${related.slice(0, resultsView.related).map(term =>
        `<button type="button" data-sample="${esc(term)}">${esc(term)}</button>`).join('')}
      ${more('related', related.length - resultsView.related)}
    </div>` : '';
    const documents = cards.length - taskCount;
    return `${group('tasks', 0, taskCount)}
      ${addAll}
      ${documents && taskCount ? `<h4 class="cp-reading">코드위키에서 읽기 · ${documents}개</h4>` : ''}
      ${group('documents', taskCount, cards.length)}
      ${suggestions}
      ${!cards.length ? `<div class="dp-matches-head">Enter를 누르면 입력한 그대로 담겨요.
        <button type="button" class="cp-browse-link" data-action="browse">직접 찾기</button></div>` : ''}`;
  }

  function renderSearchBar(plan) {
    return `<form class="cp-search-bar dp-search" role="search" aria-label="할 일 검색">
      <div class="cp-lead">
        <button type="button" class="cp-program-switch" data-action="change-program"
          aria-label="${scopeLabels[scope]} (${programTypes[scope]}) · Program 변경" title="Program 변경">
          <strong>${programName(scope)}</strong>${icon('right')}</button>
        <p class="cp-intro">키워드를 입력하면 코드를 넣을 위치부터 보여줘요.</p>
      </div>
      <div class="cp-pill">
        <button type="button" data-action="find" aria-label="추천 검색" title="추천 검색">${icon('search')}</button>
        <input type="search" class="dp-search-input" value="${esc(query)}"
          placeholder="${scope === 'screen' ? '예) Range Table, 라디오 버튼, 더블클릭' : '예) Range Table, List Button, COLLECT'}"
          aria-label="할 일 입력 · Enter로 그대로 담기" enterkeyhint="done" autocomplete="off" />
        <button type="button" class="dp-search-clear" data-action="clear-query" aria-label="입력 지우기" ${query ? '' : 'hidden'}>${icon('close')}</button>
        <button type="submit" class="cp-go-btn" aria-label="입력한 그대로 담기" title="입력한 그대로 담기 (Enter)">${icon('plus')}</button>
      </div>
      <div class="dp-search-results" aria-live="polite">${renderMatches(plan)}</div>
    </form>`;
  }

  function renderRoad(plan) {
    const setup = preparation?.render(plan);
    const content = setup?.body ? '' : road.render(plan);
    const basic = catalogs[scope].paths.get(scope === 'screen' ? 'dynpro' : 'report').at(-1);
    const alv = window.CodeWikiPlannerGoals.alvOpen();
    const header = `<div class="cp-road-tools">
      <button type="button" class="cp-program-switch" data-action="change-program" aria-label="${scopeLabels[scope]} (${programTypes[scope]}) 변경">
        <strong>${programName(scope)}</strong>${icon('right')}</button>
      ${setup?.tabs || ''}
    </div>`;
    if (setup?.body) return `<section class="dp-wrap cp-wrap cp-road" aria-label="코드플래너">
      ${header}${warning(plan)}${setup.body}
      <button type="button" class="cp-skip" data-prep="actions">이미 준비했다면 추가 기능 바로 찾기 ${icon('arrow')}</button>
    </section>`;
    return `<section class="dp-wrap cp-wrap cp-road" aria-label="코드플래너">
      ${header}
      <div class="cp-road-tools">
        ${road.selected() && content ? '' : '<h2 tabindex="-1">어떤 기능을 추가할까요?</h2>'}
        <div>${content ? '<button type="button" data-action="browse">단계별로 찾기</button>' : ''}
          <button type="button" data-action="direct-input">${icon('plus')} 직접 입력</button>
          ${startButton(plan)}</div>
      </div>
      ${basket(plan)}
      ${content || `<div class="dp-node">${alv ? `<button type="button" class="cp-road-guide" data-action="alv-guide">ALV 만들기 ${icon('arrow')}</button>` : ''}
        ${choices(basic, plan)}</div>`}
    </section>`;
  }
  function renderCatalog(plan) {
    const catalog = catalogs[scope];
    const path = catalog.paths.get(current);
    const node = path.at(-1);
    return `<section class="cp-catalog-view" aria-label="할 일 찾기">
      <div class="cp-catalog-bar">
        <button type="button" class="cp-back-btn" data-action="close-catalog">${icon('back')} ${plan?.program ? '작업 목록으로' : 'Program 선택으로'} 돌아가기</button>
        <small>할 일 ${plan?.program ? catalog.count : wikiSync.meta.autoCount}개</small>
      </div>
      <div class="cp-catalog-body">
        ${path.length === 1 ? '' : `<nav class="dp-path" aria-label="선택 경로">
          <button type="button" data-go="${path.at(-2).id}" aria-label="이전 단계">${icon('back')}</button>
          ${path.map((n,i) => `${i ? icon('right') : ''}<button type="button" data-go="${esc(n.id)}" ${n===node ? 'aria-current="step"' : ''}>${esc(n.label)}</button>`).join('')}
        </nav>`}
        <div class="dp-node">
          <h2 tabindex="-1">${esc(node.question)}</h2>
          ${choices(node, plan)}
        </div>
      </div>
    </section>`;
  }
  const planKey = plan => plan && [plan.active, plan.program, plan.listGeneration].join(':');
  function draw(slot, plan = lists.plan()) {
    if (lists.isRestoring?.()) {
      slot.innerHTML = '<p class="cp-intro" role="status">이전 작업을 불러오는 중…</p>';
      return;
    }
    const listKey = planKey(plan);
    if (activeList !== listKey) {
      if (activeList !== undefined) {
        resetPlanner();
        if (standaloneHost && window.history?.replaceState) {
          window.history.replaceState(null, '', plan?.program ? '#' + plan.program : window.location.pathname);
        }
      }
      activeList = listKey;
      changeQuery('', plan?.program || 'all');
    }
    let panel;
    if (resumePending && plan && (standaloneHost || isPageOpen())) {
      resumePending = false;
      panel = readScreen(plan);
    }
    const entry = pickerRequested === 'entry';
    if (pendingAction && plan && isPageOpen()) {
      const target = pendingAction;
      pendingAction = null;
      if (target.user === window.CodeWikiAuth?.getCurrentUser?.()?.id) {
        preparation?.reset('actions');
        mapScope = target.program;
        directInput = catalogOpen = false;
        programPickerMode = null;
        panel = null;
        if (plan.program && plan.program !== target.program) programPickerMode = 'change';
        else {
          road.choose(target.id, target.index);
          if (target.id) plannerScroll = 0;
        }
      }
    }
    const showPicker = pickerRequested && (slot !== pageEl || isPageOpen());
    if (showPicker) {
      pickerRequested = false;
      catalogOpen = false;
      if (!pendingWiki) programPickerMode = 'change';
    }
    // Only an explicit deep link may choose a Program without a click.
    if (plan && !plan.program && !plan.warning && !catalogOpen && !programPickerMode && programHint() !== 'all') {
      const program = programHint();
      if (!plan.newListFor?.includes(program) && updatePlan(() => lists.chooseProgram(program))) {
        mapScope = null;
        plan = lists.plan();
        activeList = planKey(plan);
        changeQuery('', program);
      }
    }
    const items = plan?.items || [];
    if (!catalogOpen && (programPickerMode || !plan?.program)) {
      slot.innerHTML = programPicker(plan);
    } else if (catalogOpen) {
      slot.innerHTML = `<section class="dp-wrap cp-wrap cp-catalog">${renderCatalog(plan)}${basket(plan)}</section>`;
    } else if (road && !directInput) {
      slot.innerHTML = renderRoad(plan);
    } else {
      // The form is replaced on each edit. Animate from its last visible position
      // so the first addition and the final removal also work mid-transition.
      const previous = slot.querySelector?.('.cp-landing .cp-pill');
      const top = previous?.getBoundingClientRect?.().top;
      slot.innerHTML = `<section class="dp-wrap cp-wrap cp-landing" aria-label="코드플래너"${items.length ? ' data-filled' : ''}>
        <div class="cp-hero">
          ${road ? `<button type="button" class="cp-back-btn" data-action="actions">${icon('back')} 작업 목록</button>` : ''}
          ${renderSearchBar(plan)}
          ${startButton(plan)}
          ${basket(plan)}
        </div>
      </section>`;
      if (top !== undefined && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        const offset = top - slot.querySelector('.cp-pill').getBoundingClientRect().top;
        if (Math.abs(offset) > 1) {
          slot.querySelector('.cp-hero').animate?.(
            [{ transform: `translateY(${offset}px)` }, { transform: 'translateY(0)' }],
            { duration: 400, easing: 'cubic-bezier(.22, .8, .28, 1)' }
          );
          slot.querySelector('.cp-basket')?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 280, delay: 60, fill: 'backwards' });
        }
      }
    }
    if (showPicker) {
      focusOn(slot, '.dp-node h2');
      if (!entry) remember();
    } else if (panel) {
      restoringScreen = true;
      try { lists.restorePanel(panel); }
      finally { restoringScreen = false; }
    }
  }
  const selector = '[data-widget-id="development-planner"]';
  function focusOn(slot, target) {
    const el = slot.querySelector(target);
    el?.focus?.({ preventScroll: true });
    const card = el?.closest?.('.cp-step.is-open');
    if (card && card.getBoundingClientRect().bottom > (slot.ownerDocument?.defaultView || window).innerHeight) {
      el.scrollIntoView({ block: 'start' });
    } else {
      el?.scrollIntoView?.({ block: 'nearest' });
    }
  }
  // Bring a view back only when its start or end is out of sight. Scrolling on
  // every step moved the page although everything already fitted.
  function reveal(el, whole = false) {
    if (!el?.getBoundingClientRect) return;
    const view = el.ownerDocument?.defaultView || window;
    const { top, bottom } = el.getBoundingClientRect();
    const margin = parseFloat(view.getComputedStyle?.(el).scrollMarginTop) || 0;
    if (top < margin - 1 && view.scrollY > 0 || whole && bottom > view.innerHeight) el.scrollIntoView?.({ block: 'start' });
  }
  function followTask(slot) {
    focusOn(slot, '.cp-step.is-open .cp-step-toggle, .cp-finished');
  }
  // List mutations synchronously notify the other views. Redraw this one
  // only once, after updating its search and focus state.
  function updatePlan(callback) {
    updating = true;
    try { return callback(); }
    finally { updating = false; }
  }
  async function copyFoundation(button) {
    const { quickCopy, copyLine, source } = button.dataset;
    button.disabled = true;
    let ok = false;
    try { ok = await window.CodeWikiFoundation.copyPlannerCode(quickCopy || source, copyLine); }
    catch { /* Keep the original line number and allow retry. */ }
    if (copyLine) button.classList.toggle('is-copied', ok);
    else button.textContent = ok ? '복사됨' : '복사 실패';
    setTimeout(() => {
      if (copyLine) button.classList.remove('is-copied');
      else button.textContent = '복사';
      button.disabled = false;
    }, 1300);
  }
  function mount(slot) {
    draw(slot);
    function redrawSearch() {
      draw(slot);
      focusOn(slot, '.cp-road h2[tabindex], .dp-search-input');
    }
    function handleRoad(control) {
      const { road: operation, value } = control.dataset;
      const previous = road.selected();
      updatePlan(() => road.progress(lists.plan(), operation, value));
      draw(slot);
      if (operation === 'pick' || operation === 'group') {
        focusOn(slot, operation === 'pick' ? '.cp-road-detail h2' : '[data-road="group"][aria-pressed="true"]');
        reveal(slot.querySelector('.cp-road'));
      } else if (operation === 'back') focusOn(slot, `[data-road="pick"][data-value="${previous}"]`);
      else if (operation === 'next') {
        const next = slot.querySelector('.cp-road-step.is-open [data-road="toggle"]');
        if (next) { next.focus({ preventScroll: true }); reveal(next.closest('.cp-road-step'), true); }
        else focusOn(slot, '.cp-road-status');
      } else if (operation === 'save') focusOn(slot, '.cp-road-detail [data-show], [data-road="save"]');
      else focusOn(slot, `[data-road="${operation}"][data-value="${value}"]`);
    }
    slot.onchange = ({target}) => {
      if (target.dataset?.road === 'check') handleRoad(target);
    };
    function enterProgram(program) {
      if (pendingWiki && !catalogs[program].paths.has(pendingWiki.id)) return false;
      const keepQuery = !pendingWiki && !lists.plan()?.items.length && query;
      const ready = updatePlan(() => {
        if (!lists.chooseProgram(program)) return false;
        if (pendingWiki) lists.addGoal(pendingWiki.id, pendingWiki.displayLabel || pendingWiki.label);
        return true;
      });
      if (!ready) return false;
      preparation?.reset(pendingWiki ? 'actions' : undefined);
      directInput = false;
      mapScope = pendingWiki = programPickerMode = null;
      catalogOpen = false;
      if (program !== scope) {
        road?.reset();
        activeList = planKey(lists.plan());
        changeQuery(keepQuery || '', program);
        restoreStep(null);
      }
      if (standaloneHost && window.history?.replaceState) window.history.replaceState(null, '', '#' + program);
      redrawSearch();
      return true;
    }
    slot.oninput = event => {
      if (!event.target?.classList?.contains('dp-search-input')) return;
      changeQuery(event.target.value);
      remember();
      const box = slot.querySelector('.dp-search-results');
      if (box) box.innerHTML = renderMatches(lists.plan());
      const clearBtn = slot.querySelector('.dp-search-clear');
      if (clearBtn) clearBtn.hidden = !query;
    };
    slot.onkeydown = event => {
      if (event.key === 'Enter' && event.target?.classList?.contains('dp-search-input') &&
          (event.isComposing || event.keyCode === 229 || event.repeat)) event.preventDefault();
    };
    slot.onsubmit = event => {
      if (!event.target?.classList?.contains('dp-search')) return;
      event.preventDefault();
      // Submitting a personal task is not a search. Keep the exact value
      // local and never substitute a suggestion or send it to the search log.
      const value = event.target.querySelector?.('.dp-search-input')?.value ?? query;
      if (!value.trim() || !updatePlan(() => lists.addText(value))) return;
      changeQuery('');
      redrawSearch();
      remember();
    };
    slot.onclick = event => {
      if (event.target.closest('.cp-concept a')?.tagName === 'A') {
        recordSearch();
        return;
      }
      const button = event.target.closest('button');
      if (!button || button.disabled || !slot.contains(button)) return;
      const { go, action, remove, show, editGoal, sample, addTopic, scope: selectedScope } = button.dataset;
      const { card, more, quickCopy, copyStep } = button.dataset;
      if (button.dataset.prep && preparation) {
        const { prep, value } = button.dataset;
        if (prep === 'prepare' || prep === 'actions') road.choose(undefined);
        updatePlan(() => preparation.progress(lists.plan(), prep, value));
        redrawSearch();
        reveal(slot.querySelector('.cp-road'));
        remember();
        return;
      }
      if (button.dataset.road) return handleRoad(button);
      if (action === 'alv-guide') return lists.startAlv();
      if (action === 'direct-input' || action === 'actions') {
        directInput = action === 'direct-input';
        if (!directInput) changeQuery('');
        redrawSearch();
        return;
      }
      if (card !== undefined || action === 'compare-code' || action === 'original-code') {
        if (card !== undefined) {
          const i = Number(card);
          if (!cards[i]) return;
          resultsView.open = resultsView.open === i && !resultsView.compare ? -1 : i;
        }
        resultsView.compare = action === 'compare-code';
        const box = slot.querySelector('.dp-search-results');
        box.innerHTML = renderMatches(lists.plan());
        const title = box.querySelector(`[data-card="${card ?? resultsView.open}"]`);
        title?.focus?.({ preventScroll: true });
        reveal(title?.closest('h3'));
        return;
      }
      if (['tasks', 'documents', 'related'].includes(more)) {
        const start = resultsView[more];
        resultsView[more] += pageSize;
        const position = resultPosition(slot);
        const box = slot.querySelector('.dp-search-results');
        box.innerHTML = renderMatches(lists.plan());
        restoreResults(slot, position);
        const next = more === 'related' ? box.querySelectorAll('[data-sample]')[start] :
          box.querySelector(`[data-card="${start + (more === 'documents' ? taskCount : 0)}"]`);
        next?.focus?.({ preventScroll: true });
        return;
      }
      if (quickCopy || button.dataset.copyLine) return copyFoundation(button);
      if (copyStep !== undefined || button.dataset.prepCopy) {
        button.disabled = true;
        const finish = ok => {
          button.textContent = ok ? '복사됨' : '복사 실패';
          setTimeout(() => { button.textContent = '복사'; button.disabled = false; }, 1300);
        };
        // Copy the original source only, never the line numbers or HTML.
        const source = button.dataset.prepCopy ? preparation.source(lists.plan(), button.dataset.prepCopy)
          : currentGuide().showing?.steps[Number(copyStep)]?.syntax;
        if (source) window.CodeWikiLearning.copyText(source).then(finish, () => finish(false));
        else finish(false);
        return;
      }
      if (show !== undefined) return lists.showGoal(Number(show));
      if (editGoal !== undefined) return lists.editGoal(Number(editGoal));
      if (action === 'find') {
        recordSearch();
        const results = slot.querySelector('.dp-search-results');
        results?.querySelector?.('.cp-quick h3, [data-add-topic]:not(:disabled), a, [data-action="browse"]')?.focus?.();
      } else if (action === 'start') {
        if (catalogOpen) {
          catalogOpen = false;
          draw(slot);
        }
        if (checklistStep.openPart === '' || checklistStep.openTask === '') restoreStep(null);
        lists.startChecklist();
      } else if (action === 'change-program') {
        return changeProgram();
      } else if (action === 'cancel-wiki' && pendingWiki) {
        mapScope = null;
        programPickerMode = null;
        catalogOpen = true;
        pendingWiki = null;
        draw(slot);
        focusOn(slot, '.dp-node h2');
      } else if (selectedScope && Object.hasOwn(scopeLabels, selectedScope)) {
        if (!enterProgram(selectedScope)) return;
      } else if (action === 'browse' || (go && catalogs[scope].paths.get(go)?.at(-1)?.children)) {
        if (go === 'root') {
          catalogOpen = false;
          draw(slot);
          focusOn(slot, '.dp-node h2');
          remember();
          return;
        }
        if (!go && !matches.length) recordSearch();
        catalogOpen = true;
        current = go || (scope === 'report' ? 'report' : scope === 'screen' ? 'dynpro' : 'root');
        draw(slot);
        focusOn(slot, '.dp-node h2');
      } else if (action === 'close-catalog') {
        catalogOpen = false;
        directInput = false;
        draw(slot);
        focusOn(slot, scope === 'all' ? '.dp-node h2' : '.cp-road h2[tabindex], .dp-search-input');
      } else if (sample || action === 'clear-query') {
        changeQuery(sample || '');
        redrawSearch();
      } else if (byId.has(addTopic) || action === 'add-all') {
        if (scope === 'all') {
          const topic = byId.get(addTopic);
          if (topic?.source !== 'wiki-auto') return;
          pendingWiki = topic;
          catalogOpen = false;
          programPickerMode = 'start';
          draw(slot);
          focusOn(slot, '.dp-node h2');
          remember();
          return;
        }
        const topics = addTopic ? [byId.get(addTopic)] : matches;
        const repeat = !catalogOpen && !!addTopic && matches.includes(byId.get(addTopic));
        const position = resultPosition(slot);
        const added = updatePlan(() => lists.addGoals(topics, repeat));
        if (catalogOpen) {
          // Stay on this branch. The newly added option is now disabled.
          draw(slot);
          const next = slot.querySelector(`[data-add-topic="${addTopic}"] ~ .dp-option:enabled`)
            || slot.querySelector('.dp-choices .dp-option:enabled, .cp-basket [data-action="start"]');
          next?.focus?.({ preventScroll: true });
        } else {
          recordSearch(added);
          // Keep even a one-result query ready for consecutive additions.
          draw(slot);
          restoreResults(slot, position);
          slot.querySelector(addTopic ? `[data-add-topic="${addTopic}"]` : '.dp-search-input')?.focus?.({preventScroll: true});
        }
      } else if (remove !== undefined) {
        const item = lists.plan()?.items.find(g => g.index === Number(remove));
        if (!item || ((counter(item.tasks) || item.tasks.some(t => t.key.startsWith('extra-'))) &&
          !confirm('‘' + item.text + '’의 진행 기록과 직접 추가한 항목도 삭제됩니다. 할 일에서 뺄까요?'))) return;
        updatePlan(() => lists.removeGoal(item.index));
        draw(slot);
        focusOn(slot, catalogOpen ? '.dp-node h2' : '.cp-road h2[tabindex], .dp-search-input');
      }
      remember();
    };
  }
  function refreshPlan() {
    if (updating) return;
    const plan = lists.plan();
    if (!plan) {
      resumePending = true;
      resetPlanner();
    }
    const slot = standaloneHost && !standaloneHost.hidden ? standaloneHost :
      pageEl && isPageOpen() ? pageEl : document.querySelector?.(selector);
    if (!slot) return;
    // A side-panel edit or another tab may update the plan during a search.
    // Keep a manually opened step and the text caret, but never switch focus
    // away from a checklist input.
    const field = document.activeElement;
    const restore = field?.classList?.contains('dp-search-input') && slot.contains(field);
    const range = restore && [field.selectionStart, field.selectionEnd];
    const position = resultPosition(slot);
    draw(slot, plan);
    restoreResults(slot, position);
    if (restore) {
      const input = slot.querySelector('.dp-search-input');
      input?.focus?.({ preventScroll: true });
      input?.setSelectionRange?.(...range);
    }
  }
  window.addEventListener('cw:planchange', refreshPlan);
  (window.WIKI_WIDGETS ||= {})['development-planner'] = mount;
  setUser(window.CodeWikiAuth?.getCurrentUser?.() || null);
  const initial = document.querySelector?.(selector);
  if (initial) mount(initial);
})();
