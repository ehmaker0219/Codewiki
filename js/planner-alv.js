/* The order here is the order students build the Report in SAP GUI.
 * PBO runs before PAI, but the last two OUTPUT modules are authored after
 * the buttons. Screen 0100 is tested before connecting the data source. */
(() => {
  'use strict';
  const parts = {};
  const steps = new Map();
  const groups = [];
  const reportKeys = new Set(['reportPackage', 'reportType', 'reportSave', 'reportName', 'reportCheck', 'reportRun']);
  const main = 'Main Program · ABAP Editor';
  const events = 'E01 Include';
  const top = 'TOP Include · DATA';
  const layout = 'Screen 0100 · Layout';
  const pbo = 'Flow Logic · PROCESS BEFORE OUTPUT';
  const pai = 'Flow Logic · PROCESS AFTER INPUT';
  const status = 'O01 Include · STATUS_0100 OUTPUT';
  const buttons = 'I01 Include · USER_COMMAND_0100 INPUT';
  const init = 'O01 Include · INIT_ALV OUTPUT';
  const form = 'F01 Include · FORM get_data';
  const structureDoc = { docId: 'abap-thinking-flow', tab: 'build-table', term: 'Global Structure를 선택했다면 SE11에서 만들기', label: 'SE11에서 Global Structure 만들기' };
  const layoutDoc = { docId: 'bc405-04', tab: 'l2', term: 'IS_LAYOUT', label: 'ALV Layout' };
  const variantDoc = { docId: 'bc405-04', tab: 'l1', term: 'Layout Variant', label: 'Layout Variant' };
  const colorDoc = { docId: 'bc405-04', tab: 'l3', term: 'CTAB_FNAME', label: '행과 Cell 색상' };
  const sortDoc = { docId: 'bc405-04', tab: 'l2', term: 'IT_SORT', label: '정렬 기준 만들기' };
  const toolbarDoc = { docId: 'bc405-04', tab: 'l3', term: 'IT_TOOLBAR_EXCLUDING', label: 'Toolbar 버튼 숨기기' };
  const stages = { includes: 0, events: 0, createIncludes: 0, screen100: 10, element: 10, flow: 12,
    pbo: 13, pai: 14, clearPbo: 13, initAlv: 13, testFrame: 15, start: 6 };
  const check = (key, title, where, instruction, syntax, snippet, reference) =>
    ({ key, title, where, instruction, syntax, snippet: snippet && 'planner-alv-' + snippet, reference });
  function section(part, number, rank, tone, title, caption, rows) {
    parts[part] = { number, rank, tone, title, caption, stage: stages[part] ?? Number(part) };
    const checks = {};
    rows.forEach(([number, info], order) => {
      steps.set(info.key, { ...info, number, part, order });
      // Preserve report-start's own storage keys and shared checkboxes.
      if (!reportKeys.has(info.key)) checks[info.key] = info.title;
    });
    if (Object.keys(checks).length) groups.push({ title, checks });
  }

  section('0', '0', 0, 'prep', 'Program 생성', 'Executable Program', [
    ['0.1', check('reportPackage', 'Program 생성 시작', 'Repository Browser · Package', '과제의 Package를 우클릭해 Create → Program을 선택하세요.')],
    ['0.2', check('reportType', '이름과 Type 지정', 'Create Program · Attributes', '지정된 이름과 Title을 입력하고 Type은 Executable Program으로 선택하세요.')],
    ['0.3', check('reportSave', 'Package와 Request 확인', 'Save', 'Package와 Change Request를 확인하고 저장하세요.')]
  ]);
  section('includes', '1', 0.1, 'prep', 'Include 5개 추가', 'Main Program', [
    ['1.1', check('dynproTop', 'TOP · O01 · I01 · F01 · E01 작성', main + ' · REPORT 바로 아래', 'Include 이름 5개를 쉼표로 구분하고 마지막 E01 뒤에 마침표를 찍으세요. 내 Program에 맞게 이름을 바꾼 뒤 저장하세요.', `INCLUDE : zbc405_process_top,
          zbc405_process_o01,
          zbc405_process_i01,
          zbc405_process_f01,
          zbc405_process_e01.`, 'includes')]
  ]);
  section('events', '2', 0.2, 'report', 'E01에 Event Block 작성', '', [
    ['2.1', check('makeE01', 'E01 더블클릭', main + ' · INCLUDE', '마지막 줄의 E01 이름을 더블클릭해 Include를 생성하세요. Main Program에 이미 작성한 Event Block이 있으면 E01로 옮기세요.')],
    ['2.2', check('reportName', '검색조건과 Event Block 4개 작성', events, 'SELECT-OPTIONS 아래에 Event Block 4개를 작성하세요. GS_DATA는 다음 단계에서 TOP에 만듭니다. F01에 FORM을 만들 때까지 PERFORM get_data. 줄만 주석 처리하세요.', `SELECT-OPTIONS :
  so_car FOR gs_data-carrid NO-EXTENSION NO INTERVALS DEFAULT 'AA',
  so_con FOR gs_data-connid NO-EXTENSION NO INTERVALS DEFAULT '0017',
  so_fdt FOR gs_data-fldate NO-EXTENSION NO INTERVALS DEFAULT '20260528'.

INITIALIZATION.

AT SELECTION-SCREEN OUTPUT.

AT SELECTION-SCREEN.

START-OF-SELECTION.`, 'events')],
    ['2.3', check('callScreen', 'CALL SCREEN 100 확인', events + ' · START-OF-SELECTION', 'START-OF-SELECTION 아래에 CALL SCREEN 100.이 한 번만 있는지 확인하세요. 저장하고 F3으로 Main Program에 돌아오세요.', 'CALL SCREEN 100.')]
  ]);
  section('createIncludes', '3', 0.3, 'prep', '나머지 Include 4개 더블클릭해 생성', 'Main Program', [
    ...[['makeTop', 'TOP', '전역 선언'], ['o01', 'O01', 'PBO'], ['i01', 'I01', 'PAI'], ['f01', 'F01', 'FORM']].map(([key, name, use], i) =>
      ['3.' + (i + 1), check(key, name + ' Include 생성', main + ' · INCLUDE', name + ' 이름을 더블클릭해 ' + use + '용 Include를 만들고 저장한 뒤 F3으로 돌아오세요.')])
  ]);
  section('2', '4', 2, 'top', 'TOP Include', '전역 변수 선언', [
    ['4.1', check('command', 'OK_CODE 선언', top, 'Screen에서 Function Code를 받을 변수를 선언하세요.', 'DATA ok_code LIKE sy-ucomm.', 'data')],
    ['4.2', check('gridRefs', 'Container와 Grid 선언', top, '두 객체를 다음 PBO에서도 사용하도록 전역으로 선언하세요.', `*화면 생성용
DATA:
  go_container TYPE REF TO cl_gui_custom_container, "container 변수
  go_alv_grid  TYPE REF TO cl_gui_alv_grid. "alv grid 변수`, 'data')],
    ['4.3', check('gridStructure', '출력할 Column에 맞는 Global Structure가 있나요?', 'SE11 · TOP에서 TS_DATA를 선언하기 전', '필드 이름과 타입이 맞는 Global Structure나 DB Table이 있으면 그대로 쓰세요. 이 예제는 SBOOK을 씁니다. 맞는 게 없으면 Data type → 이름 입력 → Create → Structure에서 새로 만들고, Components에 필요한 필드와 Data Element를 지정한 뒤 Activate하세요.', null, null, structureDoc)],
    ['4.4', check('gridRowType', 'TS_DATA에 신호등과 색상 필드 추가', 'TOP Include · TYPES', 'INCLUDE TYPE 뒤에 앞에서 고른 이름을 쓰세요. 새 Global Structure를 만들었다면 SBOOK 자리에 그 이름을 넣으세요. 그 아래에 신호등용 LIGHT, 행 색상용 COLOR, Cell별 색상 목록 ITAB_COL을 추가하세요.', `TYPES: BEGIN OF ts_data.
         INCLUDE TYPE sbook.
TYPES:   light    TYPE char1,
         color    TYPE char4,
         itab_col TYPE lvc_t_scol,
       END OF ts_data.`, 'data', layoutDoc)],
    ['4.5', check('gridTable', 'GT_DATA와 GS_DATA 선언', top + ' · END OF ts_data 다음', '예약 목록을 담을 GT_DATA의 행 타입을 TS_DATA로 지정하세요. GS_DATA는 예약 한 건을 처리할 Work Area입니다. 기존 GT_DATA와 GS_DATA 선언이 있으면 교체하세요.', 'DATA: gt_data TYPE TABLE OF ts_data,\n      gs_data LIKE LINE OF gt_data.', 'data')],
    ['4.6', check('gridOptions', 'ALV Design 변수 5개 선언', top + ' · TS_DATA 앞', '화면 생성용 DATA 아래에 디자인용 DATA를 따로 작성하세요. TOP을 복사했다면 선언이 한 번씩만 있는지 확인하세요.', `*디자인용
DATA:
  gs_variant TYPE disvariant, "layout 저장 가능용
  gs_layout  TYPE lvc_s_layo, "레이아웃 조절용
  gt_sort    TYPE lvc_t_sort, "정렬용
  gs_itcol   TYPE lvc_s_scol, "칼럼 디자인용
  gt_uifunc  TYPE ui_functions. "바 펑션 조절용`, 'data', sortDoc)],
    ['4.7', check('gridVariantDecl', 'Layout Variant 입력 여부 확인', 'TOP Include · GS_DATA 다음', 'Selection Screen에서 Layout 이름을 받을 때만 TOP과 INIT_ALV의 PA_VARI 주석을 함께 해제하세요.', '* PARAMETERS pa_vari TYPE disvariant-variant.', 'data', variantDoc)],
    ['4.8', check('activate', 'TOP Include Activate', top, '저장하고 Ctrl + F3으로 Activate하세요.')]
  ]);
  section('screen100', '5', 9.7, 'screen', 'Screen 0100 생성', 'Main Program → Screen', [
    ['5', check('create0100', 'Screen 0100 생성', events + ' · CALL SCREEN 100', 'E01에서 100을 더블클릭해 Normal Screen을 만들고 Short Description을 입력하세요.')],
    ['5', check('screen', 'Next Screen 확인', 'Screen 0100 · Attributes', '같은 Screen을 유지하도록 Next Screen이 0100인지 확인하세요.')]
  ]);
  section('element', '5.1', 9.8, 'screen', 'Element List', '', [
    ['5.1.1', check('ok', 'OK Field에 OK_CODE 연결', 'Screen 0100 · Element List', '맨 아래 OK 행의 Name에 OK_CODE를 입력하세요.')]
  ]);
  section('10', '5.2', 10, 'screen', 'Layout', 'Custom Control', [
    ['5.2.1', check('openLayout', 'Layout 열기', 'Screen 0100', 'Layout 버튼을 클릭하세요.')],
    ['5.2.2', check('pickControl', 'Custom Control 선택', layout, '왼쪽 도구 모음 아래에서 두 번째에 있는 Custom Control을 선택하세요.')],
    ['5.2.3', check('gridControl', '영역 배치', layout, 'ALV Grid가 표시될 영역을 드래그해 배치하세요.')],
    ['5.2.4', check('controlAttributes', '속성 창 열기', layout, '방금 배치한 영역을 더블클릭하세요.')],
    ['5.2.4.1', check('controlName', 'MY_CONTROL_AREA 입력', 'Custom Control · Name', 'Name에 MY_CONTROL_AREA를 대문자로 입력하세요. Container에서도 같은 이름을 씁니다.')],
    ['5.2.4.2', check('vertical', 'Vertical 체크', 'Custom Control · Attributes', '맨 아래 Attributes에서 Vertical을 체크하세요.')],
    ['5.2.4.3', check('horizontal', 'Horizontal 체크', 'Custom Control · Attributes', 'Horizontal도 체크하고 속성 창을 닫으세요.')],
    ['5.2.5', check('saveLayout', 'Layout 저장', layout, 'Ctrl + S로 저장하고 F3으로 Screen 0100에 돌아오세요.')]
  ]);
  section('flow', '5.3', 12, 'flow', 'Flow Logic', '', [
    ['5.3.1', check('modules', 'PBO와 PAI 주석 해제', 'Screen 0100 · Flow Logic', '두 MODULE 앞의 *를 지우고 저장하세요.', 'PROCESS BEFORE OUTPUT.\n  MODULE status_0100.\nPROCESS AFTER INPUT.\n  MODULE user_command_0100.', 'flow')]
  ]);
  section('pbo', '5.4', 13, 'pbo', 'STATUS_0100', 'PBO · O01 Include', [
    ['5.4.1', check('before', 'STATUS_0100 생성', pbo, 'STATUS_0100을 더블클릭해 O01 Include에 OUTPUT MODULE을 만드세요.')],
    ['5.4.1.1', check('statusLines', 'SET 문 주석 해제', status, 'SET PF-STATUS와 SET TITLEBAR 앞의 *를 지우세요.')],
    ['5.4.2.1', check('statusName', 'S100 지정', status, 'SET PF-STATUS의 따옴표 안을 S100으로 바꾸세요.', "SET PF-STATUS 'S100'.", 'status')],
    ['5.4.2.2', check('status', 'GUI Status 만들기', status, 'S100을 더블클릭해 GUI Status를 만들고 Function Keys를 펼치세요.')],
    ...['BACK', 'EXIT', 'CANCEL'].map((code, i) => ['5.4.2.2.' + (i + 1), check('key' + code, code + ' 등록', 'S100 · Function Keys',
      ['Back(F3)', 'Exit(Shift + F3)', 'Cancel(F12)'][i] + '의 Function Code에 ' + code + ' 코드를 입력하세요.')]),
    ['5.4.2.2.4', check('activateStatus', 'GUI Status Activate', 'S100', '저장하고 Activate한 뒤 F3으로 STATUS_0100에 돌아오세요.')],
    ['5.4.3.1', check('titleName', 'T100 지정', status, 'SET TITLEBAR의 따옴표 안을 T100으로 바꾸세요.', "SET TITLEBAR 'T100'.", 'status')],
    ['5.4.3.2', check('titlebar', 'GUI Title 만들기', status, 'T100을 더블클릭해 GUI Title을 만드세요.')],
    ['5.4.3.2.1', check('titleText', '제목 입력', 'T100 · Title', '화면에 표시할 제목을 입력하고 저장하세요.')],
    ['5.4.3.2.2', check('activateTitle', 'All Titles에서 Activate', 'GUI Title · All Titles', 'All Titles를 눌러 T100을 Activate한 뒤 Flow Logic으로 돌아오세요.')]
  ]);
  section('pai', '5.5', 14, 'pai', 'USER_COMMAND_0100', 'PAI · I01 Include', [
    ['5.5.1', check('after', 'USER_COMMAND_0100 생성', pai, 'USER_COMMAND_0100을 더블클릭해 I01 Include에 INPUT MODULE을 만드세요.')],
    ['5.5.1.1', check('backNormal', 'CASE OK_CODE로 버튼 구분', buttons, 'OK_CODE를 바로 확인하세요. BACK과 CANCEL은 이전 화면으로 돌아가고 EXIT는 Program을 종료합니다.', "CASE ok_code.\n  WHEN 'BACK' OR 'CANCEL'.\n    LEAVE TO SCREEN 0.\n  WHEN 'EXIT'.\n    LEAVE PROGRAM.\nENDCASE.", 'buttons')]
  ]);
  section('clearPbo', '5.6', 14.1, 'pbo', 'CLEAR_OK_CODE', 'PBO · O01 Include', [
    ['5.6.1', check('callClear', 'CLEAR_OK_CODE 추가', pbo, 'Flow Logic으로 돌아와 STATUS_0100 바로 아래에 작성하세요.', 'MODULE clear_ok_code.', 'flow')],
    ['5.6.2', check('makeClear', 'CLEAR_OK_CODE 생성', pbo, 'CLEAR_OK_CODE를 더블클릭해 O01 Include에 OUTPUT MODULE을 만드세요.')],
    ['5.6.2.1', check('cleanClear', '기본 주석 두 줄 삭제', 'O01 Include · CLEAR_OK_CODE', '이 MODULE 안에서 주석 처리된 SET 문 두 줄만 지우세요.')],
    ['5.6.2.2', check('pboClear', 'OK_CODE 초기화', 'O01 Include · CLEAR_OK_CODE', '화면을 표시하기 전에 OK_CODE를 비우고 Flow Logic으로 돌아오세요.', 'CLEAR ok_code.', 'clear')]
  ]);
  section('initAlv', '5.7', 14.2, 'pbo', 'INIT_ALV', 'Layout · Variant', [
    ['5.7.1', check('callInit', 'INIT_ALV 추가', pbo, 'CLEAR_OK_CODE 바로 아래에 작성하세요.', 'MODULE init_alv.', 'flow')],
    ['5.7.2', check('makeInit', 'INIT_ALV 생성', pbo, 'INIT_ALV를 더블클릭해 O01 Include에 OUTPUT MODULE을 만드세요.')],
    ['5.7.2.1', check('cleanInit', 'SET 문 중복 확인', init, 'SET PF-STATUS와 SET TITLEBAR는 STATUS_0100에서 실행합니다. INIT_ALV에서는 두 줄을 주석으로 두세요.')],
    ['5.7.2.2', check('gridGuard', '최초 실행 조건 작성', init, 'go_container가 비어 있을 때만 Container와 ALV Grid를 생성하세요.', 'IF go_container IS INITIAL.\nENDIF.', 'init')],
    ['5.7.2.3', check('gridCreate', 'Container와 Grid 생성', init + ' · IF 안', 'MY_CONTROL_AREA에 Container를 연결하고 그 안에 Grid를 만드세요.', "CREATE OBJECT go_container\n  EXPORTING container_name = 'MY_CONTROL_AREA'.\nCREATE OBJECT go_alv_grid\n  EXPORTING i_parent = go_container.", 'control')],
    ['5.7.3', check('gridVariant', 'Layout Variant에 Program 지정', init + ' · Grid 생성 직후', '현재 Program 이름을 GS_VARIANT-REPORT에 넣으세요. TOP에서 PA_VARI를 선언한 경우에만 두 번째 줄의 주석을 해제하세요.', 'gs_variant-report  = sy-cprog.\n* gs_variant-variant = pa_vari.', 'init', variantDoc)],
    ['5.7.4', check('gridLayout', 'SET_LAYOUT 호출', init + ' · 최초 표시 직전', 'IF 안에서 PERFORM을 작성하세요. SET_LAYOUT을 더블클릭해 F01 Include에 FORM을 만드세요.', 'PERFORM set_layout.', 'init', layoutDoc)],
    ['5.7.4.1', check('gridLayoutForm', 'Grid 제목·Column 너비와 표시 필드 연결', 'F01 Include · FORM set_layout', 'Grid 제목과 표시 방식을 지정하고 LIGHT, COLOR, ITAB_COL을 연결하세요. 저장 후 F3으로 INIT_ALV에 돌아오세요.', `FORM set_layout.
  gs_layout-grid_title = 'Booking Lists'.
  gs_layout-zebra = 'X'.
  gs_layout-cwidth_opt = 'X'.
  gs_layout-excp_fname = 'LIGHT'.
  gs_layout-excp_led = 'X'.
  gs_layout-info_fname = 'COLOR'.
  gs_layout-ctab_fname = 'ITAB_COL'.
ENDFORM.`, 'layout', colorDoc)],
    ['5.7.5', check('gridFirst', 'GT_DATA를 ALV Grid에 연결', init + ' · PERFORM set_layout 다음', "I_STRUCTURE_NAME에는 INCLUDE TYPE에 쓴 Global Structure 또는 DB Table 이름을 대문자로 넣으세요. IT_OUTTAB에는 GT_DATA를 연결하세요. I_SAVE = 'U'는 본인 전용입니다.", `* 정렬은 F01의 SET_SORT와 IT_SORT를 연결하세요.
* CLEAR gt_sort.
* PERFORM set_sort.
* Toolbar 기능을 숨기려면 F01의 SET_EXCLUDE_FUNTIONS와 IT_TOOLBAR_EXCLUDING을 연결하세요.
* CLEAR gt_uifunc.
* PERFORM set_exclude_funtions.

CALL METHOD go_alv_grid->set_table_for_first_display
  EXPORTING
    i_structure_name     = 'SBOOK'
    is_variant           = gs_variant
    i_save               = 'U'
    is_layout            = gs_layout
*   it_toolbar_excluding = gt_uifunc
  CHANGING
*   it_sort              = gt_sort
    it_outtab            = gt_data.`, 'init', toolbarDoc)],
    ['5.7.6', check('gridRefresh', 'ALV Grid 갱신', init + ' · 마지막 ENDIF 앞', '다음 PBO에서는 이미 생성된 Grid에 GT_DATA의 변경 내용을 표시하세요.', 'ELSEIF go_alv_grid IS BOUND.\n  go_alv_grid->refresh_table_display( ).', 'init')]
  ]);
  section('testFrame', '6', 14.6, 'run', '기본 틀 실행 확인', '데이터 조회 전', [
    ['6.1', check('reportCheck', 'Syntax Check와 Activate', main, 'Ctrl + F2로 검사한 뒤 Ctrl + F3으로 Program, Include, Screen과 GUI 객체를 함께 Activate하세요.')],
    ['6.2', check('reportRun', 'F8로 빈 ALV 확인', main, 'Selection Screen에서 항공사 AA, 연결 번호 0017, 날짜 2026년 5월 28일이 각각 한 칸에 표시되는지 확인하세요. F8을 눌러 Screen 0100의 제목과 빈 ALV Grid의 Column을 확인하세요.')],
    ['6.3', check('gridVariantCheck', 'Layout 저장 후 다시 불러오기', 'Screen 0100 · ALV Toolbar', 'Column 순서를 바꿔 본인 전용 Layout으로 저장하고 다시 선택해 보세요. PA_VARI를 사용하는 경우 Selection Screen에서 저장한 이름을 입력하고 F8로 확인하세요.', null, null, variantDoc)]
  ]);
  section('start', '7', 14.8, 'query', '데이터 조회', 'E01 → F01', [
    ['7', check('performData', 'PERFORM get_data 연결', events + ' · START-OF-SELECTION', 'CALL SCREEN 100 바로 앞에 PERFORM get_data.를 작성하세요. 앞에서 주석 처리했다면 주석만 해제하세요.', 'START-OF-SELECTION.\n  PERFORM get_data.\n  CALL SCREEN 100.', 'perform')],
    ['7.1', check('makeForm', 'FORM get_data 생성', events + ' · PERFORM get_data', 'get_data를 더블클릭해 F01 Include에 Subroutine을 만드세요.')],
    ['7.1.1', check('cleanForm', '기본 주석 두 줄 삭제', form, 'FORM과 ENDFORM 사이에 자동 생성된 주석 두 줄을 지우세요.')],
    ['7.1.2', check('formSql', 'SBOOK에서 GT_DATA 채우기', form, 'FROM에는 데이터를 읽을 DB Table이나 View를 쓰세요. E01의 세 조건으로 조회하고 LOOP에서 LIGHT, COLOR, ITAB_COL을 채운 뒤 MODIFY로 반영하세요. Activate 후 F8로 확인하세요.', 'SELECT *\n  FROM sbook\n  INTO CORRESPONDING FIELDS OF TABLE gt_data\n  WHERE carrid IN so_car\n    AND connid IN so_con\n    AND fldate IN so_fdt.', 'select', colorDoc)]
  ]);
  window.CodeWikiReportAlv = { parts, steps, groups };
})();
