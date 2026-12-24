/* Each group names the place to work. Stable task keys keep saved checks attached to actions. */
(() => {
  'use strict';
  const top = `DATA: gv_aa     TYPE c LENGTH 1 VALUE 'X',
      gv_lh     TYPE c LENGTH 1,
      gv_first  TYPE c LENGTH 1,
      gv_name   TYPE scarr-carrname,
      ok_code   TYPE sy-ucomm,
      save_ok   TYPE sy-ucomm.`;
  const flow = `PROCESS BEFORE OUTPUT.
  MODULE status_0100.

PROCESS AFTER INPUT.
  MODULE user_command_0100.`;
  const pai = `MODULE user_command_0100 INPUT.
  save_ok = ok_code.
  CLEAR ok_code.
  CASE save_ok.
    WHEN 'AIR'.
      CLEAR gv_name.
      CASE 'X'.
        WHEN gv_aa.
          SELECT SINGLE carrname
            FROM scarr INTO gv_name
            WHERE carrid = 'AA'.
        WHEN gv_lh.
          SELECT SINGLE carrname
            FROM scarr INTO gv_name
            WHERE carrid = 'LH'.
      ENDCASE.
    WHEN 'BACK'.
      LEAVE TO SCREEN 0.
  ENDCASE.
ENDMODULE.`;
  const pbo = `MODULE status_0100 OUTPUT.
  IF gv_first IS INITIAL.
    gv_first = 'X'.
    SELECT SINGLE carrname
      FROM scarr INTO gv_name
      WHERE carrid = 'AA'.
  ENDIF.
ENDMODULE.`;

  // A goal may be added on its own. Check the existing Program first and
  // only ask for the Includes that the example actually uses.
  const setupChecks = {
    pool: 'TOP Include가 있는 Module Pool을 열었나요? 없으면 과제에서 지정한 Package에서 Program을 만들고 Create with TOP Include와 Type M을 선택하세요.',
    o01: '현재 Program의 O01 Include를 PBO용으로 연결했나요? Main Program의 INCLUDE 문에서 이름을 더블클릭하세요.',
    i01: '현재 Program의 I01 Include를 PAI용으로 연결했나요? Main Program의 INCLUDE 문에서 이름을 더블클릭하세요.',
    formInclude: 'FORM을 쓴다면 현재 Program의 F01 Include도 연결했나요?'
  };
  const commandTop = `" TOP Include
DATA: ok_code TYPE sy-ucomm,
      save_ok TYPE sy-ucomm.`;
  const screenSetup = (...includes) => ({
    title: 'SE80 · Module Pool 준비',
    checks: Object.fromEntries(['pool', ...includes].map(key => [key, setupChecks[key]])),
    doc: ['screen-program-structure', 'build', 'Screen Program 생성 절차 (10단계)', 'Screen Program 만들기']
  });
  const radioGroups = [
    screenSetup('o01', 'i01'),
    {
      title: 'TOP Include · 변수 준비',
      checks: {
        buttons: 'GV_AA와 GV_LH를 각각 한 글자 변수로 선언했나요?',
        default: "처음 선택할 GV_AA에만 'X'를 넣었나요?",
        fieldResult: '항공사명을 받을 GV_NAME을 TYPE scarr-carrname으로 선언했나요?',
        result: '첫 실행을 구분할 GV_FIRST를 한 글자 변수로 선언했나요?',
        command: '화면의 Function Code를 받을 OK_CODE를 TYPE sy-ucomm으로 선언했나요?',
        saveOk: 'OK_CODE를 비우기 전에 값을 보관할 SAVE_OK를 TYPE sy-ucomm으로 선언했나요?',
        activate: '이번 작업에 필요한 선언을 추가한 뒤 TOP Include를 저장하고 Activate했나요?'
      },
      code: top, doc: ['bc410-01', 'l3', 'OK_CODE', '명령 변수 연결']
    },
    {
      title: 'Screen 0100 · 시작 화면 연결',
      checks: {
        create0100: 'Module Pool 아래에 시작 화면인 Normal Screen 0100이 있나요? 없으면 Program 우클릭 → Create → Screen에서 만드세요.',
        screen: 'Screen 0100의 Next Screen을 0100으로 지정했나요?',
        ok: 'Screen 0100의 Element List 맨 아래 OK 칸에 OK_CODE를 입력했나요?',
        transaction: 'Screen 0100을 여는 Dialog Transaction이 있나요? 없으면 Program 우클릭 → Create → Transaction에서 연결하세요.'
      }
    },
    {
      title: 'Layout · 화면에 배치',
      checks: {
        fields: 'Layout에서 F6 → Get from Program으로 방금 선언한 변수를 불러왔나요?',
        names: 'GV_AA와 GV_LH를 같은 이름의 Radio Button으로 배치했나요?',
        group: '두 버튼을 하나의 Radio Button Group으로 묶었나요?',
        function: '선택 즉시 PAI가 실행되도록 그룹에 공통 Function Code AIR를 지정했나요?',
        output: 'GV_NAME을 같은 이름의 출력 전용 필드로 배치했나요?'
      },
      doc: ['bc410-03', 'l3', 'Radio Button Group', '그룹과 Function Code']
    },
    {
      title: 'Flow Logic · 화면과 코드 연결',
      checks: {
        before: 'PBO에 MODULE status_0100.을 쓰고 이름을 더블클릭했나요?',
        after: 'PAI에 MODULE user_command_0100.을 쓰고 이름을 더블클릭했나요?',
        modules: 'STATUS_0100은 O01에, USER_COMMAND_0100은 I01에 있나요?'
      },
      code: flow, doc: ['screen-program-structure', 'structure', '실행 시 실제 동작 순서 · PBO ↔ PAI 흐름 보기', 'PBO와 PAI']
    },
    {
      title: 'I01 · 선택에 따라 다시 조회',
      checks: {
        keep: 'USER_COMMAND_0100에서 OK_CODE를 SAVE_OK에 옮겼나요?',
        clear: '옮긴 직후 CLEAR OK_CODE를 실행하나요?',
        air: "CASE SAVE_OK에서 WHEN 'AIR'로 그룹의 클릭을 구분했나요?",
        previous: '조회 결과가 없어도 이전 항공사명이 남지 않게 GV_NAME을 비웠나요?',
        branch: "CASE 'X'의 WHEN에 따옴표 없이 GV_AA와 GV_LH를 썼나요?",
        aa: "GV_AA일 때 CARRID가 'AA'인 항공사명을 GV_NAME에 조회하나요?",
        lh: "GV_LH일 때 CARRID가 'LH'인 항공사명을 같은 GV_NAME에 조회하나요?"
      },
      code: pai, doc: ['bc410-02', 'l2', 'OK_CODE', '버튼 처리']
    },
    {
      title: 'O01 · 첫 화면과 재표시',
      checks: {
        initial: '처음 화면을 열 때만 기본 선택인 AA의 항공사명을 조회하나요?',
        preserve: '다음 PBO에서 선택값과 PAI 조회 결과가 초기값으로 덮이지 않나요?'
      },
      code: pbo
    },
    {
      title: '실행 · 바뀐 결과 확인',
      checks: {
        active: 'Main Program에서 수정한 Screen과 Include를 모두 Activate했나요?',
        test: 'T-Code로 실행해 AA → LH → AA를 누를 때마다 항공사명이 즉시 바뀌나요?',
        enter: 'Enter를 눌러도 직전 버튼 처리가 반복되지 않나요?'
      },
      doc: ['screen-program-structure', 'build', '전체 동시 Activate', '실행 전 점검']
    }
  ];
  const screenChecks = Object.assign({}, ...radioGroups.map(group => group.checks));
  const screenRadio = {
    id: 'screen-radio', phase: 'declare', label: 'Radio Button으로 표시 데이터 바꾸기',
    pattern: /라디오|radiobutton/,
    keywords: ['TOP', 'Layout', 'PAI', "CASE 'X'", 'SELECT SINGLE'],
    note: '일반 Screen 0100에서 AA와 LH 중 하나를 누르면 항공사명이 바뀌는 예시예요. AIR는 버튼 그룹을, X는 그룹에서 선택한 버튼을 알려 줘요.',
    groups: radioGroups,
    steps: radioGroups.map(group => group.title),
    code: [top, flow, pai, pbo].join('\n\n'),
    links: radioGroups.filter(g => g.doc).map(({ doc: [docId, tab, term, label] }) => ({ docId, tab, term, label }))
  };
  // For Report examples, follow the same order as the existing Classic snippets.
  const outlines = {
    domain: [
      ['SE11 · 코드 확인', 'DB 필드에 연결된 Domain 이름과 고정값을 확인했나요?'],
      ['선언부 · 설명 목록', 'DD07V를 기준으로 GT_GENTEXT와 GS_GENTEXT를 선언했나요?'],
      ['INITIALIZATION · 한 번만 읽기', 'GET_DOMAIN_VALUES에 Domain 이름을 넘겼나요?', 'VALUES_TAB으로 목록을 받고 SY-SUBRC를 확인했나요?'],
      ['LOOP · 코드에 맞는 설명', '이전 행의 설명을 비웠나요?', '현재 코드로 READ TABLE하고 성공하면 DDTEXT를 출력 행에 넣었나요?']
    ],
    length: [
      ['Selection Screen · 입력칸 결정', '검사할 PARAMETERS 이름과 최소 글자 수를 확인했나요?', '빈칸을 허용할지 정했나요?'],
      ['AT SELECTION-SCREEN · 길이 검사', 'STRLEN으로 기준보다 짧은지 비교했나요?', '조건을 어겼을 때 MESSAGE TYPE \'E\'를 표시하나요?'],
      ['실행 · 경계값 확인', '빈칸, 최소 길이보다 한 글자 적은 값, 최소 길이와 같은 값을 각각 넣어 봤나요?']
    ],
    required: [
      ['선언부 · 필수 항목 확인', '검사할 SELECT-OPTIONS와 FOR 뒤의 참조 변수를 준비했나요?'],
      ['AT SELECTION-SCREEN · 입력 검사', 'READ TABLE로 첫 번째 조건을 읽었나요?', '바로 다음 줄에서 SY-SUBRC를 확인했나요?'],
      ['실행 · 필수 입력 확인', '조건을 비운 채 실행하면 오류가 표시되나요?']
    ],
    initial: [
      ['선언부 · 날짜 준비', '날짜형 참조 변수와 SELECT-OPTIONS, 네 자리 연도 변수를 선언했나요?'],
      ['INITIALIZATION · 기간 설정', 'SIGN과 OPTION을 포함 범위 I, BT로 지정했나요?', '작년 1월 1일을 LOW, 오늘을 HIGH에 넣었나요?', 'APPEND로 조건 행을 추가했나요?'],
      ['실행 · 기본값 확인', '첫 화면에 시작일과 종료일이 보이나요?', '날짜를 수정하고 실행하면 변경한 값으로 조회하나요?']
    ],
    year: [
      ['선언부 · 연도와 날짜 분리', '네 자리 연도 변수와 SELECT-OPTIONS를 선언했나요?', '한 줄만 받을 때 NO-EXTENSION을 붙였나요?', 'GV_BEGDA와 GV_ENDDA를 날짜형으로 선언했나요?'],
      ['조회 전 · 날짜 범위 만들기', 'READ TABLE로 첫 조건을 읽고 SY-SUBRC를 확인했나요?', '한 연도는 같은 해의 1월 1일부터 12월 31일까지로 만들었나요?', '기간을 입력하면 HIGH 연도의 12월 31일까지 포함하나요?', '빈 조건과 허용하지 않는 비교 기호의 처리를 구분했나요?'],
      ['SELECT · 실제 날짜 필드 비교', '출생년도라면 생년월일 필드에 BETWEEN GV_BEGDA AND GV_ENDDA를 적용했나요?'],
      ['실행 · 날짜 경계 확인', '시작일과 종료일에 해당하는 행도 조회되나요?']
    ],
    radio: [
      ['선언부 · Radio Button', 'PARAMETERS의 선택지를 같은 RADIOBUTTON GROUP에 넣었나요?', '기본으로 선택할 항목을 하나만 지정했나요?', '필터 값과 같은 타입의 Range와 한 행을 선언했나요?'],
      ['조회 전 · 선택값 변환', '조건 목록을 비우고 CASE \'X\'로 선택한 변수를 찾나요?', 'WHEN마다 SIGN, OPTION, LOW를 지정하고 APPEND했나요?', '전체 선택 시 조건 목록을 비워 두나요?'],
      ['SELECT · 조건 적용', 'WHERE에서 IN으로 조건 목록을 적용했나요?'],
      ['실행 · 선택별 결과 확인', '전체 선택과 각 개별 선택의 결과를 비교했나요?']
    ],
    'parameter-like': [
      ['선언부 · 문자열 준비', '검색어를 받을 PARAMETERS와 검색 패턴을 담을 변수를 선언했나요?'],
      ['조회 전 · 패턴 만들기', '입력한 글자의 앞뒤에 %를 붙였나요?', '빈칸과 사용자가 입력한 % 또는 _의 처리 방식을 확인했나요?'],
      ['SELECT · 부분 일치', 'WHERE에 LIKE로 패턴을 연결했나요?'],
      ['실행 · 부분 일치 확인', '이름 가운데 글자만 넣고 검색해 봤나요?']
    ],
    collect: [
      ['선언부 · 한 줄의 기준', '같은 고객으로 묶을 키를 정했나요?', '키 이외의 값이 합산할 숫자 필드인지 확인했나요?'],
      ['LOOP · 예약 한 건 처리', '매번 GS_OUTPUT을 비우고 고객 ID를 넣었나요?', '거리를 같은 단위로 바꾸고 예약 건수에 1을 넣었나요?', '해당 분기에만 이번 예약의 값을 넣었나요?'],
      ['COLLECT · 누적', 'COLLECT로 GT_OUTPUT에 합산했나요?', '등급은 전체 합산이 끝난 뒤에 매기나요?'],
      ['실행 · 합산 확인', '한 고객의 예약 두 건이 한 행으로 합쳐지나요?']
    ],
    api: [
      ['SE37 · 호출 준비', 'Pattern에서 UNIT_CONVERSION_SIMPLE을 찾아 호출문을 넣었나요?', 'Interface에서 입력값과 결과의 타입을 확인하고 F8로 실행해 봤나요?'],
      ['선언부 · 원본 준비', '거리와 단위를 계산용 테이블에 포함했나요?', '변환 결과를 받을 숫자 변수를 선언했나요?'],
      ['LOOP · 거리 변환', '이미 MI인 값은 그대로 사용하나요?', '변환할 값은 INPUT, UNIT_IN, UNIT_OUT에 연결했나요?', 'OUTPUT을 받고 SY-SUBRC를 확인했나요?', '변환에 실패한 값은 합계에서 제외하거나 오류 처리하나요?']
    ],
    aggregate: [
      ['선언부 · 집계 준비', 'GT_OUTPUT에 전체 건수와 분기별 건수를 담을 숫자 필드를 준비했나요?'],
      ['조회 · 분기 기준 확인', '연도와 기준 날짜를 정하고 고객 ID와 날짜를 조회했나요?'],
      ['고객별 LOOP · 누적 준비', '고객이 바뀔 때만 합계와 분기별 칸을 비우나요?', '안쪽 LOOP에서 WHERE로 현재 고객의 예약만 읽나요?'],
      ['예약별 LOOP · 분기 구분', '전체 건수에 한 건을 더했나요?', '날짜에서 월을 구하고 CASE로 해당 분기 한 곳에만 더했나요?'],
      ['고객별 LOOP · 출력 행 추가', '안쪽 ENDLOOP 다음에 출력 행을 추가했나요?'],
      ['실행 · 합계 확인', '네 분기의 합이 전체 건수와 같은지 확인했나요?']
    ],
    condition: [
      ['선언부 · 등급 준비', 'GT_OUTPUT 한 행에 합계와 등급을 담을 필드가 있나요?'],
      ['집계 후 · 기준 확인', '모든 합계가 완성된 뒤 GT_OUTPUT을 LOOP하나요?'],
      ['LOOP · 등급 결정', '가장 높은 등급부터 IF와 ELSEIF로 비교했나요?', 'ELSE에서 나머지 등급을 정했나요?', 'MODIFY로 현재 행에 등급을 반영했나요?'],
      ['실행 · 경계값 확인', '기준과 같은 값, 기준보다 작은 값과 큰 값을 비교했나요?']
    ],
    salv: [
      ['선언부 · 참조 변수', '표에 표시할 열을 정하고 GT_OUTPUT을 준비했나요?', 'GO_SALV를 CL_SALV_TABLE 참조로 선언했나요?', 'GO_COLUMNS를 CL_SALV_COLUMNS 참조로 선언했나요?'],
      ['출력 직전 · 표 만들기', '출력용 테이블을 모두 채우고 LOOP를 끝냈나요?', 'FACTORY의 T_TABLE에 GT_OUTPUT을 전달했나요?', 'R_SALV_TABLE을 GO_SALV로 받았나요?'],
      ['출력 · 열 너비와 예외', 'GET_COLUMNS로 열 목록을 받고 SET_OPTIMIZE를 호출했나요?', 'DISPLAY를 한 번 실행하나요?', 'CATCH CX_SALV_MSG에 오류 처리를 넣었나요?']
    ],
    options: [
      ['선언부 · 범위 입력', 'FOR 뒤에 쓸 참조 변수를 먼저 선언했나요?', 'SELECT-OPTIONS를 선언했나요?'],
      ['SELECT · 범위 비교', 'WHERE에 IN을 사용하고 단일값과 구간을 각각 테스트했나요?']
    ],
    'no-extension': [
      ['선언부 · 범위 한 줄', '참조 변수와 SELECT-OPTIONS를 선언했나요?', 'NO-EXTENSION을 추가했나요?'],
      ['SELECT · 범위 비교', 'WHERE에서 IN으로 비교했나요?'],
      ['실행 · 입력칸 확인', '다중 선택 버튼은 사라지고 시작값과 종료값은 남아 있나요?']
    ],
    ranges: [
      ['SE11 · 필드 확인', '비교할 DB 필드의 타입을 확인했나요?'],
      ['선언부 · Range 준비', '참조 변수 GV_CARR와 RANGES GR_CARR FOR GV_CARR를 선언했나요?'],
      ['조회 전 · 조건 행 만들기', 'Range를 선언하고 SIGN, OPTION, LOW를 채웠나요?'],
      ['SELECT · 조건 적용', '조건별로 APPEND한 뒤 WHERE에 IN으로 연결했나요?']
    ],
    parameter: [
      ['선언부 · 한 값 입력', 'PARAMETERS의 타입을 DB 필드와 맞췄나요?', '빈값을 허용할지 정했나요?'],
      ['SELECT · 일치 조건', 'SELECT의 WHERE에서 = 로 비교하고 실제 값을 확인했나요?']
    ],
    sum: [
      ['선언부 · 집계 결과 준비', '출력 한 줄을 구분할 필드를 정했나요?', '집계 기준과 결과를 받을 GT_COUNT의 필드 순서와 타입을 맞췄나요?'],
      ['SELECT · 키별 집계', '건수는 COUNT, 합계는 SUM으로 구분했나요?', '집계하지 않는 조회 필드는 GROUP BY에 넣었나요?', '여러 통화나 단위가 섞이지 않았나요?']
    ],
    view: [
      ['SE11 · View 준비', '원본 Table과 연결할 키를 정했나요?', '기존 View에 필요한 필드가 있는지 확인했나요?', '새로 만들었다면 Activate했나요?'],
      ['실행 · 연결 결과 확인', '실제 조회 결과에서 중복이나 누락을 확인했나요?']
    ],
    structure: [
      ['SE11 · Structure 준비', '출력 한 행에 들어갈 필드와 타입을 정했나요?', '기존 Structure로 충분한지 확인했나요?', '새로 만들 경우 필드와 Data Element를 지정하고 Activate했나요?'],
      ['선언부 · Structure 사용', '선언부에 TYPE TABLE OF로 연결했나요?']
    ],
    lookup: [
      ['선언부 · 참조 목록 준비', 'GT_SCARR와 한 행을 받을 GS_SCARR를 선언했나요?'],
      ['SELECT · 참조 목록 조회', '참조할 목록을 LOOP 전에 조회했나요?'],
      ['LOOP · 한 건 찾기', '이전 행의 결과를 비웠나요?', 'READ TABLE의 WITH KEY에 현재 행의 키를 넣었나요?', 'SY-SUBRC가 0일 때만 값을 옮겼나요?']
    ],
    join: [
      ['SE11 · Table 연결 기준', '연결할 원본 Table과 키를 확인했나요?'],
      ['선언부 · 조회 준비', '여러 Table에서 가져올 필드에 맞춰 GT_DATA와 검색조건을 선언했나요?'],
      ['SELECT · JOIN', 'ON에 필요한 키를 빠짐없이 넣었나요?', 'WHERE에 검색조건을 연결했나요?'],
      ['실행 · 연결 결과 확인', '연결할 행이 없는 경우와 중복되는 경우를 확인했나요?']
    ],
    select: [
      ['SE11 · 조회 기준', '원본 Table과 필드를 골랐나요?'],
      ['선언부 · 조회 준비', '조회 결과를 받을 GT_OUTPUT과 검색조건 SO_ID를 선언했나요?'],
      ['SELECT · 조회', 'INTO로 결과를 받을 테이블을 연결했나요?', 'WHERE에 입력값을 적용했나요?'],
      ['실행 · 조회 결과 확인', '조건에 맞는 행만 들어왔는지 확인했나요?']
    ],
    calculate: [
      ['선언부 · 계산 준비', '계산식의 입력값과 결과 타입을 확인했나요?'],
      ['LOOP · 행별 계산', '나누기 전에 분모가 0인지 검사했나요?', '계산 결과를 Work Area에 담았나요?', 'MODIFY로 기존 행에 반영했나요?']
    ],
    data: [
      ['선언부 · 원본 준비', '원본 한 행을 구분할 키를 넣었나요?', '계산에 필요한 값과 날짜, 단위를 포함했나요?', 'TYPES로 TS_DATA를 정의했나요?', 'GT_DATA를 선언하고 LIKE LINE OF로 GS_DATA를 선언했나요?']
    ],
    output: [
      ['선언부 · 결과 준비', '최종 한 행에 표시할 원본 값과 계산 결과를 정했나요?', '한 행의 타입을 정했나요?', 'GT_OUTPUT을 선언했나요?', 'LIKE LINE OF로 GS_OUTPUT을 선언했나요?']
    ]
  };

  const reportSetup = {
    title: 'ABAP Editor · Report 준비',
    checks: {
      reportName: '작업할 Report를 열고 기존 REPORT 문을 확인했나요? 새로 시작한다면 Package에서 Create → Program을 선택하고 과제에서 지정한 이름으로 Executable Program을 만드세요.'
    },
    doc: ['unit-02', 'ex', 'Exercise 2: Develop a Simple ABAP Program', 'Report Program 만들기']
  };
  const reportCreation = ['unit-02', 'l3', 'SE38 / SE80에서 실행 가능 Report Program 만드는 법', 'Report Program 만들기'];
  function groupsFor(topic) {
    if (topic.id === 'report-start') {
      return topic.groups.map(group => ({ ...group, doc: group.checks.reportPackage ? reportCreation : reportSetup.doc }));
    }
    if (!topic.id.startsWith('screen') && !['view', 'structure'].includes(topic.id)) {
      const groups = topic.groups || outlineGroups(topic.id);
      return [reportSetup, ...groups];
    }
    if (topic.groups) return topic.groups;
    if (topic.id === 'screen') {
      const { command, saveOk, activate, create0100, ok, after, keep, clear, active } = screenChecks;
      return [
        screenSetup('i01'),
        { title: 'TOP Include · 명령 준비', checks: { command, saveOk, activate } },
        { title: 'Layout · 버튼 연결', checks: {
          create0100, ok,
          next: 'Push Button에 Function Code NEXT를 지정했나요?'
        }},
        { title: 'Flow Logic · 명령 처리', checks: { after } },
        { title: 'I01 · 화면 이동', checks: {
          keep, clear, navigate: "WHEN 'NEXT' 아래에 LEAVE TO SCREEN 0200.을 작성했나요?",
          destination: '이동할 Screen 0200을 만들었나요?'
        }},
        { title: '실행 · 이동 확인', checks: { active, travel: '버튼을 누르면 Screen 0200이 보이나요?' }}
      ];
    }
    return outlineGroups(topic.id);
  }
  function outlineGroups(id) {
    return outlines[id].map(([title, ...lines]) => ({
      title, checks: Object.fromEntries(lines.map(line => [line, line]))
    }));
  }

  // Resolve by the original check key. The planner may reorder or merge checks
  // across goals, so its display index is never an index into a lesson.
  const at = where => (instruction, code = '', check = '') => ({ where, instruction, code, check });
  const inReport = position => at('현재 Report · ' + position);
  const titled = (title, detail) => ({ title, ...detail });
  const declare = inReport('REPORT 아래, 첫 Event 앞');
  const init = inReport('선언부 아래, START-OF-SELECTION 앞');
  const validate = inReport('INITIALIZATION 다음, START-OF-SELECTION 앞');
  const beforeSelect = inReport('START-OF-SELECTION 안, SELECT 앞');
  const select = inReport('START-OF-SELECTION 안');
  const run = inReport('Activate 후 F8');
  const dateField = 'DATA gv_fdt TYPE sflight-fldate.';
  const dateRange = 'SELECT-OPTIONS so_fdt FOR gv_fdt.';
  const dateInput = dateField + '\n' + dateRange;
  const reportLessons = new WeakMap();

  function reportInstructions({ id, code }) {
    // Reuse the relevant statements of the lesson example. If an anchor moves,
    // never fall back to showing the entire Report in an unrelated step.
    function part(start, end) {
      const from = start ? code.indexOf(start) : 0;
      const to = end ? code.indexOf(end, from + 1) : code.length;
      if (from < 0 || to < from) return '';
      const indent = code.slice(code.lastIndexOf('\n', from - 1) + 1, from);
      const snippet = code.slice(from, to).trim();
      return /^ +$/.test(indent) ? snippet.replaceAll('\n' + indent, '\n') : snippet;
    }
    const declarations = () => part(code.startsWith('REPORT ') ? 'TYPES:' : '', 'START-OF-SELECTION.');
    const query = () => part('SELECT * FROM');
    switch (id) {
      case 'report-start':
        return [
          at('SE80 · Repository Browser')('왼쪽에서 Package를 선택하고 과제에서 지정한 Package 이름을 입력하세요. Enter를 누른 뒤 해당 Package를 우클릭해 Create → Program을 선택하세요.',
            '', '이미 만든 Report라면 Programs에서 이름을 더블클릭해 열고 기존 설정만 확인하세요.'),
          at('SE80 · Create Program → Attributes')('과제에서 지정한 Program 이름을 입력하세요. 한 파일로 실습할 때는 TOP Include를 해제하세요. Title을 입력하고 Type은 Executable Program을 선택하세요.',
            '', 'Status가 수업 기준에 맞는지 확인하세요. 예를 들어 Test Program으로 지정한 뒤 Save를 누르세요.'),
          at('SE80 · Package와 Change Request')('앞에서 연 Package를 지정하고 미리 만든 수업용 Workbench Request를 선택해 저장하세요.',
            '', '제출할 Program은 Local Object($TMP) 대신 본인 Package의 Programs에 있어야 해요.'),
          inReport('ABAP Editor · REPORT 문 바로 아래')('자동으로 생성된 REPORT 문과 Program 이름은 그대로 두세요. 그 아래에 첫 출력 코드를 추가하세요.', part('START-OF-SELECTION.'),
            'START-OF-SELECTION이 이미 있으면 그 아래에 WRITE 문만 추가하세요.'),
          inReport('ABAP Editor · 코드 작성 후')('Shift + F1로 Pretty Printer를 실행하고 Ctrl + S로 저장하세요. Ctrl + F2로 Syntax Check를 실행한 뒤 오류가 없으면 Ctrl + F3로 Activate하세요.',
            '', '오류가 나오면 해당 줄을 더블클릭해 수정한 뒤 저장과 Syntax Check를 다시 하세요.'),
          run('Activate를 마치고 F8을 눌러 Program을 실행하세요.', '', '첫 출력 예제를 넣었다면 Flight가 보여요.')
        ];
      case 'single-option':
      case 'no-intervals':
        return [
          declare('GV_CARR부터 선언한 뒤 SO_CARR의 FOR에 연결하세요.', part('', 'NO INTERVALS') + '.'),
          declare('기존 SELECT-OPTIONS의 마침표 앞에 NO INTERVALS를 추가하세요.', 'SELECT-OPTIONS so_carr FOR gv_carr NO INTERVALS.'),
          id === 'single-option'
            ? declare('같은 문장의 NO INTERVALS 뒤에 NO-EXTENSION을 넣으세요.', part('SELECT-OPTIONS', 'START-OF-SELECTION.'))
            : declare('SO_CARR에서 NO-EXTENSION은 빼세요. 여러 값을 받는 Multiple Selection 버튼이 남아요.'),
          select('SCARR의 CARRID를 SO_CARR의 조건 목록과 비교하세요.', query()),
          id === 'single-option'
            ? run('Selection Screen에서 SO_CARR 오른쪽을 확인하세요.', '', 'HIGH 입력칸과 Multiple Selection 버튼이 모두 숨겨져요.')
            : run('Multiple Selection에서 AA와 LH를 각각 한 줄에 넣으세요. 실행 후 Debugger에서 GT_OUTPUT을 확인하세요.', '', '입력한 두 항공사의 행만 남아요.')
        ];
      case 'options':
        return [
          titled('날짜를 입력받을 GV_FDT를 먼저 선언했나요?', declare('항공편 날짜와 같은 타입으로 GV_FDT를 선언하고 조회 결과를 받을 GT_OUTPUT을 준비하세요. 이미 있는 선언은 한 번만 두세요.', dateField + '\nDATA gt_output TYPE TABLE OF sflight.')),
          titled('시작일과 종료일을 받을 SO_FDT를 만들었나요?', declare('GV_FDT 아래에 SELECT-OPTIONS를 추가하세요. FOR 뒤에 앞에서 선언한 날짜 변수 이름을 쓰세요.', dateRange)),
          titled('WHERE에서 날짜 범위를 IN으로 연결했나요?', select('항공편의 FLDATE가 SO_FDT에 입력한 기간 안에 있는 행만 조회하세요.', 'SELECT * FROM sflight\n  INTO TABLE gt_output\n  WHERE fldate IN so_fdt.'))
        ];
      case 'no-extension':
        return [
          declare('날짜 변수와 결과용 Internal Table을 준비한 뒤 SO_DATE를 선언하세요.', declarations().replace(' NO-EXTENSION', '')),
          declare('SO_DATE를 두 번 선언하지 않도록 기존 문장의 마침표 앞에 NO-EXTENSION만 넣으세요.', part('SELECT-OPTIONS', 'START-OF-SELECTION.')),
          select('SFLIGHT에서 FLDATE가 SO_DATE의 조건에 맞는 행을 가져오세요.', query()),
          run('Selection Screen의 SO_DATE 오른쪽을 확인하세요.', '', '시작일과 종료일 두 칸은 보이고 Multiple Selection 버튼만 사라져요.')
        ];
      case 'parameter':
        return [
          declare('SFLIGHT-CARRID와 같은 타입으로 PA_CARR를 선언하세요.', declarations()),
          declare('필수 입력이면 PA_CARR의 OBLIGATORY를 유지하세요. 선택 입력이면 빼고 빈값일 때 WHERE를 생략할지도 정하세요.'),
          titled('WHERE에서 CARRID를 PA_CARR와 비교했나요?', select('단일값을 입력받았으니 WHERE에 = PA_CARR를 쓰세요.', query()))
        ];
      case 'parameter-like':
        return [
          declare('PA_NAME에는 입력값을, GV_NAME에는 %를 붙인 검색어를 담으세요.', declarations()),
          beforeSelect('입력값의 앞뒤에 %를 붙여 이름 중간에 있는 글자도 찾게 하세요.', part('CONCATENATE', 'SELECT * FROM')),
          beforeSelect('빈칸은 %%가 되어 모든 이름과 일치해요. %는 임의 길이, _는 한 글자를 뜻하므로 입력 허용 범위를 확인하세요.'),
          select('CONCATENATE 다음에 SELECT를 넣고 WHERE에서 완성한 GV_NAME과 비교하세요.', part('SELECT * FROM', '\n*')),
          run('SCUSTOM에 있는 이름의 중간 글자만 PA_NAME에 입력하세요.', '', 'Debugger에서 GT_OUTPUT에 원래 이름이 포함되어 있어요.')
        ];
      case 'length':
        return [
          declare('검사할 이름 입력칸이 없으면 PA_NAME을 추가하세요. 이 예제의 최소 길이는 3자예요.', 'PARAMETERS pa_name TYPE scustom-name.'),
          declare('빈칸도 허용하는 예제이므로 PA_NAME에 OBLIGATORY를 붙이지 마세요.'),
          validate('AT SELECTION-SCREEN이 이미 있으면 IF부터 넣으세요. 빈칸이 아닐 때만 STRLEN으로 길이를 비교하세요.', part('', 'MESSAGE') + '\n    " 짧은 입력 처리\n  ENDIF.'),
          inReport('AT SELECTION-SCREEN의 IF 안')('바로 앞에서 만든 IF와 ENDIF 사이에 오류 문구를 넣으세요.', part('MESSAGE', 'ENDIF.')),
          run('PA_NAME을 비운 경우와 AB, ABC를 넣은 경우를 각각 실행하세요.', '', 'AB만 오류가 나고 입력칸으로 돌아와요.')
        ];
      case 'required':
        return [
          declare('날짜형 GV_FDT를 먼저 선언하고 SO_FDT를 연결하세요. 다른 단계에서 이미 선언했다면 그대로 쓰세요.', dateInput),
          validate('AT SELECTION-SCREEN이 이미 있으면 READ TABLE부터 넣으세요. SO_FDT의 첫 조건 행을 읽어요.', part('', 'IF ')),
          inReport('AT SELECTION-SCREEN의 READ TABLE 바로 아래')('다른 문장을 끼우지 말고 SY-SUBRC를 검사하세요. 행이 없으면 오류를 표시하세요.', part('IF ')),
          run('날짜 조건을 모두 지우고 F8을 누른 뒤 날짜를 넣어 다시 실행하세요.', '', '비워 두었을 때만 오류가 나타나요.')
        ];
      case 'initial':
        return [
          declare('이미 있는 선언은 한 번만 두세요. SO_FDT는 날짜를, GV_YEAR는 네 자리 연도를 받아요.', dateInput + '\n' + part('', 'INITIALIZATION.')),
          init('INITIALIZATION이 이미 있으면 그 안에 두 줄만 넣으세요. I로 포함 조건, BT로 날짜 구간을 지정하세요.', "INITIALIZATION.\n  " + part('so_fdt-sign', 'CONCATENATE').replace('\n', '\n  ')),
          inReport('INITIALIZATION의 OPTION 아래')('SY-DATUM에서 연도를 잘라 1을 빼세요. 뒤에 0101을 붙여 LOW에 넣고 HIGH에는 오늘을 넣으세요.', part('gv_year =', 'so_fdt-sign') + '\n' + part('CONCATENATE', 'APPEND')),
          inReport('INITIALIZATION의 HIGH 아래')('완성한 조건 행을 한 번 추가하세요.', part('APPEND')),
          run('Selection Screen에서 SO_FDT를 확인하세요.', '', '왼쪽에는 작년 1월 1일, 오른쪽에는 오늘이 보여요.'),
          run('기간을 바꿔 실행하세요. 조회 시 START-OF-SELECTION의 SELECT에 WHERE fldate IN so_fdt를 연결해야 해요.', '', '조회 결과가 수정한 기간 안에 있어요.')
        ];
      case 'ranges':
        return [
          declare('아래 선언을 쓰고 TYPE 뒤의 SFLIGHT를 더블클릭하세요. Fields에서 CARRID의 Data Element를 확인하고 F3로 돌아오세요.', part('DATA gv_carr', 'DATA gt_output')),
          declare('앞서 작성한 GV_CARR 아래에 결과를 담을 GT_OUTPUT과 조건을 담을 GR_CARR를 선언하세요.', part('DATA gt_output', 'START-OF-SELECTION.')),
          beforeSelect('GR_CARR를 한 번 비운 뒤 AA와 LH 각각에 대해 한 행을 채워 APPEND하세요.', part('REFRESH', 'SELECT * FROM')),
          select('마지막 APPEND 아래에 SELECT를 쓰고 WHERE에서 GR_CARR를 IN으로 연결하세요.', query(), 'GT_OUTPUT에는 AA와 LH의 항공편만 담겨요.')
        ];
      case 'radio':
        return [
          declare('전체, AA, LH를 각각 PARAMETERS로 만들고 같은 RADIOBUTTON GROUP에 넣으세요.', "PARAMETERS: pa_all RADIOBUTTON GROUP air DEFAULT 'X',\n            pa_aa  RADIOBUTTON GROUP air,\n            pa_lh  RADIOBUTTON GROUP air."),
          declare("기본 선택인 PA_ALL에만 DEFAULT 'X'를 남기세요."),
          declare('SFLIGHT-CARRID로 Range를 만들고 그 한 행과 같은 타입으로 RS_CARR를 선언하세요.', 'DATA rt_carr TYPE RANGE OF sflight-carrid.\nDATA rs_carr LIKE LINE OF rt_carr.\nDATA gt_output TYPE TABLE OF sflight.'),
          beforeSelect('기존 조건을 지운 뒤 선택된 버튼이 X인지 CASE로 확인하세요.', "REFRESH rt_carr.\nCLEAR rs_carr.\nCASE 'X'.\n  WHEN pa_all.\n    CLEAR rs_carr.\nENDCASE."),
          inReport('CASE 안, ENDCASE 바로 앞')('항공사별로 WHEN을 넣고 선택한 ID를 조건 한 행으로 추가하세요.', "WHEN pa_aa.\n  rs_carr-sign = 'I'.\n  rs_carr-option = 'EQ'.\n  rs_carr-low = 'AA'.\n  APPEND rs_carr TO rt_carr.\nWHEN pa_lh.\n  rs_carr-sign = 'I'.\n  rs_carr-option = 'EQ'.\n  rs_carr-low = 'LH'.\n  APPEND rs_carr TO rt_carr."),
          beforeSelect('WHEN PA_ALL에는 APPEND를 넣지 마세요. RT_CARR가 비어 있으면 IN에서 항공사를 제한하지 않아요.'),
          inReport('START-OF-SELECTION 안, ENDCASE 다음')('완성한 Range를 WHERE에 연결하세요.', 'SELECT * FROM sflight INTO TABLE gt_output\n  WHERE carrid IN rt_carr.'),
          run('전체, AA, LH를 한 번씩 선택해 실행하세요.', '', '전체에서는 모든 항공사, AA와 LH에서는 선택한 항공사만 GT_OUTPUT에 남아요.')
        ];
      case 'year':
        return [
          declare('네 자리 GV_YEAR를 먼저 선언하세요. SO_BDT는 이 값을 입력받고 GS_BDT는 입력한 조건 한 행을 받아요.', part('', 'DATA gv_begda') + '\n' + part('SELECT-OPTIONS', 'START-OF-SELECTION.')),
          declare('첫 조건만 읽으므로 SO_BDT의 마침표 앞에 NO-EXTENSION을 유지하세요.'),
          declare('시작일과 종료일에는 연도에 월일을 붙여 넣을 수 있게 TYPE d를 쓰세요.', part('DATA gv_begda', 'SELECT-OPTIONS')),
          beforeSelect('첫 조건을 읽고 읽기에 성공했을 때만 날짜를 만드세요. IF 안에는 포함 조건과 연도를 검사하는 코드를 넣으세요.', part('CLEAR:', 'CASE ') + '\nENDIF.'),
          inReport('IF sy-subrc = 0 안, 입력 검사 다음')('한 해만 입력한 EQ일 때 같은 연도에 0101과 1231을 붙이세요.', part('CASE ', "WHEN 'BT'") + '\nENDCASE.'),
          inReport('CASE 안, ENDCASE 앞')('BT이면 시작 연도와 끝 연도를 비교한 다음 끝 연도의 12월 31일을 종료일로 정하세요.', part("WHEN 'BT'", 'WHEN OTHERS.')),
          inReport('CASE의 마지막 WHEN')('EQ와 BT 외의 조건은 오류를 표시하고 종료하세요. 조건이 비어 READ TABLE이 실패한 경우는 다음 단계의 ELSE에서 처리해요.', part('WHEN OTHERS.', 'ENDCASE.')),
          titled('FLDATE를 시작일과 종료일 사이로 제한했나요?', inReport('ENDCASE 다음, IF sy-subrc = 0 안')('기존 마지막 ENDIF 앞에 넣으세요. 날짜가 있으면 항공편의 FLDATE로 비교하고 조건이 없으면 전체를 조회해요.', part('SELECT * FROM', '\n  ENDIF.'))),
          run('데이터가 있는 연도 하나와 두 해에 걸친 범위를 각각 넣어 보세요.', '', 'GT_OUTPUT에는 시작일과 종료일 당일의 항공편도 포함돼요.')
        ];
      case 'domain':
        return [
          declare('출력 행에 아래 두 필드를 넣고 SBOOK을 더블클릭하세요. Fields에서 CLASS의 Data Element와 Domain을 차례로 더블클릭하세요.', 'TYPES: BEGIN OF ts_output,\n         class TYPE sbook-class,\n         class_text TYPE dd07v-ddtext,\n       END OF ts_output.\nDATA gt_output TYPE TABLE OF ts_output.\nDATA gs_output LIKE LINE OF gt_output.', 'Value Range에서 Fixed Values와 설명을 확인하고 Domain 이름을 적어 두세요.'),
          declare('F3로 Report에 돌아와 DD07V를 기준으로 설명 목록과 한 행을 선언하세요.', part('', 'INITIALIZATION.')),
          init('앞에서 확인한 Domain 이름으로 YOUR_DOMAIN을 바꾸세요. INITIALIZATION이 이미 있으면 CALL FUNCTION부터 넣으세요.', part('INITIALIZATION.', 'IF sy-subrc').replace('YDGESCH_F00', 'YOUR_DOMAIN')),
          inReport('INITIALIZATION의 CALL FUNCTION 바로 아래')('VALUES_TAB에 GT_GENTEXT가 연결됐는지 보고, 호출 실패 시 목록을 비우세요.', part('IF sy-subrc', '\n*')),
          inReport('START-OF-SELECTION의 예약별 LOOP 안')('현재 예약의 CLASS를 GS_OUTPUT에 넣고 직전 행의 설명을 지우세요.', 'CLEAR gs_output-class_text.'),
          inReport('LOOP 안, 출력 행을 추가하기 전')('현재 CLASS를 키로 읽고 찾았을 때만 DDTEXT를 옮기세요.', part('READ TABLE').replace('gs_data-gesch', 'gs_output-class').replace('gs_output-gestx', 'gs_output-class_text'))
        ];
      case 'select':
        return [
          declare('아래 선언을 쓰고 SCUSTOM을 더블클릭하세요. Fields에서 고객 ID와 이름에 해당하는 ID, NAME을 확인한 뒤 F3로 돌아오세요.', part('DATA gv_id', 'SELECT-OPTIONS')),
          declare('GV_ID 아래에 결과 한 행의 타입과 GT_OUTPUT을 선언하고 SO_ID를 연결하세요.', part('TYPES:', 'DATA gv_id') + '\n' + part('SELECT-OPTIONS', 'START-OF-SELECTION.')),
          select('SCUSTOM에서 ID와 NAME을 읽어 같은 이름의 필드에 담으세요. 다음 단계에서 WHERE를 추가한 뒤 실행하세요.', part('SELECT id', 'WHERE') + '.'),
          inReport('SELECT의 INTO 다음')('GT_OUTPUT 뒤의 마침표를 지우고 그 아래에 WHERE를 추가하세요.', part('WHERE')),
          run('SCUSTOM에 있는 ID 하나를 넣고 실행하세요. SELECT 다음 줄에 중단점을 두고 GT_OUTPUT을 여세요.', '', '입력한 ID의 고객 한 명과 이름이 보여요.')
        ];
      case 'join':
        return [
          declare('두 변수를 선언하고 SCUSTOM과 SBOOK을 차례로 더블클릭하세요. Fields에서 고객 ID에 해당하는 SCUSTOM의 ID와 SBOOK의 CUSTOMID를 확인하세요.', part('DATA: gv_id', 'SELECT-OPTIONS')),
          declare('두 변수 아래에 고객 ID, 이름, 탑승일을 받는 GT_DATA를 준비하고 SO_ID와 SO_FDT를 선언하세요.', part('TYPES:', 'DATA: gv_id') + '\n' + part('SELECT-OPTIONS', 'START-OF-SELECTION.')),
          select('SCUSTOM을 a, SBOOK을 b로 정하고 고객 ID가 같은 행을 연결하세요.', part('SELECT a~id', 'WHERE') + '.'),
          inReport('SELECT의 INTO 다음')('GT_DATA 뒤의 마침표를 지우고 고객과 날짜 조건을 넣으세요. 취소한 예약은 제외해요.', part('WHERE')),
          run('예약이 있는 고객과 없는 고객으로 각각 실행해 Debugger에서 GT_DATA를 보세요.', '', '조건에 맞는 예약 한 건당 한 행이고 예약이 없으면 0행이에요.')
        ];
      case 'view':
        return [
          declare('확인용으로 아래 두 줄을 쓰고 SCUSTOM과 SBOOK을 각각 더블클릭하세요. Fields에서 SCUSTOM의 ID와 SBOOK의 CUSTOMID를 확인한 뒤 F3로 돌아오세요.', 'DATA gs_customer TYPE scustom.\nDATA gs_booking TYPE sbook.'),
          declare('확인용 두 줄을 아래 선언으로 바꾸세요. 기존 View가 있으면 <View 이름>을 해당 이름으로 바꾸고 더블클릭해 연결 키와 View Fields를 확인하세요.', 'DATA gt_bookings TYPE TABLE OF <View 이름>.', '새 View가 필요하면 과제에서 정한 이름으로 다음 단계에서 만드세요.'),
          at('Package 우클릭 · Create → Dictionary Object → View')('새로 만들 때만 과제에서 지정한 Package에 선언과 같은 이름으로 Database View를 만드세요. Relationships로 SCUSTOM과 SBOOK을 연결하세요.', '', 'View Fields에 ID, NAME, FLDATE와 예약을 구분할 키를 넣고 Save → Check → Activate하세요.'),
          inReport('TYPE TABLE OF 뒤의 View 이름')('Activate된 View 이름을 더블클릭하고 Contents를 여세요. 고객 ID 하나로 F8을 눌러 SBOOK의 예약 건수와 비교하세요.', '', '예약 한 건이 결과 한 행에 대응해요.')
        ];
      case 'structure':
        return [
          declare('아래 선언을 쓰고 SBOOK을 더블클릭하세요. Fields에서 CUSTOMID와 FLDATE의 Data Element를 확인한 뒤 F3로 돌아오세요.', 'DATA gt_output TYPE TABLE OF sbook.'),
          inReport('TYPE TABLE OF 뒤')('기존 Structure가 있으면 SBOOK을 그 이름으로 바꾸고 더블클릭하세요. Components에 CUSTOMID와 FLDATE가 같은 타입으로 있으면 재사용하세요.'),
          at('Package 우클릭 · Create → Dictionary Object → Structure')('새로 만들 때만 과제에서 지정한 Package에 필요한 이름으로 Structure를 만드세요.', '', 'Components에서 CUSTOMID에 S_CUSTOMER, FLDATE에 S_DATE를 넣고 Save → Check → Activate하세요.'),
          declare('기존 GT_OUTPUT 선언을 아래처럼 수정하세요. TYPE TABLE OF 뒤에 실제 Structure 이름을 넣고 더블클릭해 확인한 뒤 GS_OUTPUT을 추가하세요.', 'DATA gt_output TYPE TABLE OF <Structure 이름>.\nDATA gs_output LIKE LINE OF gt_output.')
        ];
      case 'data':
        return [
          titled('고객별로 묶을 키를 정했나요?', declare('고객별 계산이면 CUSTOMID를 넣으세요. 예약 자체를 구분하려면 SBOOK에서 Key로 표시된 필드도 확인하세요.')),
          declare('분기별 건수라면 FLDATE를 추가해요. 거리를 계산한다면 SPFLI의 DISTANCE와 단위 DISTID도 함께 준비하세요.'),
          declare('필요한 필드를 BEGIN OF와 END OF 사이에 적으세요. 아래는 고객별 날짜를 담는 예제예요.', part('TYPES:', 'DATA gt_data')),
          inReport('END OF ts_data 아래')('정의한 TS_DATA로 GT_DATA를 선언한 다음 한 행을 받을 GS_DATA를 선언하세요.', part('DATA gt_data'))
        ];
      case 'output':
        return [
          declare('결과 한 행이 고객 한 명이라면 ID와 NAME을 적어 보세요. 계산 결과도 보여 주려면 그 필드를 추가하세요.'),
          declare('SCUSTOM 필드만 쓰면 SCUSTOM을 재사용하세요. 계산 필드가 더 필요하면 TYPES로 별도 행 타입을 먼저 만드세요.'),
          declare('TYPE TABLE OF 뒤에 결정한 행 타입을 적으세요. 이미 GT_OUTPUT이 있으면 필드만 확인하세요.', part('DATA gt_output', 'DATA gs_output')),
          inReport('DATA gt_output 아래')('GT_OUTPUT과 같은 모양의 한 행을 받도록 LIKE LINE OF를 쓰세요.', part('DATA gs_output'))
        ];
      case 'lookup':
        return [
          declare('항공사 목록과 한 행을 선언하세요. 결과를 담을 GS_OUTPUT에는 CARRID와 CARRNAME이 필요해요.', 'DATA gt_scarr TYPE TABLE OF scarr.\nDATA gs_scarr LIKE LINE OF gt_scarr.'),
          inReport('START-OF-SELECTION 안, 출력 LOOP 앞')('여러 행에서 함께 쓸 SCARR 목록을 한 번만 읽으세요.', 'SELECT * FROM scarr INTO TABLE gt_scarr.'),
          inReport('출력 LOOP 안, CARRID를 채운 뒤')('직전 항공사명이 남지 않도록 이름을 지우세요.', part('', 'READ TABLE')),
          inReport('CLEAR gs_output-carrname 아래')('현재 CARRID와 일치하는 항공사를 찾아 GS_SCARR로 받으세요.', part('READ TABLE', 'IF ')),
          inReport('READ TABLE 바로 아래')('찾았을 때만 이름을 옮기고, 완성한 GS_OUTPUT을 GT_OUTPUT에 반영하세요.', part('IF '), '일치하는 항공사가 없으면 이름은 빈칸이에요.')
        ];
      case 'sum':
        return [
          declare('항공사별로 한 행을 만들려면 CARRID를 기준으로 정하세요. 항공사와 노선별이면 CONNID도 필요해요.'),
          declare('조회 순서대로 CARRID와 건수를 담을 숫자 필드를 선언하세요.', 'TYPES: BEGIN OF ts_count,\n         carrid TYPE sflight-carrid,\n         flights TYPE i,\n       END OF ts_count.\nDATA gt_count TYPE TABLE OF ts_count.'),
          select('운항 건수는 COUNT( * )로 세세요. 특정 숫자 필드의 합계를 구할 때는 SUM을 사용해요.', code),
          inReport('SELECT의 GROUP BY')('COUNT 밖에 있는 CARRID를 GROUP BY에 넣으세요. CONNID도 따로 조회한다면 함께 넣으세요.'),
          inReport('SELECT의 집계 필드')('건수만 세면 단위를 나눌 필요가 없어요. 금액을 더하면 통화 필드도 SELECT와 GROUP BY 양쪽에 넣으세요.')
        ];
      case 'calculate':
        return [
          declare('좌석 수는 SFLIGHT를 참조하세요. 비율에는 소수점 두 자리를 두고 이미 선언한 GT_OUTPUT에는 필요한 필드만 추가하세요.', part('TYPES:', '\n*')),
          inReport('START-OF-SELECTION 안, 조회 다음')('GT_OUTPUT에 좌석 수가 없으면 먼저 조회하세요. 각 행에서 비율을 지우고 분모가 양수일 때만 계산하도록 IF를 넣으세요.', 'SELECT seatsmax seatsocc FROM sflight\n  INTO CORRESPONDING FIELDS OF TABLE gt_output.\n' + part('LOOP AT', 'gs_output-percentage =') + '\n    " 비율 계산\n  ENDIF.\nENDLOOP.'),
          inReport('LOOP 안, IF와 ENDIF 사이')('사용 좌석 수에 100을 곱해 전체 좌석 수로 나눈 뒤 GS_OUTPUT에 넣으세요.', part('gs_output-percentage =', 'ENDIF.')),
          inReport('ENDIF 다음, ENDLOOP 앞')('계산한 Work Area로 GT_OUTPUT의 현재 행을 바꾸세요.', part('MODIFY', 'ENDLOOP.'))
        ];
      case 'condition':
        return [
          declare('고객별 합계 BOOKCNT와 등급 GRADE가 필요해요. 기존 GT_OUTPUT이 있으면 빠진 필드만 추가하세요.', part('TYPES:', '\n*')),
          inReport('START-OF-SELECTION 안, 집계가 끝난 뒤')('고객별 BOOKCNT가 채워졌는지 확인한 뒤 GT_OUTPUT을 다시 읽는 LOOP를 만드세요.', 'LOOP AT gt_output INTO gs_output.\n  " 등급 결정\nENDLOOP.'),
          inReport('두 번째 LOOP 안')('10건 초과는 P, 4건 이하는 S로 지정하세요.', part('IF gs_output', '\n  ELSE.') + '\nENDIF.'),
          inReport('ELSEIF 다음, ENDIF 앞')('두 조건에 해당하지 않는 5~10건은 G를 넣으세요.', part('ELSE.', 'ENDIF.')),
          inReport('ENDIF 다음, ENDLOOP 앞')('등급을 담은 GS_OUTPUT을 같은 행에 반영하세요.', part('MODIFY', 'ENDLOOP.')),
          run('건수가 4, 5, 10, 11인 행을 비교하세요.', '', '차례로 S, G, G, P가 표시돼요.')
        ];
      case 'aggregate':
        return [
          declare('출력 행에 전체 및 분기별 건수 칸을 두세요. 고객과 예약을 따로 읽을 두 Internal Table도 준비하세요.', part('TYPES:', 'SELECT id')),
          select('고객과 예약을 따로 읽으세요. SBOOK에 데이터가 있는 연도로 시작일과 종료일을 바꾸세요.', part('SELECT id', 'LOOP AT')),
          inReport('두 SELECT 아래')('고객이 바뀔 때마다 GS_OUTPUT을 비우고 ID와 이름을 넣으세요.', part('LOOP AT', 'LOOP AT gt_bookings') + '\nENDLOOP.'),
          inReport('고객 LOOP 안, 이름을 넣은 뒤')('현재 고객의 예약만 읽도록 안쪽 LOOP에 WHERE를 넣으세요.', part('LOOP AT gt_bookings', 'ADD 1') + '\nENDLOOP.'),
          inReport('안쪽 LOOP의 WHERE 문 다음')('조건에 맞는 예약이 나올 때마다 전체 건수에 1을 더하세요.', part('ADD 1', 'CASE ')),
          inReport('ADD 다음, 안쪽 ENDLOOP 앞')('FLDATE에서 월 두 자리를 읽어 한 분기에만 1을 더하세요.', part('CASE ', 'ENDLOOP.')),
          inReport('안쪽과 바깥쪽 ENDLOOP 사이')('예약을 전부 더한 뒤 고객당 한 번만 결과를 추가하세요.', part('APPEND', 'ENDLOOP.')),
          run('Debugger에서 고객 한 명의 BOOKCNT와 Q1부터 Q4까지의 합을 비교하세요.', '', '예약이 없으면 다섯 칸 모두 0이고, 있으면 네 분기의 합이 BOOKCNT예요.')
        ];
      case 'collect':
        return [
          declare('고객별로 모으므로 ID만 키로 정하세요. 이미 선언한 GT_OUTPUT이 있다면 행 타입과 키를 확인하세요.', 'TYPES: BEGIN OF ts_output,\n         id TYPE scustom-id,\n         mileage TYPE p LENGTH 8 DECIMALS 3,\n         book_cnt TYPE i,\n         q1 TYPE i, q2 TYPE i, q3 TYPE i, q4 TYPE i,\n       END OF ts_output.\nDATA gt_output TYPE STANDARD TABLE OF ts_output WITH KEY id.\nDATA gs_output LIKE LINE OF gt_output.'),
          declare('ID 외의 필드는 숫자만 두세요. 원본 GT_DATA와 GS_DATA에는 예약별 ID, FLDATE, MI로 변환한 MILEAGE가 필요해요.'),
          inReport('START-OF-SELECTION 안, 예약별 거리 변환 후')('예약을 한 건씩 읽고 GS_OUTPUT을 비운 뒤 고객 ID를 넣으세요.', part('LOOP AT', 'gs_output-mileage') + '\nENDLOOP.'),
          inReport('LOOP 안, ID를 넣은 뒤')('이번 예약의 MI 값과 1건을 넣으세요. 합계는 COLLECT가 계산해요.', part('gs_output-mileage', 'COLLECT')),
          inReport('LOOP 안, 건수를 넣은 뒤')('분기별 건수가 필요하면 날짜의 월에 맞는 칸에만 1을 넣으세요.', "CASE gs_data-fldate+4(2).\n  WHEN '01' OR '02' OR '03'. gs_output-q1 = 1.\n  WHEN '04' OR '05' OR '06'. gs_output-q2 = 1.\n  WHEN '07' OR '08' OR '09'. gs_output-q3 = 1.\n  WHEN '10' OR '11' OR '12'. gs_output-q4 = 1.\nENDCASE."),
          inReport('LOOP 안, ENDLOOP 바로 앞')('완성한 예약 한 건을 GT_OUTPUT에 합치세요. 같은 행에 APPEND를 또 실행하면 중복돼요.', part('COLLECT', 'ENDLOOP.')),
          inReport('예약 LOOP의 ENDLOOP 다음')('등급은 별도 결과 행에 넣으세요. COLLECT로 더하는 행에는 문자형 등급 필드를 넣지 마세요.'),
          run('예약 두 건인 고객을 골라 Debugger에서 GT_OUTPUT을 확인하세요.', '', '그 ID는 한 행만 있고 BOOK_CNT는 2예요.')
        ];
      case 'api':
        return [
          titled('UNIT_CONVERSION_SIMPLE의 Interface를 열었나요?', inReport('START-OF-SELECTION 아래')('Pattern(Ctrl + F6) → CALL FUNCTION에서 UNIT_CONVERSION_SIMPLE을 넣고 Continue를 누르세요. 삽입된 호출문의 UNIT_CONVERSION_SIMPLE을 더블클릭하세요.')),
          at('Function Builder · UNIT_CONVERSION_SIMPLE → Interface')('Import와 Export에서 INPUT, UNIT_IN, UNIT_OUT, OUTPUT의 타입을 확인하세요. F8로 KM에서 MI 변환을 시험한 뒤 F3로 Report에 돌아오세요.'),
          declare('원본 행에 SPFLI의 DISTANCE와 DISTID를 넣고 결과 행에는 변환한 MILES를 준비하세요.', part('TYPES:', 'DATA gv_miles')),
          declare('변환한 값을 임시로 받을 GV_MILES를 선언하세요.', part('DATA gv_miles', '\n*')),
          inReport('START-OF-SELECTION 안, 노선 조회 후')('GT_ROUTES가 비어 있으면 먼저 조회하세요. 이미 MI인 값은 그대로 쓰고 나머지만 ELSE에서 변환하세요.', "SELECT carrid connid distance distid FROM spfli\n  INTO CORRESPONDING FIELDS OF TABLE gt_routes.\nLOOP AT gt_routes INTO gs_route.\n  CLEAR: gs_output, gv_miles.\n  IF gs_route-distid = 'MI'.\n    gv_miles = gs_route-distance.\n  ELSE.\n    \" 단위 변환\n  ENDIF.\nENDLOOP."),
          inReport('LOOP 안, ELSE와 ENDIF 사이')('앞에서 삽입한 호출문을 잘라 이곳으로 옮기세요. 아래처럼 원본 거리와 단위를 연결하고 UNIT_OUT을 MI로 정하세요.', part('CALL FUNCTION', 'IF sy-subrc'), '호출문이 LOOP 안에 한 번만 있어요.'),
          inReport('CALL FUNCTION 바로 아래')('OUTPUT이 GV_MILES에 연결됐는지 확인하세요. 호출에 실패하면 CONTINUE로 다음 행으로 넘어가세요.', 'IF sy-subrc <> 0.\n  CONTINUE.\nENDIF.'),
          inReport('단위 검사 IF의 ENDIF 다음, ENDLOOP 앞')('MI였거나 변환에 성공한 행만 결과에 추가하세요.', part('gs_output-carrid =', 'ENDIF.'))
        ];
      case 'salv':
        return [
          declare('이미 조회한 GT_OUTPUT을 쓰세요. 따로 연습한다면 아래처럼 SCARR로 항공사 목록을 준비하세요.', 'DATA gt_output TYPE TABLE OF scarr.'),
          declare('GT_OUTPUT 아래에 표를 제어할 GO_SALV를 선언하세요.', 'DATA go_salv TYPE REF TO cl_salv_table.'),
          declare('GO_SALV 아래에 열 목록을 받을 GO_COLUMNS를 추가하세요.', 'DATA go_columns TYPE REF TO cl_salv_columns.'),
          inReport('START-OF-SELECTION 안, 마지막 ENDLOOP 다음')('GT_OUTPUT이 채워졌는지 확인하세요. SCARR로 따로 연습하는 경우에만 아래 조회를 추가하세요.', 'SELECT * FROM scarr INTO TABLE gt_output.'),
          inReport('START-OF-SELECTION 안, 결과가 완성된 뒤')('LOOP 밖에 TRY를 두고 FACTORY의 T_TABLE에 GT_OUTPUT을 연결하세요.', part('TRY.', 'go_columns =') + '\n  ' + part('CATCH')),
          inReport('FACTORY의 IMPORTING')('R_SALV_TABLE 오른쪽에 GO_SALV가 있는지 확인하세요. 이후 이 참조로 열을 조정해요.'),
          inReport('FACTORY 호출 직후, CATCH 앞')('열 목록을 받아 내용에 맞춰 너비를 조정하세요.', part('go_columns =', 'go_salv->display')),
          inReport('SET_OPTIMIZE 다음, CATCH 앞')('표를 한 번만 표시하세요. DISPLAY는 LOOP 밖에 있어야 해요.', part('go_salv->display', 'CATCH')),
          inReport('TRY 끝, ENDTRY 앞')('앞에서 넣은 CATCH CX_SALV_MSG 안에 오류 메시지가 있는지 확인하세요.', '', 'F8을 누르면 GT_OUTPUT이 한 번에 한 표로 보여요.')
        ];
      default:
        return null;
    }
  }

  // Only combine authored checks for the same stage. Keep their original
  // storage keys, including the questions used by older exam checklists.
  const lessonKeys = Object.fromEntries(Object.entries(outlines).map(([id, groups]) =>
    [id, groups.flatMap(([, ...keys]) => keys)]));
  const rangeChecks = new Map([
    ['options', lessonKeys.options[2]], ['no-extension', lessonKeys['no-extension'][2]],
    ['ranges', lessonKeys.ranges[3]], ['radio', lessonKeys.radio[6]],
    ['no-intervals', 'whereIn'], ['single-option', 'whereIn']
  ]);
  function reportTaskID(topicId, key, plan) {
    const combined = plan?.steps?.get(topicId + ':' + key)?.id;
    if (combined || plan?.program !== 'report' || !plan.ids) return combined;
    // Calculations can require separate example queries. The final planner
    // still needs just one WHERE IN hint for the selected range conditions.
    if (key && rangeChecks.get(topicId) === key) {
      for (const id of rangeChecks.keys()) {
        if (id !== topicId && plan.ids.has(id)) return 'report:range-filter';
      }
    }
  }
  function reportPlan(ids) {
    const has = id => ids.has(id);
    const lessons = window.CodeWikiExamGuidance?.topics;
    const dates = ['options', 'no-extension', 'initial', 'required'].some(has);
    const carriers = ['no-intervals', 'single-option'].some(has);
    const carrierConflict = has('no-intervals') && has('single-option');
    const producer = ['aggregate', 'collect', 'calculate', 'condition', 'api', 'domain', 'lookup',
      'join', 'sum', 'options', 'parameter', 'parameter-like', 'no-extension', 'no-intervals',
      'single-option', 'year', 'ranges', 'radio', 'select'].find(has);
    const table = producer === 'join' ? 'GT_DATA' : producer === 'sum' ? 'GT_COUNT' : 'GT_OUTPUT';
    const building = has('report-start') && (!!producer || ['salv', 'initial', 'required', 'length', 'data', 'output', 'view', 'structure', 'screen-report'].some(has)
      || !!lessons?.some(topic => has(topic.id) && topic.source === 'wiki-auto' && topic.course !== 'BC410'));
    const plan = { ids, producer, table, dates, building, display: has('salv'), warnings: [], steps: new Map() };
    const { warnings, steps } = plan;
    function bind(name, detail, ...members) {
      const keys = members.filter(([id]) => has(id)).flatMap(([id, ...checks]) =>
        checks.map(key => id + ':' + (typeof key === 'number' ? lessonKeys[id][key] : key)));
      const entry = { id: keys.length > 1 ? 'report:' + name : undefined, detail };
      for (const key of keys) steps.set(key, entry);
    }
    if (carrierConflict) {
      warnings.push('같은 입력칸의 Multiple Selection 버튼을 남길지 숨길지 정하고 한 가지만 선택하세요.');
    }
    if (has('required') && has('length')) {
      bind('validation', titled('날짜와 이름을 같은 Event에서 검사했나요?',
        validate('AT SELECTION-SCREEN을 한 번만 쓰세요. 날짜가 빠졌는지 확인한 뒤 입력한 이름이 3자 이상인지 검사하세요.',
          "AT SELECTION-SCREEN.\n  READ TABLE so_fdt INDEX 1.\n  IF sy-subrc <> 0.\n    MESSAGE '날짜를 입력하세요.' TYPE 'E'.\n  ENDIF.\n  IF pa_name IS NOT INITIAL AND strlen( pa_name ) < 3.\n    MESSAGE '3자 이상 입력하세요.' TYPE 'E'.\n  ENDIF.")),
        ['required', 1, 2], ['length', 2, 3]);
    }
    const example = (id, index) => reportStep(lessons.find(t => t.id === id), { key: lessonKeys[id][index] });
    const filters = [...rangeChecks.keys(), 'parameter'];
    const queries = [...filters, 'join', 'sum', 'parameter-like', 'select'].filter(has);
    const calculations = ['aggregate', 'collect', 'calculate', 'condition', 'api', 'domain', 'lookup', 'year'].filter(has);
    const graded = has('aggregate') && has('condition');
    const bookingDates = has('aggregate') && dates && queries.every(id => ['options', 'no-extension', 'select'].includes(id));
    if (lessons && ['aggregate', 'collect', 'calculate', 'condition', 'api'].includes(producer) &&
        (graded || has('output') || has('salv') || bookingDates)) {
      const index = producer === 'api' ? 2 : 0;
      const original = example(producer, index);
      const detail = graded ? declare('TS_OUTPUT에 전체 건수, 분기별 건수, 등급을 함께 선언하세요. 고객과 예약은 각각 별도 Internal Table로 받으세요.',
        original.code.replace('bookcnt TYPE i,', 'bookcnt TYPE i, grade TYPE c LENGTH 1,')) : original;
      bind('declarations', titled(graded ? '고객별 건수와 등급을 한 행에 담을 수 있나요?' : '계산에 필요한 필드를 GT_OUTPUT에 준비했나요?', detail),
        [producer, index], ...(graded ? [['condition', 0]] : []), ['output', 0, 1, 2, 3], ['salv', 0], ...(bookingDates ? [['select', 1]] : []));
    }
    if (lessons && has('output') && producer === 'domain') {
      const original = example('domain', 0);
      const [type, data] = original.code.split('DATA gt_output');
      bind('source', { ...original, code: type.trim() }, ['domain', 0]);
      bind('declarations', titled('설명과 코드를 함께 담을 GT_OUTPUT을 선언했나요?',
        declare('앞서 만든 TS_OUTPUT을 행 타입으로 사용하세요.', 'DATA gt_output' + data)),
        ['output', 0, 1, 2, 3], ['salv', 0]);
    }
    if (lessons && has('output') && producer === 'year') {
      const original = example('year', 2);
      bind('declarations', titled('연도별 조회에 쓸 날짜와 GT_OUTPUT을 준비했나요?',
        declare(original.instruction, original.code + '\nDATA gs_output LIKE LINE OF gt_output.')),
        ['year', 2], ['output', 0, 1, 2, 3], ['salv', 0]);
    }
    if (calculations.length && ((queries.length && !bookingDates) || calculations.length > (graded ? 2 : 1))) {
      warnings.push('조회와 계산에 필요한 필드가 다르면 요구사항에서 원본과 결과의 행 타입을 각각 확인하세요.');
    }
    if (has('join') && has('sum')) {
      warnings.push('JOIN과 집계를 함께 쓸 때는 결과 한 행을 구분할 기준을 먼저 정하세요.');
    }
    if (has('year') && (has('initial') || has('required'))) {
      warnings.push('연도를 입력받아 날짜로 바꾸는지, 날짜를 직접 입력받는지 확인하세요.');
    }
    const join = has('join');
    const count = has('sum') && !join;
    const flight = !join && (dates || count || ['parameter', 'ranges', 'radio'].some(has));
    const customer = !join && !flight && !carriers;
    const like = has('parameter-like') && (customer || join);
    if (has('parameter-like') && !like) {
      warnings.push('부분 검색과 다른 조건이 서로 다른 Table에 있으면 두 Table을 연결할 키를 확인하세요.');
    }
    const range = has('no-extension') ? 'SELECT-OPTIONS so_fdt FOR gv_fdt NO-EXTENSION.' : dateRange;
    const dateTest = () => bind('date-test', run('Selection Screen에서 SO_FDT에 시작일과 종료일을 넣으세요.', '', '날짜 두 칸은 보이고 Multiple Selection 버튼은 없어요.'), ['no-extension', 3]);
    if (bookingDates && lessons) {
      const ref = 'DATA gv_fdt TYPE sbook-fldate.';
      bind('source', titled('예약일 필드를 확인했나요?', declare('아래 구문을 쓰고 SBOOK을 더블클릭하세요. Fields에서 FLDATE를 확인하고 F3로 돌아오세요.', ref)), ['select', 0]);
      const input = [!has('select') && ref, has('initial') && 'DATA gv_year TYPE n LENGTH 4.', range].filter(Boolean);
      bind('date-input', titled('집계 기간을 받을 SO_FDT를 준비했나요?', declare('SBOOK-FLDATE를 참조하는 GV_FDT 아래에 날짜 입력칸을 한 번만 선언하세요.', input.join('\n'))),
        ['initial', 0], ['required', 0], ['options', 0, 1], ['no-extension', 0, 1]);
      dateTest();
      const sql = example('aggregate', 1).code.replace(/WHERE fldate BETWEEN [^.]+\./, 'WHERE fldate IN so_fdt.');
      bind('query', titled('선택한 기간의 예약을 조회했나요?', select('고객 목록을 읽고 SBOOK에서 입력한 날짜에 해당하는 예약만 GT_BOOKINGS에 담으세요.', sql)),
        ['aggregate', 1], ['options', 2], ['no-extension', 2], ['select', 2, 3]);
      bind('select-test', titled('예약일이 입력한 기간 안에 있나요?', run('F8로 실행한 뒤 Debugger에서 GT_BOOKINGS의 FLDATE를 SO_FDT와 비교하세요.')), ['select', 4]);
    } else if (has('initial') && has('required') && (!queries.length || calculations.length)) {
      bind('date-input', titled('기본 기간과 필수 검사에 쓸 날짜 입력칸을 준비했나요?',
        declare('SO_FDT를 한 번 선언하고 기본 연도를 담을 GV_YEAR를 추가하세요.', dateInput + '\nDATA gv_year TYPE n LENGTH 4.')), ['initial', 0], ['required', 0]);
    }
    if (!producer && has('output') && has('salv')) {
      bind('declarations', titled('표에 표시할 항공사 목록과 한 행을 선언했나요?',
        declare('SCARR를 기준으로 결과를 담을 GT_OUTPUT과 한 행을 담을 GS_OUTPUT을 준비하세요.',
          'DATA gt_output TYPE TABLE OF scarr.\nDATA gs_output LIKE LINE OF gt_output.')), ['output', 0, 1, 2, 3], ['salv', 0]);
    }
    if (!queries.length || calculations.length || !lessons) return plan;
    const participants = [...queries, 'salv', 'output', 'initial', 'required'];
    if (join) participants.push('data');
    if (like) participants.push('length');
    if (participants.filter(has).length < 2 || (has('parameter-like') && !like)) return plan;

    const source = join ? 'sbook' : flight ? 'sflight' : customer ? 'scustom' : 'scarr';
    const idInput = join || (customer && has('select'));
    const declarations = [], predicates = [];
    const airline = carriers || ['parameter', 'ranges', 'radio'].some(has);
    const field = name => (join ? 'b~' : '') + name;
    if (join) {
      bind('source', titled('고객과 예약을 연결할 두 필드를 확인했나요?', example('join', 0)), ['join', 0], ['select', 0]);
      const type = example('join', 1).code.split('SELECT-OPTIONS')[0].trim();
      declarations.push(airline ? type.replace('END OF ts_data.', 'carrid TYPE sbook-carrid,\n       END OF ts_data.') : type);
      if (has('data')) declarations.push('DATA gs_data LIKE LINE OF gt_data.');
    } else {
      if (has('select') && !customer) {
        const ref = dates ? dateField : 'DATA gv_carr TYPE ' + source + '-carrid.';
        const db = source.toUpperCase();
        bind('source', titled(db + '에서 조건에 쓸 필드를 확인했나요?',
          declare('아래 선언을 쓰고 ' + db + '를 더블클릭하세요. Fields에서 ' + (dates ? 'FLDATE' : 'CARRID') + '의 타입을 확인한 뒤 F3로 돌아오세요.', ref)),
          ['select', 0], ...(!dates ? [['ranges', 0]] : []));
      }
      if (count) declarations.push(example('sum', 1).code);
      else declarations.push('DATA gt_output TYPE TABLE OF ' + source + '.');
      if (has('output')) declarations.push('DATA gs_output LIKE LINE OF ' + table.toLowerCase() + '.');
    }
    if (idInput) {
      declarations.push('SELECT-OPTIONS so_id FOR gv_id.');
      predicates.push((join ? 'a~' : '') + 'id IN so_id');
    }
    if (join || dates) {
      if (!join && !has('select')) declarations.push(dateField);
      if (has('initial')) declarations.push('DATA gv_year TYPE n LENGTH 4.');
      declarations.push(range);
      predicates.push(field('fldate') + ' IN so_fdt');
      dateTest();
    }
    if (has('parameter')) {
      declarations.push('PARAMETERS pa_carr TYPE ' + source + '-carrid OBLIGATORY.');
      predicates.push(field('carrid') + ' = pa_carr');
    }
    if (carriers) {
      if (!has('ranges') && (join || !has('select') || dates)) declarations.push('DATA gv_carr TYPE ' + source + '-carrid.');
      declarations.push('SELECT-OPTIONS so_carr FOR gv_carr NO INTERVALS' + (has('single-option') && !carrierConflict ? ' NO-EXTENSION.' : '.'));
      predicates.push(field('carrid') + ' IN so_carr');
    }
    if (has('ranges')) {
      declarations.push('RANGES gr_carr FOR gv_carr.');
      predicates.push(field('carrid') + ' IN gr_carr');
    }
    if (has('radio')) {
      declarations.push('DATA rt_carr TYPE RANGE OF ' + source + '-carrid.\nDATA rs_carr LIKE LINE OF rt_carr.');
      predicates.push(field('carrid') + ' IN rt_carr');
    }
    if (like) {
      declarations.push('DATA gv_name TYPE string.', 'PARAMETERS pa_name TYPE scustom-name.');
      predicates.push((join ? 'a~' : '') + 'name LIKE gv_name');
    }
    if (join) predicates.push("b~cancelled <> 'X'");
    const inputs = declarations.filter(line => /^(SELECT-OPTIONS|PARAMETERS|RANGES)/.test(line))
      .map(line => line.split(' ')[1].toUpperCase());
    const fields = inputs.length > 2 ? '검색 조건' : inputs.join(' · ');
    const title = fields ? fields + ' 및 ' + table + ' 선언을 마쳤나요?' : table + '의 행 타입을 정했나요?';
    const position = join ? '앞에서 선언한 GV_ID와 GV_FDT 바로 아래에 작성하세요.'
      : dates && has('select') ? '앞에서 선언한 GV_FDT 바로 아래에 작성하고 SO_FDT의 FOR에 GV_FDT를 연결하세요.'
      : 'REPORT 아래에 다음 선언을 추가하세요.';
    bind('declarations', titled(title, declare(position + ' 이미 있는 선언은 해당 줄을 수정하세요.', declarations.join('\n'))),
      ['options', 0, 1], ['initial', 0], ['required', 0], ['no-extension', 0, 1], ['select', 1], ['join', 1],
      ['parameter', 0], ['ranges', 1], ['radio', 2], ['parameter-like', 0], ['salv', 0],
      ['no-intervals', 'soCarr', 'noIntervals', ...(carrierConflict ? [] : ['keepMultiple'])],
      ['single-option', 'soCarr', 'noIntervals', ...(carrierConflict ? [] : ['hideMultiple'])],
      ...(count ? [['sum', 1]] : []), ...(like ? [['length', 0]] : []),
      ...(join ? [['data', 0, 1, 2, 3]] : [['output', 0, 1, 2, 3]]));
    const query = join ? example('join', 2).code.slice(0, -1).replace('b~fldate', airline ? 'b~fldate b~carrid' : 'b~fldate')
      : count ? 'SELECT carrid COUNT( * ) FROM sflight\n  INTO TABLE gt_count'
      : idInput ? example('select', 2).code.slice(0, -1)
      : 'SELECT * FROM ' + source + '\n  INTO TABLE gt_output';
    const where = predicates.length ? '\n  WHERE ' + predicates.join('\n    AND ') : '';
    const sql = query + where + (count ? '\n  GROUP BY carrid' : '') + '.';
    bind('query', titled('조회 조건을 한 SELECT에 모아 ' + table + '에 담았나요?',
      select('기존 조회문을 아래 한 문장으로 맞추세요. ' + (join ? '고객과 예약을 연결하고 취소한 예약은 제외하세요.' :
        count ? '조건에 맞는 항공편을 항공사별로 세세요.' : '조건별로 SELECT를 다시 쓰면 앞의 결과가 사라져요.'), sql)),
      ...rangeChecks, ['select', 2, 3], ['join', 2, 3], ['parameter', 2], ['parameter-like', 3],
      ...(count ? [['sum', 2]] : []));
    if (has('select') && !customer) {
      bind('select-test', titled('조건에 맞는 행만 ' + table + '에 담겼나요?',
        run('조건을 바꿔 F8로 두 번 실행하세요. ' + (plan.display ? '표에서' : 'Debugger에서 ' + table + '을 열고') + ' 결과가 바뀌는지 확인하세요.')), ['select', 4]);
    }
    if (join) {
      bind('name-test', run('고객 이름의 일부를 PA_NAME에 넣고 F8로 실행하세요.', '', 'GT_DATA의 NAME에 입력한 글자가 포함돼요.'), ['parameter-like', 4]);
    }
    if (join || count) {
      bind('carrier-test', run('Multiple Selection에 AA와 LH를 한 줄씩 넣고 F8로 실행하세요.', '', table + '의 CARRID에는 AA와 LH만 남아요.'), ['no-intervals', 'checkMany']);
      bind('radio-test', run('전체, AA, LH를 한 번씩 선택해 실행하세요.', '', table + '의 CARRID가 선택한 조건에 맞아요.'), ['radio', 7]);
    }
    return plan;
  }

  function resultCheck(topic, plan) {
    if (topic.id === 'salv') {
      const table = plan?.table || 'GT_OUTPUT';
      return titled(`F8로 실행했을 때 ${table}과 같은 행이 표에 표시되나요?`,
        run(`저장하고 Syntax Check와 Activate를 마친 뒤 F8을 누르세요. 표의 첫 행과 마지막 행을 ${table}과 비교하세요.`));
    }
    if (topic.id === 'options' && plan?.producer === 'aggregate') {
      return run('조회 직후에 Breakpoint를 걸고 F8로 실행하세요. GT_BOOKINGS의 FLDATE가 SO_FDT 안에 있는지 확인한 다음 Breakpoint를 해제하세요.');
    }
    const table = topic.id === 'sum' ? 'GT_COUNT' : plan?.table || 'GT_OUTPUT';
    if (plan?.display && table === plan.table) {
      return run(topic.id === 'options' && table !== 'GT_COUNT' ? '데이터가 있는 날짜 하루와 일주일을 각각 입력해 F8로 실행하세요. 표의 FLDATE가 입력한 구간 안에 있는지 확인하세요.'
        : `F8로 실행해 표의 결과를 ${table}에 넣은 값과 비교하세요.`);
    }
    return inReport('ABAP Editor → Debugger')(
      `Syntax Check와 Activate를 마치세요. ${table}을 채우는 문장에 Breakpoint를 걸고 F8로 실행하세요. 멈추면 F6으로 한 줄 실행한 뒤 ${table}을 더블클릭하세요.`,
      '', '확인이 끝나면 Breakpoint를 해제하세요.');
  }

  function reportStep(topic, task, stage, plan) {
    if (!topic || topic.source === 'wiki-auto' || topic.id.startsWith('screen') || stage === 16) return null;
    if (task.key === 'reportVerify') return resultCheck(topic, plan);
    if (task.key === 'reportName' && (plan?.building || topic.id !== 'report-start')) {
      const open = plan?.building ? '' : '작업할 Report를 여세요. 없으면 SE80에서 Package 우클릭 → Create → Program으로 과제에 맞는 Executable Program을 만드세요. ';
      return titled('REPORT 문 아래에 START-OF-SELECTION이 있나요?', inReport('ABAP Editor · REPORT 문 바로 아래')(
        open + '자동으로 생성된 REPORT 문과 Program 이름은 그대로 두세요. START-OF-SELECTION이 없을 때만 아래 한 줄을 추가하세요.',
        'START-OF-SELECTION.', '선언은 REPORT와 START-OF-SELECTION 사이에, 조회와 계산은 START-OF-SELECTION 아래에 작성하세요.'));
    }
    if (plan?.building && task.key === 'reportRun') {
      const check = plan.display ? '출력 표의 첫 행과 마지막 행을 ' + plan.table + '의 값과 비교하세요.'
        : plan.producer ? 'Debugger에서 조회와 계산이 끝난 뒤 ' + plan.table + '의 행을 확인하세요.'
        : plan.dates || plan.ids.has('length') ? 'Selection Screen에 만든 입력칸과 입력 검사를 확인하세요.'
        : '아직 출력 코드가 없다면 실행 오류 없이 끝나는지 확인하세요.';
      return titled('완성한 Report를 실행해 결과를 확인했나요?', run('Activate한 Program에서 F8을 누르세요. ' + check));
    }
    const composed = plan?.steps?.get(topic.id + ':' + task.key);
    if (composed) return composed.detail;
    if (!reportLessons.has(topic)) {
      const details = reportInstructions(topic);
      if (!details) return null;
      const keys = topic.groups.flatMap(group => Object.keys(group.checks))
        .filter(key => key !== 'reportName' || topic.id === 'report-start');
      reportLessons.set(topic, new Map(keys.map((key, index) => [key, details[index]])));
    }
    const detail = reportLessons.get(topic).get(task.key);
    if (!detail || !plan) return detail || null;
    // Dictionary exercises use temporary declarations. Keep these out of
    // the live result table when a query or calculation is already present.
    if (topic.id === 'structure' && (plan.producer || plan.display || plan.ids?.has('output'))) {
      const rename = str => str.replaceAll('GT_OUTPUT', 'GT_STRUCTURE').replaceAll('GS_OUTPUT', 'GS_STRUCTURE');
      return { ...detail, instruction: rename(detail.instruction),
        code: detail.code.replaceAll('gt_output', 'gt_structure').replaceAll('gs_output', 'gs_structure') };
    }
    if (topic.id === 'view' && plan.ids?.has('aggregate')) {
      return { ...detail, code: detail.code.replace(/\b(g[st])_(bookings?|customer)\b/g, '$1_view_$2') };
    }
    if (topic.id !== 'salv' || !plan.producer) return detail;
    const { table } = plan;
    if (stage === 2 && task.text.startsWith('표에')) {
      return titled(`출력할 ${table}의 열을 확인했나요?`, declare(`선언부에서 앞서 준비한 ${table}의 행 타입을 확인하세요. 같은 이름을 다시 선언하지 마세요.`));
    }
    if (stage === 8 && task.text.startsWith('출력용')) {
      return titled(`${table}에 결과를 모두 담았나요?`, select(`기존 조회와 계산이 끝나는 위치를 찾으세요. LOOP가 있으면 마지막 ENDLOOP 아래에 출력 코드를 작성하세요. ${table}을 다시 조회할 필요는 없어요.`));
    }
    const rename = str => str.replaceAll('GT_OUTPUT을', table + (table === 'GT_OUTPUT' ? '을' : '를')).replaceAll('GT_OUTPUT', table);
    return { ...detail, title: rename(detail.title || task.text),
      instruction: rename(detail.instruction),
      code: detail.code.replaceAll('gt_output', table.toLowerCase()) };
  }
  // Planner hints are independent of lesson examples. A saved question can
  // still carry a sample name, so never use it as the displayed hint.
  function hint(title, where, instruction, syntax) {
    return syntax ? { title, where, instruction, syntax } : { title, where, instruction };
  }
  const hintAt = where => (title, instruction, syntax) => hint(title, where, instruction, syntax);
  const declarationPlace = 'REPORT 아래 · 첫 Event 앞';
  const declaration = hintAt(declarationPlace);
  const beforeQuery = hintAt('START-OF-SELECTION · SELECT 앞');
  const queryHint = hintAt('START-OF-SELECTION · SELECT 문');
  const filterHint = hintAt('SELECT · WHERE 조건');
  const validation = hintAt('AT SELECTION-SCREEN · 입력 검사');
  const checkRun = hintAt('Activate 후 F8 · 실행 결과');
  // The Screen version works with the Grid's existing output table.
  const screenDomain = {
    groups: [
      { title: 'SE11 · Domain 확인', checks: { domainName: 'Value Range에서 코드와 설명을 확인했나요?' } },
      { title: '선언부 · TOP', checks: { domainFields: '코드 옆에 설명을 담을 필드와 DD07V 목록을 선언했나요?' } },
      { title: 'F01 · GET_DATA', checks: {
        domainValues: 'LOOP 전에 설명 목록을 한 번 받았나요?',
        domainLookup: '각 코드에 맞는 설명만 GT_DATA에 반영했나요?'
      } },
      { title: 'ALV Grid · 열 표시', checks: {
        domainCatalog: '코드와 설명 열의 위치를 지정했나요?',
        domainDisplay: '최초 표시할 때 GT_FCAT을 전달했나요?'
      } },
      { title: '실행 · 결과 확인', checks: { domainCheck: '코드가 유지되고 바로 옆에 설명이 보이나요?' } }
    ],
    wikiPlacement: { domainCatalog: { stage: 13 }, domainDisplay: { stage: 13 } },
    hints: {
      domainName: hint('Domain 이름 확인', 'SE11 · Table → Data Element → Domain', 'Value Range에서 표시할 코드와 설명을 확인하세요.'),
      domainFields: hint('설명 열과 목록 선언', 'TOP Include · 선언부', '코드 옆에 설명 열을 추가하고 설명 목록과 Work Area를 선언하세요.'),
      domainValues: hint('Fixed Values 읽기', 'F01 · GET_DATA · LOOP 전', 'Domain 이름을 넘기고 설명 목록과 SY-SUBRC를 확인하세요.'),
      domainLookup: hint('현재 코드의 설명 채우기', 'F01 · GET_DATA · LOOP 안', '설명을 비운 뒤 현재 코드로 찾은 설명만 MODIFY로 반영하세요.'),
      domainCatalog: hint('코드와 설명 나란히 배치', 'F01 · SET_FIELDCATALOG', '두 열의 FIELDNAME을 출력 필드에 맞추고 COL_POS를 연속으로 지정하세요.'),
      domainDisplay: hint('Field Catalog 연결', 'O01 · INIT_ALV', '최초 표시 전에 Field Catalog를 채우고 IT_FIELDCATALOG에 넘기세요.'),
      domainCheck: hint('코드와 설명 확인', '조회 후 · ALV Grid', '코드가 다른 두 행을 비교하고 일치하는 값이 없는 행의 설명은 비었는지 확인하세요.')
    }
  };
  const checkInput = hintAt('F8 · Selection Screen');
  const fieldType = 'DATA <변수> TYPE <Table>-<필드>.';
  const rangeSyntax = 'SELECT-OPTIONS <조건> FOR <참조 변수>.';
  const rangeInput = 'DATA <참조 변수> TYPE <Table>-<필드>.\n' + rangeSyntax;
  const tableSyntax = 'DATA <목록> TYPE TABLE OF <행 타입>.';
  const workSyntax = 'DATA <한 행> LIKE LINE OF <목록>.';
  const rangeFilter = filterHint('WHERE에 IN 조건 적용', '과제에서 지정한 필드와 입력한 조건 목록을 IN으로 비교하세요.', 'WHERE <필드> IN <조건>.');
  const reportHeader = hint('START-OF-SELECTION 준비', 'ABAP Editor · REPORT 문 바로 아래',
    '자동 생성된 REPORT 문은 그대로 두고 START-OF-SELECTION이 없을 때만 추가하세요.');
  const restrictedInput = {
    soCarr: declaration('SELECT-OPTIONS 선언', '지정된 입력 필드와 같은 타입으로 참조 변수를 선언하고 FOR 뒤에 연결하세요.', rangeInput),
    noIntervals: hint('NO INTERVALS로 HIGH 숨기기', 'SELECT-OPTIONS · 마침표 앞', '한 칸만 보일 입력 항목에 NO INTERVALS를 추가하세요.'),
    whereIn: rangeFilter
  };
  const taskHints = {
    'report-start': {
      reportPackage: hint('Program 생성 시작', 'SE80 · Repository Browser', '과제의 Package를 우클릭해 Create → Program을 선택하세요.'),
      reportType: hint('Program 이름과 Type 지정', 'Create Program → Attributes', '과제의 이름과 Title을 입력하고 Type에서 Executable Program을 선택하세요.'),
      reportSave: hint('Package와 Request 확인', 'Save · Package와 Change Request', '지정된 Package와 Workbench Request를 선택해 저장하세요.'),
      reportCheck: hint('Syntax Check와 Activate', 'ABAP Editor · 작성한 코드', 'Ctrl + S로 저장하고 Ctrl + F2로 검사한 뒤 오류가 없으면 Ctrl + F3을 누르세요.'),
      reportRun: checkRun('Report 실행', 'F8로 실행해 요구사항에 적힌 동작과 실제 결과를 비교하세요.')
    },
    'single-option': {
      ...restrictedInput,
      hideMultiple: hint('NO-EXTENSION 적용', 'SELECT-OPTIONS · NO INTERVALS 뒤', '값 하나만 받도록 같은 문장에 NO-EXTENSION을 추가하세요.'),
      checkSingle: checkInput('단일 값 입력 확인', 'HIGH 입력칸과 Multiple Selection 버튼이 모두 숨겨졌는지 확인하세요.')
    },
    'no-intervals': {
      ...restrictedInput,
      keepMultiple: hint('Multiple Selection 허용', 'SELECT-OPTIONS · NO INTERVALS 뒤', '여러 값을 추가할 수 있도록 NO-EXTENSION이 있으면 빼세요.'),
      checkMany: checkInput('Multiple Selection 결과 확인', 'Multiple Selection에 값을 한 줄씩 추가한 뒤 조회 결과를 비교하세요.')
    },
    options: [
      declaration('FOR에 쓸 변수 선언', '범위를 입력받을 항목과 같은 타입으로 참조 변수를 선언하세요.', fieldType),
      declaration('SELECT-OPTIONS 선언', 'SELECT-OPTIONS의 FOR 뒤에 방금 선언한 참조 변수를 넣으세요.', rangeSyntax),
      rangeFilter
    ],
    'no-extension': [
      declaration('SELECT-OPTIONS 준비', '입력 항목에 맞는 변수를 선언하고 SELECT-OPTIONS의 FOR에 연결하세요.', rangeInput),
      hint('NO-EXTENSION 적용', 'SELECT-OPTIONS · 마침표 앞', '한 줄만 입력받는 항목에 NO-EXTENSION을 추가하세요.'),
      rangeFilter,
      checkInput('LOW와 HIGH 입력 확인', 'LOW와 HIGH는 입력할 수 있고 Multiple Selection 버튼만 사라졌는지 확인하세요.')
    ],
    parameter: [
      declaration('PARAMETERS 선언', '값 하나를 받는 항목을 원본 필드와 같은 타입으로 선언하세요.', 'PARAMETERS <입력값> TYPE <Table>-<필드>.'),
      hint('OBLIGATORY 지정', 'PARAMETERS · 마침표 앞', '필수로 지정한 항목에만 OBLIGATORY를 붙이세요.'),
      filterHint('WHERE에서 단일 값 비교', 'WHERE에서 검색할 필드와 입력값을 등호로 연결하세요.', 'WHERE <필드> = <입력값>.')
    ],
    'parameter-like': [
      declaration('PARAMETERS와 LIKE 패턴 선언', '검색어를 받을 PARAMETERS와 검색 패턴을 담을 변수를 따로 선언하세요.'),
      beforeQuery('LIKE 패턴 만들기', '지정된 일치 방식에 맞춰 검색어 앞이나 뒤에 %를 붙이세요.'),
      beforeQuery('LIKE의 %와 _ 처리', '빈칸과 검색 기호인 % 또는 _를 입력했을 때의 처리 조건을 확인하세요.'),
      filterHint('WHERE에 LIKE 적용', 'WHERE에서 검색할 필드와 앞에서 만든 패턴을 LIKE로 비교하세요.', 'WHERE <필드> LIKE <패턴>.'),
      checkRun('일부만 입력해 검색', '원본 값의 일부만 입력하고 일치하는 행이 조회되는지 확인하세요.')
    ],
    length: [
      declaration('PARAMETERS 길이 제한 확인', '요구사항에서 길이 제한이 있는 입력칸을 찾아 PARAMETERS 선언과 대조하세요.'),
      hint('OBLIGATORY 여부 확인', 'PARAMETERS · 입력 항목', '빈칸을 허용하는 항목이면 OBLIGATORY를 빼세요.'),
      validation('STRLEN으로 길이 검사', 'STRLEN으로 입력한 글자 수를 구해 지정된 길이 제한과 비교하세요.', 'strlen( <입력값> )'),
      hint('MESSAGE로 길이 오류 표시', 'AT SELECTION-SCREEN · 길이 검사 IF 안', '허용 길이를 벗어나면 지정된 오류 문구를 MESSAGE로 표시하세요.'),
      checkInput('허용 길이 확인', '빈칸과 허용 길이의 바로 전후 값을 입력해 오류가 나는 경우를 비교하세요.')
    ],
    required: [
      declaration('필수 SELECT-OPTIONS 확인', '필수 항목의 SELECT-OPTIONS가 올바른 참조 변수에 연결됐는지 확인하세요.', rangeSyntax),
      validation('READ TABLE로 입력 확인', 'READ TABLE로 필수 조건 목록의 첫 행을 읽으세요.', 'READ TABLE <조건> INDEX 1.'),
      hint('SY-SUBRC로 누락 확인', 'AT SELECTION-SCREEN · READ TABLE 직후', 'SY-SUBRC로 행을 찾지 못한 경우를 구분해 오류를 표시하세요.'),
      checkInput('필수 입력 검증', '필수 항목을 비워 실행한 뒤 값을 입력해 오류가 사라지는지 확인하세요.')
    ],
    initial: [
      declaration('Default 값이 필요한 항목 선언', 'Default 값이 필요한 입력 항목을 찾아 주어진 타입으로 선언하세요.'),
      hint('SIGN과 OPTION 지정', '선언부 아래 · INITIALIZATION', 'SIGN에 포함·제외 여부를, OPTION에 비교 방식을 지정하세요.'),
      hint('LOW와 HIGH에 Default 값 지정', 'INITIALIZATION · 조건 행', 'LOW에 주어진 Default 값을 넣고 범위일 때만 HIGH에 끝값을 넣으세요.'),
      hint('APPEND로 조건 추가', 'INITIALIZATION · 조건 행을 채운 뒤', 'SELECT-OPTIONS를 쓴 경우 APPEND로 조건 행을 한 번만 추가하세요.'),
      checkInput('Selection Screen의 Default 값 확인', '처음 열었을 때 과제에서 지정한 Default 값이 보이는지 확인하세요.'),
      checkRun('Default 값 변경 후 조회 확인', 'Default 값을 바꿔 실행하고 변경한 값으로 조회되는지 확인하세요.')
    ],
    year: [
      declaration('연도 SELECT-OPTIONS 선언', '연도를 받을 참조 변수와 SELECT-OPTIONS를 선언하세요.', rangeSyntax),
      hint('NO-EXTENSION으로 한 줄만 허용', '연도 SELECT-OPTIONS · 마침표 앞', '연도를 한 줄만 받을 때 NO-EXTENSION을 추가하세요.'),
      declaration('시작일과 종료일을 TYPE d로 선언', '변환한 시작일과 종료일을 각각 날짜 타입으로 선언하세요.'),
      beforeQuery('READ TABLE로 연도 확인', '입력한 연도 조건의 첫 행을 읽고 SY-SUBRC로 성공 여부를 확인하세요.'),
      hint('EQ일 때 시작일과 종료일 계산', 'SELECT 앞 · 단일 연도 분기', '입력한 연도의 첫날과 마지막 날로 시작일과 종료일을 만드세요.'),
      hint('BT일 때 시작일과 종료일 계산', 'SELECT 앞 · 연도 범위 분기', '시작 연도의 첫날과 마지막 연도의 끝날을 날짜로 만드세요.'),
      hint('미입력과 기타 OPTION 처리', 'SELECT 앞 · 연도 조건 검사', '연도를 비운 경우와 허용하지 않는 비교 방식의 처리를 구분하세요.'),
      filterHint('BETWEEN으로 날짜 범위 지정', '지정된 날짜 필드를 시작일과 종료일 사이로 제한하세요.', 'WHERE <날짜 필드> BETWEEN <시작일> AND <종료일>.'),
      checkRun('날짜 경계 확인', '조회 결과에 시작일과 종료일에 해당하는 행이 모두 포함되는지 확인하세요.')
    ],
    radio: [
      declaration('Radio Button Group 지정', '같은 선택지에 속한 PARAMETERS에 같은 RADIOBUTTON GROUP을 지정하세요.', 'PARAMETERS <항목> RADIOBUTTON GROUP <그룹>.'),
      hint('Default 값 지정', 'PARAMETERS · Radio Button 선언', "같은 Group에서 처음 선택할 Radio Button 하나에만 DEFAULT 'X'를 지정하세요."),
      declaration('Range Table과 Work Area 선언', 'TYPE RANGE OF로 Range Table을 만들고 Work Area도 선언하세요.', 'DATA <조건> TYPE RANGE OF <Table>-<필드>.\nDATA <한 행> LIKE LINE OF <조건>.'),
      beforeQuery('CASE로 Radio Button 구분', 'Range Table을 비운 뒤 CASE에서 선택된 Radio Button을 확인하세요.'),
      hint('Range Table에 조건 APPEND', 'SELECT 앞 · CASE의 각 WHEN 안', 'Work Area에 SIGN, OPTION, LOW를 채우고 Range Table에 APPEND하세요.'),
      hint('전체 선택 시 Range Table 비우기', 'SELECT 앞 · 전체 선택 WHEN 안', '전체 조회를 선택한 경우에는 Range Table에 APPEND하지 마세요.'),
      rangeFilter,
      checkRun('Radio Button별 조회 결과 확인', 'Radio Button을 하나씩 바꿔 실행하고 선택한 조건과 결과를 비교하세요.')
    ],
    ranges: [
      declaration('비교할 필드의 TYPE 확인', 'TYPE 뒤에 원본 Table을 쓰고 이름을 더블클릭해 비교할 필드의 타입을 확인하세요.', fieldType),
      declaration('RANGES 선언', '앞에서 선언한 참조 변수를 RANGES의 FOR 뒤에 연결하세요.', 'RANGES <조건> FOR <참조 변수>.'),
      beforeQuery('Range 조건 입력 및 APPEND', 'SIGN과 OPTION을 정하고 LOW와 필요한 경우 HIGH까지 채워 APPEND하세요.'),
      rangeFilter
    ],
    select: [
      declaration('원본 Table의 Fields 확인', 'TYPE 뒤에 지정된 Table을 쓰고 이름을 더블클릭해 Fields에서 조회할 필드를 찾으세요.', fieldType),
      declaration('조회용 Internal Table 선언', '조회할 필드에 맞춰 Internal Table과 검색 조건을 선언하세요.', tableSyntax),
      queryHint('SELECT 결과를 INTO TABLE로 받기', 'SELECT에 필요한 필드를 적고 INTO TABLE 뒤에 결과를 받을 목록을 지정하세요.', 'SELECT <필드 목록> FROM <Table>\n  INTO TABLE <결과 목록>'),
      filterHint('WHERE 조건 지정', '주어진 검색 조건마다 원본 필드와 입력값을 비교하세요.'),
      checkRun('조회 결과 비교', '검색값을 바꿔 실행하고 조건에 맞는 행만 남는지 확인하세요.')
    ],
    join: [
      declaration('JOIN에 쓸 Key 확인', 'TYPE 뒤에 각 Table을 쓰고 이름을 더블클릭해 서로 대응하는 키를 확인하세요.', fieldType),
      declaration('JOIN 결과 타입 선언', '여러 Table에서 읽을 필드를 한 행에 담도록 결과 타입과 검색 조건을 선언하세요.'),
      hint('JOIN의 ON 조건 지정', 'SELECT · JOIN 뒤의 ON 조건', '두 Table에서 서로 대응하는 키를 빠짐없이 비교하세요.', 'JOIN <연결할 Table> ON <왼쪽 키> = <오른쪽 키>'),
      filterHint('Table Alias로 WHERE 조건 지정', '각 검색 필드가 어느 Table에 있는지 확인하고 별칭을 붙여 조건을 작성하세요.', 'WHERE <별칭>~<필드> = <입력값>.'),
      checkRun('JOIN 결과 건수 확인', '연결할 행이 없거나 여러 개일 때 결과 건수가 요구사항과 맞는지 확인하세요.')
    ],
    view: [
      declaration('View 연결 키 확인', 'TYPE 뒤에 원본 Table 이름을 쓰고 더블클릭해 연결에 쓸 키를 확인하세요.', fieldType),
      declaration('기존 View 확인', '기존 View가 있으면 TYPE 뒤에 이름을 쓰고 더블클릭해 필요한 필드를 확인하세요.', 'DATA <목록> TYPE TABLE OF <View>.'),
      hint('필요한 View 만들기', 'Package 우클릭 · Create → Dictionary Object → View', '새로 만들 때만 원본 Table의 관계와 조회할 필드를 지정하고 Activate하세요.'),
      hint('View 결과 검사', 'View 이름 더블클릭 → Contents', '지정된 조건으로 실행해 원본과 비교하고 누락이나 중복이 있는지 확인하세요.')
    ],
    structure: [
      declaration('출력 필드의 타입 확인', '지정된 Table 이름을 TYPE 뒤에 쓰고 더블클릭해 출력 필드의 타입을 확인하세요.', fieldType),
      declaration('기존 Structure 확인', '기존 Structure가 있으면 TYPE 뒤의 이름을 더블클릭해 Components를 확인하세요.'),
      hint('필요한 Structure 만들기', 'Package 우클릭 · Create → Dictionary Object → Structure', '새로 만들 때만 필요한 필드와 Data Element를 지정하고 Activate하세요.'),
      declaration('Structure로 Internal Table 선언', '활성화한 Structure를 출력용 Internal Table의 행 타입으로 지정하세요.', 'DATA <결과 목록> TYPE TABLE OF <Structure>.')
    ],
    data: [
      declaration('원본 Table의 Key 확인', '요구사항에서 계산에 쓸 원본 한 건을 구분하는 필드를 찾으세요.'),
      declaration('계산에 필요한 필드 고르기', '주어진 계산식에서 원본 값과 함께 필요한 단위나 기준 필드를 확인하세요.'),
      hint('TYPES로 계산용 Structure 정의', 'REPORT 아래 · TYPES의 BEGIN OF와 END OF 사이', 'Key와 계산에 쓸 필드를 원본과 같은 타입으로 선언하세요.', '<항목> TYPE <Table>-<필드>,'),
      hint('Internal Table과 Work Area 선언', '계산용 TYPES · END OF 아래', '정의한 타입으로 Internal Table과 Work Area를 선언하세요.', tableSyntax + '\n' + workSyntax)
    ],
    output: [
      declaration('출력할 열 고르기', '요구사항의 출력 항목에서 한 행에 표시할 원본 값과 계산 결과를 찾으세요.'),
      declaration('출력용 Line Type 결정', '필요한 열을 모두 담을 수 있는 타입을 찾고 없으면 TYPES로 정의하세요.'),
      declaration('출력용 Internal Table 선언', '정한 행 타입으로 출력용 Internal Table을 선언하세요.', tableSyntax),
      hint('출력용 Work Area 선언', '출력용 Internal Table 선언 바로 아래', 'LIKE LINE OF로 출력할 한 행을 받을 Work Area를 선언하세요.', workSyntax)
    ],
    lookup: [
      declaration('Internal Table과 Work Area 선언', 'Key와 필요한 값을 담을 Internal Table과 Work Area를 선언하세요.', tableSyntax + '\n' + workSyntax),
      hint('LOOP 전에 참조 데이터 SELECT', 'START-OF-SELECTION · 결과 LOOP 앞', '모든 행에서 함께 쓸 목록을 SELECT로 한 번만 읽으세요.'),
      hint('CLEAR로 이전 값 지우기', '결과 LOOP 안 · READ TABLE 앞', '검색에 실패해도 이전 행의 값이 남지 않도록 값을 받을 칸을 CLEAR하세요.'),
      hint('READ TABLE로 Key 검색', '결과 LOOP 안 · CLEAR 다음', '현재 행의 키를 WITH KEY에 연결해 참조 목록에서 일치하는 행을 읽으세요.', 'READ TABLE <목록> INTO <한 행>\n  WITH KEY <키 필드> = <찾을 값>.'),
      hint('SY-SUBRC 확인 후 값 대입', 'READ TABLE 직후 · 결과 행을 넣기 전', 'SY-SUBRC로 읽기 성공을 확인한 경우에만 필요한 값을 옮기세요.')
    ],
    domain: [
      hint('Domain 확인', 'SE11 · Table → Data Element → Domain', 'Value Range에서 표시할 코드와 설명을 확인하세요.'),
      declaration('코드 옆에 설명 열 추가', '코드 옆에 설명 열을 추가하고 설명 목록과 Work Area를 선언하세요.', tableSyntax + '\n' + workSyntax),
      hint('Domain Fixed Values 조회', 'INITIALIZATION · CALL FUNCTION', 'Domain의 고정값을 읽는 Function Module에 앞에서 확인한 Domain 이름을 넘기세요.'),
      hint('Function Module 반환값 확인', 'INITIALIZATION · CALL FUNCTION 직후', '설명 목록이 연결됐는지 확인하고 SY-SUBRC로 호출 실패를 처리하세요.'),
      hint('CLEAR로 이전 설명 지우기', '결과 LOOP 안 · 코드 대입 직후', '이전 행의 설명이 남지 않도록 설명을 받을 칸을 CLEAR하세요.'),
      hint('READ TABLE로 코드 설명 찾기', '결과 LOOP 안 · 설명을 지운 뒤', '현재 코드와 일치하는 행을 찾았을 때만 코드 옆 열에 설명을 넣으세요.')
    ],
    sum: [
      declaration('GROUP BY 기준 정하기', '요구사항에서 결과 한 행을 구분하는 필드를 찾으세요.'),
      declaration('집계 결과 타입 선언', '집계 기준과 계산 결과를 조회할 순서에 맞춰 선언하세요.'),
      queryHint('COUNT 또는 SUM 선택', '건수를 요구하면 COUNT를, 값의 합을 요구하면 SUM을 사용하세요.', 'COUNT( * )\nSUM( <합산할 필드> )'),
      hint('GROUP BY 필드 지정', 'SELECT · GROUP BY', '조회할 항목 중 집계 함수에 넣지 않은 필드를 모두 GROUP BY에 적으세요.'),
      hint('통화와 단위별 GROUP BY 확인', 'SELECT · 조회 필드와 GROUP BY', '다른 통화나 단위를 구분해야 하면 해당 필드를 두 곳에 모두 넣으세요.')
    ],
    calculate: [
      declaration('계산 결과 타입 정하기', '계산에 필요한 두 값과 지정된 소수 자릿수를 담을 결과 필드를 선언하세요.'),
      hint('IF로 분모가 0인지 검사', '조회 후 LOOP 안 · 계산식 앞', '이전 결과를 지운 뒤 분모가 0이 아닐 때만 계산하도록 IF를 작성하세요.'),
      hint('비율 계산', '분모를 검사한 IF 안', '과제에서 지정한 비율 계산식을 적용해 현재 Work Area에 결과를 넣으세요.'),
      hint('MODIFY로 계산 결과 반영', '분모 검사 ENDIF 다음 · ENDLOOP 앞', 'MODIFY로 계산한 Work Area를 현재 행에 반영하세요.', 'MODIFY <목록> FROM <한 행>.')
    ],
    condition: [
      declaration('등급 필드 준비', '각 결과 행에 지정된 판정 기준값과 등급을 넣을 칸을 준비하세요.'),
      hint('LOOP AT으로 판정할 행 읽기', 'START-OF-SELECTION · 집계가 끝난 뒤', '집계가 끝난 목록을 LOOP로 한 행씩 읽으세요.', 'LOOP AT <목록> INTO <한 행>.'),
      hint('IF와 ELSEIF로 등급 판정', '결과 LOOP 안 · IF와 ELSEIF', '등급별 경계값을 포함하는지 확인해 조건이 겹치지 않도록 비교하세요.'),
      hint('ELSE로 나머지 등급 처리', '마지막 ELSEIF 다음 · ENDIF 앞', '앞의 조건에 해당하지 않는 경우의 등급을 찾아 ELSE에 넣으세요.'),
      hint('MODIFY로 등급 반영', '등급 판정 ENDIF 다음 · ENDLOOP 앞', 'MODIFY로 등급을 채운 Work Area를 현재 행에 반영하세요.', 'MODIFY <목록> FROM <한 행>.'),
      checkRun('경계값 확인', '등급 기준보다 작은 값과 같은 값, 큰 값에서 각각 어떤 등급이 나오는지 비교하세요.')
    ],
    aggregate: [
      declaration('분기별 합계 준비', '지정된 집계 기준과 전체 합계, 분기별 합계를 담을 칸을 한 행에 선언하세요.'),
      queryHint('집계할 원본 SELECT', '집계 기준이 되는 키와 분기를 판단할 날짜를 함께 읽으세요.'),
      hint('그룹별 합계 CLEAR', '바깥쪽 LOOP 시작 직후', '새 그룹의 첫 행에서만 합계 칸을 비우고 그룹의 키를 넣으세요.'),
      hint('LOOP의 WHERE로 그룹 제한', '바깥쪽 LOOP 안 · 안쪽 LOOP의 WHERE', '바깥쪽 행과 같은 키를 가진 원본만 읽도록 조건을 연결하세요.'),
      hint('전체 합계 누적', '안쪽 LOOP 시작 직후', '원본 한 건이 전체 합계에 한 번만 반영되도록 더하세요.'),
      hint('분기별 누적', '안쪽 LOOP 안 · 합계를 더한 뒤', '기준 날짜의 월로 분기를 판단해 해당 분기 한 곳에만 더하세요.'),
      hint('그룹별 결과 APPEND', '안쪽 ENDLOOP 다음 · 바깥쪽 ENDLOOP 앞', '해당 그룹의 집계가 끝난 뒤 결과 행을 한 번만 APPEND하세요.'),
      checkRun('전체와 분기별 합계 비교', '같은 그룹의 분기별 값을 모두 더한 결과가 전체 합계와 같은지 비교하세요.')
    ],
    collect: [
      declaration('Internal Table Key 지정', '요구사항에서 같은 그룹으로 합칠 기준을 찾아 Internal Table의 키로 지정하세요.'),
      declaration('COLLECT 대상 필드 확인', 'COLLECT에 쓸 행 타입에서 키 이외의 필드가 모두 숫자 타입인지 확인하세요.'),
      hint('Work Area 초기화', '원본 LOOP 시작 직후', 'Work Area를 비우고 현재 원본에서 그룹을 구분하는 키를 옮기세요.'),
      hint('Work Area에 합산할 값 대입', '원본 LOOP 안 · 키를 옮긴 뒤', '현재 한 건에서 더할 값만 Work Area에 넣으세요.'),
      hint('해당 항목에만 값 넣기', '원본 LOOP 안 · COLLECT 앞', '구분별 합계가 필요하면 현재 행이 해당하는 칸에만 값을 넣으세요.'),
      hint('COLLECT로 같은 Key끼리 합산', '원본 LOOP 안 · ENDLOOP 바로 앞', 'COLLECT로 한 행을 합치고 같은 행을 APPEND로 다시 넣지 마세요.', 'COLLECT <한 행> INTO <결과 목록>.'),
      hint('ENDLOOP 이후 추가 계산', '원본 LOOP의 ENDLOOP 다음', '최종 합계가 필요한 계산은 모든 행의 합산이 끝난 뒤 처리하세요.'),
      checkRun('중복 키 합산 확인', '키가 같은 원본 여러 건이 한 행에 합쳐지고 합계가 맞는지 확인하세요.')
    ],
    api: [
      hint('단위 변환 Function Module 확인', 'ABAP Editor · Pattern → CALL FUNCTION', '단위 변환용 Function Module의 호출문을 삽입하고 이름을 더블클릭하세요.'),
      hint('Function Module의 Interface 확인', 'Function Builder · Interface', '입력값과 변환 결과의 타입을 확인한 뒤 F8로 변환을 실행하세요.'),
      declaration('거리와 단위 준비', '원본 행에 거리와 단위를 함께 넣고 출력 행에는 변환 결과를 담을 칸을 만드세요.'),
      declaration('변환 결과 변수 선언', 'Function Module에서 확인한 결과 타입에 맞춰 변수를 선언하세요.'),
      hint('CALL FUNCTION 실행 조건 확인', '원본 LOOP 안 · CALL FUNCTION 앞', '기존 단위가 목표 단위와 같으면 변환 없이 원래 값을 사용하세요.'),
      hint('EXPORTING에 값과 단위 연결', '변환이 필요한 분기 · CALL FUNCTION 안', '원본 값과 현재 단위, 지정된 목표 단위를 각각 해당 입력 항목에 연결하세요.'),
      hint('IMPORTING과 SY-SUBRC 확인', 'CALL FUNCTION · 결과 연결부와 호출 직후', '변환 결과를 받을 변수를 연결하고 SY-SUBRC로 호출 성공 여부를 확인하세요.'),
      hint('Function Module 오류 처리', '호출 결과 검사 · 합산하기 전', '변환에 실패한 행은 합산에서 제외하거나 지정된 오류 처리 규칙을 적용하세요.')
    ],
    salv: [
      declaration('출력용 Internal Table 확인', '요청된 출력 열을 모두 담을 수 있는 Internal Table을 준비하세요.', tableSyntax),
      declaration('SALV 참조 변수 선언', '표를 만들 SALV Class를 참조할 변수를 선언하세요.', 'DATA <참조 변수> TYPE REF TO <Class>.'),
      declaration('SALV Columns 참조 변수 선언', '열 목록을 돌려주는 Method의 반환 타입에 맞춰 참조 변수를 선언하세요.'),
      hint('SALV 출력 위치 확인', 'START-OF-SELECTION · 마지막 조회나 LOOP 뒤', '표에 표시할 모든 행을 채운 뒤 LOOP 밖에서 출력을 시작하세요.'),
      hint('FACTORY의 CHANGING 연결', '출력용 TRY 안 · FACTORY 호출', '표를 만드는 Method의 CHANGING에 앞에서 채운 결과 목록을 연결하세요.'),
      hint('IMPORTING으로 SALV 참조 받기', 'FACTORY 호출 · IMPORTING', '앞에서 선언한 SALV 참조 변수로 생성된 표를 받으세요.'),
      hint('SET_OPTIMIZE로 열 너비 맞추기', 'FACTORY 다음 · DISPLAY 앞', 'GET_COLUMNS로 열 목록을 가져온 뒤 SET_OPTIMIZE를 호출하세요.'),
      hint('DISPLAY로 SALV 출력', '열 설정 다음 · CATCH 앞', '표 참조 변수로 DISPLAY를 한 번만 호출하세요.', '<표 참조>->display( ).'),
      hint('CATCH로 SALV 오류 처리', 'TRY 안 · CATCH와 ENDTRY 사이', '표 생성에 실패했을 때 표시할 오류 문구를 작성하세요.')
    ]
  };
  const resultHints = {
    parameter: checkRun('PARAMETERS 입력값과 결과 비교', '입력값을 바꿔 실행하고 해당 값과 일치하는 행만 남는지 확인하세요.'),
    options: checkRun('SELECT-OPTIONS 입력 결과 비교', '값 하나와 범위를 각각 입력해 두 결과가 입력 조건에 맞는지 확인하세요.'),
    ranges: checkRun('Range Table과 결과 비교', '목록에 넣은 포함·제외 조건과 실제 결과를 대조하세요.'),
    domain: checkRun('Domain 코드별 설명 확인', '설명이 있는 코드와 없는 코드를 비교해 이전 행의 설명이 남지 않는지 확인하세요.'),
    lookup: checkRun('READ TABLE 성공과 실패 확인', '참조 목록에 키가 있는 경우와 없는 경우의 결과를 비교하세요.'),
    sum: checkRun('집계 결과 검산', '한 그룹의 원본을 직접 세거나 더해 조회한 결과와 비교하세요.'),
    calculate: checkRun('비율 검산', '분모가 0인 행과 계산 가능한 행을 각각 확인하세요.'),
    api: checkRun('단위 변환 검산', '같은 입력값으로 Function Module을 실행한 결과와 비교하세요.'),
    salv: checkRun('SALV 출력 결과 확인', '출력 표의 열과 행 수가 앞에서 채운 결과 목록과 같은지 확인하세요.')
  };

  function mergedDeclaration(ids) {
    const has = id => ids.has(id);
    if (has('aggregate') && has('condition')) {
      return declaration('분기별 집계와 등급 준비', '그룹별 합계와 분기별 값, 최종 등급을 같은 결과 행에 선언하세요.', tableSyntax);
    }
    for (const id of ['aggregate', 'collect', 'calculate', 'condition', 'api', 'year']) {
      if (has(id)) return taskHints[id][id === 'api' || id === 'year' ? 2 : 0];
    }
    if (has('domain')) return declaration('Domain 설명용 Internal Table 준비', '원본 코드와 설명을 담을 Internal Table과 Work Area를 선언하세요.', tableSyntax + '\n' + workSyntax);
    const single = has('parameter') || has('parameter-like');
    const range = ['options', 'initial', 'required', 'no-extension', 'no-intervals', 'single-option'].some(has);
    const syntax = [];
    if (range) {
      const flags = [];
      if (has('single-option') || has('no-intervals')) flags.push('NO INTERVALS');
      if (has('no-extension') || (has('single-option') && !has('no-intervals'))) flags.push('NO-EXTENSION');
      syntax.push('SELECT-OPTIONS <조건> FOR <참조 변수>' + (flags.length ? ' ' + flags.join(' ') : '') + '.');
    }
    if (single) syntax.push('PARAMETERS <입력값> TYPE <Table>-<필드>.');
    if (has('ranges') || has('radio')) syntax.push('DATA <조건> TYPE RANGE OF <Table>-<필드>.');
    syntax.push(tableSyntax, workSyntax);
    const pattern = syntax.slice(0, 2).join('\n');
    if (has('join')) return declaration('JOIN 조건과 결과 타입 선언', '연결할 Table의 필요한 필드를 한 행에 담고 검색 조건을 한 번씩 선언하세요.', pattern);
    if (has('sum')) return declaration('검색 조건과 집계 결과 선언', '검색에 쓸 입력값과 집계 결과를 받을 행 타입을 각각 선언하세요.', pattern);
    if (has('parameter-like')) return declaration('PARAMETERS와 LIKE 패턴 준비', '입력칸과 검색 패턴 변수를 따로 선언하고 조회 결과를 담을 목록을 준비하세요.', pattern);
    if (range && single) return declaration('PARAMETERS와 SELECT-OPTIONS 선언', '단일값은 PARAMETERS로, 범위는 SELECT-OPTIONS로 선언하고 결과 목록을 준비하세요.', pattern);
    if (range) return declaration('SELECT-OPTIONS와 결과 타입 선언', '같은 입력칸은 참조 변수에 한 번만 연결하고 필요한 결과 필드를 선언하세요.', pattern);
    if (single) return declaration('PARAMETERS와 결과 타입 선언', '원본 필드와 같은 타입으로 입력값을 선언하고 결과를 받을 목록을 준비하세요.', pattern);
    if (has('ranges') || has('radio')) return declaration('Range Table과 결과 타입 선언', '조건을 담을 Range Table과 결과를 받을 Internal Table을 선언하세요.', pattern);
    return declaration('Internal Table과 Work Area 준비', '출력에 필요한 필드를 모아 한 행의 타입을 정하고 결과 목록을 한 번만 선언하세요.', pattern);
  }

  function mergedQuery(ids) {
    const has = id => ids.has(id);
    const single = has('parameter');
    const range = ['options', 'no-extension', 'no-intervals', 'single-option', 'ranges', 'radio', 'initial', 'required'].some(has);
    const pattern = single && range ? 'WHERE <단일값 필드> = <입력값>\n  AND <범위 필드> IN <조건>.'
      : has('parameter-like') ? 'WHERE <검색 필드> LIKE <패턴>\n  AND <추가 조건>.'
      : range ? 'WHERE <검색 필드> IN <조건>.' : single ? 'WHERE <필드> = <입력값>.' : undefined;
    if (has('aggregate')) return queryHint('WHERE로 집계 대상 제한', '집계 기준과 날짜를 조회할 때 WHERE에 입력 조건을 함께 적용하세요.', pattern);
    if (has('join')) return queryHint('JOIN의 ON과 WHERE 구분', 'JOIN의 ON에는 연결 키를, WHERE에는 입력한 검색 조건을 적으세요.', pattern);
    if (has('sum')) return queryHint('WHERE와 GROUP BY 적용', 'WHERE로 집계할 행을 제한한 뒤 GROUP BY에 결과를 나눌 기준을 넣으세요.', pattern);
    return queryHint('WHERE 조건 통합', '하나의 SELECT에 WHERE를 쓰고 동시에 만족해야 하는 조건만 AND로 연결하세요.', pattern);
  }

  function reportHint(topic, task, stage, plan) {
    if (!topic || !task || topic.source === 'wiki-auto' || !Object.hasOwn(taskHints, topic.id) || stage === 16 || task.custom) return null;
    if (task.key === 'reportName') return reportHeader;
    if (task.key === 'reportCheck' && plan?.defaultScreen) {
      return hint('Syntax Check와 Activate', 'ABAP Editor · Main Program',
        'Ctrl + F2로 검사한 뒤 Ctrl + F3으로 Include, Screen과 GUI 객체를 함께 Activate하세요.');
    }
    if (task.key === 'reportRun' && plan?.ids?.has('screen-report')) {
      return checkRun('Report 실행과 Back 확인', 'F8로 실행해 Screen이 열리는지 확인하세요. Back으로 닫으면 CALL SCREEN 다음으로 돌아와야 해요.');
    }
    if (task.key === 'reportVerify') return resultHints[topic.id] || null;
    switch (reportTaskID(topic.id, task.key, plan)) {
      case 'report:source': return plan.ids.has('join') ? taskHints.join[0] : taskHints.select[0];
      case 'report:declarations': return mergedDeclaration(plan.ids);
      case 'report:date-input': return declaration('SELECT-OPTIONS 공통 선언',
        plan.ids.has('initial') && plan.ids.has('required') ? 'Default 값과 필수 검사가 같은 항목을 참조하도록 한 번만 선언하세요.'
          : '집계에 사용할 입력 항목을 원본 필드와 같은 타입으로 선언하세요.', rangeInput);
      case 'report:validation': return validation('필수 입력과 STRLEN 검사', '같은 Event 안에서 필수 입력이 비었는지 먼저 확인한 뒤 입력 길이를 비교하세요.');
      case 'report:query': return mergedQuery(plan.ids);
      case 'report:range-filter': return filterHint('WHERE에 IN 조건 적용',
        '각 필드를 해당 조건 목록과 IN으로 비교하세요. 같은 조건은 한 번만 적용하세요.', rangeFilter.syntax);
    }
    const hints = taskHints[topic.id];
    const key = Array.isArray(hints) ? lessonKeys[topic.id].indexOf(task.key) : task.key;
    if (!Object.hasOwn(hints, key)) return null;
    const detail = hints[key];
    if ((topic.id === 'structure' || topic.id === 'view') && detail.where === declarationPlace &&
        (plan?.program === 'screen' || plan?.ids?.has('screen-start'))) {
      return { ...detail, where: 'TOP Include · 선언부' };
    }
    return detail;
  }
  window.CodeWikiExamWorkflows = { screenRadio, screenDomain, screenSetup, screenChecks, commandTop, groupsFor, reportPlan, reportTaskID, reportStep, reportHint };
})();
