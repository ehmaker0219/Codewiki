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
          hint: 'DB Table SCUSTOM의 값을 SELECT로 조회해 출력용 테이블 gt_output에 넣어요. 아래 코드는 흐름을 보여주려고 원본 보관용 gt_customers를 거치지만, 같은 필드를 그대로 출력한다면 gt_output으로 바로 조회해도 돼요.'
        },
        branch: 'table',
        persist: 'append',
        goal: 'DB Table SCUSTOM에서 고객 번호와 이름을 조회해 출력용 테이블 gt_output에 넣어요.',
        input: 'DB Table SCUSTOM의 ID·NAME에 고객 번호와 이름이 있어요. 아직 출력용 gt_output이나 원본 보관용 gt_customers에는 조회하지 않았어요.',
        output: 'gt_output에 고객 한 명당 한 줄씩, ID와 NAME이 들어갑니다.',
        placement: 'TYPES · DATA는 Program 위쪽에 써요. SELECT부터는 START-OF-SELECTION 아래에 넣으세요.',
        tablePlan: {
          rows: [
            ['출력할 필드', '출력용 gt_output의 ID·NAME. 출력 Work Area gs_output에는 아직 조회한 고객 값이 없어요.'],
            ['필요한 원본', 'SCUSTOM의 ID·NAME을 그대로 가져와요. 계산식이나 다른 Table과의 연결은 필요 없어요.'],
            ['한 행과 칼럼', '고객 한 명이 한 행이에요. 필요한 칼럼은 ID·NAME 두 개예요.'],
            ['별도 계산용 테이블?', '필요 없어요. SELECT 결과를 gt_output에 바로 넣을 수 있어요. 아래 gt_customers는 대입·APPEND 흐름을 연습하기 위한 중간 테이블이에요.']
          ],
          decision: '출력용 테이블을 먼저 정했다고 항상 계산용 테이블도 만들어야 하는 것은 아니에요. 원본을 그대로 보여주기만 하면 중간 테이블을 생략해요.',
          next: 'ID·NAME으로 출력 Structure·gt_output 선언 → SCUSTOM SELECT → 화면에 표시. 중간 테이블을 쓰는 아래 연습에서는 SELECT → LOOP → gs_output 대입 → APPEND 순서예요.'
        },
        reasoning: [
          '출력용 gt_output에는 고객 한 명당 한 행, ID·NAME 두 칼럼만 필요해요. 그에 맞춰 ts_output·gt_output·gs_output을 선언해요.',
          'SELECT로 SCUSTOM의 ID·NAME을 gt_customers에 조회해요.',
          'LOOP가 gt_customers의 한 행을 gs_customer로 읽으면, =로 ID·NAME을 gs_output의 같은 필드에 옮겨요.',
          'APPEND gs_output TO gt_output으로 출력 행을 추가해요. DB Table SCUSTOM에 저장하는 작업은 아니에요.'
        ],
        checks: [
          '실제 과제에서는 Selection Screen에 입력한 검색조건도 SELECT에 넣으세요.',
          '고객 LOOP를 돌 때마다 값을 대입하기 전에 CLEAR로 Work Area gs_output을 비워요.',
          '값을 그대로 가져오기만 한다면 SELECT ... INTO CORRESPONDING FIELDS OF TABLE gt_output으로 바로 넣어도 돼요.'
        ],
        related: ['unit-06', 'unit-05', 'abap-sql-guide'],
        code: `TYPES: BEGIN OF ts_output,
         id   TYPE scustom-id,
         name TYPE scustom-name,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.
DATA gt_customers TYPE TABLE OF ts_output.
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
          hint: '계산용 테이블 gt_carriers에 SCARR의 CARRID·CARRNAME을 미리 조회해 둬요. 출력 행의 CARRID와 같은 행을 READ TABLE로 찾아 gs_carrier에 읽고, sy-subrc = 0이면 gs_output-carrname에 이름을 대입해요.'
        },
        branch: 'table',
        persist: 'modify',
        goal: 'gt_output의 항공사 코드로 gt_carriers에서 이름을 찾아 출력 행의 CARRNAME에 넣어요.',
        input: '출력용 테이블 gt_output의 CARRID는 채워져 있어요. 이름 조회용 계산용 테이블 gt_carriers에는 DB Table SCARR에서 조회한 CARRID·CARRNAME이 있어요. 예: LH → Lufthansa.',
        output: 'gt_output에서 CARRID가 LH인 행의 CARRNAME에 Lufthansa를 넣어요. gt_carriers에서 이름을 못 찾으면 해당 CARRNAME을 빈칸으로 둬요.',
        placement: 'gt_output과 gt_carriers에 값을 가져온 다음 이 LOOP를 실행하세요. SELECT 코드는 생략했어요.',
        tablePlan: {
          rows: [
            ['출력할 필드', 'gs_output-carrname에 항공사 이름을 채워야 해요. 현재 출력 행에는 CARRID만 있어요.'],
            ['계산용 한 행의 의미', 'gt_carriers의 한 행은 항공사 한 곳이에요. SCARR에서 항공사 목록을 가져와요.'],
            ['출력 행과 연결할 키', 'CARRID가 필요해요. gt_carriers-carrid와 현재 출력 행의 gs_output-carrid를 비교해요.'],
            ['가져올 값', 'CARRNAME이 필요해요. 따라서 계산용 칼럼은 CARRID·CARRNAME이에요. 사용하지 않는 통화·URL 등은 가져오지 않아도 돼요.']
          ],
          decision: '계산용 테이블이라고 꼭 숫자를 계산하는 것은 아니에요. gt_carriers는 출력에 필요한 이름을 찾는 참조 목록 역할이에요.',
          next: 'CARRID·CARRNAME으로 gt_carriers 선언 → 출력 LOOP 전에 SCARR를 SELECT → 출력 행마다 READ TABLE → gs_output-carrname 대입 → MODIFY.'
        },
        reasoning: [
          '계산용 gt_carriers에는 연결키 CARRID와 가져올 값 CARRNAME을 정해 선언하고, 출력 LOOP에 들어가기 전에 SELECT로 채워 둬요.',
          'LOOP로 읽은 gs_output-carrname은 아직 채우지 않았지만, gt_carriers의 CARRNAME 필드에는 조회한 이름이 있어요.',
          'READ TABLE gt_carriers로 gs_output-carrid와 CARRID가 같은 한 행을 gs_carrier에 읽어요.',
          'READ TABLE 직후 sy-subrc = 0이면 gs_carrier-carrname을 gs_output-carrname에 대입해요.',
          '같은 gt_output LOOP 안에서 MODIFY gt_output FROM gs_output으로 현재 출력 행에 반영해요. DB Table SCARR를 수정하는 것은 아니에요.'
        ],
        checks: [
          'READ TABLE은 계산용 gt_carriers에서 한 행만 읽어요. 같은 고객의 예약 여러 행을 합산하려면 예약을 담은 계산용 테이블에 LOOP를 써요.',
          'READ TABLE 전에 gs_carrier와 gs_output-carrname을 CLEAR해요. 조회에 실패해도 이전 항공사 이름이 남지 않게 해요.',
          'gt_carriers가 비었다면 SCARR를 아직 SELECT하지 않은 것인지, SELECT 결과가 0건인 것인지 구분하세요.'
        ],
        related: ['unit-05', 'unit-06'],
        code: `TYPES: BEGIN OF ts_output,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.
DATA gt_carriers TYPE TABLE OF ts_output.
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
          hint: '현재 Work Area gs_output의 SEATSOCC·SEATSMAX로 계산식을 만들어요. 나누는 값 gs_output-seatsmax를 IF로 확인하고 결과를 gs_output-percentage에 대입해요.'
        },
        branch: 'values',
        persist: 'modify',
        goal: '전체 좌석 중 예약된 좌석이 몇 %인지 계산해요.',
        input: 'gt_output에 예약 좌석 SEATSOCC와 전체 좌석 SEATSMAX가 있어요. 예: 225석 / 300석.',
        output: 'gs_output-percentage에 225 × 100 ÷ 300 = 75.00을 넣고 gt_output의 현재 행에 반영해요. SEATSMAX가 0이면 PERCENTAGE는 0으로 둬요.',
        placement: 'SFLIGHT에서 gt_output에 값을 가져온 다음 실행하세요. 여기에는 선언과 계산 LOOP만 있어요.',
        tablePlan: {
          rows: [
            ['출력할 필드', 'gs_output-percentage에 좌석 점유율을 채워요. 아직 계산한 결과는 없어요.'],
            ['계산에 필요한 값', '예약 좌석 SEATSOCC와 전체 좌석 SEATSMAX가 필요해요. 둘 다 현재 출력 Work Area gs_output에 이미 있어요.'],
            ['별도 계산용 테이블?', '필요 없어요. 현재 출력 행의 두 값으로 계산하면 되므로, 같은 값을 gt_data 같은 별도 테이블에 다시 복사하지 않아요.'],
            ['출력용 칼럼', '이 예제는 gt_output의 SEATSOCC·SEATSMAX를 계산 재료로 사용하고, 같은 행의 PERCENTAGE에 결과를 넣어요.']
          ],
          decision: '계산 재료가 출력용 테이블에 이미 있다면 그 값으로 바로 계산해요. 결과 PERCENTAGE만 새로 채우면 돼요.',
          next: '출력용 칼럼 선언 → SFLIGHT의 SEATSOCC·SEATSMAX를 gt_output에 SELECT → 출력 LOOP에서 계산 → gs_output-percentage 대입 → MODIFY.'
        },
        reasoning: [
          '계산에 필요한 예약 좌석과 전체 좌석이 gs_output에 있어요.',
          'gs_output-percentage에는 아직 계산 결과를 넣지 않았으니, gs_output-seatsocc × 100 ÷ gs_output-seatsmax로 구해요.',
          '0으로 나누면 안 돼요. IF로 먼저 확인하고, 소수점도 담을 수 있는 타입을 써요.',
          'gs_output-percentage에 계산 결과를 넣고 MODIFY gt_output FROM gs_output으로 현재 LOOP의 출력 행에 반영해요.'
        ],
        checks: [
          'TYPE i는 소수점을 담지 못해요. 소수점이 필요하면 이 예제처럼 DECIMALS를 지정하세요.',
          '계산식 대신 Function Module을 써야 한다면 위의 타입 확인 → 변수 선언 → 호출 예제로 가세요. SE37에서 입력·출력 타입을 보고 맞는 변수를 선언하며, 반환값이 헷갈리면 계산 기능을 F8로 테스트해요.',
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
          hint: '고객 LOOP마다 Work Area gs_output을 CLEAR해요. gt_bookings에서 현재 고객의 예약만 LOOP로 읽으며 gs_output의 건수에 ADD해요. 분기는 gs_booking-fldate로 나누고, 예약 ENDLOOP 뒤에 gt_output으로 APPEND해요.'
        },
        branch: 'table',
        persist: 'append',
        goal: '고객마다 2026년 예약이 총 몇 건인지, Q1–Q4에는 몇 건인지 세어 봐요.',
        input: 'DB Table SCUSTOM에 고객 A·B가 있어요. DB Table SBOOK에서 A의 2026년 FLDATE는 1월 · 3월 · 7월에 한 건씩이고, B의 2026년 예약 행은 없어요.',
        output: 'A는 총 3건이에요. Q1은 2건, Q2는 0건, Q3은 1건, Q4는 0건이에요. B도 한 줄 보여주고 모두 0건으로 표시해요.',
        placement: 'TYPES · DATA는 Program 위쪽에 써요. SELECT부터는 START-OF-SELECTION 아래에 넣으세요. SELECT는 LOOP에 들어가기 전에 한 번씩 실행해요.',
        tablePlan: {
          rows: [
            ['출력할 필드', '출력용 gt_output은 고객 한 명당 한 행이에요. ID·NAME과 최종 결과 BOOKCNT·Q1·Q2·Q3·Q4를 보여줘요.'],
            ['계산용 한 행의 의미', 'gt_bookings에는 SBOOK의 예약 한 건을 한 행으로 담아요. 아직 고객별로 합산한 행이 아니에요. 고객 목록 gt_customers에는 ID·NAME을 담아요.'],
            ['출력 행과 연결할 키', 'SBOOK의 CUSTOMID가 필요해요. 현재 고객 gs_customer-id와 비교해 그 고객의 예약만 읽어요.'],
            ['분기·계산 재료', '분기를 정하려면 FLDATE가 필요해요. 예약 한 행마다 1을 더하므로 금액이나 별도의 BOOKCNT 원본 칼럼은 필요 없어요. 계산용 칼럼은 CUSTOMID·FLDATE예요.'],
            ['계산용에서 빼도 되는 칼럼', '최종 BOOKCNT·Q1~Q4는 gs_output에서 누적해요. 취소 예약을 DB WHERE cancelled = space로만 거른다면 CANCELLED를 계산용 테이블에 담을 필요는 없어요.']
          ],
          decision: '출력에 필요한 결과에서 거꾸로 생각해요. 고객별 결과 → 고객 연결키 CUSTOMID → 분기 기준 FLDATE → 예약 한 행당 +1. SQL GROUP BY로 먼저 집계한다면 한 행의 의미와 필요한 칼럼도 바뀌어요. 예를 들어 CUSTOMID·FLDATE별로 집계한 건수는 날짜별 예약 수이므로, 그 건수를 해당 분기에 더해야 해요.',
          next: 'CUSTOMID·FLDATE로 계산용 Structure·gt_bookings 선언 → SBOOK SELECT → 고객마다 gs_output 초기화 → 해당 고객 예약 LOOP·분기별 ADD → 출력용 gt_output에 APPEND.'
        },
        reasoning: [
          '출력용 gt_output에는 고객 한 명당 한 행을 만들어요. 결과 칼럼 BOOKCNT·Q1~Q4를 정한 뒤, 이를 계산할 gt_bookings에는 예약 한 건당 CUSTOMID·FLDATE가 필요하다고 정해요.',
          '필요한 칼럼으로 ts_customer·ts_booking을 정하고 gt_customers·gt_bookings와 각각의 Work Area를 선언해요.',
          'SELECT로 SCUSTOM의 고객을 gt_customers에, SBOOK의 2026년 예약을 gt_bookings에 조회해요.',
          '바깥 LOOP가 고객을 gs_customer에 읽을 때마다 gs_output을 CLEAR해요. 안쪽 LOOP는 gt_bookings에서 CUSTOMID = gs_customer-id인 예약만 gs_booking에 읽어요.',
          '예약 한 행마다 gs_output-bookcnt와 해당 분기의 gs_output-q1~q4 중 하나에 1씩 더해요.',
          '안쪽 예약 ENDLOOP 뒤에 APPEND gs_output TO gt_output을 실행해요. 예약이 없는 고객도 건수가 0인 출력 행으로 추가돼요.'
        ],
        checks: [
          '분기는 SBOOK에서 조회한 gs_booking-fldate의 월로 정해요. 출발일 FLDATE와 예약일 ORDER_DATE를 헷갈리지 마세요.',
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
TYPES: BEGIN OF ts_customer,
         id TYPE scustom-id, name TYPE scustom-name,
       END OF ts_customer.
TYPES: BEGIN OF ts_booking,
         customid TYPE sbook-customid,
         fldate TYPE sbook-fldate,
       END OF ts_booking.
DATA gt_customers TYPE TABLE OF ts_customer.
DATA gs_customer LIKE LINE OF gt_customers.
DATA gt_bookings TYPE TABLE OF ts_booking.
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
          hint: '현재 Work Area gs_output-bookcnt의 최종 예약 건수를 IF로 비교해 gs_output-grade를 정해요. 특정 값마다 나누려면 CASE를 써요. 예약 건수를 모두 합산한 다음 등급을 정해야 해요.'
        },
        branch: 'values',
        persist: 'modify',
        goal: 'gt_output 각 행의 BOOKCNT를 보고 같은 행의 GRADE에 P · G · S를 넣어요.',
        input: 'gt_output의 BOOKCNT에 고객별 전체 예약 건수가 들어 있어요. 10건 초과면 P, 4건 이하면 S, 나머지는 G예요.',
        output: 'BOOKCNT가 12이면 P, 7이면 G, 4이면 S예요. 0건인 고객도 이 규칙에서는 S예요.',
        placement: '고객별 예약을 모두 세어 gt_output 각 행의 BOOKCNT에 넣은 다음 이 LOOP를 실행하세요. 예약을 합산하는 LOOP가 끝나기 전에는 등급을 정하지 않아요.',
        tablePlan: {
          rows: [
            ['출력할 필드', '출력용 gt_output의 GRADE가 아직 비어 있어요. 현재 행의 최종 예약 건수 BOOKCNT로 등급을 정해요.'],
            ['조건 비교에 필요한 값', 'BOOKCNT는 이미 gs_output에 있어요. P·G·S 기준은 문제에서 주어진 조건이에요.'],
            ['별도 계산용 테이블?', '필요 없어요. 이 단계에서는 예약 원본을 다시 읽지 않고, 출력 행에 계산해 둔 BOOKCNT를 비교해요.'],
            ['처리할 순서', 'BOOKCNT를 아직 구하지 않았다면 먼저 예약용 계산 테이블의 칼럼을 정하고 예약을 모두 합산해요. 그 뒤에 GRADE를 정해요.']
          ],
          decision: '등급을 구하려고 예약 원본을 매번 다시 조회할 필요는 없어요. 출력용 테이블에 완성된 BOOKCNT가 있으면 그 값을 재사용해요.',
          next: 'BOOKCNT 최종 합산 완료 → 출력 LOOP → IF·ELSEIF·ELSE로 gs_output-grade 결정 → MODIFY.'
        },
        reasoning: [
          'gt_output 각 행의 GRADE에 아직 등급을 넣지 않았으니, 문제에 나온 조건으로 정해요.',
          'LOOP로 읽은 gs_output-bookcnt가 현재 고객의 최종 예약 건수인지 확인해요.',
          '4건과 10건일 때 어느 등급인지 확인하고 IF · ELSEIF · ELSE로 나눕니다.',
          'gs_output-grade에 등급을 대입하고 MODIFY gt_output FROM gs_output으로 현재 LOOP의 출력 행에 반영해요.'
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
          keywords: ['SE37 · Interface', 'CALL FUNCTION / CALL METHOD', 'EXPORTING / IMPORTING'],
          hint: 'Pattern에서 Function Module을 찾은 뒤 이름을 더블클릭해 SE37에서 Interface의 방향·타입을 확인해요. 헷갈리면 계산용 기능을 Test/Execute(F8)로 실행해 반환값을 봐요. 그 타입에 맞는 변수를 선언하고 호출문에 연결해요. Method는 SE24의 Parameters를 확인해요.'
        },
        branch: 'function',
        persist: 'append',
        goal: 'UNIT_CONVERSION_SIMPLE을 써서 항공편 거리를 마일(MI)로 바꿔요.',
        input: 'DB Table SPFLI에서 조회한 CARRID·CONNID·DISTANCE·DISTID가 계산용 테이블 gt_routes에 있어요. 아직 각 행의 거리를 MI로 변환하지 않았어요.',
        output: '변환에 성공하면 gv_miles의 결과를 gs_output-miles에 넣고 CARRID·CONNID와 함께 gt_output에 한 행 추가해요. 원래 단위가 MI이면 MI 값으로 받아요.',
        placement: 'SPFLI에서 gt_routes에 값을 가져온 다음 이 LOOP를 실행하세요. 항공편 하나마다 Function Module을 한 번 써요.',
        tablePlan: {
          rows: [
            ['출력할 필드', '출력용 gt_output에 CARRID·CONNID와 변환한 MILES를 넣어요. MILES는 아직 계산하지 않았어요.'],
            ['먼저 Interface 확인', 'SE37에서 Import·Export·Changing·Tables의 방향과 Typing·Associated Type을 봐요. 타입 이름을 열어 단일 값인지, Structure인지, Table Type인지 확인한 뒤 내 변수를 선언해요.'],
            ['반환값이 헷갈리면', '계산용 UNIT_CONVERSION_SIMPLE을 열고 Test/Execute(F8)에서 INPUT·UNIT_IN·UNIT_OUT에 실습값을 넣어 실행해 봐요. OUTPUT의 결과와 Exceptions를 확인해요.'],
            ['계산용 한 행의 의미', 'gt_routes의 한 행은 SPFLI의 항공 노선 한 개예요. 원래 거리와 원래 단위를 보관해요.'],
            ['출력에 함께 넣을 키', '노선을 구분할 CARRID·CONNID가 필요해요. 이 예제는 현재 gs_route의 두 값을 gs_output으로 옮겨 새 출력 행을 만들어요.'],
            ['Function Module 입력 재료', 'INPUT에 보낼 DISTANCE, UNIT_IN에 보낼 DISTID가 필요해요. UNIT_OUT은 항상 MI이므로 계산용 칼럼으로 반복 저장하지 않아도 돼요.'],
            ['결과를 받을 변수', 'OUTPUT에 맞는 숫자 변수 gv_miles를 선언해요. 이 예제는 소수점 3자리의 p 타입을 선택했어요. 반환 타입이 Structure라면 Work Area, Table Type이라면 그 Table Type의 Internal Table을 준비해야 해요.']
          ],
          decision: '계산용 칼럼은 CARRID·CONNID·DISTANCE·DISTID예요. 변환한 MILES는 호출 결과이므로 출력용 칼럼에 둬요. 호출 전에 DISTANCE와 DISTID를 먼저 준비해야 해요.',
          next: 'Pattern으로 대상 찾기 → SE37에서 타입 확인·필요하면 F8 테스트 → 입력용 칼럼과 반환 변수 선언 → SPFLI SELECT → 노선 LOOP에서 호출 → 성공한 결과를 gs_output에 대입 → APPEND.'
        },
        reasoning: [
          '코드를 넣을 곳에 커서를 두고 Pattern → CALL FUNCTION에서 UNIT_CONVERSION_SIMPLE을 선택해요. 이름을 모르면 F4 Input Help로 찾고 Continue로 호출문을 넣어요.',
          'Function Module 이름을 더블클릭해 열거나 SE37에서 Display해요. Import·Export·Changing·Tables의 Typing과 Associated Type을 확인해요. Export에 있다는 것은 반환 방향이라는 뜻이며, 단일 값인지 Table인지는 타입을 봐야 해요.',
          '반환값이 헷갈리면 이 계산용 Function Module을 Test/Execute(F8)로 열어요. INPUT에 거리, UNIT_IN에 원래 단위, UNIT_OUT에 MI를 넣고 Execute해 OUTPUT과 Exceptions를 확인해요.',
          '확인한 타입에 맞춰 변수를 선언해요. 이 예제는 OUTPUT을 받을 숫자 변수 gv_miles를 p LENGTH 8 DECIMALS 3으로 준비해요. Generic 타입이면 문서·테스트 결과를 참고해 허용되는 구체 타입과 소수 자릿수를 정해요.',
          '계산용 gt_routes에는 CARRID·CONNID·DISTANCE·DISTID를 선언해요. SPFLI에서 조회한 뒤 LOOP로 gs_route에 한 노선씩 읽어요.',
          '호출문의 EXPORTING에서 INPUT = gs_route-distance, UNIT_IN = gs_route-distid, UNIT_OUT = MI를 연결해요. IMPORTING의 OUTPUT = gv_miles로 변환 결과를 받아요.',
          '예제처럼 EXCEPTIONS를 처리하고, 호출한 바로 다음에 sy-subrc = 0인지 확인해요.',
          '호출에 성공하면 gv_miles를 gs_output-miles에 대입하고 APPEND gs_output TO gt_output으로 출력 행을 추가해요.'
        ],
        checks: [
          '출력 Work Area의 필드를 아직 채우지 않았다고 바로 Method를 쓰는 것은 아니에요. 필요한 결과가 DB Table에 있는지, 조회한 값으로 직접 계산할 수 있는지 먼저 확인해요.',
          'Pattern은 코드 틀을 넣어 주는 버튼이에요. 실제 기능은 Program을 실행해 그 코드에 도달했을 때 동작해요.',
          'Function Module의 Import 탭에 있는 값은 호출문의 EXPORTING으로 보냅니다. Export 탭에 있는 값은 IMPORTING으로 받아요.',
          '받는 타입에 맞춰 변수를 만드세요. 숫자면 숫자 변수, Structure면 같은 타입의 Structure, Table Type이면 맞는 Internal Table이 필요해요.',
          'T006에 두 단위가 등록되어 있고 Dimension이 같아야 해요. 이 예제의 MI가 내 SAP에서도 쓰는 단위 코드인지 확인하세요.',
          '단위 변환에 실패했다고 0마일로 처리하면 안 돼요. 이 예제는 그 항공편의 행을 gt_output에 APPEND하지 않아요. 실제 Program에는 실패한 이유도 표시하세요.',
          '예약별 거리를 합산하는 과제라면 예약 LOOP 안에서 현재 예약의 거리를 같은 단위로 변환한 뒤, 성공한 결과만 출력 Work Area의 전체·분기 합계 필드에 더해요.'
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
TYPES: BEGIN OF ts_route,
         carrid TYPE spfli-carrid,
         connid TYPE spfli-connid,
         distance TYPE spfli-distance,
         distid TYPE spfli-distid,
       END OF ts_route.
DATA gt_routes TYPE TABLE OF ts_route.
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
          hint: '출력용 테이블 gt_output 각 행의 PERCENTAGE에 최종 계산 결과가 이미 들어 있어요. LOOP로 gs_output에 읽어 WRITE로 출력해요. DB Table을 다시 조회하거나 재계산할 필요가 없어요.'
        },
        branch: 'ready',
        persist: 'none',
        goal: '출력용 테이블 gt_output에 저장한 최종 좌석 점유율을 화면에 보여줘요.',
        input: 'gt_output에 CARRID · CONNID · PERCENTAGE가 들어 있어요. PERCENTAGE 계산도 끝났어요.',
        output: 'PERCENTAGE가 75.00이면 75.00을 보여줘요. 예약 좌석이 없어 계산 결과가 0이면 0.00을 보여줘요.',
        placement: 'gt_output에 값을 가져오고 PERCENTAGE 계산까지 끝낸 다음 실행하세요. 여기에는 선언과 출력 LOOP만 있어요.',
        tablePlan: {
          rows: [
            ['출력할 필드', '출력용 gt_output의 CARRID·CONNID·PERCENTAGE를 보여줘요.'],
            ['현재 출력 행의 상태', 'gs_output으로 읽은 PERCENTAGE에는 이미 최종 계산 결과가 있어요. 0.00도 실제 결과일 수 있어요.'],
            ['별도 계산용 테이블?', '필요 없어요. 값을 찾거나 새로 계산할 단계가 끝났으므로 DB 조회·계산용 칼럼 설계를 다시 하지 않아요.']
          ],
          decision: '필요한 결과가 출력용 테이블에 이미 완성되어 있다면 그대로 사용해요. 추가 테이블을 만들거나 같은 값을 다시 계산하지 않아요.',
          next: '완성된 gt_output의 한 행을 gs_output으로 읽기 → 화면에 표시.'
        },
        reasoning: [
          '화면에 보여줄 값은 항공편마다 계산한 PERCENTAGE예요.',
          'gt_output의 PERCENTAGE 필드만 선언한 것인지, 각 행에 계산한 값까지 넣었는지 확인해요.',
          'gt_output 각 행에 최종 계산 결과가 있으니 SELECT · READ TABLE로 다시 찾거나 계산할 필요가 없어요.',
          'LOOP AT gt_output INTO gs_output으로 한 행씩 읽어 gs_output-percentage를 WRITE해요. gt_output의 행을 수정·추가하지 않으므로 MODIFY · APPEND도 필요 없어요.'
        ],
        checks: [
          'DATA로 Internal Table·Work Area를 선언하는 것과, 그 안의 필드에 조회·계산한 값을 넣는 것은 달라요.',
          'gs_output-percentage가 0이어도 실제 계산 결과일 수 있어요. IS INITIAL만 보고 계산 전이라고 판단하지 마세요.',
          '좌석 점유율 계산에 쓴 SEATSOCC·SEATSMAX가 바뀌었다면 PERCENTAGE를 다시 계산해 gt_output에 반영한 뒤 출력하세요.'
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
