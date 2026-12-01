/* Program Review: 2026-11-30 exam and instructor answer (Level 6).
 * Keep the original document ID stable for existing links and learning records. */
(() => {
  const docs = window.WIKI_DOCS;
  const text = (...paragraphs) => ({ type: 'text', paragraphs });
  const table = (headers, rows) => ({ type: 'table', headers, rows });
  const code = (label, source) => ({ type: 'code', label, code: source });
  const section = (title, ...blocks) => ({ title, blocks });
  const tip = (title, body) => ({ type: 'callout', style: 'tip', title, body });
  const relatedIds = ['basic-session-review', 'abap-thinking-flow', 'abap-sql-guide',
    'unit-03', 'unit-04', 'unit-05', 'unit-06', 'unit-07', 'unit-09',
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
          ['결과 목록', '완성된 `GT_OUTPUT`', '[[unit-09|`CL_SALV_TABLE`]] → `FACTORY` → `DISPLAY`']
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
        text('`FACTORY`에 **완성된 GT_OUTPUT**을 연결하고 `GO_SALV`를 받습니다. `GET_COLUMNS`로 Column 설정을 가져와 `SET_OPTIMIZE`로 폭을 맞추고, `DISPLAY`로 보여 줘요. SALV가 나이·성별 설명을 대신 계산하는 것은 아닙니다. [[unit-09|SAP List Viewer (ALV)]]에서 전체 흐름을 비교하세요.')),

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
