/* Classic ABAP examples for the thinking-flow Decision Tree. */
(function () {
  'use strict';

  window.CodeWikiDecisionTreeData = {
    scenarios: [
      {
        id: 'direct',
        label: 'DB에서 가져오기',
        subtitle: 'SCUSTOM → 고객 이름',
        firstThought: {
          keywords: ['SELECT', '=', 'MOVE-CORRESPONDING'],
          hint: 'DB에 있는 값은 SELECT로 가져옵니다. 한 칸의 값은 =로 옮기고, 이름이 같은 여러 칸은 MOVE-CORRESPONDING으로 한 번에 옮길 수 있어요.'
        },
        branch: 'table',
        persist: 'append',
        goal: 'SCUSTOM에서 고객 번호와 이름을 가져와 gt_output에 넣어요.',
        input: '고객 번호 ID와 이름 NAME이 SCUSTOM에 있어요. 아직 SELECT로 가져오지는 않았어요.',
        output: 'gt_output에 고객 한 명당 한 줄씩, ID와 NAME이 들어갑니다.',
        placement: 'TYPES · DATA는 Program 위쪽에 써요. SELECT부터는 START-OF-SELECTION 아래에 넣으세요.',
        reasoning: [
          '고객 한 명을 한 줄에 보여주려고 해요.',
          '번호와 이름이 SCUSTOM에 있으니 SELECT로 가져옵니다.',
          '가져온 값을 그대로 쓰면 되므로 =로 gs_output에 넣어요.',
          'gs_output에 채운 내용을 APPEND로 gt_output에 한 줄 추가해요.'
        ],
        checks: [
          '실제 과제에서는 Selection Screen에 입력한 검색조건도 SELECT에 넣으세요.',
          '다음 고객의 값을 넣기 전에 CLEAR로 gs_output을 비워요.',
          '값을 그대로 가져오기만 한다면 SELECT ... INTO CORRESPONDING FIELDS OF TABLE gt_output으로 바로 넣어도 돼요.'
        ],
        related: ['unit-06', 'unit-05', 'abap-sql-guide'],
        code: `TYPES: BEGIN OF ts_output,
         id   TYPE scustom-id,
         name TYPE scustom-name,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.
DATA gt_customers TYPE TABLE OF scustom.
DATA gs_customer LIKE LINE OF gt_customers.

SELECT id name FROM scustom
  INTO CORRESPONDING FIELDS OF TABLE gt_customers.

LOOP AT gt_customers INTO gs_customer.
  CLEAR gs_output.
  gs_output-id = gs_customer-id.
  gs_output-name = gs_customer-name.
  APPEND gs_output TO gt_output.
ENDLOOP.`
      },
      {
        id: 'lookup',
        label: '한 건 찾기',
        subtitle: 'CARRID → CARRNAME',
        firstThought: {
          keywords: ['READ TABLE … WITH KEY', 'sy-subrc'],
          hint: '이미 가져온 Internal Table에서 같은 번호를 가진 한 줄을 READ TABLE로 찾아요. sy-subrc = 0이면 찾은 값을 사용할 수 있어요.'
        },
        branch: 'table',
        persist: 'modify',
        goal: '항공사 코드 CARRID로 이름을 찾아 CARRNAME에 넣어요.',
        input: 'gt_output에는 항공사 코드가 있어요. gt_carriers에는 SCARR에서 가져온 코드와 이름이 있어요. 예: LH → Lufthansa.',
        output: 'CARRID가 LH인 줄의 CARRNAME에 Lufthansa를 넣어요. 이름을 못 찾으면 빈칸으로 둬요.',
        placement: 'gt_output과 gt_carriers에 값을 가져온 다음 이 LOOP를 실행하세요. SELECT 코드는 생략했어요.',
        reasoning: [
          '지금 채우려는 CARRNAME은 비어 있지만, 다른 목록에 이름이 있어요.',
          'CARRID 하나로 항공사 한 곳을 찾을 수 있으니 READ TABLE을 써요.',
          'sy-subrc = 0이면 찾은 이름을 gs_output-carrname에 넣어요.',
          '같은 LOOP 안에서 MODIFY로 gt_output의 원래 줄을 바꿔요.'
        ],
        checks: [
          'READ TABLE은 한 줄만 찾아요. 예약 여러 건을 더할 때는 LOOP가 필요해요.',
          '이름을 못 찾았을 때 이전 항공사 이름이 남지 않도록 CARRNAME을 먼저 CLEAR해요.',
          'SELECT를 아직 안 한 것인지, SELECT를 했는데 결과가 없는 것인지 확인하세요.'
        ],
        related: ['unit-05', 'unit-06'],
        code: `TYPES: BEGIN OF ts_output,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.
DATA gt_carriers TYPE TABLE OF scarr.
DATA gs_carrier LIKE LINE OF gt_carriers.

* gt_output and gt_carriers are already filled.
LOOP AT gt_output INTO gs_output.
  CLEAR: gs_carrier, gs_output-carrname.
  READ TABLE gt_carriers INTO gs_carrier
    WITH KEY carrid = gs_output-carrid.
  IF sy-subrc = 0.
    gs_output-carrname = gs_carrier-carrname.
  ENDIF.
  MODIFY gt_output FROM gs_output.
ENDLOOP.`
      },
      {
        id: 'calculate',
        label: '계산하기',
        subtitle: '예약 좌석 ÷ 전체 좌석',
        firstThought: {
          keywords: ['+ · - · * · /', 'IF', '='],
          hint: '어떻게 계산할지 식부터 적어요. 나누는 값이 0이 아닌지 IF로 확인하고, 계산한 값을 =로 넣어요.'
        },
        branch: 'values',
        persist: 'modify',
        goal: '전체 좌석 중 예약된 좌석이 몇 %인지 계산해요.',
        input: 'gt_output에 예약 좌석 SEATSOCC와 전체 좌석 SEATSMAX가 있어요. 예: 225석 / 300석.',
        output: '225 × 100 ÷ 300 = 75.00을 PERCENTAGE에 넣어요. 전체 좌석이 0이면 계산을 건너뛰고 0으로 둬요.',
        placement: 'SFLIGHT에서 gt_output에 값을 가져온 다음 실행하세요. 여기에는 선언과 계산 LOOP만 있어요.',
        reasoning: [
          '계산에 필요한 예약 좌석과 전체 좌석이 gs_output에 있어요.',
          'PERCENTAGE는 아직 없으니 예약 좌석 × 100 ÷ 전체 좌석으로 구해요.',
          '0으로 나누면 안 돼요. IF로 먼저 확인하고, 소수점도 담을 수 있는 타입을 써요.',
          '계산한 값을 PERCENTAGE에 넣고 MODIFY로 원래 줄을 바꿔요.'
        ],
        checks: [
          'TYPE i는 소수점을 담지 못해요. 소수점이 필요하면 이 예제처럼 DECIMALS를 지정하세요.',
          '계산을 못 해서 0인 경우와 실제 예약이 0%인 경우를 구분해야 한다면, 계산했는지 표시할 칸을 따로 만드세요.',
          '225 ÷ 300은 0.75예요. 75%로 보여주려면 100을 곱해야 해요.'
        ],
        related: ['unit-03', 'unit-05'],
        code: `TYPES: BEGIN OF ts_output,
         seatsmax   TYPE sflight-seatsmax,
         seatsocc   TYPE sflight-seatsocc,
         percentage TYPE p LENGTH 8 DECIMALS 2,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.

* gt_output is already filled from SFLIGHT.
LOOP AT gt_output INTO gs_output.
  CLEAR gs_output-percentage.
  IF gs_output-seatsmax > 0.
    gs_output-percentage =
      gs_output-seatsocc * 100 / gs_output-seatsmax.
  ENDIF.
  MODIFY gt_output FROM gs_output.
ENDLOOP.`
      },
      {
        id: 'aggregate',
        label: '여러 건 합치기',
        subtitle: '고객별 · 분기별 예약 건수',
        firstThought: {
          keywords: ['CLEAR', 'LOOP AT … WHERE', 'ADD'],
          hint: '고객이 바뀌면 CLEAR로 합계를 비워요. 그 고객의 예약을 LOOP로 하나씩 읽으며 ADD로 더해요. 어느 분기인지 CASE로 나누고, 다 더한 값은 ENDLOOP 뒤에서 사용해요.'
        },
        branch: 'table',
        persist: 'append',
        goal: '고객마다 2026년 예약이 총 몇 건인지, Q1–Q4에는 몇 건인지 세어 봐요.',
        input: '고객 A는 FLDATE가 1월 · 3월 · 7월인 예약이 한 건씩 있어요. 고객 B는 2026년 예약이 없어요.',
        output: 'A는 총 3건이에요. Q1은 2건, Q2는 0건, Q3은 1건, Q4는 0건이에요. B도 한 줄 보여주고 모두 0건으로 표시해요.',
        placement: 'TYPES · DATA는 Program 위쪽에 써요. SELECT부터는 START-OF-SELECTION 아래에 넣으세요. SELECT는 LOOP에 들어가기 전에 한 번씩 실행해요.',
        reasoning: [
          '화면에는 고객 한 명당 한 줄을 보여줘요. 예약 목록에는 예약 한 건당 한 줄이 있어요.',
          'SELECT로 고객 목록과 2026년 예약 목록을 가져옵니다.',
          '다음 고객으로 넘어가면 CLEAR로 gs_output을 비워요. CUSTOMID가 같은 예약만 LOOP로 읽어요.',
          '예약을 한 건 읽을 때마다 전체 건수와 그 예약이 속한 분기의 건수에 1씩 더해요.',
          '예약 LOOP가 끝난 뒤 APPEND해요. 예약이 없는 고객도 0건으로 추가돼요.'
        ],
        checks: [
          '분기는 FLDATE의 월로 정해요. 비행한 날짜와 예약한 날짜 ORDER_DATE를 헷갈리지 마세요.',
          '이 예제는 취소된 예약도 포함해요. 문제에서 제외하라고 했다면 SELECT에 조건을 추가하세요.',
          '고객의 전체 건수와 Q1 + Q2 + Q3 + Q4가 같아야 해요.',
          '여러 연도를 가져온다면 연도별로 나눌지, 여러 해를 한꺼번에 더할지 문제를 확인하세요.',
          '여기서는 이해하기 쉽게 LOOP 안에 LOOP를 썼어요. 데이터가 많으면 SORTED TABLE의 키로 찾거나 SQL GROUP BY로 미리 더하는 방법도 살펴보세요.'
        ],
        related: ['unit-05', 'unit-06', 'abap-sql-guide'],
        code: `TYPES: BEGIN OF ts_output,
         id TYPE scustom-id, name TYPE scustom-name,
         bookcnt TYPE i,
         q1 TYPE i, q2 TYPE i, q3 TYPE i, q4 TYPE i,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.
DATA gt_customers TYPE TABLE OF scustom.
DATA gs_customer LIKE LINE OF gt_customers.
DATA gt_bookings TYPE TABLE OF sbook.
DATA gs_booking LIKE LINE OF gt_bookings.

SELECT id name FROM scustom
  INTO CORRESPONDING FIELDS OF TABLE gt_customers.
SELECT customid fldate FROM sbook
  INTO CORRESPONDING FIELDS OF TABLE gt_bookings
  WHERE fldate BETWEEN '20260101' AND '20261231'.

LOOP AT gt_customers INTO gs_customer.
  CLEAR gs_output.
  gs_output-id = gs_customer-id.
  gs_output-name = gs_customer-name.
  LOOP AT gt_bookings INTO gs_booking
    WHERE customid = gs_customer-id.
    ADD 1 TO gs_output-bookcnt.
    CASE gs_booking-fldate+4(2).
      WHEN '01' OR '02' OR '03'.
        ADD 1 TO gs_output-q1.
      WHEN '04' OR '05' OR '06'.
        ADD 1 TO gs_output-q2.
      WHEN '07' OR '08' OR '09'.
        ADD 1 TO gs_output-q3.
      WHEN '10' OR '11' OR '12'.
        ADD 1 TO gs_output-q4.
    ENDCASE.
  ENDLOOP.
  APPEND gs_output TO gt_output.
ENDLOOP.`
      },
      {
        id: 'condition',
        label: '조건으로 정하기',
        subtitle: '전체 예약 건수 → 등급',
        firstThought: {
          keywords: ['IF … ELSEIF … ELSE', 'CASE'],
          hint: '몇보다 크거나 작은지 비교할 때는 IF를 써요. 정해진 값마다 다르게 처리할 때는 CASE를 써요. 여기서는 예약을 다 센 뒤 IF로 등급을 정해요.'
        },
        branch: 'values',
        persist: 'modify',
        goal: '예약이 몇 건인지 보고 GRADE에 P · G · S를 넣어요.',
        input: 'gt_output의 BOOKCNT에 고객별 전체 예약 건수가 들어 있어요. 10건 초과면 P, 4건 이하면 S, 나머지는 G예요.',
        output: 'BOOKCNT가 12이면 P, 7이면 G, 4이면 S예요. 0건인 고객도 이 규칙에서는 S예요.',
        placement: '고객별 예약을 모두 세어 BOOKCNT에 넣은 다음 실행하세요. 아직 예약을 세는 중이라면 등급은 나중에 정해요.',
        reasoning: [
          '등급이 따로 저장되어 있지 않으니, 문제에 나온 조건으로 정해요.',
          'BOOKCNT에 예약을 다 센 값이 들어 있는지 확인해요.',
          '4건과 10건일 때 어느 등급인지 확인하고 IF · ELSEIF · ELSE로 나눕니다.',
          'GRADE에 등급을 넣고 MODIFY로 gt_output의 원래 줄을 바꿔요.'
        ],
        checks: [
          '4건 → S, 5건 → G, 10건 → G, 11건 → P가 나오는지 확인하세요.',
          '한 고객의 예약을 세고 바로 등급도 정한다면, 등급 IF는 예약을 세는 ENDLOOP 다음에 쓰세요.',
          'P · G · S 기준은 이 예제에서 정한 규칙이에요. 다른 문제에서는 그 문제의 기준을 따르세요.'
        ],
        related: ['unit-03', 'unit-05', 'basic-session-review'],
        code: `TYPES: BEGIN OF ts_output,
         id      TYPE scustom-id,
         bookcnt TYPE i,
         grade   TYPE c LENGTH 1,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.

* BOOKCNT already contains the final customer total.
LOOP AT gt_output INTO gs_output.
  IF gs_output-bookcnt > 10.
    gs_output-grade = 'P'.
  ELSEIF gs_output-bookcnt <= 4.
    gs_output-grade = 'S'.
  ELSE.
    gs_output-grade = 'G'.
  ENDIF.
  MODIFY gt_output FROM gs_output.
ENDLOOP.`
      },
      {
        id: 'api',
        label: '만들어진 기능 쓰기',
        subtitle: 'Function Module → 마일 값',
        firstThought: {
          keywords: ['CALL FUNCTION / CALL METHOD', 'EXPORTING / IMPORTING'],
          hint: 'Pattern 버튼을 눌러 쓸 Function Module·Method를 찾아요. 호출문을 넣은 뒤, = 오른쪽에 내 변수를 적어요. 어떤 값을 보내고 받는지 헷갈리면 SE37·SE24에서 확인하세요.'
        },
        branch: 'function',
        persist: 'append',
        goal: 'UNIT_CONVERSION_SIMPLE을 써서 항공편 거리를 마일(MI)로 바꿔요.',
        input: 'gt_routes에 거리 DISTANCE와 단위 DISTID가 있어요. SPFLI에서 가져온 값이에요. 바꾼 거리는 OUTPUT으로 숫자 하나를 받아요.',
        output: '마일로 바꾸는 데 성공하면 CARRID · CONNID · MILES를 gt_output에 넣어요. 이미 MI인 거리는 그대로 MI로 받아요.',
        placement: 'SPFLI에서 gt_routes에 값을 가져온 다음 이 LOOP를 실행하세요. 항공편 하나마다 Function Module을 한 번 써요.',
        reasoning: [
          '마일 값이 없으니, 단위를 바꿔 주는 Function Module을 사용해요.',
          '코드를 넣을 곳에 커서를 두고 Pattern 버튼 → CALL FUNCTION을 눌러요.',
          'UNIT_CONVERSION_SIMPLE을 입력해요. 이름을 모르면 F4 Input Help로 찾아 선택해요. Continue를 누르면 호출문이 들어갑니다.',
          '필요한 항목의 주석을 풀고 = 오른쪽에 내 변수를 적어요. EXPORTING으로 거리 INPUT · 원래 단위 UNIT_IN · 바꿀 단위 UNIT_OUT을 보냅니다. IMPORTING의 OUTPUT으로 바뀐 거리를 받아요.',
          'OUTPUT의 타입과 오류 종류 Exceptions는 SE37의 Interface에서 확인할 수 있어요. 호출한 바로 다음에 sy-subrc = 0인지 확인해요.',
          '성공하면 받은 값을 gs_output-miles에 넣고 APPEND로 gt_output에 한 줄 추가해요.'
        ],
        checks: [
          '값이 없다고 바로 Method를 쓰는 것은 아니에요. DB에서 가져올 수 있는지, 직접 계산할 수 있는지도 먼저 보세요.',
          'Pattern은 코드 틀을 넣어 주는 버튼이에요. 실제 기능은 Program을 실행해 그 코드에 도달했을 때 동작해요.',
          'Function Module의 Import 탭에 있는 값은 호출문의 EXPORTING으로 보냅니다. Export 탭에 있는 값은 IMPORTING으로 받아요.',
          '받는 타입에 맞춰 변수를 만드세요. 숫자면 숫자 변수, Structure면 같은 타입의 Structure, Table Type이면 맞는 Internal Table이 필요해요.',
          'T006에 두 단위가 등록되어 있고 Dimension이 같아야 해요. 이 예제의 MI가 내 SAP에서도 쓰는 단위 코드인지 확인하세요.',
          '단위를 바꾸는 데 실패한 것을 0마일로 처리하면 안 돼요. 이 예제는 그 항공편을 추가하지 않아요. 실제 Program에는 실패한 이유도 표시하세요.',
          '예약별 거리를 더할 때는 먼저 각 거리를 같은 단위로 바꾸세요. 성공한 값을 전체 합계와 해당 분기 합계에 더해요.'
        ],
        related: ['unit-04', 'unit-05', 'sap-tcode-reference'],
        source: {
          label: 'SAP Help · Converting Measurement Units',
          url: 'https://help.sap.com/docs/ABAP_PLATFORM_NEW/43c947c4433740c483e532a3df7054fc/48dfb0aaab14280fe10000000a42189c.html'
        },
        code: `TYPES: BEGIN OF ts_output,
         carrid TYPE spfli-carrid,
         connid TYPE spfli-connid,
         miles  TYPE p LENGTH 8 DECIMALS 3,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.
DATA gt_routes TYPE TABLE OF spfli.
DATA gs_route LIKE LINE OF gt_routes.
DATA gv_miles TYPE p LENGTH 8 DECIMALS 3.

* gt_routes is already filled from SPFLI.
LOOP AT gt_routes INTO gs_route.
  CLEAR: gs_output, gv_miles.
  CALL FUNCTION 'UNIT_CONVERSION_SIMPLE'
    EXPORTING
      input      = gs_route-distance
      unit_in    = gs_route-distid
      unit_out   = 'MI'
      round_sign = space
    IMPORTING
      output     = gv_miles
    EXCEPTIONS
      OTHERS     = 1.
  IF sy-subrc = 0.
    gs_output-carrid = gs_route-carrid.
    gs_output-connid = gs_route-connid.
    gs_output-miles = gv_miles.
    APPEND gs_output TO gt_output.
  ENDIF.
ENDLOOP.`
      },
      {
        id: 'ready',
        label: '그대로 사용',
        subtitle: '이미 구해 둔 값',
        firstThought: {
          keywords: ['WRITE'],
          hint: '보여줄 값이 이미 들어 있으면 그대로 쓰면 돼요. 다시 찾거나 계산할 필요가 없어요.'
        },
        branch: 'ready',
        persist: 'none',
        goal: '이미 계산해 둔 좌석 점유율을 화면에 보여줘요.',
        input: 'gt_output에 CARRID · CONNID · PERCENTAGE가 들어 있어요. PERCENTAGE 계산도 끝났어요.',
        output: 'PERCENTAGE가 75.00이면 75.00을 보여줘요. 예약 좌석이 없어 계산 결과가 0이면 0.00을 보여줘요.',
        placement: 'gt_output에 값을 가져오고 PERCENTAGE 계산까지 끝낸 다음 실행하세요. 여기에는 선언과 출력 LOOP만 있어요.',
        reasoning: [
          '화면에 보여줄 값은 항공편마다 계산한 PERCENTAGE예요.',
          'PERCENTAGE 칸만 만든 것인지, 계산한 값까지 넣었는지 확인해요.',
          '계산한 값이 이미 있으니 SELECT · READ TABLE로 다시 찾거나 계산할 필요가 없어요.',
          'LOOP로 한 줄씩 읽어 WRITE로 보여줘요. 값을 바꾸거나 새 줄을 넣지 않으니 MODIFY · APPEND도 필요 없어요.'
        ],
        checks: [
          'DATA로 칸을 만드는 것과, 그 칸에 필요한 값을 넣는 것은 달라요.',
          '0이나 빈칸도 맞는 결과일 수 있어요. IS INITIAL만 보고 아직 값을 안 넣었다고 생각하면 안 돼요.',
          '계산에 쓴 값이 바뀌었다면 다시 계산하세요. 계산 중이라면 끝난 뒤에 보여줘요.'
        ],
        related: ['unit-03', 'unit-05', 'unit-07'],
        code: `TYPES: BEGIN OF ts_output,
         carrid     TYPE sflight-carrid,
         connid     TYPE sflight-connid,
         percentage TYPE p LENGTH 8 DECIMALS 2,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.

* gt_output already contains the final calculated values.
LOOP AT gt_output INTO gs_output.
  WRITE: / gs_output-carrid,
           gs_output-connid,
           gs_output-percentage.
ENDLOOP.`
      }
    ]
  };
})();
