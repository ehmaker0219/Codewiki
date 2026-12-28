/* The order here is the order students build the Report in SAP GUI.
 * Stop at the first empty Grid. Styling belongs to the separate Foundation cards. */
(() => {
  'use strict';
  const alv = window.CodeWikiAlvTemplate;
  const parts = {};
  const steps = new Map();
  const groups = [];
  const reportKeys = new Set(['reportPackage', 'reportType', 'reportSave', 'reportName', 'reportCheck', 'reportRun']);
  const main = 'Main Program · ABAP Editor';
  const [setStatus, setTitle] = alv.screen.status.trim().split(/\n\s*/);
  const top = 'TOP Include · DATA';
  const layout = 'Screen 0100 · Layout';
  const pbo = 'Flow Logic · PROCESS BEFORE OUTPUT';
  const pai = 'Flow Logic · PROCESS AFTER INPUT';
  const status = 'O01 Include · STATUS_0100 OUTPUT';
  const buttons = 'I01 Include · USER_COMMAND_0100 INPUT';
  const init = 'O01 Include · INIT_ALV OUTPUT';
  const structureDoc = { docId: 'abap-thinking-flow', tab: 'build-table', term: 'Global Structure를 선택했다면 SE11에서 만들기', label: 'SE11에서 Global Structure 만들기' };
  const gridDoc = { docId: 'bc405-03', tab: 'l3', term: 'SET_TABLE_FOR_FIRST_DISPLAY', label: 'ALV Grid 최초 표시' };
  const stages = { includes: 0, events: 0, createIncludes: 0, screen100: 10, element: 10, flow: 12,
    pbo: 13, pai: 14, clearPbo: 13, initAlv: 13, testFrame: 15 };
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
  section('includes', '1', 0.1, 'prep', '기본 Include 4개 추가', 'Main Program', [
    ['1.1', check('dynproTop', 'TOP · O01 · I01 · F01 작성', main + ' · REPORT 바로 아래', '<PROGRAM_NAME>을 내 Program 이름으로 바꾸세요. Selection Screen용 S01과 Class용 C01은 주석 상태예요. 이번 실습에서는 S01 앞의 *만 지우고 저장하세요.', alv.includes, 'includes')]
  ]);
  section('createIncludes', '2', 0.2, 'prep', 'Include를 더블클릭해 생성', 'Main Program', [
    ...[['makeTop', 'TOP', '전역 선언'], ['makeS01', 'S01', 'Selection Screen'], ['o01', 'O01', 'PBO'], ['i01', 'I01', 'PAI'], ['f01', 'F01', 'FORM']].map(([key, name, use], i) =>
      ['2.' + (i + 1), check(key, name + ' Include 생성', main + ' · INCLUDE', name + ' 이름을 더블클릭해 ' + use + '용 Include를 만들고 저장한 뒤 F3으로 돌아오세요.')])
  ]);
  section('2', '3', 2, 'top', 'TOP Include', '전역 변수 선언', [
    ['3.1', check('command', 'OK_CODE 선언', top, 'Screen에서 Function Code를 받을 변수를 선언하세요.', alv.screen.command, 'data')],
    ['3.2', check('gridRefs', 'Container와 Grid 선언', top, '두 객체를 다음 PBO에서도 사용하도록 전역으로 선언하세요.', alv.refs, 'data')],
    ['3.3', check('gridStructure', '출력용 DDIC 타입 확인', 'TOP Include · TS_DATA 선언 전', 'Global Structure나 DB Table 이름을 더블클릭해 출력할 필드와 검색 필드가 있는지 확인하세요. 적절한 타입이 없으면 SE11에서 Global Structure를 만들고 Activate하세요.', null, null, structureDoc)],
    ['3.4', check('gridRowType', 'TS_DATA에 출력 행 타입 지정', 'TOP Include · TYPES', '<DDIC_TYPE>을 앞에서 확인한 Global Structure나 DB Table 이름으로 바꾸세요.', alv.rowType, 'data', structureDoc)],
    ['3.5', check('gridTable', 'GT_DATA와 GS_DATA 선언', top + ' · TS_DATA 다음', '출력용 Internal Table과 한 행을 처리할 Work Area를 선언하세요. S01에서 검색조건으로 쓸 세 필드가 GS_DATA에 있는지 확인하세요.', alv.table, 'data')],
    ['3.6', check('activate', 'TOP Include Activate', top, '저장하고 Ctrl + F3으로 Activate하세요.')]
  ]);
  section('events', '4', 3, 'report', '검색조건과 Event Block 작성', 'S01 · Main Program', [
    ['4.1', check('selectionS01', 'S01에 SELECT-OPTIONS 작성', 'S01 Include · Selection Screen', 'TOP에서 선언한 GS_DATA의 필드 이름을 FOR 뒤에 넣으세요. Main Program에 이미 작성한 SELECT-OPTIONS가 있다면 S01로 옮기세요.', alv.selection, 's01')],
    ['4.2', check('reportName', 'Main Program에 Event Block 작성', 'Main Program · Include 아래', 'START-OF-SELECTION이 이미 있으면 그 아래에 실행할 코드만 넣으세요. 빈 Grid부터 확인하려면 PERFORM get_data. 줄을 주석 처리하세요.', alv.events, 'events')],
    ['4.3', check('callScreen', 'CALL SCREEN 100 확인', main + ' · START-OF-SELECTION', 'CALL SCREEN 100.이 한 번만 있는지 확인하고 저장하세요.', alv.reportStart.split('\n').at(-1).trim())]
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
    ['5.3.1', check('modules', 'PBO와 PAI 주석 해제', 'Screen 0100 · Flow Logic', '두 MODULE 앞의 *를 지우고 저장하세요.', 'PROCESS BEFORE OUTPUT.\n  MODULE status_0100.\nPROCESS AFTER INPUT.\n  MODULE user_command_0100.', 'flow')]
  ]);
  section('pbo', '5.4', 13, 'pbo', 'STATUS_0100', 'PBO · O01 Include', [
    ['5.4.1', check('before', 'STATUS_0100 생성', pbo, 'STATUS_0100을 더블클릭해 O01 Include에 OUTPUT MODULE을 만드세요.')],
    ['5.4.1.1', check('statusLines', 'SET 문 주석 해제', status, 'SET PF-STATUS와 SET TITLEBAR 앞의 *를 지우세요.')],
    ['5.4.2.1', check('statusName', 'S100 지정', status, 'SET PF-STATUS의 따옴표 안을 S100으로 바꾸세요.', setStatus, 'status')],
    ['5.4.2.2', check('status', 'GUI Status 만들기', status, 'S100을 더블클릭해 GUI Status를 만들고 Function Keys를 펼치세요.')],
    ...['BACK', 'EXIT', 'CANCEL'].map((code, i) => ['5.4.2.2.' + (i + 1), check('key' + code, code + ' 등록', 'S100 · Function Keys',
      ['Back(F3)', 'Exit(Shift + F3)', 'Cancel(F12)'][i] + '의 Function Code에 ' + code + ' 코드를 입력하세요.')]),
    ['5.4.2.2.4', check('activateStatus', 'GUI Status Activate', 'S100', '저장하고 Activate한 뒤 F3으로 STATUS_0100에 돌아오세요.')],
    ['5.4.3.1', check('titleName', 'T100 지정', status, 'SET TITLEBAR의 따옴표 안을 T100으로 바꾸세요.', setTitle, 'status')],
    ['5.4.3.2', check('titlebar', 'GUI Title 만들기', status, 'T100을 더블클릭해 GUI Title을 만드세요.')],
    ['5.4.3.2.1', check('titleText', '제목 입력', 'T100 · Title', '화면에 표시할 제목을 입력하고 저장하세요.')],
    ['5.4.3.2.2', check('activateTitle', 'All Titles에서 Activate', 'GUI Title · All Titles', 'All Titles를 눌러 T100을 Activate한 뒤 Flow Logic으로 돌아오세요.')]
  ]);
  section('pai', '5.5', 14, 'pai', 'USER_COMMAND_0100', 'PAI · I01 Include', [
    ['5.5.1', check('after', 'USER_COMMAND_0100 생성', pai, 'USER_COMMAND_0100을 더블클릭해 I01 Include에 INPUT MODULE을 만드세요.')],
    ['5.5.1.1', check('backNormal', 'CASE OK_CODE로 버튼 구분', buttons, 'OK_CODE를 바로 확인하세요. BACK과 CANCEL은 이전 화면으로 돌아가고 EXIT는 Program을 종료합니다.', alv.screen.buttons, 'buttons')]
  ]);
  section('clearPbo', '5.6', 14.1, 'pbo', 'CLEAR_OK_CODE', 'PBO · O01 Include', [
    ['5.6.1', check('callClear', 'CLEAR_OK_CODE 추가', pbo, 'Flow Logic으로 돌아와 STATUS_0100 바로 아래에 작성하세요.', 'MODULE clear_ok_code.', 'flow')],
    ['5.6.2', check('makeClear', 'CLEAR_OK_CODE 생성', pbo, 'CLEAR_OK_CODE를 더블클릭해 O01 Include에 OUTPUT MODULE을 만드세요.')],
    ['5.6.2.1', check('cleanClear', '기본 주석 두 줄 삭제', 'O01 Include · CLEAR_OK_CODE', '이 MODULE 안에서 주석 처리된 SET 문 두 줄만 지우세요.')],
    ['5.6.2.2', check('pboClear', 'OK_CODE 초기화', 'O01 Include · CLEAR_OK_CODE', '화면을 표시하기 전에 OK_CODE를 비우고 Flow Logic으로 돌아오세요.', alv.screen.clear.trim(), 'clear')]
  ]);
  section('initAlv', '5.7', 14.2, 'pbo', 'INIT_ALV', 'Container와 Grid 생성', [
    ['5.7.1', check('callInit', 'INIT_ALV 추가', pbo, 'CLEAR_OK_CODE 바로 아래에 작성하세요.', 'MODULE init_alv.', 'flow')],
    ['5.7.2', check('makeInit', 'INIT_ALV 생성', pbo, 'INIT_ALV를 더블클릭해 O01 Include에 OUTPUT MODULE을 만드세요.')],
    ['5.7.2.1', check('cleanInit', 'SET 문 중복 확인', init, 'SET PF-STATUS와 SET TITLEBAR는 STATUS_0100에서 실행합니다. INIT_ALV에서는 두 줄을 주석으로 두세요.')],
    ['5.7.2.2', check('gridGuard', '최초 실행 조건 작성', init, 'go_container가 비어 있을 때만 Container와 ALV Grid를 생성하세요.', 'IF go_container IS INITIAL.\nENDIF.', 'init')],
    ['5.7.2.3', check('gridCreate', 'Container와 Grid 생성', init + ' · IF 안', '<CONTROL_NAME>에 Layout에서 지정한 MY_CONTROL_AREA를 넣으세요. 생성한 Container 안에 Grid를 만드세요.', "CREATE OBJECT go_container\n  EXPORTING container_name = '<CONTROL_NAME>'.\nCREATE OBJECT go_alv_grid\n  EXPORTING i_parent = go_container.", 'control')],
    ['5.7.3', check('gridFirst', 'GT_DATA를 ALV Grid에 연결', init + ' · Grid 생성 직후, ENDIF 앞', 'I_STRUCTURE_NAME에는 TOP에서 TS_DATA에 지정한 DDIC 이름을 대문자로 넣으세요. IT_OUTTAB에 GT_DATA를 연결하세요.', `CALL METHOD go_alv_grid->set_table_for_first_display
  EXPORTING
    i_structure_name = '<DDIC_TYPE>'
  CHANGING
    it_outtab        = gt_data.`, 'init', gridDoc)]
  ]);
  section('testFrame', '6', 14.6, 'run', '기본 틀 실행 확인', '데이터 조회 전', [
    ['6.1', check('reportCheck', 'Syntax Check와 Activate', main, 'Ctrl + F2로 검사한 뒤 Ctrl + F3으로 Program, Include, Screen과 GUI 객체를 함께 Activate하세요.')],
    ['6.2', check('reportRun', 'F8로 빈 ALV 확인', main, 'Selection Screen에 검색조건이 보이면 F8을 눌러 Screen 0100의 제목과 빈 ALV Grid의 Column을 확인하세요.')]
  ]);
  window.CodeWikiReportAlv = { parts, steps, groups };
})();
