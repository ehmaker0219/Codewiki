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
  const top = 'TOP Include · DATA';
  const layout = 'Screen 0100 · Layout';
  const pbo = 'Flow Logic · PROCESS BEFORE OUTPUT';
  const pai = 'Flow Logic · PROCESS AFTER INPUT';
  const status = 'O01 Include · STATUS_0100 OUTPUT';
  const buttons = 'I01 Include · USER_COMMAND_0100 INPUT';
  const init = 'O01 Include · INIT_ALV OUTPUT';
  const form = 'F01 Include · FORM get_data';
  const stages = { events: 0, includes: 0, createIncludes: 0, screen100: 10, element: 10, flow: 12,
    pbo: 13, pai: 14, clearPbo: 13, initAlv: 13, testFrame: 15, start: 6 };
  const check = (key, title, where, instruction, syntax, snippet) =>
    ({ key, title, where, instruction, syntax, snippet: snippet && 'planner-alv-' + snippet });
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
  section('events', '1', 0.1, 'report', 'Event Block 작성', 'Main Program', [
    ['1.1', check('reportName', 'Event Block 작성', main + ' · REPORT 아래', 'REPORT 문 아래에 Event Block 4개를 순서대로 작성하세요. 지금 쓰지 않는 Event Block도 본문만 비워 두세요.', 'INITIALIZATION.\n\nAT SELECTION-SCREEN OUTPUT.\n\nAT SELECTION-SCREEN.\n\nSTART-OF-SELECTION.')],
    ['1.2', check('callScreen', 'CALL SCREEN 100 작성', main + ' · START-OF-SELECTION', '지금은 Screen만 호출하세요. 데이터 조회는 틀을 확인한 뒤 추가합니다.', 'CALL SCREEN 100.')]
  ]);
  section('includes', '2', 0.2, 'prep', 'INCLUDE 4개 작성', 'INITIALIZATION 앞', [
    ['2.1', check('dynproTop', 'TOP · O01 · I01 · F01 작성', main + ' · INITIALIZATION 앞', '과제의 Include 이름으로 바꿔 네 줄을 작성하고 저장하세요.', 'INCLUDE <TOP 이름>.\nINCLUDE <O01 이름>.\nINCLUDE <I01 이름>.\nINCLUDE <F01 이름>.', 'includes')]
  ]);
  section('createIncludes', '3', 0.3, 'prep', 'Include 생성', 'Main Program', [
    ...[['makeTop', 'TOP', '전역 선언'], ['o01', 'O01', 'PBO'], ['i01', 'I01', 'PAI'], ['f01', 'F01', 'FORM']].map(([key, name, use], i) =>
      ['3.' + (i + 1), check(key, name + ' Include 생성', main + ' · INCLUDE', name + ' 이름을 더블클릭해 ' + use + '용 Include를 만들고 저장한 뒤 F3으로 돌아오세요.')])
  ]);
  section('2', '4', 2, 'top', 'TOP Include', '전역 변수 선언', [
    ['4.1', check('command', 'OK_CODE 선언', top, 'Screen에서 Function Code를 받을 변수를 선언하세요.', 'DATA ok_code TYPE sy-ucomm.', 'data')],
    ['4.1.1', check('saveOk', 'SAVE_OK 선언', top, 'PAI에서 Function Code를 보관할 변수를 선언하세요.', 'DATA save_ok TYPE sy-ucomm.')],
    ['4.1.2', check('gridTable', '출력용 Internal Table 선언', top, '과제에서 지정한 행 타입으로 GT_OUTPUT을 선언하세요.', 'DATA gt_output TYPE TABLE OF <행 타입>.')],
    ['4.1.3', check('gridRefs', 'Container와 Grid 선언', top, '두 객체를 다음 PBO에서도 사용하도록 전역으로 선언하세요.', 'DATA go_container TYPE REF TO cl_gui_custom_container.\nDATA go_alv_grid TYPE REF TO cl_gui_alv_grid.')],
    ['4.2', check('layoutVars', 'Layout용 변수 확인', top, 'Layout에서 Get from Program으로 불러올 필드가 있으면 같은 이름과 타입으로 선언하세요.')],
    ['4.3', check('activate', 'TOP Include Activate', top, '저장하고 Ctrl + F3으로 Activate하세요.')]
  ]);
  section('screen100', '5', 9.7, 'screen', 'Screen 0100 생성', 'Main Program → Screen', [
    ['5', check('create0100', 'Screen 0100 생성', main + ' · CALL SCREEN 100', '100을 더블클릭해 Normal Screen을 만들고 Short Description을 입력하세요.')],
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
    ['5.3.1', check('modules', 'PBO와 PAI 주석 해제', 'Screen 0100 · Flow Logic', '두 MODULE 앞의 *를 지우고 저장하세요.', 'PROCESS BEFORE OUTPUT.\n  MODULE status_0100.\nPROCESS AFTER INPUT.\n  MODULE user_command_0100.')]
  ]);
  section('pbo', '5.4', 13, 'pbo', 'STATUS_0100', 'PBO · O01 Include', [
    ['5.4.1', check('before', 'STATUS_0100 생성', pbo, 'STATUS_0100을 더블클릭해 O01 Include에 OUTPUT MODULE을 만드세요.')],
    ['5.4.1.1', check('statusLines', 'SET 문 주석 해제', status, 'SET PF-STATUS와 SET TITLEBAR 앞의 *를 지우세요.')],
    ['5.4.2.1', check('statusName', 'S100 지정', status, 'SET PF-STATUS의 따옴표 안을 S100으로 바꾸세요.', "SET PF-STATUS 'S100'.")],
    ['5.4.2.2', check('status', 'GUI Status 만들기', status, 'S100을 더블클릭해 GUI Status를 만들고 Function Keys를 펼치세요.')],
    ...['BACK', 'EXIT', 'CANCEL'].map((code, i) => ['5.4.2.2.' + (i + 1), check('key' + code, code + ' 등록', 'S100 · Function Keys',
      ['Back(F3)', 'Exit(Shift + F3)', 'Cancel(F12)'][i] + '의 Function Code에 ' + code + ' 코드를 입력하세요.')]),
    ['5.4.2.2.4', check('activateStatus', 'GUI Status Activate', 'S100', '저장하고 Activate한 뒤 F3으로 STATUS_0100에 돌아오세요.')],
    ['5.4.3.1', check('titleName', 'T100 지정', status, 'SET TITLEBAR의 따옴표 안을 T100으로 바꾸세요.', "SET TITLEBAR 'T100'.")],
    ['5.4.3.2', check('titlebar', 'GUI Title 만들기', status, 'T100을 더블클릭해 GUI Title을 만드세요.')],
    ['5.4.3.2.1', check('titleText', '제목 입력', 'T100 · Title', '화면에 표시할 제목을 입력하고 저장하세요.')],
    ['5.4.3.2.2', check('activateTitle', 'All Titles에서 Activate', 'GUI Title · All Titles', 'All Titles를 눌러 T100을 Activate한 뒤 Flow Logic으로 돌아오세요.')]
  ]);
  section('pai', '5.5', 14, 'pai', 'USER_COMMAND_0100', 'PAI · I01 Include', [
    ['5.5.1', check('after', 'USER_COMMAND_0100 생성', pai, 'USER_COMMAND_0100을 더블클릭해 I01 Include에 INPUT MODULE을 만드세요.')],
    ['5.5.1.1', check('keep', 'Function Code 보관', buttons, 'MODULE 안에서 OK_CODE를 SAVE_OK에 복사하세요.', 'save_ok = ok_code.', 'buttons')],
    ['5.5.1.2', check('clear', 'OK_CODE 비우기', buttons, '복사한 직후 OK_CODE를 비우세요.', 'CLEAR ok_code.')],
    ['5.5.1.3', check('backNormal', '버튼별 CASE 분기', buttons, 'SAVE_OK 값에 따라 BACK은 이전 화면으로, EXIT와 CANCEL은 Program 종료로 연결하세요.', "CASE save_ok.\n  WHEN 'BACK'.\n    LEAVE TO SCREEN 0.\n  WHEN 'EXIT' OR 'CANCEL'.\n    LEAVE PROGRAM.\nENDCASE.")]
  ]);
  section('clearPbo', '5.6', 14.1, 'pbo', 'CLEAR_OK_CODE', 'PBO · O01 Include', [
    ['5.6.1', check('callClear', 'CLEAR_OK_CODE 추가', pbo, 'Flow Logic으로 돌아와 STATUS_0100 바로 아래에 작성하세요.', 'MODULE clear_ok_code.')],
    ['5.6.2', check('makeClear', 'CLEAR_OK_CODE 생성', pbo, 'CLEAR_OK_CODE를 더블클릭해 O01 Include에 OUTPUT MODULE을 만드세요.')],
    ['5.6.2.1', check('cleanClear', '기본 주석 두 줄 삭제', 'O01 Include · CLEAR_OK_CODE', '이 MODULE 안에서 주석 처리된 SET 문 두 줄만 지우세요.')],
    ['5.6.2.2', check('pboClear', 'OK_CODE 초기화', 'O01 Include · CLEAR_OK_CODE', '화면을 표시하기 전에 OK_CODE를 비우고 Flow Logic으로 돌아오세요.', 'CLEAR ok_code.')]
  ]);
  section('initAlv', '5.7', 14.2, 'pbo', 'INIT_ALV', 'PBO · O01 Include', [
    ['5.7.1', check('callInit', 'INIT_ALV 추가', pbo, 'CLEAR_OK_CODE 바로 아래에 작성하세요.', 'MODULE init_alv.')],
    ['5.7.2', check('makeInit', 'INIT_ALV 생성', pbo, 'INIT_ALV를 더블클릭해 O01 Include에 OUTPUT MODULE을 만드세요.')],
    ['5.7.2.1', check('cleanInit', '기본 주석 두 줄 삭제', init, '이 MODULE 안에서 주석 처리된 SET 문 두 줄만 지우세요.')],
    ['5.7.2.2', check('gridGuard', '최초 실행 조건 작성', init, 'go_container가 비어 있을 때만 Container와 ALV Grid를 생성하세요.', 'IF go_container IS INITIAL.\nENDIF.', 'init')],
    ['5.7.2.3', check('gridCreate', 'Container와 Grid 생성', init + ' · IF 안', 'MY_CONTROL_AREA에 Container를 연결하고 그 안에 Grid를 만드세요.', "CREATE OBJECT go_container\n  EXPORTING container_name = 'MY_CONTROL_AREA'.\nCREATE OBJECT go_alv_grid\n  EXPORTING i_parent = go_container.")],
    ['5.7.2.4', check('gridFirst', 'ALV Grid 최초 표시', init + ' · IF 안', '과제의 DDIC Structure와 GT_OUTPUT을 연결하세요. 직접 만든 행 타입이면 Field Catalog를 사용하세요.', "go_alv_grid->set_table_for_first_display(\n  EXPORTING i_structure_name = '<DDIC Structure>'\n  CHANGING it_outtab = gt_output ).")],
    ['5.7.2.5', check('gridRefresh', 'ALV Grid 갱신', init + ' · ENDIF 앞', '다음 PBO에서는 같은 Grid를 갱신하도록 ELSE를 작성하세요.', 'ELSE.\n  go_alv_grid->refresh_table_display( ).')]
  ]);
  section('testFrame', '6', 14.6, 'run', '기본 틀 실행 확인', '데이터 조회 전', [
    ['6.1', check('reportCheck', 'Syntax Check와 Activate', main, 'Ctrl + F2로 검사한 뒤 Ctrl + F3으로 Program, Include, Screen과 GUI 객체를 함께 Activate하세요.')],
    ['6.2', check('reportRun', 'F8로 빈 ALV 확인', main, 'F8로 Screen 0100의 제목과 빈 ALV Grid가 보이는지 확인하고 Back으로 돌아오세요.')]
  ]);
  section('start', '7', 14.8, 'query', '데이터 조회', 'START-OF-SELECTION → F01', [
    ['7', check('performData', 'PERFORM get_data 추가', main + ' · START-OF-SELECTION', '기존 CALL SCREEN 100 바로 앞에 PERFORM을 추가하세요.', 'START-OF-SELECTION.\n  PERFORM get_data.\n  CALL SCREEN 100.')],
    ['7.1', check('makeForm', 'FORM get_data 생성', main + ' · PERFORM get_data', 'get_data를 더블클릭해 F01 Include에 Subroutine을 만드세요.')],
    ['7.1.1', check('cleanForm', '기본 주석 두 줄 삭제', form, 'FORM과 ENDFORM 사이에 자동 생성된 주석 두 줄을 지우세요.')],
    ['7.1.2', check('formSql', 'SQL로 GT_OUTPUT 채우기', form, '과제에서 요구한 필드와 조건으로 GT_OUTPUT을 채우세요. Activate 후 F8로 결과를 확인하세요.', 'SELECT <필드 목록>\n  FROM <Table>\n  INTO CORRESPONDING FIELDS OF TABLE gt_output\n  WHERE <조회 조건>.', 'select')]
  ]);
  window.CodeWikiReportAlv = { parts, steps, groups };
})();
