/* Learning reference only: no server requests, account state or runtime error collection. */
(() => {
  const docs = window.WIKI_DOCS;
  const text = (...paragraphs) => ({ type: 'text', paragraphs });
  const table = (headers, rows) => ({ type: 'table', headers, rows });
  const note = (title, body) => ({ type: 'callout', style: 'tip', title, body });
  const code = (label, source) => ({
    type: 'code', label: `${label} · 수정 예시 (발췌)`, code: source,
    example: { verification: 'SAP 실행 미확인', input: '각 예제의 선언과 전제 조건을 확인하세요.', expected: '오류 지점을 확인하고, 성공한 경우에만 다음 값을 사용합니다.' }
  });
  const section = (tab, title, ...blocks) => ({ tab, title, blocks });
  const steps = (...items) => ({ type: 'practice', title: '확인하는 순서', steps: items.map(([action, detail], index) => ({ step: String(index + 1), action, detail })) });
  const source = (label, url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const refs = {
    syntax: source('SAP Help · Errors and Warnings', 'https://help.sap.com/docs/ABAP_PLATFORM_NEW/bd833c8355f34e96a6e83096b38bf192/4300c5b7daf15166e10000000a1553f6.html'),
    activation: source('SAP Help · ABAP Development User Guide (Activation 오류)', 'https://help.sap.com/doc/d3430e8838ce41d9ab8a475eacbb022e/1909%20FPS00/en-US/abap_dev_user_guide_EN.pdf#page=183'),
    sqlList: source('SAP Help · SELECT 목록과 Strict Mode', 'https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/abapselect_list.html'),
    sqlClassic: source('SAP Help · Classic SELECT 구문', 'https://help.sap.com/docs/SUPPORT_CONTENT/abapfaq/3353526147.html'),
    sqlChanges: source('SAP · 7.40 SP08 Open SQL 변경 설명', 'https://community.sap.com/t5/application-development-and-automation-blog-posts/abap-news-for-7-40-sp08-open-sql/ba-p/13126444'),
    sqlInto: source('SAP KBA · INTO/APPENDING 오류 문구', 'https://userapps.support.sap.com/sap/support/knowledge/en/3550569'),
    calls: source('SAP Help · CALL FUNCTION과 호출 오류', 'https://help.sap.com/docs/abap-cloud/abap-keywords/call-function-func'),
    runtime: source('SAP Help · Runtime Errors', 'https://help.sap.com/docs/abap-cloud/abap-keyword/ABENNONCAT_EXCEPTIONS.html'),
    dump: source('SAP Help · Runtime Error 정보 읽기', 'https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/displaying-abap-runtime-errors'),
    conversion: source('SAP Help · 숫자 변환 오류 예', 'https://help.sap.com/docs/SUPPORT_CONTENT/abaptools/3362709939.html'),
    fieldSymbol: source('SAP KBA · GETWA_NOT_ASSIGNED (공개 요약)', 'https://userapps.support.sap.com/sap/support/knowledge/en/2433896'),
    object: source('SAP KBA · OBJECTS_OBJREF_NOT_ASSIGNED (공개 요약)', 'https://userapps.support.sap.com/sap/support/knowledge/en/3372079'),
    duplicate: source('SAP Help · Duplicate Unique Keys', 'https://help.sap.com/docs/abap-cloud/abap-keywords/itab-duplicate-unique-keys')
  };

  docs['abap-error-guide'] = {
    id: 'abap-error-guide', track: 'abap', studentOnly: true, categoryId: '', stepNum: '',
    title: '에러 모음', subtitle: 'Editor · Activate · Short Dump',
    hideTextbookReferences: true,
    headerNotice: {
      label: 'Internal Error가 뜨나요?',
      message: 'SAP GUI에서 로그아웃한 뒤 다시 로그인하세요.'
    },
    aliases: ['에러 모음', '에러모음', '오류 모음', 'Syntax Error', '구문 오류', 'Activate 오류', 'Short Dump', '숏덤프', '덤프',
      'Internal Error',
      'Field is unknown', 'Type is unknown', 'is not valid', 'is not valid here', 'Incorrect nesting', 'CONVT_NO_NUMBER', 'GETWA_NOT_ASSIGNED',
      'OBJECTS_OBJREF_NOT_ASSIGNED', 'CALL_FUNCTION_CONFLICT_TYPE', 'ITAB_DUPLICATE_KEY',
      'DBSQL_DUPLICATE_KEY_ERROR', 'SAPSQL_ARRAY_INSERT_DUPREC',
      'DATA_LENGTH_0', 'GEN_INCLUDE_NOT_EXEC', 'DYNPRO_NOT_FOUND',
      'DYNPRO_SYNTAX_ERROR', 'DYNP_TOO_MANY_RADIOBUTTONS_ON', 'DYNP_TO_MANY_RADIOBUTTONS_ON',
      'too many radio button', 'to many radio button', '라디오 버튼 덤프', 'LOAD_PROGRAM_NOT_FOUND', 'SYNTAX_ERROR',
      'TYPELOAD_NEW_VERSION', 'COLLECT_OVERFLOW', 'COLLECT_OVERFLOW_TYPE_P',
      'CALL_METHOD_CONFLICT_TYPE', 'COMPUTE_BCD_OVERFLOW', 'COMPUTE_INT_PLUS_OVERFLOW',
      'TABLE_ILLEGAL_STATEMENT', 'SAPSQL_PARSE_ERROR',
      'COMPUTE_INT_ZERODIVIDE', 'COMPUTE_FLOAT_ZERODIVIDE', 'BCD_ZERODIVIDE', 'Host variable @ 오류', 'SELECT 쉼표 오류',
      'SQL 신구문 혼용', 'INTO 위치 오류', 'Inline DATA 오류', 'Error in arithmetic expression', '계산식 오류'],
    tcodes: [], specs: {},
    hideAllTab: true, defaultTab: 'editor', sectionTabStyle: 'cards', tabsAboveToc: true, filterTocByTab: true, hideSectionNumbers: true,
    sectionTabs: [
      { id: 'editor', label: 'Editor · Activate', icon: 'code', eyebrow: '실행 전', hideCount: true, desc: 'Syntax Check · Activate 오류 확인' },
      { id: 'dump', label: 'Short Dump', icon: 'alert', eyebrow: '실행 중', hideCount: true, desc: 'ST22에서 멈춘 원인과 코드 줄 확인' }
    ],
    sections: [
      { ...section('editor', 'Editor에서 빨간 오류가 보일 때',
        {
          type: 'gallery', title: 'Activation errors → Edit → 오류 줄 더블클릭', columns: 1,
          items: [
            {
              src: 'assets/guides/editor-activation-errors-edit.png', badge: '1 · 팝업에서 Edit',
              alt: 'Activation errors 팝업. Line 149의 계산식 오류와 Activate, Edit, Cancel 버튼이 표시되어 있다.',
              caption: '`Activation errors` 팝업에서 **Edit**를 눌러요.'
            },
            {
              src: 'assets/guides/editor-error-list-line.png', badge: '2 · 아래 오류 목록에서 더블클릭',
              alt: 'Editor 아래 오류 목록. Line 149와 Error in arithmetic expression 상세 문구가 표시되어 있다.',
              caption: 'Editor 아래에 오류 목록이 뜨면 **오류 줄을 더블클릭**해 해당 코드로 이동해요. 이 화면의 오류 위치는 `Line 149`예요.'
            }
          ]
        },
        steps(
          ['Activation errors 팝업에서 Edit를 눌러요', 'Activate할 때 오류가 뜨면 팝업의 Edit 버튼을 눌러 코드로 돌아가요. 위 예시는 계산식 오류가 난 149번 줄을 알려주고 있어요.'],
          ['Editor 아래에 뜬 오류 목록에서 오류 줄을 더블클릭해요', 'Editor 아래 오류 목록의 Line과 Description을 보고, 해당 오류 행을 더블클릭해요. 오류가 표시된 코드 줄로 이동합니다. 위 예시 화면에서는 Line 149를 확인해요.'],
          ['이동한 코드와 바로 앞 문장을 확인하고 수정해요', '오류 문구가 가리키는 이름·괄호·연산자와 앞 문장의 마침표를 확인해요. 수정 후 Syntax Check를 다시 실행하고, 오류가 해결되면 Activate해요.']
        )), hideTitle: true, hideToc: true, tocAfter: true },

      section('editor', '"..." is not valid · 이 위치에 쓸 수 있는 구문인지 확인해요',
        note('따옴표 안의 내용과 뒤 문장을 함께 봐요', '`"..." is not valid`만으로는 원인을 하나로 정할 수 없어요. 따옴표 안에 어떤 이름·Keyword·기호가 나왔는지, 뒤에 `here`나 `expected` 같은 추가 설명이 있는지 오류 문구 전체를 읽어요.'),
        steps(
          ['오류가 표시된 줄과 바로 위 문장을 봐요', '빠진 마침표 때문에 다음 줄의 Keyword가 앞 문장에 이어 붙은 것처럼 해석될 수 있어요. 먼저 끝의 마침표와 콜론·쉼표 위치를 확인해요.'],
          ['그 위치에 필요한 종류와 실제로 쓴 내용을 비교해요', '이름을 쓰는 자리인지, 값·조건식·추가 Keyword를 쓰는 자리인지 해당 문장 문법을 확인해요. 이름이 표시됐다면 선언한 이름과 실제 필드 이름을 비교하고, Keyword가 표시됐다면 그 위치에서 사용할 수 있는지 봐요.'],
          ['표시된 단어만 지우지 말고 문장 전체를 맞춰요', 'SELECT에서 @·쉼표·INTO 위치가 함께 문제라면 이 Editor 탭의 Host Variable @ 오류·SELECT 쉼표 오류·INTO 위치 항목을 함께 봐요. 수업 기준인 Classic ABAP으로 문장 전체를 통일한 뒤 Syntax Check를 다시 실행해요.']
        ),
        table(['확인할 예', '이유', '맞는 형태'], [
          ['`CASE gv_carrid.` 아래에 `WHEN gv_carrid = \'LH\'.`', 'CASE가 이미 gv_carrid와 WHEN의 값을 비교해요. WHEN에 IF처럼 비교식을 쓰지 않아요.', '`WHEN \'LH\'.`'],
          ['`CASE \'X\'.` 아래에 `WHEN pa_man = \'X\'.`', '라디오 버튼 변수 pa_man의 값이 X인지 CASE가 비교해요.', '`WHEN pa_man.`']
        ]),
        code('CASE에서 비교할 값만 WHEN에 쓰는 예', `DATA gv_carrid TYPE scarr-carrid VALUE 'LH'.

CASE gv_carrid.
  WHEN 'LH'.
    WRITE / 'LH 항공사입니다'.
  WHEN OTHERS.
    WRITE / '다른 항공사입니다'.
ENDCASE.`),
        text('위 CASE는 위치에 맞는 구문을 확인하는 예시이며, 모든 is not valid 오류의 원인이 CASE라는 뜻은 아니에요. [[unit-03|조건문과 반복문]] · [[abap-thinking-flow|검색조건 · Decision Tree]] · [[abap-sql-guide|SELECT 기본 형태]]에서 해당 문장의 형태를 비교하세요.',
          source('SAP Help · CASE와 IF의 조건 작성 방법', 'https://help.sap.com/saphelp_autoid2007/helpdata/en/fc/eb3571358411d1829f0000e829fbfe/content.htm'))),

      section('editor', 'Error in arithmetic expression: · 계산식의 문법과 타입을 확인해요',
        note('콜론 뒤의 상세 문구부터 읽어요', '`Error in arithmetic expression:` 뒤에 이어지는 설명과 Editor가 표시한 위치를 확인해요. 이 문구만으로 괄호 오류인지, 허용되지 않는 피연산자·구문인지 단정하지 않아요. 실행 중 Short Dump가 난 경우에는 Short Dump 탭에서 실제 오류 이름을 확인해요.'),
        text('위 예시 화면의 `A field, a function, or "(" was expected instead of ")"`는 값·Function·여는 괄호가 필요한 위치에 닫는 괄호가 나왔다는 안내예요. Edit → 오류 줄 더블클릭으로 이동한 뒤, 연산자 뒤에 값이 빠졌는지와 괄호 짝을 확인해요.'),
        steps(
          ['연산자와 괄호를 하나씩 나눠 봐요', '계산식의 + · - · * · / 앞뒤를 띄우고, ( 와 )의 짝을 확인해요. 연산자 옆에 값이 빠졌는지, 문장 끝 마침표가 있는지도 봐요. Structure의 필드를 가리키는 gs_data-distance의 -는 계산용 빼기와 달라요.'],
          ['계산에 쓰는 값과 결과 변수의 DATA 선언을 확인해요', '각 변수·필드의 TYPE과 길이·소수점 자릿수를 봐요. 화면에 100처럼 보여도 TYPE c·string이면 숫자 타입으로 선언한 것은 아니에요. 자동 변환이 가능한 경우도 있지만, 실제 값이 숫자로 바뀔 수 있는지 확인하고 계산 목적에 맞는 숫자 타입을 사용해요.'],
          ['긴 계산식이면 작은 계산부터 검사해요', '먼저 곱셈 한 부분, 다음 나눗셈 순서로 임시 숫자 변수에 나눠 담아 Syntax Check를 해봐요. 문법 검사가 통과한 뒤에도 분모가 0인지, 결과를 담을 범위가 충분한지는 실제 값으로 확인해야 해요.']
        ),
        table(['확인할 예', '문제', '맞는 형태'], [
          ['`gv_rate = ( gv_seatsocc * ) / gv_seatsmax.`', '* 뒤에 계산할 값이 필요한데 바로 닫는 괄호가 나왔어요.', '`gv_rate = ( gv_seatsocc * 100 ) / gv_seatsmax.`'],
          ['`gv_rate = ( gv_seatsocc * 100 / gv_seatsmax.`', '여는 괄호에 맞는 닫는 괄호가 없어요.', '`gv_rate = ( gv_seatsocc * 100 ) / gv_seatsmax.`'],
          ['`gv_total = gv_left + .`', '+ 오른쪽에 더할 값이 없어요.', '`gv_total = gv_left + gv_right.`']
        ]),
        code('항공편 좌석 수로 비율 계산 · 괄호와 숫자 타입 확인', `DATA: gv_seatsocc TYPE sflight-seatsocc VALUE 120,
      gv_seatsmax TYPE sflight-seatsmax VALUE 150,
      gv_rate TYPE p LENGTH 8 DECIMALS 2.

IF gv_seatsmax > 0.
  gv_rate = ( gv_seatsocc * 100 ) / gv_seatsmax.
  WRITE / gv_rate.
ELSE.
  WRITE / '전체 좌석 수를 확인하세요'.
ENDIF.`),
        text('[[unit-03|주요 기본 타입]] · [[abap-useful-syntax|숫자 계산 · abs와 ipow]] · [[abap-thinking-flow|데이터 계산 · Decision Tree]]에서 타입과 계산 위치를 함께 확인해요. 위 예시는 계산식 점검용이며, 오류 문구의 세부 표현은 시스템 버전에 따라 달라질 수 있어요.',
          source('SAP Help · Arithmetic Calculations', 'https://help.sap.com/docs/SAP_NETWEAVER_731_BW_ABAP/cfae740a0a21455dbe6e510c2d86e36a/fceb32e2358411d1829f0000e829fbfe.html'))),

      { ...section('editor', 'Field "GV_CARRID" is unknown. · 변수 이름을 찾지 못해요',
        note('대표 문구', '`Field "GV_CARRID" is unknown`처럼 사용한 이름을 찾지 못했다는 문구가 나와요. 화면의 이름은 내 변수명으로 바뀝니다.'),
        steps(
          ['선언한 이름과 사용한 이름을 나란히 봐요', '`gv_carrid`를 선언하고 `gv_carr`로 쓰지는 않았는지 확인해요.'],
          ['그 위치에서 볼 수 있는 변수인지 확인해요', 'FORM·Method 안의 Local 변수는 다른 처리 블록에서 그대로 사용할 수 없어요. 필요한 위치에 선언하거나 Interface로 전달해요.'],
          ['앞 문장이 끝났는지 확인해요', '선언 위의 마침표 누락이나 잘못된 콜론 때문에 선언 자체가 해석되지 않았을 수도 있어요.']
        ),
        code('선언한 이름을 그대로 사용', `DATA gv_carrid TYPE scarr-carrid.
gv_carrid = 'LH'.`),
        text('선언 문법은 [[unit-03|변수 선언과 대입]], Local 변수의 범위는 [[unit-04|ABAP 모듈화 기법]]에서 이어서 확인하세요.')), aliases: ['Field is unknown'] },

      { ...section('editor', 'Type "TS_FLIGHT" is unknown. · 타입 이름을 찾지 못해요',
        note('대표 문구', '`Type "TS_FLIGHT" is unknown`처럼 TYPE 뒤의 이름을 타입으로 찾지 못했다는 문구가 나와요.'),
        steps(
          ['TYPE 뒤가 타입인지 변수인지 구분해요', 'Local Type은 TYPES로 먼저 정의해요. 이미 DATA로 선언한 변수의 모양을 따르려면 LIKE를 사용해요.'],
          ['Global 타입이면 SE11에서 실제 이름을 확인해요', 'Data Element·Structure·Table Type이 현재 시스템에 존재하고 Active인지 확인해요. 이름을 추측해서 새 객체를 만들지는 않아요.'],
          ['Local Type이면 선언 순서와 범위를 확인해요', 'TYPES 선언보다 앞에서 참조하거나, 다른 FORM·Method 안의 Local Type을 참조하지 않았는지 봐요.']
        ),
        code('gt_flights는 변수이므로 LIKE LINE OF로 한 행 선언', `DATA gt_flights TYPE TABLE OF sflight.
DATA gs_flight LIKE LINE OF gt_flights.`),
        text('[[unit-05|Internal Table 타입과 변수 선언]]에서 TYPE·LIKE·TABLE OF·LINE OF를 비교하고, [[abap-thinking-flow|Internal Table 만들기]]에서 타입을 준비하는 순서를 보세요.')), aliases: ['Type is unknown'] },

      { ...section('editor', '"GT_FLIGHTS" is a table without a header line and therefore has no component called "CARRID". · 필드와 Table 확인',
        note('대표 문구', '`has no component called ...`는 지정한 필드가 없다는 뜻이에요. `is not an internal table`은 Table을 요구하는 자리에 다른 종류의 변수를 사용했을 때 볼 수 있는 문구예요.'),
        steps(
          ['왼쪽 변수가 실제로 어떤 타입인지 확인해요', '`gs_flight`는 한 행을 담는 Work Area, `gt_flights`는 여러 행을 담는 Internal Table인지 DATA 선언을 봐요. 접두어만으로 결정하지 않아요.'],
          ['필드 이름을 실제 Structure와 비교해요', '예를 들어 SFLIGHT의 필드는 `CARRID`예요. 임의로 `AIRLINE`이라고 쓰면 그 이름의 필드가 생기지 않아요.'],
          ['행을 먼저 읽은 뒤 그 행의 필드를 사용해요', 'Header Line 없이 선언한 gt_flights에서 바로 gt_flights-carrid를 읽으려 하지 말고, READ TABLE 또는 LOOP INTO로 읽어요.']
        ),
        code('미리 조회한 gt_flights의 한 행을 gs_flight로 읽기', `DATA: gt_flights TYPE TABLE OF sflight,
      gs_flight LIKE LINE OF gt_flights.

" gt_flights에 조회 결과를 담은 다음 실행
READ TABLE gt_flights INTO gs_flight INDEX 1.
IF sy-subrc = 0.
  WRITE / gs_flight-carrid.
ENDIF.`),
        text('[[unit-05|행 추가·조회·수정·삭제]]와 [[abap-thinking-flow|Internal Table 구조]]에서 Table과 한 행의 관계를 확인하세요.')), aliases: ['Component · Internal Table 구분 오류', 'has no component called', 'is not an internal table'] },

      section('editor', 'Incorrect nesting · 마침표와 END 문 확인',
        text('[[bc405-02|SELECTION-SCREEN BLOCK]]에서 `BEGIN OF BLOCK b1`은 `SELECTION-SCREEN END OF BLOCK b1.`으로, `BEGIN OF SCREEN 101 AS SUBSCREEN`은 `SELECTION-SCREEN END OF SCREEN 101.`로 닫습니다. `TABBED BLOCK`도 `END OF BLOCK`으로 닫습니다.'),
        note('대표 문구', '`Incorrect nesting` 또는 `ENDIF`·`ENDLOOP` 등이 없거나 맞지 않는다는 문구를 볼 수 있어요. 실제 원인이 표시된 줄보다 위에 있을 수 있어요.'),
        steps(
          ['한 문장의 끝에 마침표가 있는지 봐요', 'DATA 선언, IF 조건, 대입문도 끝에 마침표가 필요해요. 주석 때문에 마침표가 가려졌는지도 봐요.'],
          ['안쪽에서 연 블록부터 닫아요', 'LOOP 안에서 IF를 열었다면 ENDIF 다음 ENDLOOP 순서예요. CASE는 ENDCASE, TRY는 ENDTRY로 닫아요.'],
          ['Pretty Printer로 들여쓰기를 정돈하고 다시 검사해요', '들여쓰기가 비정상적으로 길게 이어지는 구간을 확인해요. 자동 정렬이 누락된 END 문을 대신 추가해 주지는 않아요.']
        ),
        code('LOOP → IF → ENDIF → ENDLOOP', `LOOP AT gt_flights INTO gs_flight.
  IF gs_flight-seatsmax > 0.
    WRITE / gs_flight-carrid.
  ENDIF.
ENDLOOP.`),
        text('위 코드는 gt_flights·gs_flight를 선언하고 조회한 뒤 넣는 부분 코드예요. [[unit-03|조건문과 반복문]], [[sap-gui-shortcuts|단축키 모음]]을 함께 보세요.')),

      { ...section('editor', 'Activation errors · 참조 객체부터 확인',
        note('보이는 상황', 'Report나 DDIC 객체를 Activate했는데 오류 목록이 남거나, 참조한 타입이 Active 상태가 아니라는 안내가 나와요. 오류 목록에서 실패한 객체 이름을 먼저 확인해요.'),
        steps(
          ['Activation Log에서 첫 실패 원인을 읽어요', 'Report 문법 오류인지, 참조한 DDIC 객체 오류인지 구분해요. Save한 것과 Active 상태는 같지 않아요.'],
          ['필요한 참조 객체를 따라가요', '새 Domain을 참조한 Data Element, 그 Data Element를 사용하는 Structure라면 Domain → Data Element → Structure 순서로 오류를 고치고 Activate해요. 기존 객체가 Active이면 다시 만들 필요 없어요.'],
          ['원래 작업하던 객체를 다시 검사해요', '참조 객체를 고친 뒤 Report의 Syntax Check와 Activate를 다시 확인해요. DDIC의 오류를 숨기려고 Report에서 임의 타입으로 바꾸지 않아요.']
        ),
        text('[[bc430-02|ABAP Dictionary Data Types]] · [[bc430-06|ABAP Dictionary 객체의 종속성]] · [[abap-thinking-flow|Internal Table 만들기]]에서 참조 관계를 이어서 볼 수 있어요.')), aliases: ['Activate 실패'] },

      { ...section('editor', 'The variable "GT_DATA" must be escaped using "@". · Host Variable의 @ 표기 확인',
        note('화면에 표시되는 문구', '`The variable "GT_DATA" must be escaped using "@".` — GT_DATA 자리는 오류가 난 내 변수 이름으로 바뀌어요. 한 SQL 문장 안에 구문법과 신문법이 섞였는지부터 확인해요.'),
        text('Host Variable은 SELECT가 사용하는 **내 ABAP 변수**예요. 예를 들어 `pa_carr`·`so_carr`·결과를 받는 `gt_output`이 해당해요. DB의 `carrid` 칼럼과는 구분해요.',
          'SELECT 칼럼 사이의 쉼표, SQL Expression 등 새 SQL 문법을 쓰면 해당 문장에 더 엄격한 Syntax Check가 적용돼요. 이때 Host Variable의 @ 표기도 요구할 수 있어요. SAP GUI가 이유 없이 Program 전체를 신문법으로 바꾼 것은 아니에요.'),
        steps(
          ['그 SELECT 문장 전체에서 새 문법을 찾아요', '`SELECT carrid, carrname`의 쉼표, `@pa_carr`, `@DATA(...)`, SELECT 안의 계산식 등을 확인해요.'],
          ['수업에서는 Classic ABAP으로 한 문장을 통일해요', '변수를 DATA로 먼저 선언하고, SELECT 칼럼은 공백으로 나열하며, Host Variable에는 @를 쓰지 않는 형태로 맞춰요.'],
          ['@만 삭제하고 끝내지 않아요', 'SQL Expression·inline DATA·새 INTO 위치 등이 남아 있으면 계속 신문법 검사를 요구할 수 있어요. 필요하면 원본 칼럼을 조회한 뒤 ABAP에서 계산하도록 바꿔요.']
        ),
        text('신문법을 쓰는 상황이라면 그 SQL 문장 전체를 신문법 규칙에 맞춰야 하지만, 아래 수정 예시는 **수업 기준인 Classic ABAP**으로 통일합니다. [[abap-sql-guide|SELECT 기본 형태]] · [[abap-thinking-flow|데이터 삽입 · Decision Tree]]')), aliases: ['Host Variable @ 오류'] },

      { ...section('editor', 'The elements in the "SELECT LIST" list must be separated using commas. · SELECT 칼럼 구분 확인',
        note('화면에 표시되는 문구', '`The elements in the "SELECT LIST" list must be separated using commas.` — SELECT 목록을 쉼표로 구분하라는 안내예요. 결과 변수에 @를 붙이는 등 신문법을 사용하면서 칼럼 목록만 `carrid carrname`으로 두었는지 확인해요.'),
        table(['섞인 부분', '문제 원인으로 확인할 것', '수업 기준 Classic 형태'], [
          ['`SELECT carrid, carrname`', '칼럼 목록의 쉼표가 Strict Mode를 적용하는 계기가 될 수 있어요.', '`SELECT carrid carrname`'],
          ['`INTO TABLE @gt_output` · `WHERE carrid = pa_carr`', '한 문장 안에서 Host Variable의 @ 사용 여부가 다릅니다.', '`INTO TABLE gt_output` · `WHERE carrid = pa_carr`'],
          ['`DATA: gt_output ..., gs_output ... .`', 'DATA의 콜론·쉼표는 여러 선언을 연결하는 문법이에요. SQL 칼럼 목록과 달라요.', '**DATA·TYPES 선언의 쉼표는 그대로 둬요.**']
        ]),
        text('쉼표 요구를 보고 무조건 추가하기보다 **이 SELECT에서 수업 구문법과 신문법이 어디에 섞였는지** 먼저 보세요. 구문법으로 맞추는 경우에는 SELECT 목록의 쉼표와 Host Variable의 @를 함께 정리하고, 남은 새 SQL 기능도 확인합니다.',
          '오래된 시스템에서는 반대로 SELECT 목록의 쉼표 자체를 지원하지 않을 수 있어요. 이 경우도 쉼표 앞에 콜론을 붙여 SELECT를 고치려 하지 말고, 시스템이 지원하는 Classic SELECT 형태를 사용해요. [[abap-sql-guide|ABAP SQL 가이드]]에서 두 표기를 비교할 수 있어요.')), aliases: ['SELECT 쉼표 오류'] },

      { ...section('editor', 'The INTO/APPENDING clause must be at the end of the SELECT. · INTO 위치 확인',
        note('화면에 표시되는 문구', '`The INTO/APPENDING clause must be at the end of the SELECT. See the long text.` — INTO/APPENDING 절을 SELECT의 끝에 놓으라는 안내예요. 사용한 새 SQL 기능과 시스템 버전이 허용하는 형태를 확인해요.'),
        text('`INTO TABLE @DATA(gt_output)`은 SELECT 안에서 결과 변수를 선언하는 신문법이에요. **@만 지워 `DATA(gt_output)`을 남기면 Classic 선언이 되지 않아요.** TYPES·DATA를 선언부에 먼저 두고, SELECT에서는 `INTO TABLE gt_output`처럼 이미 선언한 변수를 사용합니다.',
          'WHERE 등 SQL 절 뒤로 INTO를 옮기는 형태도 새 Open SQL 기능이에요. 수업의 Classic 예제는 **SELECT 칼럼 → FROM → INTO → WHERE** 순서로 맞춰요. 쉼표 하나를 썼다고 모든 SQL에서 무조건 INTO를 끝으로 보내야 한다는 뜻은 아니며, 사용한 기능에 따라 검사 규칙이 달라집니다.'),
        { type: 'code', label: 'Classic ABAP 전체 예제 · Program 이름의 ##은 수업 번호로 변경',
          code: `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_output,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
         currcode TYPE scarr-currcode,
       END OF ts_output.

DATA: gt_output TYPE TABLE OF ts_output,
      gs_output LIKE LINE OF gt_output.

PARAMETERS pa_carr TYPE scarr-carrid DEFAULT 'LH'.

START-OF-SELECTION.
  SELECT carrid carrname currcode
    FROM scarr
    INTO CORRESPONDING FIELDS OF TABLE gt_output
    WHERE carrid = pa_carr.

  IF sy-subrc = 0.
    LOOP AT gt_output INTO gs_output.
      WRITE: / gs_output-carrid,
               gs_output-carrname,
               gs_output-currcode.
    ENDLOOP.
  ELSE.
    WRITE / '조건에 맞는 항공사가 없습니다'.
  ENDIF.`,
          example: { verification: 'SAP 실행 미확인', input: 'SCARR에 있는 항공사 코드. 기본값 LH.', expected: '해당 항공사의 코드·이름·통화가 표시되고, 없으면 조회 결과가 없다는 문구가 표시됩니다.' }
        },
        text('위 예제의 DATA·TYPES·WRITE에 쓰인 콜론과 쉼표는 정상 문법이에요. **SELECT 칼럼 목록만 공백으로 구분**하고, WHERE에서 비교할 `pa_carr`와 결과를 받는 `gt_output`은 미리 선언했어요. [[unit-06|SELECT 기본 구조와 호스트 변수]] · [[unit-05|Internal Table 타입과 변수 선언]]', refs.sqlInto)), aliases: ['INTO 위치', 'INTO 위치 오류', 'Inline DATA 오류'] },

      { ...section('editor', 'Screen Program · TOP 미활성화 · OK_CODE 미초기화 · Inactive Objects 오류',
        note('보이는 상황', 'SE51 Layout Editor에서 F6으로 Program 변수가 안 보이거나, 버튼을 한 번 눌렀는데 다음 동작에서도 이전 Function Code가 계속 실행되거나, 필수 입력 때문에 BACK/CANCEL이 안 먹히거나, Subscreen 입력값이 ABAP으로 넘어오지 않아요.'),
        steps(
          ['TOP Include를 먼저 Activate했는지 확인해요', 'SE51 Layout Editor에서 F6(Dictionary/Program Fields)으로 TOP 변수를 끌어오려면 MZSCREEN_F##TOP을 먼저 Activate해야 해요. 저장만 된 상태에서는 목록에 보이지 않아요.'],
          ['OK_CODE 이름 일치(Identical Name)와 체크리스트 3가지를 확인해요', '① Function Code 대소문자가 SE41/SE51과 CASE ok_code.에서 일치하는지, ② 새로 만든 Screen마다 Element List 맨 아래 OK 칸에 OK_CODE를 넣었는지, ③ TOP Include에 DATA ok_code TYPE sy-ucomm.을 선언했는지 확인해요. PAI 처리 후에는 반드시 CLEAR ok_code.로 비워 다음 입력·Enter에 이전 Function Code가 남지 않게 해요.'],
          ['Inactive Objects · All Titles 동시 Activate 후 SE93으로 실행해요', 'Main Program + TOP + O01 + I01 + Screen 0100 + GUI Status는 서로 참조하므로 최상위 Program 우클릭 → Activate로 한꺼번에 활성화하고, GUI Title은 All Titles에서 Activate하세요. Module Pool(Type M)은 F8 실행이 안 되므로 SE93에서 Start object 1번(Screen/Dialog Transaction)으로 T-Code를 만들어 실행해요.'],
          ['AT EXIT-COMMAND와 Subscreen 제약·복식부기를 점검해요', '필수 입력 오류 때문에 BACK/CANCEL/EXIT가 먹히지 않으면 SE41 Function Type = E와 PAI MODULE ... AT EXIT-COMMAND.를 설정하세요. Subscreen은 자체 OK_CODE · SET PF-STATUS · LEAVE TO SCREEN을 가질 수 없으며, Main Screen PAI에 CALL SUBSCREEN <area>.를 빠뜨리면 Subscreen 입력값이 ABAP으로 전달되지 않습니다.']
        ),
        text('[[bc410-01|BC410 Unit 1]] · [[bc410-02|BC410 Unit 2]] · [[bc410-04|BC410 Unit 4]] · [[bc410-05|BC410 Unit 5]] · [[bc410-06|BC410 Unit 6]] · [[screen-program-structure|Screen Program 구조]]에서 생성 절차 10단계, `FIELD`/`CHAIN`, `AT EXIT-COMMAND`, `CALL SUBSCREEN` 복식부기 체크리스트를 이어서 볼 수 있어요.')), aliases: ['Screen Program 오류', 'OK_CODE 오류'] },

      { ...section('editor', 'Screen 0100 · F4를 눌러도 출발 공항이 입력되지 않아요',
        steps(
          ['F4를 눌렀을 때 MODULE에 들어오는지 확인해요', 'Screen 0100의 Flow Logic에서 PROCESS ON VALUE-REQUEST. 아래에 FIELD sdyn_conn-airpfrom MODULE f4_airpfrom.을 연결해요. MODULE f4_airpfrom INPUT.에 Breakpoint를 걸고 해당 필드에서 F4를 눌러요.'],
          ['목록이 비면 SAIRPORT 조회 결과를 봐요', "F4IF_INT_TABLE_VALUE_REQUEST 호출 직전에 VALUE_TAB으로 넘길 Internal Table에 공항 ID가 있는지 확인해요. 수업 예제처럼 Structure 행을 넘길 때는 VALUE_ORG = 'S'를 사용해요."],
          ['선택한 값이 돌아올 필드를 확인해요', "RETFIELD = 'ID'는 목록에서 가져올 칼럼이고 DYNPROFIELD = 'SDYN_CONN-AIRPFROM'은 선택한 값을 받을 Screen 필드예요."]
        ),
        text('[[bc410-04|공항 F4 Help]] · [[bc405-02|Selection Screen의 ON VALUE-REQUEST]]')), aliases: ['공항 F4 오류'] },

      { ...section('editor', 'Selection Screen · PUSHBUTTON을 눌러도 입력칸이 그대로예요',
        steps(
          ['AT SELECTION-SCREEN에서 Function Code를 확인해요', "USER-COMMAND hid로 선언한 버튼을 누르고 SSCRFIELDS-UCOMM이 'HID'인지 확인해요. 여기서 다음 화면에 적용할 상태를 저장해요."],
          ['AT SELECTION-SCREEN OUTPUT에서 대상을 찾아요', "LOOP AT SCREEN 안에서 단일 필드는 SCREEN-NAME = 'PA_CON', 여러 요소로 구성된 SELECT-OPTIONS는 SCREEN-NAME CS 'SO_CON'으로 확인해요. MODIF ID를 지정한 경우 SCREEN-GROUP1으로 묶어 처리해요."],
          ['변경한 속성을 반영해요', "숨길 요소에 SCREEN-ACTIVE = '0'을 지정한 뒤 같은 LOOP 안에서 MODIFY SCREEN.을 실행해요."]
        ),
        text('[[bc405-02|SELECTION-SCREEN PUSHBUTTON]] · [[bc405-02|MODIF ID와 AT SELECTION-SCREEN OUTPUT]]')), aliases: ['PUSHBUTTON 오류'] },

      { ...section('editor', 'Screen 0100 · ALV Grid가 보이지 않거나 행이 비어 있어요',
        steps(
          ['영역이 비면 Custom Control의 Name을 대조해요', "Screen Painter Layout에서 Custom Control의 Name이 MY_CONTROL_AREA인지 확인하세요. go_container를 생성할 때도 CONTAINER_NAME = 'MY_CONTROL_AREA'로 지정하세요."],
          ['PBO에서 생성 순서를 확인해요', 'O01의 MODULE init_control_processing OUTPUT.에서 go_container를 먼저 만드세요. go_alv_grid를 생성할 때 I_PARENT에 go_container를 넘기세요. 코드플래너와 파운데이션에서는 INIT_ALV에서 작성하세요.'],
          ['칼럼만 보이면 실제 행을 확인해요', "SET_TABLE_FOR_FIRST_DISPLAY에서 I_STRUCTURE_NAME = 'SBOOK'은 칼럼을 정하는 DDIC 기준이에요. 실제 예약 행은 IT_OUTTAB = gt_books로 넘겨요. 조회 후 CALL SCREEN 0100 전에 gt_books에 행이 있는지 확인해요."],
          ['특정 칼럼만 비면 출력 행과 Field Catalog를 대조해요', '전화번호 예제에서 출력 행의 TELNO에 값이 있는지 먼저 보세요. IT_FIELDCATALOG에 넘긴 gt_fcat에서 FIELDNAME은 TELNO, REF_TABLE은 SCUSTOM, REF_FIELD는 TELEPHONE이어야 해요. REF_FIELD를 지정해도 전화번호가 자동으로 채워지지는 않아요.'],
          ['행은 있는데 색이 보이지 않으면 필드 연결을 확인해요', 'MODIFY 직후 gt_books의 해당 행에서 LIGHT, COLOR, CTAB 값을 확인하세요. 첫 PBO에서 IS_LAYOUT을 넘겼는지도 확인하세요. 수업 예제에서는 EXCP_FNAME에 LIGHT, INFO_FNAME에 COLOR, CTAB_FNAME에 CTAB을 넣습니다.']
        ),
        text('[[bc405-03|Screen 0100 · Control Area와 Container Control]] · [[bc405-03|ALV Grid Control · CREATE OBJECT와 SET_TABLE_FOR_FIRST_DISPLAY]] · [[bc405-04|Field Catalog 직접 만들기]] · [[bc405-04|INFO_FNAME과 CTAB_FNAME]]')), aliases: ['ALV Grid 표시 오류'] },

      { ...section('editor', 'ALV Grid · Button이 보이지 않거나 클릭해도 반응이 없어요',
        note('먼저 Button을 넣은 위치를 확인해요', 'List 안의 Button은 `BUTTON_CLICK`, Grid 위의 Toolbar Button은 `USER_COMMAND`로 처리해요. O01의 INIT_ALV에서 Grid 생성 후 최초 표시 전에 `SET HANDLER`를 실행했는지 확인하세요. `FOR` 뒤에는 SET_TABLE_FOR_FIRST_DISPLAY를 호출하는 Grid가 와야 해요.'),
        steps(
          ['List에 열이 없으면 F01의 SET_FIELDCATALOG를 봐요', 'GT_FCAT에 FIELDNAME이 BTN_TEXT인 행이 있는지, O01의 최초 표시 호출에 IT_FIELDCATALOG = gt_fcat을 넘겼는지 확인해요.'],
          ['글자만 보이면 GET_DATA와 SET_LAYOUT을 대조해요', 'GT_DATA 한 행에서 ITAB_BTN에 FIELDNAME = BTN_TEXT, STYLE = CL_GUI_ALV_GRID=>MC_STYLE_BUTTON인 행이 있어야 해요. GS_LAYOUT-STYLEFNAME에는 ITAB_BTN을 지정하고 IS_LAYOUT으로 넘기세요.'],
          ['List의 Button을 눌러도 반응이 없으면 ON_BUTTON_CLICK을 봐요', 'C01의 ON_BUTTON_CLICK에 Breakpoint를 거세요. 멈추지 않으면 O01에서 이 Method를 등록했는지, 멈추면 ES_COL_ID-FIELDNAME이 BTN_TEXT인지 확인하세요.'],
          ['다른 예약이 열리면 클릭한 행을 다시 읽어요', 'ES_ROW_NO-ROW_ID로 GT_DATA를 읽고 sy-subrc가 0일 때 GS_DATA의 예약 번호를 확인한 뒤 Screen 0110을 여세요.'],
          ['Toolbar에 Button이 없으면 ON_TOOLBAR를 봐요', 'NO_TOOLBAR를 비우고 첫 표시 전에 ON_TOOLBAR를 등록했는지 확인하세요. C01의 ON_TOOLBAR에서 E_OBJECT->MT_TOOLBAR에 Button을 추가해야 해요.'],
          ['Toolbar Button을 눌러도 반응이 없으면 ON_USER_COMMAND를 봐요', '같은 Grid에 ON_USER_COMMAND도 등록했는지 확인하세요. C01의 ON_USER_COMMAND에서 E_UCOMM과 Button의 FUNCTION이 같은지 비교해요.'],
          ['마우스 오른쪽 버튼을 눌러도 만든 메뉴가 안 보이면 ON_CONTEXT_MENU_REQUEST를 봐요', 'C01의 Method에 Breakpoint를 거세요. 멈추지 않으면 O01의 SET HANDLER를 확인하세요. 멈추면 CL_CTMENU=>LOAD_GUI_STATUS의 PROGRAM과 STATUS가 SE41에 만든 값과 같은지, MENU에 E_OBJECT를 넘겼는지 확인하세요.'],
          ['일반 Cell을 클릭했다면 Event를 구분해요', '한 번 클릭할 열은 Field Catalog의 HOTSPOT을 켜고 HOTSPOT_CLICK에서 E_COLUMN_ID를 봐요. 더블클릭은 DOUBLE_CLICK에서 E_COLUMN을 확인해요.']
        ),
        text('[[bc405-05|ALV List에 Button 넣기]] · [[bc405-05|ALV Toolbar에 Button 추가하기]] · [[bc405-05|ALV Event Handler로 DOUBLE_CLICK과 HOTSPOT_CLICK 처리하기]] · [[bc405-05|Context Menu · 마우스 오른쪽 버튼으로 메뉴 열기]]')),
        aliases: ['ALV Button 오류', 'ALV 버튼 안 보임', 'ALV 클릭 안 됨', 'ALV Context Menu 안 보임'] },

      { ...section('editor', 'Editor · 관련 문서와 공식 참고',
        text('[[unit-02|ABAP Workbench]] · [[unit-03|ABAP 기본 언어 요소]] · [[unit-05|복합 데이터 객체]] · [[bc430-02|ABAP Dictionary Data Types]] · [[abap-sql-guide|ABAP SQL 가이드]] · [[sap-gui-programs|SAP GUI 프로그램 정리표]] · [[sap-gui-shortcuts|단축키 모음]]', refs.syntax + ' · ' + refs.activation,
          refs.sqlList + ' · ' + refs.sqlClassic + ' · ' + refs.sqlChanges)), hideToc: true },

      { ...section('dump', 'ST22에서 Short Dump 읽는 순서',
        text('Short Dump 화면을 이미 닫았다면 [[sap-tcode-reference|ST22]]에서 발생 날짜·시간과 사용자로 방금 실행한 Program의 항목을 찾아 열어요.'),
        {
          type: 'image', src: 'assets/guides/st22-short-dump-zerodivide.png', badge: 'Short Dump · 실제 화면',
          alt: 'SAP Short Dump 화면. Except.에 CX_SY_ZERODIVIDE, Runtime Errors에 BCD_ZERODIVIDE, Short Text에 Division by 0 (type P)가 표시되어 있다.',
          caption: '① 위쪽 `Except.`의 `CX_SY_ZERODIVIDE`를 확인해요. ② `Short Text`의 `Division by 0 (type P)`를 읽어요. ③ 이 캡처에는 오류가 난 코드 줄이 아직 보이지 않아요. SAP 화면에서 아래로 내려 `Source Code Extract`를 확인해요.'
        },
        steps(
          ['먼저 Except.에 적힌 이름을 봐요', '화면 위쪽 Except. 항목의 Exception Class 이름을 읽어요. 예: CX_SY_ZERODIVIDE. 이름을 복사해 사이트 검색창에서 찾아보세요. Except. 항목이 없거나 비어 있으면 Runtime Error에 적힌 이름을 확인해요. 두 항목의 이름은 서로 다를 수 있어요.'],
          ['다음으로 Short Text를 읽어요', '위 화면의 Division by 0 (type P)는 TYPE p 값을 계산하다가 0으로 나누려 했다는 뜻이에요. 어느 계산의 분모가 0이었는지 확인해야 해요. 설명이 부족하면 Error analysis도 이어서 읽어요.'],
          ['아래로 내려 Source Code Extract에서 오류 줄을 찾아요', '표시된 코드 줄과 줄 번호를 확인해요. 어느 Program·Include의 코드인지 보고, 그 줄에서 사용한 변수·타입·값을 확인해요. 0으로 나누는 오류라면 분모 변수에 실제로 0이 들어왔는지 Debugger에서 보고, 그 값이 조회되거나 대입된 앞부분까지 따라가요.']
        ),
        text('오류 줄을 찾았으면 [[unit-03|디버깅 순서]]에 따라 원인을 확인하고 수정한 뒤 같은 입력으로 다시 실행해요. Function Module·Method 안에서 멈췄다면 Active Calls에서 호출한 위치도 확인해요. Dump 화면을 닫는 것만으로 코드가 수정되지는 않아요.')), hideTitle: true, hideToc: true, tocAfter: true },

      { ...section('dump', 'BCD_ZERODIVIDE · COMPUTE_FLOAT_ZERODIVIDE · 0으로 나눴어요',
        note('대표 이름', 'Except.에는 `CX_SY_ZERODIVIDE`가 표시될 수 있어요. Runtime Error의 `BCD_ZERODIVIDE`는 TYPE p 계산, `COMPUTE_FLOAT_ZERODIVIDE`는 TYPE f 계산에서 0으로 나누려 할 때 확인할 이름이에요. `COMPUTE_INT_ZERODIVIDE`도 같은 분모 확인 흐름으로 봐요.'),
        text('예를 들어 예약 좌석 / 전체 좌석으로 점유율을 계산하는데 전체 좌석이 0일 수 있어요. 분모를 조회하지 못했거나 CLEAR된 값인지 먼저 확인합니다.'),
        code('분모를 먼저 검사하고 계산할 수 없는 경우를 따로 처리', `DATA: gv_seatsocc TYPE sflight-seatsocc VALUE 120,
      gv_seatsmax TYPE sflight-seatsmax,
      gv_rate     TYPE p LENGTH 8 DECIMALS 2.

IF gv_seatsmax = 0.
  WRITE / '전체 좌석이 0이어서 점유율을 계산할 수 없습니다'.
ELSE.
  gv_rate = gv_seatsocc * 100 / gv_seatsmax.
  WRITE / gv_rate.
ENDIF.`),
        text('분모가 0일 때 무조건 1로 바꾸면 잘못된 계산값이 나와요. 해당 행을 제외할지, 계산 불가로 표시할지 문제 조건에 맞춰 정하세요. [[unit-03|예외와 반환 코드]] · [[abap-thinking-flow|데이터 계산 · Decision Tree]]',
          source('SAP KBA · COMPUTE_FLOAT_ZERODIVIDE와 CX_SY_ZERODIVIDE (공개 요약)', 'https://userapps.support.sap.com/sap/support/knowledge/en/2709125'))), aliases: ['CX_SY_ZERODIVIDE', 'COMPUTE_INT_ZERODIVIDE'] },

      section('dump', 'CONVT_NO_NUMBER · 숫자로 바꿀 수 없는 값이에요',
        note('대표 이름', '`CONVT_NO_NUMBER` · 관련 Exception Class `CX_SY_CONVERSION_NO_NUMBER`'),
        steps(
          ['대입·계산 직전의 원본 값을 확인해요', '예: 항공사 코드 LH를 숫자 변수에 넣으려 하거나, 숫자 필드에 12A가 섞여 있어요.'],
          ['값이 숫자인지, 숫자처럼 보이는 코드인지 구분해요', 'CARRID·CONNID처럼 식별에 쓰는 값은 목적에 맞는 DDIC 타입을 사용해요. 무조건 TYPE i로 바꾸지 않아요.'],
          ['변환을 수행하는 줄과 양쪽 타입을 함께 확인해요', '문자열을 입력받았다면 허용할 형식을 검사한 뒤 변환해요. 원본 데이터가 잘못됐는지도 확인해야 해요.']
        ),
        text('[[unit-03|주요 기본 타입]] · [[bc430-02|Data Element · Domain]] · [[abap-useful-syntax|조건식 · 초기값·범위·같지 않음]]')),

      section('dump', 'GETWA_NOT_ASSIGNED · Field Symbol이 연결되지 않았어요',
        note('대표 문구', '`Field symbol has not yet been assigned`처럼 Field Symbol에 연결된 대상이 없다는 문구를 볼 수 있어요.'),
        text('ASSIGN이나 READ TABLE ... ASSIGNING의 성공 여부를 확인하지 않고 Field Symbol의 값을 사용한 경우를 먼저 봐요. 일반 Work Area와 Field Symbol은 같은 방식으로 초기값을 읽는 대상이 아니에요.'),
        code('조회 성공 후 Field Symbol이 연결됐는지 확인', `DATA gt_flights TYPE TABLE OF sflight.
FIELD-SYMBOLS <gs_flight> TYPE sflight.

SELECT * FROM sflight INTO TABLE gt_flights
  WHERE carrid = 'LH'.
UNASSIGN <gs_flight>.
READ TABLE gt_flights ASSIGNING <gs_flight> INDEX 1.
IF sy-subrc = 0 AND <gs_flight> IS ASSIGNED.
  WRITE / <gs_flight>-connid.
ENDIF.`),
        text('못 찾은 행의 값을 계속 사용하지 않도록 해요. UNASSIGN은 이전 연결을 끊는 것이며, 새 대상에 연결해 주는 문장이 아니에요. [[unit-05|행 추가·조회·수정·삭제]]')),

      section('dump', 'OBJECTS_OBJREF_NOT_ASSIGNED · Object Reference가 비어 있어요',
        note('대표 이름', '`OBJECTS_OBJREF_NOT_ASSIGNED` · 관련 Exception Class `CX_SY_REF_IS_INITIAL`'),
        steps(
          ['화살표 왼쪽의 Reference를 확인해요', '`go_salv->display( )`에서 go_salv가 실제 객체를 가리키는지 봐요. DATA ... TYPE REF TO는 참조 변수 선언이며 객체 생성 자체가 아니에요.'],
          ['객체를 받거나 생성하는 구문이 성공했는지 봐요', 'SALV라면 FACTORY의 r_salv_table을 go_salv에 받았는지, 앞에서 예외가 나지 않았는지 확인해요.'],
          ['실패했는데 다음 Method를 호출하지 않도록 해요', '필요하면 IS BOUND로 확인하되, 왜 객체를 얻지 못했는지 원인도 고쳐요.']
        ),
        code('FACTORY 호출 이후에 넣는 확인 코드', `IF go_salv IS BOUND.
  go_salv->display( ).
ELSE.
  WRITE / 'SALV 객체가 준비되지 않았습니다'.
ENDIF.`),
        text('go_salv 선언과 FACTORY 호출은 [[abap-thinking-flow|Report Program]] · [[exam-2026-12-01|CL_SALV_TABLE]]에서 확인해요. 직접 만든 Class라면 [[bc401-02|CREATE OBJECT로 Object 생성하고 Reference Variable에 담기]]에서 생성 순서를 확인해요. 객체가 없는 상태에서 IS BOUND만 추가하면 화면이 저절로 만들어지지는 않아요.')),

      section('dump', 'CALL_FUNCTION_CONFLICT_TYPE · Parameter 타입이 맞지 않아요',
        note('대표 이름', '`CALL_FUNCTION_CONFLICT_TYPE`은 실제 전달한 변수 타입이 Interface 요구와 맞지 않는 경우예요. 길이 문제는 `CALL_FUNCTION_CONFLICT_LENG` 등 별도 이름으로 나타날 수도 있어요.'),
        steps(
          ['ST22에서 문제가 된 Parameter 이름을 찾아요', '호출문 전체를 바꾸기 전에 어느 Parameter인지 좁혀요. 입력뿐 아니라 결과를 받는 변수도 확인해요.'],
          ['SE37 → Interface에서 그 Parameter의 타입 확인', '단일 값인지 Structure인지 Internal Table인지, TYPE 또는 LIKE 참조가 무엇인지 봐요.'],
          ['맞는 변수를 선언하고 Pattern 호출문에 연결', '한 값 자리에 Table 전체를 보내거나, Structure 결과를 숫자 하나에 받지 않아요. 길이·소수점 자리와 참조 타입도 맞춰요.']
        ),
        text('예를 들어 HR_99S_GET_QUARTER의 EX_QUARTER는 현재 시스템의 Interface를 확인한 뒤 그 Structure 타입에 맞는 변수를 선언해서 받아요. 이름에 QUARTER가 있다고 숫자 1개를 반환한다고 추측하지 않아요.',
          '[[unit-04|Function Group과 Function Module]] · [[abap-thinking-flow|Function Module 계산 · 타입 확인과 변수 선언]]에서 Pattern → Interface 확인 → 변수 선언 → 호출 순서로 이어가세요.')),

      section('dump', 'ITAB_DUPLICATE_KEY · Unique Key가 겹쳐요',
        note('대표 이름', '`ITAB_DUPLICATE_KEY`는 Unique Key 조건을 깨는 중복 행을 넣는 작업 등에서 발생할 수 있어요. 같은 이름의 오류라도 사용한 INSERT·APPEND·대입 구문과 Primary/Secondary Key를 함께 확인해야 해요.'),
        steps(
          ['Table 선언의 Unique Key 필드를 확인해요', '항공편을 담는데 carrid 하나만 Unique Key라면 같은 항공사의 다른 connid도 중복으로 취급돼요.'],
          ['들어오는 행의 Key 값을 비교해요', '한 행이 무엇을 나타내는지부터 정해요. 항공사 1행인지, 항공편 1행인지, 운항일별 1행인지에 맞는 Key인지 확인해요.'],
          ['중복을 버릴지, 합칠지, 별도 행으로 둘지 결정해요', '오류를 없애려고 Unique를 무조건 제거하지 않아요. 집계가 목적이면 COLLECT나 SQL 집계를 검토해요.']
        ),
        note('단일 행 INSERT의 중복이 항상 Dump인 것은 아니에요', '`INSERT gs_flight INTO TABLE gt_flights`가 Primary Key 중복으로 삽입하지 못하면 sy-subrc = 4로 끝나는 경우가 있어요. Unique Secondary Key 위반이나 일괄 삽입 등은 예외·Dump 동작이 다를 수 있어요.'),
        text('[[unit-05|Internal Table의 종류와 접근]] · [[unit-05|행 추가·조회·수정·삭제]] · [[abap-thinking-flow|데이터 계산 방법 고르기 · 1순위부터 확인]]')),

      section('dump', 'DBSQL_DUPLICATE_KEY_ERROR · SAPSQL_ARRAY_INSERT_DUPREC · DB Table에 넣을 Key가 겹쳐요',
        note('INSERT … FROM TABLE에서 멈췄다면', '[[sap-tcode-reference|ST22]]에서 `CX_SY_OPEN_SQL_DB`와 오류가 난 INSERT 줄을 확인해요. DB Table에 이미 있는 행과 이번에 넣을 `gt_connect` 안의 행을 모두 확인해요.'),
        steps(
          ['중복된 Key를 찾아요', '[[sap-tcode-reference|SE11]]에서 DB Table의 Primary Key와 Unique Index를 확인하고 같은 값이 이미 있는지 비교해요.'],
          ['중복 행을 건너뛰어도 되는지 확인해요', '건너뛰어도 될 때만 [[bc414-01|ACCEPTING DUPLICATE KEYS]]를 붙여요. 중복 행을 건너뛰면 `sy-subrc = 4`이고 다른 행은 들어갈 수 있어요.']
        )),

      section('dump', 'DATA_LENGTH_0 · 부분 접근 길이가 0이에요',
        note('먼저 확인할 것', 'Short Text에 `Invalid substring access: Length 0`처럼 부분 접근 길이가 0이라는 설명이 있는지 봐요. 공식 사례에서는 Except.에 `CX_SY_RANGE_OUT_OF_BOUNDS`가 표시됩니다. 단순히 문자열이나 Internal Table이 비었다는 뜻으로 해석하지 않아요.'),
        steps(
          ['부분 접근에 사용한 길이를 확인해요', 'Source Code Extract에서 멈춘 줄의 `변수+위치(길이)` 또는 `변수(길이)`를 찾아요. 길이 자리에 넣은 변수의 실제 값이 0인지 Debugger에서 확인하고, 위치 값과 원본 필드의 길이도 함께 봐요.'],
          ['길이가 0이 된 계산부터 따라가요', '본인이 작성한 Y/Z Program이면 길이 변수를 채우는 조회·계산이 실제로 실행됐는지 확인해요. 부분 접근이 필요한 길이인지 먼저 판단하고, 길이가 0인 경우의 처리를 문제 조건에 맞춰 정해요. 오류를 피하려고 길이를 무조건 1로 바꾸지 않아요.'],
          ['SAP 표준 기능 안에서 발생했다면 기록을 전달해요', 'GOS 같은 표준 기능에서도 보고된 오류예요. 표준 Program의 길이 계산을 직접 고치지 말고, 실행한 기능·입력값·오류 줄·전체 Dump를 강사나 관리자에게 전달해요.']
        ),
        text('[[unit-03|ABAP 기본 언어 요소]] · [[sap-tcode-reference|ST22]]에서 문자열 값과 실행 흐름을 함께 확인하세요.',
          source('SAP Help · DATA_LENGTH_0 설명', 'https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353525941.html') + ' · ' + source('SAP KBA 2517364 · 실제 부분 접근 사례', 'https://userapps.support.sap.com/sap/support/knowledge/en/2517364'))),

      section('dump', 'GEN_INCLUDE_NOT_EXEC · Type I Program을 생성하거나 호출할 수 없어요',
        note('먼저 확인할 것', 'Short Text에 표시된 Program 이름과 `type I`를 확인해요. Type I는 Include Program이며 독립적으로 실행하는 Program이 아니에요. Include를 직접 실행한 경우라고 단정하면 안 됩니다. Include를 Activate하는 중이나 표준 Program을 호출하는 중에도 보고된 오류예요.'),
        steps(
          ['Dump에 적힌 Program의 Type을 확인해요', 'Error analysis의 대상 Program과 ABAP Program 항목을 구분해요. SE38·SE80에서 해당 객체의 Attributes를 조회하고, 실제로 Include인지 확인해요. Source Code Extract와 Active Calls로 어떤 동작이 이 객체를 호출했는지도 봐요.'],
          ['본인 Include라면 Main Program과 연결을 확인해요', 'Y/Z Include를 만들었다면 그 코드를 포함하는 Main Program에서 Syntax Check·Activate·실행 흐름을 확인해요. Include를 실행하려고 Program Type을 무조건 바꾸지는 않아요.'],
          ['정상적인 Activate 중에도 계속 나면 관리자에게 알려요', '올바른 Main Program을 사용했는데도 발생하거나 SAP 표준 객체가 Type I로 표시되면, 객체 이름·실행한 작업·전체 Dump를 전달해요. Program 속성이나 Repository 정보를 임의로 수정하지 않아요.']
        ),
        text('[[unit-02|ABAP Workbench]] · [[sap-gui-programs|SAP GUI 프로그램 정리표]]에서 Program과 Include를 구분해 보세요.',
          source('SAP Help · Program Types and Execution', 'https://help.sap.com/saphelp_scm700_ehp02/helpdata/en/fc/eb2d5a358411d1829f0000e829fbfe/content.htm') + ' · ' + source('SAP KBA 3625533 · Include Activate 중 발생 사례', 'https://userapps.support.sap.com/sap/support/knowledge/en/3625533'))),

      section('dump', 'DYNPRO_NOT_FOUND · 호출한 Screen을 찾지 못했어요',
        note('먼저 확인할 것', 'Short Text에 `Dynpro does not exist`처럼 Screen이 없다는 설명이 있는지 확인해요. Screen 번호만 보지 말고 Error analysis에 적힌 **Program 이름과 Screen 번호를 한 쌍**으로 확인해야 해요.'),
        steps(
          ['어떤 Program의 몇 번 Screen인지 찾아요', 'Error analysis의 대상 Program·Screen 번호를 적고, Source Code Extract·Active Calls에서 Screen을 호출한 위치를 확인해요. ABAP Program 항목에 보이는 현재 Program과 실제로 찾지 못한 Screen의 Program이 같은지 비교해요.'],
          ['본인 Screen의 번호와 Active 상태를 비교해요', 'Y/Z Program이면 SE80의 Screen 목록에 그 번호가 있는지 확인해요. CALL SCREEN이나 다음 Screen 지정에서 사용한 번호가 맞는지, 만든 Screen이 Active인지 함께 봐요.'],
          ['다른 시스템이나 표준 Screen이면 임의로 만들지 않아요', '다른 시스템에 옮긴 뒤부터 발생했다면 해당 Screen이 포함된 Transport 적용 여부를 관리자에게 확인해요. 표준 Program의 Screen을 빈 화면으로 새로 만들어 오류만 넘기지 말고, Program·Screen 번호와 Dump를 전달해요.']
        ),
        text('[[screen-program-structure|Screen Program 구조]] · [[bc410-01|BC410 Unit 1]] · [[unit-02|ABAP Workbench]] · [[sap-tcode-reference|SE80]]에서 Screen이 속한 Program을 확인하세요.',
          source('SAP KBA 2066833 · Program과 Dynpro 번호 확인 사례', 'https://userapps.support.sap.com/sap/support/knowledge/en/2066833'))),

      section('dump', 'DYNPRO_SYNTAX_ERROR · Screen에 문법·생성 오류가 있어요',
        note('먼저 확인할 것', 'Short Text의 `Syntax or generation error in a screen`은 Screen을 생성하는 과정에서 오류가 있었다는 안내예요. ABAP Editor의 한 문장 오류로만 생각하지 말고, Dump가 지정한 Program·Screen 번호와 상세 원인을 읽어요.'),
        steps(
          ['생성하지 못한 Screen과 상세 문구를 확인해요', 'Error analysis에서 Program·Screen 번호를 찾고, 필드·MODULE·타입 이름 같은 추가 설명이 있는지 읽어요. Source Code Extract의 호출 줄만 고치기 전에 Screen 자체의 어떤 부분이 문제인지 좁혀요.'],
          ['본인 Screen과 참조 객체를 함께 검사해요', 'Y/Z Screen이면 SE80에서 해당 Screen의 Layout·Flow Logic을 열고 Syntax Check 결과를 확인해요. 오류가 필드나 MODULE을 가리키면 실제 선언·구현과 비교하고, DDIC 타입을 가리키면 해당 객체의 이름과 Active 상태를 확인해요.'],
          ['표준 Screen의 생성 오류는 관리자에게 전달해요', '표준 Transaction에서 발생했거나 Transport·업데이트 뒤에 시작됐다면 Screen 번호와 상세 오류를 전달해요. SAP 표준 Layout·Flow Logic을 임의로 바꾸거나 전체 객체를 일괄 Activate하지 않아요.']
        ),
        text('[[screen-program-structure|Screen Program 구조]] · [[bc410-01|BC410 Unit 1]] · [[bc430-02|ABAP Dictionary Data Types]] · [[bc430-06|ABAP Dictionary 객체의 종속성]]을 함께 확인하세요.',
          source('SAP KBA 2564507 · Screen 문법·생성 오류', 'https://userapps.support.sap.com/sap/support/knowledge/en/2564507'))),

      section('dump', 'DYNP_TOO_MANY_RADIOBUTTONS_ON · 같은 Radio Button Group에 2개 이상 켜졌어요',
        note('먼저 확인할 것', 'Short Text에 `More than one radio button is active`처럼 같은 `Radio Button Group` 안에서 **2개 이상의 Radio Button 변수가 동시에 `\'X\'`(비초기값) 상태**로 `Screen`을 출력하려 할 때 발생하는 `Short Dump`예요. 하나의 `Radio Button Group`에서는 화면 표시(`PBO` 종료) 시점에 **최대 1개만 `\'X\'`**여야 해요.'),
        steps(
          ['새 값을 넣기 전에 그룹 내 모든 Radio Button 변수를 CLEAR했는지 확인해요', '가장 흔한 원인이에요. 예를 들어 `PAI`에서 `SELECT` 후 `CASE`문으로 새 라디오 버튼에 `\'X\'`를 대입할 때 직전 조회에서 켜져 있던 다른 변수를 `CLEAR`하지 않으면, 2개가 동시에 `\'X\'`가 된 채 다음 `PBO` 화면을 띄우다 즉시 Dump가 나요.'],
          ['TOP Include 선언에서 VALUE \'X\'를 중복 지정했는지 확인해요', '같은 `Radio Button Group`으로 묶인 변수 2개 이상에 `VALUE \'X\'`를 함께 적으면 첫 화면을 띄울 때 바로 `DYNP_TOO_MANY_RADIOBUTTONS_ON`이 발생해요. 초기 선택은 그룹당 최대 1개 변수에만 주세요.'],
          ['SE51 Radio Button Group 묶임과 변수 값(\'X\' / 공백)을 점검해요', 'SE51 Layout Editor에서 의도한 버튼들끼리 하나의 `Radio Button Group`으로 묶였는지 확인하고, Debugger(`/h`)로 `PBO`가 끝나는 시점에 그룹 변수들에 `\'X\'` 외의 문자나 중복 값이 들어 있지 않은지 확인해요.']
        ),
        code('Radio Button 값 세팅 전 그룹 전체 CLEAR (예방 패턴)', `" TOP Include: 초기값 VALUE 'X'는 그룹당 최대 1개만 지정
DATA: gv_rb_intl TYPE c LENGTH 1 VALUE 'X',
      gv_rb_dom  TYPE c LENGTH 1.

" PAI (I01) / PBO (O01): 값을 다시 세팅하기 직전 반드시 그룹 전체 CLEAR
CLEAR: gv_rb_intl, gv_rb_dom.

CASE wa_spfli-fltype.
  WHEN 'X'.
    gv_rb_dom  = 'X'.
  WHEN OTHERS.
    gv_rb_intl = 'X'.
ENDCASE.`),
        text('[[screen-program-structure|Screen Program 구조]] · [[bc410-01|BC410 Unit 1]] · [[sap-gui-programs|ZBC410_F##]] · [[sap-tcode-reference|ST22]]에서 `PBO ↔ PAI` 실행 순서와 `Radio Button Group` 처리를 함께 확인하세요.')),

      section('dump', 'LOAD_PROGRAM_NOT_FOUND · 호출하려는 Program을 찾지 못했어요',
        note('먼저 확인할 것', 'Error analysis에 적힌 **불러오려던 Program 이름**을 확인해요. 현재 실행 중인 Program이 아니라 SUBMIT·외부 PERFORM·다른 호출이 요청한 Program을 찾지 못했을 수 있어요. 이름 오타와 Transport 누락은 확인할 후보이며, 오류 이름만으로 어느 쪽인지 결정하지 않아요.'),
        steps(
          ['호출 대상의 실제 이름을 확인해요', 'Source Code Extract·Active Calls에서 대상 Program을 지정한 위치를 찾아요. 이름을 변수로 넘겼다면 코드에 적힌 변수명 대신 실행 시 변수에 들어 있던 Program 이름을 확인해요.'],
          ['본인 Program이 현재 시스템에 있는지 조회해요', 'SE38·SE80에서 오류에 나온 정확한 Y/Z 이름으로 조회해요. 작성한 이름과 호출한 이름이 같은지, 저장·Activate한 객체인지 확인해요. 다른 개발 시스템에만 있는 객체는 현재 시스템에 있다고 볼 수 없어요.'],
          ['표준·생성 Program 또는 Transport 문제는 전달해요', 'SAP 표준이나 도구가 생성하는 Program이라면 같은 이름의 빈 Program을 만들어 해결하지 않아요. 오류가 시작된 시점·대상 Program·전체 Dump를 전달하고 필요한 Transport나 생성 상태를 관리자가 확인하도록 해요.']
        ),
        text('[[unit-02|ABAP Workbench]] · [[sap-gui-programs|SAP GUI 프로그램 정리표]] · [[sap-tcode-reference|SE38]]에서 호출 대상 객체를 확인하세요.',
          source('SAP Help · SUBMIT 호출 오류', 'https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/submit') + ' · ' + source('SAP KBA 2010085 · 호출 대상 Program 없음', 'https://userapps.support.sap.com/sap/support/knowledge/en/2010085'))),

      section('dump', 'SYNTAX_ERROR · 실행 중 불러온 Program에 문법 오류가 있어요',
        note('먼저 확인할 것', 'Runtime Errors의 `SYNTAX_ERROR`는 문법 오류의 종류를 하나로 알려주는 이름이 아니에요. Error analysis에 적힌 **실제 문법 오류 문장·Program·Include·줄 번호**를 읽어야 해요. 화면의 현재 호출 줄과 문법 오류가 있는 코드 줄이 다를 수 있어요.'),
        steps(
          ['Error analysis의 문장을 그대로 읽어요', '이름을 찾지 못했는지, 타입이 맞지 않는지, 해당 시스템에서 허용하지 않는 문법인지 상세 문구로 구분해요. Source Code Extract·Active Calls와 대조해서 오류가 있는 Program 또는 Include를 찾습니다.'],
          ['본인 Y/Z 코드에서 같은 오류를 다시 검사해요', '해당 Program을 SE38·SE80에서 열어 Syntax Check를 실행하고, 첫 오류부터 고쳐요. 참조한 DDIC 객체도 이름과 Active 상태를 확인한 뒤 다시 Activate해요. 호출한 Program 전체를 추측으로 바꾸지는 않아요.'],
          ['표준 코드나 적용 직후 오류라면 변경 내역을 전달해요', 'SAP 표준 또는 자동 생성 코드에서 발생했다면 오류 문장·Include·줄 번호와 최근 Transport·업데이트 여부를 관리자에게 전달해요. 버전이나 생성 상태 때문에 발생한 사례도 있으므로 표준 코드를 직접 수정하지 않아요.']
        ),
        text('[[unit-02|ABAP Workbench]] · [[unit-03|디버깅 순서]] · [[bc430-06|ABAP Dictionary 객체의 종속성]]에서 오류 위치와 참조 관계를 함께 확인하세요.',
          source('SAP KBA 2477604 · SYNTAX_ERROR의 상세 문구 확인', 'https://userapps.support.sap.com/sap/support/knowledge/en/2477604') + ' · ' + source('SAP KBA 2433966 · 시스템 버전 관련 문법 오류 사례', 'https://userapps.support.sap.com/sap/support/knowledge/en/2433966'))),

      section('dump', 'TYPELOAD_NEW_VERSION · 실행에 필요한 Type 버전이 서로 달라요',
        note('먼저 확인할 것', 'Error analysis에 요청한 것보다 새로운 Data Type 버전을 찾았다는 설명이 있는지 확인해요. 값의 TYPE을 잘못 선언했다는 의미로 단정하지 말고, **Data Type 이름·요청한 버전 시각·발견한 버전 시각·요청한 객체**를 함께 봐요.'),
        steps(
          ['요청한 Type과 요청한 객체를 구분해요', 'ST22에서 Data type, requested version, found version, requesting object에 해당하는 내용을 기록해요. Source Code Extract·Active Calls에서 그 Type을 사용하던 Program도 확인해요.'],
          ['직전에 바뀐 DDIC 객체와 적용 상태를 확인해요', '본인이 수정한 Y/Z Data Element·Structure·Table Type이라면 SE11에서 Active 상태와 참조 관계를 확인해요. 다른 사람이 수정했거나 Transport가 진행 중이었다면 완료 여부를 관리자에게 확인해요.'],
          ['반복되면 버전 시각을 포함해 관리자에게 전달해요', '같은 실행에서 계속 발생하면 Type·요청 객체·두 버전 시각·발생 시스템과 전체 Dump를 전달해요. 학생이 Type을 삭제해 다시 만들거나 시스템 Program Buffer를 초기화하는 방식으로 처리하지 않아요.']
        ),
        text('[[bc430-02|ABAP Dictionary Data Types]] · [[bc430-06|ABAP Dictionary 객체의 종속성]] · [[sap-tcode-reference|SE11]]에서 Type의 참조 관계를 확인하세요.',
          source('SAP KBA 2386365 · 요청·발견된 Type 버전 비교', 'https://userapps.support.sap.com/sap/support/knowledge/en/2386365'))),

      section('dump', 'COLLECT_OVERFLOW · COLLECT로 더한 정수가 너무 커요',
        note('먼저 확인할 것', '`COLLECT`가 같은 Primary Key의 행에 숫자를 더하다가 정수 필드의 범위를 넘긴 경우예요. ST22의 Error analysis에서 Internal Table과 필드 이름을 확인해요. 어떤 값이 잘못됐는지는 오류 이름만으로 정할 수 없어요.'),
        steps(
          ['기존 합계와 이번에 더할 값을 함께 봐요', 'Debugger에서 COLLECT 직전에 멈춰요. 출력용 Table의 같은 Key 행에 이미 쌓인 값과, 이번 Work Area의 값을 비교해요. 이번 값 하나가 작아도 누적 합계는 범위를 넘을 수 있어요.'],
          ['어떤 행들이 같은 Key로 합쳐지는지 확인해요', 'Primary Key가 의도한 집계 기준인지, 같은 원본 행을 반복해서 더하지 않는지 봐요. 고객별 합계라면 고객 ID별로 모이는지 확인하고, 오류를 피하려고 Key를 임의로 늘려 결과를 바꾸지는 않아요.'],
          ['합계에 필요한 범위로 필드 타입을 정해요', '원본 값과 집계 기준이 맞다면 합계를 담는 Internal Table 필드의 타입을 검토해요. 마지막 표시 변수만 바꿔도 앞의 COLLECT 필드는 그대로예요. Work Area와 Table의 행 타입, COLLECT 전 계산의 타입도 함께 확인해요.']
        ),
        text('[[unit-05|Internal Table의 종류와 접근]] · [[abap-thinking-flow|데이터 계산 방법 고르기 · 1순위부터 확인]]에서 합산할 행과 숫자 필드를 정하는 과정을 확인해요.',
          source('SAP Help · COLLECT의 합산 규칙과 COLLECT_OVERFLOW', 'https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapcollect.htm'))),

      section('dump', 'COLLECT_OVERFLOW_TYPE_P · COLLECT 합계가 TYPE p 범위를 넘어요',
        note('먼저 확인할 것', '`COLLECT`의 합계를 담는 `TYPE p` 필드에 값이 너무 커진 경우예요. ST22가 알려주는 필드와 해당 필드의 `LENGTH`·`DECIMALS`를 확인해요. 건별 금액이나 거리는 들어가더라도 여러 건을 합친 값은 담지 못할 수 있어요.'),
        steps(
          ['합쳐질 행의 현재 값과 이번 값을 비교해요', 'COLLECT 직전의 출력용 Table에서 같은 Key의 행을 찾고, 기존 합계에 Work Area의 값을 더하면 얼마인지 확인해요. 오류가 난 필드가 전체 합계인지, 분기별 합계인지도 구분해요.'],
          ['값·단위·집계 기준이 맞는지 먼저 봐요', '중복 조회나 중복 LOOP 때문에 같은 값을 여러 번 더하지 않는지, KM과 MI처럼 서로 다른 단위를 합치지 않는지 확인해요. 잘못된 원본이나 집계 로직을 필드 길이만 늘려 숨기지 않아요.'],
          ['정상적인 최대 합계를 담을 수 있게 선언해요', 'TYPE p의 전체 자릿수와 소수점 자릿수에 맞춰 정수부에 남는 범위를 확인해요. Table 필드·Work Area·중간 계산을 함께 검토하고 최대 예상 건수로 확인해요. 최종 결과 변수만 크게 선언해도 앞 단계의 누적 overflow가 해결되는 것은 아니에요.']
        ),
        text('[[unit-03|길이를 지정하는 타입]] · [[abap-thinking-flow|데이터 계산 방법 고르기 · 1순위부터 확인]]를 함께 봐요.',
          source('SAP Help · COLLECT_OVERFLOW_TYPE_P와 누적 합계 확인', 'https://help.sap.com/docs/SUPPORT_CONTENT/ficontrolling/3361878684.html'))),

      section('dump', 'CALL_METHOD_CONFLICT_TYPE · Method에 넘긴 변수 타입이 맞지 않아요',
        note('먼저 확인할 것', 'ST22의 Error analysis에서 호출한 Class·Method·Parameter와 실제로 넘긴 변수 이름을 확인해요. 값이 문자나 숫자로 정상적으로 보여도 Method가 요구한 타입과 맞지 않을 수 있어요.'),
        steps(
          ['오류가 난 Parameter를 Interface에서 찾아요', 'SE24 또는 Method 이름을 통해 Interface를 열고 해당 Parameter의 타입을 확인해요. 단일 값·Structure·Internal Table·Object Reference 중 무엇을 받는지부터 구분해요.'],
          ['호출 코드의 오른쪽 변수 선언과 비교해요', 'Parameter에 연결한 변수의 TYPE·길이·행 타입 등을 비교해요. SAP KBA에는 CL_SALV_COLUMN의 SET_SHORT_TEXT에 넘긴 VALUE의 타입이 맞지 않아 발생한 사례도 있어요. 모든 Method가 같은 타입을 요구하는 것은 아니에요.'],
          ['Interface에 맞는 변수를 선언한 뒤 다시 호출해요', 'Pattern으로 호출 틀을 불러오고, 확인한 Parameter 타입에 맞는 변수에 값을 담아 전달해요. CATCH만 추가해 결과가 없는 상태로 계속 진행하지 말고 실제 타입 불일치를 먼저 수정해요.']
        ),
        text('[[unit-04|Static 호출과 Instance 호출]] · [[abap-thinking-flow|CL_SALV_TABLE]]에서 선언과 호출을 연결해 확인해요.',
          source('SAP KBA 3690163 · CALL_METHOD_CONFLICT_TYPE의 Parameter 타입 충돌 사례', 'https://userapps.support.sap.com/sap/support/knowledge/en/3690163'))),

      section('dump', 'COMPUTE_BCD_OVERFLOW · TYPE p 계산 중 숫자 범위를 넘어요',
        note('먼저 확인할 것', 'TYPE p로 계산하는 과정에서 숫자 범위를 넘긴 오류예요. ST22의 계산식과 실제 피연산자 값을 확인해요. 최종 결과가 작아 보이더라도 곱셈 같은 중간 계산에서 값이 커질 수 있어요.'),
        steps(
          ['멈춘 계산식을 연산 순서대로 나눠 봐요', 'Debugger에서 각 값과 중간 계산을 확인해요. 합계가 계속 누적되는지, 단위 변환을 두 번 했는지, 나중에 나누기 전에 큰 값을 곱하는지 살펴봐요.'],
          ['피연산자·중간 변수·결과 변수의 타입을 함께 봐요', '각 DATA 선언의 TYPE·LENGTH·DECIMALS와 계산에 적용되는 Calculation Type을 확인해요. 결과 변수 선언도 계산 타입에 영향을 줄 수 있지만, 길이만 늘리면 모든 중간 계산까지 안전해진다고 볼 수는 없어요.'],
          ['정확도를 유지하는 계산과 범위로 수정해요', '잘못된 값이나 중복 누적을 먼저 고쳐요. 정상적으로 큰 값이 필요하다면 계산과 저장에 필요한 범위를 함께 설계하고 경계값으로 확인해요. 계산 순서를 바꿀 때도 반올림 때문에 결과가 달라지지 않는지 비교해요.']
        ),
        text('[[unit-03|주요 기본 타입]] · [[abap-thinking-flow|데이터 계산]]에서 계산 단계를 나눠 확인해요.',
          source('SAP Help · COMPUTE_BCD_OVERFLOW 정의', 'https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353525941.html'),
          source('SAP Help · Calculation Type과 중간 계산 범위', 'https://help.sap.com/docs/abap-cloud/abap-keywords/arith-exp-calculation-type-and-calculation-rules?q=HUP10'))),

      section('dump', 'COMPUTE_INT_PLUS_OVERFLOW · 정수를 더하다가 범위를 넘어요',
        note('먼저 확인할 것', '정수 덧셈의 결과가 계산 타입의 범위를 넘긴 경우예요. ST22의 Short Text와 Error analysis에서 타입과 실제 더한 값을 확인해요. TYPE i인지 INT8인지에 따라 범위가 달라요.'),
        steps(
          ['+ 또는 ADD에 사용된 두 값을 확인해요', '합계를 더하는 문장뿐 아니라 카운터나 index를 증가시키는 문장도 봐요. LOOP가 의도한 횟수만 도는지, 종료 조건이 빠져 값이 계속 증가하지 않는지 확인해요.'],
          ['범위를 넘는 단계의 선언을 찾아요', 'TYPE i는 -2,147,483,648부터 2,147,483,647까지예요. 이미 누적된 값과 다음 값을 더한 결과를 확인하고, 피연산자·중간 변수·결과 변수와 실제 Calculation Type을 함께 봐요.'],
          ['로직을 확인한 뒤 필요한 타입을 선택해요', '정상 데이터가 커서 발생했다면 시스템에서 지원하는 더 넓은 숫자 타입을 검토해요. 최종 저장 변수만 바꾸고 이전 정수 계산을 그대로 두면 overflow가 남을 수 있어요. CATCH로 무시하거나 합계를 0으로 바꾸면 잘못된 결과를 만들 수 있어요.']
        ),
        text('[[unit-03|주요 기본 타입]] · [[abap-thinking-flow|데이터 계산]]에서 누적 위치와 선언을 확인해요.',
          source('SAP KBA 2505422 · 정수 덧셈 overflow와 TYPE i 범위', 'https://userapps.support.sap.com/sap/support/knowledge/en/2505422'),
          source('SAP Help · 정수 Calculation Type의 중간 계산 범위', 'https://help.sap.com/docs/abap-cloud/abap-keywords/arith-exp-calculation-type-and-calculation-rules?q=HUP10'))),

      section('dump', 'TABLE_ILLEGAL_STATEMENT · 현재 위치에서 쓸 수 없는 Table 처리예요',
        note('먼저 확인할 것', 'Internal Table을 처리하는 문장이 현재 LOOP·Key·index 문맥에 맞는지 확인해요. 이 오류 이름만으로 MODIFY 한 줄을 특정 형태로 바꾸면 안 돼요. ST22의 Error analysis와 실제 중단된 문장 전체를 먼저 읽어요.'),
        steps(
          ['어떤 Table을 어떤 LOOP 안에서 바꾸는지 봐요', '중단된 DELETE·MODIFY·INSERT의 전체 구문과 주변 LOOP를 확인해요. 같은 Table의 현재 행을 대상으로 하는지, LOOP 밖에서 행을 지정하지 않고 처리하려는지, USING KEY를 사용했는지 확인해요.'],
          ['암시적으로 현재 행을 쓰는 문장이 허용되는지 확인해요', 'SAP KBA에는 LOOP ... USING KEY 안에서 필요한 Key 지정 없이 암시적 index를 쓰는 MODIFY가 실패한 사례가 있어요. 해당 시스템의 Keyword 문서에서 LOOP에 사용한 Key와 변경 문장의 허용 형태를 비교해요.'],
          ['Table 종류와 변경 대상에 맞게 행을 지정해요', 'LOOP 밖이라면 실제 Key 또는 지원되는 INDEX 방식으로 대상을 정해요. HASHED TABLE에는 index 접근을 적용하지 않아요. READ TABLE 등이 sy-tabix를 바꿀 수 있으므로 무조건 INDEX sy-tabix를 붙이는 식으로 수정하지 않아요.']
        ),
        text('[[unit-05|행 추가·조회·수정·삭제]] · [[abap-thinking-flow|GS_DATA 사용 방식 · 읽기와 수정 반영]]에서 Work Area를 Table에 반영하는 위치를 확인해요.',
          source('SAP KBA 2840398 · LOOP USING KEY와 암시적 index 문맥', 'https://userapps.support.sap.com/sap/support/knowledge/en/2840398'))),

      section('dump', 'SAPSQL_PARSE_ERROR · 실행할 SQL을 해석하지 못했어요',
        note('먼저 확인할 것', 'ST22의 Except.와 Error analysis에 나온 Parser 상세 문구를 먼저 읽어요. SAP 공개 사례에는 CX_SY_DYNAMIC_OSQL_SYNTAX와 CX_SY_DYNAMIC_OSQL_SEMANTICS가 각각 있어요. 오류 이름만 보고 @나 쉼표를 붙이거나 DB 접속 문제로 판단하지 않아요.'),
        steps(
          ['문법 오류인지 이름·타입을 해석하지 못한 것인지 구분해요', 'SYNTAX라면 따옴표·괄호·Keyword 배치 등을, SEMANTICS라면 없는 Table·필드·Alias 같은 이름과 타입 정보를 먼저 봐요. 정확한 판단은 Except.뿐 아니라 바로 아래 상세 문구와 중단된 SELECT를 함께 보고 해요.'],
          ['Dynamic SQL이면 실행 시 완성된 문자열을 확인해요', 'Debugger에서 동적 SELECT 목록·FROM·WHERE 등에 전달한 실제 값을 확인해요. 코드에 문자열을 만드는 부분이 멀리 있어도 최종 값에 빠진 공백·따옴표·잘못된 필드명이 들어갈 수 있어요. 참조한 Table·View와 필드는 SE11에서 확인해요.'],
          ['상세 문구가 가리킨 부분을 수정한 뒤 같은 조건으로 확인해요', '수업 예제처럼 고정된 조회라면 Static SELECT와 변수·Range로 조건을 전달하는 방법을 먼저 검토해요. Dynamic SQL이 필요하면 조립된 이름과 구문을 확인하고, Classic 문법과 새 문법을 섞지 않아요. 일반 Syntax Check 통과만으로 동적으로 만든 SQL까지 검증됐다고 보지는 않아요.']
        ),
        text('[[abap-sql-guide|구문법(Classic Open SQL) 필수 규칙과 혼용 주의]] · [[unit-06|SELECT 기본 구조와 호스트 변수]]에서 해당 SQL의 형태를 확인해요.',
          source('SAP KBA 2780665 · SAPSQL_PARSE_ERROR와 Dynamic SQL Syntax 사례', 'https://userapps.support.sap.com/sap/support/knowledge/en/2780665'),
          source('SAP KBA 3400824 · SAPSQL_PARSE_ERROR와 unknown field 사례', 'https://userapps.support.sap.com/sap/support/knowledge/en/3400824'))),

      { ...section('dump', 'Short Dump · 관련 문서와 공식 참고',
        text('[[unit-03|예외와 반환 코드]] · [[unit-04|ABAP 모듈화 기법]] · [[unit-05|복합 데이터 객체]] · [[abap-thinking-flow|Report Program 사고 흐름]] · [[sap-tcode-reference|ST22]] · [[abap-textbook|교재 목차]]',
          refs.dump + ' · ' + refs.runtime + ' · ' + refs.conversion,
          refs.fieldSymbol + ' · ' + refs.object + ' · ' + refs.calls + ' · ' + refs.duplicate,
          '공식 참고 문서에는 최신 문법 예제가 함께 나올 수 있어요. 이 페이지의 코드는 수업에서 사용하는 Classic ABAP 형태로 작성했습니다. SAP KBA 링크의 상세 해결 내용은 로그인이 필요할 수 있어요.')), hideToc: true }
    ]
  };

  // Keep diagnostics next to the concepts students were using when an error appeared.
  const connections = [
    ['unit-03', '디버깅 순서', 'ST22에서 Short Dump 읽는 순서'],
    ['unit-04', 'Function Group과 Function Module', 'CALL_FUNCTION_CONFLICT_TYPE'],
    ['unit-05', 'Internal Table 타입과 변수 선언', 'Component · Internal Table 구분 오류'],
    ['bc430-02', null, 'Activate 실패'],
    ['abap-thinking-flow', 'Function Module 계산 · 타입 확인과 변수 선언', 'CALL_FUNCTION_CONFLICT_TYPE'],
    ['abap-sql-guide', null, 'Host Variable @ 오류'],
    ['sap-gui-programs', null, 'Editor에서 빨간 오류가 보일 때'],
    ['sap-tcode-reference', '시스템 상태와 오류 확인', 'ST22에서 Short Dump 읽는 순서'],
    ['sap-gui-shortcuts', null, 'Incorrect nesting'],
    ['bc410-01', null, 'Screen Program 오류'],
    ['bc410-02', null, 'Screen Program 오류'],
    ['bc410-03', 'Checkbox와 Radio Button Group · Identical Name · Function Code', 'DYNP_TOO_MANY_RADIOBUTTONS_ON'],
    ['bc410-04', null, 'Screen Program 오류'],
    ['bc410-04', 'POV · PROCESS ON VALUE-REQUEST로 공항 F4 Help 만들기', '공항 F4 오류'],
    ['bc410-05', null, 'Screen Program 오류'],
    ['bc410-06', null, 'Screen Program 오류'],
    ['bc405-02', 'SELECTION-SCREEN BLOCK · COMMENT FOR FIELD', 'Incorrect nesting'],
    ['bc405-02', 'SELECTION-SCREEN PUSHBUTTON · SSCRFIELDS-UCOMM으로 입력칸 숨기기', 'PUSHBUTTON 오류'],
    ['bc405-03', 'ALV Grid Control · CREATE OBJECT와 SET_TABLE_FOR_FIRST_DISPLAY', 'ALV Grid 표시 오류'],
    ['bc405-04', 'Field Catalog 직접 만들기', 'ALV Grid 표시 오류'],
    ['bc405-05', 'ALV Event Handler로 DOUBLE_CLICK과 HOTSPOT_CLICK 처리하기', 'ALV 클릭 안 됨'],
    ['bc405-05', 'ALV List에 Button 넣기', 'ALV Button 오류'],
    ['bc405-05', 'ALV Toolbar에 Button 추가하기', 'ALV 버튼 안 보임'],
    ['bc405-05', 'Context Menu · 마우스 오른쪽 버튼으로 메뉴 열기', 'ALV Context Menu 안 보임'],
    ['bc401-02', 'CREATE OBJECT로 Object 생성하고 Reference Variable에 담기', 'OBJECTS_OBJREF_NOT_ASSIGNED'],
    ['bc414-01', 'INSERT로 DB Table에 한 행 또는 여러 행 추가하기', 'DBSQL_DUPLICATE_KEY_ERROR'],
    ['screen-program-structure', null, 'Screen Program 오류']
  ];
  for (const [id, title, label] of connections) {
    const target = title ? docs[id]?.sections.find(item => item.title === title) : docs[id]?.sections[0];
    if (target) target.blocks.push(text(`오류가 나타났다면 [[abap-error-guide|${label}]]에서 화면 문구와 확인 순서를 비교하세요.`));
  }
})();
