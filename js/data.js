/**
 * ============================================================================
 * [데이터 저장소 틀: js/data.js]
 * ============================================================================
 */

// 사이드바 교재 카테고리는 최신 과정이 위로 오도록 역순(새 교재 추가 시 맨 위로 누적)으로 배치한다.
window.WIKI_CATEGORIES = [
  { id: "abap-bc401", track: "abap", name: "BC401 · ABAP Objects" },
  { id: "abap-bc414", track: "abap", name: "BC414 · Database Updates" },
  { id: "abap-bc405", track: "abap", name: "BC405 · ABAP Reports (ALV)" },
  { id: "abap-bc410", track: "abap", name: "BC410 · Screen Programming" },
  { id: "abap-bc430", track: "abap", name: "BC430 · ABAP Dictionary" },
  { id: "abap-curriculum", track: "abap", name: "BC400 · ABAP 기초" },
  { id: "abap-concept", track: "abap", name: "Syntax" },
  { id: "abap-tcode", track: "abap", name: "T-Code" },
  { id: "abap-shortcuts", track: "abap", name: "단축키" },

  { id: "ui5-curriculum", track: "ui5", name: "커리큘럼" },
  { id: "ui5-concept", track: "ui5", name: "개념 사전" },
  { id: "ui5-control", track: "ui5", name: "컨트롤 · API" }
];

window.WIKI_DOCS = {
  "abap-useful-syntax": {
    id: "abap-useful-syntax", track: "abap", stepNum: "",
    title: "유용한 함수 · 문법 모음",
    subtitle: "문자열·계산·조건식·반복문·검색조건에서 자주 쓰는 표현",
    categoryId: "abap-concept",
    aliases: ["strlen", "charlen", "abs", "ipow", "CONCATENATE", "CONTINUE", "IS NOT INITIAL"],
    tcodes: [], specs: {},
    summary: "수업 필기를 바탕으로 자주 쓰는 함수와 문법을 짧은 예제로 정리했습니다. 함수, 연산자, 실행문을 구분해서 익혀 보세요.",
    sections: [
      { title: "문자열 길이 · strlen과 charlen", blocks: [
        { type: "table", headers: ["함수", "의미", "참고"], rows: [
          ["strlen( text )", "문자열 전체 길이", "고정 길이 문자 필드의 뒤쪽 공백은 제외하고, string의 뒤쪽 공백은 포함"],
          ["charlen( text )", "첫 번째 문자의 길이", "전체 문자열 길이가 아님. Unicode에서는 일반 문자 1, Surrogate Pair로 표현되는 문자 2"]
        ] },
        { type: "text", paragraphs: ["**입력한 문자열이 몇 자리인지 확인하려면 strlen( )을 먼저 떠올리세요.** charlen( )은 첫 번째 문자가 코드 페이지에서 차지하는 길이를 구하므로, 문자열 전체 길이 검사에 대신 쓰지 않습니다. 고정 길이 필드의 선언 길이와 현재 값의 길이도 구분하세요([[unit-03|길이를 지정하는 타입]])."] },
        { type: "code", label: "길이 비교", code: "DATA: lv_text   TYPE string VALUE 'ABAP',\n      lv_length TYPE i,\n      lv_first  TYPE i.\nlv_length = strlen( lv_text ).  \" 4\nlv_first  = charlen( lv_text ). \" 1" }
      ] },
      { title: "문자열 연결 · &&와 CONCATENATE", blocks: [
        { type: "text", paragraphs: ["&&는 문자열을 이어 붙이는 연산자입니다. 구분자가 필요하면 공백 등을 직접 넣습니다. CONCATENATE는 여러 값을 INTO 뒤의 변수에 합치며, SEPARATED BY로 구분자를 지정할 수 있습니다.", "예를 들어 항공사 코드와 이름을 공백으로 연결하려면 `CONCATENATE gs_scarr-carrid gs_scarr-carrname INTO gv_text SEPARATED BY space.`처럼 씁니다. `&&`에서 공백을 유지하려면 아래 예제처럼 backtick으로 둘러싼 string literal을 사용할 수 있습니다."] },
        { type: "code", label: "연결과 구분자", code: "DATA lv_result TYPE string.\nlv_result = `Hello` && ` ` && `ABAP`.\n\" 결과: Hello ABAP\n\nCONCATENATE 'SAP' 'ABAP' INTO lv_result SEPARATED BY space.\n\" 결과: SAP ABAP\n\nCONCATENATE '2026' '11' '17' INTO lv_result SEPARATED BY '-'.\n\" 결과: 2026-11-17" }
      ] },
      { title: "일부 문자 추출 · offset(length)", blocks: [
        { type: "text", paragraphs: ["변수+위치(길이) 형식으로 일부 문자를 읽습니다. 시작 위치는 0부터 세며, +0은 생략할 수 있습니다. 지정한 범위가 대상 길이를 벗어나지 않도록 확인하세요."] },
        { type: "code", label: "시스템 날짜에서 연·월·일 추출", code: "DATA lv_year TYPE c LENGTH 4.\nDATA lv_month TYPE c LENGTH 2.\nDATA lv_day TYPE c LENGTH 2.\n\nlv_year = sy-datum+0(4).  \" 연도: 처음부터 4자리\nlv_year = sy-datum(4).    \" +0 생략 가능\nlv_month = sy-datum+4(2). \" 월\nlv_day = sy-datum+6(2).   \" 일\n\" sy-datum은 YYYYMMDD 형식의 시스템 날짜" }
      ] },
      { title: "숫자 계산 · abs와 ipow", blocks: [
        { type: "table", headers: ["함수", "기능", "예"], rows: [
          ["abs( n )", "절대값", "abs( -7 ) → 7"],
          ["ipow( base = n exp = m )", "정수 지수 m으로 n의 거듭제곱 계산", "ipow( base = 2 exp = 3 ) → 8"]
        ] },
        { type: "code", label: "계산 결과 저장", code: "DATA: lv_absolute TYPE i,\n      lv_power    TYPE i.\nlv_absolute = abs( -7 ).\nlv_power    = ipow( base = 2 exp = 3 )." }
      ] },
      { title: "조건식 · 초기값·범위·같지 않음", blocks: [
        { type: "table", headers: ["표현", "의미", "주의"], rows: [
          ["value IS NOT INITIAL", "자료형의 초기값이 아닌지 검사", "SQL의 IS NOT NULL과 다름"],
          ["value BETWEEN a AND b", "a 이상 b 이하", "양쪽 경계값 모두 포함"],
          ["a NE b 또는 a <> b", "두 값이 같지 않음", "NE와 <>는 같은 비교 의미"]
        ] },
        { type: "text", paragraphs: ["**IS NOT INITIAL = IS NOT NULL로 외우면 안 됩니다.** INITIAL은 자료형마다 다릅니다. 정수는 0, 고정 길이 문자형은 공백, string은 빈 문자열이 초기값입니다. 따라서 숫자 0은 NULL이 아니어도 IS INITIAL 조건을 만족합니다.", "`IS NOT INITIAL`은 ABAP 변수의 타입별 초기값 검사입니다. `IS NOT NULL`은 SQL에서 NULL이 아닌 DB 값을 고르는 조건입니다. 변수 초기값은 [[unit-03|초기값 확인]], DB 조건은 [[abap-sql-guide|WHERE 조건 · SELECT-OPTIONS · LIKE · NULL]]에서 비교해 보세요."] },
        { type: "code", label: "초기값과 범위 검사", code: "DATA lv_count TYPE i.\nIF lv_count IS INITIAL.\n  WRITE / '초기값 0입니다'.\nENDIF.\n\nlv_count = 5.\nIF lv_count IS NOT INITIAL AND lv_count BETWEEN 1 AND 10.\n  WRITE / '1부터 10 사이입니다'.\nENDIF.\n\nIF lv_count NE 3.  \" lv_count <> 3과 동일\n  WRITE / '3이 아닙니다'.\nENDIF." }
      ] },
      { title: "문자 포함 검사 · CA", blocks: [
        { type: "text", paragraphs: ["CA는 Contains Any입니다. text CA 'abc'는 **a, b, c 중 하나라도** 들어 있으면 참입니다. 세 문자가 모두 있거나 'abc'라는 문자열 전체가 연속으로 있어야 하는 조건이 아닙니다. CA는 대소문자를 구분합니다.", "ABAP 변수에서 연속 문자열을 찾는 `CS`와, DB Table에서 문자열 조건에 맞는 행을 조회하는 SQL `LIKE`도 구분하세요. 예를 들어 `Lufthansa`에 a가 있는지 확인하는 것과, SCARR에서 이름에 `Air`가 포함된 항공사를 조회하는 것은 다른 단계입니다."] },
        { type: "code", label: "문자 집합과 부분 문자열 구분", code: "DATA lv_text TYPE string VALUE 'cat'.\nIF lv_text CA 'abc'.\n  WRITE / 'a, b, c 중 하나 이상 포함'.\nENDIF.\n\nIF lv_text CS 'abc'.\n  WRITE / 'abc라는 연속 문자열 포함'.\nENDIF.\n\" cat: CA 조건은 참, CS 조건은 거짓" }
      ] },
      { title: "반복문 · CONTINUE", blocks: [
        { type: "text", paragraphs: ["CONTINUE는 **현재 반복 회차의 남은 문장**을 건너뛰고 다음 회차로 진행합니다. 반복문 자체를 종료하지 않습니다. LOOP에서는 다음 처리 대상 행으로, DO나 WHILE에서는 다음 반복으로 넘어갑니다. 반복문을 끝내려면 EXIT를 사용합니다.", "`sy-tabix`를 직접 1 늘리는 명령으로 이해하지 마세요. `LOOP ... WHERE`라면 조건에 맞는 다음 행으로 진행하고, 마지막 반복이었다면 반복문을 빠져나옵니다. [[unit-03|CONTINUE와 EXIT]]와 [[unit-05|행 추가·조회·수정·삭제]]에서 반복 제어와 Table 처리를 이어서 보세요."] },
        { type: "code", label: "3을 건너뛰고 출력", code: "DO 5 TIMES.\n  IF sy-index = 3.\n    CONTINUE.\n  ENDIF.\n  WRITE / sy-index.\nENDDO.\n\" 출력: 1, 2, 4, 5" }
      ] },
      { title: "Internal Table에 여러 행 넣기 · VALUE #( )", blocks: [
        { type: "text", paragraphs: ["값이 정해진 행 여러 개를 한 문장으로 넣는 New Syntax는 [[unit-05|VALUE #( )]]에서 예제와 함께 확인하세요."] }
      ] },
      { title: "메시지 · MESSAGE TYPE 'E'", blocks: [
        { type: "code", label: "오류 메시지", code: "MESSAGE '입력 내용을 확인해 주세요.' TYPE 'E'." },
        { type: "text", paragraphs: ["`TYPE 'E'`의 **따옴표 안 값 E는 대문자**로 지정합니다. ABAP 키워드의 대소문자와 문자열 값의 대소문자는 별개입니다. `MESSAGE e000.`처럼 Message Class 번호를 사용하는 문법과도 구분하세요. E 메시지 이후의 처리 흐름은 Selection Screen·Dynpro·백그라운드 등 실행 문맥에 따라 달라집니다.", "ABAP에서 줄 중간 주석은 큰따옴표(\")로 시작합니다. 별표(*) 주석은 행의 첫 번째 칸에서 시작하므로, MESSAGE 문 뒤에 *를 붙여 주석을 적지 않습니다. 입력 검사에서는 [[unit-07|SELECT-OPTIONS 입력 검사 · 첫 행과 전체 조건]], 공통 문구 관리는 [[unit-03|직접 문구와 Message Class (SE91 · REPORT 선언)]]에서 이어집니다."] }
      ] },
      { title: "포함 검색 · SQL LIKE의 %와 SELECT-OPTIONS의 *", blocks: [
        { type: "text", paragraphs: ["**%를 어디에 쓰는지 먼저 구분하세요.** SQL의 `LIKE`에서 %는 0글자 이상의 문자열이고, _는 한 문자입니다. % 자체가 항상 포함 검색을 뜻하는 것은 아니며, 앞뒤 어느 쪽에 붙였는지에 따라 조건이 달라집니다."] },
        { type: "table", headers: ["쓰는 곳", "예시", "뜻"], rows: [
          ["SQL WHERE · LIKE", "`WHERE carrname LIKE '%Air%'`", "SCARR-CARRNAME에 Air가 포함된 행"],
          ["SQL WHERE · LIKE", "`LIKE 'Air%'` / `LIKE '%Air'`", "Air로 시작 / Air로 끝나는 값"],
          ["SELECT-OPTIONS · CP", "`SIGN = 'I'`, `OPTION = 'CP'`, `LOW = '*Air*'`", "입력한 조건 목록으로 `WHERE carrname IN so_name`. CP는 *가 0글자 이상, +가 한 문자"]
        ] },
        { type: "text", paragraphs: ["SELECT-OPTIONS의 패턴(CP)에 SQL LIKE용 %를 그대로 쓰지 마세요. PARAMETERS로 입력받은 단어를 포함 검색할 때는 검색 변수에 `%` + 입력값 + `%`를 만들고 SQL LIKE에 전달합니다. [[abap-sql-guide|WHERE 조건 · SELECT-OPTIONS · LIKE · NULL]] · [[abap-thinking-flow|검색조건 · Decision Tree]]에서 WHERE까지 연결해 보세요."] }
      ] },
      { title: "SELECT-OPTIONS 검사 · INDEX 1만 읽어도 될까?", blocks: [
        { type: "text", paragraphs: ["`READ TABLE so_carr INTO gs_carr INDEX 1.`은 **입력 조건 목록의 첫 행**을 읽습니다. 문법은 `INDEX 1`이며 `WITH INDEX 1`이 아닙니다. `gs_carr`는 `DATA gs_carr LIKE LINE OF so_carr.`로 먼저 선언합니다.", "바로 다음에 `sy-subrc = 0`인지 확인하세요. 0은 첫 조건 행을 읽었다는 뜻이며, 입력이 유효하다거나 DB에 해당 항공사가 있다는 뜻은 아닙니다. 그 뒤 SIGN·OPTION·LOW·HIGH를 검사해야 합니다."] },
        { type: "table", headers: ["확인하려는 것", "생각할 코드"], rows: [
          ["조건을 하나라도 입력했나?", "`so_carr[] IS NOT INITIAL` — Header Line이 아니라 조건 목록 본문 검사"],
          ["한 조건 행의 내용이 허용된 형식인가?", "`READ TABLE ... INDEX 1` → 즉시 `sy-subrc` → SIGN·OPTION·LOW·HIGH 검사"],
          ["여러 조건 행을 모두 검사해야 하나?", "조건 목록을 `LOOP AT`으로 읽어 각 행 검사. INDEX 1만 읽으면 나머지 조건은 검사하지 않음"]
        ] },
        { type: "text", paragraphs: ["`NO-EXTENSION`으로 여러 조건 추가 버튼을 숨겨도 SIGN·OPTION이 I/EQ로 고정되지는 않습니다. 입력 규칙에 따라 포함·제외·범위를 확인하세요. DB 조회에는 가능한 한 조건 목록 전체를 `IN so_carr`로 전달합니다. [[unit-07|SELECT-OPTIONS 입력 검사 · 첫 행과 전체 조건]]의 구문법 예제에서 확인하세요."] }
      ] }
    ]
  },
  "sap-gui-shortcuts": {
    id: "sap-gui-shortcuts",
    track: "abap",
    stepNum: "",
    title: "SAP GUI · ABAP 단축키",
    subtitle: "명령 필드부터 개발 편집기까지 자주 사용하는 기능",
    categoryId: "abap-shortcuts",
    aliases: ["단축키", "Command Field", "Pretty Printer"],
    tcodes: [],
    summary: "명령 필드는 화면과 세션을 이동할 때, 편집기 단축키는 저장·문법 검사·활성화·실행할 때 사용합니다.",
    specs: {},
    sections: [
      {
        title: "명령 필드 · Command Field",
        blocks: [
          { type: "text", paragraphs: ["SAP GUI 상단 명령 필드에 입력한 뒤 Enter를 누릅니다. /n은 현재 세션에서 이동하고, /o는 다른 세션을 여는 명령입니다. 새 창은 external session(외부 세션)이라고 부릅니다."] },
          { type: "table", headers: ["명령어", "기능", "사용 예·참고"], rows: [
            ["/n", "현재 트랜잭션을 종료하고 SAP Easy Access로 이동", "/nSE38은 현재 창에서 SE38 시작"],
            ["/o", "현재 시스템의 세션 목록 표시", "목록에서 새 세션 생성 가능"],
            ["/o + T-Code", "새 세션에서 해당 트랜잭션 시작", "/oSE38은 새 창에서 ABAP Editor 열기"],
            ["/i", "현재 세션 닫기", "현재 창만 종료"],
            ["/nend", "확인 창을 거친 뒤 로그오프", "현재 로그온의 모든 세션 종료"],
            ["/nex", "확인 창 없이 즉시 로그오프", "저장하지 않은 작업이 사라질 수 있으므로 주의"]
          ] },
          { type: "text", paragraphs: ["세션 수는 서버 설정과 버전에 따라 달라집니다. 수업 필기 기준으로 기본 6개, 설정에 따라 최대 16개이며 실제 사용 가능한 수는 실습 시스템 설정을 확인하세요."] }
        ]
      },
      {
        title: "화면 이동 · 도움말 · 복사",
        blocks: [
          { type: "table", headers: ["단축키", "기능", "사용 위치"], rows: [
            ["Ctrl + N", "새 SAP GUI 세션 열기", "SAP GUI 창 기준 (`/o` 세션 목록에서도 생성 가능)"],
            ["Alt + F4", "현재 창 닫기", "현재 활성화된 창 기준 (`/i`와 동일 역할)"],
            ["F3", "뒤로 가기", "SAP GUI 화면"],
            ["F1", "선택한 항목의 자세한 도움말", "필드 또는 ABAP 키워드를 클릭한 뒤 실행 · [[bc405-02|ON HELP-REQUEST]]"],
            ["F4", "Search Help · 가능한 값(Possible Entries) 표시", "입력 필드에 커서를 두고 실행 · Selection Screen은 [[bc405-02|ON VALUE-REQUEST]], Screen 0100은 [[bc410-04|PROCESS ON VALUE-REQUEST]]"],
            ["Ctrl + Y", "마우스로 긁어서 복사 (영역 선택 모드)", "SAP GUI 화면에서 `Ctrl + Y` 후 드래그하여 `Ctrl + C`로 복사"],
            ["Shift + F12", "전체화면 전환", "수업에서 사용하는 ABAP Editor 기준"]
          ] }
        ]
      },
      {
        title: "ABAP Editor · 개발 단축키",
        blocks: [
          { type: "table", headers: ["단축키", "기능", "설명"], rows: [
            ["Ctrl + S", "저장", "현재 소스 저장"],
            ["Ctrl + F2", "문법 검사", "활성화 전에 구문 오류 확인"],
            ["Ctrl + F3", "활성화 · Activate", "변경한 소스를 활성 버전으로 반영"],
            ["F8", "실행", "Program 시작·실행"],
            ["Shift + F1", "Pretty Printer", "들여쓰기와 코드 형식 정리"],
            ["Ctrl + ,", "주석 처리", "선택한 코드 줄을 주석으로 전환"],
            ["Ctrl + .", "주석 해제", "선택한 코드 줄의 주석 해제"],
            ["Ctrl + U", "대문자로 변경", "선택한 코드를 대문자로 변경"],
            ["Ctrl + L", "소문자로 변경", "선택한 코드를 소문자로 변경"],
            ["Ctrl + Shift + F9", "Technical Settings", "SE11 Transparent Table 화면에서 Data Class · Size Category · Buffering 설정 열기"],
      ["F5", "Text Elements", "Text Element 화면으로 이동 · 해당 편집기 화면 기준"],
      ["F6", "Dictionary/Program Fields", "SE51 Screen Painter Layout Editor에서 Table · View · Program 필드를 화면에 가져오기 · [[bc405-05|ALV List에 Button 넣기]]의 상세 Screen에서 Get from Program 사용"]
          ] },
          { type: "text", paragraphs: ["중복된 항목은 한 번씩 정리했습니다. 위 표는 수업에서 사용하는 SAP GUI 기반 ABAP Editor 기준입니다. 편집기 종류·키보드 설정·현재 화면에 따라 키 배정이 다를 수 있으므로 메뉴에 표시된 단축키를 우선 확인하세요. 예를 들어 디버거에서는 F5가 다른 기능으로 동작합니다."] }
        ]
      },
      {
        title: "자주 쓰는 개발 순서",
        blocks: [
          { type: "text", paragraphs: ["코드 작성 → `Shift + F1`(Pretty Printer) → (`Ctrl + S` 저장 · `Ctrl + F2` 문법 검사) → `Ctrl + F3`(Activate) → `F8`(실행)", "문법 오류가 있으면 먼저 수정하고 다시 검사합니다. 저장과 활성화는 서로 다른 단계이므로, 변경한 내용을 실행하기 전에 Activate 여부를 확인하세요."] }
        ]
      }
    ]
  },
  "welcome-abap": {
    id: "welcome-abap", track: "abap", isHome: true, stepNum: "",
    title: "코드위키: 대문", subtitle: "BC401 · BC414 · BC405 · BC410 · BC430 · BC400 교재 중심 학습 위키",
    categoryId: "", aliases: [], tcodes: [], specs: {},
    summary: "12월 31일에는 **BC401**에서 [[bc401-02|CONSTRUCTOR로 Object를 만들면서 값 넣기]]와 [[bc401-03|Inheritance]]를 배웠습니다. 처음이라면 [[bc401-02|CREATE OBJECT로 Object 생성하고 Reference Variable에 담기]]부터 보세요. 겹치지 않는 번호를 발급하는 방법은 [[bc414-06|SNRO에서 Number Range Object 만들기]]에 있습니다. DB Table의 행을 바꾸는 방법은 [[bc414-01|DB UPDATE]]·[[bc414-01|DB MODIFY]]·[[bc414-01|DB DELETE]]에 있습니다. **BC405** 수업은 Unit 1–5와 7–8까지 마쳤습니다.",
    sections: [
      { title: "교재 Unit별 학습 목차", blocks: [] },
      { title: "자주 찾는 문서", blocks: [
        { type: "table", headers: ["문서", "내용"], rows: [
          ["[[abap-textbook|교재 목차]]", "BC401 · BC414 · BC405 · BC410 · BC430 · BC400의 Unit, Lesson, Exercise와 페이지 찾기"],
          ["[[abap-sql-guide|ABAP SQL 가이드]]", "Open SQL 구문법(Classic) · 신문법(7.40+) 분리 레퍼런스"],
          ["[[abap-thinking-flow|Report Program]]", "Internal Table 구조 · Internal Table 만들기 · 사고 흐름 · 데이터 삽입 · 검색조건 · 데이터 계산"],
          ["[[screen-program-structure|Screen Program]]", "Screen Program 구조 (Report 비유 · 전체 구조 · PBO/PAI 흐름 · Include 4종) · Screen Program 만들기 (10단계)"],
          ["[[screen-elements|Screen Element 비교]]", "Selection Screen과 Dynpro에서 Element를 만들고 동작을 연결하는 방법"],
          ["[[sap-gui-programs|SAP GUI 프로그램 정리표]]", "SE80 · Package ZBC400_F## · ZBC410_F## · ZBC405_F## 실습 Program 정리"],
          ["[[basic-session-review|11/26 Basic Session]]", "ABAP 시험 대비 Basic Session 핵심 강조점 · 실전 코드 리뷰 · 모범 개선안"],
          ["[[sap-tcode-reference|T-Code 모음]]", "개발 도구 · ABAP Dictionary · [[sap-tcode-reference|SHDB]] 화면 녹화 · 시스템 조회 · 전송 관리"],
          ["[[sap-gui-shortcuts|단축키 모음]]", "명령 필드 · 화면 이동 · ABAP 편집기"],
          ["[[abap-useful-syntax|유용한 함수 · 문법 모음]]", "문자열 · 계산 · 조건식 · 반복문"]
        ] }
      ] }
    ]
  },

  "welcome-ui5": {
    id: "welcome-ui5",
    track: "ui5",
    isHome: true,
    stepNum: "",
    title: "UI5 / Fiori",
    subtitle: "",
    categoryId: "",
    aliases: [],
    tcodes: [],
    summary: "",
    specs: {},
    sections: []
  }
};


/** 교재 Unit 기본 리다이렉트 맵(기존 주제별·제외 단원 링크 호환). */
window.WIKI_DOC_REDIRECTS = {
  "unit-08": "bc410-01",
  "unit-09": "abap-thinking-flow",
  "unit-10": "abap-textbook",
  "unit-11": "abap-textbook",
  "unit-12": "abap-textbook",
  "erp-setup": "unit-01",
  "sap-architecture": "unit-01",
  "abap-program-types": "unit-01",
  "abap-development": "unit-02",
  "abap-basics": "unit-03",
  "abap-types": "unit-03",
  "abap-loops": "unit-03",
  "abap-debug-messages": "unit-03",
  "abap-modularization": "unit-04",
  "abap-bapi": "unit-04",
  "abap-objects": "unit-04",
  "abap-data-report": "unit-07",
  "abap-open-sql": "unit-06",
  "abap-dictionary": "bc430-01",
  "bc400-textbook": "abap-textbook",
  "bc430-textbook": "abap-textbook",
  "bc410-textbook": "abap-textbook",
  "bc405-textbook": "abap-textbook",
  "bc414-textbook": "abap-textbook",
  "bc401-textbook": "abap-textbook",
  "learning-roadmap": "abap-textbook",
  "erp-fi": "abap-textbook",
  "erp-co": "abap-textbook",
  "erp-mm": "abap-textbook",
  "erp-sd": "abap-textbook",
  "erp-pp": "abap-textbook",
  "erp-resources": "abap-textbook"
};

window.WIKI_DOC_REDIRECT_TABS = {
  "unit-10": "bc400",
  "unit-11": "bc400",
  "unit-12": "bc400",
  "bc400-textbook": "bc400",
  "bc430-textbook": "bc430",
  "bc410-textbook": "bc410",
  "bc405-textbook": "bc405",
  "bc414-textbook": "bc414",
  "bc401-textbook": "bc401"
};

// Old bookmarks to empty BC405 Units now open the retained course index.
for (const id of ['bc405-06', 'bc405-09', 'bc405-10']) {
  window.WIKI_DOC_REDIRECTS[id] = 'abap-textbook';
  window.WIKI_DOC_REDIRECT_TABS[id] = 'bc405';
}


/** 수업에서 자주 쓰는 SAP GUI T-Code. */
(function () {
  const groups = [
    ["시스템 상태와 오류 확인", [
      ["SM50", "Work Process Overview", "현재 애플리케이션 서버의 Work Process 상태와 실행 작업 확인"],
      ["SM04", "User Overview", "현재 애플리케이션 서버의 로그인 사용자와 세션 확인"],
      ["ST22", "ABAP Dump Analysis", "런타임 오류의 덤프·발생 위치·원인 확인"]
    ]],
    ["데이터와 개발 객체 탐색", [
      ["SE16", "Data Browser", "테이블 이름과 조회 조건을 입력하여 저장된 데이터 조회"],
      ["SE84", "Repository Information System", "Program 등 저장소의 개발 객체를 조건별로 검색"],
      ["SE80", "Object Navigator", "Package·Program·Function Group·Class 등 개발 객체를 통합 탐색 · [[sap-gui-programs|ZBC405_F##]] 실습 Program 목록"],
      ["SE11", "ABAP Dictionary", "Table·Structure·Data Element·Domain·View·Search Help 등 ABAP Dictionary 객체 정의와 유지보수"],
      ["SE14", "Database Utility", "테이블 구조 변경·축소 시 Activate and adjust database 수행 및 Table Conversion(QCM) 수습"],
      ["SM30", "Maintain Table Views", "Maintenance View 및 Table Maintenance Generator로 생성한 Customer Table 데이터 유지보수"],
      ["SNRO", "Number Range Object Maintenance", "[[bc414-06|Number Range Object]] 생성 · Number Length Domain(CHAR · NUMC)과 번호 구간 관리"]
    ]],
    ["Program과 화면 개발", [
      ["SE38", "ABAP Editor", "ABAP Program 생성·소스 편집·검사·활성화·실행"],
      ["SHDB", "Transaction Recorder", "[[bc405-08|SHDB로 화면 입력 녹화하기]] · New Recording에서 T-Code를 입력하고 화면 번호, 필드명, 입력값과 OK_CODE를 확인합니다. Recording을 지워도 이미 저장한 데이터는 그대로 남습니다."],
      ["SE37", "Function Builder", "Function Module 생성·유지보수·테스트 · [[bc410-03|ICON_CREATE]] · [[bc410-04|POPUP_TO_CONFIRM]] · [[bc405-02|F4IF_INT_TABLE_VALUE_REQUEST]] · [[bc410-04|공항 F4 Help]] · [[bc405-02|F4IF_FIELD_VALUE_REQUEST]] · [[bc405-04|LVC_FIELDCATALOG_MERGE]]"],
      ["BAPI", "BAPI Explorer", "BOR(Business Object Repository) 기준 표준 BAPI 목록·인터페이스·문서 탐색"],
      ["SE24", "Class Builder", "Global Class와 Interface 관리 · [[bc405-03|CL_GUI_CUSTOM_CONTAINER]]와 [[bc405-03|CL_GUI_ALV_GRID]]의 CONSTRUCTOR 및 Method Parameter 확인 · [[bc405-04|IT_TOOLBAR_EXCLUDING]]에 넣을 MC_FC_* 상수 찾기 · Events에서 [[bc405-04|HOTSPOT_CLICK]] · [[bc405-05|DOUBLE_CLICK]] · [[bc405-05|BUTTON_CLICK]] · [[bc405-05|ALV Toolbar에 Button 추가하기]] · [[bc405-05|CONTEXT_MENU_REQUEST]]의 Parameter 확인"],
      ["SE91", "Message Maintenance", "Message Class 생성·메시지 번호(000~999)·문구 관리"],
      ["SE41", "Menu Painter", "메뉴·툴바·기능 키를 구성하는 GUI Status(Function Type E 등)와 GUI Title 관리 · ALV Grid에서 마우스 오른쪽 버튼으로 열 [[bc405-05|Context Menu]] 만들기 ([[screen-elements|Application Toolbar]] · [[bc410-01|BC410 Unit 1]] · [[bc410-02|BC410 Unit 2]] · [[bc410-04|BC410 Unit 4]])"],
      ["SE51", "Screen Painter", "Dynpro Screen의 Attributes · Layout(F6) · [[bc405-03|Custom Control]] · Element List(OK_CODE) · Flow Logic · Subscreen · Tabstrip 편집 ([[screen-elements|Screen Element 비교]] · [[bc410-01|BC410 Unit 1]] · [[bc410-05|BC410 Unit 5]] · [[bc410-06|BC410 Unit 6]] · [[screen-program-structure|Screen Program 구조]])"]
    ]],
    ["Change Request와 실행 코드 관리", [
      ["SE09", "Transport Organizer", "Change Request와 Task 생성·조회·관리·Release"],
      ["STMS", "Transport Management System", "DEV → QAS → PRD 시스템 간 Release된 Change Request 전송(Import) 관리"],
      ["SE93", "Transaction Maintenance", "Report · Dialog · OO · Parameter Transaction Code(T-Code) 생성·변경 (Start object: 1번 = Screen/Dialog · 2번 = Report · [[bc410-01|BC410 Unit 1]])"]
    ]]
  ];
  const entries = groups.flatMap(([, rows]) => rows);
  window.WIKI_DOCS["sap-tcode-reference"] = {
    id: "sap-tcode-reference", track: "abap", stepNum: "",
    title: "자주 쓰는 T-Code 모음", subtitle: "개발 도구·데이터 조회·시스템 점검 빠른 찾기",
    categoryId: "abap-tcode", aliases: ["트랜잭션 코드", ...entries.map(([code]) => code).filter(code => code !== "BAPI")],
    tcodes: entries.map(([code]) => code), specs: {},
    summary: "SAP GUI 명령 필드에 T-Code를 입력하면 해당 도구로 이동합니다. 현재 창에서 이동할 때는 /nSE38, 새 창에서 열 때는 /oSE38처럼 사용합니다.",
    sections: [
      ...groups.map(([title, rows]) => ({ title, blocks: [{ type: "table", headers: ["T-Code", "도구 이름", "주요 용도"], rows }] })),
      { title: "헷갈리기 쉬운 구분", blocks: [{ type: "text", paragraphs: [
        "SE16의 Initial Screen은 데이터 브라우저의 첫 화면을 뜻합니다. SAP Easy Access로 돌아가는 명령은 /n이며, SE16 자체는 테이블 데이터 조회 도구입니다.",
        "SE11은 데이터 구조를 정의하고, SE14는 구조 변경(축소 등)을 실제 DB에 반영·수습하며, SE16은 저장된 데이터를 조회합니다. Customer Table의 유지보수 화면 관리는 SM30에서 수행합니다. SE84는 객체 검색, SE80은 객체를 탐색하며 개발하는 통합 작업 공간에 가깝습니다.",
        "SM50·SM04는 현재 애플리케이션 서버 기준입니다. 화면에 보이는 목록을 시스템 전체의 프로세스·사용자 목록으로 혼동하지 마세요.",
        "[[sap-gui-shortcuts|SAP GUI · ABAP 단축키]]에서 명령 필드 사용법도 함께 확인할 수 있습니다."
      ] }] }
    ]
  };
})();

/** Reference documents aliases and cross-references. */
(function () {
  const connections = {
    "abap-useful-syntax": [[], ["unit-03", "unit-05", "unit-06", "unit-07", "abap-sql-guide", "abap-thinking-flow", "sap-gui-shortcuts"]],
    "sap-gui-shortcuts": [["명령 필드", "Pretty Printer", "Activate", "Ctrl + Shift + F9"], ["sap-tcode-reference", "unit-01", "unit-02", "bc430-03", "bc410-01", "bc410-02", "abap-useful-syntax"]],
    "sap-tcode-reference": [["T-Code", "ABAP Editor", "Function Builder", "Class Builder", "Message Maintenance", "Transaction Maintenance", "Transaction Recorder", "Transport Organizer", "Data Browser", "Transport Management System", "BAPI Explorer"], ["unit-02", "unit-03", "unit-04", "unit-06", "bc430-01", "bc430-08", "bc410-01", "bc410-02", "bc410-03", "bc410-04", "bc410-05", "bc410-06", "bc405-08", "sap-gui-shortcuts"]]
  };
  for (const [id, [aliases, related]] of Object.entries(connections)) {
    const doc = window.WIKI_DOCS[id];
    if (!doc) continue;
    doc.aliases = [...new Set([...(doc.aliases || []), ...aliases])];
    doc.sections.push({ title: "관련 문서", blocks: [{ type: "text", paragraphs: [
      related.map(target => `[[${target}|${window.WIKI_DOCS[target]?.title || target}]]`).join(" · ")
    ] }] });
  }
})();
