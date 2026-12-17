/* Small copy-ready ABAP snippets for students with Foundation access. */
(() => {
  const OWNER_ID = '2eafc83d-09cd-4ea6-98a8-9bbb1ebdeb06';
  const GROUPS = [
  {
    id: "declarations",
    title: "선언부",
    note: "REPORT 문 아래, 첫 이벤트보다 위에 넣으세요.",
    features: [
      {
        id: "tables",
        title: "계산용 · 출력용 Internal Table",
        note: "SFLIGHT와 CARRID·CONNID·FLDATE를 본인 DB Table·Structure와 필드에 맞게 바꾸세요.",
        doc: "unit-05",
        term: "TYPE TABLE OF",
        code: `TYPES: BEGIN OF ts_data,
         carrid TYPE sflight-carrid,
         connid TYPE sflight-connid,
         fldate TYPE sflight-fldate,
       END OF ts_data.

TYPES: BEGIN OF ts_output,
         carrid TYPE sflight-carrid,
         connid TYPE sflight-connid,
         fldate TYPE sflight-fldate,
       END OF ts_output.

DATA gt_data TYPE TABLE OF ts_data.
DATA gs_data LIKE LINE OF gt_data.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.`
      },
      {
        id: "selection",
        title: "검색조건 선언",
        note: "위에서 선언한 gs_data의 필드 타입을 사용합니다.",
        doc: "unit-07",
        term: "SELECT-OPTIONS",
        code: `SELECT-OPTIONS:
  so_carr FOR gs_data-carrid,
  so_date FOR gs_data-fldate.`
      }
    ]
  },
  {
    id: "initialization",
    title: "INITIALIZATION",
    event: "INITIALIZATION.",
    note: "Selection Screen을 표시하기 전 기본값을 설정합니다. 아래 코드를 INITIALIZATION. 아래에 넣으세요.",
    features: [
      {
        id: "default-carrier",
        title: "항공사 기본값",
        note: "기본값 AA를 바꾸세요. Selection Screen에서 다시 변경할 수 있습니다.",
        doc: "unit-07",
        term: "INITIALIZATION",
        code: `CLEAR so_carr.
so_carr-sign   = 'I'.
so_carr-option = 'EQ'.
so_carr-low    = 'AA'.
APPEND so_carr.`
      },
      {
        id: "year",
        title: "올해 시작일 · 종료일",
        optional: true,
        note: "고정된 올해 기간이 필요할 때 사용하세요. SELECT에서는 WHERE fldate BETWEEN gv_begda AND gv_endda로 연결합니다.",
        doc: "unit-07",
        term: "INITIALIZATION",
        declarations: `DATA: gv_begda TYPE sy-datum,
      gv_endda TYPE sy-datum.`,
        code: `CONCATENATE sy-datum(4) '0101' INTO gv_begda.
CONCATENATE sy-datum(4) '1231' INTO gv_endda.`
      },
      {
        id: "selection-tabs",
        title: "Selection Screen 탭 3개 · 두 번째 탭부터 열기",
        optional: true,
        note: "선언부에 Subscreen과 탭을 만들고 INITIALIZATION에서 제목과 첫 화면을 정하세요. 두 번째 탭의 ACTIVETAB에는 제목 변수명 TAB2를 쓰고 DYNNR에는 화면 번호 0102를 넣어요.",
        doc: "bc405-02",
        tab: "l2",
        term: "Selection Screen을 나누는 Subscreen · TABBED BLOCK",
        declarations: `SELECTION-SCREEN BEGIN OF SCREEN 101 AS SUBSCREEN.
  PARAMETERS pa_carr TYPE scarr-carrid.
SELECTION-SCREEN END OF SCREEN 101.

SELECTION-SCREEN BEGIN OF SCREEN 102 AS SUBSCREEN.
  PARAMETERS pa_conn TYPE spfli-connid.
SELECTION-SCREEN END OF SCREEN 102.

SELECTION-SCREEN BEGIN OF SCREEN 103 AS SUBSCREEN.
  PARAMETERS pa_date TYPE sflight-fldate.
SELECTION-SCREEN END OF SCREEN 103.

SELECTION-SCREEN BEGIN OF TABBED BLOCK tabs FOR 5 LINES.
  SELECTION-SCREEN TAB (10) tab1 USER-COMMAND comm1 DEFAULT SCREEN 101.
  SELECTION-SCREEN TAB (10) tab2 USER-COMMAND comm2 DEFAULT SCREEN 102.
  SELECTION-SCREEN TAB (10) tab3 USER-COMMAND comm3 DEFAULT SCREEN 103.
SELECTION-SCREEN END OF BLOCK tabs.`,
        code: `tab1 = '항공사'.
tab2 = '항공편'.
tab3 = '비행일'.
tabs-prog      = sy-repid.
tabs-activetab = 'TAB2'.
tabs-dynnr     = '0102'.`
      }
    ]
  },
  {
    id: "validation",
    title: "AT SELECTION-SCREEN",
    event: "AT SELECTION-SCREEN.",
    note: "입력한 검색조건을 검사합니다. 아래 코드를 AT SELECTION-SCREEN. 아래에 넣으세요.",
    features: [
      {
        id: "required-condition",
        title: "검색조건 입력 검사",
        note: "항공사와 날짜가 모두 비어 있으면 입력 화면에서 안내합니다.",
        doc: "unit-07",
        term: "AT SELECTION-SCREEN",
        code: `IF so_carr[] IS INITIAL AND so_date[] IS INITIAL.
  MESSAGE '검색조건을 하나 이상 입력하세요.' TYPE 'E'.
ENDIF.`
      }
    ]
  },
  {
    id: "value-request",
    title: "AT SELECTION-SCREEN ON VALUE-REQUEST",
    note: "직접 만든 목록에서 값을 고르게 할 때만 사용하세요. F4를 누를 때 실행할 Event까지 포함되어 있어요.",
    features: [
      {
        id: "carrier-f4",
        title: "항공사 F4 목록을 SO_CARR-LOW에 연결",
        optional: true,
        note: "기본 검색조건의 so_carr를 사용합니다. HIGH에도 연결하려면 별도 Event를 만들고 FOR와 DYNPROFIELD의 LOW를 모두 HIGH로 바꾸세요.",
        doc: "bc405-02",
        tab: "l3",
        term: "Input Check와 F1 · F4 요청 구분",
        declarations: `TYPES: BEGIN OF ts_carr,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
       END OF ts_carr.
DATA gt_carr TYPE TABLE OF ts_carr.`,
        code: `AT SELECTION-SCREEN ON VALUE-REQUEST FOR so_carr-low.
  SELECT carrid carrname FROM scarr INTO TABLE gt_carr.
  CALL FUNCTION 'F4IF_INT_TABLE_VALUE_REQUEST'
    EXPORTING
      retfield    = 'CARRID'
      dynpprog    = sy-repid
      dynpnr      = sy-dynnr
      dynprofield = 'SO_CARR-LOW'
      value_org   = 'S'
    TABLES
      value_tab   = gt_carr
    EXCEPTIONS
      parameter_error = 1
      no_values_found = 2
      OTHERS          = 3.
  IF sy-subrc <> 0.
    MESSAGE '항공사 목록을 표시할 수 없습니다.' TYPE 'S' DISPLAY LIKE 'E'.
  ENDIF.`
      }
    ]
  },
  {
    id: "start",
    title: "START-OF-SELECTION",
    event: "START-OF-SELECTION.",
    note: "실행 후 SELECT → LOOP → ALV 순서로 처리합니다. 아래 코드를 START-OF-SELECTION. 아래에 넣으세요.",
    features: [
      {
        id: "range",
        title: "Range 조건 만들기",
        optional: true,
        note: "SELECT 전에 실행하세요. SCARR-CARRID와 AA를 바꾸고, 조회 조건을 WHERE carrid IN rt_carr로 바꾸면 됩니다.",
        doc: "abap-thinking-flow",
        tab: "selection-conditions",
        term: "TYPE RANGE OF",
        declarations: `DATA rt_carr TYPE RANGE OF scarr-carrid.
DATA rs_carr LIKE LINE OF rt_carr.`,
        code: `CLEAR rt_carr.
CLEAR rs_carr.
rs_carr-sign   = 'I'.
rs_carr-option = 'EQ'.
rs_carr-low    = 'AA'.
APPEND rs_carr TO rt_carr.`
      },
      {
        id: "select",
        title: "DB Table 조회",
        note: "조회할 Table·필드·검색조건을 바꾸세요. 결과는 gt_data에 담깁니다.",
        doc: "unit-06",
        term: "SELECT",
        code: `SELECT carrid connid fldate
  INTO CORRESPONDING FIELDS OF TABLE gt_data
  FROM sflight
  WHERE carrid IN so_carr
    AND fldate IN so_date.

IF gt_data IS INITIAL.
  MESSAGE '조회된 데이터가 없습니다.' TYPE 'S' DISPLAY LIKE 'E'.
  RETURN.
ENDIF.`
      },
      {
        id: "output",
        title: "출력용 Internal Table 채우기",
        note: "gt_data를 조회한 뒤 실행하세요. 필드 이름이 같으면 MOVE-CORRESPONDING으로 옮길 수 있습니다.",
        doc: "unit-05",
        term: "MOVE-CORRESPONDING",
        code: `CLEAR gt_output.
LOOP AT gt_data INTO gs_data.
  CLEAR gs_output.
  MOVE-CORRESPONDING gs_data TO gs_output.

  " 행마다 필요한 계산은 여기에서 gs_output에 반영

  APPEND gs_output TO gt_output.
ENDLOOP.`
      },
      {
        id: "salv",
        title: "ALV 출력",
        note: "gt_output을 모두 채운 뒤 실행하세요.",
        doc: "abap-thinking-flow",
        term: "CL_SALV_TABLE",
        declarations: `DATA:
  go_salv    TYPE REF TO cl_salv_table,
  go_columns TYPE REF TO cl_salv_columns.`,
        code: `TRY.
    CALL METHOD cl_salv_table=>factory
      IMPORTING
        r_salv_table = go_salv
      CHANGING
        t_table      = gt_output.
    go_columns = go_salv->get_columns( ).
    go_columns->set_optimize(
      value = abap_true ).
    go_salv->display( ).
  CATCH cx_salv_msg.
ENDTRY.`
      }
    ]
  }
];

  const SCREEN_GROUPS = [
  {
    id: "screen-top-group",
    title: "TOP Include · 선언부",
    note: "MZSCREEN_F##TOP에 넣고 Layout (F6) 전에 반드시 TOP 먼저 Activate 하세요.",
    features: [
      {
        id: "screen-top",
        title: "TOP 기본 선언 (TABLES · OK_CODE)",
        note: "SDYN_CONN과 SFLIGHT를 본인 Table/Structure로 바꾸세요. Screen Element List 맨 아래 OK 칸에 OK_CODE 입력이 필수입니다.",
        doc: "screen-program-structure",
        term: "TOP Include",
        code: `TABLES: sdyn_conn.

DATA: ok_code    TYPE sy-ucomm,
      save_ok    TYPE sy-ucomm,
      wa_sflight TYPE sflight.`
      }
    ]
  },
  {
    id: "screen-flow-group",
    title: "Screen 0100 · Flow Logic",
    note: "SE51 Screen 0100의 Flow Logic 탭에 넣으세요. BACK/EXIT 처리는 get_data보다 위에 두거나 AT EXIT-COMMAND로 분리합니다.",
    features: [
      {
        id: "screen-flow-logic",
        title: "Screen 0100 기본 Flow Logic",
        note: "필요 없는 모듈은 * 주석으로 두고, MODULE 이름을 더블클릭해 O01(PBO) · I01(PAI)에 생성하세요.",
        doc: "screen-program-structure",
        term: "Flow Logic",
        code: `PROCESS BEFORE OUTPUT.
  MODULE status_0100.
  MODULE clear_ok_code.
* MODULE set_cursor_0100.
* MODULE modify_screen.

PROCESS AFTER INPUT.
  MODULE exit_command_0100 AT EXIT-COMMAND.
  MODULE user_command_0100.
  MODULE get_data.`
      }
    ]
  },
  {
    id: "screen-pbo-group",
    title: "O01 Include · PBO (Output)",
    note: "화면이 뜨기 직전에 실행됩니다. MZSCREEN_F##O01에 넣으세요.",
    features: [
      {
        id: "screen-status",
        title: "STATUS_0100 (GUI Status · GUI Title)",
        note: "STATUS_0100과 TITLE_0100을 더블클릭해 SE41에서 생성하고, Title은 All Titles에서 Activate 하세요.",
        doc: "bc410-02",
        term: "SET PF-STATUS",
        code: `MODULE status_0100 OUTPUT.
  SET PF-STATUS 'STATUS_0100'.
  SET TITLEBAR  'TITLE_0100'.
ENDMODULE.`
      },
      {
        id: "screen-clear-ok",
        title: "CLEAR_OK_CODE (PBO 초기화)",
        optional: true,
        note: "이전 PAI에서 남은 OK_CODE를 화면 표시 직전에 한 번 더 안전하게 비울 때 사용하세요.",
        doc: "screen-program-structure",
        term: "OK_CODE",
        code: `MODULE clear_ok_code OUTPUT.
  CLEAR ok_code.
ENDMODULE.`
      },
      {
        id: "screen-cursor",
        title: "SET CURSOR FIELD (초기 커서 위치)",
        optional: true,
        note: "화면이 열릴 때 커서를 둘 Screen Element 이름을 대문자 문자열로 지정하세요.",
        doc: "bc410-01",
        term: "SET CURSOR FIELD",
        code: `MODULE set_cursor_0100 OUTPUT.
  SET CURSOR FIELD 'SDYN_CONN-CARRID'.
ENDMODULE.`
      },
      {
        id: "screen-modify",
        title: "MODIFY_SCREEN (LOOP AT SCREEN 동적 제어)",
        optional: true,
        note: "SE51 Element Attributes의 Group1(3글자: ADM/SEL/TRA 등) 기준으로 입력·출력·활성 상태를 제어합니다.",
        doc: "bc410-01",
        term: "LOOP AT SCREEN",
        code: `MODULE modify_screen OUTPUT.
  LOOP AT SCREEN.
    IF screen-group1 = 'ADM'.
      screen-input = '0'.
      MODIFY SCREEN.
    ENDIF.
  ENDLOOP.
ENDMODULE.`
      },
      {
        id: "screen-tabstrip",
        title: "Tabstrip · Subscreen (CONTROLS · fill_dynnr)",
        optional: true,
        note: "PAI Scrolling 기준. Flow Logic PBO(CALL SUBSCREEN sub_area INCLUDING sy-cprog dynnr.)와 PAI(CALL SUBSCREEN sub_area.)를 복식부기로 작성하세요.",
        doc: "bc410-06",
        term: "Tabstrip Control",
        declarations: `CONTROLS: my_tab_strip TYPE TABSTRIP.
DATA: dynnr TYPE sy-dynnr.`,
        code: `MODULE fill_dynnr OUTPUT.
  CASE my_tab_strip-activetab.
    WHEN 'FC1'.
      dynnr = '0110'.
    WHEN 'FC2'.
      dynnr = '0120'.
    WHEN OTHERS.
      dynnr = '0110'.
      my_tab_strip-activetab = 'FC1'.
  ENDCASE.
ENDMODULE.`
      }
    ]
  },
  {
    id: "screen-pai-group",
    title: "I01 Include · PAI (Input)",
    note: "사용자 입력·버튼 클릭 직후 실행됩니다. MZSCREEN_F##I01에 넣으세요.",
    features: [
      {
        id: "screen-user-command",
        title: "USER_COMMAND_0100 (OK_CODE 분기 + CLEAR)",
        note: "Function Code 대소문자를 SE41/SE51과 일치시키고, 처리 전후로 반드시 CLEAR ok_code. 하세요.",
        doc: "bc410-02",
        term: "GUI Status",
        code: `MODULE user_command_0100 INPUT.
  save_ok = ok_code.
  CLEAR ok_code.

  CASE save_ok.
    WHEN 'BACK'.
      LEAVE TO SCREEN 0.
    WHEN 'EXIT' OR 'CANC'.
      LEAVE PROGRAM.
  ENDCASE.
ENDMODULE.`
      },
      {
        id: "screen-exit-command",
        title: "EXIT_COMMAND_0100 (AT EXIT-COMMAND)",
        optional: true,
        note: "SE41에서 Function Type을 'E' (Exit)로 지정한 버튼이 필수 입력 검증을 건너뛰고 즉시 빠져나갈 때 사용하세요.",
        doc: "bc410-02",
        term: "Function Type",
        code: `MODULE exit_command_0100 INPUT.
  CASE ok_code.
    WHEN 'EXIT' OR 'CANC'.
      CLEAR ok_code.
      LEAVE PROGRAM.
  ENDCASE.
ENDMODULE.`
      },
      {
        id: "screen-get-data",
        title: "GET_DATA (단건 SELECT + 미조회 초기화)",
        note: "조회할 Table과 키 필드를 바꾸세요. 조회 실패 시 이전 값이 화면에 남지 않도록 CLEAR 합니다.",
        doc: "bc410-01",
        term: "Identical Name",
        code: `MODULE get_data INPUT.
  SELECT SINGLE *
    INTO wa_sflight
    FROM sflight
    WHERE carrid = sdyn_conn-carrid
      AND connid = sdyn_conn-connid
      AND fldate = sdyn_conn-fldate.

  IF sy-subrc <> 0.
    CLEAR wa_sflight.
    MESSAGE '조회된 데이터가 없습니다.' TYPE 'S' DISPLAY LIKE 'E'.
  ENDIF.
ENDMODULE.`
      },
      {
        id: "screen-call-dialog",
        title: "CALL SCREEN (Modal Dialog Box 팝업 호출)",
        optional: true,
        note: "Screen 110은 Screen Type = Modal dialog box로 만들고, 110 PAI에서 LEAVE TO SCREEN 0.으로 복귀합니다.",
        doc: "bc410-01",
        term: "CALL SCREEN",
        code: `CALL SCREEN 110
  STARTING AT 10 5
  ENDING   AT 70 18.`
      },
      {
        id: "screen-field-chain",
        title: "FIELD / CHAIN (PAI 묶음 검증 · Flow Logic)",
        optional: true,
        note: "Screen Flow Logic PAI에 넣으세요. Error(E) 발생 시 CHAIN으로 묶인 필드만 입력 가능으로 남고 나머지는 잠깁니다.",
        doc: "bc410-04",
        term: "FIELD",
        code: `CHAIN.
  FIELD: sdyn_conn-carrid,
         sdyn_conn-connid,
         sdyn_conn-fldate.
  MODULE check_sflight ON CHAIN-REQUEST.
ENDCHAIN.`
      },
      {
        id: "screen-popup-confirm",
        title: "POPUP_TO_CONFIRM (이탈 전 확인 팝업)",
        optional: true,
        note: "AT EXIT-COMMAND 모듈의 CANCEL 분기에서 사용하세요. Yes 클릭 시 gv_answer = '1'이 반환됩니다.",
        doc: "bc410-04",
        term: "POPUP_TO_CONFIRM",
        declarations: `DATA gv_answer TYPE c LENGTH 1.`,
        code: `CALL FUNCTION 'POPUP_TO_CONFIRM'
  EXPORTING
    text_question         = 'Unsaved data will be lost. Cancel?'
    text_button_1         = 'Yes'(001)
    text_button_2         = 'No'(002)
    display_cancel_button = 'X'
  IMPORTING
    answer                = gv_answer
  EXCEPTIONS
    text_not_found        = 1
    others                = 2.
IF gv_answer = '1'.
  LEAVE TO SCREEN 0.
ENDIF.`
      }
    ]
  }
];

  // Reuse the lesson examples below REPORT. Keep optional exercises out of the
  // starter code so they cannot redefine existing Events, fields or MODULEs.
  function addLessonExamples(groups, id, title, doc, tab, note, examples) {
    const blocks = window.WIKI_DOCS?.[doc]?.sections?.filter(section => section.tab === tab)
      .flatMap(section => section.blocks || []) || [];
    const features = [];
    for (const [key, label, placement] of examples) {
      const block = blocks.find(b => b.type === 'code' && b.label === label);
      if (block) features.push({ id: key, title: label, note: placement, doc, tab, term: label,
        code: block.code.replace(/^REPORT\s+\S+\.\s*/i, ''), optional: true });
    }
    if (features.length) groups.push({ id, title, note, features });
  }
  addLessonExamples(GROUPS, 'selection-pushbutton', 'PUSHBUTTON · 입력칸 숨기기', 'bc405-02', 'l4',
    'REPORT 문 아래에 작성하세요. 기존 Program에 적용할 때는 같은 Event Block에 필요한 줄만 옮기세요.', [
      ['pushbutton-hide', 'PUSHBUTTON · HID로 PA_CON 숨기기', '버튼의 USER-COMMAND와 SSCRFIELDS-UCOMM에서 비교할 값을 맞추세요.'],
      ['pushbutton-group', 'SELECT-OPTIONS · SCREEN-NAME과 MODIF ID로 입력칸 찾기', '여러 입력칸을 함께 숨기려면 위 예제의 선언과 LOOP 구간을 바꾸세요.']
    ]);
  addLessonExamples(SCREEN_GROUPS, 'screen-pov', 'PROCESS ON VALUE-REQUEST · F4 Help', 'bc410-04', 'l2',
    'Screen 0100에서 값을 받을 입력칸과 목록에서 가져올 필드를 구분하세요.', [
      ['pov-flow', 'POV · 공항 목록 선언과 Screen 0100 Flow Logic', 'TOP Include와 Flow Logic에 나눠 작성하세요. 이미 있는 TABLES 선언은 생략하세요.'],
      ['pov-module', 'F4IF_INT_TABLE_VALUE_REQUEST · 출발 공항 ID 반환', 'I01 Include에 작성하세요. MODULE을 더블클릭해 만들었다면 본문만 옮기세요.']
    ]);

  const PROCESS_FILES = [
    {
      id: 'process-main', title: 'Main Program · ZBC405_PROCESS · Include 5개',
      note: 'REPORT 문 아래에 붙여넣고 Include 이름을 내 Program에 맞게 바꾸세요. 저장한 뒤 E01 이름을 먼저 더블클릭해 생성하세요.',
      doc: 'unit-01', tab: 'l1', term: 'Include Program',
      code: `INCLUDE zbc405_process_top.
INCLUDE zbc405_process_e01.
INCLUDE zbc405_process_o01.
INCLUDE zbc405_process_i01.
INCLUDE zbc405_process_f01.`
    },
    {
      id: 'process-e01', title: 'E01 Include · ZBC405_PROCESS_E01 · Event Block',
      note: 'E01에 붙여넣고 저장하세요. F3으로 Main Program에 돌아가 TOP, O01, I01, F01 이름을 각각 더블클릭해 생성하세요. 빈 ALV를 먼저 확인하려면 F01에 FORM get_data를 만들 때까지 PERFORM get_data. 줄을 주석 처리하세요.',
      doc: 'abap-thinking-flow', tab: 'flow', term: 'START-OF-SELECTION',
      code: `INITIALIZATION.

AT SELECTION-SCREEN OUTPUT.

AT SELECTION-SCREEN.

START-OF-SELECTION.
  PERFORM get_data.
  CALL SCREEN 100.`
    },
    {
      id: 'process-top', title: 'TOP Include · ZBC405_PROCESS_TOP',
      note: 'TS_DATA는 SBOOK에 신호등(LIGHT), 행 색상(COLOR), Cell 색상(ITAB_COL)을 추가한 행 타입입니다. TOP을 Activate한 뒤 Screen 0100의 Element List에 OK_CODE를 입력하세요. PA_VARI는 저장한 Layout을 불러올 때만 입력하세요.',
      doc: 'screen-program-structure', tab: 'structure', term: 'TOP Include',
      code: `DATA ok_code LIKE sy-ucomm.

DATA: go_container TYPE REF TO cl_gui_custom_container,
      go_alv_grid  TYPE REF TO cl_gui_alv_grid.

TYPES: BEGIN OF ts_data.
         INCLUDE TYPE sbook.
TYPES:   light    TYPE char1,
         color    TYPE char4,
         itab_col TYPE lvc_t_scol,
       END OF ts_data.

DATA: gt_data TYPE TABLE OF ts_data,
      gs_data LIKE LINE OF gt_data.

DATA: gt_sort TYPE lvc_t_sort.

DATA: gs_itcol TYPE lvc_s_scol.

DATA: gt_uifunc TYPE ui_functions.

DATA: gs_layout  TYPE lvc_s_layo,
      gs_variant TYPE disvariant.

PARAMETERS pa_vari TYPE disvariant-variant.`
    },
    {
      id: 'process-o01', title: 'O01 Include · ZBC405_PROCESS_O01',
      note: 'Custom Control 이름은 MY_CONTROL_AREA로 지정하고 S100과 T100은 더블클릭해 만드세요. INIT_ALV의 * 줄도 함께 복사됩니다. 필요한 옵션만 값을 준비한 뒤 맨 앞의 *를 지우세요.',
      doc: 'bc405-03', tab: 'l3', term: 'SET_TABLE_FOR_FIRST_DISPLAY',
      code: `MODULE status_0100 OUTPUT.
  SET PF-STATUS 'S100'.
  SET TITLEBAR 'T100'.
ENDMODULE.

MODULE clear_ok_code OUTPUT.
  CLEAR ok_code.
ENDMODULE.

MODULE init_alv OUTPUT.
*   SET 문은 STATUS_0100에서 처리합니다.
*   SET PF-STATUS 'S100'.
*   SET TITLEBAR 'T100'.

  IF go_container IS INITIAL.
    CREATE OBJECT go_container
      EXPORTING
*       parent                      =
        container_name              = 'MY_CONTROL_AREA'
*       style                       =
*       lifetime                    = cl_gui_control=>lifetime_default
*       repid                       =
*       dynnr                       =
*       no_autodef_progid_dynnr     =
      EXCEPTIONS
        cntl_error                  = 1
        cntl_system_error           = 2
        create_error                = 3
        lifetime_error              = 4
        lifetime_dynpro_dynpro_link = 5
        OTHERS                      = 6.
    IF sy-subrc <> 0.
*     MESSAGE ID sy-msgid TYPE sy-msgty NUMBER sy-msgno
*             WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4.
      MESSAGE 'Custom Container 생성 실패' TYPE 'S' DISPLAY LIKE 'E'.
      RETURN.
    ENDIF.

    CREATE OBJECT go_alv_grid
      EXPORTING
*       i_shellstyle      = 0
*       i_lifetime        =
        i_parent          = go_container
*       i_appl_events     = space
*       i_parentdbg       =
*       i_applogparent    =
*       i_graphicsparent  =
*       i_name            =
*       i_fcat_complete   = space
      EXCEPTIONS
        error_cntl_create = 1
        error_cntl_init   = 2
        error_cntl_link   = 3
        error_dp_create   = 4
        OTHERS            = 5.
    IF sy-subrc <> 0.
*     MESSAGE ID sy-msgid TYPE sy-msgty NUMBER sy-msgno
*             WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4.
      MESSAGE 'ALV Grid 생성 실패' TYPE 'S' DISPLAY LIKE 'E'.
      RETURN.
    ENDIF.

    gs_variant-report  = sy-cprog.
    gs_variant-variant = pa_vari.
    PERFORM set_layout.

*   정렬은 F01에 SET_SORTING을 만든 뒤 아래 PERFORM과 IT_SORT를 함께 사용하세요.
*   PERFORM set_sorting.
*   합계 버튼을 숨길 때는 아래 두 줄과 IT_TOOLBAR_EXCLUDING의 주석을 해제하세요.
*   CLEAR gt_uifunc.
*   APPEND cl_gui_alv_grid=>mc_fc_sum TO gt_uifunc.

    CALL METHOD go_alv_grid->set_table_for_first_display
      EXPORTING
*       i_buffer_active               =
*       i_bypassing_buffer            =
*       i_consistency_check           =
        i_structure_name              = 'SBOOK'
        is_variant                    = gs_variant
        i_save                        = 'U'  " U 본인 전용, X 공용, A 둘 다
*       i_default                     = 'X'
        is_layout                     = gs_layout
*       is_print                      =
*       it_special_groups             =
*       it_toolbar_excluding          = gt_uifunc
*       it_hyperlink                  =
*       it_alv_graphics               =
*       it_except_qinfo               =
*       ir_salv_adapter               =
      CHANGING
        it_outtab                     = gt_data
*       it_fieldcatalog               = gt_fieldcat
*       it_sort                       = gt_sort
*       it_filter                     = gt_filter
      EXCEPTIONS
        invalid_parameter_combination = 1
        program_error                 = 2
        too_many_lines                = 3
        OTHERS                        = 4.
    IF sy-subrc <> 0.
*     MESSAGE ID sy-msgid TYPE sy-msgty NUMBER sy-msgno
*             WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4.
      MESSAGE 'ALV Grid 표시 실패' TYPE 'S' DISPLAY LIKE 'E'.
    ENDIF.
  ENDIF.
ENDMODULE.`
    },
    {
      id: 'process-i01', title: 'I01 Include · ZBC405_PROCESS_I01',
      note: 'S100의 Function Keys에 BACK, CANCEL, EXIT를 등록하세요. BACK과 CANCEL은 이전 화면으로 돌아가고 EXIT는 Program을 종료합니다.',
      doc: 'bc410-02', tab: 'l2', term: 'Function Code',
      code: `MODULE user_command_0100 INPUT.
  CASE ok_code.
    WHEN 'BACK' OR 'CANCEL'.
      LEAVE TO SCREEN 0.
    WHEN 'EXIT'.
      LEAVE PROGRAM.
  ENDCASE.
ENDMODULE.`
    },
    {
      id: 'process-f01', title: 'F01 Include · ZBC405_PROCESS_F01',
      note: 'Screen 호출 전 GET_DATA에서 SBOOK을 조회합니다. 첫 PBO에서 INIT_ALV가 SET_LAYOUT을 호출해 줄무늬와 Column 너비 자동 조정을 적용합니다.',
      doc: 'unit-06', term: 'INTO CORRESPONDING FIELDS OF TABLE',
      code: `FORM get_data.
  SELECT *
    FROM sbook
    INTO CORRESPONDING FIELDS OF TABLE gt_data.
ENDFORM.

FORM set_layout.
  CLEAR gs_layout.
  gs_layout-zebra      = 'X'.
  gs_layout-cwidth_opt = 'X'.
* GT_DATA에 값을 채운 필드만 주석을 해제하세요.
* gs_layout-excp_fname = 'LIGHT'.
* gs_layout-info_fname = 'COLOR'.
* gs_layout-ctab_fname = 'ITAB_COL'.
ENDFORM.`
    },
    {
      id: 'process-flow', title: 'Screen 0100 · Flow Logic',
      note: 'PBO의 MODULE 3개는 O01에, PAI의 USER_COMMAND_0100은 I01에 연결하세요. 데이터 조회는 Screen 호출 전에 한 번만 실행합니다.',
      doc: 'screen-program-structure', tab: 'structure', term: 'Flow Logic',
      code: `PROCESS BEFORE OUTPUT.
  MODULE status_0100.
  MODULE clear_ok_code.
  MODULE init_alv.

PROCESS AFTER INPUT.
  MODULE user_command_0100.`
    }
  ];

  // Several planner steps point to the same file in the example.
  const PLANNER_FILES = new Map([
    ['planner-alv-events', 'process-e01'],
    ['planner-alv-includes', 'process-main'],
    ['planner-alv-perform', 'process-e01'],
    ['planner-alv-data', 'process-top'],
    ['planner-alv-control', 'process-o01'],
    ['planner-alv-status', 'process-o01'],
    ['planner-alv-clear', 'process-o01'],
    ['planner-alv-init', 'process-o01'],
    ['planner-alv-buttons', 'process-i01'],
    ['planner-alv-layout', 'process-f01'],
    ['planner-alv-select', 'process-f01'],
    ['planner-alv-flow', 'process-flow']
  ]);
  const modes = {
    alv: {
      label: 'Screen 0100 · ALV',
      intro: 'SBOOK 예약 목록을 Screen 0100의 ALV Grid에 표시합니다. 기본 Layout을 적용하고 본인 전용 Layout Variant를 저장하거나 불러올 수 있습니다.',
      groups: [{
        id: 'process', title: '코드 예시 · ZBC405_PROCESS',
        note: '각 코드를 해당 위치에 복사하세요. 이미 생성한 MODULE과 FORM은 중복되지 않게 교체하세요.',
        features: PROCESS_FILES
      }]
    },
    screen: {
      label: 'Screen Program (Module Pool)', groups: SCREEN_GROUPS,
      intro: 'Screen Program(Module Pool)에서 매번 쓰는 TOP · Flow Logic · PBO(O01) · PAI(I01) 코드를 골라 복사하세요.'
    },
    report: {
      label: 'Report Program', groups: GROUPS,
      intro: '이벤트 순서대로, 필요한 기능만 골라 복사하세요.'
    }
  };
  const COPY_TARGETS = new Map();
  for (const mode of Object.values(modes)) {
    for (const feature of mode.groups.flatMap(group => group.features)) {
      COPY_TARGETS.set(feature.id, feature);
      if (feature.declarations) {
        COPY_TARGETS.set(feature.id + '-declarations', { title: feature.title + ' 변수 선언', code: feature.declarations });
      }
    }
  }

  const host = document.getElementById('foundationPage');
  const trigger = document.getElementById('openFoundationBtn');
  const shell = document.getElementById('appShell');

  let session = null;
  let mounted = false;
  let activeMode = 'alv';
  let pendingSnippet = null;
  const copyTimers = new WeakMap();

  function esc(value) {
    if (window.CodeWikiLearning?.escape) return window.CodeWikiLearning.escape(value ?? '');
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function renderCodeHtml(raw) {
    const renderer = window.CodeWikiApp?.renderEditorCode;
    if (typeof renderer === 'function') return renderer(raw, true, true);
    return esc(raw);
  }

  function hasFoundationGrant(subject) {
    if (!subject || !subject.id) return false;
    if (subject.tools && typeof subject.tools === 'object' && typeof subject.tools.foundation === 'boolean') {
      return subject.tools.foundation;
    }
    return subject.id === OWNER_ID;
  }

  function resolveAccess(user) {
    if (!user) return null;
    if (window.CodeWikiAuth && typeof window.CodeWikiAuth.getSessionToken === 'function' && !window.CodeWikiAuth.getSessionToken()) {
      return null;
    }
    if (user.role === 'student' && user.status === 'approved' && hasFoundationGrant(user)) {
      return { id: user.id, name: user.full_name || '학생', preview: false };
    }
    if (user.role === 'admin' && Boolean(window.CodeWikiAuth?.isAdminPreviewMode?.())) {
      const previewStu = window.CodeWikiAuth?.getAdminPreviewStudent?.();
      if (hasFoundationGrant(previewStu)) {
        return { id: previewStu.id, name: previewStu.full_name || '학생', preview: true };
      }
    }
    return null;
  }

  function isEligible(user) {
    return Boolean(resolveAccess(user));
  }

  function visible() {
    return Boolean(session) && window.location.hash === '#foundation' &&
      window.CodeWikiTelemetry?.isMenuEnabled?.('page:foundation') !== false &&
      (!window.CodeWikiAuth?.getSessionToken || Boolean(window.CodeWikiAuth.getSessionToken()));
  }

  function openSnippet(id) {
    const target = COPY_TARGETS.get(PLANNER_FILES.get(id));
    if (!target || !host || !trigger || !session ||
        window.CodeWikiTelemetry?.isMenuEnabled?.('page:foundation') === false) return false;
    const current = resolveAccess(window.CodeWikiAuth?.getCurrentUser?.());
    if (!current || current.id !== session.id || current.preview !== session.preview) return false;
    // Keep the destination scoped to this session and use the normal tab URL.
    pendingSnippet = target;
    if (window.location.hash === '#foundation') route();
    else window.location.hash = '#foundation';
    return true;
  }

  async function copyText(text) {
    if (typeof window.CodeWikiLearning?.copyText === 'function') {
      return window.CodeWikiLearning.copyText(text);
    }
    if (navigator?.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
    if (typeof document.createElement === 'function' && document.body && typeof document.execCommand === 'function') {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select?.();
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    }
    return false;
  }

  function announceStatus(message) {
    const el = host?.querySelector('#foundationCopyStatus');
    if (el) el.textContent = message;
  }

  function flashButton(btn, successText) {
    if (!btn) return;
    const prev = btn.dataset.origLabel || btn.textContent;
    btn.dataset.origLabel = prev;
    btn.textContent = successText;
    btn.classList.add('is-copied');
    const prevTimer = copyTimers.get(btn);
    if (prevTimer) clearTimeout(prevTimer);
    copyTimers.set(btn, setTimeout(() => {
      btn.textContent = btn.dataset.origLabel || prev;
      btn.classList.remove('is-copied');
    }, 1800));
  }

  function renderSource(feature) {
    return `<div class="block-code-wrap foundation-snippet-code"><pre><code>${renderCodeHtml(feature.code)}</code></pre></div>
      ${feature.steps ? `<ol class="foundation-snippet-note foundation-steps">${feature.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>` : ''}
      <a class="foundation-snippet-link wiki-link" href="#doc/${feature.doc}${feature.tab ? '/' + feature.tab : ''}" data-doc="${feature.doc}"${feature.tab ? ' data-doc-tab="' + feature.tab + '"' : ''} data-doc-term="${esc(feature.term)}">개념 보기 →</a>`;
  }

  function renderFeature(feature) {
    return `
      <article class="foundation-snippet" aria-labelledby="foundation-${feature.id}">
        <div class="foundation-snippet-head">
          <h3 id="foundation-${feature.id}">${esc(feature.title)}${feature.optional ? ' <small>필요할 때</small>' : ''}</h3>
          <button type="button" class="toss-chip-btn" data-copy-target="${feature.id}" aria-label="${esc(feature.title)} 코드 복사">${feature.declarations ? '실행 코드 복사' : '복사'}</button>
        </div>
        <p class="foundation-snippet-note">${esc(feature.note)}</p>
        ${feature.declarations ? `
          <div class="foundation-declarations">
            <div class="foundation-declarations-head">
              <strong>필요한 변수 선언</strong>
              <button type="button" class="toss-chip-btn" data-copy-target="${feature.id}-declarations" aria-label="${esc(feature.title)} 변수 선언 복사">선언 복사</button>
            </div>
            <p class="foundation-declarations-note">이 선언 코드는 Program 위쪽 선언부에 한 번 넣으세요.</p>
            <div class="block-code-wrap foundation-snippet-code"><pre><code>${renderCodeHtml(feature.declarations)}</code></pre></div>
          </div>
        ` : ''}
        ${renderSource(feature)}
      </article>
    `;
  }

  function render() {
    if (!host || !session) return;
    mounted = true;
    const { groups: currentGroups, intro } = modes[activeMode];
    host.innerHTML = `
      <header class="foundation-header">
        <h1>파운데이션</h1>
        <p>${esc(intro)}</p>
        ${activeMode === 'alv' ? '<a class="foundation-snippet-link wiki-link" href="#doc/bc405-04/l1" data-doc="bc405-04" data-doc-tab="l1" data-doc-term="Layout Variant">ALV Design · Layout Variant와 저장 범위 보기 →</a>' : ''}
        <div class="foundation-mode-tabs" role="tablist" aria-label="파운데이션 프로그램 유형">
          ${Object.entries(modes).map(([id, mode]) => `<button type="button" class="foundation-mode-tab${activeMode === id ? ' active' : ''}" role="tab" aria-selected="${activeMode === id}" data-foundation-mode="${id}">${esc(mode.label)}</button>`).join('')}
        </div>
        <span id="foundationCopyStatus" class="foundation-copy-status" role="status" aria-live="polite"></span>
      </header>
      ${currentGroups.map((group, index) => `
        <section class="foundation-group" aria-labelledby="foundation-group-${group.id}">
          <header class="foundation-group-head">
            <h2 id="foundation-group-${group.id}">${currentGroups.length > 1 ? String(index + 1).padStart(2, '0') + ' · ' : ''}${group.event ? `<code class="foundation-group-code">${esc(group.event)}</code>` : esc(group.title)}</h2>
            <p>${esc(group.note)}</p>
          </header>
          <div class="foundation-snippets">${group.features.map(renderFeature).join('')}</div>
        </section>
      `).join('')}
    `;
  }

  function route() {
    if (!host || !trigger) return;
    const snippet = pendingSnippet;
    pendingSnippet = null;
    const open = visible();
    const entering = open && host.hidden;
    host.hidden = !open;
    shell?.classList.toggle('foundation-hidden', open);
    trigger.classList.toggle('active', open);
    if (!open) return;

    window.CodeWikiBoard?.closeIfActive?.();
    window.CodeWikiAdminMembers?.leave?.();
    window.CodeWikiStudy?.leave?.();
    window.CodeWikiMentoring?.leave?.();
    window.CodeWikiObjectGame?.leave?.();
    window.CodeWikiFiStudy?.leave?.();
    window.CodeWikiPlanner?.leave?.();
    window.CodeWikiKnowledgeMap?.leave?.();
    window.CodeWikiApp?.clearDocumentSelection?.();
    window.CodeWikiApp?.setPageTitle?.('파운데이션');
    document.getElementById('quizModeBtn')?.classList.add('hidden');
    if (snippet && activeMode !== 'alv') {
      mounted = false;
      activeMode = 'alv';
    }
    if (!mounted) render();
    const heading = snippet && host.querySelector('#foundation-' + snippet.id);
    if (heading) {
      // The Planner closes its modal later in the same hashchange. Until then
      // the destination is inert and scrolling would also change Planner history.
      const reveal = () => {
        if (!visible() || heading.isConnected === false) return;
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        heading.closest('article').scrollIntoView({ block: 'start', behavior: 'instant' });
      };
      if (window.requestAnimationFrame) window.requestAnimationFrame(reveal);
      else reveal();
    } else if (entering) window.scrollTo?.({ top: 0, behavior: 'instant' });
  }

  function setUser(user) {
    const next = resolveAccess(user);
    if (next && session?.id === next.id && session.preview === next.preview) {
      if (trigger) trigger.hidden = false;
      route();
      return;
    }
    session = next;
    pendingSnippet = null;
    mounted = false;
    if (trigger) {
      trigger.hidden = !session;
      trigger.classList.remove('active');
    }
    if (!session) {
      if (host) {
        host.hidden = true;
        host.replaceChildren();
      }
      shell?.classList.remove('foundation-hidden');
      // Only clear #foundation once a signed-in non-owner is confirmed, preserving deep-link reload for the owner.
      if (user && window.location.hash === '#foundation') {
        try {
          history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
        } catch {}
      }
      return;
    }
    route();
  }

  function leave() {
    if (window.location.hash === '#foundation') {
      try {
        history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
      } catch {}
    }
    route();
  }

  host?.addEventListener('click', e => {
    if (!visible()) return;
    const modeBtn = e.target?.closest?.('[data-foundation-mode]');
    if (modeBtn) {
      const nextMode = modeBtn.dataset.foundationMode;
      if (Object.hasOwn(modes, nextMode) && nextMode !== activeMode) {
        activeMode = nextMode;
        render();
        host.querySelector(`[data-foundation-mode="${nextMode}"]`)?.focus?.({ preventScroll: true });
      }
      return;
    }
    const copyBtn = e.target?.closest?.('[data-copy-target]');
    if (!copyBtn || copyBtn.disabled) return;
    const snippet = COPY_TARGETS.get(copyBtn.dataset.copyTarget);
    if (!snippet) return;
    const copyingSession = session;
    copyBtn.disabled = true;
    void copyText(snippet.code).then(ok => {
      if (session !== copyingSession || !visible()) return;
      if (ok) {
        flashButton(copyBtn, '복사됨');
        announceStatus(`${snippet.title} 복사 완료`);
      } else {
        announceStatus('복사하지 못했습니다. 코드를 직접 선택해 복사해 주세요.');
      }
    }).catch(() => {
      if (session === copyingSession && visible()) {
        announceStatus('복사하지 못했습니다. 코드를 직접 선택해 복사해 주세요.');
      }
    }).finally(() => { copyBtn.disabled = false; });
  });

  trigger?.addEventListener('click', () => {
    if (!session) return;
    if (window.location.hash === '#foundation') {
      route();
      return;
    }
    window.location.hash = '#foundation';
  });

  window.addEventListener('hashchange', route);

  window.CodeWikiFoundation = {
    OWNER_ID,
    setUser,
    openSnippet,
    leave,
    isOwnerUser: isEligible
  };

  setUser(window.CodeWikiAuth?.getCurrentUser?.() || null);
})();
