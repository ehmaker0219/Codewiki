/* Small copy-ready ABAP snippets for students with Foundation access. */
(() => {
  const OWNER_ID = '2eafc83d-09cd-4ea6-98a8-9bbb1ebdeb06';
  const customerRangeTable = `DATA: gr_cnum TYPE RANGE OF <RANGE_FIELD>,
      gs_cnum LIKE LINE OF gr_cnum.`;
  const customerRange = {
    title: 'Range Table · 고객 번호 시작값과 끝값',
    optional: true,
    doc: 'abap-thinking-flow', tab: 'selection-conditions', term: 'TYPE RANGE OF',
    steps: [
      '두 칸 모두 입력하면 BT로 시작값부터 끝값까지 포함해요.',
      '시작값만 입력하면 GE로 그 번호 이상, 끝값만 입력하면 LE로 그 번호 이하를 조회해요. 한쪽만 입력하면 비교할 값을 LOW에 넣어요.',
      '두 칸 모두 비우면 GR_CNUM에 조건을 추가하지 않아 고객 번호로는 제한하지 않아요.'
    ],
    declarations: `DATA: gv_fld1 TYPE <RANGE_FIELD>,
      gv_fld2 TYPE <RANGE_FIELD>.

${customerRangeTable}`,
    code: `  CLEAR: gr_cnum, gs_cnum.

  IF gv_fld1 IS NOT INITIAL AND gv_fld2 IS NOT INITIAL.
    gs_cnum-sign   = 'I'.
    gs_cnum-option = 'BT'.
    gs_cnum-low    = gv_fld1.
    gs_cnum-high   = gv_fld2.
    APPEND gs_cnum TO gr_cnum.

  ELSEIF gv_fld1 IS NOT INITIAL.
    gs_cnum-sign   = 'I'.
    gs_cnum-option = 'GE'.
    gs_cnum-low    = gv_fld1.
    APPEND gs_cnum TO gr_cnum.

  ELSEIF gv_fld2 IS NOT INITIAL.
    gs_cnum-sign   = 'I'.
    gs_cnum-option = 'LE'.
    gs_cnum-low    = gv_fld2.
    APPEND gs_cnum TO gr_cnum.
  ENDIF.`
  };
  const distinctFlightKeys = `  SORT gt_spfli BY <FIELD_1> <FIELD_2>.
  DELETE ADJACENT DUPLICATES FROM gt_spfli COMPARING <FIELD_1> <FIELD_2>.`;
  const flightEntries = {
    title: 'FOR ALL ENTRIES · 앞에서 조회한 목록으로 다시 조회하기',
    optional: true,
    doc: 'bc405-07', tab: 'l1', term: 'FOR ALL ENTRIES',
    steps: [
      '두 Table에서 이름이 같은 연결 필드 두 개를 사용해요. GT_SPFLI는 정렬하고 중복 행을 지워도 되는 조회용 목록이어야 해요.',
      'GT_SPFLI가 비어 있으면 FOR ALL ENTRIES의 WHERE 조건 전체가 무시돼요. IF 안에서만 SELECT를 실행하세요.'
    ],
    declarations: `DATA: gt_spfli   TYPE TABLE OF <SOURCE_TABLE>,
      gt_flights TYPE TABLE OF <DB_TABLE>.`,
    code: `${distinctFlightKeys}

  CLEAR gt_flights.
  IF gt_spfli IS NOT INITIAL.
    SELECT *
      INTO TABLE gt_flights
      FROM <DB_TABLE>
      FOR ALL ENTRIES IN gt_spfli
      WHERE <FIELD_1> = gt_spfli-<FIELD_1>
        AND <FIELD_2> = gt_spfli-<FIELD_2>.
  ENDIF.`
  };
  // The popup and DELETE are the same in both Programs. Only the way the key
  // reaches the TABLES work area and the place that calls the FORM differ.
  const deleteConfirm = {
    title: 'FORM DELETE_DATA (삭제 전 확인 팝업)',
    optional: true,
    note: "TABLES로 선언한 Work Area의 기본 키와 일치하는 한 행을 삭제합니다. Yes 클릭 시 lv_answer = '1'이 반환됩니다.",
    doc: 'bc414-01', tab: 'l1', term: 'DELETE로 DB Table의 행 삭제하기',
    code: `FORM delete_data.
  DATA lv_answer TYPE c LENGTH 1.

  CALL FUNCTION 'POPUP_TO_CONFIRM'
    EXPORTING
      text_question         = 'Do you want to delete the data?'
      text_button_1         = 'Yes'(001)
      text_button_2         = 'No'(002)
      display_cancel_button = 'X'
    IMPORTING
      answer                = lv_answer
    EXCEPTIONS
      text_not_found        = 1
      others                = 2.
  IF sy-subrc <> 0.
* Implement suitable error handling here
  ENDIF.

  IF lv_answer = '1'.
    DELETE <DB_TABLE>.
    IF sy-subrc = 0.
      MESSAGE 'Success data deleted!' TYPE 'S'.
    ELSE.
      MESSAGE 'Failed data deleted!' TYPE 'E'.
    ENDIF.
  ENDIF.
ENDFORM.`
  };
  const GROUPS = [
  {
    id: "declarations",
    title: "선언부",
    note: "REPORT 문 아래, 첫 이벤트보다 위에 넣으세요.",
    features: [
      {
        id: "tables",
        title: "계산용 · 출력용 Internal Table",
        note: "조회할 DB Table과 필드 3개를 넣으세요. SELECT 결과를 옮길 수 있도록 TS_DATA와 TS_OUTPUT의 필드 이름을 맞추세요.",
        doc: "unit-05",
        term: "TYPE TABLE OF",
        code: `TYPES: BEGIN OF ts_data,
         <FIELD_1> TYPE <DB_TABLE>-<FIELD_1>,
         <FIELD_2> TYPE <DB_TABLE>-<FIELD_2>,
         <FIELD_3> TYPE <DB_TABLE>-<FIELD_3>,
       END OF ts_data.

TYPES: BEGIN OF ts_output,
         <FIELD_1> TYPE <DB_TABLE>-<FIELD_1>,
         <FIELD_2> TYPE <DB_TABLE>-<FIELD_2>,
         <FIELD_3> TYPE <DB_TABLE>-<FIELD_3>,
       END OF ts_output.

DATA gt_data TYPE TABLE OF ts_data.
DATA gs_data LIKE LINE OF gt_data.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.`
      },
      {
        id: "selection",
        title: "검색조건 선언",
        note: "GS_DATA에서 첫 번째 검색조건과 날짜에 해당하는 필드를 지정하세요.",
        doc: "unit-07",
        term: "SELECT-OPTIONS",
        code: `SELECT-OPTIONS:
  so_carr FOR gs_data-<FIELD_1>,
  so_date FOR gs_data-<FIELD_3>.`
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
        title: "SO_CARR 기본값",
        note: "첫 번째 검색조건에 맞는 값을 넣으세요. Selection Screen에서 다시 변경할 수 있습니다.",
        doc: "unit-07",
        term: "INITIALIZATION",
        code: `CLEAR so_carr.
so_carr-sign   = 'I'.
so_carr-option = 'EQ'.
so_carr-low    = '<DEFAULT_VALUE>'.
APPEND so_carr.`
      },
      {
        id: "year",
        title: "올해 시작일 · 종료일",
        optional: true,
        note: "올해로 기간을 고정할 때 SELECT의 날짜 조건을 <FIELD_3> BETWEEN gv_begda AND gv_endda로 바꾸세요.",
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
  PARAMETERS pa_carr TYPE <DB_TABLE>-<FIELD_1>.
SELECTION-SCREEN END OF SCREEN 101.

SELECTION-SCREEN BEGIN OF SCREEN 102 AS SUBSCREEN.
  PARAMETERS pa_conn TYPE <DB_TABLE>-<FIELD_2>.
SELECTION-SCREEN END OF SCREEN 102.

SELECTION-SCREEN BEGIN OF SCREEN 103 AS SUBSCREEN.
  PARAMETERS pa_date TYPE <DB_TABLE>-<FIELD_3>.
SELECTION-SCREEN END OF SCREEN 103.

SELECTION-SCREEN BEGIN OF TABBED BLOCK tabs FOR 5 LINES.
  SELECTION-SCREEN TAB (10) tab1 USER-COMMAND comm1 DEFAULT SCREEN 101.
  SELECTION-SCREEN TAB (10) tab2 USER-COMMAND comm2 DEFAULT SCREEN 102.
  SELECTION-SCREEN TAB (10) tab3 USER-COMMAND comm3 DEFAULT SCREEN 103.
SELECTION-SCREEN END OF BLOCK tabs.`,
        code: `tab1 = '<TAB_1>'.
tab2 = '<TAB_2>'.
tab3 = '<TAB_3>'.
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
        note: "두 검색조건이 모두 비어 있으면 Selection Screen에서 안내합니다.",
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
        title: "F4 목록을 SO_CARR-LOW에 연결",
        optional: true,
        note: "F4 목록에서 돌려줄 필드를 <F4_KEY>에 대문자로 쓰고 설명 필드는 <F4_TEXT>에 쓰세요. HIGH에도 연결하려면 별도 Event에서 FOR와 DYNPROFIELD의 LOW를 모두 HIGH로 바꾸세요.",
        doc: "bc405-02",
        tab: "l3",
        term: "Input Check와 F1 · F4 요청 구분",
        declarations: `TYPES: BEGIN OF ts_carr,
         <F4_KEY>  TYPE <F4_TABLE>-<F4_KEY>,
         <F4_TEXT> TYPE <F4_TABLE>-<F4_TEXT>,
       END OF ts_carr.
DATA gt_carr TYPE TABLE OF ts_carr.`,
        code: `AT SELECTION-SCREEN ON VALUE-REQUEST FOR so_carr-low.
  SELECT <F4_KEY> <F4_TEXT> FROM <F4_TABLE> INTO TABLE gt_carr.
  CALL FUNCTION 'F4IF_INT_TABLE_VALUE_REQUEST'
    EXPORTING
      retfield    = '<F4_KEY>'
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
    MESSAGE 'F4 목록을 표시할 수 없습니다.' TYPE 'S' DISPLAY LIKE 'E'.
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
        note: "SELECT 전에 범위를 채우고 첫 번째 조회 조건을 WHERE <FIELD_1> IN rt_carr로 바꾸세요.",
        doc: "abap-thinking-flow",
        tab: "selection-conditions",
        term: "TYPE RANGE OF",
        declarations: `DATA rt_carr TYPE RANGE OF <DB_TABLE>-<FIELD_1>.
DATA rs_carr LIKE LINE OF rt_carr.`,
        code: `CLEAR rt_carr.
CLEAR rs_carr.
rs_carr-sign   = 'I'.
rs_carr-option = 'EQ'.
rs_carr-low    = '<DEFAULT_VALUE>'.
APPEND rs_carr TO rt_carr.`
      },
      {
        ...customerRange,
        id: "customer-range",
        note: "START-OF-SELECTION에서 SELECT 직전에 실행하세요. 고객 번호 조건은 WHERE id IN gr_cnum으로 연결하세요.",
        declarationNote: "선언부에 입력칸 두 개와 Range Table을 선언하세요. 이미 선언했다면 실행 코드만 복사하세요.",
        declarations: `PARAMETERS: gv_fld1 TYPE <RANGE_FIELD>,
            gv_fld2 TYPE <RANGE_FIELD>.

${customerRangeTable}`
      },
      {
        ...flightEntries,
        id: "flight-entries",
        note: "START-OF-SELECTION에서 GT_SPFLI를 채운 직후에 넣으세요."
      },
      {
        id: "select",
        title: "DB Table 조회",
        note: "조회할 Table·필드·검색조건을 바꾸세요. 결과는 gt_data에 담깁니다.",
        doc: "unit-06",
        term: "SELECT",
        code: `SELECT <FIELD_1> <FIELD_2> <FIELD_3>
  INTO CORRESPONDING FIELDS OF TABLE gt_data
  FROM <DB_TABLE>
  WHERE <FIELD_1> IN so_carr
    AND <FIELD_3> IN so_date.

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
  },
  {
    id: "selection-control",
    title: "Selection Screen 제어",
    note: "이미 같은 Event Block이 있으면 그 아래 코드만 옮기세요.",
    features: [
      {
        id: "report-cursor",
        title: "AT SELECTION-SCREEN OUTPUT · 커서 위치",
        note: "입력칸 이름을 대문자로 쓰세요. SELECT-OPTIONS는 이름 뒤에 -LOW나 -HIGH를 붙이세요.",
        doc: "bc405-02", tab: "l4", term: "MODIF ID와 AT SELECTION-SCREEN OUTPUT",
        code: `AT SELECTION-SCREEN OUTPUT.
  SET CURSOR FIELD 'PA_CARR'.`
      },
      {
        id: "report-read-only",
        title: "MODIF ID · 읽기 전용 입력칸",
        note: "PARAMETERS의 MODIF ID와 SCREEN-GROUP1의 값을 맞추세요.",
        doc: "bc405-02", tab: "l4", term: "MODIF ID와 AT SELECTION-SCREEN OUTPUT",
        declarations: `PARAMETERS: pa_carr TYPE <DB_TABLE>-<FIELD_1> MODIF ID <GROUP_ID>,
            pa_conn TYPE <DB_TABLE>-<FIELD_2> MODIF ID <GROUP_ID>.`,
        code: `AT SELECTION-SCREEN OUTPUT.
  LOOP AT SCREEN.
    IF screen-group1 = '<GROUP_ID>'.
      screen-input = '0'.
      MODIFY SCREEN.
    ENDIF.
  ENDLOOP.`
      },
      {
        id: "report-check",
        title: "AT SELECTION-SCREEN · 관련 입력칸 함께 검사",
        note: "입력한 값과 일치하는 행이 없으면 Selection Screen에서 다시 입력받습니다.",
        doc: "bc405-02", tab: "l3", term: "Input Check와 F1 · F4 요청 구분",
        declarations: `PARAMETERS: pa_carr TYPE <DB_TABLE>-<FIELD_1>,
            pa_conn TYPE <DB_TABLE>-<FIELD_2>,
            pa_date TYPE <DB_TABLE>-<FIELD_3>.
DATA gs_data TYPE <DB_TABLE>.`,
        code: `AT SELECTION-SCREEN.
  SELECT SINGLE *
    INTO gs_data
    FROM <DB_TABLE>
    WHERE <FIELD_1> = pa_carr
      AND <FIELD_2> = pa_conn
      AND <FIELD_3> = pa_date.
  IF sy-subrc <> 0.
    MESSAGE '입력값을 확인하세요.' TYPE 'E'.
  ENDIF.`
      },
      {
        id: "report-single",
        title: "SELECT SINGLE · 입력한 키로 한 건 조회",
        note: "WHERE에 DB Table의 Key 필드를 모두 넣으세요.",
        doc: "unit-06", term: "SELECT",
        declarations: `PARAMETERS: pa_carr TYPE <DB_TABLE>-<FIELD_1>,
            pa_conn TYPE <DB_TABLE>-<FIELD_2>,
            pa_date TYPE <DB_TABLE>-<FIELD_3>.
DATA gs_data TYPE <DB_TABLE>.`,
        code: `START-OF-SELECTION.
  SELECT SINGLE *
    INTO gs_data
    FROM <DB_TABLE>
    WHERE <FIELD_1> = pa_carr
      AND <FIELD_2> = pa_conn
      AND <FIELD_3> = pa_date.
  IF sy-subrc <> 0.
    MESSAGE '조회된 데이터가 없습니다.' TYPE 'S' DISPLAY LIKE 'E'.
    RETURN.
  ENDIF.`
      }
    ]
  },
  {
    id: "data-change",
    title: "DB Table 변경",
    note: "FORM은 Report의 맨 아래에 넣으세요.",
    features: [
      {
        ...deleteConfirm,
        id: "report-delete-confirm",
        declarations: `TABLES <DB_TABLE>.
PARAMETERS: pa_carr TYPE <DB_TABLE>-<FIELD_1>,
            pa_conn TYPE <DB_TABLE>-<FIELD_2>.`
      }
    ]
  }
];

  const alv = window.CodeWikiAlvTemplate;
  const screenNotes = {
    status: '자동 생성된 SET 문 두 줄을 아래 코드로 바꾸세요. S100과 T100을 각각 더블클릭해 만들고 T100은 All Titles에서 Activate하세요.',
    clear: '화면을 다시 표시하기 전에 이전 Function Code를 비웁니다.',
    buttons: 'S100의 Function Keys에 BACK, CANCEL, EXIT를 등록하세요. BACK과 CANCEL은 이전 화면으로 돌아가고 EXIT는 Program을 종료합니다.'
  };
  const SCREEN_GROUPS = [
  {
    id: "screen-top-group",
    title: "TOP Include · 선언부",
    note: "MZSCREEN_F##TOP에 넣고 Layout (F6) 전에 반드시 TOP 먼저 Activate 하세요.",
    features: [
      {
        id: "screen-top",
        title: "TOP 기본 선언 (TABLES · OK_CODE)",
        note: "Layout에서 쓸 Structure는 <SCREEN_STRUCTURE>에, 조회할 DB Table은 <DB_TABLE>에 넣으세요. Screen Element List의 OK 칸에는 OK_CODE를 입력하세요.",
        doc: "screen-program-structure",
        term: "TOP Include",
        code: `TABLES: <SCREEN_STRUCTURE>.

${alv.screen.command}
DATA wa_data TYPE <DB_TABLE>.`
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
        note: "필요 없는 MODULE은 * 주석으로 두고, MODULE 이름을 더블클릭해 O01(PBO) · I01(PAI)에 생성하세요.",
        doc: "screen-program-structure",
        term: "Flow Logic",
        code: `PROCESS BEFORE OUTPUT.
  MODULE status_0100.
  MODULE clear_ok_code.
* MODULE set_cursor_0100.
* MODULE modify_screen.

PROCESS AFTER INPUT.
* MODULE exit_command_0100 AT EXIT-COMMAND.
  MODULE user_command_0100.
* MODULE get_data.`
      }
    ]
  },
  {
    id: "screen-pbo-group",
    title: "O01 Include · PBO (Output)",
    note: "MZSCREEN_F##O01에서 해당 MODULE과 ENDMODULE 사이에 붙여넣으세요.",
    features: [
      {
        id: "screen-status",
        title: "MODULE STATUS_0100 (GUI Status · GUI Title)",
        note: screenNotes.status,
        doc: "bc410-02",
        term: "SET PF-STATUS",
        code: alv.screen.status
      },
      {
        id: "screen-clear-ok",
        title: "MODULE CLEAR_OK_CODE (PBO 초기화)",
        optional: true,
        note: screenNotes.clear,
        doc: "screen-program-structure",
        term: "OK_CODE",
        code: alv.screen.clear
      },
      {
        id: "screen-cursor",
        title: "MODULE SET_CURSOR_0100 (SET CURSOR FIELD)",
        optional: true,
        note: "화면이 열릴 때 커서를 둘 Screen Element 이름을 대문자 문자열로 지정하세요.",
        doc: "bc410-01",
        term: "SET CURSOR FIELD",
        code: `  SET CURSOR FIELD '<SCREEN_STRUCTURE>-<FIELD_1>'.`
      },
      {
        id: "screen-modify",
        title: "MODULE MODIFY_SCREEN (LOOP AT SCREEN 동적 제어)",
        optional: true,
        note: "SE51 Element Attributes의 Group1(3글자: ADM/SEL/TRA 등) 기준으로 입력·출력·활성 상태를 제어합니다.",
        doc: "bc410-01",
        term: "LOOP AT SCREEN",
        code: `  LOOP AT SCREEN.
    IF screen-group1 = '<GROUP_ID>'.
      screen-input = '0'.
      MODIFY SCREEN.
    ENDIF.
  ENDLOOP.`
      },
      {
        id: "screen-tabstrip",
        title: "MODULE FILL_DYNNR (Tabstrip · Subscreen)",
        optional: true,
        note: "PAI Scrolling 기준. Flow Logic PBO(CALL SUBSCREEN sub_area INCLUDING sy-cprog dynnr.)와 PAI(CALL SUBSCREEN sub_area.)를 복식부기로 작성하세요.",
        doc: "bc410-06",
        term: "Tabstrip Control",
        declarations: `CONTROLS: my_tab_strip TYPE TABSTRIP.
DATA: dynnr TYPE sy-dynnr.`,
        code: `  CASE my_tab_strip-activetab.
    WHEN 'FC1'.
      dynnr = '0110'.
    WHEN 'FC2'.
      dynnr = '0120'.
    WHEN OTHERS.
      dynnr = '0110'.
      my_tab_strip-activetab = 'FC1'.
  ENDCASE.`
      }
    ]
  },
  {
    id: "screen-pai-group",
    title: "I01 Include · PAI (Input)",
    note: "MODULE 본문은 MZSCREEN_F##I01에서 해당 MODULE과 ENDMODULE 사이에 붙여넣으세요.",
    features: [
      {
        id: "screen-user-command",
        title: "MODULE USER_COMMAND_0100 (OK_CODE 분기)",
        note: screenNotes.buttons,
        doc: "bc410-02",
        term: "GUI Status",
        code: alv.screen.buttons
      },
      {
        id: "screen-exit-command",
        title: "MODULE EXIT_COMMAND_0100 (AT EXIT-COMMAND)",
        optional: true,
        note: "BC410 실습에서 EXIT와 CANC를 SE41의 Function Type 'E'로 지정했을 때 사용하세요. Flow Logic에서 AT EXIT-COMMAND의 주석을 풀고 해당 버튼은 이 MODULE에서만 처리하세요.",
        doc: "bc410-02",
        term: "Function Type",
        code: `  CASE ok_code.
    WHEN 'EXIT' OR 'CANC'.
      CLEAR ok_code.
      LEAVE PROGRAM.
  ENDCASE.`
      },
      {
        ...customerRange,
        id: "screen-customer-range",
        note: "PAI에서 조회 버튼을 눌렀을 때 SELECT 직전에 실행하세요. 고객 번호 조건은 WHERE id IN gr_cnum으로 연결하세요.",
        declarationNote: "TOP에 선언한 뒤 Layout에서 F6 → Get from Program으로 GV_FLD1과 GV_FLD2를 가져오세요. 이미 선언했다면 실행 코드만 복사하세요."
      },
      {
        ...flightEntries,
        id: "screen-flight-entries",
        declarationNote: "TOP Include에 두 Internal Table을 선언하세요.",
        note: "조회 버튼의 PAI에서 GET_DATA를 호출할 때 GT_SPFLI를 채운 직후에 넣으세요."
      },
      {
        id: "screen-get-data",
        title: "MODULE GET_DATA (단건 SELECT + 미조회 초기화)",
        note: "WHERE 왼쪽에 DB Table의 키 필드, 오른쪽에 대응하는 Screen 필드를 넣으세요. 필요한 조건만 남기고 마지막에 마침표를 찍으세요.",
        doc: "bc410-01",
        term: "Identical Name",
        code: `  SELECT SINGLE *
    INTO wa_data
    FROM <DB_TABLE>
    WHERE <FIELD_1> = <SCREEN_STRUCTURE>-<FIELD_1>
      AND <FIELD_2> = <SCREEN_STRUCTURE>-<FIELD_2>
      AND <FIELD_3> = <SCREEN_STRUCTURE>-<FIELD_3>.

  IF sy-subrc <> 0.
    CLEAR wa_data.
    MESSAGE '조회된 데이터가 없습니다.' TYPE 'S' DISPLAY LIKE 'E'.
  ENDIF.`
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
  FIELD: <SCREEN_STRUCTURE>-<FIELD_1>,
         <SCREEN_STRUCTURE>-<FIELD_2>,
         <SCREEN_STRUCTURE>-<FIELD_3>.
  MODULE check_input ON CHAIN-REQUEST.
ENDCHAIN.`
      },
      {
        id: "screen-popup-confirm",
        title: "POPUP_TO_CONFIRM (이탈 전 확인 팝업)",
        optional: true,
        note: "AT EXIT-COMMAND MODULE의 CANCEL 분기에서 사용하세요. Yes 클릭 시 gv_answer = '1'이 반환됩니다.",
        doc: "bc410-04",
        term: "POPUP_TO_CONFIRM",
        declarations: `DATA gv_answer TYPE c LENGTH 1.`,
        code: `CALL FUNCTION 'POPUP_TO_CONFIRM'
  EXPORTING
    text_question         = '<QUESTION>'
*   text_button_1         = '<BUTTON_1>'
*   text_button_2         = '<BUTTON_2>'
*   display_cancel_button = 'X' "X 취소 버튼 표시, SPACE 숨김
  IMPORTING
    answer                = gv_answer
  EXCEPTIONS
    text_not_found        = 1
    others                = 2.
IF gv_answer = '1'.
  LEAVE TO SCREEN 0.
ENDIF.`
      },
      { ...deleteConfirm, id: "screen-delete-confirm", declarations: `TABLES <DB_TABLE>.` }
    ]
  },
  {
    id: "screen-control-group",
    title: "Screen 입력 제어와 조회",
    note: "각 코드의 위치에 맞게 나눠 넣으세요.",
    features: [
      {
        id: "screen-default",
        title: "LOAD-OF-PROGRAM · 입력칸 기본값",
        note: "Program을 불러올 때 한 번만 실행되어 사용자가 바꾼 값을 덮어쓰지 않습니다.",
        doc: "bc410-04", tab: "l2", term: "Default Value (SAP Memory · Parameter ID) 설정",
        code: `LOAD-OF-PROGRAM.
  <SCREEN_STRUCTURE>-<FIELD_1> = '<DEFAULT_VALUE>'.`
      },
      {
        id: "screen-required",
        title: "MODULE CHECK_REQUIRED (조회 조건이 모두 비었는지 검사)",
        note: "조회 버튼 SCH를 눌렀을 때만 검사해 뒤로 버튼은 막지 않습니다.",
        doc: "bc410-04", tab: "l1", term: "FIELD",
        code: `  IF ok_code = 'SCH'
    AND <SCREEN_STRUCTURE>-<FIELD_1> IS INITIAL
    AND <SCREEN_STRUCTURE>-<FIELD_2> IS INITIAL.
    MESSAGE '검색조건을 하나 이상 입력하세요.' TYPE 'E'.
  ENDIF.`
      },
      {
        id: "screen-check-input",
        title: "MODULE CHECK_INPUT (입력값 조합 검사)",
        note: "입력한 값과 일치하는 행이 없으면 CHAIN으로 묶은 필드를 다시 입력받습니다. BACK, CANCEL, EXIT를 누르면 검사하지 않습니다.",
        doc: "bc410-04", tab: "l1", term: "FIELD",
        code: `  IF ok_code = 'BACK' OR ok_code = 'CANCEL' OR ok_code = 'EXIT'.
    RETURN.
  ENDIF.

  SELECT SINGLE *
    INTO wa_data
    FROM <DB_TABLE>
    WHERE <FIELD_1> = <SCREEN_STRUCTURE>-<FIELD_1>
      AND <FIELD_2> = <SCREEN_STRUCTURE>-<FIELD_2>
      AND <FIELD_3> = <SCREEN_STRUCTURE>-<FIELD_3>.
  IF sy-subrc <> 0.
    MESSAGE '입력값을 확인하세요.' TYPE 'E'.
  ENDIF.`
      },
      {
        id: "screen-hide",
        title: "MODULE MODIFY_SCREEN (버튼으로 입력칸 하나 숨기기)",
        note: "SCREEN-NAME에는 Element List의 입력칸 이름을 대문자로 쓰세요. 숨긴 입력칸의 값은 그대로 남습니다.",
        doc: "bc410-01", term: "LOOP AT SCREEN",
        declarations: `DATA gv_hide TYPE c LENGTH 1.`,
        code: `  IF gv_hide = 'X'.
    LOOP AT SCREEN.
      IF screen-name = '<SCREEN_STRUCTURE>-<FIELD_2>'.
        screen-active = '0'.
        MODIFY SCREEN.
      ENDIF.
    ENDLOOP.
  ENDIF.`
      },
      {
        id: "screen-hide-group",
        title: "MODULE MODIFY_SCREEN (버튼으로 같은 그룹 숨기기)",
        note: "Layout의 Group1과 SCREEN-GROUP1의 값을 맞추세요. 숨긴 입력칸의 값은 그대로 남습니다.",
        doc: "bc410-01", term: "LOOP AT SCREEN",
        code: `  IF gv_hide = 'X'.
    LOOP AT SCREEN.
      IF screen-group1 = '<GROUP_ID>'.
        screen-active = '0'.
        MODIFY SCREEN.
      ENDIF.
    ENDLOOP.
  ENDIF.`
      },
      {
        id: "screen-conditions",
        title: "GET_DATA · 입력한 조건만 적용해 조회",
        note: "비워 둔 입력칸은 Range Table도 비어 있어 그 필드로는 제한하지 않습니다.",
        doc: "abap-thinking-flow", tab: "selection-conditions", term: "TYPE RANGE OF",
        declarations: `DATA: gr_fld1 TYPE RANGE OF <DB_TABLE>-<FIELD_1>,
      gs_fld1 LIKE LINE OF gr_fld1,
      gr_fld2 TYPE RANGE OF <DB_TABLE>-<FIELD_2>,
      gs_fld2 LIKE LINE OF gr_fld2.
DATA gt_data TYPE TABLE OF <DB_TABLE>.`,
        code: `  CLEAR: gr_fld1, gs_fld1, gr_fld2, gs_fld2.

  IF <SCREEN_STRUCTURE>-<FIELD_1> IS NOT INITIAL.
    gs_fld1-sign   = 'I'.
    gs_fld1-option = 'EQ'.
    gs_fld1-low    = <SCREEN_STRUCTURE>-<FIELD_1>.
    APPEND gs_fld1 TO gr_fld1.
  ENDIF.

  IF <SCREEN_STRUCTURE>-<FIELD_2> IS NOT INITIAL.
    gs_fld2-sign   = 'I'.
    gs_fld2-option = 'EQ'.
    gs_fld2-low    = <SCREEN_STRUCTURE>-<FIELD_2>.
    APPEND gs_fld2 TO gr_fld2.
  ENDIF.

  SELECT * FROM <DB_TABLE>
    INTO TABLE gt_data
    WHERE <FIELD_1> IN gr_fld1
      AND <FIELD_2> IN gr_fld2.`
      }
    ]
  }
];

  // Adapt only the Foundation copy. The lesson source and search terms stay intact.
  function lessonTemplate(code) {
    return code.replace(/^REPORT\s+\S+\.\s*/i, '')
      .replace(/\bspfli-connid\b/gi, '<DB_TABLE>-<FIELD_2>')
      .replace(/\bsdyn_conn-airpfrom\b/gi, '<SCREEN_STRUCTURE>-<FIELD_1>')
      .replace(/\bsdyn_conn\b/gi, '<SCREEN_STRUCTURE>')
      .replace(/\bsairport\b/gi, '<F4_TABLE>')
      .replace(/(retfield\s*=\s*)'ID'/i, "$1'<F4_KEY>'")
      .replace('공항 목록', 'F4 목록');
  }
  function addLessonExamples(groups, id, title, doc, tab, note, examples) {
    const blocks = window.WIKI_DOCS?.[doc]?.sections?.filter(section => section.tab === tab)
      .flatMap(section => section.blocks || []) || [];
    const features = [];
    for (const [key, label, placement, displayTitle] of examples) {
      const block = blocks.find(b => b.type === 'code' && b.label === label);
      if (!block) continue;
      const code = lessonTemplate(block.code);
      // Only unwrap a complete definition. Flow Logic contains MODULE calls
      // that belong in the pasted code. Preserve indentation and column-one *.
      const module = code.match(/^MODULE (\w+) (INPUT|OUTPUT)\.\r?\n([\s\S]+?)\r?\nENDMODULE\.$/i);
      const heading = module ? `${module[2].toUpperCase() === 'INPUT' ? 'I01' : 'O01'} Include · MODULE ${module[1].toUpperCase()}` : displayTitle || label;
      features.push({ id: key, title: heading, note: placement, doc, tab, term: label,
        code: module ? module[3] : code, optional: true });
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
      ['pov-flow', 'POV · 공항 목록 선언과 Screen 0100 Flow Logic', 'TOP Include와 Flow Logic에 나눠 작성하세요. 이미 있는 TABLES 선언은 생략하세요.', 'POV · F4 목록 선언과 Screen 0100 Flow Logic'],
      ['pov-module', 'F4IF_INT_TABLE_VALUE_REQUEST · 출발 공항 ID 반환', 'F4_AIRPFROM의 MODULE과 ENDMODULE 사이에 붙여넣으세요. RETFIELD에는 목록에서 가져올 필드 이름을, DYNPROFIELD에는 값을 받을 Screen 필드 이름을 대문자로 쓰세요.']
    ]);

  const base = alv.foundation;
  const displayLoop = `* "LIGHT · 1 빨강, 2 노랑, 3 초록
* "행 색상 Cxyz · x는 색상 번호, y는 강조, z는 반전
* "Cell 색상 COL은 색상 번호, INT는 강조, INV는 반전 · 0 끄기, 1 켜기
${base.displayLoop}`;
  // Used settings come first. Remaining components follow DDIC order.
  // The extra " keeps descriptions inert even if the user removes *.
  function componentList(variable, define) {
    const lines = [];
    const path = name => variable + '-' + name;
    function add(code, text, type) {
      lines.push(code.padEnd(42) + ' "' + text + (type ? ' · ' + type : ''));
    }
    function option(name, value, text, type = 'CHAR1') {
      add('*  ' + path(name) + ' = ' + value + '.', text, type);
    }
    function flag(name, text) {
      option(name, "'X'", text);
    }
    function choices(name, values, type) {
      for (const [value, meaning] of values) {
        option(name, value === 'SPACE' ? 'space' : "'" + value + "'", meaning, type);
      }
    }
    function info(name, type, text) {
      add('*  "' + path(name), text, type);
    }
    function heading(text) {
      if (lines.length && !lines.at(-1).startsWith('*  "')) lines.push('');
      lines.push('*  "' + text);
    }
    define({ option, flag, choices, info, heading });
    return lines.join('\n');
  }

  const layoutComponents = componentList('gs_layout', ({ option, flag, choices, info, heading }) => {
    heading("LVC_S_LAYO · 'X'는 해당 기능 켜기, SPACE는 끄기. 같은 항목은 한 줄만 선택");
    flag('edit', 'Grid 전체 입력 허용');
    info('edit_mode', 'CHAR1', '편집 모드 · 사용 중인 Control 확인');
    flag('no_keyfix', 'Key 열 고정 해제');
    info('frontend', 'CHAR1', '출력 환경 선택 · 지원 범위 확인');
    info('object_key', 'CHAR70', 'BDS 객체 키');
    info('doc_id', 'CHAR42', 'BDS 문서 ID');
    info('template', 'CHAR255', 'BDS 템플릿 파일명');
    option('language', 'sy-langu', '로그온 언어 사용', 'LANG1');
    info('graphics', 'CHAR32', '그래픽 식별자');

    heading('표시와 합계');
    flag('smalltitle', '목록 제목을 열 제목 크기로 표시');
    flag('no_hgridln', '가로 구분선 숨기기');
    flag('no_vgridln', '세로 구분선 숨기기');
    flag('no_headers', '열 제목 숨기기');
    flag('no_merging', '정렬 후 같은 값도 행마다 표시');
    flag('totals_bef', '합계와 소계를 상세 행 앞에 표시');
    flag('no_totarr', '합산 범위 화살표 숨기기');
    flag('no_totexp', '합계 펼침 아이콘 숨기기');
    flag('no_rowmove', '행 이동 제한');
    flag('no_rowins', '행 삽입 제한');
    info('no_colexpd', 'CHAR1', 'Control의 열 확장 제어');
    flag('no_f4', 'F4 도움말 비활성화');
    option('countfname', "'<COUNT_FIELD>'", '건수를 담는 출력 필드명', 'CHAR30');
    info('col_opt', 'CHAR1', '열 최적화 관련 값 · 전체 너비는 CWIDTH_OPT');
    info('val_data', 'CHAR1', '데이터 검증 관련 내부 설정');

    heading('BLOB 저장 정보');
    info('blob_scope', 'CHAR1', '저장 범위');
    info('blob_flavour', 'CHAR6', '저장 구분 키');
    info('blob_name', 'CHAR24', '저장 이름');
    info('blob_key', 'CHAR10', '저장 키');
    choices('blob_type', [['1', '시스템 공통 Report로 표시'], ['2', 'ALV Layout 전용 Report로 표시']]);

    heading('Grid 표시와 선택');
    option('stylefname', "'<STYLE_FIELD>'", 'Cell별 Style 필드명 (LVC_T_STYL)', 'CHAR30');
    flag('no_rowmark', '왼쪽 행 선택 버튼 숨기기 (A, D)');
    flag('no_toolbar', '툴바 전체 숨기기');
    choices('sel_mode', [
      ['SPACE', '기본값 · B와 동일'],
      ['A', '왼쪽 버튼으로 여러 행 선택, 여러 열 선택'],
      ['B', '한 행 선택, 여러 열 선택'],
      ['C', '여러 행과 여러 열 선택'],
      ['D', 'Cell 단위 선택, 여러 행과 여러 열 선택']
    ]);
    info('box_fname', 'CHAR30', '선택 표시 필드 · Grid 행 선택은 SEL_MODE');
    flag('sgl_clk_hd', '열 제목을 한 번 클릭해 정렬');
    flag('no_totline', '총계 행만 숨기고 소계 유지');
    flag('numc_total', 'NUMC 열 합산 허용');
    info('no_utsplit', 'CHAR1', '단위별 합계 행 분리 설정 · 단위 환산은 별도');

    heading('신호등 · GT_DATA의 LIGHT 값은 1 빨강, 2 노랑, 3 초록');
    option('excp_rolln', "'<DATA_ELEMENT>'", '신호등 F1 도움말용 Data Element', 'CHAR30');
    flag('excp_conds', '합계 행에 그룹의 가장 작은 신호값 표시');
    choices('excp_group', [
      ['1', '신호등'], ['2', 'LED'], ['3', '상태'], ['4', '추세'],
      ['5', 'Message'], ['6', '경보, 경고, 힌트'], ['7', '실패, 미완료, 확인 완료']
    ]);

    heading('상세 보기와 동작');
    flag('detailinit', '상세 창에 초기값도 표시');
    option('detailtitl', "'<DETAIL_TITLE>'", '상세 창 제목', 'CHAR60');
    flag('keyhot', '모든 Key 열에 HOTSPOT 적용');
    info('no_author', 'CHAR1', '표준 권한 검사 관련 설정 · 기본값 유지');
    info('xifunckey', 'CHAR30', 'SAP Query 추가 기능 이름');
    info('xidirect', 'CHAR1', 'SAP Query 직접 실행 여부');
    info('s_dragdrop', 'LVC_S_DD01', 'Drag & Drop 하위 Structure');
    for (const [name, area] of [['cntr', 'Container'], ['grid', 'Grid'], ['col', '열'], ['row', '행']]) {
      option('s_dragdrop-' + name + '_ddid', '<' + name.toUpperCase() + '_HANDLE>', area + ' 핸들', 'INT4');
    }
    option('s_dragdrop-fieldname', "'<DRAG_FIELD>'", 'Drag & Drop 정보 필드명', 'CHAR30');

    heading('Web 표시');
    info('weblook', 'CHAR10', 'Web 모양');
    info('webstyle', 'RAW4', 'Web Style');
    info('webrows', 'INT4', 'Web 표시 행 수');
    info('webxwidth', 'INT4', 'Web 표시 너비');
    info('webxheight', 'INT4', 'Web 표시 높이');
  });

  const columnComponents = componentList('ls_fcat', ({ option, flag, choices, info, heading }) => {
    heading("LVC_S_FCAT · 'X'는 해당 기능 켜기, SPACE는 끄기. 같은 항목은 한 줄만 선택");
    info('row_pos', 'INT4', '출력 행 위치 · ALV 내부용');
    info('tabname', 'CHAR30', '출력 Table 이름');
    option('currency', "'<CURRENCY>'", '열 전체에 적용할 통화 키', 'CHAR5');
    option('cfieldname', "'<CURRENCY_FIELD>'", '통화가 행마다 다를 때 통화 키 필드명', 'CHAR30');
    option('quantity', "'<UNIT>'", '열 전체에 적용할 수량 단위', 'CHAR3');
    option('qfieldname', "'<UNIT_FIELD>'", '단위가 행마다 다를 때 단위 필드명', 'CHAR30');
    info('ifieldname', 'CHAR30', '출력 Table의 참조 필드명');
    option('round', '<POWER>', 'TYPE P 표시 자릿수 이동 · 양수는 왼쪽', 'INT4');
    option('exponent', "'<EXPONENT>'", 'TYPE F 표시 지수', 'CHAR3');

    heading('열 표시와 정렬');
    flag('key', 'Key 열로 강조하고 고정');
    flag('key_sel', 'Key 열도 열 선택에서 숨기기 허용');
    flag('symbol', 'Symbol 코드로 표시');
    flag('checkbox', 'X는 선택, 공백은 미선택으로 표시');
    choices('just', [['SPACE', '자료형에 따른 기본 정렬'], ['L', '왼쪽 정렬'], ['C', '가운데 정렬'], ['R', '오른쪽 정렬']]);
    flag('lzero', 'NUMC 앞자리 0 유지');
    flag('no_sign', '부호 숨기기 · 음수 구분 주의');
    flag('no_zero', '숫자 0을 빈칸으로 표시');
    flag('no_convext', '출력 시 Conversion Exit 적용 해제');
    option('edit_mask', "'<EDIT_MASK>'", '출력 형식 지정', 'CHAR60');
    choices('emphasize', [['SPACE', '강조 해제'], ['X', '표준 강조색'], ['<COLOR_CODE>', 'Cxyz 형식으로 열 색상 지정']], 'CHAR4');
    heading('Cxyz · x 색상, y 강조, z 반전 · y와 z는 0 끄기, 1 켜기');
    heading('x · 0 배경, 1 제목, 2 일반, 3 합계, 4 Key, 5 긍정, 6 부정, 7 그룹');
    flag('fix_column', '가로로 이동해도 이 열까지 고정');
    flag('do_sum', '숫자 열 합계 표시');
    flag('no_sum', '합산 금지 · DO_SUM과 동시 사용 금지');
    flag('tech', '화면과 열 선택 목록에서 모두 숨기기');
    option('outputlen', '<WIDTH>', '표시할 문자 수 · 자동 너비 설정 확인', 'NUMC6');
    option('convexit', "'<EXIT>'", 'Conversion Exit 이름', 'CHAR5');
    option('seltext', "'<SELECTION_TEXT>'", '열 선택 목록에 표시할 이름', 'CHAR40');
    option('tooltip', "'<TOOLTIP>'", '열 제목 위에 마우스를 올리면 표시', 'CHAR40');

    heading('DDIC 속성 · REF_TABLE과 REF_FIELD로 참조하면 자동으로 가져오는 값 확인');
    option('rollname', "'<DATA_ELEMENT>'", 'F1 도움말용 Data Element', 'CHAR30');
    option('datatype', "'<DDIC_TYPE>'", 'DDIC 자료형 · 아래에서 선택', 'CHAR4');
    heading('CHAR 문자, NUMC 숫자 문자열, DATS 날짜, TIMS 시간, ACCP 회계 기간');
    heading('CURR 금액, CUKY 통화 키, QUAN 수량, UNIT 단위, CLNT Client, LANG 언어');
    heading('DEC 고정소수, FLTP 부동소수, INT1/2/4/8 정수(바이트 수), RAW 바이트');
    heading('LCHR 긴 문자, LRAW 긴 바이트, STRG 문자열, SSTR 짧은 문자열, RSTR 바이트열');
    heading('D16D/D34D 십진 부동소수 · D는 DEC 저장, R은 RAW 저장, S는 Scale 포함');
    option('inttype', "'<ABAP_TYPE>'", 'ABAP 타입 한 글자 · 대소문자 구분');
    heading('C 문자, N 숫자 문자열, D 날짜, T 시간, X 바이트, I 정수, b/s 1·2바이트 정수');
    heading('P 고정소수, F 부동소수, a/e 십진 부동소수 16·34자리, g 문자열, y 바이트열');
    heading('u/v 일반·Deep Structure, h Table, r 객체 참조, l 데이터 참조 · 표시 가능 여부 확인');
    option('intlen', '<BYTE_LENGTH>', '내부 길이 · 바이트 기준', 'NUMC6');
    flag('lowercase', '소문자 입력 허용');
    option('reptext', "'<HEADING>'", 'DDIC Heading', 'CHAR55');
    info('hier_level', 'INT4', '계층 단계 · ALV 내부용');
    info('reprep', 'CHAR1', 'Report 간 연계용 선택 기준');
    info('domname', 'CHAR30', 'DDIC Domain 이름');
    option('sp_group', "'<GROUP>'", 'IT_SPECIAL_GROUPS의 열 그룹 키', 'CHAR4');
    info('dfieldname', 'CHAR30', 'DB 열 그룹 필드명');
    info('col_id', 'INT4', 'ALV가 부여한 ID · 읽기 전용');
    flag('f4availabl', 'F4 표시 · Value Help 연결 필요');
    flag('auto_value', '값 자동 복사');
    info('checktable', 'CHAR30', 'DDIC Check Table');
    info('valexi', 'CHAR1', 'Domain 고정값 존재 여부');

    heading('링크, 버튼과 Dropdown');
    info('web_field', 'CHAR30', 'Web 표시 관련 참조 필드');
    option('href_hndl', '<LINK_HANDLE>', 'IT_HYPERLINK의 핸들', 'INT4');
    option('style', 'cl_gui_alv_grid=>mc_style_button', '버튼 표시 · BUTTON_CLICK 연결', 'RAW4');
    option('style', 'cl_gui_alv_grid=>mc_style_enabled', '입력 허용', 'RAW4');
    option('style', 'cl_gui_alv_grid=>mc_style_disabled', '입력 차단', 'RAW4');
    for (const n of [2, 3, 4]) info('style' + n, 'RAW4', '추가 Style 비트 · Control별 확인');
    option('drdn_hndl', '<DROPDOWN_HANDLE>', '열 전체에 사용할 Dropdown 핸들', 'INT4');
    option('drdn_field', "'<HANDLE_FIELD>'", '행별 Dropdown 핸들 필드명', 'CHAR30');
    flag('no_merging', '정렬 후 같은 값도 반복 표시');
    info('h_ftype', 'CHAR3', 'Tree 집계 방식 · SUM 합계, AVG 평균, MAX 최대, MIN 최소');
    choices('col_opt', [['SPACE', '자동 너비 해제'], ['X', '첫 조작 전까지 너비 최적화'], ['A', '계속 너비 최적화']]);
    info('no_init_ch', 'CHAR1', '초기 처리 관련 내부 설정');
    flag('drdn_alias', 'Dropdown에서 표시값과 실제값 구분');
    choices('decfloat_style', [
      ['00', '기본 표시'], ['01', '부호를 오른쪽에 표시'], ['02', '소수 자릿수 유지'],
      ['03', '과학적 표기'], ['04', '앞자리 0이 있는 과학적 표기'],
      ['05', '소수 자릿수를 유지하는 과학적 표기'], ['06', '공학적 표기 · 지수는 3의 배수']
    ], 'NUMC2');
    for (let n = 0; n < 10; n++) info('parameter' + n, n < 5 ? 'CHAR30' : 'INT4', '추가 Parameter · ALV 내부용');

    heading('참조와 열 제목');
    info('txt_field', 'CHAR30', '텍스트 참조 필드명');
    option('roundfield', "'<ROUND_FIELD>'", '행별 ROUND 값을 담은 필드명', 'CHAR30');
    option('decimals_o', '<PLACES>', '표시할 소수 자릿수', 'CHAR6');
    option('decmlfield', "'<DECIMAL_FIELD>'", '행별 소수 자릿수 필드명', 'CHAR30');
    info('dd_outlen', 'NUMC6', 'DDIC 기본 출력 길이');
    info('decimals', 'NUMC6', '원본 소수 자릿수');
    option('scrtext_l', "'<LONG_TEXT>'", '긴 제목', 'CHAR40');
    option('scrtext_m', "'<MEDIUM_TEXT>'", '중간 제목', 'CHAR20');
    option('scrtext_s', "'<SHORT_TEXT>'", '짧은 제목', 'CHAR10');
    for (const [name, target] of [['colddictxt', '열 제목'], ['selddictxt', '열 선택'], ['tipddictxt', 'Tooltip']]) {
      choices(name, [['SPACE', '자동 선택'], ['S', '짧은 제목'], ['M', '중간 제목'], ['L', '긴 제목'], ['R', 'Heading']]
        .map(([key, text]) => [key, target + ' · ' + text]));
    }
    flag('edit', '이 열만 입력 허용 · 변경값 반영은 별도 처리');

    heading('Tree, Drag & Drop과 ALV 내부 관리 정보');
    info('tech_col', 'INT4', '열 위치 · ALV 내부용');
    info('tech_form', 'INT4', '출력 형식 · ALV 내부용');
    info('tech_comp', 'CHAR1', '비교 표시 · ALV 내부용');
    info('hier_cpos', 'INT2', '계층 열 위치');
    info('h_col_key', 'CHAR12', 'Tree 열 이름');
    info('h_select', 'CHAR1', 'Tree 열 선택 가능 여부');
    info('dd_roll', 'CHAR30', 'DDIC Data Element');
    option('dragdropid', '<DRAG_HANDLE>', '열 Drag & Drop 핸들', 'INT4');
    info('mac', 'CHAR1', 'Control 내부 표시');
    for (const [suffix, target] of [['field', '출력'], ['cfiel', '통화'], ['qfiel', '단위'], ['ifiel', '참조'], ['round', 'ROUND'], ['decml', '소수 자릿수']]) {
      info('indx_' + suffix, 'INT4', target + ' 필드 인덱스 · ALV 내부용');
    }
    info('get_style', 'CHAR1', 'Style 조회 · ALV 내부용');
    info('mark', 'CHAR1', '선택 표시 · ALV 내부용');
  });

  const toolbarOptions = `* "조회와 정렬
*  APPEND cl_gui_alv_grid=>mc_fc_refresh TO gt_uifunc.       "새로고침
*  APPEND cl_gui_alv_grid=>mc_fc_find_more TO gt_uifunc.     "다음 찾기
*  APPEND cl_gui_alv_grid=>mc_fc_sort_asc TO gt_uifunc.      "오름차순 정렬
*  APPEND cl_gui_alv_grid=>mc_fc_sort_dsc TO gt_uifunc.      "내림차순 정렬
*  APPEND cl_gui_alv_grid=>mc_fc_delete_filter TO gt_uifunc. "필터 해제
*  APPEND cl_gui_alv_grid=>mc_mb_filter TO gt_uifunc.        "필터 메뉴 전체

* "집계
*  APPEND cl_gui_alv_grid=>mc_fc_subtot TO gt_uifunc.  "소계
*  APPEND cl_gui_alv_grid=>mc_fc_average TO gt_uifunc. "평균
*  APPEND cl_gui_alv_grid=>mc_fc_maximum TO gt_uifunc. "최댓값
*  APPEND cl_gui_alv_grid=>mc_fc_minimum TO gt_uifunc. "최솟값
*  APPEND cl_gui_alv_grid=>mc_fc_count TO gt_uifunc.   "건수
*  APPEND cl_gui_alv_grid=>mc_mb_sum TO gt_uifunc.     "합계 메뉴 전체
*  APPEND cl_gui_alv_grid=>mc_mb_subtot TO gt_uifunc.  "소계 메뉴 전체

* "인쇄와 내보내기
*  APPEND cl_gui_alv_grid=>mc_fc_print TO gt_uifunc.      "인쇄
*  APPEND cl_gui_alv_grid=>mc_fc_print_prev TO gt_uifunc. "인쇄 미리보기
*  APPEND cl_gui_alv_grid=>mc_fc_call_xxl TO gt_uifunc.   "Spreadsheet
*  APPEND cl_gui_alv_grid=>mc_fc_pc_file TO gt_uifunc.    "로컬 파일 저장
*  APPEND cl_gui_alv_grid=>mc_mb_export TO gt_uifunc.     "내보내기 메뉴 전체

* "Layout Variant
*  APPEND cl_gui_alv_grid=>mc_fc_current_variant TO gt_uifunc.  "변경
*  APPEND cl_gui_alv_grid=>mc_fc_load_variant TO gt_uifunc.     "불러오기
*  APPEND cl_gui_alv_grid=>mc_fc_save_variant TO gt_uifunc.     "저장
*  APPEND cl_gui_alv_grid=>mc_fc_maintain_variant TO gt_uifunc. "관리
*  APPEND cl_gui_alv_grid=>mc_mb_variant TO gt_uifunc.          "메뉴 전체

* "행 편집
*  APPEND cl_gui_alv_grid=>mc_fc_loc_append_row TO gt_uifunc.    "끝에 행 추가
*  APPEND cl_gui_alv_grid=>mc_fc_loc_insert_row TO gt_uifunc.    "행 삽입
*  APPEND cl_gui_alv_grid=>mc_fc_loc_delete_row TO gt_uifunc.    "행 삭제
*  APPEND cl_gui_alv_grid=>mc_fc_loc_copy_row TO gt_uifunc.      "행 복제
*  APPEND cl_gui_alv_grid=>mc_fc_loc_cut TO gt_uifunc.           "잘라내기
*  APPEND cl_gui_alv_grid=>mc_fc_loc_copy TO gt_uifunc.          "복사
*  APPEND cl_gui_alv_grid=>mc_fc_loc_paste TO gt_uifunc.         "붙여넣기
*  APPEND cl_gui_alv_grid=>mc_fc_loc_paste_new_row TO gt_uifunc. "새 행에 붙여넣기
*  APPEND cl_gui_alv_grid=>mc_fc_loc_undo TO gt_uifunc.          "실행 취소`;

  const bind = (...methods) => methods.map(method =>
    `    SET HANDLER lcl_event_handler=>${method} FOR go_alv_grid.`
  ).join('\n');
  const registrations = {
    hotspot: bind('on_hotspot'),
    doubleClick: bind('on_double_click'),
    contextMenu: bind('on_context_menu_request'),
    toolbar: bind('on_toolbar', 'on_user_command'),
    buttonClick: bind('on_button_click')
  };
  const PROCESS_SNIPPETS = [
    {
      id: 'process-main', tabGroup: '기본 구성', tabLabel: 'Main · Include',
      title: 'Main Program · 기본 Include 4개와 선택 Include 2개',
      note: 'REPORT 문 아래에 붙여넣고 Program 이름을 바꾸세요. 저장한 뒤 TOP, O01, I01, F01을 각각 더블클릭해 만드세요. Selection Screen을 따로 작성할 때는 S01, Class를 만들 때는 C01 앞의 *를 지우세요.',
      doc: 'unit-01', tab: 'l1', term: 'Include Program',
      code: alv.includes
    },
    {
      id: 'process-events', tabGroup: '기본 구성', tabLabel: 'Main · Event Block',
      title: 'Main Program · Event Block',
      note: 'Main Program의 INCLUDE 문 아래에 넣고 기존 START-OF-SELECTION은 한 번만 남기세요. 빈 ALV부터 확인하려면 PERFORM get_data. 줄을 주석 처리하세요.',
      doc: 'abap-thinking-flow', tab: 'flow', term: 'START-OF-SELECTION',
      code: alv.events
    },
    {
      id: 'process-top', tabGroup: 'TOP', tabLabel: '변수 선언',
      title: 'TOP Include · 변수 선언',
      note: 'INCLUDE TYPE에는 출력용 DDIC Structure나 DB Table 이름을 넣으세요. 신호등은 LIGHT, 행 색상은 COLOR, Cell 색상은 ITAB_COL과 GS_ITCOL의 주석을 풀어 쓰세요.',
      doc: 'screen-program-structure', tab: 'structure', term: 'TOP Include',
      code: `${alv.screen.command}

${alv.refs}

DATA gs_layout TYPE lvc_s_layo.     "SET_LAYOUT
* DATA gt_sort TYPE lvc_t_sort.     "SET_SORT
* DATA gt_uifunc TYPE ui_functions. "SET_EXCLUDE_FUNTIONS
* DATA gt_fcat TYPE lvc_t_fcat.     "SET_FIELDCATALOG 또는 MERGE
* DATA gs_itcol TYPE lvc_s_scol.    "Cell 색상
* DATA gs_variant TYPE disvariant.  "Layout Variant

${alv.rowType}

${alv.table}

* PARAMETERS pa_vari TYPE disvariant-variant.`
    },
    {
      id: 'process-s01', tabGroup: 'S01', tabLabel: 'Selection Screen',
      title: 'S01 Include · Selection Screen',
      note: 'Main Program에서 S01 줄 앞의 *를 지우고 Include 이름을 더블클릭해 만드세요. TOP에서 선언한 GS_DATA의 필드를 쓰고, SELECT-OPTIONS 이름은 GET_DATA의 WHERE 조건과 맞추세요.',
      doc: 'unit-07', term: 'SELECT-OPTIONS',
      code: alv.selection
    },
    {
      id: 'process-status', tabGroup: 'O01', tabLabel: 'STATUS_0100',
      title: 'O01 Include · MODULE STATUS_0100 OUTPUT',
      note: screenNotes.status,
      doc: 'bc410-02', tab: 'l2', term: 'SET PF-STATUS',
      code: alv.screen.status
    },
    {
      id: 'process-clear', tabGroup: 'O01', tabLabel: 'CLEAR_OK_CODE',
      title: 'O01 Include · MODULE CLEAR_OK_CODE OUTPUT',
      note: screenNotes.clear,
      doc: 'screen-program-structure', tab: 'structure', term: 'OK_CODE',
      code: alv.screen.clear
    },
    {
      id: 'process-init', tabGroup: 'O01', tabLabel: 'INIT_ALV',
      title: 'O01 Include · MODULE INIT_ALV OUTPUT',
      note: 'CONTAINER_NAME에는 Screen 0100의 Custom Control 이름을, I_STRUCTURE_NAME에는 TOP의 INCLUDE TYPE 이름을 대문자로 넣으세요. 기본 표시만 할 때는 PERFORM 4줄을 주석으로 둡니다.',
      steps: [
        'SET_LAYOUT을 만든 뒤 PERFORM set_layout을 켜세요. IS_LAYOUT은 TOP의 GS_LAYOUT과 연결돼 있어요.',
        'Layout 저장은 TOP의 GS_VARIANT, GS_VARIANT-REPORT, IS_VARIANT, I_SAVE를 함께 켜세요. 이름을 입력받을 때만 PA_VARI도 선언하세요.',
        '정렬하려면 TOP에서 GT_SORT, INIT_ALV에서 PERFORM set_sort와 IT_SORT의 주석을 푸세요.',
        '표준 버튼을 숨기려면 TOP에서 GT_UIFUNC, INIT_ALV에서 PERFORM set_exclude_funtions와 IT_TOOLBAR_EXCLUDING의 주석을 푸세요.',
        '구현한 Event만 SET HANDLER의 주석을 해제하세요. 새 Toolbar Button은 ON_TOOLBAR와 ON_USER_COMMAND 둘 다, List 안의 Button은 ON_BUTTON_CLICK을 등록하세요.',
        'Column을 바꾸려면 TOP에서 GT_FCAT, INIT_ALV에서 PERFORM set_fieldcatalog와 IT_FIELDCATALOG의 주석을 푸세요. 직접 입력과 MERGE 중 한 방식을 고르세요.'
      ],
      doc: 'bc405-03', tab: 'l3', term: 'SET_TABLE_FOR_FIRST_DISPLAY',
      code: `  IF go_container IS INITIAL.
    CREATE OBJECT go_container
      EXPORTING
*       parent                      = <PARENT>
        container_name              = '<CONTROL_NAME>'
*       style                       = <STYLE>
*       lifetime                    = cl_gui_control=>lifetime_default
*       repid                       = <REPID>
*       dynnr                       = <DYNNR>
*       no_autodef_progid_dynnr     = <NO_AUTODEF_PROGID_DYNNR>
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
*       i_lifetime        = <I_LIFETIME>
        i_parent          = go_container
*       i_appl_events     = space
*       i_parentdbg       = <I_PARENTDBG>
*       i_applogparent    = <I_APPLOGPARENT>
*       i_graphicsparent  = <I_GRAPHICSPARENT>
*       i_name            = <I_NAME>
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

${Object.values(registrations).join('\n').replace(/^/gm, '*')}

*    gs_variant-report = sy-cprog.
*    gs_variant-variant = pa_vari.

${alv.prepares}

    CALL METHOD go_alv_grid->set_table_for_first_display
      EXPORTING
*       i_buffer_active               = <I_BUFFER_ACTIVE>
*       i_bypassing_buffer            = <I_BYPASSING_BUFFER>
*       i_consistency_check           = <I_CONSISTENCY_CHECK>
        i_structure_name              = '<DDIC_TYPE>'
*       is_variant                    = gs_variant
*       i_save                        = 'U'  "본인 전용
*       i_save                        = 'X'  "공용
*       i_save                        = 'A'  "본인 전용과 공용
*       i_save                        = space "저장 안 함
*       i_default                     = 'X'  "기본 Layout 허용 (SPACE로 막기)
        is_layout                     = gs_layout
*       is_print                      = <IS_PRINT>
*       it_special_groups             = <IT_SPECIAL_GROUPS>
*       it_toolbar_excluding          = gt_uifunc
*       it_hyperlink                  = <IT_HYPERLINK>
*       it_alv_graphics               = <IT_ALV_GRAPHICS>
*       it_except_qinfo               = <IT_EXCEPT_QINFO>
*       ir_salv_adapter               = <IR_SALV_ADAPTER>
      CHANGING
        it_outtab                     = gt_data
*       it_fieldcatalog               = gt_fcat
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
  ELSEIF go_alv_grid IS BOUND.
    go_alv_grid->refresh_table_display( ).
  ENDIF.`
    },
    {
      id: 'process-buttons', tabGroup: 'I01', tabLabel: 'USER_COMMAND_0100',
      title: 'I01 Include · MODULE USER_COMMAND_0100 INPUT',
      note: screenNotes.buttons,
      doc: 'bc410-02', tab: 'l2', term: 'Function Code',
      code: alv.screen.buttons
    },
    {
      ...customerRange,
      id: 'process-range', tabGroup: 'F01', tabLabel: 'Range Table',
      title: 'F01 Include · FORM GET_DATA · Range Table',
      note: 'GET_DATA에서 SELECT 직전에 실행하세요. 고객 번호 조건은 WHERE id IN gr_cnum으로 연결하세요.',
      declarationNote: 'TOP에 선언하고 GV_FLD1과 GV_FLD2에 입력값을 받으세요. 이미 선언했다면 실행 코드만 복사하세요.'
    },
    {
      ...flightEntries,
      id: 'process-flight-entries', tabGroup: 'F01', tabLabel: 'FOR ALL ENTRIES',
      title: 'F01 Include · FORM GET_DATA · FOR ALL ENTRIES',
      declarationNote: 'TOP Include에 두 Internal Table을 선언하세요.',
      note: 'GET_DATA에서 GT_SPFLI를 채운 직후에 넣으세요.'
    },
    {
      id: 'process-select', tabGroup: 'F01', tabLabel: 'GET_DATA',
      title: 'F01 Include · FORM GET_DATA',
      note: 'FROM에 조회할 DB Table이나 View를 넣으세요. 표시를 바꿀 때만 TOP의 해당 필드와 LOOP, 필요한 IF, MODIFY, ENDLOOP의 주석을 해제하세요. Cell 색상에는 GS_ITCOL도 필요해요.',
      doc: 'unit-06', term: 'INTO CORRESPONDING FIELDS OF TABLE',
      code: alv.select + '\n\n' + displayLoop
    },
    {
      id: 'process-layout', tabGroup: 'F01', tabLabel: 'SET_LAYOUT',
      title: 'F01 Include · FORM SET_LAYOUT · LVC_S_LAYO',
      note: 'INIT_ALV에서 PERFORM set_layout을 켜세요. TOP에서 주석을 푼 필드에 맞춰 LIGHT는 EXCP_FNAME, COLOR는 INFO_FNAME, ITAB_COL은 CTAB_FNAME의 주석을 푸세요. 개별 버튼은 SET_EXCLUDE_FUNTIONS에서 숨길 수 있어요.',
      doc: 'bc405-04', tab: 'l2', term: 'IS_LAYOUT',
      structure: 'LVC_S_LAYO',
      code: `  gs_layout-grid_title = '<GRID_TITLE>'. "목록 제목 · 최대 70자
  gs_layout-zebra = 'X'.                 "행 배경색 번갈아 표시
  gs_layout-cwidth_opt = 'X'.            "모든 열 너비 자동 조절
${alv.displayFields}

${layoutComponents}`
    },
    {
      id: 'process-sort', tabGroup: 'F01', tabLabel: 'SET_SORT',
      title: 'F01 Include · FORM SET_SORT', optional: true,
      note: 'INIT_ALV에서 PERFORM set_sort와 IT_SORT의 주석을 해제하세요. 소계가 필요하면 묶을 열에 LS_SORT-SUBTOT, 합산할 숫자 열에 LS_FCAT-DO_SUM을 켜고 IT_FIELDCATALOG도 전달하세요.',
      doc: 'bc405-04', tab: 'l2', term: 'IT_SORT',
      code: alv.sort
    },
    {
      id: 'process-exclude', tabGroup: 'F01', tabLabel: 'SET_EXCLUDE_FUNTIONS',
      title: 'F01 Include · FORM SET_EXCLUDE_FUNTIONS', optional: true,
      note: 'INIT_ALV에서 PERFORM set_exclude_funtions와 IT_TOOLBAR_EXCLUDING의 주석을 해제하세요. 숨길 버튼은 MC_FC, 메뉴 전체는 MC_MB가 붙은 줄을 고르세요.',
      doc: 'bc405-04', tab: 'l3', term: 'IT_TOOLBAR_EXCLUDING',
      code: alv.exclude + '\n\n' + toolbarOptions
    },
    {
      id: 'process-flow', tabGroup: 'Screen', tabLabel: '0100 · Flow Logic',
      title: 'Screen 0100 · Flow Logic',
      note: 'PBO의 MODULE 3개는 O01에, PAI의 USER_COMMAND_0100은 I01에 연결하세요. 데이터 조회는 Screen 호출 전에 한 번만 실행합니다.',
      doc: 'screen-program-structure', tab: 'structure', term: 'Flow Logic',
      code: alv.screen.alvFlow
    }
  ];

  const CATALOG_SNIPPETS = [
    {
      id: 'process-booking-fields', tabGroup: 'Field Catalog', tabLabel: 'TOP · 필드 추가',
      title: 'TOP Include · TS_DATA에 필드 추가',
      note: 'INCLUDE TYPE 문 바로 다음 줄에 넣으세요. 아래의 TYPES: 앞입니다. 같은 이름의 필드가 있다면 건너뛰세요. 값은 GET_DATA에서 채우세요.',
      doc: 'bc405-04', tab: 'l4', term: 'FIELDNAME',
      code: 'TYPES <FIELD_NAME> TYPE <DATA_ELEMENT>.'
    },
    {
      id: 'process-fieldcatalog', tabGroup: 'F01', tabLabel: 'SET_FIELDCATALOG',
      title: 'F01 Include · FORM SET_FIELDCATALOG · LVC_S_FCAT',
      note: 'INIT_ALV에서 PERFORM set_fieldcatalog와 IT_FIELDCATALOG를 켜세요. 필요한 열의 CLEAR ls_fcat부터 APPEND까지 복사하고, 추가 설정은 그 열의 APPEND 바로 위에 넣으세요. FIELDNAME은 GT_DATA의 열 이름이고 REF_TABLE과 REF_FIELD는 DDIC에서 참조할 원본이에요.',
      doc: 'bc405-04', tab: 'l4', term: 'IT_FIELDCATALOG',
      structure: 'LVC_S_FCAT',
      code: `  DATA ls_fcat TYPE lvc_s_fcat.
  CLEAR gt_fcat.

*  "클릭할 열 · HOTSPOT_CLICK 연결
  CLEAR ls_fcat.
  ls_fcat-fieldname = '<HOTSPOT_FIELD>'.  "출력 필드명 · CHAR30
  ls_fcat-ref_table = '<REF_TABLE>'.      "원본 DDIC Table 또는 Structure
  ls_fcat-hotspot = 'X'.                  "클릭 허용
  ls_fcat-col_pos = <HOTSPOT_POSITION>.   "열 순서 · 1부터 시작
  APPEND ls_fcat TO gt_fcat.

*  "출력 필드명과 원본 필드명이 다른 열
  CLEAR ls_fcat.
  ls_fcat-fieldname = '<ALIAS_FIELD>'.
  ls_fcat-ref_table = '<ALIAS_TABLE>'.
  ls_fcat-ref_field = '<REF_FIELD>'.      "원본 필드명
  ls_fcat-col_pos = <ALIAS_POSITION>.
  APPEND ls_fcat TO gt_fcat.

*  "아이콘 열 · GT_DATA에 아이콘 코드 필요
  CLEAR ls_fcat.
  ls_fcat-fieldname = '<ICON_FIELD>'.
  ls_fcat-icon = 'X'.                     "아이콘으로 표시
  ls_fcat-coltext = '<ICON_TITLE>'.       "열 제목 · 최대 40자
  ls_fcat-col_pos = <ICON_POSITION>.
  APPEND ls_fcat TO gt_fcat.

*  "처음에는 숨기고 열 선택 목록에는 표시
  CLEAR ls_fcat.
  ls_fcat-fieldname = '<HIDDEN_FIELD>'.
  ls_fcat-no_out = 'X'.
  APPEND ls_fcat TO gt_fcat.

*  "열 제목 변경
  CLEAR ls_fcat.
  ls_fcat-fieldname = '<TITLE_FIELD>'.
  ls_fcat-coltext = '<COLUMN_TEXT>'.
  APPEND ls_fcat TO gt_fcat.

*  "아래에서 필요한 줄을 해당 열의 APPEND 앞으로 옮기고 *를 지우세요.
${columnComponents}`
    },
    {
      id: 'process-merge', tabGroup: 'Field Catalog', tabLabel: 'MERGE',
      title: 'F01 Include · FORM SET_FIELDCATALOG · Global Structure로 Field Catalog 만들기',
      note: 'DDIC에서 열 목록을 만들 때 SET_FIELDCATALOG 본문을 이 코드로 교체하세요. 제목을 바꾸려면 LS_FCAT 선언과 READ TABLE부터 ENDIF까지 함께 켜세요.',
      steps: [
        'Function Module의 I_STRUCTURE_NAME에는 TOP의 INCLUDE TYPE과 같은 이름을 넣으세요.',
        'INIT_ALV의 PERFORM set_fieldcatalog와 IT_FIELDCATALOG = gt_fcat을 켜고 SET_TABLE_FOR_FIRST_DISPLAY 쪽 I_STRUCTURE_NAME은 주석 처리하세요.'
      ],
      doc: 'bc405-04', tab: 'l4', term: 'LVC_FIELDCATALOG_MERGE',
      code: base.merge
    }
  ];

  // Keep the original seven-step body independently copyable. The full FORM
  // signature depends on whether an Event already passed a row ID.
  function detailBody(clicked, carrier) {
    const readRow = clicked ? `  DATA ls_data LIKE LINE OF gt_data.

  READ TABLE gt_data INTO ls_data INDEX pv_row_id.` : `  DATA : lt_rows TYPE lvc_t_roid,
         ls_row  TYPE lvc_s_roid,
         ls_data LIKE LINE OF gt_data.

* 1. 선택한 행 번호 가져오기
  CALL METHOD go_alv_grid->get_selected_rows
    IMPORTING
      et_row_no = lt_rows.

* 2. 행 선택 여부 확인
  IF lt_rows IS INITIAL.
    MESSAGE '조회할 행을 선택해주세요.' TYPE 'S' DISPLAY LIKE 'E'.
    RETURN.
  ENDIF.

* 3. 다중 선택 여부 확인
  IF lines( lt_rows ) > 1.
    MESSAGE '한 행만 선택해주세요.' TYPE 'S' DISPLAY LIKE 'E'.
    RETURN.
  ENDIF.

* 4. 선택한 행 번호 읽기
  READ TABLE lt_rows INTO ls_row INDEX 1.

* 5. 해당 행의 실제 데이터 읽기
  READ TABLE gt_data INTO ls_data INDEX ls_row-row_id.`;
    const transfer = `  IF sy-subrc <> 0.
    MESSAGE '해당 데이터를 찾을 수 없습니다.' TYPE 'S' DISPLAY LIKE 'E'.
    RETURN.
  ENDIF.

${clicked ? '' : '* 6. 화면용 Work Area에 데이터 전달\n'}  CLEAR spfli.
  MOVE-CORRESPONDING ls_data TO spfli.`;
    const readCarrier = `  CLEAR gv_carrname.
  SELECT SINGLE carrname
    INTO gv_carrname
    FROM scarr
    WHERE carrid = spfli-carrid.
  IF sy-subrc <> 0.
    MESSAGE '항공사 이름을 찾을 수 없습니다.' TYPE 'S' DISPLAY LIKE 'E'.
    RETURN.
  ENDIF.`;
    const open = (clicked ? '' : '* 7. 상세 화면 호출\n') + '  CALL SCREEN 0200.';
    return [readRow, transfer, carrier && readCarrier, open].filter(Boolean).join('\n\n');
  }

  const METHOD_SNIPPETS = [
    {
      id: 'process-selected-rows', tabGroup: 'Method', tabLabel: 'GET_SELECTED_ROWS',
      title: 'F01 Include · FORM SHOW_DETAIL · 선택한 한 행을 Screen 0200에서 보기',
      note: 'I01의 USER_COMMAND_0100에서 상세 조회 버튼의 WHEN 아래에 PERFORM show_detail.을 넣으세요. 아래 실행 코드는 F01의 FORM show_detail 안에 붙여넣으세요.',
      doc: 'bc405-05', tab: 'l3', term: 'GET_SELECTED_ROWS',
      declarationTitle: 'TOP Include · 화면용 Work Area',
      declarationNote: '이미 선언했다면 건너뛰세요. Screen 0200의 Layout에는 SPFLI 필드를 배치하세요.',
      declarations: 'TABLES: spfli.',
      code: detailBody(false, false)
    }
  ];

  const eventHandler = {
    doc: 'bc405-05', optional: true, tabGroup: 'Events',
    declarationTitle: 'C01 Include · Local Class 선언과 구현',
    declarationNote: 'Main Program에서 TOP 다음, O01 앞에 C01 Include를 추가하세요. C01에 DEFINITION과 IMPLEMENTATION을 순서대로 넣으세요. 같은 Class가 있으면 PUBLIC SECTION에 CLASS-METHODS만, IMPLEMENTATION에 METHOD부터 ENDMETHOD까지 추가하세요.',
    declarationLabel: 'C01 선언 복사',
    copyLabel: 'C01 구현 복사'
  };
  const EVENT_SNIPPETS = [
    {
      ...eventHandler,
      id: 'process-hotspot', tabLabel: 'HOTSPOT_CLICK',
      title: '열 클릭 처리하기 · HOTSPOT_CLICK',
      note: 'F01의 SET_FIELDCATALOG에서 클릭할 열의 HOTSPOT을 켜세요.',
      tab: 'l1', term: 'HOTSPOT_CLICK',
      declarations: `CLASS lcl_event_handler DEFINITION.
  PUBLIC SECTION.
    CLASS-METHODS on_hotspot
      FOR EVENT hotspot_click OF cl_gui_alv_grid
      IMPORTING e_column_id es_row_no.
ENDCLASS.`,
      code: `CLASS lcl_event_handler IMPLEMENTATION.
  METHOD on_hotspot.
    MESSAGE i016(bc405_408) WITH es_row_no-row_id e_column_id-fieldname.
  ENDMETHOD.
ENDCLASS.`,
      registration: registrations.hotspot
    },
    {
      ...eventHandler,
      id: 'process-double-click', tabLabel: 'DOUBLE_CLICK',
      title: 'Cell을 더블클릭해 행 번호와 열 이름 확인하기 · DOUBLE_CLICK',
      note: 'DOUBLE_CLICK은 E_COLUMN, HOTSPOT_CLICK은 E_COLUMN_ID로 열을 확인해요.',
      tab: 'l1', term: 'DOUBLE_CLICK',
      declarations: `CLASS lcl_event_handler DEFINITION.
  PUBLIC SECTION.
    CLASS-METHODS on_double_click
      FOR EVENT double_click OF cl_gui_alv_grid
      IMPORTING e_column es_row_no.
ENDCLASS.`,
      code: `CLASS lcl_event_handler IMPLEMENTATION.
  METHOD on_double_click.
    MESSAGE i016(bc405_408) WITH es_row_no-row_id e_column-fieldname.
  ENDMETHOD.
ENDCLASS.`,
      registration: registrations.doubleClick
    },
    {
      ...eventHandler,
      id: 'process-context-menu', tabLabel: 'Context Menu',
      title: '마우스 오른쪽 버튼으로 Context Menu 열기',
      note: 'SE41에서 현재 Program에 Context Menu를 만들고 Activate한 뒤, MENU_STATUS에 그 이름을 넣으세요.',
      tab: 'l4', term: 'CONTEXT_MENU_REQUEST',
      declarations: `CLASS lcl_event_handler DEFINITION.
  PUBLIC SECTION.
    CLASS-METHODS on_context_menu_request
      FOR EVENT context_menu_request OF cl_gui_alv_grid
      IMPORTING e_object.
ENDCLASS.`,
      code: `CLASS lcl_event_handler IMPLEMENTATION.
  METHOD on_context_menu_request.
    CALL METHOD cl_ctmenu=>load_gui_status
      EXPORTING
        program = sy-cprog
        status  = '<MENU_STATUS>'
        menu    = e_object.
  ENDMETHOD.
ENDCLASS.`,
      registration: registrations.contextMenu
    },
    {
      ...eventHandler,
      id: 'process-toolbar', tabLabel: 'Toolbar Button',
      title: 'Grid 위에 Button 추가하기 · TOOLBAR와 USER_COMMAND',
      note: 'FC1은 글자, FC2는 Icon으로 표시해요. ON_USER_COMMAND에서 같은 Function Code를 찾아 MESSAGE를 원하는 동작으로 바꾸세요.',
      tab: 'l3', term: 'ON_TOOLBAR',
      declarations: `CLASS lcl_event_handler DEFINITION.
  PUBLIC SECTION.
    CLASS-METHODS on_toolbar
      FOR EVENT toolbar OF cl_gui_alv_grid
      IMPORTING e_object.
    CLASS-METHODS on_user_command
      FOR EVENT user_command OF cl_gui_alv_grid
      IMPORTING e_ucomm.
ENDCLASS.`,
      code: `CLASS lcl_event_handler IMPLEMENTATION.
  METHOD on_toolbar.
    DATA ls_button TYPE stb_button.

    ls_button-butn_type = 3.   "구분선
    APPEND ls_button TO e_object->mt_toolbar.

    CLEAR ls_button.
    ls_button-function = 'FC1'.
    ls_button-text = '<BUTTON_1>'.
    APPEND ls_button TO e_object->mt_toolbar.

    CLEAR ls_button.
    ls_button-function = 'FC2'.
    ls_button-icon = icon_okay.
    ls_button-quickinfo = '<BUTTON_2>'.
    APPEND ls_button TO e_object->mt_toolbar.
  ENDMETHOD.

  METHOD on_user_command.
    CASE e_ucomm.
      WHEN 'FC1'.
        MESSAGE 'Button 1 Clicked' TYPE 'I'.
      WHEN 'FC2'.
        MESSAGE 'Button 2 Clicked' TYPE 'I'.
    ENDCASE.
  ENDMETHOD.
ENDCLASS.`,
      registration: registrations.toolbar,
      steps: [
        'F8로 실행하고 FC1과 FC2가 서로 다른 Message를 띄우는지 확인하세요.'
      ]
    }
  ];

  const LIST_BUTTON_SNIPPETS = [
    {
      id: 'process-list-button', tabLabel: '1 · TS_DATA와 GET_DATA',
      title: 'List 안에 Button 넣기 · 1. 출력 행마다 글자와 Style 채우기',
      note: 'F01의 GET_DATA에서 GT_DATA를 조회한 뒤 붙여넣으세요. 이미 LOOP가 있다면 LS_STYLE은 LOOP 앞에, 문구와 Style을 채우는 부분은 기존 MODIFY 앞에 넣으세요.',
      doc: 'bc405-05', tab: 'l2', term: 'MC_STYLE_BUTTON',
      declarationTitle: 'TOP · TS_DATA에 필드 두 개 추가',
      declarationNote: 'END OF ts_data 바로 앞에 넣으세요. BTN_TEXT는 공백을 포함해 최대 20자까지 담아요.',
      declarations: `         btn_text TYPE c LENGTH 20,
         itab_btn TYPE lvc_t_styl,`,
      copyLabel: 'GET_DATA 복사',
      code: `  DATA ls_style TYPE lvc_s_styl.

  LOOP AT gt_data INTO gs_data.
    gs_data-btn_text = '<BUTTON_TEXT>'.
    ls_style-fieldname = 'BTN_TEXT'.
    ls_style-style = cl_gui_alv_grid=>mc_style_button.
    INSERT ls_style INTO TABLE gs_data-itab_btn.
    MODIFY gt_data FROM gs_data TRANSPORTING btn_text itab_btn.
  ENDLOOP.`,
      steps: ['INSERT로 현재 행의 ITAB_BTN에 Style을 넣고 MODIFY로 문구와 Style을 GT_DATA에 반영하세요.']
    },
    {
      id: 'process-button-layout', tabLabel: '2 · Layout과 Field Catalog',
      title: 'List 안에 Button 넣기 · 2. Style 목록과 표시할 열 연결하기',
      note: 'F01의 SET_LAYOUT에서 ITAB_BTN을 지정하고, SET_FIELDCATALOG에서 BTN_TEXT 열을 추가하세요.',
      doc: 'bc405-05', tab: 'l2', term: 'STYLEFNAME',
      declarationTitle: 'F01 · FORM SET_LAYOUT',
      declarationLabel: 'SET_LAYOUT 복사',
      declarationNote: 'GS_LAYOUT을 초기화한 뒤에 넣으세요. STYLEFNAME에는 Style 목록 필드 이름을 대문자로 넣어요.',
      declarations: "  gs_layout-stylefname = 'ITAB_BTN'.",
      copyLabel: '열 설정 복사',
      code: `*  DATA ls_fcat TYPE lvc_s_fcat. "이 FORM에 선언이 없을 때만 사용
  CLEAR ls_fcat.
  ls_fcat-fieldname = 'BTN_TEXT'.
  ls_fcat-coltext = '<BUTTON_TITLE>'.
  ls_fcat-col_pos = <BUTTON_POSITION>.
  APPEND ls_fcat TO gt_fcat.`,
      steps: [
        'O01의 INIT_ALV에서 PERFORM set_layout과 PERFORM set_fieldcatalog를 켜고 IS_LAYOUT = gs_layout, IT_FIELDCATALOG = gt_fcat을 연결하세요.',
        'F8로 Button 모양을 먼저 확인한 다음 3 · BUTTON_CLICK에서 동작을 연결하세요.'
      ]
    },
    {
      ...eventHandler,
      id: 'process-button-click', tabLabel: '3 · BUTTON_CLICK',
      title: 'List 안에 Button 넣기 · 3. 클릭한 행의 상세 화면 열기',
      note: '먼저 SE80에서 상세 Screen을 만들고 Screen 번호를 바꾸세요. ES_COL_ID로 열을 확인한 뒤 실제 행을 읽었을 때만 화면을 열어요.',
      tab: 'l2', term: 'BUTTON_CLICK',
      declarations: `CLASS lcl_event_handler DEFINITION.
  PUBLIC SECTION.
    CLASS-METHODS on_button_click
      FOR EVENT button_click OF cl_gui_alv_grid
      IMPORTING es_col_id es_row_no.
ENDCLASS.`,
      code: `CLASS lcl_event_handler IMPLEMENTATION.
  METHOD on_button_click.
    CASE es_col_id-fieldname.
      WHEN 'BTN_TEXT'.
        READ TABLE gt_data INTO gs_data INDEX es_row_no-row_id.
        IF sy-subrc = 0.
          CALL SCREEN <DETAIL_SCREEN> STARTING AT 3 3.
        ENDIF.
    ENDCASE.
  ENDMETHOD.
ENDCLASS.`,
      registration: registrations.buttonClick,
      steps: [
        'Invoice Detail을 누르면 클릭한 행을 GS_DATA로 읽고 Screen 0110을 열어요.'
      ]
    }
  ];

  // Each Planner link opens the part to paste into the generated block.
  const PLANNER_SNIPPETS = new Map([
    ['planner-alv-s01', 'process-s01'],
    ['planner-alv-events', 'process-events'],
    ['planner-alv-includes', 'process-main'],
    ['planner-alv-perform', 'process-events'],
    ['planner-alv-data', 'process-top'],
    ['planner-alv-control', 'process-init'],
    ['planner-alv-status', 'process-status'],
    ['planner-alv-clear', 'process-clear'],
    ['planner-alv-init', 'process-init'],
    ['planner-alv-buttons', 'process-buttons'],
    ['planner-alv-layout', 'process-layout'],
    ['planner-alv-select', 'process-select'],
    ['planner-alv-sort', 'process-sort'],
    ['planner-alv-exclude', 'process-exclude'],
    ['planner-alv-booking-fields', 'process-booking-fields'],
    ['planner-alv-fieldcatalog', 'process-fieldcatalog'],
    ['planner-alv-merge', 'process-merge'],
    ['planner-alv-hotspot', 'process-hotspot'],
    ['planner-alv-double-click', 'process-double-click'],
    ['planner-alv-context-menu', 'process-context-menu'],
    ['planner-alv-toolbar', 'process-toolbar'],
    ['planner-alv-list-button', 'process-list-button'],
    ['planner-alv-button-layout', 'process-button-layout'],
    ['planner-alv-button-click', 'process-button-click'],
    ['planner-alv-flow', 'process-flow']
  ]);
  const modes = {
    alv: {
      label: 'Screen 0100 · ALV',
      intro: 'Screen 0100에 ALV Grid를 표시합니다. 출력용 DDIC 타입과 조회할 DB Table은 서로 다를 수 있어요.',
      groups: [{
        id: 'process', title: 'Screen 0100 · ALV Grid 기본 구성',
        note: 'MODULE과 FORM은 본문만 복사됩니다. 이미 생성된 시작 줄과 종료 줄 사이에 붙여넣으세요.',
        features: PROCESS_SNIPPETS
      }, {
        id: 'catalog', title: 'Field Catalog · Column 추가와 변경',
        note: '열을 직접 지정하거나 MERGE로 전체 목록을 만든 뒤 원하는 열을 수정하세요.',
        features: CATALOG_SNIPPETS
      }, {
        id: 'methods', title: 'ALV Grid Method',
        note: 'GET_SELECTED_ROWS로 행 번호를 받으려면 ALV Grid에서 행 전체를 선택하세요. Cell 하나만 선택하면 ET_ROW_NO가 비어 있어요.',
        features: METHOD_SNIPPETS
      }, {
        id: 'events', title: 'Event Handler · Cell 클릭, Context Menu, Toolbar Button, List Button',
        note: 'C01 Include에서 LCL_EVENT_HANDLER를 선언하고 구현한 뒤 O01의 INIT_ALV에서 SET HANDLER로 등록하세요.',
        features: [...EVENT_SNIPPETS, ...LIST_BUTTON_SNIPPETS]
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
        COPY_TARGETS.set(feature.id + '-declarations', { title: feature.declarationTitle || feature.title + ' 변수 선언', code: feature.declarations });
      }
      if (feature.registration) {
        COPY_TARGETS.set(feature.id + '-registration', { title: feature.title + ' SET HANDLER', code: feature.registration });
      }
    }
  }

  // Small inserts between Foundation blocks. They have no standalone page.
  // The Report displays GT_OUTPUT with SALV. The Screen Grid binds to GT_DATA.
  function domainColumns(table) {
    return `TYPES: BEGIN OF ts_${table},
         id           TYPE scustom-id,
         name         TYPE scustom-name,
         custtype     TYPE scustom-custtype,
         custtype_txt TYPE dd07v-ddtext,
       END OF ts_${table}.
DATA: gt_${table} TYPE TABLE OF ts_${table},
      gs_${table} LIKE LINE OF gt_${table}.

DATA: gt_domain TYPE TABLE OF dd07v,
      gs_domain LIKE LINE OF gt_domain.`;
  }
  function domainTextLoop(table) {
    return `LOOP AT gt_${table} INTO gs_${table}.
  CLEAR gs_${table}-custtype_txt.
  READ TABLE gt_domain INTO gs_domain
    WITH KEY domvalue_l = gs_${table}-custtype.
  IF sy-subrc = 0.
    gs_${table}-custtype_txt = gs_domain-ddtext.
  ENDIF.
  MODIFY gt_${table} FROM gs_${table} TRANSPORTING custtype_txt.
ENDLOOP.`;
  }
  function detailForm(clicked, carrier) {
    const parameter = clicked ? ' USING pv_row_id TYPE lvc_s_roid-row_id' : '';
    return `FORM show_detail${parameter}.\n${detailBody(clicked, carrier)}\nENDFORM.`;
  }
  function detailHandler(hotspot) {
    const method = hotspot ? 'on_hotspot' : 'on_double_click';
    const columnCheck = hotspot ? "    CHECK e_column_id-fieldname = 'CONNID'.\n" : '';
    return `CLASS lcl_event_handler IMPLEMENTATION.
  METHOD ${method}.
${columnCheck}    PERFORM show_detail USING es_row_no-row_id.
  ENDMETHOD.
ENDCLASS.`;
  }
  const plannerParts = new Map(Object.entries({
    'detail-top-carrier': COPY_TARGETS.get('process-selected-rows-declarations').code + '\nDATA gv_carrname TYPE scarr-carrname.',
    'detail-command': `    WHEN 'DETAIL'.
      PERFORM show_detail.`,
    'detail-handler-hotspot': detailHandler(true),
    'detail-handler-double': detailHandler(false),
    'detail-form-select-row': detailForm(false, false),
    'detail-form-select-carrier': detailForm(false, true),
    'detail-form-event-row': detailForm(true, false),
    'detail-form-event-carrier': detailForm(true, true),
    'detail-back-pai': '  MODULE user_command_0200.',
    'detail-back': `  IF ok_code = 'BACK'.
    CLEAR ok_code.
    LEAVE TO SCREEN 0.
  ENDIF.`,
    'domain-report-top': domainColumns('output'),
    'domain-screen-top': domainColumns('data') + '\nDATA gt_fcat TYPE lvc_t_fcat.',
    'domain-values': `CALL FUNCTION 'GET_DOMAIN_VALUES'
  EXPORTING
    domname         = 'S_CUSTTYPE'
  TABLES
    values_tab      = gt_domain
  EXCEPTIONS
    no_values_found = 1
    OTHERS          = 2.
IF sy-subrc <> 0.
  CLEAR gt_domain.
ENDIF.`,
    'domain-report-loop': domainTextLoop('output'),
    'domain-screen-loop': domainTextLoop('data'),
    'domain-catalog': `DATA ls_fcat TYPE lvc_s_fcat.

CLEAR ls_fcat.
ls_fcat-fieldname = 'CUSTTYPE'.
ls_fcat-ref_table = 'SCUSTOM'.
ls_fcat-col_pos   = 9.
APPEND ls_fcat TO gt_fcat.

CLEAR ls_fcat.
ls_fcat-fieldname = 'CUSTTYPE_TXT'.
ls_fcat-ref_table = 'DD07V'.
ls_fcat-ref_field = 'DDTEXT'.
ls_fcat-coltext   = '고객 유형 설명'.
ls_fcat-col_pos   = 10.
APPEND ls_fcat TO gt_fcat.`,
    'customer-options': `DATA: gv_cnum TYPE scustom-id,
      gt_data TYPE TABLE OF scustom.
SELECT-OPTIONS so_id FOR gv_cnum.`,
    'customer-options-select': `SELECT * FROM scustom
  INTO TABLE gt_data
  WHERE id IN so_id.`,
    'single-report-top': `PARAMETERS pa_carr TYPE sbook-carrid.
DATA gt_data TYPE TABLE OF sbook.`,
    'single-report-select': `SELECT * FROM sbook
  INTO TABLE gt_data
  WHERE carrid = pa_carr.`,
    'single-screen-top': `DATA: gv_carrid TYPE sbook-carrid,
      ok_code   LIKE sy-ucomm,
      gt_data   TYPE TABLE OF sbook.`,
    'single-screen-select': `CASE ok_code.
  WHEN 'SCH'.
    CLEAR ok_code.
    SELECT * FROM sbook
      INTO TABLE gt_data
      WHERE carrid = gv_carrid.
ENDCASE.`,
    'range-where': 'WHERE id IN gr_cnum.',
    'distinct-flight-keys': distinctFlightKeys,
    'radio-report-top': `PARAMETERS: pa_all RADIOBUTTON GROUP rg1 DEFAULT 'X',
            pa_can RADIOBUTTON GROUP rg1.
DATA: rt_cancel TYPE RANGE OF sbook-cancelled,
      rs_cancel LIKE LINE OF rt_cancel,
      gt_data   TYPE TABLE OF sbook.`,
    'radio-condition': `CLEAR: rt_cancel, rs_cancel.
CASE 'X'.
  WHEN pa_can.
    rs_cancel-sign   = 'I'.
    rs_cancel-option = 'EQ'.
    rs_cancel-low    = 'X'.
    APPEND rs_cancel TO rt_cancel.
ENDCASE.`,
    'radio-select': `SELECT * FROM sbook
  INTO TABLE gt_data
  WHERE cancelled IN rt_cancel.`,
    'radio-screen-top': `DATA: pa_all  TYPE xfeld VALUE 'X',
      pa_can  TYPE xfeld,
      ok_code LIKE sy-ucomm.
DATA: rt_cancel TYPE RANGE OF sbook-cancelled,
      rs_cancel LIKE LINE OF rt_cancel,
      gt_data   TYPE TABLE OF sbook.`,
    'command-pai': `PROCESS AFTER INPUT.
  MODULE user_command_0100.`,
    'radio-command': `CASE ok_code.
  WHEN 'RAD'.
    CLEAR ok_code.
    CLEAR: rt_cancel, rs_cancel.
    CASE 'X'.
      WHEN pa_can.
        rs_cancel-sign   = 'I'.
        rs_cancel-option = 'EQ'.
        rs_cancel-low    = 'X'.
        APPEND rs_cancel TO rt_cancel.
    ENDCASE.
    SELECT * FROM sbook
      INTO TABLE gt_data
      WHERE cancelled IN rt_cancel.
ENDCASE.`,
    'ok-code-top': alv.screen.command,
    'ok-code-flow': `PROCESS BEFORE OUTPUT.
  MODULE clear_ok_code.

PROCESS AFTER INPUT.
  MODULE user_command_0100.`,
    'layout-top': 'DATA gs_layout TYPE lvc_s_layo.',
    'layout-perform': 'PERFORM set_layout.',
    'layout-export': 'is_layout = gs_layout',
    'sort-top': 'DATA gt_sort TYPE lvc_t_sort.',
    'sort-perform': 'PERFORM set_sort.',
    'sort-change': 'it_sort = gt_sort',
    'exclude-top': 'DATA gt_uifunc TYPE ui_functions.',
    'exclude-perform': 'PERFORM set_exclude_funtions.',
    'exclude-export': 'it_toolbar_excluding = gt_uifunc',
    'catalog-top': 'DATA gt_fcat TYPE lvc_t_fcat.',
    'catalog-perform': 'PERFORM set_fieldcatalog.',
    'catalog-change': 'it_fieldcatalog = gt_fcat',
    'catalog-hotspot': "ls_fcat-hotspot = 'X'.",
    'list-perform': `PERFORM set_layout.
PERFORM set_fieldcatalog.`,
    'grid-pbo': `PROCESS BEFORE OUTPUT.
  MODULE init_alv.`,
    'grid-report-start': alv.reportStart,
    'grid-screen-select': alv.screenSelect,
    'grid-screen-display': displayLoop,
    'grid-screen-start': `CASE ok_code.
  WHEN 'SCH'.
    CLEAR ok_code.
    PERFORM get_data.
ENDCASE.`,
    'report-delete-start': `START-OF-SELECTION.
  CLEAR <DB_TABLE>.
  <DB_TABLE>-<FIELD_1> = pa_carr.
  <DB_TABLE>-<FIELD_2> = pa_conn.
  PERFORM delete_data.`,
    'report-call-screen': `START-OF-SELECTION.
  CALL SCREEN 100.`,
    'screen-tables': 'TABLES <SCREEN_STRUCTURE>.',
    'screen-layout-top': `TABLES <SCREEN_STRUCTURE>.
DATA gv_carrid TYPE <DB_TABLE>-<FIELD_1>.`,
    'new-screen-flow': `PROCESS BEFORE OUTPUT.
  MODULE status_<SCREEN_NO>.
  MODULE clear_ok_code.

PROCESS AFTER INPUT.
  MODULE user_command_<SCREEN_NO>.`,
    'new-screen-status': `  SET PF-STATUS '<STATUS_NAME>'.
  SET TITLEBAR '<TITLE_NAME>'.`,
    'new-screen-call': 'CALL SCREEN <SCREEN_NO>.',
    'screen-hide-command': `CASE ok_code.
  WHEN 'HID'.
    CLEAR ok_code.
    gv_hide = 'X'.
ENDCASE.`,
    'screen-required-flow': `CHAIN.
  FIELD: <SCREEN_STRUCTURE>-<FIELD_1>,
         <SCREEN_STRUCTURE>-<FIELD_2>.
  MODULE check_required.
ENDCHAIN.`,
    'screen-delete-command': `CASE ok_code.
  WHEN 'DEL'.
    CLEAR ok_code.
    PERFORM delete_data.
ENDCASE.`,
    'collect-top': `TYPES: BEGIN OF ts_output,
         customid TYPE sbook-customid,
         book_cnt TYPE i,
       END OF ts_output.
DATA: gt_output TYPE TABLE OF ts_output,
      gs_output LIKE LINE OF gt_output.`,
    'collect-loop': `CLEAR gt_output.
LOOP AT gt_data INTO gs_data.
  CLEAR gs_output.
  gs_output-customid = gs_data-customid.
  gs_output-book_cnt = 1.
  COLLECT gs_output INTO gt_output.
ENDLOOP.`
  }));

  // Index only actual assignments. A component documented only by a comment
  // must not become runnable code. Keep alternative values commented.
  const components = new Map();
  for (const card of ['process-layout', 'process-fieldcatalog']) {
    for (const line of COPY_TARGETS.get(card).code.split('\n')) {
      const found = line.match(/^\*?\s*(gs_layout|ls_fcat)-(\w+) = /);
      if (!found) continue;
      const [, variable, name] = found;
      const id = variable + '-' + name;
      if (!components.has(id)) components.set(id, []);
      const choices = components.get(id);
      if (!choices.length || line.startsWith('*')) choices.push(line);
    }
  }
  for (const [id, lines] of components) {
    plannerParts.set(id, lines.length === 1 ? lines[0].replace(/^\*?\s*/, '') : lines.join('\n'));
  }

  const host = document.getElementById('foundationPage');
  const trigger = document.getElementById('openFoundationBtn');
  const shell = document.getElementById('appShell');

  // Keep the original setup code (including its commented expansion points).
  // Other cards remain available to Planner actions and existing bookmarks.
  const setupCards = new Map(['main', 'top', 's01', 'events', 'flow', 'status', 'clear', 'init', 'buttons', 'select']
    .map(name => 'process-' + name).map(id => [id, COPY_TARGETS.get(id)]));
  const cardHash = id => '#foundation/alv/' + id;
  const home = { snippet: setupCards.get('process-main') };
  const views = new Map([
    ['#foundation', home],
    ['#foundation/screen', { planner: 'screen' }],
    ['#foundation/report', { planner: 'report' }]
  ]);
  for (const group of modes.alv.groups) {
    for (const snippet of group.features) {
      views.set(cardHash(snippet.id), setupCards.has(snippet.id) ? { snippet } : { planner: snippet.id });
    }
  }
  // Bookmarks for the former Event Include now open the Main Program block.
  views.set(cardHash('process-e01'), views.get(cardHash('process-events')));
  const isPageHash = hash => views.has(hash);
  function snippetHash(id) {
    const hash = cardHash(PLANNER_SNIPPETS.get(id));
    return isPageHash(hash) ? hash : null;
  }

  let session = null;
  let renderedView = null;
  const copyTimers = new WeakMap();

  function esc(value) {
    if (window.CodeWikiLearning?.escape) return window.CodeWikiLearning.escape(value ?? '');
    return String(value ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // Display-only examples. The same slot can mean a different thing in
  // another snippet (notably DDIC_TYPE in INCLUDE TYPE and DATATYPE).
  const flightExamples = {
    SOURCE_TABLE: 'SPFLI',
    RANGE_FIELD: 'SCUSTOM-ID',
    DB_TABLE: 'SFLIGHT', SCREEN_STRUCTURE: 'SFLIGHT',
    FIELD_1: 'CARRID', FIELD_2: 'CONNID', FIELD_3: 'FLDATE',
    DEFAULT_VALUE: 'AA', TAB_1: '항공사', TAB_2: '항공편', TAB_3: '출발일',
    F4_TABLE: 'SCARR', F4_KEY: 'CARRID', F4_TEXT: 'CARRNAME',
    SCREEN_NO: '0200', STATUS_NAME: 'S200', TITLE_NAME: 'T200',
    GROUP_ID: 'ADM', QUESTION: '저장하지 않고 나갈까요?', BUTTON_1: '예', BUTTON_2: '아니요'
  };
  const airportExamples = { SCREEN_STRUCTURE: 'SDYN_CONN', FIELD_1: 'AIRPFROM', F4_TABLE: 'SAIRPORT', F4_KEY: 'ID' };
  const examplesBySnippet = {
    'process-main': { PROGRAM_NAME: 'ZBC405_PROCESS' },
    'process-top': { DDIC_TYPE: 'SBOOK' },
    'process-init': {
      CONTROL_NAME: 'MY_CONTROL_AREA', DDIC_TYPE: 'SBOOK', REPID: 'sy-repid', DYNNR: 'sy-dynnr',
      PARENT: 'cl_gui_container=>screen0', STYLE: 'gv_style', NO_AUTODEF_PROGID_DYNNR: "'X'",
      I_LIFETIME: 'cl_gui_control=>lifetime_dynpro', I_PARENTDBG: 'go_debug_container',
      I_APPLOGPARENT: 'go_log_container', I_GRAPHICSPARENT: 'go_graphics_container', I_NAME: "'BOOKINGS'",
      I_BUFFER_ACTIVE: "'X'", I_BYPASSING_BUFFER: "'X'", I_CONSISTENCY_CHECK: "'X'",
      IS_PRINT: 'gs_print', IT_SPECIAL_GROUPS: 'gt_groups', IT_HYPERLINK: 'gt_links',
      IT_ALV_GRAPHICS: 'gt_graphics', IT_EXCEPT_QINFO: 'gt_qinfo', IR_SALV_ADAPTER: 'go_adapter'
    },
    'process-select': {
      DB_TABLE: 'SBOOK', VALUE_FIELD: 'LUGGWEIGHT', HIGH_LIMIT: '30', LOW_LIMIT: '10',
      FLAG_FIELD: 'CANCELLED', FLAG_VALUE: 'X', ROW_COLOR: 'C610',
      CELL_FIELD: 'CLASS', CELL_VALUE: 'F', COLOR: 'col_total', INTENSIFIED: '1', INVERSE: '0'
    },
    'process-layout': {
      GRID_TITLE: 'Booking Lists', COUNT_FIELD: 'BOOK_CNT', STYLE_FIELD: 'ITAB_BTN',
      DATA_ELEMENT: 'ZDE_LIGHT', DETAIL_TITLE: '예약 상세',
      CNTR_HANDLE: 'gv_cntr_handle', GRID_HANDLE: 'gv_grid_handle',
      COL_HANDLE: 'gv_col_handle', ROW_HANDLE: 'gv_row_handle', DRAG_FIELD: 'DRAG_ID'
    },
    'process-sort': { SORT_FIELD_1: 'CUSTOMID', SORT_FIELD_2: 'ORDER_DATE' },
    'process-booking-fields': { FIELD_NAME: 'canc_icon', DATA_ELEMENT: 'icon_d' },
    'process-fieldcatalog': {
      HOTSPOT_FIELD: 'NAME', REF_TABLE: 'SCUSTOM', HOTSPOT_POSITION: '7',
      ALIAS_FIELD: 'TELNO', ALIAS_TABLE: 'SCUSTOM', REF_FIELD: 'TELEPHONE', ALIAS_POSITION: '8',
      ICON_FIELD: 'CANC_ICON', ICON_TITLE: 'CANCELLED', ICON_POSITION: '15',
      HIDDEN_FIELD: 'CANCELLED', TITLE_FIELD: 'LIGHT', COLUMN_TEXT: 'Status',
      CURRENCY: 'EUR', CURRENCY_FIELD: 'LOCCURKEY', UNIT: 'KG', UNIT_FIELD: 'WUNIT',
      POWER: '3', EXPONENT: '2', EDIT_MASK: '==ALPHA', COLOR_CODE: 'C610', WIDTH: '20', EXIT: 'ALPHA',
      SELECTION_TEXT: '고객명', TOOLTIP: '예약 고객 이름', DATA_ELEMENT: 'S_CARR_ID',
      DDIC_TYPE: 'CHAR', ABAP_TYPE: 'C', BYTE_LENGTH: 'gv_byte_length', HEADING: '고객명', GROUP: 'CUST',
      LINK_HANDLE: '1', DROPDOWN_HANDLE: '1', HANDLE_FIELD: 'DROP_ID',
      ROUND_FIELD: 'ROUND_BY', PLACES: '2', DECIMAL_FIELD: 'DEC_PLACES',
      LONG_TEXT: '예약 고객 이름', MEDIUM_TEXT: '고객 이름', SHORT_TEXT: '고객명', DRAG_HANDLE: 'gv_drag_handle'
    },
    'process-merge': { DDIC_TYPE: 'BC400_S_FLIGHT', FIELD: 'CARRID', COLUMN_TEXT: 'Airline' },
    'process-context-menu': { MENU_STATUS: 'ZMENU' },
    'process-toolbar': { BUTTON_1: 'Button 1', BUTTON_2: 'Button 2' },
    'process-list-button': { BUTTON_TEXT: 'Invoice Detail' },
    'process-button-layout': { BUTTON_TITLE: 'Invoice Button', BUTTON_POSITION: '14' },
    'process-button-click': { DETAIL_SCREEN: '0110' },
    'screen-delete-confirm': { DB_TABLE: 'ZTCONNECT_F##' },
    'report-delete-confirm': { DB_TABLE: 'ZTCONNECT_F##' }, 'report-delete-start': { DB_TABLE: 'ZTCONNECT_F##' },
    'pov-flow': airportExamples, 'pov-module': airportExamples,
    'pushbutton-hide': { DB_TABLE: 'SPFLI' }, 'pushbutton-group': { DB_TABLE: 'SPFLI' }
  };

  function showInputExample(html, line, examples) {
    const [statement, comment] = line.split('"');
    const slots = [...statement.matchAll(/<([A-Z][A-Z0-9_]*)>/g)];
    if (!slots.length || slots.some(([, key]) => !examples[key])) return html;
    // Show the finished expression for combined slots, e.g. SFLIGHT-CARRID.
    const [token, key] = slots[0];
    const value = slots.length > 1
      ? statement.replace(/^\*?\s*/, '').replace(/<([A-Z][A-Z0-9_]*)>/g, (_, name) => examples[name])
      : statement.includes("'" + token + "'") ? "'" + examples[key] + "'" : examples[key];
    const hint = `<span class="foundation-example">예 ${esc(value)}</span>`;
    if (comment) {
      // Insert inside the existing ABAP comment, before its explanation.
      return html.replace('"' + esc(comment), () => '"' + hint + esc(comment));
    }
    return html.replace(/<\/span>$/, () => `<span class="foundation-example">"예 ${esc(value)}</span></span>`);
  }

  const componentAssignment = row => row?.match(/^\*? +(gs_layout|ls_fcat)-([\w-]+) = /);
  function templateFor(id, raw) {
    return window.CodeWikiPlannerTemplates?.template(id, raw) || { code: raw };
  }
  function renderCodeHtml(raw, feature) {
    const template = templateFor(feature.id, raw);
    raw = template.code;
    const renderer = window.CodeWikiApp?.renderEditorCode;
    let html = typeof renderer === 'function' ? renderer(raw, true, true) : esc(raw);
    const source = raw.split('\n');
    if (feature.structure) {
      html = html.replace(/<span class="sap-code-number" aria-hidden="true">(\d+)<\/span>/g, (gutter, n) => {
        const assignment = componentAssignment(source[n - 1]);
        if (!assignment) return gutter;
        const label = assignment[2].toUpperCase() + ' ' + n + '행 복사';
        return `<button type="button" class="sap-code-number foundation-line-copy" data-copy-line="${n}" data-source="${feature.id}" aria-label="${label}" title="${label}">${n}</button>`;
      }).replace(/(\* +(?:")?(?:gs_layout|ls_fcat)-)([\w-]+)/g, '$1<b>$2</b>');
    }
    // Mark only escaped template names, leaving the original clipboard text intact.
    const baseId = feature.id === 'grid-screen-display' ? 'process-select' :
      feature.id.startsWith('gs_layout-') ? 'process-layout' :
      feature.id.startsWith('ls_fcat-') ? 'process-fieldcatalog' :
        feature.id.replace(/-(declarations|registration)$/, '');
    const examples = { ...flightExamples, ...examplesBySnippet[baseId], ...template.examples };
    return html.replace(/&lt;[A-Z][A-Z0-9_]*&gt;/g, '<mark>$&</mark>')
      .split('\n').map((row, index) => showInputExample(row, source[index], examples)).join('\n');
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

  function canOpen() {
    return Boolean(session) &&
      window.CodeWikiTelemetry?.isMenuEnabled?.('page:foundation') !== false &&
      (!window.CodeWikiAuth?.getSessionToken || Boolean(window.CodeWikiAuth.getSessionToken()));
  }

  function visible() {
    return isPageHash(window.location.hash) && canOpen();
  }

  function hasCurrentAccess() {
    if (!canOpen()) return false;
    const current = resolveAccess(window.CodeWikiAuth?.getCurrentUser?.());
    return !!current && current.id === session.id && current.preview === session.preview;
  }

  function openSnippet(id) {
    const hash = snippetHash(id);
    if (!hash || !host || !trigger || !hasCurrentAccess()) return false;
    const view = views.get(hash);
    if (view.planner) return !!window.CodeWikiPlanner?.openFoundationAction?.(view.planner);
    if (window.location.hash === hash) revealSnippet(view);
    else window.location.hash = hash;
    return true;
  }

  // Reuse the same template, examples and clipboard formatting in the planner.
  const plannerSource = id => hasCurrentAccess() && (COPY_TARGETS.get(id)?.code || plannerParts.get(id));

  function detailSteps(trigger, source, scope) {
    if (!hasCurrentAccess() || !['select', 'double', 'hotspot'].includes(trigger) || !['row', 'carrier'].includes(source)) return [];
    const carrier = source === 'carrier';
    const selected = trigger === 'select';
    const hotspot = trigger === 'hotspot';
    const steps = [];
    const add = (key, where, instruction, note, snippet) =>
      steps.push({ key: 'detail-' + key, where, instruction, note, snippet });

    add('top-' + source, 'TOP', '상세 화면용 Work Area 선언하기',
      'Screen 0100의 GT_DATA에서 한 행을 읽어요. TOP Include에 없는 선언만 추가하세요.',
      carrier ? 'detail-top-carrier' : 'process-selected-rows-declarations');
    add('screen-' + source, 'SE51 · 0200', '상세 필드와 뒤로 버튼 배치하기',
      'Layout → F6에서 화면용 Structure의 필드를 가져오세요.' +
      (carrier ? ' Get from Program에서 추가 조회 결과를 담을 변수도 가져오세요.' : '') +
      ' 뒤로 버튼의 Function Code는 BACK, OK 필드는 OK_CODE로 정하세요.');
    if (selected) {
      add('button', 'SE41 · S100', '목록에 상세 조회 버튼 추가하기',
        'Screen 0100에서 쓰는 GUI Status의 Application Toolbar에 Function Code가 DETAIL인 버튼을 만들고 Activate하세요.');
      add('command', 'I01 · PAI', '상세 조회 버튼을 눌렀을 때만 실행하기',
        'USER_COMMAND_0100의 CASE ok_code 안에서 WHEN OTHERS 또는 ENDCASE 앞에 넣으세요.', 'detail-command');
    } else {
      const id = hotspot ? 'process-hotspot' : 'process-double-click';
      const event = hotspot ? 'HOTSPOT_CLICK' : 'DOUBLE_CLICK';
      if (hotspot) {
        add('column', 'F01 · SET_FIELDCATALOG', '특정 열에 HOTSPOT 설정하기',
          'TOP에서 GT_FCAT의 주석을 푸세요. LS_FCAT에 대상 열을 채우는 코드가 없으면 ‘열 제목과 표시 방식 바꾸기’부터 진행하세요. 아래 줄은 대상 열의 APPEND 직전에 넣고 INIT_ALV에서 PERFORM set_fieldcatalog와 IT_FIELDCATALOG = gt_fcat을 켜세요.', 'catalog-hotspot');
      }
      add('declare-' + trigger, 'C01 · DEFINITION', event + '을 받을 Method 선언하기',
        'TOP 다음, O01 앞에 C01 Include를 두세요. 기존 Class에는 PUBLIC SECTION에 CLASS-METHODS만 추가하세요.', id + '-declarations');
      add('handler-' + trigger, 'C01 · IMPLEMENTATION', hotspot ? '지정한 열을 클릭했을 때 행 번호 넘기기' : '더블클릭한 행 번호 넘기기',
        '기존 Class에는 METHOD부터 ENDMETHOD까지 넣으세요. 이미 같은 Method가 있다면 본문만 바꾸세요.', 'detail-handler-' + trigger);
      add('register-' + trigger, 'O01 · INIT_ALV', 'Grid에 ' + event + ' 연결하기',
        'GO_ALV_GRID 생성 직후, SET_TABLE_FOR_FIRST_DISPLAY 전에 등록하세요.', id + '-registration');
    }
    const form = 'form-' + (selected ? 'select-' : 'event-') + source;
    add(form, 'F01 · SHOW_DETAIL', carrier ? '선택한 행의 키로 추가 조회 후 0200 열기' : '한 행을 화면용 Work Area에 담고 0200 열기',
      '다른 FORM 바깥에 넣으세요. ' + (selected ? 'GET_SELECTED_ROWS로 선택한 행이 한 개인지 확인해요.' : 'Event에서 받은 행 번호로 GT_DATA를 읽어요.') +
      (carrier ? ' 현재 행의 키로 다른 DB Table에서 값을 조회해요.' : ''), 'detail-' + form);
    add('back-pai', '0200 · PAI', '뒤로 버튼을 처리할 MODULE 연결하기',
      'Screen 0200의 Flow Logic에서 PROCESS AFTER INPUT 아래에 넣으세요.', 'detail-back-pai');
    add('back', 'I01 · USER_COMMAND_0200', '뒤로 버튼으로 목록에 돌아가기',
      'USER_COMMAND_0200의 MODULE과 ENDMODULE 사이에 넣으세요.', 'detail-back');
    // A Module Pool has no F8. It starts from its T-Code.
    add('test-' + trigger + '-' + source, scope === 'screen' ? 'T-Code 실행 · 확인' : 'F8 · 확인', '선택한 행과 상세 화면의 값 비교하기',
      (selected ? '행을 선택하지 않거나 여러 행을 선택하면 안내만, 한 행 전체를 선택하면 0200이 떠야 해요.' :
        hotspot ? '지정한 열을 클릭할 때만 0200이 떠야 해요.' : '행을 미리 선택하지 않고 더블클릭해서 0200을 여세요.') +
      ' 정렬 후에도 선택한 행의 키가 일치하는지 확인하세요.' + (carrier ? ' 추가로 조회한 값도 확인하세요.' : '') + ' 뒤로 누르면 0100으로 돌아가야 해요.');
    return steps;
  }

  // Search the actual cards, so reordering them or adding a template does not
  // require another copy of its code or title in the planner.
  const normalizeTerm = value => (value || '').toLowerCase().replace(/[\s_-]/g, '');
  function plannerComponent(query) {
    if (!hasCurrentAccess()) return null;
    const name = query.trim().toLowerCase();
    const id = [name, 'gs_layout-' + name, 'ls_fcat-' + name].find(key => components.has(key));
    if (!id || (!name.includes('_') && name !== 'zebra')) return null;
    return { id, choices: components.get(id).length > 1 };
  }
  // The cards never change after load, so index their names once per Program.
  // Access is still checked on every call.
  const featureIndexes = new Map();
  function plannerFeature(query, scope) {
    const key = normalizeTerm(query);
    if (key.length < 2 || !['report', 'screen'].includes(scope) || !hasCurrentAccess()) return null;
    if (!featureIndexes.has(scope)) featureIndexes.set(scope, indexFeatures(scope));
    return featureIndexes.get(scope).get(key) || null;
  }
  function indexFeatures(scope) {
    const index = new Map();
    const areas = scope === 'screen' ? ['screen', 'alv'] : ['report', 'alv'];
    for (const area of areas) for (const group of modes[area].groups) {
      for (const f of group.features) {
        if (area === 'alv' && scope === 'screen' && ['process-events', 'process-main', 'process-s01'].includes(f.id)) continue;
        const names = [f.id, f.title, f.tabLabel, f.term, f.structure, f.title.match(/MODULE (\w+)/)?.[1]];
        const where = area === 'alv' ? f.title.split(' · ').slice(0, 2).join(' · ') :
          f.id === 'screen-field-chain' ? 'Flow Logic · PAI' : group.title;
        const feature = Object.freeze({
          id: f.id, title: f.title, where, note: f.note, declarations: !!f.declarations,
          declarationTitle: f.declarationTitle, declarationNote: f.declarationNote,
          registration: !!f.registration, doc: f.doc, tab: f.tab, term: f.term
        });
        // The first card with a name wins, in display order.
        for (const name of names) {
          const key = normalizeTerm(name);
          if (key && !index.has(key)) index.set(key, feature);
        }
      }
    }
    return index;
  }

  function plannerCode(id) {
    id = PLANNER_SNIPPETS.get(id) || id;
    const code = plannerSource(id);
    return code ? renderCodeHtml(code, {
      id,
      structure: COPY_TARGETS.get(id)?.structure
    }) : '';
  }

  async function copyPlannerCode(id, line) {
    id = PLANNER_SNIPPETS.get(id) || id;
    const raw = plannerSource(id);
    if (!raw) return false;
    const { code } = templateFor(id, raw);
    if (line === undefined) return copyText(code);
    if (!COPY_TARGETS.get(id)?.structure || !['number', 'string'].includes(typeof line) || !/^[1-9]\d*$/.test(line)) return false;
    const row = code.split('\n')[Number(line) - 1];
    return componentAssignment(row) ? copyText(row) : false;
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

  function renderFeature(feature) {
    return `
      <article class="foundation-snippet" aria-labelledby="foundation-${feature.id}">
        <div class="foundation-snippet-head">
          <h3 id="foundation-${feature.id}">${esc(feature.title)}</h3>
          <button type="button" class="toss-chip-btn" data-copy-target="${feature.id}" aria-label="${esc(feature.title)} 코드 복사">복사</button>
        </div>
        <p class="foundation-snippet-note">${esc(feature.note)}</p>
        <div class="block-code-wrap foundation-snippet-code"><pre><code>${renderCodeHtml(feature.code, feature)}</code></pre></div>
        ${feature.steps ? `<ol class="foundation-snippet-note foundation-steps">${feature.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>` : ''}
        <a class="foundation-snippet-link wiki-link" href="#doc/${feature.doc}${feature.tab ? '/' + feature.tab : ''}" data-doc="${feature.doc}"${feature.tab ? ' data-doc-tab="' + feature.tab + '"' : ''} data-doc-term="${esc(feature.term)}">개념 보기 →</a>
      </article>
    `;
  }

  function renderAlvTabs(selected) {
    const rows = new Map();
    for (const feature of setupCards.values()) {
      if (!rows.has(feature.tabGroup)) rows.set(feature.tabGroup, []);
      rows.get(feature.tabGroup).push(feature);
    }
    const link = feature => `<a class="foundation-alv-tab" href="${cardHash(feature.id)}"${feature === selected ? ' aria-current="page"' : ''} title="${esc(feature.title)}">${esc(feature.tabLabel)}</a>`;
    return `<nav class="foundation-alv-tabs" aria-label="ALV 코드 선택">
      ${Array.from(rows, ([label, features]) => `
        <div class="foundation-alv-row">
          <span>${esc(label)}</span>
          <div>${features.map(link).join('')}</div>
        </div>`).join('')}
    </nav>`;
  }

  function render({ snippet }) {
    if (!host || !session) return;
    host.innerHTML = `
      <header class="foundation-header">
        <h1>파운데이션</h1>
        <p>${esc(modes.alv.intro)} <strong>노란색 <mark>&lt;FIELD&gt;</mark>는 꺾쇠까지 바꾸세요.</strong> 초록색 예시는 복사되지 않아요.</p>
        ${renderAlvTabs(snippet)}
        ${window.CodeWikiTelemetry?.isMenuEnabled?.('page:planner') === false ? '' :
          '<a class="foundation-snippet-link" href="#planner">코드플래너에서 추가 기능 찾기 →</a>'}
        <span id="foundationCopyStatus" class="foundation-copy-status" role="status" aria-live="polite"></span>
      </header>
      ${renderFeature(snippet)}
    `;
  }

  function revealSnippet(view) {
    const heading = host.querySelector('#foundation-' + view.snippet.id);
    if (!heading) return;
    // The Planner may still be closing in this hashchange. Don't steal focus
    // if the user has already opened a different card before the next frame.
    const reveal = () => {
      if (!visible() || views.get(window.location.hash) !== view || heading.isConnected === false) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.closest('article').scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(reveal);
    else reveal();
  }

  function route() {
    if (!host || !trigger) return;
    const destination = views.get(window.location.hash);
    const moved = destination?.planner && hasCurrentAccess() &&
      window.CodeWikiPlanner?.openFoundationAction?.(destination.planner);
    // If Planner is locked, keep the setup instructions available.
    const view = destination?.planner ? home : destination;
    const open = !moved && visible();
    const entering = open && host.hidden;
    host.hidden = !open;
    shell?.classList.toggle('foundation-hidden', open);
    trigger.classList.toggle('active', open);
    if (!open) return;

    window.CodeWikiApp?.clearDocumentSelection?.();
    window.CodeWikiApp?.setPageTitle?.('파운데이션');
    document.getElementById('quizModeBtn')?.classList.add('hidden');
    if (!entering && renderedView === view) return;
    const focused = host.contains?.(document.activeElement) ? document.activeElement : null;
    const focusAlv = focused?.closest?.('.foundation-alv-tabs');
    if (renderedView !== view) render(view);
    renderedView = view;
    if (focusAlv) {
      // Keep the selector in place when switching cards inside Foundation.
      host.querySelector('.foundation-alv-tab[aria-current="page"]')?.focus({ preventScroll: true });
    } else if (view !== home) revealSnippet(view);
    else window.scrollTo?.({ top: 0, behavior: 'instant' });
  }

  function setUser(user) {
    const next = resolveAccess(user);
    if (next && session?.id === next.id && session.preview === next.preview) {
      if (trigger) trigger.hidden = false;
      route();
      return;
    }
    session = next;
    renderedView = null;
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
      if (user && isPageHash(window.location.hash)) {
        try {
          history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
        } catch {}
      }
      return;
    }
    route();
  }

  function leave() {
    if (isPageHash(window.location.hash)) {
      try {
        history.replaceState(null, '', '#doc/' + (window.CodeWikiApp?.getCurrentDocId?.() || 'welcome-abap'));
      } catch {}
    }
    route();
  }

  host?.addEventListener('click', e => {
    if (!visible() || !hasCurrentAccess()) return;
    const copyBtn = e.target?.closest?.('[data-copy-target]');
    if (!copyBtn || copyBtn.disabled) return;
    const snippet = setupCards.get(copyBtn.dataset.copyTarget);
    if (!snippet || renderedView?.snippet !== snippet) return;
    const copyingSession = session;
    const copyingView = renderedView;
    copyBtn.disabled = true;
    void copyText(templateFor(snippet.id, snippet.code).code).then(ok => {
      if (session !== copyingSession || renderedView !== copyingView || !visible()) return;
      if (ok) {
        flashButton(copyBtn, '복사됨');
        announceStatus(`${snippet.title} 복사 완료`);
      } else {
        announceStatus('복사하지 못했습니다. 코드를 직접 선택해 복사해 주세요.');
      }
    }).catch(() => {
      if (session === copyingSession && renderedView === copyingView && visible()) {
        announceStatus('복사하지 못했습니다. 코드를 직접 선택해 복사해 주세요.');
      }
    }).finally(() => { copyBtn.disabled = false; });
  });

  trigger?.addEventListener('click', event => {
    if (!canOpen()) event.preventDefault();
  });

  window.CodeWikiFoundation = {
    OWNER_ID,
    setUser,
    isPageHash,
    snippetHash,
    openSnippet,
    hasCurrentAccess,
    detailSteps,
    plannerComponent,
    plannerFeature,
    plannerCode,
    copyPlannerCode,
    leave,
    isOwnerUser: isEligible
  };

  if (window.CodeWikiApp?.registerPage) window.CodeWikiApp.registerPage('foundation', route);
  else window.addEventListener('hashchange', route);

  setUser(window.CodeWikiAuth?.getCurrentUser?.() || null);
})();
