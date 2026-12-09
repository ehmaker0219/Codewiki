/* Program Review: 2026-11-30 exam and instructor answer (Level 6).
 * Keep the original document ID stable for existing links and learning records. */
(() => {
  const docs = window.WIKI_DOCS;
  const text = (...paragraphs) => ({ type: 'text', paragraphs });
  const table = (headers, rows) => ({ type: 'table', headers, rows });
  const code = (label, source) => ({ type: 'code', label, code: source });
  const section = (title, ...blocks) => ({ title, blocks });
  const tip = (title, body) => ({ type: 'callout', style: 'tip', title, body });
  const reviewCode = (label, source, example) => ({
    type: 'code', label, code: source,
    example: { verification: 'SAP 실행 미확인', ...example }
  });
  const relatedIds = ['basic-session-review', 'abap-thinking-flow', 'abap-sql-guide',
    'unit-03', 'unit-04', 'unit-05', 'unit-06', 'unit-07',
    'bc430-02', 'bc430-03', 'bc430-04', 'bc430-05', 'bc430-08', 'bc430-09',
    'sap-gui-programs', 'sap-tcode-reference', 'sap-gui-shortcuts', 'abap-textbook'];

  docs['exam-2026-12-01'] = {
    id: 'exam-2026-12-01', track: 'abap', studentOnly: true, programReview: true,
    stepNum: '', categoryId: 'Program Review', hideSectionNumbers: true,
    title: '11/30 Exam 1-1',
    subtitle: '사원 조회 Report · View·Structure 준비 → 검색조건 → 조회·가공 → SALV',
    summary: '강사님 답안의 이름을 그대로 따라가며, 어떤 값은 미리 준비하고 어떤 값은 LOOP 안에서 채우는지 정리합니다. 검색조건을 WHERE에 연결하고 GT_DATA에서 GT_OUTPUT을 만드는 과정이 핵심입니다.',
    aliases: ['11/30 Exam 1-1', '11월 30일 시험', '2026-11-30 시험', '사원 조회 시험',
      'YEXAM_01_ABAP_F##', 'ZEXAM_01_ABAP_##', 'YVSAWON_F00', 'YSSAWON_F00',
      'GT_GENTEXT', 'Z_CALC_AGE_F00', 'FIMA_DAYS_AND_MONTHS_AND_YEARS'],
    tcodes: ['SE11', 'SE37', 'SE38', 'SE91', 'SM30'],
    specs: {
      '시험 일자': '2026-11-30',
      '이번 리뷰': 'Level 6 · Report 1 (문제 PDF p.11–13)',
      '답안 기준': '강사님 제공 YEXAM_01_ABAP_F## · 원래 변수명 유지',
      '먼저 볼 것': 'View·Structure 준비 시점 / 검색조건 / 공통 목록 / 출력 행'
    },
    sections: [
      section('문제를 받으면 출력 한 줄부터 본다',
        tip('한 사람의 정보를 한 줄로 완성하기', '원래 있는 정보는 GT_DATA에서 가져오고, 없는 GESTX·AGE·WYEAR는 찾아서 채워요. 완성된 GS_OUTPUT을 GT_OUTPUT에 APPEND하고, 모든 행을 만든 뒤 SALV로 보여 줍니다.'),
        table(['출력에 필요한 값', '어디에 있나요?', '답안에서 하는 일'], [
          ['사번·성명·부서·입사일·생년월일·연락처·주소', '`YVSAWON_F00`에서 조회한 `GT_DATA`', '[[unit-05|`MOVE-CORRESPONDING`]]으로 같은 이름의 필드를 `GS_OUTPUT`에 복사'],
          ['성별 설명 `GESTX`', 'Domain의 Fixed Values/Text → `GT_GENTEXT`', '`GESCH`와 같은 코드의 행을 [[unit-05|`READ TABLE`]]하고 `DDTEXT`를 대입'],
          ['나이 `AGE`', '생년월일 `GBDAT`로 계산해야 함', '`Z_CALC_AGE_F00`에 보내고 `EV_LAGE`로 결과 받기'],
          ['근속년수 `WYEAR`', '입사일 `BEGDA`와 오늘 `SY-DATUM`으로 계산', '`FIMA_DAYS_AND_MONTHS_AND_YEARS`의 `E_YEARS`를 받아 표시'],
          ['결과 목록', '완성된 `GT_OUTPUT`', '[[abap-thinking-flow|`CL_SALV_TABLE`]] → `FACTORY` → `DISPLAY`']
        ]),
        text('시험은 **만 나이**를 요구합니다. 다만 첨부된 답안에는 `Z_CALC_AGE_F00`의 내부 구현이 없으므로, 생일 전후에 만 나이가 맞게 계산되는지는 해당 Function Module에서 따로 확인해야 해요.',
          '**2026년 11월 30일 시험**의 문제 PDF에는 Level 1–7이 있고, 이번에 받은 답안은 **Level 6**입니다. Level 7의 고객별 마일리지·분기별 합계 답안과 섞지 않습니다.')),

      section('DB 준비와 Report의 역할을 나눈다',
        table(['문제의 단계', '먼저 준비할 것', 'Report와 이어지는 지점'], [
          ['Level 1 · p.3–5', '[[bc430-02|Domain · Data Element]]와 사원·부서·연락처·주소 [[bc430-03|Database Table]]', '`PERNR`·`ORGEH`·`BEGDA`·`GBDAT`·`GESCH` 등 필드의 의미와 Type부터 확인'],
          ['Level 2 · p.6', '[[bc430-05|Foreign Key]] · Value Table · [[bc430-04|Table Buffer]] · Secondary Index', '참조 관계와 검색 성능은 DDIC 설정. Value Table만 지정했다고 Foreign Key 검사가 생기는 것은 아님'],
          ['Level 3–4 · p.7–9', '실습 데이터와 부서·사번 [[bc430-09|Search Help]]', '코드뿐 아니라 이름도 보면서 조건을 고를 수 있게 준비'],
          ['Level 5 · p.10', '부서 [[bc430-08|Maintenance View]]', '부서 데이터를 유지보수하는 화면과 조회용 Report를 구분'],
          ['Level 6 · p.11–13', '검색조건 → 조회 → 추가 값 계산 → SALV', '이 페이지에서 강사님 답안으로 따라갈 부분']
        ]),
        text('답안은 조회용 `YVSAWON_F00`와 출력용 `YSSAWON_F00`가 이미 있다는 전제로 시작해요. 직접 JOIN을 반복하는 대신 준비된 View를 SELECT합니다. **첨부 코드만으로는 이 View의 JOIN 조건이나 실제 행 수를 알 수 없으니** [[sap-tcode-reference|SE11]]에서 확인하세요. Level 5의 부서 Maintenance View를 이 조회용 View와 같은 것으로 보면 안 됩니다.')),

      section('View와 Structure는 언제 만들까?',
        tip('Report에서 TYPE으로 쓰기 전에 SE11에서 준비해요', '필요한 출력 칸과 원본 Table을 먼저 정한 뒤, 없는 View·Structure를 만들고 Activate합니다. 이미 있는 객체라면 필드와 Active 상태를 확인해서 재사용하세요. 이것은 개발할 때 하는 준비이며, INITIALIZATION이나 LOOP 안에서 View·Structure를 만드는 것이 아닙니다.'),
        { type: 'flow', steps: [
          { badge: '1', title: '출력 칸 정하기', desc: '화면에 필요한 필드를 적고, DB에 있는 값과 계산할 값을 나눠요.' },
          { badge: '2', title: '조회용 View 준비', desc: '`YVSAWON_F00`에 원본 Table의 필드를 모으고 연결 조건을 확인해요.' },
          { badge: '3', title: '출력용 Structure 준비', desc: '`YSSAWON_F00`에 출력 한 줄의 필드와 Type을 정해요.' },
          { badge: '4', title: 'Report 코드 작성', desc: '`GT_DATA`·`GT_OUTPUT` 선언 → `SELECT` → `LOOP` → SALV 순서로 값을 채워요.' }
        ] },
        table(['무엇을 준비하나요?', '어느 타이밍인가요?', '이 답안에서 처음 쓰는 곳'], [
          ['조회용 View `YVSAWON_F00`', '원본 DB Table이 준비되고, 어느 필드를 어떻게 연결할지 정한 뒤. `GT_DATA` 선언과 SELECT를 사용할 Report를 Activate하기 전', '`GT_DATA TYPE TABLE OF YVSAWON_F00` → `SELECT ... FROM YVSAWON_F00`'],
          ['출력용 Structure `YSSAWON_F00`', '최종 출력 필드와 각 Type을 정한 뒤. `GT_OUTPUT`을 사용할 Report를 Activate하기 전', '`GT_OUTPUT TYPE TABLE OF YSSAWON_F00` → `GS_OUTPUT`에 값을 채워 APPEND'],
          ['실제 값을 담을 `GT_DATA`·`GT_OUTPUT`', '위 객체들을 참조해 Report 선언부에서 DATA로 선언', '실행할 때 SELECT가 GT_DATA를 채우고, LOOP에서 GT_OUTPUT을 완성']
        ]),
        text('위 순서는 따라 하기 편한 추천 순서입니다. **View를 먼저 만들어야만 Structure를 만들 수 있는 것은 아니에요.** 각각 참조할 Table·Data Element 등이 준비되어 있으면 먼저 만들 수 있고, 둘을 TYPE으로 참조하는 Report를 Activate할 때는 두 객체가 준비되어 있어야 합니다.'),
        { type: 'practice', title: '조회용 YVSAWON_F00 준비 시점과 순서', steps: [
          { step: '1', action: '출력 필드가 어느 DB Table에 있는지 찾기', detail: '사번·성명·부서·연락처·주소 등 원본 필드의 출처를 정합니다. 성별 설명 GESTX·나이 AGE·표시용 WYEAR는 이 답안에서 조회 후 채울 값으로 구분하세요.' },
          { step: '2', action: 'SE11에서 View 확인 또는 생성', detail: '기존 YVSAWON_F00가 있으면 Display로 정의부터 확인합니다. 새로 만들 경우 시험 Naming Rule에 맞는 이름으로 View → Create → Database View를 선택합니다.' },
          { step: '3', action: 'Table/Join Conditions와 View Fields 확인', detail: '실제 DB Table과 연결 키, 필요한 필드를 설정합니다. 제공된 Report에는 View 정의가 없으므로 이름만 보고 JOIN 조건을 확정하지 않습니다. Classic Database View의 INNER JOIN으로 누락되는 행이나 여러 건 연결로 늘어나는 행이 없는지도 확인하세요.' },
          { step: '4', action: 'Save → Activate → 조회 결과 확인', detail: '활성화한 View의 필드와 결과를 확인한 다음 Report에서 TYPE과 FROM의 대상으로 사용합니다. 실행할 때 입력하는 조건은 이 답안처럼 SELECT의 WHERE에서 적용합니다.' }
        ] },
        text('View는 원본 Table을 **어떻게 조회할지 정의**하는 객체입니다. 만들어 두었다고 GT_DATA에 값이 채워지는 것은 아니에요. 실제 값은 SELECT를 실행할 때 가져옵니다. View가 모든 Report에 필수인 것도 아니며, 조회 조건에 따라 Report에서 직접 JOIN을 작성할 수도 있습니다. 자세한 생성 화면은 [[bc430-08|SE11에서 View 만드는 법]]을 보세요.'),
        { type: 'practice', title: '출력용 YSSAWON_F00 준비 시점과 순서', steps: [
          { step: '1', action: '최종 결과 한 줄의 필드 정하기', detail: '원본에서 보여 줄 필드와 추가로 채울 GESTX·AGE·WYEAR를 함께 적습니다. 아직 계산 코드를 다 쓰지 않았어도 결과 필드의 이름과 Type은 먼저 정할 수 있어요.' },
          { step: '2', action: 'SE11 → Data Type → Create → Structure', detail: '기존 YSSAWON_F00가 있으면 Components와 Active 상태를 확인해서 사용합니다. 새 객체를 만들 때는 시험 Naming Rule을 따르고, 필요한 Data Element가 없으면 먼저 준비합니다.' },
          { step: '3', action: 'Components에 필드명과 Type 지정', detail: 'MOVE-CORRESPONDING으로 복사할 필드는 원본과 이름을 맞추고 Type도 확인합니다. 추가 필드의 Type은 Function Module의 반환값과 맞추며, 이 답안의 WYEAR에는 숫자와 “년”을 함께 담을 수 있어야 합니다.' },
          { step: '4', action: 'Save → Activate → GT_OUTPUT 선언', detail: 'Structure를 활성화한 뒤 Report에서 TYPE TABLE OF YSSAWON_F00로 GT_OUTPUT을 선언하고, LIKE LINE OF GT_OUTPUT으로 GS_OUTPUT을 선언합니다.' }
        ] },
        tip('Structure는 계산 결과가 들어갈 칸을 정할 뿐이에요', 'YSSAWON_F00는 출력 한 줄의 Type입니다. Structure를 생성해도 DB Table이나 사원 데이터가 만들어지지 않으며, AGE·GESTX·WYEAR의 값도 자동 계산되지 않습니다. 실제 값은 Report의 GS_OUTPUT에 대입하고 GT_OUTPUT에 APPEND해야 해요.'),
        text('Structure 생성 화면은 [[bc430-02|SE11에서 Structure 조회 · 생성 방법]], 선언 관계는 [[unit-05|Internal Table 타입과 변수 선언]]에서 확인하세요. 아래 선언은 두 DDIC 객체가 준비된 다음에 작성하는 부분입니다.'),
        code('11/30 · 원본과 출력용 Internal Table 선언', `DATA: GT_DATA TYPE TABLE OF YVSAWON_F00,
      GS_DATA LIKE LINE OF GT_DATA.

DATA: GT_OUTPUT TYPE TABLE OF YSSAWON_F00,
      GS_OUTPUT LIKE LINE OF GT_OUTPUT.

DATA: GT_GENTEXT TYPE TABLE OF DD07V,
      GS_GENTEXT LIKE LINE OF GT_GENTEXT.

DATA: RT_GESCH TYPE RANGE OF YT1001_F00-GESCH,
      RS_GESCH LIKE LINE OF RT_GESCH.`),
        tip('GT_DATA는 원본, GT_OUTPUT은 보여 줄 결과', '원본의 모든 칸을 화면에 그대로 보여 주는 것이 아니에요. 출력용 Structure에 필요한 필드와 추가 계산 필드를 준비하고, 원본 한 행을 읽을 때마다 출력 한 행을 완성합니다.')),

      section('언제 실행할지 먼저 나눈다',
        table(['시점', '강사님 답안의 작업', '왜 여기에 두나요?'], [
          ['[[unit-07|`INITIALIZATION`]]', '`GET_DOMAIN_VALUES` → `GT_GENTEXT`', '입력 조건과 상관없는 성별 코드·설명 목록을 미리 준비. 사람마다 다시 호출할 필요 없음'],
          ['[[unit-07|`AT SELECTION-SCREEN`]]', '성명·부서명 길이 검사, `MESSAGE E007/E008`', '입력이 잘못됐으면 조회 전에 Selection Screen에서 바로 수정'],
          ['[[unit-07|`START-OF-SELECTION`]] · LOOP 전', '[[unit-06|`LIKE`]] 문자열·성별 Range·출생일 범위 만들기 → SELECT', '사용자가 입력한 조건이 확정된 뒤 조회할 값으로 바꾸기'],
          ['[[unit-05|`LOOP AT GT_DATA`]] 안', '복사 → 성별 설명 찾기 → 나이·근속년수 계산 → APPEND', '지금 사람의 코드·날짜가 있어야 채울 수 있는 값'],
          ['`ENDLOOP` 뒤', '`CL_SALV_TABLE=>FACTORY` → `DISPLAY`', '완성된 전체 목록을 한 번에 표시']
        ]),
        code('11/30 · 공통 Domain 목록 미리 받기', `INITIALIZATION.
  CALL FUNCTION 'GET_DOMAIN_VALUES'
    EXPORTING
      DOMNAME = 'YDGESCH_F00'
    TABLES
      VALUES_TAB = GT_GENTEXT
    EXCEPTIONS
      NO_VALUES_FOUND = 1
      OTHERS = 2.
  IF SY-SUBRC <> 0.
*   강사님 답안의 오류 처리 자리는 비어 있습니다.
  ENDIF.`),
        tip('라벨링 전체가 LOOP 밖인 것은 아니에요', '**목록 받기**는 밖, **지금 사람의 코드에 맞는 설명 찾기**는 안입니다. INITIALIZATION은 기본값만 넣는 곳이 아니며, 이 답안처럼 입력과 무관한 공통 준비도 할 수 있어요. 입력한 조건에 따라 달라지는 SELECT를 이곳으로 옮기지는 않습니다.'),
        text('다른 예제와 비교하려면 [[abap-thinking-flow|언제, 어디서 처리할까?]]를 보세요. “한 번만 필요하다”와 “Selection Screen 전에 해야 한다”는 별개의 판단입니다.')),

      section('입력 항목을 WHERE가 읽을 형태로 바꾼다',
        table(['입력', '미리 만드는 값', 'SELECT의 조건'], [
          ['`SO_PERNR` · `SO_ORGEH`', 'SELECT-OPTIONS의 조건을 그대로 사용', '`PERNR IN SO_PERNR` · `ORGEH IN SO_ORGEH`'],
          ['`PA_ENAME` · `PA_ORGTX`', '`GV_NAME` · `GV_ORGTX`에 `%입력값%`', '`ENAME LIKE GV_NAME` · `ORGTX LIKE GV_ORGTX`'],
          ['`PA_ALL` · `PA_MAN` · `PA_WON`', '`RT_GESCH`에 성별 조건', '`GESCH IN RT_GESCH`'],
          ['`SO_YEAR`', '연도 → `GV_BEGDA` 1월 1일 · `GV_ENDDA` 12월 31일', '`GBDAT BETWEEN GV_BEGDA AND GV_ENDDA`']
        ]),
        code('11/30 · Selection Screen과 입력 검사', `SELECT-OPTIONS: SO_PERNR FOR GS_DATA-PERNR,
                SO_ORGEH FOR GS_DATA-ORGEH,
                SO_YEAR FOR GS_DATA-BEGDA(4) NO-EXTENSION.

PARAMETERS: PA_ENAME TYPE YVSAWON_F00-ENAME,
            PA_ORGTX TYPE YVSAWON_F00-ORGTX.
SELECTION-SCREEN SKIP 1.
PARAMETERS: PA_ALL RADIOBUTTON GROUP RB1 DEFAULT 'X',
            PA_MAN RADIOBUTTON GROUP RB1,
            PA_WON RADIOBUTTON GROUP RB1.

AT SELECTION-SCREEN.
  IF PA_ENAME IS NOT INITIAL AND STRLEN( PA_ENAME ) < 3.
    MESSAGE E007(ZMESSAGE_F00).
  ENDIF.
  IF PA_ORGTX IS NOT INITIAL AND STRLEN( PA_ORGTX ) < 3.
    MESSAGE E008(ZMESSAGE_F00).
  ENDIF.`),
        text('답안은 **입력했을 때만** 3자리 미만을 막습니다. 비어 있으면 통과하므로 “항상 3자 이상 필수 입력”과는 달라요. [[sap-tcode-reference|SE91]]의 `ZMESSAGE_F00`에 007·008 Message가 있어야 합니다.',
          '`GV_NAME = \'%\' && PA_ENAME && \'%\'.`로 앞뒤에 `%`를 붙이면 중간에 입력한 내용이 있는 값을 찾습니다. 비어 있으면 `%%`가 됩니다. 입력에 `%`나 `_`가 들어가면 [[unit-06|`LIKE`]]의 wildcard로 해석되므로, 모든 입력을 문자 그대로 찾는 기능은 아닙니다.'),
        code('11/30 · Radio Button을 Range Table로 만들기', `CASE 'X'.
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
ENDCASE.`),
        text('선택한 Radio Button의 값이 `X`라서 `CASE \'X\'.`의 해당 WHEN으로 들어갑니다. 남성은 `I / EQ / 1`, 여성은 `I / EQ / 2`를 한 행 추가해요. `PA_ALL`일 때는 **비어 있는 RT_GESCH를 그대로 두므로 성별 제한이 없습니다.** 빈 Range는 “빈 성별만 찾기”가 아니에요.',
          '이렇게 조건을 먼저 만들어 두면 성별마다 SELECT를 따로 작성하지 않아도 됩니다. 같은 실행에서 이 준비 코드를 다시 호출하도록 바꾼다면, 먼저 `RT_GESCH`를 비워 이전 조건이 남지 않게 하세요. [[abap-thinking-flow|검색조건 · Decision Tree]]에서 입력 형태별 분기를 비교할 수 있습니다.')),

      section('출생년도는 날짜 구간으로 만든다',
        table(['SO_YEAR 상태', 'GV_BEGDA', 'GV_ENDDA'], [
          ['첫 행 없음 · `SY-SUBRC <> 0`', '`19000101`', '`99991231`'],
          ['LOW만 있음 · 예: 1990', '`19900101`', '`19901231`'],
          ['HIGH만 있음 · 예: 2000', '`19000101`', '`20001231`'],
          ['LOW와 HIGH 있음 · 예: 1990 ~ 2000', '`19900101`', '`20001231`']
        ]),
        code('11/30 · 출생년도 첫 행을 날짜로 바꾸기', `READ TABLE SO_YEAR INDEX 1.
IF SY-SUBRC <> 0.
  GV_BEGDA = '19000101'.
  GV_ENDDA = '99991231'.
ELSEIF SO_YEAR-LOW IS NOT INITIAL AND SO_YEAR-HIGH IS INITIAL.
  GV_BEGDA = SO_YEAR-LOW && '0101'.
  GV_ENDDA = SO_YEAR-LOW && '1231'.
ELSEIF SO_YEAR-LOW IS INITIAL AND SO_YEAR-HIGH IS NOT INITIAL.
  GV_BEGDA = '19000101'.
  GV_ENDDA = SO_YEAR-HIGH && '1231'.
ELSEIF SO_YEAR-LOW IS NOT INITIAL AND SO_YEAR-HIGH IS NOT INITIAL.
  GV_BEGDA = SO_YEAR-LOW && '0101'.
  GV_ENDDA = SO_YEAR-HIGH && '1231'.
ENDIF.`),
        text('답안의 `SO_YEAR`는 SELECT-OPTIONS가 만든 Header Line을 사용하므로 `INTO` 없이 첫 행을 읽고 `SO_YEAR-LOW/HIGH`를 확인합니다. `SY-SUBRC`는 **첫 행을 찾았는지** 나타내며 연도가 유효한지 검사하는 값은 아니에요.',
          '선언은 `GS_DATA-BEGDA(4)`를 참조하지만, WHERE에서 비교하는 필드는 생년월일 **GBDAT**입니다. BEGDA는 입사일이에요. `GV_BEGDA/GV_ENDDA`는 이 코드에서 출생일 검색 범위를 담는 변수입니다.'),
        tip('이 코드를 모든 SELECT-OPTIONS에 그대로 쓰면 안 돼요', '이 답안은 LOW/HIGH만 날짜로 바꾸고 SIGN·OPTION은 해석하지 않습니다. NO-EXTENSION은 여러 행을 입력하는 버튼을 숨길 뿐, 제외(E)·초과(GT) 같은 조건까지 처리해 주지는 않아요. 포함 연도/구간만 허용하도록 검사하거나, 허용할 각 조건을 날짜 Range로 변환해야 합니다. LOW > HIGH·잘못된 연도도 별도 검사 대상입니다. 1900년 이전 날짜는 이 기본 범위에 포함되지 않습니다.'),
        text('발췌 코드에서는 원문 `\'0101\'..`의 중복 마침표 한 곳만 바로잡았습니다. 필터 방식과 변수명은 강사님 답안을 유지했습니다.')),

      section('준비한 조건으로 한 번 조회한다',
        code('11/30 · Classic SELECT로 원본 조회', `START-OF-SELECTION.
  GV_NAME = '%' && PA_ENAME && '%'.
  GV_ORGTX = '%' && PA_ORGTX && '%'.

* 이 위치에서 앞의 CASE와 출생년도 범위 변환을 먼저 수행합니다.

  SELECT *
    INTO TABLE GT_DATA
    FROM YVSAWON_F00
    WHERE PERNR IN SO_PERNR
      AND ORGEH IN SO_ORGEH
      AND ENAME LIKE GV_NAME
      AND ORGTX LIKE GV_ORGTX
      AND GESCH IN RT_GESCH
      AND GBDAT BETWEEN GV_BEGDA AND GV_ENDDA.`),
        text('이 단계의 결과는 **GT_DATA**입니다. 조건들은 AND로 연결되어 모두 만족하는 행만 가져옵니다. 성별 Text·나이·근속년수를 아직 채운 상태는 아니에요. 조회 결과가 없으면 다음 LOOP도 돌지 않습니다.',
          '여기서는 강사님 답안의 `SELECT *`와 미리 선언한 변수를 사용하는 구문법을 유지합니다. 실제 View 정의와 출력에 필요한 필드를 확인한 뒤 읽을 필드를 줄일 수 있지만, 코드만 보고 JOIN 조건이나 출력 행 수를 추측하지는 마세요. [[abap-sql-guide|구문법 SELECT 절 순서]] · [[unit-06|Retrieving Multiple Database Records]]와 연결해서 보세요.')),

      section('한 사람씩 출력 행을 완성한다',
        table(['순서', '떠올릴 명령', '지금 하는 일'], [
          ['1 · 원래 있는 값', '[[unit-05|`MOVE-CORRESPONDING`]]', '`GS_DATA`와 이름이 같은 필드를 `GS_OUTPUT`으로 복사'],
          ['2 · 코드의 설명', '[[unit-05|`READ TABLE`]] → `SY-SUBRC`', '현재 사람의 `GESCH`로 공통 목록에서 `DDTEXT` 찾기'],
          ['3 · 사람별 계산', '[[unit-04|`CALL FUNCTION`]]', '현재 사람의 `GBDAT`·`BEGDA`를 보내 나이·근속년수 받기'],
          ['4 · 완성된 한 행', '[[unit-05|`APPEND`]]', '`GS_OUTPUT`을 `GT_OUTPUT`의 새 행으로 추가'],
          ['5 · 다음 사람 준비', '[[unit-05|`CLEAR`]]', 'Work Area를 비워 다음 행에 이전 값이 남지 않게 하기']
        ]),
        code('11/30 · LOOP에서 출력 한 행 만들기', `LOOP AT GT_DATA INTO GS_DATA.
  MOVE-CORRESPONDING GS_DATA TO GS_OUTPUT.

  READ TABLE GT_GENTEXT INTO GS_GENTEXT
    WITH KEY DOMVALUE_L = GS_DATA-GESCH.
  IF SY-SUBRC = 0.
    GS_OUTPUT-GESTX = GS_GENTEXT-DDTEXT.
  ENDIF.

  CALL FUNCTION 'Z_CALC_AGE_F00'
    EXPORTING
      IV_BIRTH = GS_DATA-GBDAT
    IMPORTING
      EV_LAGE = GS_OUTPUT-AGE.

  CALL FUNCTION 'FIMA_DAYS_AND_MONTHS_AND_YEARS'
    EXPORTING
      I_DATE_FROM = GS_DATA-BEGDA
      I_DATE_TO = SY-DATUM
    IMPORTING
      E_YEARS = GV_WYEAR.

  GS_OUTPUT-WYEAR = GV_WYEAR && \`년\`.
  APPEND GS_OUTPUT TO GT_OUTPUT.
  CLEAR: GS_DATA, GS_OUTPUT.
ENDLOOP.`),
        tip('여기서는 왜 MODIFY가 아니라 APPEND일까요?', 'GT_DATA를 읽어서 별도의 빈 GT_OUTPUT에 새 행을 쌓기 때문입니다. 이미 GT_OUTPUT에 들어 있는 행을 찾아 바꾸는 작업이라면 MODIFY를 생각해요. ADD는 숫자를 더하는 작업이므로 둘과 역할이 다릅니다.'),
        text('성별 목록은 LOOP 밖에서 가져왔지만 **어떤 설명을 넣을지는 현재 사람마다 달라요.** 그래서 READ TABLE은 LOOP 안에 있습니다. 나이와 근속년수도 현재 사람의 날짜를 써야 하므로 안에서 계산합니다.',
          '`MOVE-CORRESPONDING`은 같은 이름의 필드만 복사합니다. 성별을 못 찾았을 때는 `SY-SUBRC = 0` 안의 대입이 실행되지 않아요. 답안은 매 행 끝에 `GS_OUTPUT`을 CLEAR합니다. 앞으로 분기·CONTINUE를 추가한다면 CLEAR가 건너뛰어지지 않는지도 확인하세요.')),

      section('Pattern에서 호출하고 받는 값의 Type을 확인한다',
        { type: 'practice', title: 'Function Module 호출을 넣는 순서', steps: [
          { step: '1', action: 'ABAP Editor에서 Pattern 클릭', detail: 'CALL FUNCTION을 고르고 GET_DOMAIN_VALUES 등 호출할 이름을 입력합니다. 기억나지 않으면 호출 대상 검색 도움말에서 찾으세요.' },
          { step: '2', action: '생성된 입력·출력 자리에 변수 연결', detail: '보내는 값은 EXPORTING, 받는 값은 IMPORTING을 봅니다. GET_DOMAIN_VALUES의 VALUES_TAB은 TABLES parameter입니다. 선언된 Interface를 함께 확인하세요.' },
          { step: '3', action: 'SE37에서 Type과 Exceptions 확인', detail: 'Parameter의 방향만 보고 Table인지 단일 값인지 판단하지 않습니다. 연결할 변수의 Type을 맞추고, 예외가 발생했을 때의 처리도 작성하세요.' }
        ] },
        table(['호출', '보내는 값', '받는 값과 모양'], [
          ['`GET_DOMAIN_VALUES`', '`DOMNAME` ← `YDGESCH_F00`', '`VALUES_TAB` → `GT_GENTEXT` · 여러 행의 Table'],
          ['`Z_CALC_AGE_F00`', '`IV_BIRTH` ← `GS_DATA-GBDAT`', '`EV_LAGE` → `GS_OUTPUT-AGE` · 한 필드'],
          ['`FIMA_DAYS_AND_MONTHS_AND_YEARS`', '`I_DATE_FROM` ← `BEGDA`, `I_DATE_TO` ← `SY-DATUM`', '`E_YEARS` → `GV_WYEAR` · 한 필드']
        ]),
        text('**EXPORTING/IMPORTING은 방향이고, 값의 모양은 Interface의 Type입니다.** SE37의 Function Module 정의에서 Import parameter인 입력값을 호출하는 쪽에서는 EXPORTING으로 보냅니다. [[unit-04|Calling Function Modules]] · [[sap-tcode-reference|SE37]] · [[unit-04|Pattern]]에서 이어서 확인하세요.')),

      section('완성된 GT_OUTPUT을 SALV에 넘긴다',
        code('11/30 · SALV 연결과 표시', `DATA: GO_SALV TYPE REF TO CL_SALV_TABLE,
      GO_COLUMNS TYPE REF TO CL_SALV_COLUMNS.

* 메인 LOOP가 끝나고 GT_OUTPUT을 모두 만든 뒤 실행합니다.
TRY.
    CALL METHOD CL_SALV_TABLE=>FACTORY
      IMPORTING
        R_SALV_TABLE = GO_SALV
      CHANGING
        T_TABLE = GT_OUTPUT.
    GO_COLUMNS = GO_SALV->GET_COLUMNS( ).
    CALL METHOD GO_COLUMNS->SET_OPTIMIZE
      EXPORTING
        VALUE = ABAP_TRUE.
    CALL METHOD GO_SALV->DISPLAY.
  CATCH CX_SALV_MSG.
*   강사님 답안의 예외 처리 자리는 비어 있습니다.
ENDTRY.`),
        text('`FACTORY`에 **완성된 GT_OUTPUT**을 연결하고 `GO_SALV`를 받습니다. `GET_COLUMNS`로 Column 설정을 가져와 `SET_OPTIMIZE`로 폭을 맞추고, `DISPLAY`로 보여 줘요. SALV가 나이·성별 설명을 대신 계산하는 것은 아닙니다. [[abap-thinking-flow|Report Program 사고 흐름]]에서 전체 흐름을 비교하세요.')),

      section('답안에서 가져갈 습관과 확인할 부분',
        table(['확인할 것', '이번 답안에서 배울 점'], [
          ['입력 없음 / 단일값 / 범위', 'SO_YEAR 첫 행 유무와 LOW/HIGH를 나누어 생각. SIGN·OPTION까지 처리하는지는 별도로 확인'],
          ['전체 / 남성 / 여성', '분기마다 SELECT 복사 대신 조건 Range를 만든다. 전체일 때 이전 Range 행이 남지 않도록 한다'],
          ['빈 문자열 / 2자 / 3자', '답안은 빈 값 허용, 1~2자 거절. Message Class의 번호와 문구까지 확인'],
          ['성별 코드 설명을 못 찾은 행', 'READ 직후 SY-SUBRC 검사. 공통 목록 준비 실패를 먼저 확인'],
          ['생일 전후 · 입사일 경계', '문제의 만 나이 요구를 Custom Function Module이 충족하는지 확인. 근속년수 반환 Type·경계 동작도 SE37에서 확인'],
          ['조회 결과 0건', 'LOOP가 돌지 않는 경우와 사용자에게 보여 줄 안내를 정한다'],
          ['오류·예외', '원문의 GET_DOMAIN_VALUES 오류 분기와 CATCH CX_SALV_MSG는 비어 있음. 다른 Function Module도 Interface의 Exceptions와 실패 시 처리 확인'],
          ['반복 실행·코드 재사용', '조건 Range와 결과 Table을 다시 준비할 때 이전 데이터가 남는지 확인. 실패한 계산 결과를 그대로 사용하지 않기']
        ]),
        text('이 리뷰의 코드는 **강사님 답안을 읽기 위한 발췌**입니다. 주석 처리된 이전 접근은 생략했고, 출생년도 코드의 중복 마침표를 수정했습니다. 따로 나뉜 코드 조각을 그대로 연달아 붙이는 전체 Report가 아닙니다. SAP 실행은 검증하지 않았으며, Y/Z 객체·Message Class·Function Module이 있는 수업 시스템을 전제로 합니다.',
          '기억할 순서: **출력 칸 확인 → 원본/계산 값 나누기 → 검색조건 변환 → SELECT → 사람별 값 채우기 → APPEND → SALV**. 이 흐름을 설명할 수 있으면, 다른 문제에서도 같은 질문부터 시작하면 됩니다.')),

      section('관련 문서', text(relatedIds.map(id => `[[${id}|${id === 'abap-textbook' ? '교재 목차' : docs[id]?.title || id}]]`).join(' · ')))
    ]
  };

  const mileageRelatedIds = ['exam-2026-12-01', 'basic-session-review', 'abap-thinking-flow',
    'abap-sql-guide', 'unit-03', 'unit-04', 'unit-05', 'unit-06', 'unit-07',
    'bc430-02', 'sap-gui-programs', 'sap-tcode-reference', 'sap-gui-shortcuts', 'abap-textbook'];

  docs['exam-2026-11-30-2'] = {
    id: 'exam-2026-11-30-2', track: 'abap', studentOnly: true, programReview: true,
    stepNum: '', categoryId: 'Program Review', hideSectionNumbers: true,
    title: '11/30 Exam 1-2',
    subtitle: '고객별 Mileage Report · 예약 조회 → MI 변환 → 분기별 COLLECT → 등급 → SALV',
    summary: '강사님 2번 답안으로 예약 한 건을 고객 한 줄의 합계에 더하는 과정을 읽습니다. 계산용 GT_DATA의 필드 선정, JOIN, Function Module의 Type 확인, COLLECT와 집계 후 MODIFY를 구분합니다.',
    aliases: ['11/30 Exam 1-2', '11월 30일 고객별 마일리지 시험', '고객별 Mileage 시험',
      'YEXAM_02_ABAP_F##', 'YCUST_MILEAGE_F##', '예약별 분기 마일리지 답안'],
    tcodes: ['SE11', 'SE37', 'SE38', 'SE91'],
    specs: {
      '시험 일자': '2026-11-30',
      '이번 리뷰': '2번 문제 · 고객별 Mileage 집계',
      '답안 기준': '강사님 제공 YEXAM_02_ABAP_F## · 개인 번호만 일반화',
      '핵심 구분': 'GT_DATA 예약 1행 → GT_OUTPUT 고객별 합계 1행',
      '검증 범위': '코드 읽기 · DDIC 정의와 SAP 실행은 미확인'
    },
    sections: [
      section('출력은 고객 한 줄, 계산 재료는 예약 한 줄',
        tip('GT_DATA와 GT_OUTPUT은 한 줄의 의미가 달라요', '계산용 GT_DATA에는 취소되지 않은 예약 한 건마다 고객·날짜·거리·단위가 들어갑니다. 출력용 GT_OUTPUT에는 같은 고객의 Mileage·분기별 Mileage·예약 건수를 합친 결과가 들어가요. 그래서 예약마다 APPEND하는 대신 COLLECT로 같은 고객의 숫자를 더합니다.'),
        table(['어디에 담나요?', '한 줄의 의미', '이 답안에서 필요한 값'], [
          ['계산용 `GT_DATA` / 현재 예약 `GS_DATA`', 'JOIN 결과의 예약 한 건', '`ID` · `NAME` · `FLDATE` · `DISTANCE` · `DISTID`'],
          ['집계에 보낼 `GS_OUTPUT`', '현재 예약이 고객 합계에 더할 값', '고객 정보 + MI 거리 + 해당 분기의 거리 + `BOOK_CNT = 1`'],
          ['출력용 `GT_OUTPUT`', '같은 고객의 예약을 합친 한 줄', '`MILEAGE` · `QUARTER1`–`QUARTER4` · `BOOK_CNT` · `GRADE` · `GRADE_TXT`']
        ]),
        text('[[exam-2026-12-01|11/30 Exam 1-1]]은 사원 한 행을 완성해서 APPEND했습니다. 이번 답안은 **같은 고객이 GT_DATA에 여러 번 나올 수 있으므로**, 예약별 값을 고객별로 모은 뒤 등급을 정합니다. 계산용 Table과 출력용 Table의 행 수가 같다고 생각하면 안 돼요.',
          '[[abap-thinking-flow|계산용 칼럼 고르기]]에서 했던 질문을 적용해 보세요. **출력에 필요한 합계를 만들려면, 예약 한 건에서 어떤 값을 읽어야 할까?**')),

      section('계산용 GT_DATA에 어떤 칼럼을 넣을까?',
        table(['필드', '원본 DB Table', '이 필드가 있어야 하는 이유'], [
          ['`ID`', '`SCUSTOM-ID`', '어느 고객의 합계에 더할지 구분하고 출력용 ID에 복사'],
          ['`NAME`', '`SCUSTOM-NAME`', '고객 이름을 표시. 이름 조건은 SELECT의 WHERE에도 사용'],
          ['`FLDATE`', '`SBOOK-FLDATE`', '예약이 어느 분기인지 구할 입력값. 날짜 조건으로 조회할 때도 사용'],
          ['`DISTANCE`', '`SPFLI-DISTANCE`', '현재 예약의 노선 거리. MI로 변환할 계산 재료'],
          ['`DISTID`', '`SPFLI-DISTID`', 'DISTANCE가 KM인지 MI인지 판단하고 변환 Function Module에 전달']
        ]),
        text('`MILEAGE`와 `QUARTER1`–`QUARTER4`는 **아직 계산하지 않은 결과**이므로 원문 GT_DATA에는 없습니다. `BOOK_CNT`도 예약 한 행마다 1을 더하면 되므로 따로 SELECT하지 않습니다.',
          '`CARRID`·`CONNID`는 JOIN 조건에 필요하지만, 조회 후 LOOP에서 다시 쓰지 않으므로 GT_DATA에 담지 않았습니다. **JOIN에 사용하는 필드라고 반드시 SELECT 결과에도 담아야 하는 것은 아닙니다.** 반대로 이후 코드에서 항공사별 결과도 필요하다면 그때 칼럼을 추가해야 해요.'),
        reviewCode('11/30 Exam 1-2 · 계산용 Work Area와 Internal Table 선언', `DATA: BEGIN OF gs_data,
        id       TYPE scustom-id,
        name     TYPE scustom-name,
        fldate   TYPE sbook-fldate,
        distance TYPE spfli-distance,
        distid   TYPE spfli-distid,
      END OF gs_data,
      gt_data LIKE TABLE OF gs_data.`, {
          kind: 'Report 선언부 일부 코드',
          input: 'SCUSTOM·SBOOK·SPFLI의 위 다섯 필드를 조회할 준비를 합니다.',
          expected: 'GS_DATA는 예약 한 건을 담을 Work Area, GT_DATA는 같은 모양의 행을 여러 건 담을 Internal Table이 됩니다. 아직 데이터가 들어간 것은 아닙니다.',
          placement: 'REPORT 아래 선언부. 원문에 같은 선언이 있으므로 중복해서 넣지 않습니다.',
          requirements: '수업 시스템의 SCUSTOM·SBOOK·SPFLI와 각 필드 Type이 있어야 합니다.'
        }),
        text('강사님 코드는 [[unit-05|`DATA: BEGIN OF`]]로 **GS_DATA라는 데이터 객체를 바로 선언**합니다. `TYPES: BEGIN OF`로 Type 이름을 만드는 코드로 바꾸지 않았어요. 다음 줄의 [[unit-05|`LIKE TABLE OF`]]는 이 GS_DATA를 기준으로 GT_DATA를 선언합니다.')),

      section('출력용 Structure와 COLLECT의 키를 먼저 확인해요',
        text('원문은 `GT_OUTPUT TYPE TABLE OF YCUST_MILEAGE_F##`를 사용합니다. [[sap-tcode-reference|SE11]]에서 이 객체를 먼저 확인하고, Report를 Activate하기 전에 준비해야 합니다. **제공된 코드에는 YCUST_MILEAGE_F22의 DDIC 정의가 없어서 실제 필드 Type을 확정할 수 없습니다.**'),
        table(['확인할 곳', '확인할 내용', '왜 필요한가요?'], [
          ['고객 정보', '`ID`·`NAME`이 원본과 호환되는 Type인지', '`MOVE-CORRESPONDING`으로 같은 이름의 필드를 복사'],
          ['합산할 값', '`MILEAGE`·`QUARTER1`–`QUARTER4`·`BOOK_CNT`가 숫자 Type인지, 길이와 소수 자릿수가 충분한지', '`COLLECT`는 Primary Key가 같은 행의 키가 아닌 숫자 필드를 합산. 문자형 카운터를 쓰면 의도한 합계가 되지 않음'],
          ['같은 고객 판단', '`GT_OUTPUT`의 실제 Primary Key / 생략한 경우 Default Key', '원문처럼 Standard Table에서 키를 생략하면 Standard Key에 문자형·바이트형 컴포넌트가 포함됨. ID만 키라고 단정할 수 없음'],
          ['단위·등급', '`DISTID`는 집계 전 모든 예약에서 MI로 통일, `GRADE`·`GRADE_TXT`는 집계가 끝난 뒤 채우기', '문자 필드가 서로 다르면 같은 고객도 다른 키로 나뉠 수 있음'],
          ['원본에 없는 추가 필드', 'DDIC에 날짜 등 추가 문자 필드가 있는지', '`MOVE-CORRESPONDING`으로 채워지는 값이 키를 나눌 수 있으므로 전체 Structure 확인']
        ]),
        text('[[unit-05|COLLECT]]를 쓸 때는 **같은 고객의 모든 예약이 같은 키를 만들고, Primary Key에 포함되지 않은 나머지 필드는 모두 숫자형인지** 먼저 확인하세요. 단순히 `KEY ID`만 지정하면 문자형 `NAME`·`DISTID` 등이 키가 아닌 필드로 남으므로 COLLECT의 조건에 맞지 않습니다. 이 리뷰의 예시는 올바른 키와 Type이 준비되었다는 전제입니다. 선언을 확인하지 않은 상태에서 결과가 반드시 고객당 한 줄이라고 보장할 수는 없어요.',
          '[[bc430-02|Structure]] 준비 → [[unit-05|Internal Table 타입과 변수 선언]] → [[unit-05|COLLECT]]가 이어집니다. 출력용 Structure를 만드는 작업은 SE11의 개발 작업이고, LOOP 안에서 하는 값 계산과는 시점이 다릅니다.')),

      section('검색조건을 WHERE와 연결해요',
        table(['화면 입력', 'WHERE에 연결하는 방법', '읽을 때 주의할 점'], [
          ['`SO_ID` · 고객 번호', '`a~id IN so_id`', '여러 고객과 범위·제외 조건을 Selection Table 그대로 전달. 비어 있으면 이 조건은 고객을 제한하지 않음'],
          ['`SO_FDT` · 출발일', '`b~fldate IN so_fdt`', '`NO-EXTENSION`은 여러 행을 입력하는 확장 기능을 막는 옵션. 필수 입력이나 반드시 I/BT인 범위를 보장하지 않음'],
          ['`PA_NAME` · 고객 이름', '`gv_name = % + pa_name + %` → `a~name LIKE gv_name`', '이름에 입력 문자열이 들어간 행 조회. 원문은 빈 값 허용, 1~2자 거절'],
          ['취소 여부', '`b~cancelled <> \'X\'`', '화면 입력과 별개로 취소 예약을 항상 제외']
        ]),
        text('[[unit-07|SELECT-OPTIONS]]는 `IN`, 문자열 포함 검색은 [[abap-sql-guide|LIKE]]로 연결합니다. `PA_NAME`은 PARAMETERS 한 값이지만, `%`를 붙여 SQL Pattern을 만든 것입니다. 입력값 자체에 `%`나 `_`를 넣으면 LIKE의 와일드카드로 동작한다는 점도 확인하세요.',
          '원문은 `READ TABLE so_fdt INDEX 1` 후 `so_fdt IS INITIAL`을 검사합니다. **READ가 실패하면 Header Line에 이전 값이 남을 수 있어요.** READ 직후 `SY-SUBRC`를 먼저 확인해야 하고, 실제로 LOW/HIGH와 SIGN/OPTION이 허용된 입력인지도 별도로 정해야 합니다. 아래 보완 예제에서는 날짜 한 개 또는 포함 범위만 허용하는 정책을 명시해 검사합니다.',
          '[[abap-thinking-flow|검색조건]] · [[unit-07|AT SELECTION-SCREEN]] · [[abap-sql-guide|IN]]에서 입력 종류와 WHERE를 비교하세요.')),

      section('기본 날짜는 두 연도, 집계는 분기 번호 기준이에요',
        tip('연도가 다르더라도 같은 분기 칸에 더합니다', '원문 INITIALIZATION은 전년도 1월 1일~오늘을 기본값으로 만듭니다. 예를 들어 오늘이 2026-11-30이면 2025-01-01~2026-11-30입니다. 이후 CASE는 분기 번호 Q만 보므로 2025년 1분기와 2026년 1분기 모두 QUARTER1에 합쳐집니다.'),
        text('이것이 원하는 출력인지 문제의 집계 기준부터 확인하세요. **고객·연도별로 나누려면** 조회한 FLDATE에서 연도를 구하고, 출력용 Structure와 집계 키에도 연도를 포함해야 합니다. 단순히 QUARTER1 칸 이름만 바꾸면 해결되지 않아요. 강사님 원본은 연도별 분리 코드를 추가하지 않고 그대로 보존했습니다.',
          '날짜 기본값은 화면을 처음 준비하는 [[unit-07|INITIALIZATION]]에서 한 번, 현재 예약의 분기는 **GS_DATA-FLDATE가 예약마다 달라지므로 LOOP 안**에서 구합니다. [[abap-thinking-flow|언제, 어디서 처리할까?]]와 같은 구분이에요.')),

      section('JOIN으로 예약 한 건의 재료를 모아요',
        reviewCode('11/30 Exam 1-2 · 고객·예약·노선 JOIN', `gv_name = '%' && pa_name && '%'.

SELECT a~id a~name b~fldate c~distance c~distid
  FROM scustom AS a
  INNER JOIN sbook AS b ON a~id = b~customid
  INNER JOIN spfli AS c ON b~carrid = c~carrid AND b~connid = c~connid
  INTO CORRESPONDING FIELDS OF TABLE gt_data
  WHERE a~id IN so_id
  AND b~fldate IN so_fdt
  AND a~name LIKE gv_name
  AND b~cancelled <> 'X'.`, {
          kind: '강사님 답안 조회부 발췌',
          input: 'SO_ID·SO_FDT·PA_NAME에 입력한 조건과 SCUSTOM·SBOOK·SPFLI의 연결된 예약 데이터.',
          expected: '조건에 맞고 취소되지 않았으며 고객·노선이 연결되는 예약이 GT_DATA에 들어갑니다. 동일한 다섯 필드 값을 가진 예약이 여러 건이면 그 행들도 유지합니다.',
          placement: 'START-OF-SELECTION에서 첫 LOOP 전에 실행합니다. 전체 원문에 같은 SELECT가 있으므로 한 번만 사용합니다.',
          requirements: 'GS_DATA·GT_DATA·GV_NAME·SO_ID·SO_FDT·PA_NAME 선언과 입력 검사가 필요합니다. 수업 SAP의 항공 실습 데이터가 있어야 합니다.'
        }),
        table(['연결', 'JOIN 조건', '왜 이 조건인가요?'], [
          ['고객 → 예약', '`SCUSTOM-ID = SBOOK-CUSTOMID`', '현재 고객이 예약한 건을 연결'],
          ['예약 → 노선', '`SBOOK-CARRID = SPFLI-CARRID`와 `SBOOK-CONNID = SPFLI-CONNID`', '항공사와 연결 번호를 함께 맞춰 그 노선의 거리·단위를 읽음'],
          ['같은 값의 예약', '`DISTINCT`를 쓰지 않음', '고객·날짜·노선 거리가 같더라도 서로 다른 예약이면 예약 건수에 각각 포함'],
          ['예약이 없는 고객', '`INNER JOIN`', '조건에 맞는 예약이 0건인 고객은 결과에 없음. 0건 고객도 표시하는 요구라면 고객 목록 중심의 별도 설계가 필요']
        ]),
        text('여기서는 SELECT한 다섯 필드만으로 예약의 고유 ID를 보여 주지는 않습니다. 그래도 **DISTINCT나 GROUP BY로 줄이지 않았으므로** JOIN 결과의 예약 행을 하나씩 LOOP하며 BOOK_CNT를 셉니다. [[unit-06|INNER JOIN]] · [[abap-sql-guide|INTO CORRESPONDING FIELDS OF TABLE]]를 함께 확인하세요.',
          '이미 조회한 계산용 Table에서 일부 행만 반복하려면 [[unit-05|LOOP AT ... WHERE로 조건에 맞는 행만 반복]]을 사용합니다. 다만 **이번 답안은 GT_DATA의 모든 예약을 한 번씩 COLLECT**하므로 LOOP에 WHERE가 필수는 아닙니다. 바깥에서 고객을 LOOP하고 안쪽에서 그 고객의 예약만 WHERE로 고르는 방식과 구분하세요.')),

      section('Function Module은 Pattern → Type 확인 → 변수 → F8',
        { type: 'practice', title: '거리·분기 Function Module을 연결하는 순서', steps: [
          { step: '1', action: 'ABAP Editor에서 Pattern으로 호출 코드 넣기', detail: 'CALL FUNCTION을 선택하고 UNIT_CONVERSION_SIMPLE 또는 HR_99S_GET_QUARTER를 찾습니다. 생성된 Interface에 실제 변수를 연결해요.' },
          { step: '2', action: 'Function Module로 들어가 Interface와 Exceptions 확인', detail: 'SE37에서 보내는 Parameter와 받는 Parameter의 Type을 확인합니다. IMPORTING이라는 방향만 보고 숫자 하나인지 Structure인지 판단하지 않아요.' },
          { step: '3', action: '받는 값에 맞춰 DATA 선언', detail: '거리 결과는 GS_OUTPUT-MILEAGE의 숫자 Type·길이·소수 자릿수를 확인합니다. 분기 결과는 원문처럼 GS_QUARTER TYPE P99SG_QUARTER를 선언하고 Q 컴포넌트의 실제 Type·값을 확인해요.' },
          { step: '4', action: '모르면 계산 기능을 SE37에서 Test/Execute(F8)', detail: '거리와 단위, 분기 경계의 날짜를 넣어 결과와 Exceptions를 봅니다. 이 답안의 계산용 기능을 실습값으로 확인하는 단계이며 데이터 변경 기능을 무작정 실행하라는 뜻은 아닙니다.' }
        ] },
        table(['Function Module', '호출자가 보내는 값', '호출자가 받는 값'], [
          ['`UNIT_CONVERSION_SIMPLE`', '`INPUT = GS_DATA-DISTANCE`, `UNIT_IN = GS_DATA-DISTID`, `UNIT_OUT = \'MI\'`', '`OUTPUT = GS_OUTPUT-MILEAGE` · 변환된 숫자 한 값'],
          ['`HR_99S_GET_QUARTER`', '`IM_DATE = GS_DATA-FLDATE`', '`EX_QUARTER = GS_QUARTER` · 원문은 `P99SG_QUARTER`의 `Q`를 CASE에서 사용']
        ]),
        text('**P99SG_QUARTER와 Q의 DDIC 정의·실제 반환값은 제공되지 않았습니다.** 아래 원문은 `Q = \'01\'`~`\'04\'`를 기대하는 강사님 코드입니다. 시스템에서 Q의 Type, 자릿수와 실제 반환값을 먼저 확인하세요. HR 계열 Function Module의 존재·Interface도 해당 수업 시스템에서 확인해야 합니다.',
          '[[unit-04|Pattern]] · [[unit-04|Calling Function Modules]] · [[sap-tcode-reference|SE37]] · [[sap-gui-programs|Function Builder]] · [[sap-gui-shortcuts|F8]]에서 호출과 확인 방법으로 이어집니다.')),

      section('예약마다 MI로 바꾸고 해당 분기 칸에 넣어요',
        { type: 'flow', steps: [
          { badge: '1', title: '현재 예약 읽기', desc: '`LOOP AT GT_DATA INTO GS_DATA` → 고객 ID·NAME 복사' },
          { badge: '2', title: '거리 단위 통일', desc: '현재 예약의 DISTANCE·DISTID를 보고 MI 거리 구하기' },
          { badge: '3', title: '분기 한 칸 채우기', desc: 'FLDATE의 분기만 QUARTER1–4에 Mileage 대입, BOOK_CNT = 1' },
          { badge: '4', title: '고객 합계에 더하기', desc: '`COLLECT GS_OUTPUT INTO GT_OUTPUT` → 다음 예약 준비' }
        ] },
        text('분기별 칸에 넣을 값은 **MI 변환을 끝낸 현재 예약의 거리**입니다. `MILEAGE`에 원래 거리부터 넣고 변환을 호출하므로, 실패했는데 그대로 진행하면 KM 숫자가 MI 합계에 섞일 수 있어요. 원문의 오류 분기가 비어 있다는 점은 아래 검토사항에서 따로 다룹니다.',
          '원문은 KM일 때만 변환하고 그 IF 안에서만 DISTID를 MI로 바꿉니다. 처음부터 MI인 예약은 MOVE-CORRESPONDING으로 MI가 복사됩니다. 다른 단위가 섞이면 이 코드만으로 MI 통일이 보장되지 않아요. 보완 예제는 **거리 변환 성공을 확인하고 모든 예약의 출력 DISTID를 MI로 통일한 뒤** COLLECT합니다.',
          '`GS_OUTPUT`에는 이번 예약의 분기 한 칸만 채워야 합니다. 원문은 LOOP 끝에서 CLEAR합니다. 중간에 CONTINUE 같은 분기를 추가하면 CLEAR를 건너뛸 수 있으므로, 보완 예제에서는 **LOOP 시작에서 초기화**해 이전 예약의 분기 값이 따라오지 않게 합니다. [[unit-03|CASE]] · [[unit-05|CLEAR]] · [[unit-05|COLLECT]]를 이어서 보세요.')),

      section('COLLECT가 실제로 더하는 모습을 따라가요',
        text('같은 고객의 정상 예약 3건이 있고, **MI 변환 후** 거리가 아래와 같다고 가정합니다. GT_OUTPUT은 비어 있고, 같은 고객의 키 값이 같으며 Mileage·분기·건수 필드는 합산 가능한 숫자 Type이라는 전제예요.'),
        table(['현재 예약', '이번 GS_OUTPUT에 넣는 값', 'COLLECT 후 고객의 GT_OUTPUT'], [
          ['1분기 · 100 MI', '`MILEAGE = 100`, `QUARTER1 = 100`, `BOOK_CNT = 1`', '합계 100 · Q1 100 · Q2 0 · 건수 1'],
          ['1분기 · 200 MI', '`MILEAGE = 200`, `QUARTER1 = 200`, `BOOK_CNT = 1`', '합계 300 · Q1 300 · Q2 0 · 건수 2'],
          ['2분기 · 50 MI', '`MILEAGE = 50`, `QUARTER2 = 50`, `BOOK_CNT = 1`', '합계 350 · Q1 300 · Q2 50 · Q3/Q4 0 · 건수 3']
        ]),
        tip('이 예제의 최종 등급은 Silver입니다', '350 MI·예약 3건은 Platinum·Diamond·Gold의 어느 조건에도 해당하지 않으므로 S / Silver가 됩니다. 분기 칸을 ADD로 다시 더할 필요는 없습니다. 현재 예약의 값을 넣은 GS_OUTPUT을 COLLECT하면 키가 같은 행의 숫자 필드가 함께 합산됩니다.'),
        text('[[unit-05|APPEND]]는 매번 새 행을 추가하고, [[unit-05|COLLECT]]는 같은 Primary Key가 있으면 숫자를 더합니다. [[unit-05|MODIFY]]는 기존 행의 값을 바꿉니다. 이번 첫 LOOP의 목표는 **고객별 합산**이므로 COLLECT이고, 다음 LOOP의 목표는 **이미 합산된 고객 행의 등급 갱신**이므로 MODIFY예요.')),

      section('모든 예약을 더한 뒤 두 번째 LOOP에서 등급을 정해요',
        table(['먼저 확인하는 등급', '조건', '의미'], [
          ['`P` · Platinum', '`MILEAGE >= 100000 OR BOOK_CNT >= 50`', '거리 또는 예약 건수 중 하나만 충족해도 해당'],
          ['`D` · Diamond', '`MILEAGE >= 50000 OR BOOK_CNT >= 30`', 'Platinum이 아닐 때 확인'],
          ['`G` · Gold', '`MILEAGE >= 30000 OR BOOK_CNT >= 20`', '위 두 등급이 아닐 때 확인'],
          ['`S` · Silver', '`ELSE`', '위 조건에 모두 해당하지 않을 때']
        ]),
        text('**높은 등급부터 IF → ELSEIF**로 확인합니다. 낮은 조건부터 쓰면 높은 등급 고객도 먼저 걸릴 수 있어요. `OR`이므로 350 MI라도 예약이 50건이면 Platinum입니다. 거리와 건수를 모두 만족해야 하는 `AND`와 다릅니다.'),
        reviewCode('11/30 Exam 1-2 · 집계 후 등급과 MODIFY', `LOOP AT gt_output INTO gs_output.
  IF gs_output-mileage >= 100000 OR gs_output-book_cnt >= 50.
    gs_output-grade = 'P'.
    gs_output-grade_txt = 'Platinum'.
  ELSEIF gs_output-mileage >= 50000 OR gs_output-book_cnt >= 30.
    gs_output-grade = 'D'.
    gs_output-grade_txt = 'Diamond'.
  ELSEIF gs_output-mileage >= 30000 OR gs_output-book_cnt >= 20.
    gs_output-grade = 'G'.
    gs_output-grade_txt = 'Gold'.
  ELSE.
    gs_output-grade = 'S'.
    gs_output-grade_txt = 'Silver'.
  ENDIF.

  MODIFY gt_output FROM gs_output TRANSPORTING grade grade_txt.
  CLEAR gs_output.
ENDLOOP.`, {
          kind: '강사님 답안 등급 계산부 발췌',
          input: '첫 LOOP의 COLLECT가 끝난 고객별 GT_OUTPUT. 예: MILEAGE 350, BOOK_CNT 3.',
          expected: '해당 고객의 GRADE = S, GRADE_TXT = Silver가 됩니다. Mileage·분기 합계·예약 건수는 그대로 유지합니다.',
          placement: '모든 예약의 집계 LOOP가 끝난 뒤, SALV FACTORY 호출 전. 원문 두 번째 LOOP에 해당합니다.',
          requirements: 'GT_OUTPUT은 원문처럼 Standard Table이어야 하며 GRADE·GRADE_TXT가 선언되어 있어야 합니다. 이후 같은 Table에 추가 COLLECT를 하지 않는 흐름을 전제로 합니다.'
        }),
        text('현재 LOOP의 행에 [[unit-05|`MODIFY ... TRANSPORTING`]]으로 등급 두 필드만 반영합니다. GT_OUTPUT은 고객별 최종 합계이므로 **예약 LOOP 도중에 등급을 정하지 않습니다.** 집계 중 등급 문자 필드를 바꾸면 Default Key가 달라져 같은 고객이 나뉠 수도 있어요.')),

      section('등급까지 채운 GT_OUTPUT을 ALV로 보여 줘요',
        text('두 번째 LOOP까지 끝나면 [[abap-thinking-flow|CL_SALV_TABLE]]의 FACTORY에 `T_TABLE = GT_OUTPUT`을 연결합니다. `GET_COLUMNS` → `SET_OPTIMIZE( VALUE = ABAP_TRUE )`로 Column 폭을 맞추고 DISPLAY합니다. **ALV는 완성된 Table을 표시하는 단계**이고, 분기나 등급을 대신 계산하지 않습니다.',
          '원문 `CATCH CX_SALV_MSG`는 비어 있습니다. 화면 생성이 실패했을 때 사용자에게 원인을 알릴 처리는 별도 보완이 필요해요. 원문 전체 코드를 아래에서 확인하고, [[abap-thinking-flow|Report 구조별 사고 프로세스]] · [[sap-gui-programs|ZABAP_F##_23]]와 연결해 보세요.')),

      section('강사님 원본 전체 코드',
        text('**전달받은 원본 전체 코드입니다.** 개인 번호 표기만 `F22 → F##`, `ZMSGCLASS_22 → ZMSGCLASS_##`로 일반화했습니다. `DATA: BEGIN OF GS_DATA`, 변수명, 처리 순서와 비어 있는 오류 처리까지 그대로 남겨 두었습니다. 아래 보완 예제와 섞어 원본이 이미 처리하고 있는 것으로 읽지 마세요.'),
        reviewCode('11/30 Exam 1-2 · 강사님 원본 전체 Report', `*&---------------------------------------------------------------------*
*& Report YEXAM_02_ABAP_F##
*&---------------------------------------------------------------------*
*&
*&---------------------------------------------------------------------*
REPORT yexam_02_abap_f## MESSAGE-ID zmsgclass_##.

DATA:
go_salv TYPE REF TO cl_salv_table,
go_columns TYPE REF TO cl_salv_columns.

DATA: gt_output TYPE TABLE OF ycust_mileage_f##,
      gs_output LIKE LINE OF gt_output.

DATA: BEGIN OF gs_data,
        id       TYPE scustom-id,
        name     TYPE scustom-name,
        fldate   TYPE sbook-fldate,
        distance TYPE spfli-distance,
        distid   TYPE spfli-distid,
      END OF gs_data,
      gt_data LIKE TABLE OF gs_data.

SELECT-OPTIONS:
so_id FOR gs_output-id,
so_fdt FOR gs_data-fldate NO-EXTENSION.

PARAMETERS:
pa_name TYPE scustom-name.

*필요한 변수들
DATA:
  gv_name    TYPE String,
  gs_quarter TYPE p99sg_quarter.

INITIALIZATION.
  so_fdt-sign = 'I'.
  so_fdt-option = 'BT'.
  so_fdt-low(4) = sy-datum(4) - 1.
  so_fdt-low = so_fdt-low(4) && '0101'.
  so_fdt-high = sy-datum.
  APPEND so_fdt.

AT SELECTION-SCREEN.
  READ TABLE so_fdt INDEX 1.
  IF so_fdt IS INITIAL.
    MESSAGE e001.
  ENDIF.
  IF pa_name IS NOT INITIAL AND strlen( pa_name ) < 3.
    MESSAGE e002.
  ENDIF.

START-OF-SELECTION.

  gv_name = '%' && pa_name && '%'.

  SELECT a~id a~name b~fldate c~distance c~distid
    FROM scustom AS a
    INNER JOIN sbook AS b ON a~id = b~customid
    INNER JOIN spfli AS c ON b~carrid = c~carrid AND b~connid = c~connid
    INTO CORRESPONDING FIELDS OF TABLE gt_data
    WHERE a~id IN so_id
    AND b~fldate IN so_fdt
    AND a~name LIKE gv_name
    AND b~cancelled <> 'X'.

  LOOP AT gt_data INTO gs_data.
    MOVE-CORRESPONDING gs_data TO gs_output.
    gs_output-mileage = gs_data-distance.

    IF gs_data-distid = 'KM'.
      "Mile 변환
      CALL FUNCTION 'UNIT_CONVERSION_SIMPLE'
        EXPORTING
          input                = gs_data-distance
          unit_in              = gs_data-distid
          unit_out             = 'MI'
        IMPORTING
          output               = gs_output-mileage
        EXCEPTIONS
          conversion_not_found = 1
          division_by_zero     = 2
          input_invalid        = 3
          output_invalid       = 4
          overflow             = 5
          type_invalid         = 6
          units_missing        = 7
          unit_in_not_found    = 8
          unit_out_not_found   = 9
          OTHERS               = 10.
      IF sy-subrc <> 0.
*     Implement suitable error handling here
      ENDIF.
      gs_output-distid = 'MI'.
    ENDIF.

    "분기 구하기
    CALL FUNCTION 'HR_99S_GET_QUARTER'
      EXPORTING
        im_date    = gs_data-fldate
      IMPORTING
        ex_quarter = gs_quarter.

    CASE gs_quarter-q.
      WHEN '01'. "1분기면
        gs_output-quarter1 = gs_output-mileage.
      WHEN '02'.
        gs_output-quarter2 = gs_output-mileage.
      WHEN '03'.
        gs_output-quarter3 = gs_output-mileage.
      WHEN '04'.
        gs_output-quarter4 = gs_output-mileage.
    ENDCASE.

    gs_output-book_cnt = 1.

    COLLECT gs_output INTO gt_output.
    CLEAR:
    gs_data,
    gs_output,
    gs_quarter.
  ENDLOOP.

  "등급 매기기
  LOOP AT gt_output INTO gs_output.
    IF gs_output-mileage >= 100000 OR gs_output-book_cnt >= 50.
      gs_output-grade = 'P'.
      gs_output-grade_txt = 'Platinum'.
    ELSEIF gs_output-mileage >= 50000 OR gs_output-book_cnt >= 30.
      gs_output-grade = 'D'.
      gs_output-grade_txt = 'Diamond'.
    ELSEIF gs_output-mileage >= 30000 OR gs_output-book_cnt >= 20.
      gs_output-grade = 'G'.
      gs_output-grade_txt = 'Gold'.
    ELSE.
      gs_output-grade = 'S'.
      gs_output-grade_txt = 'Silver'.
    ENDIF.

    MODIFY gt_output FROM gs_output TRANSPORTING grade grade_txt.

    CLEAR:
    gs_output.
  ENDLOOP.

  TRY.
      CALL METHOD cl_salv_table=>factory
        IMPORTING
          r_salv_table = go_salv
        CHANGING
          t_table      = gt_output.
      go_columns = go_salv->get_columns( ).
      go_columns->set_optimize(
      value = abap_true ).
      go_salv->display(  ).
    CATCH cx_salv_msg.
  ENDTRY.`, {
          kind: '강사님 원본 SE38 Report 전체 코드',
          input: 'SO_ID: 고객 번호, SO_FDT: 출발일, PA_NAME: 이름 일부. 기본 출발일은 전년도 1월 1일~오늘입니다.',
          expected: '정상 조회·변환과 DDIC의 올바른 키·숫자 Type을 전제로 고객별 MI 합계, 분기별 합계, 예약 건수와 등급을 SALV에 표시합니다. 원문에 남아 있는 입력·변환 오류 처리 문제는 다음 절을 확인하세요.',
          placement: 'SE38의 실행 가능 Program. REPORT·MESSAGE-ID·YCUST_MILEAGE_F##의 ##를 본인 시스템의 실제 이름으로 바꿉니다. 다른 발췌 코드를 중복해서 붙이지 않습니다.',
          requirements: 'YCUST_MILEAGE_F##의 DDIC 정의, ZMSGCLASS_##의 001·002, SCUSTOM·SBOOK·SPFLI, UNIT_CONVERSION_SIMPLE, HR_99S_GET_QUARTER와 P99SG_QUARTER, SALV가 필요합니다. 실제 Interface·키·필드 Type과 단위 설정을 확인해야 합니다.'
        })),

      section('원본에서 확인할 부분과 보완 정책',
        table(['원본의 상태', '영향', '보완할 때 정할 내용'], [
          ['`READ TABLE SO_FDT INDEX 1` 뒤 SY-SUBRC 검사 없음', 'READ 실패 후 Header Line의 이전 값을 검사할 수 있음', 'READ 직후 SY-SUBRC 확인, LOW/HIGH·SIGN·OPTION의 허용 조건 검사'],
          ['`NO-EXTENSION`만 지정', '입력 필수, 포함 범위, LOW≤HIGH를 모두 보장하는 설정은 아님', '이번 보완 예제는 날짜 한 개(I/EQ) 또는 포함 범위(I/BT)만 허용'],
          ['KM 변환 실패 분기 비어 있음', '원래 거리 숫자가 MILEAGE에 남아 MI로 표시·합산될 수 있음', '실패 즉시 MESSAGE TYPE E로 결과 표시 중단. 실패한 예약을 몰래 제외하지 않음'],
          ['KM만 변환', '알 수 없는 단위를 MI처럼 계산하거나 고객 합계가 단위별로 나뉠 수 있음', '이번 보완 예제는 MI 그대로 사용, KM만 변환, 그 외 단위는 오류로 중단. 성공한 모든 예약의 DISTID는 MI'],
          ['분기 반환 Type·CASE 값과 예외 처리 미확인', '월 또는 잘못된 값이 반환되면 어느 분기에도 들어가지 않을 수 있음', 'SE37·SE11·F8로 P99SG_QUARTER-Q의 실제 값 확인. 예상 밖 Q는 중단'],
          ['DDIC 정의 미제공', '합산할 필드를 NUMC 같은 문자형으로 선언하면 Default Key에 들어가거나, 추가 필드가 키를 나눌 가능성', '숫자 Type·길이·소수 자릿수와 실제 Primary/Default Key를 먼저 확인'],
          ['전년도부터 오늘까지 Q만 집계', '서로 다른 연도의 같은 분기를 한 칸에 합산', '연도별 출력 요구인지 확인. 필요하면 YEAR를 출력·집계 키에 추가'],
          ['INNER JOIN · 취소 제외', '조건에 맞는 예약이 0건인 고객은 표시 안 됨', '0건 고객도 표시해야 하는지는 별도 요구로 확인'],
          ['`CATCH CX_SALV_MSG` 비어 있음', 'ALV 오류가 나도 원인이 화면에 안내되지 않음', '오류 안내를 추가하고 성공한 결과인 것처럼 보고하지 않기']
        ]),
        text('아래 코드는 **원문을 고쳐 썼다고 숨기지 않고 따로 제시하는 보완 예제**입니다. 수업에서 허용하는 입력 정책과 실제 DDIC·Interface를 먼저 확인한 뒤 적용하세요. 이 페이지의 예제는 SAP에서 실행 검증하지 않았습니다.')),

      section('보완 예제 · 날짜 Header Line과 입력 조건 검사',
        text('정책을 먼저 정합니다. **날짜 조건은 정확히 한 행이 필수이며, 한 날짜 I/EQ 또는 시작일~종료일 I/BT만 허용**하는 예제입니다. 화면에 NO-EXTENSION이 있어도 Program이나 Variant를 통해 여러 행이 전달되는 경우를 막기 위해 두 번째 행도 검사합니다. 제외·비교 조건도 허용해야 한다면 이 검사 정책을 그대로 쓰지 말고 지원할 SIGN/OPTION을 추가해야 합니다. 원문의 AT SELECTION-SCREEN 전체를 아래 블록으로 바꿀 때 이름 3자 검사도 함께 유지합니다.'),
        reviewCode('11/30 Exam 1-2 · 보완 날짜 입력 검사', `AT SELECTION-SCREEN.
  READ TABLE so_fdt INDEX 2 TRANSPORTING NO FIELDS.
  IF sy-subrc = 0.
    MESSAGE '출발일 조건은 한 행만 입력하세요.' TYPE 'E'.
  ENDIF.

  CLEAR so_fdt.
  READ TABLE so_fdt INDEX 1.
  IF sy-subrc <> 0.
    MESSAGE '출발일을 입력하세요.' TYPE 'E'.
  ENDIF.

  IF so_fdt-sign <> 'I' OR so_fdt-low IS INITIAL.
    MESSAGE '출발일은 포함 조건과 시작 날짜로 입력하세요.' TYPE 'E'.
  ENDIF.

  CASE so_fdt-option.
    WHEN 'EQ'.
      IF so_fdt-high IS NOT INITIAL.
        MESSAGE '한 날짜 조건에는 종료일을 입력하지 마세요.' TYPE 'E'.
      ENDIF.
    WHEN 'BT'.
      IF so_fdt-high IS INITIAL OR so_fdt-low > so_fdt-high.
        MESSAGE '출발일 범위의 시작일과 종료일을 확인하세요.' TYPE 'E'.
      ENDIF.
    WHEN OTHERS.
      MESSAGE '한 날짜 또는 포함 범위로 입력하세요.' TYPE 'E'.
  ENDCASE.

  IF pa_name IS NOT INITIAL AND strlen( pa_name ) < 3.
    MESSAGE '이름은 비워 두거나 3자 이상 입력하세요.' TYPE 'E'.
  ENDIF.`, {
          kind: '원본과 분리한 입력 검사 보완 예제',
          input: '빈 출발일, 날짜 한 개, 시작일~종료일, 제외 조건, 여러 조건 행, 1~2자 이름을 각각 입력해 비교합니다.',
          expected: '비어 있는 출발일·여러 조건 행·잘못된 범위·허용하지 않은 SIGN/OPTION·짧은 이름은 SELECT 전에 E Message로 중단합니다. 한 행의 I/EQ·I/BT와 빈 이름 또는 3자 이상 이름은 통과합니다.',
          placement: '원문 AT SELECTION-SCREEN 블록을 교체합니다. 원문 INITIALIZATION과 START-OF-SELECTION은 그대로 두며, 같은 이벤트를 중복해서 추가하지 않습니다.',
          requirements: '원문의 SO_FDT·PA_NAME 선언이 필요합니다. NO-EXTENSION 화면 설정과 별도로 실제 Selection Table의 행 수도 검사합니다. 날짜 유효성은 DATS 입력 검사와 함께 확인합니다.'
        }),
        text('여기서 `CLEAR SO_FDT`는 Header Line만 비우고 Selection Table 본문을 지우지 않습니다. `REFRESH SO_FDT` 또는 `CLEAR SO_FDT[]`로 바꾸면 사용자가 입력한 조건 행을 지우므로 용도가 달라요. [[unit-05|Header Line]] · [[unit-05|READ TABLE]] · [[unit-07|NO-EXTENSION]]을 구분하세요.')),

      section('보완 예제 · 변환 실패를 합계에 섞지 않기',
        text('아래 블록은 SELECT 다음의 **첫 번째 예약 LOOP를 교체**합니다. 단위는 KM/MI만 허용하고, 변환 실패·모르는 단위·예상하지 않은 분기는 E Message로 중단합니다. 실패한 예약을 CONTINUE로 빼고 정상 합계처럼 표시하지 않는 정책입니다. 고객 등급을 계산하는 두 번째 LOOP와 ALV는 이 뒤에 둡니다.'),
        reviewCode('11/30 Exam 1-2 · 보완 거리 변환과 COLLECT', `CLEAR gt_output.

LOOP AT gt_data INTO gs_data.
  CLEAR: gs_output, gs_quarter.
  MOVE-CORRESPONDING gs_data TO gs_output.

  CASE gs_data-distid.
    WHEN 'MI'.
      gs_output-mileage = gs_data-distance.
    WHEN 'KM'.
      CALL FUNCTION 'UNIT_CONVERSION_SIMPLE'
        EXPORTING
          input                = gs_data-distance
          unit_in              = gs_data-distid
          unit_out             = 'MI'
        IMPORTING
          output               = gs_output-mileage
        EXCEPTIONS
          conversion_not_found = 1
          division_by_zero     = 2
          input_invalid        = 3
          output_invalid       = 4
          overflow             = 5
          type_invalid         = 6
          units_missing        = 7
          unit_in_not_found    = 8
          unit_out_not_found   = 9
          OTHERS               = 10.
      IF sy-subrc <> 0.
        MESSAGE 'MI 변환에 실패하여 결과 표시를 중단합니다.' TYPE 'E'.
      ENDIF.
    WHEN OTHERS.
      MESSAGE '거리 단위를 확인하세요. KM 또는 MI만 처리합니다.' TYPE 'E'.
  ENDCASE.
  gs_output-distid = 'MI'.

  CALL FUNCTION 'HR_99S_GET_QUARTER'
    EXPORTING
      im_date    = gs_data-fldate
    IMPORTING
      ex_quarter = gs_quarter
    EXCEPTIONS
      OTHERS     = 1.
  IF sy-subrc <> 0.
    MESSAGE '분기 계산에 실패하여 결과 표시를 중단합니다.' TYPE 'E'.
  ENDIF.

  CASE gs_quarter-q.
    WHEN '01'.
      gs_output-quarter1 = gs_output-mileage.
    WHEN '02'.
      gs_output-quarter2 = gs_output-mileage.
    WHEN '03'.
      gs_output-quarter3 = gs_output-mileage.
    WHEN '04'.
      gs_output-quarter4 = gs_output-mileage.
    WHEN OTHERS.
      MESSAGE '분기 반환값과 Q의 Type을 확인하세요.' TYPE 'E'.
  ENDCASE.

  gs_output-book_cnt = 1.
  COLLECT gs_output INTO gt_output.
ENDLOOP.`, {
          kind: '원본과 분리한 집계 오류 처리 보완 예제',
          input: '동일 고객의 KM·MI 예약, 모르는 단위, 변환 실패, 정상 분기 경계 날짜를 각각 확인합니다.',
          expected: '성공한 예약만 MI로 통일한 뒤 해당 분기와 예약 건수를 고객 합계에 더합니다. 실패가 발생하면 E Message로 실행을 중단하여 부분 집계를 최종 ALV로 보여 주지 않습니다.',
          placement: '원문 SELECT 직후의 첫 LOOP AT GT_DATA ... ENDLOOP를 교체합니다. 두 번째 LOOP AT GT_OUTPUT과 ALV는 그대로 이 뒤에 놓습니다.',
          requirements: '원문의 선언 전체, 합산 가능한 출력 DDIC Type과 일관된 고객 키가 필요합니다. Q가 원문처럼 01~04를 반환하는 실제 Interface를 확인한 뒤 사용하세요. OTHERS는 고전식 Function Module 예외 처리이며 모든 실행 오류를 막는 것은 아닙니다.'
        }),
        text('`CLEAR GT_OUTPUT`은 Header Line이 없는 출력 Table의 본문을 비워 다시 집계할 준비를 합니다. Q의 Type·반환 형식이 실제 Interface와 다르면 CASE를 그 정의에 맞춰 고쳐야 합니다. [[unit-04|Exceptions]] · [[unit-05|COLLECT]] · [[abap-thinking-flow|CL_SALV_TABLE]]까지 성공한 흐름만 이어서 표시하세요.')),

      section('관련 문서',
        text(mileageRelatedIds.map(id => `[[${id}|${id === 'abap-textbook' ? '교재 목차' : docs[id]?.unitMeta?.koTitle || docs[id]?.title || id}]]`).join(' · ')),
        text('문법 확인: [SAP COLLECT](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapcollect.htm) · [SAP Primary Key](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abaptypes_primary_key.htm) · [SAP READ TABLE](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapread_table.htm). 실제 Function Module의 Interface와 사용자 DDIC 객체는 수업 시스템에서 확인하세요.'))
    ]
  };

  for (const id of mileageRelatedIds) {
    const doc = docs[id];
    if (!doc || id === 'abap-textbook') continue; // textbook.js owns textbook mappings and links.
    const link = '[[exam-2026-11-30-2|11/30 Exam 1-2]] · 고객별 Mileage: 예약 JOIN → 단위·분기 계산 → COLLECT → 등급 MODIFY → SALV';
    const rel = doc.sections?.find(s => s.title === '관련 문서');
    if (rel) rel.blocks.push(text(link));
    else if (doc.sectionTabs?.length) doc.sections.at(-1)?.blocks.push(text(link));
    else doc.sections.push(section('관련 문서', text(link)));
  }

  for (const [id, guideTitle] of [
    ['bc430-02', 'SE11에서 Structure 조회 · 생성 방법'],
    ['bc430-08', 'SE11에서 View 만드는 법']
  ]) {
    const guide = docs[id]?.sections?.find(s => s.blocks.some(b => b.title === guideTitle));
    guide?.blocks.push(text('시험에서 이 객체를 언제 준비하는지는 [[exam-2026-12-01|View와 Structure는 언제 만들까?]]에서 YVSAWON_F00·YSSAWON_F00와 Report 선언 순서로 확인하세요.'));
  }

  // Keep the new review reachable from the concepts used in the answer as well.
  for (const id of relatedIds) {
    const doc = docs[id];
    if (!doc || id === 'abap-textbook') continue; // textbook.js builds its own reverse mapping.
    const rel = doc.sections?.find(s => s.title === '관련 문서');
    const link = '[[exam-2026-12-01|11/30 Exam 1-1]] · 사원 조회의 검색조건, 공통 목록 준비와 사람별 출력 값 채우기';
    if (rel) rel.blocks.push(text(link));
    else if (doc.sectionTabs?.length) doc.sections.at(-1)?.blocks.push(text(link));
    else doc.sections.push(section('관련 문서', text(link)));
  }
})();
