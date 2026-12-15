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
  const build = link('screen-program-structure', 'build', 'Screen Program 생성 절차 (10단계)', 'Screen Program 만들기');
  const layout = link('bc410-01', 'l3', 'Layout Editor(F6)', 'Layout Editor');
  const flow = link('screen-program-structure', 'structure', '실행 시 실제 동작 순서 · PBO ↔ PAI 흐름 보기', 'PBO와 PAI');
  const tabs = link('bc410-06', 'l1', 'Tabstrip Control 선언과 2가지 방식 비교', '탭 전환 방식 비교');
  const input = link('unit-07', 'l2', 'SELECT-OPTIONS 입력 검사 · 첫 행과 전체 조건', '입력 조건 검사');
  const patterns = {
    'report-start': /(?:report|리포트)(?:program|프로그램)?(?:만들|생성)/,
    'screen-start': /(?:screenprogram|modulepool|모듈풀|스크린프로그램|스크린)(?:을|를)?(?:만들|생성)/,
    'screen-fields': /getfromprogram|getfromdictionary|입력칸(?:을)?배치|화면.*(?:입력칸|필드).*(?:배치|넣|추가)/,
    'screen-icon': /icon_create|statusicon|상태아이콘|신호등/,
    'screen-back': /atexit-?command|exit-?command|필수입력.*(?:뒤로|돌아가|건너뛰|취소|나가)|(?:취소|뒤로|종료).*검증.*(?:무시|건너뛰)/,
    'screen-validate': /field.*module.*onrequest|화면.*항공사코드검사|단일필드.*검증/,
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
        group('SELECT · 항공사 조회', 'whereIn',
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
  window.CodeWikiPlannerTopics = [
    option(false), option(true),
    topic('report-start', 'prepare', 'Report Program 만들기',
      ['SE80', 'Executable Program', 'REPORT'],
      '이름의 ##는 수업에서 정한 번호로 바꾸세요. 새 Report에 이미 있는 REPORT 문은 한 번만 둡니다.',
      [
        group('SE80 · Program 생성',
          ['reportPackage', 'Package ZBC400_F##에서 Create → Program을 선택했나요?'],
          ['reportType', 'ZABAP_F##_## 이름으로 Executable Program을 만들었나요?'],
          ['reportSave', 'Package와 Change Request를 확인하고 저장했나요?']),
        group('ABAP Editor · 첫 실행',
          ['reportName', 'REPORT 뒤에 방금 만든 Program 이름이 있나요?'],
          ['reportCheck', 'Syntax Check와 Activate를 마쳤나요?'],
          ['reportRun', 'F8로 실행해 출력 문구를 확인했나요?'])
      ],
      `REPORT zabap_f##_##.

START-OF-SELECTION.
  WRITE / 'Flight'.`,
      [link('unit-02', 'ex', 'Exercise 2: Develop a Simple ABAP Program', 'Program 생성'),
        link('abap-thinking-flow', 'flow', 'Report 구조별 사고 프로세스', 'Report 전체 흐름')]),

    topic('screen-start', 'prepare', 'Screen Program 만들기',
      ['SE80', 'Module Pool', 'SE51', 'SE93'],
      '각 코드를 해당 위치에 나눠 넣으세요. 예시는 일반 BACK을 사용해요. 필수 입력을 건너뛰려면 BACK 분기를 AT EXIT-COMMAND 쪽으로 옮기세요.',
      [
        screenSetup('o01', 'i01', 'formInclude'),
        group('TOP Include · 명령 준비', 'command', 'saveOk', 'activate'),
        group('Screen 0100 · 시작 화면 연결', 'create0100', 'screen', 'ok', 'transaction'),
        group('Flow Logic · PBO와 PAI 연결', 'before', 'after', 'modules'),
        group('O01 · GUI Status와 GUI Title', 'status',
          ['titlebar', "SET TITLEBAR 'T0100'.을 쓰고 T0100을 더블클릭해 GUI Title을 만들었나요?"]),
        group('I01 · 명령 처리', 'keep', 'clear',
          ['backNormal', 'Function Code BACK을 만들고 이탈할 때 LEAVE TO SCREEN 0으로 처리했나요?']),
        group('실행 · 시작 화면 확인', 'active',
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
      [build, link('bc410-02', 'l2', 'GUI Title (SET TITLEBAR)', 'GUI Status와 GUI Title')]),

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

    topic('screen-back', 'check', '필수 입력을 건너뛰고 돌아가기',
      ['Function Type E', 'AT EXIT-COMMAND', 'LEAVE TO SCREEN 0'],
      '기존 USER_COMMAND_0100의 BACK 분기를 EXIT_0100으로 옮겨요. Screen 0으로 가면 현재 화면 호출을 마치고 호출한 곳으로 돌아갑니다.',
      [
        screenSetup('o01', 'i01'),
        group('TOP Include · 명령 준비', 'command', 'saveOk', 'activate'),
        group('Screen 0100 · 명령 연결', 'create0100', 'ok'),
        group('Flow Logic · 이탈 처리 연결', 'before',
          ['exitLink', 'PAI에 AT EXIT-COMMAND를 쓰고 EXIT_0100을 더블클릭해 I01에 만들었나요?'], 'after'),
        group('O01 · GUI Status와 BACK 설정', 'status',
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
      [link('bc410-04', 'l2', 'AT EXIT-COMMAND 설정 2단계', '입력 검사 건너뛰기')]),

    topic('screen-validate', 'check', '입력한 항공사 코드 검사하기',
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
      [link('bc410-04', 'l1', 'FIELD · CHAIN 입력 검증', 'FIELD와 CHAIN'), layout]),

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
      ['POPUP_TO_CONFIRM', 'AT EXIT-COMMAND', 'Function Type E', 'gv_answer'],
      '저장되지 않은 변경이 유실되기 전에 Yes/No 확인 팝업을 띄우고, Yes(answer = \'1\')일 때만 화면을 벗어나요.',
      [
        screenSetup('o01', 'i01'),
        group('TOP Include · 응답 변수 준비', 'command',
          ['answerVar', 'POPUP_TO_CONFIRM 결과를 받을 GV_ANSWER를 TYPE c LENGTH 1로 선언했나요?'], 'activate'),
        group('Screen 0100 · 명령 연결', 'create0100', 'ok'),
        group('Flow Logic · AT EXIT-COMMAND 연결', 'before',
          ['confirmExitFlow', 'PAI에 AT EXIT-COMMAND를 쓰고 EXIT_0100을 더블클릭해 I01에 만들었나요?']),
        group('O01 · GUI Status와 CANCEL 설정', 'status',
          ['cancelTypeE', 'S0100의 CANCEL에 Function Type E를 지정하고 Activate했나요?']),
        group('I01 · POPUP_TO_CONFIRM 호출',
          ['callPopup', 'CANCEL 분기에서 POPUP_TO_CONFIRM을 호출해 answer를 GV_ANSWER로 받았나요?'],
          ['checkYes', "호출에 성공하고 GV_ANSWER = '1'일 때만 화면을 닫나요?"]),
        group('실행 · Yes/No 분기 확인', 'active',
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
        link('bc410-04', 'l2', 'AT EXIT-COMMAND 설정 2단계', 'AT EXIT-COMMAND')]),

    topic('screen-dialog', 'display', 'Modal Dialog Box 팝업 화면 열기',
      ['Modal dialog box', 'CALL SCREEN', 'STARTING AT', 'ENDING AT'],
      'I01에 CALL SCREEN 110을 쓰고 숫자 110을 더블클릭해 Modal dialog box를 만드세요. 팝업에서 LEAVE TO SCREEN 0.을 실행하면 0100으로 돌아와요.',
      [
        screenSetup('i01'),
        group('TOP Include · 명령 준비', 'command', 'saveOk', 'activate'),
        group('Layout · 호출 버튼 배치', 'create0100', 'ok',
          ['modalBtn', 'Screen 0100에 팝업을 열 Push Button(Function Code DETAIL)을 배치했나요?']),
        group('Flow Logic · 0100의 명령 연결', 'after'),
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
      ['Status Icon', 'ICON_CREATE', 'PBO', 'ICONS-TEXT'],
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
      [link('bc410-03', 'l1', 'Status Icon 동적 출력', 'Status Icon · ICON_CREATE')]),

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
      ['ACTIVETAB', 'PBO', 'FC2'],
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
      [tabs, link('bc410-06', 'l2', 'PAI Tabstrip 만드는 방법', 'FILL_DYNNR 작성')]),

    topic('screen-tabs', 'declare', 'Tabstrip과 두 개의 탭 만들기',
      ['Tabstrip', 'CONTROLS', 'Subscreen'],
      '탭을 누를 때 검사나 조회가 필요하면 PAI Scrolling을, 준비된 화면끼리 전환하면 Local Scrolling을 선택하세요.',
      [
        screenSetup(),
        group('TOP Include · 탭 선언', 'tabs', 'activate'),
        group('Layout · 두 화면 준비', 'create0100', 'subScreens', 'tabLayout',
          ['chooseScrolling', '탭을 누를 때 PAI가 필요한지 정하고 해당 방식으로 Subscreen Area를 연결했나요?'])
      ],
      `" TOP Include
CONTROLS my_tab_strip TYPE TABSTRIP.`, [tabs, layout]),

    topic('screen-tabs-local', 'declare', '탭을 누르면 SAP GUI에서 바로 전환하기',
      ['Local Scrolling', 'FctType P', 'CALL SUBSCREEN'],
      '탭마다 별도 Subscreen Area를 사용해요. 탭을 바꾸는 순간에는 PAI가 실행되지 않아요.',
      [
        screenSetup(),
        group('TOP Include · 탭 선언', 'tabs', 'activate'),
        group('Layout · 탭마다 별도 영역 배치', 'create0100', 'subScreens', 'tabLayout',
          ['localCode', '두 탭의 FctType을 모두 P로 지정했나요?'],
          ['localArea', '탭의 Reference Field를 각각 AREA1, AREA2에 연결했나요?']),
        group('Flow Logic · 두 화면 연결',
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
  const main = 'SAPMZSCREEN_F##';
  const top = 'MZSCREEN_F##TOP · PROGRAM 아래';
  const attributes = 'Screen 0100 · Attributes';
  const canvas = 'Screen 0100 · Layout';
  const logic = 'Screen 0100 · Flow Logic';
  const pbo = logic + ' · PROCESS BEFORE OUTPUT';
  const pai = logic + ' · PROCESS AFTER INPUT';
  const o01 = 'MZSCREEN_F##O01 · ';
  const i01 = 'MZSCREEN_F##I01 · ';
  const userCommand = i01 + 'USER_COMMAND_0100';
  const status = o01 + 'STATUS_0100';
  const exit = i01 + 'EXIT_0100';
  const run = (instruction, check) => step('SAP GUI · Screen 0100 실행', instruction, undefined, check);
  const include = suffix => step(main + ' · Main Program · TOP Include 아래',
    `아래 줄을 추가하거나 맨 앞의 *를 지우세요. MZSCREEN_F##${suffix}을 더블클릭해 Include를 만들고 저장하세요.`,
    `INCLUDE mzscreen_f##${suffix.toLowerCase()}.`,
    suffix === 'F01' ? 'FORM을 쓰지 않으면 이 항목은 건너뛰어도 돼요.' : '이미 열리면 같은 Include를 다시 만들 필요가 없어요.');
  // Flow Logic holds the call. Double-clicking its name creates the matching
  // INPUT/OUTPUT block in the Include, where later steps add ABAP statements.
  const moduleCall = (where, name, instruction, code, check) => {
    const suffix = where === pbo ? 'O01' : 'I01';
    return step(where, `${instruction} MODULE 이름 ${name} 더블클릭 → MZSCREEN_F##${suffix}을 선택해 저장하세요.`,
      code || `MODULE ${name.toLowerCase()}.`, check);
  };
  const push = (label, command) => step(canvas,
    `Push Button을 그린 뒤 Text에 ‘${label}’, Function Code에 ${command}를 대문자로 입력하세요.`);
  const branch = (instruction, code) => step(userCommand + ' · CLEAR ok_code 다음',
    `${instruction} 기존 CASE save_ok에는 WHEN 부분만 추가하세요.`,
    'CASE save_ok.\n  WHEN ' + code + '\nENDCASE.');
  const exitLink = moduleCall(pai, 'EXIT_0100', '입력 검사와 USER_COMMAND_0100 위에 한 번만 넣으세요.', 'MODULE exit_0100 AT EXIT-COMMAND.');
  const exitButton = command => step(status + ' → S0100 · Function Keys',
    `SET PF-STATUS의 S0100을 더블클릭하세요. ${command}을 지정하고 더블클릭해 Function Type을 E로 바꾼 뒤 Activate하세요.`);
  const airline = (id) => step(userCommand + ' · WHEN gv_' + id.toLowerCase(),
    `선택한 ${id}에 해당하는 CARRNAME을 읽어 화면과 이름이 같은 GV_NAME에 넣으세요.`,
    `SELECT SINGLE carrname FROM scarr INTO gv_name\n  WHERE carrid = '${id}'.`);
  const screenSteps = {
    pool: step('SE80 · Package ZBC410_F##',
      '##는 본인 번호예요. SAPMZSCREEN_F##가 없으면 Package 우클릭 → Create → Program에서 Create with TOP Include를 선택하고 Type M으로 저장하세요.',
      undefined, 'Main Program의 INCLUDE 문에서 MZSCREEN_F##TOP을 더블클릭하면 선언부가 열려요.'),
    o01: include('O01'),
    i01: include('I01'),
    formInclude: include('F01'),
    command: step(top, '화면에서 누른 버튼의 Function Code를 받을 변수를 한 번만 선언하세요.', 'DATA ok_code TYPE sy-ucomm.'),
    saveOk: step(top, 'OK_CODE 아래에 방금 받은 명령을 잠시 보관할 변수를 추가하세요.', 'DATA save_ok TYPE sy-ucomm.'),
    activate: step('MZSCREEN_F##TOP', '추가한 선언을 저장하고 Activate하세요. 선언을 더 바꿨다면 Layout으로 돌아가기 전에 다시 Activate하세요.'),
    create0100: step(main + ' · Screens',
      '0100을 더블클릭하세요. 없으면 Program 우클릭 → Create → Screen에서 0100을 입력하고 Attributes의 Screen Type을 Normal로 두세요.',
      undefined, '같은 화면에서 계속 입력받으려면 Next Screen도 0100으로 두세요.'),
    screen: step(attributes, 'Next Screen에 0100을 입력하고 저장하세요. 다음 화면을 따로 지정하지 않으면 0100이 다시 열려요.'),
    ok: step('Screen 0100 · Element List', '맨 아래 Type이 OK인 행의 Name에 TOP에서 선언한 OK_CODE를 쓰고 저장하세요.'),
    transaction: step(main + ' · Transactions',
      '실행용 T-Code가 없으면 Program 우클릭 → Create → Transaction에서 Dialog Transaction을 고르세요.',
      undefined, 'Program에 SAPMZSCREEN_F##, Screen에 0100을 입력하고 저장하세요.'),
    before: moduleCall(pbo, 'STATUS_0100', '아래 줄을 쓰거나 맨 앞의 *를 지우세요.'),
    after: moduleCall(pai, 'USER_COMMAND_0100', '입력 검사와 CALL SUBSCREEN 뒤에 아래 줄을 쓰거나 *를 지우세요.'),
    modules: step(logic, 'STATUS_0100을 더블클릭하면 O01의 OUTPUT, USER_COMMAND_0100을 더블클릭하면 I01의 INPUT이 열리는지 확인하세요.'),
    status: step(status, 'MODULE과 ENDMODULE 사이에 작성하세요. 따옴표 안의 S0100을 더블클릭해 GUI Status를 만드세요.', statusCode,
      '이미 열리면 기존 GUI Status를 쓰세요. 버튼은 Function Keys에서 설정해요.'),
    titlebar: step(status, 'SET PF-STATUS 아래에 작성하고 T0100을 더블클릭해 GUI Title을 만드세요.', titleCode,
      '제목을 입력한 뒤 All Titles와 GUI Status S0100을 Activate하세요.'),
    keep: step(userCommand, 'MODULE user_command_0100 INPUT. 바로 아래에서 현재 명령을 보관하세요.', 'save_ok = ok_code.'),
    clear: step(userCommand, 'SAVE_OK에 복사한 다음 줄에서 이전 명령을 지우세요. 이후 분기는 SAVE_OK로 판단해요.', 'CLEAR ok_code.'),
    backNormal: branch('S0100의 Back(F3)에 BACK을 지정하세요. Type E라면 이 분기는 EXIT_0100에만 두세요.', "'BACK'.\n    LEAVE TO SCREEN 0."),
    active: step(main, '수정한 객체를 저장하고 최상위 Program을 우클릭해 Activate하세요. Inactive Objects에서 이번에 수정한 Include와 Screen도 함께 선택하세요.',
      undefined, '실행할 T-Code가 없으면 Program 우클릭 → Create → Transaction → Dialog Transaction에서 SAPMZSCREEN_F##와 Screen 0100을 연결하세요.'),
    launch: run('명령 칸에 /n과 수업용 T-Code를 이어서 입력하세요. 첫 화면에서 Back(F3)을 누르세요.', '0100이 열렸다가 이전 화면으로 돌아가면 성공이에요.'),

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
    navigate: branch('NEXT를 눌렀을 때 이동할 Screen 번호를 쓰세요.', "'NEXT'.\n    LEAVE TO SCREEN 0200."),
    travel: run('0100에서 다음 버튼을 누르세요.', '0200에 배치한 Text가 보여야 해요.'),

    buttons: step(top, 'Radio Button 두 개의 선택값을 담을 변수를 각각 한 글자로 선언하세요.', 'DATA gv_aa TYPE c LENGTH 1.\nDATA gv_lh TYPE c LENGTH 1.'),
    default: step(top, '앞에서 만든 GV_AA 선언을 아래처럼 수정하세요. GV_LH는 비워 두세요.', "DATA gv_aa TYPE c LENGTH 1 VALUE 'X'."),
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
    exitCode: step(exit, '기존 USER_COMMAND_0100에 있던 BACK 처리를 이 MODULE 안으로 옮기세요. CANCEL 처리도 있다면 그 아래에 넣으세요.',
      "IF ok_code = 'BACK'.\n  save_ok = ok_code.\n  CLEAR ok_code.\n  LEAVE TO SCREEN 0.\nENDIF."),
    exitTest: run('필수 입력칸을 비운 채 Back(F3)을 누르세요.', '입력 오류 없이 이전 화면으로 돌아가야 해요.'),
    answerVar: step(top, '팝업에서 누른 버튼의 번호를 받을 변수를 선언하세요.', 'DATA gv_answer TYPE c LENGTH 1.'),
    cancelTypeE: exitButton('CANCEL'),
    confirmExitFlow: exitLink,
    callPopup: step(exit, 'MODULE 첫 줄에서 CANCEL을 구분하고 팝업의 응답을 GV_ANSWER로 받으세요. 이전 명령과 응답은 호출 전에 비우세요.',
      `IF ok_code = 'CANCEL'.\n    CLEAR: ok_code, gv_answer.\n${popupCall}\nENDIF.`),
    checkYes: step(exit + ' · CALL FUNCTION 다음', 'EXCEPTIONS를 끝낸 마침표와 바깥 ENDIF 사이에 넣으세요. 호출에 성공하고 Yes를 눌렀을 때만 나가요.', popupResult),
    confirmTest: run('Cancel(F12)을 누르고 No를 선택하세요. 다시 Cancel을 눌러 Yes를 선택하세요.', 'No를 누르면 0100이 유지되고 Yes에서만 화면이 닫혀야 해요.'),

    modalCreate: step(userCommand + " · WHEN 'DETAIL'",
      'CALL SCREEN 뒤의 110을 더블클릭해 Screen 0110을 만드세요. Attributes에서 Modal dialog box를 선택하세요.',
      undefined, 'Element List의 OK에 OK_CODE를 넣고 Layout에 Function Code가 OK인 닫기 버튼을 놓으세요.'),
    modalBtn: push('상세', 'DETAIL'),
    callModal: branch('DETAIL에 아래 호출을 쓰세요. 0110을 이미 다른 용도로 쓴다면 빈 번호로 바꾸세요.', "'DETAIL'.\n    CALL SCREEN 110 STARTING AT 10 5 ENDING AT 70 18."),
    closeModal: step(i01 + 'USER_COMMAND_0110',
      '0110의 Flow Logic에서 PROCESS AFTER INPUT 아래에 MODULE user_command_0110.을 쓰세요. USER_COMMAND_0110을 더블클릭해 I01에 만든 뒤 MODULE 안에 작성하세요.',
      "save_ok = ok_code.\nCLEAR ok_code.\nIF save_ok = 'OK' OR save_ok = 'BACK'.\n  LEAVE TO SCREEN 0.\nENDIF."),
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
    tabChoice: branch('탭을 누른 경우에만 다음 PBO에서 사용할 탭을 저장하세요.', "'FC1' OR 'FC2'.\n    my_tab_strip-activetab = save_ok."),
    paiTest: run('두 탭을 바꿔 가며 USER_COMMAND_0100의 SAVE_OK를 확인하세요.', 'FC1이면 0110, FC2이면 0120이 같은 영역에 보여야 해요.'),
    chosenTab: step(canvas, 'Local 또는 PAI Scrolling이 연결됐는지 먼저 확인하세요. 처음 열 탭의 Function Code를 적어 두세요. 예시는 두 번째 탭 FC2예요.'),
    tabInit: step(pbo, 'CALL SUBSCREEN 위에 PAI Scrolling이면 MODULE fill_dynnr.을, Local Scrolling이면 MODULE status_0100.을 두세요.',
      undefined, '해당 MODULE 이름을 더블클릭해 MZSCREEN_F##O01에 만들거나 기존 MODULE을 여세요.'),
    initialTab: step(o01 + 'FILL_DYNNR 또는 STATUS_0100', 'PAI Scrolling은 FILL_DYNNR의 CASE 앞에, Local Scrolling은 STATUS_0100 시작 부분에 넣으세요.', initialTab),
    firstSubscreen: step(o01 + 'FILL_DYNNR', 'PAI Scrolling은 CASE 안에서 FC2일 때 DYNNR이 0120인지 확인하세요. Local Scrolling은 이 단계를 건너뛰세요.'),
    retainTab: run('새로 실행해 두 번째 탭이 열리는지 확인하고 첫 번째 탭을 선택한 뒤 Enter를 누르세요.', '처음에만 두 번째 탭이 열리고 이후에는 선택한 첫 번째 탭이 유지돼야 해요.')
  };
  window.CodeWikiExamWorkflows.screenStep = (topic, task) => {
    if (!/^screen(?:-|$)/.test(topic?.id) || topic.source === 'wiki-auto') return null;
    if (task.key === 'previous') {
      return topic.id === 'screen-fields'
        ? branch('조회에 실패해도 이전 항공사명이 남지 않게 먼저 비우세요.', "'FIND'.\n    CLEAR gv_name.")
        : step(userCommand + " · WHEN 'AIR'", '어느 버튼인지 확인하기 전에 이전 항공사명을 비우세요.', 'CLEAR gv_name.');
    }
    return Object.hasOwn(screenSteps, task.key) ? screenSteps[task.key] : null;
  };
})();
