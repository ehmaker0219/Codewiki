/* One tree for choosing goals. The checklist owns all per-user data and progress. */
(() => {
  'use strict';
  const guide = window.CodeWikiExamGuidance;
  const lists = window.CodeWikiExamChecklist;
  const searches = window.CodeWikiPlannerSearchLog;
  const esc = window.CodeWikiLearning.escape;
  const byId = new Map(guide.topics.map(t => [t.id, t]));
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
    ask('report', 'Report Program', '조건에 맞는 데이터를 조회하고 계산해서 표로 보여줘요.', '어떤 작업부터 할까요?', [
      goal('report-start', 'Program 만들기', '실습 Package에서 생성하고 첫 실행까지'),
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
          goal('aggregate', '고객별로 각 예약을 분기에 나눠요', 'LOOP · WHERE · CASE · ADD')
        ]),
        goal('calculate', '각 행의 비율 계산하기', 'LOOP · MODIFY'),
        goal('api', '거리를 마일로 변환하기', 'Function Module · 단위 변환'),
        goal('condition', '합계에 따라 등급 정하기', 'IF · ELSEIF · MODIFY'),
        goal('lookup', '다른 목록에서 한 건 찾기', 'READ TABLE · WITH KEY'),
        goal('domain', '코드 대신 설명 표시하기', 'GET_DOMAIN_VALUES')
      ]),
      goal('salv', '결과를 표로 출력하기', 'CL_SALV_TABLE · 열 너비 조정')
    ]),
    ask('dynpro', 'Screen Program', '화면을 만들고 사용자의 선택에 따라 데이터와 동작을 바꿔요.', '화면에서 무엇을 하고 싶나요?', [
      goal('screen-start', 'Program과 첫 화면 만들기', 'Module Pool · Screen 0100'),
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
        goal('screen-tabs-default', '처음 보여줄 탭 지정하기', 'ACTIVETAB · 두 번째 탭 예시')
      ])
    ]),
    ...(wikiRootBranch ? [wikiRootBranch] : [])
  ]);
  const paths = new Map();
  function index(node, ancestors) {
    const path = [...ancestors, node];
    paths.set(node.id, path);
    node.children?.forEach(child => index(child, path));
  }
  index(tree, []);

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
    { title: 'TOP Include', where: 'SE80 · TOP Include (MZ...TOP)', tcode: 'MZ...TOP', when: 'SE51 Layout 열기 전 필수! — 화면 변수·CONTROLS·OK_CODE 선언 후 반드시 먼저 Activate', tone: 'top' },
    { title: 'Screen · Layout', where: 'SE51 · Screen Attributes · Element List · Layout(F6)', tcode: 'SE51 · F6', when: 'TOP Activate 직후 — Attributes/OK_CODE 입력 → Get from Dictionary → Get from Program 배치', tone: 'screen' },
    { title: 'GUI Status', where: 'O01 Include · SET PF-STATUS', tcode: 'SE41', when: 'STATUS_0100에 작성한 이름을 더블클릭해 GUI Status를 만들고 Activate하세요.', tone: 'gui' },
    { title: 'Flow Logic', where: 'Screen · Flow Logic', tcode: 'SE51 · Flow Logic', when: 'Layout을 준비하고 PBO와 PAI에 MODULE을 적은 뒤 이름을 더블클릭하세요.', tone: 'flow' },
    { title: 'O01 · PBO', where: 'SE80 · O01 Include (MZ...O01 · OUTPUT)', tcode: 'MZ...O01', when: '화면을 사용자에게 띄우기 직전 실행 — SET PF-STATUS/TITLEBAR·ACTIVETAB·LOOP AT SCREEN 작성', tone: 'pbo' },
    { title: 'I01 · PAI', where: 'SE80 · I01 Include (MZ...I01 · INPUT)', tcode: 'MZ...I01', when: '유저 액션 직후 실행 — save_ok = ok_code → CLEAR ok_code → CASE·SELECT·POPUP 처리', tone: 'pai' },
    { title: '실행 확인', where: 'SE80 전체 Activate · SE93 / F8 테스트', tcode: 'SE80 · SE93 · F8', when: '마지막 단계 — 최상위 Program 우클릭 전체 동시 Activate 후 실제 화면·경계값 검증', tone: 'run' },
    { title: '직접 추가', where: '사용자 추가 작업', tcode: 'Custom', when: '진행 중 함께 점검할 개인 체크 항목', tone: 'prep' }
  ];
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
      if (['before', 'localBefore', 'paiBefore', 'editModule', 'iconFlow', 'tabInit'].includes(key)) return 'SE51 · Flow Logic · PBO';
      if (['after', 'localAfter', 'paiAfter', 'fieldCheck', 'chainFlow', 'exitLink', 'confirmExitFlow'].includes(key)) return 'SE51 · Flow Logic · PAI';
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
        if (/^(Exclude Ranges|다른 탭을)/.test(text)) return 15;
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
    ['reportPackage', -40], ['reportType', -30], ['reportSave', -20], ['reportName', -10],
    ['pool', -100], ['o01', -80], ['i01', -70], ['formInclude', -60],
    ['command', -20], ['saveOk', -10], ['activate', 100], ['subScreens', -15], ['tabLayout', -10],
    ['create0100', -60], ['screen', -50], ['ok', -40], ['dictFirst', -30], ['fields', -20], ['transaction', 100],
    ['before', -60], ['localBefore', -50], ['paiBefore', -50], ['editModule', -50], ['tabInit', -50],
    ['exitLink', -40], ['confirmExitFlow', -40], ['paiAfter', -30], ['after', 50], ['modules', 100],
    ['status', -50], ['exitCode', -50], ['keep', -20], ['clear', -10], ['active', -50], ['launch', -40],
    ['destination', 10], ['modalCreate', 10], ['closeModal', 20],
    ['reportCheck', -50], ['reportRun', -40]
  ]);
  function taskOrder(t) {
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
  function orderedTasks(items) {
    const unique = new Map();
    const ids = new Set(items.map(item => item.topic));
    const report = window.CodeWikiExamWorkflows.reportPlan(ids);
    const dictionaryFirst = ids.has('screen-fields');
    for (const goal of items) for (const task of goal.tasks) {
      const id = lists.taskID(goal.topic, task.key);
      if (!unique.has(id)) {
        const st = stageOf(goal.topic, task);
        // Keep a wiki Screen procedure in its authored order when it moves
        // between Layout, TOP and Flow Logic several times.
        const topic = byId.get(goal.topic);
        const procedure = topic?.course === 'BC410' && st !== 16;
        const earlyLayout = dictionaryFirst && ['create0100', 'screen', 'dictFirst'].includes(task.key);
        const part = procedure ? goal.topic : earlyLayout ? 'dictionary' : String(st);
        const rank = procedure ? topic.wikiStage + 0.5 : earlyLayout ? 8.5 : st;
        unique.set(id, { ...task, id, stage: st, part, rank, report, where: taskLocation(task, st),
          when: taskTiming(task, st), goal, owners: [] });
      }
      unique.get(id).owners.push(goal.topic);
    }
    const rows = Array.from(unique.values()).sort((a,b) => a.rank - b.rank || taskOrder(a) - taskOrder(b));
    // Track prerequisite work per goal, including shared steps and the
    // actual input table for SALV. Undo never clears later saved checks.
    const firstPending = new Map();
    rows.forEach((row, index) => {
      row.index = index;
      row.uses = row.owners.length;
      if (row.stage === 16) return;
      const dependsOn = row.owners.slice();
      if (row.goal.topic === 'salv' && row.stage >= 2 && report.producer) dependsOn.push(report.producer);
      if (row.goal.topic === 'select' && row.stage >= 2 && report.dates) dependsOn.push('options');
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
  const shellEl = document.getElementById?.('appShell') || null;
  let allowedUser = false;
  let pageMounted = false;
  let standaloneHost = null;
  let current = 'root', query = '', catalogOpen = false;
  let activeList, openPart = null, openTask = null, collecting = null, updating = false;
  const scopeLabels = { all: '전체', report: 'Report Program', screen: 'Screen Program' };
  const scopeFromHash = () => ['#report', '#screen'].includes(window.location?.hash) ? window.location.hash.slice(1) : 'all';
  let matches = [], concepts = [], scope = 'all';
  function changeQuery(value, nextScope = scope) {
    if (query === value && nextScope === scope) return;
    query = value;
    scope = nextScope;
    const term = query.trim();
    const destinations = new Set();
    concepts = (term ? window.CodeWikiPlannerConcepts?.search(term, scope) || [] : []).filter(({link}) => {
      const route = [link.docId, link.tab, link.mode, link.term].join('|');
      if (destinations.has(route) || !guide.documentLink(link)) return false;
      destinations.add(route);
      return true;
    }).slice(0, 3);
    // The log stores up to eight displayed results, including reading-only hits.
    matches = term ? (guide.matchAll?.(term, scope) || []).slice(0, 8 - concepts.length) : [];
    searches?.reset();
  }
  function recordSearch(added) {
    searches?.record(query, [...matches, ...concepts], added);
  }
  function resetPlanner() {
    current = 'root';
    changeQuery('', 'all');
    openPart = openTask = collecting = null;
    activeList = undefined;
    catalogOpen = false;
  }
  const isPageOpen = () => Boolean(allowedUser && typeof window !== 'undefined' && window.location?.hash === '#planner');
  function canUsePlanner(user) {
    if (!user) return false;
    if (user.role === 'student' && user.status === 'approved') return true;
    return Boolean(user.role === 'admin' && window.CodeWikiAuth?.isAdminPreviewMode?.());
  }
  function routePage() {
    if (!pageEl) return;
    const open = isPageOpen();
    const entering = open && pageEl.hidden;
    pageEl.hidden = !open;
    shellEl?.classList?.toggle?.('planner-hidden', open);
    triggerEl?.classList?.toggle?.('active', open);
    brandHomeEl?.classList?.toggle?.('is-inactive', open);
    if (open) triggerEl?.setAttribute?.('aria-current', 'page');
    else triggerEl?.removeAttribute?.('aria-current');
    if (!open) return;
    window.CodeWikiBoard?.closeIfActive?.();
    window.CodeWikiAdminMembers?.leave?.();
    window.CodeWikiStudy?.leave?.();
    window.CodeWikiMentoring?.leave?.();
    window.CodeWikiFoundation?.leave?.();
    window.CodeWikiFiStudy?.leave?.();
    window.CodeWikiObjectGame?.leave?.();
    window.CodeWikiKnowledgeMap?.leave?.();
    window.CodeWikiApp?.clearDocumentSelection?.();
    window.CodeWikiApp?.setPageTitle?.('코드플래너');
    document.getElementById?.('quizModeBtn')?.classList?.add?.('hidden');
    if (!pageMounted) {
      mount(pageEl);
      pageMounted = true;
    } else {
      draw(pageEl);
    }
    if (entering) pageEl.scrollIntoView?.({ block: 'start', behavior: 'auto' });
  }
  function setUser(user) {
    const wasAllowed = allowedUser;
    const changed = searches?.setUser(user);
    allowedUser = canUsePlanner(user);
    if (changed || !allowedUser) resetPlanner();
    if (triggerEl) triggerEl.hidden = !allowedUser;
    if (!allowedUser) {
      pageMounted = false;
      if (pageEl) {
        pageEl.hidden = true;
        pageEl.innerHTML = '';
      }
      shellEl?.classList?.remove?.('planner-hidden');
      triggerEl?.classList?.remove?.('active');
      triggerEl?.removeAttribute?.('aria-current');
      brandHomeEl?.classList?.remove?.('is-inactive');
      if ((user || wasAllowed) && window.location?.hash === '#planner') {
        try {
          history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
        } catch {}
      }
      return;
    }
    routePage();
  }
  function openPlanner() {
    if (!allowedUser) return;
    if (window.location?.hash !== '#planner') window.location.hash = '#planner';
    else routePage();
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
    if (changed) resetPlanner();
    const isNew = standaloneHost !== el;
    standaloneHost = el;
    if (isNew || changed) changeQuery('', scopeFromHash());
    if (isNew) mount(el);
    else draw(el);
  }
  function unmountStandalone() {
    standaloneHost = null;
    searches?.setUser(null);
    resetPlanner();
  }
  triggerEl?.addEventListener?.('click', event => {
    if (!allowedUser) {
      event.preventDefault?.();
      return;
    }
    const href = triggerEl.getAttribute?.('href') || '';
    if (href === '#planner' && window.location?.hash === '#planner') {
      event.preventDefault?.();
      routePage();
    }
  });
  window.addEventListener('hashchange', () => {
    if (!standaloneHost) return routePage();
    changeQuery(query, scopeFromHash());
    draw(standaloneHost);
  });
  window.CodeWikiPlanner = { tree, orderedTasks, stageMeta, mount, mountStandalone, unmountStandalone, setUser, open: openPlanner, leave: leavePlanner };
  const art = {
    tree: '<path d="M12 8v4m-7 4v-4h14v4"/><rect x="9" y="2" width="6" height="6" rx="2"/><rect x="2" y="16" width="6" height="6" rx="2"/><rect x="16" y="16" width="6" height="6" rx="2"/>',
    list: '<path d="m3 6 2 2 4-4m-6 9 2 2 4-4m-6 9 2 2 4-4M13 6h8m-8 7h8m-8 7h8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    close: '<path d="M6 6l12 12M6 18 18 6"/>',
    back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
    check: '<path d="m4 13 5 5L20 6"/>',
  };
  const icon = name => `<svg aria-hidden="true" class="dp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${art[name]}</svg>`;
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
    const root = node === tree;
    return `<div class="dp-choices${root ? ' dp-start' : ''}">${node.children.map((child,i) => {
      const added = plan?.items.some(g => g.topic === child.id);
      const action = child.topic ? `data-add-topic="${esc(child.id)}" ${added || !plan ? 'disabled' : ''}` : `data-go="${esc(child.id)}"`;
      return `<button type="button" class="dp-option dp-${esc(child.id)}" ${action}>
        ${root ? illustration(child.id) : `<span class="dp-num">${added ? icon('check') : String(i+1).padStart(2,'0')}</span>`}
        <span class="dp-copy"><strong>${esc(child.label)}</strong><span>${esc(child.note)}</span></span>
        ${child.topic ? `<span class="dp-start-link">${added ? '담김' : '+ 담기'}</span>` : icon('right')}
      </button>`;
    }).join('')}</div>`;
  }

  const counter = tasks => tasks.filter(t => t.done).length;
  function stepGuide(row) {
    const topic = byId.get(row.goal.topic);
    if (!topic || row.stage === 16) return {};
    const workflows = window.CodeWikiExamWorkflows;
    const guideFor = topic.source === 'wiki-auto' ? window.CodeWikiPlannerWikiSync.wikiStep
      : topic.id.startsWith('screen') ? workflows.screenStep : workflows.reportStep;
    return guideFor?.(topic, row, row.stage, row.report) || {};
  }
  function stepTitle(row, info) {
    const cut = row.text.indexOf('? ');
    return info.title || (row.stage === 16 || cut < 0 ? row.text : row.text.slice(0, cut + 1));
  }
  function stepLinks(row) {
    if (row.stage === 16) return '';
    const topic = byId.get(row.goal.topic);
    const doc = topic.groups.find(g => g.title === row.group)?.doc;
    const refs = [...(topic.links || [])];
    const ref = doc && refs.findIndex(l => l.docId === doc[0] && l.term === doc[2]);
    if (ref > 0) refs.unshift(...refs.splice(ref, 1));
    const links = refs.map(guide.documentLink).filter(Boolean);
    if (!links.length) return '';
    if (links.length === 1) return `<div class="dp-stage-links">${links[0]}</div>`;
    return `<details class="dp-stage-links"><summary>관련 문서 ${links.length}개</summary><div>${links.join('')}</div></details>`;
  }

  function renderStep(row, tasks, expanded, next) {
    const info = stepGuide(row);
    const title = stepTitle(row, info);
    const before = tasks[row.before];
    const blocked = before && !row.done;
    const owner = row.goal.index;
    const instruction = info.instruction || (row.stage !== 16 && row.text.includes('? ') ? row.text.slice(row.text.indexOf('? ') + 2) : '');
    const code = info.code ? `<div class="dp-code"><div><strong>작성할 코드</strong>
      <button type="button" data-action="copy">복사</button></div><pre tabindex="0"><code>${esc(info.code)}</code></pre></div>` : '';
    const label = row.uses > 1 ? `공통 준비 · 할 일 ${row.uses}개` : row.goal.text;
    return `<li class="cp-step${expanded ? ' is-open' : ''}${row.done ? ' is-done' : ''}" ${row === next ? 'aria-current="step"' : ''}>
      <div class="cp-step-line">
        <input type="checkbox" data-key="${esc(row.key)}" data-owner="${owner}" aria-label="${esc(title)}" ${row.done ? 'checked' : ''} ${blocked ? 'disabled title="먼저 확인할 항목이 있어요"' : ''}>
        <button type="button" class="cp-step-toggle" data-step="${row.index}" aria-expanded="${expanded}">
          <span>${esc(title)}</span>${icon('right')}
        </button>
      </div>
      ${expanded ? `<div class="cp-step-detail">
        ${blocked ? `<button type="button" class="cp-before" data-jump="${before.index}"><b>먼저 확인</b> ${esc(stepTitle(before, stepGuide(before)))} ${icon('arrow')}</button>` : ''}
        ${row.stage !== 16 ? `<dl class="cp-context">
          <div><dt>위치</dt><dd>${esc(info.where || row.where)}</dd></div>
          ${row.goal.topic.startsWith('wiki-') ? '' : `<div><dt>시점</dt><dd>${esc(row.when)}</dd></div>`}
        </dl>` : ''}
        ${instruction && instruction !== title ? `<p>${esc(instruction)}</p>` : ''}
        ${code}
        ${info.check ? `<p class="cp-check"><b>확인</b> ${esc(info.check)}</p>` : ''}
        <div class="cp-step-footer">
          ${!row.done && !blocked ? `<button type="button" class="cp-primary" data-action="step-done" data-task="${esc(row.key)}" data-owner="${owner}">
            ${tasks.some(t => !t.done && t !== row) ? '완료하고 다음' : '마지막 항목 완료'} ${icon('check')}</button>` : ''}
          ${row.stage === 16 ? `<button type="button" class="cp-browse-link" data-show="${owner}">세부 작업 추가</button>` : stepLinks(row)}
        </div>
        ${row.key !== 'direct' && (row.uses > 1 || tasks.some(t => t.goal.topic !== row.goal.topic)) ? `<small class="cp-step-goal">${esc(label)}</small>` : ''}
      </div>` : ''}
    </li>`;
  }
  const warning = plan => plan?.warning ? `<p class="cp-warning" role="alert">${esc(plan.warning)}</p>` : '';

  function renderChecklistTool(plan) {
    const tasks = orderedTasks(plan.items);
    const next = tasks.find(row => !row.done);
    const done = counter(tasks);
    const parts = new Map();
    for (const row of tasks) {
      if (!parts.has(row.part)) parts.set(row.part, []);
      parts.get(row.part).push(row);
    }
    // null follows the saved cursor, '' explicitly collapses the current view.
    const part = openPart === '' || parts.has(openPart) ? openPart : next?.part;
    const rows = parts.get(part) || [];
    const selected = openTask === '' ? null : rows.find(t => t.id === openTask) || rows.find(t => !t.done) || rows[0];
    const name = plan.items.length === 1 ? plan.items[0].text : `할 일 ${plan.items.length}개`;
    return `<section class="cp-tool" aria-label="작업 체크리스트">
      <div class="cp-tool-head">
        <div><span class="cp-list-name">${esc(plan.title)} · 체크리스트</span><h1>${esc(name)}</h1></div>
        <button type="button" class="cp-back-btn" data-action="edit">${icon('plus')} 할 일 편집</button>
      </div>
      <div class="cp-progress-row"><progress class="cp-progress" value="${done}" max="${tasks.length || 1}" aria-label="체크리스트 진행률"></progress>
        <strong role="status">${done} / ${tasks.length} 완료</strong>
      </div>
      ${warning(plan)}
      ${!next ? `<div class="cp-finished" tabindex="-1">${icon('check')} 체크리스트를 모두 마쳤어요.</div>`
        : selected !== next ? `<button type="button" class="cp-resume" data-action="resume">다음 할 일로 이동 ${icon('arrow')}</button>` : ''}
      ${Array.from(parts, ([key, lines], seq) => {
        const first = lines[0];
        const meta = stageMeta[first.stage];
        const title = key === 'dictionary' ? 'Screen · Dictionary 필드 배치' : key === first.goal.topic ? first.goal.text : meta.title;
        const complete = counter(lines);
        const expanded = key === part;
        return `<section class="cp-part dp-tone-${meta.tone}${expanded ? ' is-open' : ''}${complete === lines.length ? ' is-done' : ''}">
          <h2><button type="button" data-part="${esc(key)}" aria-expanded="${expanded}">
            <span class="cp-part-num">${complete === lines.length ? icon('check') : seq + 1}</span>
            <span>${esc(title)}</span><small>${complete} / ${lines.length}</small>${icon('right')}</button></h2>
          ${expanded ? `<ul>${lines.map(row => renderStep(row, tasks, row === selected, next)).join('')}</ul>` : ''}
        </section>`;
      }).join('')}
    </section>`;
  }

  function basket(plan) {
    const items = plan?.items || [];
    const started = items.some(item => counter(item.tasks));
    if (!items.length) return warning(plan);
    return `<section class="cp-basket" aria-label="담은 할 일">
      <div class="cp-basket-head"><h2 aria-live="polite">담은 할 일 ${items.length}개</h2>
        <button type="button" class="cp-primary" data-action="start">${started ? '체크리스트로 돌아가기' : '체크리스트 시작'} ${icon('arrow')}</button>
      </div>
      <div class="cp-tags">${items.map(item => `<span class="cp-tag">
        <span>${esc(item.text)}</span><button type="button" class="cp-tag-remove" data-remove="${item.index}" aria-label="${esc(item.text)} 빼기">${icon('close')}</button>
      </span>`).join('')}</div>
      ${warning(plan)}
    </section>`;
  }

  function renderMatches(plan) {
    if (!query.trim()) {
      const samples = scope === 'screen' ? ['입력칸 배치', '버튼으로 화면 이동', '탭 전환']
        : scope === 'report' ? ['기간 입력', '여러 Table 연결', '결과를 표로 출력'] : ['기간 입력', '입력칸 배치', '결과를 표로 출력'];
      return `<div class="cp-samples">${samples.map(sample =>
        `<button type="button" data-sample="${sample}">${sample}</button>`).join('')}
        <button type="button" data-action="browse">전체 할 일 보기 ${icon('right')}</button></div>`;
    }
    const reading = concepts.length ? `<details class="cp-reading" ${matches.length ? '' : 'open'}>
      <summary>코드위키에서 읽기 · ${concepts.length}개</summary>
      ${concepts.map(c => `<div class="cp-concept">
        <span class="dp-match-kind dp-kind-${c.scope}">${c.scope === 'screen' ? 'Screen' : 'Report'} ${esc(c.step)}</span>
        <div>${guide.documentLink(c.link)}<small>${esc(c.label)}</small></div>
      </div>`).join('')}
    </details>` : '';
    if (!matches.length) return `<div class="dp-matches">
      <div class="dp-matches-head">Enter를 누르면 입력한 그대로 담겨요.
        <button type="button" class="cp-browse-link" data-action="browse">전체 할 일 보기</button></div>${reading}</div>`;
    const added = new Set((plan?.items || []).map(g => g.topic));
    const pending = matches.filter(t => !added.has(t.id));
    function result(t) {
      const kind = t.source === 'wiki-auto' ? 'wiki' : t.id.startsWith('screen') ? 'screen' : 'report';
      return `<button type="button" class="dp-match-card" data-add-topic="${esc(t.id)}" ${added.has(t.id) || !plan ? 'disabled' : ''}>
        <span class="dp-match-kind dp-kind-${kind}">${esc(t.course || (kind === 'screen' ? 'Screen' : 'Report'))}</span>
        <strong>${esc(t.displayLabel || t.label)}</strong><span class="dp-match-add">${added.has(t.id) ? '담김' : '+ 담기'}</span>
      </button>`;
    }
    return `<div class="dp-matches">
      <div class="dp-matches-head"><strong>담을 수 있는 할 일 ${matches.length}개</strong>
        ${pending.length > 1 && matches.length <= 3 && plan ? `<button type="button" class="dp-add-all" data-action="add-all">${icon('plus')} ${pending.length}개 모두 담기</button>` : ''}
      </div>
      ${matches.slice(0, 3).map(result).join('')}
      ${matches.length > 3 ? `<details class="cp-more"><summary>다른 할 일 ${matches.length - 3}개 보기</summary>${matches.slice(3).map(result).join('')}</details>` : ''}
      ${reading}
    </div>`;
  }

  function renderSearchBar(plan) {
    return `<form class="cp-search-bar dp-search" role="search" aria-label="할 일 검색">
      <div class="cp-lead">
        <p class="cp-intro">하고 싶은 일을 담으면 준비부터 실행까지 순서대로 안내해요.</p>
        <div class="cp-scope" role="group" aria-label="검색 범위">
          ${Object.entries(scopeLabels).map(([key,label]) => `<button type="button" data-scope="${key}" aria-pressed="${key === scope}">${label}</button>`).join('')}
        </div>
      </div>
      <div class="cp-pill">
        <button type="button" data-action="find" aria-label="추천 검색" title="추천 검색">${icon('search')}</button>
        <input type="search" class="dp-search-input" value="${esc(query)}"
          placeholder="${scope === 'screen' ? '예) 버튼을 눌러 다른 화면을 열고 싶어요' : '예) 기간을 입력하고 결과를 표로 출력하고 싶어요'}"
          aria-label="할 일 입력 · Enter로 그대로 담기" enterkeyhint="done" autocomplete="off" />
        <button type="button" class="dp-search-clear" data-action="clear-query" aria-label="입력 지우기" ${query ? '' : 'hidden'}>${icon('close')}</button>
        <button type="submit" class="cp-go-btn" aria-label="입력한 그대로 담기" title="입력한 그대로 담기 (Enter)">${icon('plus')}</button>
      </div>
      <div class="dp-search-results" aria-live="polite">${renderMatches(plan)}</div>
    </form>`;
  }

  function renderCatalog(plan) {
    const path = paths.get(current);
    const node = path.at(-1);
    return `<section class="cp-catalog-view" aria-label="할 일 찾기">
      <div class="cp-catalog-bar">
        <button type="button" class="cp-back-btn" data-action="close-catalog">${icon('back')} 검색으로 돌아가기</button>
        <small>할 일 ${guide.topics.length}개</small>
      </div>
      <div class="cp-catalog-body">
        ${node === tree ? '' : `<nav class="dp-path" aria-label="선택 경로">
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
  function draw(slot) {
    const plan = lists.plan();
    if (activeList !== plan?.active) {
      if (activeList !== undefined) resetPlanner();
      activeList = plan?.active;
    }
    const items = plan?.items || [];
    if (!items.length) collecting = true;
    if (collecting === null) collecting = !items.some(item => counter(item.tasks));
    if (catalogOpen) {
      slot.innerHTML = `<section class="dp-wrap cp-wrap cp-catalog">${renderCatalog(plan)}${basket(plan)}</section>`;
    } else if (collecting) {
      // The form is replaced on each edit. Animate from its last visible position
      // so the first addition and the final removal also work mid-transition.
      const previous = slot.querySelector?.('.cp-landing .cp-pill');
      const top = previous?.getBoundingClientRect?.().top;
      slot.innerHTML = `<section class="dp-wrap cp-wrap cp-landing" aria-label="코드플래너"${items.length ? ' data-filled' : ''}>
        <div class="cp-hero">
          ${renderSearchBar(plan)}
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
    } else {
      slot.innerHTML = `<section class="dp-wrap cp-wrap cp-workspace" aria-label="코드플래너">${renderChecklistTool(plan)}</section>`;
    }
  }
  const selector = '[data-widget-id="development-planner"]';
  function focusOn(slot, target) {
    const el = slot.querySelector(target);
    el?.focus?.({ preventScroll: true });
    const card = el?.closest?.('.cp-step.is-open');
    if (card && card.getBoundingClientRect().bottom > window.innerHeight) {
      el.scrollIntoView({ block: 'start' });
    } else {
      el?.scrollIntoView?.({ block: 'nearest' });
    }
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
  function mount(slot) {
    draw(slot);
    function redrawSearch() {
      draw(slot);
      focusOn(slot, '.dp-search-input');
    }
    function complete(owner, key, checked) {
      const row = orderedTasks(lists.plan()?.items || []).find(t => t.goal.index === Number(owner) && t.key === key);
      if (!row || row.done === checked || (checked && row.before !== undefined)) return;
      if (updatePlan(() => lists.setGoalTask(row.goal.index, key, checked))) {
        openPart = openTask = null;
        draw(slot);
        followTask(slot);
      }
    }
    slot.oninput = event => {
      if (!event.target?.classList?.contains('dp-search-input')) return;
      changeQuery(event.target.value);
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
      collecting = true;
      changeQuery('');
      redrawSearch();
    };
    slot.onclick = async event => {
      if (event.target.closest('.cp-concept a')?.tagName === 'A') {
        recordSearch();
        return;
      }
      const button = event.target.closest('button');
      if (!button || button.disabled || !slot.contains(button)) return;
      const { go, action, remove, sample, addTopic, part, scope: selectedScope, step, jump } = button.dataset;
      if (action === 'find') {
        recordSearch();
        const results = slot.querySelector('.dp-search-results');
        results?.querySelector?.('[data-add-topic]:not(:disabled), a, [data-action="browse"]')?.focus?.();
      } else if (button.dataset.show !== undefined) {
        lists.showGoal(Number(button.dataset.show));
      } else if (action === 'step-done') {
        complete(button.dataset.owner, button.dataset.task, true);
      } else if (action === 'start' || action === 'resume') {
        collecting = catalogOpen = false;
        openPart = openTask = null;
        changeQuery('');
        draw(slot);
        followTask(slot);
      } else if (action === 'edit') {
        collecting = true;
        redrawSearch();
      } else if (selectedScope && Object.hasOwn(scopeLabels, selectedScope)) {
        changeQuery(query, selectedScope);
        if (standaloneHost && window.history?.replaceState) window.history.replaceState(null, '', '#' + selectedScope);
        redrawSearch();
      } else if (part !== undefined) {
        openPart = button.getAttribute('aria-expanded') === 'true' ? '' : part;
        openTask = null;
        draw(slot);
        focusOn(slot, `[data-part="${part}"]`);
      } else if (step !== undefined || jump !== undefined) {
        const target = orderedTasks(lists.plan()?.items || [])[Number(jump ?? step)];
        if (!target) return;
        openPart = target.part;
        openTask = step !== undefined && button.getAttribute('aria-expanded') === 'true' ? '' : target.id;
        draw(slot);
        focusOn(slot, `[data-step="${target.index}"]`);
      } else if (action === 'browse' || (go && paths.get(go)?.at(-1)?.children)) {
        if (!go && !matches.length) recordSearch();
        catalogOpen = true;
        current = go || (scope === 'report' ? 'report' : scope === 'screen' ? 'dynpro' : 'root');
        draw(slot);
        focusOn(slot, '.dp-node h2');
      } else if (action === 'close-catalog') {
        catalogOpen = false;
        redrawSearch();
      } else if (sample || action === 'clear-query') {
        changeQuery(sample || '');
        redrawSearch();
      } else if (byId.has(addTopic) || action === 'add-all') {
        const topics = addTopic ? [byId.get(addTopic)] : matches;
        const added = updatePlan(() => topics.filter(t => lists.addGoal(t.id, t.displayLabel || t.label)));
        if (!catalogOpen) recordSearch(added.map(t => t.id));
        const selected = new Set(lists.plan()?.items.map(i => i.topic));
        const remaining = !catalogOpen && matches.some(t => !selected.has(t.id));
        collecting = true;
        catalogOpen = false;
        if (!remaining) changeQuery('');
        redrawSearch();
        if (remaining) slot.querySelector('.dp-search-input')?.select?.();
      } else if (action === 'copy') {
        try {
          await navigator.clipboard.writeText(button.closest('.dp-code').querySelector('code').textContent);
          button.textContent = '복사됨';
          setTimeout(() => { button.textContent = '복사'; }, 1400);
        } catch { button.textContent = '직접 복사해 주세요'; }
      } else if (remove !== undefined) {
        const item = lists.plan()?.items.find(g => g.index === Number(remove));
        if (!item || ((counter(item.tasks) || item.tasks.some(t => t.key.startsWith('extra-'))) &&
          !confirm('‘' + item.text + '’의 진행 기록과 직접 추가한 항목도 삭제됩니다. 할 일에서 뺄까요?'))) return;
        updatePlan(() => lists.removeGoal(item.index));
        draw(slot);
        focusOn(slot, catalogOpen ? '.dp-node h2' : '.dp-search-input');
      }
    };
    slot.onchange = event => {
      const box = event.target;
      if (box.matches('input[data-key]')) complete(box.dataset.owner, box.dataset.key, box.checked);
    };
  }
  window.addEventListener('cw:planchange', () => {
    if (updating) return;
    // A change in the side panel can replace a personal task with a full guide.
    openPart = openTask = null;
    if (!lists.plan()) resetPlanner();
    if (standaloneHost && !standaloneHost.hidden) {
      draw(standaloneHost);
      return;
    }
    if (pageEl && isPageOpen()) {
      draw(pageEl);
      return;
    }
    const slot = document.querySelector?.(selector);
    if (slot) draw(slot);
  });
  (window.WIKI_WIDGETS ||= {})['development-planner'] = mount;
  setUser(window.CodeWikiAuth?.getCurrentUser?.() || null);
  const initial = document.querySelector?.(selector);
  if (initial) mount(initial);
})();
