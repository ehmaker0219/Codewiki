// One goal per action. Only reference Foundation IDs and Quick Guide queries here.
// Resolve the actual snippets at display/copy time with the current user's access.
(() => {
  const step = (where, label, instruction, snippet, key) => ({ where, label, instruction, snippet, key });
  const forProgram = scope => (id, group, title, terms, content) => ({
    id: scope + '-' + id, scope, group, title, terms,
    ...(typeof content === 'string' ? { quick: content } : { steps: content })
  });
  const report = forProgram('report');
  const screen = forProgram('screen');

  const tables = step('Report · 선언부', '계산용과 출력용 Internal Table 선언하기',
    'DB Table과 필드 3개를 정하세요. 두 Structure에서 그대로 옮길 필드는 이름을 맞추세요.', 'tables');
  const conditions = step('Report · GS_DATA 선언 다음', '필드 값과 날짜를 받을 검색조건 만들기',
    'SELECT-OPTIONS의 FOR 뒤에 GS_DATA에서 검색할 필드와 날짜 필드를 각각 지정하세요.', 'selection');
  const hideField = step('Report · 선언부와 Event Block', '숨기기 버튼으로 입력칸 하나 숨기기',
    'REPORT 아래에 넣으세요. 기존 Event Block이 있으면 각 블록 안에 해당 코드만 옮기세요.', 'pushbutton-hide');
  const okCode = step('TOP Include', '버튼 명령을 받을 OK_CODE 선언하기',
    'TOP에 이미 OK_CODE가 있다면 이 단계는 건너뛰세요.', 'ok-code-top');
  const okField = step('SE51 · Element List', '버튼 명령을 OK_CODE로 받기',
    'Screen 0100의 OK 필드에 OK_CODE를 입력하세요.', null, 'screen-ok-field');
  const exitType = step('SE41 · GUI Status', '종료 버튼의 Function Type 지정하기',
    'EXIT와 CANC의 Function Type을 E로 지정하고 Activate하세요.', null, 'screen-exit-type');
  const exitFlow = step('0100 · Flow Logic · PAI', '입력 검사 전에 종료 명령 받기',
    'PROCESS AFTER INPUT의 첫 줄에 EXIT_COMMAND_0100을 AT EXIT-COMMAND로 연결하세요.', null, 'screen-exit-flow');

  // The same outcome has different declarations and entry points in each program.
  const inputs = action => [
    action('carrier', '검색조건', '입력한 값 하나와 일치하는 행 조회하기',
      action === screen ? ['단일값', 'CARRID', 'PARAMETERS', '항공사 입력'] :
        ['PARAMETERS', 'CARRID', '단일값', '항공사 입력'], 'PARAMETERS'),
    action('range', '검색조건', '시작값과 끝값으로 조회 범위 지정하기',
      ['Range Table', 'TYPE RANGE OF', '시작값', '끝값', 'GV_FLD1', 'GV_FLD2'], 'Range Table'),
    action('radio', '검색조건', 'Radio Button으로 조회 조건 바꾸기',
      ['Radio Button', '라디오 버튼', '취소 여부', 'CANCELLED'], 'Radio Button')
  ];
  const processing = action => [
    action('entries', '데이터 조회', '다른 목록의 키와 일치하는 행만 조회하기',
      ['FOR ALL ENTRIES', 'FAE', '목록으로 조회', 'GT_SPFLI'], 'FOR ALL ENTRIES'),
    action('distinct', '데이터 가공', '같은 키의 중복 행 지우기',
      ['DELETE ADJACENT DUPLICATES', 'SORT', '중복 제거'], 'DELETE ADJACENT DUPLICATES'),
    action('collect', '데이터 가공', '같은 키를 가진 행의 개수 세기',
      ['COLLECT', '고객별 집계', '건수 계산'], 'COLLECT'),
    action('domain', '데이터 가공', '코드 옆 열에 Fixed Value 설명 표시하기',
      ['Domain', 'Fixed Value', 'GET_DOMAIN_VALUES', 'CUSTTYPE', 'DDTEXT'], 'GET_DOMAIN_VALUES')
  ];

  // A Screen opened from a Report with CALL SCREEN is built the same way.
  const screenFirst = step('Report · CALL SCREEN', '버튼을 넣을 Screen 0100이 열리는지 확인하기',
    'Selection Screen이 아니라 CALL SCREEN 100으로 연 화면에서 쓰는 기능이에요. Screen 0100이 없으면 ‘Screen 0100에 기본 Flow Logic 연결하기’부터 진행하세요.');
  const flowLogic = step('SE51 · 0100 · Flow Logic', '화면 표시와 입력 처리 순서 정하기',
    '쓰지 않는 MODULE은 주석 처리하세요. 사용할 MODULE을 더블클릭해 PBO는 O01, PAI는 I01에 만드세요.', 'screen-flow-logic');
  const status = (action, ...before) =>
    action('status', '화면 구성', '화면 제목과 기본 버튼 표시하기',
      ['GUI Status', 'GUI Title', 'SET PF-STATUS', 'SET TITLEBAR'], [
        ...before,
        step('0100 · Flow Logic · PBO', 'STATUS_0100 연결하기',
          'PROCESS BEFORE OUTPUT에서 STATUS_0100을 O01에 생성하세요.'),
        step('O01 · STATUS_0100', 'GUI Status와 제목 지정하기',
          'S100과 T100을 더블클릭해 생성하세요. 이미 만든 경우에는 이름만 확인하세요.', 'process-status'),
        step('SE41', '버튼과 화면 제목 적용하기',
          'Function Keys와 All Titles를 확인하고 Activate하세요.')
      ]);
  // A Screen field reaches ABAP only through a global with the same name.
  const screenTables = step('TOP Include', '입력칸과 이름이 같은 TABLES 선언하기',
    '이미 선언했다면 건너뛰세요. Layout의 입력칸과 이름이 같아야 입력한 값이 넘어와요.', 'screen-tables');
  const screenInputs = step('SE51 · 0100 · Layout · F6', '검색조건 입력칸 배치하기',
    'Get from Dictionary에서 TABLES에 선언한 Structure의 필드를 가져오세요.', null, 'screen-inputs');
  const searchInputs = step('SE51 · 0100 · Layout · F6', '입력칸과 조회 버튼 배치하기',
    'Get from Dictionary에서 TABLES에 선언한 Structure의 필드를 가져오세요. 조회 버튼의 Function Code는 SCH로 지정하세요.', null, 'screen-search-inputs');
  const screenOutput = step('TOP Include', '계산용과 출력용 Internal Table 선언하기',
    'DB Table과 필드 3개를 정하세요. TOP에 TS_DATA와 GT_DATA가 이미 있으면 출력용 선언만 추가하세요.', 'tables');
  const hideSteps = (layout, last) => [
    step('TOP Include', '숨김 상태를 기억할 변수 선언하기',
      '버튼을 누른 뒤 다음 PBO까지 값을 유지해야 하므로 TOP에 선언하세요.', 'screen-hide-declarations'),
    okCode, layout, okField,
    step('I01 · USER_COMMAND_0100', '버튼을 누르면 숨김 상태로 바꾸기',
      'CASE ok_code가 이미 있으면 WHEN부터 GV_HIDE까지만 넣으세요.', 'screen-hide-command'),
    step('0100 · Flow Logic · PBO', '화면을 표시할 때마다 숨김 상태 확인하기',
      'PROCESS BEFORE OUTPUT에서 MODIFY_SCREEN의 주석을 푸세요.'),
    last
  ];
  // Same order as the wiki's "Screen Program 만들기" routine. Each caller passes
  // its own prefix, so finishing one Screen's layout doesn't tick another's.
  const buildGuide = { doc: 'screen-program-structure', tab: 'build', term: 'Screen Program 생성 절차 (10단계)', label: 'Screen Program 만들기' };
  const routineGuide = { ...buildGuide, term: 'Screen 만들 때마다 반복하는 고정 루틴 (Attributes · OK_CODE · Layout · Flow Logic)' };
  const layoutSteps = id => [
    { ...step('SE51 · Layout · F6', '이미 있는 필드 배치하기',
      'Get from Dictionary에서 Structure나 DB Table 이름으로 조회하고 필요한 필드를 골라 배치하세요.', null, id + '-dictionary'), ref: routineGuide },
    step('TOP Include', '화면에 쓸 이름을 선언하고 먼저 Activate하기',
      'TABLES에는 방금 배치한 필드의 Structure를 쓰세요. Checkbox나 Radio Button처럼 따로 필요한 변수만 DATA로 추가하세요. Activate하지 않으면 다음 단계의 목록에 보이지 않아요.', 'screen-layout-top', id + '-top'),
    step('SE51 · Layout · F6', 'TOP에서 선언한 변수 배치하기',
      'Get from Program에서 방금 선언한 변수를 불러와 배치하세요. 추가한 변수가 없으면 건너뛰세요.', null, id + '-program'),
    step('SE51 · Layout · Attributes', '입력칸과 버튼의 속성 확인하기',
      '입력칸은 Input, Output, Required, Parameter ID, Group1을 확인하세요. Push Button의 Function Code는 대문자로 쓰고 Radio Button은 그룹마다 하나만 지정하세요.', null, id + '-attributes')
  ];
  const screens = (action, ...before) => [
    action('layout', '화면 구성', 'Layout에 입력칸과 버튼 배치하기',
      ['Layout · F6', 'Get from Dictionary', 'Get from Program', 'Screen Painter'],
      [...before, ...layoutSteps(action === screen ? 'screen-layout' : 'report-layout')]),
    action('new', '화면 구성', '새 Screen을 하나 더 만들기',
      ['Attributes · OK_CODE · Flow Logic', 'Screen 추가', '새 Screen', 'Next Screen'], [
        ...before,
        { ...step('SE51 · 새 Screen · Attributes', '화면 종류와 다음 화면 정하기',
          'Normal은 0200처럼 100 단위, Modal dialog box는 0110처럼 10 단위로 번호를 정하세요. Short Description을 적고, 같은 화면을 계속 보여 주려면 Next Screen에 자기 번호를 넣으세요.'), ref: routineGuide },
        step('SE51 · 새 Screen · Element List', '새 Screen의 OK 필드에 OK_CODE 연결하기',
          '맨 아래 OK 필드에 OK_CODE를 입력하세요. TOP에 선언한 이름과 같아야 해요. Subscreen은 이 칸을 비워 두세요.'),
        ...layoutSteps(action === screen ? 'screen-new' : 'report-new'),
        step('새 Screen · Flow Logic', 'PBO와 PAI에 MODULE 연결하기',
          'STATUS는 O01, USER_COMMAND는 I01에 더블클릭해 만드세요. CLEAR_OK_CODE는 이미 있는 MODULE을 다시 써요. Subscreen에는 STATUS, CLEAR_OK_CODE와 AT EXIT-COMMAND를 넣지 마세요.', 'new-screen-flow'),
        step('O01 · 새 STATUS MODULE', '버튼과 화면 제목 연결하기',
          '두 이름을 더블클릭해 GUI Status와 GUI Title을 만드세요. 제목은 All Titles에서 Activate하세요. Subscreen은 이 단계를 건너뛰세요.', 'new-screen-status'),
        step('I01 · 새 USER_COMMAND MODULE', '누른 버튼에 따라 돌아가거나 종료하기',
          'WHEN에는 GUI Status에 등록한 Function Code를 대소문자까지 맞춰 쓰세요. Subscreen의 버튼은 Main Screen에서 처리하세요.', 'process-buttons',
          action === screen ? 'screen-new-command' : 'report-new-command'),
        step('I01 · USER_COMMAND_0100', '기존 화면에서 새 Screen 열기',
          '새 화면을 여는 버튼의 WHEN 아래에 넣으세요. Modal dialog box라면 STARTING AT과 ENDING AT을 붙이세요. Subscreen은 이 코드 대신 Main Screen의 PBO와 PAI 양쪽에 CALL SUBSCREEN을 넣으세요.', 'new-screen-call'),
        step('SE80 · Main Program 우클릭 → Activate', '한꺼번에 Activate하고 실행하기',
          'Include, 새 Screen, GUI Status와 GUI Title을 함께 선택하세요. ' + (action === screen ? '첫 화면의 T-Code로' : 'F8로') + ' 실행해 새 Screen이 열리고 뒤로 돌아오는지 확인하세요.')
      ])
  ];
  // A Module Pool can only start from a T-Code. A Report also runs with F8.
  const transaction = action => {
    const dialog = action === screen;
    const ref = dialog ? buildGuide : { doc: 'unit-02', term: 'Transaction Code 생성' };
    return action('tcode', '화면 구성', 'T-Code를 만들어 Program 실행하기',
      ['SE93 · T-Code', 'SE93', 'T-Code', 'Transaction Code', dialog ? 'Dialog Transaction' : 'Report Transaction'], [
        step('SE93 · Create', 'T-Code 이름과 설명 입력하기',
          (dialog ? 'Module Pool은 F8로 실행할 수 없어서 T-Code가 꼭 필요해요. 이름은 보통 Program 이름에서 SAPM을 빼고 지어요.' :
            'Report는 F8로도 실행할 수 있어요. T-Code로 열어야 할 때만 만드세요.') +
          ' SE80에서 Program을 우클릭해 Create → Transaction으로 시작해도 돼요.', null, action === screen ? 'screen-transaction' : 'report-transaction'),
        { ...step('SE93 · Start object', dialog ? 'Dialog Transaction으로 Screen 0100 연결하기' : 'Report Transaction으로 Report 연결하기',
          dialog ? '1번 Program and screen (dialog transaction)을 고르세요. Program에 Main Program 이름, Screen에 0100을 넣고 저장하세요.' :
            '2번 Program and selection screen (report transaction)을 고르세요. Program에 Report 이름, Selection screen에 1000을 넣고 저장하세요.',
          null, dialog ? 'screen-transaction-target' : 'report-transaction-target'), ref },
        step('SAP GUI · Command Field', 'T-Code로 실행해 첫 화면 확인하기',
          'Program을 먼저 Activate하세요. 명령 칸에 /n과 T-Code를 붙여 입력하면 ' +
          (dialog ? 'Screen 0100이' : 'Selection Screen이') + ' 열려야 해요.', null, dialog ? 'screen-transaction-run' : 'report-transaction-run')
      ]);
  };
  const navigation = (action, ...before) => [
    action('buttons', '화면 이동', '뒤로·종료 버튼에 서로 다른 동작 연결하기',
      ['OK_CODE', 'CLEAR_OK_CODE', 'USER_COMMAND_0100', 'BACK', 'EXIT', 'CANCEL'], [
        ...before,
        okCode, okField,
        step('SE41 · Function Keys', '버튼마다 Function Code 정하기',
          'S100에 BACK, CANCEL, EXIT를 등록하세요. Function Type이 E인 버튼은 AT EXIT-COMMAND에서 처리하세요.'),
        step('O01 · CLEAR_OK_CODE', '화면 표시 전에 이전 명령 비우기',
          'PBO에 CLEAR_OK_CODE를 연결하세요.', 'process-clear'),
        step('I01 · USER_COMMAND_0100', '누른 버튼에 따라 돌아가거나 종료하기',
          'PAI에 USER_COMMAND_0100을 연결하세요. CASE ok_code가 있으면 빠진 WHEN만 넣으세요.', 'process-buttons')
      ]),
    action('exit', '화면 이동', '필수 입력칸이 비어 있어도 종료하기',
      ['AT EXIT-COMMAND', 'Function Type', 'EXIT_COMMAND_0100', 'CANC'], [
        ...before,
        okCode, okField, exitType, exitFlow,
        step('I01 · EXIT_COMMAND_0100', '종료 명령 처리하기',
          'EXIT 또는 CANC를 누르면 OK_CODE를 비우고 Program을 종료하세요.', 'screen-exit-command')
      ]),
    action('confirm', '화면 이동', '화면을 나가기 전에 확인 팝업 띄우기',
      ['POPUP_TO_CONFIRM', 'GV_ANSWER', '취소 확인'], [
        ...before,
        step('TOP Include', '응답을 담을 변수 선언하기',
          '사용자가 누른 버튼 값을 GV_ANSWER로 받으세요.', 'screen-popup-confirm-declarations'),
        okCode, okField, exitType, exitFlow,
        step('I01 · EXIT_COMMAND_0100 · CANC', '확인한 경우에만 이전 화면으로 돌아가기',
          '즉시 종료하던 부분을 이 코드로 바꾸세요. GV_ANSWER가 1일 때만 돌아가요.', 'screen-popup-confirm')
      ]),
    action('dialog', '화면 이동', '버튼을 눌러 상세 화면을 팝업으로 열기',
      ['CALL SCREEN', 'STARTING AT', 'ENDING AT', 'Modal Dialog Box'], [
        ...before,
        step('SE51 · 0110 · Attributes', '팝업용 Screen 만들기',
          'Screen Type을 Modal dialog box로 지정하고 Layout에 표시할 필드를 배치하세요.'),
        step('I01 · USER_COMMAND_0100', '상세 버튼을 눌렀을 때 팝업 열기',
          '해당 Function Code의 WHEN 아래에 넣고 팝업 위치와 크기를 정하세요.', 'screen-call-dialog'),
        step('0110 · PAI', '팝업을 닫고 원래 화면으로 돌아가기',
          '닫기 버튼의 Function Code를 받으면 LEAVE TO SCREEN 0으로 복귀하세요.')
      ])
  ];

  window.CodeWikiPlannerBasicActions = [
    report('setup', '화면 구성', 'Screen 0100에 기본 Flow Logic 연결하기',
      ['PBO · PAI', 'PBO', 'PAI', 'Flow Logic'], [
        step('Main Program · REPORT 아래', '기본 Include 4개 연결하기',
          'Include 이름을 더블클릭해 만드세요. 이미 연결했다면 건너뛰세요.', 'process-main'),
        step('START-OF-SELECTION', '실행하면 Screen 0100 열기',
          '100을 더블클릭해 Screen 0100을 만드세요. START-OF-SELECTION이 이미 있으면 조회 코드 다음에 CALL SCREEN만 넣으세요.', 'report-call-screen'),
        okCode, okField, flowLogic
      ]),
    status(report, screenFirst),
    transaction(report),
    ...screens(report, screenFirst),
    report('tabs', '화면 구성', '검색조건을 탭으로 나누고 두 번째 탭부터 열기',
      ['Selection Screen', 'TABBED BLOCK', 'Subscreen', 'ACTIVETAB'], [
        step('Report · 선언부', 'Subscreen 세 개를 각 탭에 연결하기',
          '탭마다 받을 입력값과 DEFAULT SCREEN 번호를 맞추세요.', 'selection-tabs-declarations'),
        step('INITIALIZATION', '탭 이름과 처음 보일 화면 정하기',
          '두 번째 탭을 먼저 열려면 ACTIVETAB은 TAB2, DYNNR는 0102로 맞추세요.', 'selection-tabs')
      ]),
    ...inputs(report),
    report('options', '검색조건', '한 필드에 여러 값이나 범위 입력하기',
      ['SELECT-OPTIONS', '다중 선택', 'SO_ID'], 'SELECT-OPTIONS'),
    report('default', '검색조건', '처음 열 때 검색조건에 기본값 넣기',
      ['INITIALIZATION', 'SO_CARR', 'DEFAULT'], [
        tables, conditions,
        step('INITIALIZATION', '첫 번째 검색조건에 기본값 넣기',
          '처음 보여줄 값을 LOW에 넣고 APPEND하세요. 실행 전에 다른 값으로 바꿀 수 있어요.', 'default-carrier')
      ]),
    report('year', '검색조건', '올해 날짜에 해당하는 행만 조회하기',
      ['SY-DATUM', 'INITIALIZATION', 'BETWEEN', '시작일', '종료일'], [
        step('Report · 선언부', '시작일과 종료일 변수 선언하기',
          '두 날짜를 담을 GV_BEGDA와 GV_ENDDA를 선언하세요.', 'year-declarations'),
        step('INITIALIZATION', '올해 첫날과 마지막 날 구하기',
          'SY-DATUM에서 연도를 가져와 1월 1일과 12월 31일을 만드세요.', 'year'),
        step('START-OF-SELECTION · SELECT', 'WHERE에 날짜 범위 적용하기',
          '날짜 필드 뒤에 BETWEEN GV_BEGDA AND GV_ENDDA를 쓰세요.')
      ]),
    report('fixed-range', '검색조건', '코드에서 정한 값으로 조회 범위 만들기',
      ['RANGE OF', 'RT_CARR', 'RS_CARR', 'SIGN', 'OPTION', 'LOW'], [
        step('Report · 선언부', 'Range Table과 Work Area 선언하기',
          '조회할 DB 필드의 타입으로 Range Table을 만들고 LIKE LINE OF로 Work Area를 선언하세요.', 'range-declarations'),
        step('START-OF-SELECTION · SELECT 직전', '포함할 값 한 건 넣기',
          'LOW에 원하는 값을 넣고 APPEND하세요. WHERE에서 조회할 필드와 Range Table을 IN으로 연결하세요.', 'range')
      ]),
    report('required', '입력 제어', '검색조건이 모두 비면 실행 막기',
      ['AT SELECTION-SCREEN', '필수 입력', '입력 검사', 'MESSAGE'], [
        tables, conditions,
        step('AT SELECTION-SCREEN', '두 검색조건이 모두 비었는지 확인하기',
          '두 SELECT-OPTIONS에 모두 입력값이 없으면 Message Type E로 다시 입력받으세요.', 'required-condition')
      ]),
    report('f4', '입력 제어', 'F4 목록에서 선택한 값을 입력칸에 넣기',
      ['F4', 'VALUE-REQUEST', 'F4IF_INT_TABLE_VALUE_REQUEST', 'SO_CARR-LOW'], [
        tables, conditions,
        step('Report · 선언부', 'F4 목록을 담을 Internal Table 선언하기',
          '입력칸에 넣을 값과 목록에 보여줄 설명을 각각 어느 필드에서 가져올지 정하세요.', 'carrier-f4-declarations'),
        step('AT SELECTION-SCREEN ON VALUE-REQUEST', '선택한 값을 시작값 입력칸에 넣기',
          'RETFIELD에는 반환할 필드 이름을, DYNPROFIELD에는 LOW 입력칸 이름을 대문자로 쓰세요.', 'carrier-f4')
      ]),
    report('cursor', '입력 제어', '화면이 열리면 원하는 입력칸에 커서 두기',
      ['SET CURSOR FIELD', 'AT SELECTION-SCREEN OUTPUT', '커서 위치'], [
        step('AT SELECTION-SCREEN OUTPUT', '처음 입력할 입력칸 지정하기',
          '입력칸 이름을 대문자로 쓰세요. SELECT-OPTIONS라면 이름 뒤에 -LOW를 붙이세요.', 'report-cursor')
      ]),
    report('read-only', '입력 제어', '여러 입력칸을 읽기 전용으로 바꾸기',
      ['LOOP AT SCREEN', 'MODIFY SCREEN', 'SCREEN-INPUT', 'MODIF ID'], [
        step('Report · 선언부', '입력을 막을 입력칸을 MODIF ID로 묶기',
          '이미 있는 PARAMETERS나 SELECT-OPTIONS에는 MODIF ID와 세 글자만 덧붙이세요.', 'report-read-only-declarations'),
        step('AT SELECTION-SCREEN OUTPUT', '지정한 그룹의 입력 막기',
          'MODIF ID와 같은 값을 GROUP1에 대문자로 쓰세요.', 'report-read-only')
      ]),
    report('check', '입력 제어', '관련 입력칸을 함께 검사하고 다시 입력받기',
      ['AT SELECTION-SCREEN', '입력값 조합 검사', '입력 검사'], [
        step('Report · 선언부', '함께 검사할 입력칸 선언하기',
          '이미 선언한 PARAMETERS는 건너뛰고 검사 결과를 받을 GS_DATA만 추가하세요.', 'report-check-declarations'),
        step('AT SELECTION-SCREEN', '일치하는 행이 없으면 다시 입력받기',
          '검사할 필드를 WHERE에 모두 넣으세요. Message Type E이면 Selection Screen에 그대로 남아요.', 'report-check')
      ]),
    report('hide', '입력 제어', '버튼을 눌러 입력칸 하나 숨기기',
      ['PUSHBUTTON', 'SCREEN-NAME', 'HID', 'PA_CON'], [hideField]),
    report('hide-group', '입력 제어', '버튼으로 같은 그룹의 입력칸 함께 숨기기',
      ['PUSHBUTTON', 'MODIF ID', 'SCREEN-GROUP1', '여러 입력칸'], [
        hideField,
        step('선언부 · AT SELECTION-SCREEN OUTPUT', '숨길 입력칸을 MODIF ID로 묶기',
          '앞 단계의 PARAMETERS와 LOOP AT SCREEN 구간을 각각 교체하세요. MODIF ID와 GROUP1의 값을 맞추세요.', 'pushbutton-group')
      ]),
    report('select', '데이터 조회', '여러 검색조건을 모두 만족하는 행 조회하기',
      ['SELECT', 'WHERE', 'IN', 'SO_CARR', 'SO_DATE', 'GT_DATA'], 'SELECT'),
    report('single', '데이터 조회', '화면에 입력한 키로 한 건 조회하기',
      ['SELECT SINGLE', 'GS_DATA', '단건 조회'], [
        step('Report · 선언부', '키를 받을 입력칸과 결과를 담을 Work Area 선언하기',
          'Key 필드 수만큼 PARAMETERS를 만드세요.', 'report-single-declarations'),
        step('START-OF-SELECTION', '입력한 키와 일치하는 한 행 읽기',
          'WHERE에 Key 필드를 모두 넣으세요. 이미 START-OF-SELECTION이 있으면 그 아래 코드만 옮기세요.', 'report-single')
      ]),
    ...processing(report),
    ...navigation(report, screenFirst),
    report('tables', '데이터 가공', '계산용과 출력용 Internal Table 따로 만들기',
      ['TYPES', 'BEGIN OF', 'TYPE TABLE OF', 'LIKE LINE OF', 'Work Area'], [tables]),
    report('output', '데이터 가공', '조회한 행을 출력용 목록에 옮기기',
      ['MOVE-CORRESPONDING', 'LOOP', 'APPEND', 'GT_OUTPUT'], [
        tables,
        step('START-OF-SELECTION · GT_DATA 조회 후', '같은 이름의 필드를 옮기고 한 행씩 추가하기',
          '행마다 계산할 값은 GS_OUTPUT에 채운 뒤 GT_OUTPUT에 APPEND하세요.', 'output')
      ]),
    report('delete', '데이터 변경', '확인 팝업을 띄우고 입력한 키의 행을 DB에서 삭제하기',
      ['POPUP_TO_CONFIRM · DELETE', 'LV_ANSWER', 'TABLES', '삭제 확인 팝업', 'DB 삭제'], [
        step('Report · 선언부', '삭제할 DB Table과 Key 입력칸 선언하기',
          '본인 실습용 Table 이름을 넣고 MANDT를 뺀 Key 필드 수만큼 PARAMETERS를 만드세요.', 'report-delete-confirm-declarations'),
        step('START-OF-SELECTION', '입력한 Key를 Work Area에 넣고 DELETE_DATA 실행하기',
          'PARAMETERS 값은 TABLES의 Work Area에 저절로 들어가지 않아요. Key 필드마다 한 줄씩 넣으세요. START-OF-SELECTION이 이미 있으면 그 아래 코드만 옮기세요.', 'report-delete-start'),
        step('Report · 맨 아래 또는 F01 · DELETE_DATA', 'Yes를 누른 경우에만 한 행 삭제하기',
          '다른 FORM 바깥에 넣으세요. DELETE 뒤에는 TABLES와 같은 이름을 쓰세요. DELETE FROM으로 바꾸고 WHERE를 빼면 전체 행이 삭제돼요.', 'report-delete-confirm'),
        step('F8 · 확인', '버튼별 결과 비교하기',
          '실습용 데이터로 확인하세요. No나 Cancel을 누르면 행이 남고, Yes를 누르면 SE16에서 해당 Key의 행만 사라져야 해요. 없는 Key로 Yes를 누르면 실패 Message가 뜨고 Program이 끝나요.')
      ]),
    report('salv', '결과 표시', '출력용 목록을 ALV로 표시하기',
      ['SALV', 'CL_SALV_TABLE', 'FACTORY', 'DISPLAY', '열 너비'], 'SALV'),

    screen('setup', '화면 구성', 'Screen 0100에 기본 Flow Logic 연결하기',
      ['Module Pool', 'TOP', 'PBO', 'PAI', 'Flow Logic'], [okCode, okField, flowLogic]),
    status(screen),
    transaction(screen),
    ...screens(screen),
    screen('tabstrip', '화면 구성', '탭을 누르면 같은 자리에 다른 화면 표시하기',
      ['Tabstrip', 'PAI Scrolling', 'ACTIVETAB', 'Subscreen', 'FILL_DYNNR'], [
        okCode,
        step('TOP Include', 'Tabstrip과 화면 번호 변수 선언하기',
          'Layout의 Tabstrip 이름을 MY_TAB_STRIP으로 맞추세요.', 'screen-tabstrip-declarations'),
        okField,
        step('SE51 · Layout', '두 탭에 공용 Subscreen Area 연결하기',
          '탭별 Function Code는 FC1과 FC2, 공용 영역은 SUB_AREA로 지정하고 0110과 0120을 준비하세요.'),
        step('0100 · Flow Logic', 'PBO와 PAI 양쪽에 CALL SUBSCREEN 연결하기',
          'PBO에서는 FILL_DYNNR 다음에 SUB_AREA를 DYNNR로 불러오세요. PAI에서는 USER_COMMAND_0100 전에 SUB_AREA를 호출하세요.'),
        step('O01 · FILL_DYNNR', '선택한 탭에 맞는 화면 번호 정하기',
          'ACTIVETAB에 따라 DYNNR에 0110 또는 0120을 넣으세요.', 'screen-tabstrip'),
        step('I01 · USER_COMMAND_0100', '선택한 탭 기억하기',
          'OK_CODE가 FC1 또는 FC2이면 MY_TAB_STRIP-ACTIVETAB에 그 값을 넣고 OK_CODE를 비우세요.')
      ]),
    ...inputs(screen),
    screen('default', '검색조건', '처음 열 때 검색조건에 기본값 넣기',
      ['LOAD-OF-PROGRAM', 'DEFAULT', '기본값', '초기값'], [
        screenTables, screenInputs,
        step('Main Program · Include 아래', 'Program을 불러올 때 한 번만 기본값 넣기',
          'PBO에 넣으면 화면이 다시 뜰 때마다 사용자가 바꾼 값이 기본값으로 돌아가요.', 'screen-default')
      ]),
    screen('year', '검색조건', '올해 날짜에 해당하는 행만 조회하기',
      ['SY-DATUM', 'BETWEEN', '시작일', '종료일'], [
        step('TOP Include', '시작일과 종료일 변수 선언하기',
          '두 날짜를 담을 GV_BEGDA와 GV_ENDDA를 선언하세요.', 'year-declarations'),
        step('F01 · GET_DATA · SELECT 직전', '올해 첫날과 마지막 날 구하기',
          'SY-DATUM에서 연도를 가져와 1월 1일과 12월 31일을 만드세요.', 'year'),
        step('F01 · GET_DATA · SELECT', 'WHERE에 날짜 범위 적용하기',
          '날짜 필드 뒤에 BETWEEN GV_BEGDA AND GV_ENDDA를 쓰세요.')
      ]),
    screen('fixed-range', '검색조건', '코드에서 정한 값으로 조회 범위 만들기',
      ['RANGE OF', 'RT_CARR', 'RS_CARR', 'SIGN', 'OPTION', 'LOW'], [
        step('TOP Include', 'Range Table과 Work Area 선언하기',
          '조회할 DB 필드의 타입으로 Range Table을 만들고 LIKE LINE OF로 Work Area를 선언하세요.', 'range-declarations'),
        step('F01 · GET_DATA · SELECT 직전', '포함할 값 한 건 넣기',
          'LOW에 원하는 값을 넣고 APPEND하세요. WHERE에서 조회할 필드와 Range Table을 IN으로 연결하세요.', 'range')
      ]),
    screen('required', '입력 제어', '검색조건이 모두 비면 실행 막기',
      ['CHAIN', '필수 입력', '입력 검사', 'MESSAGE'], [
        screenTables, okCode, searchInputs, okField,
        step('0100 · Flow Logic · PAI', '검사할 입력칸을 CHAIN으로 묶기',
          'USER_COMMAND_0100보다 앞에 넣으세요. ON CHAIN-REQUEST를 붙이면 아무것도 입력하지 않았을 때 검사가 실행되지 않아요.', 'screen-required-flow'),
        step('I01 · CHECK_REQUIRED', '모두 비었으면 다시 입력받기',
          'CHECK_REQUIRED를 더블클릭해 I01에 만드세요. 한 칸만 필수라면 Layout에서 Input을 Required로 지정해도 돼요.', 'screen-required')
      ]),
    screen('f4', '입력 제어', 'F4 목록에서 선택한 값을 입력칸에 넣기',
      ['F4', 'POV', 'PROCESS ON VALUE-REQUEST', 'F4IF_INT_TABLE_VALUE_REQUEST'], 'F4'),
    screen('cursor', '입력 제어', '화면이 열리면 원하는 입력칸에 커서 두기',
      ['SET CURSOR FIELD', 'SET_CURSOR_0100'], [
        step('0100 · Flow Logic · PBO', '커서 위치를 정할 MODULE 연결하기',
          'SET_CURSOR_0100의 주석을 풀고 화면 속성 변경 뒤에 두세요.'),
        step('O01 · SET_CURSOR_0100', '처음 입력할 필드 지정하기',
          'Element List에 있는 필드 이름을 대문자로 넣으세요.', 'screen-cursor')
      ]),
    screen('read-only', '입력 제어', '여러 입력칸을 읽기 전용으로 바꾸기',
      ['LOOP AT SCREEN', 'MODIFY SCREEN', 'SCREEN-INPUT', 'GROUP1'], [
        step('SE51 · Layout', '입력을 막을 필드 묶기',
          '대상 필드의 Group1에 같은 세 글자를 넣으세요.'),
        step('0100 · Flow Logic · PBO', '화면을 표시할 때마다 속성 바꾸기',
          'PROCESS BEFORE OUTPUT에서 MODIFY_SCREEN의 주석을 푸세요.'),
        step('O01 · MODIFY_SCREEN', '지정한 그룹의 입력 막기',
          'Group1 값이 일치하는 필드만 SCREEN-INPUT을 0으로 바꾸세요.', 'screen-modify')
      ]),
    screen('check', '입력 제어', '관련 입력칸을 함께 검사하고 다시 입력받기',
      ['FIELD', 'CHAIN', 'ON CHAIN-REQUEST', '입력 검사'], [
        step('0100 · Flow Logic · PAI', '함께 검사할 필드를 CHAIN으로 묶기',
          'AT EXIT-COMMAND 다음, 일반 버튼 처리 전에 넣으세요.', 'screen-field-chain'),
        step('I01 · CHECK_INPUT', '잘못된 값이 있으면 다시 입력받기',
          'WHERE에 묶은 필드를 모두 넣으세요. WA_DATA가 없으면 TOP에 조회할 DB Table 타입으로 선언하세요. 첫 IF에는 화면을 나가는 버튼의 Function Code를 쓰세요. 빼면 잘못된 값을 넣었을 때 뒤로 가기도 막혀요.', 'screen-check-input')
      ]),
    screen('hide', '입력 제어', '버튼을 눌러 입력칸 하나 숨기기',
      ['PUSHBUTTON', 'SCREEN-NAME', 'HID', 'SCREEN-ACTIVE'], hideSteps(
        step('SE51 · 0100 · Layout', '숨기기 버튼 배치하기',
          'Pushbutton의 Function Code를 HID로 지정하고 숨길 입력칸의 이름을 확인하세요.'),
        step('O01 · MODIFY_SCREEN', '이름이 같은 입력칸 숨기기',
          'Element List의 입력칸 이름을 대문자로 쓰세요. 설명 Text는 이름이 달라 그대로 보여요. 함께 숨기려면 Group1으로 묶으세요.', 'screen-hide'))),
    screen('hide-group', '입력 제어', '버튼으로 같은 그룹의 입력칸 함께 숨기기',
      ['PUSHBUTTON', 'GROUP1', 'SCREEN-GROUP1', '여러 입력칸'], hideSteps(
        step('SE51 · 0100 · Layout', '숨길 입력칸을 묶고 버튼 배치하기',
          '숨길 입력칸과 설명 Text의 Group1에 같은 세 글자를 넣으세요. Pushbutton의 Function Code는 HID로 지정하세요.'),
        step('O01 · MODIFY_SCREEN', '지정한 그룹의 입력칸 숨기기',
          'Group1과 같은 값을 대문자로 쓰세요. 숨겨도 입력값은 남으므로 조회 조건에서도 뺄지 확인하세요.', 'screen-hide-group'))),
    screen('conditions', '데이터 조회', '여러 검색조건을 모두 만족하는 행 조회하기',
      ['Range Table', 'IN', '여러 검색조건', '선택 입력'], [
        step('TOP Include', '입력칸마다 Range Table 선언하기',
          '이미 GT_DATA가 있으면 마지막 줄은 빼세요.', 'screen-conditions-declarations'),
        screenTables,
        okCode,
        searchInputs,
        okField,
        step('I01 · USER_COMMAND_0100', '조회 버튼을 누르면 GET_DATA 실행하기',
          'CASE ok_code가 이미 있으면 WHEN부터 PERFORM까지만 넣으세요.', 'grid-screen-start'),
        step('F01 · GET_DATA', '값을 넣은 입력칸만 조건에 추가해 조회하기',
          'FORM get_data 안에 넣으세요. =로 바로 비교하면 비워 둔 입력칸 때문에 행이 나오지 않아요.', 'screen-conditions')
      ]),
    screen('select', '데이터 조회', '화면에 입력한 키로 한 건 조회하기',
      ['SELECT SINGLE', 'WA_DATA', 'GET_DATA', '단건 조회'], 'SELECT'),
    ...processing(screen),
    screen('tables', '데이터 가공', '계산용과 출력용 Internal Table 따로 만들기',
      ['TYPES', 'BEGIN OF', 'TYPE TABLE OF', 'LIKE LINE OF', 'Work Area'], [screenOutput]),
    screen('output', '데이터 가공', '조회한 행을 출력용 목록에 옮기기',
      ['MOVE-CORRESPONDING', 'LOOP', 'APPEND', 'GT_OUTPUT'], [
        screenOutput,
        step('F01 · GET_DATA · GT_DATA 조회 후', '같은 이름의 필드를 옮기고 한 행씩 추가하기',
          '행마다 계산할 값은 GS_OUTPUT에 채운 뒤 GT_OUTPUT에 APPEND하세요.', 'output'),
        step('O01 · INIT_ALV', 'Grid에 GT_OUTPUT 넘기기',
          'IT_OUTTAB의 GT_DATA를 GT_OUTPUT으로 바꾸세요. 행 클릭이나 버튼 코드에서 읽는 GT_DATA도 함께 바꾸세요.')
      ]),
    screen('delete', '데이터 변경', '확인 팝업을 띄우고 입력한 키의 행을 DB에서 삭제하기',
      ['POPUP_TO_CONFIRM · DELETE', 'LV_ANSWER', 'TABLES', '삭제 확인 팝업', 'DB 삭제'], [
        step('TOP Include', '삭제할 DB Table을 TABLES로 선언하기',
          '본인 실습용 Table 이름을 넣으세요. 이미 선언했다면 건너뛰세요. 이 Work Area의 기본 키로 삭제할 행을 찾아요.', 'screen-delete-confirm-declarations'),
        okCode,
        step('SE51 · 0100 · Layout · F6', '삭제할 행의 기본 키 입력칸 배치하기',
          'Get from Dictionary에서 같은 DB Table의 Key 필드를 모두 가져오세요. MANDT는 빼세요. 필드 이름이 TABLES와 같아야 입력한 값이 Work Area에 들어가요.'),
        okField,
        step('SE41 · S100', '삭제 버튼 추가하기',
          'Application Toolbar에 Function Code가 DEL인 버튼을 만들고 Activate하세요. Function Type은 비워 두세요. E로 지정하면 입력한 Key가 넘어오지 않아요.'),
        step('I01 · USER_COMMAND_0100', '삭제 버튼을 눌렀을 때만 DELETE_DATA 실행하기',
          'PAI에 USER_COMMAND_0100을 연결하세요. CASE ok_code가 이미 있으면 WHEN부터 PERFORM까지만 넣으세요.', 'screen-delete-command'),
        step('F01 · DELETE_DATA', 'Yes를 누른 경우에만 한 행 삭제하기',
          '다른 FORM 바깥에 넣으세요. DELETE 뒤에는 TOP의 TABLES와 같은 이름을 쓰세요. DELETE FROM으로 바꾸고 WHERE를 빼면 전체 행이 삭제돼요.', 'screen-delete-confirm'),
        step('T-Code 실행 · 확인', '버튼별 결과 비교하기',
          '실습용 데이터로 확인하세요. No나 Cancel을 누르면 행이 남고, Yes를 누르면 SE16에서 해당 Key의 행만 사라져야 해요. 없는 Key로 Yes를 누르면 실패 Message가 떠야 해요.')
      ]),
    ...navigation(screen)
  ];
})();
