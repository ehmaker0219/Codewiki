/* The order here is the order students build the Report in SAP GUI.
 * PBO runs before PAI, but the last two OUTPUT modules are authored after
 * the buttons. Screen 0100 is tested before connecting the data source. */
(() => {
  'use strict';
  const alv = window.CodeWikiAlvTemplate;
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
  const lightDoc = { docId: 'bc405-04', tab: 'l2', term: 'EXCP_FNAME', label: '신호등과 LIGHT' };
  const rowDoc = { docId: 'bc405-04', tab: 'l3', term: 'INFO_FNAME', label: '행 색상' };
  const refreshDoc = { docId: 'bc405-03', tab: 'l3', term: 'REFRESH_TABLE_DISPLAY', label: 'ALV Grid 갱신' };
  const fieldDoc = { docId: 'bc405-04', tab: 'l4', term: 'FIELDNAME', label: 'Field Catalog 직접 만들기' };
  const catalogDoc = { docId: 'bc405-04', tab: 'l4', term: 'IT_FIELDCATALOG', label: 'Field Catalog 연결' };
  const mergeDoc = { docId: 'bc405-04', tab: 'l4', term: 'LVC_FIELDCATALOG_MERGE', label: 'Global Structure로 Field Catalog 만들기' };
  const hotspotDoc = { docId: 'bc405-04', tab: 'l4', term: 'HOTSPOT_CLICK', label: 'NAME 클릭 처리하기' };
  const stages = { includes: 0, events: 0, createIncludes: 0, screen100: 10, element: 10, flow: 12,
    pbo: 13, pai: 14, clearPbo: 13, initAlv: 13, testFrame: 15, start: 6, appearance: 7, alvOptions: 13, catalog: 13, hotspot: 13 };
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
    ['1.1', check('dynproTop', 'TOP · O01 · I01 · F01 · E01 작성', main + ' · REPORT 바로 아래', 'Include 이름 5개를 쉼표로 구분하고 마지막 E01 뒤에 마침표를 찍으세요. 내 Program에 맞게 이름을 바꾼 뒤 저장하세요.', alv.includes, 'includes')]
  ]);
  section('events', '2', 0.2, 'report', 'E01에 Event Block 작성', '', [
    ['2.1', check('makeE01', 'E01 더블클릭', main + ' · INCLUDE', '마지막 줄의 E01 이름을 더블클릭해 Include를 생성하세요. Main Program에 이미 작성한 Event Block이 있으면 E01로 옮기세요.')],
    ['2.2', check('reportName', '검색조건과 Event Block 4개 작성', events, '과제의 필드 이름으로 <FIELD_1>부터 <FIELD_3>까지 괄호째 바꾸세요. DEFAULT 예시는 주석입니다. SELECT-OPTIONS 아래에 Event Block 4개를 작성하세요.', alv.events, 'events')],
    ['2.3', check('callScreen', 'CALL SCREEN 100 확인', events + ' · START-OF-SELECTION', 'CALL SCREEN 100.을 한 번만 작성하세요. PERFORM get_data.가 있으면 7단계까지 주석으로 두세요. 저장 후 F3으로 Main Program에 돌아오세요.', 'CALL SCREEN 100.')]
  ]);
  section('createIncludes', '3', 0.3, 'prep', '나머지 Include 4개 더블클릭해 생성', 'Main Program', [
    ...[['makeTop', 'TOP', '전역 선언'], ['o01', 'O01', 'PBO'], ['i01', 'I01', 'PAI'], ['f01', 'F01', 'FORM']].map(([key, name, use], i) =>
      ['3.' + (i + 1), check(key, name + ' Include 생성', main + ' · INCLUDE', name + ' 이름을 더블클릭해 ' + use + '용 Include를 만들고 저장한 뒤 F3으로 돌아오세요.')])
  ]);
  section('2', '4', 2, 'top', 'TOP Include', '전역 변수 선언', [
    ['4.1', check('command', 'OK_CODE 선언', top, 'Screen에서 Function Code를 받을 변수를 선언하세요.', 'DATA ok_code LIKE sy-ucomm.', 'data')],
    ['4.2', check('gridRefs', 'Container와 Grid 선언', top, '두 객체를 다음 PBO에서도 사용하도록 전역으로 선언하세요.', alv.refs, 'data')],
    ['4.3', check('gridOptions', 'ALV Design 변수 6개 선언', top + ' · 화면 생성용 DATA 다음', 'Variant, Layout, 정렬, Cell 색상, Toolbar와 Field Catalog에 쓸 변수를 한 번씩 선언하세요.', alv.options, 'data', layoutDoc)],
    ['4.4', check('gridStructure', '출력용 DDIC 타입 확인', 'TOP Include · TS_DATA 선언 전', '출력할 필드와 E01의 검색 필드를 가진 Global Structure나 DB Table을 고르세요. 이름을 더블클릭해 필드와 타입을 확인하세요.', null, null, structureDoc)],
    ['4.5', check('gridRowType', 'TS_DATA에 신호등과 색상 필드 추가', 'TOP Include · TYPES', 'INCLUDE TYPE의 <DDIC_TYPE>을 앞에서 고른 Global Structure나 DB Table 이름으로 바꾸세요. 아래에 LIGHT, COLOR, ITAB_COL을 추가하세요.', alv.rowType, 'data', lightDoc)],
    ['4.6', check('gridTable', 'GT_DATA와 GS_DATA 선언', top + ' · END OF ts_data 다음', '출력용 Internal Table과 한 행을 처리할 Work Area를 선언하세요. E01의 세 검색 필드가 GS_DATA에도 있는지 확인하세요.', alv.table, 'data')],
    ['4.7', check('gridVariantDecl', 'Layout Variant 입력 여부 확인', 'TOP Include · GS_DATA 다음', 'Selection Screen에서 Layout 이름을 받을 때만 TOP과 INIT_ALV의 PA_VARI 주석을 함께 해제하세요.', '* PARAMETERS pa_vari TYPE disvariant-variant.', 'data', variantDoc)],
    ['4.8', check('activate', 'TOP Include Activate', top, '저장하고 Ctrl + F3으로 Activate하세요.')]
  ]);
  section('screen100', '5', 9.7, 'screen', 'Screen 0100 생성', 'E01 → Screen', [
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
    ['5.7.3', check('gridVariant', 'Layout Variant에 Program 지정', init + ' · Grid 생성 직후', '현재 Program 이름을 GS_VARIANT-REPORT에 넣으세요. TOP에서 PA_VARI를 선언한 경우에만 두 번째 줄의 주석을 해제하세요.', alv.variant, 'init', variantDoc)],
    ['5.7.4', check('gridLayout', '최초 표시에 쓸 기능 고르기', init + ' · GS_VARIANT 다음', '처음에는 PERFORM 4줄을 주석으로 두세요. 제목이나 신호등을 쓰려면 PERFORM set_layout만 먼저 켜고 더블클릭해 F01에 FORM을 만드세요. IS_LAYOUT은 이미 연결돼 있어요.', alv.prepares, 'init', layoutDoc)],
    ['5.7.4.1', check('gridLayoutForm', 'Grid 제목과 Column 너비 지정', 'F01 Include · FORM set_layout', '제목을 바꾸고 ZEBRA와 CWIDTH_OPT를 켜세요. Layout 저장을 확인할 때까지 NO_TOOLBAR는 주석으로 두세요.', alv.layout, 'layout', layoutDoc)],
    ['5.7.4.2', check('gridDisplayFields', '신호등과 행·Cell 색상 연결', 'F01 Include · FORM set_layout 끝', 'TOP의 LIGHT, COLOR, ITAB_COL을 연결하세요. 값을 채우는 작업은 GET_DATA에서 합니다. 저장하고 F3으로 돌아오세요.', alv.displayFields, 'layout', colorDoc)],
    ['5.7.5', check('gridFirst', 'GT_DATA를 ALV Grid에 연결', init + ' · PERFORM 4줄 다음', "I_STRUCTURE_NAME에는 TOP의 INCLUDE TYPE에 쓴 이름을 대문자로 넣으세요. IT_OUTTAB에 GT_DATA를 연결하세요. I_SAVE = 'U'는 본인 전용입니다.", `CALL METHOD go_alv_grid->set_table_for_first_display
  EXPORTING
    i_structure_name     = '<DDIC_TYPE>'
    is_variant           = gs_variant
    i_save               = 'U'
    is_layout            = gs_layout
*   it_toolbar_excluding = gt_uifunc
  CHANGING
*   it_fieldcatalog      = gt_fcat
*   it_sort              = gt_sort
    it_outtab            = gt_data.`, 'init', variantDoc)],
    ['5.7.6', check('gridRefresh', 'ALV Grid 갱신', init + ' · 마지막 ENDIF 앞', '다음 PBO에서는 이미 생성된 Grid에 GT_DATA의 변경 내용을 표시하세요.', 'ELSEIF go_alv_grid IS BOUND.\n  go_alv_grid->refresh_table_display( ).', 'init', refreshDoc)]
  ]);
  section('testFrame', '6', 14.6, 'run', '기본 틀 실행 확인', '데이터 조회 전', [
    ['6.1', check('reportCheck', 'Syntax Check와 Activate', main, 'Ctrl + F2로 검사한 뒤 Ctrl + F3으로 Program, Include, Screen과 GUI 객체를 함께 Activate하세요.')],
    ['6.2', check('reportRun', 'F8로 빈 ALV 확인', main, 'Selection Screen의 검색조건이 한 칸씩 표시되는지 확인하세요. F8을 눌러 Screen 0100의 제목과 빈 ALV Grid의 Column을 확인하세요.')],
    ['6.3', check('gridVariantCheck', 'Layout 저장 후 다시 불러오기', 'Screen 0100 · ALV Toolbar', 'Column 순서를 바꿔 본인 전용 Layout으로 저장하고 다시 선택해 보세요. PA_VARI를 사용하는 경우 Selection Screen에서 저장한 이름을 입력하고 F8로 확인하세요.', null, null, variantDoc)]
  ]);
  section('start', '7', 14.8, 'query', '데이터 조회', 'E01 → F01', [
    ['7', check('performData', 'PERFORM get_data 연결', events + ' · START-OF-SELECTION', 'CALL SCREEN 100 바로 앞에 PERFORM get_data.를 작성하세요. 앞에서 주석 처리했다면 주석만 해제하세요.', 'START-OF-SELECTION.\n  PERFORM get_data.\n  CALL SCREEN 100.', 'perform')],
    ['7.1', check('makeForm', 'FORM get_data 생성', events + ' · PERFORM get_data', 'get_data를 더블클릭해 F01 Include에 Subroutine을 만드세요.')],
    ['7.1.1', check('cleanForm', '기본 주석 두 줄 삭제', form, 'FORM과 ENDFORM 사이에 자동 생성된 주석 두 줄을 지우세요.')],
    ['7.1.2', check('formSql', '조회 결과를 GT_DATA에 담기', form, 'FROM의 <DB_TABLE>에 과제에서 조회할 DB Table이나 View를 넣으세요. WHERE의 필드 3개는 E01과 맞추세요.', alv.select, 'select')]
  ]);
  section('appearance', '7.2', 14.9, 'query', '조회 결과에 색상 적용', 'F01 · GET_DATA', [
    ['7.2.1', check('gridLoop', 'LOOP로 한 행씩 읽기', form + ' · SELECT 다음', 'LOOP를 작성하고 다음 세 조건 중 과제에 필요한 것만 안에 넣으세요. 쓰지 않는 조건은 생략하고 체크하세요.', 'LOOP AT gt_data INTO gs_data.\nENDLOOP.', 'select', colorDoc)],
    ['7.2.2', check('gridLight', 'LIGHT 신호등 기준 지정', form + ' · LOOP 안', '숫자 필드와 기준값을 바꾸세요. LIGHT의 1은 빨강, 2는 노랑, 3은 초록입니다.', alv.light, 'select', lightDoc)],
    ['7.2.3', check('gridRowColor', 'COLOR로 행 전체 강조', form + ' · LOOP 안', "행을 강조할 필드와 조건값을 바꾸세요. 조건에 맞는 행에만 색상 코드 C701을 넣습니다.", alv.rowColor, 'select', rowDoc)],
    ['7.2.4', check('gridCellColor', 'ITAB_COL에 Cell 색상 추가', form + ' · LOOP 안', '조건을 과제에 맞게 바꾸세요. FNAME에는 색칠할 Column 이름을 대문자로 넣고 이 행의 ITAB_COL에 추가하세요.', alv.cellColor, 'select', colorDoc)],
    ['7.2.5', check('gridModify', 'MODIFY로 현재 행 반영', form + ' · ENDLOOP 바로 앞', '조건문을 모두 닫은 뒤 GS_DATA의 변경 내용을 GT_DATA에 반영하세요.', 'MODIFY gt_data FROM gs_data.', 'select', colorDoc)],
    ['7.2.6', check('gridCheckData', 'F8로 데이터와 색상 확인', events + ' → Screen 0100', 'Activate 후 F8로 실행하세요. 결과가 있는 검색조건을 넣고 조회된 행과 신호등, 행·Cell 색상을 확인하세요.')]
  ]);
  section('alvOptions', '8', 15, 'pbo', '정렬과 Toolbar 설정', '필요할 때만 적용', [
    ['8.1', check('gridSort', 'SET_SORT 적용 여부 확인', init + ' → F01 Include · FORM set_sort', '정렬이 필요하면 PERFORM set_sort와 IT_SORT의 주석을 해제하세요. SET_SORT를 더블클릭해 F01에 만들고 정렬할 두 필드를 대문자로 적으세요. 첫 필드는 오름차순, 두 번째는 내림차순입니다.', alv.sort, 'sort', sortDoc)],
    ['8.2', check('gridExclude', 'SET_EXCLUDE_FUNTIONS 적용 여부 확인', init + ' → F01 Include · FORM set_exclude_funtions', '버튼을 숨길 때만 PERFORM set_exclude_funtions와 IT_TOOLBAR_EXCLUDING을 켜세요. FORM 이름을 더블클릭해 F01에 만들고 필요한 APPEND만 켜세요. MC_FC_EXCL_ALL은 모든 버튼을 숨깁니다.', alv.exclude, 'exclude', toolbarDoc)],
    ['8.3', check('gridCheckOptions', '최초 표시와 갱신 확인', 'Main Program → Screen 0100', 'Activate 후 F8로 다시 실행해 정렬과 Toolbar를 확인하세요. 같은 Screen에서 Enter를 눌러 Grid가 한 번만 표시되는지 확인하세요.', null, null, refreshDoc)]
  ]);
  section('catalog', '9', 15.1, 'pbo', 'Field Catalog로 Column 설정', 'A와 B 중 하나만 적용', [
    ['9.1', check('gridCatalogPlan', 'DDIC 그대로 쓸지, Column을 바꿀지 결정', top + ' · GT_FCAT 확인', 'DDIC 그대로라면 I_STRUCTURE_NAME만 쓰고 9·10단계는 건너뛰세요. 일부만 보완하면 A, 전체 목록을 가져와 수정하면 B를 선택하세요. 쓰지 않는 예시는 확인만 하고 넘어가세요. GT_FCAT이 4.3에 있으면 다시 선언하지 마세요.', 'DATA gt_fcat TYPE lvc_t_fcat.', 'data', catalogDoc)],
    ['9.2', check('gridCatalogFields', 'A · SBOOK에 필요한 필드 추가', 'TOP Include · TS_DATA의 LIGHT 다음', 'INCLUDE TYPE sbook.을 기준으로 NAME, TELNO, CANC_ICON 중 없는 필드만 추가하세요. SBOOK에는 이미 CANCELLED가 있어요. LIGHT, COLOR, ITAB_COL도 한 번씩만 선언하세요.', alv.bookingFields, 'booking-fields', fieldDoc)],
    ['9.3', check('gridCatalogValues', 'A · 고객 정보와 취소 아이콘 채우기', form + ' · SBOOK 조회 후, 기존 LOOP 밖', 'CUSTOMID로 SCUSTOM의 ID를 찾아 NAME과 TELEPHONE을 옮기세요. 취소된 예약에만 CANC_ICON 값을 넣으세요. REF_TABLE은 DDIC 정보를 주고, ICON은 값의 표시 방식만 지정해요.', alv.bookingData, null, fieldDoc)],
    ['9.4', check('gridCatalogDirect', 'A · Field Catalog 직접 만들기', 'F01 Include · FORM set_fieldcatalog', '각 Column마다 LS_FCAT을 비우고 설정한 뒤 APPEND하세요. TELNO의 원래 이름은 TELEPHONE이에요. CANCELLED는 처음에 숨기고 LIGHT 제목은 Status로 바꿔요.', alv.bookingCatalog, 'fieldcatalog', fieldDoc)],
    ['9.5', check('gridCatalogMerge', 'B · Global Structure로 Field Catalog 만들기', 'F01 Include · FORM set_fieldcatalog', 'A와 별개로 GT_DATA가 BC400_S_FLIGHT 기준일 때의 예시예요. MERGE 후 CARRID처럼 이미 있는 행은 READ TABLE로 찾아 MODIFY하세요. GT_DATA에 추가한 새 Column만 APPEND하세요.', alv.merge, 'merge', mergeDoc)],
    ['9.6', check('gridCatalogBind', '선택한 Field Catalog를 Grid에 연결', init + ' · 최초 표시 직전과 CHANGING', 'PERFORM set_fieldcatalog와 IT_FIELDCATALOG = gt_fcat을 함께 켜세요. A는 I_STRUCTURE_NAME에 SBOOK을 유지하세요. B는 MERGE에서 이미 전체를 만들었으니 Grid 쪽 I_STRUCTURE_NAME은 주석 처리하세요.', null, 'init', catalogDoc)],
    ['9.7', check('gridCatalogCheck', '기본 Layout에서 결과 확인', 'Screen 0100 · F8', '저장된 Layout의 영향을 받지 않도록 기본 Layout으로 확인하세요. A는 NAME 7열, TELNO 8열, 취소 아이콘 15열과 CANCELLED 숨김을, B는 CARRID 제목이 Airline으로 바뀌었는지 확인하세요.', null, null, catalogDoc)]
  ]);
  section('hotspot', '10', 15.2, 'pbo', 'NAME 클릭 처리하기', 'A에서 클릭 동작이 필요할 때', [
    ['10.1', check('gridHotspotDeclare', 'HOTSPOT_CLICK을 받을 Method 선언', 'TOP Include · GT_DATA 선언 다음', 'NAME의 HOTSPOT이 X인지 확인하고 클릭을 받을 Local Class와 Static Method를 선언하세요.', alv.hotspotDefinition, 'hotspot', hotspotDoc)],
    ['10.2', check('gridHotspotRead', '클릭한 예약의 이름 읽기', 'F01 Include · FORM 바깥', 'NAME을 클릭했을 때만 ES_ROW_NO의 ROW_ID로 GT_DATA를 읽으세요. 합계 행과 조회 실패는 건너뛰세요.', alv.hotspotImplementation, 'hotspot', hotspotDoc)],
    ['10.3', check('gridHotspotBind', 'Grid에 한 번만 연결하고 클릭 확인', init + ' · Grid 생성 성공 직후', '최초 생성 분기에서 SET HANDLER의 주석을 해제하세요. 다시 실행해 정렬한 뒤 NAME을 클릭하고 상태 표시줄에 그 행의 이름이 뜨는지 확인하세요.', alv.hotspotRegistration, 'init', hotspotDoc)]
  ]);
  window.CodeWikiReportAlv = { parts, steps, groups };
})();
