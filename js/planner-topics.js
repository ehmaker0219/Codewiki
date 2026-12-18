/* Extra goals for the home planner. Keys shared between Screen goals identify the same work. */
(() => {
  'use strict';
  const { screenSetup, screenChecks, commandTop } = window.CodeWikiExamWorkflows;
  const shared = {
    ...screenChecks,
    status: "STATUS_0100에 SET PF-STATUS 'S0100'.을 쓰고 S0100을 더블클릭해 GUI Status를 만들었나요?",
    carridVar: 'TOP Include에 GV_CARRID를 TYPE scarr-carrid로 선언했나요?',
    carridField: 'Screen 0100에 GV_CARRID를 같은 이름의 입력 필드로 배치했나요?',
    tabs: 'TOP Include에서 MY_TAB_STRIP을 CONTROLS로 선언했나요?',
    subScreens: '0110과 0120을 Subscreen으로 만들고 각 화면에 내용을 배치했나요?',
    tabLayout: 'Layout에 MY_TAB_STRIP을 배치하고 두 탭의 Function Code를 FC1, FC2로 지정했나요?',
    soCarr: 'GV_CARR를 TYPE scarr-carrid로 먼저 선언하고 SELECT-OPTIONS so_carr FOR gv_carr를 작성했나요?',
    noIntervals: 'NO INTERVALS를 붙여 Selection Screen의 HIGH 입력칸을 숨겼나요?',
    whereIn: '조회 조건에 WHERE carrid IN so_carr를 사용했나요?'
  };
  const group = (title, ...tasks) => ({
    title, checks: Object.fromEntries(tasks.map(t => typeof t === 'string' ? [t, shared[t]] : t))
  });
  const link = (docId, tab, term, label) => ({docId, tab, term, label});
  const linkedGroup = ({ docId, tab, term, label }, ...args) => ({
    ...group(...args), doc: [docId, tab, term, label]
  });
  const build = link('screen-program-structure', 'build', 'Screen Program 생성 절차 (10단계)', 'Screen Program 만들기');
  const routine = link('screen-program-structure', 'build', '새 Screen을 만들 때마다 확인하는 8단계', '화면별 고정 루틴 8단계');
  const gui = link('bc410-02', 'l2', 'GUI Title (SET TITLEBAR)', 'GUI Status와 GUI Title');
  const layout = link('bc410-01', 'l3', 'Layout Editor(F6)', 'Layout Editor');
  const flow = link('screen-program-structure', 'structure', '실행 시 실제 동작 순서 · PBO ↔ PAI 흐름 보기', 'PBO와 PAI');
  const tabs = link('bc410-06', 'l1', 'Tabstrip Control 선언과 2가지 방식 비교', '탭 전환 방식 비교');
  const input = link('unit-07', 'l2', 'SELECT-OPTIONS 입력 검사 · 첫 행과 전체 조건', '입력 조건 검사');
  const patterns = {
    'screen-report': /(?:^|report|에서|에|내|본문)(?:screen|스크린|dynpro|화면)(?:을|를)?(?:생성|만들|추가|호출)|callscreen(?!.*(?:modal|팝업|startingat))|^(?:pbo|pai|pbopai|dynpro|screen|processbeforeoutput|processafterinput)$/,
    'report-start': /(?:report|리포트)(?:program|프로그램)?(?:만들|생성)/,
    'screen-start': /(?:screenprogram|modulepool|모듈풀|스크린프로그램|스크린)(?:을|를)?(?:만들|생성)/,
    'screen-fields': /getfromprogram|getfromdictionary|입력칸(?:을)?배치|화면.*(?:입력칸|필드).*(?:배치|넣|추가)/,
    'screen-icon': /icon_create|statusicon|상태아이콘|신호등/,
    'screen-grid': /grid|그리드|^alv$|alvcontrol|(?:screen|화면|dynpro).*alv|customcontrol|container|컨테이너|set_table_for_first_display|refresh_table_display/,
    'screen-back': /atexit-?command|exit-?command|필수입력.*(?:뒤로|돌아가|건너뛰|취소|나가)|(?:취소|뒤로|종료).*검증.*(?:무시|건너뛰)/,
    'screen-validate': /field.*module.*onrequest|화면.*항공사코드검사|단일필드.*검증|입력필드하나검사/,
    'screen-chain': /chain|묶음.*검증|복합.*(?:키|필드).*검증|여러필드.*검증|시작일.*종료일|carrid.*connid.*fldate/,
    'screen-confirm': /popup_to_confirm|확인팝업|저장.*안.*된.*팝업|취소.*팝업|종료.*팝업|물어보.*팝업/,
    'screen-dialog': /modal|dialogbox|startingat|endingat|팝업(?:화면|스크린|창)|서브팝업/,
    'screen-toggle': /loopatscreen|modifyscreen|^(?:checkbox|체크박스)$|(?:checkbox|체크박스).*(?:입력|활성|비활성|켜|끄)/,
    'screen-tabs-default': /activetab|(?:tabstrip|탭스트립|탭).*(?:기본|디폴트|default|처음)|(?:처음|기본|디폴트|default).*(?:탭|tabstrip)/,
    'screen-tabs-local': /(?:local|로컬).*(?:tab|탭)|(?:tab|탭).*(?:local|로컬)|localscrolling|화면만바로바꾸/,
    'screen-tabs-pai': /(?:pai).*(?:tab|탭)|(?:tab|탭).*(?:pai)|paiscrolling|공용.*subscreen|subscreen.*공용/,
    'screen-tabs': /^(?!.*(?:pai|local|로컬)).*(?:tabstrip|탭스트립|탭으로화면|탭2개|탭나누|탭(?:을)?(?:전환|만들))/,
    'no-intervals': /^(?!.*no-?extension).*nointervals/,
    'single-option': /^(?=.*no-?extension).*nointervals/
  };
  const topic = (id, phase, label, keywords, note, groups, code, links, exactTerms) => ({
    id, phase, label, keywords, note, groups, code, links, exactTerms,
    pattern: patterns[id], steps: groups.map(g => g.title)
  });

  // Keep the full examples and the code inserted at a single cursor position in sync.
  const statusCode = "SET PF-STATUS 'S0100'.";
  const titleCode = "SET TITLEBAR 'T0100'.";
  const exitPbo = `" Screen 0100 Flow Logic
PROCESS BEFORE OUTPUT.
  MODULE status_0100.
PROCESS AFTER INPUT.
  MODULE exit_0100 AT EXIT-COMMAND.`;
  const statusModule = `" O01
MODULE status_0100 OUTPUT.
  ${statusCode}
ENDMODULE.`;
  const checkCarrid = `  SELECT SINGLE carrid FROM scarr
    INTO gv_found WHERE carrid = gv_carrid.
  IF sy-subrc <> 0.
    MESSAGE '항공사 코드를 확인하세요.' TYPE 'E'.
  ENDIF.`;
  const flightChain = `  CHAIN.
    FIELD: sdyn_conn-carrid,
           sdyn_conn-connid,
           sdyn_conn-fldate.
    MODULE check_sflight ON CHAIN-REQUEST.
  ENDCHAIN.`;
  const checkFlight = `  SELECT SINGLE * INTO wa_sflight FROM sflight
    WHERE carrid = sdyn_conn-carrid
      AND connid = sdyn_conn-connid
      AND fldate = sdyn_conn-fldate.
  IF sy-subrc <> 0.
    CLEAR wa_sflight.
    MESSAGE e007(bc410).
  ENDIF.`;
  const popupCall = `    CALL FUNCTION 'POPUP_TO_CONFIRM'
      EXPORTING
        text_question         = 'Unsaved data will be lost. Cancel?'
        text_button_1         = 'Yes'
        text_button_2         = 'No'
        display_cancel_button = 'X'
      IMPORTING
        answer                = gv_answer
      EXCEPTIONS
        text_not_found        = 1
        others                = 2.`;
  const popupResult = `    IF sy-subrc = 0 AND gv_answer = '1'.
      LEAVE TO SCREEN 0.
    ENDIF.`;
  const iconCall = `  CALL FUNCTION 'ICON_CREATE'
    EXPORTING
      name                  = 'ICON_GREEN_LIGHT'
      text                  = 'Complete'
    IMPORTING
      result                = icon_status1
    EXCEPTIONS
      icon_not_found        = 1
      outputfield_too_short = 2
      others                = 3.`;
  const editInput = `      IF gv_edit = 'X'.
        screen-input = '1'.
      ELSE.
        screen-input = '0'.
      ENDIF.`;
  const initialTab = `IF my_tab_strip-activetab IS INITIAL.
  my_tab_strip-activetab = 'FC2'.
ENDIF.`;
  const fillDynnr = `  CASE my_tab_strip-activetab.
    WHEN 'FC2'.
      dynnr = '0120'.
    WHEN OTHERS.
      my_tab_strip-activetab = 'FC1'.
      dynnr = '0110'.
  ENDCASE.`;

  function option(single) {
    const suffix = single ? ' NO-EXTENSION' : '';
    return topic(single ? 'single-option' : 'no-intervals', 'declare',
      single ? '조건 한 줄에 값 하나만 입력받기' : '첫 화면에 입력칸 하나만 보여주기',
      ['SELECT-OPTIONS', 'NO INTERVALS' + suffix, 'IN'],
      single ? '비교 기호는 여전히 선택할 수 있어요. 일치만 허용하려면 SIGN과 OPTION도 검사하세요.'
        : '첫 화면에는 입력칸이 하나만 보여요. Multiple Selection에서는 여러 값이나 범위를 넣을 수 있어요.',
      [
        group('선언부 · 입력 형태 설정', 'soCarr', 'noIntervals',
          single ? ['hideMultiple', 'NO-EXTENSION까지 붙여 Multiple Selection 버튼을 숨겼나요?']
            : ['keepMultiple', 'Multiple Selection 버튼이 남도록 NO-EXTENSION을 뺐나요?']),
        group('SELECT · 입력 조건 적용', 'whereIn',
          single ? ['checkSingle', '입력칸이 하나이고 Multiple Selection 버튼도 사라졌나요?']
            : ['checkMany', 'Multiple Selection에서 AA와 LH를 함께 넣고 두 항공사가 조회되는지 확인했나요?'])
      ],
      `DATA gv_carr TYPE scarr-carrid.
DATA gt_output TYPE TABLE OF scarr.
SELECT-OPTIONS so_carr FOR gv_carr
  NO INTERVALS${suffix}.

START-OF-SELECTION.
  SELECT * FROM scarr INTO TABLE gt_output
    WHERE carrid IN so_carr.`, [input]);
  }
  const gridTableLink = link('unit-05', 'l2', 'Internal Table 타입과 변수 선언', 'Internal Table 선언');
  const gridTerms = ['ALV Grid', 'CL_GUI_ALV_GRID', 'Custom Control', 'Custom Container',
    'CL_GUI_CUSTOM_CONTAINER', 'SET_TABLE_FOR_FIRST_DISPLAY', 'REFRESH_TABLE_DISPLAY', 'IT_OUTTAB',
    'MY_CONTROL_AREA', 'I_STRUCTURE_NAME', 'INIT_CONTROL_PROCESSING', 'I_PARENT', 'CONTAINER_NAME',
    'GO_CONTAINER', 'GO_ALV_GRID'];
  const gridSyntax = {
    table: 'DATA <출력 Table> TYPE TABLE OF <DDIC Structure>.',
    refs: 'DATA go_container TYPE REF TO cl_gui_custom_container.\nDATA go_alv_grid TYPE REF TO cl_gui_alv_grid.',
    guard: 'IF go_container IS INITIAL.',
    create: "CREATE OBJECT go_container EXPORTING container_name = 'MY_CONTROL_AREA'.\nCREATE OBJECT go_alv_grid EXPORTING i_parent = go_container.",
    first: "go_alv_grid->set_table_for_first_display( EXPORTING i_structure_name = '<DDIC Structure>'\n  CHANGING it_outtab = <출력 Table> ).",
    refresh: 'ELSEIF go_alv_grid IS BOUND.\n  go_alv_grid->refresh_table_display( ).'
  };
  window.CodeWikiPlannerTopics = [
    option(false), option(true),
    topic('report-start', 'prepare', 'Report Program 만들기',
      ['SE80', 'Executable Program', 'REPORT'],
      '과제에서 지정한 이름으로 Program을 만드세요. 자동으로 생성된 REPORT 문은 그대로 두고 그 아래에 예제를 작성하세요.',
      [
        group('SE80 · Program 생성',
          ['reportPackage', '실습용 Package에서 Create → Program을 선택했나요?'],
          ['reportType', '과제에서 지정한 이름으로 Executable Program을 만들었나요?'],
          ['reportSave', 'Package와 Change Request를 확인하고 저장했나요?']),
        group('ABAP Editor · 첫 실행',
          ['reportName', 'REPORT 뒤에 방금 만든 Program 이름이 있나요?'],
          ['reportCheck', 'Syntax Check와 Activate를 마쳤나요?'],
          ['reportRun', 'F8로 실행해 출력 문구를 확인했나요?'])
      ],
      `START-OF-SELECTION.
  WRITE / 'Flight'.`,
      [link('unit-02', 'ex', 'Exercise 2: Develop a Simple ABAP Program', 'Program 생성'),
        link('abap-thinking-flow', 'flow', 'Report 구조별 사고 프로세스', 'Report 전체 흐름')]),

    topic('screen-report', 'display', 'Report에서 Screen 생성',
      ['CALL SCREEN', 'Dynpro', 'Screen 생성', 'PBO', 'PAI', 'Flow Logic', 'OK_CODE'],
      '조회와 계산이 끝난 곳에서 Screen을 호출하고 Back으로 Report에 복귀하세요.',
      [
        linkedGroup(routine, 'ABAP Editor · Report Include 연결',
          ['dynproTop', '선언부에서 TOP Include를 연결했나요?'], 'o01', 'i01'),
        linkedGroup(routine, 'TOP Include · 명령 준비', 'command', 'saveOk', 'activate'),
        linkedGroup(flow, 'START-OF-SELECTION · Screen 호출',
          ['callScreen', '조회와 계산 뒤에 CALL SCREEN을 작성했나요?']),
        linkedGroup(routine, 'Screen · 시작 화면 연결',
          ['create0100', 'CALL SCREEN 뒤의 번호를 더블클릭해 Normal Screen을 만들었나요?'], 'screen', 'ok'),
        linkedGroup(flow, 'Flow Logic · PBO와 PAI 연결', 'before', 'after', 'modules'),
        linkedGroup(gui, 'O01 · GUI Status', 'status'),
        { ...linkedGroup(gui, 'O01 · GUI Title', ['titlebar', 'SET TITLEBAR로 Screen 제목을 지정했나요?']), setupOnly: true },
        linkedGroup(flow, 'I01 · 명령 처리', 'keep', 'clear',
          ['backNormal', 'Back에서 LEAVE TO SCREEN 0으로 Report에 복귀하나요?'])
      ],
      commandTop + '\nSTART-OF-SELECTION.\n  CALL SCREEN 0100.',
      [flow, routine, gui]),

    topic('screen-start', 'prepare', 'Module Pool Program 만들기',
      ['SE80', 'Module Pool', 'SE51', 'SE93'],
      '먼저 Screen 0100을 열고 Back으로 돌아오는 Program을 만드세요. 입력칸과 조회 버튼이 필요하면 ‘입력칸과 조회 결과 배치하기’도 담으세요.',
      [
        screenSetup('o01', 'i01', 'formInclude'),
        linkedGroup(routine, 'TOP Include · 명령 준비', 'command', 'saveOk', 'activate'),
        linkedGroup(routine, 'Screen · 시작 화면 연결', 'create0100', 'screen', 'ok', 'transaction'),
        linkedGroup(flow, 'Flow Logic · PBO와 PAI 연결', 'before', 'after', 'modules'),
        linkedGroup(gui, 'O01 · GUI Status와 GUI Title', 'status',
          ['titlebar', "SET TITLEBAR 'T0100'.을 쓰고 T0100을 더블클릭해 GUI Title을 만들었나요?"]),
        linkedGroup(flow, 'I01 · 명령 처리', 'keep', 'clear',
          ['backNormal', "WHEN 'BACK'에 LEAVE TO SCREEN 0.을 작성했나요?"]),
        linkedGroup(build, '실행 · 시작 화면 확인', 'active',
          ['launch', 'T-Code로 실행하면 Screen 0100이 열리고 BACK으로 종료되나요?'])
      ],
      `${commandTop}

" Screen 0100 Flow Logic
PROCESS BEFORE OUTPUT.
  MODULE status_0100.
PROCESS AFTER INPUT.
  MODULE user_command_0100.

" O01
MODULE status_0100 OUTPUT.
  ${statusCode}
  ${titleCode}
ENDMODULE.

" I01
MODULE user_command_0100 INPUT.
  save_ok = ok_code.
  CLEAR ok_code.
  CASE save_ok.
    WHEN 'BACK'.
      LEAVE TO SCREEN 0.
  ENDCASE.
ENDMODULE.`,
      [build, routine, flow, gui]),

    topic('screen-fields', 'declare', '화면에 입력칸과 조회 결과 배치하기',
      ['Get from Dictionary', 'TOP Include', 'F6', 'Get from Program', 'SELECT SINGLE'],
      'Dictionary에서 바로 따올 필드를 먼저 세팅하고, 필요한 커스텀 변수·이름을 정리해 TOP 선언·Activate 후 Layout에서 Get from Program으로 마무리하세요.',
      [
        screenSetup('i01'),
        group('Layout · Dictionary 필드 먼저 세팅', 'create0100', 'screen',
          ['dictFirst', 'F6 → Get from Dictionary로 SDYN_CONN 등 바로 따올 수 있는 필드부터 배치했나요?']),
        group('TOP Include · 추가 변수 정리 후 선행 Activate', 'carridVar', 'fieldResult', 'command', 'saveOk', 'activate'),
        group('Layout · Get from Program 마무리 및 버튼 연결', 'ok', 'fields', 'carridField', 'output',
          ['findButton', 'Push Button에 Function Code FIND(대문자)를 넣었나요?']),
        group('PAI · 조회 처리', 'after', 'keep', 'clear', 'previous',
          ['findName', 'FIND일 때 입력한 GV_CARRID로 SCARR에서 CARRNAME을 조회하나요?']),
        group('실행 · 결과 확인', 'active',
          ['checkName', '정상 코드와 존재하지 않는 코드를 차례로 넣고 이전 항공사명이 남지 않는지 확인했나요?'])
      ],
      `" TOP Include
DATA: gv_carrid TYPE scarr-carrid,
      gv_name   TYPE scarr-carrname,
      ok_code   TYPE sy-ucomm,
      save_ok   TYPE sy-ucomm.

" Screen 0100 Flow Logic
PROCESS AFTER INPUT.
  MODULE user_command_0100.

" I01
MODULE user_command_0100 INPUT.
  save_ok = ok_code.
  CLEAR ok_code.
  CASE save_ok.
    WHEN 'FIND'.
      CLEAR gv_name.
      SELECT SINGLE carrname FROM scarr
        INTO gv_name WHERE carrid = gv_carrid.
  ENDCASE.
ENDMODULE.`, [layout, flow]),

    topic('screen-grid', 'display', 'Screen에 ALV Grid 표시하기', gridTerms,
      'Layout에 Custom Control을 배치하고 PBO에서 처음 한 번만 Grid를 만드세요. 같은 구조의 데이터가 바뀌면 기존 Grid를 갱신하세요.',
      [
        linkedGroup(gridTableLink, 'TOP Include · ALV Grid 선언',
          ['gridTable', '조회 결과를 담을 전역 Internal Table을 준비했나요?'],
          ['gridRefs', 'Container와 Grid의 Reference Variable을 전역으로 선언했나요?']),
        linkedGroup(layout, 'Layout · ALV Grid 영역',
          ['gridControl', 'Custom Control을 배치하고 Name을 지정했나요?']),
        linkedGroup(flow, 'O01 · ALV Grid 표시',
          ['gridGuard', 'PBO에서 go_container가 비어 있는지 확인했나요?'],
          ['gridCreate', 'Custom Control에 Container를 연결하고 그 안에 Grid를 만들었나요?'],
          ['gridFirst', 'SET_TABLE_FOR_FIRST_DISPLAY에 출력용 Internal Table을 전달했나요?'],
          ['gridRefresh', '같은 Grid의 데이터가 바뀌면 REFRESH_TABLE_DISPLAY를 호출하나요?']),
        group('실행 · ALV Grid 확인',
          ['gridTest', '조회 조건을 바꾸면 같은 Grid에 새 결과가 보이나요?'])
      ],
      ['" 전역 선언부', gridSyntax.table, gridSyntax.refs, '', '" PBO MODULE', gridSyntax.guard,
        gridSyntax.create, gridSyntax.first, gridSyntax.refresh, 'ENDIF.'].join('\n'),
      [gridTableLink, layout, flow], gridTerms),

    topic('screen-back', 'check', '필수 입력을 건너뛰고 돌아가기',
      ['Function Type E', 'AT EXIT-COMMAND', 'LEAVE TO SCREEN'],
      '기존 USER_COMMAND_0100의 BACK 분기를 EXIT_0100으로 옮겨요. Screen 0으로 가면 현재 화면 호출을 마치고 호출한 곳으로 돌아갑니다.',
      [
        screenSetup('o01', 'i01'),
        group('TOP Include · 명령 준비', 'command', 'saveOk', 'activate'),
        group('Screen · 명령 연결', 'create0100', 'ok'),
        group('Flow Logic · 이탈 처리 연결', 'before',
          ['exitLink', 'PAI에 AT EXIT-COMMAND를 쓰고 EXIT_0100을 더블클릭해 I01에 만들었나요?'], 'after'),
        group('O01 · GUI Status와 복귀 버튼', 'status',
          ['exitType', 'S0100의 BACK에 Function Type E를 지정하고 Activate했나요?']),
        group('I01 · 이탈 처리',
          ['exitCode', 'I01의 EXIT_0100에서 OK_CODE를 보관한 후 비우고 BACK이면 화면을 벗어나나요?']),
        group('실행 · 입력값 없이 돌아가기', 'active',
          ['exitTest', '필수 입력칸을 비워도 BACK 버튼으로 돌아갈 수 있나요?'])
      ],
      `${commandTop}

${exitPbo}
  MODULE user_command_0100.

${statusModule}

" I01
MODULE exit_0100 INPUT.
  save_ok = ok_code.
  CLEAR ok_code.
  CASE save_ok.
    WHEN 'BACK'.
      LEAVE TO SCREEN 0.
  ENDCASE.
ENDMODULE.`,
      [link('bc410-04', 'l2', 'AT EXIT-COMMAND 설정 2단계', '입력 검사 건너뛰기')], ['LEAVE TO SCREEN 0']),

    topic('screen-validate', 'check', '입력 필드 하나 검사하기',
      ['FIELD', 'MODULE', 'ON REQUEST', "TYPE 'E'"],
      '사용자가 값을 변경한 경우에만 검사해요. 처음부터 빈칸인 경우도 매번 검사하려면 ON REQUEST를 빼세요.',
      [
        screenSetup('i01'),
        group('TOP Include · 검사할 값', 'carridVar',
          ['found', 'DB에서 찾은 코드를 담을 GV_FOUND를 TYPE scarr-carrid로 선언했나요?'], 'activate'),
        group('Layout · 화면과 변수 연결', 'create0100', 'fields', 'carridField'),
        group('Flow Logic · 검사 시점 선택',
          ['fieldCheck', 'PAI에 FIELD를 쓰고 CHECK_CARRID를 더블클릭해 I01에 만들었나요?'], 'after'),
        group('I01 · 코드 확인',
          ['checkId', 'SCARR 조회 직후 SY-SUBRC를 확인하고 없는 코드에 MESSAGE TYPE E를 표시하나요?']),
        group('실행 · 다시 입력', 'active',
          ['retry', '없는 코드로 오류를 띄운 후 같은 칸에 정상 코드를 다시 입력할 수 있나요?'])
      ],
      `" TOP Include
DATA: gv_carrid TYPE scarr-carrid,
      gv_found  TYPE scarr-carrid.

" Screen 0100 Flow Logic
PROCESS AFTER INPUT.
  FIELD gv_carrid MODULE check_carrid ON REQUEST.
  MODULE user_command_0100.

" I01
MODULE check_carrid INPUT.
${checkCarrid}
ENDMODULE.`,
      [link('bc410-04', 'l1', 'FIELD · CHAIN 입력 검증', 'FIELD와 CHAIN'), layout], ['입력한 항공사 코드 검사하기']),

    topic('screen-chain', 'check', '여러 필드를 CHAIN으로 묶어 함께 검사하기',
      ['CHAIN', 'ENDCHAIN', 'ON CHAIN-REQUEST', 'MESSAGE E'],
      'CARRID + CONNID + FLDATE처럼 복합 키를 한꺼번에 검증할 때 사용해요. Error(E)가 발생하면 CHAIN 안의 필드들만 입력 가능 상태로 열리고 나머지는 잠깁니다.',
      [
        screenSetup('i01'),
        group('TOP Include · 조회 구조 선언',
          ['chainTables', 'TABLES: sdyn_conn.과 조회 결과를 담을 DATA wa_sflight TYPE sflight.를 선언했나요?'], 'activate'),
        group('Layout · 복합 키 필드 배치', 'create0100', 'screen',
          ['chainDict', 'F6 → Get from Dictionary로 SDYN_CONN-CARRID, CONNID, FLDATE를 화면에 배치했나요?']),
        group('Flow Logic · CHAIN 블록 작성',
          ['chainFlow', 'PAI에서 세 필드를 CHAIN으로 묶고 CHECK_SFLIGHT를 더블클릭해 I01에 만들었나요?']),
        group('I01 · 복합 키 존재 검증',
          ['chainSelect', 'check_sflight에서 SFLIGHT 단건 조회 실패 시 CLEAR wa_sflight. 후 MESSAGE e007(bc410).을 띄우나요?']),
        group('실행 · 오류 시 입력 잠금 확인', 'active',
          ['chainTest', '존재하지 않는 항공편 키를 넣었을 때 CHAIN 안 3개 필드만 수정 가능하고 나머지는 잠기나요?'])
      ],
      `" TOP Include
TABLES: sdyn_conn.
DATA: wa_sflight TYPE sflight.

" Screen 0100 Flow Logic (PAI)
PROCESS AFTER INPUT.
${flightChain}

" I01
MODULE check_sflight INPUT.
${checkFlight}
ENDMODULE.`,
      [link('bc410-04', 'l1', 'FIELD · CHAIN 입력 검증', 'FIELD · CHAIN 검증')]),

    topic('screen-confirm', 'check', '취소·종료 전 확인 팝업 띄우기',
      ['POPUP_TO_CONFIRM', 'AT EXIT-COMMAND', 'Function Type E'],
      '저장되지 않은 변경이 유실되기 전에 Yes/No 확인 팝업을 띄우고, Yes(answer = \'1\')일 때만 화면을 벗어나요.',
      [
        screenSetup('o01', 'i01'),
        group('TOP Include · 응답 변수 준비', 'command',
          ['answerVar', 'POPUP_TO_CONFIRM 결과를 받을 GV_ANSWER를 TYPE c LENGTH 1로 선언했나요?'], 'activate'),
        group('Screen · 명령 연결', 'create0100', 'ok'),
        group('Flow Logic · AT EXIT-COMMAND 연결', 'before',
          ['confirmExitFlow', 'PAI에 AT EXIT-COMMAND를 쓰고 EXIT_0100을 더블클릭해 I01에 만들었나요?']),
        group('O01 · GUI Status와 취소 버튼', 'status',
          ['cancelTypeE', 'S0100의 CANCEL에 Function Type E를 지정하고 Activate했나요?']),
        group('I01 · POPUP_TO_CONFIRM 호출',
          ['callPopup', 'CANCEL 분기에서 POPUP_TO_CONFIRM을 호출해 answer를 GV_ANSWER로 받았나요?'],
          ['checkYes', "호출에 성공하고 GV_ANSWER = '1'일 때만 화면을 닫나요?"]),
        group('실행 · 응답별 동작 확인', 'active',
          ['confirmTest', 'No를 누르면 화면에 머무르고 Yes를 누를 때만 빠져나가나요?'])
      ],
      `" TOP Include
DATA: ok_code   TYPE sy-ucomm,
      gv_answer TYPE c LENGTH 1.

${exitPbo}

${statusModule}

" I01
MODULE exit_0100 INPUT.
  IF ok_code = 'CANCEL'.
    CLEAR: ok_code, gv_answer.
${popupCall}
${popupResult}
  ENDIF.
ENDMODULE.`,
      [link('bc410-04', 'l2', 'POPUP_TO_CONFIRM', 'POPUP_TO_CONFIRM 팝업'),
        link('bc410-04', 'l2', 'AT EXIT-COMMAND 설정 2단계', 'AT EXIT-COMMAND')], ['gv_answer']),

    topic('screen-dialog', 'display', 'Modal Dialog Box 팝업 화면 열기',
      ['Modal dialog box', 'CALL SCREEN', 'STARTING AT', 'ENDING AT'],
      'I01에 CALL SCREEN 110을 쓰고 숫자 110을 더블클릭해 Modal dialog box를 만드세요. 팝업에서 LEAVE TO SCREEN 0.을 실행하면 0100으로 돌아와요.',
      [
        screenSetup('i01'),
        group('TOP Include · 명령 준비', 'command', 'saveOk', 'activate'),
        group('Layout · 호출 버튼 배치', 'create0100', 'ok',
          ['modalBtn', 'Screen 0100에 팝업을 열 Push Button(Function Code DETAIL)을 배치했나요?']),
        group('Flow Logic · 호출 화면의 명령 연결', 'after'),
        group('I01 · 팝업 호출과 복귀', 'keep', 'clear',
          ['callModal', "WHEN 'DETAIL'에 CALL SCREEN 110과 팝업 좌표를 작성했나요?"],
          ['modalCreate', 'CALL SCREEN의 110을 더블클릭해 Screen 0110을 Modal dialog box로 만들었나요?'],
          ['closeModal', '0110의 USER_COMMAND_0110에서 닫기 버튼을 누르면 0100으로 돌아가나요?']),
        group('실행 · 팝업 호출 및 복귀 확인', 'active',
          ['modalTest', '버튼 클릭 시 팝업이 지정 좌표에 열리고 닫으면 0100 화면으로 돌아오나요?'])
      ],
      `${commandTop}

" Screen 0100 Flow Logic
PROCESS AFTER INPUT.
  MODULE user_command_0100.

" Screen 0110 Flow Logic
PROCESS AFTER INPUT.
  MODULE user_command_0110.

" I01 (Screen 0100 PAI)
MODULE user_command_0100 INPUT.
  save_ok = ok_code.
  CLEAR ok_code.
  CASE save_ok.
    WHEN 'DETAIL'.
      CALL SCREEN 110
        STARTING AT 10 5
        ENDING   AT 70 18.
  ENDCASE.
ENDMODULE.

" I01 (Screen 0110 Modal Dialog Box PAI)
MODULE user_command_0110 INPUT.
  save_ok = ok_code.
  CLEAR ok_code.
  CASE save_ok.
    WHEN 'OK' OR 'BACK'.
      LEAVE TO SCREEN 0.
  ENDCASE.
ENDMODULE.`,
      [link('bc410-01', 'l6', 'Modal Dialog Box 동적 호출', 'Modal Dialog Box 호출')]),

    topic('screen-icon', 'display', 'Status Icon 동적으로 표시하기',
      ['Status Icon', 'ICON_CREATE', 'PBO'],
      'Layout에 Status Icon Output Field를 두고 PBO에서 Function Module ICON_CREATE로 신호등·완료 아이콘과 문구를 채워 넣어요.',
      [
        screenSetup('o01'),
        group('TOP Include · Status Icon 변수 선언',
          ['iconVar', 'Status Icon과 Identical Name으로 DATA icon_status1 TYPE icons-text.를 선언했나요?'], 'activate'),
        group('Layout · Status Icon 필드 배치', 'create0100',
          ['iconField', 'Layout에 Status Icon Output Field ICON_STATUS1을 문구가 보일 만큼 넓게 배치했나요?']),
        group('Flow Logic · PBO MODULE 연결',
          ['iconFlow', 'PBO에 MODULE을 쓰고 SET_STATUS_ICON을 더블클릭해 O01에 만들었나요?']),
        group('O01 · ICON_CREATE 호출',
          ['callIcon', "CALL FUNCTION 'ICON_CREATE'에서 name('ICON_GREEN_LIGHT'), text, IMPORTING result = icon_status1을 연결했나요?"]),
        group('실행 · 아이콘 표시 확인', 'active',
          ['iconTest', '화면 실행 시 아이콘과 문구가 OUTPUTFIELD_TOO_SHORT 없이 정상 표시되나요?'])
      ],
      `" TOP Include
DATA: icon_status1 TYPE icons-text.

" Screen 0100 Flow Logic (PBO)
PROCESS BEFORE OUTPUT.
  MODULE set_status_icon.

" O01
MODULE set_status_icon OUTPUT.
${iconCall}
ENDMODULE.`,
      [link('bc410-03', 'l1', 'Status Icon 동적 출력', 'Status Icon · ICON_CREATE')], ['ICONS-TEXT']),

    topic('screen-toggle', 'declare', '선택에 따라 입력칸 활성화하기',
      ['Checkbox', 'Group1', 'LOOP AT SCREEN', 'MODIFY SCREEN'],
      'Checkbox를 누르면 PAI를 거친 뒤 다음 PBO에서 항공사 코드 입력칸의 속성을 다시 정해요.',
      [
        screenSetup('o01', 'i01'),
        group('TOP Include · 선택 변수', 'carridVar',
          ['editFlag', 'Checkbox와 연결할 GV_EDIT를 한 글자 변수로 선언했나요?'], 'command', 'saveOk', 'activate'),
        group('Layout · 제어할 필드 지정', 'create0100', 'screen', 'ok', 'fields', 'carridField',
          ['editButton', 'GV_EDIT를 Checkbox로 만들고 Function Code EDIT를 지정했나요?'],
          ['groupEdit', 'GV_CARRID의 Group1에만 AIR를 지정하고 Checkbox는 그룹에서 뺐나요?']),
        group('Flow Logic · 화면 갱신', 'before',
          ['editModule', 'STATUS_0100 다음에 MODULE을 쓰고 MODIFY_SCREEN을 더블클릭해 O01에 만들었나요?'], 'after'),
        group('O01 · 속성 적용',
          ['editInput', 'LOOP AT SCREEN에서 AIR 그룹의 SCREEN-INPUT을 선택에 따라 1 또는 0으로 바꾸나요?'],
          ['editApply', '바꾼 속성을 MODIFY SCREEN으로 반영했나요?']),
        group('I01 · 명령 정리', 'keep', 'clear'),
        group('실행 · 변경 확인', 'active',
          ['editTest', 'Checkbox를 켰을 때만 항공사 코드를 입력할 수 있나요?'])
      ],
      `${commandTop}
DATA: gv_edit   TYPE c LENGTH 1,
      gv_carrid TYPE scarr-carrid.

" Screen 0100 Flow Logic
PROCESS BEFORE OUTPUT.
  MODULE status_0100.
  MODULE modify_screen.
PROCESS AFTER INPUT.
  MODULE user_command_0100.

" I01
MODULE user_command_0100 INPUT.
  save_ok = ok_code.
  CLEAR ok_code.
ENDMODULE.

" O01
MODULE modify_screen OUTPUT.
  LOOP AT SCREEN.
    IF screen-group1 = 'AIR'.
${editInput}
      MODIFY SCREEN.
    ENDIF.
  ENDLOOP.
ENDMODULE.`,
      [link('bc410-01', 'l4', 'SCREEN System Table 동적 제어', '화면 속성 변경'),
        link('bc410-03', 'l3', 'Checkbox와 Radio Button Group', 'Checkbox 연결')],
      ['LOOP AT SCREEN', 'MODIFY SCREEN']),

    topic('screen-tabs-default', 'init', '처음 보여줄 탭 지정하기',
      ['ACTIVETAB', 'PBO'],
      '예시에서는 두 번째 탭의 Function Code가 FC2예요. 처음 열 때만 FC2를 넣어야 다른 탭으로 옮겨도 선택이 유지돼요.',
      [
        screenSetup('o01'),
        group('TOP Include · 탭 준비', 'tabs', 'activate'),
        group('Layout · 탭 번호 확인', 'create0100', 'tabLayout',
          ['chosenTab', '처음 보여줄 탭의 Function Code를 확인했나요?']),
        group('Flow Logic · 초기화 위치',
          ['tabInit', '첫 PBO에서 Subscreen을 연결하기 전에 기본 탭을 정하나요?']),
        group('O01 · 기본 탭 설정',
          ['initialTab', 'ACTIVETAB이 비어 있을 때만 기본 탭의 Function Code를 대입하나요?'],
          ['firstSubscreen', 'PAI Scrolling이면 FILL_DYNNR에서 선택한 탭과 Subscreen 번호가 일치하나요?']),
        group('실행 · 선택 유지', 'active',
          ['retainTab', '처음에는 두 번째 탭이 보이고 첫 번째 탭을 누른 뒤에도 그 선택이 유지되나요?'])
      ],
      `" O01 · PAI Scrolling은 FILL_DYNNR의 CASE 앞에 작성
" Local Scrolling은 첫 PBO의 MODULE 안에 작성
${initialTab}`,
      [tabs, link('bc410-06', 'l2', 'PAI Tabstrip 만드는 방법', '탭별 화면 번호 지정')], ['FC2']),

    topic('screen-tabs', 'declare', 'Tabstrip과 Subscreen 연결하기',
      ['Tabstrip', 'CONTROLS', 'Subscreen'],
      '탭을 누를 때 검사나 조회가 필요하면 PAI Scrolling을, 준비된 화면끼리 전환하면 Local Scrolling을 선택하세요.',
      [
        screenSetup(),
        group('TOP Include · 탭 선언', 'tabs', 'activate'),
        group('Layout · 탭별 화면 준비', 'create0100', 'subScreens', 'tabLayout',
          ['chooseScrolling', '탭을 누를 때 PAI가 필요한지 정하고 해당 방식으로 Subscreen Area를 연결했나요?'])
      ],
      `" TOP Include
CONTROLS my_tab_strip TYPE TABSTRIP.`, [tabs, layout], ['Tabstrip과 두 개의 탭 만들기']),

    topic('screen-tabs-local', 'declare', '탭을 누르면 SAP GUI에서 바로 전환하기',
      ['Local Scrolling', 'FctType P', 'CALL SUBSCREEN'],
      '탭마다 별도 Subscreen Area를 사용해요. 탭을 바꾸는 순간에는 PAI가 실행되지 않아요.',
      [
        screenSetup(),
        group('TOP Include · 탭 선언', 'tabs', 'activate'),
        group('Layout · 탭마다 별도 영역 배치', 'create0100', 'subScreens', 'tabLayout',
          ['localCode', '두 탭의 FctType을 모두 P로 지정했나요?'],
          ['localArea', '탭의 Reference Field를 각각 AREA1, AREA2에 연결했나요?']),
        group('Flow Logic · 탭별 화면 연결',
          ['localBefore', 'PBO에서 AREA1에는 0110, AREA2에는 0120을 연결했나요?'],
          ['localAfter', 'PAI에도 두 영역의 CALL SUBSCREEN을 모두 적었나요?']),
        group('실행 · 탭 전환 확인', 'active',
          ['localTest', '탭을 바꿀 때 PAI를 거치지 않고 두 화면이 전환되나요?'])
      ],
      `" TOP Include
CONTROLS my_tab_strip TYPE TABSTRIP.

" Main Screen 0100 Flow Logic
PROCESS BEFORE OUTPUT.
  CALL SUBSCREEN area1 INCLUDING sy-cprog '0110'.
  CALL SUBSCREEN area2 INCLUDING sy-cprog '0120'.
PROCESS AFTER INPUT.
  CALL SUBSCREEN area1.
  CALL SUBSCREEN area2.`,
      [link('bc410-06', 'l2', 'Local Tabstrip 만드는 방법', 'Local Scrolling'), tabs]),

    topic('screen-tabs-pai', 'declare', '탭을 누르면 PAI에서 표시할 화면 바꾸기',
      ['PAI Scrolling', 'ACTIVETAB', 'CALL SUBSCREEN'],
      '여러 탭이 SUB_AREA 하나를 공유해요. PAI에서 탭을 선택하고 다음 PBO에서 해당 화면을 불러옵니다.',
      [
        screenSetup('o01', 'i01'),
        group('TOP Include · 탭과 화면 번호 준비', 'tabs', 'command', 'saveOk',
          ['tabDyn', 'DYNNR을 TYPE sy-dynnr로 선언했나요?'], 'activate'),
        group('Layout · 공용 영역 연결', 'create0100', 'screen', 'ok', 'subScreens', 'tabLayout',
          ['paiCodes', '두 탭의 FctType을 Normal로 두고 Reference Field를 같은 SUB_AREA에 연결했나요?']),
        group('Flow Logic · 호출 순서',
          ['paiBefore', 'PBO에서 CALL SUBSCREEN 위에 MODULE을 쓰고 FILL_DYNNR을 더블클릭해 O01에 만들었나요?'],
          ['paiAfter', 'PAI에서 USER_COMMAND_0100보다 먼저 CALL SUBSCREEN으로 현재 입력값을 전달하나요?'], 'after'),
        group('I01 · 탭 선택', 'keep', 'clear',
          ['tabChoice', 'FC1이나 FC2를 눌렀을 때만 ACTIVETAB을 변경하나요?']),
        group('O01 · 화면 번호 결정',
          ['activeDyn', 'FILL_DYNNR에서 FC1은 0110, FC2는 0120으로 연결하고 첫 탭의 기본값을 정했나요?']),
        group('실행 · 탭 전환 확인', 'active',
          ['paiTest', '탭을 누를 때 PAI를 거치고 같은 영역에서 화면이 바뀌나요?'])
      ],
      `" TOP Include
CONTROLS my_tab_strip TYPE TABSTRIP.
DATA: dynnr   TYPE sy-dynnr,
      ok_code TYPE sy-ucomm,
      save_ok TYPE sy-ucomm.

" Main Screen 0100 Flow Logic
PROCESS BEFORE OUTPUT.
  MODULE fill_dynnr.
  CALL SUBSCREEN sub_area INCLUDING sy-cprog dynnr.
PROCESS AFTER INPUT.
  CALL SUBSCREEN sub_area.
  MODULE user_command_0100.

" I01
MODULE user_command_0100 INPUT.
  save_ok = ok_code.
  CLEAR ok_code.
  CASE save_ok.
    WHEN 'FC1' OR 'FC2'.
      my_tab_strip-activetab = save_ok.
  ENDCASE.
ENDMODULE.

" O01
MODULE fill_dynnr OUTPUT.
${fillDynnr}
ENDMODULE.`,
      [link('bc410-06', 'l2', 'PAI Tabstrip 만드는 방법', 'PAI Scrolling'), tabs])
  ];

  // A step is one action at one location. The key is also used by saved checklists.
  const step = (where, instruction, code, check) => ({ where, instruction, code, check });
  const titled = (title, detail) => ({ ...detail, title });
  const main = '현재 Main Program';
  const topInclude = '현재 Program의 TOP Include';
  const top = topInclude + ' · PROGRAM 아래';
  const attributes = 'Screen 0100 · Attributes';
  const canvas = 'Screen 0100 · Layout';
  const logic = 'Screen 0100 · Flow Logic';
  const pbo = logic + ' · PROCESS BEFORE OUTPUT';
  const pai = logic + ' · PROCESS AFTER INPUT';
  const o01 = '현재 Program의 O01 Include · ';
  const i01 = '현재 Program의 I01 Include · ';
  const userCommand = i01 + 'USER_COMMAND_0100';
  const status = o01 + 'STATUS_0100';
  const exit = i01 + 'EXIT_0100';
  const run = (instruction, check) => step('SAP GUI · Screen 0100 실행', instruction, undefined, check);
  const include = role => step(main + (role === 'F01' ? ' · I01 Include 아래' : ' · TOP Include 아래'),
    `${role === 'F01' ? 'FORM을 쓸 때만 ' : ''}${role} Include 줄의 *를 지우세요. 줄이 없으면 <${role} Include 이름> 전체를 실제 이름으로 바꿔 입력하세요. Include 이름을 더블클릭해 생성하세요.`,
    `INCLUDE <${role} Include 이름>.`,
    role === 'F01' ? 'FORM을 쓰지 않으면 주석을 그대로 두고 완료하세요.' : '기존 Include가 열리면 그 이름을 그대로 사용하세요.');
  // Flow Logic holds the call. Double-clicking its name creates the matching
  // INPUT/OUTPUT block in the Include, where later steps add ABAP statements.
  const moduleCall = (where, name, instruction, code, check) => {
    const role = where === pbo ? 'O01' : 'I01';
    return step(where, `${instruction} MODULE 이름 ${name}을 더블클릭해 현재 Program의 ${role} Include를 선택하고 저장하세요.`,
      code || `MODULE ${name.toLowerCase()}.`, check);
  };
  const push = (label, command) => step(canvas,
    `Push Button을 그린 뒤 Text에 ‘${label}’, Function Code에 ${command}를 대문자로 입력하세요.`);
  // CLEAR owns the single CASE. Adding another command to a partially written
  // program only inserts a WHEN into the existing block.
  const commandCase = step(userCommand + ' · save_ok = ok_code 다음',
    '명령을 보관한 다음 OK_CODE를 비우세요. CASE save_ok가 이미 있으면 그대로 두고 빠진 줄만 채우세요.',
    'CLEAR ok_code.\nCASE save_ok.\nENDCASE.',
    '다음 단계의 WHEN은 모두 이 ENDCASE 바로 위에 넣어요.');
  const branch = (instruction, code) => step(userCommand + ' · CASE save_ok의 ENDCASE 바로 위',
    instruction, 'WHEN ' + code,
    'CASE가 없다면 CLEAR ok_code. 아래에 CASE save_ok.와 ENDCASE.를 먼저 쓰세요.');
  const findBranch = titled("WHEN 'FIND'에서 조회 전에 GV_NAME을 비웠나요?",
    branch('FIND에서 먼저 이전 항공사명을 비우세요.', "'FIND'.\n  CLEAR gv_name."));
  const modalSteps = number => {
    const target = Number(number);
    const moduleName = 'USER_COMMAND_' + number;
    return {
      callModal: titled(`WHEN 'DETAIL'에 CALL SCREEN ${target}과 팝업 좌표를 작성했나요?`,
        branch(`DETAIL을 눌렀을 때 열 팝업의 번호와 위치를 쓰세요. 이미 ${number}을 쓰고 있다면 비어 있는 번호를 고르세요.`,
          `'DETAIL'.\n  CALL SCREEN ${target} STARTING AT 10 5 ENDING AT 70 18.`)),
      modalCreate: titled(`CALL SCREEN의 ${target}을 더블클릭해 Screen ${number}을 Modal dialog box로 만들었나요?`,
        step(userCommand + " · WHEN 'DETAIL'",
          `CALL SCREEN 뒤의 ${target}을 더블클릭해 Screen ${number}을 만드세요. Attributes에서 Modal dialog box를 선택하세요.`,
          undefined, 'Element List의 OK에 OK_CODE를 넣고 Layout에 Function Code가 OK인 닫기 버튼을 놓으세요.')),
      closeModal: titled(`${number}의 ${moduleName}에서 닫기 버튼을 누르면 0100으로 돌아가나요?`,
        step(i01 + moduleName,
          `${number}의 Flow Logic에서 PROCESS AFTER INPUT 아래에 MODULE ${moduleName.toLowerCase()}.을 쓰세요. ${moduleName}을 더블클릭해 I01에 만든 뒤 MODULE 안에 작성하세요.`,
          "save_ok = ok_code.\nCLEAR ok_code.\nIF save_ok = 'OK' OR save_ok = 'BACK'.\n  LEAVE TO SCREEN 0.\nENDIF."))
    };
  };
  const tabModal = modalSteps('0130');
  const exitLink = moduleCall(pai, 'EXIT_0100', '입력 검사와 USER_COMMAND_0100 위에 한 번만 넣으세요.', 'MODULE exit_0100 AT EXIT-COMMAND.');
  const exitButton = command => step(status + ' → S0100 · Function Keys',
    `SET PF-STATUS의 S0100을 더블클릭하세요. ${command}을 지정하고 더블클릭해 Function Type을 E로 바꾼 뒤 Activate하세요.`);
  const airline = (id) => step(userCommand + ' · WHEN gv_' + id.toLowerCase(),
    `선택한 ${id}에 해당하는 CARRNAME을 읽어 화면과 이름이 같은 GV_NAME에 넣으세요.`,
    `SELECT SINGLE carrname FROM scarr INTO gv_name\n  WHERE carrid = '${id}'.`);
  const gridDeclaration = 'Program · 전역 선언부';
  const gridPbo = 'PBO · 화면 표시 전 MODULE';
  const gridSteps = {
    gridTable: titled('출력용 Internal Table 확인', step(gridDeclaration,
      '조회 결과를 담을 전역 Internal Table이 없을 때만 선언하세요.', gridSyntax.table)),
    gridRefs: titled('Container와 Grid 선언', step(gridDeclaration,
      'PBO가 다시 실행돼도 같은 객체를 쓰도록 두 참조 변수를 전역으로 선언하세요.', gridSyntax.refs)),
    gridControl: titled('Custom Control 배치', step('Screen · Layout',
      'Custom Control을 배치하고 Name에 MY_CONTROL_AREA를 입력하세요.')),
    gridGuard: titled('Container 생성 조건 작성', step(gridPbo,
      'go_container가 비어 있을 때만 Container와 ALV Grid를 생성하세요.', gridSyntax.guard + '\nENDIF.')),
    gridCreate: titled('Container와 Grid 생성', step(gridPbo + ' · IF 안',
      'Control 이름으로 Container를 만들고 Grid의 I_PARENT에 연결하세요.', gridSyntax.create)),
    gridFirst: titled('ALV Grid 최초 표시', step(gridPbo + ' · Grid 생성 직후',
      '출력 Table을 넘기고 DDIC Structure가 없으면 Field Catalog를 지정하세요.', gridSyntax.first)),
    gridRefresh: titled('ALV Grid 갱신', step(gridPbo + ' · ENDIF 앞',
      'Grid가 생성되어 있으면 같은 출력 Table의 변경 내용을 반영하세요.', gridSyntax.refresh)),
    gridTest: titled('ALV Grid 결과 확인', step('SAP GUI · 실행한 Screen',
      '데이터를 바꿔 다시 조회한 뒤 Grid의 열과 행이 새 결과와 맞는지 확인하세요.'))
  };
  const screenSteps = {
    dynproTop: step('Report · REPORT 문 바로 아래', 'TOP Include가 없으면 INCLUDE 문을 쓰고 이름을 더블클릭해 생성하세요.', 'INCLUDE <TOP 이름>.'),
    callScreen: step('Report · START-OF-SELECTION', '조회와 계산을 마친 뒤 지정된 Screen 번호로 호출하세요.', 'CALL SCREEN 0100.'),
    ...gridSteps,
    pool: step('SE80 · 과제에서 지정한 Package',
      '작업할 Module Pool을 여세요. 없으면 Package 우클릭 → Create → Program을 선택하세요. 과제에서 지정한 이름을 입력하고 Create with TOP Include를 선택해 Type M으로 저장하세요.',
      undefined, 'Main Program의 첫 INCLUDE 문에서 TOP Include 이름을 더블클릭하면 선언부가 열려요.'),
    o01: include('O01'),
    i01: include('I01'),
    formInclude: titled('FORM을 쓴다면 F01 Include를 연결했나요?', include('F01')),
    command: step(top, 'Main Program에서 TOP Include 이름을 더블클릭하세요. PROGRAM 아래에 버튼의 Function Code를 받을 변수를 한 번만 선언하세요.', 'DATA ok_code TYPE sy-ucomm.'),
    saveOk: step(top, 'OK_CODE 아래에 방금 받은 명령을 잠시 보관할 변수를 추가하세요.', 'DATA save_ok TYPE sy-ucomm.'),
    activate: step(topInclude, '추가한 선언을 저장하고 Ctrl+F3으로 Activate하세요. 이후 선언을 바꾸면 Layout의 Get from Program을 누르기 전에 다시 Activate하세요.'),
    create0100: step(main + ' · Screens',
      '0100을 더블클릭하세요. 없으면 Program 우클릭 → Create → Screen에서 0100을 입력하고 Attributes의 Screen Type을 Normal로 두세요.',
      undefined, 'Short Description에는 ‘항공편 조회’처럼 화면의 용도를 적으세요.'),
    screen: step(attributes, 'Sequence의 Next Screen에 0100을 입력하고 저장하세요. 다음 화면을 따로 지정하지 않으면 0100이 다시 열려요.'),
    ok: step('Screen 0100 · Element List', '맨 아래 Type이 OK인 행의 Name에 TOP에서 선언한 OK_CODE를 쓰고 저장하세요.',
      undefined, '두 이름이 같아야 버튼의 Function Code가 OK_CODE로 전달돼요.'),
    transaction: step(main + ' · Transactions',
      '실행용 T-Code가 없으면 Program 우클릭 → Create → Transaction에서 사용할 T-Code와 Short Text를 적고 Start object의 1번 Dialog Transaction을 선택하세요.',
      undefined, 'Program에는 현재 Main Program 이름을, Screen에는 0100을 입력하고 저장하세요.'),
    before: moduleCall(pbo, 'STATUS_0100', '아래 줄을 쓰거나 맨 앞의 *를 지우세요.'),
    after: moduleCall(pai, 'USER_COMMAND_0100', '아래 줄을 쓰거나 앞의 *를 지우세요. 입력 검사나 CALL SUBSCREEN이 있으면 그 뒤에 두세요.'),
    modules: step(logic, 'STATUS_0100을 더블클릭하면 O01의 OUTPUT, USER_COMMAND_0100을 더블클릭하면 I01의 INPUT이 열리는지 확인하세요.'),
    status: step(status, 'MODULE과 ENDMODULE 사이에 작성하세요. SET PF-STATUS가 주석으로 있으면 *를 지우고 고치세요. S0100을 더블클릭해 GUI Status를 만드세요.', statusCode,
      '이미 열리면 기존 GUI Status를 쓰세요. 버튼은 Function Keys에서 설정해요.'),
    titlebar: step(status, 'SET PF-STATUS 아래에 작성하고 T0100을 더블클릭해 GUI Title을 만드세요. 제목에는 ‘항공편 조회’를 입력하세요.', titleCode,
      '제목을 저장하고 All Titles에서 Activate하세요. GUI Status S0100도 Activate하세요.'),
    keep: step(userCommand, 'MODULE user_command_0100 INPUT. 바로 아래에서 현재 명령을 보관하세요.', 'save_ok = ok_code.'),
    clear: step(userCommand, 'SAVE_OK에 복사한 다음 줄에서 이전 명령을 지우세요. 이후 분기는 SAVE_OK로 판단해요.', 'CLEAR ok_code.'),
    backNormal: branch('S0100 → Function Keys의 Back(F3)에 BACK이 없으면 먼저 등록하세요. 아래 분기는 현재 화면 호출을 끝내요.', "'BACK'.\n  LEAVE TO SCREEN 0."),
    active: step(main, '수정한 객체를 저장하고 최상위 Program을 우클릭해 Activate하세요. Inactive Objects에서 이번에 수정한 Include와 Screen도 함께 선택하세요.',
      undefined, '실행할 T-Code가 없으면 Program 우클릭 → Create → Transaction → Dialog Transaction에서 현재 Main Program과 Screen 0100을 연결하세요.'),
    launch: run('명령 칸에 /n과 저장한 T-Code를 공백 없이 이어서 입력하고 Enter를 누르세요. 첫 화면에서 Back(F3)을 누르세요.',
      '0100에서 GUI Title이 보이고 Back을 누르면 이전 화면으로 돌아가야 해요.'),

    dictFirst: step(canvas + ' · F6', 'SDYN_CONN 같은 기존 필드가 필요하면 Get from Dictionary에서 먼저 골라 배치하세요. GV_CARRID와 GV_NAME만 쓰면 이 과정은 건너뛰세요.'),
    carridVar: step(top, '항공사 코드를 받을 변수를 SCARR의 CARRID와 같은 타입으로 선언하세요.', 'DATA gv_carrid TYPE scarr-carrid.'),
    fieldResult: step(top, '조회한 항공사명을 보관할 변수를 선언하세요. 이미 선언했다면 기존 GV_NAME을 쓰세요.', 'DATA gv_name TYPE scarr-carrname.'),
    fields: step(canvas + ' · F6', 'Name에 GV_*를 넣고 Get from Program을 누르세요. 이번에 배치할 변수만 고르세요.', undefined, '목록에 없으면 TOP Include가 Activate됐는지 확인하세요.'),
    carridField: step(canvas, 'GV_CARRID를 I/O Field로 놓고 Name을 그대로 두세요. Attributes에서 입력을 허용하세요.'),
    output: step(canvas, 'GV_NAME을 I/O Field로 놓고 Attributes에서 Output only로 설정하세요.'),
    findButton: push('조회', 'FIND'),
    findName: step(userCommand + " · WHEN 'FIND'", 'CLEAR gv_name 바로 아래에서 입력한 항공사 코드로 한 건을 조회하세요.',
      'SELECT SINGLE carrname FROM scarr\n  INTO gv_name WHERE carrid = gv_carrid.'),
    checkName: run('AA를 넣고 조회한 뒤 SCARR에 없는 코드로 다시 조회하세요.', '두 번째 조회에서 이전 항공사명이 사라져야 해요.'),
    destination: step(userCommand + " · WHEN 'NEXT'",
      'LEAVE TO SCREEN의 0200을 더블클릭하세요. 생성 창이 안 열리면 Program 우클릭 → Create → Screen에서 0200을 만드세요.',
      undefined, 'Screen Type은 Normal로 두고 Layout에 구분할 Text를 넣으세요.'),
    next: push('다음', 'NEXT'),
    navigate: branch('NEXT를 눌렀을 때 이동할 Screen 번호를 쓰세요.', "'NEXT'.\n  LEAVE TO SCREEN 0200."),
    travel: run('0100에서 다음 버튼을 누르세요.', '0200에 배치한 Text가 보여야 해요.'),

    buttons: step(top, 'Radio Button 두 개의 선택값을 담을 변수를 한 글자씩 선언하세요. 처음 선택할 GV_AA에만 초기값을 주세요.',
      "DATA gv_aa TYPE c LENGTH 1 VALUE 'X'.\nDATA gv_lh TYPE c LENGTH 1."),
    default: step(top, "GV_AA의 선언 끝에 VALUE 'X'가 있는지 확인하세요. GV_LH는 비워 두세요.",
      undefined, '같은 Radio Button Group의 두 값이 모두 X이면 실행 중 오류가 나요.'),
    result: step(top, '첫 PBO를 구분할 변수를 빈 값으로 선언하세요.', 'DATA gv_first TYPE c LENGTH 1.'),
    names: step(canvas, 'Radio Button 두 개를 놓고 각각 Name을 GV_AA, GV_LH로 지정하세요. Text에는 AA, LH를 쓰세요.'),
    group: step(canvas, '두 Radio Button만 함께 선택하고 우클릭 → Radio Button Group → Define을 누르세요.'),
    function: step(canvas, '그룹의 Function Code에 AIR를 한 번만 입력하세요. 버튼을 누르는 즉시 PAI가 실행돼요.'),
    initial: step(status, '첫 PBO에서만 AA를 조회하도록 IF로 감싸세요. GV_FIRST에 표시를 남기면 다음에는 건너뛰어요.',
      `IF gv_first IS INITIAL.
  gv_first = 'X'.
  SELECT SINGLE carrname FROM scarr INTO gv_name
    WHERE carrid = 'AA'.
ENDIF.`),
    preserve: step(status, 'GV_AA의 초기값과 AA 조회가 화면을 열 때마다 실행되지 않는지 살펴보세요. 기본 조회는 GV_FIRST를 검사하는 IF 안에만 두세요.'),
    air: branch('그룹의 Function Code를 받아 처리할 자리를 만드세요.', "'AIR'."),
    previous: titled("WHEN 'AIR'에서 조회 전에 GV_NAME을 비웠나요?",
      step(userCommand + " · WHEN 'AIR'", '어느 버튼인지 확인하기 전에 이전 항공사명을 비우세요.', 'CLEAR gv_name.')),
    branch: step(userCommand + " · WHEN 'AIR'", 'CLEAR gv_name 아래에 넣으세요. WHEN 뒤에는 TOP에서 선언한 변수명을 따옴표 없이 쓰세요.',
      "CASE 'X'.\n  WHEN gv_aa.\n  WHEN gv_lh.\nENDCASE."),
    aa: airline('AA'),
    lh: airline('LH'),
    test: run('수업용 T-Code로 실행하고 AA에서 LH로, 다시 AA로 바꿔 보세요.', 'Enter 없이도 선택한 항공사명이 바로 보여야 해요.'),
    enter: run('LH를 고른 뒤 Enter를 한 번 누르세요. 반복 조회가 의심되면 WHEN \'AIR\'의 첫 줄에 Breakpoint를 두세요.', 'Enter만 눌렀을 때는 AIR 분기를 지나지 않아야 해요.'),

    found: step(top, 'SCARR에서 찾은 코드를 받을 변수를 입력값과 별도로 선언하세요.', 'DATA gv_found TYPE scarr-carrid.'),
    fieldCheck: moduleCall(pai, 'CHECK_CARRID', 'USER_COMMAND_0100 앞에 넣으세요.',
      'FIELD gv_carrid MODULE check_carrid ON REQUEST.', 'ON REQUEST는 사용자가 값을 입력하거나 변경했을 때 검사해요.'),
    checkId: step(i01 + 'CHECK_CARRID', 'MODULE과 ENDMODULE 사이에서 항공사 코드를 조회하세요. SELECT 직후 SY-SUBRC가 0이 아니면 오류를 표시하세요.', checkCarrid),
    retry: run('SCARR에 없는 코드를 넣고 Enter를 누른 뒤 같은 칸에 AA를 넣고 다시 Enter를 누르세요.', '잘못된 값에서만 오류가 뜨고 같은 칸을 고칠 수 있어야 해요.'),
    chainTables: step(top, '화면과 값을 주고받을 SDYN_CONN, 조회 결과를 담을 WA_SFLIGHT를 선언하세요.', 'TABLES sdyn_conn.\nDATA wa_sflight TYPE sflight.'),
    chainDict: step(canvas + ' · F6', 'SDYN_CONN을 입력하고 Get from Dictionary를 누르세요. CARRID, CONNID, FLDATE를 골라 입력할 수 있게 배치하세요.'),
    chainFlow: moduleCall(pai, 'CHECK_SFLIGHT', 'USER_COMMAND_0100 위에 세 필드를 묶으세요.', flightChain),
    chainSelect: step(i01 + 'CHECK_SFLIGHT', 'MODULE 안에서 세 값이 모두 일치하는 항공편을 찾으세요. 찾지 못하면 이전 결과를 지우고 오류를 표시하세요.', checkFlight),
    chainTest: run('SFLIGHT에 있는 항공편의 날짜만 운항하지 않는 날로 바꾸고 Enter를 누르세요.', '오류가 뜨면 CHAIN 안의 세 칸만 고칠 수 있어야 해요.'),
    exitType: exitButton('BACK'),
    exitLink,
    exitCode: step(exit, '이 MODULE 안에서 BACK을 처리하세요. USER_COMMAND_0100에 기존 BACK 분기가 있다면 그 분기는 지우세요.',
      "IF ok_code = 'BACK'.\n  save_ok = ok_code.\n  CLEAR ok_code.\n  LEAVE TO SCREEN 0.\nENDIF."),
    exitTest: run('필수 입력칸을 비운 채 Back(F3)을 누르세요.', '입력 오류 없이 이전 화면으로 돌아가야 해요.'),
    answerVar: step(top, '팝업에서 누른 버튼의 번호를 받을 변수를 선언하세요.', 'DATA gv_answer TYPE c LENGTH 1.'),
    cancelTypeE: exitButton('CANCEL'),
    confirmExitFlow: exitLink,
    callPopup: step(exit, 'MODULE 첫 줄에서 CANCEL을 구분하고 팝업의 응답을 GV_ANSWER로 받으세요. 이전 명령과 응답은 호출 전에 비우세요.',
      `IF ok_code = 'CANCEL'.\n    CLEAR: ok_code, gv_answer.\n${popupCall}\nENDIF.`),
    checkYes: step(exit + ' · CALL FUNCTION 다음', 'EXCEPTIONS를 끝낸 마침표와 바깥 ENDIF 사이에 넣으세요. 호출에 성공하고 Yes를 눌렀을 때만 나가요.', popupResult),
    confirmTest: run('Cancel(F12)을 누르고 No를 선택하세요. 다시 Cancel을 눌러 Yes를 선택하세요.', 'No를 누르면 0100이 유지되고 Yes에서만 화면이 닫혀야 해요.'),

    modalBtn: push('상세', 'DETAIL'),
    ...modalSteps('0110'),
    modalTest: run('상세 버튼으로 팝업을 열고 닫기를 누르세요.', '팝업만 닫히고 호출했던 0100으로 돌아와야 해요.'),
    iconVar: step(top, '아이콘과 문구를 함께 담을 변수를 선언하세요.', 'DATA icon_status1 TYPE icons-text.'),
    iconField: step(canvas, 'Status Icon Output Field를 놓고 Name에 ICON_STATUS1을 쓰세요. 아이콘 옆에 Complete가 표시될 만큼 폭을 늘리세요.'),
    iconFlow: moduleCall(pbo, 'SET_STATUS_ICON', '화면 표시 전에 실행할 줄을 넣으세요.'),
    callIcon: step(o01 + 'SET_STATUS_ICON', 'MODULE 안에서 ICON_CREATE를 호출하고 RESULT를 Layout과 이름이 같은 변수에 연결하세요.', iconCall),
    iconTest: run('실행해서 Status Icon을 확인하세요. 잘리면 Layout의 필드 폭과 ICON_STATUS1의 길이를 확인하세요.', '초록색 아이콘과 Complete가 함께 보여야 해요.'),
    editFlag: step(top, 'Checkbox의 선택 여부를 담을 변수를 선언하세요.', 'DATA gv_edit TYPE c LENGTH 1.'),
    editButton: step(canvas, 'Checkbox를 놓고 Name에 GV_EDIT, Function Code에 EDIT를 넣으세요. 클릭하면 PAI를 거쳐 PBO가 다시 실행돼요.'),
    groupEdit: step(canvas + ' · Attributes', 'GV_CARRID의 Group1에 AIR를 넣고 GV_EDIT의 Group1은 비워 두세요.'),
    editModule: moduleCall(pbo, 'MODIFY_SCREEN', 'STATUS_0100 바로 아래에 넣으세요.'),
    editInput: step(o01 + 'MODIFY_SCREEN', 'MODULE 안에서 AIR 그룹만 골라 Checkbox가 선택됐으면 입력을 허용하고 아니면 잠그세요.',
      `LOOP AT SCREEN.\n    IF screen-group1 = 'AIR'.\n${editInput}\n    ENDIF.\nENDLOOP.`),
    editApply: step(o01 + 'MODIFY_SCREEN', 'GV_EDIT 검사 뒤, AIR 그룹을 닫는 바깥 ENDIF 바로 앞에 넣으세요.', 'MODIFY SCREEN.'),
    editTest: run('Checkbox를 켰다가 끄고 매번 항공사 코드 칸에 입력해 보세요.', '켜야만 입력할 수 있고 Checkbox 자체는 계속 눌려야 해요.'),

    tabs: step(top, 'Layout에서 쓸 Tabstrip 이름으로 선언하세요.', 'CONTROLS my_tab_strip TYPE TABSTRIP.'),
    tabDyn: step(top, '공용 영역에 표시할 Screen 번호를 담을 변수를 선언하세요.', 'DATA dynnr TYPE sy-dynnr.'),
    subScreens: step(main + ' · Screens', 'Program 우클릭 → Create → Screen에서 0110과 0120을 각각 Subscreen으로 만들고 Layout에 구분할 Text를 넣으세요.',
      undefined, 'Subscreen의 OK 칸은 비워 두세요. 이미 쓰는 번호라면 다른 번호를 골라 이후 코드도 맞추세요.'),
    tabLayout: step(canvas, 'Tabstrip Control의 Name에 MY_TAB_STRIP을 지정하세요. 탭 두 개의 Text를 넣고 Function Code를 차례로 FC1, FC2로 지정하세요.'),
    chooseScrolling: step(canvas, '바로 전환하려면 Local Scrolling을 골라 탭마다 별도 영역을 두세요. 클릭할 때 검사하려면 PAI Scrolling을 골라 한 영역을 공유하세요.',
      undefined, '선택한 방식의 작업도 담아 Flow Logic까지 연결하세요.'),
    localCode: step(canvas + ' · 탭 Attributes', 'FC1과 FC2를 각각 선택해 두 탭 모두 FctType에 P를 지정하세요.'),
    localArea: step(canvas, '탭마다 Subscreen Area를 하나씩 그려 AREA1, AREA2로 지정하세요. 각 탭의 Reference Field에 해당 이름을 입력하세요.'),
    localBefore: step(pbo, '각 영역에 표시할 Subscreen 번호를 한 줄씩 연결하세요.', "CALL SUBSCREEN area1 INCLUDING sy-cprog '0110'.\nCALL SUBSCREEN area2 INCLUDING sy-cprog '0120'."),
    localAfter: step(pai, 'USER_COMMAND_0100 위에서 두 영역의 입력값을 넘기세요. PAI에는 영역 이름만 씁니다.', 'CALL SUBSCREEN area1.\nCALL SUBSCREEN area2.'),
    localTest: run('두 탭을 번갈아 누르세요. PAI에 Breakpoint가 있다면 탭만 누를 때 멈추는지도 살펴보세요.', 'PAI를 실행하지 않고 0110과 0120이 바뀌어야 해요.'),
    paiCodes: step(canvas, 'Subscreen Area 하나를 그려 SUB_AREA로 지정하세요. 두 탭 모두 FctType은 Normal(공백), Reference Field는 SUB_AREA로 설정하세요.'),
    paiBefore: moduleCall(pbo, 'FILL_DYNNR', '화면 번호를 정한 뒤 공용 영역을 불러오도록 쓰세요.', 'MODULE fill_dynnr.\nCALL SUBSCREEN sub_area INCLUDING sy-cprog dynnr.'),
    paiAfter: step(pai, 'USER_COMMAND_0100 위에 넣어 탭을 바꾸기 전에 현재 Subscreen의 입력값을 전달하세요.', 'CALL SUBSCREEN sub_area.'),
    activeDyn: step(o01 + 'FILL_DYNNR', 'MODULE 안에 넣으세요. 기본 탭을 따로 지정한다면 그 IF 다음에 두세요. FC2이면 0120, 그 외에는 FC1과 0110을 선택해요.', fillDynnr),
    tabChoice: branch('탭을 누른 경우에만 다음 PBO에서 사용할 탭을 저장하세요.', "'FC1' OR 'FC2'.\n  my_tab_strip-activetab = save_ok."),
    paiTest: run('두 탭을 바꿔 가며 USER_COMMAND_0100의 SAVE_OK를 확인하세요.', 'FC1이면 0110, FC2이면 0120이 같은 영역에 보여야 해요.'),
    chosenTab: step(canvas, 'Local 또는 PAI Scrolling이 연결됐는지 먼저 확인하세요. 처음 열 탭의 Function Code를 적어 두세요. 예시는 두 번째 탭 FC2예요.'),
    tabInit: step(pbo, 'CALL SUBSCREEN 위에 PAI Scrolling이면 MODULE fill_dynnr.을, Local Scrolling이면 MODULE status_0100.을 두세요.',
      undefined, '해당 MODULE 이름을 더블클릭해 현재 Program의 O01 Include에 만들거나 기존 MODULE을 여세요.'),
    initialTab: step(o01 + 'FILL_DYNNR 또는 STATUS_0100', 'PAI Scrolling은 FILL_DYNNR의 CASE 앞에, Local Scrolling은 STATUS_0100 시작 부분에 넣으세요.', initialTab),
    firstSubscreen: step(o01 + 'FILL_DYNNR', 'PAI Scrolling은 CASE 안에서 FC2일 때 DYNNR이 0120인지 확인하세요. Local Scrolling은 이 단계를 건너뛰세요.'),
    retainTab: run('새로 실행해 두 번째 탭이 열리는지 확인하고 첫 번째 탭을 선택한 뒤 Enter를 누르세요.', '처음에만 두 번째 탭이 열리고 이후에는 선택한 첫 번째 탭이 유지돼야 해요.')
  };
  // Only identical work shares saved completion. Re-activating a changed
  // Include or fetching additional fields is a separate check for each goal.
  window.CodeWikiExamWorkflows.screenTaskID = (topicId, key) => {
    if ((topicId === 'screen-back' && key === 'exitLink') ||
        (topicId === 'screen-confirm' && key === 'confirmExitFlow')) return 'dynpro:exitLink';
  };

  function programFields(ids) {
    const names = [];
    if (ids.has('screen-fields') || ids.has('screen-validate') || ids.has('screen-toggle')) names.push('GV_CARRID');
    if (ids.has('screen-fields') || ids.has('screen-radio')) names.push('GV_NAME');
    return { ...screenSteps.fields,
      instruction: `Name에 GV_*를 넣고 Get from Program을 누르세요. ${names.join(', ')} 중 아직 배치하지 않은 I/O Field만 고르세요.` };
  }
  const scrollingKey = key => /^(?:local|pai|tabChoice|tabInit|initialTab|activeDyn|firstSubscreen|chosenTab|chooseScrolling)/.test(key);
  function tabStep(key, ids) {
    const paiTabs = ids.has('screen-tabs-pai');
    const localTabs = ids.has('screen-tabs-local');
    if (paiTabs && localTabs) {
      if (scrollingKey(key)) {
        return step(screenSteps[key].where, '담은 할 일에서 탭 클릭 시 입력 처리가 필요하면 PAI Scrolling만, 바로 전환하려면 Local Scrolling만 남기세요.');
      }
      return;
    }
    if (!paiTabs && !localTabs) return;
    switch (key) {
      case 'chooseScrolling':
        return paiTabs
          ? titled('PAI Scrolling에 사용할 공용 영역을 정했나요?', step(canvas, '두 탭이 공유할 Subscreen Area 이름을 SUB_AREA로 정하세요.'))
          : titled('Local Scrolling에 사용할 두 영역을 정했나요?', step(canvas, '첫 탭은 AREA1, 두 번째 탭은 AREA2에 연결하세요.'));
      case 'chosenTab':
        return step(canvas, '두 번째 탭의 Attributes에서 Function Code가 FC2인지 확인하세요.');
      case 'tabInit':
        if (paiTabs) return step(pbo, 'CALL SUBSCREEN sub_area 위의 MODULE fill_dynnr.이 한 번만 있는지 확인하세요. FILL_DYNNR을 더블클릭해 현재 Program의 O01 Include를 여세요.');
        if (['screen-start','screen-back','screen-confirm','screen-radio','screen-toggle'].some(id => ids.has(id))) {
          return step(pbo, '이미 연결한 MODULE status_0100.이 두 CALL SUBSCREEN보다 위에 있는지 확인하세요. STATUS_0100을 더블클릭해 현재 Program의 O01 Include를 여세요.');
        }
        return moduleCall(pbo, 'STATUS_0100', '두 CALL SUBSCREEN보다 위에 한 번만 넣으세요.');
      case 'initialTab':
        return paiTabs
          ? step(o01 + 'FILL_DYNNR', 'MODULE 시작 부분의 CASE my_tab_strip-activetab 앞에 넣으세요.', initialTab)
          : step(status, 'MODULE 시작 부분에 넣으세요. 첫 PBO에서만 FC2를 선택해요.', initialTab);
      case 'firstSubscreen':
        if (localTabs) return titled('두 번째 탭의 AREA2에 0120을 연결했나요?',
          step(pbo, "CALL SUBSCREEN area2의 INCLUDING 뒤에서 sy-cprog와 '0120'을 확인하세요."));
        return step(o01 + 'FILL_DYNNR', "WHEN 'FC2' 아래에 dynnr = '0120'.이 있는지 확인하세요.");
    }
  }
  const needsCommandCase = ids => ((ids.has('screen-start') || ids.has('screen-report')) && !ids.has('screen-back')) ||
    (ids.has('screen-tabs-pai') && !ids.has('screen-tabs-local')) ||
    ['screen','screen-fields','screen-radio','screen-dialog'].some(id => ids.has(id));
  window.CodeWikiExamWorkflows.screenStep = (topic, task, stage, plan) => {
    if (!/^screen(?:-|$)/.test(topic?.id) || topic.source === 'wiki-auto' || stage === 16) return null;
    const { key } = task;
    if (!Object.hasOwn(screenSteps, key)) return null;
    const ids = plan?.ids || new Set([topic.id]);
    if (topic.id.startsWith('screen-tabs')) {
      const detail = tabStep(key, ids);
      if (detail) return detail;
    }
    if (Object.hasOwn(tabModal, key) && ['screen-tabs','screen-tabs-default','screen-tabs-local','screen-tabs-pai'].some(id => ids.has(id))) {
      return tabModal[key];
    }
    switch (key) {
      case 'activate':
        if (ids.has('screen-start') && (ids.size === 1 || ids.has('screen-fields')) && !ids.has('screen-chain')) {
          return { ...screenSteps.activate, check: 'SDYN_CONN 필드를 쓴다면 Activate 전에 PROGRAM 아래에 TABLES sdyn_conn.이 한 번 있는지 확인하세요.' };
        }
        break;
      case 'ok':
        if (ids.has('screen-start') && ids.size === 1) return { ...screenSteps.ok,
          check: '조회용 입력칸과 버튼이 필요하면 ‘입력칸과 조회 결과 배치하기’를 담으세요. Layout과 I01의 SELECT가 추가돼요.' };
        break;
      case 'status':
        if (ids.has('screen-start') && !ids.has('screen-back')) {
          return titled('GUI Status S0100에 Back(F3)을 연결했나요?', { ...screenSteps.status,
            check: 'Function Keys의 Back(F3)에 BACK을 대문자로 입력하세요. Function Type은 Normal(공백)로 두고 저장하세요.' });
        }
        break;
      case 'clear':
        if (needsCommandCase(ids)) {
          return titled('OK_CODE를 비운 뒤 명령을 구분할 CASE save_ok를 한 번만 열었나요?', commandCase);
        }
        break;
      case 'previous':
        if (topic.id === 'screen-fields') return findBranch;
        break;
      case 'backNormal':
        if (ids.has('screen-back')) return titled('BACK을 EXIT_0100에서만 처리하나요?',
          step(userCommand, "기존 WHEN 'BACK'이 있으면 그 분기와 그 아래의 LEAVE TO SCREEN 0.을 지우세요.",
            undefined, needsCommandCase(ids) ? '다른 명령을 처리할 CASE save_ok는 남겨 두세요.' : 'BACK만 있던 CASE라면 CASE와 ENDCASE도 함께 지우세요.'));
        break;
      case 'subScreens':
        if (ids.has('screen-dialog')) return { ...screenSteps.subScreens,
          check: '팝업은 0130으로 구분해요. 이미 0110으로 팝업을 만들었다면 그대로 두고 탭 예시의 0110을 0130으로 바꾸세요.' };
        break;
      case 'fields':
        return programFields(ids);
      case 'dictFirst':
      case 'chainDict':
        if (ids.has('screen-fields') && ids.has('screen-chain')) {
          return titled('SDYN_CONN의 CARRID, CONNID, FLDATE를 먼저 배치했나요?', screenSteps.chainDict);
        }
        break;
      case 'checkName':
      case 'retry': {
        const test = key === 'checkName' && ids.has('screen-validate')
          ? titled('정상 코드로 조회되고 없는 코드는 입력 검사에서 멈추나요?',
            run('AA로 조회한 뒤 SCARR에 없는 코드를 넣고 다시 조회하세요.',
              '오류가 뜨면 같은 칸에 LH를 넣어 조회하세요. 검사를 통과해야 FIND가 실행돼요.'))
          : screenSteps[key];
        return ids.has('screen-toggle') ? { ...test, instruction: 'Checkbox를 켜세요. ' + test.instruction } : test;
      }
      case 'active':
        if (ids.has('screen-start')) {
          return { ...screenSteps.active, check: 'Main Program, TOP, O01, I01, Screen 0100, GUI Status와 GUI Title이 모두 활성화됐는지 확인하세요.' };
        }
        if (ids.has('screen-radio')) {
          return { ...screenSteps.active, check: '실행 전에 이번에 수정한 객체가 Inactive Objects에 남아 있지 않은지 확인하세요.' };
        }
        break;
    }
    return screenSteps[key];
  };

  // Exam hints deliberately do not read task.text, topic.code or the worked
  // examples above. A saved key identifies the action, not the exercise data.
  const hintAt = where => (title, instruction, syntax) => ({
    title, where, instruction, ...(syntax ? { syntax } : {})
  });
  const atTop = hintAt(top);
  const atLayout = hintAt('Screen · Layout');
  const atEditor = hintAt('Screen · Layout → Dictionary/Program Fields (F6)');
  const atPbo = hintAt('Screen · Flow Logic → PROCESS BEFORE OUTPUT');
  const atPai = hintAt('Screen · Flow Logic → PROCESS AFTER INPUT');
  const atStatus = hintAt('O01 Include · 화면 표시 전 MODULE');
  const atKeys = hintAt('GUI Status · Function Keys');
  const atCommand = hintAt('I01 Include · 명령 처리 MODULE');
  const atCase = hintAt('I01 Include · 명령 처리 CASE 안');
  const atExit = hintAt('I01 Include · AT EXIT-COMMAND로 연결한 MODULE');
  const atRadio = hintAt('I01 Include · Radio Button의 WHEN 안');
  const atTab = hintAt('Screen · Layout → Tabstrip');
  const atDyn = hintAt('O01 Include · Subscreen 번호를 정하는 MODULE');
  const testAt = hintAt('SAP GUI · 실행한 Screen');
  const includeHint = hintAt('Main Program · TOP Include 아래');
  const leaveHint = atPai('AT EXIT-COMMAND 연결',
    '입력 검사 앞에 MODULE을 적고 이름을 더블클릭해 I01 Include에 만드세요.',
    'MODULE <이탈 처리 이름> AT EXIT-COMMAND.');
  const screenHints = {
    dynproTop: hintAt('Report · REPORT 문 바로 아래')('TOP Include 연결',
      'TOP Include가 없으면 INCLUDE 문을 쓰고 이름을 더블클릭해 만드세요.', 'INCLUDE <TOP 이름>.'),
    callScreen: hintAt('Report · START-OF-SELECTION 끝')('CALL SCREEN 작성',
      '조회와 계산 뒤에 요구사항의 Screen 번호로 호출하세요.', 'CALL SCREEN <Screen 번호>.'),
    ...Object.fromEntries(Object.entries(gridSteps).map(([key, s]) =>
      [key, hintAt(s.where)(s.title, s.instruction, s.code)])),
    pool: hintAt('SE80 · Package → Create → Program')('Module Pool 준비',
      '지정된 이름으로 Create with TOP Include를 선택해 Type M으로 저장하세요.'),
    o01: includeHint('PBO용 O01 Include 준비', 'O01의 INCLUDE 문 앞에 있는 *를 지우고 이름을 더블클릭하세요.', 'INCLUDE <PBO용 이름>.'),
    i01: includeHint('PAI용 I01 Include 준비', 'I01의 INCLUDE 문 앞에 있는 *를 지우고 이름을 더블클릭하세요.', 'INCLUDE <PAI용 이름>.'),
    formInclude: hintAt('Main Program · I01 Include 아래')('F01 Include 필요 여부 확인', 'FORM이 필요할 때만 F01의 주석을 풀고 Include 이름을 더블클릭하세요.'),
    command: atTop('Function Code 변수 선언', 'Screen의 Function Code를 받을 변수를 TYPE SY-UCOMM으로 선언하세요.'),
    saveOk: atTop('Function Code 보관 변수 선언', 'PAI에서 Function Code를 복사해 둘 변수를 같은 TYPE으로 선언하세요.'),
    activate: hintAt(topInclude)('TOP Include Activate', 'Screen에서 변수를 불러오기 전에 선언을 저장하고 Ctrl+F3으로 Activate하세요.'),
    create0100: hintAt('Main Program → Create → Screen')('시작 Screen 준비', '지정된 번호로 시작 Screen을 열거나 새로 만들어 Screen Type을 확인하세요.'),
    screen: hintAt('시작 Screen · Attributes → Sequence')('Next Screen 지정', '같은 Screen을 계속 쓴다면 Next Screen에 현재 Screen 번호를 입력하세요.'),
    ok: hintAt('시작 Screen · Element List → OK')('OK Field 연결', 'OK 행의 Name에 TOP Include에서 선언한 Function Code 변수 이름을 입력하세요.'),
    transaction: hintAt('Main Program → Create → Transaction')('Dialog Transaction 연결', 'Dialog Transaction에 현재 Program 이름과 시작 Screen 번호를 입력하세요.'),
    before: atPbo('PBO MODULE 연결', '표시 전 MODULE의 주석을 풀고 이름을 더블클릭해 O01 Include에 만드세요.', 'MODULE <표시 전 처리 이름>.'),
    after: atPai('PAI MODULE 연결', '입력 처리 끝에 MODULE을 쓰고 이름을 더블클릭해 I01 Include에 만드세요.', 'MODULE <명령 처리 이름>.'),
    modules: hintAt('시작 Screen · Flow Logic')('MODULE 연결 확인', '각 MODULE을 더블클릭해 PBO는 O01, PAI는 I01에서 열리는지 확인하세요.'),
    status: atStatus('GUI Status 만들기', 'SET PF-STATUS에 쓴 이름을 더블클릭해 필요한 버튼을 등록하세요.', "SET PF-STATUS '<이름>'."),
    titlebar: atStatus('GUI Title 만들기', 'SET TITLEBAR의 이름을 더블클릭해 제목을 넣고 All Titles에서 Activate하세요.', "SET TITLEBAR '<이름>'."),
    keep: atCommand('Function Code 복사', 'MODULE 시작 부분에서 현재 Function Code를 보관 변수에 복사하세요.'),
    clear: atCommand('Function Code 변수 CLEAR', '보관 변수에 복사한 직후 Screen에서 받은 Function Code 변수만 CLEAR하세요.'),
    backNormal: atCase('Back(F3) 처리', 'Back의 WHEN에서 LEAVE TO SCREEN 0으로 현재 Screen 호출을 끝내세요.'),
    active: hintAt('Main Program → Activate → Inactive Objects')('Inactive Objects 선택', '수정한 Include, Screen과 GUI 객체를 모두 선택해 함께 Activate하세요.'),
    launch: hintAt('SAP GUI · Command Field')('T-Code 실행 및 Back 확인', '연결한 T-Code로 실행해 첫 Screen이 열리고 Back(F3)이 작동하는지 확인하세요.'),

    dictFirst: atEditor('Dictionary Field 배치', 'Get from Dictionary에서 필요한 Field를 찾아 먼저 배치하세요.'),
    carridVar: atTop('I/O Field 입력 변수 선언', '입력할 Field와 같은 Data Type으로 값을 받을 변수를 선언하세요.'),
    fieldResult: atTop('I/O Field 출력 변수 선언', '결과를 표시할 Field의 Data Type을 확인하고 출력용 변수를 선언하세요.'),
    fields: atEditor('Get from Program 실행', 'Get from Program에서 방금 Activate한 Screen용 변수만 선택하세요.'),
    carridField: atLayout('입력용 I/O Field 연결', 'I/O Field의 Name을 입력 변수와 맞추고 입력을 허용하세요.'),
    output: atLayout('Output only 설정', '결과 변수와 같은 이름의 I/O Field를 배치하고 Output only로 설정하세요.'),
    findButton: atLayout('조회용 Push Button 배치', 'Push Button을 그리고 조회용 Function Code를 지정하세요.'),
    previous: atCase('SELECT 전 결과 CLEAR', '조회 버튼의 WHEN을 추가하고 SELECT 전에 결과 변수를 CLEAR하세요.'),
    findName: hintAt('I01 Include · 조회 버튼의 WHEN 안')('SELECT SINGLE로 조회', '입력값을 WHERE 조건에 넣고 조회한 값을 INTO로 출력 변수에 담으세요.'),
    checkName: testAt('I/O Field 갱신 확인', '조회되는 값과 없는 값을 연달아 넣어 이전 결과가 남지 않는지 확인하세요.'),
    next: atLayout('이동용 Push Button 배치', 'Push Button에 다음 Screen으로 이동할 Function Code를 지정하세요.'),
    navigate: atCase('LEAVE TO SCREEN 지정', '이동 버튼의 WHEN에서 LEAVE TO SCREEN 뒤에 지정된 Screen 번호를 쓰세요.', 'LEAVE TO SCREEN <대상 번호>.'),
    destination: hintAt('I01 Include · LEAVE TO SCREEN')('이동할 Screen 준비', '대상 번호를 더블클릭해 해당 Screen을 열거나 생성하세요.'),
    travel: testAt('Screen 이동 확인', '이동 버튼을 눌러 지정된 Screen이 열리는지 확인하세요.'),

    exitLink: leaveHint,
    confirmExitFlow: leaveHint,
    exitType: atKeys('Back의 Function Type 지정', 'Back의 Function Code를 더블클릭하고 Function Type을 E로 설정하세요.'),
    exitCode: atExit('LEAVE TO SCREEN 0으로 복귀', 'Back이면 Function Code 변수를 비우고 LEAVE TO SCREEN 0으로 복귀하세요.'),
    exitTest: testAt('Back 입력 검사 생략 확인', '필수 I/O Field를 비운 채 Back(F3)을 눌러 검사 없이 복귀하는지 확인하세요.'),
    answerVar: atTop('ANSWER 변수 선언', 'POPUP_TO_CONFIRM의 ANSWER를 받을 변수를 선언하세요.'),
    cancelTypeE: atKeys('Cancel의 Function Type 지정', 'Cancel의 Function Code를 더블클릭하고 Function Type을 E로 설정하세요.'),
    callPopup: atExit('POPUP_TO_CONFIRM 호출', '취소 명령을 비운 뒤 POPUP_TO_CONFIRM을 호출해 선택 결과를 받으세요.'),
    checkYes: atExit('SY-SUBRC와 ANSWER 확인', 'SY-SUBRC가 0이고 사용자가 종료에 동의했을 때만 Screen을 닫으세요.'),
    confirmTest: testAt('Cancel 응답별 동작 확인', 'Cancel(F12)을 누른 뒤 No와 Yes에서 Screen이 각각 어떻게 바뀌는지 확인하세요.'),

    found: atTop('SELECT 결과 변수 선언', '입력값을 덮어쓰지 않도록 조회 결과를 담을 변수를 별도로 선언하세요.'),
    fieldCheck: atPai('FIELD ON REQUEST 연결', 'PAI의 명령 처리 앞에 FIELD를 쓰고 MODULE 이름을 더블클릭해 I01에 만드세요.', 'FIELD <입력 필드> MODULE <검사 이름> ON REQUEST.'),
    checkId: hintAt('I01 Include · FIELD 검사 MODULE')('SY-SUBRC로 입력값 검사', 'SELECT 직후 SY-SUBRC가 0이 아니면 MESSAGE로 오류를 표시하세요.'),
    retry: testAt('오류 후 I/O Field 재입력 확인', '잘못된 값을 입력한 뒤 같은 칸에서 다시 입력할 수 있는지 확인하세요.'),
    chainTables: atTop('CHAIN용 TABLES 선언', 'Screen의 Field 원본을 TABLES로 선언하고 검사 결과를 담을 Work Area를 준비하세요.'),
    chainDict: atEditor('CHAIN 대상 Field 배치', 'Get from Dictionary에서 함께 검사할 Field를 골라 배치하세요.'),
    chainFlow: atPai('ON CHAIN-REQUEST 연결', 'CHAIN 안에 검사할 FIELD를 모으고 MODULE 이름을 더블클릭해 I01에 만드세요.', 'MODULE <검사 이름> ON CHAIN-REQUEST.'),
    chainSelect: hintAt('I01 Include · CHAIN 검사 MODULE')('CHAIN 입력값 조합 검사', '입력한 값을 함께 조회하고 조건이 맞지 않으면 결과를 비운 뒤 오류를 표시하세요.'),
    chainTest: testAt('CHAIN 재입력 범위 확인', '잘못된 조합을 입력해 CHAIN으로 묶은 칸만 수정할 수 있는지 확인하세요.'),

    modalBtn: atLayout('Modal용 Push Button 배치', 'Modal Screen을 열 Push Button에 Function Code를 지정하세요.'),
    callModal: atCase('CALL SCREEN 위치 지정', '버튼의 WHEN에서 지정된 위치와 크기에 맞춰 CALL SCREEN을 작성하세요.',
      'CALL SCREEN <팝업 번호>\n  STARTING AT <왼쪽 열> <위 행> ENDING AT <오른쪽 열> <아래 행>.'),
    modalCreate: hintAt('I01 Include · CALL SCREEN → Attributes')('Modal dialog box 생성', 'Screen 번호를 더블클릭해 만들고 Screen Type을 Modal dialog box로 설정하세요.'),
    closeModal: hintAt('Modal Screen · Flow Logic → PAI → I01 Include')('Modal Screen 닫기 처리', 'PAI MODULE을 더블클릭해 닫기 버튼의 WHEN에 LEAVE TO SCREEN 0을 넣으세요.'),
    modalTest: testAt('Modal Screen 복귀 확인', 'Modal Screen의 위치를 확인하고 닫았을 때 원래 Screen으로 복귀하는지 확인하세요.'),
    iconVar: atTop('Status Icon 변수 선언', '화면에 표시할 Status Icon과 설명을 담을 변수를 선언하세요.'),
    iconField: atLayout('Status Icon 배치', 'Status Icon의 Name을 TOP 변수와 맞추고 설명이 보이도록 폭을 조절하세요.'),
    iconFlow: atPbo('Status Icon MODULE 연결', 'Status Icon용 MODULE을 쓰고 이름을 더블클릭해 O01 Include에 만드세요.'),
    callIcon: hintAt('O01 Include · Status Icon 처리 MODULE')('ICON_CREATE 호출', '상태에 따라 ICON_CREATE를 호출해 RESULT를 Screen 변수에 연결하세요.'),
    iconTest: testAt('Status Icon 표시 확인', '상태를 바꿔 Status Icon이 맞게 바뀌고 설명이 잘리지 않는지 확인하세요.'),

    editFlag: atTop('Checkbox 변수 선언', 'Checkbox의 선택 여부를 받을 한 글자 변수를 선언하세요.'),
    editButton: atLayout('Checkbox에 명령 연결', 'Checkbox의 Name을 TOP 변수와 맞추고 클릭할 때 보낼 Function Code를 넣으세요.'),
    groupEdit: hintAt('Screen · Layout → Attributes → Group1')('I/O Field의 Group1 지정', 'Checkbox로 켜고 끌 I/O Field에만 같은 Group1 값을 지정하세요.'),
    editModule: atPbo('PBO에 속성 변경 MODULE 연결', '입력 속성을 바꿀 MODULE을 쓰고 이름을 더블클릭해 O01 Include에 만드세요.'),
    editInput: hintAt('O01 Include · LOOP AT SCREEN 안')('SCREEN-INPUT 설정', 'SCREEN-GROUP1을 확인하고 Checkbox 값에 따라 SCREEN-INPUT을 바꾸세요.'),
    editApply: hintAt('O01 Include · 그룹 조건 안, 속성 변경 직후')('MODIFY SCREEN 적용', '조건문을 닫기 전에 MODIFY SCREEN으로 현재 필드의 속성을 반영하세요.'),
    editTest: testAt('I/O Field 입력 상태 확인', 'Checkbox를 켰다가 꺼서 지정한 입력칸만 상태가 바뀌는지 확인하세요.'),

    buttons: atTop('Radio Button 변수 선언', 'Radio Button마다 선택 여부를 담을 한 글자 변수를 선언하세요.'),
    default: atTop('Default 값 지정', "그룹마다 처음 선택할 Radio Button 하나의 DATA 선언 끝에만 VALUE 'X'를 넣으세요."),
    result: atTop('첫 PBO 확인용 변수 선언', '첫 PBO인지 구분할 변수를 선언하고 처음에는 비워 두세요.'),
    names: atLayout('Radio Button 배치', '선택지마다 Radio Button을 배치하고 Name을 해당 TOP 변수와 맞추세요.'),
    group: hintAt('Screen · Layout → Radio Button Group → Define')('Radio Button Group 지정', '동시에 하나만 선택할 버튼을 함께 선택해 한 그룹으로 묶으세요.'),
    function: atLayout('Function Code 지정', 'Radio Button Group에 공통 Function Code를 하나만 지정하세요.'),
    air: atCase('Function Code별 WHEN 추가', 'Radio Button Group의 Function Code에 맞는 WHEN을 추가하세요.'),
    branch: atRadio('CASE로 Radio Button 구분', 'CASE에서 선택 표시 값을 비교하고 각 WHEN에 변수 이름을 따옴표 없이 쓰세요.', 'CASE <선택 표시 값>.\n  WHEN <선택 변수>.'),
    aa: atRadio('WHEN별 SELECT 조건 지정', '선택한 Radio Button의 WHEN 안에서 WHERE 조건에 맞춰 조회하세요.'),
    lh: atRadio('나머지 WHEN 분기 작성', '나머지 선택지의 WHEN에도 각각의 조건을 적용하고 같은 출력 변수에 결과를 담으세요.'),
    initial: atStatus('첫 PBO에서 Default 값 조회', '첫 PBO에서만 Default 값으로 조회하도록 IF 조건을 걸고 처리 여부를 기록하세요.'),
    preserve: atStatus('다음 PBO에서 선택 유지', '다음 PBO에서 Default 값이 사용자 선택과 조회 결과를 덮어쓰지 않는지 확인하세요.'),
    test: testAt('Radio Button별 결과 확인', '각 Radio Button을 눌러 조건에 맞는 결과가 즉시 보이는지 확인하세요.'),
    enter: testAt('Enter로 중복 실행 확인', '선택을 바꾼 뒤 Enter만 눌러 직전 조회가 반복되지 않는지 확인하세요.'),

    tabs: atTop('Tabstrip 선언', 'Layout에 배치할 Tabstrip과 같은 이름으로 CONTROLS를 선언하세요.', 'CONTROLS <이름> TYPE TABSTRIP.'),
    subScreens: hintAt('Main Program → Create → Screen')('탭별 Subscreen 생성', '각 탭에 지정된 번호로 Subscreen을 만들고 OK Field는 비워 두세요.'),
    tabLayout: atTab('탭별 Function Code 지정', 'Tabstrip 이름을 TOP 선언과 맞추고 각 탭에 다른 Function Code를 지정하세요.'),
    chooseScrolling: atTab('Tabstrip 전환 방식 선택', '입력 검사가 필요하면 PAI Scrolling, 바로 전환하면 Local Scrolling을 고르세요.'),
    chosenTab: atTab('Default 탭의 명령 확인', '처음 표시할 탭을 찾아 해당 탭의 Function Code를 확인하세요.'),
    tabInit: atPbo('PBO에서 탭 초기화 위치 확인', 'CALL SUBSCREEN 앞의 MODULE 이름을 더블클릭해 O01 Include를 여세요.'),
    initialTab: atStatus('ACTIVETAB에 Default 지정', 'ACTIVETAB이 비었을 때만 Default 탭의 Function Code를 넣으세요.'),
    firstSubscreen: atDyn('Default 탭의 Subscreen 확인', 'Default 탭의 Subscreen 번호가 요구사항과 일치하는지 확인하세요.'),
    retainTab: testAt('ACTIVETAB 유지 확인', 'Default 탭이 처음에만 열리고 다른 탭을 선택하면 그 선택이 유지되는지 확인하세요.'),
    localCode: atTab('탭별 FctType을 P로 지정', '각 탭의 FctType을 P로 지정하세요.'),
    localArea: atTab('탭별 Subscreen Area 연결', '탭마다 Subscreen Area를 그리고 해당 이름을 각 탭의 Reference Field에 넣으세요.'),
    localBefore: atPbo('탭별 CALL SUBSCREEN 작성', '각 영역에 표시할 Subscreen을 CALL SUBSCREEN으로 연결하세요.', 'CALL SUBSCREEN <영역> INCLUDING <Program> <화면 번호>.'),
    localAfter: atPai('PAI에 CALL SUBSCREEN 추가', '명령 처리 전에 PBO와 같은 영역마다 CALL SUBSCREEN을 작성하세요.', 'CALL SUBSCREEN <영역>.'),
    localTest: testAt('Local Scrolling 확인', '탭을 바꿀 때 PAI를 실행하지 않고 해당 화면이 표시되는지 확인하세요.'),
    tabDyn: atTop('Subscreen 번호 변수 선언', '현재 탭에 표시할 Subscreen 번호를 저장할 변수를 선언하세요.'),
    paiCodes: atTab('공용 Subscreen Area 연결', 'FctType은 공백으로 두고 모든 탭의 Reference Field에 같은 영역 이름을 넣으세요.'),
    paiBefore: atPbo('공용 CALL SUBSCREEN 작성', 'CALL SUBSCREEN 앞에 번호 결정 MODULE을 쓰고 이름을 더블클릭해 O01에 만드세요.',
      'MODULE <번호 결정 이름>.\nCALL SUBSCREEN <공용 영역> INCLUDING <Program> <번호 변수>.'),
    paiAfter: atPai('PAI에 CALL SUBSCREEN 연결', '명령 처리 전에 공용 영역 이름만 넣어 CALL SUBSCREEN을 작성하세요.', 'CALL SUBSCREEN <공용 영역>.'),
    tabChoice: atCase('선택한 탭을 ACTIVETAB에 저장', '탭을 누른 경우에만 해당 Function Code를 ACTIVETAB에 저장하세요.'),
    activeDyn: atDyn('탭별 Subscreen 번호 결정', 'ACTIVETAB이 비었으면 Default 탭을 지정하고 탭에 맞는 Subscreen 번호를 정하세요.'),
    paiTest: testAt('PAI Scrolling 확인', '탭을 누르면 PAI를 거쳐 공용 영역에 올바른 Subscreen이 뜨는지 확인하세요.')
  };
  // Concrete starting values for the default Report, kept separate from
  // the generic hints for existing exercises and Module Pools.
  const defaultScreenHints = {
    command: atTop('OK_CODE 선언', 'Screen의 Function Code를 받을 OK_CODE를 선언하세요.', 'DATA ok_code TYPE sy-ucomm.'),
    saveOk: atTop('SAVE_OK 선언', 'PAI에서 OK_CODE를 비우기 전에 값을 보관할 변수를 선언하세요.', 'DATA save_ok TYPE sy-ucomm.'),
    callScreen: hintAt('Report · START-OF-SELECTION 끝')('CALL SCREEN 0100 작성',
      '조회와 계산 뒤에 호출하고 과제에 다른 번호가 있으면 그 번호를 사용하세요.', 'CALL SCREEN 0100.'),
    create0100: hintAt('Report · CALL SCREEN 뒤의 번호')('Screen 0100 생성',
      '번호를 더블클릭해 Normal Screen을 만들고 Short Description을 입력하세요.'),
    screen: hintAt('Screen · Attributes → Sequence')('Next Screen 지정',
      '같은 Screen에 머물도록 Next Screen에 현재 번호를 입력하세요.'),
    ok: hintAt('Screen · Element List → OK')('OK Field에 OK_CODE 연결',
      'OK 행의 Name에 TOP Include에서 선언한 OK_CODE를 입력하세요.'),
    keep: atCommand('OK_CODE를 SAVE_OK에 복사', 'PAI의 명령 처리 MODULE 첫 줄에서 Function Code를 보관하세요.', 'save_ok = ok_code.'),
    clear: atCommand('OK_CODE 초기화와 CASE 분기',
      'OK_CODE를 CLEAR한 뒤 SAVE_OK로 분기하고 ENDCASE로 닫으세요.', 'CLEAR ok_code.\nCASE save_ok.\n  WHEN \'BACK\'.\n    LEAVE TO SCREEN 0.\nENDCASE.'),
    status: atStatus('GUI Status 만들기', 'SET PF-STATUS의 이름을 더블클릭해 Back(F3)에 BACK을 등록하고 Activate하세요.',
      "SET PF-STATUS '<이름>'."),
    backNormal: atCase('Back으로 Report 복귀', 'BACK 분기에서 현재 Screen 호출을 종료하세요.', "WHEN 'BACK'.\n  LEAVE TO SCREEN 0.")
  };
  window.CodeWikiExamWorkflows.screenHint = (topic, task, stage, plan) => {
    if (!/^screen(?:-|$)/.test(topic?.id) || topic.source === 'wiki-auto' || task?.custom || stage === 16) return null;
    const key = task?.key;
    if (!Object.hasOwn(screenHints, key)) return null;
    const base = screenHints[key];
    const ids = plan?.ids || new Set([topic.id]);
    if (plan?.defaultScreen && Object.hasOwn(defaultScreenHints, key) &&
        !(ids.has('screen-back') && ['status', 'clear', 'backNormal'].includes(key))) return defaultScreenHints[key];
    if (plan?.program === 'report' || topic.id === 'screen-report') {
      if (key === 'create0100') return hintAt('Report · CALL SCREEN 뒤의 번호')('Normal Screen 생성',
        '번호를 더블클릭해 생성하고 Short Description과 Screen Type을 확인하세요.');
      if (key === 'o01' || key === 'i01') {
        const role = key === 'o01' ? 'PBO' : 'PAI';
        return hintAt('Report · Event Block 아래')(base.title,
          '기존 Include가 없으면 Program 끝에 INCLUDE 문을 쓰고 이름을 더블클릭해 만드세요.', 'INCLUDE <' + role + '용 이름>.');
      }
      if (key === 'backNormal' && !ids.has('screen-back')) return atCase('Back으로 Report 복귀',
        'Back의 Function Code에서 현재 Screen 호출을 종료하세요.',
        "WHEN '<Back 코드>'.\n  LEAVE TO SCREEN 0.");
    }
    const local = ids.has('screen-tabs-local');
    const paiTabs = ids.has('screen-tabs-pai');
    if (local && paiTabs && scrollingKey(key)) {
      return hintAt('담은 할 일 · 탭 전환 방식')(base.title, '같은 탭에 사용할 Local Scrolling과 PAI Scrolling 중 한 가지를 남기세요.');
    }
    switch (key) {
      case 'status':
        if ((ids.has('screen-start') || ids.has('screen-report')) && !ids.has('screen-back')) return { ...base,
          instruction: 'SET PF-STATUS의 이름을 더블클릭해 Function Keys에 Back(F3)을 등록하세요.' };
        break;
      case 'clear':
        if (needsCommandCase(ids)) return atCommand('CLEAR 후 CASE 분기 준비',
          'Function Code 변수를 CLEAR한 뒤 보관한 값으로 분기할 CASE를 한 번만 작성하세요.',
          'CASE <보관 변수>.\n  WHEN <명령 값>.');
        break;
      case 'backNormal':
        if (ids.has('screen-back')) return atCase('Back 중복 처리 확인',
          'Back은 이탈 MODULE에서만 처리하도록 일반 CASE 분기에서 빼세요.');
        break;
      case 'previous':
        if (topic.id === 'screen-radio') return atRadio('선택 변경 전 결과 CLEAR',
          '선택한 버튼을 구분하기 전에 직전 조회 결과를 CLEAR하세요.');
        break;
      case 'dictFirst':
        if (ids.has('screen-chain')) return screenHints.chainDict;
        break;
      case 'checkName':
        if (ids.has('screen-validate')) return testAt('PAI 입력 검사와 조회 확인',
          '잘못된 값은 검사에서 멈추고 올바른 값만 조회되는지 확인하세요.');
        break;
      case 'retry':
        if (ids.has('screen-toggle')) return testAt(base.title,
          'Checkbox로 입력을 허용한 뒤 잘못된 값을 넣고 같은 칸에서 다시 입력하세요.');
        break;
      case 'subScreens':
        if (ids.has('screen-dialog')) return { ...base,
          instruction: 'Modal과 다른 번호로 탭별 Subscreen을 만들고 OK Field는 비워 두세요.' };
        break;
      case 'chooseScrolling':
        if (local) return atTab('탭별 Subscreen Area 확인', 'Local Scrolling에 필요한 Subscreen Area를 탭마다 따로 준비하세요.');
        if (paiTabs) return atTab('공용 Subscreen Area 확인', 'PAI Scrolling으로 전환할 탭이 공유할 Subscreen Area를 준비하세요.');
        break;
      case 'tabInit':
        if (local) return atPbo('Default 탭 설정 위치 확인',
          'PBO의 화면 표시 MODULE이 CALL SUBSCREEN보다 먼저 실행되도록 연결하세요.');
        break;
      case 'initialTab':
        if (paiTabs) return atDyn(base.title, 'Subscreen 번호를 정하기 전에 ACTIVETAB이 비었을 때만 Default 탭을 지정하세요.');
        break;
      case 'firstSubscreen':
        if (local) return atPbo(base.title, 'Default 탭의 영역과 Screen 번호가 같은 CALL SUBSCREEN에 있는지 확인하세요.');
        break;
    }
    return base;
  };
})();
