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

  window.CodeWikiPlannerBasicActions = [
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
      ['INITIALIZATION', 'SY-DATUM', 'BETWEEN', '시작일', '종료일'], [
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
    report('tabs', '입력 제어', '검색조건을 탭으로 나누고 두 번째 탭부터 열기',
      ['Selection Screen', 'TABBED BLOCK', 'Subscreen', 'ACTIVETAB'], [
        step('Report · 선언부', 'Subscreen 세 개를 각 탭에 연결하기',
          '탭마다 받을 입력값과 DEFAULT SCREEN 번호를 맞추세요.', 'selection-tabs-declarations'),
        step('INITIALIZATION', '탭 이름과 처음 보일 화면 정하기',
          '두 번째 탭을 먼저 열려면 ACTIVETAB은 TAB2, DYNNR는 0102로 맞추세요.', 'selection-tabs')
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
    ...processing(report),
    report('tables', '데이터 가공', '계산용과 출력용 Internal Table 따로 만들기',
      ['TYPES', 'BEGIN OF', 'TYPE TABLE OF', 'LIKE LINE OF', 'Work Area'], [tables]),
    report('output', '데이터 가공', '조회한 행을 출력용 목록에 옮기기',
      ['MOVE-CORRESPONDING', 'LOOP', 'APPEND', 'GT_OUTPUT'], [
        tables,
        step('START-OF-SELECTION · GT_DATA 조회 후', '같은 이름의 필드를 옮기고 한 행씩 추가하기',
          '행마다 계산할 값은 GS_OUTPUT에 채운 뒤 GT_OUTPUT에 APPEND하세요.', 'output')
      ]),
    report('salv', '결과 표시', '출력용 목록을 ALV로 표시하기',
      ['SALV', 'CL_SALV_TABLE', 'FACTORY', 'DISPLAY', '열 너비'], 'SALV'),

    screen('setup', '화면 구성', 'Screen 0100에 기본 Flow Logic 연결하기',
      ['Module Pool', 'TOP', 'PBO', 'PAI', 'Flow Logic'], [
        okCode, okField,
        step('SE51 · 0100 · Flow Logic', '화면 표시와 입력 처리 순서 정하기',
          '쓰지 않는 MODULE은 주석 처리하세요. 사용할 MODULE을 더블클릭해 PBO는 O01, PAI는 I01에 만드세요.', 'screen-flow-logic')
      ]),
    screen('status', '화면 구성', '화면 제목과 기본 버튼 표시하기',
      ['GUI Status', 'GUI Title', 'SET PF-STATUS', 'SET TITLEBAR'], [
        step('0100 · Flow Logic · PBO', 'STATUS_0100 연결하기',
          'PROCESS BEFORE OUTPUT에서 STATUS_0100을 O01에 생성하세요.'),
        step('O01 · STATUS_0100', 'GUI Status와 제목 지정하기',
          'S100과 T100을 더블클릭해 생성하세요. 이미 만든 경우에는 이름만 확인하세요.', 'process-status'),
        step('SE41', '버튼과 화면 제목 적용하기',
          'Function Keys와 All Titles를 확인하고 Activate하세요.')
      ]),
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
          '묶인 필드의 입력값을 확인하고 잘못된 경우 Message Type E로 안내하세요.')
      ]),
    screen('f4', '입력 제어', 'F4 목록에서 선택한 값을 입력칸에 넣기',
      ['F4', 'POV', 'PROCESS ON VALUE-REQUEST', 'F4IF_INT_TABLE_VALUE_REQUEST'], 'F4'),
    screen('select', '데이터 조회', '화면에 입력한 키로 한 건 조회하기',
      ['SELECT SINGLE', 'WA_DATA', 'GET_DATA', '단건 조회'], 'SELECT'),
    ...processing(screen),
    screen('buttons', '화면 이동', '뒤로·종료 버튼에 서로 다른 동작 연결하기',
      ['OK_CODE', 'CLEAR_OK_CODE', 'USER_COMMAND_0100', 'BACK', 'EXIT', 'CANCEL'], [
        okCode, okField,
        step('SE41 · Function Keys', '버튼마다 Function Code 정하기',
          'S100에 BACK, CANCEL, EXIT를 등록하세요. Function Type이 E인 버튼은 AT EXIT-COMMAND에서 처리하세요.'),
        step('O01 · CLEAR_OK_CODE', '화면 표시 전에 이전 명령 비우기',
          'PBO에 CLEAR_OK_CODE를 연결하세요.', 'process-clear'),
        step('I01 · USER_COMMAND_0100', '누른 버튼에 따라 돌아가거나 종료하기',
          'PAI에 USER_COMMAND_0100을 연결하세요. CASE ok_code가 있으면 빠진 WHEN만 넣으세요.', 'process-buttons')
      ]),
    screen('exit', '화면 이동', '필수 입력칸이 비어 있어도 종료하기',
      ['AT EXIT-COMMAND', 'Function Type', 'EXIT_COMMAND_0100', 'CANC'], [
        okCode, okField, exitType, exitFlow,
        step('I01 · EXIT_COMMAND_0100', '종료 명령 처리하기',
          'EXIT 또는 CANC를 누르면 OK_CODE를 비우고 Program을 종료하세요.', 'screen-exit-command')
      ]),
    screen('confirm', '화면 이동', '화면을 나가기 전에 확인 팝업 띄우기',
      ['POPUP_TO_CONFIRM', 'GV_ANSWER', '취소 확인'], [
        step('TOP Include', '응답을 담을 변수 선언하기',
          '사용자가 누른 버튼 값을 GV_ANSWER로 받으세요.', 'screen-popup-confirm-declarations'),
        okCode, okField, exitType, exitFlow,
        step('I01 · EXIT_COMMAND_0100 · CANC', '확인한 경우에만 이전 화면으로 돌아가기',
          '즉시 종료하던 부분을 이 코드로 바꾸세요. GV_ANSWER가 1일 때만 돌아가요.', 'screen-popup-confirm')
      ]),
    screen('dialog', '화면 이동', '버튼을 눌러 상세 화면을 팝업으로 열기',
      ['CALL SCREEN', 'STARTING AT', 'ENDING AT', 'Modal Dialog Box'], [
        step('SE51 · 0110 · Attributes', '팝업용 Screen 만들기',
          'Screen Type을 Modal dialog box로 지정하고 Layout에 표시할 필드를 배치하세요.'),
        step('I01 · USER_COMMAND_0100', '상세 버튼을 눌렀을 때 팝업 열기',
          '해당 Function Code의 WHEN 아래에 넣고 팝업 위치와 크기를 정하세요.', 'screen-call-dialog'),
        step('0110 · PAI', '팝업을 닫고 원래 화면으로 돌아가기',
          '닫기 버튼의 Function Code를 받으면 LEAVE TO SCREEN 0으로 복귀하세요.')
      ])
  ];
})();
