/* Compact Report Program map. Leaf choices link to existing teaching sections. */
(function () {
  const link = (tab, term, label) => ({docId: 'abap-thinking-flow', tab, term, label});

  window.CodeWikiReportMapData = {
    title: 'Report Program',
    subtitle: 'ABAP Report Program을 어떤 순서로 생각하며 작성해야 하는지 따라가고, 자세한 설명은 연결된 하위 탭에서 확인하세요.',
    stages: [
      {
        id: 'inputs', step: '01', title: '사용자에게 어떤 검색조건을 입력받아야 할까요?',
        prompt: '검색조건을 입력받아야 해요',
        keywords: ['입력', '검색조건', '검색', '조건', 'Selection Screen', '필터'],
        link: link('selection-conditions', '검색조건 · Decision Tree', '검색조건'),
        branches: [
          {id: 'parameter', label: '값 하나만 입력받을 때는 PARAMETERS를 써야 해요',
            keywords: ['PARAMETERS', '파라미터', '값 하나', '단일 값', 'LIKE', '이름 검색', '=', 'OBLIGATORY', 'F4', 'VALUE-REQUEST'],
            link: link('selection-conditions', '입력 코드와 DB 코드 비교', 'PARAMETERS 검색조건')},
          {id: 'select-options', label: '범위·여러 조건은 SELECT-OPTIONS로 받고 입력칸 수를 정해야 해요',
            keywords: ['SELECT-OPTIONS', '범위', '기간', '날짜', '여러 값', 'IN', 'NO-EXTENSION', 'NO INTERVALS', 'LOW', 'HIGH', '포함', '제외'],
            link: link('selection-conditions', '입력한 조건 목록으로 DB 조회', 'SELECT-OPTIONS 검색조건')},
          {id: 'radio', label: '정해진 선택지 중 하나를 고르게 할 때는 Radio Button을 써야 해요',
            keywords: ['Radio Button', 'RADIOBUTTON GROUP', '라디오', '선택지', '옵션', 'CASE', 'RANGE', '성별'],
            link: link('selection-conditions', 'Radio Button을 DB 코드 조건으로 변환', 'Radio Button 검색조건')}
        ]
      },
      {
        id: 'output', step: '02', title: '출력 화면 한 줄에 어떤 값을 담아야 할까요?',
        prompt: '출력 한 줄에 담을 값을 정해야 해요',
        keywords: ['출력', '칼럼', '컬럼', '한 줄', '행', '설계', 'GT_OUTPUT'],
        link: link('data-calculation', '계산용 Internal Table의 칼럼 고르기', '출력과 계산 재료 설계'),
        branches: [
          {id: 'row', label: '한 줄이 고객 한 명인지 예약 한 건인지 기준부터 정해야 해요',
            keywords: ['기준', '한 행', '고객', '예약', '단위', '행 기준'],
            link: link('data-calculation', '한 행의 의미에 따라 필요한 칼럼이 달라집니다', '출력 한 줄의 기준')},
          {id: 'source-or-result', label: 'DB에서 바로 가져올 값인지 계산해서 만들 값인지 나눠야 해요',
            keywords: ['DB 칼럼', '원본', '계산값', '출처', '직접 조회'],
            link: link('decision-tree', '데이터 삽입 · Decision Tree', '값의 출처 판단')},
          {id: 'ingredients', label: '계산에 필요한 원본 칼럼만 추려 GT_DATA에 담아야 해요',
            keywords: ['GT_DATA', '계산용', '재료', '원본 칼럼', '임시 테이블'],
            link: link('data-calculation', '계산용 Internal Table의 칼럼 고르기', '계산용 칼럼 고르기')}
        ]
      },
      {
        id: 'types', step: '03', title: '설계한 데이터 모양을 어떤 타입으로 선언해야 할까요?',
        prompt: 'Structure·Internal Table을 선언해야 해요',
        keywords: ['선언', '타입', 'TYPE', 'TYPES', 'DATA', 'Structure', 'Internal Table', 'Work Area'],
        link: link('build-table', 'Internal Table 만들기', 'Internal Table 만들기'),
        branches: [
          {id: 'structure', label: '기존 타입을 쓸지 Local·Global Structure를 만들지 정해야 해요',
            keywords: ['Structure', 'Local Structure', 'Global Structure', 'SE11', 'BEGIN OF', 'ts_'],
            link: link('build-table', 'Local Structure 또는 Global Structure 준비', 'Structure 선택')},
          {id: 'field-type', label: '각 필드가 어떤 Data Element와 Domain을 참조하는지 맞춰야 해요',
            keywords: ['Data Element', 'Domain', '필드 타입', '길이', '자료형'],
            link: link('overview', 'Internal Table 구조', '필드와 타입의 연결')},
          {id: 'declaration', label: '한 줄 모양을 정한 뒤 Internal Table과 Work Area를 선언해야 해요',
            keywords: ['Internal Table', 'Work Area', 'gt_', 'gs_', 'TYPE TABLE OF', 'LIKE LINE OF'],
            link: link('build-table', 'Internal Table과 Work Area 선언', 'Table과 Work Area 선언')}
        ]
      },
      {
        id: 'events', step: '04', title: '각 처리를 어느 Event 시점에 넣어야 할까요?',
        prompt: '초기값·검증·조회를 Event에 배치해야 해요',
        keywords: ['Event', '이벤트', '순서', '시점', '실행 순서', 'Report'],
        link: link('flow', 'Report 구조별 사고 프로세스', 'Report Program Event'),
        branches: [
          {id: 'defaults', label: '화면이 열리기 전에 넣을 기본값은 INITIALIZATION에 적어야 해요',
            keywords: ['INITIALIZATION', '초기값', '기본값', '오늘 날짜', '화면 열리기 전'],
            link: link('flow', 'Selection Screen 표시 전 초기값 세팅', '기본 입력값 준비')},
          {id: 'validation', label: '입력 검사와 버튼 처리는 AT SELECTION-SCREEN에 적어야 해요',
            keywords: ['AT SELECTION-SCREEN', '검사', '검증', '오류', '에러', 'MESSAGE', '권한', '비었는지', 'PUSHBUTTON', 'SSCRFIELDS-UCOMM', 'AT SELECTION-SCREEN OUTPUT', 'MODIF ID'],
            link: link('flow', '입력값 검증 · 권한 체크', '입력값 검사')},
          {id: 'execution', label: '실행 버튼을 누른 뒤 조회와 계산은 START-OF-SELECTION에 적어야 해요',
            keywords: ['START-OF-SELECTION', '실행', 'F8', '메인 로직', '조회 시작', 'SUBMIT', 'ABAP Memory', 'CALL TRANSACTION', 'BDC', 'SHDB', 'INSERT', 'ACCEPTING DUPLICATE KEYS', 'DB UPDATE', 'DB MODIFY', 'DB DELETE'],
            link: link('flow', '메인 처리 로직', '실행 시 조회와 계산')}
        ]
      },
      {
        id: 'select', step: '05', title: 'DB에서 필요한 원본 데이터를 어떻게 가져와야 할까요?',
        prompt: 'DB Table에서 원본을 가져와야 해요',
        keywords: ['DB', '조회', 'SELECT', 'SQL', '원본', '데이터 가져오기'],
        link: link('decision-tree', '데이터 삽입 · Decision Tree', 'DB 원본 조회'),
        branches: [
          {id: 'one-table', label: '원본이 DB Table 하나에 모여 있으면 SELECT로 바로 가져와야 해요',
            keywords: ['SELECT', '한 테이블', '단일 테이블', 'INTO TABLE', 'FROM'],
            link: link('decision-tree', '한 DB Table에서 가져오기', '한 Table의 원본 조회')},
          {id: 'join', label: 'DB Table을 JOIN할지, 이미 읽은 Key로 다시 조회할지 정해요',
            keywords: ['JOIN', 'INNER JOIN', 'LEFT OUTER JOIN', '여러 테이블', '연결', 'Key', 'ON',
              'FOR ALL ENTRIES', 'GT_SPFLI', 'DELETE ADJACENT DUPLICATES'],
            link: link('decision-tree', '여러 DB Table을 연결해 가져오기', 'Table 연결과 Key')},
          {id: 'where', label: '사용자가 입력한 검색조건은 WHERE 절에서 미리 걸러야 해요',
            keywords: ['WHERE', '조건 걸러내기', '필터링', 'IN', '='],
            link: link('selection-conditions', '검색조건을 어디에서 적용할까?', 'WHERE 적용 위치')}
        ]
      },
      {
        id: 'calculate', step: '06', title: '가져온 원본 데이터로 새 값은 어떻게 계산해야 할까요?',
        prompt: '합계·비율·등급을 계산해야 해요',
        keywords: ['계산', '가공', '연산', '집계', '합계', '개수', '비율', '평균'],
        link: link('data-calculation', '데이터 계산 · Decision Tree', '데이터 계산'),
        branches: [
          {id: 'aggregate', label: '여러 행을 묶어 합치거나 세려면 SQL 집계나 COLLECT를 써야 해요',
            keywords: ['GROUP BY', 'COUNT', 'SUM', 'COLLECT', '합계', '건수', '집계', '묶기'],
            link: link('data-calculation', '데이터 계산 방법 고르기 · 1순위부터 확인', '계산 방법 선택')},
          {id: 'row-calculation', label: '행마다 비율이나 문구를 구하려면 LOOP로 계산하고 MODIFY해야 해요',
            keywords: ['LOOP', 'MODIFY', '행마다', '비율', '퍼센트', '점유율', '문구'],
            link: link('data-calculation', '전체 좌석 중 예약된 좌석이 몇 %인지 계산해요.', '행별 계산과 Table 반영')},
          {id: 'function', label: '이미 만들어 둔 기능이 필요하면 Function Module을 호출해야 해요',
            keywords: ['Function Module', 'CALL FUNCTION', 'SE37', 'Pattern', '함수'],
            link: link('data-calculation', 'Function Module 계산 · 타입 확인과 변수 선언', 'Pattern·타입·호출 확인')}
        ]
      },
      {
        id: 'result', step: '07', title: '계산한 값을 출력용 Table에 어떻게 마무리해야 할까요?',
        prompt: '계산 결과를 GT_OUTPUT에 반영해야 해요',
        keywords: ['결과', '반영', '완성', 'GT_OUTPUT', 'GS_OUTPUT', '등급', '마무리'],
        link: link('data-calculation', 'GS_DATA 사용 방식 · 읽기와 수정 반영', '출력 결과 반영'),
        branches: [
          {id: 'persist', label: '계산 결과를 Work Area에 담은 뒤 GT_OUTPUT에 반영해야 해요',
            keywords: ['GT_OUTPUT', 'GS_OUTPUT', 'Work Area', 'APPEND', 'MODIFY', 'READ TABLE', '대입'],
            link: link('data-calculation', 'GS_OUTPUT에 대입', 'Work Area 결과 반영')},
          {id: 'final-grade', label: '예약 건수 합계가 끝난 뒤에 최종 등급을 판단해 넣어야 해요',
            keywords: ['등급', 'P', 'G', 'S', '라벨링', 'IF', 'ELSEIF', '합산 후'],
            link: link('data-calculation', 'gt_output 각 행의 BOOKCNT를 보고 같은 행의 GRADE에 P · G · S를 넣어요.', '합산 후 최종 등급')},
          {id: 'result-filter', label: '계산이 끝난 합계나 등급으로 거를 조건은 계산 뒤에 적용해야 해요',
            keywords: ['계산 후 필터', 'DELETE', '조건 거르기', '합계 조건', '등급 조건'],
            link: link('selection-conditions', '검색조건을 어디에서 적용할까?', '계산 결과 필터')}
        ]
      },
      {
        id: 'alv', step: '08', title: '완성된 출력 결과를 ALV 화면으로 어떻게 보여 줘야 할까요?',
        prompt: '완성된 결과를 ALV로 보여 줘야 해요',
        keywords: ['ALV', '출력', '화면 표시', 'CL_SALV_TABLE', 'ALV Grid Control', '표', '전체 코드'],
        link: link('flow', '완성된 출력용 Internal Table', 'ALV 출력'),
        branches: [
          {id: 'grid', label: 'Screen 0100의 PBO에서 Container에 ALV Grid를 연결해야 해요',
            keywords: ['Screen 0100', 'Custom Control', 'MY_CONTROL_AREA', 'PBO', 'CL_GUI_CUSTOM_CONTAINER', 'CL_GUI_ALV_GRID', 'CONTAINER_NAME', 'I_PARENT', 'go_container', 'go_alv_grid', 'SET_TABLE_FOR_FIRST_DISPLAY', 'IT_OUTTAB', 'ALV Design', 'IS_LAYOUT', 'Layout Variant', '신호등', '행 색상', 'CTAB_FNAME', 'IT_SORT', 'Field Catalog', 'IT_FIELDCATALOG', 'LVC_FIELDCATALOG_MERGE', 'HOTSPOT_CLICK',
              'DOUBLE_CLICK', 'BUTTON_CLICK', 'ALV List에 Button 넣기', 'ALV Toolbar에 Button 추가하기',
              'C01 Include', 'SET HANDLER', 'ON_BUTTON_CLICK', 'ON_TOOLBAR', 'ON_USER_COMMAND',
              'Context Menu', '오른쪽 버튼', 'CONTEXT_MENU_REQUEST', 'ON_CONTEXT_MENU_REQUEST', 'CL_CTMENU', 'LOAD_GUI_STATUS',
              'GET_CURRENT_CELL', 'GET_SELECTED_CELLS', 'GET_SELECTED_ROWS', 'GET_SUBTOTALS', 'SET_TOOLBAR_INTERACTIVE', 'SET_USER_COMMAND'],
            link: link('flow', 'Screen 0100 · ALV Grid Control', 'Screen 0100에 ALV Grid 표시')},
          {id: 'display', label: '완성된 GT_OUTPUT을 FACTORY에 연결하고 DISPLAY로 출력해야 해요',
            keywords: ['CL_SALV_TABLE', 'FACTORY', 'DISPLAY', 'END-OF-SELECTION', 'ALV 출력'],
            link: link('flow', '완성된 출력용 Internal Table', 'SALV로 결과 표시')},
          {id: 'whole-program', label: '입력부터 ALV 출력까지 전체 Report 코드로 이어서 확인해야 해요',
            keywords: ['전체 코드', '완성 코드', 'SCUSTOM', 'SBOOK', '예제', 'Report 전체'],
            link: link('flow', '전체 코드 (SCUSTOM · SBOOK)', '전체 Report 코드')}
        ]
      }
    ]
  };
}());
