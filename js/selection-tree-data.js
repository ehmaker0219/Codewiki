/* Classic ABAP: turn Selection Screen input into SELECT conditions. */
(function () {
  'use strict';

  window.CodeWikiSelectionTreeData = {
    scenarios: [
      {
        id: 'parameter',
        label: '값 하나를 그대로 비교',
        branch: 'same',
        keywords: ['PARAMETERS', '='],
        hint: '항공사 코드처럼 입력한 값과 DB에 저장된 값이 같은 모양이면 =로 비교해요.',
        goal: '입력한 항공사 코드와 같은 항공편만 가져와요.',
        input: 'pa_carr에 LH를 입력했어요. SFLIGHT-CARRID에도 LH라는 코드가 저장돼요.',
        output: 'CARRID가 LH인 SFLIGHT의 줄만 gt_output에 들어가요.',
        reasoning: [
          '입력값이 코드 하나이고, DB에서도 같은 코드를 비교할 수 있어요.',
          'PARAMETERS로 pa_carr를 만들어요.',
          'WHERE carrid = pa_carr로 같은 코드만 가져와요.'
        ],
        checks: [
          '이 예제는 OBLIGATORY로 입력을 필수로 했어요.',
          'PARAMETERS를 비워도 = 조건이 자동으로 사라지지는 않아요. 빈값과 같은 데이터를 찾게 돼요.',
          '이름 일부를 검색하는 요구라면 = 대신 LIKE와 검색 문자열을 준비해야 해요. 입력칸 종류만 보고 =를 정하지 마세요.'
        ],
        code: `DATA gt_output TYPE TABLE OF sflight.
PARAMETERS pa_carr TYPE sflight-carrid OBLIGATORY.

START-OF-SELECTION.
  SELECT * FROM sflight
    INTO TABLE gt_output
    WHERE carrid = pa_carr.`,
        placement: '선언은 Program 위쪽에, SELECT는 START-OF-SELECTION 아래에 넣어요. 조회한 gt_output을 ALV에 연결하는 부분은 생략했어요.',
        related: ['unit-07', 'unit-06', 'abap-sql-guide']
      },
      {
        id: 'options',
        label: '입력한 조건들을 그대로 사용',
        branch: 'same',
        keywords: ['SELECT-OPTIONS', 'IN'],
        hint: '한 값·여러 값·범위·제외를 골라도 SELECT의 IN은 그대로예요. SIGN과 OPTION에 적힌 조건을 IN이 처리해요.',
        goal: 'Selection Screen에서 고른 항공사 조건을 그대로 적용해요.',
        input: '예: AA와 LH를 각각 포함하거나, 특정 코드를 제외할 수 있어요.',
        output: 'so_carr에 담긴 포함·제외 조건을 만족하는 항공편만 가져와요.',
        reasoning: [
          '입력한 항공사 코드와 SFLIGHT-CARRID는 같은 형식이에요.',
          'SELECT-OPTIONS에는 SIGN · OPTION · LOW · HIGH가 있는 조건 목록이 만들어져요.',
          '조건 목록 전체를 WHERE carrid IN so_carr에 넘겨요. 한 줄씩 읽어 =나 BETWEEN으로 바꿀 필요가 없어요.'
        ],
        checks: [
          'I / EQ / AA는 AA 포함, I / BT / AA / LH는 AA부터 LH까지 포함, E / EQ / SQ는 SQ 제외예요.',
          'so_carr에 조건이 한 줄도 없으면 IN so_carr는 항공사를 제한하지 않아요. 다른 WHERE 조건은 그대로 적용돼요.',
          'WHERE carrid = so_carr-low로 바꾸면 여러 줄과 제외 조건을 놓쳐요.'
        ],
        code: `DATA gv_carr TYPE sflight-carrid.
DATA gt_output TYPE TABLE OF sflight.
SELECT-OPTIONS so_carr FOR gv_carr.

START-OF-SELECTION.
  SELECT * FROM sflight
    INTO TABLE gt_output
    WHERE carrid IN so_carr.`,
        placement: 'so_carr가 한 조건이든 여러 조건이든 같은 SELECT를 사용해요. =와 IN은 입력칸 개수가 아니라 값과 조건 목록의 차이예요.',
        related: ['unit-07', 'unit-06', 'abap-sql-guide', 'basic-session-review']
      },
      {
        id: 'no-extension',
        label: '한 줄만 입력하게 한 경우',
        branch: 'same',
        keywords: ['NO-EXTENSION', 'IN'],
        hint: 'NO-EXTENSION은 여러 조건을 추가하는 버튼을 숨겨요. 조건 목록이 값 하나로 바뀌는 것은 아니므로 여전히 IN을 써요.',
        goal: '출발일 조건을 한 줄만 입력받고 그대로 조회해요.',
        input: '예: 2026.01.01부터 2026.12.31까지. 한 조건 줄에 LOW와 HIGH를 함께 입력할 수 있어요.',
        output: '그 날짜 조건에 맞는 SFLIGHT의 줄만 가져와요.',
        reasoning: [
          '여러 조건 줄은 필요 없지만 날짜 범위는 입력받고 싶어요.',
          'SELECT-OPTIONS 뒤에 NO-EXTENSION을 붙여요.',
          '입력값도 날짜, DB 값도 날짜이므로 변환 없이 WHERE fldate IN so_date를 써요.'
        ],
        checks: [
          '한 줄 제한은 한 값만 입력하라는 뜻이 아니에요. LOW부터 HIGH까지의 범위도 한 줄이에요.',
          'NO INTERVALS는 기본 화면의 HIGH 입력칸을 숨겨요. 이것만 쓰면 여러 값 선택 창에서는 범위를 넣을 수도 있어요.',
          'NO-EXTENSION과 NO INTERVALS를 함께 써도 =만 허용되는 것은 아니에요. SIGN · OPTION을 가진 SELECT-OPTIONS이므로 IN을 유지하세요.',
          '미입력 시 IN so_date는 날짜를 제한하지 않아요. 필수 입력이 필요하면 OBLIGATORY를 추가하세요.'
        ],
        code: `DATA gv_date TYPE sflight-fldate.
DATA gt_output TYPE TABLE OF sflight.
SELECT-OPTIONS so_date FOR gv_date NO-EXTENSION.

START-OF-SELECTION.
  SELECT * FROM sflight
    INTO TABLE gt_output
    WHERE fldate IN so_date.`,
        placement: 'NO-EXTENSION은 Selection Screen의 입력 방식을 바꿔요. 이미 날짜를 입력받았다면 READ TABLE로 날짜를 다시 만들 필요가 없어요.',
        related: ['unit-07', 'abap-sql-guide', 'basic-session-review']
      },
      {
        id: 'radio',
        label: 'Radio Button으로 고른 경우',
        branch: 'convert',
        keywords: ["CASE 'X'", 'WHEN', 'APPEND … TO', 'IN'],
        hint: "CASE 'X'는 값이 X인 Radio Button을 찾아요. WHEN에서 RS_GESCH에 조건 한 줄을 채우고 RT_GESCH에 APPEND해요.",
        goal: "CASE 'X'로 고른 버튼을 찾아 RT_GESCH에 검색조건을 넣어요.",
        input: 'PA_ALL은 전체, PA_MAN은 남성, PA_WON은 여성이에요. 같은 GROUP에서는 하나만 선택돼요. 이 과제의 GESCH 코드는 남성 1, 여성 2예요.',
        output: '남성이면 I / EQ / 1, 여성이면 I / EQ / 2를 RT_GESCH에 넣어요. 전체면 비워 두고 WHERE GESCH IN RT_GESCH로 조회해요.',
        reasoning: [
          'RT_GESCH는 조건 목록, RS_GESCH는 조건 한 줄을 작성하는 Work Area로 선언해요.',
          "CASE 'X' 아래에 WHEN PA_MAN과 WHEN PA_WON을 써요. PA_MAN이 X면 첫 번째, PA_WON이 X면 두 번째 분기를 실행해요.",
          'RS_GESCH의 SIGN=I, OPTION=EQ, LOW=1 또는 2를 채워요.',
          'APPEND RS_GESCH TO RT_GESCH로 조건 한 줄을 목록에 넣어요. 전체를 골랐다면 어느 분기도 실행하지 않아 목록이 비어 있어요.',
          'SELECT에서는 WHERE GESCH IN RT_GESCH로 조건 목록 전체를 사용해요.'
        ],
        checks: [
          "CASE PA_MAN이 아니라 CASE 'X'예요. WHEN PA_MAN은 PA_MAN의 값이 X인지 비교해요.",
          'RS_GESCH는 한 줄, RT_GESCH는 목록이에요. WHERE GESCH IN RT_GESCH에 목록을 넘기고, RS_GESCH를 넘기지 않아요.',
          'REFRESH RT_GESCH로 이전 조건을 지우고 CLEAR RS_GESCH로 작성할 줄을 비워요. 전체 선택 시 빈 LOW를 가진 EQ 줄을 넣지 않아요.',
          '1·2는 이 과제의 값이에요. 다른 Table에서는 GESCH의 타입과 실제 코드를 확인하세요. 빈 RT_GESCH는 성별을 제한하지 않으며, 다른 WHERE 조건은 그대로 적용돼요.'
        ],
        code: `TYPES TY_GESCH TYPE C LENGTH 1.
DATA RT_GESCH TYPE RANGE OF TY_GESCH.
DATA RS_GESCH LIKE LINE OF RT_GESCH.
PARAMETERS: PA_ALL RADIOBUTTON GROUP GEN DEFAULT 'X',
            PA_MAN RADIOBUTTON GROUP GEN,
            PA_WON RADIOBUTTON GROUP GEN.

START-OF-SELECTION.
  REFRESH RT_GESCH.
  CLEAR RS_GESCH.

  CASE 'X'.
    WHEN PA_MAN.
      RS_GESCH-SIGN = 'I'.
      RS_GESCH-OPTION = 'EQ'.
      RS_GESCH-LOW = '1'.
      APPEND RS_GESCH TO RT_GESCH.
    WHEN PA_WON.
      RS_GESCH-SIGN = 'I'.
      RS_GESCH-OPTION = 'EQ'.
      RS_GESCH-LOW = '2'.
      APPEND RS_GESCH TO RT_GESCH.
  ENDCASE.

* SELECT의 WHERE 조건에 연결: WHERE GESCH IN RT_GESCH`,
        placement: '주신 변수명을 유지한 검색조건 생성 부분이에요. 실제 SELECT에는 WHERE GESCH IN RT_GESCH를 넣으세요. TY_GESCH는 예제용 1자리 타입이며, 실제 과제에서는 GESCH Field의 타입을 사용하세요. Selection Texts는 PA_ALL=전체, PA_MAN=남성, PA_WON=여성으로 지정해요.',
        related: ['unit-07', 'unit-05', 'abap-sql-guide']
      },
      {
        id: 'year',
        label: '연도를 날짜 범위로 바꾸기',
        branch: 'convert',
        keywords: ['READ TABLE', 'sy-subrc = 0', 'gv_begda · gv_endda', 'BETWEEN'],
        hint: '입력은 1990 같은 연도, DB 값은 19900315 같은 날짜라면 바로 IN으로 비교하지 않아요. 연도를 읽어 시작일과 종료일을 만든 뒤 BETWEEN으로 비교해요.',
        goal: 'READ TABLE로 연도 조건을 읽고 gv_begda와 gv_endda를 만들어요.',
        input: 'so_bdt에 한 연도 또는 연도 범위를 입력해요. 예: 1990 → 19900101부터 19901231까지.',
        output: '출생연도 검색에서는 생년월일이 그 사이에 있는 사람을 찾아요. 아래 코드는 같은 방식을 SAP 항공 모델의 출발일 FLDATE에 적용한 예제예요.',
        reasoning: [
          'NO-EXTENSION으로 입력할 조건을 한 줄로 제한해요. 이름 so_bdt는 사용하던 이름을 그대로 써요.',
          'READ TABLE로 so_bdt의 첫 줄을 gs_bdt에 읽고, 바로 sy-subrc = 0인지 확인해요.',
          '이 예제는 포함(I)의 같은 연도(EQ) 또는 연도 범위(BT)만 처리해요. 다른 조건은 안내 후 중단해요.',
          'LOW 연도에 0101을 붙여 gv_begda를 만들어요. EQ는 LOW, BT는 HIGH 연도에 1231을 붙여 gv_endda를 만들어요.',
          'DB의 날짜를 BETWEEN gv_begda AND gv_endda로 비교해요. 조건 줄이 없으면 날짜 제한 없이 조회해요.'
        ],
        checks: [
          'READ TABLE 직후의 sy-subrc = 0은 조건 줄을 읽었다는 뜻이에요. 해당 연도에 태어난 사람이 있다는 뜻이 아니에요.',
          'NO-EXTENSION만 붙여도 제외(E)·이상(GE) 같은 조건을 고를 수 있어요. 이 예제는 이를 지원하지 않으므로 검증하고 중단해요.',
          'NO-EXTENSION 없이 여러 줄을 받는다면 INDEX 1만 읽으면 나머지 조건이 사라져요. 각 줄을 날짜 조건으로 변환해 RANGES에 넣는 별도 처리가 필요해요.',
          '0000년과 시작 연도보다 작은 종료 연도는 막아요. 미입력 때 초기값인 gv_begda·gv_endda로 BETWEEN을 실행하지 않아요.',
          '실제 출생연도 과제에서는 SFLIGHT와 FLDATE를 과제의 Table과 생년월일 Field로 바꾸세요. 생년월일 Field가 GBDAT이면 WHERE gbdat BETWEEN gv_begda AND gv_endda예요.'
        ],
        code: `DATA gv_year TYPE n LENGTH 4.
DATA gv_begda TYPE d.
DATA gv_endda TYPE d.
DATA gt_output TYPE TABLE OF sflight.
SELECT-OPTIONS so_bdt FOR gv_year NO-EXTENSION.
DATA gs_bdt LIKE LINE OF so_bdt.

START-OF-SELECTION.
  CLEAR: gs_bdt, gv_begda, gv_endda.
  READ TABLE so_bdt INTO gs_bdt INDEX 1.
  IF sy-subrc = 0.
    IF gs_bdt-sign <> 'I' OR gs_bdt-low = '0000'.
      MESSAGE '포함 조건과 0001년 이상의 연도를 입력하세요.'
        TYPE 'S' DISPLAY LIKE 'E'.
      RETURN.
    ENDIF.

    CASE gs_bdt-option.
      WHEN 'EQ'.
        CONCATENATE gs_bdt-low '0101' INTO gv_begda.
        CONCATENATE gs_bdt-low '1231' INTO gv_endda.
      WHEN 'BT'.
        IF gs_bdt-high < gs_bdt-low.
          MESSAGE '종료 연도는 시작 연도 이상이어야 해요.'
            TYPE 'S' DISPLAY LIKE 'E'.
          RETURN.
        ENDIF.
        CONCATENATE gs_bdt-low '0101' INTO gv_begda.
        CONCATENATE gs_bdt-high '1231' INTO gv_endda.
      WHEN OTHERS.
        MESSAGE '이 예제는 EQ와 BT 조건만 지원해요.'
          TYPE 'S' DISPLAY LIKE 'E'.
        RETURN.
    ENDCASE.

    SELECT * FROM sflight
      INTO TABLE gt_output
      WHERE fldate BETWEEN gv_begda AND gv_endda.
  ELSE.
*   No year condition: do not filter by date.
    SELECT * FROM sflight
      INTO TABLE gt_output.
  ENDIF.`,
        placement: '연도→날짜 변환과 조회를 보여주는 예제예요. 출생연도 과제에서도 READ TABLE → sy-subrc 확인 → gv_begda·gv_endda 만들기 → BETWEEN 순서는 같아요. 실제 SAP 실행은 확인하지 않았어요.',
        related: ['unit-07', 'unit-05', 'unit-06', 'abap-sql-guide', 'basic-session-review']
      },
      {
        id: 'ranges',
        label: 'Program에서 조건 만들기',
        branch: 'convert',
        keywords: ['RANGES', 'SIGN · OPTION · LOW · HIGH', 'APPEND', 'IN'],
        hint: '사용자가 직접 입력하지 않는 검색조건은 Program에서 RANGES에 담을 수 있어요. SELECT에서는 SELECT-OPTIONS와 똑같이 IN을 써요.',
        goal: 'Program이 정한 AA와 LH의 항공편을 가져와요.',
        input: 'AA와 LH를 조회한다는 규칙이 있어요. 두 코드를 입력받는 Selection Screen은 만들지 않아요.',
        output: 'CARRID가 AA 또는 LH인 항공편이 gt_output에 들어가요.',
        reasoning: [
          '비교할 Field와 같은 타입으로 RANGES를 선언해요.',
          'SIGN=I, OPTION=EQ, LOW=AA를 채우고 APPEND해요.',
          '다음 조건 줄은 CLEAR 후 LOW=LH로 채워 APPEND해요.',
          'WHERE carrid IN gr_carr로 두 조건을 한 번에 적용해요.'
        ],
        checks: [
          'RANGES는 조회 결과를 담는 gt_output과 달라요. 어떤 데이터를 가져올지 정하는 조건을 담아요.',
          '모두 I/EQ인 두 줄은 AA 그리고 LH가 아니라 AA 또는 LH라는 뜻이에요.',
          '특정 코드를 제외하려면 SIGN=E, OPTION=EQ, LOW=제외할 코드를 조건 줄에 넣어요. 포함 조건들의 결과에서 제외 조건에 해당하는 데이터를 빼요.',
          '조건이 없으면 IN은 해당 Field를 제한하지 않아요. 조건을 만들지 못했다면 아무것도 조회하지 않도록 해야 하는 요구에서는, SELECT 전에 빈 RANGES를 검사해 중단하세요.'
        ],
        code: `DATA gv_carr TYPE sflight-carrid.
DATA gt_output TYPE TABLE OF sflight.
RANGES gr_carr FOR gv_carr.

START-OF-SELECTION.
  REFRESH gr_carr.

  CLEAR gr_carr.
  gr_carr-sign = 'I'.
  gr_carr-option = 'EQ'.
  gr_carr-low = 'AA'.
  APPEND gr_carr.

  CLEAR gr_carr.
  gr_carr-sign = 'I'.
  gr_carr-option = 'EQ'.
  gr_carr-low = 'LH'.
  APPEND gr_carr.

  SELECT * FROM sflight
    INTO TABLE gt_output
    WHERE carrid IN gr_carr.`,
        placement: '위 코드는 구문법의 RANGES와 Header Line을 사용해요. 실제 과제에서는 하드코딩한 AA·LH 대신 앞에서 구한 값을 LOW에 넣을 수 있어요.',
        related: ['unit-05', 'unit-07', 'abap-sql-guide']
      }
    ]
  };
})();
