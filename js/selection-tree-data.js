/* Classic ABAP: turn Selection Screen input into SELECT conditions. */
(function () {
  'use strict';

  window.CodeWikiSelectionTreeData = {
    scenarios: [
      {
        id: 'parameter',
        label: '입력 코드와 DB 코드 비교',
        branch: 'parameters',
        keywords: ['PARAMETERS', '='],
        inputOptions: ['OBLIGATORY', 'F4'],
        hint: 'Selection Screen에서 입력받은 pa_carr와 DB Table SFLIGHT의 CARRID를 WHERE carrid = pa_carr로 비교해요. 두 코드가 같은 행만 조회해요.',
        goal: 'SFLIGHT에서 입력한 항공사 코드와 일치하는 행을 gt_output으로 가져와요.',
        input: 'Selection Screen의 pa_carr에 LH를 입력했어요. DB Table SFLIGHT의 CARRID에도 같은 형식의 항공사 코드가 저장돼요.',
        output: 'WHERE carrid = pa_carr로 조회하면, SFLIGHT에서 CARRID가 LH인 행만 결과 Internal Table gt_output에 들어가요.',
        reasoning: [
          'DB Table SFLIGHT의 CARRID에 저장된 항공사 코드와 비교하려는 거예요.',
          'PARAMETERS로 pa_carr를 선언해요. 필수 입력이면 OBLIGATORY를 붙이고, 값을 미리 채우려면 DEFAULT를 써요.',
          'WHERE carrid = pa_carr로 DB 코드와 입력값이 같은 행을 골라 gt_output에 담아요.'
        ],
        checks: [
          'OBLIGATORY는 빈칸을 막아요. 실제로 존재하는 항공사인지 확인하려면 별도로 검사해요. F4로 값을 골라도 직접 입력한 값은 검사가 필요해요.',
          "PUSHBUTTON에 USER-COMMAND hid를 지정했다면 AT SELECTION-SCREEN에서 SSCRFIELDS-UCOMM = 'HID'일 때 상태를 바꿔요. 이 입력칸을 숨길 때는 AT SELECTION-SCREEN OUTPUT의 LOOP AT SCREEN에서 SCREEN-NAME = 'PA_CARR'를 찾아 MODIFY SCREEN으로 반영해요.",
          'PARAMETERS를 비워도 WHERE의 = 조건이 사라지지는 않아요. 이 문자형 예제에서는 DB 필드 CARRID가 빈값인 행을 찾게 돼요.',
          '이름 일부를 검색하는 요구라면 = 대신 LIKE와 검색 문자열을 준비해야 해요. 입력칸 종류만 보고 =를 정하지 마세요.'
        ],
        code: `DATA gt_output TYPE TABLE OF sflight.
PARAMETERS pa_carr TYPE sflight-carrid OBLIGATORY.

START-OF-SELECTION.
  SELECT * FROM sflight
    INTO TABLE gt_output
    WHERE carrid = pa_carr.`,
        placement: '선언은 Program 위쪽에, SELECT는 START-OF-SELECTION 아래에 넣어요. 조회한 gt_output을 ALV에 연결하는 부분은 생략했어요.',
        related: ['unit-07', 'bc405-02', 'unit-06', 'abap-sql-guide']
      },
      {
        id: 'parameter-like',
        label: 'PARAMETERS · LIKE와 와일드카드로 이름 검색',
        branch: 'parameters',
        keywords: ['PARAMETERS', 'CONCATENATE', 'LIKE', '% · _'],
        hint: 'PARAMETERS는 입력값 하나를 받아요. 이름 일부를 찾으려면 입력값 양쪽에 %를 붙여 gv_name을 만들고, DB Table SCUSTOM의 NAME과 LIKE로 비교해요.',
        goal: 'SCUSTOM에서 입력한 글자가 NAME에 포함된 고객을 gt_output으로 가져와요.',
        input: 'pa_name에 Anna를 입력해요. Program에서 gv_name을 %Anna%로 만들어요. 사용자가 %를 직접 입력할 필요는 없어요.',
        output: 'WHERE name LIKE gv_name으로 조회해 NAME에 Anna가 포함된 고객만 gt_output에 담아요. 고객별 합계까지 계산하는 Report라면 이 고객들의 예약을 gt_data로 가져와 계산을 이어가요.',
        reasoning: [
          '먼저 DB 필드 SCUSTOM-NAME에서 전체 이름 일치가 필요한지, 이름 일부 포함 검색이 필요한지 정해요.',
          'PARAMETERS pa_name으로 검색어 하나를 받고, gv_name은 %를 더 붙여도 잘리지 않도록 TYPE string으로 선언해요.',
          "START-OF-SELECTION에서 CONCATENATE '%' pa_name '%' INTO gv_name.으로 검색 패턴을 만들어요.",
          'SELECT의 WHERE name LIKE gv_name으로 DB의 이름과 패턴을 비교해요. LIKE가 자동으로 %를 붙여 주지는 않아요.'
        ],
        checks: [
          'PARAMETERS라고 항상 =를 쓰는 것은 아니에요. =는 값 전체 일치, LIKE는 패턴 비교예요.',
          '%는 0글자 이상, _는 정확히 한 글자예요. %Anna%는 포함, Anna%는 Anna로 시작, %Anna는 Anna로 끝, A_na는 A와 na 사이에 한 글자가 있는 패턴이에요.',
          '이 예제에서 pa_name을 비우면 패턴은 %%가 되어 고객 이름을 제한하지 않아요. 필수 검색어라면 PARAMETERS에 OBLIGATORY를 붙여요.',
          '사용자가 입력한 %나 _도 이 예제에서는 와일드카드로 동작해요. 그 기호 자체를 찾으려면 ESCAPE 문자와 패턴의 이스케이프 처리를 별도로 준비하세요.',
          'Anna 예시는 입력한 대소문자가 그대로 전달된다는 전제예요. Selection Screen에서 입력이 대문자로 바뀌는지 SCUSTOM-NAME의 DDIC 설정을 확인하고, DB에 저장된 대소문자도 확인하세요. LIKE가 자동으로 대소문자를 무시하는 것은 아니에요.',
          'SQL LIKE의 %·_와 ABAP의 CP 비교에 쓰는 *·+를 섞지 마세요. LOOP AT의 WHERE는 ABAP 조건식이므로 SQL의 LIKE를 그대로 옮겨 쓰지 않아요.'
        ],
        code: `DATA gt_output TYPE TABLE OF scustom.
DATA gv_name TYPE string.
PARAMETERS pa_name TYPE scustom-name.

START-OF-SELECTION.
  CONCATENATE '%' pa_name '%' INTO gv_name.

  SELECT * FROM scustom
    INTO TABLE gt_output
    WHERE name LIKE gv_name.

* 시작 부분 검색: CONCATENATE pa_name '%' INTO gv_name.
* 끝부분 검색: CONCATENATE '%' pa_name INTO gv_name.
* 위 두 방법 중 하나를 쓸 때는 SELECT 전의 CONCATENATE를 바꿔요.`,
        placement: '선언은 Report 위쪽, 패턴 만들기와 SELECT는 START-OF-SELECTION 아래에 넣어요. 조회 후 ALV에 연결하는 코드는 생략했어요. CONCATENATE는 기본적으로 고정 길이 pa_name의 뒤쪽 공백을 제외하고 이어 붙여요.',
        related: ['unit-07', 'unit-06', 'abap-sql-guide', 'abap-useful-syntax', 'exam-2026-11-30-2']
      },
      {
        id: 'options',
        label: '입력한 조건 목록으로 DB 조회',
        branch: 'select-options',
        keywords: ['SELECT-OPTIONS', 'IN'],
        inputOptions: ['DEFAULT', 'NO INTERVALS', 'Exclude Ranges', 'F4'],
        hint: 'Selection Screen에서 입력한 조건은 so_carr에 담겨요. WHERE carrid IN so_carr는 DB 필드 SFLIGHT-CARRID를 이 조건 목록과 비교해요.',
        goal: 'so_carr의 항공사 조건에 맞는 SFLIGHT 행을 gt_output으로 가져와요.',
        input: 'Selection Screen에서 AA·LH를 포함하거나 SQ를 제외하도록 입력하면, so_carr에 각각의 조건 줄이 들어가요.',
        output: 'WHERE carrid IN so_carr로 조회하면, so_carr의 포함·제외 조건을 만족하는 SFLIGHT 행만 gt_output에 들어가요.',
        reasoning: [
          'Selection Screen에서 입력한 항공사 코드와 DB 필드 SFLIGHT-CARRID는 같은 의미·형식이에요.',
          '여러 조건을 받으려면 다중 선택 버튼을 유지해요. 첫 화면에 시작값만 보여 주고 싶으면 NO INTERVALS를 붙여요.',
          'SELECT-OPTIONS로 선언한 so_carr에 SIGN · OPTION · LOW · HIGH를 가진 조건 줄들이 담겨요.',
          'WHERE carrid IN so_carr로 DB 필드를 조건 목록 전체와 비교해요. so_carr를 한 줄씩 읽어 =나 BETWEEN으로 바꿀 필요가 없어요.'
        ],
        checks: [
          "처음에 AA부터 LH까지 넣으려면 선언 끝에 DEFAULT 'AA' TO 'LH'를 붙여요. I / BT / AA / LH 한 줄이 생겨요. AA와 LH 두 코드만 원하면 I / EQ 조건을 두 줄로 넣어요.",
          'E / EQ / SQ는 SQ 제외예요. F4 목록을 직접 만들 때는 LOW와 HIGH 각각에 ON VALUE-REQUEST를 연결해요.',
          "SELECT-OPTIONS의 LOW와 HIGH를 함께 숨길 때는 SCREEN-NAME CS 'SO_CARR'로 관련 요소를 찾거나 MODIF ID를 붙이고 SCREEN-GROUP1으로 묶어요. 화면에서 숨겨도 so_carr에 남은 조건은 WHERE에 적용돼요.",
          'E / BT / NW / SA는 NW부터 SA까지 제외해요. INITIALIZATION에서 추가한 뒤 Multiple Selection → Exclude Ranges를 열어 확인해요.',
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
        placement: 'Selection Screen 입력이 끝난 뒤 START-OF-SELECTION에서 SELECT를 실행해요. so_carr에 조건이 한 줄이든 여러 줄이든 IN을 써요. WHERE의 =는 값 하나, IN은 조건 목록과 비교해요.',
        related: ['unit-07', 'bc405-02', 'unit-06', 'abap-sql-guide', 'basic-session-review']
      },
      {
        id: 'no-extension',
        label: '조건 한 줄만 입력받아 DB 조회',
        branch: 'select-options',
        keywords: ['NO-EXTENSION', 'IN'],
        inputOptions: ['NO INTERVALS'],
        hint: '조건 추가 버튼을 숨기려면 NO-EXTENSION, 첫 화면의 HIGH 입력칸을 숨기려면 NO INTERVALS를 써요. 두 옵션을 함께 써도 so_date는 조건 목록이어서 WHERE에 IN을 써요.',
        goal: 'so_date에 입력한 날짜 조건 한 줄로 SFLIGHT를 조회해요.',
        input: 'Selection Screen의 so_date에 2026.01.01부터 2026.12.31까지 입력해요. 한 조건 줄의 LOW와 HIGH에 시작일·종료일이 들어가요.',
        output: 'WHERE fldate IN so_date로 조회하면, DB 필드 SFLIGHT-FLDATE가 날짜 조건을 만족하는 행만 gt_output에 들어가요.',
        reasoning: [
          'SFLIGHT-FLDATE를 조회할 날짜 범위를 Selection Screen에서 한 조건 줄로 입력받고 싶어요.',
          '기간의 시작일과 종료일을 모두 입력받으므로 HIGH는 남겨요. 여러 조건을 추가하는 버튼만 NO-EXTENSION으로 숨겨요.',
          'so_date의 LOW·HIGH도 날짜, DB 필드 SFLIGHT-FLDATE도 날짜이므로 변환 없이 WHERE fldate IN so_date를 써요.'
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
        placement: 'START-OF-SELECTION에서 SELECT를 실행해요. so_date에는 처음부터 날짜 조건이 들어 있으므로, READ TABLE로 조건 줄을 꺼내 날짜를 다시 만들 필요가 없어요.',
        related: ['unit-07', 'bc405-02', 'abap-sql-guide', 'basic-session-review']
      },
      {
        id: 'radio',
        label: 'Radio Button을 DB 코드 조건으로 변환',
        branch: 'radio',
        keywords: ["CASE 'X'", 'WHEN', 'APPEND … TO', 'IN'],
        inputOptions: ['RADIOBUTTON GROUP'],
        hint: "Selection Screen에서 선택한 Radio Button 변수에 X가 들어가요. CASE 'X'로 그 변수를 확인하고, DB 필드 GESCH와 비교할 조건 한 줄을 RS_GESCH에 작성해 RT_GESCH에 APPEND해요.",
        goal: "CASE 'X'로 고른 버튼을 찾아 RT_GESCH에 검색조건을 넣어요.",
        input: 'Selection Screen에서 PA_ALL(전체)·PA_MAN(남성)·PA_WON(여성) 중 하나를 선택해요. 선택한 변수의 값은 X이고, 이 과제의 DB 필드 GESCH에 저장된 값은 남성 1·여성 2예요.',
        output: '남성이면 I / EQ / 1, 여성이면 I / EQ / 2를 Range RT_GESCH에 넣어요. 전체면 RT_GESCH를 비워 두어요. WHERE GESCH IN RT_GESCH는 DB의 성별 코드와 이 조건 목록을 비교해요.',
        reasoning: [
          'RT_GESCH는 DB 조회에 사용할 조건 목록, RS_GESCH는 조건 한 줄을 작성하는 Work Area로 선언해요.',
          "CASE 'X' 아래에 WHEN PA_MAN과 WHEN PA_WON을 써요. PA_MAN이 X면 첫 번째, PA_WON이 X면 두 번째 분기를 실행해요.",
          'RS_GESCH의 SIGN=I, OPTION=EQ, LOW=1 또는 2를 채워요.',
          'APPEND RS_GESCH TO RT_GESCH로 조건 한 줄을 Range에 추가해요. 전체를 골랐다면 어느 분기도 실행하지 않아, 앞에서 비운 RT_GESCH가 그대로 비어 있어요.',
          'SELECT의 WHERE GESCH IN RT_GESCH로 DB 필드 GESCH를 조건 목록 전체와 비교해요.'
        ],
        checks: [
          "CASE PA_MAN이 아니라 CASE 'X'예요. WHEN PA_MAN은 PA_MAN의 값이 X인지 비교해요.",
          'RS_GESCH는 조건 한 줄, RT_GESCH는 조건 목록이에요. APPEND는 Program의 Range에 조건을 추가하며 DB Table에 사원 행을 추가하는 것이 아니에요.',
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
        related: ['unit-07', 'bc405-02', 'unit-05', 'abap-sql-guide']
      },
      {
        id: 'year',
        label: '연도를 날짜 범위로 바꾸기',
        branch: 'select-options',
        keywords: ['READ TABLE', 'sy-subrc = 0', 'gv_begda · gv_endda', 'BETWEEN'],
        hint: 'Selection Screen의 so_bdt에는 1990 같은 연도 조건이 있지만, 비교할 DB 필드에는 19900315 같은 날짜가 있어요. so_bdt의 조건 줄을 읽어 gv_begda·gv_endda에 날짜를 만든 뒤 DB 날짜와 BETWEEN으로 비교해요.',
        goal: 'so_bdt의 연도 조건으로 DB 조회에 사용할 gv_begda·gv_endda를 만들어요.',
        input: 'Selection Screen의 so_bdt에 한 연도 또는 연도 범위를 입력해요. 1990 한 해라면 날짜 변수 gv_begda=19900101, gv_endda=19901231로 바꿔야 해요.',
        output: '출생연도 과제에서는 DB의 생년월일 필드를 BETWEEN으로 비교해요. 아래 항공 예제는 SFLIGHT-FLDATE를 비교해 해당 기간에 출발하는 행을 gt_output에 담아요.',
        reasoning: [
          'NO-EXTENSION으로 입력할 조건을 한 줄로 제한해요. 이름 so_bdt는 사용하던 이름을 그대로 써요.',
          'READ TABLE so_bdt INTO gs_bdt INDEX 1로 입력 조건 목록의 첫 줄을 Work Area gs_bdt에 읽고, 바로 sy-subrc = 0인지 확인해요. DB 행을 읽는 단계가 아니에요.',
          '이 예제는 포함(I)의 같은 연도(EQ) 또는 연도 범위(BT)만 처리해요. 다른 조건은 안내 후 중단해요.',
          'gs_bdt-low 연도에 0101을 붙여 gv_begda를 만들어요. EQ는 gs_bdt-low, BT는 gs_bdt-high 연도에 1231을 붙여 gv_endda를 만들어요.',
          'SELECT에서 DB 필드 SFLIGHT-FLDATE를 BETWEEN gv_begda AND gv_endda로 비교해 gt_output에 담아요. so_bdt에 조건 줄이 없으면 날짜 WHERE 없이 조회해요.'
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
        label: 'Program에서 DB 조회 조건 만들기',
        branch: 'program',
        keywords: ['RANGES', 'SIGN · OPTION · LOW · HIGH', 'APPEND', 'IN'],
        hint: 'Selection Screen에서 입력받지 않는 조건은 Program에서 Range gr_carr에 작성해요. WHERE carrid IN gr_carr로 DB 필드 SFLIGHT-CARRID를 이 조건 목록과 비교해요.',
        goal: 'Program이 정한 AA·LH 조건으로 SFLIGHT를 조회해 gt_output에 담아요.',
        input: 'Program의 조회 규칙은 항공사 AA 또는 LH예요. 사용자가 두 코드를 입력하는 Selection Screen은 만들지 않아요.',
        output: 'gr_carr에 두 항공사 코드의 포함 조건을 넣어요. WHERE carrid IN gr_carr로 조회하면 SFLIGHT-CARRID가 AA 또는 LH인 행만 gt_output에 들어가요.',
        reasoning: [
          '비교할 DB 필드 SFLIGHT-CARRID의 타입을 참조해 Range gr_carr를 선언해요.',
          'gr_carr의 Header Line에 SIGN=I, OPTION=EQ, LOW=AA를 채우고 APPEND gr_carr로 조건 목록에 추가해요.',
          'CLEAR gr_carr로 Header Line을 비운 뒤 SIGN=I, OPTION=EQ, LOW=LH를 채워 두 번째 조건 줄을 APPEND해요.',
          'SELECT의 WHERE carrid IN gr_carr로 DB 코드와 조건 목록을 비교하고, 조회한 행을 gt_output에 담아요.'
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
        placement: 'START-OF-SELECTION에서 gr_carr의 조건 줄을 만든 다음 SELECT를 실행해요. 구문법의 RANGES와 Header Line을 사용하며, REFRESH gr_carr는 조건 목록을, CLEAR gr_carr는 Header Line만 비워요. 실제 과제에서는 앞에서 구한 코드를 gr_carr-low에 넣을 수 있어요.',
        related: ['unit-05', 'unit-07', 'abap-sql-guide']
      }
    ]
  };
})();
