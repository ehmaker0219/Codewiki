/** 2026-11-11 ~ 12-31 수업 필기와 교재 목차를 BC400 (Unit 1–7 · 13) · BC430 ABAP Dictionary (Unit 1–9) · BC410 Screen Program (Unit 1–6) · BC405 Programming ABAP Reports (Unit 1–5 · 7–8) · BC414 Programming Database Updates (Unit 1–10) · BC401 ABAP Objects (Unit 1–14) 구조로 정리한 문서. */
(function () {
  const docs = window.WIKI_DOCS;
  const raw = {};
  const text = (...paragraphs) => ({ type: 'text', paragraphs });
  const table = (headers, rows) => ({ type: 'table', headers, rows });
  const code = (label, code) => ({ type: 'code', label, code });
  const image = (src, caption, opts = {}) => ({ type: 'image', src, caption, ...opts });
  const gallery = (title, items, columns = 2) => ({ type: 'gallery', title, items, columns });
  const section = (title, ...blocks) => ({ title, blocks });
  const related = ids => section('관련 문서', text(ids.map(id => `[[${id}|${docs[id].title}]]`).join(' · ')));
  const source = (dates, programs = [], pkg = 'ZBC400_F##') => section('필기와 참고 자료',
    text(`수업 필기: ${dates}. 중복 메모는 합치고 설명과 예제를 보완했습니다. SAP GUI 기반 Standard ABAP 학습을 기준으로 하며, ABAP Cloud에서는 사용 가능한 문법과 도구가 다를 수 있습니다.`),
    ...(programs.length ? [table([`실습 Program (\`SE80\` · \`${pkg}\`)`, '내용'], programs)] : [])
  );
  function put(id, title, summary, aliases, sections, dates, programs) {
    raw[id] = { id, title, summary, aliases, sections: [...sections, source(dates, programs)], dates, programs: programs || [] };
  }
  put('sap-architecture', 'SAP 시스템 구조', '사용자 요청이 처리되는 흐름과 서버 구성 요소의 역할을 구분합니다.', ['Dispatcher', 'Work Process', '워크 프로세스', 'Message Server', 'Gateway', 'ICM', 'SAP GUI'], [
    section('요청 처리 흐름',
      text('SAP 시스템은 **Presentation Layer → Application Layer → Database Layer**의 3-Tier Architecture로 구성됩니다. 사용자 요청은 `SAP GUI` → `Dispatcher` → 사용 가능한 `Work Process` → 필요한 경우 데이터베이스 접근 → 결과 반환 순서로 처리됩니다. 모든 요청이 데이터베이스 작업을 수행하는 것은 아닙니다.',
        'Dispatcher는 요청을 받아 작업을 배분합니다. 큐를 단순한 처리 순서 예제로 이해하되, 실제 스케줄링 전체를 항상 FIFO라고 단정하지 않습니다.'),
      table(['3-Tier Layer', '역할', '대표 구성 요소'], [
        ['Presentation Layer', '사용자 화면(UI) 표시 및 입력 전달', 'SAP GUI, Web Browser (Fiori)'],
        ['Application Layer', 'ABAP Program 실행 · 업무 로직 처리 · 버퍼 관리', 'AS ABAP (Dispatcher, Work Process, Table Buffer)'],
        ['Database Layer', '데이터 영구 저장 및 SQL 질의 처리', 'SAP HANA 등 RDBMS']
      ]),
      table(['데이터 영역 구분', 'Client 종속 여부', '저장 대상 및 구조'], [
        ['Repository (개발 저장소)', 'Cross-Client (모든 Client 공유)', 'Program, ABAP Dictionary, Function Module, Global Class 등 (`Application Component → Sub Application Component → Package → Repository Objects`)'],
        ['Application / Customizing Data', 'Client-Specific (Client별 분리)', '업무 트랜잭션·마스터 데이터(`MANDT` 키 포함) 및 회사별 Customizing 설정']
      ])),
    section('Work Process와 잠금', table(['구분', '역할'], [
      ['Dialog', '사용자의 대화형 요청 처리'], ['Background', '예약된 배치 작업과 비대화형 처리'], ['Update', '업데이트 Task의 데이터 변경 처리'], ['Spool', '인쇄 요청 처리'], ['Enqueue', 'SAP 논리 잠금 관리. 현대 구성에서는 ASCS의 별도 Enqueue Server가 담당하며 과거 Enqueue Work Process와 구분']
    ]), text('SM50에서 현재 애플리케이션 서버의 프로세스를, SM04에서 해당 서버의 사용자·세션을 확인합니다. 잠금은 동시에 같은 업무 데이터를 변경할 때 충돌을 조정하는 장치입니다.')),
    section('통신 구성 요소', table(['구성 요소', '역할'], [
      ['Message Server', '애플리케이션 서버 간 통신 조정과 로그온 부하 분산 지원'], ['Gateway', 'RFC 통신 처리'], ['ICM', 'HTTP(S) 등 인터넷 프로토콜 통신 처리']
    ]), text('SAP NetWeaver는 SAP의 기술 플랫폼입니다. “SAP의 모든 제품을 포함하는 프레임워크”라는 뜻은 아닙니다.'))
  ], '11/11');

  put('abap-development', '개발 객체와 전송 관리', 'Program을 Package에 담고 Change Request를 통해 다른 시스템으로 전달하는 흐름입니다.', ['패키지', 'Package', 'Change Request', 'Workbench Request', 'Customizing Request', 'Transport'], [
    section('개발·품질·운영 시스템', text('일반적인 시스템 구성은 개발(DEV) → 품질 검증(QAS) → 운영(PRD)입니다. 개발 객체의 변경을 Change Request와 Task로 기록하고 검증 후 대상 시스템으로 전송합니다.', 'Change Request를 누가 만들고 몇 개로 관리하는지는 팀의 정책에 따릅니다. SI는 항상 Change Request 하나, SM은 여러 개라는 고정 규칙은 없습니다.')),
    section('Package와 Change Request', table(['항목', '의미'], [
      ['Package', '관련 개발 객체를 묶고 전송 속성 등을 관리하는 단위'], ['Workbench Request', 'Program·사전 객체 등 저장소 변경을 관리하는 Change Request'], ['Customizing Request', '커스터마이징 설정 변경을 관리하는 Change Request'], ['Task', 'Change Request 아래에서 작업자별 변경을 모으는 단위']
    ]), text('SE80에서 객체와 Package를 탐색하고, SE09에서 Change Request와 Task를 관리합니다. 고객 객체에는 보통 Y/Z 접두어 또는 등록된 네임스페이스를 사용합니다.', 'Transport Layer는 전송 경로와 관련된 설정입니다. 이름의 첫 글자만으로 고객 객체와 SAP 객체를 판정하지 않습니다. 로컬 Package $TMP의 객체는 일반 Change Request에 기록되지 않습니다.'),
      {
        type: 'practice',
        title: 'SE09에서 Change Request (CTS) 만드는 법',
        steps: [
          { step: '1', action: 'SE09 실행 → 상단 Create (F6) 클릭', detail: 'T-Code SE09(Transport Organizer)를 열고 툴바의 Create 아이콘(또는 F6)을 누릅니다.' },
          { step: '2', action: 'Workbench request 선택', detail: 'Program·Package·ABAP Dictionary·Message Class 등 개발 저장소 객체는 반드시 Workbench request를 선택합니다(커스터마이징 설정은 Customizing request).' },
          { step: '3', action: 'Short Description 입력 후 저장', detail: '요구된 네이밍 규칙에 맞춰 Short Description(예: Basic_ABAP1_F_##)을 적고 저장합니다. 프로젝트 지정이 필요 없다면 비워 두고 저장합니다.' },
          { step: '4', action: '생성된 CTS 번호와 하위 Task 확인', detail: 'Request 번호 아래에 본인 계정(User)의 Development/Correction Task가 자동 생성됩니다. 이후 Package·Program·DDIC 저장 시 이 Request를 선택해 묶습니다.' }
        ]
      },
      {
        type: 'practice',
        title: 'SE80에서 Package 만드는 법',
        steps: [
          { step: '1', action: 'SE80 실행 → Repository Browser에서 Package 선택', detail: '왼쪽 객체 유형 드롭다운을 Package로 바꾸고 Z 또는 Y로 시작하는 Package 이름(예: ZPAC_Basic_F_##)을 입력한 뒤 Enter를 누릅니다.' },
          { step: '2', action: '생성 확인 팝업에서 Yes 클릭', detail: '존재하지 않는 Package 생성 여부 팝업이 뜨면 Yes를 눌러 생성 화면으로 진입합니다.' },
          { step: '3', action: 'Short Description · Software Component · Transport Layer 확인', detail: '설명을 입력하고 Software Component(보통 HOME 또는 실습 환경 기본값)와 Transport Layer가 올바른지 확인합니다.' },
          { step: '4', action: 'Change Request (CTS) 연결 후 저장', detail: '저장 팝업에서 SE09로 미리 만들어 둔 Workbench Request를 선택(Own Requests 버튼 활용)해 연결합니다.' }
        ]
      },
      gallery('SAP GUI 화면 가이드 · SE09 Change Request와 SE80 Package 생성', [
        { badge: 'SE09', src: 'assets/guides/se09-display-request.png', caption: '`SE09` Display Request: Workbench Request 번호 아래에 사용자(`RCODE-F-##`)의 하위 Task가 함께 생성됩니다.' },
        { badge: 'SE80', src: 'assets/guides/se80-create-package.png', caption: '`SE80` Repository Browser에서 `Package` 선택 후 `ZBC400_F##` 입력 → 생성 확인 팝업에서 `Yes`를 클릭합니다.' },
        { badge: 'SE09 트리', src: 'assets/guides/se09-transport-tree.png', caption: '`SE09` Transport Organizer 트리: 생성한 `Package`(`ZBC400_F##`)가 Workbench Request 하위 `Development/Correction` Task에 기록된 모습입니다. 전송 시에는 반드시 **하위 Task 먼저 Release → 상위 Change Request Release → `STMS` Import** 순서를 따릅니다.' }
      ], 2)
    ),
    section('작성에서 전송까지', text('Package와 Change Request 확인 → Program 작성 → 문법 검사 → 활성화 → 실행·디버깅 → Task와 Change Request 릴리스 → 대상 시스템으로 임포트하는 흐름입니다.', '저장은 편집 내용을 보관하고, 활성화는 실행 가능한 활성 버전을 만드는 과정입니다. 릴리스만으로 운영 반영이 끝나는 것은 아니며, 임포트와 검증 절차가 따릅니다. 단축키는 [[sap-gui-shortcuts|단축키 모음]]을 참고하세요.'),
      {
        type: 'practice',
        title: 'SE38 / SE80에서 실행 가능 Report Program 만드는 법',
        steps: [
          { step: '1', action: 'SE38 실행 (또는 SE80 Package 우클릭 → Create → Program)', detail: 'SE38에서 Z/Y로 시작하는 Program 이름(예: ZPROG_BASIC_F_##)을 입력하고 Create를 클릭합니다. (SE80에서 만들 때는 TOP Include 체크 여부를 상황에 맞게 선택합니다.)' },
          { step: '2', action: 'Attributes 입력: Title & Type = Executable program', detail: 'Title을 작성하고 Type은 반드시 Executable program(실행 가능 Report)으로 선택합니다. Status는 Test Program 등 실습 기준에 맞춰 지정하고 Save를 누릅니다.' },
          { step: '3', action: 'Package와 Change Request (CTS) 지정', detail: '전송·제출 대상이라면 미리 만든 Z Package와 Workbench Request를 선택합니다(단순 연습용만 Local Object / $TMP 사용).' },
          { step: '4', action: '코드 작성 → Pretty Printer → 문법 검사 → Activate → 실행', detail: 'Shift + F1(들여쓰기 정리) → Ctrl + S(저장) → Ctrl + F2(문법 검사) → Ctrl + F3(Activate) → F8(실행) 순서로 확인합니다.' }
        ]
      }
    ),
    section('Transaction Code 생성', text('SE93에서 실행 대상에 맞는 Transaction 유형을 선택합니다. 클래식 실행 가능 Report는 Report Transaction, 화면 번호를 시작점으로 사용하는 Program은 Dialog Transaction, SM30 같은 기존 Transaction에 기본 파라미터를 채워 바로 실행할 때는 Parameter Transaction을 사용합니다.', '선택 항목의 순서 번호 대신 유형 이름과 실행 대상을 확인하세요. Program 이름과 T-Code 이름을 같게 하는 것은 팀의 명명 관례이며 필수 조건은 아닙니다.'),
      table(['SE93 Transaction 유형', 'Start Object (라디오 버튼)', '주요 용도와 예시'], [
        ['Dialog Transaction', '`Program and screen (dialog transaction)`', 'Module Pool Program과 시작 Dynpro Screen 번호를 지정해 실행'],
        ['Report Transaction', '`Program and selection screen (report transaction)`', '실행 가능 Report Program과 기본 Selection Screen(`1000`)을 연결 (가장 흔함)'],
        ['OO Transaction', '`Method of a class (OO transaction)`', 'Global Class(`SE24`)의 Method를 직접 시작점으로 호출'],
        ['Parameter Transaction', '`Transaction with parameters (parameter transaction)`', '기존 Transaction(예: `SM30`)에 `VIEWNAME` · `UPDATE=X` 같은 기본값을 채워 초기 화면을 건너뛰고 실행 ([[bc430-08|BC430 Unit 8 · SM30 바로가기]] 참고)']
      ]),
      {
        type: 'practice',
        title: 'SE93에서 Report Transaction Code (T-Code) 만드는 법',
        steps: [
          { step: '1', action: 'SE93 실행 → Z/Y T-Code 이름 입력 후 Create', detail: 'T-Code SE93(Transaction Maintenance)에서 고객 네임스페이스 이름(예: ZPROG_BASIC_F_## 또는 ZT_...)을 입력하고 Create를 누릅니다.' },
          { step: '2', action: 'Short Text 입력 및 Start Object 선택', detail: '실행 가능 Report Program에는 반드시 Program and selection screen (report transaction) 라디오 버튼을 선택합니다.' },
          { step: '3', action: 'Program 이름 · Selection Screen(1000) · GUI Support 확인', detail: 'Program 칸에 연결할 Report Program 이름을 입력하고, Selection screen은 기본값 1000을 유지합니다. 하단 GUI Support(HTML · Java · Windows) 체크 상태를 확인합니다.' },
          { step: '4', action: '저장(Package · CTS 지정) 후 명령 필드로 테스트', detail: 'Ctrl + S로 저장하며 Package와 Change Request를 연결합니다. 완료 후 F8 또는 SAP GUI 명령 필드에 /n<T-Code>를 입력해 바로 실행되는지 확인합니다.' }
        ]
      }
    ),
    section('SE80에서 Program이 안 보일 때', text('SE80 Object Navigator에서 Package 아래에 생성한 Program이 목록에 바로 보이지 않을 때가 있습니다.', '해당 Package 또는 객체 목록에서 우클릭 → Additional Functions → Rebuild Object List를 실행하면 저장소 객체 트리가 갱신되어 정상적으로 표시됩니다.'))
  ], '11/11 · 11/12 · 11/20');

  put('abap-basics', 'ABAP 기초', '문장 구조, 변수 선언, 입력과 출력의 기본 흐름을 익힙니다.', ['ABAP 기초', 'DATA', 'PARAMETERS', 'CLEAR', 'TYPE', 'LIKE'], [
    section('문장과 주석', text('ABAP 문장은 마침표(.)로 끝납니다. 키워드와 식별자는 대소문자를 구분하지 않지만, 문자열 리터럴의 내용은 구분됩니다.', '큰따옴표(") 뒤는 해당 줄의 주석이며, 첫 번째 열의 별표(*)는 줄 전체를 주석으로 만듭니다. F1 문서에 obsolete로 표시된 구문은 유지보수 시 의미를 익히되 새 코드에서는 대안을 검토합니다.')),
    section('변수 선언과 대입', code('TYPE · LIKE · VALUE · CLEAR', `REPORT zabap_f##_##.
DATA lv_count TYPE i VALUE 17.
DATA lv_copy LIKE lv_count.
CONSTANTS lc_limit TYPE i VALUE 20.
lv_copy = lv_count.
CLEAR lv_count.
WRITE: / lv_count, / lv_copy, / lc_limit.`), text('TYPE은 타입을, LIKE는 기존 데이터 객체의 타입을 참조합니다. VALUE는 선언 시 값을 지정합니다. 대입은 = 로 표현할 수 있으며 MOVE 원본 TO 대상도 기존 코드에서 볼 수 있습니다.', 'CLEAR는 빈 문자열을 일괄 대입하는 명령이 아니라 타입별 초기값으로 되돌리는 명령입니다. 자세한 값은 [[abap-types|자료형과 초기값]]을 참고하세요.')),
    section('입력과 출력', code('Selection Screen에서 숫자 입력받기', `REPORT zabap_f##_##.
PARAMETERS p_count TYPE i DEFAULT 3.
DATA lv_double TYPE i.

START-OF-SELECTION.
  lv_double = p_count * 2.
  WRITE: / '입력:', p_count,
         / '두 배:', lv_double.`), text('PARAMETERS는 Report의 Selection Screen 입력 필드를 정의합니다. WRITE는 클래식 리스트 출력을 만듭니다. 문자열 함수와 조건 표현은 [[abap-useful-syntax|유용한 함수 · 문법 모음]]으로 연결됩니다.',
      '숫자형 음수를 `WRITE`로 출력하면 ABAP 기본 설정에서는 마이너스(`-`) 부호가 숫자 **오른쪽**에 붙어 표시됩니다(예: `15-`). 출력 형식은 `USING EDIT MASK`로 지정할 수 있습니다. 줄바꿈은 `WRITE /` 또는 `NEW-LINE.`, 가로 구분선은 `ULINE.`으로 출력할 수 있습니다.'))
  ], '11/11 · 11/12', [
    ['`ZABAP_F##_01`', 'ABAP Write statement'],
    ['`ZABAP_F##_02`', 'ABAP Syntax'],
    ['`ZABAP_F##_04`', 'ABAP Calculation'],
    ['`ZABAP_F##_05`', 'ABAP IF Conditional Statement'],
    ['`ZBC400_F##_HELLO`', 'Program ZBC400_F##_HELLO'],
    ['`ZBC400_F##_COMPUTE`', 'Program ZBC400_F##_COMPUTE']
  ]);

  put('abap-types', '자료형과 초기값', '문자형·숫자형·바이트형을 구분하고 길이와 소수 자릿수를 명시합니다.', ['자료형', 'DATA TYPE', '초기값', 'DECFLOAT16', 'DECFLOAT34', 'XSTRING'], [
    section('주요 기본 타입', table(['분류', '타입', '용도', '주의점'], [
      ['Complete Type', 'd / t', '날짜 YYYYMMDD / 시간 HHMMSS', '고정 길이(8 / 6). 초기값은 각각 00000000 / 000000'],
      ['Complete Type', 'i / int8', '4바이트 / 8바이트 정수', 'i 범위는 -2,147,483,648 ~ 2,147,483,647'],
      ['Complete Type', 'f', '8바이트 이진 부동소수점', '십진 소수를 정확히 표현하지 못할 수 있음'],
      ['Complete Type', 'decfloat16 / decfloat34', '16자리 / 34자리 십진 부동소수점', '자리 수는 고정 소수점 이하 자릿수가 아니라 유효 숫자'],
      ['Complete Type', 'string / xstring', '가변 길이 문자열 / 바이트 문자열', '길이가 가변이어도 별도 길이 지정이 필요 없는 Complete Type']
    ])),
    section('길이를 지정하는 타입', table(['분류', '타입', '예', '의미'], [
      ['Incomplete Type', 'c', 'TYPE c LENGTH 10', '고정 길이 문자 (기본 길이 1)'],
      ['Incomplete Type', 'n', 'TYPE n LENGTH 6', '숫자 문자. 계산용 정수와 구분 (기본 길이 1)'],
      ['Incomplete Type', 'x', 'TYPE x LENGTH 4', '고정 길이 바이트 (기본 길이 1)'],
      ['Incomplete Type', 'p', 'TYPE p LENGTH 8 DECIMALS 2', '패킹 십진수. 길이는 바이트(1~16), DECIMALS는 소수 자릿수']
    ]), text('p의 총 숫자 자릿수는 길이를 L바이트라 할 때 2L−1입니다. 마지막 반바이트는 부호에 사용됩니다. LENGTH 8 DECIMALS 2이면 총 15자리 중 소수 2자리입니다.', 'Complete Type은 선언 시 길이·소수 자릿수를 따로 적지 않아도 타입 속성이 완결된 타입을 뜻합니다. “Complete Type = 고정 길이”로 외우지 마세요. Incomplete Type(c/n/x/p)은 생략 시 기본 길이가 적용될 수 있지만 의도를 드러내려면 길이를 명시하는 편이 좋습니다.')),
    section('초기값 확인', code('문자와 숫자의 초기값', `DATA lv_number TYPE i VALUE 7.
DATA lv_text TYPE c LENGTH 5 VALUE 'ABAP'.
DATA lv_digits TYPE n LENGTH 4.
CLEAR: lv_number, lv_text.
IF lv_number IS INITIAL.
  WRITE / '정수 초기값은 0'.
ENDIF.
WRITE / lv_digits.`), text('숫자형은 0, c는 공백, n은 길이만큼의 숫자 문자 0, string/xstring은 길이 0이 초기 상태입니다. IS INITIAL은 SQL의 NULL 검사와 다릅니다.')),
    section('Text Symbol과 번역', text('화면 문구는 Text Symbol로 분리할 수 있습니다. text-001 또는 문자열 리터럴 뒤의 Text Symbol ID를 사용하는 방식이 있습니다.', 'Text Element에서 Text Symbols(화면 문구)와 Selection Texts(PARAMETERS · SELECT-OPTIONS 라벨)를 함께 관리하고 필요한 언어로 번역합니다. Program과 Text Element의 저장·활성화 상태를 함께 확인하세요.'),
      {
        type: 'practice',
        title: 'SE38에서 Text Element (Text Symbols · Selection Texts) 만드는 법',
        steps: [
          { step: '1', action: 'SE38 편집 화면에서 Goto → Text Elements 진입', detail: '상단 메뉴 Goto → Text Elements(또는 편집 화면의 F5 · Text Elements 버튼)를 눌러 Text Element 관리 화면을 엽니다.' },
          { step: '2', action: 'Text Symbols 탭: 3자리 ID(001 등)와 문구 입력', detail: 'Sym 열에 001, 002 같은 3자리 키를, Text 열에 출력 문구를 입력합니다. 코드에서는 text-001 또는 \'기본문구\'(001)로 참조합니다.' },
          { step: '3', action: 'Selection Texts 탭: PARAMETERS · SELECT-OPTIONS 라벨 입력', detail: 'Selection Screen 변수(예: PA_CAR, PA_CON, SO_FDT) 옆에 표시할 라벨(Airline, Connection Number, Flight Date 등)을 직접 적거나, DDIC Ref.를 체크해 Data Element의 Field Label을 자동 가져옵니다.' },
          { step: '4', action: 'Text Element 화면에서 별도로 Activate (Ctrl + F3)', detail: 'Program만 Activate하고 Text Element를 Activate하지 않으면 Selection Screen에 변수명(PA_CAR 등)이 그대로 보입니다. 반드시 Text Element 화면에서 Ctrl + F3으로 활성화하세요.' }
        ]
      },
      code('Text Symbol 사용', `WRITE / text-001.
WRITE / '안녕하세요'(002).`),
      text('**문법 주의**: `\'안녕하세요\'(002)`처럼 문자열 리터럴과 `(002)` 사이에는 **공백을 넣지 않고 바로 붙여 써야** 합니다. 공백을 넣으면 구문 오류가 발생합니다.'),
      image('assets/guides/se38-text-symbols.png', '`SE38`/`SE80` Text Elements 화면의 `Text Symbols` 탭: 3자리 ID(`Sym`)별 문구와 길이(`Length`/`Max.`)를 등록하고 별도 Activate(`Ctrl + F3`)합니다.', { badge: 'SE38 · Text Symbols', compact: true }))
  ], '11/12', [
    ['`ZABAP_F##_03`', 'ABAP Data Type & Elementary Data Objects'],
    ['`ZABAP_F##_13`', 'ABAP Structure Variable'],
    ['`ZBC400_F##_STRUCTURE`', 'Program ZBC400_F##_STRUCTURE']
  ]);

  put('abap-loops', '반복문과 시스템 필드', '반복 종류에 맞는 시스템 필드를 읽고 CONTINUE와 EXIT를 구분합니다.', ['DO', 'WHILE', 'sy-index', 'sy-tabix', 'sy-subrc', 'sy-dbcnt', 'sy-uname', '시스템 필드'], [
    section('반복문 비교', table(['문장', '용도', '참고'], [
      ['DO n TIMES', '정해진 횟수 반복', '현재 회차는 sy-index'], ['DO ... ENDDO', '종료 조건을 내부에 둔 반복', 'EXIT 등 종료 경로 필요'], ['WHILE ... ENDWHILE', '조건이 참인 동안 반복', '조건을 바꾸는 코드 필요'], ['LOOP AT ... ENDLOOP', 'Internal Table 행 순회', 'sy-tabix는 테이블 종류와 접근 방식에 따라 해석'], ['SELECT ... ENDSELECT', '조회 결과 행별 처리', 'sy-dbcnt는 처리된 DB 행 수; 일반 루프 인덱스가 아님']
    ])),
    section('CONTINUE와 EXIT', code('짝수는 건너뛰고 7에서 종료', `REPORT zabap_f##_##.
DO 10 TIMES.
  IF sy-index = 7.
    EXIT.
  ENDIF.
  IF sy-index MOD 2 = 0.
    CONTINUE.
  ENDIF.
  WRITE / sy-index.
ENDDO.`), text('출력은 1, 3, 5입니다. CONTINUE는 현재 반복의 남은 문장을 건너뛰고 다음 회차로 진행합니다. EXIT는 현재 반복문을 끝냅니다.')),
    section('자주 보는 시스템 필드', table(['필드', '의미'], [
      ['sy-mandt', '현재 클라이언트 번호'], ['sy-uname', '현재 로그온 사용자 이름; 클라이언트 이름이 아님'], ['sy-langu', '로그온 언어 키'], ['sy-datum / sy-uzeit', '애플리케이션 서버 기준 시스템 날짜 / 시간'], ['sy-tcode', '현재 Transaction Code'], ['sy-repid', '현재 ABAP Program 이름'], ['sy-index', 'DO / WHILE 반복 회차'], ['sy-tabix', '인덱스 테이블 작업의 행 인덱스. 해시 테이블은 일반적으로 0'], ['sy-subrc', '해당 문장이 설정한 반환 코드'], ['sy-dbcnt', '해당 SQL 문장이 처리한 행 수']
    ]), text('sy-subrc의 0은 흔히 성공을 뜻하지만 값과 의미는 문장마다 다릅니다. 0/4/8만 존재하는 것은 아닙니다. 다음 문장에서 덮어쓸 수 있으므로 결과를 설정하는 문장 바로 뒤에서 검사하세요.'))
  ], '11/13', [
    ['`ZABAP_F##_06`', 'ABAP Loop Statement'],
    ['`ZABAP_F##_07`', 'ABAP sy-subrc System Field'],
    ['`ZBC400_F##_LOOP`', 'Program ZBC400_F##_LOOP']
  ]);

  put('abap-debug-messages', '디버깅과 메시지', '중단점에서 값을 추적하고 Message Class 생성·REPORT 선언과 예외의 목적을 구분합니다.', ['디버깅', 'Debugger', '중단점', 'Message Class', 'MESSAGE-ID', '메시지 클래스', 'MESSAGE'], [
    section('디버깅 순서', text('SE38 또는 SE80에서 중단점을 설정하고 실행합니다. 중단된 위치에서 변수 값, 호출 스택, 조건식의 결과를 확인합니다.', '디버거의 F5는 한 단계 실행(Single Step)입니다. 편집 화면의 F5는 Text Element 등 다른 기능일 수 있으므로 화면 맥락을 확인하세요. 런타임 오류는 ST22에서 덤프를 확인합니다.')),
    section('메시지 유형', table(['유형', '의미', '대표 Dialog 동작', '주요 표시 위치'], [
      ['I', 'Information (정보)', '메시지 확인 후 현재 위치에서 계속 진행', '팝업 창 (Dialog Box)'],
      ['S', 'Success / Status (성공·상태)', '현재 처리를 계속 진행하고 다음 화면에 표시', '하단 상태바 (Status Bar)'],
      ['W', 'Warning (경고)', '주의 안내 후 Enter로 무시하고 진행하거나 값 수정 가능', '하단 상태바 (문맥에 따라 팝업)'],
      ['E', 'Error (오류)', '오류 지점에서 중단하고 입력 수정 대기 (Selection Screen 유지 등)', '하단 상태바 (문맥에 따라 팝업)'],
      ['A', 'Abort / Termination (중단)', '현재 Program·Transaction 실행을 즉시 강제 종료', '팝업 창 (종료 후 초기 화면)'],
      ['X', 'Exit (런타임 덤프)', 'Short Dump(`MESSAGE_TYPE_X`)를 발생시키고 즉시 중단 (`ST22` 확인)', 'ABAP Runtime Error 화면']
    ]), text('팝업·상태바 표시와 이후 제어 흐름은 메시지 유형뿐 아니라 Selection Screen, 화면 PAI, 배치 등 실행 문맥에 따라 달라집니다. E/W를 “항상 하단 바에만 표시”라고 단정하지 않습니다.')),
    section('직접 문구와 Message Class (SE91 · REPORT 선언)',
      text('`Message Class`는 `SE91`에서 `000`~`999` 번호로 메시지 문구를 중앙 관리하고 다국어 번역까지 지원하는 저장소 객체입니다. 문구 안의 `&` 자리표시자(또는 `&1`~`&4`)에 `WITH`의 값을 최대 4개까지 전달할 수 있습니다.'),
      {
        type: 'practice',
        title: 'SE91에서 Message Class 생성 절차 (4단계)',
        steps: [
          { step: '1', action: 'SE91 실행 → Z/Y 이름 입력 후 Create', detail: 'T-Code SE91(Message Maintenance)을 열고 고객 네임스페이스 규칙에 따라 Z 또는 Y로 시작하는 Message Class 이름(예: ZCW, ZBASIC_MSG_F_##)을 입력한 뒤 Create를 클릭합니다. (SE80에서 Package 우클릭 → Create → Other (1) → Message Class로도 생성할 수 있습니다.)' },
          { step: '2', action: 'Short Text 입력 후 Messages 탭 이동', detail: 'Message Class 설명(Short Text)을 입력하고 Messages 탭으로 이동합니다.' },
          { step: '3', action: '000~999 번호별 메시지 문구 작성 (& 자리표시자 활용)', detail: '예: 000 = 입력값을 입력해주세요., 001 = 안녕하세요 & 처럼 번호별 문구를 작성합니다. &는 문장당 최대 4개까지 WITH 값으로 치환할 수 있으며, 순서를 바꿀 때는 &1 &2 &3 &4처럼 번호를 지정합니다.' },
          { step: '4', action: '저장(Ctrl + S) 시 Package · Change Request 지정', detail: 'Package와 Change Request(CTS)를 지정해 저장합니다. SE91의 Message Class 항목은 별도 Activate 버튼 없이 저장으로 반영됩니다.' }
        ]
      },
      gallery('SAP GUI 화면 가이드 · Message Class 생성과 자리표시자(& / &1~&4)', [
        { badge: 'SE80 메뉴', src: 'assets/guides/se80-create-message-class.png', caption: '`SE80`에서 `Package`(`ZBC400_F##`) 우클릭 → `Create` → `Other (1)` → `Message Class` 경로로도 바로 생성할 수 있습니다.' },
        { badge: 'SE91 Messages', src: 'assets/guides/se91-message-class.png', caption: '`SE91` `Messages` 탭(`ZMESSAGE_F##`): `000` 고정 문구, `001` 단일 `&`, `002` 순서 지정 `&1 &2 &3 &4`, `003` 순차 `& & & &` 작성 예시입니다.' }
      ], 2),
      table(['Report Program에서 Message Class 선언 · 호출 방식', '문법 예시', '언제 사용하는가'], [
        ['**방법 1 · `REPORT` 선언부 `MESSAGE-ID` 지정 (권장)**', '`REPORT zabap_f##_## MESSAGE-ID zcw.`<br>본문: `MESSAGE e000.` / `MESSAGE i001 WITH sy-uname.`', 'Program 전체에서 같은 `Message Class`를 반복 사용할 때. 호출할 때마다 `(zcw)`를 생략할 수 있어 가장 깔끔합니다.'],
        ['**방법 2 · 개별 `MESSAGE` 문에 직접 지정**', '`MESSAGE i001(zcw) WITH sy-uname.`<br>또는 `MESSAGE ID \'ZCW\' TYPE \'E\' NUMBER \'000\'.`', '`REPORT` 줄에 `MESSAGE-ID`를 선언하지 않았거나, 다른 `Message Class`의 번호를 일회성으로 호출할 때 사용합니다.'],
        ['**직접 문구 (하드코딩)**', '`MESSAGE \'입력값을 확인하세요\' TYPE \'I\'.`', '간단한 임시 테스트용. 번역·공통 관리가 불가능하므로 실무와 시험에서는 `Message Class` 사용을 권장합니다.']
      ]),
      code('직접 문구', `MESSAGE '입력값을 확인하세요' TYPE 'I'.`),
      code('Message Class 예시 — ZCW와 001을 먼저 생성', `MESSAGE i001(zcw) WITH sy-uname.`),
      code('REPORT 선언부 MESSAGE-ID로 Message Class 연결', `REPORT zabap_f##_## MESSAGE-ID zcw.

PARAMETERS p_carr TYPE s_carr_id.

AT SELECTION-SCREEN.
  IF p_carr IS INITIAL.
    MESSAGE e000. " REPORT 선언부 MESSAGE-ID(zcw)의 000번 오류 메시지
  ENDIF.

START-OF-SELECTION.
  MESSAGE i001 WITH sy-uname. " zcw의 001번 문구(&)에 sy-uname 전달`)
    ),
    section('예외와 반환 코드',
      text('ABAP의 예외 처리는 **Classic Exception**(`EXCEPTIONS` 번호 매핑 → `sy-subrc` 검사)과 **Class-Based Exception**(`CX_...` 예외 객체 → `TRY ~ CATCH ~ ENDTRY`) 두 가지로 나뉩니다. 하나의 Function Module이나 Method 인터페이스 안에서는 두 예외 방식을 동시에 선언할 수 없습니다.',
        '모든 예외 Class의 최상위 부모는 `CX_ROOT`이며, `CATCH cx_root INTO gx_root.`로 예외 객체를 받아 `gx_root->get_text( )`로 오류 설명 문구를 꺼낼 수 있습니다.'),
      code('Class-Based Exception (TRY ~ CATCH ~ ENDTRY)', `REPORT zabap_f##_##.

PARAMETERS: p_num1 TYPE i DEFAULT 10,
            p_num2 TYPE i DEFAULT 0.

DATA: gv_result TYPE i,
      gv_msg    TYPE string,
      gx_root   TYPE REF TO cx_root.

START-OF-SELECTION.
  TRY.
      gv_result = p_num1 / p_num2.
      WRITE: / '나눗셈 결과:', gv_result.
    CATCH cx_sy_zerodivide INTO gx_root.
      gv_msg = gx_root->get_text( ).
      WRITE: / '0으로 나눌 수 없습니다:', gv_msg.
    CATCH cx_root INTO gx_root.
      gv_msg = gx_root->get_text( ).
      WRITE: / '기타 예외:', gv_msg.
  ENDTRY.`))
  ], '11/12 · 11/13 · 11/16 · 11/17');

  put('abap-modularization', '프로그램 모듈화', 'Subroutine, Function Module, Method를 구분하고 매개변수 전달 방향을 읽습니다.', ['프로그램 모듈화', '서브루틴', 'FORM', 'PERFORM', 'Function Module', '함수 모듈'], [
    section('모듈화 방식', table(['단위', '호출', '주요 용도'], [
      ['Subroutine', 'PERFORM', '클래식 Program 내 절차 분리'], ['Function Module', 'CALL FUNCTION', 'Function Group에 속하는 재사용 단위'], ['Method', 'Class=>Method / 참조->Method', 'Class의 동작을 캡슐화']
    ])),
    section('Subroutine 매개변수', table(['선언 방식', '전달과 반영'], [
      ['USING VALUE(p)', '값 복사. 내부 변경은 호출자에게 복사되지 않음'], ['CHANGING VALUE(p)', '값을 복사하고 정상 종료 시 결과를 호출자에게 반영'], ['USING p / CHANGING p', '참조 전달. 같은 실제 데이터를 가리키므로 변경이 호출자에 반영']
    ]), text('참조 전달에서 USING은 읽기 전용을 보장하지 않습니다. 입력용은 USING, 변경 의도가 있는 값은 CHANGING으로 드러내는 관례가 중요합니다.', 'FORM의 형식 매개변수에 LENGTH/DECIMALS를 직접 붙이는 대신 미리 정의한 완전 타입을 사용합니다. TYPE ANY 같은 제네릭 타입은 유연하지만 정적 검사와 사용 가능한 연산이 제한됩니다.'),
      {
        type: 'callout', style: 'point', title: 'SELECT-OPTIONS를 Subroutine 파라미터로 넘길 때 (so_date[] 주의)',
        body: '`SELECT-OPTIONS` 변수는 Header Line과 Table Body를 함께 가지므로 `PERFORM` 호출 시 **`so_fdt[]`**처럼 `[]`를 붙여 바디만 전달해야 합니다. `FORM` 쪽에서는 `TYPES tt_fdt TYPE RANGE OF s_date.`로 Range Table Type을 먼저 선언한 뒤 **`USING pt_fdt TYPE tt_fdt`**로 받으면 깔끔합니다. 자세한 리뷰 예제는 [[basic-session-review|11/26 Basic Session]]를 참고하세요.'
      },
      code('입력은 복사하고 결과는 반영', `REPORT zabap_f##_##.
DATA lv_result TYPE i.
PERFORM double_number USING 3 CHANGING lv_result.
WRITE / lv_result.
FORM double_number USING VALUE(iv_number) TYPE i
                   CHANGING cv_result TYPE i.
  cv_result = iv_number * 2.
ENDFORM.`)),
    section('Function Group과 Function Module', text('SE37에서 Function Module의 인터페이스와 테스트 기능을 확인합니다. Function Group은 관련 Function Module과 공유 글로벌 데이터를 담습니다.', 'Function Group ZDEMO의 생성된 메인 Program은 SAPLZDEMO입니다. 그룹 이름 자체에 SAPL을 붙이는 뜻은 아닙니다. LZDEMOTOP은 글로벌 선언을, LZDEMOUXX는 Function Module 구현 Include들을 포함하는 역할을 합니다.', '한 그룹에 넣는 Function Module 수는 고정 규칙이 아닙니다. 함께 쓰는 목적과 상태를 기준으로 묶고 활성화 상태를 확인합니다.'),
      {
        type: 'practice',
        title: 'SE80에서 Function Group 만드는 법 (Function Module보다 먼저 생성)',
        steps: [
          { step: '1', action: 'SE80 실행 → Repository Browser에서 Function Group 선택', detail: '객체 유형을 Function Group으로 선택하고 Z/Y 이름(예: ZFG_FLIGHT_##)을 입력한 뒤 Enter → 생성 팝업에서 Yes를 누릅니다.' },
          { step: '2', action: 'Short Text 입력 후 Package · Change Request 연결', detail: '설명을 입력하고 저장 시 본인 Package와 Workbench Request(CTS)를 지정합니다.' },
          { step: '3', action: 'Function Group 최상위 노드 우클릭 → Activate', detail: '생성 직후 SAPL... 마스터 Program과 TOP/UXX Include가 비활성 상태이므로, Function Group 노드에서 먼저 Activate(Ctrl + F3)해 두어야 내부 Function Module 호출 시 오류가 나지 않습니다.' }
        ]
      },
      {
        type: 'practice',
        title: 'SE37에서 Function Module 만드는 법 · 테스트 · 호출',
        steps: [
          { step: '1', action: 'SE37 실행 → Z_/Y_ Function Module 이름 입력 후 Create', detail: 'T-Code SE37(Function Builder)에서 Z_ 또는 Y_로 시작하는 이름(예: Z_GET_FLIGHT_##)을 입력하고 Create를 클릭합니다.' },
          { step: '2', action: '미리 만든 Function Group과 Short Text 지정', detail: '팝업에서 소속 Function Group 이름과 설명을 입력하고 Save를 누릅니다.' },
          { step: '3', action: '인터페이스 탭 정의 (Import · Export · Changing · Exceptions)', detail: 'Import(입력), Export(출력), Changing(입출력), Exceptions(예외 이름)를 등록합니다. Associated Type에는 Local Type을 쓸 수 없으므로 반드시 ABAP Dictionary Global Type(Data Element · Global Structure · Table Type)이나 Built-in Type을 지정하세요.' },
          { step: '4', action: 'Source Code 작성 후 Activate (Function Group 함께 활성)', detail: 'Source Code 탭에 로직을 작성하고 필요 시 RAISE <예외명>.을 넣은 뒤, Ctrl + F3으로 Function Module과 Function Group 관련 Include를 모두 활성화합니다.' },
          { step: '5', action: 'F8 단독 테스트 및 SE38 Pattern(Ctrl + F6)으로 호출', detail: 'SE37에서 F8로 값을 직접 넣어 테스트합니다. Report에서는 호출문을 넣을 위치에 커서를 두고 Pattern 버튼(Ctrl + F6) → CALL FUNCTION을 선택합니다. 이름을 입력하거나 F4 Input Help로 검색·선택한 뒤 Continue를 누르면 호출문이 삽입됩니다. 필요한 항목의 주석을 해제하고 = 오른쪽에 내 변수를 연결한 뒤 EXCEPTIONS와 sy-subrc 처리를 확인합니다. [[abap-thinking-flow|Report Program 사고 흐름]]의 Decision Tree에서도 호출 순서와 예제를 볼 수 있습니다.' }
        ]
      },
      gallery('SAP GUI 화면 가이드 · Function Group과 Function Module 생성', [
        { badge: 'SE37 메뉴', src: 'assets/guides/se37-create-func-group.png', caption: '`SE37` 상단 메뉴 `Goto → Function Groups → Create Group` 경로로 Function Group을 바로 만들 수 있습니다.' },
        { badge: 'SE80 생성 · Include 구조', src: 'assets/guides/se80-create-func-module.png', caption: '`SE80`에서 Function Group(`ZFUNC_GROUP_F##`) 우클릭 → `Create → Function Module`. 오른쪽 편집기에서 자동 생성된 마스터 Program(`SAPLZFUNC_GROUP_F##`)과 `TOP`(글로벌 데이터)·`UXX`(Function Module 구현 목록) Include 구조를 확인할 수 있습니다.' }
      ], 2)
    ),
    section('호출자와 함수의 방향',
      text('**Pattern으로 호출 대상을 찾았으면, 바로 변수를 연결하기 전에 그 Function Module 안으로 들어가 타입을 확인하세요.** SE37에서 이름을 입력하고 Display하거나, Editor의 Function Module 이름을 더블클릭해 Interface를 확인합니다.'),
      table(['SE37 Interface에서 보는 방향', '내 CALL FUNCTION에서 쓰는 항목', '내 Program에서 준비할 값'], [
        ['Import 탭 · IMPORTING', 'EXPORTING', 'Function Module로 보낼 입력값'],
        ['Export 탭 · EXPORTING', 'IMPORTING', 'Function Module의 결과를 받을 변수'],
        ['Changing 탭 · CHANGING', 'CHANGING', '값을 보내고 변경된 결과도 받을 변수'],
        ['Tables 탭 · TABLES', 'TABLES', '해당 행 타입과 호환되는 Internal Table. 실제 입력·출력 사용 방식은 문서에서 확인']
      ]),
      text('**방향만 보고 값 하나인지 Table인지 정할 수는 없어요.** Import·Export·Changing에도 Table Type이 올 수 있습니다. 각 Parameter의 **Typing과 Associated Type**을 확인하고, 타입 이름을 더블클릭해 SE11 등에서 실제 정의를 봅니다. TYPE인지 LIKE인지, 값 하나인지 Structure인지 Table Type인지까지 확인하세요.'),
      table(['Interface에서 확인한 타입', '내 Program의 선언 모양', '무엇이 만들어지나요?'], [
        ['Elementary Type · Data Element', '`DATA gv_result TYPE type_name.`', '값 하나를 받을 변수'],
        ['Structure', '`DATA gs_result TYPE structure_name.`', '여러 필드를 가진 한 행의 Work Area'],
        ['Table Type', '`DATA gt_result TYPE table_type_name.`', '이미 Table Type이므로 TYPE만 써서 Internal Table 선언'],
        ['Tables 탭에 지정된 행 타입', '`DATA gt_result TYPE STANDARD TABLE OF line_type_name.`', '확인한 행 타입을 가진 Internal Table. 행 타입과 호출 조건을 함께 확인']
      ]),
      text('위의 `type_name`·`structure_name`·`table_type_name`·`line_type_name`은 **SE37에서 확인한 실제 타입 이름으로 바꾸는 자리표시자**예요. Parameter 이름이 OUTPUT이라는 이유만으로 임의의 타입을 붙이지 마세요. Typing이 LIKE이면 참조하는 데이터 객체를 확인해 그 객체와 호환되는 타입을 준비합니다.',
        '`ANY`·`NUMERIC`·`ANY TABLE` 같은 Generic Type이면 그대로 복사해 일반 DATA 변수를 선언하는 것이 아닙니다. Function Module 문서와 사용 예를 읽고 허용되는 실제 값의 타입을 선택하세요. 숫자 결과는 필요한 소수 자릿수·범위, Table 결과는 행 타입·Table 종류·키도 확인합니다.'),
      { type: 'practice', title: 'Pattern 호출 전에 타입을 확인하고 연결하는 순서', steps: [
        { step: '1', action: 'Pattern → CALL FUNCTION → 대상 선택', detail: '이름을 입력하거나 F4로 찾아 호출문을 넣습니다. 입력·결과 Parameter 이름을 확인합니다.' },
        { step: '2', action: 'SE37 Interface → Typing · Associated Type 확인', detail: 'Import·Export·Changing·Tables 탭에서 방향과 타입을 확인합니다. 필요하면 타입 이름을 더블클릭해 SE11의 필드·행 타입까지 봅니다.' },
        { step: '3', action: '동작이 잘 모르겠으면 SE37에서 Test/Execute(F8)', detail: '수업의 계산용 Function Module UNIT_CONVERSION_SIMPLE처럼 데이터 변경이 없는 기능은 단독 테스트로 확인할 수 있습니다. Function Module 이름을 더블클릭해 SE37로 이동 → F8 → Interface에 맞는 실습 입력값을 채움 → 실행 → Export·Tables 결과와 Exceptions를 확인합니다. 화면의 값 하나인지 Table 결과인지도 직접 비교해 보세요.' },
        { step: '4', action: '선언부에 호환되는 변수 준비 → 호출문의 = 오른쪽에 연결', detail: '확인한 타입에 따라 값 하나, Work Area, Internal Table을 선언합니다. 입력 Parameter에는 보낼 값을, 결과 Parameter에는 받을 변수를 연결합니다.' },
        { step: '5', action: '호출 직후 예외 확인 → 성공한 결과만 사용', detail: 'Classic EXCEPTIONS 번호를 지정했다면 CALL FUNCTION 바로 다음에서 sy-subrc를 확인합니다. Class-Based Exception 방식이면 해당 예외를 TRY·CATCH로 처리합니다. 실패했는데 결과 변수의 값을 정상 결과로 사용하지 않습니다.' }
      ] },
      text('값을 계산하는 흐름 안에서 이 절차를 보려면 [[abap-thinking-flow|Function Module 계산 · 타입 확인과 변수 선언]]으로 이동하세요. 선언 모양은 [[unit-05|Internal Table 타입과 변수 선언]], 타입 정의는 [[bc430-02|ABAP Dictionary Data Types]], 예외 구분은 [[unit-03|예외와 반환 코드]]와 이어집니다.')
    )
  ], '11/16 · 11/17', [
    ['`ZABAP_F##_08`', 'ABAP Subroutine'],
    ['`ZABAP_F##_09`', 'ABAP Subroutine Parameters'],
    ['`ZABAP_F##_10`', 'ABAP Function Module'],
    ['`ZBC400_F##_SUBROUTINE`', 'Program ZBC400_F##_SUBROUTINE'],
    ['`ZBC400_F##_FUNCTION_MODULE`', 'Function Module 실습 1'],
    ['`ZBC400_F##_FUNCTION_MODULE_2`', 'Function Module 실습 2']
  ]);

  put('abap-bapi', 'BAPI와 RFC', '원격 호출 기술인 RFC와 업무 API인 BAPI를 구분합니다.', ['BAPI', 'RFC', 'RETURN'], [
    section('BAPI와 RFC의 관계',
      text('RFC(Remote Function Call)는 SAP 시스템 간 또는 외부 시스템과 함수 호출을 주고받는 통신 기술입니다. **BAPI(Business Application Programming Interface)**는 SAP의 업무 객체를 외부·내부에서 표준화된 방식으로 다룰 수 있게 제공하는 API이며, **BOR(Business Object Repository)**에 등록된 Business Object의 Method를 `Remote-Enabled Function Module`로 구현합니다. 모든 RFC Function Module이 BAPI인 것은 아닙니다.',
        '표준 BAPI 목록과 인터페이스·문서는 **`T-Code: BAPI` (BAPI Explorer)**에서 업무 영역별로 탐색할 수 있습니다.'),
      table(['표준 BAPI Method', '대표 역할'], [
        ['`GetList` / `GetDetail`', '업무 객체 목록 조회 / 단건 상세 정보 조회'],
        ['`Create` / `Change` / `Delete` / `Cancel`', '업무 데이터 신규 생성 / 수정 / 삭제 / 취소'],
        ['`AddItem` / `RemoveItem`', '전표·주문 등 하위 항목(Item) 추가 및 제거']
      ])),
    section('입출력과 오류 처리',
      text('BAPI는 화면 없이 외부 시스템이나 배치에서도 안전하게 호출될 수 있도록 아래 4가지 설계 제약을 따릅니다.'),
      table(['BAPI 설계 제약', '설명'], [
        ['`Remote-Enabled Module` 속성', '원격 호출(RFC)이 가능하도록 Function Module Attributes에서 반드시 체크해야 합니다.'],
        ['`Pass by Value` 필수', '원격 시스템과 메모리를 공유할 수 없으므로 모든 파라미터는 참조 전달이 아닌 값 전달(`Pass Value`)로 정의합니다.'],
        ['화면 · 팝업 출력 금지', '`WRITE`, `CALL SCREEN`, Dialog 팝업이나 `MESSAGE` 중단 대신 호출자에게 결과 데이터만 반환합니다.'],
        ['`RETURN` 파라미터로 오류 전달', 'Classic `EXCEPTIONS`를 사용하지 않고 `BAPIRET2` 구조 또는 테이블(`RETURN`)의 `TYPE`(`S`/`E`/`W`/`I`/`A`)과 메시지로 결과를 알립니다.']
      ]),
      text('변경 BAPI의 커밋·롤백 책임은 개별 BAPI 문서(`BAPI_TRANSACTION_COMMIT` / `BAPI_TRANSACTION_ROLLBACK` 호출 필요 여부)를 확인해야 합니다. 호출 성공 여부만 보고 저장 완료라고 판단하지 않습니다.'))
  ], '11/17');

  put('abap-objects', 'Class와 Method', 'Class 자체의 Static Method와 객체의 Instance Method를 구분합니다.', ['Global Class', 'Local Class', 'Static Method', 'Instance Method', '정적 메서드', '인스턴스 메서드', '참조 변수', 'TYPE REF TO'], [
    section('Global Class와 Local Class', text('Global Class는 저장소 객체로 관리하며 SE24에서 확인할 수 있습니다. Local Class는 Program 안에 정의합니다. Class는 속성과 Method를 함께 묶는 단위입니다.'),
      {
        type: 'practice',
        title: 'SE24에서 Global Class · Method 만드는 법',
        steps: [
          { step: '1', action: 'SE24 실행 → ZCL_/YCL_ 이름 입력 후 Create → Class', detail: 'T-Code SE24(Class Builder)에서 ZCL_ 또는 YCL_로 시작하는 이름을 입력하고 Create → Object Type에서 Class를 선택합니다.' },
          { step: '2', action: 'Description · Instantiation 확인 후 Package · CTS 저장', detail: '설명을 적고 Instantiation(일반적으로 Public)을 확인한 뒤 Package와 Change Request에 저장합니다.' },
          { step: '3', action: 'Attributes / Methods 탭에서 멤버와 Level · Visibility 정의', detail: 'Methods 탭에 Method 이름을 적고 Level(Instance Method / Static Method)과 Visibility(Public / Protected / Private)를 설정합니다.' },
          { step: '4', action: 'Parameters 버튼으로 매개변수 정의 후 Method 구현', detail: 'Method 행을 선택한 채 Parameters 버튼을 눌러 Importing / Exporting / Changing / Returning 파라미터를 지정한 뒤, Method 이름을 더블클릭해 로직을 작성합니다.' },
          { step: '5', action: 'Activate (Ctrl + F3) 후 F8 테스트', detail: 'Class 전체를 활성화하고 F8로 Static Method 또는 Instance 생성 후 Method 동작을 바로 검증합니다.' }
        ]
      }
    ),
    section('Static 호출과 Instance 호출', table(['종류', '표기', '특징'], [
      ['Static Method', 'Class명=>Method명( )', '객체 생성 없이 Class에 호출'], ['Instance Method', '참조변수->Method명( )', '생성된 객체를 참조하여 호출']
    ]), text('TYPE REF TO는 객체 참조를 보관할 변수를 선언합니다. 선언만으로 객체가 생기지는 않으며 CREATE OBJECT 또는 NEW로 생성합니다.'), code('Local Class의 Instance Method', `REPORT zabap_f##_##.
CLASS lcl_greeter DEFINITION.
  PUBLIC SECTION.
    METHODS greet.
ENDCLASS.
CLASS lcl_greeter IMPLEMENTATION.
  METHOD greet.
    WRITE / 'Hello ABAP'.
  ENDMETHOD.
ENDCLASS.
START-OF-SELECTION.
  DATA lo_greeter TYPE REF TO lcl_greeter.
  CREATE OBJECT lo_greeter.
  lo_greeter->greet( ).`))
  ], '11/17');

  put('abap-program-types', 'Program 종류와 Include', '실행 가능한 Report와 다른 Program에 포함되는 소스 단위를 구분합니다.', ['Include Program', 'Include 프로그램', '리포트 프로그램', 'Module Pool'], [
    section('Program과 저장소 객체', table(['종류 (Program Type)', 'Screen 보유', '역할'], [
      ['Executable Program / Report (`Type 1`)', '가능', 'Selection Screen과 이벤트를 사용해 실행·출력'],
      ['Module Pool (`Type M`)', '가능', '클래식 Dynpro 화면(`SE51`)과 대화형 흐름(`PBO`/`PAI`) 처리'],
      ['Function Group / Function Pool (`Type F`)', '가능', 'Function Group의 런타임 Program'],
      ['Class Pool (`Type K`)', '불가', 'Global Class의 런타임 Program'],
      ['Interface Pool (`Type J`)', '불가', 'Global Interface의 런타임 Program'],
      ['Include Program (`Type I`)', '불가', '다른 Program에 포함되는 소스. 독립 실행 대상이 아님']
    ]), text('“Screen”은 화면 객체를, “OOP”는 객체지향 프로그래밍 방식을 가리킵니다. ABAP Program 유형 중 **Screen(Dynpro)을 가질 수 있는 유형은 `Type 1` · `Type M` · `Type F` 3가지뿐**이며 `Type J` · `Type K` · `Type I`는 Screen을 가질 수 없습니다. 자세한 Screen Program 구성은 [[bc410-01|BC410 Unit 1]] · [[screen-program-structure|Screen Program 구조]]에서 이어서 보세요.')),
    section('Include와 모듈화', text('Include는 소스를 나누는 수단입니다. Include 자체가 별도 매개변수나 호출 경계를 만드는 함수는 아닙니다. 동작 단위의 재사용은 Subroutine·Function Module·Method와 구분해서 설계합니다.'))
  ], '11/17');

  // 11/18: retain earlier sections so their curated daily pages stay unchanged.
  raw['abap-objects'].sections.splice(-1, 1,
    section('Local Class의 정의와 구현', text('12번 Program 필기: DEFINITION에서 속성과 Method의 인터페이스를 선언하고 IMPLEMENTATION에서 Method의 동작을 작성합니다. 속성만 선언하고 구현할 Method가 없다면 구현부를 생략할 수 있습니다.', '접근 영역은 PUBLIC → PROTECTED → PRIVATE 순서입니다. 수업에서는 PUBLIC과 PRIVATE를 사용했지만 영역이 두 종류뿐인 것은 아닙니다. CLASS-METHODS는 Static Method, METHODS는 Instance Method 선언입니다.'),
      code('Local Class의 Static Method', `REPORT zabap_f##_##.
CLASS lcl_calculator DEFINITION.
  PUBLIC SECTION.
    CLASS-METHODS double
      IMPORTING iv_number TYPE i
      RETURNING VALUE(rv_result) TYPE i.
  PRIVATE SECTION.
    CONSTANTS c_factor TYPE i VALUE 2.
ENDCLASS.

CLASS lcl_calculator IMPLEMENTATION.
  METHOD double.
    rv_result = iv_number * c_factor.
  ENDMETHOD.
ENDCLASS.

START-OF-SELECTION.
  DATA lv_result TYPE i.
  lv_result = lcl_calculator=>double( iv_number = 5 ).
  WRITE / lv_result.`), text('Class 외부에서는 공개된 double Method를 호출하고, PRIVATE 영역의 c_factor는 Class 내부에서 사용합니다. 호출 방식은 [[unit-04|Unit 4 · ABAP 모듈화 기법]]의 Subroutine·Function Module과 비교해 보세요.')),
    source('11/17 · 11/18', [
      ['`ZABAP_F##_11`', 'ABAP Call Class Method'],
      ['`ZABAP_F##_12`', 'ABAP Local Class'],
      ['`ZBC400_F##_GLOBAL_CLASS_1`', 'Global Class 실습 1'],
      ['`ZBC400_F##_GLOBAL_CLASS_2`', 'Global Class 실습 2']
    ]));

  raw['abap-types'].aliases.push('구조체', 'Structure', 'MOVE-CORRESPONDING');
  const typeSource = raw['abap-types'].sections.pop();
  raw['abap-types'].sections.push(
    section('Structure 선언과 컴포넌트', text('Structure는 서로 다른 타입의 컴포넌트를 하나로 묶습니다. ABAP Dictionary의 글로벌 구조를 참조하거나 Program 안에서 TYPES로 로컬 Structure Type을 정의할 수 있습니다.', 'ts_는 Structure Type, gs_는 Structure Variable에 붙인 학습용 명명 관례입니다. 필드에 접근할 때는 Structure Variable-컴포넌트 형식을 사용합니다. 구조 하나는 한 건의 데이터를, [[unit-05|Internal Table]]은 여러 행을 담습니다.'),
      code('Structure Type과 Structure Variable', `TYPES: BEGIN OF ts_carrier,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
       END OF ts_carrier.
DATA gs_carrier TYPE ts_carrier.
DATA lv_carrname TYPE ts_carrier-carrname.

gs_carrier-carrid = 'LH'.
gs_carrier-carrname = 'Lufthansa'.
lv_carrname = gs_carrier-carrname.
WRITE: / gs_carrier-carrid, gs_carrier-carrname, / lv_carrname.`), text('TYPE ts_carrier-carrname은 Structure Type의 컴포넌트 타입을 참조합니다. ABAP Dictionary의 구조·테이블 필드도 TYPE scarr-carrid, TYPE spfli-connid처럼 글로벌타입-필드명으로 참조할 수 있습니다. 기존 변수의 컴포넌트를 기준으로 선언할 때는 LIKE gs_carrier-carrname을 사용합니다.',
      '참고(`ZABAP_F##_21`): `DATA: BEGIN OF gs_data, carrid TYPE sbook-carrid, connid TYPE sbook-connid, fldate TYPE sbook-fldate, END OF gs_data.`처럼 `TYPES` 없이 Work Area를 바로 선언할 수 있으며, 포함된 모든 컴포넌트가 문자형(`CHAR`/`NUMC`/`DATS` 등 Character-like)이면 하이픈(`-`) 없이 `WRITE gs_data.`로 한 줄에 연속 출력할 수 있습니다.')),
    section('Structure 간 MOVE-CORRESPONDING', text('이름이 같은 컴포넌트끼리 값을 전달합니다. 이름이 다른 대상 컴포넌트는 그대로 남으며, 같은 이름이어도 타입이 다르면 변환 가능 여부를 확인해야 합니다.'),
      code('같은 이름의 필드만 복사', `TYPES: BEGIN OF ts_spfli,
         carrid   TYPE spfli-carrid,
         connid   TYPE spfli-connid,
         cityfrom TYPE spfli-cityfrom,
       END OF ts_spfli,
       BEGIN OF ts_flight,
         carrid   TYPE sflight-carrid,
         connid   TYPE sflight-connid,
         seatsocc TYPE sflight-seatsocc,
       END OF ts_flight.
DATA gs_spfli  TYPE ts_spfli.
DATA gs_flight TYPE ts_flight.
gs_spfli-carrid   = 'LH'.
gs_spfli-connid   = '0400'.
gs_spfli-cityfrom = 'FRANKFURT'.
gs_flight-seatsocc = 320.

MOVE-CORRESPONDING gs_spfli TO gs_flight.
WRITE: / gs_flight-carrid, gs_flight-connid, gs_flight-seatsocc.`)));
  typeSource.blocks[0].paragraphs[0] = typeSource.blocks[0].paragraphs[0].replace('11/12.', '11/12 · 11/18.');
  raw['abap-types'].sections.push(typeSource);

  put('abap-data-report', '데이터 처리와 Report', 'Structure를 행 타입으로 사용하는 Internal Table과 Classic ABAP Report의 Selection Screen·처리 순서를 정리합니다.', ['내부 테이블', 'Internal Table', 'STANDARD TABLE', 'SORTED TABLE', 'HASHED TABLE', 'Header Line', 'OCCURS', 'Classic ABAP Report', 'Selection Screen', 'SELECT-OPTIONS', 'INITIALIZATION', 'AT SELECTION-SCREEN', 'START-OF-SELECTION', 'cl_demo_output'], [
    section('Internal Table의 종류와 접근', text('14번 Program 필기: Internal Table은 Program 실행 중 여러 행을 메모리에 보관합니다. 데이터베이스 테이블에 저장하는 것과는 다릅니다. 아래는 기본 키와 기본 인덱스를 기준으로 한 비교입니다.'), table(['구분', 'STANDARD TABLE', 'SORTED TABLE', 'HASHED TABLE'], [
      ['분류', 'Index Table', 'Index Table', 'Hashed Table'],
      ['인덱스 접근', '가능', '가능', '기본 인덱스 없음'],
      ['키 접근', '가능', '가능', '가능'],
      ['기본 키 중복', 'NON-UNIQUE', 'UNIQUE / NON-UNIQUE', 'UNIQUE'],
      ['행 관리', '추가된 순서, SORT로 정렬 가능', '키 순서로 자동 정렬', '키의 해시로 관리']
    ]), text("INDEX 2는 두 번째 행에 접근한다는 뜻입니다. 열 번호가 아닙니다. 키 접근은 carrid = 'LH'처럼 필드 값으로 행을 찾습니다. 보조 키는 이후 학습 범위로 남겨 둡니다.")),
    section('Internal Table 타입과 변수 선언', text('선언할 때는 **① 무엇을 기준으로 할지 → ② 그 기준으로 무엇을 만들지** 순서로 생각하면 돼요. `TYPES`는 타입을 정의하고, `DATA`는 그 타입에 맞는 값을 담을 변수를 만들어요.'),
      {
        type: 'callout', style: 'point', title: '선언 방법별 비교',
        body: '**TYPE = 기준 타입과 같은 타입으로 선언한다.** 기준이 [[abap-types|Structure]]이면 Work Area가 되고, 기준이 Table Type이면 Internal Table이 돼요. **TYPE 자체가 한 행을 뜻하는 것은 아니에요.**'
      },
      text('**① 기준이 타입인가요, 변수인가요?**', '`ts_flight`처럼 TYPES로 정의한 타입이나 ABAP Dictionary의 타입을 기준으로 하면 **TYPE**을 써요. `gs_flight`·`gt_flights`처럼 DATA로 이미 선언한 변수를 기준으로 하면 **LIKE**를 써요. 이름의 접두어만 보지 말고 실제 선언을 확인하세요.'),
      text('**② 그대로 쓸까요, 여러 행으로 만들까요, 한 행 타입만 쓸까요?**'),
      table(['만들고 싶은 것', 'TYPE을 쓸 때', '이렇게 읽어요'], [
        ['기준 타입 그대로', '<code>TYPE 기준타입</code>', '기준 타입과 같은 타입으로 선언한다.<br>Structure → Work Area<br>Table Type → Internal Table'],
        ['한 행 타입으로 여러 행을 담는 Internal Table', '<code>TYPE <mark class="declaration-modifier">TABLE OF</mark> 행타입</code>', '이 타입을 한 행의 타입으로 쓰는 Internal Table을 선언한다.<br>예: Structure → Internal Table'],
        ['Table Type에서 한 행의 타입만 사용하는 Work Area', '<code>TYPE <mark class="declaration-modifier">LINE OF</mark> Table타입</code>', '이 Table Type의 한 행과 같은 타입으로 선언한다.<br>Table Type → Work Area']
      ]),
      text('**이미 선언한 변수가 기준이면 TYPE 자리에 LIKE를 써요.** 같은 타입의 새 변수는 `LIKE`, Work Area를 기준으로 Internal Table을 만들면 `LIKE TABLE OF`, Internal Table을 기준으로 Work Area를 만들면 `LIKE LINE OF`예요.'),
      code('Structure 하나를 기준으로 읽어 보기', `*ts_flight는 아래에서 정의하는 Structure Type
*같은 타입의 Work Area를 만든다
DATA gs_flight TYPE ts_flight.

*ts_flight를 한 행 타입으로 쓰는 Internal Table을 만든다
DATA gt_flights TYPE TABLE OF ts_flight.

*이미 선언한 gt_flights의 한 행 타입으로 새 Work Area를 만든다
DATA gs_flight2 LIKE LINE OF gt_flights.`),
      text('**Table Type은 이미 여러 행을 담는 타입이에요.** 그래서 `DATA gt_flights TYPE bc400_t_flights.`처럼 TYPE만 쓰면 돼요. 같은 모양의 Internal Table을 만들려는 경우에는 TABLE OF를 더 붙이지 않아요.', '**LINE OF는 첫 번째 행의 값을 읽는 문장이 아니에요.** 아직 Table에 데이터가 없어도 한 행의 타입을 기준으로 Work Area를 선언할 수 있어요. 값이 담기는 모습은 [[abap-thinking-flow|Internal Table 구조]]에서 확인할 수 있어요.'),
      text('**먼저 준비할 Local Type**', '아래 표는 `bc400_t_flights`·`bc400_s_flight`와 S_* Data Element가 있는 수업 실습 시스템을 기준으로 합니다. Local Type `ts_flight`와 `tt_flights`는 먼저 아래처럼 정의합니다.'),
      code('비교 예제의 Local Type 선언', `*로컬 스트럭쳐 선언
TYPES: BEGIN OF ts_flight,
         carrid     TYPE s_carr_id,
         connid     TYPE s_conn_id,
         fldate     TYPE s_date,
         seatsmax   TYPE s_seatsmax,
         seatsocc   TYPE s_seatsocc,
         percentage TYPE p LENGTH 3 DECIMALS 2,
       END OF ts_flight.

*structure를 이용한 로컬 table type 선언
TYPES tt_flights TYPE TABLE OF bc400_s_flight
                 WITH NON-UNIQUE KEY carrid connid fldate.`),
      text('**1. Internal Table 선언 · 기준별 2가지**', '참조할 타입이 Table Type이면 **TYPE**, 한 행을 정의한 Structure이면 **TYPE TABLE OF**를 써요. 각 행의 두 코드는 같은 선언 방법을 서로 다른 타입에 적용한 예시예요.'),
      table(['기준이 되는 타입', '선언 코드', '만들어지는 변수'], [
        ['<span data-no-autolink>Table Type<br><strong>TYPE</strong></span>', '<code>DATA gt_flights TYPE bc400_t_flights.</code><br><code>DATA lt_flights1 TYPE tt_flights.</code>', '여러 행을 담는 Internal Table'],
        ['<span data-no-autolink>Structure<br><strong>TYPE TABLE OF</strong></span>', '<code>DATA lt_flights2 TYPE <mark class="declaration-modifier">TABLE OF</mark> bc400_s_flight.</code><br><code>DATA lt_flights3 TYPE <mark class="declaration-modifier">TABLE OF</mark> ts_flight.</code>', '여러 행을 담는 Internal Table']
      ]),
      text('**2. Work Area 선언 · 기준별 2가지**', '참조할 타입이 Table Type이면 **TYPE LINE OF**로 한 행의 타입을 가져와요. Structure이면 **TYPE**으로 바로 참조해요. 두 방법 모두 한 행의 값을 담는 Work Area 변수를 만들어요.'),
      table(['기준이 되는 타입', '선언 코드', '만들어지는 변수'], [
        ['<span data-no-autolink>Table Type<br><strong>TYPE LINE OF</strong></span>', '<code>DATA gs_itab3 TYPE <mark class="declaration-modifier">LINE OF</mark> bc400_t_flights.</code><br><code>DATA gs_itab4 TYPE <mark class="declaration-modifier">LINE OF</mark> tt_flights.</code>', '한 행의 값을 담는 Work Area'],
        ['<span data-no-autolink>Structure<br><strong>TYPE</strong></span>', '<code>DATA gs_itab1 TYPE bc400_s_flight.</code><br><code>DATA gs_itab2 TYPE ts_flight.</code>', '한 행의 값을 담는 Work Area']
      ]),
      text('**3. 변수를 기준으로 선언 · 2가지**', '위에서 만든 변수를 기준으로 할 때는 **LIKE**를 사용합니다. Internal Table → Work Area는 **LIKE LINE OF**, Work Area → Internal Table은 **LIKE TABLE OF**입니다.'),
      table(['기준이 되는 변수', '선언 코드', '결과'], [
        ['<span data-no-autolink>Internal Table<br><code>gt_flights</code></span>', '<code>DATA gs_itab5 LIKE <mark class="declaration-modifier">LINE OF</mark> gt_flights.</code>', '`gs_itab5`<br>Work Area'],
        ['<span data-no-autolink>Work Area<br><code>gs_itab1</code></span>', '<code>DATA lt_flights4 LIKE <mark class="declaration-modifier">TABLE OF</mark> gs_itab1.</code>', '`lt_flights4`<br>Internal Table']
      ]),
      text('위 선언들은 타입을 참조해 새 변수를 만듭니다. **기존 변수의 값이나 Table의 행을 복사하는 문장이 아닙니다.** Internal Table은 비어 있고 Work Area는 초기값으로 만들어집니다.'),
      code('행 타입과 세 가지 테이블 선언', `TYPES: BEGIN OF ts_spfli,
         carrid   TYPE spfli-carrid,
         connid   TYPE spfli-connid,
         cityfrom TYPE spfli-cityfrom,
         fltime   TYPE spfli-fltime,
       END OF ts_spfli.
TYPES tt_spfli TYPE STANDARD TABLE OF ts_spfli
               WITH NON-UNIQUE KEY carrid connid.
DATA gt_spfli  TYPE tt_spfli.
DATA gs_spfli  TYPE ts_spfli.
DATA gt_sorted TYPE SORTED TABLE OF ts_spfli
               WITH UNIQUE KEY carrid connid.
DATA gt_hashed TYPE HASHED TABLE OF ts_spfli
               WITH UNIQUE KEY carrid connid.`),
      text('STANDARD TABLE은 TABLE로 줄여 쓸 수 있습니다. 구조 행 타입에 기본 키(DEFAULT KEY)를 쓰면 문자형·바이트형 컴포넌트가 키에 포함됩니다. NUMC도 숫자 계산 타입이 아닌 문자형입니다. 예제처럼 필요한 키를 명시하면 의도를 쉽게 파악할 수 있습니다.')),
    section('행 추가·조회·수정·삭제', table(['문장', '역할'], [
      ['APPEND ... TO', 'Standard Table의 끝에 행 추가'],
      ['INSERT ... INTO TABLE', '테이블 종류와 키 규칙에 따라 행 추가'],
      ['COLLECT ... INTO', 'Primary Key가 같은 행이 있으면 키가 아닌 숫자형 컬럼을 합산하고, 없으면 새 행 추가'],
      ['READ TABLE ... INTO', '조건에 맞는 행을 Work Area에 복사 (`WITH KEY` / `WITH TABLE KEY` / `INDEX n`)'],
      ['LOOP AT ... FROM n TO m / WHERE ...', '인덱스 범위(`FROM 2 TO 4`, `FROM 3`, `TO 3`) 또는 조건(`WHERE`)에 맞는 행만 순회'],
      ['MODIFY ... FROM ... TRANSPORTING', '지정한 컬럼만 선택적으로 수정 (`MODIFY gt_tab FROM gs_wa INDEX sy-tabix TRANSPORTING fltime.`)'],
      ['DELETE TABLE ... WITH TABLE KEY', '기본 키로 찾은 행 삭제 (조건 일괄 삭제는 `DELETE gt_tab WHERE ...`)']
    ]), text('INSERT INTO TABLE을 항상 특정 위치에 넣는 명령이라고 생각하지 마세요. Index Table에서 위치를 지정하는 형식은 INSERT ... INTO ... INDEX n입니다. Sorted Table은 정렬 순서를 지켜야 합니다. READ TABLE 후에는 [[abap-loops|sy-subrc]]를 확인합니다.',
      '**`COLLECT` 사용 시 핵심 조건**: `COLLECT gs_wa INTO gt_tab.`은 Internal Table의 **Primary Key**로 같은 행을 찾습니다. 키가 아닌 나머지 모든 필드는 숫자형이어야 하며, 같은 키의 행이 있으면 해당 숫자들을 누적 합산합니다. `WITH DEFAULT KEY`를 쓰거나 Standard Table에서 키를 생략한 경우에는 Standard Key에 문자형·바이트형 컴포넌트가 포함됩니다. 직접 지정한 키가 있다면 그 키를 기준으로 집계합니다. `APPEND`와 섞어 쓰지 말고 `COLLECT` 전용으로 집계 테이블을 채우는 것이 안전합니다.'),
      { type: 'callout', style: 'tip', title: 'LOOP AT ... WHERE로 조건에 맞는 행만 반복',
        body: 'DB에서 가져와 계산용 Internal Table에 담아 둔 행 중, 필요한 행만 처리하려면 LOOP AT 문에 WHERE를 붙여요. 조건에 맞는 행마다 LOOP 본문이 실행되고, 맞는 행이 없으면 본문을 실행하지 않아요. Internal Table의 나머지 행을 삭제하거나 DB를 다시 조회하는 문장은 아닙니다.' },
      table(['조건을 적용할 위치', '구문', '어느 데이터를 대상으로 하나요?'], [
        ['DB에서 가져올 때', '[[unit-06|`SELECT ... WHERE`]]', 'DB Table에서 조건에 맞는 행을 가져와 계산용 Internal Table에 담아요.'],
        ['가져온 여러 행을 반복할 때', '`LOOP AT ... INTO ... WHERE ...`', '이미 메모리에 있는 계산용 Internal Table에서 조건에 맞는 행마다 본문을 실행해요.'],
        ['가져온 행 중 한 건이 필요할 때', '`READ TABLE ... WITH KEY ...`', 'Internal Table에서 조건에 맞는 한 행을 찾아요. 바로 SY-SUBRC를 확인해요.']
      ]),
      code('LOOP AT WHERE로 항공사에 맞는 행만 반복', `LOOP AT gt_spfli INTO gs_spfli WHERE carrid = 'LH'.
  WRITE: / gs_spfli-carrid, gs_spfli-connid, gs_spfli-fltime.
ENDLOOP.`),
      text('위 코드는 이미 채워진 `gt_spfli` 중 `CARRID`가 `LH`인 행만 `gs_spfli`로 읽어요. `WHERE carrid`의 `carrid`는 **gt_spfli에서 검사할 행의 필드**이고, 비교할 값은 상수뿐 아니라 검색조건 변수나 바깥 LOOP의 Work Area 필드도 사용할 수 있어요. WHERE는 LOOP 본문 안이 아니라 **LOOP AT 문에** 붙입니다.',
        '예를 들어 출력용 `gs_output`에 현재 고객 ID가 있고 계산용 `gt_data`에 예약들이 있으면, `LOOP AT gt_data INTO gs_data WHERE id = gs_output-id.`로 그 고객의 예약만 반복할 수 있어요. 반면 [[exam-2026-11-30-2|11/30 Exam 1-2]]는 조회한 모든 예약을 한 번씩 읽고 COLLECT가 고객별로 모으므로 그 LOOP에 고객별 WHERE를 추가할 필요가 없어요. **모든 LOOP에 WHERE가 필수인 것은 아닙니다.** [[abap-thinking-flow|여러 건 합치기]]에서 현재 출력 행과 계산용 테이블을 연결하는 과정을 비교하세요.'),
      code('Internal Table 조작 전체 예제', `REPORT zabap_f##_##.
TYPES: BEGIN OF ts_spfli,
         carrid   TYPE spfli-carrid,
         connid   TYPE spfli-connid,
         cityfrom TYPE spfli-cityfrom,
         fltime   TYPE spfli-fltime,
       END OF ts_spfli.
DATA gt_spfli TYPE STANDARD TABLE OF ts_spfli
              WITH NON-UNIQUE KEY carrid connid.
DATA gs_spfli TYPE ts_spfli.

gs_spfli-carrid   = 'LH'.
gs_spfli-connid   = '0400'.
gs_spfli-cityfrom = 'FRANKFURT'.
gs_spfli-fltime   = 545.
APPEND gs_spfli TO gt_spfli.

gs_spfli-carrid   = 'AA'.
gs_spfli-connid   = '0017'.
gs_spfli-cityfrom = 'NEW YORK'.
gs_spfli-fltime   = 361.
INSERT gs_spfli INTO TABLE gt_spfli.

READ TABLE gt_spfli INTO gs_spfli WITH KEY carrid = 'LH' connid = '0400'.
IF sy-subrc = 0.
  gs_spfli-fltime = 560.
  MODIFY TABLE gt_spfli FROM gs_spfli.
ENDIF.

DELETE TABLE gt_spfli WITH TABLE KEY carrid = 'AA' connid = '0017'.
LOOP AT gt_spfli INTO gs_spfli.
  WRITE: / gs_spfli-carrid, gs_spfli-connid, gs_spfli-cityfrom, gs_spfli-fltime.
ENDLOOP.`),
      code('COLLECT로 항공사별 점유 좌석 합계 집계', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_sum,
         carrid   TYPE sflight-carrid,
         seatsocc TYPE i,
       END OF ts_sum.

DATA: gt_sum TYPE STANDARD TABLE OF ts_sum,
      gs_sum TYPE ts_sum.

START-OF-SELECTION.
  gs_sum-carrid   = 'LH'.
  gs_sum-seatsocc = 120.
  COLLECT gs_sum INTO gt_sum.

  gs_sum-carrid   = 'AA'.
  gs_sum-seatsocc = 95.
  COLLECT gs_sum INTO gt_sum.

  gs_sum-carrid   = 'LH'.
  gs_sum-seatsocc = 80.
  COLLECT gs_sum INTO gt_sum.  " LH 행의 seatsocc가 120 + 80 = 200으로 자동 합산

  LOOP AT gt_sum INTO gs_sum.
    WRITE: / gs_sum-carrid, gs_sum-seatsocc.
  ENDLOOP.`), text('앞의 gt_spfli 예제는 carrid와 connid를 키로 사용합니다. 키가 중복되면 MODIFY TABLE은 일치하는 첫 행을 바꿉니다. 여러 행을 조건으로 지울 때는 DELETE gt_spfli WHERE fltime < 300.처럼 WHERE를 사용합니다. COLLECT 예제의 gt_sum은 Standard Key인 carrid로 항공사를 묶고 seatsocc를 더합니다.')),
    { title: 'VALUE #( )로 여러 행 한 번에 넣기 (New Syntax)', aliases: ['VALUE #( )', 'VALUE #', 'VALUE #( BASE )'], blocks: [
      text('**`VALUE #( )`는 Internal Table에 넣을 행을 한 문장에 모두 적는 New Syntax예요.** 바깥 괄호가 Internal Table 전체이고, 안쪽 괄호 하나가 한 행이에요. ABAP 7.40부터 사용할 수 있어요.'),
      code('VALUE #( ) 기본 형태', `<Internal Table> = VALUE #(
  ( <FIELD1> = <값> <FIELD2> = <값> )
  ( <FIELD1> = <값> <FIELD2> = <값> )
).`),
      table(['비교', 'APPEND', 'VALUE #( )'], [
        ['행을 넣는 방법', 'Work Area에 값을 채우고 행마다 `APPEND` 실행', '안쪽 괄호에 행의 값을 바로 작성'],
        ['Work Area', '`APPEND gs_scarr TO gt_scarr.`처럼 쓰면 필요', '필요 없음'],
        ['기존 행', '유지하고 끝에 추가', '비우고 새로 채움. 유지하려면 `BASE` 사용'],
        ['어울리는 상황', 'LOOP 안에서 행을 하나씩 만들 때', '넣을 값이 정해진 행 여러 개를 한 번에 넣을 때']
      ]),
      { type: 'callout', style: 'warning', title: '기존 행은 지워져요',
        body: '`gt_scarr = VALUE #( … ).`는 기존 행을 모두 비우고 새로 채워요. 기존 행을 남기고 추가하려면 `VALUE #( BASE gt_scarr … )`로 쓰세요.' },
      code('VALUE #( )로 채우고 BASE로 추가하기', `REPORT zabap_f##_##.

DATA: gt_scarr TYPE STANDARD TABLE OF scarr,
      gs_scarr TYPE scarr.

START-OF-SELECTION.
  " 두 행을 한 번에 넣기
  gt_scarr = VALUE #(
    ( carrid = 'AA' carrname = 'American Airlines' )
    ( carrid = 'LH' carrname = 'Lufthansa' )
  ).

  " 기존 두 행을 유지하고 한 행 추가하기
  gt_scarr = VALUE #( BASE gt_scarr
    ( carrid = 'UA' carrname = 'United Airlines' )
  ).

  LOOP AT gt_scarr INTO gs_scarr.
    WRITE: / gs_scarr-carrid, gs_scarr-carrname.
  ENDLOOP.`),
      text('`#`은 왼쪽 변수의 Type을 그대로 쓴다는 뜻이에요. 위 예제에서는 `gt_scarr`의 Type을 사용해요. 필기에는 기본 형태만 있어 비교표, `BASE`, 실행 예제를 보완했어요. DB Table 조회에 쓰는 New Syntax는 [[abap-sql-guide|ABAP SQL 가이드]]에서 확인하세요.')
    ] },
    section('Internal Table 정렬', text('Standard Table에서 SORT로 행 순서를 바꿉니다. BY 뒤에는 정렬할 필드가 필요하며, SORT gt_spfli BY.처럼 비워 두면 안 됩니다. Sorted Table은 선언된 키 순서를 자동으로 유지합니다.'),
      code('비행시간 내림차순·항공사 오름차순', `SORT gt_spfli BY fltime DESCENDING
                 carrid ASCENDING.`), text('비행시간(fltime)이 긴 행이 먼저 오고, 비행시간이 같으면 항공사 코드(carrid) 오름차순으로 정렬됩니다. SORT gt_spfli.는 기본 키 기준 정렬이므로 여기서는 carrid와 connid를 기준으로 정렬합니다.')),
    section('CLEAR·REFRESH·FREE', table(['문장', '의미'], [
      ['CLEAR gs_spfli-fltime.', 'Structure의 한 필드를 초기값으로 변경'],
      ['CLEAR gs_spfli.', 'Structure 전체 필드를 초기값으로 변경'],
      ['CLEAR gt_spfli.', 'Header Line이 없는 Internal Table의 행을 모두 비움'],
      ['REFRESH gt_spfli.', '테이블 본문을 비우는 기존 문법'],
      ['FREE gt_spfli.', '행을 비우고 테이블 본문에 할당된 메모리도 해제']
    ]), text('CLEAR는 변수 선언 자체를 삭제하지 않습니다. 초기화한 Structure와 테이블은 다시 사용할 수 있습니다. 새 코드에서 Header Line 없는 테이블을 비울 때는 CLEAR를 사용할 수 있습니다.')),
    section('Header Line과 OCCURS — 기존 코드 읽기', text('15번 Program 필기: WITH HEADER LINE을 사용한 옛 문법에서는 테이블과 같은 이름의 Work Area가 함께 생깁니다. 문장에 따라 같은 이름이 Work Area 또는 본문을 가리켜 혼동하기 쉽습니다. 새 코드에서는 gs_ Work Area와 gt_ 테이블을 분리하세요.'),
      code('Header Line과 테이블 본문 구분', `REPORT zabap_f##_##.
DATA gt_scarr TYPE STANDARD TABLE OF scarr WITH HEADER LINE.
DATA gv_lines TYPE i.

gt_scarr-carrid   = 'LH'.       " Header Line에 값 대입
gt_scarr-carrname = 'Lufthansa'.
APPEND gt_scarr.                " Header Line을 본문에 추가
CLEAR gt_scarr.                 " Header Line만 초기화, 본문 1행 유지
DESCRIBE TABLE gt_scarr[] LINES gv_lines.
WRITE / gv_lines.
CLEAR gt_scarr[].               " 테이블 본문 초기화
DESCRIBE TABLE gt_scarr[] LINES gv_lines.
WRITE / gv_lines.`),
      text('OCCURS n은 과거 Internal Table 선언에서 초기 메모리 할당 규모를 지정하던 문법입니다. 최대 n건까지만 저장한다는 의미가 아니며 필요하면 테이블은 늘어납니다. 단순 Structure Type 선언에 저장 건수 제한으로 붙이지 않습니다. Header Line과 OCCURS는 기존 Standard ABAP 코드를 읽기 위한 내용입니다.')),
    section('Classic ABAP Report와 Selection Screen', text(
      'Classic ABAP Report는 실행 결과를 리스트(List) 형태로 출력하며, 실행 전 사용자 조건을 입력받는 **Selection Screen**을 제공합니다. Selection Screen은 **① Type Check**(타입 자동 검증), **② Complex Selections**(`=`, `≠`, `≤`, `≥`, 구간 `[]`, 제외 `][`), **③ Value Help (`F4`)**, **④ Variants**(자주 쓰는 조회 조건 저장), **⑤ Multi-lingual**(다국어 Selection Texts) 5가지 핵심 기능을 기본 지원합니다.',
      '입력 방식은 단일 값을 받는 Single Value(`PARAMETERS`)와 범위·복수 조건을 받는 Selection Condition(`SELECT-OPTIONS`)으로 구분합니다.'),
      table(['구분', '문장 예', 'Selection Screen 동작과 WHERE 절 사용'], [
        ['Single Value', 'PARAMETERS p_carr TYPE spfli-carrid.', 'Selection Screen에서 값 하나를 입력받아요. WHERE의 비교 방식은 검색 목적에 따라 정해요. 항공사 코드가 정확히 같아야 하면 `WHERE carrid = p_carr`, 이름 일부를 포함하는 행을 찾으면 `LIKE`와 검색 패턴을 사용해요.'],
        ['Selection Condition', 'SELECT-OPTIONS so_carr FOR gv_carrid.', '입력 칸 두 개(~부터·~까지)와 다중 선택 버튼, 비교 옵션(부호)을 제공합니다. WHERE 절 내에서 IN으로 사용합니다.']
      ]),
      {
        type: 'callout', style: 'tip', title: 'PARAMETERS라고 항상 = 또는 LIKE를 쓰는 것은 아니에요',
        body: 'PARAMETERS는 **입력값을 변수 하나에 받는 선언**이고, `=`와 `LIKE`는 **DB 필드와 입력값을 어떻게 비교할지 정하는 조건**이에요. 항공사 코드 `LH`와 정확히 같은 행은 `WHERE carrid = p_carr`로 찾아요. 이름 일부를 입력받는 `p_name`이 `Lufthansa`라면, 검색 변수 `gv_pattern`에 `%Lufthansa%`를 만든 뒤 `WHERE carrname LIKE gv_pattern`으로 포함 검색해요. `%`는 0글자 이상의 문자열을 뜻하며, LIKE가 자동으로 %를 붙여 주지는 않아요. 패턴 문법은 [[abap-sql-guide|WHERE 조건 · SELECT-OPTIONS · LIKE · NULL]], 입력값을 조건으로 바꾸는 순서는 [[abap-thinking-flow|검색조건 · Decision Tree]]에서 확인하세요.'
      },
      text('SELECT-OPTIONS so_carr FOR ...로 선언하면 so_carr는 Header Line과 Internal Table(Selection Table)을 함께 선언합니다. 내부적으로는 아래 4개 컬럼으로 구성됩니다.'),
      table(['Sign', 'Option', 'Low', 'High'], [
        ['I (포함) 또는 E (제외)', '부등호 · 비교 연산자 (EQ, NE, BT, CP, GT 등)', '~부터 (단일 값 또는 하한)', '~까지 (상한 값)']
      ]),
      text('FOR 뒤에는 타입 이름이 아니라 이미 선언된 데이터 객체(변수 또는 TABLES 선언 필드)를 지정합니다. 화면 입력을 비워 두면 WHERE ... IN so_carr 조건은 제한 없이 전체 데이터를 통과시킵니다.', 'Selection Screen에 변수명 대신 의미 있는 라벨(예: Airline, Flight Date)을 표시하려면 SE38 메뉴 `Goto → Text Elements → Selection Texts`에서 라벨을 입력하거나 `DDIC Ref.`를 체크한 뒤 활성화하세요. 또한 `SELECT-OPTIONS`를 `PERFORM` Subroutine으로 전달할 때는 헤더(`so_carr`)가 아니라 바디(`so_carr[]`)를 넘겨야 합니다([[basic-session-review|11/26 Basic Session]] 참고).'),
      code('SELECT-OPTIONS와 cl_demo_output 출력', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_conn,
         carrid   TYPE spfli-carrid,
         connid   TYPE spfli-connid,
         cityfrom TYPE spfli-cityfrom,
         cityto   TYPE spfli-cityto,
       END OF ts_conn.

DATA gv_carrid      TYPE spfli-carrid.
DATA gt_connections TYPE STANDARD TABLE OF ts_conn.

SELECT-OPTIONS so_carr FOR gv_carrid.

START-OF-SELECTION.
  SELECT carrid connid cityfrom cityto
    FROM spfli
    INTO TABLE gt_connections
    WHERE carrid IN so_carr.

  cl_demo_output=>display( gt_connections ).`),
      text('cl_demo_output=>display( gt_connections ).은 학습·테스트용으로 Internal Table을 빠르게 화면에 출력하는 Static Method입니다. 실무 조회 화면용 ALV와는 구분해서 사용하세요.')),
    section('Report 처리 순서', text('Classic ABAP Report는 REPORT 선언 이후 PARAMETERS·SELECT-OPTIONS·DATA 선언을 거쳐 아래 이벤트 순서대로 처리됩니다.'),
      table(['단계', '역할'], [
        ['1. 선언부 (REPORT · PARAMETERS · SELECT-OPTIONS · DATA)', 'Program 헤더, Selection Screen 입력 항목, 데이터 변수 선언'],
        ['2. INITIALIZATION', 'Selection Screen 표시 전 초기값 설정'],
        ['3. DISPLAY SELECTION SCREEN', 'Selection Screen 화면 표시 및 사용자 입력 대기'],
        ['4. AT SELECTION-SCREEN', 'Selection Screen 권한 체크 및 입력값 검증 등 체크 로직'],
        ['5. START-OF-SELECTION', '메인 처리 로직(이벤트를 생략한 실행 코드의 기본 위치). WRITE 출력은 List Buffer로 이동'],
        ['6. Display List Buffer as List', 'List Buffer에 모인 결과를 리스트 화면으로 표시']
      ]),
      code('Classic ABAP Report 이벤트 흐름', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_conn,
         carrid   TYPE spfli-carrid,
         connid   TYPE spfli-connid,
         cityfrom TYPE spfli-cityfrom,
         cityto   TYPE spfli-cityto,
       END OF ts_conn.

DATA gv_carrid      TYPE spfli-carrid.
DATA gt_connections TYPE STANDARD TABLE OF ts_conn.

SELECT-OPTIONS so_carr FOR gv_carrid.

INITIALIZATION.
  so_carr-sign   = 'I'.
  so_carr-option = 'EQ'.
  so_carr-low    = 'LH'.
  APPEND so_carr.

AT SELECTION-SCREEN.
  IF so_carr[] IS INITIAL.
    MESSAGE '항공사 조건을 입력해 주세요.' TYPE 'E'.
  ENDIF.

START-OF-SELECTION.
  SELECT carrid connid cityfrom cityto
    FROM spfli
    INTO TABLE gt_connections
    WHERE carrid IN so_carr.
  cl_demo_output=>display( gt_connections ).`),
      text('so_carr는 Header Line과 Internal Table 본문을 함께 가지므로 INITIALIZATION에서는 Header Line(so_carr-sign 등)에 값을 채운 뒤 APPEND so_carr.로 본문에 넣고, AT SELECTION-SCREEN에서는 본문이 비었는지 so_carr[] IS INITIAL로 검사합니다.',
        '**Event Block 구성**: 같은 Event Block을 하나의 Report에 여러 번 적는 문법은 허용되지만, 읽기 쉽도록 이벤트별 로직을 한곳에 모으는 것이 좋습니다. 서로 다른 이벤트는 소스 코드에 적은 위아래 순서가 아니라 SAP 런타임이 정한 이벤트 순서에 따라 실행됩니다.')),
    section('리스트 아이콘과 컬럼 서식 참고', text(
      '클래식 리스트 출력에 사용하는 SAP 아이콘 목록과 코드는 ICON 테이블(SE11 · SE16 조회)에서 확인할 수 있습니다.',
      '아이콘 출력과 컬럼 서식(색상·강조·정렬 등)을 적용한 Classic Report 구현 예시는 표준 데모/해답 Program인 BC400_RPS_REP_A에서 확인할 수 있습니다(SE38 · SE80 조회). 현재 실습 시스템 버전은 ABAP 7.5 기준입니다.')),
    section('이후 학습', text('DB에서 데이터를 읽고 변경하는 문법은 [[abap-open-sql|Open SQL]]에서, 전역 타입과 테이블 정의는 [[abap-dictionary|ABAP Dictionary]]에서 이어집니다. 이 문서는 11월 18일 Internal Table과 11월 20·23일 Classic ABAP Report 필기를 정리한 범위이며, ALV 화면 구성은 준비 중입니다.'))
  ], '11/18 · 11/20 · 11/23', [
    ['`ZABAP_F##_14`', 'ABAP Internal Table'],
    ['`ZABAP_F##_15`', 'ABAP Header Line'],
    ['`ZABAP_F##_16`', 'ABAP Internal table & Work area'],
    ['`ZABAP_F##_17`', 'ABAP Select-Options'],
    ['`ZBC400_F##_REP_A`', 'Report with Select-Options & Classic List (A)'],
    ['`ZBC400_F##_REP_B`', 'Template: Report with Select Options and Classic List (B)'],
    ['`ZBC430S_ITAB_SORTED`', 'Program SAPBC430S_ITAB_SORTED']
  ]);

  put('abap-open-sql', 'Open SQL', 'DB 테이블 조회부터 조건·집계·JOIN과 데이터 변경까지 정리합니다.',
    ['ABAP SQL', 'SELECT SINGLE', 'CORRESPONDING FIELDS', 'APPENDING TABLE', 'GROUP BY', 'HAVING', 'FOR ALL ENTRIES', 'OUTER JOIN'], [
    section('Open SQL과 Transparent Table', text(
      '11월 19일 필기의 SELECT·집계·조건·MODIFY 내용을 중심으로, JOIN·서브쿼리·트랜잭션 등 연결되는 내용을 보완했습니다. Open SQL은 현재 문서에서 ABAP SQL이라고도 부릅니다. ABAP Program의 DB 인터페이스를 통해 데이터베이스를 조회하고 변경합니다.',
      '예제는 수업 기준인 구문법(Classic Open SQL)으로 작성했습니다. 컬럼을 공백으로 구분하고, ABAP 변수 앞에 @를 붙이지 않으며, INTO 절을 FROM 뒤·WHERE 앞에 두고 TYPES/DATA로 변수를 먼저 선언합니다. SCARR·SPFLI·SFLIGHT는 교육용 항공 데이터가 설치된 환경을 전제로 하며, 현재 클라이언트에 데이터가 없으면 조회 결과가 비어 있을 수 있습니다.'),
      table(['구분', '의미', '예'], [
        ['Transparent Table', 'DDIC에서 정의하며 DB에 실제 행을 저장하는 테이블', 'SCARR'],
        ['행의 Structure Type', 'DB 테이블 이름을 TYPE 뒤에 쓰면 한 행의 구조로 사용', 'DATA gs_carrier TYPE scarr.'],
        ['Internal Table', 'Program 메모리에 여러 행을 보관하는 변수', 'DATA gt_carriers TYPE STANDARD TABLE OF scarr.']
      ]),
      {
        type: 'flow',
        caption: 'Open SQL 실행 경로 — Database Interface가 DB별 Native SQL로 변환',
        steps: [
          { badge: '1. ABAP', title: 'Open SQL 작성', desc: 'DB 종류에 독립적인 표준 문법으로 작성 (테이블·열 구분자는 `~`, 예: `spfli~carrid`).' },
          { badge: '2. DBI', title: 'Database Interface', desc: 'Table Buffer 활용 가능 여부를 먼저 판단하고, DB 조회가 필요하면 대상 DBMS의 Native SQL(구분자 `.`)로 변환.' },
          { badge: '3. Storage', title: 'Table Buffer / Database', desc: '버퍼 적중 시 Application Server 메모리에서 즉시 반환, 미적중·우회 시 DB 실행 결과를 반환.' }
        ]
      },
      text('Transparent Table 자체가 단순 Structure라는 뜻은 아닙니다. DB 테이블의 행 구조를 ABAP 변수의 타입으로 활용하는 것입니다. SELECT의 FROM은 DB 데이터 소스, INTO는 결과를 받을 ABAP 변수를 지정하며, 단일 변수 여러 개로 직접 받을 때는 `INTO (gv_max, gv_occ)`처럼 괄호로 묶습니다.')),
    section('SELECT 기본 구조와 호스트 변수', text(
      'SELECT는 열, FROM은 데이터 소스, INTO는 결과 저장 위치, WHERE는 행 조건입니다. 수업 기준 구문법(Classic Open SQL)에서는 SELECT 컬럼을 공백으로 구분하고, INTO 절을 FROM 뒤·WHERE 앞에 배치하며 ABAP 변수 앞에 @를 붙이지 않습니다. WHERE carrid = p_carr의 carrid는 DB 열이고 p_carr는 Program 변수입니다. 여기서 =는 대입이 아닌 비교입니다.',
      '결과를 받을 Structure나 Internal Table은 SELECT 전에 TYPES와 DATA로 미리 선언해 둡니다. 한 열은 단일 변수로, 여러 열은 Structure로, 여러 행은 Internal Table로 받을 수 있습니다.'),
      code('Open SQL 기본 조회', `REPORT zabap_f##_##.

PARAMETERS p_carr TYPE scarr-carrid DEFAULT 'LH'.

TYPES: BEGIN OF ts_carrier,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
         currcode TYPE scarr-currcode,
       END OF ts_carrier.

DATA: gt_carriers TYPE STANDARD TABLE OF ts_carrier,
      gs_carrier  TYPE ts_carrier.

START-OF-SELECTION.
  SELECT carrid carrname currcode
    FROM scarr
    INTO TABLE gt_carriers
    WHERE carrid = p_carr.

  IF sy-subrc = 0.
    LOOP AT gt_carriers INTO gs_carrier.
      WRITE: / gs_carrier-carrid,
               gs_carrier-carrname, gs_carrier-currcode.
    ENDLOOP.
  ELSE.
    WRITE / '조회 결과가 없습니다.'.
  ENDIF.`), text('sy-subrc는 후속 문장으로 바뀔 수 있으므로 조회 직후 확인합니다. 클라이언트 종속 테이블은 일반 Open SQL에서 현재 클라이언트로 자동 제한됩니다. 이것이 업무 권한 검사까지 대신하는 것은 아닙니다.')),
    section('한 행 조회와 정렬된 첫 행', table(['목적', '문법', '주의'], [
      ['키로 한 행 조회', 'SELECT SINGLE ... FROM ... INTO ... WHERE ...', '키를 모두 지정하지 않으면 여러 후보 중 어느 행인지 보장되지 않음'],
      ['정렬 기준에 따른 첫 행', 'INTO TABLE ... UP TO 1 ROWS ... ORDER BY ...', '동점까지 구분하도록 정렬 열 지정'],
      ['여러 행 제한', 'INTO TABLE ... UP TO n ROWS ... ORDER BY ...', 'ORDER BY가 없으면 반환 순서 보장 안 됨']
    ]), code('항공사 이름과 가장 빠른 운항일', `REPORT zabap_f##_##.

PARAMETERS p_carr TYPE scarr-carrid DEFAULT 'LH'.

TYPES: BEGIN OF ts_first,
         carrid TYPE sflight-carrid,
         connid TYPE sflight-connid,
         fldate TYPE sflight-fldate,
       END OF ts_first.

DATA: gv_name  TYPE scarr-carrname,
      gt_first TYPE STANDARD TABLE OF ts_first,
      gs_first TYPE ts_first.

START-OF-SELECTION.
  CLEAR gv_name.
  SELECT SINGLE carrname
    FROM scarr
    INTO gv_name
    WHERE carrid = p_carr.
  IF sy-subrc = 0.
    WRITE / gv_name.
  ENDIF.

  SELECT carrid connid fldate
    FROM sflight
    INTO TABLE gt_first
    UP TO 1 ROWS
    WHERE carrid = p_carr
    ORDER BY fldate ASCENDING connid ASCENDING.
  LOOP AT gt_first INTO gs_first.
    WRITE: / gs_first-carrid, gs_first-connid, gs_first-fldate.
  ENDLOOP.`), text('SINGLE은 최대 한 행이며 결과가 없으면 0행입니다. 기존 변수에 INTO 했을 때 조회 실패로 이전 값이 남을 수 있으므로 조회 전 CLEAR 하고 반환 코드를 확인하세요.')),
    section('Work Area·Internal Table·CORRESPONDING', text(
      '일반 다중 행 SELECT를 Work Area로 받으면 SELECT ... ENDSELECT에서 한 행씩 처리합니다. INTO TABLE은 결과를 Internal Table에 모으므로 일반적으로 ENDSELECT가 없습니다. PACKAGE SIZE를 쓰는 단위(패킷) 처리에는 별도 반복 규칙이 적용됩니다.',
      '명시한 열들을 CORRESPONDING 없이 Structure로 받으면 열 순서와 대상 컴포넌트의 타입이 맞아야 합니다. CORRESPONDING FIELDS OF는 결과 열의 이름(AS 별칭 포함)과 대상 컴포넌트 이름을 연결합니다. OF 뒤는 필드명이 아니라 대상 Work Area 또는 Internal Table입니다.'),
      code('이름 기준으로 Work Area와 테이블에 받기', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_carrier,
         carrname TYPE scarr-carrname,
         carrid   TYPE scarr-carrid,
       END OF ts_carrier.

DATA: gs_carrier  TYPE ts_carrier,
      gt_carriers TYPE STANDARD TABLE OF ts_carrier,
      gv_lines    TYPE i.

START-OF-SELECTION.
  SELECT carrid carrname
    FROM scarr
    INTO CORRESPONDING FIELDS OF gs_carrier
    WHERE carrid = 'LH'.
    WRITE: / gs_carrier-carrid, gs_carrier-carrname.
  ENDSELECT.

  SELECT carrid carrname
    FROM scarr
    INTO CORRESPONDING FIELDS OF TABLE gt_carriers
    WHERE carrid = 'LH'.
  DESCRIBE TABLE gt_carriers LINES gv_lines.
  WRITE: / '테이블 행 수:', gv_lines.`), text('Work Area에서 매칭되지 않은 필드는 이전 값이 남을 수 있습니다. 재사용할 때 필요한 초기화를 하세요. 여러 행을 보관하려는 목적이라면 SELECT 루프에서 APPEND를 반복하기보다 INTO TABLE이 간결합니다. 대량 조회는 메모리 크기도 고려합니다.')),
    section('INTO TABLE과 APPENDING TABLE', text(
      '일반 SELECT ... INTO TABLE은 대상 Internal Table의 기존 행을 비운 뒤 조회 결과로 채웁니다. APPENDING TABLE은 기존 행을 유지하고 조회한 행을 추가합니다. 변수를 두 번 정의해서 덮어쓰는 현상과는 다릅니다.',
      'APPENDING이 중복을 자동 제거하지는 않습니다. 아래 Standard Table에는 같은 행이 두 번 들어갈 수 있고, UNIQUE 키를 가진 대상은 키 충돌도 고려해야 합니다.'),
      code('조회 결과를 이어 담기', `REPORT zabap_f##_##.

DATA: gt_carriers TYPE STANDARD TABLE OF scarr,
      gv_lines    TYPE i.

START-OF-SELECTION.
  SELECT *
    FROM scarr
    INTO TABLE gt_carriers
    WHERE carrid = 'LH'.
  SELECT *
    FROM scarr
    APPENDING TABLE gt_carriers
    WHERE carrid = 'AA'.
  DESCRIBE TABLE gt_carriers LINES gv_lines.
  WRITE: / '합친 행 수:', gv_lines.

  SELECT *
    FROM scarr
    INTO TABLE gt_carriers
    WHERE carrid = 'LH'.
  DESCRIBE TABLE gt_carriers LINES gv_lines.
  WRITE: / '다시 채운 행 수:', gv_lines.`), text('이 예제의 *는 행 전체와 SCARR 타입을 비교하기 위한 것입니다. 실제 Program에서는 필요한 열을 명시하는 것을 우선하세요.')),
    section('WHERE 조건과 NULL', table(['조건', '의미 / 예'], [
      ['= / EQ · <> / NE', '같음 / 다름'],
      ['< / LT · > / GT · <= / LE · >= / GE', '크기 비교'],
      ['AND · OR · NOT', '논리 결합. NOT → AND → OR 순으로 결합하므로 괄호로 의도 표현'],
      ['BETWEEN ... AND ...', '양 끝을 포함한 범위'],
      ['IN (...) · IN s_carr', '값 목록 또는 선택 범위 테이블 (SELECT-OPTIONS / Range)'],
      ['LIKE', '%는 길이 0 이상 문자열, _는 한 문자. ABAP의 CP 패턴과 구분'],
      ['IS NULL · IS NOT NULL', 'DB의 NULL 여부. 공백이나 숫자 0 여부와 다름']
    ]), code('선택 범위와 문자열 조건', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_carrier,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
       END OF ts_carrier.

DATA: gv_carrid   TYPE scarr-carrid,
      gt_carriers TYPE STANDARD TABLE OF ts_carrier,
      gs_carrier  TYPE ts_carrier.

SELECT-OPTIONS s_carr FOR gv_carrid.

START-OF-SELECTION.
  SELECT carrid carrname
    FROM scarr
    INTO TABLE gt_carriers
    WHERE carrid IN s_carr
      AND ( carrname LIKE 'L%' OR carrname LIKE 'A%' )
    ORDER BY carrid.

  LOOP AT gt_carriers INTO gs_carrier.
    WRITE: / gs_carrier-carrid, gs_carrier-carrname.
  ENDLOOP.`), text('선택 범위는 SIGN·OPTION·LOW·HIGH로 포함/제외와 비교 방법을 표현합니다. 빈 선택 범위의 IN 조건은 제한을 걸지 않으므로 빈 입력이 곧 0건이라는 뜻은 아닙니다.',
      'NULL은 값이 없거나 미정임을 나타냅니다. = NULL로 비교하지 않습니다. OUTER JOIN에서 상대 행이 없을 때도 생깁니다. 보통 ABAP 변수로 전달되면 타입의 초기값으로 보이므로 SQL에서 IS NULL 조건으로 처리할지 먼저 결정하세요.')),
    section('DISTINCT·집계·GROUP BY·HAVING', text(
      'DISTINCT는 SELECT에 나열한 열 조합 전체가 같은 행을 제거합니다. 한 열의 중복 제거와 여러 열 조합의 중복 제거는 결과가 다릅니다. 필기의 disting는 DISTINCT로 정정합니다.'),
      table(['함수 / 절', '역할', '반환 타입 · 실행 순서 참고'], [
        ['MIN · MAX', '최솟값 / 최댓값', '원본 컬럼과 동일한 타입'],
        ['SUM · AVG', '합계 / 평균', '`SUM`은 숫자 합계(자리수 여유 확인), `AVG`는 부동소수점 **`F`** 타입 반환'],
        ['COUNT( * )', '행 수', '정수 **`I`** 타입 반환'],
        ['COUNT( DISTINCT 열 )', 'NULL을 제외한 서로 다른 값의 개수', '정수 **`I`** 타입 반환'],
        ['GROUP BY', '지정한 열 조합별로 묶기', '집계하지 않는 SELECT 일반 열은 모두 `GROUP BY`에 포함'],
        ['WHERE / HAVING', '집계 전 원본 행 필터 / 집계 후 그룹 필터', 'SQL 논리 실행 순서: **`FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY`**']
      ]), code('항공사별 좌석 집계', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_total,
         carrid         TYPE sflight-carrid,
         flight_count   TYPE i,
         min_occupied   TYPE sflight-seatsocc,
         max_occupied   TYPE sflight-seatsocc,
         total_occupied TYPE i,
         avg_occupied   TYPE f,
       END OF ts_total.

DATA: gt_totals TYPE STANDARD TABLE OF ts_total,
      gs_total  TYPE ts_total.

START-OF-SELECTION.
  SELECT carrid COUNT( * ) AS flight_count
         MIN( seatsocc ) AS min_occupied
         MAX( seatsocc ) AS max_occupied
         SUM( seatsocc ) AS total_occupied
         AVG( seatsocc ) AS avg_occupied
    FROM sflight
    INTO TABLE gt_totals
    WHERE seatsmax > 0
    GROUP BY carrid
    HAVING COUNT( * ) >= 2
    ORDER BY carrid.

  LOOP AT gt_totals INTO gs_total.
    WRITE: / gs_total-carrid, gs_total-flight_count,
             gs_total-min_occupied, gs_total-max_occupied,
             gs_total-total_occupied, gs_total-avg_occupied.
  ENDLOOP.`), text('예제는 좌석 수를 집계합니다. 금액을 합치거나 평균을 낼 때는 통화가 다른 값을 그대로 섞지 말고 통화별 그룹이나 환산 기준을 정해야 합니다.')),
    section('조회 결과가 없을 때와 시스템 필드', table(['조회 형태', '데이터가 없을 때'], [
      ['일반 SELECT', 'sy-subrc = 4, sy-dbcnt = 0'],
      ['GROUP BY 없는 집계만의 SELECT', '일반적으로 집계 결과 한 행. COUNT는 0, 나머지는 대상 타입 초기값. sy-subrc = 0, sy-dbcnt = 1'],
      ['GROUP BY가 있는 집계', '그룹 자체가 없으면 결과 0행'],
      ['별칭 없는 COUNT( * )만 단독 조회, GROUP BY 없음', '예외: sy-dbcnt가 집계한 원본 행 수. 0건이면 sy-subrc = 4, sy-dbcnt = 0']
    ]), text('따라서 집계 후 sy-dbcnt가 1이라고 해서 원본 데이터가 한 건 있었다고 판단하면 안 됩니다. COUNT 단독 예외는 INTO를 생략할 수 있는 기존 형식과 연결됩니다. 개수를 명시적인 변수에 받아 판단하는 편이 읽기 쉽습니다.'),
      code('집계 결과와 실제 원본 건수 비교', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_summary,
         matched      TYPE i,
         max_occupied TYPE sflight-seatsocc,
       END OF ts_summary.

DATA: gs_summary TYPE ts_summary,
      gv_subrc   TYPE sy-subrc,
      gv_dbcnt   TYPE sy-dbcnt.

START-OF-SELECTION.
  SELECT COUNT( * ) AS matched
         MAX( seatsocc ) AS max_occupied
    FROM sflight
    INTO gs_summary
    WHERE carrid = 'LH' AND carrid = 'AA'.

  gv_subrc = sy-subrc.
  gv_dbcnt = sy-dbcnt.
  WRITE: / gs_summary-matched, gs_summary-max_occupied,
           gv_subrc, gv_dbcnt.`), text('같은 carrid가 LH와 AA일 수 없으므로 원본은 0건입니다. 별칭 있는 COUNT와 MAX를 함께 쓴 결과는 0, 0, 0, 1입니다. COUNT 결과 0으로 데이터 부재를 판별합니다.')),
    section('JOIN과 ON·WHERE의 차이', table(['종류', '결과'], [
      ['INNER JOIN', 'ON 조건에 서로 맞는 행만'],
      ['LEFT OUTER JOIN', '왼쪽 행을 유지하고 오른쪽이 없으면 해당 열은 NULL'],
      ['RIGHT OUTER JOIN', '오른쪽 행을 유지. 일부 구버전·구문법 환경에서는 제한되므로 테이블 순서를 바꾼 LEFT OUTER JOIN으로 표현하는 경우가 많음'],
      ['CROSS JOIN', '양쪽의 모든 조합. 결과가 급격히 커질 수 있음']
    ]), text('수업 필기의 “Right Outer Join 사용 불가”처럼 구문법 환경에서는 RIGHT OUTER JOIN이 제한될 수 있으므로, 같은 의미를 테이블 순서를 바꾼 LEFT OUTER JOIN으로 표현하는 편이 안전합니다.',
      'AS는 별칭, 별칭~열은 소속 테이블을 명시합니다. ON은 행을 연결하는 조건이고 WHERE는 연결된 결과를 걸러냅니다. LEFT JOIN 오른쪽 열에 대한 WHERE 조건은 NULL 행을 제외해 왼쪽 보존 효과를 잃게 할 수 있습니다.'),
      code('항공사와 독일 출발 노선 연결', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_route,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
         connid   TYPE spfli-connid,
         cityfrom TYPE spfli-cityfrom,
         cityto   TYPE spfli-cityto,
       END OF ts_route.

DATA: gt_routes TYPE STANDARD TABLE OF ts_route,
      gs_route  TYPE ts_route.

START-OF-SELECTION.
  SELECT a~carrid a~carrname b~connid b~cityfrom b~cityto
    FROM scarr AS a
    LEFT OUTER JOIN spfli AS b
      ON a~carrid = b~carrid AND b~countryfr = 'DE'
    INTO TABLE gt_routes
    ORDER BY a~carrid b~connid.

  LOOP AT gt_routes INTO gs_route.
    WRITE: / gs_route-carrid, gs_route-carrname,
             gs_route-connid, gs_route-cityfrom, gs_route-cityto.
  ENDLOOP.`), text('독일 출발 노선이 없는 항공사도 남습니다. countryfr 조건을 WHERE b~countryfr = ...로 옮기면 그 행들이 제외됩니다. 한 항공사에 여러 노선이 있으면 항공사 정보가 여러 행에 반복되는 것은 정상입니다.')),
    section('보완: 서브쿼리와 FOR ALL ENTRIES', text(
      'EXISTS는 하위 조회에 맞는 행이 하나라도 있는지 검사합니다. IN ( SELECT ... )는 하위 조회의 값 집합과 비교합니다. JOIN처럼 상대쪽 열을 함께 표시할 필요 없이 존재 여부로 걸러낼 때 유용합니다.'),
      code('노선이 있는 항공사만 조회', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_carrier,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
       END OF ts_carrier.

DATA: gt_carriers TYPE STANDARD TABLE OF ts_carrier,
      gs_carrier  TYPE ts_carrier.

START-OF-SELECTION.
  SELECT a~carrid a~carrname
    FROM scarr AS a
    INTO TABLE gt_carriers
    WHERE EXISTS ( SELECT * FROM spfli AS b
                     WHERE b~carrid = a~carrid )
    ORDER BY a~carrid.

  LOOP AT gt_carriers INTO gs_carrier.
    WRITE: / gs_carrier-carrid, gs_carrier-carrname.
  ENDLOOP.`), text('FOR ALL ENTRIES는 이미 가진 Internal Table의 각 행을 조건으로 조회하고 결과의 중복 행을 제거합니다. 기준 테이블이 비어 있으면 WHERE 전체가 무시되므로 먼저 검사합니다. [[bc405-07|FOR ALL ENTRIES · GT_SPFLI로 SFLIGHT 조회하기]]에서 노선 두 개를 OR로 묶은 예시와 비교하세요.'),
      code('빈 기준 테이블을 막는 FOR ALL ENTRIES', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_key,
         carrid TYPE spfli-carrid,
         connid TYPE spfli-connid,
       END OF ts_key.

TYPES: BEGIN OF ts_flight,
         carrid TYPE sflight-carrid,
         connid TYPE sflight-connid,
         fldate TYPE sflight-fldate,
       END OF ts_flight.

DATA: gt_keys    TYPE STANDARD TABLE OF ts_key,
      gt_flights TYPE STANDARD TABLE OF ts_flight,
      gv_lines   TYPE i.

START-OF-SELECTION.
  SELECT carrid connid
    FROM spfli
    INTO TABLE gt_keys
    WHERE countryfr = 'DE'.

  IF gt_keys IS NOT INITIAL.
    SELECT carrid connid fldate
      FROM sflight
      INTO TABLE gt_flights
      FOR ALL ENTRIES IN gt_keys
      WHERE carrid = gt_keys-carrid
        AND connid = gt_keys-connid.
    DESCRIBE TABLE gt_flights LINES gv_lines.
    WRITE: / '조회 건수:', gv_lines.
  ELSE.
    WRITE / '조회할 노선이 없습니다.'.
  ENDIF.`), text('SELECT 열에 키를 빼면 원래 서로 다른 행이 같은 결과 행으로 합쳐질 수 있습니다. 필요 키를 포함하고 JOIN과 비교하세요. FOR ALL ENTRIES는 집계·정렬 등과 결합할 때 제한이 있으므로 일반 SELECT와 똑같이 조합하면 안 됩니다.')),
    section('INSERT·UPDATE·MODIFY·DELETE', table(['DB 변경 문장', '의미', '확인할 점'], [
      ['INSERT dbtab FROM wa', '새 행 삽입', '기본 키·고유 인덱스 중복'],
      ['INSERT dbtab FROM TABLE itab', '여러 행 추가', '중복 Key 처리 · [[bc414-01|ACCEPTING DUPLICATE KEYS]]'],
      ['UPDATE dbtab SET ... WHERE ...', '기존 행의 지정 열 변경', '조건과 실제 변경 행 수 · [[bc414-01|UPDATE로 DB Table의 기존 행 변경하기]]'],
      ['MODIFY dbtab FROM wa', '기본 키가 있으면 덮어쓰고 없으면 삽입', '전달한 행의 초기값도 덮어쓸 수 있음 · [[bc414-01|MODIFY로 있는 행은 변경하고 없는 행은 추가하기]]'],
      ['DELETE FROM dbtab WHERE ...', '조건에 맞는 행 삭제', 'WHERE 누락·과도한 범위 주의 · [[bc414-01|DELETE로 DB Table의 행 삭제하기]]']
    ]), text('이 문장들은 DB 테이블을 대상으로 합니다. [[abap-data-report|Internal Table]]의 INSERT·MODIFY·DELETE와 문장이 비슷해도 저장 위치와 트랜잭션이 다릅니다. 일부 필드만 바꾸려면 완성되지 않은 Work Area로 MODIFY하기보다 UPDATE ... SET으로 의도를 드러내세요.',
      '변경 예제는 별도 Z 연습용 테이블을 정의한 뒤 실습해야 합니다. SCARR·SFLIGHT나 업무 표준 테이블을 실습용으로 직접 변경하지 마세요. 결과 코드는 문장·단일/일괄 처리별로 다르며 DB 오류는 예외로 발생할 수도 있습니다. sy-subrc와 sy-dbcnt를 바로 확인하고 예외 처리도 설계합니다.'),
      table(['문법 형태 — 그대로 실행하는 코드가 아님', '전제'], [
        ['INSERT zcw_scarr_demo FROM gs_scarr.', 'ZCW_SCARR_DEMO의 키(carrid 등)와 모든 필수 값이 준비된 Work Area'],
        ['UPDATE zcw_scarr_demo SET carrname = gv_carrname WHERE carrid = gv_carrid.', '정확한 키 조건과 입력 검증'],
        ['MODIFY zcw_scarr_demo FROM gs_scarr.', '초기값까지 포함한 행 전체를 저장하려는 경우'],
        ['DELETE FROM zcw_scarr_demo WHERE carrid = gv_carrid.', '삭제 권한·대상 확인·복구 계획']
      ]),
      table(['작업 구분', 'Database Open SQL (DB 테이블 대상)', 'Internal Table Statement (메모리 대상)'], [
        ['조회', '`SELECT ... FROM dbtab`', '`READ TABLE gt_tab ...` / `LOOP AT gt_tab`'],
        ['추가', '`INSERT dbtab FROM gs_wa.`', '`APPEND gs_wa TO gt_tab.` / `INSERT gs_wa INTO TABLE gt_tab.`'],
        ['수정', '`UPDATE dbtab SET ...` / `MODIFY dbtab FROM gs_wa.`', '`MODIFY gt_tab FROM gs_wa ...`'],
        ['삭제', '`DELETE FROM dbtab WHERE ...`', '`DELETE gt_tab WHERE ...` / `DELETE TABLE gt_tab ...`']
      ])),
    section('보완: 트랜잭션과 안전한 변경', text(
      'COMMIT WORK는 현재 작업 단위의 변경을 확정하고, ROLLBACK WORK는 현재 DB LUW의 미확정 변경을 되돌립니다. 이미 커밋한 변경까지 되돌리는 기능은 아닙니다. 화면 전환·RFC 등에서 암묵적인 커밋이 생길 수 있어 “COMMIT을 안 썼으니 영구 저장되지 않는다”라고 가정하면 안 됩니다.',
      '삭제 전 백업은 복구 수단 중 하나입니다. 먼저 대상·건수를 읽어 확인하고, 권한 검사와 필요한 SAP 잠금, 좁은 키 조건, 오류 처리, 트랜잭션 경계를 함께 설계하세요. 확인 조회와 변경 사이에 다른 사용자가 수정할 수도 있습니다.',
      '한 업무가 끝나는 위치에서 커밋하도록 설계합니다. SELECT ... ENDSELECT 안에서 COMMIT·ROLLBACK을 실행하면 커서가 닫혀 오류가 날 수 있습니다. BAPI·RAP 등은 해당 API/프레임워크의 트랜잭션 규칙을 따릅니다.')),
    section('보완: 성능과 다음 문법', table(['점검', '실천'], [
      ['가져올 데이터', '필요한 열과 WHERE 조건을 지정. 화면용 목록은 건수 제한·페이지 처리 고려'],
      ['반복 DB 호출', 'LOOP 안의 반복 SELECT를 JOIN·집합 조회로 줄일 수 있는지 확인'],
      ['키와 인덱스', '키 조건은 유리할 수 있지만 자동으로 빠르지는 않음. 조건의 선택도·인덱스·실행 계획에 따라 판단'],
      ['정렬', '결과 순서가 필요하면 ORDER BY. Internal Table 순서는 SORT와 구분'],
      ['측정', 'ST05 SQL Trace 등으로 호출 횟수·실행 시간 확인. JOIN이 항상 최선이라고 단정하지 않음'],
      ['입력과 권한', '값은 ABAP 호스트 변수로 전달(구문법에서는 @ 미사용). 동적 테이블/열/WHERE 문자열은 별도 검증. Open SQL 자체가 업무 권한을 자동 보장하지 않음']
    ]), text('구문법(Classic Open SQL)에서는 DB에서 필요한 원본 컬럼을 먼저 조회한 뒤 `LOOP AT` 안에서 계산·분기·기본값 처리를 수행하는 방식이 기본입니다. SQL 단계에서 `CASE`·`COALESCE`·`UNION`·`WITH` 등을 쓰는 확장 문법은 추후 심화 과정에서 필요할 때 [[abap-sql-guide|ABAP SQL 가이드]]와 시스템 F1 문서를 참고해 확장하세요.')),
    section('구문법(Classic Open SQL) 작성 순서와 문법 오류 주의', text(
      '수업에서 사용하는 구문법(Classic Open SQL)에서는 SELECT 컬럼과 ORDER BY·GROUP BY 목록을 공백으로 구분하고, INTO 절을 FROM 뒤·WHERE 앞에 두며, ABAP 변수 앞에 @를 붙이지 않습니다.',
      'INTO 절을 SELECT 문 맨 끝에 적거나, SELECT 컬럼 사이에 쉼표(,) 또는 변수 앞 @를 일부만 섞어 쓰면 컴파일러가 문법 오류를 발생시키므로 하나의 SELECT 문 안에서 구문법 규칙을 일관되게 지켜야 합니다.'),
      table(['자주 발생하는 오류 원인', '구문법(Classic Open SQL) 올바른 작성 방법'], [
        ['`INTO` 절을 `WHERE` 뒤(문장 끝)에 작성함', '`SELECT ... FROM ... INTO [TABLE] ... WHERE ...` 순서로 `INTO`를 `WHERE` 앞에 배치'],
        ['컬럼 사이에 쉼표(`,`)나 변수 앞 `@`를 섞어 씀', '컬럼·`GROUP BY`·`ORDER BY`는 **공백** 구분, ABAP 변수는 `@` 없이 그대로 작성(`p_carr`, `so_carr`, `gt_tab`)'],
        ['결과를 받을 변수를 미리 선언하지 않음', '`SELECT` 전에 `TYPES` · `DATA`로 Work Area 또는 Internal Table을 먼저 선언']
      ]))
  ], '11/19 · 11/20');

  put('abap-dictionary', 'ABAP Dictionary', 'SE11에서 관리하는 Type Definitions·DB Objects·Services와 Domain, Data Element, Structure, Table Type, Transparent Table, Index, Table Buffer, Input Checks(Fixed Values · Foreign Keys), Text Table, Table Conversion(SE14), Append Structure, Views · Maintenance View(SM30) · Dynamic Attachment를 정리합니다.',
    ['ABAP Dictionary', 'DDIC', 'DATA ELEMENT', 'Data Element', 'Domain', 'Domain', '데이터베이스 테이블', 'Transparent Table', 'Technical Attribute', 'Semantic Attribute', 'Search Help', 'SET/GET Parameters', 'Flat structure', 'Simple structure', 'Nested structure', 'Deep structure', 'Table Type', 'Line Type', 'Database view', 'Projection view', 'Help view', 'Maintenance view', 'Delivery Class', 'Technical Settings', 'Secondary Index', 'Table Buffer', 'Full Buffering', 'Generic Buffering', 'Single-Record Buffering', 'Synchronization Table', 'Input Checks', 'Fixed Values', 'Value Table', 'Check Table', 'Foreign Key', 'Cardinality', 'BYPASSING BUFFER', 'Text Table', 'SPRAS', 'Where-Used List', 'Table Conversion', 'QCM', 'Database Utility', 'Append Structure', 'Table Maintenance Generator', 'Maintenance Dialog', 'Dynamic Attachment'], [
    section('ABAP Dictionary의 역할과 3가지 기능', text(
      'ABAP Dictionary(SE11)는 시스템 전체의 Program과 화면이 공유하는 전역 타입, 데이터베이스 객체, 입력 도움말 서비스를 중앙에서 정의·관리하는 저장소입니다. 현재 수업 실습 시스템은 ABAP 7.5 기준입니다.'),
      table(['기능 구분', '포함 객체 · 역할'], [
        ['1. Type Definitions', 'Data Element(기본 타입), Structure(Structure Type), Table Type(Internal Table 타입) 등 전역 타입 정의'],
        ['2. DB Objects', 'Transparent Table, View 등 실제 데이터베이스 객체 정의'],
        ['3. Services', 'Search Help(F4 입력 도움말), Lock Object 등 화면·Program 지원 서비스']
      ])),
    section('View 4가지', text(
      'SE11에서 View를 생성할 때는 목적에 따라 네 가지 유형 중 하나를 선택합니다. 필기에서 비어 있던 2·3번 항목(Projection view, Help view)은 SE11의 표준 4가지 View 기준으로 보완했습니다.'),
      table(['순서 · 유형', '목적과 특징'], [
        ['1. Database view', '하나 이상의 Transparent Table을 Inner Join으로 결합해 DB에 실제 뷰를 생성합니다(읽기 조회 중심).'],
        ['2. Projection view', '단일 테이블에서 필요한 일부 필드(컬럼)만 선택해 노출합니다.'],
        ['3. Help view', 'Search Help의 데이터 조회(Selection Method)에서 Outer Join이 필요할 때 사용합니다.'],
        ['4. Maintenance view', '연관된 여러 테이블의 데이터를 하나의 업무 화면(SM30 등)에서 함께 조회·유지보수할 때 사용합니다.']
      ])),
    section('Data의 속성과 Domain · Data Element가 필요한 이유', text(
      'Data 하나를 제대로 다루려면 어떤 종류·길이인지 나타내는 기술 속성과, 화면 라벨·도움말 같은 의미 속성을 모두 정해 주어야 합니다.'),
      {
        type: 'compare',
        items: [
          {
            tag: 'Domain이 담당',
            title: 'Technical Attribute',
            points: [
              '어떤 종류인지 (Data Type: CHAR, NUMC, DEC, INT4, DATS 등)',
              '몇 글자인지 (길이 · 소수 자릿수)',
              '허용 값 범위 (Value Range · Fixed Values)'
            ]
          },
          {
            tag: 'Data Element가 담당',
            title: 'Semantic Attribute',
            points: [
              '화면에 표시할 단어와 언어별 번역 (Field Label / Translation)',
              '입력 가능한 값 도움말 (Search Help · F4)',
              '화면 간 값 전달 메모리 ID (SET/GET Parameters) 등 필드 의미·동작'
            ]
          }
        ]
      },
      {
        type: 'callout', style: 'point', title: '왜 Data Element와 Domain 두 단계로 나누어 만들어 둘까?',
        body: '변수를 만들 때마다 종류·길이·화면 라벨·Search Help를 매번 하나하나 정하기 번거로우므로, 빈칸만 채워 재사용할 수 있게 미리 만들어 둔 양식이 **Data Element**입니다. 그런데 Data Element마다 또 “종류는 숫자 문자, 길이는 3글자” 같은 기술 속성을 반복 입력하는 것도 번거로우므로, **Technical Attribute만 따로 미리 만들어 여러 Data Element가 공유**하도록 한 틀이 **Domain**입니다.'
      },
      text('전체 참조 흐름(`INTERNAL TABLE → WORK AREA → DATA ELEMENT → Domain`)은 [[abap-thinking-flow|Report Program 사고 흐름]]의 ‘Internal Table 구조’에서도 한눈에 볼 수 있습니다.')),
    section('Domain — Technical Attribute와 SE11 절차', text(
      'Domain은 필드의 기술적 속성(Technical Attribute)인 데이터 종류(Data Type)와 길이(No. Characters · Decimal Places), 출력 길이, 값 범위(Value Range)를 정의하는 틀입니다. 고객 생성 객체는 보통 Z 또는 Y로 시작하는 이름을 사용합니다.'),
      table(['항목', '설정 내용', '예 (S_CONN_ID)'], [
        ['1. 종류 (Data Type)', '데이터 형식 지정 (CHAR, NUMC, DEC, CURR, QUAN 등)', 'NUMC (숫자 문자)'],
        ['2. 길이 (No. Characters)', '문자·숫자 자릿수 및 소수 자릿수(Decimal Places)', '길이 4 · 소수 없음'],
        ['3. 출력 길이 (Output Length)', '부호·천 단위 쉼표·소수점까지 포함한 화면 출력 길이 자동 계산', '`DEC(10,2)` → `13`(쉼표·소수점), `INT4(10)` → `11`(부호)'],
        ['값 범위 (Value Range)', '고정값(Single Vals), 구간(Intervals), Value Table 지정 가능', '0000 ~ 9999 표현 범위']
      ]),
      {
        type: 'practice',
        title: 'SE11에서 Domain 조회 · 만드는 법',
        steps: [
          { step: '1', action: 'SE11 실행', detail: 'SAP GUI 명령 필드에 SE11을 입력해 ABAP Dictionary 초기 화면을 엽니다.' },
          { step: '2', action: 'Domain 선택 및 이름 설정 후 Display / Create', detail: 'Domain 라디오 버튼을 선택하고 객체 이름(표준 예: S_CARR_ID, 신규 예: ZDO_GRADE_##)을 입력한 뒤 Display 또는 Create를 누릅니다.' },
          { step: '3', action: '구성 입력', detail: 'Short Description을 적고 Definition 탭에서 Data Type(종류)과 No. Characters(길이), 필요 시 Value Range를 입력합니다.' },
          { step: '4', action: 'Activate', detail: '저장 후 Activate(Ctrl + F3)하여 Data Element에서 참조할 수 있는 활성 버전으로 만듭니다.' }
        ]
      }),
    section('Data Element — Semantic Attribute와 SE11 절차', text(
      'Data Element는 필드의 의미적 속성(Semantic Attribute)을 담는 틀입니다. 기술 속성은 주로 Domain을 등록해 가져오며, 아래 세 가지 대표 의미·부가 속성을 설정할 수 있습니다.'),
      table(['속성', '역할'], [
        ['1. Field Label / Translation', 'Selection Screen·리스트·ALV 컬럼에 표시할 단어를 길이별(Short · Medium · Long · Heading)로 설정하고 각 언어별로 번역해 표시되게 할 수 있습니다(필기의 Field ID / Translation).'],
        ['2. Search Help', 'Further Characteristics 탭에 Search Help를 연결해 입력 필드에서 F4 Help 항목을 제공하게 할 수 있습니다.'],
        ['3. SET/GET Parameters', 'Further Characteristics 탭에 Parameter ID를 지정해 SAP Memory에 값을 저장(SET)하고 다른 스크린·트랜잭션으로 이동할 때 기본값을 불러오는(GET) 기능을 연결할 수 있습니다.']
      ]),
      {
        type: 'practice',
        title: 'SE11에서 Data Element 조회 · 만드는 법',
        steps: [
          { step: '1', action: 'SE11 실행', detail: 'ABAP Dictionary 초기 화면으로 이동합니다.' },
          { step: '2', action: 'Data Type(Data Element) 선택 및 이름 설정 후 Display / Create', detail: 'SE11의 Data Type 칸에 이름(표준 예: S_CARR_ID, 신규 예: ZDE_CARRID_##)을 넣고 Display 또는 Create를 누른 뒤, 생성 팝업에서 Data Element를 선택합니다.' },
          { step: '3', action: 'Data Type 설정 (Domain 등록)', detail: 'Data Type 탭의 Elementary Type에서 미리 정의된 Domain 이름을 입력합니다.' },
          { step: '4', action: 'Field Label 등록', detail: 'Field Label 탭에서 Short · Medium · Long · Heading 문구를 입력합니다.' },
          { step: '5', action: 'Activate', detail: '저장 후 Activate(Ctrl + F3)합니다.' }
        ]
      },
      code('Data Element를 참조한 PARAMETERS와 변수 선언', `REPORT zabap_f##_##.

PARAMETERS: p_carr TYPE s_carr_id DEFAULT 'LH',
            p_conn TYPE s_conn_id DEFAULT '0400'.

DATA gv_cityfrom TYPE spfli-cityfrom.
DATA gv_cityto   TYPE spfli-cityto.

START-OF-SELECTION.
  SELECT SINGLE cityfrom cityto
    FROM spfli
    INTO (gv_cityfrom, gv_cityto)
    WHERE carrid = p_carr
      AND connid = p_conn.

  IF sy-subrc = 0.
    WRITE: / p_carr, p_conn, gv_cityfrom, '->', gv_cityto.
  ELSE.
    WRITE / '일치하는 노선이 없습니다.'.
  ENDIF.`),
      text('p_carr와 p_conn은 Data Element(S_CARR_ID, S_CONN_ID)를 참조하므로 Domain에 정의된 길이·타입뿐 아니라 Data Element의 Field Label, F4 Search Help, Parameter ID(CAR, CON) 특성까지 Selection Screen에 그대로 반영됩니다.')),
    section('Structure — 종류(Flat · Deep)와 .INCLUDE', text(
      'Structure는 여러 컴포넌트(필드)를 묶어 하나의 행 모양을 정의하는 데이터 타입이자 다른 Structure·Table의 재료입니다. 데이터베이스에 실제 저장 공간을 만들지 않고 구조 모양만 정의합니다.',
      '수업의 계층 예시처럼 ‘사람’이라는 구조가 ‘이름’과 ‘주소’ 속성으로 이루어지고, ‘이름’은 다시 ‘성’·‘이름’, ‘주소’는 ‘나라’·‘시’·‘구’·‘도로명 주소’로 이루어지면 사람-이름-성처럼 하이픈(-)을 이어 하위 속성에 접근(access)합니다.'),
      table(['분류', '세부 종류', '구성 기준과 특징'], [
        ['1. Flat structure', '1-1. Simple structure', '길이가 정해진 고정 길이 구조 중 Component Type이 모두 Elementary Type(기본 타입 · Data Element)으로만 구성된 일반적인 Structure입니다.'],
        ['1. Flat structure', '1-2. Nested structure', 'Component Type 안에 다른 Structure Type이 포함된 중첩 구조입니다(구조-하위구조-필드 형태로 접근; 하위 끝단 필드가 모두 고정 길이면 Flat에 속함).'],
        ['2. Deep structure', '길이가 정해지지 않은 구조', 'Component Type에 Table Type(Internal Table)이나 string · xstring · 참조 변수 등 동적 요소가 하나라도 포함된 구조입니다.']
      ]),
      {
        type: 'callout', style: 'tip', title: 'Nested structure보다 .INCLUDE를 더 많이 쓰는 이유',
        body: 'SE11에서 Structure를 만들 때 Component 열에 **.INCLUDE**를 적고 Component Type에 다른 Structure를 넣으면(로컬 ABAP 코드의 `INCLUDE TYPE`과 동일 원리), 하위 구조 이름을 두 번 거쳐 접근(`gs_nested-route-cityfrom`)하는 대신 **그 자리에 필드를 그대로 붙여넣어 선언한 것처럼(`gs_included-cityfrom`) 평탄하게 작동**합니다.'
      },
      code('Nested Structure와 INCLUDE TYPE 접근 비교', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_route_info,
         cityfrom TYPE spfli-cityfrom,
         cityto   TYPE spfli-cityto,
       END OF ts_route_info.

" 1) Nested structure: 하위 구조 이름(route)을 한 번 더 거쳐 접근
TYPES: BEGIN OF ts_flight_nested,
         carrid TYPE sflight-carrid,
         connid TYPE sflight-connid,
         route  TYPE ts_route_info,
       END OF ts_flight_nested.

" 2) INCLUDE TYPE (SE11의 .INCLUDE와 동일 개념): 현재 구조에 평탄하게 포함
TYPES: BEGIN OF ts_flight_included,
         carrid TYPE sflight-carrid,
         connid TYPE sflight-connid.
         INCLUDE TYPE ts_route_info.
TYPES: END OF ts_flight_included.

DATA gs_nested   TYPE ts_flight_nested.
DATA gs_included TYPE ts_flight_included.

gs_nested-carrid         = 'LH'.
gs_nested-connid         = '0400'.
gs_nested-route-cityfrom = 'FRANKFURT'.
gs_nested-route-cityto   = 'NEW YORK'.

gs_included-carrid   = 'LH'.
gs_included-connid   = '0400'.
gs_included-cityfrom = 'FRANKFURT'.
gs_included-cityto   = 'NEW YORK'.

WRITE: / 'Nested  :', gs_nested-carrid, gs_nested-route-cityfrom, gs_nested-route-cityto,
       / 'Include :', gs_included-carrid, gs_included-cityfrom, gs_included-cityto.`),
      {
        type: 'practice',
        title: 'SE11에서 Structure 조회 · 생성 방법',
        steps: [
          { step: '1', action: 'SE11 실행', detail: 'ABAP Dictionary 초기 화면을 엽니다.' },
          { step: '2', action: 'Data Type 선택 및 이름 설정 후 Display / Create', detail: 'Data Type 라디오 버튼을 선택하고 이름(표준 예: BC400_S_FLIGHT, 신규 예: ZST_FLIGHT_##)을 입력한 뒤 Display 또는 Create를 누릅니다(필기의 Data Element 칸 위치가 SE11에서는 Data Type 통합 라디오 버튼입니다).' },
          { step: '3', action: 'Structure 선택', detail: '유형 선택 팝업에서 Structure를 선택하고 Short Description을 입력합니다.' },
          { step: '4', action: '컬럼명(Component) · Component Type 표 채우기', detail: 'Components 탭에서 필드명과 참조할 Data Element/Structure를 입력합니다. 다른 구조의 필드를 평탄하게 합칠 때는 Component에 .INCLUDE를 입력합니다.' },
          { step: '5', action: 'Currency/quantity fields 확인 후 Activate', detail: '금액(CURR)·수량(QUAN) 필드가 있으면 반드시 Currency/quantity fields 탭에서 참조 테이블·필드를 연결한 뒤 Activate(Ctrl + F3)합니다.' }
        ]
      },
      {
        type: 'callout', style: 'warning', title: 'Global Structure Activate 오류 — CURR / QUAN 필드의 Currency/quantity fields 참조 필수',
        body: 'Global Structure(예: `ZBS_FLIGHT_?_##`)에 `PRICE`(`CURR` 타입) 같은 금액 필드나 `QUAN` 수량 필드를 추가하고 그대로 활성화하면 **Reference table/field 누락 오류**가 발생합니다. `SE11`의 **`Currency/quantity fields`** 탭에서 `PRICE` 행에 **Reference Table = 자기 자신(`ZBS_FLIGHT_?_##`)**, **Reference Field = `CURRENCY`**(통화 키 `CUKY` 필드)를 지정한 뒤 Activate하세요([[basic-session-review|11/26 Basic Session]] 함정 1 참고).'
      }),
    section('Table Type — SE11 전역 Internal Table 타입', text(
      'Table Type은 Program 안에서 TYPES ... TYPE TABLE OF ...로 선언하던 Internal Table 타입을 ABAP Dictionary에 전역으로 등록한 객체입니다(예: BC400_T_FLIGHTS). 행의 모양(Line Type), 접근 방식(Access Mode), 기본 키(Primary Key)를 함께 정의합니다.'),
      {
        type: 'practice',
        title: 'SE11에서 Table Type 조회 · 생성 방법',
        steps: [
          { step: '1', action: 'SE11 실행', detail: 'ABAP Dictionary 초기 화면을 엽니다.' },
          { step: '2', action: 'Data Type 선택 및 이름 설정 후 Display / Create', detail: 'Data Type 라디오 버튼에 이름(표준 예: BC400_T_FLIGHTS, 신규 예: ZTT_FLIGHTS_##)을 넣고 Display 또는 Create를 누릅니다.' },
          { step: '3', action: 'Table Type 선택', detail: '유형 선택 팝업에서 Table Type을 선택하고 Short Description을 입력합니다.' },
          { step: '4', action: 'Line Type 작성', detail: 'Line Type 탭에서 행 타입을 지정합니다. Structure가 가장 흔하지만 Data Element부터 다른 Table Type까지 모두 올 수 있습니다.' },
          { step: '5', action: 'Initialization and Access 탭에서 Table 타입 선택', detail: 'Access Mode에서 Standard Table, Sorted Table, Hashed Table 중 목적에 맞는 테이블 종류를 선택합니다.' },
          { step: '6', action: 'Primary Key에서 키 속성 선택 후 Activate', detail: 'Primary Key 탭에서 Key Definition(Standard Key · Key Components 등)과 Key Category(Unique · Non-Unique)를 선택한 뒤 Activate(Ctrl + F3)합니다.' }
        ]
      },
      code('Deep Structure와 전역 Table Type 활용', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_route,
         connid   TYPE spfli-connid,
         cityfrom TYPE spfli-cityfrom,
         cityto   TYPE spfli-cityto,
       END OF ts_route.
TYPES tt_routes TYPE STANDARD TABLE OF ts_route WITH NON-UNIQUE KEY connid.

" Component(routes)에 Table Type이 포함되어 길이가 가변인 Deep structure
TYPES: BEGIN OF ts_carrier_deep,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
         routes   TYPE tt_routes,
       END OF ts_carrier_deep.

DATA: gs_carrier TYPE ts_carrier_deep,
      gv_lines   TYPE i.

START-OF-SELECTION.
  SELECT SINGLE carrid carrname
    FROM scarr
    INTO (gs_carrier-carrid, gs_carrier-carrname)
    WHERE carrid = 'LH'.

  SELECT connid cityfrom cityto
    FROM spfli
    INTO TABLE gs_carrier-routes
    WHERE carrid = 'LH'
    ORDER BY connid.

  DESCRIBE TABLE gs_carrier-routes LINES gv_lines.
  WRITE: / gs_carrier-carrid, gs_carrier-carrname,
         / '보유 노선 수:', gv_lines.`),
      text('위 예제의 tt_routes처럼 Internal Table 타입을 SE11에 전역 Table Type(예: BC400_T_FLIGHTS)으로 만들어 두면 여러 Program과 글로벌 Structure(Deep structure 컴포넌트)·함수/Method 인터페이스에서 그대로 재사용할 수 있습니다. 실습 Program `ZABAP_F##_19`처럼 Deep Structure 내부의 Internal Table 컴포넌트(`gs_airline-schedule`)를 순회할 때는 `DATA gs_connect LIKE LINE OF gs_airline-schedule.`으로 행 Work Area를 선언해 중첩 `LOOP AT`으로 처리합니다.')),
    section('Transparent Table 생성과 Technical Settings', text(
      'SE11에서 Database Table(Transparent Table)을 생성할 때는 **Two-Level Concept**(`Table Field → Data Element → Domain`)을 기반으로 설계합니다. 예를 들어 출발 공항(`Airpfrom`)과 도착 공항(`Airpto`)은 각각 다른 의미의 `Data Element`(`S_FROMAIRP`, `S_TOAIRP`)를 쓰지만, 같은 기술 속성(길이 3 문자)의 `Domain`(`S_AIRPID`)을 공유합니다.',
      '테이블 생성 시 Delivery Class와 Data Browser(`SE16`) 유지보수 설정, Key·일반 Fields, Currency/Quantity 참조, Technical Settings(단축키 **`Ctrl + Shift + F9`**, [[sap-gui-shortcuts|단축키 모음]] 참고)를 순서대로 지정한 뒤 Activate합니다.'),
      {
        type: 'practice',
        title: 'SE11에서 Transparent Table 생성 및 데이터 입력 절차',
        steps: [
          { step: '1', action: 'SE11 실행 후 Database Table 선택', detail: 'Database Table 라디오 버튼을 선택하고 테이블 이름(예: ZCARRIER_##)을 입력한 뒤 Create를 누릅니다.' },
          { step: '2', action: 'Delivery Class 및 Data Browser(SE16) 설정', detail: 'Delivery and Maintenance 탭에서 테이블 용도(Delivery Class: A, C, L, G, E, S, W)와 SE16에서 조회/수정(Display/Maintenance) 허용 여부를 설정합니다.' },
          { step: '3', action: 'Fields 탭 작성', detail: '클라이언트 종속 테이블이면 첫 필드에 MANDT(또는 Client)를 두고, 이어서 carrid·connid 등 필요한 필드를 작성합니다. Key 필드는 반드시 맨 위부터 빈틈(갭) 없이 연속 나열해야 합니다. Initial Values를 체크하면 NULL을 허용하지 않고 타입별 초기값으로 저장됩니다.' },
          { step: '4', action: 'Currency/Quantity Fields 연결', detail: '금액(CURR)이나 수량(QUAN) 필드가 있으면 반드시 대응하는 단위 필드(CUKY, UNIT)를 지정해야 합니다. Currency/Quantity Fields 탭에서 Reference Table(단위 테이블)과 Ref. Field(단위 필드)를 기입합니다.' },
          { step: '5', action: 'Technical Settings 작성 (4가지)', detail: '상단 Technical Settings 버튼에서 Data Class, Size Category, Logging, Table Buffer를 설정하고 저장합니다.' },
          { step: '6', action: 'Activate 및 데이터 입력', detail: 'Activate(Ctrl + F3)로 테이블을 활성화한 뒤, 상단 메뉴 Utilities → Table Contents → Create Entries에서 실제 레코드를 입력합니다.' }
        ]
      },
      table(['Delivery Class', '용도와 특징'], [
        ['A', '마스터 테이블 (Application table: 마스터 데이터 및 트랜잭션 데이터)'],
        ['C', '고객사용 커스터마이징 테이블 (Customizing table: 고객만 유지보수)'],
        ['L', '로컬 데이터 (임시 데이터 저장용, 다른 시스템으로 전송되지 않음)'],
        ['G', 'SAP 업데이트용 커스터마이징 테이블 (SAP 업그레이드 시 고객 데이터 보호, 신규 삽입만 허용)'],
        ['E', '필드 컨트롤 테이블 (Control table: SAP와 고객이 별도 키 영역을 나누어 사용)'],
        ['S', '시스템 테이블 — SAP용 (SAP만 유지보수, 고객 변경 시 수정으로 취급)'],
        ['W', '시스템 테이블 — 자체 전송 객체로 별도 전송 가능한 개발·시스템 구성 테이블 (필기 빈칸 보완)']
      ]),
      {
        type: 'callout', style: 'tip', title: 'KRW(원화) 금액 필드의 100 나눗셈 저장과 Currency 변환 Function Module',
        body: 'SAP 내부에서 `CURR` 필드는 기본적으로 소수점 2자리 형식을 기준으로 저장됩니다. 소수 자릿수가 0인 `KRW` 단위로 금액을 입력하면 **RAW 데이터에는 100으로 나누어진 값**으로 저장됩니다(예: 10,000 KRW → RAW 100.00). `WRITE gs_emp-salary CURRENCY gs_emp-currency.`(`ZABAP_F##_20`)나 ALV에서는 통화 설정(`TCURX`)에 따라 자동 보정되지만, 프로그램 내부 계산·외부 인터페이스 변환이 필요할 때는 표준 Function Module **`BAPI_CURRENCY_CONV_TO_EXTERNAL`**(내부→외부 표시값)과 **`BAPI_CURRENCY_CONV_TO_INTERNAL`**(외부→내부 저장값)을 사용합니다.'
      },
      table(['Technical Settings 4가지', '의미와 설정 기준'], [
        ['1. Data Class', 'In what physical area of the database should the table be stored — DB의 어느 물리 영역에서 관리할지 지정(`APPL0`, `APPL1`, `APPL2`, `DDIM`, `USER` 등). 일반적으로 마스터/업무 데이터는 `APPL0`~`APPL2` 또는 `USER`를 사용합니다. (참고: `BW`는 Business Warehouse, 최근 Business Intelligence로 불리며 Data Analysis로 대시보드를 구성하는 영역)'],
        ['2. Size Category', 'How many records will the table probably contain — 예상 데이터 건수 구간. 예: 항공사 코드(`SCARR`) 같은 Master Table은 작게, 예약 테이블(`SBOOK`)은 크게 잡습니다.'],
        ['3. Logging', 'Log changes to the data records — 데이터 레코드의 수정 이력을 저장할지 여부.'],
        ['4. Table Buffer', 'Should the table records be buffered? — Application Server 메모리 버퍼 사용 여부. 버퍼 유형은 `Full Buffering`, `Generic Buffering`, `Single-Record Buffering` 3가지가 있습니다(필기 빈 번호 보완).']
      ]),
      gallery('SAP GUI 화면 가이드 · SE11 Transparent Table 생성부터 SE16 데이터 입력까지', [
        { badge: '1. Delivery & Maint.', src: 'assets/guides/se11-delivery-maintenance.png', caption: '`Delivery and Maintenance` 탭(`ZCARGO_F##`): `Delivery Class = A`(Application table)와 `Data Browser/Table View Editing = Display/Maintenance Allowed`를 지정합니다.' },
        { badge: '2. Fields', src: 'assets/guides/se11-table-fields.png', caption: '`Fields` 탭: 첫 필드 `MANDT`부터 Key 필드를 연속 지정하고, `VALUE(CURR)`와 `CURRENCY(CUKY)` 등 일반 필드를 정의합니다.' },
        { badge: '3. Currency/Qty Ref.', src: 'assets/guides/se11-currency-ref.png', caption: '`Currency/Quantity Fields` 탭: `CURR` 타입 `VALUE` 행에 `Reference table = ZCARGO_F##`, `Ref. field = CURRENCY`를 반드시 연결해야 활성화됩니다.' },
        { badge: '4. SE11 Create Entries', src: 'assets/guides/se11-create-entries-menu.png', caption: 'Activate 후 `Utilities → Table Contents → Create Entries`로 테스트 레코드를 바로 입력할 수 있습니다.' },
        { badge: '5. SE16 생성 아이콘', src: 'assets/guides/se16-create-icon.png', caption: '`SE16` Data Browser Initial Screen에서도 테이블명(`ZCARGO_F##`) 입력 후 상단 `Create` 아이콘(빨간 박스)으로 데이터를 입력할 수 있습니다.' }
      ], 2)),
    section('Database Access Using Index — Primary · Secondary Index', text(
      'SELECT 절로 데이터를 조회할 때 Primary Key 조건으로 검색하면 Primary Key에 자동 생성된 **Primary Index**를 통해 빠르게 접근할 수 있습니다. 반면 Key가 아닌 필드(Non-Key 필드) 조건만으로 조회하면 테이블 전체를 순차 탐색(Full Table Scan)할 가능성이 높아집니다. *(참고: DB Index는 데이터베이스 내부 색인 구조이며, 정렬된 Internal Table에서 쓰는 `BINARY SEARCH` 탐색 알고리즘과는 구분해서 이해해야 합니다.)*',
      '자주 검색하는 Non-Key 필드가 있다면 SE11의 Indexes 메뉴에서 **Secondary Index**를 추가할 수 있습니다. 예를 들어 학생 테이블(`ZSTUDENT_F##`)에서 학번이 Primary Key지만 학생 이름(`STUDENT_NM`)으로 자주 검색한다면 `Create Index`로 `MANDT` + `STUDENT_NM` 조합의 Secondary Index(`Z01`)를 등록합니다. SAP 항공 모델에서도 `SCUSTOM`(Primary Key: `MANDT`, `ID`)을 고객 이름(`NAME`)으로 자주 조회할 때 `MANDT` + `NAME`으로 Secondary Index를 두는 것과 같은 원리입니다.'),
      {
        type: 'compare',
        items: [
          {
            tag: '자동 생성',
            title: 'Primary Index',
            points: [
              '테이블의 Primary Key 필드로 자동 생성되는 기본 색인',
              'WHERE 절에 Primary Key 선두 조건을 주면 DB가 Primary Index를 활용해 빠르게 탐색',
              '테이블당 1개 존재하며 별도 생성 불필요'
            ]
          },
          {
            tag: 'SE11 Indexes에서 생성',
            title: 'Secondary Index',
            points: [
              'Non-Key 필드 조건 조회의 순차 탐색 비용을 줄이기 위해 추가 등록',
              'Create Index로 MANDT + [자주 조회하는 Secondary 필드] 구성',
              '인덱스가 너무 많으면 INSERT/UPDATE/DELETE 시 인덱스 갱신 비용이 증가하므로 꼭 필요한 조건에만 생성'
            ]
          }
        ]
      },
      image('assets/guides/se11-secondary-index.png', '`SE11` `Dictionary: Change Index` (`ZSTUDENT_F## / Z01`): `Standard index`를 선택하고 `Index Fields`에 `MANDT`와 자주 검색하는 `STUDENT_NM`을 등록한 화면입니다.', { badge: 'SE11 · Secondary Index' })),
    section('Database Access Using the Buffer — Table Buffer와 동기화', text(
      'SAP에는 DB 접근 횟수를 줄여 조회 속도를 높이기 위한 Table Buffer 개념이 있습니다. Application Server마다 하나의 Table Buffer를 두며, SE11 → Technical Settings에서 활성화와 버퍼링 유형을 설정합니다.'),
      table(['Table Buffer 3가지 종류', '적재 범위와 특징'], [
        ['1. Full Buffering', '테이블의 모든 레코드를 한 번에 Application Server 버퍼에 적재합니다. 크기가 작고 전체 조회가 잦은 코드·설정 테이블에 적합합니다.'],
        ['2. Generic Buffering', '앞쪽 일부 Key 필드를 `Generic Key`로 묶어 해당 키 영역만 버퍼에 적재합니다. `Number of Key Fields`는 `1`부터 `(Key Field 개수 - 1)`까지 지정할 수 있으며, 1번 Key 필드부터 지정한 개수만큼이 `Generic Key`가 됩니다.'],
        ['3. Single-Record Buffering', 'Key Field 전체를 `Generic Key`로 삼은 것과 같은 개념입니다. `SELECT SINGLE *`처럼 한 건의 데이터만 읽어올 때 그 레코드만 버퍼에 올립니다.']
      ]),
      {
        type: 'flow',
        caption: 'Application Server 버퍼와 Synchronization Table 동기화 흐름',
        steps: [
          { badge: '1. 변경 기록', title: 'DB 변경 → Synch Table 기록', desc: '버퍼는 복사본 개념이라 다른 사용자가 원본 DB를 수정하면 즉시 반영되지 않습니다. 테이블 변경이 일어나면 Synchronization Table에 변경 사실을 기록합니다.' },
          { badge: '2. 이벤트 확인', title: '접근 시 Synch Table 확인', desc: '변경된 테이블에 접근하는 동기화 이벤트가 발생하면 각 Application Server가 Synchronization Table을 읽어 변경 이력을 확인합니다.' },
          { badge: '3. 재적재', title: '기존 버퍼 삭제 후 최신 DB 등록', desc: '기존에 복사해 둔 버퍼를 삭제(무효화) 처리하고, 업데이트된 최신 DB 데이터를 다시 버퍼에 적재합니다.' }
        ]
      },
      {
        type: 'callout', style: 'point', title: '실시간 정합성이 필수인 테이블은 버퍼링 금지',
        body: '버퍼 동기화에는 시간차가 생기므로, **버퍼 데이터와 원본 DB 데이터가 실시간으로 정확히 일치해야 하는 테이블**(변경이 잦은 예약·전표·재고 테이블 등)에는 Table Buffer를 사용하면 안 됩니다. (참고: `SE11 Technical Settings`에서는 `Buffering` 허용 여부와 3가지 `Buffering Type` 중 접근 패턴에 맞는 방식을 선택해 적용합니다.)'
      },
      table(['Buffer 사용 Decision Tree 질문', '예 (YES)', '아니오 (NO)'], [
        ['Q1. 동기화가 실시간이 아니어도 괜찮고, 주로 읽기 전용인가요?', 'Q2로 이동', '버퍼 사용 안 함 (Not Allowed)'],
        ['Q2. 테이블 크기가 32 KB보다 작은가요?', 'Full Buffering', 'Q3로 이동'],
        ['Q3. SELECT SINGLE로 한 건씩 불러오는 경우가 많나요?', 'Single-Record Buffering', 'Q4로 이동'],
        ['Q4. 테이블 크기가 1 MB보다 큰가요? (약 1,000건 초과)', '레코드 수에 따라 Secondary Index vs Buffering 적용 여부 검토', 'Q5로 이동'],
        ['Q5. WHERE 절에 주로 앞쪽 Key 필드가 오나요?', 'Generic Buffering', 'Full Buffering']
      ]),
      code('Table Buffer 조회와 BYPASSING BUFFER', `REPORT zabap_f##_##.

DATA gs_scarr TYPE scarr.

START-OF-SELECTION.
  " 1) 일반적인 단일 레코드 조회 (버퍼가 활성화된 테이블이면 Table Buffer 활용)
  SELECT SINGLE *
    FROM scarr
    INTO gs_scarr
    WHERE carrid = 'LH'.

  IF sy-subrc = 0.
    WRITE: / '버퍼/표준 조회:', gs_scarr-carrid, gs_scarr-carrname.
  ENDIF.

  " 2) 버퍼를 우회해 DB 원본에서 최신 값을 직접 읽어야 할 때
  SELECT SINGLE *
    FROM scarr
    INTO gs_scarr
    BYPASSING BUFFER
    WHERE carrid = 'LH'.

  IF sy-subrc = 0.
    WRITE: / 'DB 직접 조회 :', gs_scarr-carrid, gs_scarr-carrname.
  ENDIF.`)),
    section('Input Checks — Fixed Values와 Foreign Keys', text(
      'ABAP Dictionary는 잘못된 데이터가 화면이나 테이블에 들어오는 것을 막기 위해 두 가지 대표적인 Input Checks(인풋 검사)를 제공합니다.'),
      {
        type: 'compare',
        items: [
          {
            tag: 'Domain · Value Range',
            title: '1. Creating Fixed Value',
            points: [
              'Domain의 Value Range 탭에서 정해진 값(Fixed Values / Intervals)만 입력되도록 제한',
              '설정한 고정값 목록이 화면의 F4 Help에 자동으로 디스플레이됨',
              '입력이 들어올 때만 검사하므로 이미 테이블에 들어가 있는 기존 데이터에는 소급 적용되지 않음'
            ]
          },
          {
            tag: 'Table · Check Table 연결',
            title: '2. Defining Foreign Keys',
            points: [
              '데이터 적합성·일치성 측면에서 타 컬럼/테이블과의 연결성(참조 무결성)을 검사',
              '예: 항공사 AA에 Counter 8이 없다면 입력 시 Check Table(예: SCOUNTER)에 존재 여부를 확인해 있으면 Confirm, 없으면 Reject',
              'Domain의 Value Range에 Value Table을 미리 지정해 두면 Foreign Key 생성 시 제안(Proposal)으로 활용 가능'
            ]
          }
        ]
      },
      text('**Foreign Key의 Cardinality(관계성)**', 'Check Table의 한 레코드와 Foreign Key Table의 레코드 간 대응 관계를 설정합니다.'),
      table(['Cardinality', '의미 (Check Table : Foreign Key Table)'], [
        ['1 : 1', '일대일 대응 (모든 값이 정확히 1건과 대응)'],
        ['1 : N', '모든 값이 다수 값(1건 이상)을 가짐'],
        ['1 : C', '일부 값이 일대일 대응됨 (0건 또는 1건)'],
        ['1 : CN', '일부 값이 다수 값을 가짐 (0건, 1건, 또는 여러 건)']
      ]),
      {
        type: 'practice',
        title: 'SE11에서 Foreign Key 설정 방법',
        steps: [
          { step: '1', action: 'Change Table (Fields 탭) 열기', detail: 'SE11에서 대상 테이블을 Change 모드로 열고 Fields 탭으로 이동합니다.' },
          { step: '2', action: '컬럼 선택 후 키 아이콘(Foreign Keys) 클릭', detail: '외래키 검사를 연결할 필드에 커서를 두고 상단 툴바의 Foreign Keys(열쇠 아이콘)를 누릅니다.' },
          { step: '3', action: 'Check Table 입력 후 Create Proposal', detail: 'Check Table 이름을 기입하고 Create Proposal을 눌러 필드 매핑 제안을 생성합니다. (Domain → Value Range에 Value Table을 미리 등록해 두면(예: ZMAJOR_F##) 자동으로 제안됩니다.)' },
          { step: '4', action: '필드 유형·Cardinality 선택 후 Copy', detail: 'Foreign Key Field Type(Key 필드인지, Key 필드가 아닌 Non-key field / Function field인지)과 Cardinality(1:1, 1:N, 1:C, 1:CN)를 선택한 뒤 Copy하고 Activate합니다.' }
        ]
      }),
    section('Text Table과 Where-Used List', text(
      'Text Table은 본체 테이블의 코드 값에 대해 다국어 설명 텍스트를 따로 보관하는 **언어전환용 테이블**입니다. 본체 테이블에 데이터를 입력하거나 조회할 때 Text Table에 선언한 설명 필드가 함께 디스플레이되며, 입력된 텍스트의 언어 코드는 `LANGU`(Data Element: `SPRAS`) 필드에 저장됩니다.'),
      {
        type: 'practice',
        title: 'SE11에서 Text Table 생성 방법',
        steps: [
          { step: '1', action: 'SE11에서 Text Table 생성', detail: 'SE11에서 Database Table을 새로 생성합니다(관례상 본체 테이블명 뒤에 T를 붙인 이름 사용).' },
          { step: '2', action: '본체 테이블의 Key Field만 그대로 복사', detail: '연결할 본체 테이블의 Key Field(예: MANDT + 코드 키 필드)를 동일하게 선언합니다.' },
          { step: '3', action: 'LANGU(SPRAS) 및 텍스트 필드 추가', detail: 'Key Field에 언어 필드 LANGU(Data Element: SPRAS)를 추가하고, 언어별 설명을 담을 텍스트 필드를 일반 필드로 추가합니다.' },
          { step: '4', action: 'Foreign Key 설정', detail: '본체 코드(Key) 필드에 Foreign Key를 연결할 때 Foreign Key Field Type 라디오 버튼을 Key fields of a text table로 설정합니다. LANGU 필드는 본체 테이블 키가 아니므로 본체 Foreign Key 매핑 대상에서 제외하거나 T002 언어 테이블 참조 시 Non-key-fields/candidates(필기의 non-key 필드)로 설정합니다.' }
        ]
      },
      {
        type: 'callout', style: 'tip', title: 'Domain 변경 전 Where-Used List 확인',
        body: '특정 `Domain`(또는 `Data Element`·테이블)이 시스템의 어떤 객체에서 사용되고 있는지 확인하려면 `SE11` 툴바의 **`Where-Used List`**(단축키 `Ctrl + Shift + F3`)를 사용합니다. 특히 Domain 길이나 타입을 변경하기 전에 영향 범위를 미리 파악하는 데 필수입니다.'
      },
      code('Text Table(T005T)과 sy-langu로 언어별 국가명 조회', `REPORT zabap_f##_##.

PARAMETERS p_carr TYPE spfli-carrid DEFAULT 'LH'.

TYPES: BEGIN OF ts_route,
         carrid    TYPE spfli-carrid,
         connid    TYPE spfli-connid,
         countryfr TYPE spfli-countryfr,
         cityfrom  TYPE spfli-cityfrom,
         cityto    TYPE spfli-cityto,
       END OF ts_route.

TYPES: BEGIN OF ts_country_text,
         land1 TYPE t005t-land1,
         landx TYPE t005t-landx,
       END OF ts_country_text.

DATA: gt_routes TYPE STANDARD TABLE OF ts_route,
      gs_route  TYPE ts_route,
      gt_texts  TYPE STANDARD TABLE OF ts_country_text,
      gs_text   TYPE ts_country_text.

START-OF-SELECTION.
  SELECT carrid connid countryfr cityfrom cityto
    FROM spfli
    INTO TABLE gt_routes
    WHERE carrid = p_carr
    ORDER BY connid.

  IF gt_routes IS NOT INITIAL.
    SELECT land1 landx
      FROM t005t
      INTO TABLE gt_texts
      FOR ALL ENTRIES IN gt_routes
      WHERE land1 = gt_routes-countryfr
        AND spras = sy-langu.
  ENDIF.

  LOOP AT gt_routes INTO gs_route.
    CLEAR gs_text.
    READ TABLE gt_texts INTO gs_text WITH KEY land1 = gs_route-countryfr.
    WRITE: / gs_route-carrid, gs_route-connid,
             gs_route-countryfr, gs_text-landx,
             gs_route-cityfrom, '->', gs_route-cityto.
  ENDLOOP.`)),
    section('Table Changes — Table Conversion과 Database Utility(SE14)', text(
      '이미 데이터가 들어 있는 Transparent Table의 구조를 크게 바꾸면(예: Key 변경, Data Element의 Domain 길이 축소, 타입 변경 등) SAP가 **Table Conversion**을 수행합니다. 테이블에 저장된 데이터가 비어 있으면 단순 재생성으로 끝나지만, 기존 데이터가 있을 때는 SAP가 임시 테이블 **`QCM`**(`QCM<테이블명>`)으로 데이터를 피신시킨 뒤 새 구조 테이블을 만들고 데이터를 다시 옮깁니다. 중간에 문제가 생기면 **`SE14`(Database Utility)**에서 수습합니다.',
      '특히 `Data Element`가 참조하는 `Domain` 길이를 **축소**할 때 `SE11`에서 저장·활성화만 시도하면 오류가 발생하므로 Database Utility에서 DB 조정 작업을 함께 진행해야 합니다.'),
      table(['Table Conversion 중 발생 가능한 3가지 오류', '원인과 주의사항'], [
        ['1. Tablespace Overflow', '변환 과정에서 원본과 임시 테이블(`QCM`)이 동시에 공간을 차지해 DB 저장 공간(Tablespace)이 부족해지는 오류'],
        ['2. Data Loss (데이터 손실)', '컬럼 길이를 줄이거나 Key 필드를 축소할 때 기존 값이 잘리거나 중복 키가 발생해 데이터가 유실될 위험'],
        ['3. Invalid Change of Type', '기존 데이터와 호환되지 않는 Data Type으로 변경(예: 문자열이 들어 있는 `CHAR` → 숫자형 `INT4`/`NUMC`)하여 변환이 실패하는 오류']
      ]),
      {
        type: 'practice',
        title: 'Domain 축소·구조 변경 시 Database Utility(SE14) 반영 절차',
        steps: [
          { step: '1', action: 'SE11에서 Database Utility 열기', detail: '대상 테이블 화면 상단 메뉴 Utilities → Database Object → Database Utility를 선택하거나 T-Code SE14로 진입합니다.' },
          { step: '2', action: 'Save data (Persist data) 옵션 확인', detail: '기존 레코드를 유지하기 위해 라디오 버튼이 Save data / Persist data로 선택되어 있는지 반드시 확인합니다.' },
          { step: '3', action: 'Activate and adjust database 실행', detail: 'Activate and adjust database 버튼을 눌러 Table Conversion과 DB 반영을 완료합니다.' }
        ]
      },
      gallery('SAP GUI 화면 가이드 · SE14 Database Utility 진입과 Activate and adjust database', [
        { badge: '1. SE11 메뉴', src: 'assets/guides/se14-menu-path.png', caption: '`SE11` 테이블 화면에서 `Utilities → Database Object → Database Utility`를 선택해 `SE14`로 진입합니다.' },
        { badge: '2. SE14 반영', src: 'assets/guides/se14-activate-adjust.png', caption: '`SE14`(`ZSTUDENT_F##`): `Status = Partially active` 상태에서 **`Persist data`**가 선택됐는지 확인한 뒤 **`Activate and adjust database`**(빨간 박스)를 실행합니다.' }
      ], 2),
      {
        type: 'callout', style: 'warning', title: 'Delete Database Table · Delete data 절대 금지',
        body: 'SE14(Database Utility)에서 **`Delete Database Table`** 또는 **`Delete data`**를 선택하면 현재 로그온한 클라이언트뿐만 아니라 **모든 클라이언트(Client)의 데이터베이스 테이블과 데이터가 전부 삭제**됩니다. 운영·공용 실습 환경에서는 절대 선택하지 마세요.'
      }),
    section('Enhancement — Standard Table과 Append Structure', text(
      '고객사가 `Z`나 `Y`로 만든 자체 개발 객체인 **CBO(Customer-Built Object)** 테이블이 아니라 **SAP의 Standard Table에 필드를 추가로 붙여 사용하고 싶을 때**(표준 필드 자체의 수정·삭제는 불가) **`Append Structure`**를 사용합니다.',
      '하나의 Standard Table에 Append Structure를 **N개 생성**할 수 있으며, 삭제가 필요할 때는 `SE11`에서 해당 Append Structure를 삭제합니다. 향후 SAP 업그레이드 시 표준 필드와 이름이 충돌하지 않도록 **추가하는 필드(컬럼) 이름은 반드시 `ZZ` 또는 `YY`로 시작**해야 하는 규칙(Rule)이 있습니다.'),
      {
        type: 'practice',
        title: 'SE11에서 Standard Table에 Append Structure 추가 방법',
        steps: [
          { step: '1', action: 'SE11에서 Standard Table 검색', detail: 'SE11에서 필드를 확장할 SAP Standard Table(예: SCARR, SPFLI 등)을 조회(Display)합니다.' },
          { step: '2', action: 'Append Structure 버튼 클릭', detail: '상단 툴바의 Append Structure 버튼을 눌러 고객용 Append Structure 이름(Z/Y 시작)을 생성합니다.' },
          { step: '3', action: 'ZZ/YY 컬럼 정의 및 활성화', detail: 'ZZ 또는 YY로 시작하는 필드명과 Component Type을 정의한 뒤 저장·Activate(Ctrl + F3)합니다.' }
        ]
      }),
    section('Views와 Maintenance View (SM30) · Dynamic Attachment', text(
      '11월 23일에 살펴본 SE11 View 4가지를 실제 생성 절차, **View별 Join 고정 규칙**, **`SM30` 기반 Maintenance View(Table Maintenance Generator)**, 그리고 원본 테이블 변경을 자동 반영하는 **`Dynamic Attachment`**까지 확장해 정리합니다.'),
      {
        type: 'practice',
        title: 'SE11에서 View 만드는 법',
        steps: [
          { step: '1', action: 'SE11에서 View 이름 작성 후 생성', detail: 'View 라디오 버튼을 선택하고 이름을 입력한 뒤 Create를 눌러 4가지 View 유형 중 하나를 선택합니다.' },
          { step: '2', action: 'Table/Join Conditions에서 테이블 입력 후 Relationships 선택', detail: '기준 테이블을 적고 Relationships 버튼을 누르면 테이블 간 Foreign Key를 바탕으로 Join Condition이 자동 처리됩니다.' },
          { step: '3', action: 'View Fields 탭에서 Display할 필드 선택', detail: 'View Fields 탭의 Table fields 버튼으로 각 테이블에서 표시할 컬럼을 선택합니다.' },
          { step: '4', action: 'Selection Conditions 지정', detail: 'Selection Conditions 탭에서 View에 표시할 행의 필터 조건을 선택·입력할 수 있습니다.' }
        ]
      },
      table(['View 4가지 유형', 'Join 고정 규칙', '목적과 특징 (필기 3번 Help view 보완)'], [
        ['1. Database view', '`INNER JOIN` 고정', '여러 개의 테이블에서 컬럼을 골라 Join해 Display 가능 (조인 조건에 매치되는 데이터만 조회)'],
        ['2. Projection view', '단일 테이블 (Join 없음)', '하나의 테이블 안에서만 컬럼을 골라 Display 가능하며, 간단한 `Selection Condition`을 걸어 필요한 행만 추출 가능'],
        ['3. Help view', '`LEFT OUTER JOIN` 고정', 'Search Help의 데이터 조회(Selection Method)에서 기준 테이블 행을 유지하는 Outer Join이 필요할 때 사용'],
        ['4. Maintenance view', '`LEFT OUTER JOIN` 고정', '아주 관련이 깊은 테이블들을 모아 `SM30`에서 유지보수하는 용도(실무에서는 보통 여러 테이블보다 **딱 하나의 테이블**을 대상으로 유지보수하는 경우도 많음)']
      ]),
      {
        type: 'compare',
        items: [
          {
            tag: 'Database view 고정',
            title: 'Inner Join',
            points: [
              'Join Condition에 양쪽 모두 매치되는 데이터만 결과에 표시',
              'Database view에서는 항상 Inner Join으로 동작'
            ]
          },
          {
            tag: 'Help view · Maintenance view 고정',
            title: 'Outer Join (LEFT OUTER JOIN)',
            points: [
              'Join Condition에 매치되는 데이터뿐만 아니라 기준 테이블(왼쪽 테이블)의 행까지 모두 표시',
              'Help view와 Maintenance view는 LEFT OUTER JOIN으로 고정'
            ]
          }
        ]
      },
      {
        type: 'practice',
        title: 'Maintenance View · Table Maintenance Generator 설정 (SM30)',
        steps: [
          { step: '1', action: 'Utilities → Table Maintenance Generator 실행', detail: 'Maintenance View 또는 Customer Table의 SE11 화면에서 Utilities → Table Maintenance Generator로 진입합니다. Maintenance Dialog는 최대 2개 화면(Overview / Detail view)까지 구성할 수 있습니다.' },
          { step: '2', action: 'Authorization Group 및 Maintenance 전용 Function Group 지정', detail: 'Authorization Group은 보통 &NC&(권한 그룹 미지정)로 설정하고, Maintenance Dialog 생성을 위해 일반 로직과 분리된 Maintenance 전용 Function Group을 지정합니다.' },
          { step: '3', action: 'Maint. Screen No. 지정 (Find Scr. Number(s) 활용)', detail: '스크린 번호는 1~9999 중 지정하되 1000~1010은 영구결번이라 사용할 수 없습니다. Find Scr. Number(s)로 세 가지 옵션 중 하나를 선택할 수 있으며, 나중에 스크린을 끼워 넣기 편하도록 보통 한 자리 수는 잘 사용하지 않습니다.' },
          { step: '4', action: 'SM30에서 Overview · Detail view 유지보수', detail: '생성이 끝나면 SM30에서 데이터를 관리합니다. 2-step 구성 시 Overview 목록에서 행을 더블클릭해 Detail view로 접근(access)합니다.' }
        ]
      },
      {
        type: 'compare',
        items: [
          {
            tag: 'Maintenance View 장점',
            title: '간편한 유지보수',
            points: [
              '별도 화면 코딩 없이 SM30에서 간단한 데이터 조회·입력·수정을 빠르게 처리',
              '오직 Customer Table(Z/Y)만 Maintenance View / SM30으로 관리 (Standard Table은 SAP 표준 방식으로 따로 관리)'
            ]
          },
          {
            tag: 'Maintenance View 단점 · 제약',
            title: '동시 수정 Lock · 비동기 업데이트',
            points: [
              '기본적으로 비동기화 업데이트 방식으로 동작',
              '테이블 단위 Lock이 걸려 다른 사용자가 수정 중이면 동시에 수정할 수 없음'
            ]
          }
        ]
      },
      text('**Dynamic Attachment**', '원본 테이블의 필드가 추가·수정돼도 참조된 View에 자동으로 반영되도록 하는 설정입니다. `View Fields` 탭에서 아래 표처럼 `*`를 지정하면 해당 테이블의 모든 필드가 동적으로 연결됩니다.'),
      table(['View Field', 'Table', 'Field'], [
        ['`*`', '테이블 이름', '`*`']
      ]),
      {
        type: 'callout', style: 'point', title: 'Dynamic Attachment에서 - 제외와 중복 필드 에러 주의',
        body: '전체 포함(`*`) 상태에서 원하지 않는 특정 필드는 `View Field` 열에 **`-`**를 입력해 제외할 수 있습니다. 특히 조인된 여러 테이블에 **이름이 같은 필드**가 있을 때 중복 필드를 `-`로 빼주지 않으면 View 활성화 시 **에러**가 발생합니다.'
      })
  ], '11/23 · 11/24 · 11/25', [
    ['`ZABAP_F##_18`', 'ABAP Flat(Simple & Nested) Structure'],
    ['`ZABAP_F##_19`', 'ABAP Deep Structure'],
    ['`ZBC430S_DATA_ELEMENTS`', 'Program SAPBC430S_DATA_ELEMENTS'],
    ['`ZBC430S_F##_STRUCT_NESTED`', 'Report SAPBC430S_STRUCT_NESTED'],
    ['`ZBC430S_F##_STRUCT_DEEP`', 'Report SAPBC430S_STRUCT_DEEP (Deep Structure)']
  ]);

  // Assemble BC400 (Unit 1–7 · 13) documents from the curated raw sections + textbook Exercise guides.
  const normalizeLegacyLinks = obj => JSON.parse(
    JSON.stringify(obj)
      .replaceAll('[[abap-types|자료형과 초기값]]', '[[unit-03|Unit 3 · ABAP 기본 언어 요소]]')
      .replaceAll('[[abap-types|Structure]]', '[[unit-05|Unit 5 · Structure]]')
      .replaceAll('[[abap-loops|sy-subrc]]', '[[unit-03|sy-subrc]]')
      .replaceAll('[[abap-modularization|프로그램 모듈화]]', '[[unit-04|Unit 4 · ABAP 모듈화 기법]]')
      .replaceAll('[[abap-data-report|Internal Table]]', '[[unit-05|Unit 5 · Internal Table]]')
      .replaceAll('[[abap-open-sql|Open SQL]]', '[[unit-06|BC400 Unit 6 · Open SQL]]')
      .replaceAll('[[abap-dictionary|ABAP Dictionary]]', '[[bc430-01|BC430 · ABAP Dictionary]]')
  );

  const take = (rawId, title, tab, badge, page) => {
    const found = raw[rawId]?.sections.find(s => s.title === title);
    if (!found) throw new Error(`Missing raw section: ${rawId}/${title}`);
    return { ...normalizeLegacyLinks(found), tab, badge, page };
  };

  const exSec = (tab, badge, page, title, ...blocks) => ({ tab, badge, page, kind: 'exercise', title, blocks });
  const pendingSec = (tab, badge, page, title, note) => ({
    tab, badge, page, title,
    pendingNote: note || `준비 중 · 교재 p. ${page} 내용을 수업 진도에 맞춰 정리할 예정입니다.`,
    blocks: []
  });

  function putCourseUnit(course, idPrefix, categoryId, stepPrefix, num, koTitle, enTitle, page, summary, aliases, sectionTabs, sections, dates = '', programs = [], pkg = 'ZBC400_F##') {
    const id = `${idPrefix}-${String(num).padStart(2, '0')}`;
    const lessonCount = sectionTabs
      .filter(t => t.kind === 'lesson')
      .reduce((sum, t) => {
        const range = String(t.badge || '').match(/^L(\d+)[–-](\d+)$/);
        return sum + (range ? Number(range[2]) - Number(range[1]) + 1 : 1);
      }, 0);
    const exTab = sectionTabs.find(t => t.kind === 'exercise');
    const fullSections = [...sections];
    if (dates) fullSections.push(source(dates, programs, pkg));
    docs[id] = {
      id,
      track: 'abap',
      course,
      categoryId,
      stepNum: `${stepPrefix}${String(num).padStart(2, '0')}`,
      unitNum: num,
      unitMeta: {
        course,
        number: num,
        page,
        koTitle,
        enTitle,
        lessonCount,
        exerciseRange: exTab?.badge || '',
        dates: dates || ''
      },
      title: `${course} Unit ${num} · ${koTitle}`,
      subtitle: `${enTitle} · ${course} 교재 p. ${page}${exTab?.badge ? ` · ${exTab.badge}` : ''}`,
      summary,
      aliases,
      lessonDates: dates ? dates.split(' · ').map(d => '2026-' + d.replace('/', '-')) : [],
      defaultTab: 'all',
      hideSectionNumbers: true,
      sectionTabs,
      sections: fullSections,
      tcodes: [],
      specs: {}
    };
  }
  const putUnit = (...args) => putCourseUnit('BC400', 'unit', 'abap-curriculum', 'U', ...args);
  const putBc430 = (...args) => putCourseUnit('BC430', 'bc430', 'abap-bc430', 'D', ...args);
  const putBc410 = (...args) => putCourseUnit('BC410', 'bc410', 'abap-bc410', 'S', ...args);
  const putBc405 = (...args) => putCourseUnit('BC405', 'bc405', 'abap-bc405', 'R', ...args);

  putUnit(1, 'ABAP 프로그램의 흐름', 'Flow of an ABAP Program', 1,
    'SAP GUI 요청이 Dispatcher와 Work Process를 거쳐 처리되는 아키텍처 흐름과 ABAP Program 유형·Include 저장소 객체를 정리합니다.',
    ['SAP 시스템 구조', 'Dispatcher', 'Work Process', '워크 프로세스', 'Message Server', 'Gateway', 'ICM', 'SAP GUI', 'Program 종류와 Include', 'Include Program', 'Include 프로그램', '리포트 프로그램', 'Module Pool'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 3', label: 'ABAP 프로그램 처리 과정', desc: 'Lesson: Describing the Processing of ABAP Programs (p. 3) — SAP 요청 처리 흐름, Work Process, 통신 구성 요소, Program 종류와 Include를 정리합니다.' }
    ],
    [
      take('sap-architecture', '요청 처리 흐름', 'l1', 'Lesson 1', 'p. 3'),
      take('sap-architecture', 'Work Process와 잠금', 'l1', 'Lesson 1', 'p. 3'),
      take('sap-architecture', '통신 구성 요소', 'l1', 'Lesson 1', 'p. 3'),
      take('abap-program-types', 'Program과 저장소 객체', 'l1', 'Lesson 1', 'p. 3'),
      take('abap-program-types', 'Include와 모듈화', 'l1', 'Lesson 1', 'p. 3')
    ],
    '11/11 · 11/17'
  );

  putUnit(2, 'ABAP Workbench', 'ABAP Workbench', 19,
    'ABAP Workbench(SE80·SE38·SE09·SE93) 탐색, Package와 Change Request 관리, Program 기본 작성·전송, 트랜잭션 생성과 Exercise 1–3 실습 가이드를 정리합니다.',
    ['개발 객체와 전송 관리', 'ABAP Workbench', '패키지', 'Package', 'Change Request', 'CTS', 'Transport Request', 'Workbench Request', 'Customizing Request', 'Transport'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 21', label: 'Workbench 소개', desc: 'Lesson: Introducing the ABAP Workbench (p. 21) — DEV·QAS·PRD 시스템 구성과 SE80 Object Navigator 활용을 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 30', label: '개발 프로젝트 구성', desc: 'Lesson: Organizing ABAP Development Projects (p. 30) — Package와 Change Request·Task 관리 원칙을 정리합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 40', label: 'ABAP 프로그램 개발', desc: 'Lesson: Developing ABAP Programs (p. 40) — ABAP 문장·주석 기초와 작성 → 검사 → 활성화 → 전송 흐름을 정리합니다.' },
      { id: 'l4', kind: 'lesson', badge: 'L4', page: 'p. 55', label: '프로젝트 마무리 · T-Code', desc: 'Lesson: Finalizing ABAP Development Projects (p. 55) — SE93 Transaction Code 생성과 릴리스 절차를 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 1–3', page: 'p. 37–59', label: 'Exercise 1–3', desc: '교재 Exercise 1(Package 생성), Exercise 2(간단한 Program 개발), Exercise 3(Transaction 생성) 실습 체크포인트를 정리합니다.' }
    ],
    [
      take('abap-development', '개발·품질·운영 시스템', 'l1', 'Lesson 1', 'p. 21'),
      take('abap-development', 'SE80에서 Program이 안 보일 때', 'l1', 'Lesson 1', 'p. 21'),
      take('abap-development', 'Package와 Change Request', 'l2', 'Lesson 2', 'p. 30'),
      take('abap-basics', '문장과 주석', 'l3', 'Lesson 3', 'p. 40'),
      take('abap-development', '작성에서 전송까지', 'l3', 'Lesson 3', 'p. 40'),
      take('abap-development', 'Transaction Code 생성', 'l4', 'Lesson 4', 'p. 55'),
      exSec('ex', 'Exercise 1', 'p. 37', 'Exercise 1: Create a Package',
        text('SE80(Object Navigator)에서 본인 실습용 Package(`ZBC400_F##`)를 생성하고 Workbench Change Request에 연결하는 실습입니다.'),
        { type: 'practice', title: 'Exercise 1 핵심 확인 포인트', steps: [
          { step: '1', action: 'SE80에서 Package 선택 후 이름 입력', detail: 'Repository Browser에서 Package를 고르고 ZBC400_F##(본인 번호)을 입력해 생성합니다.' },
          { step: '2', action: 'Transport Layer · Change Request 확인', detail: '로컬 $TMP와 전송 대상 Package의 차이를 구분하고, Workbench Request와 본인 Task에 기록되는지 확인합니다.' }
        ] }),
      exSec('ex', 'Exercise 2', 'p. 51', 'Exercise 2: Develop a Simple ABAP Program',
        text('SE80/SE38에서 첫 실행 가능 Program(`ZBC400_F##_HELLO` · `ZABAP_F##_01` · `ZABAP_F##_02`)을 만들고 저장 → 문법 검사(`Ctrl + F2`) → 활성화(`Ctrl + F3`) → 실행(`F8`) 흐름을 익힙니다.'),
        table(['연계 실습 Program', '핵심 연습 포인트'], [
          ['`ZBC400_F##_HELLO`', '교재 Exercise 2: 첫 실행 가능 Program 작성·활성화·실행'],
          ['`ZABAP_F##_01` · `ZABAP_F##_02`', '`WRITE` 출력, 마침표(`.`), 주석(`*`, `"`), 체인 문법(`:`)']
        ])),
      exSec('ex', 'Exercise 3', 'p. 59', 'Exercise 3: Create a Transaction',
        text('SE93(Transaction Maintenance)에서 작성한 Report Program을 실행하는 Report Transaction을 생성하고 SAP GUI 명령 필드에서 직접 호출해 봅니다.'),
        { type: 'callout', style: 'tip', title: 'SE93 유형 선택 주의', body: '실행 가능 Report Program에는 **Program and selection screen (report transaction)** 유형을 선택합니다. 생성 후 명령 필드(`/nZ...`)로 바로 실행되는지 확인하세요.' })
    ],
    '11/11 · 11/12 · 11/20',
    [
      ['`ZABAP_F##_01`', 'ABAP Write statement'],
      ['`ZABAP_F##_02`', 'ABAP Syntax'],
      ['`ZBC400_F##_HELLO`', 'Program ZBC400_F##_HELLO (Exercise 2)']
    ]
  );

  putUnit(3, 'ABAP 기본 언어 요소', 'Basic ABAP Language Elements', 73,
    '기본 데이터 객체(자료형·길이·초기값·Text Symbol), 조건·반복문·시스템 필드·Message Class·예외, ABAP Debugger와 Exercise 4–5 실습 가이드를 정리합니다.',
    ['ABAP 기초', '자료형과 초기값', '반복문과 시스템 필드', '디버깅과 메시지', 'DATA', 'PARAMETERS', 'CLEAR', 'TYPE', 'LIKE', '자료형', 'DATA TYPE', '초기값', 'DECFLOAT16', 'DECFLOAT34', 'XSTRING', 'DO', 'WHILE', 'sy-index', 'sy-tabix', 'sy-subrc', 'sy-dbcnt', 'sy-uname', '시스템 필드', '디버깅', 'Debugger', '중단점', 'Text Symbol', 'Text Element', 'Selection Texts', 'Message Class', 'MESSAGE-ID', '메시지 클래스', 'MESSAGE'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 75', label: '기본 데이터 객체', desc: 'Lesson: Defining Elementary Data Objects (p. 75) — 변수 선언, 기본/길이 지정 자료형, 초기값, Text Symbol을 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 87', label: '기본 ABAP 문장', desc: 'Lesson: Using Basic ABAP Statements (p. 87) — 입출력, 반복문(DO/WHILE), 시스템 필드, Message Class(SE91 · REPORT MESSAGE-ID)와 예외를 정리합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 104', label: 'ABAP Debugger 분석', desc: 'Lesson: Analyzing Programs with the ABAP Debugger (p. 104) — 중단점 설정, F5 단계 실행, ST22 덤프 확인을 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 4–5', page: 'p. 97–113', label: 'Exercise 4–5', desc: '교재 Exercise 4(기본 ABAP 문장 활용)와 Exercise 5(Debugger 단계 실행) 실습 체크포인트를 정리합니다.' }
    ],
    [
      take('abap-basics', '변수 선언과 대입', 'l1', 'Lesson 1', 'p. 75'),
      take('abap-types', '주요 기본 타입', 'l1', 'Lesson 1', 'p. 75'),
      take('abap-types', '길이를 지정하는 타입', 'l1', 'Lesson 1', 'p. 75'),
      take('abap-types', '초기값 확인', 'l1', 'Lesson 1', 'p. 75'),
      take('abap-types', 'Text Symbol과 번역', 'l1', 'Lesson 1', 'p. 75'),
      take('abap-basics', '입력과 출력', 'l2', 'Lesson 2', 'p. 87'),
      take('abap-loops', '반복문 비교', 'l2', 'Lesson 2', 'p. 87'),
      take('abap-loops', 'CONTINUE와 EXIT', 'l2', 'Lesson 2', 'p. 87'),
      take('abap-loops', '자주 보는 시스템 필드', 'l2', 'Lesson 2', 'p. 87'),
      take('abap-debug-messages', '메시지 유형', 'l2', 'Lesson 2', 'p. 87'),
      take('abap-debug-messages', '직접 문구와 Message Class (SE91 · REPORT 선언)', 'l2', 'Lesson 2', 'p. 87'),
      take('abap-debug-messages', '예외와 반환 코드', 'l2', 'Lesson 2', 'p. 87'),
      take('abap-debug-messages', '디버깅 순서', 'l3', 'Lesson 3', 'p. 104'),
      exSec('ex', 'Exercise 4', 'p. 97', 'Exercise 4: Use Basic ABAP Statements',
        text('산술 연산, 조건 분기(`IF`/`CASE`), 반복문(`DO`/`WHILE`), `sy-subrc` 반환 코드 확인을 실습합니다.'),
        table(['연계 실습 Program', '핵심 연습 포인트'], [
          ['`ZBC400_F##_COMPUTE` · `ZABAP_F##_04`', '기본 사칙연산, `DIV`/`MOD`, 0으로 나누기 예외 및 결과 출력'],
          ['`ZABAP_F##_03` · `ZABAP_F##_05`', '기본 자료형·초기값(`CLEAR`, `IS INITIAL`)과 `IF`/`ELSEIF` 조건 분기'],
          ['`ZBC400_F##_LOOP` · `ZABAP_F##_06~07`', '`DO`/`WHILE`/`CONTINUE`/`EXIT`, `sy-index`, `sy-subrc` 확인']
        ])),
      exSec('ex', 'Exercise 5', 'p. 113', 'Exercise 5: Debug Statements on Elementary Data Objects',
        text('작성한 Program에 중단점(Session Breakpoint)을 설정하고 ABAP 디버거에서 한 단계씩 실행하며 변수와 `sy-*` 시스템 필드의 변화를 관찰합니다.'),
        { type: 'practice', title: 'Exercise 5 디버깅 점검 체크리스트', steps: [
          { step: '1', action: '중단점 설정 후 실행(F8)', detail: 'SE38/SE80 편집기 왼쪽 회색 여백을 클릭해 Session Breakpoint를 찍고 F8로 실행합니다.' },
          { step: '2', action: 'F5(Single Step)로 변수 값 추적', detail: '변수를 더블클릭해 Variables 탭에 등록하고 대입·CLEAR·반복문마다 값과 sy-index·sy-subrc가 어떻게 바뀌는지 확인합니다.' }
        ] })
    ],
    '11/11 · 11/12 · 11/13 · 11/16 · 11/17',
    [
      ['`ZABAP_F##_03`', 'ABAP Data Type & Elementary Data Objects'],
      ['`ZABAP_F##_04`', 'ABAP Calculation'],
      ['`ZABAP_F##_05`', 'ABAP IF Conditional Statement'],
      ['`ZABAP_F##_06`', 'ABAP Loop Statement'],
      ['`ZABAP_F##_07`', 'ABAP sy-subrc System Field'],
      ['`ZBC400_F##_COMPUTE`', 'Program ZBC400_F##_COMPUTE (Exercise 4)'],
      ['`ZBC400_F##_LOOP`', 'Program ZBC400_F##_LOOP']
    ]
  );

  putUnit(4, 'ABAP 모듈화 기법', 'Modularization Techniques in ABAP', 125,
    'Subroutine(FORM/PERFORM), Function Group·Function Module(SE37), BAPI와 RFC, Global·Local Class(SE24)와 Exercise 6–12 실습 가이드를 정리합니다.',
    ['프로그램 모듈화', 'BAPI와 RFC', '클래스와 메서드', 'Subroutine', '서브루틴', 'FORM', 'PERFORM', 'Function Group', 'Function Module', '함수 모듈', 'BAPI', 'RFC', 'RETURN', 'Global Class', 'Local Class', 'Static Method', 'Instance Method', '글로벌 클래스', '로컬 클래스', '정적 메서드', '인스턴스 메서드', '참조 변수', 'TYPE REF TO'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 127', label: '모듈화 개요', desc: 'Lesson: Explaining Modularization (p. 127) — Subroutine·Function Module·Method 3가지 모듈화 방식을 비교합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 134', label: 'Subroutine (FORM)', desc: 'Lesson: Defining and Calling Subroutines (p. 134) — USING/CHANGING과 VALUE(...) 값·참조 전달을 정리합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3–4', page: 'p. 155 · 172', label: 'Function Module 호출·생성', desc: 'Lesson: Calling & Creating Function Modules (p. 155 · p. 172) — Function Group(SAPL/TOP/UXX)과 호출 방향을 정리합니다.' },
      { id: 'l5', kind: 'lesson', badge: 'L5', page: 'p. 187', label: 'BAPI와 RFC', desc: 'Lesson: Describing Business Application Programming Interfaces (p. 187) — RFC와 BAPI의 관계 및 RETURN 오류 처리를 정리합니다.' },
      { id: 'l6', kind: 'lesson', badge: 'L6–7', page: 'p. 193 · 212', label: 'Global Class · Method', desc: 'Lesson: Calling & Creating Global Classes and Static Methods (p. 193 · p. 212) — Static(`=>`)·Instance(`->`) 호출과 SE24 Class를 정리합니다.' },
      { id: 'l8', kind: 'lesson', badge: 'L8', page: 'p. 225', label: 'Local Class', desc: 'Lesson: Using Local Classes (p. 225) — DEFINITION/IMPLEMENTATION과 PUBLIC·PROTECTED·PRIVATE 접근 제어를 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 6–12', page: 'p. 149–219', label: 'Exercise 6–12', desc: '교재 Exercise 6(Subroutine), Exercise 7–9(Function Group·Function Module), Exercise 10–12(Global Class·Static Method) 실습 가이드를 정리합니다.' }
    ],
    [
      take('abap-modularization', '모듈화 방식', 'l1', 'Lesson 1', 'p. 127'),
      take('abap-modularization', 'Subroutine 매개변수', 'l2', 'Lesson 2', 'p. 134'),
      take('abap-modularization', 'Function Group과 Function Module', 'l3', 'Lesson 3–4', 'p. 155 · 172'),
      take('abap-modularization', '호출자와 함수의 방향', 'l3', 'Lesson 3–4', 'p. 155 · 172'),
      take('abap-bapi', 'BAPI와 RFC의 관계', 'l5', 'Lesson 5', 'p. 187'),
      take('abap-bapi', '입출력과 오류 처리', 'l5', 'Lesson 5', 'p. 187'),
      take('abap-objects', 'Global Class와 Local Class', 'l6', 'Lesson 6–7', 'p. 193 · 212'),
      take('abap-objects', 'Static 호출과 Instance 호출', 'l6', 'Lesson 6–7', 'p. 193 · 212'),
      take('abap-objects', 'Local Class의 정의와 구현', 'l8', 'Lesson 8', 'p. 225'),
      exSec('ex', 'Exercise 6', 'p. 149', 'Exercise 6: Implement Subroutines',
        text('`FORM ... ENDFORM`과 `PERFORM`으로 계산 로직을 분리하고 `USING VALUE(...)` vs `CHANGING` 전달 방식 차이를 확인합니다.'),
        table(['연계 실습 Program', '핵심 연습 포인트'], [
          ['`ZBC400_F##_SUBROUTINE`', '교재 Exercise 6: Subroutine 정의·호출 및 매개변수 매핑'],
          ['`ZABAP_F##_08` · `ZABAP_F##_09`', 'Subroutine 생성과 값 전달 vs 참조 전달 비교']
        ])),
      exSec('ex', 'Exercise 7–9', 'p. 165 · 175 · 179', 'Exercise 7–9: Call · Create Function Group & Function Module',
        text('Report의 ABAP Editor에서 Pattern으로 기존 Function Module 호출문을 삽입(Ex 7)한 뒤, 직접 Function Group(Ex 8)과 Function Module(Ex 9)을 생성·활성화해 Report에서 `CALL FUNCTION`으로 호출합니다.'),
        table(['Exercise / Program', '핵심 확인 포인트'], [
          ['Ex 7 (`ZBC400_F##_FUNCTION_MODULE`, `ZABAP_F##_10`)', 'Pattern → `CALL FUNCTION`으로 호출문 삽입 · SE37에서 Interface(`IMPORTING`↔`EXPORTING`) 방향 확인 및 `EXCEPTIONS` · `sy-subrc` 처리'],
          ['Ex 8–9 (`ZBC400_F##_FUNCTION_MODULE_2`)', 'Function Group 생성(`SAPL...`, `TOP`/`UXX` Include 활성화) 후 직접 만든 Function Module 호출·테스트']
        ])),
      exSec('ex', 'Exercise 10–12', 'p. 205 · 217 · 219', 'Exercise 10–12: Global Class & Static Method',
        text('SE24 Global Class의 Static Method를 호출(Ex 10)하고, 직접 Simple Global Class(Ex 11)와 Static Method(Ex 12)를 구현·활성화합니다.'),
        table(['Exercise / Program', '핵심 확인 포인트'], [
          ['Ex 10 (`ZBC400_F##_GLOBAL_CLASS_1`, `ZABAP_F##_11`)', 'Static Method(`Class=>Method( )`)와 Instance Method(`참조->Method( )`) 구분'],
          ['Ex 11–12 (`ZBC400_F##_GLOBAL_CLASS_2`, `ZABAP_F##_12`)', 'SE24 Global Class 생성·`PUBLIC`/`PRIVATE` 가시성 설정과 Local Class 구현 비교']
        ]))
    ],
    '11/16 · 11/17 · 11/18',
    [
      ['`ZABAP_F##_08`', 'ABAP Subroutine'],
      ['`ZABAP_F##_09`', 'ABAP Subroutine Parameters'],
      ['`ZABAP_F##_10`', 'ABAP Function Module'],
      ['`ZABAP_F##_11`', 'ABAP Call Class Method'],
      ['`ZABAP_F##_12`', 'ABAP Local Class'],
      ['`ZBC400_F##_SUBROUTINE`', 'Program ZBC400_F##_SUBROUTINE (Exercise 6)'],
      ['`ZBC400_F##_FUNCTION_MODULE`', 'Function Module 실습 1 (Exercise 7)'],
      ['`ZBC400_F##_FUNCTION_MODULE_2`', 'Function Module 실습 2 (Exercise 9)'],
      ['`ZBC400_F##_GLOBAL_CLASS_1`', 'Global Class 실습 1 (Exercise 10)'],
      ['`ZBC400_F##_GLOBAL_CLASS_2`', 'Global Class 실습 2 (Exercise 11–12)']
    ]
  );

  putUnit(5, '복합 데이터 객체', 'Complex Data Objects', 239,
    'Structure(MOVE-CORRESPONDING)와 Internal Table(STANDARD · SORTED · HASHED, 선언 10가지, 행 조작, 정렬, CLEAR/Header Line) 및 Exercise 13–14를 정리합니다.',
    ['복합 데이터 객체', '구조체', 'Structure', 'Work Area', 'MOVE-CORRESPONDING', '내부 테이블', 'Internal Table', 'STANDARD TABLE', 'SORTED TABLE', 'HASHED TABLE', 'Header Line', 'OCCURS', 'LOOP AT WHERE', '조건에 맞는 행만 반복'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 240', label: 'Structure', desc: 'Lesson: Using Structured Data Objects (p. 240) — 로컬·글로벌 Structure Type 선언과 MOVE-CORRESPONDING을 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 253', label: 'Internal Table', desc: 'Lesson: Using Internal Tables (p. 253) — 3가지 테이블 종류, TYPE/LIKE 10가지 선언, CRUD·VALUE #( )·SORT·CLEAR·Header Line을 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 13–14', page: 'p. 247 · 273', label: 'Exercise 13–14', desc: '교재 Exercise 13(Structure 활용)과 Exercise 14(Internal Table 활용) 실습 체크포인트를 정리합니다.' }
    ],
    [
      take('abap-types', 'Structure 선언과 컴포넌트', 'l1', 'Lesson 1', 'p. 240'),
      take('abap-types', 'Structure 간 MOVE-CORRESPONDING', 'l1', 'Lesson 1', 'p. 240'),
      take('abap-data-report', 'Internal Table의 종류와 접근', 'l2', 'Lesson 2', 'p. 253'),
      take('abap-data-report', 'Internal Table 타입과 변수 선언', 'l2', 'Lesson 2', 'p. 253'),
      take('abap-data-report', '행 추가·조회·수정·삭제', 'l2', 'Lesson 2', 'p. 253'),
      take('abap-data-report', 'VALUE #( )로 여러 행 한 번에 넣기 (New Syntax)', 'l2', 'Lesson 2', 'p. 253'),
      take('abap-data-report', 'Internal Table 정렬', 'l2', 'Lesson 2', 'p. 253'),
      take('abap-data-report', 'CLEAR·REFRESH·FREE', 'l2', 'Lesson 2', 'p. 253'),
      take('abap-data-report', 'Header Line과 OCCURS — 기존 코드 읽기', 'l2', 'Lesson 2', 'p. 253'),
      exSec('ex', 'Exercise 13', 'p. 247', 'Exercise 13: Use Structured Data Objects',
        text('로컬 Structure Type(`ts_`)과 글로벌 구조(`BC400_S_FLIGHT`)를 참조해 Structure Variable(`gs_`)를 선언하고 `MOVE-CORRESPONDING`으로 컴포넌트를 복사합니다.'),
        table(['연계 실습 Program', '핵심 연습 포인트'], [
          ['`ZBC400_F##_STRUCTURE` · `ZABAP_F##_13`', 'Structure 컴포넌트 접근(`gs_carrier-carrid`)과 `MOVE-CORRESPONDING` 필드명 매칭 확인']
        ])),
      exSec('ex', 'Exercise 14', 'p. 273', 'Exercise 14: Use Internal Tables',
        text('`STANDARD` · `SORTED` · `HASHED` Internal Table과 Work Area 선언을 비교하고 `APPEND`/`INSERT`/`READ TABLE`/`MODIFY`/`DELETE`/`SORT`를 실습합니다.'),
        table(['연계 실습 Program', '핵심 연습 포인트'], [
          ['`ZABAP_F##_14` · `ZABAP_F##_16`', 'Internal Table & Work Area 10가지 선언 방식(`TYPE`/`LIKE`, `TABLE OF`/`LINE OF`)과 CRUD'],
          ['`ZABAP_F##_15` · `ZBC430S_ITAB_SORTED`', 'Header Line(`itab` vs `itab[]`) 구분과 `SORTED TABLE` 자동 정렬·키 접근 확인']
        ]))
    ],
    '11/18 · 12/29',
    [
      ['`ZABAP_F##_13`', 'ABAP Structure Variable'],
      ['`ZABAP_F##_14`', 'ABAP Internal Table'],
      ['`ZABAP_F##_15`', 'ABAP Header Line'],
      ['`ZABAP_F##_16`', 'ABAP Internal table & Work area'],
      ['`ZABAP_F##_21`', 'ABAP No -'],
      ['`ZBC400_F##_STRUCTURE`', 'Program ZBC400_F##_STRUCTURE (Exercise 13)'],
      ['`ZBC430S_ITAB_SORTED`', 'Program SAPBC430S_ITAB_SORTED (Exercise 14 연계)']
    ]
  );

  putUnit(6, '데이터 모델링과 데이터 조회', 'Data Modeling and Data Retrieval', 283,
    'SAP 항공 데이터 모델과 Open SQL(단건·다건 조회, 조건·집계, JOIN·서브쿼리·FOR ALL ENTRIES, CUD·트랜잭션·구문법 규칙) 및 Exercise 15–18을 정리합니다. ABAP Dictionary 심화 전체는 BC430 Unit 1–9로 분리되어 있습니다.',
    ['Open SQL', 'ABAP SQL', 'SELECT SINGLE', 'CORRESPONDING FIELDS', 'APPENDING TABLE', 'GROUP BY', 'HAVING', 'FOR ALL ENTRIES', 'OUTER JOIN'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 285', label: '데이터 모델 개요', desc: 'Lesson: Explaining Data Models (p. 285) — SAP 항공 데이터 모델(SCARR·SPFLI·SFLIGHT·SBOOK·SCUSTOM)과 BC430 ABAP Dictionary 연계 목차를 안내합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 301', label: '단건 DB 조회', desc: 'Lesson: Retrieving Single Database Records (p. 301) — Open SQL 구문법 기본 구조, 호스트 변수, SELECT SINGLE과 UP TO 1 ROWS를 정리합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 315', label: '다건 DB 조회 · 집계', desc: 'Lesson: Retrieving Multiple Database Records (p. 315) — INTO TABLE, APPENDING, WHERE·NULL, DISTINCT·GROUP BY·HAVING과 0건 시 시스템 필드를 정리합니다.' },
      { id: 'l4', kind: 'lesson', badge: 'L4', page: 'p. 331', label: 'JOIN · CUD · 구문법 규칙', desc: 'Lesson: Describing Other Aspects of Database Access (p. 331) — JOIN, 서브쿼리·FOR ALL ENTRIES, DB 변경(CUD), 트랜잭션·성능·구문법(Classic Open SQL) 규칙을 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 15–18', page: 'p. 295–325', label: 'Exercise 15–18', desc: '교재 Exercise 15(Transparent Table 분석), Exercise 16(단건 조회), Exercise 17–18(SELECT Loop · Array Fetch)을 정리합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 285', title: 'SAP 항공 데이터 모델과 BC430 ABAP Dictionary 연결',
        blocks: [
          text('BC400 Unit 6에서는 Open SQL로 조회할 데이터베이스 테이블 구조(SAP 항공 모델: `SCARR` → `SPFLI` → `SFLIGHT` → `SBOOK` / `SCUSTOM`)를 이해하고 단건·다건 조회 문법을 익힙니다.',
            'Domain, Data Element, Structure, Table Type, Transparent Table, Index, Table Buffer, Input Checks, Text Table, SE14 Table Conversion, Append Structure, Views/SM30 등 ABAP Dictionary 전 과정은 **BC430 교재(Unit 1–9)** 기준으로 전용 단원에 정리되어 있습니다.'),
          table(['BC430 단원', '핵심 주제', '바로가기'], [
            ['BC430 Unit 1–2', 'ABAP Dictionary 개요 · Domain · Data Element · Structure · Table Type', '[[bc430-01|BC430 Unit 1]] · [[bc430-02|BC430 Unit 2]]'],
            ['BC430 Unit 3–4', 'Transparent Table · Technical Settings · Index · Table Buffer', '[[bc430-03|BC430 Unit 3]] · [[bc430-04|BC430 Unit 4]]'],
            ['BC430 Unit 5–6', 'Input Checks(Fixed Values · Foreign Keys · Text Table) · 종속성(Where-Used List)', '[[bc430-05|BC430 Unit 5]] · [[bc430-06|BC430 Unit 6]]'],
            ['BC430 Unit 7–9', 'Table Conversion(SE14) · Append Structure · Views/SM30 · Search Helps', '[[bc430-07|BC430 Unit 7]] · [[bc430-08|BC430 Unit 8]] · [[bc430-09|BC430 Unit 9]]']
          ])
        ]
      },
      take('abap-open-sql', 'Open SQL과 Transparent Table', 'l2', 'Lesson 2', 'p. 301'),
      take('abap-open-sql', 'SELECT 기본 구조와 호스트 변수', 'l2', 'Lesson 2', 'p. 301'),
      take('abap-open-sql', '한 행 조회와 정렬된 첫 행', 'l2', 'Lesson 2', 'p. 301'),
      take('abap-open-sql', 'Work Area·Internal Table·CORRESPONDING', 'l3', 'Lesson 3', 'p. 315'),
      take('abap-open-sql', 'INTO TABLE과 APPENDING TABLE', 'l3', 'Lesson 3', 'p. 315'),
      take('abap-open-sql', 'WHERE 조건과 NULL', 'l3', 'Lesson 3', 'p. 315'),
      take('abap-open-sql', 'DISTINCT·집계·GROUP BY·HAVING', 'l3', 'Lesson 3', 'p. 315'),
      take('abap-open-sql', '조회 결과가 없을 때와 시스템 필드', 'l3', 'Lesson 3', 'p. 315'),
      take('abap-open-sql', 'JOIN과 ON·WHERE의 차이', 'l4', 'Lesson 4', 'p. 331'),
      take('abap-open-sql', '보완: 서브쿼리와 FOR ALL ENTRIES', 'l4', 'Lesson 4', 'p. 331'),
      take('abap-open-sql', 'INSERT·UPDATE·MODIFY·DELETE', 'l4', 'Lesson 4', 'p. 331'),
      take('abap-open-sql', '보완: 트랜잭션과 안전한 변경', 'l4', 'Lesson 4', 'p. 331'),
      take('abap-open-sql', '보완: 성능과 다음 문법', 'l4', 'Lesson 4', 'p. 331'),
      take('abap-open-sql', '구문법(Classic Open SQL) 작성 순서와 문법 오류 주의', 'l4', 'Lesson 4', 'p. 331'),
      exSec('ex', 'Exercise 15', 'p. 295', 'Exercise 15: Analyze Transparent Tables in the Data Dictionary',
        text('SE11에서 항공 모델 표준 테이블(`SCARR`, `SPFLI`, `SFLIGHT`, `SBOOK`)의 Key Field, Data Element, Domain, Foreign Key, Technical Settings를 분석합니다. 자세한 테이블 생성·설계는 [[bc430-03|BC430 Unit 3 · 데이터베이스 테이블]]에서 이어집니다.'),
        { type: 'callout', style: 'tip', title: 'SE11 분석 체크포인트', body: '`SCARR` → `SPFLI` → `SFLIGHT` → `SBOOK` 순으로 Primary Key(`MANDT`, `CARRID`, `CONNID`, `FLDATE`, `BOOKID`)가 어떻게 계층적으로 확장되는지 확인하세요.' }),
      exSec('ex', 'Exercise 16', 'p. 309', 'Exercise 16: Implement Single Record Access',
        text('Primary Key 전체 조건으로 `SELECT SINGLE`을 실행하고 직후 `IF sy-subrc = 0.`으로 조회 성공 여부를 판별합니다. 단건 조회 구문법 패턴은 [[abap-sql-guide|ABAP SQL 가이드]]의 구문법 `SELECT · INTO` 탭에서도 바로 복습할 수 있습니다.'),
        { type: 'callout', style: 'tip', title: '실습 확인 포인트', body: '조회 결과가 없을 때 기존 Work Area에 이전 값이 남지 않도록 조회 전 `CLEAR` 하거나 `sy-subrc` 분기 처리를 빠뜨리지 마세요.' }),
      exSec('ex', 'Exercise 17–18', 'p. 317 · 325', 'Exercise 17–18: SELECT Loop & Array Fetch',
        text('한 행씩 읽는 `SELECT ... ENDSELECT` 루프(Ex 17)와 Internal Table에 한 번에 담는 `INTO TABLE` Array Fetch(Ex 18)의 구조·성능 차이를 비교 실습합니다.'),
        table(['구분', '문법 형태', '실무 권장 여부'], [
          ['Ex 17: SELECT Loop', '`SELECT ... FROM ... INTO gs_row WHERE ... ENDSELECT.`', 'DB 커서를 열어 한 행씩 처리 — 대량·일반 목록 조회에는 비권장'],
          ['Ex 18: Array Fetch', '`SELECT ... FROM ... INTO TABLE gt_rows WHERE ...`', '한 번에 Internal Table로 수신 — 실무 기본 권장 패턴']
        ]))
    ],
    '11/19 · 11/20'
  );

  putUnit(7, 'Classic ABAP Reports', 'Classic ABAP Reports', 363,
    'Classic ABAP List(아이콘·컬럼 서식), Selection Screen(PARAMETERS · SELECT-OPTIONS), Report 이벤트 처리 순서와 Exercise 20–21 실습 가이드를 정리합니다.',
    ['데이터 처리와 리포트', 'Classic ABAP Report', 'Selection Screen', 'SELECT-OPTIONS', 'INITIALIZATION', 'AT SELECTION-SCREEN', 'START-OF-SELECTION', 'cl_demo_output'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 365', label: 'ABAP 리스트', desc: 'Lesson: Implementing ABAP Lists (p. 365) — 클래식 리스트 출력, ICON 테이블, BC400_RPS_REP_A 컬럼 서식을 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 370', label: 'Selection Screen', desc: 'Lesson: Implementing Selection Screens (p. 370) — PARAMETERS와 SELECT-OPTIONS(SIGN·OPTION·LOW·HIGH)를 정리합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 386', label: 'Report 이벤트 흐름', desc: 'Lesson: Implementing Events of ABAP Reports (p. 386) — INITIALIZATION → AT SELECTION-SCREEN → START-OF-SELECTION 처리 순서를 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 20–21', page: 'p. 379 · 395', label: 'Exercise 20–21', desc: '교재 Exercise 20(Selection Screen · Classic List)과 Exercise 21(Report 이벤트 구현) 실습 가이드를 정리합니다.' }
    ],
    [
      take('abap-data-report', '리스트 아이콘과 컬럼 서식 참고', 'l1', 'Lesson 1', 'p. 365'),
      take('abap-data-report', 'Classic ABAP Report와 Selection Screen', 'l2', 'Lesson 2', 'p. 370'),
      {
        tab: 'l2', badge: 'Lesson 2', page: 'p. 370', title: 'SELECT-OPTIONS 입력 검사 · 첫 행과 전체 조건',
        blocks: [
          text('입력칸을 검사한다는 것은 **SELECT-OPTIONS의 조건 목록**을 검사하는 일이에요. `READ TABLE so_carr INTO gs_carr INDEX 1.`은 첫 조건 한 행을 읽어요. `WITH INDEX 1`이 아니라 **INDEX 1**이고, 바로 `sy-subrc`를 확인해야 해요. 성공해도 DB에 해당 항공사가 있다는 뜻은 아니에요.'),
          table(['무엇을 검사하나요?', '어떻게 확인하나요?'], [
            ['조건이 하나라도 입력됐나?', '`so_carr[] IS INITIAL`로 본문이 비었는지 확인해요. Header Line인 `so_carr IS INITIAL`과 구분해요.'],
            ['첫 조건 한 행의 내용은?', '`READ TABLE so_carr INTO gs_carr INDEX 1` → `sy-subrc = 0`이면 SIGN·OPTION·LOW·HIGH를 확인해요.'],
            ['여러 조건을 모두 검사해야 하나?', '`LOOP AT so_carr INTO gs_carr`로 모든 행을 확인해요. INDEX 1만 읽으면 두 번째 이후의 조건은 검사하지 않아요.'],
            ['DB 조회에 조건을 적용하려면?', '`WHERE carrid IN so_carr`로 조건 목록 전체를 사용해요. 검사 목적으로 한 행을 읽었다고 WHERE를 `= gs_carr-low`로 바꾸지 않아요.']
          ]),
          code('SELECT-OPTIONS 첫 행 검사와 조건 조회', `REPORT zabap_f##_##.
DATA gv_carr TYPE scarr-carrid.
DATA gv_lines TYPE i.
DATA gt_carriers TYPE TABLE OF scarr.
SELECT-OPTIONS so_carr FOR gv_carr NO INTERVALS NO-EXTENSION.
DATA gs_carr LIKE LINE OF so_carr.

AT SELECTION-SCREEN.
  CLEAR gs_carr.
  READ TABLE so_carr INTO gs_carr INDEX 1.
  IF sy-subrc <> 0.
    MESSAGE '항공사 코드 한 개를 입력하세요.' TYPE 'E'.
  ENDIF.

  DESCRIBE TABLE so_carr LINES gv_lines.
  IF gv_lines <> 1 OR gs_carr-sign <> 'I'
     OR gs_carr-option <> 'EQ' OR gs_carr-high IS NOT INITIAL.
    MESSAGE '포함(I)·같음(EQ) 조건 한 줄만 입력하세요.' TYPE 'E'.
  ENDIF.
  IF gs_carr-low IS INITIAL.
    MESSAGE '항공사 코드를 입력하세요.' TYPE 'E'.
  ENDIF.

START-OF-SELECTION.
  SELECT * FROM scarr
    INTO TABLE gt_carriers
    WHERE carrid IN so_carr.
  cl_demo_output=>display( gt_carriers ).`),
          text('이 예제의 규칙은 **항공사 코드 하나를 I/EQ로 입력**하는 것이에요. NO-EXTENSION·NO INTERVALS만으로 SIGN·OPTION이 I/EQ로 고정되는 것은 아니므로 별도로 검사해요. 목록 길이도 검사해 Program이나 Variant에서 다른 조건이 추가된 경우를 막아요. 여러 값·범위를 허용하는 과제라면 이 한 줄 제한을 그대로 적용하지 말고 각 조건을 검증하세요.',
            '입력 오류는 AT SELECTION-SCREEN에서 `MESSAGE \'내용\' TYPE \'E\'.`로 알려요. 리터럴 \'E\'는 대문자이며, 줄 끝 주석은 별표가 아니라 큰따옴표로 시작해요. [[abap-useful-syntax|유용한 함수 · 문법 모음]]에서 INITIAL·문자열·비교 연산자를, [[abap-thinking-flow|검색조건 · Decision Tree]]에서 연도를 날짜 범위로 바꾸는 예제를 확인하세요.')
        ]
      },
      take('abap-data-report', 'Report 처리 순서', 'l3', 'Lesson 3', 'p. 386'),
      {
        tab: 'l3', badge: '실전 비교', page: 'p. 386', title: '실전 예제 비교: SBOOK 흡연자·비흡연자 예약 건수 집계 (3가지 풀이)',
        blocks: [
          text('실무와 실습에서 자주 마주치는 **“특정 기간(기본값: 전월 1일~전월 말일)의 `SBOOK` 예약을 항공사·흡연 여부(`SMOKER`)별로 건수 집계”** 과제는 3가지 패턴으로 구현할 수 있습니다. 전월 말일은 이번 달 1일(`sy-datum(6) && \'01\'`)에서 `1`을 빼면 윤년·월별 일수(28/30/31)를 SAP 날짜 연산이 자동 계산해 줍니다.'),
          table(['풀이 방법', '핵심 문법', '특징과 실무 권장도'], [
            ['방법 1 · `LOOP` + `READ TABLE` + `MODIFY`', '원본 행을 모두 읽은 뒤 `LOOP`에서 집계 테이블 검색·누적', '동작 원리를 이해하기 좋지만 원본 건수가 많으면 메모리·루프 비용이 커짐'],
            ['방법 2 · `COLLECT`', '키(항공사·흡연 여부)가 같으면 `count = 1`을 자동 합산', 'ABAP 메모리 집계가 필요할 때 `READ + MODIFY`보다 훨씬 간결함'],
            ['방법 3 · `SELECT COUNT(*) + GROUP BY` (권장)', 'DB 단계에서 바로 집계한 결과만 수신', '네트워크 전송량과 메모리 사용량이 가장 적어 대량 데이터에서 최선']
          ]),
          code('SBOOK 흡연자·비흡연자 예약 건수 집계 3가지 방식 (Classic ABAP)', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_book,
         carrid TYPE sbook-carrid,
         smoker TYPE sbook-smoker,
       END OF ts_book.

TYPES: BEGIN OF ts_cnt,
         carrid TYPE sbook-carrid,
         smoker TYPE sbook-smoker,
         cnt    TYPE i,
       END OF ts_cnt.

DATA: gv_odate   TYPE sbook-order_date,
      gv_lastday TYPE d,
      gt_book    TYPE STANDARD TABLE OF ts_book,
      gs_book    TYPE ts_book,
      gt_cnt1    TYPE STANDARD TABLE OF ts_cnt,
      gt_cnt2    TYPE STANDARD TABLE OF ts_cnt,
      gt_cnt3    TYPE STANDARD TABLE OF ts_cnt,
      gs_cnt     TYPE ts_cnt.

SELECT-OPTIONS so_odate FOR gv_odate.

INITIALIZATION.
  " 전월 1일 ~ 전월 말일 기본값 계산 (이번 달 1일 - 1일 = 전월 말일)
  gv_lastday = sy-datum(6) && '01'.
  gv_lastday = gv_lastday - 1.

  so_odate-sign   = 'I'.
  so_odate-option = 'BT'.
  so_odate-low    = gv_lastday(6) && '01'.
  so_odate-high   = gv_lastday.
  APPEND so_odate.

START-OF-SELECTION.
  " 방법 1 & 2용 원본 조회
  SELECT carrid smoker
    FROM sbook
    INTO TABLE gt_book
    WHERE order_date IN so_odate
      AND cancelled  = space.

  " [방법 1] LOOP + READ TABLE + MODIFY
  LOOP AT gt_book INTO gs_book.
    READ TABLE gt_cnt1 INTO gs_cnt
         WITH KEY carrid = gs_book-carrid smoker = gs_book-smoker.
    IF sy-subrc = 0.
      gs_cnt-cnt = gs_cnt-cnt + 1.
      MODIFY gt_cnt1 FROM gs_cnt INDEX sy-tabix TRANSPORTING cnt.
    ELSE.
      gs_cnt-carrid = gs_book-carrid.
      gs_cnt-smoker = gs_book-smoker.
      gs_cnt-cnt    = 1.
      APPEND gs_cnt TO gt_cnt1.
    ENDIF.
  ENDLOOP.

  " [방법 2] COLLECT 자동 합산
  LOOP AT gt_book INTO gs_book.
    CLEAR gs_cnt.
    gs_cnt-carrid = gs_book-carrid.
    gs_cnt-smoker = gs_book-smoker.
    gs_cnt-cnt    = 1.
    COLLECT gs_cnt INTO gt_cnt2.
  ENDLOOP.

  " [방법 3] DB GROUP BY + COUNT(*) (대량 데이터 권장)
  SELECT carrid smoker COUNT( * ) AS cnt
    FROM sbook
    INTO TABLE gt_cnt3
    WHERE order_date IN so_odate
      AND cancelled  = space
    GROUP BY carrid smoker
    ORDER BY carrid smoker.

  cl_demo_output=>display( gt_cnt3 ).`)
        ]
      },
      exSec('ex', 'Exercise 20', 'p. 379', 'Exercise 20: Create a Selection Screen and a Classic ABAP List',
        text('`SELECT-OPTIONS`로 검색 조건을 받고 클래식 리스트에 아이콘·컬럼 서식을 적용해 출력합니다.'),
        table(['연계 실습 Program', '핵심 연습 포인트'], [
          ['`ZABAP_F##_17`', '`SELECT-OPTIONS` 선언(`FOR` 참조 변수)과 `WHERE ... IN` 조건 조회'],
          ['`ZBC400_F##_REP_A` · `BC400_RPS_REP_A`', 'Classic List 출력, `ICON` 테이블 아이콘 표시, 컬럼 색상·정렬 서식']
        ])),
      exSec('ex', 'Exercise 21', 'p. 395', 'Exercise 21: Implement Events of ABAP Reports',
        text('`INITIALIZATION`, `AT SELECTION-SCREEN`, `START-OF-SELECTION` 이벤트 블록으로 Report 흐름을 구조화합니다. 고객별 예약 건수 Report의 전체 설계 흐름은 [[abap-thinking-flow|Report Program 사고 흐름]]에서도 도식으로 볼 수 있습니다.'),
        table(['연계 실습 Program', '핵심 연습 포인트'], [
          ['`ZBC400_F##_REP_B`', '초기값 설정(`INITIALIZATION`), 입력 검증(`AT SELECTION-SCREEN` `so_carr[] IS INITIAL`), 메인 조회 분리']
        ]))
    ],
    '11/20 · 11/23',
    [
      ['`ZABAP_F##_17`', 'ABAP Select-Options'],
      ['`ZBC400_F##_REP_A`', 'Report with Select-Options & Classic List (Exercise 20)'],
      ['`ZBC400_F##_REP_B`', 'Report with Events & Classic List (Exercise 21)']
    ]
  );

  putUnit(13, 'SAP 표준 소프트웨어 조정', 'SAP Standard Software Adjustments', 569,
    'SAP Standard 소프트웨어를 원본 수정 없이 고객 요구사항에 맞게 확장(Enhancement · Append Structure 등)하는 원칙을 정리합니다.',
    ['SAP Standard Software Adjustments'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 571', label: 'SAP 표준 소프트웨어 조정', desc: 'Lesson: Adjusting the SAP Standard Software (p. 571) — 표준 테이블 확장(Append Structure)과 BC430 Unit 7 상세 절차를 연결합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 571', title: 'SAP 표준 소프트웨어 조정과 Table Enhancement 연계',
        blocks: [
          text('SAP Standard 객체는 업그레이드 시 덮어쓰기 및 지원 문제가 생기므로 직접 수정·삭제하지 않고 SAP가 제공하는 확장 기법(Enhancement)을 사용합니다.',
            'Standard Table에 고객사 전용 필드(`ZZ`/`YY` 접두어)를 추가하는 **Append Structure** 절차와 규칙은 [[bc430-07|BC430 Unit 7 · 테이블 변경과 확장]]에서 상세히 다루고 있습니다.')
        ]
      }
    ]
  );

  /* ===================== BC430 · ABAP Dictionary (Unit 1–9) ===================== */
  putBc430(1, 'ABAP Dictionary 개요', 'Introduction to the ABAP Dictionary', 1,
    'SE11 ABAP Dictionary의 3가지 핵심 기능(Type Definitions · DB Objects · Services)과 View 4가지 개요를 정리합니다.',
    ['ABAP Dictionary', '데이터 사전', 'DDIC'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 3', label: 'ABAP Dictionary 개요', desc: 'Lesson: Describing the ABAP Dictionary (p. 3) — ABAP Dictionary의 역할, 3가지 기능, View 4가지 개요를 정리합니다.' }
    ],
    [
      take('abap-dictionary', 'ABAP Dictionary의 역할과 3가지 기능', 'l1', 'Lesson 1', 'p. 3'),
      take('abap-dictionary', 'View 4가지', 'l1', 'Lesson 1', 'p. 3')
    ],
    '11/23'
  );

  putBc430(2, 'ABAP Dictionary 데이터 타입', 'Data Types in the ABAP Dictionary', 11,
    'Domain(Technical Attribute) · Data Element(Semantic Attribute), Flat Structure(Simple · Nested · .INCLUDE), Table Type · Deep Structure, Type Group(Type Pool)과 Exercise 1–4를 정리합니다.',
    ['DATA ELEMENT', '데이터 요소', 'Domain', '도메인', 'Technical Attribute', 'Semantic Attribute', 'SET/GET Parameters', 'Flat structure', 'Simple structure', 'Nested structure', 'Deep structure', 'Table Type', 'Line Type', 'Type Group', 'Type Pool'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 12', label: 'Domain · Data Element', desc: 'Lesson: Creating Domains and Data Elements (p. 12) — Technical Attribute와 Semantic Attribute의 분리 및 SE11 생성 절차를 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 25', label: 'Flat Structure · .INCLUDE', desc: 'Lesson: Creating Flat Structures (p. 25) — Simple · Nested Structure와 .INCLUDE 평탄화 접근 비교를 정리합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 34', label: 'Table Type · Deep Structure', desc: 'Lesson: Creating Table Types and Deep Structures (p. 34) — 전역 Table Type(Line Type · Access Mode · Primary Key)과 Deep Structure를 정리합니다.' },
      { id: 'l4', kind: 'lesson', badge: 'L4', page: 'p. 47', label: 'Type Groups (Type Pool)', desc: 'Lesson: Creating Type Groups (p. 47) — TYPE-POOL / TYPE-POOLS를 이용한 전역 타입·상수 묶음과 현대 ABAP에서의 대안을 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 1–4', page: 'p. 19–41', label: 'Exercise 1–4', desc: 'BC430 Exercise 1(Elementary Data Types), Exercise 2(Simple · Nested Structures), Exercise 3(Table Types), Exercise 4(Deep Structures) 실습 가이드를 정리합니다.' }
    ],
    [
      take('abap-dictionary', 'Data의 속성과 Domain · Data Element가 필요한 이유', 'l1', 'Lesson 1', 'p. 12'),
      take('abap-dictionary', 'Domain — Technical Attribute와 SE11 절차', 'l1', 'Lesson 1', 'p. 12'),
      take('abap-dictionary', 'Data Element — Semantic Attribute와 SE11 절차', 'l1', 'Lesson 1', 'p. 12'),
      take('abap-dictionary', 'Structure — 종류(Flat · Deep)와 .INCLUDE', 'l2', 'Lesson 2', 'p. 25'),
      take('abap-dictionary', 'Table Type — SE11 전역 Internal Table 타입', 'l3', 'Lesson 3', 'p. 34'),
      {
        tab: 'l4', badge: 'Lesson 4', page: 'p. 47', title: 'Creating Type Groups — TYPE-POOL과 전역 상수·타입 묶음',
        blocks: [
          text('**Type Group**(ABAP 문법명 `Type Pool`)은 여러 Program에서 공통으로 사용할 **`TYPES`와 `CONSTANTS`를 하나의 그룹으로 묶어 `SE11` ABAP Dictionary에 등록**하는 전역 객체입니다.',
            'Type Group 이름은 최대 5자(고객 객체는 `Z`/`Y` 시작)로 정하며, 내부에 선언하는 모든 타입·상수 이름은 반드시 **`<Type Group명>_`** 접두어로 시작해야 합니다. 대표 표준 Type Group으로는 리스트 아이콘 상수가 담긴 `ICON`, 진리값(`abap_true`/`abap_false`)이 담긴 `ABAP`, 클래식 ALV 구조가 담긴 `SLIS`가 있습니다.'),
          table(['구분', '설명과 예시'], [
            ['SE11 정의 (`TYPE-POOL`)', 'SE11 → `Type Group` 선택 → 생성 시 첫 줄 `TYPE-POOL zgrp.` 아래에 `zgrp_...` 접두어의 `TYPES`/`CONSTANTS` 선언'],
            ['Program에서 참조', '구버전에서는 선언부에 `TYPE-POOLS slis.`를 명시했으나, 최신 ABAP(7.02+)에서는 생략하고 `slis_t_fieldcat_alv`, `icon_green_light`처럼 바로 참조 가능'],
            ['현대 ABAP 권장 대안', '신규 개발에서는 `Type Group` 대신 개별 `SE11` Data Type(Structure · Table Type) 또는 **Global Class / Global Interface(`SE24`)의 `PUBLIC SECTION` 상수·타입**을 사용하는 것이 표준입니다.']
          ]),
          {
            type: 'callout', style: 'tip', title: '기존 표준 코드에서 TYPE-POOLS를 만났을 때',
            body: '클래식 ALV(`REUSE_ALV_GRID_DISPLAY`)나 오래된 표준 Report 상단에 `TYPE-POOLS: slis, icon.`이 보이면 `SE11`에서 **`Type Group`** 라디오 버튼에 `SLIS`나 `ICON`을 입력해 내부에 어떤 `TYPES`·`CONSTANTS`가 선언돼 있는지 바로 조회할 수 있습니다.'
          }
        ]
      },
      exSec('ex', 'Exercise 1', 'p. 19', 'Exercise 1: Create Elementary Data Types',
        text('SE11에서 Domain(Data Type · 길이 · Value Range)과 Data Element(Domain 참조 · Field Label · Parameter ID)를 만들고 Report에서 참조합니다.'),
        table(['연계 실습 Program', '핵심 연습 포인트'], [
          ['`ZBC430S_DATA_ELEMENTS`', 'Program `SAPBC430S_DATA_ELEMENTS` 기반 Data Element·Field Label·F4 Help 확인']
        ])),
      exSec('ex', 'Exercise 2', 'p. 29', 'Exercise 2: Create Simple and Nested Structures',
        text('SE11에서 Simple structure, Nested structure, `.INCLUDE` 구조를 만들고 컴포넌트 접근 경로 차이를 비교합니다.'),
        table(['연계 실습 Program', '핵심 연습 포인트'], [
          ['`ZABAP_F##_18` · `ZBC430S_F##_STRUCT_NESTED`', '`gs_nested-route-cityfrom` vs `.INCLUDE` `gs_included-cityfrom` 비교']
        ])),
      exSec('ex', 'Exercise 3–4', 'p. 37 · 41', 'Exercise 3–4: Create Table Types & Deep Structures',
        text('SE11에서 전역 `Table Type`(Line Type · Standard/Sorted/Hashed · Primary Key)을 정의(Ex 3)하고, 이를 컴포넌트로 포함하는 `Deep structure`(Ex 4)를 작성합니다.'),
        table(['연계 실습 Program', '핵심 연습 포인트'], [
          ['`ZABAP_F##_19` · `ZBC430S_F##_STRUCT_DEEP`', '컴포넌트에 전역 Table Type이 포함된 가변 길이 Deep structure 조회·활용']
        ]))
    ],
    '11/23',
    [
      ['`ZABAP_F##_18`', 'ABAP Flat(Simple & Nested) Structure'],
      ['`ZABAP_F##_19`', 'ABAP Deep Structure'],
      ['`ZBC430S_DATA_ELEMENTS`', 'Program SAPBC430S_DATA_ELEMENTS (Ex 1)'],
      ['`ZBC430S_F##_STRUCT_NESTED`', 'Report SAPBC430S_STRUCT_NESTED (Ex 2)'],
      ['`ZBC430S_F##_STRUCT_DEEP`', 'Report SAPBC430S_STRUCT_DEEP (Ex 4)']
    ]
  );

  putBc430(3, '데이터베이스 테이블', 'Database Tables', 55,
    'Transparent Table 생성(Delivery Class · Key Fields · Currency/Quantity · Technical Settings), Cluster/Pooled Table 개요와 Exercise 5를 정리합니다.',
    ['데이터베이스 테이블', 'Transparent Table', 'Delivery Class', 'Technical Settings'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 56', label: 'Transparent Table 생성', desc: 'Lesson: Creating Transparent Tables (p. 56) — Delivery Class, Key 필드, Currency/Quantity 참조(KRW 100 나눗셈 주의), Technical Settings 4가지를 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 79', pending: true, label: 'Cluster · Pooled Table (준비 중)', desc: 'Lesson: Defining Cluster Tables and Pooled Tables (p. 79) — 준비 중' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 5', page: 'p. 69', label: 'Exercise 5', desc: 'BC430 Exercise 5: Create Tables in the ABAP Dictionary (p. 69) 실습 체크포인트를 정리합니다.' }
    ],
    [
      take('abap-dictionary', 'Transparent Table 생성과 Technical Settings', 'l1', 'Lesson 1', 'p. 56'),
      pendingSec('l2', 'Lesson 2', 'p. 79', 'Defining Cluster Tables and Pooled Tables (준비 중)', '준비 중 · BC430 교재 p. 79 (Cluster Tables and Pooled Tables) 수업 진도에 맞춰 정리할 예정입니다.'),
      exSec('ex', 'Exercise 5', 'p. 69', 'Exercise 5: Create Tables in the ABAP Dictionary',
        text('SE11에서 `Z` 연습용 Transparent Table을 생성하고 Delivery Class, Key Field(`MANDT` 포함), Currency/Quantity 참조, Technical Settings를 설정해 활성화한 뒤 데이터를 입력합니다.'),
        { type: 'practice', title: 'Exercise 5 필수 체크포인트', steps: [
          { step: '1', action: 'Key Field 연속 배치 & Initial Values 확인', detail: 'MANDT를 첫 필드로 두고 Key 필드를 맨 위부터 빈틈 없이 나열합니다.' },
          { step: '2', action: 'Technical Settings → Activate → Create Entries', detail: 'Data Class(APPL0/USER) · Size Category를 저장한 뒤 활성화하고 Utilities → Table Contents → Create Entries로 테스트 데이터를 입력합니다.' }
        ] })
    ],
    '11/24',
    [
      ['`ZABAP_F##_20`', 'ABAP KRW Currency']
    ]
  );

  putBc430(4, '테이블 접근 성능', 'Performance During Table Access', 91,
    'Primary · Secondary Index와 Application Server Table Buffer(Full · Generic · Single-Record, Synchronization Table, Decision Tree, BYPASSING BUFFER) 및 Exercise 6–7을 정리합니다.',
    ['Secondary Index', 'Table Buffer', 'Full Buffering', 'Generic Buffering', 'Single-Record Buffering', 'Synchronization Table', 'BYPASSING BUFFER'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 92', label: 'Database Table Index', desc: 'Lesson: Creating Database Table Indexes (p. 92) — Primary Index와 Secondary Index 구성 원리 및 주의사항을 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 101', label: 'Table Buffering 설정', desc: 'Lesson: Setting Up Table Buffering (p. 101) — 3가지 버퍼링, Synchronization Table 동기화, Decision Tree와 BYPASSING BUFFER를 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 6–7', page: 'p. 97 · 115', label: 'Exercise 6–7', desc: 'BC430 Exercise 6(Table Indexes 생성)과 Exercise 7(Table Buffering 설정) 실습 체크포인트를 정리합니다.' }
    ],
    [
      take('abap-dictionary', 'Database Access Using Index — Primary · Secondary Index', 'l1', 'Lesson 1', 'p. 92'),
      take('abap-dictionary', 'Database Access Using the Buffer — Table Buffer와 동기화', 'l2', 'Lesson 2', 'p. 101'),
      exSec('ex', 'Exercise 6', 'p. 97', 'Exercise 6: Create Table Indexes',
        text('SE11의 `Indexes` 메뉴에서 자주 검색하는 Non-Key 컬럼에 `MANDT` + 검색 필드 조합의 Secondary Index를 생성하고 활성화합니다.'),
        { type: 'callout', style: 'tip', title: 'Secondary Index 설계 포인트', body: '인덱스를 과도하게 늘리면 변경(INSERT/UPDATE/DELETE) 성능이 떨어지므로, 실제 `WHERE` 조건의 선두 컬럼과 선택도를 고려해 꼭 필요한 인덱스만 생성합니다.' }),
      exSec('ex', 'Exercise 7', 'p. 115', 'Exercise 7: Set Up Table Buffering',
        text('SE11 `Technical Settings`에서 테이블 크기·조회 패턴에 맞는 버퍼링 유형(Full · Generic · Single-Record)을 설정하고, `BYPASSING BUFFER` 조회와 구분합니다.'),
        { type: 'callout', style: 'tip', title: 'Decision Tree 점검', body: '실시간 정합성이 필수이거나 변경이 잦은 테이블은 버퍼링을 끄고, 읽기 중심의 작은 마스터/코드 테이블에만 적절한 Buffering Type을 적용합니다.' })
    ],
    '11/24'
  );

  putBc430(5, '입력 검사 (Input Checks)', 'Input Checks', 125,
    'Domain Fixed Values(고정값 검사), Check Table · Foreign Keys(Cardinality 1:1/1:N/1:C/1:CN), 다국어 Text Table(LANGU · SPRAS)과 Exercise 8–10을 Lesson별로 정리합니다.',
    ['Input Checks', 'Fixed Values', 'Value Table', 'Check Table', 'Foreign Key', 'Cardinality', 'Text Table', 'SPRAS'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 126', label: 'Fixed Values (고정값)', desc: 'Lesson: Creating Fixed Values (p. 126) — Domain Value Range의 고정값/구간 제한과 F4 Help 자동 표시, 소급 미적용 주의를 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 132', label: 'Foreign Keys (외래키)', desc: 'Lesson: Defining Foreign Keys to Perform Input Checks (p. 132) — Check Table · Value Table, Cardinality(1:1/1:N/1:C/1:CN), SE11 설정 절차를 정리합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 152', label: 'Text Table (다국어)', desc: 'Lesson: Creating Text Tables (p. 152) — 언어전환용 Text Table 구조(LANGU · SPRAS), Key fields of a text table 설정과 T005T 예제를 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 8–10', page: 'p. 129–155', label: 'Exercise 8–10', desc: 'BC430 Exercise 8(Fixed Values), Exercise 9(Foreign Key Input Checks), Exercise 10(Text Table 생성) 실습 가이드를 정리합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 126', title: 'Creating Fixed Values — Domain Value Range 입력 제한',
        blocks: [
          text('ABAP Dictionary는 잘못된 데이터가 화면이나 테이블에 들어오는 것을 막기 위해 **Input Checks(인풋 검사)**를 제공합니다. 첫 번째 방식인 **Fixed Values**는 `Domain`의 `Value Range` 탭에서 허용할 고정값(Single Vals)이나 구간(Intervals)을 직접 지정하는 방법입니다.'),
          table(['항목', '동작과 주의사항'], [
            ['설정 위치', '`SE11` → `Domain` → `Value Range` 탭 (`Single Vals` / `Intervals`)'],
            ['입력 도움말 연동', '설정한 고정값 목록과 설명이 입력 화면의 **F4 Help**에 자동으로 디스플레이됨'],
            ['검사 시점 주의', '새 입력이 들어올 때만 검사하므로, 설정 전 **이미 테이블에 저장된 기존 데이터에는 소급 적용되지 않음**']
          ])
        ]
      },
      {
        tab: 'l2', badge: 'Lesson 2', page: 'p. 132', title: 'Defining Foreign Keys — Check Table과 Cardinality',
        blocks: [
          text('두 번째 Input Checks 방식인 **Foreign Keys**는 데이터 적합성·일치성 측면에서 타 테이블(**Check Table**)과의 참조 무결성을 검사합니다. 예를 들어 항공사 `AA`에 `Counter 8`이 없다면 입력 시 Check Table(예: `SCOUNTER`)에 존재 여부를 확인해 있으면 **Confirm**, 없으면 **Reject** 처리합니다.',
            'Domain의 `Value Range` 탭에 **`Value Table`**을 미리 지정해 두면, 해당 Domain을 쓰는 필드에서 Foreign Key를 만들 때 Check Table 제안(Proposal)으로 자동 활용됩니다.'),
          text('**Foreign Key의 Cardinality(관계성)**', 'Check Table의 한 레코드와 Foreign Key Table의 레코드 간 대응 관계를 설정합니다.'),
          table(['Cardinality', '의미 (Check Table : Foreign Key Table)'], [
            ['1 : 1', '일대일 대응 (모든 값이 정확히 1건과 대응)'],
            ['1 : N', '모든 값이 다수 값(1건 이상)을 가짐'],
            ['1 : C', '일부 값이 일대일 대응됨 (0건 또는 1건)'],
            ['1 : CN', '일부 값이 다수 값을 가짐 (0건, 1건, 또는 여러 건)']
          ]),
          {
            type: 'practice',
            title: 'SE11에서 Foreign Key 설정 방법',
            steps: [
              { step: '1', action: 'Change Table (Fields 탭) 열기', detail: 'SE11에서 대상 테이블을 Change 모드로 열고 Fields 탭으로 이동합니다.' },
              { step: '2', action: '컬럼 선택 후 키 아이콘(Foreign Keys) 클릭', detail: '외래키 검사를 연결할 필드에 커서를 두고 상단 툴바의 Foreign Keys(열쇠 아이콘)를 누릅니다.' },
              { step: '3', action: 'Check Table 입력 후 Create Proposal', detail: 'Check Table 이름을 기입하고 Create Proposal을 눌러 필드 매핑 제안을 생성합니다. (Domain → Value Range에 Value Table을 미리 등록해 두면(예: ZMAJOR_F##) 자동으로 제안됩니다.)' },
              { step: '4', action: '필드 유형·Cardinality 선택 후 Copy', detail: 'Foreign Key Field Type(Key 필드인지, Key 필드가 아닌 Non-key field / Function field인지)과 Cardinality(1:1, 1:N, 1:C, 1:CN)를 선택한 뒤 Copy하고 Activate합니다.' }
            ]
          },
          gallery('SAP GUI 화면 가이드 · SE11 Foreign Key 생성과 Cardinality 설정', [
            { badge: '1. Foreign Keys 아이콘', src: 'assets/guides/se11-foreign-key-icon.png', caption: '`SE11` `Fields` 탭(`ZEMPLOYF##`): 외래키를 연결할 필드를 선택한 뒤 툴바의 **열쇠 아이콘**(빨간 박스)을 클릭합니다.' },
            { badge: '2. Create Foreign Key', src: 'assets/guides/se11-create-foreign-key.png', caption: '`Create Foreign Key ZSTUDENT_F##-MAJOR_CODE`: `Check table = ZMAJOR_F##` 입력 후 **`Create Proposal`**로 매핑을 생성하고, `Non-key fields/candidates`와 `Cardinality 1 : CN`을 지정합니다.' }
          ], 2)
        ]
      },
      {
        tab: 'l3', badge: 'Lesson 3', page: 'p. 152', title: 'Creating Text Tables — 언어전환용 테이블과 LANGU(SPRAS)',
        blocks: [
          text('Text Table은 본체 테이블의 코드 값에 대해 다국어 설명 텍스트를 따로 보관하는 **언어전환용 테이블**입니다. 본체 테이블에 데이터를 입력하거나 조회할 때 Text Table에 선언한 설명 필드가 함께 디스플레이되며, 입력된 텍스트의 언어 코드는 `LANGU`(Data Element: `SPRAS`) 필드에 저장됩니다.'),
          {
            type: 'practice',
            title: 'SE11에서 Text Table 생성 방법',
            steps: [
              { step: '1', action: 'SE11에서 Text Table 생성', detail: 'SE11에서 Database Table을 새로 생성합니다(관례상 본체 테이블명 뒤에 T를 붙인 이름 사용).' },
              { step: '2', action: '본체 테이블의 Key Field만 그대로 복사', detail: '연결할 본체 테이블의 Key Field(예: MANDT + 코드 키 필드)를 동일하게 선언합니다.' },
              { step: '3', action: 'LANGU(SPRAS) 및 텍스트 필드 추가', detail: 'Key Field에 언어 필드 LANGU(Data Element: SPRAS)를 추가하고, 언어별 설명을 담을 텍스트 필드를 일반 필드로 추가합니다.' },
              { step: '4', action: 'Foreign Key 설정', detail: '본체 코드(Key) 필드에 Foreign Key를 연결할 때 Foreign Key Field Type 라디오 버튼을 Key fields of a text table로 설정합니다. LANGU 필드는 본체 테이블 키가 아니므로 본체 Foreign Key 매핑 대상에서 제외하거나 T002 언어 테이블 참조 시 Non-key-fields/candidates(필기의 non-key 필드)로 설정합니다.' }
            ]
          },
          gallery('SAP GUI 화면 가이드 · Text Table과 Check Table 구조 비교 및 Foreign Key 연결', [
            { badge: '1. 구조 비교', src: 'assets/guides/se11-text-table-compare.png', caption: '왼쪽 Text Table(`ZMAJORT_F##`: `MANDT`, `MAJOR_CODE`, `LANGU(SPRAS)`, `MAJOR_NAME`)과 오른쪽 본체 Check Table(`ZMAJOR_F##`: `MANDT`, `MAJOR_CODE`, `OFFICE_TELNO`) 비교입니다.' },
            { badge: '2. Text Table Foreign Key', src: 'assets/guides/se11-text-table-fk.png', caption: '`Create Foreign Key ZMAJORT_F##-MAJOR_CODE`: `Check table = ZMAJOR_F##`로 매핑한 뒤 Semantic attributes에서 **`Key fields of a text table`**을 선택하면 본체 테이블과 다국어 Text Table이 정식 연결됩니다.' }
          ], 2),
          code('Text Table(T005T)과 sy-langu로 언어별 국가명 조회', `REPORT zabap_f##_##.

PARAMETERS p_carr TYPE spfli-carrid DEFAULT 'LH'.

TYPES: BEGIN OF ts_route,
         carrid    TYPE spfli-carrid,
         connid    TYPE spfli-connid,
         countryfr TYPE spfli-countryfr,
         cityfrom  TYPE spfli-cityfrom,
         cityto    TYPE spfli-cityto,
       END OF ts_route.

TYPES: BEGIN OF ts_country_text,
         land1 TYPE t005t-land1,
         landx TYPE t005t-landx,
       END OF ts_country_text.

DATA: gt_routes TYPE STANDARD TABLE OF ts_route,
      gs_route  TYPE ts_route,
      gt_texts  TYPE STANDARD TABLE OF ts_country_text,
      gs_text   TYPE ts_country_text.

START-OF-SELECTION.
  " 1) SPFLI 노선 조회
  SELECT carrid connid countryfr cityfrom cityto
    FROM spfli
    INTO TABLE gt_routes
    WHERE carrid = p_carr
    ORDER BY connid.

  " 2) 출발 국가 코드(countryfr)에 대응하는 표준 Text Table(T005T)을
  "    현재 로그온 언어(sy-langu) 기준으로 조회
  IF gt_routes IS NOT INITIAL.
    SELECT land1 landx
      FROM t005t
      INTO TABLE gt_texts
      FOR ALL ENTRIES IN gt_routes
      WHERE land1 = gt_routes-countryfr
        AND spras = sy-langu.
  ENDIF.

  LOOP AT gt_routes INTO gs_route.
    CLEAR gs_text.
    READ TABLE gt_texts INTO gs_text WITH KEY land1 = gs_route-countryfr.
    WRITE: / gs_route-carrid, gs_route-connid,
             gs_route-countryfr, gs_text-landx,
             gs_route-cityfrom, '->', gs_route-cityto.
  ENDLOOP.`)
        ]
      },
      exSec('ex', 'Exercise 8', 'p. 129', 'Exercise 8: Create Fixed Values',
        text('Domain의 `Value Range` 탭에 Fixed Values(Single Vals / Intervals)를 등록하고 입력 화면 F4 Help에 자동 표시되는지 확인합니다.'),
        { type: 'callout', style: 'tip', title: '기존 데이터 주의', body: 'Fixed Values는 새 입력 시점에만 검사하므로, 설정 전 이미 테이블에 들어가 있던 잘못된 기존 레코드에는 소급 적용되지 않습니다.' }),
      exSec('ex', 'Exercise 9', 'p. 141', 'Exercise 9: Perform Input Checks to Ensure Data Consistency',
        text('SE11 Fields 탭에서 `Foreign Keys`(열쇠 아이콘) → Check Table 지정 → `Create Proposal` → Field Type 및 Cardinality(`1:1`, `1:N`, `1:C`, `1:CN`)를 설정해 참조 무결성 검사를 적용합니다.'),
        { type: 'callout', style: 'tip', title: 'Value Table 활용', body: 'Domain의 `Value Range`에 `Value Table`을 미리 지정해 두면 Foreign Key 생성 시 Check Table 제안이 자동으로 채워집니다.' }),
      exSec('ex', 'Exercise 10', 'p. 155', 'Exercise 10: Create a Text Table',
        text('본체 테이블의 Key Field를 복사한 뒤 `LANGU`(Data Element: `SPRAS`)와 텍스트 필드를 추가하고, 본체 코드 필드의 Foreign Key 유형을 **`Key fields of a text table`**로 설정합니다.'),
        { type: 'callout', style: 'tip', title: 'Text Table 연결 확인', body: '활성화 후 본체 테이블에서 `Goto → Text Table` 메뉴로 바로 이동되는지 확인하면 연결이 정상 완료된 것입니다.' })
    ],
    '11/24 · 11/25'
  );

  putBc430(6, 'Dictionary 객체 종속성', 'Dictionary Object Dependencies', 167,
    'Active / Inactive Dictionary 객체 구분, SE84 Repository Information System, Where-Used List를 활용한 ABAP Dictionary 객체 종속성(영향도) 추적 및 Exercise 11–12를 정리합니다.',
    ['Where-Used List', 'Active Version', 'Inactive Version'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 168', label: 'Active · Inactive 객체', desc: 'Lesson: Differentiating Between Active and Inactive Dictionary Objects (p. 168) — Active/Inactive 버전, Save와 Activate의 차이, Runtime Object 반영 시점을 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 177', label: '객체 종속성 (Where-Used List)', desc: 'Lesson: Identifying Dependencies with ABAP Dictionary Objects (p. 177) — Domain·Data Element 변경 전 Where-Used List와 SE84로 참조 객체를 확인하는 방법을 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 11–12', page: 'p. 173 · 181', label: 'Exercise 11–12', desc: 'BC430 Exercise 11(Active/Inactive · 준비 중)과 Exercise 12(Where-Used List 종속성 확인)를 정리합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 168', title: 'Active · Inactive Dictionary Objects — 저장과 활성화의 차이',
        blocks: [
          text('ABAP Dictionary 객체는 편집 중인 **Inactive(비활성) 버전**과 실행 시스템이 실제로 참조하는 **Active(활성) 버전**을 분리해 관리합니다. `SE11` 상단 상태에 `Active(Revised)` 또는 `New(Revised)`라고 표시되면 수정 사항이 저장만 되었을 뿐 아직 활성화되지 않은 상태입니다.'),
          table(['버전 상태', '동작과 런타임 영향'], [
            ['`Active` (활성 버전)', 'ABAP Program · Screen · DB 런타임 환경(`Runtime Object`)이 실제로 참조하는 공식 버전'],
            ['`Inactive` / `Revised` (비활성 버전)', '`Ctrl + S`(저장)만 수행한 편집 중 버전. 기존 실행 중인 Program에는 영향을 주지 않으며, `Activate (Ctrl + F3)` 시점에만 Active 버전으로 승격']
          ]),
          {
            type: 'callout', style: 'point', title: 'Mass Activation과 종속 객체 일괄 활성화',
            body: '서로 참조하는 `Domain` → `Data Element` → `Table`을 한꺼번에 수정했을 때는 하위 객체부터 순서대로 활성화하거나, 활성화 팝업에서 연관된 비활성 객체들을 함께 선택해 **일괄 활성화**해야 참조 불일치 오류를 막을 수 있습니다. 조건별 객체·비활성 목록 검색에는 **`SE84` (Repository Information System)**를 활용합니다.'
          }
        ]
      },
      {
        tab: 'l2', badge: 'Lesson 2', page: 'p. 177', title: 'Where-Used List로 Dictionary 객체 종속성 확인',
        blocks: [
          text('ABAP Dictionary의 `Domain`, `Data Element`, `Structure`, `Table`은 서로 참조 관계로 얽혀 있습니다. 예를 들어 하나의 `Domain` 길이를 변경하면 그 Domain을 쓰는 모든 `Data Element`, `Transparent Table`, `View`, `Program`에 연쇄 영향이 미칩니다.',
            '따라서 객체를 수정·축소·삭제하기 전에 반드시 `SE11` 툴바의 **`Where-Used List`**(단축키 `Ctrl + Shift + F3`)로 어디에서 사용 중인지 먼저 확인해야 합니다.'),
          {
            type: 'practice',
            title: 'SE11에서 Where-Used List 확인 방법',
            steps: [
              { step: '1', action: 'SE11에서 대상 객체(Domain · Data Element 등) 입력', detail: '조회하려는 Domain 또는 Data Element 이름을 입력합니다.' },
              { step: '2', action: 'Where-Used List 아이콘(Ctrl + Shift + F3) 클릭', detail: '조회 범위 팝업에서 Data Elements, Tables, Structures, Views, Programs 등 확인할 객체 유형을 선택합니다.' },
              { step: '3', action: '참조 목록으로 변경 영향도 파악', detail: '결과 목록에서 실제 사용 중인 테이블과 프로그램을 확인한 뒤, 구조 축소 등이 필요하면 BC430 Unit 7의 SE14 Table Conversion 절차를 계획합니다.' }
            ]
          }
        ]
      },
      pendingSec('ex', 'Exercise 11', 'p. 173', 'Exercise 11: Differentiate Between Active and Inactive Dictionary Objects (준비 중)', '준비 중 · BC430 교재 p. 173 실습은 Lesson 1 학습 후 정리할 예정입니다.'),
      exSec('ex', 'Exercise 12', 'p. 181', 'Exercise 12: Identify Dependencies with ABAP Dictionary Objects',
        text('SE11에서 `S_CARR_ID` 같은 Domain/Data Element에 대해 `Where-Used List`(`Ctrl + Shift + F3`)를 실행해 어떤 테이블·구조·프로그램이 의존하는지 추적합니다.'),
        { type: 'callout', style: 'tip', title: '변경 전 필수 습관', body: 'Domain을 변경하기 전 `Where-Used List`로 사용처를 먼저 확인하면 예상치 못한 테이블 비활성화나 Table Conversion 사고를 예방할 수 있습니다.' })
    ],
    '11/25'
  );

  putBc430(7, '테이블 변경과 확장', 'Table Changes', 189,
    'Table Conversion(QCM 임시 테이블 · SE14 Database Utility · Activate and adjust database), Standard Table 확장용 Append Structure(ZZ/YY 규칙)와 Exercise 13–14를 정리합니다.',
    ['Table Conversion', 'QCM', 'Database Utility', 'Append Structure'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 190', label: 'Table Conversion (SE14)', desc: 'Lesson: Performing a Table Conversion (p. 190) — QCM 임시 테이블, Domain 축소 시 SE14 Activate and adjust database, Delete 금지 경고를 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 204', label: 'Append Structure 확장', desc: 'Lesson: Enhancing Tables Using Append Structures (p. 204) — Standard Table에 ZZ/YY 필드를 추가하는 Append Structure 규칙과 절차를 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 13–14', page: 'p. 199 · 211', label: 'Exercise 13–14', desc: 'BC430 Exercise 13(Table Conversion 수행)과 Exercise 14(Append Structure 추가) 실습 체크포인트를 정리합니다.' }
    ],
    [
      take('abap-dictionary', 'Table Changes — Table Conversion과 Database Utility(SE14)', 'l1', 'Lesson 1', 'p. 190'),
      take('abap-dictionary', 'Enhancement — Standard Table과 Append Structure', 'l2', 'Lesson 2', 'p. 204'),
      exSec('ex', 'Exercise 13', 'p. 199', 'Exercise 13: Perform a Table Conversion',
        text('기존 데이터가 있는 `Z` 테이블의 Domain 길이를 축소하거나 키를 변경한 뒤 `SE14`(Database Utility)에서 `Save data` + `Activate and adjust database`로 안전하게 변환을 완료합니다.'),
        { type: 'callout', style: 'warning', title: 'SE14 실습 시 반드시 확인', body: '`Delete Database Table` 또는 `Delete data`는 **모든 클라이언트**의 테이블과 데이터를 삭제하므로 절대 누르지 마세요. 항상 `Save data` 상태를 확인하세요.' }),
      exSec('ex', 'Exercise 14', 'p. 211', 'Exercise 14: Add Enhancements to a Table Using an Append Structure',
        text('SE11에서 대상 테이블 조회 → `Append Structure` 버튼 클릭 → `ZZ` 또는 `YY`로 시작하는 필드 정의 → Activate 순서로 표준 테이블을 확장합니다.'),
        { type: 'callout', style: 'tip', title: '명명 규칙 확인', body: 'Append Structure 자체는 Z/Y 이름으로 N개 생성 가능하며, 내부 추가 컬럼명은 반드시 `ZZ` 또는 `YY`로 시작해야 합니다.' })
    ],
    '11/25'
  );

  putBc430(8, 'View와 Maintenance View', 'Views and Maintenance Views', 219,
    'SE11 View 생성 4단계, View별 Join 고정 규칙(Database view=INNER JOIN, Help/Maintenance view=LEFT OUTER JOIN), Dynamic Attachment(* / -), SM30 Table Maintenance Generator와 Exercise 15–17을 Lesson별로 정리합니다.',
    ['View', 'Views', 'Database view', 'Projection view', 'Help view', 'Maintenance view', 'Table Maintenance Generator', 'Maintenance Dialog', 'Dynamic Attachment'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 220', label: 'Database View · Dynamic Attachment', desc: 'Lesson: Creating Database Views (p. 220) — SE11 View 생성 4단계, 4가지 View와 Join 고정 규칙, Inner/Outer Join 차이, Dynamic Attachment(* / -)를 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 237', label: 'Maintenance View (SM30)', desc: 'Lesson: Creating Maintenance Views (p. 237) — SM30 유지보수, Table Maintenance Generator(&NC& · Function Group · 1000~1010 영구결번 · Overview/Detail view)와 장단점을 정리합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 250', pending: true, label: 'View Clusters (준비 중)', desc: 'Lesson: Creating View Clusters (p. 250) — 준비 중' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 15–17', page: 'p. 233–253', label: 'Exercise 15–17', desc: 'BC430 Exercise 15(Database View), Exercise 16(Maintenance View · SM30), Exercise 17(View Cluster · 준비 중) 실습 가이드를 정리합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 220', title: 'Creating Database Views — View 생성 · Join 규칙 · Dynamic Attachment',
        blocks: [
          text('SE11에서 여러 테이블의 컬럼을 조합하거나 단일 테이블의 일부 컬럼만 추려 조회할 때 View를 생성합니다. View 유형에 따라 사용되는 Join 방식이 고정되어 있습니다.'),
          {
            type: 'practice',
            title: 'SE11에서 View 만드는 법',
            steps: [
              { step: '1', action: 'SE11에서 View 이름 작성 후 생성', detail: 'View 라디오 버튼을 선택하고 이름을 입력한 뒤 Create를 눌러 4가지 View 유형 중 하나를 선택합니다.' },
              { step: '2', action: 'Table/Join Conditions에서 테이블 입력 후 Relationships 선택', detail: '기준 테이블을 적고 Relationships 버튼을 누르면 테이블 간 Foreign Key를 바탕으로 Join Condition이 자동 처리됩니다.' },
              { step: '3', action: 'View Fields 탭에서 Display할 필드 선택', detail: 'View Fields 탭의 Table fields 버튼으로 각 테이블에서 표시할 컬럼을 선택합니다.' },
              { step: '4', action: 'Selection Conditions 지정', detail: 'Selection Conditions 탭에서 View에 표시할 행의 필터 조건을 선택·입력할 수 있습니다.' }
            ]
          },
          table(['View 4가지 유형', 'Join 고정 규칙', '목적과 특징 (필기 3번 Help view 보완)'], [
            ['1. Database view', '`INNER JOIN` 고정', '여러 개의 테이블에서 컬럼을 골라 Join해 Display 가능 (조인 조건에 매치되는 데이터만 조회)'],
            ['2. Projection view', '단일 테이블 (Join 없음)', '하나의 테이블 안에서만 컬럼을 골라 Display 가능하며, 간단한 `Selection Condition`을 걸어 필요한 행만 추출 가능'],
            ['3. Help view', '`LEFT OUTER JOIN` 고정', 'Search Help의 데이터 조회(Selection Method)에서 기준 테이블 행을 유지하는 Outer Join이 필요할 때 사용'],
            ['4. Maintenance view', '`LEFT OUTER JOIN` 고정', '아주 관련이 깊은 테이블들을 모아 `SM30`에서 유지보수하는 용도(실무에서는 보통 여러 테이블보다 **딱 하나의 테이블**을 대상으로 유지보수하는 경우도 많음)']
          ]),
          {
            type: 'compare',
            items: [
              {
                tag: 'Database view 고정',
                title: 'Inner Join',
                points: [
                  'Join Condition에 양쪽 모두 매치되는 데이터만 결과에 표시',
                  'Database view에서는 항상 Inner Join으로 동작'
                ]
              },
              {
                tag: 'Help view · Maintenance view 고정',
                title: 'Outer Join (LEFT OUTER JOIN)',
                points: [
                  'Join Condition에 매치되는 데이터뿐만 아니라 기준 테이블(왼쪽 테이블)의 행까지 모두 표시',
                  'Help view와 Maintenance view는 LEFT OUTER JOIN으로 고정'
                ]
              }
            ]
          },
          text('**Dynamic Attachment**', '원본 테이블의 필드가 추가·수정돼도 참조된 View에 자동으로 반영되도록 하는 설정입니다. `View Fields` 탭에서 아래 표처럼 `*`를 지정하면 해당 테이블의 모든 필드가 동적으로 연결됩니다.'),
          table(['View Field', 'Table', 'Field'], [
            ['`*`', '테이블 이름', '`*`']
          ]),
          {
            type: 'callout', style: 'point', title: 'Dynamic Attachment에서 - 제외와 중복 필드 에러 주의',
            body: '전체 포함(`*`) 상태에서 원하지 않는 특정 필드는 `View Field` 열에 **`-`**를 입력해 제외할 수 있습니다. 특히 조인된 여러 테이블에 **이름이 같은 필드**가 있을 때 중복 필드를 `-`로 빼주지 않으면 View 활성화 시 **에러**가 발생합니다.'
          },
          gallery('SAP GUI 화면 가이드 · SE11 Database View 생성과 Dynamic Attachment(* / -)', [
            { badge: '1. View 유형 선택', src: 'assets/guides/se11-view-types.png', caption: '`SE11` View 생성 시 팝업: `Database view`, `Projection view`, `Maintenance view`, `Help view` 4종 중 목적에 맞게 선택합니다.' },
            { badge: '2. Table/Join Conditions', src: 'assets/guides/se11-view-join.png', caption: '기준 테이블(`SCUSTOM`)을 입력한 뒤 좌하단 **`Relationships`** 버튼을 누르면 Foreign Key 기반 Join Condition이 자동 구성됩니다.' },
            { badge: '3. View Fields 선택', src: 'assets/guides/se11-view-fields.png', caption: '`View Fields` 탭에서 **`Table fields`** 버튼(빨간 박스)을 눌러 조인된 Base Tables(`SBOOK`, `SCUSTOM`, `SPFLI`)의 컬럼을 선택합니다.' },
            { badge: '4. Dynamic Attachment', src: 'assets/guides/se11-view-dynamic.png', caption: '`ZVCONNECT_F##`: `SPFLI`·`SCARR`를 `*`로 전체 포함하되, 중복되는 `SCARR-MANDT`와 `SCARR-CARRID`는 `View field` 열에 `-`로 제외해 활성화 오류를 방지합니다.' }
          ], 2)
        ]
      },
      {
        tab: 'l2', badge: 'Lesson 2', page: 'p. 237', title: 'Creating Maintenance Views — SM30과 Table Maintenance Generator',
        blocks: [
          text('**Maintenance View**는 서로 관련이 깊은 테이블(실무에서는 주로 단일 Customer Table)의 데이터를 `SM30` 화면에서 직접 조회·입력·수정할 수 있게 해 주는 유지보수용 View입니다. 사용하려면 반드시 **Maintenance Dialog**(`One Step`: Overview 화면 1개 / `Two Step`: Overview + Single Detail 화면 2개)를 생성해야 합니다.'),
          {
            type: 'practice',
            title: 'Maintenance View · Table Maintenance Generator 설정 (SM30)',
            steps: [
              { step: '1', action: 'Utilities → Table Maintenance Generator 실행', detail: 'Maintenance View 또는 Customer Table의 SE11 화면에서 Utilities → Table Maintenance Generator로 진입합니다.' },
              { step: '2', action: 'Authorization Group 및 Maintenance 전용 Function Group 지정', detail: 'Authorization Group은 보통 &NC&(권한 그룹 미지정)로 설정하고, Maintenance Dialog 생성을 위해 일반 로직과 분리된 Maintenance 전용 Function Group(예: ZFUNC_MAINT_F##)을 지정합니다.' },
              { step: '3', action: 'Maintenance type(One Step / Two Step) · Screen No. 지정', detail: '스크린 번호는 1~999 또는 1011~9999 중 지정하며 1000~1010은 영구결번이라 사용할 수 없습니다. 상단 Find Scr. Number(s) 버튼으로 빈 번호를 자동 제안받아 Overview / Single Screen 번호를 채운 뒤 생성(Create)합니다.' },
              { step: '4', action: 'SM30에서 Overview · Detail view 유지보수', detail: '생성이 끝나면 SM30에서 데이터를 관리합니다. Two Step 구성 시 Overview 목록에서 행을 더블클릭해 Single(Details) 화면으로 진입합니다.' }
            ]
          },
          {
            type: 'callout', style: 'warning', title: 'Maintenance View 삭제 · 필드 수정 시 재생성 규칙',
            body: 'Maintenance View를 삭제할 때는 연결된 Maintenance Dialog를 먼저 정리합니다. View에 필드를 추가·변경했다면 Table Maintenance Generator의 변경 기능으로 **필요한 Dialog 구성 요소만 선택해 Regenerate**합니다. 수정한 Screen·Interface·Main Program은 재생성 대상에서 제외해 보존하고, 사용자 코드는 User Include와 Events로 관리하세요. 기존 Dialog를 무조건 삭제하고 다시 만들면 화면 수정 사항을 잃을 수 있습니다.'
          },
          {
            type: 'practice',
            title: 'SE93 Parameter Transaction으로 SM30 전용 T-Code 바로가기 만들기',
            steps: [
              { step: '1', action: 'SE93에서 T-Code 이름(예: ZYMAJOR_F##M) 입력 → Create', detail: 'Start Object 팝업에서 반드시 Transaction with parameters (parameter transaction)를 선택합니다.' },
              { step: '2', action: 'Transaction = SM30 · Skip initial screen 체크', detail: 'Default values for 영역에 Transaction을 SM30으로 입력하고 Skip initial screen에 체크합니다. 하단 GUI support 3항목도 함께 체크합니다.' },
              { step: '3', action: 'Default Values 테이블에 VIEWNAME · UPDATE(또는 SHOW) 등록', detail: 'Name of screen field / Value에 VIEWNAME = <Maintenance View명>과 UPDATE = X(수정 허용) 또는 SHOW = X(조회 전용)를 입력하고 저장하면, SM30 초기 화면 없이 바로 유지보수 화면이 열립니다.' }
            ]
          },
          gallery('SAP GUI 화면 가이드 · Table Maintenance Generator · SM30 · SE93 Parameter Transaction', [
            { badge: '1. TMG 메뉴', src: 'assets/guides/se11-tmg-menu.png', caption: '`SE11` Maintenance View 화면에서 `Utilities → Table Maintenance Generator`를 실행합니다.' },
            { badge: '2. TMG 설정', src: 'assets/guides/se11-tmg-dialog.png', caption: '`Generate Table Maintenance Dialog` (`ZYSTUDENT_F##M`): `Authorization Group = &NC&`, 전용 `Function group`(`ZFUNC_MAINT_F##`), `two step` 선택 후 상단 **`Find Scr. Number(s)`**(빨간 박스)로 Screen 번호(`10`, `11`)를 자동 배정합니다.' },
            { badge: '3. SM30 Overview', src: 'assets/guides/sm30-overview.png', caption: '`SM30` Overview 화면: 전체 레코드를 표 형태로 한눈에 조회·편집합니다.' },
            { badge: '4. SM30 Single(Details)', src: 'assets/guides/sm30-single.png', caption: '`SM30` Two Step의 Single(Details) 화면: 행을 더블클릭하면 레코드 1건의 모든 필드를 상세 입력·확인할 수 있습니다.' },
            { badge: '5. SE93 Parameter T-Code', src: 'assets/guides/se93-param-tcode.png', caption: '`SE93` `Create Parameter Transaction` (`ZYMAJOR_F##M`): `Transaction = SM30`, `Skip initial screen` 체크, 하단 `Default Values`에 `VIEWNAME = ZVMAJOR_F##M`, `UPDATE = X`를 설정해 전용 바로가기 T-Code를 완성합니다.' }
          ], 2),
          {
            type: 'compare',
            items: [
              {
                tag: 'Maintenance View 장점',
                title: '간편한 유지보수',
                points: [
                  '별도 화면 코딩 없이 SM30(또는 SE93 Parameter Transaction)에서 간단한 데이터 조회·입력·수정을 빠르게 처리',
                  '오직 Customer Table(Z/Y)만 Maintenance View / SM30으로 관리 (Standard Table은 SAP 표준 방식으로 따로 관리)'
                ]
              },
              {
                tag: 'Maintenance View 단점 · 제약',
                title: '동시 수정 Lock · 비동기 업데이트',
                points: [
                  '기본적으로 비동기화 업데이트 방식으로 동작',
                  '테이블 단위 Lock이 걸려 다른 사용자가 수정 중이면 동시에 수정할 수 없음'
                ]
              }
            ]
          }
        ]
      },
      pendingSec('l3', 'Lesson 3', 'p. 250', 'Creating View Clusters (준비 중)', '준비 중 · BC430 교재 p. 250 (Creating View Clusters) 수업 진도에 맞춰 정리할 예정입니다.'),
      exSec('ex', 'Exercise 15', 'p. 233', 'Exercise 15: Create a Database View',
        text('SE11에서 Database View를 생성하고 `Relationships` 버튼으로 `INNER JOIN` 조건을 자동 생성한 뒤 `View Fields`(`Dynamic Attachment` `*` 및 `-` 제외 포함)와 `Selection Conditions`를 설정합니다.'),
        { type: 'callout', style: 'tip', title: 'Dynamic Attachment 중복 필드 주의', body: '`View Field: * / Table: 테이블명 / Field: *` 설정 시 조인 테이블 간 이름이 같은 필드를 `-`로 제외하지 않으면 활성화 오류가 발생합니다.' }),
      exSec('ex', 'Exercise 16', 'p. 245', 'Exercise 16: Create a Maintenance View',
        text('Customer Table 대상 Maintenance View(`LEFT OUTER JOIN` 고정)에서 `Utilities → Table Maintenance Generator`로 `&NC&` · Maintenance 전용 Function Group · Screen No.(`1000~1010` 제외)를 생성하고 `SM30`에서 Overview/Detail view를 확인합니다.'),
        { type: 'callout', style: 'tip', title: 'SM30 적용 대상', body: 'Maintenance View / SM30 유지보수는 Customer Table(`Z`/`Y`) 전용이며, 동시 수정 시 테이블 Lock이 걸립니다.' }),
      pendingSec('ex', 'Exercise 17', 'p. 253', 'Exercise 17: Create a View Cluster (준비 중)', '준비 중 · BC430 교재 p. 253 실습은 Lesson 3 학습 후 정리할 예정입니다.')
    ],
    '11/25'
  );

  putBc430(9, 'Search Help', 'Search Helps', 265,
    'SE11 Search Help 생성(Elementary · Collective · Selection Method · Dialog Behavior · LPos/SPos), Table · Structure · Data Element · ABAP 코드 연결, SAP HANA Enhanced Options(Full-Text · Linguistic · Fuzzy Search)와 Exercise 18–20을 정리합니다.',
    ['Search Help', 'Elementary Search Help', 'Collective Search Help', 'Selection Method', 'Dialog Behavior', 'LPos', 'SPos', 'Fuzzy Search', 'Linguistic Search', 'Enhanced Options', 'MATCHCODE OBJECT', 'AS LISTBOX'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 266', label: 'Search Help 생성 · 연결', desc: 'Lesson: Creating Search Helps (p. 266) — SE11 생성 6단계, Dialog Behavior 3종, Parameter(LPos · SPos), Table · Structure · Data Element · ABAP 코드 연결을 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 285', label: '고급 Search Help · HANA', desc: 'Lesson: Applying Advanced Search Help Techniques (p. 285) — SAP HANA DB의 Full-Text · Linguistic · Fuzzy Search(Enhanced Options)를 정리합니다. Collective · Append Search Help는 후속 진도에 맞춰 보강할 예정입니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 18–20', page: 'p. 281–293', label: 'Exercise 18–20', desc: 'BC430 Exercise 18(Create Search Helps) 실습 체크포인트를 정리합니다. Exercise 19–20은 후속 진도에 맞춰 정리할 예정입니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 266', title: 'Search Help 생성 절차와 Dialog Behavior · Parameter(LPos · SPos)',
        blocks: [
          text('**Search Help**는 SAP 화면 입력 필드에서 `F4`를 눌렀을 때 가능한 값 목록을 보여 주는 입력 도움말 객체입니다. `SE11`에서 **Elementary Search Help**(단일 검색 경로) 또는 **Collective Search Help**(여러 Elementary Search Help를 탭으로 묶은 형태) 중 유형을 선택해 생성합니다.'),
          {
            type: 'practice',
            title: 'SE11 Search Help 생성 절차 (1–5단계)',
            steps: [
              { step: '1', action: 'SE11에서 Search help 선택 후 Z/Y 이름 입력 → Create', detail: '고객 객체 명명 규칙에 따라 Z 또는 Y로 시작하는 이름을 입력하고 Create를 클릭합니다.' },
              { step: '2', action: 'Elementary or Collective 선택', detail: '단일 검색 기준을 정의할 때는 Elementary search help를, 여러 Search Help를 하나의 팝업 탭으로 묶을 때는 Collective search help를 선택합니다.' },
              { step: '3', action: 'Selection Method에 대상 DB 테이블(또는 View) 지정', detail: 'Search Help 목록에 띄울 데이터가 들어 있는 DB 테이블(예: SCARR, SPFLI) 또는 View를 Selection Method에 지정합니다.' },
              { step: '4', action: 'Dialog Behavior 선택', detail: 'F4를 눌렀을 때 제한 조건 팝업을 먼저 띄울지, 결과 리스트를 바로 보여 줄지, 데이터 건수에 따라 자동 결정할지 선택합니다.' },
              { step: '5', action: 'Parameter에서 필드 선택 및 LPos · SPos 지정', detail: 'Selection Method의 필드 중 도움말에 포함할 필드를 선택하고, 결과 리스트 열 순서(LPos)와 제한 조건 화면 순서(SPos)를 번호로 지정합니다.' }
            ]
          },
          table(['Dialog Behavior 옵션', '동작 방식'], [
            ['`Dialog with value restriction`', '`Selection Options` 화면(제한 조건 입력 팝업)을 먼저 띄워 조건을 좁힌 뒤 조회합니다.'],
            ['`Display values immediately`', '제한 조건 팝업 없이 결과 리스트(Hit List)를 바로 보여 줍니다.'],
            ['`Dialog depends on set of values`', '조회 대상 데이터 양에 따라 1번(제한 조건 팝업)과 2번(리스트 즉시 표시) 중 자동으로 띄워 줍니다. *(참고 보완: SAP 표준 기준 100건 미만이면 바로 리스트를 표시하고 100건 이상이면 제한 조건 팝업을 표시합니다.)*']
          ]),
          table(['Parameter 설정 항목', '의미와 역할'], [
            ['`Selection Method`', 'Search Help가 값을 읽어올 원본 소스 — **`Table`**, **`Database View`**, **`Projection View`**, **`Help View`** 4가지 지정 가능'],
            ['`IMP` (Import)', '호출 화면의 현재 값을 Search Help의 **`WHERE` 조건**으로 전달'],
            ['`EXP` (Export)', '사용자가 선택한 행의 **`SELECT` 결과** 값을 호출 화면의 입력 필드로 반환'],
            ['`LPos` (List Position)', 'F4 결과 리스트(Hit List)에 표시되는 **칼럼 열 번호** (1, 2, 3 … 오름차순 배치)'],
            ['`SPos` (Screen Position)', '제한 조건 팝업(`Selection Options` 스크린)에 **표시되는 순서** (오름차순 배치)']
          ]),
          {
            type: 'callout', style: 'point', title: 'LPos와 SPos 구분',
            body: '`LPos`는 결과 목록의 **칼럼(열) 번호**, `SPos`는 제한 조건 **스크린(Screen Position)의 표시 순서**입니다. 값을 `0` 또는 빈칸으로 두면 해당 화면에서 숨길 수 있습니다.'
          },
          gallery('SAP GUI 화면 가이드 · SE11 Search Help 생성 · Dialog type · Parameter 설정', [
            { badge: '1. SE11 초기 화면', src: 'assets/guides/se11-search-help-init.png', caption: '`SE11`에서 `Search help` 라디오 버튼을 선택하고 이름(`zsh_student_f##`)을 입력해 Create 합니다.' },
            { badge: '2. Dialog type 3종', src: 'assets/guides/se11-search-help-dialog-type.png', caption: '`Dialog Behavior`의 `Dialog type` 드롭다운: `Dialog depends on set of values`, `Display values immediately`, `Dialog with value restriction` 중 선택합니다.' },
            { badge: '3. Definition 탭', src: 'assets/guides/se11-search-help-def.png', caption: '`ZSH_STUDENT_F##`: `Selection method = ZSTUDENT_F##`, `Dialog type = Display values immediately`, 하단 `Parameter` 표에서 `IMP`/`EXP`와 `LPos`/`SPos` 순서를 지정합니다.' }
          ], 2)
        ]
      },
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 266', title: 'Search Help 연결 방법 — Table · Structure · Data Element · ABAP 코드',
        blocks: [
          text('Search Help를 생성·활성화한 뒤(6단계) 실제 입력 화면에서 `F4`로 동작하게 하려면 **Table**, **Structure**, **Data Element**에 등록하거나 **ABAP Selection Screen 코드**에서 직접 지정합니다. SAP 화면은 아래 **4가지 Input Help Mechanism**의 우선순위에 따라 F4 도움말을 제공합니다(Screen Painter 필드에 직접 연결하는 방식은 재사용성이 떨어져 권장하지 않습니다).'),
          table(['Input Help Mechanism (우선순위)', '등록 경로와 특징'], [
            ['1. Input Help from Screen', 'Dynpro Screen의 `PROCESS ON VALUE-REQUEST` (`F4IF_FIELD_VALUE_REQUEST`) 또는 Selection Screen의 `MATCHCODE OBJECT`로 직접 지정'],
            ['2. Search Help for Field (Table / Structure)', 'Table의 `Entry help/check` 탭 또는 Structure의 `Input Help`에서 **`Srch Help`** 버튼으로 연결 · `Create Proposal`로 필드 매핑'],
            ['3. Check Table Help', 'Table 필드에 Foreign Key로 연결된 **Check Table**을 기반으로 자동 F4 제공'],
            ['4. Data Element Help', 'Data Element의 **`Further Characteristics`** 탭에서 **`Search Help`**를 등록 (해당 Data Element를 쓰는 모든 화면에 공통 적용)']
          ]),
          gallery('SAP GUI 화면 가이드 · Table 필드에서 Srch Help 연결 및 Binding', [
            { badge: '1. Srch Help 버튼', src: 'assets/guides/se11-search-help-attach.png', caption: '`SE11` `ZSTUDENT_F##` `Fields` 탭에서 대상 필드(`STUDENT_NO`)를 선택한 뒤 상단 **`Srch Help`**(빨간 박스)를 클릭합니다.' },
            { badge: '2. Search Help Binding', src: 'assets/guides/se11-search-help-binding.png', caption: '`Create Search Help Binding to ZSTUDENT_F##-STUDENT_NO`: `ZSH_STUDENT_F##`를 입력하고 **`Create Proposal`**로 `Field Assignment`를 자동 매핑한 뒤 `Copy` 합니다.' }
          ], 2),
          text('ABAP Report의 Selection Screen에서는 Dictionary 객체에 Search Help를 붙이지 않았거나 다른 Search Help를 적용하고 싶을 때 **`MATCHCODE OBJECT <Search Help명>.`** 또는 **`AS LISTBOX VISIBLE LENGTH <개수>.`** 옵션을 사용해 코드에서 직접 적용할 수 있습니다. `SELECT-OPTIONS`에도 `MATCHCODE OBJECT`를 붙일 수 있으며, `ZABAP_F##_22`처럼 선택형 UI가 필요할 때는 `AS CHECKBOX [DEFAULT \'X\']`와 `RADIOBUTTON GROUP <그룹명>`도 함께 활용합니다.'),
          code('MATCHCODE OBJECT와 AS LISTBOX로 Search Help 적용', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_scarr,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
         currcode TYPE scarr-currcode,
       END OF ts_scarr.

PARAMETERS:
  p_carr   TYPE s_carr_id MATCHCODE OBJECT h_scarr, " 직접 만든 Z/Y Search Help명 지정 가능
  p_carrlb TYPE s_carr_id AS LISTBOX VISIBLE LENGTH 20.

DATA: lv_carr  TYPE s_carr_id,
      ls_scarr TYPE ts_scarr.

START-OF-SELECTION.
  IF p_carr IS NOT INITIAL.
    lv_carr = p_carr.
  ELSE.
    lv_carr = p_carrlb.
  ENDIF.

  SELECT SINGLE carrid carrname currcode
    FROM scarr
    INTO ls_scarr
    WHERE carrid = lv_carr.

  IF sy-subrc = 0.
    WRITE: / ls_scarr-carrid, ls_scarr-carrname, ls_scarr-currcode.
  ELSE.
    WRITE: / '조회된 항공사가 없습니다.'.
  ENDIF.`)
        ]
      },
      {
        tab: 'l2', badge: 'Lesson 2', page: 'p. 285', title: 'SAP HANA Enhanced Options — Full-Text · Linguistic · Fuzzy Search',
        blocks: [
          text('**SAP HANA DB**에는 **FULL TEXT SEARCH**와 **Type-Ahead(자동완성)** 기능이 내장되어 있습니다. `SE11` Search Help의 **`Enhanced Options`** 영역에서 **`Autosuggest in Input Fields`**와 **`Multi-column full text search (database-specific)`**를 함께 체크하면 입력 중 실시간 후보 제안과 오타 허용 검색(Fuzzy Search)이 동작합니다.'),
          table(['Enhanced Options 항목', '역할과 특징'], [
            ['`Autosuggest in Input Fields` (Type-Ahead)', '입력 필드에 글자를 치는 즉시 일치하는 후보 목록을 드롭다운으로 자동 제안합니다.'],
            ['`Multi-column full text search`', 'Search Help의 여러 출력 컬럼을 동시에 대상으로 삼아 통합 전문 검색을 수행합니다.'],
            ['`Linguistic Search`', '언어적 변형(어형 변화 등)을 고려한 텍스트 검색을 지원합니다.'],
            ['`Fuzzy Search` · `Accuracy Value` (예: `0.8`)', '철자가 완전히 일치하지 않더라도 유사도 기준(예: `0.8` = 80% 유사)으로 오타(`Samsung` ↔ `Samsng`, `Seoul` ↔ `Seol`)까지 찾아 주며, 숫자 입력 필드에서도 설정에 따라 문자 기반 검색이 가능해질 수 있습니다.']
          ]),
          image('assets/guides/se11-search-help-fuzzy.png', '`SE11` `ZSH_CUSTOMER_F##` (`Selection method = SCUSTOM`): `Enhanced Options`의 **`Autosuggest in Input Fields`**와 **`Multi-column full text search`**(빨간 박스)를 체크하고 `Accuracy Value`를 `0.8`로 설정한 화면입니다.', { badge: 'SE11 · HANA Enhanced Options' }),
          {
            type: 'callout', style: 'tip', title: '후속 학습 안내 (Collective · Append Search Help)',
            body: '`Collective Search Help`와 `Append Search Help`의 상세 구성은 후속 수업 진도에 맞춰 이 탭에 보강할 예정입니다.'
          }
        ]
      },
      exSec('ex', 'Exercise 18', 'p. 281', 'Exercise 18: Create Search Helps',
        text('`SE11`에서 `Z`/`Y` Elementary Search Help를 생성해 `Selection Method`, `Dialog Behavior`, `Parameter`(`LPos` · `SPos`)를 설정하고 Table · Structure · Data Element 또는 ABAP `MATCHCODE OBJECT` / `AS LISTBOX`로 연결해 `F4` 동작을 확인합니다.'),
        {
          type: 'practice',
          title: 'Exercise 18 필수 체크포인트',
          steps: [
            { step: '1', action: 'Elementary Search Help 생성 및 Dialog Behavior 확인', detail: 'Selection Method에 DB 테이블/View를 지정하고 3가지 Dialog Behavior 차이를 F4 테스트로 확인합니다.' },
            { step: '2', action: 'LPos · SPos 지정 후 Table / Structure / Data Element 연결', detail: '결과 열 번호(LPos)와 제한 조건 화면 순서(SPos)를 배치한 뒤 Table(Srch Help), Structure(Input Help), Data Element(Further Characteristics) 중 대상 위치에 등록합니다.' },
            { step: '3', action: 'ABAP Selection Screen 적용 및 Enhanced Options 확인', detail: 'PARAMETERS에 MATCHCODE OBJECT 또는 AS LISTBOX VISIBLE LENGTH를 적용해 보고, HANA 환경에서는 Enhanced Options(Linguistic · Fuzzy Search)를 확인합니다.' }
          ]
        }),
      pendingSec('ex', 'Exercise 19', 'p. 289', 'Exercise 19: Create Collective Search Helps (준비 중)', '준비 중 · BC430 교재 p. 289 실습은 Collective Search Help 진도에 맞춰 정리할 예정입니다.'),
      pendingSec('ex', 'Exercise 20', 'p. 293', 'Exercise 20: Create Append Search Helps (준비 중)', '준비 중 · BC430 교재 p. 293 실습은 Append Search Help 진도에 맞춰 정리할 예정입니다.')
    ],
    '11/26',
    [
      ['`ZABAP_F##_22`', 'ABAP Search Help']
    ]
  );

  // ============================================================================
  // BC410 · Programming User Dialogs with Classical Screens (Dynpros) (Unit 1–6)
  // ============================================================================
  putBc410(1, 'Screen Programming 입문', 'Introduction to Screen Programming', 1,
    'BC410 Unit 1 — User Dialog Programming Model(ABAP Program Types 6종 · SAPM Z/Y · Include · SE93), Screen Painter(SE51) · Menu Painter(SE41) · Attributes, Layout Editor(F6) · Identical Name · SAP Memory(Parameter ID) · Push Button(CHG)/OK_CODE, SCREEN System Table 동적 제어, Screen Sequence(Static/Dynamic · CALL SCREEN 복귀 · SET CURSOR FIELD), Modal Dialog Box(STARTING AT / ENDING AT)와 Exercise 1–3을 정리합니다.',
    ['Screen Programming 입문', 'Dynpro', 'Screens', 'User Dialog Programming Model', 'Static Attribute', 'Dynamic Attribute', 'LOOP AT SCREEN', 'MODIFY SCREEN', 'Modification Group', 'Identical Name', 'SAP Memory', 'Parameter ID', 'Push Button', 'Pushbuttons', 'Function Code', 'SET SCREEN', 'LEAVE TO SCREEN', 'CALL SCREEN', 'SET CURSOR FIELD', 'Dialog Box', 'Modal dialog box'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 2', label: 'Dialog Model · Include', desc: 'Lesson: Explaining the User Dialog Programming Model (p. 2) — ABAP Program Types 6종, SAPM Z/Y · Include 명명 규칙, Flow Logic과 SE93 T-Code를 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 15', label: 'Screen 기초 · Attributes', desc: 'Lesson: Introducing Screen Programming (p. 15) — SE51/SE41, Screen 번호 규칙(100/10 단위), Static/Dynamic Attribute와 Screen Attributes 5가지 영역을 정리합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 21', label: 'Screen 요소 · OK_CODE', desc: 'Lesson: Creating Screens and Screen Elements (p. 21) — Layout Editor(F6), Identical Name, TABLES: sdyn_conn, SAP Memory(Parameter ID), Push Button(CHG) · OK_CODE를 정리합니다.' },
      { id: 'l4', kind: 'lesson', badge: 'L4', page: 'p. 39', label: '런타임 동적 제어', desc: 'Lesson: Modifying Screens at Runtime (p. 39) — SCREEN System Table, 3글자 Group(ADM/SEL/TRA), PBO modify_screen과 PAI user_command_0100(CASE ok_code + CLEAR ok_code)을 정리합니다.' },
      { id: 'l5', kind: 'lesson', badge: 'L5', page: 'p. 45', label: 'Screen Sequence', desc: 'Lesson: Designing Screen Sequence (p. 45) — Static(Next Dynpro) vs Dynamic(SET/LEAVE TO SCREEN), CALL SCREEN 복귀 스택, SET CURSOR FIELD를 정리합니다.' },
      { id: 'l6', kind: 'lesson', badge: 'L6', page: 'p. 50', label: 'Dialog Box 동적 호출', desc: 'Lesson: Calling a Dialog Box Dynamically (p. 50) — Modal dialog box를 CALL SCREEN ... STARTING AT / ENDING AT로 동적 호출하는 방법을 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 1–3', page: 'p. 11 · 29 · 53', label: 'Exercise 1–3', desc: 'Package ZBC410_F## · SAPMZSCREEN_F## 기준 Exercise 1(Dialog Program), Exercise 2(Screen 생성), Exercise 3(Dialog Box 호출) 체크포인트를 정리합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 2', title: 'User Dialog Programming Model · Program Types · Include · SE93',
        blocks: [
          text('**BC410 Screen Program (`Module Pool` · `Type M`)**은 사용자가 직접 설계한 `Screen (Dynpro)`과 `Flow Logic` (`PBO` · `PAI`)을 통해 대화형으로 동작하는 Program입니다. 중첩 구조 시각화·작업 순서 7단계·`PBO ↔ PAI` 시뮬레이터는 [[screen-program-structure|Screen Program 구조]]에서 한눈에 볼 수 있습니다.'),
          table(['ABAP Program Type', 'Type 코드', 'Screen 보유 가능 여부', '비고'], [
            ['Executable Program (Report)', '`Type 1`', '**가능**', 'Selection Screen 및 일반 Screen 보유 가능'],
            ['Module Pool', '`Type M`', '**가능**', 'BC410 Screen Program의 기본 유형 (`SAPMZSCREEN_F##`)'],
            ['Function Group', '`Type F`', '**가능**', 'Function Module과 함께 Screen 포함 가능'],
            ['Interface Pool', '`Type J`', '불가', 'Global Interface 런타임 Program'],
            ['Class Pool', '`Type K`', '불가', 'Global Class 런타임 Program'],
            ['Include Program', '`Type I`', '불가', '다른 Program에 `INCLUDE`로 포함되는 소스 조각']
          ]),
          {
            type: 'callout', style: 'tip', title: '필기 보완 안내 — Screen 보유 가능 Program Type 3종',
            body: '원본 필기의 첫 세 유형(`Type 1`, `Type M`, `Type F`) 설명은 문맥상 Screen을 **가질 수 있는** 3종이며, 아래 `Type J` · `Type K` · `Type I` 3종이 Screen을 가질 수 없는 유형입니다(SAP 표준 기준 보완).'
          },
          text('**Screen Program 및 Include 명명 규칙**: 고객 Screen Program은 **`SAPM` + `Z` 또는 `Y`**로 시작해야 하며(실습: `SAPMZSCREEN_F##`), 내부에서 사용하는 `Include`는 앞의 **`SAP`를 제외하고 `MZ` 또는 `MY`**로 시작합니다. Program 생성 시 **`Create with TOP Include`**를 체크하면 `SAP`를 뺀 이름 뒤에 `TOP`이 붙은 선언부 Include가 자동 생성됩니다.'),
          table(['Include 패턴 (예시)', '실습 이름 (`SAPMZSCREEN_F##`)', '역할', '설명'], [
            ['`MZ<이름>TOP` (`MZDEMOTOP`)', '`MZSCREEN_F##TOP`', '선언부 (Global Data)', '전역 변수·`TABLES`·`OK_CODE` 선언 (`PROGRAM` 선언 포함)'],
            ['`MZ<이름>O01` (`MZDEMO_<Module>O01`)', '`MZSCREEN_F##O01`', 'PBO (**Process Before Output**)', 'Screen이 출력되기 **이전**에 실행되는 `MODULE ... OUTPUT`'],
            ['`MZ<이름>I01` (`MZDEMO_<Module>I01`)', '`MZSCREEN_F##I01`', 'PAI (**Process After Input**)', 'Screen에서 Event 발생 **이후**에 실행되는 `MODULE ... INPUT`'],
            ['`MZ<이름>F01` (`MZDEMO_F01`)', '`MZSCREEN_F##F01`', 'Form (`Subroutine` · 필기: Function)', '`PERFORM`으로 호출하는 재사용 `FORM ... ENDFORM` 로직'],
            ['`MZ<이름>E01` (`MZDEMO_E01`)', '필요 시 생성', 'Event', '추가 Event 블록을 분리 관리할 때 사용']
          ]),
          text('Screen 내부에는 **`Flow Logic`**이 존재하며 `PBO`와 `PAI` 블록에서 각각의 `MODULE`을 호출합니다. `Module Pool Program`은 `F8`로 바로 실행할 수 없으므로 **`SE93`에서 Transaction Code(T-Code)**를 반드시 생성해야 합니다. T-Code 이름은 관례상 Program 이름에서 `SAPM`을 빼고 지으며, `SE93` 생성 팝업에서 **`Start object`를 정확히 선택**해야 합니다(**1번 = Screen / Dialog Transaction**, **2번 = Report / Report Transaction**).')
        ]
      },
      {
        tab: 'l2', badge: 'Lesson 2', page: 'p. 15', title: 'Screen Programming 입문 · SE51 / SE41 · Screen Attributes',
        blocks: [
          table(['도구 · 규칙', 'T-Code · 기준', '핵심 정리'], [
            ['Screen Painter', '`SE51`', 'Screen의 Attributes · Layout Editor · Element List · Flow Logic 편집'],
            ['Menu Painter', '`SE41` *(필기 `SE31` 오기 보완)*', 'GUI Status(메뉴·툴바·기능 키)와 GUI Title 관리'],
            ['Screen 번호 규칙', '일반 **100 단위** / Modal **10 단위**', '초기 일반 Screen은 `0100`, `0100`에서 띄우는 Modal 팝업은 `0110`처럼 10 단위로 부여']
          ]),
          {
            type: 'compare',
            items: [
              {
                tag: '런타임 고정',
                title: 'Static Attribute',
                points: [
                  '런타임 시에 변경되지 않고 **고정**되는 속성',
                  '`SE51` Attributes 탭에서 지정 (`Screen Type`, `Maintained`/`Occupied` Size 등)',
                  '화면 기본 뼈대와 고정 크기 정의'
                ]
              },
              {
                tag: '런타임 변경 가능',
                title: 'Dynamic Attribute',
                points: [
                  '런타임 시에 **조건에 따라 변경 가능**한 속성',
                  'Size의 `Starting at` · `Size`, 또는 `PBO`에서 `SCREEN` System Table로 동적 제어',
                  '사용자 권한·조건에 따라 입력/출력/활성화 실시간 전환'
                ]
              }
            ]
          },
          table(['Screen Attributes 5가지 영역 (`SE51`)', '주요 항목과 의미'], [
            ['`1. Admin`', 'Screen 번호, Screen Group, 상태 등 관리 정보'],
            ['`2. Type`', '`Normal`, `Subscreen`, `Modal dialog box`(팝업), `Selection Screen`'],
            ['`3. Size`', 'Static: `Maintained`, `Occupied` · Dynamic: `Starting at`, `Size`'],
            ['`4. Sequence`', '`Next Screen` — PAI 종료 후 어느 Screen으로 이동할지 지정 (`0` = 뒤로/종료)'],
            ['`5. Settings`', '화면 부가 동작 설정 (`Hold Data` 등)']
          ])
        ]
      },
      {
        tab: 'l3', badge: 'Lesson 3', page: 'p. 21', title: 'Layout Editor(F6) · Identical Name · SAP Memory · Push Button · OK_CODE',
        blocks: [
          text('`SE51`의 **Layout Editor**에서 Input Field를 배치할 때는 **`F6` (`Dictionary/Program Fields`)**을 눌러 `ABAP Dictionary`의 Table · View 또는 `TOP Include`에 선언해 Activate한 Program 변수를 가져옵니다.'),
          text('**`Identical Name` 규칙**: `Screen Painter Layout`에 배치한 `Screen Element`의 이름과 `TOP Include`에 선언한 ABAP 변수의 이름이 **완전히 같으면** `PBO` 종료 시 `ABAP → Screen`, `PAI` 시작 시 `Screen → ABAP`으로 값이 자동 전송됩니다. Table/Structure에서 가져온 Input Field는 `TOP Include`에 **`TABLES: sdyn_conn.`**(구조 측면에서 `DATA sdyn_conn TYPE sdyn_conn.`과 동일한 구조 변수이며 Screen-ABAP Interface Work Area로 동작)으로 선언해 연결합니다.'),
          text('**`SAP Memory` & `Parameter ID`**: 사용자가 Input Field에 입력한 값을 [[bc430-03|Data Element]]에 연결된 **`Parameter ID`**(예: 항공사 `CARRID` = **`CAR`**)를 통해 **범 프로그램적으로 기억·저장**하는 기능입니다. 필드의 `Attributes` → `Dict` 탭에서 `SET Parameter`와 `GET Parameter`를 체크하면 입력값을 `SAP Memory`에 저장(SET)하고 다른 화면·프로그램을 열 때 자동으로 불러옵니다(GET).'),
          image('assets/guides/se51-attributes-param-id.webp', '`SE51` Screen Element `Attributes` → `Dict` 탭: `From dict.`, `Search Help`, `Foreign Key Check`와 함께 **`Parameter ID = CAR`**, **`SET Parameter`**, **`GET Parameter`** 설정을 확인할 수 있습니다.', { badge: 'SE51 · Dict Attributes & Parameter ID' }),
          text('**Push Button & `OK_CODE` 연결 (`Identical Name`)**: `SE51`에서 `Push Button`을 만들 때는 버튼의 실체적 이름보다 **`Function Code`**가 핵심입니다. 대문자로 **`\'CHG\'`**를 지정하고 `Screen`과 `ABAP` 양쪽에 아래와 같이 `OK_CODE`를 연결합니다.'),
          table(['설정 위치', '작성 내용', '핵심 주의사항'], [
            ['1. `Screen` 쪽 (`SE51` Layout · Element List)', 'Push Button에 `Function Code = \'CHG\'` 지정 + `Element List` 맨 아래 `OK` 칸에 **`OK_CODE`** 이름 부여', '`Function Code`는 반드시 **대문자**로 지정'],
            ['2. `ABAP` 쪽 (`TOP Include`)', '`DATA ok_code TYPE sy-ucomm.` 선언', '**주의: `TYPE sy-ucomm`은 타입만 가져올 뿐 값을 자동 할당해 주는 게 아님!** 양쪽 이름이 같아 **`Identical Name`**으로 값이 전달됨']
          ])
        ]
      },
      {
        tab: 'l4', badge: 'Lesson 4', page: 'p. 39', title: 'SCREEN System Table 동적 제어 · 3글자 Group · OK_CODE',
        blocks: [
          text('**`SCREEN` System Table 동적 제어**: `PBO` (`O01 Include`)의 `MODULE modify_screen OUTPUT.`에서 **`LOOP AT SCREEN. ... MODIFY SCREEN. ENDLOOP.`**으로 화면 요소의 속성을 런타임에 동적으로 바꿀 수 있습니다. 여러 필드를 한꺼번에 제어할 때는 `GROUP1`~`GROUP4`에 **`ADM` · `SEL` · `TRA`** 같은 **3글자 Group 코드**를 지정하고, `INPUT` · `OUTPUT` · `ACTIVE`*(필기상 `Activate` → 실제 `SCREEN` System Table 필드명은 `ACTIVE`)* 등을 **`0`과 `1`**로 구분해 제어합니다.'),
          table(['`SCREEN` System Table 속성', '값 (`0` / `1` 등)', '동작 설명 (`PBO` · `MODULE modify_screen.`)'], [
            ['`NAME`', '필드명 문자열', '개별 Screen Element 이름으로 제어 (예: `\'SDYN_CONN-CARRID\'`)'],
            ['`GROUP1` ~ `GROUP4`', '**최대 3글자** (`CHAR 3`)', '여러 필드를 하나의 3글자 Group으로 묶어 한꺼번에 속성 변경 (`ADM`, `SEL`, `TRA` 등)'],
            ['`INPUT`', '`1` = 입력 가능 / `0` = 입력 불가', '읽기 전용 전환 시 `screen-input = \'0\'.`'],
            ['`OUTPUT`', '`1` = 출력 / `0` = 출력 안 함', '화면 표시 여부 제어'],
            ['`ACTIVE` *(필기: Activate)*', '`1` = 활성 / `0` = 비활성+숨김', '필기상 `Activate`에 해당하는 실제 필드명은 **`ACTIVE`** (`0`이면 `INPUT=0`, `OUTPUT=0`, `INVISIBLE=1` 동시 적용)'],
            ['`REQUIRED`', '`1` = 필수 입력 / `0` = 선택', '입력칸에 필수 체크 표시를 동적으로 켜고 끔'],
            ['`INVISIBLE`', '`1` = 숨김 / `0` = 보임', '값이나 필드를 화면에서 가릴 때 사용'],
            ['`INTENSIFIED`', '`1` = 강조 / `0` = 기본', '특정 필드를 강조 색상으로 표시'],
            ['`VALUE_HELP` / `DISPLAY_3D`', '`1` = 표시 / `0` = 미표시', 'Search Help(F4) 버튼 · 3D 테두리 표시 여부']
          ]),
          code('PBO · MODULE modify_screen으로 3글자 Group 동적 제어', `" [Screen 0100 Flow Logic]
PROCESS BEFORE OUTPUT.
  MODULE modify_screen.

" [O01 Include: MZSCREEN_F##O01]
MODULE modify_screen OUTPUT.
  LOOP AT SCREEN.
    CASE screen-group1.
      WHEN 'SEL'.
        screen-input = '1'.       " 조회 조건 필드는 입력 가능
      WHEN 'ADM'.
        screen-active = '0'.      " 관리 필드는 비활성화 + 숨김
      WHEN 'TRA'.
        screen-input = '0'.       " 업무 필드는 읽기 전용
    ENDCASE.
    MODIFY SCREEN.
  ENDLOOP.
ENDMODULE.`),
          text('**자주 쓰는 3글자 (`GROUP1` ~ `GROUP4` · Modification Group)**: `SE51`의 `Element List` 또는 필드 `Attributes`의 `Groups` 칸은 **최대 3글자(`CHAR 3`)**만 입력할 수 있습니다. SAP 예약어가 아니라 개발자가 의미를 바로 알아볼 수 있게 정하는 3자리 약어이며, 수업(`ADM`, `SEL`, `TRA`)과 실무에서 아래 패턴을 가장 자주 사용합니다.'),
          table(['자주 쓰는 3글자', '원어 약어', '주로 묶는 필드', 'PBO 제어 예시'], [
            ['`ADM`', '**Adm**inistration (관리)', '관리자 전용 · 생성자/생성일/상태 등 관리 필드', '권한 없으면 `screen-active = \'0\'` 또는 `input = \'0\'`'],
            ['`SEL`', '**Sel**ection (조회 조건)', '`CARRID` · `CONNID` 등 조건 입력 키 필드', '조회 전 `input = \'1\'`, 조회 후 잠금 `input = \'0\'`'],
            ['`TRA`', '**Tra**nsaction / **Tra**vel (업무 처리)', '실제 업무 처리·변경 대상 필드', '모드에 따라 `input = \'1\'` / `\'0\'` 전환'],
            ['`DSP` (`DIS`)', '**D**i**sp**lay (조회 전용)', '결과 출력 · 설명 등 읽기 전용 필드', '항상 `screen-input = \'0\'` 유지'],
            ['`MOD` (`CHG`)', '**Mod**ify / **Ch**an**g**e (수정 대상)', '수정 모드에서만 열어 줄 입력 필드', '조회 모드 `0` ↔ 수정 모드 `1`'],
            ['`KEY`', '**Key** (Primary Key)', '테이블 기본 키 필드 (`CARRID`, `CONNID`, `FLDATE`)', '신규 생성 시 `1`, 기존 데이터 수정 시 `0`'],
            ['`DET`', '**Det**ail (상세 정보)', '조건 충족 시에만 보여 줄 상세 필드', '기본 숨김 시 `screen-active = \'0\'`'],
            ['`REQ`', '**Req**uired (필수 입력)', '특정 상황에서만 필수로 바꿀 필드', '조건 충족 시 `screen-required = \'1\'`'],
            ['`HID`', '**Hid**den (숨김 대상)', '화면에서 조건부로 가려야 하는 필드', '`screen-invisible = \'1\'` 또는 `active = \'0\'`'],
            ['`BTN`', '**B**u**t**to**n** (버튼 제어)', '특정 상태에서만 보이게 할 버튼', '비허용 상태에서 `screen-active = \'0\'`']
          ]),
          text('**`PAI`에서 `OK_CODE` 처리 후 반드시 `CLEAR ok_code.`**: 사용자가 Push Button을 누르면 `PAI` (`MODULE user_command_0100 INPUT.`)에서 `CASE ok_code.`로 `Function Code`에 맞는 로직을 실행합니다. 처리가 끝나면 **`CLEAR ok_code.`**로 버튼 값을 비워 두어야 다음 Enter·입력 시 이전 버튼 동작이 다시 실행되지 않습니다.'),
          code('Push Button(CHG) · OK_CODE와 PBO/PAI 연동', `" [TOP Include: MZSCREEN_F##TOP]
PROGRAM sapmzscreen_f##.

TABLES: sdyn_conn.
DATA: ok_code TYPE sy-ucomm.    " sy-ucomm의 타입만 참조 (값 자동 할당 X)

" [Screen 0100 Flow Logic]
* PROCESS BEFORE OUTPUT.
*   MODULE modify_screen.
* PROCESS AFTER INPUT.
*   MODULE user_command_0100.

" [O01 Include: MZSCREEN_F##O01 — PBO]
MODULE modify_screen OUTPUT.
  LOOP AT SCREEN.
    IF screen-group1 = 'ADM'.
      screen-input = '0'.       " ADM 그룹 필드를 읽기 전용으로 제어
      MODIFY SCREEN.
    ENDIF.
  ENDLOOP.
ENDMODULE.

" [I01 Include: MZSCREEN_F##I01 — PAI]
MODULE user_command_0100 INPUT.
  CASE ok_code.                 " 버튼을 눌렀을 때 전달된 Function Code
    WHEN 'CHG'.
      " CHG 버튼 클릭 시 처리 로직 작성
    WHEN 'BACK'.
      LEAVE TO SCREEN 0.
  ENDCASE.
  CLEAR ok_code.                " 처리 후 OK_CODE 비우기
ENDMODULE.`)
        ]
      },
      {
        tab: 'l5', badge: 'Lesson 5', page: 'p. 45', title: 'Screen Sequence · Next Screen · SET SCREEN vs LEAVE TO SCREEN',
        blocks: [
          text('**`Next Screen` 동작 시점**: `Attributes`의 `Next Screen`은 **`PAI`가 모두 실행된 뒤** 작동합니다. 기본값으로는 생성한 자기 Screen 번호(`0100`)가 들어가며, **`0`을 넣으면 현재 Screen Sequence를 종료하고 이전 화면(뒤로)으로 이동**합니다.'),
          text('**동적 Screen 호출 (`SET SCREEN` vs `LEAVE TO SCREEN`)**: `PAI` 실행 중에 다음 이동할 Screen 번호(예: `0200`)를 코드로 직접 바꿀 때 두 문장의 실행 시점 차이를 반드시 구분해야 합니다.'),
          table(['구문', '실행 시점 · 동작 차이', '비고'], [
            ['`SET SCREEN 200.`', '다음 Screen 번호만 `200`으로 바꿔 두고, **현재 남은 PAI 모듈을 끝까지 다 실행한 뒤** `Screen 200`으로 이동', '남은 검증·저장 PAI 로직을 모두 거쳐야 할 때 사용'],
            ['`LEAVE TO SCREEN 200.`', '남은 PAI를 건너뛰고 **즉시 현재 Screen을 벗어나 `Screen 200`으로 바로 이동** (`SET SCREEN 200.` + `LEAVE SCREEN.`)', '*필기 보완: 원본 필기의 `REBOOT SCREEN 200`은 실제 ABAP 문법 **`LEAVE TO SCREEN 200.`**입니다. `0`을 주면 종료/복귀*']
          ])
        ]
      },
      {
        tab: 'l5', badge: 'Lesson 5', page: 'p. 45', title: 'Screen Sequence (Static · Dynamic) · CALL SCREEN 복귀 · SET CURSOR FIELD',
        blocks: [
          {
            type: 'compare',
            items: [
              {
                tag: '일방향 이동 · Static',
                title: 'Next Dynpro (Next Screen)',
                points: [
                  '`SE51` Screen `Attributes`의 **`Next Dynpro` (`Next Screen`)**에서 정적으로 지정',
                  '한 방향으로 이어지는 고정 화면 흐름(일방향 이동)에 사용',
                  '`LEAVE SCREEN.`을 실행하면 설정된 `Next Screen`으로 바로 이동'
                ]
              },
              {
                tag: '순환형 이동 · Dynamic',
                title: 'SET SCREEN · LEAVE TO SCREEN · CALL SCREEN',
                points: [
                  '조건에 따라 오가는 **순환형 이동(Dynamic)**은 코드에서 `SET SCREEN` 또는 `LEAVE TO SCREEN` 사용',
                  '**`CALL SCREEN`**으로 다른 Screen을 부르면 **새 Screen Sequence(스택)**가 열림',
                  '호출된 Screen에서 `LEAVE SCREEN.`/`LEAVE TO SCREEN 0.` 시 호출한 **원래 Screen(`100`)으로 복귀해 `CALL SCREEN` 다음 줄부터 이어서 실행**'
                ]
              }
            ]
          },
          text('**`LEAVE SCREEN.` vs `CALL SCREEN` 복귀 차이**: 원래 **`LEAVE SCREEN.`**은 해당 Screen의 `Attributes`에 설정된 `Next Screen`으로 바로 이동합니다. 반면 `100`번 Screen의 PAI에서 **`CALL SCREEN 200.`**처럼 `CALL SCREEN`을 사용하면, 이동한 `200`번 Screen이 종료(`LEAVE TO SCREEN 0.` 또는 `Next Screen = 0`에서 `LEAVE SCREEN.`)될 때 프로그램이 끝나는 것이 아니라 **다시 `100`번 Screen으로 돌아와 `CALL SCREEN` 바로 다음 줄부터 실행**됩니다.'),
          text('**커서 포지션 설정 방법 (`SET CURSOR FIELD`)**: Screen이 열릴 때 특정 Input Field에 커서를 자동으로 위치시키려면 `PBO` (`O01 Include`)에서 아래와 같이 **`SET CURSOR FIELD`**를 사용합니다. Element 이름은 반드시 대문자 문자열 리터럴로 지정합니다.'),
          code('CALL SCREEN 복귀 · SET CURSOR FIELD · Dialog Box 동적 호출', `" [O01 Include: MZSCREEN_F##O01 — PBO에서 초기 커서 위치 지정]
MODULE set_cursor_0100 OUTPUT.
  SET CURSOR FIELD 'SDYN_CONN-CARRID'.
ENDMODULE.

" [I01 Include: MZSCREEN_F##I01 — PAI에서 Modal Dialog Box(0110) 동적 호출]
MODULE user_command_0100 INPUT.
  CASE ok_code.
    WHEN 'DETAIL'.
      " 100번 Screen에서 110번 Modal Dialog Box 호출
      CALL SCREEN 110
        STARTING AT 10 5      " lc(left column = 10) ur(upper row = 5)
        ENDING   AT 70 18.    " rc(right column = 70) lr(lower row = 18)
      " 110번 Screen에서 LEAVE TO SCREEN 0. 시 여기(CALL SCREEN 다음 줄)로 복귀
    WHEN 'BACK'.
      LEAVE TO SCREEN 0.
  ENDCASE.
  CLEAR ok_code.
ENDMODULE.`)
        ]
      },
      {
        tab: 'l6', badge: 'Lesson 6', page: 'p. 50', title: 'Modal Dialog Box 동적 호출 · CALL SCREEN STARTING AT / ENDING AT',
        blocks: [
          text('**Modal Dialog Box (팝업 Screen)**는 `SE51`에서 `Screen Type = Modal dialog box`(관례상 `10` 단위 번호, 예: `0110`)로 생성한 뒤, 일반 Screen에서 반드시 **`CALL SCREEN`**으로 띄워야 합니다.'),
          table(['`CALL SCREEN` 옵션', '좌표 의미', '설명'], [
            ['`STARTING AT <lc> <ur>`', '`lc` (`left column`) · `ur` (`upper row`)', '팝업 창이 시작되는 **좌상단 시작점**(열 · 행) 지정'],
            ['`ENDING AT <rc> <lr>`', '`rc` (`right column`) · `lr` (`lower row`)', '팝업 창이 끝나는 **우하단 끝점**(열 · 행) 지정 *(생략 시 Screen `Size` 속성 기준)*']
          ]),
          {
            type: 'callout', style: 'tip', title: 'Dialog Box 닫기와 복귀',
            body: 'Modal Dialog Box(`0110`)를 닫고 호출한 `0100`번 Screen으로 돌아가려면 `0110`번의 `PAI`에서 **`LEAVE TO SCREEN 0.`**(또는 `SET SCREEN 0.` + `LEAVE SCREEN.`)을 실행하세요. `CALL SCREEN 110` 바로 다음 줄부터 원래 Screen의 PAI가 이어집니다.'
          }
        ]
      },
      exSec('ex', 'Exercise 1', 'p. 11', 'Exercise 1: Create a Dialog Program',
        text('`SE80`의 `Package ZBC410_F##`에서 `SAPM Z/Y` 규칙으로 `Module Pool Program (SAPMZSCREEN_F##)`을 `Create with TOP Include` 체크해 생성하고 `TOP` · `O01` · `I01` (`* F01`) Include를 준비한 뒤 `SE93`에서 `Start object` 1번(Screen/Dialog Transaction)으로 T-Code(관례상 `SAPM` 제외)를 생성합니다.'),
        { type: 'callout', style: 'tip', title: '체크포인트', body: '`Main Program + TOP + O01 + I01 + Screen 0100`은 서로 참조하므로 `Inactive Objects` 팝업에서 한꺼번에 동시 Activate 하세요.' }),
      exSec('ex', 'Exercise 2', 'p. 29', 'Exercise 2: Create a Screen',
        text('`MZSCREEN_F##TOP`에 `TABLES: sdyn_conn.`, `DATA: ok_code TYPE sy-ucomm.`를 선언·선행 Activate한 뒤 `SE51`에서 `Screen 0100 (Normal · Next Screen = 0100)`을 생성합니다. `Layout Editor`에서 `F6`으로 `SDYN_CONN` 필드와 `Push Button (Function Code = \'CHG\')`을 배치하고, `Element List` 맨 아래 `OK` 칸에 `OK_CODE`, 대상 필드 `Group1`에 `ADM`을 지정해 `PBO (modify_screen)`와 `PAI (user_command_0100)` 연동을 확인합니다.')),
      exSec('ex', 'Exercise 3', 'p. 53', 'Exercise 3: Call a Dialog Box',
        text('`SE51`에서 `Screen Type = Modal dialog box`인 팝업 Screen(예: `0110`)을 만들고 `Element List`의 `OK` 칸에 `OK_CODE`를 등록한 뒤, `0100`번 `PAI`에서 **`CALL SCREEN 110 STARTING AT <lc> <ur> ENDING AT <rc> <lr>.`**으로 호출하고 `0110`번 종료 시 `LEAVE TO SCREEN 0.`으로 `0100`번 `CALL SCREEN` 다음 줄로 복귀하는지 확인합니다.'))
    ],
    '12/08 · 12/09',
    [
      ['`SAPMZSCREEN_F##`', '수업 기본 메인 Screen Program (`MZSCREEN_F##TOP` · `O01` · `I01` · `* F01`) — `SE51` · `SDYN_CONN` · `OK_CODE` · `LOOP AT SCREEN` · `CALL SCREEN` · `SET CURSOR FIELD`'],
      ['`SAPMZBC410_SOLUTION_F##`', 'BC410 교재 Exercise 실습용 (`MZBC410_SOLUTION_F##TOP` · `O01` · `I01`) — `CHECK_SFLIGHT`(`SFLIGHT` 단건 조회 · `MESSAGE i007(bc410)`) · `USER_COMMAND_0100`/`0150` · `CALL SCREEN 150 STARTING AT`'],
      ['`SAPMZNAVI_SCREEN_F##`', '강사님 Screen 내비게이팅 시연용 (`Next Screen` · `SET SCREEN` · `LEAVE TO SCREEN` · `CALL SCREEN` 복귀 흐름)'],
      ['`SAPMZQUIZM1_F##`', 'Screen Program 퀴즈 실습 (`MZQUIZM1_F##TOP` · `O01` · `I01`) — `Screen 0100` · `GET_DATA`(`YT1001_F00` 사번 단건 조회 · 성별 `gv_male`/`gv_female` Radio Button 매핑) · `USER_COMMAND_0100`']
    ],
    'ZBC410_F##'
  );

  putBc410(2, 'Program Interface', 'The Program Interface', 65,
    'Menu Painter(SE41)를 이용한 User Interface 3요소(Menu Bar · Application Toolbar · Function Keys), Function Type 6가지, GUI Title(SET TITLEBAR) · GUI Status(SET PF-STATUS) 생성 절차, 체크리스트와 Exercise 4를 정리합니다.',
    ['The Program Interface', 'GUI Title', 'GUI Status', 'SET TITLEBAR', 'SET PF-STATUS', 'Function Type', 'Menu Bar', 'Application Toolbar', 'Function Keys'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 67', label: 'User Interface 이해', desc: 'Lesson: Explaining User Interfaces (p. 67) — Menu Bar · Application Toolbar · Function Keys 3요소, Standard Function Keys와 Function Type 6가지를 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 73', label: 'GUI Title · GUI Status', desc: 'Lesson: Setting a GUI Title and a GUI Status (p. 73) — SET TITLEBAR · SET PF-STATUS, Flow Logic → O01 → I01 작업 순서와 OK_CODE 필수 체크리스트를 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 4', page: 'p. 83', label: 'Exercise 4', desc: 'Exercise 4: Create a GUI Status (p. 83) — SE41/SE80에서 GUI Status와 GUI Title을 생성·Activate하고 PAI Function Code와 연동하는 체크포인트를 정리합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 67', title: 'GUI Title과 GUI Status — Program Interface 구성',
        blocks: [
          text('**Function (`GUI Status`) 만드는 법**: [[sap-tcode-reference|SE41]] (`Menu Painter`)에서 하나의 `GUI Status`를 구성한다는 것은 아래 **3가지 영역**을 만드는 것입니다.'),
          table(['`GUI Status` 3대 영역 (`SE41`)', '역할', '특징'], [
            ['`Menu Bar`', '화면 최상단 드롭다운 메뉴', '기능을 메뉴 계층으로 묶어 제공'],
            ['`Application Toolbar`', '업무 전용 버튼 툴바', '현재 Program에서 자주 쓰는 Custom Pushbutton 배치'],
            ['`Function Keys`', '표준 툴바 아이콘 · 단축키 (`F1`~`F12` 등)', '`Standard Toolbar` (`Enter`, `Save`, `Back`, `Exit`, `Cancel` 등)에 `Function Code` 연결']
          ]),
          image('assets/guides/se41-standard-function-keys.webp', 'SAP `Standard Toolbar` (`Function Keys`) 기본 아이콘·단축키·의미 기준표: `Enter`, `Save(Ctrl-S/F11)`, `Back(F3)`, `Exit(Shift-F3)`, `Cancel(F12)`, `Printing(Ctrl-P)`, `Find(Ctrl-F)`, `Find next(Ctrl-G)`, 페이지 이동(`Page up/down`), `Help(F1)`.', { badge: 'SE41 · Standard Function Keys' }),
          text('**`Function Type` 6가지**: `Menu Painter (SE41)`에서 각 Function에 지정하는 동작 유형입니다. 수업과 실무에서는 **`Normal` (`_` / Space)**과 **`Exit` (`E`)** 두 가지를 주로 사용합니다.'),
          table(['`Function Type`', '코드', '사용 빈도 · 동작 설명'], [
            ['`Normal`', '`_` *(공백 / Space)*', '**주로 사용** — 일반 Function. 화면 입력값 자동 검증을 통과한 뒤 일반 `PAI` 흐름 실행'],
            ['`Exit`', '`E`', '**주로 사용** — `BACK` · `EXIT` · `CANCEL`처럼 필수 입력 검증을 건너뛰고 `PAI`의 `MODULE ... AT EXIT-COMMAND.`로 즉시 탈출'],
            ['`System`', '`S`', 'SAP System 공통 기능'],
            ['`Transaction`', '`T`', '다른 `Transaction Code` 호출'],
            ['`Tabstrip ctrl`', '`P`', 'Local GUI Function (`Tabstrip Control` 페이지 전환 등)'],
            ['`Help request`', '`H`', '도움말 요청 (`Help Request`)']
          ])
        ]
      },
      {
        tab: 'l2', badge: 'Lesson 2', page: 'p. 73', title: 'GUI Title (SET TITLEBAR) · GUI Status (SET PF-STATUS) 생성 절차와 체크리스트',
        blocks: [
          text('**제목 (`GUI Title`) 만드는 법**: Program 안에 `Title` (`GUI Title`) 오브젝트를 생성해 `PBO`에서 **`SET TITLEBAR`**로 지정합니다. *(필기 `SET Title \'코드\' (WITH &1 &2 &3 &4).` → 실제 ABAP 문법은 **`SET TITLEBAR`**이며, 제목 텍스트 안에 `&1`~`&4` 플레이스홀더를 넣고 `WITH`로 변수를 전달해 동적 제목을 표시합니다.)* 생성·수정 후 반드시 **`All Titles`에서 Activate**하세요.'),
          {
            type: 'practice',
            title: 'GUI Status · GUI Title 생성 및 PBO/PAI 연동 순서 (Flow Logic → O01 → I01)',
            steps: [
              { step: '1', action: 'Screen Flow Logic에서 Status MODULE 준비', detail: '대상 Screen의 Flow Logic(PBO)에서 MODULE status_0100. 주석을 풀거나 새로운 PBO MODULE을 작성합니다.' },
              { step: '2', action: '더블클릭으로 O01 Include에 MODULE 생성', detail: 'status_0100을 더블클릭해 O01 Include(MZSCREEN_F##O01) 안에 MODULE status_0100 OUTPUT.을 생성합니다.' },
              { step: '3', action: 'SET PF-STATUS · SET TITLEBAR 주석 해제', detail: '자동 생성된 MODULE 내부의 SET PF-STATUS \'xxx\'. 와 SET TITLEBAR \'xxx\'. 주석을 풀고 사용할 코드를 입력합니다.' },
              { step: '4', action: '더블클릭으로 GUI Status · GUI Title 생성 및 Activate', detail: 'Status 코드와 Title 코드를 각각 더블클릭해 SE41(Menu Painter)에서 생성합니다. Title은 All Titles에서 Activate까지 완료합니다.' },
              { step: '5', action: 'Flow Logic으로 돌아가 PAI MODULE 연결', detail: '다시 Screen Flow Logic(PAI)으로 돌아와 이미 있는 user_command_0100에 추가하거나 새 PAI MODULE을 만들어 I01 Include(MZSCREEN_F##I01)에 생성합니다.' },
              { step: '6', action: 'I01 Include에 Function Code 분기 로직 작성', detail: 'CASE ok_code.로 Menu/Toolbar/Function Key의 Function Code별 로직(예: BACK/EXIT → LEAVE TO SCREEN 0.)을 작성하고 CLEAR ok_code.로 비웁니다.' }
            ]
          },
          code('GUI Title(SET TITLEBAR) · GUI Status(SET PF-STATUS)와 PAI 연동', `" [Screen 0100 Flow Logic]
* PROCESS BEFORE OUTPUT.
*   MODULE status_0100.
* PROCESS AFTER INPUT.
*   MODULE exit_command_0100 AT EXIT-COMMAND.
*   MODULE user_command_0100.

" [O01 Include: MZSCREEN_F##O01 — PBO]
MODULE status_0100 OUTPUT.
  SET PF-STATUS 'STATUS_0100'.
  SET TITLEBAR  'TITLE_0100' WITH sdyn_conn-carrid sdyn_conn-connid.
ENDMODULE.

" [I01 Include: MZSCREEN_F##I01 — PAI]
MODULE exit_command_0100 INPUT.
  CASE ok_code.
    WHEN 'EXIT' OR 'CANC'.       " Function Type = 'E' (Exit)
      CLEAR ok_code.
      LEAVE PROGRAM.
  ENDCASE.
ENDMODULE.

MODULE user_command_0100 INPUT.
  CASE ok_code.
    WHEN 'BACK'.                 " Function Code 대소문자 일치 확인!
      CLEAR ok_code.
      LEAVE TO SCREEN 0.
    WHEN 'SAVE'.
      " 저장 로직 처리
  ENDCASE.
  CLEAR ok_code.
ENDMODULE.`),
          {
            type: 'callout', style: 'point', title: 'Screen Interface 필수 체크리스트 3가지',
            body: '1) **`Function Code` 대소문자 체크** — `SE41`/`SE51`에 입력한 `Function Code`와 `I01`의 `CASE ok_code.` 문자열 대소문자가 일치하는지 확인하세요.\n2) **Screen별로 `OK_CODE` 넣었는지 체크** — 새 Screen(`0100`, `0110`, `0200` 등)을 추가할 때마다 각 Screen `Element List` 맨 아래 `OK` 칸에 `OK_CODE`를 반드시 기입하세요.\n3) **`TOP Include`에 `OK_CODE` 선언했는지 체크** — `MZSCREEN_F##TOP`에 `DATA ok_code TYPE sy-ucomm.`이 선언·Activate되어 있어야 `Identical Name`으로 값이 전달됩니다.'
          }
        ]
      },
      exSec('ex', 'Exercise 4', 'p. 83', 'Exercise 4: Create a GUI Status',
        text('`Screen 0100`의 `Flow Logic`에서 `MODULE status_0100.` 주석을 풀어 `O01 Include`에 생성한 뒤 `SET PF-STATUS`와 `SET TITLEBAR`를 더블클릭해 `SE41`에서 `Menu Bar` · `Application Toolbar` · `Function Keys`(`Back F3`, `Exit Shift+F3`, `Cancel F12` 등)를 구성합니다. `All Titles`와 `GUI Status`를 Activate한 뒤 `I01 Include`에서 `CASE ok_code.`와 3가지 체크리스트(대소문자 · Screen별 `OK_CODE` · `TOP` 선언)를 점검합니다.'))
    ],
    '12/09',
    [
      ['`SAPMZSCREEN_F##`', '수업 기본 메인 Screen Program — `SE41` GUI Status (`SET PF-STATUS`) · GUI Title (`SET TITLEBAR`) · `Function Type` (`Normal` / `Exit`)'],
      ['`SAPMZBC410_SOLUTION_F##`', 'BC410 교재 Exercise 실습용 — `GUI Status` · `GUI Title` · `USER_COMMAND_0100`/`0150`'],
      ['`SAPMZQUIZM1_F##`', 'Screen Program 퀴즈 실습 — `GUI Status` · `GUI Title` · `USER_COMMAND_0100` (`LEAVE TO SCREEN 0.`)']
    ],
    'ZBC410_F##'
  );

  putBc410(3, 'Simple Screen Elements', 'Simple Screen Elements', 97,
    'Status Icon 동적 출력(ICON_CREATE), Checkbox · Radio Button Group(Identical Name · Function Code · CASE/IF 분기)과 Exercise 5를 정리합니다.',
    ['Simple Screen Elements', 'Status Icon', 'ICON_CREATE', 'Checkboxes', 'Radio Button Groups'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 99', label: 'Output Screen Elements · Status Icon', desc: 'Lesson: Creating Screen Elements for Output (p. 99) — PBO에서 Function Module ICON_CREATE로 Status Icon을 동적 출력하는 방법을 정리합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 111', label: 'Checkbox · Radio Button Group', desc: 'Lesson: Defining Checkboxes and Radio Button Groups (p. 111) — TOP Identical Name 선언, 선택 시 \'X\' 할당, Radio Button Group 단일 Function Code와 CASE/IF 분기 패턴을 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 5', page: 'p. 117', label: 'Exercise 5', desc: 'Exercise 5: Create a Radio Button Group (p. 117) — SE51 Radio Button Group 정의, 단일 Function Code 부여, TOP 초기값과 PAI CASE 분기 실습 체크포인트를 정리합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 99', title: 'Status Icon 동적 출력 · ICON_CREATE',
        blocks: [
          text('Screen에 상태 신호등·완료 아이콘 같은 **Status Icon**을 동적으로 출력하려면, `SE51` Layout Editor에서 `Status Icon` Output Field(예: `ICON_STATUS1`)를 배치하고 `TOP Include`에 **`Identical Name`**으로 변수(`DATA icon_status1 TYPE icons-text.`)를 선언한 뒤 `PBO`에서 표준 Function Module **`ICON_CREATE`**([[sap-tcode-reference|SE37]])를 호출해 결과 문자열을 할당합니다.'),
          table(['`ICON_CREATE` Parameter', '역할', '예시 / 주의사항'], [
            ['`EXPORTING name`', '표시할 아이콘 이름 (어떤 아이콘으로?)', '`\'ICON_GREEN_LIGHT\'`, `\'ICON_RED_LIGHT\'`, `\'ICON_YELLOW_LIGHT\'` 등'],
            ['`EXPORTING text`', '아이콘 옆에 함께 표시할 짧은 텍스트', '`\'Complete\'` 등 (출력 필드 길이가 부족하면 `OUTPUTFIELD_TOO_SHORT`)'],
            ['`EXPORTING info`', '마우스 오버 시 표시할 Quick Info 툴팁', '선택 입력 (`* info = \' \'`)'],
            ['`EXPORTING add_stdinf`', 'SAP 표준 Quick Info 자동 추가 여부', '`\'X\'` 지정 시 기본 설명 표시'],
            ['`IMPORTING result`', '아이콘이 출력될 Screen 필드 (어느 아이콘?)', '`icon_status1` — Screen Layout의 Status Icon 필드와 `Identical Name` 일치 필수']
          ]),
          code('PBO · ICON_CREATE로 Status Icon 동적 출력', `" [TOP Include: MZSCREEN_F##TOP]
DATA: icon_status1 TYPE icons-text.

" [O01 Include: MZSCREEN_F##O01 — PBO]
MODULE set_status_icon OUTPUT.
  CALL FUNCTION 'ICON_CREATE'
    EXPORTING
      name                  = 'ICON_GREEN_LIGHT'  " 어떤 아이콘으로?
      text                  = 'Complete'
*     info                  = ' '
*     add_stdinf            = 'X'
    IMPORTING
      result                = icon_status1        " 어느 Status Icon 필드에?
    EXCEPTIONS
      icon_not_found        = 1
      outputfield_too_short = 2
      others                = 3.
  IF sy-subrc <> 0.
    " 아이콘 생성 실패 시 예외 처리
  ENDIF.
ENDMODULE.`)
        ]
      },
      {
        tab: 'l3', badge: 'Lesson 3', page: 'p. 111', title: 'Checkbox와 Radio Button Group · Identical Name · Function Code',
        blocks: [
          text('**`Checkbox`**와 **`Radio Button (Group)`**은 둘 다 `TOP Include`에 Screen Element 이름과 완전히 같은 **`Identical Name`**으로 변수(`TYPE c LENGTH 1`)를 선언해 주어야 하며, 사용자가 화면에서 선택하면 해당 변수에 **`\'X\'`** 값이 할당되는 형식입니다.'),
          {
            type: 'compare',
            items: [
              {
                tag: '단일 선택 · 그룹 묶음',
                title: 'Radio Button Group',
                points: [
                  '같은 그룹 안에서 **항상 1개만** 선택(`\'X\'`) 가능',
                  '**`Function Code`는 그룹 전체에 딱 한 개로만 부여**해야 함 (버튼마다 따로 부여 X)',
                  '배타적 선택이므로 **`CASE \'X\'.`** 구문으로 선택된 버튼 변수별 로직 구현'
                ]
              },
              {
                tag: '다중 선택 · 개별 독립',
                title: 'Checkbox',
                points: [
                  '여러 개를 동시에 켜거나(`\'X\'`) 끌 수 있음(공백)',
                  '각 Checkbox마다 `TOP Include`에 `Identical Name` 변수 선언',
                  '여러 조합이 가능하므로 **`IF` 문**으로 각각의 경우의 수별로 독립 로직 구현'
                ]
              }
            ]
          },
          {
            type: 'callout', style: 'warning', title: 'Radio Button Group 실수 주의 — WHEN 변수명 & Short Dump',
            body: '1) **`CASE \'X\'.`의 `WHEN` 절에는 문자열 리터럴이 아니라 `TOP Include`에 선언한 Radio Button 변수명**을 적어야 합니다(예: `WHEN gv_display.`). 리터럴 `\'DISPLAY\'`를 적으면 `\'X\' = \'DISPLAY\'` 비교가 항상 거짓이 됩니다.\n2) 같은 Radio Button Group 변수에 동시에 2개 이상 `\'X\'`가 들어가면 런타임에 [[abap-error-guide|DYNP_TOO_MANY_RADIOBUTTONS_ON]] Short Dump가 발생하므로, 코드에서 값을 바꿀 때는 기존 버튼 변수를 먼저 `CLEAR` 하세요.'
          },
          code('Radio Button Group(CASE)과 Checkbox(IF) 분기 처리', `" [TOP Include: MZSCREEN_F##TOP]
" Screen Element 이름과 Identical Name으로 선언 (선택 시 'X' 할당)
DATA: gv_display TYPE c LENGTH 1 VALUE 'X', " Radio Button 1 (초기 선택 1개만 'X')
      gv_change  TYPE c LENGTH 1,           " Radio Button 2
      gv_chk_air TYPE c LENGTH 1,           " Checkbox 1
      gv_chk_con TYPE c LENGTH 1.           " Checkbox 2

" [I01 Include: MZSCREEN_F##I01 — PAI]
MODULE user_command_0100 INPUT.
  " 1) Radio Button Group: 그룹 Function Code는 1개만 부여하고 CASE 'X'로 분기
  CASE 'X'.
    WHEN gv_display.
      " Display 모드 로직 처리
    WHEN gv_change.
      " Change 모드 로직 처리
  ENDCASE.

  " 2) Checkbox: 다중 선택이 가능하므로 각각의 경우의 수별로 IF 문 구현
  IF gv_chk_air = 'X'.
    " 항공사 옵션 선택 시 로직
  ENDIF.
  IF gv_chk_con = 'X'.
    " 노선 옵션 선택 시 로직
  ENDIF.
ENDMODULE.`)
        ]
      },
      exSec('ex', 'Exercise 5', 'p. 117', 'Exercise 5: Create a Radio Button Group',
        text('`SE51` Layout Editor에서 여러 개의 Radio Button을 배치해 하나의 **Radio Button Group**으로 묶고, 그룹 전체에 단일 `Function Code`를 부여한 뒤 `PAI`에서 선택된 버튼에 따라 화면 동작(예: Display/Change)을 분기합니다.'),
        {
          type: 'practice',
          title: 'Exercise 5 Radio Button Group 구성 체크포인트',
          steps: [
            { step: '1', action: 'TOP Include에 Identical Name 변수 선언 및 선행 Activate', detail: 'Radio Button별 변수를 TYPE c LENGTH 1로 선언하고, 초기값 VALUE \'X\'는 그룹 중 반드시 1개만 부여한 뒤 TOP을 먼저 Activate합니다.' },
            { step: '2', action: 'SE51에서 Radio Button 전체 선택 → Radio Button Group → Define', detail: 'Layout Editor에서 같은 그룹으로 묶을 Radio Button들을 드래그해 선택한 뒤 우클릭 메뉴에서 Radio Button Group → Define을 실행합니다.' },
            { step: '3', action: '그룹 대표 Function Code 1개만 부여', detail: 'Radio Button Group의 Function Code는 1개만 지정합니다. 버튼 클릭 시 PAI가 트리거되어 CASE \'X\'.로 현재 선택된 변수를 판별합니다.' },
            { step: '4', action: 'DYNP_TOO_MANY_RADIOBUTTONS_ON 방지 점검', detail: '코드에서 Radio Button 값을 전환할 때는 먼저 그룹 변수 전체를 CLEAR한 뒤 1개만 \'X\'로 세팅하세요.' }
          ]
        })
    ],
    '12/10',
    [
      ['`SAPMZSCREEN_F##`', '수업 기본 메인 Screen Program — `Status Icon` (`ICON_CREATE`) · `Checkbox` · `Radio Button Group` (`CASE \'X\'` / `IF`)'],
      ['`SAPMZBC410_SOLUTION_F##`', 'BC410 교재 Exercise 실습용 — Exercise 5 `Radio Button Group`'],
      ['`SAPMZQUIZM1_F##`', 'Screen Program 퀴즈 실습 — 성별 `gv_male`/`gv_female` Radio Button 매핑']
    ],
    'ZBC410_F##'
  );

  putBc410(4, 'Screen Error Handling', 'Screen Error Handling', 133,
    'Dialog Message Type 6종, Automatic Input Check 4종, FIELD · CHAIN(PAI 데이터 전달 시점 · ON INPUT/REQUEST/CHAIN-INPUT/CHAIN-REQUEST), AT EXIT-COMMAND, POPUP_TO_CONFIRM, Default Value(SAP Memory · Parameter ID), POV의 F4 Help와 Exercise 6(E01 · LOAD-OF-PROGRAM · EXCLUDING)을 정리합니다.',
    ['Screen Error Handling', 'Dialog Messages', 'Field Input Checks', 'Automatic Input Check', 'ON INPUT', 'ON REQUEST', 'ON CHAIN-INPUT', 'ON CHAIN-REQUEST', 'AT EXIT-COMMAND', 'POPUP_TO_CONFIRM', 'LOAD-OF-PROGRAM', 'SET PF-STATUS EXCLUDING',
      'POV', 'PROCESS ON VALUE-REQUEST', 'Dynpro F4 Help', 'F4_AIRPFROM', 'SDYN_CONN-AIRPFROM', 'SAIRPORT', '공항 F4 Help'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 135', label: 'Dialog Message · FIELD / CHAIN', desc: 'Lesson: Handling Errors Using Dialog Messages and Field Input Checks (p. 135) — Dialog Message Type, Automatic Input Check 4종, FIELD/CHAIN 검증, PAI 데이터 전달 시점과 ON 조건 4종을 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 146', label: 'AT EXIT-COMMAND · Default Value · POV', desc: 'Handling Errors Using Navigation and Input Help (p. 146) · AT EXIT-COMMAND, POPUP_TO_CONFIRM, Default Value와 F4 Help를 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 6', page: 'p. 151', label: 'Exercise 6', desc: 'Exercise 6: Check Input Values (p. 151) — E01 Include · LOAD-OF-PROGRAM, check_sflight/check_planetype/exit, SET PF-STATUS EXCLUDING · SET TITLEBAR WITH 실습 핵심을 정리합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 135', title: 'Screen Error Handling 전체 흐름 · Dialog Message Type · Automatic Input Check',
        blocks: [
          text('Screen Program에서 사용자가 잘못된 값을 입력했을 때 오류를 막고 재입력을 유도하는 전체 흐름은 아래 4단계 뼈대로 이해하면 명확합니다.'),
          {
            type: 'flow',
            caption: 'BC410 Unit 4 · Screen Error Handling 전체 처리 순서',
            steps: [
              { badge: '1', title: 'AT EXIT-COMMAND', desc: '검증 무시 탈출 (`Function Type = E`)' },
              { badge: '2', title: 'Automatic Input Check', desc: '코드 없이 시스템 자동 검증 4종' },
              { badge: '3', title: 'FIELD / CHAIN', desc: '업무 규칙·조합 커스텀 검증' },
              { badge: '4', title: 'Error(E) 잠금', desc: '**해당 필드만 입력 가능**, 나머지 Output 잠금' }
            ]
          },
          text('**`Dialog Message Type` 6가지**: `PAI` 검증에서 오류를 띄울 때 사용하는 [[unit-03|메시지 유형]]의 Screen 동작 기준입니다.'),
          table(['Type', '명칭', 'Screen Program 동작'], [
            ['`A`', 'Termination', 'Program 종료 후 호출 위치로 복귀'],
            ['`X`', 'Exit', 'Program 강제 종료 + [[abap-error-guide|Short Dump]] 발생'],
            ['`E`', 'Error', 'PAI 중단 → 오류 난 화면으로 복귀 (**값 수정 필수**)'],
            ['`W`', 'Warning', '경고 표시 → 수정 가능, 수정 안 하고 Enter 쳐도 계속 진행 가능'],
            ['`I`', 'Information', '팝업 표시 → 확인 후 계속 진행'],
            ['`S`', 'Success', '중단 없이 하단 상태 표시줄에 출력']
          ]),
          {
            type: 'callout', style: 'point', title: 'PAI에서 Error(E) vs Warning(W) 핵심 차이',
            body: '둘 다 오류 화면에 멈추지만, **`E`(Error)**는 값을 올바르게 고치지 않으면 절대 다음 단계로 넘어갈 수 없고, **`W`(Warning)**는 경고 확인 후 값을 수정하지 않고 그대로 Enter를 쳐도 다음으로 통과할 수 있습니다.'
          },
          text('**`Automatic Input Check` 4가지**: 별도 ABAP 코드 없이 `Screen Attribute`와 [[bc430-01|ABAP Dictionary]] 정의를 기준으로 **일반 PAI 모듈 실행 전에** 시스템이 자동으로 검증합니다.'),
          table(['Automatic Input Check 유형', '기준 위치', '자동 검증 내용'], [
            ['`Mandatory Field Check`', 'Layout `Required` 속성', '필수 입력값 존재 여부 확인'],
            ['`Field Format Check`', '`Data Type`', '숫자·날짜 등 자료형 형식 검증'],
            ['`Fixed Value Check`', '[[bc430-05|Domain - Fixed Values]]', 'Domain에 허용된 고정값/구간인지 검증'],
            ['`Foreign Key Check`', '[[bc430-05|Check Table]]', '참조 테이블 존재 여부 검증 *(화면 Attribute의 Foreign Key Check 설정 필요)*']
          ])
        ]
      },
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 135', title: 'FIELD · CHAIN 입력 검증 · PAI 데이터 전달 시점 · ON 조건 4종',
        blocks: [
          text('`Automatic Input Check`로 잡을 수 없는 업무 규칙이나 여러 필드의 조합(예: 시작일/종료일, `CARRID` + `CONNID` + `FLDATE` 조합 조회)을 검증할 때는 Screen `Flow Logic`의 **`FIELD`**와 **`CHAIN ... ENDCHAIN`**을 사용합니다.'),
          {
            type: 'compare',
            items: [
              {
                tag: '단일 필드 검증',
                title: 'FIELD <필드> MODULE <모듈>.',
                points: [
                  '필드 1개의 업무 규칙을 검증할 때 사용',
                  '검증 모듈에서 `Error(E)` 발생 시 **해당 필드 1개만** 입력 가능 상태 유지',
                  '나머지 화면 필드는 전부 Output(회색)으로 잠김'
                ]
              },
              {
                tag: '여러 필드 묶음 검증',
                title: 'CHAIN. FIELD: ... MODULE ... ENDCHAIN.',
                points: [
                  '시작일/종료일, `CARRID`+`CONNID`+`FLDATE` 같은 복합 키 검증에 사용',
                  '검증 모듈에서 `Error(E)` 발생 시 **CHAIN으로 묶인 필드 전부** 입력 가능 유지',
                  'CHAIN 바깥의 나머지 필드는 Output(회색)으로 잠김'
                ]
              }
            ]
          },
          text('**PAI 데이터 전달 시점 (중요!)**: 원래 PAI가 시작될 때 화면 입력값이 ABAP 변수로 한꺼번에 넘어오지만, **`FIELD` 문에 적은 필드는 그 `FIELD` 줄이 실행되는 시점에 ABAP으로 넘어옵니다.** 예를 들어 Screen 필드가 `A, B, C, D, E, F`이고 `Flow Logic`이 `MODULE first. → FIELD a MODULE check_a. → FIELD b MODULE check_b. → MODULE last.` 순서라면 아래 순서로 데이터가 전달됩니다.'),
          table(['실행 단계', 'PAI 동작과 데이터 전달 상태'], [
            ['1단계', '`FIELD`에 없는 `C, D, E, F`가 먼저 ABAP으로 전달됨'],
            ['2단계', '`MODULE first` 실행 *(이 시점에 `A`, `B`의 새 입력값은 아직 ABAP으로 안 넘어온 상태!)*'],
            ['3단계', '`A` 전달 → `MODULE check_a` 실행'],
            ['4단계', '`B` 전달 → `MODULE check_b` 실행'],
            ['5단계', '`MODULE last` 실행 *(모든 필드 전달 완료 상태)*']
          ]),
          text('**불필요한 Input Check 방지 조건 4종**: 검증 모듈이 매 Enter마다 불필요하게 반복 실행되지 않도록 `ON` 조건을 붙입니다.'),
          table(['실행 조건', '단일 필드 (`FIELD`)', '여러 필드 (`CHAIN`)', '동작 기준 주의사항'], [
            ['항상 실행', '조건 생략', '조건 생략', '매 PAI마다 무조건 모듈 실행'],
            ['Initial Value가 아닐 때 (`IS NOT INITIAL`)', '`ON INPUT`', '`ON CHAIN-INPUT`', '기존 값 비교 X, 현재 값이 Initial이 아니면 실행 (`CHAIN`은 중 **하나라도** Initial이 아닐 때)'],
            ['사용자가 값을 입력·수정했을 때', '`ON REQUEST`', '`ON CHAIN-REQUEST`', '사용자 입력 이벤트 기준 — 기존과 같은 값을 다시 치거나 지워도 실행될 수 있음 (`CHAIN`은 중 **하나라도** 입력·수정될 때)']
          ]),
          code('PAI · FIELD와 CHAIN 입력 검증 (ON REQUEST · ON CHAIN-REQUEST)', `" [Screen 0100 Flow Logic — PAI]
* PROCESS AFTER INPUT.
*   " 1) 단일 필드 검증 (출발 공항)
*   FIELD sdyn_conn-airpfrom
*     MODULE check_airpfrom ON REQUEST.
*
*   " 2) 여러 필드 조합 검증 (CARRID + CONNID + FLDATE)
*   CHAIN.
*     FIELD: sdyn_conn-carrid,
*            sdyn_conn-connid,
*            sdyn_conn-fldate.
*     MODULE check_sflight ON CHAIN-REQUEST.
*   ENDCHAIN.

" [I01 Include: MZSCREEN_F##I01]
MODULE check_airpfrom INPUT.
  PERFORM check_airport USING    sdyn_conn-airpfrom
                        CHANGING gv_subrc.
  IF gv_subrc <> 0.
    " Error(E) 발생 시 sdyn_conn-airpfrom 1개만 입력 가능, 나머지 Output 잠금
    MESSAGE e020(zmessage_f##) WITH '출발'.
  ENDIF.
ENDMODULE.

MODULE check_sflight INPUT.
  SELECT SINGLE *
    INTO wa_sflight
    FROM sflight
    WHERE carrid = sdyn_conn-carrid
      AND connid = sdyn_conn-connid
      AND fldate = sdyn_conn-fldate.
  IF sy-subrc <> 0.
    CLEAR wa_sflight.
    " Error(E) 발생 시 CHAIN 안 3개 필드(carrid/connid/fldate)만 입력 가능 유지
    MESSAGE e007(bc410).
  ENDIF.
ENDMODULE.`)
        ]
      },
      {
        tab: 'l2', badge: 'Lesson 2', page: 'p. 146', title: 'AT EXIT-COMMAND (검증 무시 탈출) · Navigation · POPUP_TO_CONFIRM',
        blocks: [
          text('**`AT EXIT-COMMAND` (검증 없이 빠져나가기)**: 화면의 필수 입력 필드가 비어 있거나 잘못 입력된 상태에서는 `Automatic Input Check`에 걸려 `BACK` · `CANCEL` · `EXIT` 버튼조차 먹히지 않습니다. 이때 입력 검증을 건너뛰고 즉시 화면을 탈출하기 위해 `AT EXIT-COMMAND`를 사용합니다.'),
          {
            type: 'practice',
            title: 'AT EXIT-COMMAND 설정 2단계',
            steps: [
              { step: '1', action: 'SE41 GUI Status에서 Function Type = E (Exit Command) 지정', detail: 'BACK / CANCEL / EXIT 등 검증 없이 빠져나가야 할 Function의 Function Type을 E로 설정하고 Activate합니다.' },
              { step: '2', action: 'Screen Flow Logic PAI에 MODULE exit AT EXIT-COMMAND. 추가', detail: 'PAI에 AT EXIT-COMMAND 모듈을 연결하고 I01 Include에서 CASE ok_code.로 이탈 로직을 작성합니다.' }
            ]
          },
          {
            type: 'callout', style: 'point', title: 'AT EXIT-COMMAND 핵심 포인트 3가지',
            body: '1) PAI 어디에 적든 **`Automatic Input Check`보다 먼저 최우선 실행**됩니다.\n2) 일반 화면 필드 데이터는 아직 ABAP으로 넘어오지 않고 **`OK_CODE`만 전달**됩니다.\n3) `AT EXIT-COMMAND` 모듈 안에서 화면을 빠져나가지(`LEAVE TO SCREEN 0.` / `LEAVE PROGRAM.`) 않으면 이후 일반 PAI가 계속 실행될 수 있습니다.'
          },
          text('**Navigation & Confirmation Dialog (`POPUP_TO_CONFIRM`)**: 화면을 이동하거나 종료하기 전에 저장되지 않은 데이터 유실 여부를 묻는 확인 팝업을 띄울 때는 [[sap-tcode-reference|SE37]] 표준 Function Module **`POPUP_TO_CONFIRM`**을 사용합니다. 반환값 `answer`는 `TYPE c LENGTH 1`이며, 첫 번째 버튼(**Yes**)을 누르면 **`\'1\'`**이 반환됩니다.'),
          code('AT EXIT-COMMAND와 POPUP_TO_CONFIRM 이탈 처리', `" [TOP Include: MZSCREEN_F##TOP]
DATA: ok_code   TYPE sy-ucomm,
      gv_answer TYPE c LENGTH 1.

" [Screen 0100 Flow Logic — PAI]
* PROCESS AFTER INPUT.
*   MODULE exit AT EXIT-COMMAND.

" [I01 Include: MZSCREEN_F##I01]
MODULE exit INPUT.
  CASE ok_code.
    WHEN 'CANCEL'.
      CALL FUNCTION 'POPUP_TO_CONFIRM'
        EXPORTING
          text_question         = 'Unsaved data will be lost. Cancel?'
          text_button_1         = 'Yes'(001)
          text_button_2         = 'No'(002)
          display_cancel_button = 'X'
        IMPORTING
          answer                = gv_answer
        EXCEPTIONS
          text_not_found        = 1
          others                = 2.

      IF gv_answer = '1'.          " Yes 선택 시에만 화면 탈출
        CLEAR ok_code.
        LEAVE TO SCREEN 0.
      ENDIF.
    WHEN 'EXIT'.
      CLEAR ok_code.
      LEAVE PROGRAM.
  ENDCASE.
ENDMODULE.`)
        ]
      },
      {
        tab: 'l2', badge: 'Lesson 2', page: 'p. 146', title: 'Default Value (SAP Memory · Parameter ID) 설정',
        blocks: [
          text('사용자의 이전 입력값을 **`SAP Memory`**에 저장해 두고 화면이 열릴 때 기본값(`Default Value`)으로 자동 세팅하려면 **`Parameter ID`**를 활용합니다. 코드로 직접 읽고 쓰는 방식과, 코드 없이 `SE11` + `SE51` 속성 체크만으로 연결하는 방식 두 가지가 있습니다. *(화면 입력 도움말(F4) 연동은 [[bc430-09|BC430 Unit 9 · Search Help]] 참고)*'),
          table(['설정 방식', '방법 / 구문', '동작 설명'], [
            ['ABAP 코드 (`SET` / `GET`)', '`SET PARAMETER ID <parameter_id> FIELD <variable>.`<br>`GET PARAMETER ID <parameter_id> FIELD <variable>.`', '원하는 시점(`LOAD-OF-PROGRAM`, `PAI` 등)에 `SAP Memory`로 저장하거나 가져오기'],
            ['속성 연결 1단계 (`SE11`)', '`SE11` → `Data Element` → `Further Characteristics` → `Parameter ID` 확인/지정', '예: `S_CARR_ID` = `\'CAR\'`, `S_CONN_ID` = `\'CON\'`, `S_DATE` = `\'DAY\'`'],
            ['속성 연결 2단계 (`SE51`)', '`SE51` Layout Editor → 해당 필드 `Attributes`에서 `SET Parameter` / `GET Parameter` 체크', '`SET Parameter` = 화면 입력값을 `SAP Memory`에 저장 / `GET Parameter` = `SAP Memory` 값을 화면 필드에 자동 표시 ([[bc410-01|SE51 속성 화면 가이드]])']
          ])
        ]
      },
      { tab: 'l2', badge: 'Lesson 2', page: 'p. 146', title: 'POV · PROCESS ON VALUE-REQUEST로 공항 F4 Help 만들기',
        blocks: [
          text('Screen 0100의 출발 공항 칸에서 **F4**를 누르면 공항 목록이 열리고, 한 행을 선택하면 그 공항의 ID가 같은 칸에 들어갑니다. [[bc430-09|Search Help]] 대신 직접 조회한 값을 제시할 때 Screen의 Flow Logic에 `PROCESS ON VALUE-REQUEST`(POV)를 작성합니다.'),
          { type: 'practice', title: 'POV로 Screen 필드에 F4 Help 연결하기',
            planner: { phase: 'display', stage: 10, groupPrefix: 'PROCESS ON VALUE-REQUEST', keywords: ['POV', 'PROCESS ON VALUE-REQUEST', 'Dynpro F4', 'Screen F4', '공항 F4', 'F4_AIRPFROM', 'SAIRPORT', 'SDYN_CONN-AIRPFROM', 'F4IF_INT_TABLE_VALUE_REQUEST'] },
            steps: [
              { step: '1', action: 'TOP Include에 공항 목록 선언하기', where: 'TOP Include', detail: 'SDYN_CONN은 한 번만 선언하고 GT_AIRPORT를 추가하세요. [[bc410-01|Layout]]에서 SDYN_CONN-AIRPFROM이 입력 가능한지 확인하세요.', code: 'DATA gt_airport TYPE TABLE OF sairport.' },
              { step: '2', action: 'POV에 요청을 받을 FIELD 연결하기', where: 'Screen 0100 → Flow Logic', detail: '기존 PBO·PAI 아래에 PROCESS ON VALUE-REQUEST를 추가하고 FIELD 뒤에 입력칸 이름을 적으세요.', code: 'PROCESS ON VALUE-REQUEST.\n  FIELD sdyn_conn-airpfrom MODULE f4_airpfrom.' },
              { step: '3', action: 'MODULE을 만들고 공항 목록 조회하기', where: 'Flow Logic → I01 Include', detail: 'f4_airpfrom을 더블클릭해 I01 Include에 MODULE을 만든 뒤 INPUT과 ENDMODULE 사이에 SELECT를 작성하세요.', code: 'SELECT * FROM sairport INTO TABLE gt_airport.' },
              { step: '4', action: 'Pattern으로 Function Module 연결하기', where: 'I01 Include → SELECT 다음 줄', detail: '[[unit-04|Pattern → CALL FUNCTION]]에서 F4IF_INT_TABLE_VALUE_REQUEST를 불러오고 아래 예제처럼 목록과 값을 받을 칸을 연결하세요.' },
              { step: '5', action: '반환값과 F4 동작 확인하기', where: 'CALL FUNCTION 직후 → Screen 0100', detail: 'sy-subrc를 확인하는 코드를 넣고 전체 Activate 후 출발 공항 칸에서 [[sap-gui-shortcuts|F4]]를 누르세요. 선택한 공항의 ID가 표시되는지 확인하세요.' }
            ] },
          code('POV · 공항 목록 선언과 Screen 0100 Flow Logic', `" TOP Include
TABLES sdyn_conn.
DATA gt_airport TYPE TABLE OF sairport.

* Screen 0100 Flow Logic
PROCESS ON VALUE-REQUEST.
  FIELD sdyn_conn-airpfrom MODULE f4_airpfrom.`),
          table(['무엇을 연결하나요?', 'Parameter', '실습 값'], [
            ['목록과 행의 형태', '`VALUE_TAB` · `VALUE_ORG`', "`GT_AIRPORT`의 각 행이 Structure이므로 `'S'`를 지정합니다."],
            ['선택한 행에서 가져올 값', '`RETFIELD`', "목록의 필드 이름 `'ID'`를 사용합니다."],
            ['값을 받을 Screen과 입력칸', '`DYNPPROG` · `DYNPNR` · `DYNPROFIELD`', "현재 Program과 Screen 번호를 넘기고, [[screen-program-structure|Element List]]의 필드명 `'SDYN_CONN-AIRPFROM'`을 대문자로 적습니다."]
          ]),
          code('F4IF_INT_TABLE_VALUE_REQUEST · 출발 공항 ID 반환', `MODULE f4_airpfrom INPUT.
  SELECT * FROM sairport INTO TABLE gt_airport.

  CALL FUNCTION 'F4IF_INT_TABLE_VALUE_REQUEST'
    EXPORTING
      retfield    = 'ID'
      dynpprog    = sy-cprog
      dynpnr      = sy-dynnr
      dynprofield = 'SDYN_CONN-AIRPFROM'
      value_org   = 'S'
    TABLES
      value_tab   = gt_airport
    EXCEPTIONS
      parameter_error = 1
      no_values_found = 2
      OTHERS          = 3.
  IF sy-subrc <> 0.
    MESSAGE '공항 목록을 표시할 수 없습니다.' TYPE 'I'.
  ENDIF.
ENDMODULE.`),
          text('**F4를 눌렀을 때 어느 코드가 실행될까요?** 직접 만든 Screen에서는 POV의 `FIELD ... MODULE`이 실행됩니다. [[bc405-02|Selection Screen에서 LOW와 HIGH에 F4를 연결할 때]]는 Report에 `AT SELECTION-SCREEN ON VALUE-REQUEST FOR ...`를 작성합니다.')
        ]
      },
      exSec('ex', 'Exercise 6', 'p. 151', 'Exercise 6: Check Input Values (E01 · LOAD-OF-PROGRAM · EXCLUDING)',
        text('`SAPMZBC410_SOLUTION_F##` 기준 Exercise 6에서는 **`E01 Include` (`LOAD-OF-PROGRAM`)**, **`PAI` 검증·이탈 모듈 (`check_sflight` · `check_planetype` · `exit`)**, 그리고 **`PBO` 동적 `GUI Status` / `Title Bar`**를 함께 조합합니다.'),
        table(['Exercise 6 핵심 구성', '역할과 구현 포인트'], [
          ['1. `E01 Include` + `LOAD-OF-PROGRAM`', 'Main Program에 `INCLUDE mzbc410_solution_f##e01.` 추가. `LOAD-OF-PROGRAM`은 Program이 세션에 올라올 때 최초 PBO 전에 **딱 1번만** 실행(매번 도는 PBO와 다름 → `GET PARAMETER ID` + 초기 데이터 로딩용)'],
          ['2. `check_sflight` (`PAI`)', '`SFLIGHT` 단건 조회 실패 시 `CLEAR wa_sflight.` + `MESSAGE e007(bc410).`'],
          ['3. `check_planetype` (`PAI`)', '`SAPLANE`에서 `seatsmax`를 읽어 `wa_sflight-seatsocc > sdyn_conn-seatsmax`이면 `MESSAGE e109(bc410).`'],
          ['4. `exit` (`AT EXIT-COMMAND`)', '`CANCEL` 시 `CLEAR wa_sflight.` + `SET PARAMETER ID`로 메모리도 비우고 `LEAVE TO SCREEN 100.`'],
          ['5. PBO 동적 GUI Status · Title Bar', '`SET PF-STATUS \'STATUS_0100\' EXCLUDING gt_fcode.`로 특정 `Function Code` 버튼만 숨기기/비활성화 · `SET TITLEBAR \'TITLE_0100\' WITH text-vie.`로 조회/수정 모드별 제목 동적 치환']
        ]),
        code('Exercise 6 · LOAD-OF-PROGRAM (E01)과 SET PF-STATUS EXCLUDING', `" [E01 Include: MZBC410_SOLUTION_F##E01 — 세션 로드 시 최초 PBO 전 1회 실행]
LOAD-OF-PROGRAM.
  GET PARAMETER ID:
    'CAR' FIELD sdyn_conn-carrid,
    'CON' FIELD sdyn_conn-connid,
    'DAY' FIELD sdyn_conn-fldate.

  SELECT SINGLE *
    INTO CORRESPONDING FIELDS OF wa_sflight
    FROM sflight
    WHERE carrid = sdyn_conn-carrid
      AND connid = sdyn_conn-connid
      AND fldate = sdyn_conn-fldate.

" [O01 Include: MZBC410_SOLUTION_F##O01 — PBO 동적 GUI Status / Title Bar]
MODULE status_0100 OUTPUT.
  " gt_fcode(TYPE TABLE OF sy-ucomm)에 숨길 Function Code를 담아 제외
  SET PF-STATUS 'STATUS_0100' EXCLUDING gt_fcode.
  SET TITLEBAR  'TITLE_0100'  WITH text-vie.
ENDMODULE.`))
    ],
    '12/11 · 12/16',
    [
      ['`SAPMZBC410_SOLUTION_F##`', 'BC410 Exercise 6 (`MZBC410_SOLUTION_F##E01` `LOAD-OF-PROGRAM` · `check_sflight` · `check_planetype` · `exit` · `SET PF-STATUS EXCLUDING` · `SET TITLEBAR WITH`)'],
      ['`SAPMZSCREEN_F##`', '수업 기본 메인 Screen Program — `FIELD`/`CHAIN` · `ON REQUEST`/`ON CHAIN-REQUEST` · `AT EXIT-COMMAND` · `POPUP_TO_CONFIRM` · `PROCESS ON VALUE-REQUEST`']
    ],
    'ZBC410_F##'
  );

  putBc410(5, 'Subscreens', 'Subscreens', 165,
    'Screen의 Modularization과 재사용을 위한 Subscreen 개념, PBO/PAI 복식부기 CALL SUBSCREEN 문법, SY-CPROG, Subscreen 제약사항과 Exercise 7을 정리합니다.',
    ['Subscreens', 'Subscreen', 'CALL SUBSCREEN', 'SY-CPROG', 'Subscreen Area'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 166', label: 'Subscreen 생성 · CALL SUBSCREEN', desc: 'Lesson: Creating Subscreens (p. 166) — Modularization·재사용 목적, PBO(MODULE fill_dynnr + CALL SUBSCREEN INCLUDING sy-cprog gv_dynnr)와 PAI(CALL SUBSCREEN) 복식부기 구조 및 제약사항을 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 7', page: 'p. 177', label: 'Exercise 7', desc: 'Exercise 7: Embed Subscreens (p. 177) — Subscreen 생성, Main Screen Subscreen Area 배치, Flow Logic PBO/PAI 복식부기 연결 절차를 정리합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 166', title: 'Subscreen 개념과 CALL SUBSCREEN (PBO · PAI 복식부기 · SY-CPROG)',
        blocks: [
          text('**`Subscreen`**은 Screen을 **Modularization(모듈화)**하거나 여러 화면에서 **재사용**하기 위해 다른 Main Screen 안의 `Subscreen Area`에 끼워 넣는 화면(`Screen Type = Subscreen`)입니다.'),
          text('Main Screen의 `Flow Logic`에서는 **`PBO`와 `PAI` 양쪽 모두에 반드시 `CALL SUBSCREEN`을 작성(복식부기)**해야 합니다. `PBO`에서는 먼저 `MODULE fill_dynnr.`로 `gv_dynnr` 변수에 띄울 Subscreen 번호를 할당한 뒤 **`CALL SUBSCREEN <subarea 이름> INCLUDING sy-cprog gv_dynnr.`**으로 동적 제어하고, `PAI`에서는 **`CALL SUBSCREEN <subarea 이름>.`**으로 짝을 맞춰 Subscreen의 PAI와 데이터 전송을 실행합니다. 여기서 **`SY-CPROG`**는 현재 실행 중인 Program 이름(System Field)을 뜻합니다.'),
          table(['`Flow Logic` 위치', '구문', '역할 (복식부기 구조)'], [
            ['`PBO`', '`MODULE fill_dynnr.`<br>`CALL SUBSCREEN <subarea> INCLUDING sy-cprog gv_dynnr.`', '`gv_dynnr`에 표시할 Subscreen 번호 할당 후, 현재 Program(`sy-cprog`)의 해당 Subscreen을 지정 `Subscreen Area`에 로드'],
            ['`PAI`', '`CALL SUBSCREEN <subarea>.`', 'Subscreen 내부 입력 필드의 `Screen → ABAP` 데이터 전송 및 Subscreen PAI 실행 *(생략하면 Subscreen 입력값이 반영되지 않음!)*']
          ]),
          {
            type: 'callout', style: 'warning', title: 'Subscreen 작성 시 반드시 지켜야 할 제약사항',
            body: 'Subscreen은 Main Screen 안에 종속되어 실행되므로 **자체 `OK_CODE` 필드**, **`SET PF-STATUS` / `SET TITLEBAR`**, **`SET SCREEN` / `LEAVE TO SCREEN` / `CALL SCREEN`**, **`AT EXIT-COMMAND`**를 가질 수 없습니다. 메뉴·버튼 `OK_CODE`와 화면 이동은 항상 **Main Screen**에서 일괄 처리하세요.'
          },
          code('Subscreen 동적 호출 · PBO INCLUDING과 PAI 복식부기', `" [TOP Include: MZSCREEN_F##TOP]
DATA: gv_dynnr TYPE sy-dynnr.

" [Main Screen 0100 Flow Logic]
* PROCESS BEFORE OUTPUT.
*   MODULE status_0100.
*   MODULE fill_dynnr.                            " gv_dynnr에 Subscreen 번호 할당
*   CALL SUBSCREEN sub_area INCLUDING sy-cprog gv_dynnr.
*
* PROCESS AFTER INPUT.
*   CALL SUBSCREEN sub_area.                      " 복식부기: PAI에도 반드시 짝으로 작성
*   MODULE user_command_0100.

" [O01 Include: MZSCREEN_F##O01 — PBO]
MODULE fill_dynnr OUTPUT.
  IF gv_dynnr IS INITIAL.
    gv_dynnr = '0110'.                            " 기본으로 띄울 Subscreen 번호
  ENDIF.
ENDMODULE.`)
        ]
      },
      exSec('ex', 'Exercise 7', 'p. 177', 'Exercise 7: Embed Subscreens',
        text('`SE51`에서 `Screen Type = Subscreen`인 화면(`0110` 등)을 만들고, Main Screen(`0100`) 안에 `Subscreen Area`를 배치해 `PBO`/`PAI` 복식부기 `CALL SUBSCREEN`으로 임베드합니다.'),
        {
          type: 'practice',
          title: 'Exercise 7 Subscreen 임베드 5단계 체크포인트',
          steps: [
            { step: '1', action: 'Subscreen 생성 (Screen Type = Subscreen)', detail: 'SE51에서 0110 등 Subscreen을 생성하고 Attributes의 Screen Type을 Subscreen으로 설정합니다(OK_CODE 칸은 비워 둡니다).' },
            { step: '2', action: 'Main Screen Layout에 Subscreen Area 배치', detail: 'Main Screen(0100) Layout Editor에서 Subscreen Area를 그린 뒤 고유 Name(예: SUB_AREA)을 지정합니다.' },
            { step: '3', action: 'TOP Include에 gv_dynnr TYPE sy-dynnr 선언', detail: '동적으로 전환할 Subscreen 번호를 담을 변수 gv_dynnr을 TOP Include에 선언하고 Activate합니다.' },
            { step: '4', action: 'Main Screen Flow Logic에 PBO/PAI 복식부기 CALL SUBSCREEN 작성', detail: 'PBO에 MODULE fill_dynnr. + CALL SUBSCREEN sub_area INCLUDING sy-cprog gv_dynnr., PAI에 CALL SUBSCREEN sub_area.를 반드시 짝으로 넣습니다.' },
            { step: '5', action: '최상위 Program에서 전체 동시 Activate 후 테스트', detail: 'Main Screen, Subscreen, TOP, O01, I01을 한꺼번에 Activate하고 T-Code로 실행해 Subscreen 영역이 정상 표시·입력되는지 확인합니다.' }
          ]
        })
    ],
    '12/14',
    [
      ['`SAPMZSCREEN_F##`', '수업 기본 메인 Screen Program — `Subscreen` (`MODULE fill_dynnr` · `CALL SUBSCREEN ... INCLUDING sy-cprog gv_dynnr` · `PAI` 복식부기)'],
      ['`SAPMZBC410_SOLUTION_F##`', 'BC410 Exercise 7 — `Subscreen` 임베드 실습']
    ],
    'ZBC410_F##'
  );

  putBc410(6, 'Tabstrip Controls', 'Tabstrip Controls', 191,
    'Tabstrip Control 선언(CONTROLS ... TYPE TABSTRIP), Local Scrolling(FctType P · Subscreen Area N개) vs PAI Scrolling(FctType 공백 · 공용 Subscreen Area 1개), 5단계 생성 절차, MODULE fill_dynnr과 Exercise 8을 정리합니다.',
    ['Tabstrip Controls', 'Tabstrip Control', 'Tabstrip', 'Tapstrip', 'CONTROLS TYPE TABSTRIP', 'Local Scrolling', 'PAI Scrolling', 'activetab'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 193', label: 'Local vs PAI Scrolling 비교', desc: 'Lesson: Creating Tabstrip Controls (p. 193) — CONTROLS 선언과 Local Scrolling(FctType P) vs PAI Scrolling(FctType 공백) 2가지 구현 방식을 비교 정리합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 199', label: 'Tabstrip 만드는 절차 · fill_dynnr', desc: 'Lesson: Programming Tabstrip Controls (p. 199) — Local Tabstrip(5단계) · PAI Tabstrip(7단계) 생성 절차와 MODULE fill_dynnr(activetab · dynnr) · USER_COMMAND 구현 코드를 정리합니다.' },
      { id: 'ex', kind: 'exercise', badge: 'Ex 8', page: 'p. 205', label: 'Exercise 8', desc: 'Exercise 8: Create Tabstrip Controls (p. 205) — Tabstrip Control 생성·Subscreen Area 매핑·activetab 전환 실습 체크포인트를 정리합니다.' }
    ],
    [
      {
        tab: 'l1', badge: 'Lesson 1', page: 'p. 193', title: 'Tabstrip Control 선언과 2가지 방식 비교 (Local Scrolling vs PAI Scrolling)',
        blocks: [
          text('**`Tabstrip Control`**은 하나의 Main Screen 안에서 여러 탭(Tab)을 클릭해 서로 다른 [[bc410-05|Subscreen]]을 전환하며 보여 주는 화면 컨트롤입니다. `TOP Include`에 **`CONTROLS: <tabstrip 이름> TYPE TABSTRIP.`**으로 선언하며, Layout에 그린 Tabstrip 이름과 **`Identical Name`**으로 일치시켜야 합니다.'),
          {
            type: 'compare',
            items: [
              {
                tag: 'FctType = P · 프론트엔드 전환',
                title: 'Local Scrolling (로컬 스크롤링)',
                points: [
                  '각 탭 버튼의 **`FctType`을 `P`**(Tabstrip ctrl)로 설정',
                  '탭 개수만큼 **`Subscreen`과 `Subscreen Area`가 N개** 필요',
                  '탭을 누를 때 `PAI`를 타지 않고 SAP GUI에서 즉시 탭 전환',
                  'Main Screen `Flow Logic`에서 **모든 Subscreen Area를 각각 `CALL SUBSCREEN`**으로 호출'
                ]
              },
              {
                tag: 'FctType = _ (Normal) · 서버(PAI) 전환',
                title: 'PAI Scrolling (PAI 스크롤링)',
                points: [
                  '각 탭 버튼의 **`FctType`을 `_` (공백 / Normal)**로 설정',
                  '**`Subscreen Area`를 1개로 고정**하고 모든 탭의 `Reference Field`에 같은 Area 연결',
                  '탭을 누르면 `PAI`가 실행되어 `FctCode`(`ok_code`)를 받아 **`my_tab_strip-activetab`** 갱신',
                  '`PBO`의 `MODULE fill_dynnr`에서 `activetab`에 따라 `dynnr`를 바꿔 `CALL SUBSCREEN` 1회만 호출'
                ]
              }
            ]
          },
          table(['비교 항목', 'Local Scrolling (`FctType = P`)', 'PAI Scrolling (`FctType = _` / Normal)'], [
            ['`Function Type` (`SE51`)', '`P` (Local GUI Function)', '`_` (공백 · Normal)'],
            ['필요한 `Subscreen Area` 개수', '탭 개수만큼 **N개**', '**1개**로 고정 (모든 탭이 공유)'],
            ['`Flow Logic` `CALL SUBSCREEN`', '각 Subscreen Area마다 N번 작성 (PBO · PAI)', '공용 Subscreen Area 1개만 작성 (`INCLUDING sy-cprog dynnr`)'],
            ['탭 클릭 시 `PAI` 실행', '실행되지 않음 (SAP GUI 로컬 전환)', '실행됨 (`FctCode`로 `activetab` 전환 + 검증·조회 가능)']
          ])
        ]
      },
      {
        tab: 'l2', badge: 'Lesson 2', page: 'p. 199', title: 'Local Tabstrip · PAI Tabstrip 만드는 절차와 MODULE fill_dynnr',
        blocks: [
          {
            type: 'practice',
            title: 'Local Tabstrip 만드는 방법 (5단계 · FctType = P)',
            steps: [
              { step: '1', action: 'SE51 Layout에 Tabstrip 그리기', detail: 'Main Screen Layout Editor에서 Tabstrip Control 영역을 배치하고 고유 Name(예: MY_TAB)을 부여합니다.' },
              { step: '2', action: '각 탭의 Name · Text · FctCode · FctType = P 설정', detail: '탭 제목마다 Name, Text, FctCode(예: FC1, FC2)를 입력하고 Function Type을 P로 지정합니다.' },
              { step: '3', action: 'TOP Include에 CONTROLS: my_tab TYPE TABSTRIP. 선언', detail: 'Layout의 Tabstrip 이름과 Identical Name으로 TOP에 선언하고 선행 Activate합니다.' },
              { step: '4', action: '각 탭마다 Subscreen Area 넣고 Name 설정', detail: '탭 개수만큼 각각의 Subscreen Area를 배치하고 각 탭의 Reference Field에 대응하는 Subscreen Area 이름을 연결합니다.' },
              { step: '5', action: 'Flow Logic에서 각 Subscreen Area마다 CALL SUBSCREEN 작성', detail: 'PBO와 PAI 모두에 탭별 Subscreen Area에 대한 CALL SUBSCREEN 구문을 복식부기로 각각 작성합니다.' }
            ]
          },
          {
            type: 'flow',
            caption: 'PAI Scrolling 런타임 동작 뼈대 (탭 클릭 시 화면 전환 순서)',
            steps: [
              { badge: '1', title: '탭 클릭 (`FctCode`)', desc: '`FctType = Normal`이므로 `PAI` 실행' },
              { badge: '2', title: '`PAI` `CALL SUBSCREEN`', desc: '현재 열린 Subscreen 입력값 ABAP 전달' },
              { badge: '3', title: '`user_command`', desc: '`my_tab_strip-activetab = ok_code.` + `CLEAR ok_code.`' },
              { badge: '4', title: '`PBO` `fill_dynnr`', desc: '`activetab`에 맞춰 `dynnr` 변경 (`0110`/`0120`)' },
              { badge: '5', title: '`PBO` `CALL SUBSCREEN`', desc: '공용 Area에 새 `dynnr` Subscreen 로드' }
            ]
          },
          {
            type: 'practice',
            title: 'PAI Tabstrip 만드는 방법 (7단계 · FctType = Normal / 공백)',
            steps: [
              { step: '1', action: 'SE51 Layout에 Tabstrip 그리기', detail: 'Main Screen(0100) Layout Editor에서 Tabstrip Control을 배치하고 고유 Name(예: MY_TAB_STRIP)을 지정합니다.' },
              { step: '2', action: '각 탭의 Name · Text · FctCode 지정 · FctType = Normal(공백)', detail: '탭마다 Name, Text, FctCode(예: FC1, FC2)를 입력하고 Function Type은 P가 아닌 Normal(공백)로 둡니다.' },
              { step: '3', action: '공용 Subscreen Area 1개 배치 및 모든 탭 Reference Field 연결', detail: '탭 영역 안에 Subscreen Area를 1개만 배치해 Name(예: SUB_AREA)을 주고, 모든 탭의 Reference Field에 동일한 SUB_AREA 이름을 지정합니다.' },
              { step: '4', action: 'TOP Include에 CONTROLS · dynnr · ok_code 선언 후 선행 Activate', detail: 'CONTROLS: my_tab_strip TYPE TABSTRIP. (Layout과 Identical Name)과 DATA: dynnr TYPE sy-dynnr, ok_code TYPE sy-ucomm.을 선언하고 TOP을 먼저 Activate합니다.' },
              { step: '5', action: 'Main Screen Flow Logic 작성 (공용 Area 1개 · PBO/PAI 복식부기)', detail: 'PBO에 MODULE fill_dynnr. + CALL SUBSCREEN sub_area INCLUDING sy-cprog dynnr., PAI에 CALL SUBSCREEN sub_area. + MODULE user_command_0100.을 작성합니다.' },
              { step: '6', action: 'O01 Include에 MODULE fill_dynnr OUTPUT 작성', detail: 'CASE my_tab_strip-activetab.으로 탭별 dynnr(0110/0120)를 할당하고, WHEN OTHERS.에 최초 기본 dynnr과 activetab을 함께 지정합니다.' },
              { step: '7', action: 'I01 Include에 MODULE user_command_0100 INPUT 작성 후 전체 동시 Activate', detail: 'CASE ok_code.에서 탭 FctCode(FC1/FC2)를 my_tab_strip-activetab에 대입하고 CLEAR ok_code.를 처리한 뒤, Main Screen·Subscreen·TOP·O01·I01을 한꺼번에 Activate해 테스트합니다.' }
            ]
          },
          code('PAI Tabstrip · CONTROLS 선언 · MODULE fill_dynnr · Flow Logic', `" [TOP Include: MZSCREEN_F##TOP]
CONTROLS: my_tab_strip TYPE TABSTRIP.
DATA: dynnr   TYPE sy-dynnr,
      ok_code TYPE sy-ucomm.

" [Main Screen 0100 Flow Logic]
* PROCESS BEFORE OUTPUT.
*   MODULE status_0100.
*   MODULE fill_dynnr.
*   CALL SUBSCREEN sub_area INCLUDING sy-cprog dynnr.
*
* PROCESS AFTER INPUT.
*   CALL SUBSCREEN sub_area.
*   MODULE user_command_0100.

" [O01 Include: MZSCREEN_F##O01 — PBO: 활성 탭에 따라 Subscreen 번호 지정]
MODULE fill_dynnr OUTPUT.
  CASE my_tab_strip-activetab.
    WHEN 'FC1'.
      dynnr = '0110'.
    WHEN 'FC2'.
      dynnr = '0120'.
    WHEN OTHERS.
      dynnr = '0110'.                  " 기본 Screen 번호 지정
      my_tab_strip-activetab = 'FC1'.  " 최초 실행할 기본 탭 지정
  ENDCASE.
ENDMODULE.

" [I01 Include: MZSCREEN_F##I01 — PAI: 탭 클릭 시 activetab 전환]
MODULE user_command_0100 INPUT.
  CASE ok_code.
    WHEN 'FC1' OR 'FC2'.
      my_tab_strip-activetab = ok_code.
    WHEN 'BACK'.
      LEAVE TO SCREEN 0.
  ENDCASE.
  CLEAR ok_code.
ENDMODULE.`)
        ]
      },
      exSec('ex', 'Exercise 8', 'p. 205', 'Exercise 8: Create Tabstrip Controls',
        text('`CONTROLS: my_tab_strip TYPE TABSTRIP.` 선언과 `Subscreen`(`0110`, `0120` 등)을 연결해 `Local Scrolling` 또는 `PAI Scrolling` 방식의 Tabstrip 화면을 구현합니다.'),
        {
          type: 'callout', style: 'tip', title: 'Exercise 8 자주 놓치는 체크리스트 4가지',
          body: '1) **`Identical Name` 일치**: `TOP Include`의 `CONTROLS` 이름과 `SE51` Tabstrip 이름이 완전히 같은지 확인하세요.\n2) **`Reference Field` 연결**: 모든 탭 제목의 `Reference Field`에 대상 `Subscreen Area` 이름이 들어 있어야 합니다.\n3) **`WHEN OTHERS` 초기값**: `MODULE fill_dynnr`에서 최초 진입 시 `dynnr`와 `my_tab_strip-activetab`을 함께 지정해야 첫 화면이 정상 표시됩니다.\n4) **`PAI` 복식부기**: `PAI`의 `CALL SUBSCREEN`을 빼먹으면 Subscreen 입력값이 ABAP 변수로 넘어오지 않습니다.'
        })
    ],
    '12/14',
    [
      ['[[sap-gui-programs|SAPMZSCREEN_F##]]', '수업 기본 Screen Program — PBO · PAI 흐름 복습'],
      ['[[sap-gui-programs|SAPMZSCREEN_TAB1_F##]]', 'Tabstrip Control · Local Scrolling — 탭마다 별도의 Subscreen Area 사용'],
      ['[[sap-gui-programs|SAPMZSCREEN_TAB2_F##]]', 'Tabstrip Control · PAI Scrolling — 공용 Subscreen Area에 표시할 Subscreen 변경'],
      ['`SAPMZBC410_SOLUTION_F##`', 'BC410 Exercise 8 — `Tabstrip Control` 생성 및 Subscreen 전환 실습']
    ],
    'ZBC410_F##'
  );

  /* ===================== BC405 · Programming ABAP Reports (Unit 1–5 · 7–8) ===================== */
  putBc405(1, 'ABAP Reports 입문', 'Introduction to ABAP Reports', 1,
    'WRITE로 Simple List를 출력하고 합계 강조, 오른쪽 정렬, 시각 표시 방법을 확인합니다.',
    ['Introduction to ABAP Reports', 'COLOR COL_TOTAL', 'COL_TOTAL', 'RIGHT-JUSTIFIED', 'USING EDIT MASK', 'WRITE 목록 서식'],
    [
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 8', label: 'Simple List 구현', desc: 'WRITE로 합계 강조, 오른쪽 정렬, 출발 시각 표시하기' }
    ],
    [
      { tab: 'l2', badge: 'Lesson 2', page: 'p. 8', title: 'WRITE 목록 서식 · COLOR COL_TOTAL · RIGHT-JUSTIFIED · USING EDIT MASK',
        blocks: [
          text('[[bc405-02|Selection Screen]]에서 입력을 받고 계산까지 마쳤다면, 이제 어떤 값을 어떻게 보여줄지 정합니다. [[unit-07|Classic ABAP Report]]에서 간단한 목록을 만들 때는 `WRITE`에 출력 옵션을 붙입니다.'),
          table(['표시할 내용', 'WRITE 옵션', '실행 결과'], [
            ['이미 계산한 예약 합계', '`COLOR COL_TOTAL`', '합계용 색으로 강조합니다. 합산은 출력 전에 해 둡니다.'],
            ['항공사 코드', '`RIGHT-JUSTIFIED`', '지정한 출력 폭 안에서 오른쪽으로 정렬합니다. 폭이 값과 같으면 차이가 보이지 않습니다.'],
            ['출발 시각', "`USING EDIT MASK '__:__:__'`", '`_` 한 칸에 원본 문자 하나를 넣어 `093000`을 `09:30:00`으로 표시합니다.']
          ]),
          code('WRITE · 항공사와 출발 시각, 예약 합계 표시', `REPORT zabap_f##_##.

DATA: gv_carr TYPE scarr-carrid VALUE 'AA',
      gv_time TYPE c LENGTH 6 VALUE '093000',
      gv_cnt  TYPE i VALUE 12.

START-OF-SELECTION.
  WRITE: / (10) gv_carr RIGHT-JUSTIFIED,
         / (8)  gv_time USING EDIT MASK '__:__:__',
         / 'Total' COLOR COL_TOTAL, gv_cnt COLOR COL_TOTAL.`),
          { type: 'callout', style: 'tip', title: '필기 보완 · EDIT MASK가 바꾸는 것',
            body: '출력 모양만 바뀌고 변수에는 원래 값이 남습니다. 개인정보를 숨겨야 한다면 출력 전에 표시할 문자열을 따로 만들어야 합니다.' }
        ]
      }
    ], '12/15'
  );

  putBc405(2, 'Selection Screens', 'Selection Screens', 27,
    '값 하나인지 범위인지 정하고, 입력칸을 Block과 탭에 배치합니다. F1·F4로 입력을 돕고, Pushbutton을 누르면 지정한 입력칸을 숨깁니다.',
    ['BC405 Selection Screens', 'Multiple Selection Screens',
      'SELECTION-SCREEN BEGIN OF BLOCK', 'COMMENT FOR FIELD', 'SELECTION-SCREEN ULINE',
      'SELECTION-SCREEN BEGIN OF LINE', 'SELECTION-SCREEN END OF LINE', 'AS SUBSCREEN', 'TABBED BLOCK',
      'SELECTION-SCREEN TAB', 'MODIF ID', 'OBLIGATORY', 'LOWER CASE', 'VALUE CHECK',
      'ON HELP-REQUEST', 'ON VALUE-REQUEST', 'F4IF_INT_TABLE_VALUE_REQUEST', 'F4IF_FIELD_VALUE_REQUEST',
      'Exclude Ranges', '범위 제외', 'Multiple Selection', 'F4IF_FIELD_TABLE_REQUEST',
      'SELECTION-SCREEN PUSHBUTTON', 'SSCRFIELDS', 'SSCRFIELDS-UCOMM', 'USER-COMMAND HID', 'SCREEN-ACTIVE', 'SCREEN-GROUP1', 'Selection Screen 버튼'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 29', label: 'Selection Screen 구현', desc: 'PARAMETERS · SELECT-OPTIONS 선택과 Block 배치' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 47', label: 'Multiple Selection Screens', desc: 'Subscreen 세 개를 탭에 연결하고 처음 열 탭 정하기' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 59', label: 'Input Checks · F1 · F4', desc: 'Input Check와 F1·F4 요청을 구분합니다.' },
      { id: 'l4', kind: 'lesson', badge: 'L4', page: 'p. 69', label: '런타임 Selection Screen 변경', desc: 'Pushbutton과 SSCRFIELDS-UCOMM으로 입력칸을 숨기고 MODIF ID로 묶어서 제어하기' }
    ],
    [
      { tab: 'l1', badge: 'Lesson 1', page: 'p. 29', title: 'PARAMETERS 속성 · 입력 형식과 기본값',
        blocks: [
          text('항공사 **한 곳**을 고르면 `PARAMETERS`로 값 하나를 받습니다. **여러 곳이나 구간**을 고르면 `SELECT-OPTIONS`로 조건 목록을 받습니다. 조회할 때는 [[abap-thinking-flow|검색조건 · Decision Tree]]에서 `=`, `LIKE`, `IN` 중 어떤 비교가 필요한지 결정하세요.'),
          table(['무엇을 정할까요?', 'PARAMETERS 옵션', '적용 기준'], [
            ['타입', '`TYPE` / `LIKE`', '`TYPE spfli-carrid`는 타입을 참조하고, `LIKE gv_carr`는 먼저 선언한 변수의 타입을 따릅니다.'],
            ['소수 자릿수', '`DECIMALS 2`', '`TYPE p`로 금액을 받을 때 소수점 아래 두 자리까지 사용합니다.'],
            ['처음 보일 값', '`DEFAULT` / `MEMORY ID`', "항상 같은 초기값이면 `DEFAULT 'AA'`, SAP Memory에서 가져오려면 `MEMORY ID` 뒤에 해당 Parameter ID를 씁니다. [[bc410-04|Parameter ID 확인 방법]]"],
            ['필수 입력', '`OBLIGATORY`', '값을 넣어야 실행할 수 있습니다. 유효한 항공사인지는 별도로 확인합니다.'],
            ['소문자 유지', '`LOWER CASE`', '문자 입력을 대문자로 자동 변환하지 않습니다. ABAP Dictionary 필드를 직접 참조할 때는 해당 필드의 설정을 따릅니다.'],
            ['허용된 값', '`VALUE CHECK`', '참조한 ABAP Dictionary 필드의 Check Table이나 Domain의 Fixed Values를 기준으로 검사합니다.'],
            ['독립적인 선택', '`AS CHECKBOX`', "선택하면 `'X'`, 해제하면 공백입니다."],
            ['여러 항목 중 하나', '`RADIOBUTTON GROUP`', '같은 Group 이름을 사용합니다. 처음 선택할 항목 하나에만 `DEFAULT \'X\'`를 줍니다.'],
            ['화면 속성 함께 변경', '`MODIF ID`', '같이 제어할 필드에 같은 ID를 붙입니다. Lesson 4에서 `screen-group1`로 찾습니다.']
          ]),
          code('PARAMETERS · 항공사 필수 입력과 출력 방식 선택', `PARAMETERS: pa_carr TYPE spfli-carrid DEFAULT 'AA'
                                     OBLIGATORY VALUE CHECK,
            pa_amt  TYPE p DECIMALS 2,
            pa_name(20) TYPE c LOWER CASE,
            pa_more AS CHECKBOX,
            pa_all  RADIOBUTTON GROUP r1 DEFAULT 'X',
            pa_one  RADIOBUTTON GROUP r1.`)
        ]
      },
      { tab: 'l1', badge: 'Lesson 1', page: 'p. 29', title: 'SELECT-OPTIONS 속성 · 기본 범위와 입력칸',
        blocks: [
          text('`FOR` 뒤에는 미리 선언한 변수를 씁니다. `DEFAULT`는 [[unit-07|Selection Table]]의 첫 행을 채웁니다. 시작값만 주면 기본 OPTION은 `EQ`, 끝값까지 주면 `BT`입니다.'),
          code('SELECT-OPTIONS · 항공사 기본 범위 한 줄', `DATA gv_carr TYPE scarr-carrid.
SELECT-OPTIONS so_carr FOR gv_carr
  DEFAULT 'AA' TO 'LH' NO-EXTENSION.`),
          table(['SIGN', 'OPTION', 'LOW', 'HIGH'], [['I · 포함', 'BT · 두 경계 포함', 'AA', 'LH']]),
          text("`DEFAULT 'AA' TO 'LH'`는 AA부터 LH까지의 **구간**입니다. AA와 LH 두 곳만 원하면 `NO-EXTENSION`을 빼고 `I / EQ` 두 줄을 넣습니다. 기본 조건을 명시할 때는 `DEFAULT … [TO …] [OPTION …] [SIGN …]` 순서로 씁니다. `SIGN E`는 제외입니다."),
          table(['원하는 입력 방식', '추가 옵션', '첫 화면', 'Multiple Selection'], [
            ['여러 값이나 구간', '없음', 'LOW · HIGH', '가능'],
            ['구간 한 줄', '`NO-EXTENSION`', 'LOW · HIGH', '불가'],
            ['한 칸만 보이고 여러 조건 허용', '`NO INTERVALS`', 'LOW', '가능 · 별도 창에서 구간도 입력 가능'],
            ['한 칸, 한 줄', '`NO INTERVALS NO-EXTENSION`', 'LOW', '불가']
          ]),
          text('`OBLIGATORY`는 시작값인 LOW를 필수로 만듭니다. `MEMORY ID`, `LOWER CASE`, `MODIF ID`도 사용할 수 있습니다. 입력칸을 줄여도 조건 목록이므로 [[abap-sql-guide|WHERE 절]]에서는 `carrid IN so_carr`를 사용합니다. 한 값과 정확히 일치해야 한다면 SIGN과 OPTION도 확인하세요.')
        ]
      },
      { tab: 'l1', badge: 'Lesson 1', page: 'p. 29', title: 'Multiple Selection · Exclude Ranges에서 제외 범위 확인하기',
        blocks: [
          { type: 'callout', style: 'tip', title: 'Multiple Selection에서 NW부터 SA까지 제외한 조건은 어디에 보일까요?',
            body: '아래는 별도 예제입니다. `NO-EXTENSION` 없이 실행하고 Multiple Selection의 **Exclude Ranges**에서 확인하세요. `E / BT`는 NW와 SA 사이의 코드까지 제외합니다. 두 코드만 빼려면 `E / EQ` 두 줄을 사용합니다.' },
          table(['Multiple Selection', 'SIGN', 'OPTION', '예시'], [
            ['Select Single Values', 'I', 'EQ', 'AA 한 곳 포함'],
            ['Select Ranges', 'I', 'BT', 'AA부터 LH까지 포함'],
            ['Exclude Single Values', 'E', 'EQ', 'NW 한 곳 제외'],
            ['Exclude Ranges', 'E', 'BT', 'NW부터 SA까지 제외']
          ]),
          { type: 'practice', title: '항공사 제외 범위를 초기값으로 넣기',
            planner: { phase: 'init', stage: 3, groupPrefix: 'INITIALIZATION', keywords: ['Exclude Ranges', 'Multiple Selection', '제외 범위', '범위 제외', '구간 제외'] },
            steps: [
            { step: '1', action: 'Multiple Selection 버튼 열어 두기', detail: 'SELECT-OPTIONS에 NO-EXTENSION이 붙어 있으면 뺍니다.' },
            { step: '2', action: 'INITIALIZATION에서 E와 BT로 한 줄 추가하기', detail: 'LOW에 NW, HIGH에 SA를 넣고 APPEND so_car. 뒤에 so_car[]를 확인합니다.' },
            { step: '3', action: 'Exclude Ranges에서 NW와 SA 확인하기', detail: '조건을 지우고 다시 실행하는 경우 초기 화면과 같은 조건인지 확인합니다.' }
          ] },
          code('Multiple Selection · NW부터 SA까지 제외', `REPORT zabap_f##_##.

DATA gv_carr TYPE scarr-carrid.
SELECT-OPTIONS so_car FOR gv_carr.

INITIALIZATION.
  so_car-sign   = 'E'.
  so_car-option = 'BT'.
  so_car-low    = 'NW'.
  so_car-high   = 'SA'.
  APPEND so_car.

START-OF-SELECTION.
  SELECT carrid FROM scarr INTO gv_carr
    WHERE carrid IN so_car.
    WRITE / gv_carr.
  ENDSELECT.`),
          text('화면을 처음 열 때 보여줄 행은 `INITIALIZATION`에서 추가하세요. `START-OF-SELECTION`은 실행 버튼을 누른 뒤입니다. `APPEND so_car.` 직후 Debugger에서 `so_car[]`를 펼쳐 네 값이 한 행에 있는지 봅니다. `so_car`는 Header Line이고 `so_car[]`는 실제 조건 목록입니다. 다른 예제의 AA~LH 포함 조건까지 넣으면 그 구간에 NW~SA가 겹치지 않아 조회 결과가 같을 수 있습니다.')
        ]
      },
      { tab: 'l1', badge: 'Lesson 1', page: 'p. 29', title: 'SELECTION-SCREEN BLOCK · COMMENT FOR FIELD',
        blocks: [
          text('한 화면에서 함께 볼 조건은 Block으로 묶습니다. `WITH FRAME TITLE text-001`은 테두리와 제목을 표시합니다. `COMMENT`는 화면에 설명을 쓰고 `FOR FIELD`는 그 설명을 입력 필드와 연결합니다.'),
          { type: 'practice', title: 'Block에 제목과 입력칸 설명 붙이기',
            planner: { phase: 'declare', stage: 2, groupPrefix: 'SELECTION-SCREEN', keywords: ['BEGIN OF BLOCK', 'WITH FRAME TITLE', 'COMMENT FOR FIELD', 'SELECTION-SCREEN COMMENT', '입력칸 설명'] },
            steps: [
            { step: '1', action: 'Text Symbols 두 개 만들기', detail: 'Text Elements에서 001은 항공편 검색, C01은 항공사로 저장하고 Activate합니다.' },
            { step: '2', action: 'BEGIN OF BLOCK과 END OF BLOCK 이름 맞추기', detail: '같은 줄에 놓을 설명과 필드는 BEGIN OF LINE과 END OF LINE 안에 둡니다.' },
            { step: '3', action: 'COMMENT 위치와 FOR FIELD 대상 확인하기', detail: '1(12)는 1열에서 12칸을 쓰는 뜻입니다. 설명 옆의 입력칸이 PA_CARR인지 확인합니다.' }
          ] },
          code('Selection Screen · Block 제목과 항공사 설명', `SELECTION-SCREEN BEGIN OF BLOCK b1 WITH FRAME TITLE text-001.
  SELECTION-SCREEN BEGIN OF LINE.
    SELECTION-SCREEN COMMENT 1(12) text-c01 FOR FIELD pa_carr.
    PARAMETERS pa_carr TYPE scarr-carrid.
  SELECTION-SCREEN END OF LINE.
SELECTION-SCREEN END OF BLOCK b1.`)
        ]
      },
      { tab: 'l1', badge: 'Lesson 1', page: 'p. 29', title: 'SELECTION-SCREEN ULINE · 입력 조건 사이 구분선',
        blocks: [
          text('Selection Screen에서 두 조건을 가로선으로 나눌 때는 두 선언 사이에 `SELECTION-SCREEN ULINE.`을 넣습니다. 아래 예제는 항공사와 항공편 번호 사이에 선을 긋습니다.'),
          { type: 'practice', title: 'Selection Screen에 구분선 그리기',
            planner: { phase: 'declare', stage: 2, groupPrefix: 'SELECTION-SCREEN',
              keywords: ['SELECTION-SCREEN ULINE', 'ULINE', '구분선', '가로선', '줄 긋기', '선 긋기', 'line'] },
            steps: [
              { step: '1', action: '구분할 입력칸 찾기', detail: 'REPORT 아래에서 앞뒤 입력칸의 선언을 찾습니다. 한 PARAMETERS 문에 묶여 있다면 두 문장으로 나눕니다.' },
              { step: '2', action: '구분선 넣기', detail: '앞쪽 선언의 마침표 다음 줄에 SELECTION-SCREEN ULINE.을 씁니다. BEGIN OF LINE과 END OF LINE 바깥에 둡니다.' },
              { step: '3', action: '구분선 위치 확인하기', detail: 'Activate 후 F8로 실행해 두 입력칸 사이에 가로선이 보이는지 확인합니다.' }
            ] },
          code('Selection Screen · 입력칸 사이에 가로선 넣기', `PARAMETERS pa_carr TYPE scarr-carrid.
SELECTION-SCREEN ULINE.
PARAMETERS pa_conn TYPE spfli-connid.`)
        ]
      },
      { tab: 'l1', badge: 'Lesson 1', page: 'p. 29', title: 'SELECTION-SCREEN BEGIN OF LINE · 한 줄 배치',
        blocks: [
          text('입력칸을 가로로 나란히 놓을 때는 첫 선언 위에 `SELECTION-SCREEN BEGIN OF LINE.`을 쓰고 마지막 선언 아래에서 `SELECTION-SCREEN END OF LINE.`으로 닫습니다. 이때 Selection Text는 자동으로 표시되지 않습니다. 설명이 필요하면 앞의 Block 예제처럼 `COMMENT … FOR FIELD`를 사용하세요.'),
          { type: 'practice', title: 'Selection Screen 입력칸을 같은 줄에 배치하기',
            planner: { phase: 'declare', stage: 2, groupPrefix: 'SELECTION-SCREEN',
              keywords: ['SELECTION-SCREEN BEGIN OF LINE', 'BEGIN OF LINE', 'SELECTION-SCREEN END OF LINE', 'END OF LINE', '같은 줄', '한 줄 배치', '한 줄에 배치', 'line'] },
            steps: [
              { step: '1', action: '같은 줄에 놓을 입력칸 정하기', detail: 'REPORT 아래에서 함께 놓을 항목의 선언을 표시할 순서대로 모읍니다. 이미 선언한 항목은 옮겨서 사용합니다.' },
              { step: '2', action: '한 줄 배치 시작하기', detail: '첫 항목 바로 위에 SELECTION-SCREEN BEGIN OF LINE.을 씁니다.' },
              { step: '3', action: '한 줄 배치 끝내기', detail: '마지막 항목 바로 아래에 SELECTION-SCREEN END OF LINE.을 씁니다.' },
              { step: '4', action: '한 줄 배치 확인하기', detail: 'Activate 후 F8로 실행해 항목이 원하는 순서대로 한 줄에 보이는지 확인합니다.' }
            ] },
          code('Selection Screen · 항공사와 항공편 번호를 같은 줄에 놓기', `SELECTION-SCREEN BEGIN OF LINE.
  PARAMETERS pa_carr TYPE scarr-carrid.
  PARAMETERS pa_conn TYPE spfli-connid.
SELECTION-SCREEN END OF LINE.`)
        ]
      },
      { tab: 'l2', badge: 'Lesson 2', page: 'p. 47', title: 'Selection Screen을 나누는 Subscreen · TABBED BLOCK',
        blocks: [
          text('조건을 한꺼번에 보기 어렵다면 항공사·항공편·비행일을 탭으로 나눕니다. Report의 기본 Selection Screen 1000에 `TABBED BLOCK`을 놓고 각 탭에 `AS SUBSCREEN`으로 선언한 화면을 연결합니다.'),
          { type: 'practice', title: 'Report에 탭 세 개 만들고 두 번째 탭부터 열기',
            planner: { phase: 'declare', stage: 2, groupPrefix: 'SELECTION-SCREEN', keywords: ['TABBED BLOCK', 'SELECTION-SCREEN TAB', 'Selection Screen 탭', 'Report 탭', 'AS SUBSCREEN'] },
            steps: [
            { step: '1', action: '입력 항목을 Subscreen별로 나누기', detail: '101은 항공사, 102는 항공편, 103은 비행일입니다. 각 화면을 END OF SCREEN으로 닫습니다.' },
            { step: '2', action: 'TABBED BLOCK에 세 탭을 선언하기', detail: 'FOR 5 LINES로 높이를 정하고 탭마다 USER-COMMAND와 DEFAULT SCREEN을 지정합니다.' },
            { step: '3', action: 'INITIALIZATION에서 제목과 첫 화면 지정하기', detail: '두 번째 탭이면 ACTIVETAB은 TAB2, DYNNR는 0102, PROG는 SY-REPID입니다.' },
            { step: '4', action: '다른 탭을 누른 뒤 입력값 확인하기', detail: '탭을 바꿨다가 돌아와도 앞서 입력한 값이 남고 선택한 탭이 열리는지 확인합니다.' }
          ] },
          code('Selection Screen · 탭 세 개와 기본 탭 지정', `REPORT zabap_f##_##.

SELECTION-SCREEN BEGIN OF SCREEN 101 AS SUBSCREEN.
  PARAMETERS pa_carr TYPE scarr-carrid.
SELECTION-SCREEN END OF SCREEN 101.
SELECTION-SCREEN BEGIN OF SCREEN 102 AS SUBSCREEN.
  PARAMETERS pa_conn TYPE spfli-connid.
SELECTION-SCREEN END OF SCREEN 102.
SELECTION-SCREEN BEGIN OF SCREEN 103 AS SUBSCREEN.
  PARAMETERS pa_date TYPE sflight-fldate.
SELECTION-SCREEN END OF SCREEN 103.

SELECTION-SCREEN BEGIN OF TABBED BLOCK tabs FOR 5 LINES.
  SELECTION-SCREEN TAB (10) tab1 USER-COMMAND comm1 DEFAULT SCREEN 101.
  SELECTION-SCREEN TAB (10) tab2 USER-COMMAND comm2 DEFAULT SCREEN 102.
  SELECTION-SCREEN TAB (10) tab3 USER-COMMAND comm3 DEFAULT SCREEN 103.
SELECTION-SCREEN END OF BLOCK tabs.

INITIALIZATION.
  tab1 = '항공사'.
  tab2 = '항공편'.
  tab3 = '비행일'.
  tabs-prog      = sy-repid.
  tabs-activetab = 'TAB2'.
  tabs-dynnr     = '0102'.

START-OF-SELECTION.
  WRITE: / pa_carr, pa_conn, pa_date.`),
          { type: 'callout', style: 'point', title: '필기 보완 · TAB2, COMM2, 0102는 어디에 쓸까요?',
            body: "`TAB2`는 탭의 이름, `COMM2`는 클릭할 때의 Function Code, `0102`는 표시할 Subscreen 번호입니다. [[bc410-06|Module Pool의 Tabstrip]]과 구분하세요. Report에서 `WITH FRAME TITLE`은 Block에 붙이고 탭 안의 화면은 `AS SUBSCREEN`으로 선언합니다." }
        ]
      },
      { tab: 'l3', badge: 'Lesson 3', page: 'p. 59', title: 'Input Check와 F1 · F4 요청 구분',
        blocks: [
          table(['사용자가 하는 일', '처리할 Event', 'Program에서 할 일'], [
            ['필드 설명이 필요해 F1을 누름', '`AT SELECTION-SCREEN ON HELP-REQUEST FOR so_carr-low.`', '항공사 코드에 어떤 값을 입력하는지 설명합니다.'],
            ['가능한 값을 보려고 F4를 누름', '`AT SELECTION-SCREEN ON VALUE-REQUEST FOR so_carr-low.`', '선택할 값을 보여주고 LOW에 돌려줍니다. HIGH에도 필요하면 `so_carr-high`용 Event를 따로 씁니다.'],
            ['값을 입력하고 실행함', '`AT SELECTION-SCREEN`', '입력한 조건이 업무 규칙에 맞는지 검사합니다. 잘못된 입력이면 `MESSAGE ... TYPE \'E\'`로 수정을 요청합니다.']
          ]),
          text('`PARAMETERS`는 변수 이름을 바로 씁니다. `SELECT-OPTIONS`의 F1·F4는 `-low`와 `-high` 중 요청을 받을 칸을 지정합니다. [[bc430-09|ABAP Dictionary의 Search Help]]가 요구사항에 맞으면 기본 F4를 그대로 쓸 수 있습니다.'),
          table(['값 목록은 어디서 오나요?', 'Function Module', '무엇을 넘기나요?'], [
            ['ABAP Dictionary 필드에 연결된 입력 도움말', '`F4IF_FIELD_VALUE_REQUEST`', "`TABNAME = 'SPFLI'`, `FIELDNAME = 'CARRID'`로 참조할 필드를 지정합니다."],
            ['Program에서 준비한 Internal Table', '`F4IF_INT_TABLE_VALUE_REQUEST`', "`VALUE_TAB`에 목록, `RETFIELD`에 돌려줄 필드 이름을 지정합니다. 행이 Structure라면 `VALUE_ORG = 'S'`를 사용합니다."]
          ]),
          { type: 'practice', title: 'F4로 항공사 목록을 열고 선택한 칸에 돌려주기',
            planner: { phase: 'check', stage: 4, groupPrefix: 'ON VALUE-REQUEST', keywords: ['F4', 'F4IF_INT_TABLE_VALUE_REQUEST', 'F4IF_FIELD_VALUE_REQUEST', 'VALUE-REQUEST', 'HELP-REQUEST', 'F1'] },
            steps: [
            { step: '1', action: 'LOW와 HIGH에 각각 ON VALUE-REQUEST 연결하기', detail: '어느 칸에서 F4를 눌렀는지에 따라 다른 필드 이름으로 같은 FORM을 호출합니다.' },
            { step: '2', action: '목록에서 돌려줄 필드 고르기', detail: 'SCARR에서 CARRID와 CARRNAME을 읽고 선택한 항공사의 CARRID만 돌려줍니다.' },
            { step: '3', action: 'DYNPROFIELD에 대문자로 대상 지정하기', detail: 'SO_CARR-LOW와 SO_CARR-HIGH에서 하나씩 선택해 반대쪽 값이 바뀌지 않는지 확인합니다.' }
          ] },
          code('F1 설명과 F4 항공사 목록 · LOW와 HIGH에 연결', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_carr,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
       END OF ts_carr.
DATA: gt_carr TYPE TABLE OF ts_carr,
      gv_carr TYPE scarr-carrid.
SELECT-OPTIONS so_carr FOR gv_carr.

AT SELECTION-SCREEN ON HELP-REQUEST FOR so_carr-low.
  MESSAGE '항공사 코드의 시작값을 입력하세요.' TYPE 'I'.

AT SELECTION-SCREEN ON VALUE-REQUEST FOR so_carr-low.
  PERFORM show_carr USING 'SO_CARR-LOW'.

AT SELECTION-SCREEN ON VALUE-REQUEST FOR so_carr-high.
  PERFORM show_carr USING 'SO_CARR-HIGH'.

FORM show_carr USING pv_field TYPE c.
  SELECT carrid carrname FROM scarr INTO TABLE gt_carr.
  CALL FUNCTION 'F4IF_INT_TABLE_VALUE_REQUEST'
    EXPORTING
      retfield    = 'CARRID'
      dynpprog    = sy-repid
      dynpnr      = sy-dynnr
      dynprofield = pv_field
      value_org   = 'S'
    TABLES
      value_tab   = gt_carr
    EXCEPTIONS
      parameter_error = 1
      no_values_found = 2
      OTHERS          = 3.
  IF sy-subrc <> 0.
    MESSAGE '항공사 목록을 표시할 수 없습니다.' TYPE 'I'.
  ENDIF.
ENDFORM.`),
          text('필기 보완 · 필드에 연결된 표준 도움말을 찾을 때는 [[sap-tcode-reference|SE37]]에서 `F4IF_FIELD_VALUE_REQUEST`를 검색합니다. Pattern으로 불러온 뒤 Interface의 필드명과 타입을 확인하세요. [[sap-gui-shortcuts|F1 · F4 단축키]]')
        ]
      },
      { tab: 'l4', badge: 'Lesson 4', page: 'p. 69', title: 'MODIF ID와 AT SELECTION-SCREEN OUTPUT',
        blocks: [
          text('`MODIF ID`는 입력칸을 같은 그룹으로 표시합니다. 필기 보완 예제로 항공편 상세 조건을 체크했을 때만 항공편 번호를 입력할 수 있게 해 봅니다.'),
          { type: 'practice', title: 'MODIF ID로 항공편 입력칸 켜고 끄기',
            planner: { phase: 'check', stage: 4, groupPrefix: 'AT SELECTION-SCREEN OUTPUT', keywords: ['MODIF ID', 'AT SELECTION-SCREEN OUTPUT', '입력칸 켜기', '입력칸 끄기', 'LOOP AT SCREEN', 'MODIFY SCREEN'] },
            steps: [
            { step: '1', action: '제어할 입력칸에 MODIF ID 연결하기', detail: '항공편 번호에 FLT를 지정하고 제어용 Checkbox는 그룹 밖에 둡니다.' },
            { step: '2', action: 'Checkbox에 USER-COMMAND 붙이기', detail: '선택을 바꿀 때 화면을 다시 그려야 입력 가능 여부도 바로 바뀝니다.' },
            { step: '3', action: 'AT SELECTION-SCREEN OUTPUT에서 그룹 찾아 변경하기', detail: 'SCREEN-GROUP1이 FLT인 항목만 SCREEN-INPUT을 바꾸고 MODIFY SCREEN으로 반영합니다.' }
          ] },
          code('MODIF ID · Checkbox로 항공편 입력 허용', `PARAMETERS: pa_more AS CHECKBOX USER-COMMAND more,
            pa_conn TYPE spfli-connid MODIF ID flt.

AT SELECTION-SCREEN OUTPUT.
  LOOP AT SCREEN.
    IF screen-group1 = 'FLT'.
      IF pa_more = 'X'.
        screen-input = '1'.
      ELSE.
        screen-input = '0'.
      ENDIF.
      MODIFY SCREEN.
    ENDIF.
  ENDLOOP.`),
          text('`screen-input = \'0\'`은 편집만 막습니다. 이미 입력된 값은 남을 수 있으므로 체크를 해제하면 조회 조건에서도 항공편 번호를 제외할지 정하세요. [[bc410-01|Module Pool에서 SCREEN 제어하기]]와 비교해 보세요.')
        ]
      },
      { tab: 'l4', badge: 'Lesson 4', page: 'p. 69', title: 'SELECTION-SCREEN PUSHBUTTON · SSCRFIELDS-UCOMM으로 입력칸 숨기기',
        blocks: [
          text('항공편 번호 칸이 보일 때 **숨기기**를 누르면 그 칸이 사라집니다. 버튼을 누른 시점에 어떤 동작을 할지 기록하고, Selection Screen을 다시 그릴 때 그 상태를 적용합니다.'),
          { type: 'flow', caption: 'Pushbutton을 한 번 누르면 일어나는 일', steps: [
            { badge: '1', title: 'USER-COMMAND hid', desc: '버튼의 Function Code는 HID입니다.' },
            { badge: '2', title: 'AT SELECTION-SCREEN', desc: '[[bc410-01|PAI의 OK_CODE]]처럼 SSCRFIELDS-UCOMM으로 명령을 구분합니다.' },
            { badge: '3', title: 'AT SELECTION-SCREEN OUTPUT', desc: 'PBO처럼 화면을 표시하기 직전에 SCREEN의 속성을 바꿉니다.' }
          ] },
          { type: 'practice', title: 'PUSHBUTTON으로 Selection Screen 입력칸 숨기기',
            planner: { phase: 'declare', stage: 2, groupPrefix: 'SELECTION-SCREEN', keywords: ['SELECTION-SCREEN PUSHBUTTON', 'PUSHBUTTON', 'SSCRFIELDS', 'SSCRFIELDS-UCOMM', 'USER-COMMAND HID', 'SCREEN-ACTIVE', '입력칸 숨기기', 'Selection Screen 버튼'] },
            steps: [
              { step: '1', action: 'SSCRFIELDS와 Pushbutton 선언하기', where: 'REPORT 아래 선언부', detail: 'TABLES sscrfields를 선언하고 1열부터 길이 15인 버튼에 USER-COMMAND hid를 지정하세요.', code: 'TABLES sscrfields.\nSELECTION-SCREEN PUSHBUTTON 1(15) btn USER-COMMAND hid.' },
              { step: '2', action: '버튼 문구 넣기', where: 'INITIALIZATION', detail: 'BTN에 처음 표시할 문구를 넣으세요. 버튼 이름 BTN과 Function Code HID의 역할을 구분하세요.', code: "btn = '숨기기'." },
              { step: '3', action: 'SSCRFIELDS-UCOMM으로 분기하기', where: 'AT SELECTION-SCREEN', detail: 'HID를 받으면 입력칸을 숨길 상태를 변수에 기록하세요. 다음 Enter에도 상태가 유지됩니다.', code: "CASE sscrfields-ucomm.\n  WHEN 'HID'.\n    gv_hide = 'X'.\nENDCASE." },
              { step: '4', action: '입력칸을 찾아 숨기기', where: 'AT SELECTION-SCREEN OUTPUT', detail: 'LOOP AT SCREEN 안에서 PA_CON을 찾고 SCREEN-ACTIVE를 0으로 바꾼 뒤 MODIFY SCREEN으로 반영하세요.' },
              { step: '5', action: 'SELECT-OPTIONS의 여러 요소 확인하기', where: 'Selection Screen → Debugger', detail: 'LOW와 HIGH의 SCREEN-NAME을 비교하세요. 함께 숨길 요소는 MODIF ID를 붙여 SCREEN-GROUP1으로 찾으세요.' }
            ] },
          text("**필기 보완** · 원문의 `WHEN 'ON'`을 버튼에 지정한 `USER-COMMAND hid`와 일치하도록 `WHEN 'HID'`로 맞췄습니다. `GV_HIDE`는 버튼을 누른 뒤의 상태를 기억하는 변수입니다."),
          code('PUSHBUTTON · HID로 PA_CON 숨기기', `REPORT zabap_f##_##.

TABLES sscrfields.
DATA gv_hide TYPE c LENGTH 1.
PARAMETERS pa_con TYPE spfli-connid.
SELECTION-SCREEN PUSHBUTTON 1(15) btn USER-COMMAND hid.

INITIALIZATION.
  btn = '숨기기'.

AT SELECTION-SCREEN.
  CASE sscrfields-ucomm.
    WHEN 'HID'.
      gv_hide = 'X'.
  ENDCASE.

AT SELECTION-SCREEN OUTPUT.
  IF gv_hide = 'X'.
    LOOP AT SCREEN.
      IF screen-name = 'PA_CON'.
        screen-active = '0'.
        MODIFY SCREEN.
      ENDIF.
    ENDLOOP.
  ENDIF.`),
          table(['어떤 항목을 숨길까요?', 'LOOP AT SCREEN 안에서 찾는 조건', '확인할 점'], [
            ['PARAMETERS 입력칸 하나', "`screen-name = 'PA_CON'`", '입력칸의 이름과 정확히 일치합니다. 설명 문구는 별도 요소입니다.'],
            ['SELECT-OPTIONS 이름을 포함한 요소', "`screen-name CS 'SO_CON'`", '`SO_CON-LOW`와 `SO_CON-HIGH` 등 이름에 SO_CON이 들어가는 요소를 찾습니다. 비슷한 이름도 일치할 수 있습니다.'],
            ['같은 MODIF ID를 지정한 요소', "`screen-group1 = 'CON'`", '함께 숨길 입력칸에 `MODIF ID con`을 지정하면 이름을 하나씩 비교할 필요가 없습니다.']
          ]),
          code('SELECT-OPTIONS · SCREEN-NAME과 MODIF ID로 입력칸 찾기', `" 위 예제에서 PARAMETERS 대신 선언
DATA gv_conn TYPE spfli-connid.
SELECT-OPTIONS so_con FOR gv_conn MODIF ID con.

" 위 예제의 LOOP AT SCREEN 구간 교체
LOOP AT SCREEN.
  IF screen-group1 = 'CON'.
* IF screen-name CS 'SO_CON'.
    screen-active = '0'.
    MODIFY SCREEN.
  ENDIF.
ENDLOOP.`),
          text("두 조건을 비교하려면 `IF screen-group1 = 'CON'.`을 주석 처리하고 다음 줄의 `*`를 지우세요. **필드를 숨겨도 입력값은 남습니다.** [[unit-07|실행 시점]]에 숨긴 항공편 번호가 [[abap-sql-guide|WHERE 조건]]에 남아도 되는지 확인하세요. 직접 만든 Screen의 입력 도움말은 [[bc410-04|POV와 F4 Help]]에서 확인할 수 있습니다.")
        ]
      }
    ], '12/15 · 12/16'
  );

  putBc405(3, 'SAP List Viewer (ALV) 생성', 'SAP List Viewer (ALV) Creation', 85,
    'Screen 0100의 Control Area에 Container와 ALV Grid를 연결하고, Column을 정하는 DDIC Structure와 화면에 표시할 행을 구분합니다.',
    ['SAP List Viewer (ALV) Creation', 'ALV Grid Control', 'Container Screen', 'Control Area', 'Container Control',
      'CL_GUI_CUSTOM_CONTAINER', 'CL_GUI_ALV_GRID', 'INIT_CONTROL_PROCESSING', 'MY_CONTROL_AREA',
      'CONTAINER_NAME', 'I_PARENT', 'go_container', 'go_alv_grid',
      'CREATE OBJECT', 'Instance Constructor', 'ABAP Objects Patterns', 'SET_TABLE_FOR_FIRST_DISPLAY', 'REFRESH_TABLE_DISPLAY', 'ALV Grid 갱신', 'I_STRUCTURE_NAME', 'IT_OUTTAB'],
    [
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 94', label: 'Container Screen 준비', desc: 'Screen 0100에 Custom Control을 배치하고 PBO에서 초기화할 MODULE 준비하기' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 115', label: 'ALV Grid 출력', desc: 'CREATE OBJECT로 Container와 Grid를 만들고 빈 ALV Grid의 Column 확인하기' }
    ],
    [
      { tab: 'l2', badge: 'Lesson 2', page: 'p. 94', title: 'Screen 0100 · Control Area와 Container Control',
        blocks: [
          text('[[bc405-02|Selection Screen]]에서 실행한 Report가 `CALL SCREEN 100.`으로 [[screen-program-structure|Screen 0100]]을 엽니다. 먼저 예약 내역을 표시할 영역을 만들고, PBO에서 그 자리에 ALV Grid를 연결합니다.'),
          { type: 'flow', caption: 'Screen 0100에서 ALV Grid가 보이기까지', steps: [
            { badge: '1', title: 'Control Area', desc: 'Layout에 Custom Control을 배치하고 Name에 `MY_CONTROL_AREA`를 입력합니다.' },
            { badge: '2', title: 'Container Control', desc: '`container_name`에 Layout의 Name을 전달합니다.' },
            { badge: '3', title: 'ALV Grid Control', desc: '`i_parent`에 방금 만든 Container를 전달합니다.' },
            { badge: '4', title: 'Data Display', desc: 'Column 기준과 표시할 행을 Grid에 전달합니다.' }
          ] },
          { type: 'practice', title: 'Screen 0100의 Control Area 준비',
            steps: [
              { step: '1', action: 'Layout에 Custom Control 배치', detail: 'Screen 0100의 Layout에서 영역을 드래그하고 더블클릭하세요. Name에 MY_CONTROL_AREA를 대문자로 입력하고 저장하세요.' },
              { step: '2', action: 'TOP Include에 전역 변수 선언', detail: '두 Reference Variable과 출력용 Internal Table을 선언하세요. TYPE REF TO는 생성한 Object의 참조를 담을 변수를 준비합니다.' },
              { step: '3', action: 'Flow Logic의 PBO에 MODULE 추가', detail: 'PROCESS BEFORE OUTPUT 아래에 MODULE init_control_processing.을 추가하고 이름을 더블클릭해 O01 Include에 생성하세요.' }
            ]
          },
          code('TOP Include · Container와 ALV Grid의 Reference Variable', `DATA: go_container TYPE REF TO cl_gui_custom_container,
      go_alv_grid  TYPE REF TO cl_gui_alv_grid.

DATA gt_books TYPE STANDARD TABLE OF sbook.`),
          code('Screen 0100 · PBO에서 INIT_CONTROL_PROCESSING 호출', 'MODULE init_control_processing.'),
          text('[[bc410-01|Layout과 Flow Logic]]에서 만든 영역의 Name과 다음 단계의 `container_name`이 일치해야 합니다. [[unit-05|Internal Table]]인 `gt_books`에는 아직 행이 없습니다.')
        ]
      },
      { tab: 'l3', badge: 'Lesson 3', page: 'p. 115', title: 'ALV Grid Control · CREATE OBJECT와 SET_TABLE_FOR_FIRST_DISPLAY',
        blocks: [
          text('[[unit-04|Instance Method]] 중 **Instance Constructor**는 `CREATE OBJECT`로 Object를 생성할 때 자동으로 실행됩니다. 여기서는 Constructor를 `CALL METHOD`로 직접 호출하지 않습니다. Constructor의 `IMPORTING` Parameter에는 생성하는 쪽에서 `EXPORTING`으로 값을 넘깁니다. 선언된 예외는 `EXCEPTIONS`로 처리할 수 있습니다.'),
          { type: 'practice', title: 'ALV Grid Control 최초 표시',
            steps: [
              { step: '1', action: 'O01에서 Create Object 선택', detail: 'MODULE init_control_processing OUTPUT 안에 커서를 두고 Pattern → ABAP Objects Patterns → Create Object를 선택하세요.' },
              { step: '2', action: 'Container 생성', detail: 'go_container를 생성할 때 CONTAINER_NAME에 Layout의 Custom Control 이름을 넣으세요.' },
              { step: '3', action: 'ALV Grid 생성', detail: 'go_alv_grid를 생성할 때 I_PARENT에 방금 만든 go_container를 넘기세요.' },
              { step: '4', action: 'SET_TABLE_FOR_FIRST_DISPLAY 호출', detail: 'DDIC Structure 이름과 출력용 Internal Table을 연결하세요. Activate 후 F8로 실행해 Column 제목을 확인하세요.' }
            ]
          },
          table(['Parameter', '수업 예제', '결정하는 내용'], [
            ['`CONTAINER_NAME`', "`'MY_CONTROL_AREA'`", '`go_container`를 연결할 Screen 0100의 Custom Control 이름입니다. Layout의 Name과 같아야 합니다.'],
            ['`I_PARENT`', '`go_container`', '`go_alv_grid`를 표시할 부모 Container입니다.'],
            ['`I_STRUCTURE_NAME`', "`'SBOOK'`", '[[bc430-02|ABAP Dictionary]]의 필드 정의를 읽어 Column을 구성합니다.'],
            ['`IT_OUTTAB`', '`gt_books`', '실제로 표시할 행을 담은 전역 Internal Table입니다. 비어 있으면 Column만 보입니다.']
          ]),
          code('O01 Include · Container와 ALV Grid 생성 후 최초 표시', `MODULE init_control_processing OUTPUT.
  IF go_container IS INITIAL.
    CREATE OBJECT go_container
      EXPORTING
        container_name = 'MY_CONTROL_AREA'
      EXCEPTIONS
        OTHERS         = 1.
    IF sy-subrc <> 0.
      MESSAGE 'Check MY_CONTROL_AREA' TYPE 'S' DISPLAY LIKE 'E'.
      LEAVE TO SCREEN 0.
    ENDIF.

    CREATE OBJECT go_alv_grid
      EXPORTING
        i_parent = go_container
      EXCEPTIONS
        OTHERS   = 1.
    IF sy-subrc <> 0.
      MESSAGE 'Check ALV Grid' TYPE 'S' DISPLAY LIKE 'E'.
      LEAVE TO SCREEN 0.
    ENDIF.

    CALL METHOD go_alv_grid->set_table_for_first_display
      EXPORTING
        i_structure_name = 'SBOOK'
      CHANGING
        it_outtab        = gt_books.
  ENDIF.
ENDMODULE.`),
          { type: 'callout', style: 'point', title: '12/16 · 여기까지가 틀 만들기',
            body: '`SBOOK`을 지정해도 DB에서 예약을 읽어 오지는 않습니다. 이번 단계에서는 빈 Grid와 Column을 확인하세요. 다음 주제인 데이터 삽입은 [[abap-thinking-flow|Report Program의 데이터 삽입]]에서 따로 살펴볼 수 있습니다.' },
          text('`IF go_container IS INITIAL.` 안에서 `go_container`와 `go_alv_grid`를 생성하면 PBO가 반복돼도 두 Object를 한 번만 만듭니다. 각 `CREATE OBJECT` 직후 [[unit-03|sy-subrc]]를 확인하세요.',
            '코드플래너와 파운데이션의 `init_alv`가 여기서 작성한 `init_control_processing`과 같은 역할을 합니다. PBO에는 둘 중 하나만 연결하세요.',
            '파운데이션의 O01 Include에서는 첫 PBO에 `SET_TABLE_FOR_FIRST_DISPLAY`로 Grid를 표시합니다. 열 순서나 이름을 바꾸려면 이때 [[bc405-04|IT_FIELDCATALOG]]를 함께 전달합니다. 이후 PBO에서 `REFRESH_TABLE_DISPLAY`는 같은 [[unit-05|Internal Table]]의 변경 내용을 Grid에 반영합니다. DB에서 다시 읽으려면 갱신 전에 [[unit-06|SELECT]]를 실행하세요.')
        ]
      }
    ], '12/16'
  );

  putBc405(4, 'ALV Design', 'ALV Design', 143,
    'ALV Grid의 Layout과 Sort를 정하고 예약별 신호등과 색상을 표시합니다. Toolbar 버튼은 필요에 따라 숨기고, Field Catalog에서 열 순서와 표시 방식을 정합니다.',
    ['ALV Design', 'ALV Layout Variant', 'Field Catalog', 'IS_VARIANT', 'I_SAVE', 'DISVARIANT', 'IS_LAYOUT', 'LVC_S_LAYO',
      'EXCP_FNAME', 'IT_SORT', 'LVC_T_SORT', 'INFO_FNAME', 'CTAB_FNAME', 'LVC_T_SCOL', 'ALV 신호등', 'ALV 행 색상',
      'ALV Cell Color', 'IT_TOOLBAR_EXCLUDING', 'MC_FC_SUM', 'ALV Toolbar 숨기기',
      'SET_SORT', 'SET_EXCLUDE_FUNTIONS', 'SET_EXCLUDE_FUNCTIONS', 'MC_FC_EXCL_ALL', 'EXCP_LED', 'Booking Lists',
      'Fieldcatalog', '필드 카탈로그', 'LVC_T_FCAT', 'LVC_S_FCAT', 'GT_FCAT', 'LS_FCAT', 'IT_FIELDCATALOG',
      'SET_FIELDCATALOG', 'LVC_FIELDCATALOG_MERGE', 'CT_FIELDCAT', 'REF_TABLE', 'REF_FIELD', 'COL_POS', 'COLTEXT',
      'NO_OUT', 'HOTSPOT', 'HOTSPOT_CLICK', 'SET HANDLER', 'TELNO', 'CANC_ICON'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 144', label: 'Layout Variant', desc: '저장된 모양을 불러오고 본인 전용·공용 저장 범위를 정합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 153', label: 'ALV Layout 변경', desc: '출력용 필드를 준비하고 Layout과 Sort 기준을 정합니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 158', label: 'ALV Appearance 조정', desc: '예약별 신호등·행·Cell 색상을 지정하고 Toolbar 버튼을 숨깁니다.' },
      { id: 'l4', kind: 'lesson', badge: 'L4', page: 'p. 173', label: 'Field Catalog 제어', desc: '열 속성을 직접 지정하거나 Global Structure에서 가져옵니다. NAME을 클릭했을 때의 동작도 연결합니다.' }
    ],
    [
      { tab: 'l1', badge: 'Lesson 1', page: 'p. 144', title: 'Layout Variant · IS_VARIANT와 I_SAVE로 저장 범위 정하기',
        blocks: [
          text('[[bc405-03|Screen 0100에 만든 ALV Grid]]에 예약 목록을 표시해 봅시다. 먼저 어떤 모양을 다시 불러올지 정하고, 예약마다 달라지는 신호등과 색상을 채웁니다. 첫 PBO에서 설정과 데이터를 함께 전달합니다.'),
          { type: 'callout', style: 'tip', title: '12/17 필기 보충',
            body: '비어 있던 설정과 색상표는 SAP Help 기준으로 채웠습니다. 아래의 취소·예약 조건, 정렬 순서, 합계 버튼은 동작을 확인하기 위한 연습 예시입니다.' },
          table(['바꾸고 싶은 것', '어디에서 준비할까?', '최초 표시할 때 넘길 값'], [
            ['저장해 둔 Column 배치 불러오기', 'Selection Screen에서 이름을 받고 O01에서 Program 지정', '`IS_VARIANT` · `I_SAVE`'],
            ['Column 너비와 신호등 위치 정하기', 'F01 · `set_layout`', '`IS_LAYOUT`'],
            ['예약 한 건마다 신호등과 색상 다르게 표시하기', '조회 직후 F01 · `set_appearance`의 [[unit-05|LOOP]]', '`IT_OUTTAB`의 각 행'],
            ['처음 보이는 순서 정하기', 'F01 · `set_sorting`', '`IT_SORT`'],
            ['특정 버튼만 숨기기', 'O01 · Grid를 만든 직후', '`IT_TOOLBAR_EXCLUDING`']
          ]),
          text('`pa_vari`에는 저장된 Layout 이름을 그대로 입력합니다. 예를 들어 `/BOOK`으로 저장했다면 `/BOOK`을 입력하세요. `gs_variant-report`에는 Program 이름을, `gs_variant-variant`에는 입력받은 이름을 넣습니다. [[bc405-02|Selection Screen]]의 입력 조건을 저장하는 Variant와 구분하세요.'),
          table(['I_SAVE', '저장할 수 있는 Layout'], [
            ['`SPACE`', '저장할 수 없습니다. IS_VARIANT를 넘기면 기존 Layout을 선택할 수 있습니다.'],
            ["`'U'`", '본인 전용'],
            ["`'X'`", '공용'],
            ["`'A'`", '본인 전용과 공용 모두']
          ]),
          text('실제로 저장할 수 있는 범위는 사용자 권한에도 달려 있습니다. 이름을 입력하지 않아도 `I_DEFAULT`가 허용되고 저장된 기본 Layout이 있으면 그 설정이 적용될 수 있습니다.')
        ]
      },
      { tab: 'l2', badge: 'Lesson 2', page: 'p. 153', title: 'IS_LAYOUT과 EXCP_FNAME · 신호등은 어느 필드에서 읽을까?',
        blocks: [
          { type: 'callout', style: 'point', title: '필드 이름은 한 번, 필드 값은 예약마다',
            body: "`EXCP_FNAME`은 ALV에서 정한 설정 이름이고, `LIGHT`는 출력 행에 직접 만든 필드입니다. `gs_layout-excp_fname = 'LIGHT'`로 두 곳을 연결합니다. `gs_booking-light = '1'`은 지금 처리 중인 예약에 빨간 신호등을 켭니다." },
          text('[[bc405-03|TOP Include]]에서 `go_container`와 `go_alv_grid` 선언은 유지하고 `DATA gt_books TYPE STANDARD TABLE OF sbook.` 한 줄을 아래 코드로 교체하세요. 기존에 선언을 한 문장으로 묶었다면 `go_alv_grid` 선언 끝의 쉼표를 마침표로 바꾸세요. `INCLUDE TYPE sbook`으로 기존 예약 필드를 가져온 뒤 표시용 필드 세 개를 추가합니다. DB Table은 그대로입니다.'),
          code('TOP Include · SBOOK에 표시용 필드와 ALV 설정 추가', `TYPES: BEGIN OF ts_booking.
         INCLUDE TYPE sbook.
TYPES:   light TYPE c LENGTH 1,
         color TYPE c LENGTH 4,
         ctab  TYPE lvc_t_scol,
       END OF ts_booking.

DATA: gt_books   TYPE STANDARD TABLE OF ts_booking,
      gs_booking LIKE LINE OF gt_books,
      gs_variant TYPE disvariant,
      gs_layout  TYPE lvc_s_layo,
      gt_sort    TYPE lvc_t_sort,
      gt_exclude TYPE ui_functions.

PARAMETERS pa_vari TYPE disvariant-variant.`),
          table(['gs_layout에서 지정', 'gt_books 한 행에서 읽기', '담는 값'], [
            ['`EXCP_FNAME`', '`LIGHT`', '신호등 번호 한 자리 · 1 빨강, 2 노랑, 3 초록'],
            ['`INFO_FNAME`', '`COLOR`', '행 색상 코드 네 자리'],
            ['`CTAB_FNAME`', '`CTAB`', '여러 Cell의 색상 목록 · 행 안에 [[unit-05|Internal Table]]이 들어가는 Deep Structure']
          ]),
          code('F01 Include · SET_LAYOUT에서 표시용 필드 연결', `FORM set_layout.
  CLEAR gs_layout.
  gs_layout-zebra      = 'X'.
  gs_layout-cwidth_opt = 'X'.
  gs_layout-excp_fname = 'LIGHT'.
  gs_layout-info_fname = 'COLOR'.
  gs_layout-ctab_fname = 'CTAB'.
ENDFORM.`),
          text('`ZEBRA`는 한 줄씩 번갈아 배경을 구분하고 `CWIDTH_OPT`는 Column 너비를 자동으로 맞춥니다. `_FNAME`에는 실제 출력 행의 필드 이름을 대문자로 적습니다.'),
          code('Report · 조회와 표시값 준비 후 Screen 0100 호출', `START-OF-SELECTION.
  PERFORM get_data.
  PERFORM set_appearance.
  CALL SCREEN 0100.`),
          text('이미 `get_data`가 있다면 조회 결과가 `gt_books`에 들어오는지만 확인하세요. 빈 Grid에서 연습할 때는 아래처럼 [[abap-sql-guide|Classic Open SQL]]로 예약을 최대 100건 읽습니다. `set_appearance`는 아래 Lesson 3에서 작성합니다.'),
          code('F01 Include · SBOOK에서 예약 읽기', `FORM get_data.
  SELECT * FROM sbook
    INTO CORRESPONDING FIELDS OF TABLE gt_books
    UP TO 100 ROWS
    ORDER BY PRIMARY KEY.
ENDFORM.`)
        ]
      },
      { tab: 'l2', badge: 'Lesson 2', page: 'p. 153', title: 'IT_SORT · 항공사별로 최근 비행일부터 정렬하기',
        blocks: [
          text('파운데이션의 `SET_SORT`에는 과제에 맞는 두 필드를 대문자로 넣으세요. 첫 필드는 오름차순, 첫 값이 같으면 두 번째 필드는 내림차순입니다. 아래 예제는 항공사와 비행일을 사용합니다.'),
          text('예를 들어 AA 항공편 두 건과 LH 항공편 한 건이 있다면 AA를 먼저 모으고, 그 안에서 `FLDATE`가 더 늦은 예약부터 보여 줍니다. `SPOS`는 기준을 적용하는 순서이고 `FIELDNAME`은 정렬할 Column입니다.'),
          code('F01 Include · SET_SORTING에서 두 정렬 기준 설정', `FORM set_sorting.
  DATA ls_sort TYPE lvc_s_sort.
  CLEAR gt_sort.

  ls_sort-spos      = 1.
  ls_sort-fieldname = 'CARRID'.
  ls_sort-up        = 'X'.
  APPEND ls_sort TO gt_sort.

  CLEAR ls_sort.
  ls_sort-spos      = 2.
  ls_sort-fieldname = 'FLDATE'.
  ls_sort-down      = 'X'.
  APPEND ls_sort TO gt_sort.
ENDFORM.`),
          text('첫 기준은 `UP`으로 오름차순, 두 번째는 `DOWN`으로 내림차순입니다. `CLEAR ls_sort`로 앞의 UP을 지우고 두 번째 기준을 넣습니다. `gt_sort`는 Grid에 보여 줄 순서를 담습니다. DB에서 어떤 예약을 읽을지는 [[unit-06|SELECT]]에서 정합니다.')
        ]
      },
      { tab: 'l3', badge: 'Lesson 3', page: 'p. 158', title: 'INFO_FNAME과 CTAB_FNAME · 행 전체와 Cell 색상 구분하기',
        blocks: [
          text('파운데이션의 [[sap-gui-programs|ZBC405_PROCESS]]에서는 `GET_DATA`에서 과제의 숫자 필드와 기준값에 따라 `LIGHT`를 채웁니다. `SET_LAYOUT`에서 `EXCP_LED`를 켜고 행 색상은 `COLOR`, Cell 색상은 `ITAB_COL`에 연결합니다.'),
          { type: 'practice', title: 'ALV Grid에 신호등과 색상 적용하기',
            planner: {phase: 'display', stage: 8, groupPrefix: 'ALV · 출력', keywords: ['ALV Grid 색상', 'ALV Design', '신호등', '행 색상', 'Cell Color', 'CTAB_FNAME', 'INFO_FNAME', 'EXCP_FNAME']},
            steps: [
              { step: '1', action: 'TOP Include에서 표시용 필드 추가', detail: 'SBOOK에 LIGHT, COLOR, CTAB을 붙인 ts_booking으로 gt_books와 gs_booking을 선언하세요.' },
              { step: '2', action: '조회 후 예약 한 건씩 표시값 지정', detail: 'F01의 set_appearance에서 LOOP로 한 행씩 읽고 조건에 맞게 채운 다음 MODIFY로 반영하세요.' },
              { step: '3', action: 'F01에서 필드 이름 연결', detail: 'set_layout에서 신호등은 LIGHT, 행은 COLOR, Cell은 CTAB에서 읽도록 지정하세요.' },
              { step: '4', action: '첫 PBO에서 설정과 예약 목록 전달', detail: 'O01에서 IS_LAYOUT과 IT_OUTTAB을 넘기세요. 실행 후 취소된 예약 한 건과 취소되지 않은 예약 한 건을 비교하세요.' }
            ]
          },
          table(['연습 조건', '신호등', '색을 넣을 곳'], [
            ['CANCELLED가 X', '1 · 빨강', '행에 `C610`'],
            ['취소되지 않았고 RESERVED가 X', '2 · 노랑', 'RESERVED 한 칸만 노랑'],
            ['나머지', '3 · 초록', '추가 색상 없음']
          ]),
          code('F01 Include · SET_APPEARANCE에서 신호등과 색상 지정', `FORM set_appearance.
  DATA ls_cell TYPE lvc_s_scol.

  LOOP AT gt_books INTO gs_booking.
    CLEAR: gs_booking-light, gs_booking-color,
           gs_booking-ctab, ls_cell.

    IF gs_booking-cancelled = 'X'.
      gs_booking-light = '1'.
      gs_booking-color = 'C610'.
    ELSEIF gs_booking-reserved = 'X'.
      gs_booking-light  = '2'.
      ls_cell-fname     = 'RESERVED'.
      ls_cell-color-col = 3.
      ls_cell-color-int = 1.
      ls_cell-color-inv = 0.
      APPEND ls_cell TO gs_booking-ctab.
    ELSE.
      gs_booking-light = '3'.
    ENDIF.

    MODIFY gt_books FROM gs_booking
      TRANSPORTING light color ctab.
  ENDLOOP.
ENDFORM.`),
          text('`LOOP ... INTO`로 읽은 [[unit-05|Work Area]]는 한 행의 복사본입니다. `APPEND`는 그 예약의 색상 목록에 한 건을 넣고, `MODIFY ... TRANSPORTING`은 바꾼 세 필드를 출력 행에 반영합니다. 다시 실행할 때 색이 남지 않도록 매번 표시용 필드를 비웁니다.',
            '`ls_cell-fname`은 색칠할 Column입니다. 비우면 행 전체에 적용됩니다. 여러 칸을 칠하려면 같은 예약 안에서 `ls_cell`을 비우고 다른 Column과 색을 넣어 다시 APPEND하세요. Key Column의 기본색을 바꾸려면 해당 항목에 `ls_cell-nokeycol = \'X\'`를 설정합니다.'),
          { type: 'callout', style: 'point', title: '빨강은 신호등에서 1, 색상표에서 6',
            body: "`'C' && '6' && '1' && '0'`은 `C610`입니다. C 뒤의 세 자리는 색 번호, 강조, 반전 순서입니다. Cell에서는 각각 `COLOR-COL`, `COLOR-INT`, `COLOR-INV`에 넣습니다. 강조와 반전은 1이면 켜지고 0이면 꺼집니다." },
          table(['번호', '상수명', 'ALV 대표색'], [
            ['0', '`COL_BACKGROUND`', 'GUI 테마'],
            ['1', '`COL_HEADING`', 'Gray Blue'],
            ['2', '`COL_NORMAL`', 'Light Gray'],
            ['3', '`COL_TOTAL`', 'Yellow'],
            ['4', '`COL_KEY`', 'Blue Green'],
            ['5', '`COL_POSITIVE`', 'Green'],
            ['6', '`COL_NEGATIVE`', 'Red'],
            ['7', '`COL_GROUP`', 'Orange']
          ]),
          text('3~7번은 ALV 색상표로 보충했습니다. SAP GUI 테마에 따라 실제 색이 다르게 보일 수 있습니다.')
        ]
      },
      { tab: 'l3', badge: 'Lesson 3', page: 'p. 158', title: 'IT_TOOLBAR_EXCLUDING · 합계 버튼을 숨기고 Grid에 연결하기',
        blocks: [
          text('파운데이션의 `SET_EXCLUDE_FUNTIONS`는 `MC_FC_EXCL_ALL`을 `GT_UIFUNC`에 추가합니다. 특정 버튼만 숨기려면 이 줄을 주석 처리한 뒤 필요한 기능만 추가하세요.'),
          text('[[sap-tcode-reference|SE24]]에서 `CL_GUI_ALV_GRID`의 `MC_FC_*` 상수를 찾아 숨길 기능마다 `gt_exclude`에 추가하세요. 여기서는 `MC_FC_SUM`으로 합계 버튼만 숨깁니다.',
            '[[bc405-03|CREATE OBJECT]]로 `go_alv_grid`를 만든 다음 기존 `SET_TABLE_FOR_FIRST_DISPLAY` 호출 부분을 아래 코드로 교체하세요. `IF go_container IS INITIAL.` 안에서 한 번 실행합니다.'),
          code('O01 Include · 최초 표시할 때 ALV Design 설정 전달', `gs_variant-report  = sy-cprog.
gs_variant-variant = pa_vari.
PERFORM set_layout.
PERFORM set_sorting.

CLEAR gt_exclude.
APPEND cl_gui_alv_grid=>mc_fc_sum TO gt_exclude.

CALL METHOD go_alv_grid->set_table_for_first_display
  EXPORTING
    i_structure_name     = 'SBOOK'
    is_variant           = gs_variant
    i_save               = 'A'
    is_layout            = gs_layout
    it_toolbar_excluding = gt_exclude
  CHANGING
    it_outtab            = gt_books
    it_sort              = gt_sort
  EXCEPTIONS
    invalid_parameter_combination = 1
    program_error                 = 2
    too_many_lines                = 3
    OTHERS                        = 4.
IF sy-subrc <> 0.
  MESSAGE 'ALV Grid 표시 실패' TYPE 'S' DISPLAY LIKE 'E'.
  LEAVE TO SCREEN 0.
ENDIF.`),
          text('조회한 예약 수와 표시 행 수를 먼저 비교합니다. 색이 보이지 않으면 `MODIFY` 직후의 행과 `gs_layout`의 필드 이름을, 정렬이 다르면 적용된 Layout Variant를 확인하세요. [[abap-error-guide|ALV Grid 표시 오류]]에서도 확인 순서를 볼 수 있습니다.')
        ]
      },
      { tab: 'l4', badge: 'Lesson 4', page: 'p. 173', title: 'Field Catalog 직접 만들기',
        blocks: [
          text('**어떤 열을 어떻게 보여줄까요?** `Booking Lists`에서 예약 한 건은 `GT_DATA` 한 행입니다. 고객 이름을 어느 위치에 표시하고 클릭할 수 있게 할지는 `GT_FCAT`의 `NAME` 한 행에 적습니다. Grid 전체의 제목과 줄무늬는 [[bc405-04|IS_LAYOUT]]에서 정합니다.'),
          table(['출력할 내용', '첫 PBO에서 준비할 것'], [
            ['기존 [[bc430-02|Global Structure]]의 필드를 그대로 표시', '[[bc405-03|SET_TABLE_FOR_FIRST_DISPLAY]]에 `I_STRUCTURE_NAME`을 지정합니다.'],
            ['SBOOK에 고객 정보를 더하고 일부 열만 변경', '`I_STRUCTURE_NAME`에 `SBOOK`을 지정하고 추가하거나 바꿀 열을 `IT_FIELDCATALOG`로 넘깁니다.'],
            ['기존 열 목록을 먼저 받아 수정', '[[bc405-04|Global Structure로 Field Catalog 만들기]]를 따라 전체 목록을 만든 뒤 수정합니다.']
          ]),
          { type: 'practice', title: 'Field Catalog 직접 만들기',
            planner: {phase: 'display', stage: 8, groupPrefix: 'ALV · 출력', keywords: ['Field Catalog', 'GT_FCAT', 'IT_FIELDCATALOG', 'SET_FIELDCATALOG', 'LVC_T_FCAT', 'LVC_S_FCAT', 'FIELDNAME', 'REF_TABLE', 'REF_FIELD', 'COL_POS', 'NO_OUT', 'ALV 칼럼 순서', 'ALV 열 순서', 'ALV 칼럼 숨기기', 'ALV 열 숨기기', 'ALV 열을 숨기고 싶어', 'ALV 칼럼을 숨기고 싶어', 'ALV 열 순서를 바꾸기', 'TELNO', 'CANC_ICON']},
            steps: [
              {step: '1', action: 'GT_FCAT과 출력 필드 선언', where: 'TOP Include', detail: '`DATA gt_fcat TYPE lvc_t_fcat.`을 선언합니다. `GT_DATA`의 행에는 `SBOOK`과 추가 필드 `NAME`, `TELNO`, `CANC_ICON`, `LIGHT`가 있어야 합니다.'},
              {step: '2', action: '열마다 LS_FCAT을 채워 APPEND', where: 'F01 Include · SET_FIELDCATALOG', detail: '`FIELDNAME`에 출력 필드명을 적습니다. 새 열을 만들기 전에 [[unit-05|Work Area]]를 CLEAR해서 이전 열의 HOTSPOT 같은 설정이 따라오지 않게 합니다.'},
              {step: '3', action: '첫 화면에 IT_FIELDCATALOG 연결', where: 'O01 Include · INIT_ALV', detail: 'Grid 생성 후 `PERFORM set_fieldcatalog.`을 실행합니다. 최초 표시 Method의 CHANGING에서 `IT_OUTTAB`과 `IT_FIELDCATALOG`를 함께 전달합니다.'}
            ] },
          code('F01 Include · NAME과 TELNO의 Field Catalog', `FORM set_fieldcatalog.
  DATA ls_fcat TYPE lvc_s_fcat.
  CLEAR gt_fcat.

  ls_fcat-fieldname = 'NAME'.
  ls_fcat-ref_table = 'SCUSTOM'.
  ls_fcat-hotspot   = 'X'.
  ls_fcat-col_pos   = 7.
  APPEND ls_fcat TO gt_fcat.

  CLEAR ls_fcat.
  ls_fcat-fieldname = 'TELNO'.
  ls_fcat-ref_table = 'SCUSTOM'.
  ls_fcat-ref_field = 'TELEPHONE'. "출력 필드와 DDIC 필드의 이름이 다름
  ls_fcat-col_pos   = 8.
  APPEND ls_fcat TO gt_fcat.
ENDFORM.`),
          text('`REF_TABLE`과 `REF_FIELD`는 열의 DDIC 정보를 참조합니다. 전화번호는 조회한 고객의 `TELEPHONE`을 `GS_DATA-TELNO`에 넣고 [[unit-05|MODIFY]]로 `GT_DATA`에 반영하세요. 고객 정보가 비었다면 먼저 [[unit-05|READ TABLE]] 직후의 `sy-subrc`를 확인하세요.'),
          table(['Booking Lists 열', 'Field Catalog 설정', '화면에서 확인할 점'], [
            ['NAME', '`HOTSPOT = X` · `COL_POS = 7`', '이름만 클릭할 수 있나요? 클릭 동작은 [[bc405-04|NAME 클릭 처리하기]]에서 연결합니다.'],
            ['TELNO', '`REF_TABLE = SCUSTOM` · `REF_FIELD = TELEPHONE` · `COL_POS = 8`', '기본 순서에서 이름 뒤에 전화번호가 보이나요? 저장한 Layout Variant도 확인하세요.'],
            ['CANC_ICON', '`ICON = X` · `COLTEXT = CANCELLED` · `COL_POS = 15`', '취소된 예약에 [[bc410-03|Status Icon]] 값이 들어 있나요?'],
            ['CANCELLED', '`NO_OUT = X`', '첫 화면에서는 숨겨지고 Layout에서 다시 선택할 수 있나요?'],
            ['LIGHT', '`COLTEXT = Status`', '신호등을 쓰려면 [[bc405-04|EXCP_FNAME]]에 `LIGHT`를 지정하고 각 행에 값을 채웠나요?']
          ]),
          code('O01 Include · IT_FIELDCATALOG와 IT_OUTTAB 연결', `PERFORM set_fieldcatalog.
CALL METHOD go_alv_grid->set_table_for_first_display
  EXPORTING
    i_structure_name = 'SBOOK'
  CHANGING
    it_outtab        = gt_data
    it_fieldcatalog  = gt_fcat.`),
          text('위 코드는 두 열을 추가하는 부분만 보여 줍니다. 파운데이션의 [[sap-gui-programs|ZBC405_PROCESS]] 예제에서는 다섯 열을 담은 FORM을 복사하고 `PERFORM set_fieldcatalog.`과 `IT_FIELDCATALOG`의 주석을 함께 해제하세요. 기존 최초 표시 호출과 예외 처리는 유지합니다.')
        ]
      },
      { tab: 'l4', badge: 'Lesson 4', page: 'p. 173', title: 'Global Structure로 Field Catalog 만들기',
        blocks: [
          text('**이미 있는 열에서 제목 하나만 바꾸려면?** 이번 예제는 `BC400_S_FLIGHT`의 `CARRID`를 `Airline`으로 표시합니다. [[unit-04|Function Module]]로 열 목록을 받고 해당 행만 바꿉니다. 항공편 데이터는 따로 조회해 둡니다.'),
          { type: 'practice', title: 'Global Structure로 Field Catalog 만들기',
            planner: {phase: 'display', stage: 8, groupPrefix: 'ALV · 출력', keywords: ['LVC_FIELDCATALOG_MERGE', 'CT_FIELDCAT', 'DDIC에서 Field Catalog 만들기', 'Global Structure로 Field Catalog 만들기', 'ALV 열 제목 바꾸기', 'ALV 열 제목을 바꾸고 싶어', 'COLTEXT']},
            steps: [
              {step: '1', action: '출력 행과 Global Structure 비교', where: 'SE11 · TOP Include', detail: '[[sap-tcode-reference|SE11]]에서 `BC400_S_FLIGHT`에 `CARRID`가 있는지 봅니다. `GT_DATA`는 이 Structure를 행 타입으로 쓰고 `GT_FCAT`은 `LVC_T_FCAT`으로 선언합니다.'},
              {step: '2', action: 'LVC_FIELDCATALOG_MERGE 실행', where: 'F01 Include', detail: '[[sap-tcode-reference|SE37]]에서 Interface를 확인합니다. `I_STRUCTURE_NAME`에 활성화된 DDIC 이름을 주고 `CT_FIELDCAT`으로 결과를 받습니다. 실패 시 최초 표시를 중단합니다.'},
              {step: '3', action: '기존 열을 READ TABLE로 찾아 MODIFY', where: 'F01 Include · MERGE 성공 후', detail: '`FIELDNAME`으로 찾아 성공한 행의 `COLTEXT`만 [[unit-05|MODIFY]]합니다. 이미 있는 열을 또 APPEND하면 중복됩니다.'},
              {step: '4', action: '완성한 GT_FCAT 전달', where: 'O01 Include · 첫 PBO', detail: '아래 FORM을 호출하고 `CHANGING`에 `it_outtab = gt_data`와 `it_fieldcatalog = gt_fcat`을 넣습니다. 전체 목록을 만들었으므로 Grid 호출에서 `I_STRUCTURE_NAME`은 생략합니다.'}
            ] },
          code('F01 Include · LVC_FIELDCATALOG_MERGE로 CARRID 제목 바꾸기', `FORM set_fieldcatalog.
  DATA ls_fcat TYPE lvc_s_fcat.
  CLEAR gt_fcat.

  CALL FUNCTION 'LVC_FIELDCATALOG_MERGE'
    EXPORTING
      i_structure_name       = 'BC400_S_FLIGHT'
    CHANGING
      ct_fieldcat            = gt_fcat
    EXCEPTIONS
      inconsistent_interface = 1
      program_error          = 2
      OTHERS                 = 3.
  IF sy-subrc <> 0 OR gt_fcat IS INITIAL.
    MESSAGE 'Field Catalog 생성 실패' TYPE 'S' DISPLAY LIKE 'E'.
    LEAVE TO SCREEN 0.
  ENDIF.

  READ TABLE gt_fcat INTO ls_fcat WITH KEY fieldname = 'CARRID'.
  IF sy-subrc = 0.
    ls_fcat-coltext = 'Airline'.
    MODIFY gt_fcat FROM ls_fcat INDEX sy-tabix TRANSPORTING coltext.
  ENDIF.
ENDFORM.`),
          text('앞의 Booking Lists와 이 예제는 출력 행 타입이 다릅니다. 한 Program에서는 `SET_FIELDCATALOG`을 한 가지 방식으로만 작성하세요. 빈 Grid가 뜨면 [[abap-error-guide|ALV Grid 표시 오류]]에서 확인 순서를 보세요.')
        ]
      },
      { tab: 'l4', badge: 'Lesson 4', page: 'p. 173', title: 'NAME 클릭 처리하기',
        blocks: [
          text('**보충 실습** · Booking Lists의 `NAME`에 `HOTSPOT`을 켜면 클릭할 수 있습니다. 클릭한 고객 이름을 화면 아래에 표시하려면 `HOTSPOT_CLICK`을 처리할 Method를 Grid에 등록합니다.'),
          { type: 'practice', title: 'NAME 클릭 처리하기',
            planner: {phase: 'display', stage: 8, groupPrefix: 'ALV · 출력', keywords: ['HOTSPOT', 'HOTSPOT_CLICK', 'SET HANDLER', 'ALV 이름 클릭', 'ALV 셀 클릭', '클릭한 행 찾기']},
            steps: [
              {step: '1', action: 'NAME에 HOTSPOT 설정', where: 'F01 Include · SET_FIELDCATALOG', detail: '`NAME`을 APPEND하기 전에 `ls_fcat-hotspot = \'X\'.`를 넣습니다. TELNO에는 적용하지 않습니다.'},
              {step: '2', action: 'HOTSPOT_CLICK 처리 Method 작성', where: 'C01 Include · DEFINITION과 IMPLEMENTATION', detail: '[[sap-tcode-reference|SE24]]에서 Event의 Parameter를 확인합니다. `E_COLUMN_ID-FIELDNAME`으로 열을 확인하고 `ES_ROW_NO-ROW_ID`로 출력 행을 읽습니다.'},
              {step: '3', action: 'Grid 생성 후 SET HANDLER 등록', where: 'O01 Include · 첫 PBO', detail: 'Grid를 만든 직후 `SET HANDLER lcl_grid_events=>on_hotspot FOR go_alv_grid.`를 한 번 실행합니다. 정렬한 뒤에도 클릭한 이름과 표시되는 이름이 같은지 확인합니다.'}
            ] },
          code('C01 Include · HOTSPOT_CLICK으로 고객 이름 확인', `* C01 Include
CLASS lcl_grid_events DEFINITION.
  PUBLIC SECTION.
    CLASS-METHODS on_hotspot FOR EVENT hotspot_click OF cl_gui_alv_grid
      IMPORTING e_column_id es_row_no.
ENDCLASS.

CLASS lcl_grid_events IMPLEMENTATION.
  METHOD on_hotspot.
    DATA ls_data LIKE LINE OF gt_data.
    CHECK e_column_id-fieldname = 'NAME' AND es_row_no-row_id > 0.
    READ TABLE gt_data INTO ls_data INDEX es_row_no-row_id.
    IF sy-subrc = 0.
      MESSAGE ls_data-name TYPE 'S'.
    ENDIF.
  ENDMETHOD.
ENDCLASS.`),
          text('한 번 클릭할 열과 일반 열의 더블클릭을 함께 처리할 때는 [[bc405-05|ALV Event Handler로 DOUBLE_CLICK과 HOTSPOT_CLICK 처리하기]]에서 두 Event의 Parameter를 비교하세요.')
        ]
      }
    ], '12/17 · 12/21'
  );

  putBc405(5, 'ALV Events and Methods', 'ALV Events and Methods', 199,
    'ALV Grid에서 클릭한 위치에 따라 실행할 동작을 정합니다. 선택한 Cell이나 행을 읽는 Method와 마우스 오른쪽 버튼으로 여는 Context Menu도 확인하세요.',
    ['ALV Events and Methods', 'ALV Double-Click Event', 'ALV Toolbar', 'ALV Event Handler', 'LCL_EVENT_HANDLER', 'C01 Include',
      'DOUBLE_CLICK', 'ON_DOUBLE_CLICK', 'ON_HOTSPOT', 'E_COLUMN_ID', 'ES_ROW_NO', 'ALV 더블클릭',
      'ALV List에 Button 넣기', 'List 안에 Button 넣기', 'ALV 행 버튼', 'ALV 셀 버튼', 'Invoice Detail',
      'BTN_TEXT', 'ITAB_BTN', 'STYLEFNAME', 'LVC_T_STYL', 'LVC_S_STYL', 'MC_STYLE_BUTTON', 'BUTTON_CLICK', 'ON_BUTTON_CLICK', 'ES_COL_ID',
      'ALV Toolbar에 Button 추가하기', 'ALV 툴바 버튼', 'STB_BUTTON', 'BUTN_TYPE', 'MT_TOOLBAR', 'ON_TOOLBAR', 'ON_USER_COMMAND', 'E_UCOMM',
      'ALV Grid Method', 'GET_CURRENT_CELL', 'GET_SELECTED_CELLS', 'GET_SELECTED_CELLS_ID', 'GET_SELECTED_ROWS', 'GET_SUBTOTALS',
      'SET_TOOLBAR_INTERACTIVE', 'SET_USER_COMMAND', 'Context Menu', 'ALV 우클릭', 'CONTEXT_MENU_REQUEST', 'ON_CONTEXT_MENU_REQUEST',
      'CL_CTMENU', 'LOAD_GUI_STATUS', 'ADD_FUNCTION', 'ADD_SEPARATOR', 'HIDE_FUNCTIONS', 'SHOW_FUNCTIONS', 'DISABLE_FUNCTIONS', 'ENABLE_FUNCTIONS'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 200', label: 'ALV Grid Events', desc: 'DOUBLE_CLICK과 HOTSPOT_CLICK에서 클릭한 행과 열을 확인합니다.' },
      { id: 'l2', kind: 'lesson', badge: 'L2', page: 'p. 216', label: 'Additional Events', desc: 'List의 각 예약에 Button을 넣고 BUTTON_CLICK으로 해당 예약의 상세 화면을 엽니다.' },
      { id: 'l3', kind: 'lesson', badge: 'L3', page: 'p. 231', label: 'Additional Methods', desc: 'Toolbar에 Button을 추가하고 ALV Grid에서 선택한 Cell과 행을 읽습니다.' },
      { id: 'l4', kind: 'lesson', badge: 'L4', page: 'p. 243', label: 'ALV Context Menus', desc: 'SE41에서 만든 Context Menu를 CONTEXT_MENU_REQUEST로 연결합니다.' }
    ],
    [
      { tab: 'l1', badge: 'Lesson 1', page: 'p. 200', title: 'ALV Event Handler로 DOUBLE_CLICK과 HOTSPOT_CLICK 처리하기',
        aliases: ['SET HANDLER', 'C01 Include'],
        blocks: [
          text('**어디를 누르나요?** [[bc405-03|ALV Grid Control]]이 표시되는 Program에서 시작합니다. 화면에 요소를 보여 주는 설정과 사용자가 눌렀을 때 실행할 코드를 따로 확인하세요.'),
          table(['하려는 일', '먼저 준비할 것', '클릭했을 때 확인할 값'], [
            ['일반 Cell을 두 번 눌러 행과 열 확인', '데이터가 있는 Grid', '`DOUBLE_CLICK` · `E_COLUMN`'],
            ['고객 이름을 한 번 눌러 확인', '[[bc405-04|Field Catalog]]에서 `NAME`에 `HOTSPOT` 설정', '`HOTSPOT_CLICK` · `E_COLUMN_ID`'],
            ['예약 한 건의 상세 보기', '각 행의 특정 Cell에 Button Style 지정', '행과 열 확인 · [[bc405-05|ALV List에 Button 넣기]]'],
            ['목록 전체에 사용할 기능 추가', 'Grid 위에 Button과 Function Code 추가', 'Function Code 확인 · [[bc405-05|ALV Toolbar에 Button 추가하기]]']
          ]),
          { type: 'callout', style: 'tip', title: 'C01에 Local Class를 작성하고 O01에서 Grid에 연결해요',
            body: 'Main Program에서 TOP 다음, O01 앞에 **C01 Include**를 추가하세요. C01에 `LCL_EVENT_HANDLER`의 `DEFINITION`과 `IMPLEMENTATION`을 차례로 작성합니다. List Button과 Toolbar도 함께 쓸 때는 같은 Class에 해당 Method를 추가하세요.' },
          { type: 'practice', title: 'ALV Event Handler로 DOUBLE_CLICK과 HOTSPOT_CLICK 처리하기',
            steps: [
              {step: '1', action: '대상 Grid와 클릭할 열 확인', where: 'SE24 · CL_GUI_ALV_GRID → Events', detail: 'Grid의 Reference Variable 이름과 출력 열을 확인하세요. 수업 필기의 `go_alv`는 아래 예제에서 `go_alv_grid`입니다.'},
              {step: '2', action: 'DOUBLE_CLICK과 HOTSPOT_CLICK 선언', where: 'C01 Include · DEFINITION의 PUBLIC SECTION', detail: '`CLASS-METHODS`로 두 Method를 선언하세요. `FOR EVENT` 뒤에는 [[sap-tcode-reference|SE24]]에서 확인한 Event 이름을 씁니다.'},
              {step: '3', action: '두 Method에 행과 열 확인 코드 작성', where: 'C01 Include · DEFINITION 다음의 IMPLEMENTATION', detail: '`ES_ROW_NO-ROW_ID`와 각각 `E_COLUMN-FIELDNAME`, `E_COLUMN_ID-FIELDNAME`을 메시지로 확인하세요.'},
              {step: '4', action: '클릭할 열에 HOTSPOT 설정', where: 'F01 · SET_FIELDCATALOG에서 NAME을 APPEND하기 전', detail: '[[bc405-04|NAME 클릭 처리하기]]의 열 설정을 사용하세요. 다음 열을 만들기 전 LS_FCAT을 CLEAR하고 최초 표시에 GT_FCAT을 전달하세요.', code: "ls_fcat-hotspot = 'X'."},
              {step: '5', action: 'Grid 생성 후 두 Event Handler 등록', where: 'O01 · 첫 PBO의 INIT_ALV', detail: 'CREATE OBJECT가 성공한 뒤 SET_TABLE_FOR_FIRST_DISPLAY 직전에 ON_DOUBLE_CLICK과 ON_HOTSPOT을 등록하세요. 두 줄의 FOR 뒤에 같은 Grid 이름을 씁니다.'},
              {step: '6', action: '일반 Cell 더블클릭과 NAME 한 번 클릭 비교', where: 'F8 · Screen 0100', detail: 'CARRID를 두 번 누르고 NAME을 한 번 누르세요. 서로 다른 Method에서 실제로 누른 열과 행이 표시되는지 확인하세요.'}
            ] },
          code('C01 Include · 두 Click Event의 Local Class 선언과 구현', `* C01 Include
CLASS lcl_event_handler DEFINITION.
  PUBLIC SECTION.
    CLASS-METHODS:
      on_double_click FOR EVENT double_click OF cl_gui_alv_grid
        IMPORTING e_column es_row_no,
      on_hotspot FOR EVENT hotspot_click OF cl_gui_alv_grid
        IMPORTING e_column_id es_row_no.
ENDCLASS.

CLASS lcl_event_handler IMPLEMENTATION.
  METHOD on_double_click.
    MESSAGE i016(bc405_408) WITH es_row_no-row_id e_column-fieldname.
  ENDMETHOD.
  METHOD on_hotspot.
    MESSAGE i016(bc405_408) WITH es_row_no-row_id e_column_id-fieldname.
  ENDMETHOD.
ENDCLASS.`),
          code('O01 Include · INIT_ALV에서 두 Click Event 등록', `SET HANDLER:
  lcl_event_handler=>on_double_click FOR go_alv_grid,
  lcl_event_handler=>on_hotspot FOR go_alv_grid.`),
          text('두 Method 모두 `ES_ROW_NO-ROW_ID`로 행 번호를 확인합니다. 열 이름은 `ON_DOUBLE_CLICK`에서 `E_COLUMN-FIELDNAME`, `ON_HOTSPOT`에서 `E_COLUMN_ID-FIELDNAME`으로 받습니다.')
        ]
      },
      { tab: 'l2', badge: 'Lesson 2', page: 'p. 216', title: 'ALV List에 Button 넣기',
        blocks: [
          text('**예약 한 건 옆의 Invoice Detail을 누르면 그 예약이 열리게 하려면?** 각 행에 Button을 표시하고, 클릭한 행을 읽은 뒤 Screen 0110을 엽니다.'),
          { type: 'flow', caption: '예약 한 행에서 상세 화면까지', steps: [
            {badge:'1', title:'TOP · 자리 만들기', desc:'출력 행에 문구 `BTN_TEXT`와 모양 `ITAB_BTN`을 추가합니다.'},
            {badge:'2', title:'F01 · 행마다 채우기', desc:'GET_DATA에서 Style을 넣고 Layout과 Field Catalog에 두 이름을 연결합니다.'},
            {badge:'3', title:'O01 · 처음 표시할 때', desc:'Grid에 Event Handler를 등록하고 설정과 데이터를 함께 전달합니다.'},
            {badge:'4', title:'C01 · 클릭한 순간', desc:'ON_BUTTON_CLICK에서 열과 행을 확인한 뒤 해당 예약을 0110에 보여 줍니다.'}
          ] },
          table(['어떤 이름을 쓸까요?', '어디에 적을까요?', '의미'], [
            ['`BTN_TEXT`', '`LS_STYLE-FIELDNAME` · `LS_FCAT-FIELDNAME`', '화면에 보이는 Button 열'],
            ['`ITAB_BTN`', '`GS_LAYOUT-STYLEFNAME`', '각 행 안에서 Style 목록을 꺼낼 필드'],
            ['`Invoice Detail`', '`GS_DATA-BTN_TEXT`', '각 Button에 표시할 문구'],
            ['`Invoice Button`', '`LS_FCAT-COLTEXT`', '열 위에 한 번 표시할 제목']
          ]),
          { type: 'practice', title: 'ALV List에 Button 넣기',
            steps: [
              {step: '1', action: '출력 Table과 Grid 확인', where: 'O01 · INIT_ALV의 최초 표시 호출', detail: 'IT_OUTTAB에 연결한 [[unit-05|Internal Table]]이 GT_DATA인지 확인하세요.'},
              {step: '2', action: 'BTN_TEXT와 ITAB_BTN 추가', where: 'TOP Include · TS_DATA의 END OF 앞', detail: 'Button 문구를 담을 BTN_TEXT는 20자로 선언하고, Style 목록은 ITAB_BTN에 담으세요.', code: 'btn_text TYPE c LENGTH 20,\nitab_btn TYPE lvc_t_styl,'},
              {step: '3', action: 'GET_DATA에 LS_STYLE 선언', where: 'F01 · FORM GET_DATA 시작 부분', detail: '`LVC_S_STYL` 한 건에 어느 열에 어떤 모양을 쓸지 적습니다. `LVC_T_STYL`은 이런 행을 여러 개 담습니다.', code: 'DATA ls_style TYPE lvc_s_styl.'},
              {step: '4', action: '행마다 문구와 Button Style 채우기', where: 'F01 · GET_DATA의 조회 후 LOOP 안', detail: 'GS_DATA에 문구를 넣고 LS_STYLE의 FIELDNAME에 BTN_TEXT, STYLE에 MC_STYLE_BUTTON을 지정하세요.'},
              {step: '5', action: '현재 행의 ITAB_BTN에 Style 넣기', where: 'F01 · 같은 LOOP에서 LS_STYLE을 채운 직후', detail: 'LS_STYLE에 지정한 Button 모양을 현재 행의 ITAB_BTN에 넣으세요.', code: 'INSERT ls_style INTO TABLE gs_data-itab_btn.'},
              {step: '6', action: 'MODIFY로 GT_DATA에 두 필드 반영', where: 'F01 · 같은 LOOP의 ENDLOOP 직전', detail: 'LOOP INTO로 읽은 [[unit-05|Work Area]]는 한 행의 복사본입니다. 문구와 Style을 원래 행에 돌려주세요.', code: 'MODIFY gt_data FROM gs_data TRANSPORTING btn_text itab_btn.'},
              {step: '7', action: 'SET_LAYOUT에서 STYLEFNAME 지정', where: 'F01 · FORM SET_LAYOUT에서 CLEAR 이후', detail: 'Grid가 각 행에서 Style을 읽을 수 있도록 목록 필드 이름 `ITAB_BTN`을 지정하세요.', code: "gs_layout-stylefname = 'ITAB_BTN'."},
              {step: '8', action: 'SET_FIELDCATALOG에 BTN_TEXT 추가', where: 'F01 · FORM SET_FIELDCATALOG의 기존 열 뒤', detail: 'LS_FCAT을 CLEAR하고 FIELDNAME에 BTN_TEXT, COLTEXT에 Invoice Button, COL_POS에 14를 넣은 뒤 GT_FCAT에 APPEND하세요.'},
              {step: '9', action: '최초 표시에 Layout과 Field Catalog 전달', where: 'O01 · INIT_ALV의 첫 PBO', detail: '두 FORM을 실행한 뒤 기존 SET_TABLE_FOR_FIRST_DISPLAY에 IS_LAYOUT, IT_FIELDCATALOG, IT_OUTTAB을 전달하세요. 여기까지 실행하면 Button 모양을 확인할 수 있습니다.'},
              {step: '10', action: 'Screen 0110을 팝업으로 만들기', where: 'SE51 · 같은 Program의 Screen 0110 → Attributes', detail: '기존 상세 화면이 있으면 재사용하세요. 새로 만들 때는 [[bc410-01|Modal Dialog Box]]를 선택하세요.'},
              {step: '11', action: 'F6에서 예약 정보 가져오기', where: 'SE51 · Screen 0110 → Layout → F6', detail: 'TOP의 GS_DATA 선언을 활성화한 뒤 Get from Program에서 GS_DATA-BOOKID를 불러와 출력 전용으로 배치하세요.'},
              {step: '12', action: 'Screen 0110 활성화 확인', where: 'SE51 · Screen 0110', detail: 'CALL SCREEN 110으로 열 수 있도록 같은 Program의 Screen 0110이 Active 상태인지 확인하세요.'},
              {step: '13', action: 'BUTTON_CLICK 선언', where: 'C01 · LCL_EVENT_HANDLER의 PUBLIC SECTION', detail: 'ON_BUTTON_CLICK에서 열을 받는 ES_COL_ID와 행을 받는 ES_ROW_NO를 선언하세요. Class를 처음 만든다면 [[bc405-05|ALV Event Handler로 DOUBLE_CLICK과 HOTSPOT_CLICK 처리하기]]의 DEFINITION과 IMPLEMENTATION 위치를 참고하세요.'},
              {step: '14', action: '버튼 열 확인 후 클릭한 예약 읽기', where: 'C01 · METHOD ON_BUTTON_CLICK', detail: 'ES_COL_ID-FIELDNAME이 BTN_TEXT이면 ES_ROW_NO-ROW_ID로 GT_DATA에서 클릭한 행을 읽으세요.', code: 'READ TABLE gt_data INTO gs_data INDEX es_row_no-row_id.'},
              {step: '15', action: '읽기에 성공하면 Screen 0110 열기', where: 'C01 · ON_BUTTON_CLICK의 READ TABLE 바로 다음', detail: '`sy-subrc = 0`이면 `CALL SCREEN 110 STARTING AT 3 3`으로 상세 화면을 여세요.', code: 'IF sy-subrc = 0.\n  CALL SCREEN 110 STARTING AT 3 3.\nENDIF.'},
              {step: '16', action: 'Grid에 BUTTON_CLICK 등록', where: 'O01 · INIT_ALV에서 Grid 생성 성공 후, 최초 표시 직전', detail: '9단계의 SET_TABLE_FOR_FIRST_DISPLAY를 호출하는 Grid에 `SET HANDLER`로 `ON_BUTTON_CLICK`을 한 번 등록하세요. 필기처럼 Grid 이름이 `go_alv`라면 `FOR go_alv`로 맞추세요.', code: 'SET HANDLER lcl_event_handler=>on_button_click FOR go_alv_grid.'},
              {step: '17', action: 'Invoice Detail 클릭 확인', where: 'F8 · Screen 0100 → 0110', detail: 'Invoice Detail을 눌러 클릭한 행의 예약이 Screen 0110에 표시되는지 확인하세요.'}
            ] },
          code('TOP · F01에서 예약마다 Invoice Detail 표시', `* TOP Include · 기존 TS_DATA가 있으면 두 필드만 추가
TYPES: BEGIN OF ts_data.
         INCLUDE TYPE sbook.
TYPES:   btn_text TYPE c LENGTH 20,
         itab_btn TYPE lvc_t_styl,
       END OF ts_data.
DATA: gt_data   TYPE TABLE OF ts_data,
      gs_data   LIKE LINE OF gt_data,
      gs_layout TYPE lvc_s_layo,
      gt_fcat   TYPE lvc_t_fcat.

* F01 Include · GET_DATA 안에서 예약을 조회한 뒤
DATA ls_style TYPE lvc_s_styl.
LOOP AT gt_data INTO gs_data.
  gs_data-btn_text = 'Invoice Detail'.
  ls_style-fieldname = 'BTN_TEXT'.
  ls_style-style = cl_gui_alv_grid=>mc_style_button.
  INSERT ls_style INTO TABLE gs_data-itab_btn.
  MODIFY gt_data FROM gs_data TRANSPORTING btn_text itab_btn.
ENDLOOP.`),
          text('**필기 보완** · `INSERT`로 LS_STYLE을 현재 행의 ITAB_BTN에 넣고, `MODIFY`로 GS_DATA의 문구와 Style을 GT_DATA에 반영합니다.'),
          code('F01 · O01에서 Button 열과 Layout 연결', `* F01 · SET_LAYOUT 안
gs_layout-stylefname = 'ITAB_BTN'.

* F01 · SET_FIELDCATALOG 안
DATA ls_fcat TYPE lvc_s_fcat.
CLEAR ls_fcat.
ls_fcat-fieldname = 'BTN_TEXT'.
ls_fcat-coltext   = 'Invoice Button'.
ls_fcat-col_pos   = 14.
APPEND ls_fcat TO gt_fcat.

* O01 · INIT_ALV에서 기존 최초 표시 호출에 반영
PERFORM set_layout.
PERFORM set_fieldcatalog.
" ON_BUTTON_CLICK을 여기에 등록 (아래 O01 등록 예제)
CALL METHOD go_alv_grid->set_table_for_first_display
  EXPORTING
    i_structure_name = 'SBOOK'
    is_layout        = gs_layout
  CHANGING
    it_outtab        = gt_data
    it_fieldcatalog  = gt_fcat.`),
          code('C01 Include · BUTTON_CLICK으로 Screen 0110 열기', `* C01 · LCL_EVENT_HANDLER DEFINITION의 PUBLIC SECTION
CLASS-METHODS on_button_click FOR EVENT button_click OF cl_gui_alv_grid
  IMPORTING es_col_id es_row_no.

* C01 · LCL_EVENT_HANDLER IMPLEMENTATION
METHOD on_button_click.
  CASE es_col_id-fieldname.
    WHEN 'BTN_TEXT'.
      READ TABLE gt_data INTO gs_data INDEX es_row_no-row_id.
      IF sy-subrc = 0.
        CALL SCREEN 110 STARTING AT 3 3.
      ENDIF.
  ENDCASE.
ENDMETHOD.`),
          code('O01 Include · INIT_ALV에서 BUTTON_CLICK 등록', `SET HANDLER lcl_event_handler=>on_button_click FOR go_alv_grid.`),
          { type: 'callout', style: 'tip', title: '어디에서 멈췄나요?',
            body: '열 자체가 없으면 [[bc405-04|IT_FIELDCATALOG]], 글자만 보이면 `GS_DATA-ITAB_BTN`과 `STYLEFNAME`을 확인하세요. Button이 보이는데 눌러도 반응이 없으면 ON_BUTTON_CLICK에 Breakpoint를 걸고 등록한 Grid를 확인하세요. 화면을 열다가 멈추면 [[abap-error-guide|DYNPRO_NOT_FOUND]]에서 Program과 Screen 번호를 대조하세요.' }
        ]
      },
      { tab: 'l3', badge: 'Lesson 3', page: 'p. 231', title: 'ALV Toolbar에 Button 추가하기',
        blocks: [
          text('**Grid 위의 Button**은 `TOOLBAR`에서 모양을 만들고 `USER_COMMAND`에서 동작을 연결합니다. 각 예약 옆에 넣으려면 [[bc405-05|ALV List에 Button 넣기]], Screen 자체의 상단 메뉴에 넣으려면 [[bc410-02|Application Toolbar]]를 참고하세요.'),
          {type: 'practice', title: 'ALV Toolbar에 Button 추가하기',
            steps: [
              {step: '1', action: 'Grid Toolbar 표시 여부 확인', where: 'F01 · SET_LAYOUT과 기존 출력 설정', detail: '`GS_LAYOUT-NO_TOOLBAR`가 켜져 있으면 먼저 해제하세요.'},
              {step: '2', action: 'TOOLBAR와 USER_COMMAND 선언', where: 'C01 · LCL_EVENT_HANDLER의 PUBLIC SECTION', detail: '표시용 ON_TOOLBAR는 E_OBJECT를, 동작용 ON_USER_COMMAND는 E_UCOMM을 받습니다.'},
              {step: '3', action: '구분선 추가', where: 'C01 · METHOD ON_TOOLBAR 시작 부분', detail: 'STB_BUTTON 한 건을 선언하고 `BUTN_TYPE = 3`으로 구분선을 넣으세요. 버튼마다 Work Area를 CLEAR하세요.'},
              {step: '4', action: '글자 버튼과 아이콘 버튼 추가', where: 'C01 · ON_TOOLBAR에서 구분선 다음', detail: 'FC1은 TEXT를, FC2는 ICON과 QUICKINFO를 채우세요. 각각 E_OBJECT->MT_TOOLBAR에 APPEND하세요.'},
              {step: '5', action: 'Function Code별 동작 작성', where: 'C01 · METHOD ON_USER_COMMAND', detail: '`CASE e_ucomm.`에서 FC1과 FC2를 나누세요. 여기서 확인할 값은 Grid가 보낸 Function Code입니다.'},
              {step: '6', action: '두 Event Handler 등록', where: 'O01 · INIT_ALV에서 Grid 생성 성공 후, 최초 표시 직전', detail: '`SET HANDLER`로 Button을 그릴 `ON_TOOLBAR`와 클릭을 받을 `ON_USER_COMMAND`를 같은 Grid에 등록하세요.'},
              {step: '7', action: '두 Button의 동작 확인', where: 'F8 · Screen 0100의 Grid Toolbar', detail: '글자 Button을 누르면 Button 1 Clicked, Icon을 누르면 Button 2 Clicked가 표시되는지 확인하세요.'}
            ] },
          code('C01 Include · TOOLBAR에서 STB_BUTTON으로 FC1과 FC2 추가', `* C01 · LCL_EVENT_HANDLER DEFINITION의 PUBLIC SECTION
CLASS-METHODS:
  on_toolbar FOR EVENT toolbar OF cl_gui_alv_grid
    IMPORTING e_object,
  on_user_command FOR EVENT user_command OF cl_gui_alv_grid
    IMPORTING e_ucomm.

* C01 · LCL_EVENT_HANDLER IMPLEMENTATION
METHOD on_toolbar.
  DATA ls_button TYPE stb_button.
  ls_button-butn_type = 3.
  APPEND ls_button TO e_object->mt_toolbar.

  CLEAR ls_button.
  ls_button-function = 'FC1'.
  ls_button-text = 'Button 1'.
  APPEND ls_button TO e_object->mt_toolbar.

  CLEAR ls_button.
  ls_button-function = 'FC2'.
  ls_button-icon = icon_okay.
  ls_button-quickinfo = 'Button 2'.
  APPEND ls_button TO e_object->mt_toolbar.
ENDMETHOD.`),
          code('C01 Include · USER_COMMAND에서 Function Code별 동작 연결', `* C01 · LCL_EVENT_HANDLER IMPLEMENTATION
METHOD on_user_command.
  CASE e_ucomm.
    WHEN 'FC1'.
      MESSAGE 'Button 1 Clicked' TYPE 'I'.
    WHEN 'FC2'.
      MESSAGE 'Button 2 Clicked' TYPE 'I'.
  ENDCASE.
ENDMETHOD.`),
          code('O01 Include · INIT_ALV에서 Toolbar Event 등록', `SET HANDLER:
  lcl_event_handler=>on_toolbar FOR go_alv_grid,
  lcl_event_handler=>on_user_command FOR go_alv_grid.`),
          text('`LS_BUTTON-TEXT`를 바꿔도 동작은 같습니다. `LS_BUTTON-FUNCTION`을 바꿨다면 `WHEN`의 값도 함께 바꾸세요. 교재의 연결 실습은 [[abap-textbook|BC405 Unit 5]] Exercise 14 (p. 235)입니다.')
        ]
      },
      { tab: 'l3', badge: 'Lesson 3', page: 'p. 231', title: 'ALV Grid Method · 현재 Cell과 선택한 Cell·행 구분하기',
        aliases: ['GET_CURRENT_CELL', 'GET_SELECTED_CELLS', 'GET_SELECTED_CELLS_ID', 'GET_SELECTED_ROWS', 'GET_SUBTOTALS', 'SET_TOOLBAR_INTERACTIVE', 'SET_USER_COMMAND'],
        blocks: [
          text('**커서가 있는 한 칸**이 필요하면 `GET_CURRENT_CELL`을 씁니다. 사용자가 직접 선택한 대상을 처리할 때는 **Cell을 선택했는지, 행 전체를 선택했는지** 먼저 확인하세요.'),
          table(['하려는 일', 'CL_GUI_ALV_GRID Method', '확인할 값이나 동작'], [
            ['커서가 있는 한 칸 찾기', 'GET_CURRENT_CELL', '화면의 행·열 번호는 E_ROW와 E_COL, 출력용 Internal Table의 행 번호와 필드명은 ES_ROW_NO-ROW_ID와 ES_COL_ID-FIELDNAME으로 받습니다.'],
            ['선택한 여러 Cell의 값 읽기', 'GET_SELECTED_CELLS', 'Cell 선택 모드에서 ET_CELL에 각 Cell의 행 번호, 필드명, 값이 들어옵니다. 행 전체를 선택하면 이 목록은 비어 있습니다.'],
            ['선택한 Cell의 위치만 찾기 (필기 보완)', 'GET_SELECTED_CELLS_ID', '값 없이 선택한 Cell의 행과 열 ID만 받습니다.'],
            ['선택한 행 찾기', 'GET_SELECTED_ROWS', '행 전체를 선택하면 ET_ROW_NO에 행 번호 목록이 들어옵니다. 개별 Cell만 선택하면 행 목록은 비어 있습니다.'],
            ['소계 확인하기', 'GET_SUBTOTALS', 'Grid에서 이미 계산한 소계 행의 값을 읽습니다.'],
            ['Toolbar 다시 구성하기', 'SET_TOOLBAR_INTERACTIVE', 'TOOLBAR Event를 다시 발생시켜 [[bc405-05|ALV Toolbar에 Button 추가하기]]에서 등록한 코드를 실행합니다.'],
            ['실행할 명령 바꾸기', 'SET_USER_COMMAND', 'BEFORE_USER_COMMAND에서 현재 Function Code를 바꿀 때 사용합니다.']
          ]),
          text('[[sap-tcode-reference|SE24]]에서 CL_GUI_ALV_GRID를 열면 각 Method가 어떤 Parameter로 값을 돌려주는지 확인할 수 있습니다.')
        ]
      },
      { tab: 'l4', badge: 'Lesson 4', page: 'p. 243', title: 'Context Menu · 마우스 오른쪽 버튼으로 메뉴 열기',
        aliases: ['Context Menu', 'CONTEXT_MENU_REQUEST', 'ON_CONTEXT_MENU_REQUEST', 'CL_CTMENU', 'LOAD_GUI_STATUS'],
        blocks: [
          text('[[bc405-03|ALV Grid Control]] 위에서 마우스 오른쪽 버튼을 누르면 `CONTEXT_MENU_REQUEST`가 발생합니다. 이때 Grid가 넘긴 `E_OBJECT`에 [[sap-tcode-reference|SE41]]에서 만든 메뉴를 추가합니다.',
            '**수업에서 정한 구성 기준** · 메뉴 항목은 10개 이내로 두고, 하위 메뉴는 한 번만 펼치도록 총 2단계로 구성합니다.'),
          { type: 'practice', title: 'ALV Grid에 Context Menu 추가하기', steps: [
            { step: '1', where: 'C01 · LCL_EVENT_HANDLER DEFINITION의 PUBLIC SECTION', action: 'ON_CONTEXT_MENU_REQUEST 선언', detail: '[[bc405-05|C01 Include]]에서 CONTEXT_MENU_REQUEST를 받을 CLASS-METHODS를 선언하고 IMPORTING에 E_OBJECT를 적으세요.' },
            { step: '2', where: 'C01 · LCL_EVENT_HANDLER IMPLEMENTATION', action: 'Method 틀 만들기', detail: 'METHOD on_context_menu_request. 와 ENDMETHOD.를 작성하세요. 본문은 메뉴를 만든 뒤 채웁니다.' },
            { step: '3', where: 'O01 · INIT_ALV에서 Grid 생성 직후', action: 'SET HANDLER로 Grid에 연결', detail: '최초 표시 전에 ON_CONTEXT_MENU_REQUEST를 GO_ALV_GRID에 등록하세요.' },
            { step: '4', where: 'SE41 · Menu Painter', action: 'GUI Status를 Context Menu로 생성', detail: '현재 Program에 ZMENU를 만드세요. Status Type은 Context Menu를 고르고 메뉴에 Function Code와 글자를 넣은 뒤 Activate하세요.' },
            { step: '5', where: 'C01 · METHOD ON_CONTEXT_MENU_REQUEST 안', action: 'LOAD_GUI_STATUS로 메뉴 불러오기', detail: 'PROGRAM에 SY-CPROG, STATUS에 방금 만든 이름, MENU에 E_OBJECT를 넘기세요. 실행 후 Grid에서 오른쪽 버튼을 눌러 메뉴가 보이는지 확인하세요.' }
          ] },
          code('C01 Include · Context Menu 불러오기', `* C01 · LCL_EVENT_HANDLER DEFINITION의 PUBLIC SECTION
CLASS-METHODS on_context_menu_request
  FOR EVENT context_menu_request OF cl_gui_alv_grid
  IMPORTING e_object.

* C01 · LCL_EVENT_HANDLER IMPLEMENTATION
METHOD on_context_menu_request.
  CALL METHOD cl_ctmenu=>load_gui_status
    EXPORTING
      program = sy-cprog
      status  = 'ZMENU'
      menu    = e_object.
ENDMETHOD.`),
          code('O01 Include · INIT_ALV에서 CONTEXT_MENU_REQUEST 등록', `SET HANDLER lcl_event_handler=>on_context_menu_request FOR go_alv_grid.`),
          text('**필기 보완** · Event에서 E_OBJECT를 받을 때는 `IMPORTING`, LOAD_GUI_STATUS에 값을 보낼 때는 `EXPORTING`을 씁니다. 메뉴에서 새로 만든 기능을 누른 뒤의 동작은 [[bc405-05|ALV Toolbar에 Button 추가하기]]의 USER_COMMAND처럼 Function Code로 구분합니다.'),
          table(['CL_CTMENU Method', '메뉴에서 바뀌는 부분'], [
            ['ADD_FUNCTION', '선택할 수 있는 메뉴 항목을 추가합니다.'],
            ['ADD_SEPARATOR', '메뉴 항목 사이에 구분선을 넣습니다.'],
            ['HIDE_FUNCTIONS', '지정한 항목을 메뉴에서 숨깁니다.'],
            ['SHOW_FUNCTIONS', '숨긴 항목을 다시 표시합니다.'],
            ['DISABLE_FUNCTIONS', '항목은 보이지만 선택할 수 없게 합니다.'],
            ['ENABLE_FUNCTIONS', '선택을 막아 둔 항목을 다시 사용할 수 있게 합니다.']
          ])
        ]
      }
    ], '12/22 · 12/23'
  );

  putBc405(7, 'FOR ALL ENTRIES로 데이터 조회', 'Data Retrieval without Logical Databases', 301,
    '이미 조회한 노선 목록으로 SFLIGHT의 항공편을 찾습니다. 각 노선의 CARRID와 CONNID를 한 쌍으로 비교하고, 조회 전에 빈 목록과 중복을 확인합니다.',
    ['Data Retrieval without Logical Databases', 'FOR ALL ENTRIES IN', 'FAE', 'GT_SPFLI', 'DELETE ADJACENT DUPLICATES', '인접 중복 제거'],
    [
      { id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 302', label: '다중 Table 조회', desc: 'FOR ALL ENTRIES로 노선 목록에 해당하는 항공편을 한 번에 조회합니다.' }
    ],
    [
      { tab: 'l1', badge: 'Lesson 1', page: 'p. 302', title: 'FOR ALL ENTRIES · GT_SPFLI로 SFLIGHT 조회하기',
        aliases: ['FOR ALL ENTRIES', 'FAE', 'GT_SPFLI', 'DELETE ADJACENT DUPLICATES'],
        blocks: [
          text('**GT_SPFLI에 있는 노선의 항공편만 보고 싶다면** `FOR ALL ENTRIES IN gt_spfli`로 SFLIGHT를 조회합니다. 한 행 안에서는 CARRID와 CONNID를 **AND**로 묶고, 행과 행 사이는 **OR**로 연결해서 생각하세요.'),
          table(['GT_SPFLI에 있는 노선', 'SFLIGHT에서 찾을 조건'], [
            ['1행 · LH / 0400', "WHERE ( carrid = 'LH' AND connid = '0400' )"],
            ['2행 · LH / 0402', "OR ( carrid = 'LH' AND connid = '0402' )"]
          ]),
          { type: 'callout', style: 'warning', title: 'GT_SPFLI에 노선이 0건이면 어떻게 될까요?',
            body: '빈 목록으로 FOR ALL ENTRIES를 실행하면 WHERE 전체를 무시하고 SFLIGHT의 모든 행을 읽습니다. 먼저 GT_FLIGHTS를 비우고 GT_SPFLI에 행이 있을 때만 SELECT를 실행하세요.' },
          { type: 'practice', title: 'FOR ALL ENTRIES로 항공편 조회하기', steps: [
            { step: '1', where: 'GT_SPFLI를 채운 뒤 · SELECT 전', action: '노선 번호 쌍으로 정렬하고 중복 제거', detail: '같은 노선이 여러 번 있다면 CARRID와 CONNID로 SORT한 뒤 같은 두 필드를 COMPARING에 적으세요. 원본을 유지해야 하면 조회용 복사본에서 정리하세요.' },
            { step: '2', where: 'SFLIGHT 조회 직전', action: '기준 목록이 비었는지 검사', detail: 'CLEAR gt_flights. 로 이전 결과를 지우고 IF gt_spfli IS NOT INITIAL. 안에 SELECT를 넣으세요.' },
            { step: '3', where: 'SELECT · FROM sflight 다음', action: '노선별 항공편을 GT_FLIGHTS에 담기', detail: 'FOR ALL ENTRIES IN gt_spfli 뒤에 WHERE를 쓰고 CARRID와 CONNID를 GT_SPFLI의 같은 행과 비교하세요.' }
          ] },
          code('노선 목록으로 SFLIGHT 조회 · FOR ALL ENTRIES', `* 선언부
DATA: gt_spfli   TYPE TABLE OF spfli,
      gt_flights TYPE TABLE OF sflight.

* GT_SPFLI에 조회할 노선을 담은 뒤
SORT gt_spfli BY carrid connid.
DELETE ADJACENT DUPLICATES FROM gt_spfli COMPARING carrid connid.

CLEAR gt_flights.
IF gt_spfli IS NOT INITIAL.
  SELECT *
    INTO TABLE gt_flights
    FROM sflight
    FOR ALL ENTRIES IN gt_spfli
    WHERE carrid = gt_spfli-carrid
      AND connid = gt_spfli-connid.
ENDIF.`),
          text('**필기 보완** · 정확한 구문은 `DELETE ADJACENT DUPLICATES`입니다. 서로 이웃한 행만 비교하므로 [[unit-05|SORT]]로 같은 노선을 모아 두세요. 입력 목록에서 중복 조건을 줄이는 단계라 노선이 이미 한 번씩만 있으면 생략할 수 있습니다.',
            '**조회 결과의 중복**은 별개입니다. FOR ALL ENTRIES는 SELECT로 가져온 필드의 값이 전부 같은 행을 하나만 남깁니다. 같은 노선의 날짜별 항공편을 구분하려면 FLDATE도 가져오세요. [[unit-06|JOIN]]과 비교하거나 [[abap-sql-guide|FOR ALL ENTRIES 안전 패턴]]에서 조회할 필드를 확인하세요.')
        ]
      }
    ], '12/23'
  );

  const callPrograms = [
    ['ZBC405_SUBMIT_F##', 'Selection Screen 값 전달 · SFLIGHT 조회 결과를 ABAP Memory에 저장하고 Report 호출'],
    ['ZBC405_AMEM1_F##', 'ABAP Memory에서 항공편 목록을 GT_SF로 받기'],
    ['ZBC405_BDC_F##', 'SHDB Recording을 바탕으로 BDCDATA를 채우고 T-Code 호출']
  ];
  const submitWithFields = `SUBMIT bc405_event_s4
  WITH so_car = pa_car
  WITH so_con = pa_con
  VIA SELECTION-SCREEN
  AND RETURN.`;
  const exportFlights = "EXPORT gt_flight TO MEMORY ID 'FLT'.";
  const submitMemoryReport = 'SUBMIT zbc405_amem1_f## AND RETURN.';
  const importFlights = "IMPORT gt_flight TO gt_sf FROM MEMORY ID 'FLT'.";
  const bdcDeclaration = `DATA: gt_bdc TYPE TABLE OF bdcdata,
      gs_bdc LIKE LINE OF gt_bdc.`;
  const runBdc = `CALL TRANSACTION 'BC402_CALD_CRE_CUST'
  USING gt_bdc
  MODE 'A'.`;

  putBc405(8, 'ABAP Report에서 다른 Program 호출', 'The Call of Other Programs from ABAP Reports', 339,
    '다른 Report에 조건을 넘길 때는 SUBMIT WITH, 조회한 목록을 넘길 때는 ABAP Memory를 씁니다. T-Code의 화면 입력을 재현할 때는 SHDB로 순서를 기록하고 CALL TRANSACTION으로 실행합니다.',
    ['The Call of Other Programs from ABAP Reports', 'Calling Programs and Passing Data', 'SUBMIT', 'AND RETURN', 'VIA SELECTION-SCREEN',
      'ABAP Memory', 'MEMORY ID', 'CALL TRANSACTION', 'BDC', 'BDCDATA', 'BDC_OKCODE', '다른 프로그램 호출', '프로그램 간 데이터 전달'],
    [{ id: 'l1', kind: 'lesson', badge: 'L1', page: 'p. 340', label: 'Program 호출 · 데이터 전달', desc: 'SUBMIT · ABAP Memory · SHDB · CALL TRANSACTION' }],
    [
      { tab: 'l1', badge: 'Lesson 1', page: 'p. 340', title: 'SUBMIT으로 Report 호출하기',
        aliases: ['Calling Programs and Passing Data', 'SUBMIT', 'AND RETURN', 'VIA SELECTION-SCREEN', 'BC405_EVENT_S4'],
        blocks: [
          table(['하고 싶은 일', '먼저 쓸 구문 또는 도구'], [
            ['다른 Report의 Selection Screen에 조건 전달', '`SUBMIT … WITH`'],
            ['조회한 Internal Table을 다른 Report로 전달', '[[bc405-08|ABAP Memory]] · `EXPORT` → `SUBMIT` → `IMPORT`'],
            ['T-Code에서 입력한 순서 확인', '[[bc405-08|SHDB]] · New Recording'],
            ['기록해 둔 순서대로 화면에 값 입력', '[[bc405-08|CALL TRANSACTION]] · `USING gt_bdc`']
          ]),
          { type: 'practice', title: 'SUBMIT으로 Report 호출하기', steps: [
            { step: '1', where: '대상 Report · Selection Screen 선언부', action: '입력받을 필드 이름 확인', detail: 'BC405_EVENT_S4가 실행 가능한 Report인지 확인하고 [[bc405-02|Selection Screen]]의 SO_CAR와 SO_CON을 찾으세요.' },
            { step: '2', where: 'ZBC405_SUBMIT_F## · 호출 직전', action: 'WITH로 값 전달', detail: '왼쪽은 대상 Report의 SO_CAR와 SO_CON, 오른쪽은 현재 Report의 PA_CAR와 PA_CON입니다.' },
            { step: '3', where: '호출하는 Report · SUBMIT 문 끝', action: '화면 표시와 복귀 여부 지정', detail: 'VIA SELECTION-SCREEN으로 입력값을 먼저 보여 줍니다. AND RETURN을 붙이면 대상 Report가 끝난 뒤 SUBMIT 다음 문장부터 실행합니다. 생략하면 호출한 Report의 다음 문장으로 돌아오지 않습니다.', code: submitWithFields }
          ] },
          code('SUBMIT · Selection Screen에 항공사와 연결번호 전달', submitWithFields),
          text('위 코드는 [[sap-gui-programs|ZBC405_SUBMIT_F##]]에서 주석 처리해 둔 호출 예시입니다. 아래에서는 조회한 항공편 목록 자체를 다른 Report로 넘깁니다.')
        ]
      },
      { tab: 'l1', page: 'p. 340', title: 'ABAP Memory로 Internal Table 전달하기',
        aliases: ['ABAP Memory', 'MEMORY ID', 'EXPORT TO MEMORY ID', 'IMPORT FROM MEMORY ID', 'FREE MEMORY ID'],
        blocks: [
          text('ABAP Memory는 같은 외부 세션에서 이어지는 Program 호출 사이에 데이터를 잠시 보관합니다. 새 SAP GUI 창에서 따로 실행하면 같은 목록을 받을 수 없습니다. 화면 입력값을 기본값으로 쓰는 경우는 [[bc410-04|Default Value (SAP Memory · Parameter ID) 설정]]을 참고하세요.'),
          { type: 'practice', title: 'ABAP Memory로 Internal Table 전달하기', steps: [
            { step: '1', where: 'ZBC405_SUBMIT_F## · SELECT 직후', action: '넘길 항공편 확인', detail: '항공사와 연결번호로 SFLIGHT를 조회하고 GT_FLIGHT에 원하는 행이 들어왔는지 확인하세요.' },
            { step: '2', where: '호출하는 Report · SUBMIT 전', action: 'EXPORT로 목록 저장', detail: "MEMORY ID는 'FLT', 저장할 데이터 이름은 GT_FLIGHT입니다.", code: exportFlights },
            { step: '3', where: '호출하는 Report · EXPORT 다음', action: '목록을 받을 Report 호출', detail: '##를 본인 번호로 바꾸고 AND RETURN으로 호출하세요.', code: submitMemoryReport },
            { step: '4', where: 'ZBC405_AMEM1_F## · 목록을 쓰기 전', action: 'IMPORT 후 SY-SUBRC 확인', detail: "같은 'FLT'에서 GT_FLIGHT를 찾아 호환되는 타입의 GT_SF로 받습니다. SY-SUBRC가 0인지 확인하세요.", code: importFlights }
          ] },
          code('ZBC405_SUBMIT_F## · 조회한 항공편을 내보내고 호출', exportFlights + '\n' + submitMemoryReport),
          code('ZBC405_AMEM1_F## · 항공편을 GT_SF로 받기', importFlights),
          text("`GT_FLIGHT`는 양쪽에서 같게 씁니다. `TO gt_sf`는 받는 쪽의 변수 이름입니다. 두 Program에서 모두 사용한 뒤에는 `FREE MEMORY ID 'FLT'.`로 정리할 수 있어요.")
        ]
      },
      { tab: 'l1', page: 'p. 340', title: 'SHDB로 화면 입력 녹화하기', aliases: ['SHDB', 'New Recording', 'Recording'],
        blocks: [
          { type: 'callout', style: 'warning', title: '저장하면 실제 데이터가 바뀔 수 있어요', body: '녹화와 재생 모두 실습 시스템에서 진행하세요. SHDB에서 Recording을 지워도 이미 저장한 DB Record는 그대로 남습니다.' },
          { type: 'practice', title: 'SHDB로 화면 입력 녹화하기', steps: [
            { step: '1', where: 'SAP GUI · 명령창', action: 'SHDB 열기', detail: '[[sap-tcode-reference|SHDB]]를 실행하고 New Recording을 누르세요.' },
            { step: '2', where: 'New Recording · 녹화 시작 전', action: '이름과 T-Code 입력 후 녹화', detail: 'Recording 이름과 대상 T-Code를 입력하세요. 녹화를 시작하고 실습 화면에서 필요한 값을 입력한 뒤 버튼을 누르세요.' },
            { step: '3', where: 'SHDB · Recording 결과', action: '화면과 입력 순서 확인', detail: '화면마다 Program과 화면 번호를 확인하세요. 각 필드의 이름과 값, 버튼을 눌렀을 때의 OK_CODE를 순서대로 읽으세요.' }
          ] }
        ]
      },
      { tab: 'l1', page: 'p. 340', title: 'BDCDATA로 CALL TRANSACTION 실행하기',
        aliases: ['CALL TRANSACTION', 'BDC', 'BDCDATA', 'BDC_OKCODE', 'MESSAGES INTO', 'BC402_CALD_CRE_CUST'],
        blocks: [
          text('`GT_BDC` 한 행에는 화면 시작 정보나 입력값 하나가 들어갑니다. [[bc405-08|SHDB]]에 기록된 순서가 실행 순서입니다.'),
          { type: 'practice', title: 'BDCDATA로 CALL TRANSACTION 실행하기', steps: [
            { step: '1', where: 'ZBC405_BDC_F## · 선언부', action: 'BDCDATA로 목록과 한 행 선언', detail: '전체 순서는 GT_BDC, 지금 채울 한 행은 GS_BDC에 담습니다.', code: bdcDeclaration },
            { step: '2', where: '새 화면이 시작될 때마다', action: '화면 시작 행 추가', detail: "CLEAR gs_bdc. 후 PROGRAM과 DYNPRO에 녹화된 이름과 번호를 넣고 DYNBEGIN = 'X'로 설정한 뒤 APPEND gs_bdc TO gt_bdc.를 실행하세요." },
            { step: '3', where: '화면 시작 행 다음 · 입력값과 버튼 순서대로', action: '입력 행과 명령 행 추가', detail: "한 행마다 GS_BDC를 CLEAR하고 FNAM과 FVAL을 채워 APPEND합니다. 입력 행에는 필드명과 값, 명령 행에는 BDC_OKCODE와 녹화된 명령을 적으세요. 예를 들어 저장 명령이 '=SAVE'로 기록됐다면 그 값을 씁니다." },
            { step: '4', where: 'GT_BDC를 모두 채운 뒤', action: 'T-Code 호출 후 결과 확인', detail: "실습 시스템에서 MODE 'A'로 화면을 확인하세요. 호출 직후 SY-SUBRC를 보고 실제 처리 결과까지 대조하세요.", code: runBdc }
          ] },
          code('BDC · BDCDATA 선언', bdcDeclaration),
          code('CALL TRANSACTION · 녹화한 순서로 화면 실행', runBdc),
          table(['MODE', '실행 중 보이는 화면'], [["'A'", '모든 화면'], ["'E'", '오류가 난 화면만'], ["'N'", '화면 표시 없이 실행']]),
          text('실무에서는 `MESSAGES INTO`로 Message를 모으고, 처리 대상과 실제로 저장된 결과가 일치하는지도 확인합니다.')
        ]
      }
    ], '12/24', callPrograms, 'ZBC405_F##'
  );

  /* BC414 · Programming Database Updates. Keep the printed sequence here and
     reuse it for the Unit tabs and textbook index. The last number identifies
     an Exercise. A page number alone does not imply a completed lesson. */
  const bc414Units = [
    [1, 1, 'Database Updates with ABAP Open SQL',
      'DB Table의 행을 추가할 때는 INSERT, 변경할 때는 UPDATE, 삭제할 때는 DELETE를 씁니다. MODIFY는 기본 키가 있으면 변경하고 없으면 추가합니다.', [
        [2, 'Database Updates with ABAP Open SQL'],
        [15, 'Insert a Record', 1],
        [21, 'Change Multiple Data Records', 2]
      ]],
    [2, 31, 'Database Change Bundling',
      '여러 Database 변경을 하나의 LUW로 묶어야 하는 경우를 살펴봅니다.', [
        [32, 'Grouping Database Changes'],
        [37, 'Apply LUW Concepts', 3]
      ]],
    [3, 49, 'SAP Locking',
      '같은 데이터를 여러 사용자가 변경하려고 할 때 어떤 Lock을 언제 설정하고 해제할까요?', [
        [50, 'Creating Lock Objects and Lock Modules'],
        [57, 'Create Lock Objects and Modules', 4],
        [61, 'Setting and Releasing Locks'],
        [68, 'Working with the Different Lock Modes'],
        [77, 'Set and Release Locks', 5]
      ]],
    [4, 95, 'Organization of Database Updates',
      'Application Program에서 직접 변경하는 방법과 Update Technique을 사용하는 방법을 비교합니다.', [
        [97, 'Performing Database Changes from Within the Application Program'],
        [103, 'Performing Database Changes Using the Update Technique'],
        [117, 'Perform Database Changes By Using the Update Technique', 6],
        [127, 'Applying Further Features of the Update Technique']
      ]],
    [5, 139, 'LUWs Across Multiple Programs',
      '여러 Program에 걸쳐 하나의 LUW를 이어 가려면 어떻게 할까요?', [
        [141, 'Extending LUWs Across Multiple Programs']
      ]],
    [6, 151, 'Number Assignment',
      '번호를 부여하는 기본 방법과 추가 기능을 살펴봅니다.', [
        [152, 'Assigning Numbers'],
        [165, 'Assign Numbers', 7],
        [175, 'Using Advanced Features of Number Assignment']
      ]],
    [7, 185, 'Database Change Logging',
      'Database의 변경 내역을 기록하고 Change Document를 만드는 과정을 살펴봅니다.', [
        [186, 'Logging Database Changes'],
        [203, 'Create Change Documents', 8]
      ]],
    [8, 213, 'Object Services', 'Object Services를 적용하는 방법을 살펴봅니다.', [
      [215, 'Applying Object Services']
    ]],
    [9, 227, 'Cluster Tables', 'Cluster Tables를 다루는 방법을 살펴봅니다.', [
      [229, 'Working with Cluster Tables']
    ]],
    [10, 239, 'Program-Controlled Program Calls',
      '다른 Program을 동기 방식으로 호출하고 두 Program 사이에서 데이터를 전달하는 방법을 살펴봅니다.', [
        [241, 'Calling Programs Synchronously and Transferring Data Between Them']
      ]]
  ];
  const insertOne = 'INSERT ztconnect_f## FROM gs_connect.';
  const insertMany = 'INSERT ztconnect_f## FROM TABLE gt_connect.';
  const insertSkipDuplicates = `INSERT ztconnect_f## FROM TABLE gt_connect
  ACCEPTING DUPLICATE KEYS.`;
  const insertTitle = 'INSERT로 DB Table에 한 행 또는 여러 행 추가하기';
  // The syntax tables keep the @ used in the 12/28 notes. Runnable examples stay
  // Classic, like every other Unit.
  const updateSet = `UPDATE zcarrier_##
  SET carrname = gv_carrname
  WHERE carrid = gv_carrid.`;
  const updateRow = 'UPDATE zcarrier_## FROM gs_carrier.';
  const updateRows = 'UPDATE zcarrier_## FROM TABLE gt_carrier.';
  const modifyRow = 'MODIFY zcarrier_## FROM gs_carrier.';
  const modifyRows = 'MODIFY zcarrier_## FROM TABLE gt_carrier.';
  const deleteWhere = 'DELETE FROM zcarrier_## WHERE carrid = gv_carrid.';
  const deleteRow = 'DELETE zcarrier_## FROM gs_carrier.';
  const deleteRows = 'DELETE zcarrier_## FROM TABLE gt_carrier.';
  const pickOne = (main, ...others) => [main, ...others.map(code => '* ' + code.replaceAll('\n', '\n* '))].join('\n');
  const updateTitle = 'UPDATE로 DB Table의 기존 행 변경하기';
  const modifyTitle = 'MODIFY로 있는 행은 변경하고 없는 행은 추가하기';
  const deleteTitle = 'DELETE로 DB Table의 행 삭제하기';
  const resultTitle = 'UPDATE · MODIFY · DELETE 실행 결과 확인하기';
  const practiceTable = '본인 실습용 Table인지 확인하세요. ZCARRIER_##은 [[bc430-03|SE11에서 만든 연습용 Table]] 예시이며 ##는 본인 번호로 바꿉니다.';
  const dbChangeNotes = [
    {
      title: updateTitle, aliases: ['DB UPDATE', 'UPDATE SET WHERE', 'UPDATE FROM TABLE', 'DB Table 행 변경'],
      blocks: [
        text('`UPDATE`는 **이미 있는 행만** 변경합니다. 일치하는 행이 없어도 새 행을 넣지 않습니다. 새 행은 [[bc414-01|' + insertTitle + ']]에서 확인하세요.'),
        table(['변경하려는 내용', '문법', '바뀌는 범위'], [
          ['지정한 필드만', '`UPDATE <DB테이블> SET <필드> = @<값> WHERE <조건>.`', '조건에 맞는 행의 SET 필드'],
          ['Work Area 한 행', '`UPDATE <DB테이블> FROM @<WA>.`', '기본 키가 같은 행을 WA 내용으로 변경'],
          ['Internal Table 여러 행', '`UPDATE <DB테이블> FROM TABLE @<ITAB>.`', '기본 키가 같은 행들을 ITAB 내용으로 변경']
        ]),
        { type: 'callout', style: 'warning', title: 'WHERE를 생략하면 전체 행이 대상이에요',
          body: '`UPDATE … SET`을 실행하기 전에 같은 WHERE 조건으로 먼저 조회해 변경할 행을 확인하세요.' },
        { type: 'practice', title: updateTitle, steps: [
          { step: '1', where: 'UPDATE 작성 전 · DB Table', action: '변경할 행과 기본 키 확인', detail: practiceTable + ' 변경할 행이 이미 있는지 조회하세요.' },
          { step: '2', where: 'Program · 변경할 값을 채운 뒤', action: '변경 방식 하나 선택', detail: '일부 필드만 바꾸면 SET을, 행 내용 전체를 바꾸면 FROM을 씁니다. 세 방식 중 하나만 실행하세요.',
            code: pickOne(updateSet, updateRow, updateRows) },
          { step: '3', where: 'UPDATE 바로 다음', action: '변경 결과 확인', detail: 'SY-SUBRC와 SY-DBCNT로 결과와 변경한 행 수를 확인하세요.' }
        ] },
        code('UPDATE SET · 지정한 필드만 변경', updateSet),
        code('UPDATE FROM · Work Area와 Internal Table로 변경', pickOne(updateRow, updateRows))
      ]
    },
    {
      title: modifyTitle, aliases: ['DB MODIFY', 'MODIFY FROM TABLE', 'DB Table 변경 또는 추가'],
      blocks: [
        text('DB Table을 대상으로 한 `MODIFY`는 기본 키가 같은 행이 있으면 `UPDATE`, 없으면 `INSERT`합니다.'),
        table(['처리할 데이터', '문법'], [
          ['Work Area 한 행', '`MODIFY <DB테이블> FROM @<WA>.`'],
          ['Internal Table 여러 행', '`MODIFY <DB테이블> FROM TABLE @<ITAB>.`']
        ]),
        { type: 'callout', style: 'warning', title: '비워 둔 필드도 초기값으로 바뀌어요',
          body: '기존 행은 전달한 내용으로 바뀝니다. 일부 필드만 바꾸려면 [[bc414-01|' + updateTitle + ']]의 `UPDATE … SET`을 쓰세요.' },
        { type: 'practice', title: modifyTitle, steps: [
          { step: '1', where: 'MODIFY 작성 전 · DB Table', action: '기본 키와 전체 필드 값 확인', detail: practiceTable + ' 기존 행을 바꿀 때는 유지할 필드 값도 모두 채웠는지 확인하세요.' },
          { step: '2', where: 'Program · 전달할 행을 채운 뒤', action: '한 행 또는 여러 행 처리', detail: 'Work Area는 FROM, Internal Table은 FROM TABLE을 씁니다. 둘 중 하나만 실행하세요.',
            code: pickOne(modifyRow, modifyRows) },
          { step: '3', where: 'MODIFY 바로 다음', action: '처리 결과 확인', detail: 'SY-SUBRC와 SY-DBCNT로 결과와 처리한 행 수를 확인하세요.' }
        ] },
        code('MODIFY · 있으면 변경하고 없으면 추가', pickOne(modifyRow, modifyRows)),
        text('`MODIFY gt_carrier FROM gs_carrier …`처럼 Internal Table을 대상으로 쓰면 메모리의 행만 바뀝니다. [[unit-05|Internal Table]]과 구분하세요.')
      ]
    },
    {
      title: deleteTitle, aliases: ['DB DELETE', 'DELETE FROM WHERE', 'DB Table 행 삭제'],
      blocks: [
        table(['삭제할 행을 고르는 기준', '문법'], [
          ['WHERE 조건', '`DELETE FROM <DB테이블> WHERE <조건>.`'],
          ['Work Area의 기본 키', '`DELETE <DB테이블> FROM @<WA>.`'],
          ['Internal Table 각 행의 기본 키', '`DELETE <DB테이블> FROM TABLE @<ITAB>.`']
        ]),
        text('`FROM @<WA>`와 `FROM TABLE @<ITAB>`은 기본 키로 대상을 찾습니다. 나머지 필드의 값은 사용하지 않습니다.',
          '삭제하기 전에 Yes/No로 한 번 더 확인받으려면 [[bc410-04|POPUP_TO_CONFIRM]]을 사용합니다.'),
        { type: 'callout', style: 'warning', title: 'WHERE를 생략하면 전체 행이 삭제될 수 있어요',
          body: '`DELETE FROM` 뒤에는 WHERE 조건이 있는지 확인하고, 같은 조건으로 먼저 조회해 삭제할 행을 확인하세요.' },
        { type: 'practice', title: deleteTitle, steps: [
          { step: '1', where: 'DELETE 작성 전 · DB Table', action: '삭제할 행 조회', detail: practiceTable + ' 삭제할 조건이나 기본 키로 대상 행을 먼저 조회하세요.' },
          { step: '2', where: 'Program · 삭제할 대상을 정한 뒤', action: '삭제 방식 하나 선택', detail: '조건으로 지우면 WHERE를, 기본 키로 지우면 FROM을 씁니다. 세 방식 중 하나만 실행하세요.',
            code: pickOne(deleteWhere, deleteRow, deleteRows) },
          { step: '3', where: 'DELETE 바로 다음', action: '삭제 결과 확인', detail: 'SY-SUBRC와 SY-DBCNT로 결과와 삭제한 행 수를 확인하세요.' }
        ] },
        code('DELETE FROM WHERE · 조건에 맞는 행 삭제', deleteWhere),
        code('DELETE FROM · 기본 키로 삭제', pickOne(deleteRow, deleteRows))
      ]
    },
    {
      title: resultTitle, aliases: ['DB 변경 결과 확인', 'DB 변경 SY-DBCNT'],
      blocks: [
        text('실행 직후 `SY-SUBRC`(결과)와 `SY-DBCNT`(처리 행 수)를 확인합니다. `SY-SUBRC = 4`의 의미는 문법에 따라 다릅니다.'),
        table(['문법', 'SY-SUBRC = 4일 때 (필기 보완)'], [
          ['`UPDATE … SET … WHERE`', '변경한 행이 없습니다.'],
          ['`UPDATE … FROM @<WA>`', '기본 키가 같은 행이 없습니다.'],
          ['`UPDATE … FROM TABLE @<ITAB>`', '일부 행을 찾지 못했습니다. 찾은 행은 변경될 수 있습니다.'],
          ['`MODIFY`', '처리하지 못한 행이 있습니다. Unique Secondary Index가 겹치는지 확인하세요.'],
          ['`DELETE FROM … WHERE` · `DELETE … FROM @<WA>`', '삭제한 행이 없습니다.'],
          ['`DELETE … FROM TABLE @<ITAB>`', '일부 행을 찾지 못했습니다. 찾은 행은 삭제될 수 있습니다.']
        ]),
        text('DB 변경은 커밋 전이라면 DB LUW에서 롤백할 수 있습니다. 여러 변경을 묶는 방법은 [[bc414-02|Database Change Bundling]]에서 이어집니다.',
          '**표기 확인** · WA는 Work Area, ITAB은 Internal Table입니다. `@`는 ABAP 호스트 변수 표시이고 `<...>`는 실제 이름이나 조건으로 바꿔 씁니다. 문법 표는 필기대로 `@`를 붙였고, 실습 코드는 다른 Unit처럼 `@` 없는 구문법입니다. 두 표기는 [[abap-sql-guide|DB 변경 문법]]에서 비교하세요.')
      ]
    }
  ];
  const bc414NotesByPage = {
    2: {
      title: insertTitle, status: '실습 정리 · INSERT · UPDATE · MODIFY · DELETE', desc: 'INSERT · UPDATE · MODIFY · DELETE', more: dbChangeNotes,
      aliases: ['INSERT FROM TABLE', 'ACCEPTING DUPLICATE KEYS', 'ZTCONNECT_F##', 'DB Table에 여러 행 추가'],
      blocks: [
        table(['DB Table에 넣을 데이터', '어디에 담겨 있나요?', '구문법'], [
          ['한 행', 'Work Area · GS_CONNECT', '`INSERT … FROM gs_connect.`'],
          ['여러 행', 'Internal Table · GT_CONNECT', '`INSERT … FROM TABLE gt_connect.`'],
          ['여러 행 중 중복 Key는 건너뛰기', 'Internal Table · GT_CONNECT', '`FROM TABLE` 뒤에 `ACCEPTING DUPLICATE KEYS`']
        ]),
        { type: 'callout', style: 'warning', title: '실습용 DB Table인지 먼저 확인하세요',
          body: '`ZTCONNECT_F##`의 ##를 본인 번호로 바꾸세요. 아래 세 코드는 상황에 따라 하나만 고릅니다. 같은 데이터로 연달아 실행하면 앞에서 넣은 Key가 중복될 수 있어요.' },
        { type: 'practice', title: insertTitle, steps: [
          { step: '1', where: 'SE11 · INSERT 작성 전', action: '대상 Table과 Key 확인', detail: '본인 실습용 ZTCONNECT_F##의 Key와 필드를 확인하세요. GS_CONNECT 한 행 또는 GT_CONNECT의 각 행이 DB Table에 맞아야 합니다.' },
          { step: '2', where: 'Program · 추가할 데이터를 채운 뒤', action: '행 수와 중복 처리 방식 선택', detail: '한 행은 FROM, 여러 행은 FROM TABLE을 씁니다. 중복 Key를 건너뛰고 나머지를 넣을 때만 ACCEPTING DUPLICATE KEYS를 붙이세요.',
            code: [insertOne, '* ' + insertMany, '* ' + insertSkipDuplicates.replace('\n', '\n* ')].join('\n') },
          { step: '3', where: 'INSERT 바로 다음', action: '반환 코드와 추가 건수 확인', detail: 'SY-SUBRC와 SY-DBCNT를 확인하세요. 여러 행 중 중복 Key를 건너뛰었다면 SY-SUBRC는 4여도 다른 행은 추가될 수 있습니다.' }
        ] },
        code('INSERT · Work Area 한 행 추가', insertOne),
        code('INSERT FROM TABLE · 여러 행 추가', insertMany),
        code('INSERT FROM TABLE · 중복 Key 건너뛰기', insertSkipDuplicates),
        table(['중복 Key가 있을 때', '실행 결과'], [
          ['한 행 · FROM gs_connect', '해당 행을 추가하지 않고 `SY-SUBRC = 4`가 됩니다.'],
          ['여러 행 · FROM TABLE만 사용', '`CX_SY_OPEN_SQL_DB`가 발생할 수 있습니다. 처리하지 않으면 Short Dump로 이어집니다.'],
          ['여러 행 · ACCEPTING DUPLICATE KEYS 사용', '중복 Key인 행을 건너뛰고 나머지는 추가합니다. 건너뛴 행이 있으면 `SY-SUBRC = 4`입니다.']
        ]),
        text('**필기 보완** · 실제로 추가한 행 수는 `SY-DBCNT`로 확인합니다. 예를 들어 3행 중 1행이 기존 Key와 겹치고 나머지 2행이 추가되면 `SY-SUBRC = 4`, `SY-DBCNT = 2`입니다.',
          '`INSERT gs_connect INTO TABLE gt_connect.`는 [[unit-05|Internal Table]]에만 행을 넣습니다. DB Table에 저장하는 구문은 [[abap-sql-guide|DB 변경 문법]]에서 비교하세요.')
      ]
    }
  };
  const getNextNumber = `DATA: gv_number TYPE n LENGTH 10,
      gv_rc     TYPE inri-returncode.

CALL FUNCTION 'NUMBER_GET_NEXT'
  EXPORTING
    nr_range_nr             = '01'
    object                  = '<OBJECT_NAME>'
  IMPORTING
    number                  = gv_number
    returncode              = gv_rc
  EXCEPTIONS
    interval_not_found      = 1
    number_range_not_intern = 2
    object_not_found        = 3
    quantity_is_0           = 4
    quantity_is_not_1       = 5
    interval_overflow       = 6
    buffer_overflow         = 7
    OTHERS                  = 8.

IF sy-subrc <> 0.
* 번호를 받지 못했으므로 저장을 진행하지 않는다
ENDIF.`;
  bc414NotesByPage[152] = {
    title: 'SNRO에서 Number Range Object 만들기', status: '실습 정리 · SNRO',
    desc: 'SNRO · Number Length Domain · NUMBER_GET_NEXT',
    aliases: ['SNRO', 'Number Range Object', 'Number Range', 'Number Length Domain', 'NUMBER_GET_NEXT', '채번'],
    blocks: [
      text('**Number Range Object**는 겹치면 안 되는 번호를 차례로 발급할 때 씁니다. [[sap-tcode-reference|SNRO]]에서 생성합니다. FI 전표 번호도 Number Range Object `RF_BELEG`로 관리합니다.'),
      { type: 'callout', style: 'point', title: 'Number Length Domain은 CHAR 또는 NUMC',
        body: 'Number Length Domain에는 Data Type이 `CHAR`나 `NUMC`인 [[bc430-01|Domain]]만 올 수 있습니다. 이 Domain의 길이가 발급할 번호의 길이가 됩니다.' },
      { type: 'practice', title: 'SNRO에서 Number Range Object 만들기', steps: [
        { step: '1', where: 'SNRO · 첫 화면', action: 'Object 이름 입력 후 Create', detail: '본인 실습용 이름은 Z 또는 Y로 시작하세요.' },
        { step: '2', where: 'SNRO · Object 속성', action: 'Number Length Domain과 Warning % 입력', detail: 'Short Text와 Long Text도 입력하고 저장하세요. Warning %는 남은 번호가 이 비율 아래로 내려가면 경고하는 기준입니다.' },
        { step: '3', where: 'SNRO · Number Ranges (Intervals)', action: '번호 구간 추가', detail: 'No.에는 구간 번호 01, From No.와 To Number에는 시작과 끝 번호를 입력하세요. Ext를 체크하지 않으면 SAP이 번호를 발급하는 Internal 구간입니다. 체크하면 번호를 직접 입력하는 External 구간입니다.' },
        { step: '4', where: 'Program · 번호가 필요한 위치', action: 'NUMBER_GET_NEXT 호출 후 SY-SUBRC 확인', detail: 'NR_RANGE_NR에는 구간 번호, OBJECT에는 SNRO에서 만든 이름을 넘기세요. SY-SUBRC가 0이면 GV_NUMBER에 새 번호가 들어 있습니다.', code: getNextNumber }
      ] },
      code('NUMBER_GET_NEXT · Internal 구간에서 다음 번호 받기', getNextNumber),
      text('**필기 보완** · 수업 필기는 SNRO에서 생성하는 것과 Number Length Domain의 타입까지입니다. 구간 추가와 [[unit-04|Function Module]] 호출은 실제로 번호를 받는 데 필요해 덧붙였습니다.',
        '`gv_rc`가 비어 있지 않으면 번호는 받았지만 남은 번호가 Warning % 기준에 들어왔다는 등의 경고입니다. Buffering을 켜면 빠르게 발급하는 대신 중간 번호가 빌 수 있습니다.')
    ]
  };
  /* BC401 · ABAP Objects. Printed Contents (p. v–vii). Add class notes by
     page to bc401NotesByPage, as in BC414, once a Lesson has been taught. */
  const bc401Units = [
    [1, 1, 'Introduction to Object-Oriented Programming',
      'Object-Oriented Programming Model을 살펴보고 UML로 Class의 구조와 관계를 그립니다.', [
        [3, 'Explaining the Object-Oriented Programming Model'],
        [15, 'Analyzing and Designing with Unified Modeling Language (UML)'],
        [27, 'Draw UML Diagrams', 1]
      ]],
    [2, 37, 'Fundamental Object-Oriented Syntax',
      'Local Class를 만들고 Object를 생성해 Method와 Attribute에 접근합니다. Constructor와 Class Constructor도 구현합니다.', [
        [39, 'Creating Local Classes'],
        [53, 'Create Local Classes', 2],
        [60, 'Creating Objects'],
        [67, 'Create Objects', 3],
        [71, 'Accessing Methods and Attributes'],
        [77, 'Call Methods', 4],
        [83, 'Implementing Constructors in Local Classes'],
        [87, 'Create and Use Constructors', 5],
        [95, 'Implementing Class Constructors in Local Classes'],
        [99, 'Create and Use Static Constructors', 6]
      ]],
    [3, 117, 'Inheritance and Casting',
      'Inheritance를 구현하고 Upcast, Polymorphism, Downcast로 이어 갑니다.', [
        [118, 'Implementing Inheritance'],
        [127, 'Implement Inheritance', 7],
        [137, 'Implementing Upcasts Using Inheritance'],
        [141, 'Implement Upcasts', 8],
        [146, 'Implementing Polymorphism Using Inheritance'],
        [151, 'Implement Polymorphism Using Inheritance', 9],
        [157, 'Implementing Downcasts Using Inheritance'],
        [161, 'Implement Downcasts', 10]
      ]],
    [4, 177, 'Interfaces and Casting',
      'Local Interface를 정의하고 구현한 뒤, Interface로 Polymorphism을 구현하고 Class Model을 연결합니다.', [
        [178, 'Defining and Implementing Local Interfaces'],
        [183, 'Define and Implement a Local Interface', 11],
        [193, 'Implementing Polymorphism Using Interfaces'],
        [197, 'Implement Polymorphism Using Interfaces', 12],
        [204, 'Integrating Class Models Using Interfaces'],
        [207, 'Integrate Class Models Using Interfaces', 13]
      ]],
    [5, 227, 'Object-Oriented Events',
      'Local Class와 Local Interface에서 Event를 구현하고 처리합니다.', [
        [228, 'Implementing Events in Local Classes'],
        [237, 'Implement Events in Local Classes', 14],
        [250, 'Implementing Events in Local Interfaces'],
        [251, 'Implement Handling of Interface Events', 15]
      ]],
    [6, 265, 'Object-Oriented Repository Objects',
      'Global Class와 Global Interface를 만들고 Class Builder의 추가 기능을 살펴봅니다.', [
        [266, 'Creating Global Classes'],
        [277, 'Implement a Global Class', 16],
        [287, 'Defining and Implementing Global Interfaces'],
        [291, 'Import and Implement a Global Interface', 17],
        [303, 'Using Further Functions of Class Builder']
      ]],
    [7, 315, 'Examples for Object-Oriented ABAP Programming',
      'Object-Oriented ABAP의 예로 ALV Grid Control과 BAdI를 살펴봅니다.', [
        [316, 'Using the ABAP List Viewer (ALV)'],
        [323, 'Implement the ALV Grid Control', 18],
        [329, 'Implement a Dialog Box with the ALV Grid Control', 19],
        [339, 'Describing Business Add-Ins (BAdIs)']
      ]],
    [8, 353, 'Global Classes in ABAP Development Tools',
      'Eclipse 기반 ABAP Development Tools (ADT)에서 Global Class와 Program을 편집합니다.', [
        [354, 'Developing ABAP Programs with Eclipse-Based Tools'],
        [363, 'Edit a Global Class and an Executable Program in ABAP Development Tools (ADT)', 20],
        [375, 'Use Refactoring Functions in ADT', 21]
      ]],
    [9, 387, 'Class-Based Exceptions',
      'Class-Based Exception을 정의하고 발생시키며, Exception을 처리하는 여러 방법을 살펴봅니다.', [
        [389, 'Explaining Class-Based Exceptions'],
        [395, 'Defining and Raising Exceptions'],
        [403, 'Implement Class-Based Exceptions', 22],
        [417, 'Implementing Advanced Exception Handling Techniques'],
        [425, 'Map Exceptions to Each Other', 23]
      ]],
    [10, 445, 'Unit Testing',
      'ABAP Unit으로 Unit Test를 실행하는 방법을 살펴봅니다.', [
        [446, 'Unit Testing with ABAP Unit'],
        [453, 'Execute an ABAP Unit Test', 24]
      ]],
    [11, 467, 'Object-Oriented Design Patterns',
      'Factory Method와 Singleton Pattern, Friendship을 사용한 Factory Class를 살펴봅니다.', [
        [469, 'Implementing Advanced Object-Oriented Techniques'],
        [479, 'Implementing Factory Methods and Singleton Patterns'],
        [483, 'Implement the Singleton Pattern', 25],
        [492, 'Implementing Factory Classes Using Friendship'],
        [495, 'Implement a Factory Class Using Friendship', 26]
      ]],
    [12, 513, 'Runtime Type Services',
      'Runtime Type Identification (RTTI)으로 실행 중에 Object Type의 속성을 확인합니다.', [
        [514, 'Using Runtime Type Identification (RTTI)'],
        [521, 'Describe Object Type Properties at Runtime', 27]
      ]],
    [13, 529, 'Persistent Objects and OO Transactions',
      'Persistent Object를 구현하는 방법을 살펴봅니다.', [
        [531, 'Implementing Persistent Objects']
      ]],
    [14, 541, 'Creation of a Comprehensive Object-Oriented Application',
      'UML Class Diagram을 그리고 종합 Object-Oriented Application을 개발합니다.', [
        [542, 'Developing a Comprehensive Object-Oriented Application'],
        [547, 'Draw an UML Class Diagram', 28],
        [551, 'Develop a Comprehensive Object-Oriented Application', 29]
      ]]
  ];
  // LCL_VEHICLE grows across Lessons 1–3 of Unit 2, as in the 12/30 class.
  const vehicleClass = `*Definition
CLASS lcl_vehicle DEFINITION.
  PUBLIC SECTION.
*Instance Method
    METHODS:
      set_attributes IMPORTING iv_make  TYPE string
                               iv_model TYPE string,
      display_attributes.
*Static Method
    CLASS-METHODS:
      display_n_o_vehicle.

  PROTECTED SECTION.
  PRIVATE SECTION.
*Instance Attribute
    DATA: mv_make  TYPE string,
          mv_model TYPE string.
*Static Attribute
    CLASS-DATA: gv_n_o_vehicle TYPE i.
ENDCLASS.

*Implementation
CLASS lcl_vehicle IMPLEMENTATION.
  METHOD set_attributes.
    mv_make  = iv_make.
    mv_model = iv_model.
    ADD 1 TO gv_n_o_vehicle.
  ENDMETHOD.
  METHOD display_attributes.
    WRITE: / icon_ws_plane AS ICON,
           / 'Name of Make : ', mv_make,
           / 'Name of Model : ', mv_model.
  ENDMETHOD.
  METHOD display_n_o_vehicle.
    WRITE: / 'Number of Vehicle : ', gv_n_o_vehicle.
  ENDMETHOD.
ENDCLASS.`;
  const vehicleData = `*변수 먼저 선언
DATA: go_vehicle1 TYPE REF TO lcl_vehicle,
      go_vehicle2 TYPE REF TO lcl_vehicle,
      go_vehicle3 TYPE REF TO lcl_vehicle.

DATA: gt_vehicles TYPE TABLE OF REF TO lcl_vehicle.`;
  const vehicleCreate = `*선언한 변수에 객체 생성
  CREATE OBJECT go_vehicle1.
  CREATE OBJECT go_vehicle2.
  go_vehicle3 = go_vehicle1.`;
  const vehicleCalls = `*객체로 Instance Method Calling
  CALL METHOD go_vehicle1->set_attributes
    EXPORTING
      iv_make  = 'Hyundai'
      iv_model = 'Sonata'.

  CALL METHOD go_vehicle2->set_attributes
    EXPORTING
      iv_make  = 'BMW'
      iv_model = 'M4'.

  CALL METHOD go_vehicle1->display_attributes.
  CALL METHOD go_vehicle2->display_attributes.

*Class로 Static Method Calling
  CALL METHOD lcl_vehicle=>display_n_o_vehicle.`;
  const vehicleShort = `go_vehicle1->set_attributes(
  EXPORTING
    iv_make  = 'Hyundai'
    iv_model = 'Sonata' ).`;
  const fuelClass = `* DEFINITION의 PUBLIC SECTION에 추가
    METHODS get_fuel
      RETURNING VALUE(rv_fuel) TYPE s_consum.

* DEFINITION의 PRIVATE SECTION에 추가
    DATA mv_fuel TYPE s_consum.

* IMPLEMENTATION에 추가
  METHOD get_fuel.
    rv_fuel = mv_fuel.
  ENDMETHOD.`;
  const fuelCalls = `DATA gv_fuel TYPE s_consum.

* CALL METHOD에서는 RECEIVING으로 받기
CALL METHOD go_vehicle1->get_fuel
  RECEIVING
    rv_fuel = gv_fuel.

* 변수처럼 연산식에 넣기
gv_fuel = go_vehicle1->get_fuel( ) + go_vehicle2->get_fuel( ).`;
  const readOnlyAttributes = `* DEFINITION의 PUBLIC SECTION
    DATA mv_make TYPE string READ-ONLY.
    CLASS-DATA gv_n_o_vehicle TYPE i READ-ONLY.`;
  const readAttributes = `DATA: gv_make   TYPE string,
      gv_number TYPE i.

gv_make   = go_vehicle1->mv_make.
gv_number = lcl_vehicle=>gv_n_o_vehicle.`;
  // 12/31: Constructors extend the same LCL_VEHICLE; Inheritance uses a small Report of its own.
  const constructorDefinition = `* DEFINITION의 PUBLIC SECTION에 추가
    METHODS constructor
      IMPORTING  iv_make  TYPE string
                 iv_model TYPE string
      EXCEPTIONS no_vehicle.`;
  const constructorMethod = `* IMPLEMENTATION에 추가
  METHOD constructor.
    SELECT COUNT(*)
      FROM svehicle
      WHERE make  = iv_make
        AND model = iv_model.
    IF sy-subrc <> 0.
      RAISE no_vehicle.
    ELSE.
      mv_make  = iv_make.
      mv_model = iv_model.
    ENDIF.

    ADD 1 TO gv_n_o_vehicle.
  ENDMETHOD.`;
  const constructorCreate = `  CREATE OBJECT go_vehicle1
    EXPORTING
      iv_make    = 'Audi'
      iv_model   = 'i8'
    EXCEPTIONS
      no_vehicle = 1
      OTHERS     = 2.
  IF sy-subrc = 0.
    APPEND go_vehicle1 TO gt_vehicles.
  ENDIF.`;
  const selfReference = `  METHOD set_attributes.
    me->mv_make  = iv_make.
    me->mv_model = iv_model.
  ENDMETHOD.`;
  const staticDefinition = `  PUBLIC SECTION.
    CLASS-DATA gv_max_vehicle TYPE i.
    CLASS-METHODS class_constructor.`;
  const staticMethod = `  METHOD class_constructor.
    gv_max_vehicle = 100.
  ENDMETHOD.`;
  const inheritanceReport = `REPORT zabap_f##_##.

*Super Class
CLASS lcl_vehicle DEFINITION.
  PUBLIC SECTION.
    CLASS-METHODS class_constructor.
    METHODS constructor IMPORTING iv_make TYPE string.
  PROTECTED SECTION.
    DATA mv_make TYPE string.
ENDCLASS.

*Sub Class
CLASS lcl_truck DEFINITION INHERITING FROM lcl_vehicle.
  PUBLIC SECTION.
    CLASS-METHODS class_constructor.
    METHODS constructor IMPORTING iv_make TYPE string.
ENDCLASS.

CLASS lcl_vehicle IMPLEMENTATION.
  METHOD class_constructor.
    WRITE / '1. Super Class - Static Constructor'.
  ENDMETHOD.
  METHOD constructor.
    WRITE / '4. Super Class - Instance Constructor'.
    mv_make = iv_make.
  ENDMETHOD.
ENDCLASS.

CLASS lcl_truck IMPLEMENTATION.
  METHOD class_constructor.
    WRITE / '2. Sub Class - Static Constructor'.
  ENDMETHOD.
  METHOD constructor.
    WRITE / '3. Sub Class - Instance Constructor 시작'.
    super->constructor( iv_make = iv_make ).
    WRITE: / '3. Sub Class - Instance Constructor 계속', mv_make.
  ENDMETHOD.
ENDCLASS.

DATA go_truck TYPE REF TO lcl_truck.

START-OF-SELECTION.
  CREATE OBJECT go_truck
    EXPORTING
      iv_make = 'Volvo'.`;
  const constructorTitle = 'CONSTRUCTOR로 Object를 만들면서 값 넣기';
  const staticTitle = 'CLASS_CONSTRUCTOR로 Static Attribute 초기화하기';
  const defineTitle = 'LCL_VEHICLE의 DEFINITION과 IMPLEMENTATION 작성하기';
  const createTitle = 'CREATE OBJECT로 Object 생성하고 Reference Variable에 담기';
  const callTitle = 'Object로 Instance Method, Class로 Static Method 호출하기';
  const functionalTitle = 'Functional Method · RETURNING으로 값 하나 돌려받기';
  const attributeTitle = 'Attribute 접근법 · READ-ONLY로 읽기만 허용하기';
  const bc401NotesByPage = {
    39: {
      title: defineTitle, status: '실습 정리 · LCL_VEHICLE', desc: 'DEFINITION · IMPLEMENTATION · Instance · Static',
      aliases: ['LCL_VEHICLE', 'CLASS-DATA', 'Instance Attribute', 'Static Attribute'],
      blocks: [
        text('Class는 무엇이 있는지 선언하는 **DEFINITION**과 Method의 코드를 쓰는 **IMPLEMENTATION**으로 나눕니다. Global Class와의 차이는 [[unit-04|Class와 Method]]에서 먼저 볼 수 있습니다.'),
        table(['구분', 'Attribute', 'Method', '값과 호출 기준'], [
          ['Instance', '`DATA` · `mv_make`', '`METHODS` · `set_attributes`', 'Object마다 따로 가집니다.'],
          ['Static', '`CLASS-DATA` · `gv_n_o_vehicle`', '`CLASS-METHODS` · `display_n_o_vehicle`', 'Class에 하나만 있고 모든 Object가 함께 씁니다.']
        ]),
        { type: 'practice', title: 'LCL_VEHICLE Local Class 작성하기', steps: [
          { step: '1', where: 'Report · DEFINITION의 PUBLIC SECTION', action: '밖에서 호출할 Method 선언', detail: 'Instance Method는 METHODS, Static Method는 CLASS-METHODS로 선언하세요. 받을 값은 IMPORTING에 적습니다.' },
          { step: '2', where: 'Report · DEFINITION의 PRIVATE SECTION', action: 'Class 안에서만 쓸 Attribute 선언', detail: 'Object마다 다른 값은 DATA, 모든 Object가 함께 쓸 값은 CLASS-DATA로 선언하세요.' },
          { step: '3', where: 'Report · DEFINITION 다음의 IMPLEMENTATION', action: '선언한 Method를 모두 구현', detail: 'METHOD와 ENDMETHOD 사이에 코드를 쓰세요. 완성한 코드를 문법 검사(Ctrl + F2)로 확인하세요.', code: vehicleClass }
        ] },
        code('LCL_VEHICLE · DEFINITION과 IMPLEMENTATION', vehicleClass),
        text('`gv_n_o_vehicle`은 `set_attributes`를 호출할 때마다 1씩 늘어납니다. 같은 Object에 두 번 호출하면 2가 늘어나므로 생성한 Object 수와 다를 수 있습니다.')
      ]
    },
    60: {
      title: createTitle, status: '실습 정리 · CREATE OBJECT', desc: 'TYPE REF TO · CREATE OBJECT',
      aliases: ['Reference Variable 선언', 'Object 생성', 'TABLE OF REF TO'],
      blocks: [
        text('변수를 먼저 선언하고 그 변수에 Object를 생성합니다. `TYPE REF TO`로 선언만 한 변수는 아직 아무 Object도 가리키지 않습니다.'),
        { type: 'practice', title: 'CREATE OBJECT로 LCL_VEHICLE Object 생성하기', steps: [
          { step: '1', where: 'Report · Class 다음, START-OF-SELECTION 앞', action: 'Reference Variable 선언', detail: 'TYPE REF TO 뒤에 Class 이름을 쓰세요. 여러 Object의 Reference를 모을 때는 TABLE OF REF TO로 Internal Table을 선언합니다.', code: vehicleData },
          { step: '2', where: 'Report · START-OF-SELECTION', action: 'CREATE OBJECT 실행', detail: 'Method를 호출하기 전에 생성하세요. 디버거에서 GO_VEHICLE1과 GO_VEHICLE3이 같은 Object를 가리키는지 확인하세요.', code: vehicleCreate }
        ] },
        code('LCL_VEHICLE · Reference Variable 선언', vehicleData),
        code('LCL_VEHICLE · CREATE OBJECT', vehicleCreate),
        { type: 'callout', style: 'point', title: 'Object는 3개가 아니라 2개예요',
          body: '`go_vehicle3 = go_vehicle1.`은 Reference를 복사합니다. 두 변수가 같은 Object를 가리키므로 한쪽으로 값을 바꾸면 다른 쪽에서도 바뀐 값이 보입니다.' }
      ]
    },
    71: {
      title: callTitle, status: '실습 정리 · Method · Attribute', desc: 'CALL METHOD · Functional Method · READ-ONLY',
      aliases: ['Instance Method Calling', 'Static Method Calling', 'CALL METHOD Short Syntax'],
      blocks: [
        table(['호출할 Method', '왼쪽에 쓰는 이름', '기호'], [
          ['Instance Method', 'Object를 담은 변수 · `go_vehicle1`', '`->`'],
          ['Static Method', 'Class 이름 · `lcl_vehicle`', '`=>`']
        ]),
        code('LCL_VEHICLE · CALL METHOD로 호출', vehicleCalls),
        text('`CALL METHOD` 없이 괄호로 쓰는 Short Syntax도 가능합니다.'),
        code('LCL_VEHICLE · Short Syntax로 호출', vehicleShort),
        text('아래는 Class 작성부터 Object 생성, Method 호출까지 이어 붙인 전체 코드입니다.'),
        code('LCL_VEHICLE · 전체 Report', ['REPORT zabap_f##_##.', vehicleClass, vehicleData, 'START-OF-SELECTION.', vehicleCreate, vehicleCalls].join('\n\n'))
      ],
      more: [
        { title: functionalTitle, aliases: ['Functional Method', 'RETURNING Parameter', 'RECEIVING', 'S_CONSUM'],
          blocks: [
            text('**Functional Method**는 `RETURNING` Parameter로 값을 돌려주는 Method입니다. RETURNING Parameter는 하나만 가질 수 있어서 호출 결과를 변수처럼 연산식에 넣을 수 있습니다.'),
            table(['위치', '쓰는 구문'], [
              ['Method 정의', '`RETURNING VALUE(rv_fuel) TYPE s_consum`'],
              ['CALL METHOD로 받을 때', '`RECEIVING rv_fuel = gv_fuel`'],
              ['연산식에 넣을 때', '`go_vehicle1->get_fuel( )`']
            ]),
            code('Functional Method · GET_FUEL 정의와 구현', fuelClass),
            code('Functional Method · RECEIVING과 연산식', fuelCalls),
            text('**필기 보완** · 필기의 “Exporting 해주는 값”은 호출한 쪽으로 돌려주는 값을 뜻합니다. `EXPORTING` Parameter만 있는 Method는 Functional Method가 아닙니다. `GET_FUEL`과 `MV_FUEL`은 필기의 RETURNING 구문을 실행해 보도록 붙인 이름입니다.')
          ] },
        { title: attributeTitle, aliases: ['Attribute 접근법', 'READ-ONLY Attribute'],
          blocks: [
            text('Attribute도 Method처럼 Instance는 `->`, Static은 `=>`로 접근합니다. 선언부에 `READ-ONLY`가 있으면 Class 밖에서는 읽기만 할 수 있습니다.'),
            code('Attribute · READ-ONLY 선언', readOnlyAttributes),
            code('Attribute · Class 밖에서 읽기', readAttributes),
            { type: 'callout', style: 'warning', title: 'PRIVATE SECTION에 있으면 밖에서 읽을 수 없어요',
              body: '앞의 `LCL_VEHICLE`은 두 Attribute를 PRIVATE SECTION에 선언했습니다. 위 코드를 쓰려면 PRIVATE SECTION의 선언을 지우고 PUBLIC SECTION에 READ-ONLY로 선언하세요. READ-ONLY는 PUBLIC SECTION에서만 쓸 수 있습니다.' }
          ] }
      ]
    },
    83: {
      title: constructorTitle, status: '실습 정리 · CONSTRUCTOR', desc: 'CONSTRUCTOR · RAISE · me->',
      aliases: ['CONSTRUCTOR Method', 'RAISE no_vehicle', 'SVEHICLE'],
      blocks: [
        text('**CONSTRUCTOR**는 `CREATE OBJECT`를 실행할 때 자동으로 실행되는 Instance Method입니다. `set_attributes`를 따로 호출하지 않아도 Object를 만들면서 값을 넣을 수 있습니다.'),
        { type: 'practice', title: constructorTitle, steps: [
          { step: '1', where: 'Report · DEFINITION의 PUBLIC SECTION', action: 'CONSTRUCTOR 선언', detail: '이름은 반드시 CONSTRUCTOR로 쓰세요. 받을 값은 IMPORTING, 만들지 못한 이유는 EXCEPTIONS에 적습니다.', code: constructorDefinition },
          { step: '2', where: 'Report · IMPLEMENTATION', action: '값을 확인하고 Attribute에 저장', detail: '조건에 맞지 않으면 RAISE로 끝내고, 맞으면 받은 값을 Attribute에 넣으세요.', code: constructorMethod },
          { step: '3', where: 'Report · START-OF-SELECTION', action: 'CREATE OBJECT에서 값 전달', detail: 'EXPORTING으로 값을 넘기고 바로 다음에 SY-SUBRC를 확인하세요. 0일 때만 Internal Table에 추가합니다.', code: constructorCreate }
        ] },
        code('CONSTRUCTOR · DEFINITION에 선언', constructorDefinition),
        code('CONSTRUCTOR · IMPLEMENTATION에 구현', constructorMethod),
        code('CONSTRUCTOR · CREATE OBJECT에서 값 전달', constructorCreate),
        { type: 'callout', style: 'warning', title: 'RAISE 조건을 필기와 다르게 적었어요',
          body: '필기에는 `IF sy-subrc = 0.`일 때 `RAISE no_vehicle.`로 되어 있습니다. 이대로면 SVEHICLE에 **있는** 차량일 때 예외가 발생합니다. 예외 이름이 `no_vehicle`이므로 없는 차량일 때 발생하도록 `<> 0`으로 적었습니다. 이미 있는 차량을 막는 과제라면 `= 0`이 맞습니다.' },
        text('**필기 보완** · 예외가 발생하면 Object가 생성되지 않아 `go_vehicle1`은 비어 있습니다. 이 상태로 Method를 호출하면 [[abap-error-guide|OBJECTS_OBJREF_NOT_ASSIGNED]]가 발생합니다.',
          'CONSTRUCTOR에 필수 Parameter를 넣으면 앞에서 쓴 `CREATE OBJECT go_vehicle1.`에도 값을 넘겨야 합니다. `set_attributes`를 남겨 둔다면 그 안의 `ADD 1 TO gv_n_o_vehicle.`은 지우세요. 두 곳에 있으면 Object 하나를 2로 셉니다.')
      ],
      more: [
        { title: 'Self Reference · me->로 자기 Object 가리키기', aliases: ['Self Reference', 'me->'],
          blocks: [
            text('`me->`는 지금 실행 중인 Object 자신을 가리킵니다. Instance Method 안에서 자기 Attribute나 Method 앞에 씁니다.'),
            code('Self Reference · me->로 Attribute 접근', selfReference),
            text('**필기 보완** · 필기에는 `me->`만 있어 예제를 덧붙였습니다. `mv_make`와 `me->mv_make`는 같은 Attribute입니다. Method 안에 이름이 같은 변수나 Parameter가 있을 때는 `me->`를 붙여야 Attribute를 가리킵니다.')
          ] }
      ]
    },
    95: {
      title: staticTitle, status: '실습 정리 · CLASS_CONSTRUCTOR', desc: 'Static Constructor · CLASS_CONSTRUCTOR',
      aliases: ['Static Constructor', 'CLASS_CONSTRUCTOR'],
      blocks: [
        text('**Static Constructor**는 Class의 첫 Object를 만들거나 Static Attribute·Static Method에 처음 접근하기 전에 자동으로 실행됩니다. 같은 Internal Session에서 한 번만 실행되므로 모든 Object가 함께 쓰는 값을 초기화할 때 사용합니다.'),
        table(['비교', 'CONSTRUCTOR', 'CLASS_CONSTRUCTOR'], [
          ['실행 시점', 'Object를 생성할 때마다', 'Class에 처음 접근하기 전 한 번'],
          ['초기화 대상', '각 Object의 Instance Attribute', 'Class가 함께 쓰는 Static Attribute'],
          ['선언', '`METHODS constructor`', '`CLASS-METHODS class_constructor`'],
          ['Parameter · Exception', 'IMPORTING과 EXCEPTIONS 선언 가능', '선언할 수 없음'],
          ['첫 Object를 만들 때', '나중에 실행', '먼저 실행']
        ]),
        { type: 'practice', title: staticTitle, steps: [
          { step: '1', where: 'Report · DEFINITION의 PUBLIC SECTION', action: 'Static Attribute와 CLASS_CONSTRUCTOR 선언', detail: 'CLASS_CONSTRUCTOR에는 Parameter나 Exception을 적지 않습니다.', code: staticDefinition },
          { step: '2', where: 'Report · IMPLEMENTATION', action: '처음 넣을 값 작성', detail: 'Static Attribute에만 값을 넣으세요. Instance Attribute에는 접근할 수 없습니다.', code: staticMethod },
          { step: '3', where: 'Report · START-OF-SELECTION', action: 'Static Attribute 출력', detail: 'CLASS_CONSTRUCTOR를 직접 호출하지 말고 Static Attribute를 읽어 값이 들어 있는지 확인하세요.', code: 'WRITE: / lcl_vehicle=>gv_max_vehicle.' }
        ] },
        code('CLASS_CONSTRUCTOR · DEFINITION에 선언', staticDefinition),
        code('CLASS_CONSTRUCTOR · IMPLEMENTATION에 구현', staticMethod),
        code('CLASS_CONSTRUCTOR · 첫 접근으로 확인', 'WRITE: / lcl_vehicle=>gv_max_vehicle.'),
        text('첫 접근 전에 CLASS_CONSTRUCTOR가 실행되어 100이 출력됩니다. 이후 Object를 더 만들어도 다시 실행되지 않습니다. Super Class가 있을 때의 순서는 [[bc401-03|Constructor 실행 순서]]에서 이어집니다.')
      ]
    },
    118: {
      title: 'Inheritance · super->constructor로 Super Class 초기화하기', status: '실습 정리 · Constructor · PROTECTED SECTION', desc: 'INHERITING FROM · super->constructor · PROTECTED SECTION',
      aliases: ['INHERITING FROM', 'super->constructor', 'Super Class', 'Sub Class'],
      blocks: [
        text('**Inheritance**는 Super Class(부모)의 Attribute와 Method를 Sub Class(자식)가 물려받는 것입니다. Sub Class의 DEFINITION에 `INHERITING FROM`을 적습니다.'),
        table(['하려는 일', '구문', '위치'], [
          ['Super Class 지정', '`CLASS lcl_truck DEFINITION INHERITING FROM lcl_vehicle.`', 'Sub Class의 DEFINITION'],
          ['Super Class의 CONSTRUCTOR 호출', '`super->constructor( iv_make = iv_make ).`', 'Sub Class의 CONSTRUCTOR']
        ]),
        text('Sub Class에 CONSTRUCTOR를 직접 만들면 그 안에서 `super->constructor( )`를 꼭 호출해야 합니다. 이 호출이 끝나야 Sub Class에서 Instance Attribute를 사용할 수 있습니다.'),
        { type: 'callout', style: 'point', title: 'Object는 Sub Class의 것 하나만 생겨요',
          body: '필기의 “부모 Class에 object가 생성되면 자식 Class에도 자동으로 생성됨”은 방향을 바꿔 이해하세요. **Sub Class Object를 만들면** Super Class의 CONSTRUCTOR도 실행되어 물려받은 부분까지 초기화됩니다. Super Class Object만 만들면 Sub Class에는 아무 일도 일어나지 않습니다.' },
        text('**필기 보완** · `INHERITING FROM` 구문과 Sub Class 이름 `LCL_TRUCK`은 필기의 `super->constructor`를 실행해 보도록 덧붙였습니다. Class의 기본 구조는 [[bc401-02|LCL_VEHICLE의 DEFINITION과 IMPLEMENTATION 작성하기]]에서 확인하세요.')
      ],
      more: [
        { title: 'Inheritance · Constructor 실행 순서 확인하기', aliases: ['Constructor 실행 순서', 'Inheritance Constructor 순서'],
          blocks: [
            text('Sub Class의 첫 Object를 만들면 아래 순서로 실행됩니다.'),
            table(['순서', 'Class', '실행되는 Constructor'], [
              ['1', 'Super Class(부모)', 'Static Constructor'],
              ['2', 'Sub Class(자식)', 'Static Constructor'],
              ['3', 'Sub Class(자식)', 'Instance Constructor 시작'],
              ['4', 'Super Class(부모)', 'Instance Constructor'],
              ['다시 3', 'Sub Class(자식)', '`super->constructor( )` 다음 줄부터 계속']
            ]),
            text('필기의 “3, 4 교차순환”은 Sub Class의 CONSTRUCTOR가 먼저 시작하고, `super->constructor( )`에서 Super Class로 갔다가 다시 돌아온다는 뜻입니다. 두 번째 Object부터는 1과 2가 실행되지 않습니다.'),
            code('Inheritance · Constructor 실행 순서 Report', inheritanceReport)
          ] },
        { title: 'PROTECTED SECTION · Sub Class까지 접근 허용하기', aliases: ['PROTECTED SECTION', 'Protected Attribute'],
          blocks: [
            table(['선언한 위치', '자신의 Class', 'Sub Class', 'Class 밖'], [
              ['PUBLIC SECTION', '접근 가능', '접근 가능', '접근 가능'],
              ['PROTECTED SECTION', '접근 가능', '접근 가능', '접근 불가'],
              ['PRIVATE SECTION', '접근 가능', '접근 불가', '접근 불가']
            ]),
            text('Sub Class에서 써야 하지만 밖에는 숨길 Attribute와 Method를 PROTECTED SECTION에 선언합니다. 위 Report에서 `LCL_TRUCK`이 `mv_make`를 읽을 수 있는 이유도 Super Class가 PROTECTED SECTION에 선언했기 때문입니다.')
          ] }
      ]
    }
  };
  const printedUnitId = (prefix, number) => prefix + '-' + String(number).padStart(2, '0');
  // Unit pages for courses whose printed Contents list both Lessons and Exercises.
  function putPrintedUnit(course, stepPrefix, courseTitle, notesByPage, [number, page, title, summary, entries], extraAliases = [], dates = '') {
    const prefix = course.toLowerCase();
    const tabs = [];
    const sections = [];
    const exercises = entries.filter(([, , exercise]) => exercise);
    let lesson = 0;
    for (const [p, name, exercise] of entries) {
      const tab = exercise ? 'ex' : 'l' + (++lesson);
      const badge = exercise ? 'Exercise ' + exercise : 'Lesson ' + lesson;
      const note = notesByPage[p];
      if (!exercise) {
        tabs.push({ id: tab, kind: 'lesson', badge: 'L' + lesson, page: 'p. ' + p,
          pending: !note, label: name, desc: note?.desc || note?.title || course + ' · Unit ' + number + ' · p. ' + p });
      }
      const entry = note ? { tab, badge, page: 'p. ' + p, title: note.title, blocks: note.blocks }
        : pendingSec(tab, badge, 'p. ' + p, name, '수업 필기 준비 중');
      entry.kind = exercise ? 'exercise' : 'lesson';
      entry.aliases = [badge, course + ' Unit ' + number + ' ' + badge];
      if (note) entry.aliases.push(name, ...note.aliases);
      if (exercise) entry.aliases.push(course + ' ' + badge);
      sections.push(entry);
      for (const { title, aliases, blocks } of note?.more || []) {
        sections.push({ tab, badge, page: 'p. ' + p, kind: entry.kind, title, aliases, blocks });
      }
    }
    if (exercises.length) {
      const range = exercises[0][2] + (exercises.length > 1 ? '–' + exercises.at(-1)[2] : '');
      tabs.push({ id: 'ex', kind: 'exercise', badge: 'Ex ' + range, label: 'Exercise ' + range,
        page: 'p. ' + exercises.map(([p]) => p).join(' · '), pending: exercises.every(([p]) => !notesByPage[p]) });
    }
    putCourseUnit(course, prefix, 'abap-' + prefix, stepPrefix, number, title, title, page,
      summary, [title, ...extraAliases], tabs, sections, dates);
    const doc = docs[printedUnitId(prefix, number)];
    doc.subtitle = course + ' · ' + courseTitle;
    doc.unitMeta.contents = entries.map(([p, name, exercise]) => ({
      page: p, label: exercise ? 'Exercise ' + exercise : 'Lesson', name, status: notesByPage[p]?.status || '준비 중'
    }));
  }
  for (const unit of bc414Units) {
    const first = unit[0] === 1;
    const numbers = unit[0] === 6;
    putPrintedUnit('BC414', 'B', 'Programming Database Updates', bc414NotesByPage, unit,
      first ? ['BC414 Programming Database Updates', ...[bc414NotesByPage[2], ...dbChangeNotes].flatMap(note => note.aliases)]
        : numbers ? ['Number Range Object', 'Number Length Domain', 'NUMBER_GET_NEXT'] : [],
      first ? '12/24 · 12/28' : numbers ? '12/30' : '');
  }
  for (const unit of bc401Units) {
    putPrintedUnit('BC401', 'O', 'ABAP Objects', bc401NotesByPage, unit,
      unit[0] === 1 ? ['BC401 ABAP Objects'] : unit[0] === 2 ? ['LCL_VEHICLE', 'Functional Method', 'READ-ONLY Attribute', 'Static Constructor', 'Self Reference']
        : unit[0] === 3 ? ['INHERITING FROM', 'super->constructor', 'PROTECTED SECTION'] : [],
      unit[0] === 2 ? '12/30 · 12/31' : unit[0] === 3 ? '12/31' : '');
  }

  const unitOrder = [
    ...[1, 2, 3, 4, 5, 6, 7, 13].map(n => `unit-${String(n).padStart(2, '0')}`),
    ...Array.from({ length: 9 }, (_, i) => `bc430-${String(i + 1).padStart(2, '0')}`),
    ...Array.from({ length: 6 }, (_, i) => `bc410-${String(i + 1).padStart(2, '0')}`),
    ...[1, 2, 3, 4, 5, 7].map(n => `bc405-${String(n).padStart(2, '0')}`),
    ...bc414Units.map(([number]) => printedUnitId('bc414', number)),
    ...bc401Units.map(([number]) => printedUnitId('bc401', number))
  ];
  const connections = {
    'unit-01': ['unit-02', 'bc410-01', 'bc414-03', 'sap-tcode-reference', 'sap-gui-shortcuts'],
    'unit-02': ['unit-01', 'unit-03', 'sap-tcode-reference', 'sap-gui-shortcuts'],
    'unit-03': ['unit-02', 'unit-04', 'unit-05', 'abap-useful-syntax', 'sap-tcode-reference'],
    'unit-04': ['unit-03', 'unit-05', 'bc414-04', 'sap-tcode-reference', 'bc405-05', 'bc401-02', 'bc401-06', 'bc401-09'],
    'unit-05': ['unit-03', 'unit-06', 'unit-07', 'bc430-02', 'bc405-05', 'bc405-07'],
    'unit-06': ['unit-05', 'unit-07', 'bc430-01', 'bc430-03', 'bc430-04', 'bc405-07', 'bc414-01'],
    'unit-07': ['unit-05', 'unit-06', 'bc430-09', 'bc405-01', 'bc405-02'],
    'unit-13': ['bc430-07', 'bc401-07', 'sap-tcode-reference'],
    'bc430-01': ['bc430-02', 'bc430-03', 'unit-06', 'bc414-06', 'sap-tcode-reference'],
    'bc430-02': ['bc430-01', 'bc430-03', 'unit-03', 'unit-05'],
    'bc430-03': ['bc430-02', 'bc430-04', 'bc414-01', 'bc430-05', 'unit-06', 'bc410-01'],
    'bc430-04': ['bc430-03', 'unit-06', 'sap-tcode-reference'],
    'bc430-05': ['bc430-03', 'bc430-06', 'bc430-08'],
    'bc430-06': ['bc430-02', 'bc430-07', 'sap-tcode-reference'],
    'bc430-07': ['bc430-03', 'bc430-06', 'unit-13', 'sap-tcode-reference'],
    'bc430-08': ['bc430-01', 'bc430-05', 'bc430-09', 'sap-tcode-reference'],
    'bc430-09': ['bc430-02', 'bc430-05', 'bc430-08', 'unit-07', 'bc405-02', 'sap-tcode-reference'],
    'bc410-01': ['bc410-02', 'bc410-03', 'unit-01', 'unit-02', 'bc430-03', 'bc405-05', 'sap-tcode-reference', 'sap-gui-shortcuts'],
    'bc410-02': ['bc410-01', 'bc410-03', 'bc405-05', 'sap-tcode-reference', 'sap-gui-shortcuts'],
    'bc410-03': ['bc410-01', 'bc410-02', 'bc410-04', 'unit-04', 'sap-tcode-reference'],
    'bc410-04': ['bc410-02', 'bc410-03', 'bc410-05', 'unit-03', 'unit-04', 'bc430-05', 'bc430-09', 'bc405-02', 'sap-tcode-reference', 'sap-gui-shortcuts'],
    'bc410-05': ['bc410-01', 'bc410-04', 'bc410-06', 'sap-tcode-reference'],
    'bc410-06': ['bc410-01', 'bc410-05', 'bc405-02', 'sap-tcode-reference'],
    'bc405-01': ['unit-07', 'bc405-02', 'sap-tcode-reference'],
    'bc405-02': ['unit-07', 'bc405-01', 'bc405-03', 'bc410-01', 'bc410-04', 'bc410-06', 'bc430-09', 'sap-tcode-reference', 'sap-gui-shortcuts'],
    'bc405-03': ['bc405-02', 'bc410-01', 'unit-04', 'unit-05', 'bc430-02', 'bc405-04', 'bc405-05', 'bc401-02', 'bc401-07', 'sap-gui-shortcuts'],
    'bc405-04': ['bc405-03', 'bc405-05', 'unit-04', 'unit-05', 'bc430-02', 'sap-tcode-reference'],
    'bc405-05': ['bc405-03', 'bc405-04', 'bc410-01', 'bc410-02', 'unit-04', 'unit-05', 'bc401-05', 'sap-tcode-reference', 'sap-gui-shortcuts'],
    'bc405-07': ['unit-05', 'unit-06', 'bc414-01'],
    'bc405-08': ['bc405-02', 'unit-05', 'bc410-04', 'sap-tcode-reference', 'bc414-10'],
    'bc414-01': ['unit-06', 'bc430-03', 'bc405-07', 'bc414-02'],
    'bc414-02': ['bc414-01', 'bc414-03', 'bc414-04', 'bc414-05'],
    'bc414-03': ['bc414-02', 'bc414-04', 'unit-01'],
    'bc414-04': ['bc414-02', 'bc414-03', 'bc414-05', 'unit-04'],
    'bc414-05': ['bc414-02', 'bc414-04', 'bc414-10'],
    'bc414-06': ['bc414-01', 'bc414-07', 'bc430-01', 'unit-04', 'sap-tcode-reference'],
    'bc414-07': ['bc414-04', 'bc414-06'],
    'bc414-08': ['unit-04', 'bc414-04', 'bc401-13'],
    'bc414-09': ['bc430-03', 'bc414-01'],
    'bc414-10': ['bc414-05', 'unit-02', 'bc405-08'],
    'bc401-01': ['bc401-02', 'bc401-14', 'unit-04'],
    'bc401-02': ['bc401-01', 'bc401-03', 'unit-04', 'bc405-03'],
    'bc401-03': ['bc401-02', 'bc401-04', 'bc401-12'],
    'bc401-04': ['bc401-03', 'bc401-05', 'bc401-06'],
    'bc401-05': ['bc401-02', 'bc401-04', 'bc405-05'],
    'bc401-06': ['bc401-02', 'bc401-04', 'bc401-08', 'unit-04', 'sap-tcode-reference'],
    'bc401-07': ['bc401-05', 'bc405-03', 'bc405-04', 'bc405-05', 'unit-13'],
    'bc401-08': ['bc401-06', 'bc401-10'],
    'bc401-09': ['bc401-03', 'unit-04'],
    'bc401-10': ['bc401-06', 'bc401-08'],
    'bc401-11': ['bc401-02', 'bc401-04', 'bc401-14'],
    'bc401-12': ['bc401-03', 'bc401-06'],
    'bc401-13': ['bc401-06', 'bc414-02', 'bc414-08'],
    'bc401-14': ['bc401-01', 'bc401-11']
  };
  for (const [id, targets] of Object.entries(connections)) docs[id].sections.push(related(targets));
  for (const [id, term] of [['bc414-01', 'DB 변경 문법'], ['bc414-02', 'SAP LUW'], ['bc414-03', 'Lock Object']]) {
    const refs = docs[id].sections.find(s => s.title === '관련 문서');
    refs.blocks[0].paragraphs.push('ABAP SQL 가이드 · [[abap-sql-guide|' + term + ']]');
  }

  docs['abap-thinking-flow'] = {
    id: 'abap-thinking-flow',
    track: 'abap',
    studentOnly: true,
    stepNum: '',
    categoryId: '학습 가이드',
    hideSectionNumbers: true,
    hideToc: true,
    title: 'Report Program',
    hideIntro: true,
    subtitle: 'Internal Table 구조 · Internal Table 만들기 · 사고 흐름 · 데이터 삽입 · 검색조건 · 데이터 계산',
    hideAllTab: true,
    defaultTab: 'overview',
    sidebarTabs: true,
    sectionTabs: [
      { id: 'overview', label: 'Internal Table 구조', hideCount: true, desc: 'Internal Table부터 Work Area, Data Element, Domain까지 참조 관계를 확인합니다.' },
      { id: 'build-table', label: 'Internal Table 만들기', hideCount: true, desc: 'Internal Table에 필요한 Structure부터 Data Element·Domain까지, 없는 타입을 거슬러 찾아 준비합니다.' },
      { id: 'flow', label: '사고 흐름', hideCount: true, desc: '입력부터 조회·처리·출력까지 Report를 만드는 순서입니다.' },
      { id: 'decision-tree', label: '데이터 삽입', hideCount: true, desc: '필요한 칼럼이 DB Table에 있나요? SELECT·JOIN으로 검색조건에 맞는 원본을 가져와요.' },
      { id: 'selection-conditions', label: '검색조건', hideCount: true, desc: 'DB·계산용·출력용 중 조건을 적용할 위치를 정하고, 입력값을 비교하는 방법을 골라보세요.' },
      { id: 'data-calculation', label: '데이터 계산', hideCount: true, desc: '조회한 원본으로 새 결과를 만들어요. Work Area·COLLECT·LOOP·MODIFY를 연결해 봐요.' }
    ],
    aliases: ['Report Program', 'Report Program 사고 흐름', 'Report Program 사고흐름', 'Report Program 사고 흐름 한눈에 보기', 'ABAP 사고 흐름', '사고 흐름', '사고흐름', 'ABAP 사고법', 'ABAP 사고 흐름 한눈에 보기', 'Report Program 전체 사고 지도', '입력부터 ALV', 'SAP List Viewer', 'ALV', 'CL_SALV_TABLE', '오븐 비유', '오븐 트레이', '트레이', '출력용 테이블', '계산용 테이블', 'Internal Table 만들기', '계산용 칼럼 고르기', '검색조건 Decision Tree', '출생연도 검색', 'LOOP 안과 밖', '라벨링 처리 위치', '검색조건 적용 위치', '계산 전후 필터', 'gs_data 수정 반영', '데이터 계산', '계산용 Work Area'],
    tcodes: [],
    specs: {},
    summary: '',
    sections: [
      section(
        'Internal Table 구조',
        {
          type: 'nested',
          caption: 'Work Area 하나에는 여러 필드가 있어요. SBOOK의 세 필드와 각 필드가 참조하는 Data Element를 함께 봅니다.',
          root: {
            title: 'INTERNAL TABLE',
            code: 'gt_bookings',
            desc: '예약 여러 행을 담는 Internal Table: `DATA gt_bookings TYPE TABLE OF sbook.` 아래 gs_booking은 이 Table의 한 행을 읽어 처리하는 별도 Work Area예요.',
            children: [
              {
                title: 'WORK AREA',
                code: 'SBOOK · gs_booking',
                desc: '`DATA gs_booking LIKE LINE OF gt_bookings.`로 선언해요. READ TABLE 또는 LOOP AT ... INTO로 읽은 예약 한 행의 값이 각 필드에 담겨요. 아래는 SBOOK의 여러 필드 중 세 개만 보여준 예시예요.',
                items: [
                  {
                    name: 'CARRID 필드의 값', example: "'LH'",
                    sub: '값 위치: `gs_booking-carrid`<br>타입 참조: [[bc430-02|Data Element]] `S_CARR_ID`<br>항공사 코드'
                  },
                  {
                    name: 'CONNID 필드의 값', example: "'0400'",
                    sub: '값 위치: `gs_booking-connid`<br>타입 참조: [[bc430-02|Data Element]] `S_CONN_ID`<br>항공편 연결 번호'
                  },
                  {
                    name: 'FLDATE 필드의 값', example: "'20261201'",
                    sub: '값 위치: `gs_booking-fldate`<br>타입 참조: [[bc430-02|Data Element]] `S_DATE`<br>출발일'
                  }
                ],
                children: [
                  {
                    title: 'DATA ELEMENT',
                    badge: 'CONNID 타입 참조 확대',
                    code: 'S_CONN_ID',
                    desc: '위 CONNID 필드가 타입으로 참조하는 객체예요. 필드의 의미(항공편 연결 번호) · 레이블을 정의하고, 기술 속성은 아래 Domain을 참조합니다. 실제 값 0400이 Data Element에 저장되는 것은 아니에요.',
                    children: [
                      {
                        title: 'Domain',
                        badge: '참조',
                        code: 'S_CONN_ID',
                        desc: '위 Data Element와 이름이 같은 별도 객체입니다. 여러 DATA ELEMENT가 같은 Domain을 공유할 수 있습니다.',
                        items: [
                          { name: 'DATA TYPE', example: 'NUMC', sub: '숫자 문자형' },
                          { name: '길이 · 소수 자릿수', example: '4자리 · 소수 없음' },
                          { name: '값 범위', example: '0000–9999', sub: 'NUMC 4자리의 표현 범위 · 실제 운항편 존재 여부와는 별개' }
                        ]
                      }
                    ]
                  }
                ]
              }
            ]
          }
        },
        text('Work Area 안에 담기는 것은 **각 필드의 실제 값**이고, Data Element는 각 필드가 참조하는 타입 정의예요. 서로 다른 여러 필드가 같은 Data Element를 참조할 수도 있어요. Local Structure의 필드는 `TYPE i` 또는 `TYPE c LENGTH 1`처럼 직접 선언할 수도 있으므로, 모든 필드에 반드시 Data Element가 필요한 것은 아니에요. 필드와 타입을 선언하는 방법은 [[unit-05|Internal Table 타입과 변수 선언]]에서 이어서 볼 수 있어요.')
      ),
      section(
        'Report 구조별 사고 프로세스',
        {
          type: 'flow',
          steps: [
            { badge: '1', title: '[[unit-07|검색조건 정하기]]', desc: '사용자에게 어떤 조건을 입력받을지 정하고 [[unit-07|`PARAMETERS`]]나 [[unit-07|`SELECT-OPTIONS`]]로 Selection Screen 입력칸을 준비해야 해요.' },
            { badge: '2', title: '[[unit-05|Type과 변수 선언하기]]', desc: '출력·계산에 필요한 한 줄 모양(`ts_`)을 정한 뒤 `gt_` Internal Table과 `gs_` Work Area를 순서대로 선언해야 해요. [[unit-07|`FOR`]] 뒤에 쓸 [[unit-07|참조 변수]]도 먼저 선언해 둬야 해요.' },
            { badge: '3', title: '[[unit-06|원본 데이터 가져오기]]', desc: '입력받은 검색조건에 맞는 원본 데이터를 DB에서 [[unit-06|`SELECT`]]해 Internal Table에 채워야 해요.' },
            { badge: '4', title: '[[unit-05|데이터 가공하고 마무리하기]]', desc: '[[unit-05|`LOOP`]]로 한 행씩 꺼내 [[unit-05|`READ TABLE`]]로 짝을 맞추고, [[unit-05|`MOVE-CORRESPONDING`]]·[[unit-05|`INSERT`]]·[[unit-05|`MODIFY`]]로 결과를 계산해 출력용 Table을 완성해야 해요.' }
          ]
        },
        {
          type: 'nested',
          root: {
            badge: 'REPORT',
            title: 'REPORT zabap_f##_##.',
            code: 'SCUSTOM + SBOOK',
            desc: '사전 사고: `SCUSTOM`(고객별 = 출력용 베이스 `gt_output`) + `SBOOK`(예약별 = 날짜별 예약 건수 계산용 `gt_data`)',
            children: [
              {
                badge: '선언부',
                title: '출력용 · 계산용 · 검색조건 선언',
                code: 'TYPES · DATA · SELECT-OPTIONS',
                desc: '어떤 오븐(`gt_`)·트레이(`gs_`)·검색조건(`so_`)이 필요한지 3덩어리로 준비. [[unit-05|다른 선언 방법 보기]] — Unit 5 Internal Table 타입과 변수 선언의 ‘선언 방법별 비교’',
                layout: 'wide',
                items: [
                  {
                    name: '출력용 테이블',
                    sequence: ['ts_output', 'gt_output', 'gs_output'],
                    sub: '화면에 보여 줄 최종 뼈대 구조',
                    snippet: `TYPES: BEGIN OF ts_output,
         id      TYPE scustom-id,
         name    TYPE scustom-name,
         bookcnt TYPE i,
         grade   TYPE c LENGTH 1,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.
DATA go_salv TYPE REF TO cl_salv_table.`
                  },
                  {
                    name: '계산용 테이블',
                    sequence: ['ts_data', 'gt_data', 'gs_data'],
                    sub: '연결 키와 집계값(`customid`, `bookcnt`)만 선언',
                    snippet: `TYPES: BEGIN OF ts_data,
         customid TYPE sbook-customid,
         bookcnt  TYPE i,
       END OF ts_data.
DATA gt_data TYPE TABLE OF ts_data.
DATA gs_data LIKE LINE OF gt_data.`
                  },
                  {
                    name: '검색조건 (`so_id` · `so_date`)',
                    sub: '`FOR` 뒤에는 미리 선언한 변수 지정',
                    snippet: `DATA gv_order_date TYPE sbook-order_date.
SELECT-OPTIONS: so_id   FOR gs_output-id,
                so_date FOR gv_order_date.`
                  }
                ]
              },
              {
                badge: 'INITIALIZATION',
                title: 'Selection Screen 표시 전 초기값 세팅 (`so_date`)',
                code: '화면 표시 전',
                snippet: `INITIALIZATION.
  so_date-sign   = 'I'.
  so_date-option = 'BT'.
  so_date-low    = sy-datum(4) && '0101'.
  so_date-high   = sy-datum.
  APPEND so_date.`
              },
              {
                badge: 'DISPLAY SELECTION SCREEN',
                title: 'Selection Screen 화면 표시 · 사용자 입력 대기',
                code: '자동 표시 · PBO',
                desc: '선언한 `PARAMETERS`·`SELECT-OPTIONS` 화면이 표시되어 실행(F8)을 기다림 (필드 숨김·동적 제어가 필요하면 `AT SELECTION-SCREEN OUTPUT` 사용)'
              },
              {
                badge: 'AT SELECTION-SCREEN',
                title: '입력값 검증 · 권한 체크 (`so_date[]`)',
                code: 'PAI · 체크 로직',
                desc: 'PUSHBUTTON의 USER-COMMAND는 AT SELECTION-SCREEN에서 SSCRFIELDS-UCOMM으로 확인합니다. 다음 [[bc405-02|AT SELECTION-SCREEN OUTPUT]]에서 입력칸을 바꾸세요.',
                snippet: `AT SELECTION-SCREEN.
  IF so_date[] IS INITIAL.
    MESSAGE '예약일 검색 조건을 입력해 주세요.' TYPE 'E'.
  ENDIF.`
              },
              {
                badge: 'START-OF-SELECTION',
                title: '메인 처리 로직 (조회 → 집계 → 합치기)',
                code: '핵심 처리',
                desc: '다른 Report에 조건을 넘길 때는 [[bc405-08|SUBMIT]], 조회한 목록을 넘길 때는 [[bc405-08|ABAP Memory]]를 확인하세요. T-Code를 실행할 때는 [[bc405-08|CALL TRANSACTION]], DB Table에 새 행을 넣을 때는 [[bc414-01|INSERT FROM TABLE]]을, 기존 행을 바꾸거나 지울 때는 [[bc414-01|DB UPDATE]]와 [[bc414-01|DB DELETE]]를 참고하세요.',
                children: [
                  {
                    badge: 'SELECT 1',
                    title: '출력용 뼈대 테이블 채우기 (`gt_output` ← `SCUSTOM`)',
                    code: 'SCUSTOM',
                    snippet: `SELECT id name
  FROM scustom
  INTO CORRESPONDING FIELDS OF TABLE gt_output
  WHERE id IN so_id.`
                  },
                  {
                    badge: 'SELECT 2',
                    title: '계산용 테이블 채우기 (`gt_data` ← `SBOOK`)',
                    code: 'SBOOK',
                    desc: '취소 예약을 제외해야 하면 `WHERE` 절에 `AND cancelled <> \'X\'` 추가',
                    snippet: `SELECT customid COUNT( * ) AS bookcnt
  FROM sbook
  INTO CORRESPONDING FIELDS OF TABLE gt_data
  WHERE customid   IN so_id
    AND order_date IN so_date
  GROUP BY customid.`
                  },
                  {
                    badge: 'LOOP AT ~ ENDLOOP',
                    title: '오븐(`gt_output`)에서 트레이(`gs_output`)를 꺼내 합치고 다시 밀어 넣기',
                    code: 'gt_output ⇐ gs_output ⇐ gs_data',
                    layout: 'stack',
                    items: [
                      {
                        name: '1. 계산용 트레이 비우기 (`gs_data`)',
                        snippet: `LOOP AT gt_output INTO gs_output.
  CLEAR gs_data.`
                      },
                      {
                        name: '2. 계산용 테이블에서 일치 행 읽기 (`gt_data` → `gs_data`)',
                        snippet: `  READ TABLE gt_data INTO gs_data WITH KEY customid = gs_output-id.`
                      },
                      {
                        name: '3. 트레이 값 대입 · 조건 분기 (`gs_data` → `gs_output`)',
                        snippet: `  IF sy-subrc = 0.
    gs_output-bookcnt = gs_data-bookcnt.
  ENDIF.
  IF gs_output-bookcnt > 10.
    gs_output-grade = 'P'.
  ELSEIF gs_output-bookcnt <= 4.
    gs_output-grade = 'S'.
  ELSE.
    gs_output-grade = 'G'.
  ENDIF.`
                      },
                      {
                        name: '4. 작업 끝난 트레이를 오븐 현재 자리에 반영 (`gs_output` → `gt_output`)',
                        sub: '루프가 현재 행을 기억해 `INDEX` 생략 가능 (`READ TABLE`이 `sy-tabix`를 덮어쓰므로 `INDEX sy-tabix` 직접 사용 주의)',
                        snippet: `  MODIFY gt_output FROM gs_output.
ENDLOOP.`
                      }
                    ]
                  }
                ]
              },
              {
                badge: 'END-OF-SELECTION / 출력',
                title: '완성된 출력용 Internal Table(`gt_output`)을 ALV로 표시',
                code: 'CL_SALV_TABLE · FACTORY → DISPLAY',
                desc: '출력 전에 조회·계산·`MODIFY`를 끝냅니다. **Screen 0100 · ALV Grid Control**을 지정한 과제는 [[bc405-03|ALV Grid Control]]에서 Custom Control과 Container를 연결하고 PBO에서 Grid를 표시합니다. 예약별 신호등과 행·Cell 색상은 [[bc405-04|INFO_FNAME과 CTAB_FNAME]], 정렬은 [[bc405-04|IT_SORT]], 열 순서와 제목은 [[bc405-04|IT_FIELDCATALOG]]에서 확인하세요. 클릭 동작은 [[bc405-05|C01 Include]]에 작성합니다. 오른쪽 버튼으로 여는 메뉴는 [[bc405-05|Context Menu]]에서 연결하세요. Button 위치에 따라 [[bc405-05|ALV List에 Button 넣기]] 또는 [[bc405-05|ALV Toolbar에 Button 추가하기]]를 참고하세요. SALV로 전체 화면을 출력할 때는 아래처럼 `FACTORY`에 `gt_output`을 넘기고 `go_salv`의 `DISPLAY`를 호출합니다. 실습 Program `ZABAP_F##_23`과 [[exam-2026-12-01|11/30 Exam 1-1]] · [[exam-2026-11-30-2|11/30 Exam 1-2]]에서도 전체 SALV 연결 코드를 확인할 수 있습니다.',
                snippet: `END-OF-SELECTION.
  TRY.
      CALL METHOD cl_salv_table=>factory
        IMPORTING
          r_salv_table = go_salv
        CHANGING
          t_table      = gt_output.
      CALL METHOD go_salv->display.
    CATCH cx_salv_msg.
      MESSAGE 'ALV 화면을 생성하지 못했습니다.'
        TYPE 'S' DISPLAY LIKE 'E'.
  ENDTRY.`
              }
            ]
          }
        },
        { type: 'widget', widgetId: 'knowledge-map-entry', title: 'Report Program 사고 흐름 한눈에 보기', summary: '입력부터 ALV까지 사고 흐름을 보고, 필요한 하위 탭의 설명으로 바로 이동합니다.' }
      ),
      section(
        '전체 코드 (SCUSTOM · SBOOK)',
        code('고객별 예약 건수 조회 Report 사고 흐름 전체 예제', `REPORT zabap_f##_##.

" [선언부] 출력용 테이블 (표시할 뼈대)
TYPES: BEGIN OF ts_output,
         id      TYPE scustom-id,
         name    TYPE scustom-name,
         bookcnt TYPE i,
         grade   TYPE c LENGTH 1,
       END OF ts_output.
DATA gt_output TYPE TABLE OF ts_output.
DATA gs_output LIKE LINE OF gt_output.
DATA go_salv TYPE REF TO cl_salv_table.

" [선언부] 계산용 테이블 (고객 ID별 예약 건수)
TYPES: BEGIN OF ts_data,
         customid TYPE sbook-customid,
         bookcnt  TYPE i,
       END OF ts_data.
DATA gt_data TYPE TABLE OF ts_data.
DATA gs_data LIKE LINE OF gt_data.

" [선언부] 검색조건 (FOR 뒤에는 선언된 변수 지정)
DATA gv_order_date TYPE sbook-order_date.
SELECT-OPTIONS: so_id   FOR gs_output-id,
                so_date FOR gv_order_date.

" [INITIALIZATION] Selection Screen 표시 전 초기 검색 기간 설정 (올해 1월 1일 ~ 오늘)
INITIALIZATION.
  so_date-sign   = 'I'.
  so_date-option = 'BT'.
  so_date-low    = sy-datum(4) && '0101'.
  so_date-high   = sy-datum.
  APPEND so_date.

" --> 여기서 Selection Screen이 자동 표시되어 사용자 입력 대기 (DISPLAY SELECTION SCREEN)

" [AT SELECTION-SCREEN] 입력값 검증 · 권한 체크
AT SELECTION-SCREEN.
  IF so_date[] IS INITIAL.
    MESSAGE '예약일 검색 조건을 입력해 주세요.' TYPE 'E'.
  ENDIF.

" [START-OF-SELECTION] 메인 데이터 조회 및 가공
START-OF-SELECTION.
  " 1) 출력용 뼈대 테이블 채우기 (SCUSTOM 기준)
  SELECT id name
    FROM scustom
    INTO CORRESPONDING FIELDS OF TABLE gt_output
    WHERE id IN so_id.

  " 2) 계산용 테이블 채우기 (SBOOK 조건별 예약 건수 집계)
  SELECT customid COUNT( * ) AS bookcnt
    FROM sbook
    INTO CORRESPONDING FIELDS OF TABLE gt_data
    WHERE customid   IN so_id
      AND order_date IN so_date
    GROUP BY customid.

  " 3) 계산용 테이블을 출력용 테이블에 합치기
  LOOP AT gt_output INTO gs_output.
    CLEAR gs_data.
    READ TABLE gt_data INTO gs_data WITH KEY customid = gs_output-id.
    IF sy-subrc = 0.
      gs_output-bookcnt = gs_data-bookcnt.
    ENDIF.

    IF gs_output-bookcnt > 10.
      gs_output-grade = 'P'.
    ELSEIF gs_output-bookcnt <= 4.
      gs_output-grade = 'S'.
    ELSE.
      gs_output-grade = 'G'.
    ENDIF.

    " LOOP 안에서는 현재 순회 행을 기억하므로 INDEX 생략 가능
    MODIFY gt_output FROM gs_output.
  ENDLOOP.

" [END-OF-SELECTION] 완성된 출력용 Internal Table을 ALV에 연결하고 표시
END-OF-SELECTION.
  TRY.
      CALL METHOD cl_salv_table=>factory
        IMPORTING
          r_salv_table = go_salv
        CHANGING
          t_table      = gt_output.
      CALL METHOD go_salv->display.
    CATCH cx_salv_msg.
      MESSAGE 'ALV 화면을 생성하지 못했습니다.'
        TYPE 'S' DISPLAY LIKE 'E'.
  ENDTRY.`)
      )
    ]
  };
  const progSec = (tab, title, ...blocks) => ({ tab, title, blocks });
  docs['sap-gui-programs'] = {
    id: 'sap-gui-programs',
    track: 'abap',
    studentOnly: true,
    stepNum: '',
    categoryId: '학습 가이드',
    sidebarTabs: true,
    defaultTab: 'zbc400',
    hideAllTab: true,
    filterTocByTab: true,
    hideSectionNumbers: true,
    title: 'SAP GUI 프로그램 정리표',
    subtitle: 'SE80 · Package ZBC400_F## · ZBC410_F## · ZBC405_F## 실습 Program 정리',
    aliases: ['SAP GUI 프로그램 정리표', '프로그램 정리표', '실습 프로그램 정리표', 'ZBC400_F##', 'ZBC410_F##', 'ZBC405_F##',
      'SAPMZQUIZM3_F##', 'Z_GET_EARLY_BOOKING_F##', 'ZTTBOOK_F##', 'YBOOKCUST_F##'],
    tcodes: [],
    specs: {
      'ZBC400_F##': 'BC400 · BC430 Report & Dictionary 실습',
      'ZBC410_F##': 'BC410 Screen Program (Dynpro) 실습',
      'ZBC405_F##': 'BC405 Selection Screen · ALV · Program 호출 실습'
    },
    sectionTabs: [
      { id: 'zbc400', label: 'ZBC400_F##', desc: 'SE80 Package ZBC400_F## 아래에 정리된 기존 BC400(ABAP 기초) · BC430(ABAP Dictionary) 실습 Program 목록입니다.' },
      { id: 'zbc410', label: 'ZBC410_F##', desc: 'SE80 Package ZBC410_F## 아래에 생성한 BC410 Screen Program(Dynpro) 실습 Program 목록입니다.' },
      { id: 'zbc405', label: 'ZBC405_F##', desc: 'F4 Help, Selection Screen, ALV, SUBMIT, ABAP Memory, BDC 실습 Program을 확인합니다.' }
    ],
    summary: '왼쪽에서 실습 Package를 선택하세요. **ZBC400_F##**은 BC400 · BC430, **ZBC410_F##**은 BC410, **ZBC405_F##**은 BC405 실습입니다. `F##`에 본인 번호를 넣어 SE80에서 열어 보세요.',
    sections: [
      progSec('zbc400', 'SE80에서 ZBC400_F## 열기',
        {
          type: 'callout',
          style: 'tip',
          title: 'Package ZBC400_F## 열기 (BC400 · BC430)',
          body: 'SAP GUI에서 **SE80**을 열고 왼쪽 Repository Browser에서 **Package** → **`ZBC400_F##`**(본인 번호)을 입력하면 기존 Report · ABAP Dictionary 실습 `Programs` 목록 전체를 펼쳐서 볼 수 있습니다. 새로 만든 Program이 목록에 바로 안 보이면 Package 우클릭 → **Additional Functions → Rebuild Object List**를 실행하세요.'
        }
      ),
      progSec('zbc400', '파트별 한눈에 보기',
        table(['교재 Unit · 파트', '관련 위키 문서', '열어 볼 실습 Program (`ZBC400_F##`)'], [
          ['Unit 2 · Workbench · 기초 문법', '[[unit-02|Unit 2 · ABAP Workbench]]', '`ZABAP_F##_01`, `02`<br>`ZBC400_F##_HELLO`'],
          ['Unit 3 · 자료형 · 연산 · 반복문 · 시스템 필드', '[[unit-03|Unit 3 · ABAP 기본 언어 요소]]', '`ZABAP_F##_03`, `04`, `05`, `06`, `07`<br>`ZBC400_F##_COMPUTE`, `ZBC400_F##_LOOP`'],
          ['Unit 4 · 모듈화 (FORM · Function Module · Class)', '[[unit-04|Unit 4 · ABAP 모듈화 기법]]', '`ZABAP_F##_08`, `09`, `10`, `11`, `12`<br>`ZBC400_F##_SUBROUTINE`, `ZBC400_F##_FUNCTION_MODULE`, `ZBC400_F##_FUNCTION_MODULE_2`, `ZBC400_F##_GLOBAL_CLASS_1`, `ZBC400_F##_GLOBAL_CLASS_2`'],
          ['Unit 5 · Structure · Internal Table', '[[unit-05|Unit 5 · 복합 데이터 객체]]', '`ZABAP_F##_13`, `14`, `15`, `16`, `21`<br>`ZBC400_F##_STRUCTURE`, `ZBC430S_ITAB_SORTED`'],
          ['BC400 Unit 6 · Open SQL', '[[unit-06|BC400 Unit 6 · 데이터 모델링과 데이터 조회]]', '[[abap-sql-guide|ABAP SQL 가이드]] 연계'],
          ['BC430 Unit 2 · ABAP Dictionary 타입 · Structure', '[[bc430-02|BC430 Unit 2 · ABAP Dictionary 데이터 타입]]', '`ZABAP_F##_18`, `19`<br>`ZBC430S_DATA_ELEMENTS`, `ZBC430S_F##_STRUCT_NESTED`, `ZBC430S_F##_STRUCT_DEEP`'],
          ['BC430 Unit 3 · 데이터베이스 테이블 · 통화 서식', '[[bc430-03|BC430 Unit 3 · 데이터베이스 테이블]]', '`ZABAP_F##_20`'],
          ['BC430 Unit 9 · Search Help · Selection Screen 컨트롤', '[[bc430-09|BC430 Unit 9 · Search Help]]', '`ZABAP_F##_22`'],
          ['Unit 7 · Classic ABAP Report · Select-Options', '[[unit-07|Unit 7 · Classic ABAP Reports]]', '`ZABAP_F##_17`<br>`ZBC400_F##_REP_A`, `ZBC400_F##_REP_B`'],
          ['Report · SAP List Viewer (ALV)', '[[abap-thinking-flow|Report Program 사고 흐름]] · [[exam-2026-12-01|11/30 Exam 1-1]]', '`ZABAP_F##_23`']
        ])
      ),
      progSec('zbc400', 'ZABAP_F##_01 ~ 23 · 수업 진도별 Program',
        text('강사님과 수업 순서대로 작성한 핵심 개념별 Program 목록입니다.'),
        table(['Program', '설명 (Description)', '교재 Unit', '확인 포인트'], [
          ['`ZABAP_F##_01`', 'ABAP Write statement', '[[unit-02|Unit 2]]', '기본 `WRITE` 출력과 줄바꿈(`/`)'],
          ['`ZABAP_F##_02`', 'ABAP Syntax', '[[unit-02|Unit 2]]', '문장 마침표(.), 주석(`*`, `"`), 체인 문법(`:`)'],
          ['`ZABAP_F##_03`', 'ABAP Data Type & Elementary Data Objects', '[[unit-03|Unit 3]]', '기본 자료형(`c`, `n`, `i`, `p`, `d`, `t`, `string`)과 `TYPE`/`LIKE`·초기값'],
          ['`ZABAP_F##_04`', 'ABAP Calculation', '[[unit-03|Unit 3]]', '산술 연산, `DIV`/`MOD`, 계산 결과 변수 저장'],
          ['`ZABAP_F##_05`', 'ABAP IF Conditional Statement', '[[unit-03|Unit 3]]', '`IF` / `ELSEIF` / `ELSE` / `CASE` 조건 분기'],
          ['`ZABAP_F##_06`', 'ABAP Loop Statement', '[[unit-03|Unit 3]]', '`DO`, `WHILE`, `CONTINUE`, `EXIT`, `sy-index`'],
          ['`ZABAP_F##_07`', 'ABAP sy-subrc System Field', '[[unit-03|Unit 3]]', '문장 실행 결과 반환 코드 `sy-subrc` 판별'],
          ['`ZABAP_F##_08`', 'ABAP Subroutine', '[[unit-04|Unit 4]]', '`FORM ... ENDFORM` 정의와 `PERFORM` 호출'],
          ['`ZABAP_F##_09`', 'ABAP Subroutine Parameters', '[[unit-04|Unit 4]]', '`USING` / `CHANGING`, `VALUE(...)` 값 전달 vs 참조 전달'],
          ['`ZABAP_F##_10`', 'ABAP Function Module', '[[unit-04|Unit 4]]', 'Pattern → `CALL FUNCTION`으로 호출문 삽입 · `SE37`에서 Function Module Interface와 호출 방향 확인'],
          ['`ZABAP_F##_11`', 'ABAP Call Class Method', '[[unit-04|Unit 4]]', 'Static Method(`=>`)와 Instance Method(`->`) 호출'],
          ['`ZABAP_F##_12`', 'ABAP Local Class', '[[unit-04|Unit 4]]', '`CLASS ... DEFINITION / IMPLEMENTATION`, `PUBLIC`/`PRIVATE`'],
          ['`ZABAP_F##_13`', 'ABAP Structure Variable', '[[unit-05|Unit 5]]', '로컬 Structure Type(`ts_`)·Structure Variable(`gs_`) 선언과 `MOVE-CORRESPONDING`'],
          ['`ZABAP_F##_14`', 'ABAP Internal Table', '[[unit-05|Unit 5]]', '`STANDARD`/`SORTED`/`HASHED` Internal Table 선언·행 조작(`APPEND`, `INSERT`, `READ`, `MODIFY`, `DELETE`, `SORT`)'],
          ['`ZABAP_F##_15`', 'ABAP Header Line', '[[unit-05|Unit 5]]', '기존 코드의 `WITH HEADER LINE`과 `CLEAR itab` vs `CLEAR itab[]` 구분'],
          ['`ZABAP_F##_16`', 'ABAP Internal table & Work area', '[[unit-05|Unit 5]]', '글로벌/로컬 `TYPE`, `TYPE TABLE OF`, `TYPE LINE OF`, `LIKE` 선언 비교'],
          ['`ZABAP_F##_17`', 'ABAP Select-Options', '[[unit-07|Unit 7]]', '`SELECT-OPTIONS`(`SIGN`·`OPTION`·`LOW`·`HIGH`), `WHERE ... IN`과 Selection Screen'],
          ['`ZABAP_F##_18`', 'ABAP Flat(Simple & Nested) Structure', '[[bc430-02|BC430 Unit 2]]', '`Simple structure` vs `Nested structure`와 `.INCLUDE` 접근 비교'],
          ['`ZABAP_F##_19`', 'ABAP Deep Structure', '[[bc430-02|BC430 Unit 2]]', '컴포넌트에 `Table Type`이 포함된 `Deep structure` 구성과 활용'],
          ['`ZABAP_F##_20`', 'ABAP KRW Currency', '[[bc430-03|BC430 Unit 3]]', '`SELECT SINGLE` 조회 후 `WRITE ... CURRENCY`로 `KRW`(소수 자릿수 0) 금액 필드 통화 서식 출력'],
          ['`ZABAP_F##_21`', 'ABAP No -', '[[unit-05|Unit 5]]', '`TYPES` 없이 `DATA: BEGIN OF ... END OF`로 `Work Area` 직접 선언, 모든 컴포넌트가 문자형(`CHAR`-like)일 때 `-` 없이 `WRITE: gs_data.` 일괄 출력'],
          ['`ZABAP_F##_22`', 'ABAP Search Help', '[[bc430-09|BC430 Unit 9]]', 'Table · Structure · Data Element 연결 `Search Help` (`PARAMETERS`) 및 `AS LISTBOX VISIBLE LENGTH` · `AS CHECKBOX` · `RADIOBUTTON GROUP` 구성'],
          ['`ZABAP_F##_23`', 'ABAP ALV', '[[abap-thinking-flow|Report Program 사고 흐름]]', '`SELECT-OPTIONS` · `SFLIGHT` 조회 · `LOOP AT` / `MODIFY`로 점유율(`percentage`) 계산 후 `CL_SALV_TABLE`로 ALV 출력']
        ])
      ),
      progSec('zbc400', 'ZBC400_F##_* · BC400 교재 실습 Program',
        text('BC400 교재 Exercise를 따라 작성·복사한 실습 Program입니다.'),
        table(['Program', '교재 Unit', '확인 포인트'], [
          ['`ZBC400_F##_HELLO`', '[[unit-02|Unit 2]]', '첫 실행 가능 Program 생성·활성화·실행 (Exercise 2)'],
          ['`ZBC400_F##_COMPUTE`', '[[unit-03|Unit 3]]', '기본 연산문과 변수 처리 실습 (Exercise 4)'],
          ['`ZBC400_F##_LOOP`', '[[unit-03|Unit 3]]', '반복문과 디버거 단계 실행 확인'],
          ['`ZBC400_F##_SUBROUTINE`', '[[unit-04|Unit 4]]', 'Subroutine(`FORM` / `PERFORM`) 구현 실습 (Exercise 6)'],
          ['`ZBC400_F##_FUNCTION_MODULE`', '[[unit-04|Unit 4]]', 'Function Module 호출 실습 1 (Exercise 7)'],
          ['`ZBC400_F##_FUNCTION_MODULE_2`', '[[unit-04|Unit 4]]', '직접 만든 Function Module 호출 실습 2 (Exercise 9)'],
          ['`ZBC400_F##_GLOBAL_CLASS_1`', '[[unit-04|Unit 4]]', 'Global Class Static Method 호출 실습 1 (Exercise 10)'],
          ['`ZBC400_F##_GLOBAL_CLASS_2`', '[[unit-04|Unit 4]]', 'Global Class 생성 및 Method 호출 실습 2 (Exercise 11–12)'],
          ['`ZBC400_F##_STRUCTURE`', '[[unit-05|Unit 5]]', 'Structured Data Objects 실습 (Exercise 13)'],
          ['`ZBC400_F##_REP_A`', '[[unit-07|Unit 7]]', 'Select-Options·Classic List·아이콘·컬럼 서식 실습 템플릿 A (Exercise 20)'],
          ['`ZBC400_F##_REP_B`', '[[unit-07|Unit 7]]', 'Select-Options·Classic List·Report 이벤트 실습 템플릿 B (Exercise 21)']
        ])
      ),
      progSec('zbc400', 'ZBC430S_* · BC430(Dictionary · Table) 실습 Program',
        text('BC430 ABAP Dictionary 파트에서 표준 예제(`SAPBC430S_*`)를 기반으로 다루는 Program입니다.'),
        table(['Program', '원본 / 설명', '교재 Unit', '확인 포인트'], [
          ['`ZBC430S_DATA_ELEMENTS`', 'Program `SAPBC430S_DATA_ELEMENTS`', '[[bc430-02|BC430 Unit 2]]', '`Data Element`·`Domain` 참조와 `Field Label`·`F4 Help` 동작 확인 (Ex 1)'],
          ['`ZBC430S_F##_STRUCT_NESTED`', 'Report `SAPBC430S_STRUCT_NESTED`', '[[bc430-02|BC430 Unit 2]]', '`Nested structure`와 `.INCLUDE` 컴포넌트 접근 방식 확인 (Ex 2)'],
          ['`ZBC430S_F##_STRUCT_DEEP`', 'Deep Structure 실습', '[[bc430-02|BC430 Unit 2]]', 'Internal Table(`Table Type`)을 포함하는 `Deep structure` 확인 (Ex 4)'],
          ['`ZBC430S_ITAB_SORTED`', 'Program `SAPBC430S_ITAB_SORTED`', '[[unit-05|BC400 Unit 5]]', '`Sorted Table` 선언·정렬 유지·키 접근 확인']
        ])
      ),
      progSec('zbc410', 'SE80에서 ZBC410_F## 열기',
        {
          type: 'callout',
          style: 'tip',
          title: 'Package ZBC410_F## 열기 (BC410 Screen Program)',
          body: 'SAP GUI에서 **SE80**을 열고 왼쪽 Repository Browser에서 **Package** → **`ZBC410_F##`**(본인 번호)을 입력하면 Screen Program(Dynpro) 수업에서 새로 만든 Program · Screen · GUI Status · Transaction Code 객체를 한 번에 볼 수 있습니다. 새로 만든 객체가 바로 안 보이면 Package 우클릭 → **Additional Functions → Rebuild Object List**를 실행하세요.'
        },
        {
          type: 'callout',
          style: 'point',
          title: '기존 Package와 분리 기준',
          body: 'BC410 Screen Program은 `ZBC410_F##`에서 찾으세요. ALV Grid를 사용하는 **QUIZM3**도 이 Package에 있습니다. BC400 · BC430 실습은 `ZBC400_F##`, BC405 교재 실습은 `ZBC405_F##`에 있습니다.'
        }
      ),
      progSec('zbc410', 'ZBC410_F## · Screen Program (Dynpro) 실습 목록',
        text('BC410 Screen Program 수업은 전반적으로 **`SAPMZSCREEN_F##`**을 기반으로 진행하며, 이름에 **`BC410`**이 들어간 Program은 교재 Exercise 실습용, **`NAVI_SCREEN`**은 강사님이 Screen 내비게이팅을 시연하기 위해 만든 예제, **`QUIZ`**는 수업 퀴즈 실습 Program입니다. 전체 구조와 `Include` · `PBO` · `PAI` 동작 원리는 [[screen-program-structure|Screen Program 구조]]에서 확인할 수 있습니다.'),
        table(['Program 이름', '용도 · 구분', '핵심 내용'], [
          ['`SAPMZSCREEN_F##`', '**수업 기본 메인**', '전반적인 Screen Program 수업의 기준 Program — `TOP`(`sdyn_conn` · `ok_code`) · `O01`(`status_0100` · `modify_screen` · `SET CURSOR FIELD`) · `I01`(`user_command_0100` · `CASE ok_code` · `CLEAR ok_code`) · `SE41` GUI Status/Title'],
          ['`SAPMZSCREEN_TAB1_F##`', '**Tabstrip · Local Scrolling**', '탭마다 Subscreen Area를 하나씩 둡니다. `FctType = P`로 설정하면 탭을 눌러도 PAI가 실행되지 않고 SAP GUI에서 바로 전환됩니다. [[bc410-06|Local Tabstrip 만드는 방법]]'],
          ['`SAPMZSCREEN_TAB2_F##`', '**Tabstrip · PAI Scrolling**', '모든 탭이 Subscreen Area 하나를 공유합니다. `FctType`을 공백으로 두고, 탭을 누르면 PAI에서 `activetab`을 바꾼 뒤 PBO에서 해당 Subscreen을 표시합니다. [[bc410-06|PAI Tabstrip 만드는 방법]]'],
          ['`SAPMZBC410_SOLUTION_F##`', '**교재 Exercise 용**', 'BC410 교재 Exercise 풀이 Program — `PAI` `CHECK_SFLIGHT`(`SDYN_CONN` 키로 `SFLIGHT` `SELECT SINGLE`, 미조회 시 `CLEAR wa_sflight.` + `MESSAGE i007(bc410).`) · `USER_COMMAND_0100`/`0150` · Modal Dialog Box `CALL SCREEN 150 STARTING AT`'],
          ['`SAPMZNAVI_SCREEN_F##`', '**Screen 내비게이팅 시연**', '강사님이 Screen 간 내비게이팅(Static `Next Screen`, Dynamic `SET SCREEN` / `LEAVE TO SCREEN`, `CALL SCREEN` 후 `LEAVE TO SCREEN 0.` 복귀 스택)을 보여 주기 위해 만든 시연용 Program'],
          ['`SAPMZQUIZM1_F##`', '**수업 퀴즈**', 'Screen Program 퀴즈 실습 — `PAI` `GET_DATA`(`YT1001_F00` 사번 `pernr` 기준 `SELECT SINGLE`, 미조회 시 `CLEAR yt1001_f00.`, 성별 `gesch` `\'1\'`/`\'2\'`에 따라 `gv_male`/`gv_female` Radio Button 매핑) · `USER_COMMAND_0100`(`LEAVE TO SCREEN 0.`)'],
          ['`SAPMZQUIZM3_F##`', '**수업 퀴즈 · 예약 조회**', '항공편과 [[bc410-03|Radio Button Group]]에서 고른 예약 상태로 `Z_GET_EARLY_BOOKING_F##`을 호출합니다. [[bc405-03|ALV Grid Control]]에서 예약별 `DAYS`와 취소 여부를 신호등·행·Cell 색상으로 구분합니다.']
        ])
      ),
      progSec('zbc410', 'QUIZM3 · 예약 조회와 ALV Grid 표시',
        text('**조회 결과와 출력용 Table을 나눠 보세요.** `SCH`로 조회한 예약은 `gt_booking`에 받습니다. 조회에 성공하면 `SET_DISPLAY_DATA`가 예약마다 표시용 필드를 채워 `gt_data`에 담고, `INIT_ALV`가 이 Table을 화면에 표시합니다.'),
        table(['Include', '확인할 내용'], [
          ['`SAPMZQUIZM3_F##_TOP`', '`TABLES sbook`과 `ok_code`를 선언합니다. `gt_booking`은 `ZTTBOOK_F##` 타입입니다. 출력용 `ts_data`는 `INCLUDE TYPE YBOOKCUST_F##`으로 [[bc430-02|Global Structure]]의 필드를 가져온 뒤 `LIGHT`, `COLOR`, `ITAB_COL`을 추가합니다.'],
          ['`SAPMZQUIZM3_F##_O01` · PBO', '`STATUS_0100`에서 `S100`과 `T100`을 설정합니다. `CLEAR_OK_CODE`가 실행될 때마다 `ok_code`를 비우고 `SBOOK-CARRID`, `CONNID`, `FLDATE`에 각각 `AA`, `0017`, `20260528`을 다시 넣습니다.'],
          ['`SAPMZQUIZM3_F##_I01` · PAI', "`GET_DATA`의 `CASE gc_mark`에서 `pa_all` → `A`, `pa_val` → `V`, `pa_can` → `C`로 `gv_status`를 정합니다. `ok_code = 'SCH'`일 때만 조회합니다. `USER_COMMAND_0100`에서 `BACK`·`CANCEL`은 `LEAVE TO SCREEN 0`, `EXIT`는 `LEAVE PROGRAM`으로 처리합니다."],
          ['`SAPMZQUIZM3_F##_F01`', '`SET_DISPLAY_DATA`에서 `gt_data`를 비운 뒤 `gt_booking`을 한 행씩 읽습니다. 매번 `gs_data`를 비우고 [[unit-05|MOVE-CORRESPONDING]]으로 같은 이름의 필드를 옮긴 뒤 신호등과 색상을 정해 `APPEND gs_data TO gt_data`로 추가합니다.']
        ]),
        text('**I01 · [[unit-04|CALL FUNCTION]]**  `Z_GET_EARLY_BOOKING_F##`에 `iv_carrid`, `iv_connid`, `iv_fldate`, `iv_status`를 보내고 `et_data`를 `gt_booking`에 받습니다. `sy-subrc = 0`이면 `SET_DISPLAY_DATA`를 호출합니다. `1`은 예약 없음, `2`는 잘못된 조회 옵션, 그 외 오류는 조회 실패로 안내합니다.'),
        table(['F01 · 예약별 조건', '출력 행에 넣는 값', 'SET_LAYOUT 연결'], [
          ['`DAYS` 값에 따른 신호등', '100 초과 → `3` 초록 · 50 이상 100 이하 → `2` 노랑 · 50 미만 → `1` 빨강', '`EXCP_FNAME` → `LIGHT` · `EXCP_LED` 켜기'],
          ["`CANCELLED = 'X'`", '해당 행의 `COLOR`에 `C610`을 넣습니다.', '`INFO_FNAME` → `COLOR`'],
          ['`DAYS >= 150`', '`DAYS` Cell에 `COL_NEGATIVE`를 지정하고 `gs_itcol`을 `gs_data-itab_col`에 추가합니다.', '`CTAB_FNAME` → `ITAB_COL`']
        ]),
        text('**O01 · INIT_ALV**  `go_container`가 비어 있으면 `MY_CONTROL_AREA`에 Custom Container와 ALV Grid를 만들고 [[bc405-03|SET_TABLE_FOR_FIRST_DISPLAY]]에 `YBOOKCUST_F##`, `gs_layout`, `gt_data`를 넘깁니다. 이후 Grid가 연결돼 있으면 `REFRESH_TABLE_DISPLAY`로 바뀐 내용을 표시합니다.',
          '**현재 적용 범위**  `SET_LAYOUT`에서 줄무늬와 열 너비 자동 조절, [[bc405-04|INFO_FNAME과 CTAB_FNAME]]을 설정합니다. `SET_SORT`는 `NAME` 오름차순을 준비하지만 `IT_SORT` 전달은 주석 처리돼 있습니다. `IS_VARIANT`, `I_SAVE`, `IT_TOOLBAR_EXCLUDING`도 주석 상태입니다.',
          'Module 실행 순서와 화면 배치는 [[sap-tcode-reference|SE51]]의 Flow Logic과 Layout에서, 실제 조회 조건과 `DAYS` 계산식은 [[sap-tcode-reference|SE37]]의 Function Module 원본에서 확인하세요.')
      ),
      progSec('zbc405', 'ZBC405_F## · 실습 Program 10개',
        text('[[sap-tcode-reference|SE80]]의 Repository Browser에서 **Package**에 `ZBC405_F##`을 입력하세요. **Programs**를 펼치고 Object Name을 더블클릭하세요.'),
        table(['Object Name', 'Description', '실습 내용'], [
          ['`ZALV_F##`', 'Report ZALV_F##', '[[bc405-03|ALV Grid Control]] · 표시 설정은 [[bc405-04|ALV Design]] 참고'],
          ['`ZBC405_ABAP_F##_01`', 'F4 Help', '[[bc405-02|ON VALUE-REQUEST]]로 F4 Help 연결'],
          ['`ZBC405_F##_ALV`', 'Unit 3 Exercise 7', '[[bc405-03|Control Area와 Container Control]] 준비 · [[abap-textbook|BC405 Unit 3]] p. 107'],
          ['`ZBC405_F##_COPY`', 'Program ZBC405_F##_SOL', 'SOL 복사본 · 조회 결과를 `gt_flights`에 담아 [[bc405-01|WRITE]]로 출력'],
          ['`ZBC405_F##_SOL`', 'Include ZBC405_F##_SOL', '교재 Exercise에서 만든 원본 · [[bc405-02|TABBED BLOCK]]과 Pushbutton'],
          ['`ZBC405_PROCESS`', 'Process', '파운데이션 예제 · Screen 0100에서 [[bc405-03|SET_TABLE_FOR_FIRST_DISPLAY]] 호출 · Booking Lists의 [[bc405-04|Field Catalog 직접 만들기]] · [[bc405-05|C01 Include]]에서 Event 처리 · [[bc405-05|ALV List에 Button 넣기]]'],
          ['`ZQUIZ_F##_11`', 'Report ZQUIZ_F##_11', 'Quiz 11'],
          ['`ZBC405_SUBMIT_F##`', 'SUBMIT', '[[bc405-08|SUBMIT]]으로 조건 전달 · SFLIGHT 조회 후 GT_FLIGHT를 EXPORT'],
          ['`ZBC405_AMEM1_F##`', 'ABAP Memory', "[[bc405-08|ABAP Memory]]의 'FLT'에서 GT_FLIGHT를 GT_SF로 IMPORT"],
          ['`ZBC405_BDC_F##`', 'BDC', '[[bc405-08|SHDB]] 녹화 결과로 GT_BDC를 채워 [[bc405-08|CALL TRANSACTION]] 실행']
        ])
      ),
      progSec('zbc405', 'SOL과 COPY 비교',
        text('두 코드의 Include 주석은 `ZBC405_F##_SOL_E01`로 같습니다. Selection Screen에 탭 3개가 보이면 SOL, 한 화면에 조건이 모여 있으면 COPY입니다.'),
        table(['확인할 부분', 'SOL · 교재 Exercise 원본', 'COPY · SOL 복사본'], [
          ['[[bc405-02|Selection Screen]]', '`1100` Flight connections · `1200` Flight date · `1300` Flight type을 탭으로 구성', '항공사·항공편·비행일과 Radio Button Group을 한 화면에 배치'],
          ['출발지·도착지', '[[bc405-02|SSCRFIELDS-UCOMM]]이 `HID`이면 `MODIF ID CIT`로 묶은 `so_dep`과 `so_arr`의 표시 여부를 전환', '도시 입력칸 없음'],
          ['`START-OF-SELECTION`', '`SELECT ... INTO gs_flight`로 한 행씩 읽고 `ENDSELECT` 전에 `PERFORM write_display USING gs_flight.` 호출', '`SELECT ... INTO TABLE gt_flights`로 모은 뒤 [[unit-05|LOOP AT]]으로 한 행씩 출력'],
          ['출력 형식', '`FORM write_display`에서 확인', '`COLOR COL_TOTAL` · `RIGHT-JUSTIFIED` · [[bc405-01|USING EDIT MASK]]']
        ]),
        text('두 Program 모두 `so_car`의 Default 범위는 `AA`부터 `QF`까지입니다. `INITIALIZATION`에서 `AZ`를 제외하고, `so_fld`에는 `NO-EXTENSION`을 적용합니다.',
          '`DV_FLIGHTS`에서 조회할 항공편은 Radio Button으로 정합니다. `pa_all`은 전체, `pa_dom`은 국내선(출발국 = 도착국), 기본값 `pa_int`는 국제선(출발국 ≠ 도착국)입니다.',
          'SOL의 `so_dep`과 `so_arr`는 현재 [[abap-sql-guide|WHERE]] 조건에 들어 있지 않아 도시를 입력해도 조회 결과는 바뀌지 않습니다.')
      )
    ]
  };
  // One Element per tab. Keep the two screen types in the same order throughout.
  const elementTabs = [];
  const elementSections = [];
  function element(id, label, title, aliases, rows, links) {
    elementTabs.push({ id, label, hideCount: true });
    elementSections.push({
      tab: id, title, aliases: [label, ...aliases],
      blocks: [
        { ...table(['단계', 'Report · Selection Screen', 'Dynpro · Screen Painter'], rows), rowHeaders: true },
        text('관련 문서 · ' + links.join(' · '))
      ]
    });
  }

  element('input', 'I/O Field', 'I/O Field · 항공사 한 곳 입력하기', ['입력칸', '입력 필드', '값 하나 입력', 'PARAMETERS 비교'], [
    ['만들기', '첫 Event 앞에 `PARAMETERS p_car TYPE scarr-carrid.`를 작성합니다.', 'TOP에 `DATA gv_car TYPE scarr-carrid.`를 선언하고 Activate합니다. Layout에서 Get from Program으로 `GV_CAR`를 배치합니다.'],
    ['값 읽기', '입력값은 `p_car`에 들어옵니다. `START-OF-SELECTION`에서 조회 조건으로 사용합니다.', 'I/O Field와 Program 변수의 Name을 맞춥니다. PAI에서 `gv_car`를 읽습니다.'],
    ['확인', '항공사를 바꾸고 F8을 눌러 조회 결과를 확인하세요.', '항공사를 입력하고 Enter를 누른 뒤 PAI에서 값이 바뀌었는지 확인하세요.']
  ], ['[[bc405-02|PARAMETERS]]', '[[bc410-01|Layout Editor]]', '[[bc410-01|Identical Name]]']);

  element('range', '범위 입력', '범위 입력 · 시작일과 종료일 받기', ['기간 입력', '날짜 범위', 'SELECT-OPTIONS 비교', 'LOW HIGH'], [
    ['만들기', '선언부에 `DATA gv_date TYPE sy-datum.`과 `SELECT-OPTIONS so_date FOR gv_date.`를 작성합니다.', 'TOP에 `gv_from`과 `gv_to`를 `TYPE sy-datum`으로 선언합니다. Layout에서 두 I/O Field를 배치합니다.'],
    ['조회', '`START-OF-SELECTION`에서 `WHERE fldate IN so_date`를 사용합니다.', 'PAI에서 두 날짜를 확인한 뒤 조회 코드에 `WHERE fldate BETWEEN gv_from AND gv_to`를 사용합니다.'],
    ['차이', 'Multiple Selection을 열면 포함·제외 조건을 여러 행으로 지정할 수 있습니다.', '두 필드만으로는 Multiple Selection이 생기지 않습니다. 종료일을 비웠을 때의 처리도 직접 정하세요.']
  ], ['[[bc405-02|SELECT-OPTIONS]]', '[[unit-06|WHERE]]', '[[bc410-04|FIELD · CHAIN]]']);

  element('pushbutton', 'Pushbutton', 'Pushbutton · 상세 조건 숨기기', ['버튼 만들기', '푸시버튼', '버튼 기능 연결', '버튼 비교'], [
    ['준비', '선언부에 `TABLES sscrfields.`를 작성합니다.', 'TOP에 `DATA ok_code TYPE sy-ucomm.`을 선언하고 Screen 0100의 Element List에서 OK 필드에 `OK_CODE`를 입력합니다.'],
    ['만들기', '선언부에 `SELECTION-SCREEN PUSHBUTTON 1(15) btn USER-COMMAND hid.`<br>`INITIALIZATION`에서 `btn = \'Hide details\'.`', 'Layout에서 Pushbutton을 배치합니다. Text는 `Hide details`, Function Code는 `HID`로 지정합니다.'],
    ['클릭 처리', '`AT SELECTION-SCREEN`에서 `IF sscrfields-ucomm = \'HID\'.` 안에 동작을 작성합니다.', 'Flow Logic의 PAI에서 `MODULE user_command_0100.`을 더블클릭해 I01에 만듭니다. `CASE ok_code.`의 `WHEN \'HID\'.`에 동작을 작성합니다.'],
    ['숨기기', '선언부에 `DATA gv_hide TYPE abap_bool.`을 추가합니다. 위 IF 안에서 `gv_hide = abap_true.`로 설정하고 `ENDIF.`로 닫습니다.', 'TOP에 `DATA gv_hide TYPE abap_bool.`을 추가합니다. 위 WHEN 안에서 `gv_hide = abap_true.`로 설정하고 `ENDCASE.`로 닫습니다.'],
    ['다시 표시', '`AT SELECTION-SCREEN OUTPUT`에서 `gv_hide`가 참이면 대상 필드를 숨깁니다.', '다음 PBO에서 O01의 MODULE이 `gv_hide`를 확인하고 대상 필드를 숨깁니다.'],
    ['확인', '`btn`에는 문구가 들어갑니다. 클릭하면 `sscrfields-ucomm`에 `HID`가 들어오는지 확인하세요.', '`ok_code`에 `HID`가 들어오는지 확인하세요. 다음 PBO에서 `CLEAR ok_code.`로 이전 명령을 지웁니다.']
  ], ['[[bc405-02|SELECTION-SCREEN PUSHBUTTON]]', '[[bc410-01|Push Button]]', '[[sap-gui-programs|ZBC405_F##_SOL]]', '[[bc405-05|ALV List에 Button 넣기]]']);

  element('checkbox', 'Checkbox', 'Checkbox · 한 가지 옵션 켜고 끄기', ['체크박스', '체크 박스', 'Checkbox 비교'], [
    ['만들기', '선언부에 `PARAMETERS p_full AS CHECKBOX USER-COMMAND chk.`를 작성합니다.', 'TOP에 `DATA gv_full TYPE c LENGTH 1.`을 선언하고 Layout에 같은 Name의 Checkbox를 배치합니다.'],
    ['선택 확인', '`IF p_full = \'X\'.`이면 체크한 상태입니다.', 'PAI에서 `IF gv_full = \'X\'.`로 확인합니다.'],
    ['즉시 반응', '`USER-COMMAND chk`가 있으면 클릭할 때 `AT SELECTION-SCREEN`이 실행됩니다. `sscrfields-ucomm`은 `CHK`입니다.', 'Checkbox의 Function Code를 `CHK`로 지정하면 클릭할 때 PAI가 실행되고 `ok_code`에 `CHK`가 들어옵니다.'],
    ['확인', 'F8에서만 사용할 조건이라면 `USER-COMMAND`를 생략할 수 있습니다.', '체크를 해제하면 `gv_full`이 공백으로 돌아오는지 확인하세요.']
  ], ['[[bc405-02|AS CHECKBOX]]', '[[bc410-03|Checkbox]]']);

  element('radio', 'Radio Button', 'Radio Button · 여러 항목 중 하나 선택하기', ['라디오버튼', '라디오 버튼', 'Radio Button 비교'], [
    ['만들기', '`PARAMETERS p_all RADIOBUTTON GROUP g1 DEFAULT \'X\' USER-COMMAND typ.`<br>`PARAMETERS p_int RADIOBUTTON GROUP g1.`', 'TOP에 길이 1의 `gv_all`, `gv_int`를 선언합니다. Layout에 Radio Button 두 개를 배치하고 함께 선택해 하나의 Radio Button Group으로 묶습니다.'],
    ['기본값', '같은 Group 중 한 항목에만 `DEFAULT \'X\'`를 줍니다.', '첫 화면을 열기 전에 `gv_all = \'X\'.`를 지정합니다. PBO마다 다시 대입하면 선택한 값이 초기화됩니다.'],
    ['선택 처리', 'Group의 첫 항목에만 `USER-COMMAND`를 지정합니다. `AT SELECTION-SCREEN`에서 `CASE \'X\'.`로 선택한 변수를 구분합니다.', '즉시 처리하려면 Group에 Function Code `TYP`를 지정합니다. PAI에서 `ok_code`를 확인하고 `gv_all`과 `gv_int` 중 값이 `X`인 항목을 찾습니다.']
  ], ['[[bc405-02|RADIOBUTTON GROUP]]', '[[bc410-03|Radio Button Group]]', '[[sap-gui-programs|ZBC405_F##_COPY]]']);

  element('listbox', 'Listbox', 'Listbox · 목록에서 값 고르기', ['드롭다운', '리스트박스', '콤보박스', 'Dropdown'], [
    ['만들기', '선언부에 `PARAMETERS p_car TYPE scarr-carrid AS LISTBOX VISIBLE LENGTH 20.`을 작성합니다.', 'Layout에서 I/O Field를 선택하고 Dropdown 속성을 Listbox로 설정합니다. TOP의 변수명과 Name을 맞춥니다.'],
    ['목록 준비', 'DDIC에서 제공하는 값 목록을 먼저 확인합니다. 직접 채울 때는 `AT SELECTION-SCREEN OUTPUT`에서 `VRM_SET_VALUES`에 ID `P_CAR`와 값 목록을 넘깁니다.', '직접 채울 때는 PBO의 O01에서 `VRM_SET_VALUES`를 호출합니다. ID는 Layout의 필드 Name과 같아야 합니다.'],
    ['확인', '선택 후 `p_car`에 표시 문구와 연결된 Key가 들어오는지 확인하세요.', '선택 즉시 PAI가 필요하면 Function Code를 지정하세요. 선택한 Key는 필드 변수에서 확인합니다.']
  ], ['[[bc430-09|AS LISTBOX]]', '[[bc410-01|Layout Editor]]']);

  element('layout', 'Text · Box · Line', 'Text · Box · Line · 입력칸과 설명 배치하기', ['라벨', '구분선', '한 줄 배치', '블록', '라인 그리기'], [
    ['Text', '기본 이름은 Selection Texts에 지정합니다. 한 줄로 배치할 때 `SELECTION-SCREEN COMMENT 1(15) text-001 FOR FIELD p_car.`로 설명을 연결합니다.', 'Layout에서 Text를 배치하고 표시할 문구를 입력합니다. I/O Field는 그 옆에 놓습니다.'],
    ['Box', '`SELECTION-SCREEN BEGIN OF BLOCK b1 WITH FRAME TITLE text-001.`과 `SELECTION-SCREEN END OF BLOCK b1.` 사이에 필드를 넣습니다.', 'Layout에서 Box를 그려 관련 필드를 묶고 제목을 입력합니다.'],
    ['Line', '같은 행에 놓을 때는 `BEGIN OF LINE`과 `END OF LINE`을 사용합니다. 가로 구분선은 `SELECTION-SCREEN ULINE.`입니다.', 'Layout에서 필드의 행과 열을 맞추고 간격이나 Box로 그룹을 구분합니다.']
  ], ['[[bc405-02|COMMENT FOR FIELD]]', '[[bc405-02|SELECTION-SCREEN ULINE]]', '[[bc410-01|Layout Editor]]']);

  element('attributes', '숨김 · 잠금', '화면 속성 · 버튼으로 도시 입력칸 숨기기', ['동적 변경', '화면 제어', '입력 비활성화', '필드 숨기기', 'MODIF ID 비교'], [
    ['대상 지정', '`SELECT-OPTIONS so_dep FOR gs_flight-cityfrom MODIF ID cit.`처럼 대상에 `MODIF ID cit`를 붙입니다.', 'Layout에서 대상 필드의 Group1에 `CIT`를 입력합니다. 설명 Text도 함께 숨기려면 같은 그룹을 지정하세요.'],
    ['클릭 처리', '`AT SELECTION-SCREEN`에서 `sscrfields-ucomm`이 `HID`이면 전역 숨김 상태를 전환합니다.', 'PAI의 I01에서 `ok_code`가 `HID`이면 전역 숨김 상태를 전환합니다.'],
    ['적용 위치', '`AT SELECTION-SCREEN OUTPUT`에서 `LOOP AT SCREEN.`을 작성합니다.', 'PBO의 O01 MODULE에서 `LOOP AT SCREEN.`을 작성합니다.'],
    ['숨기기', '`IF screen-group1 = \'CIT\' AND gv_hide = abap_true.`<br>`screen-active = 0.`<br>`MODIFY SCREEN.`<br>`ENDIF.`<br>`ENDLOOP.`', '같은 조건과 코드를 O01의 LOOP 안에 사용합니다. 필드를 보이게 두고 입력만 막으려면 `screen-active = 0.` 대신 `screen-input = 0.`을 사용합니다.'],
    ['확인', '다시 누르면 보이게 하려면 클릭할 때마다 `gv_hide = xsdbool( gv_hide = abap_false ).`로 상태를 바꾸세요.', '같은 방식으로 I01에서 상태를 바꾸세요. 숨긴 필드의 입력값은 남아 있으니 조회 조건도 확인하세요.']
  ], ['[[bc405-02|MODIF ID와 AT SELECTION-SCREEN OUTPUT]]', '[[bc410-01|Group1]]']);

  element('help', 'F1 · F4', 'F1 · F4 · 필드에 도움말 연결하기', ['검색 도움말', '입력 도움말', 'F4 비교', 'POV POH'], [
    ['먼저 확인', 'DDIC 필드를 참조해 기본 Search Help가 뜨는지 확인합니다.', 'Layout에서 필드의 Dictionary 참조와 기본 F4 Help를 확인합니다.'],
    ['F4', '`AT SELECTION-SCREEN ON VALUE-REQUEST FOR p_car.` 아래에 값 목록을 여는 코드를 씁니다. 범위 입력은 `so_car-low`와 `so_car-high`를 따로 연결합니다.', 'Flow Logic의 `PROCESS ON VALUE-REQUEST.` 아래에 `FIELD gv_car MODULE f4_car.`를 씁니다. `f4_car`를 더블클릭해 INPUT MODULE을 만듭니다.'],
    ['F1', '`AT SELECTION-SCREEN ON HELP-REQUEST FOR p_car.`에서 필드 설명을 제공합니다.', '`PROCESS ON HELP-REQUEST.` 아래에 `FIELD gv_car MODULE help_car.`를 작성합니다.'],
    ['확인', 'F4에서 고른 값이 요청한 입력칸에 돌아오는지 확인하세요.', 'F4를 눌렀을 때 POV의 MODULE에 진입하는지 확인하세요.']
  ], ['[[bc405-02|ON VALUE-REQUEST]]', '[[bc410-04|POV]]', '[[bc430-09|Search Help]]']);

  element('validation', 'Input Check', 'Input Check · 잘못된 입력 다시 받기', ['입력 검증', '필수 입력', '입력값 확인'], [
    ['필수 입력', '`PARAMETERS p_car TYPE scarr-carrid OBLIGATORY.`로 지정합니다.', 'Layout의 해당 I/O Field에서 Input 속성을 Required로 지정합니다.'],
    ['검사 위치', '`AT SELECTION-SCREEN ON p_car.`에서 값을 확인합니다. 여러 조건을 함께 볼 때는 `AT SELECTION-SCREEN`을 사용합니다.', 'PAI Flow Logic에 `FIELD gv_car MODULE check_car.`를 작성합니다. `check_car`를 더블클릭해 I01에서 검사합니다.'],
    ['오류 처리', '잘못된 값이면 `MESSAGE ... TYPE \'E\'.`로 다시 입력하게 합니다.', '여러 필드를 함께 수정해야 하면 `CHAIN.`과 `ENDCHAIN.` 안에 관련 FIELD와 검사 MODULE을 묶습니다.']
  ], ['[[bc405-02|Input Check]]', '[[bc410-04|FIELD · CHAIN]]']);

  element('subscreen', 'Subscreen', 'Subscreen · 화면 안에 입력 영역 넣기', ['서브스크린', '화면 분할', 'Subscreen 비교'], [
    ['만들기', '`SELECTION-SCREEN BEGIN OF SCREEN 1100 AS SUBSCREEN.`과 `SELECTION-SCREEN END OF SCREEN 1100.` 사이에 입력 조건을 선언합니다.', 'Layout에서 Subscreen Area를 배치하고 Name을 `SUB_AREA`로 지정합니다. 넣을 Screen 0110의 Type은 Subscreen으로 설정합니다.'],
    ['연결', 'Selection Screen의 탭에 `DEFAULT SCREEN 1100`을 지정합니다.', '메인 Screen의 PBO에 `CALL SUBSCREEN sub_area INCLUDING sy-repid \'0110\'.`을 작성합니다.'],
    ['입력 전달', 'Selection Screen Event에서 값을 처리합니다. `sy-dynnr`로 현재 Subscreen 번호를 확인하세요.', '메인 Screen의 PAI에는 `CALL SUBSCREEN sub_area.`를 작성합니다. 값을 사용하는 MODULE보다 앞에 둡니다.']
  ], ['[[bc405-02|AS SUBSCREEN]]', '[[bc410-05|CALL SUBSCREEN]]']);

  element('tabstrip', 'Tabstrip', 'Tabstrip · 탭을 눌러 화면 바꾸기', ['탭 전환', '탭 만들기', '탭스트립', 'Tabstrip 비교'], [
    ['만들기', '`SELECTION-SCREEN BEGIN OF TABBED BLOCK tabs FOR 8 LINES.` 안에 `SELECTION-SCREEN TAB (15) tab1 USER-COMMAND comm1 DEFAULT SCREEN 1100.`을 놓고 `SELECTION-SCREEN END OF BLOCK tabs.`로 닫습니다.', 'TOP에 `CONTROLS tabs TYPE TABSTRIP.`을 선언합니다. Layout에 같은 Name의 Tabstrip과 Subscreen Area를 배치하고 탭마다 Function Code를 줍니다.'],
    ['첫 탭', '`INITIALIZATION`에서 `tab1`에 제목을 넣고 `tabs-activetab = \'COMM1\'.`과 `tabs-dynnr = 1100.`을 지정합니다.', 'PBO에서 활성 탭과 연결할 Screen을 정합니다. 사용자가 선택한 탭이 매번 첫 탭으로 돌아가지 않게 하세요.'],
    ['전환', '각 탭의 `DEFAULT SCREEN` 번호와 선언한 Subscreen 번호를 맞춥니다.', 'Local 방식은 탭마다 Area를 두고 `FctType P`로 전환합니다. PAI 방식은 공용 Area에 표시할 번호와 `tabs-activetab`을 PAI에서 바꿉니다.']
  ], ['[[bc405-02|TABBED BLOCK]]', '[[bc410-06|Local Tabstrip 만드는 방법]]', '[[bc410-06|PAI Tabstrip 만드는 방법]]']);

  element('toolbar', 'Application Toolbar', 'Application Toolbar · 상단에 버튼 추가하기', ['툴바 버튼', '상단 버튼', 'GUI Status 비교'], [
    ['만들기', '선언부에 `TABLES sscrfields.`와 `SELECTION-SCREEN FUNCTION KEY 1.`을 작성합니다.', 'PBO의 O01에 `SET PF-STATUS \'S100\'.`을 작성합니다. `S100`을 더블클릭해 GUI Status를 만듭니다.'],
    ['표시', '`INITIALIZATION`에서 `sscrfields-functxt_01 = \'Details\'.`를 지정합니다.', 'Menu Painter에서 Application Toolbar에 Function Code `DET`와 문구를 지정하고 Activate합니다.'],
    ['클릭 처리', '`AT SELECTION-SCREEN`에서 `sscrfields-ucomm = \'FC01\'`인지 확인합니다.', 'PAI의 I01에서 `CASE ok_code.` 아래 `WHEN \'DET\'.`에 동작을 작성합니다.']
  ], ['[[bc410-02|Application Toolbar]]', '[[bc410-02|SET PF-STATUS]]', '[[sap-tcode-reference|SE41]]', '[[bc405-05|ALV Toolbar에 Button 추가하기]]']);

  element('control', 'Custom Control', 'Custom Control · Screen 0100에 ALV Grid 표시하기', ['ALV 영역', '커스텀 컨트롤', 'Container 비교'], [
    ['역할', 'Selection Screen에서 조회 조건을 입력받습니다. 이 예제에서 Grid가 들어갈 영역은 Screen 0100에 만듭니다.', 'Screen 0100의 Layout에 Custom Control을 배치하고 Name에 `MY_CONTROL_AREA`를 입력합니다.'],
    ['연결', '`START-OF-SELECTION`에 `PERFORM get_data.`를 쓰고 그 아래 `CALL SCREEN 100.`을 작성합니다. `100`을 더블클릭해 Screen을 만듭니다.', 'PBO에서 `MODULE init_alv.`를 더블클릭해 O01에 만듭니다. `IF go_container IS INITIAL.` 안에서 `container_name = \'MY_CONTROL_AREA\'`로 Container를 생성합니다.'],
    ['확인', 'F8로 조회한 뒤 Screen 0100이 열리는지 확인합니다.', '`go_alv_grid` 생성 시 `i_parent = go_container`를 넘깁니다. `set_table_for_first_display`에서 출력용 Internal Table을 연결합니다.']
  ], ['[[bc405-03|Control Area와 Container Control]]', '[[bc405-03|SET_TABLE_FOR_FIRST_DISPLAY]]', '[[sap-gui-programs|ZBC405_PROCESS]]', '[[bc405-05|ALV Event Handler로 DOUBLE_CLICK과 HOTSPOT_CLICK 처리하기]]']);

  docs['screen-elements'] = {
    id: 'screen-elements', track: 'abap', studentOnly: true, categoryId: '학습 가이드',
    title: 'Screen Element 비교',
    subtitle: 'Element를 선택해 만드는 위치와 동작을 연결하는 코드를 비교하세요.',
    summary: '같은 Report에서도 화면에 따라 작성 위치가 달라집니다. **Selection Screen**은 선언부와 Event Block에서, `CALL SCREEN 100.`으로 연 **Screen 0100**은 Layout과 PBO·PAI에서 작업하세요.',
    aliases: ['Screen Element 비교', '화면 요소 비교', 'Element별 비교', 'Selection Screen과 Dynpro 비교', 'Report와 Screen Program 비교'],
    hideAllTab: true, defaultTab: 'pushbutton', hideToc: true, hideSectionNumbers: true,
    sectionTabs: elementTabs, sections: elementSections
  };

  const screenSec = (tab, title, ...blocks) => ({ tab, title, blocks });
  docs['screen-program-structure'] = {
    id: 'screen-program-structure',
    track: 'abap',
    studentOnly: true,
    stepNum: '',
    categoryId: '학습 가이드',
    sidebarTabs: true,
    defaultTab: 'structure',
    hideAllTab: true,
    filterTocByTab: true,
    hideSectionNumbers: true,
    title: 'Screen Program',
    subtitle: 'Screen Program 구조 (Report Program 비유 · 전체 구조 · PBO/PAI 흐름 · Include 4종) · Screen Program 만들기 (전체 생성 절차 10단계 · 화면별 고정 루틴 8단계)',
    aliases: ['Screen Program 사고 흐름', 'Screen Program 사고흐름', 'Screen Program 사고 흐름 한눈에 보기', 'Screen Program 지도', 'Screen Program 구조', 'Screen Program 만들기', 'Screen Program', 'Module Pool Program', 'SAPMZSCREEN_F##', 'SDYN_CONN', 'PBO', 'PAI', 'Process Before Output', 'Process After Input', 'Flow Logic', 'TOP Include', 'O01 Include', 'I01 Include', 'F01 Include', 'OK_CODE', 'BC410'],
    tcodes: ['SE80', 'SE51', 'SE41', 'SE93'],
    specs: {
      'Program 유형': 'Type M (Module Pool Program · Screen 가능: Type 1 · M · F)',
      '실습 Package / Program': 'ZBC410_F## · SAPMZSCREEN_F##',
      '핵심 Include': 'MZSCREEN_F##TOP · O01 · I01 · F01 (선택: E01)',
      '실행 순서': 'SAPMZ 실행 → TOP 변수 → Initial Screen → [PBO(O01) → 창 출력 → 유저 액션 → PAI(I01) → Next Screen] 반복'
    },
    sectionTabs: [
      { id: 'structure', label: 'Screen Program 구조', hideCount: true, desc: 'Report Program 비유 · Module Pool (SAPMZSCREEN_F##) 전체 구조 · PBO/PAI 실행 흐름 뼈대 · Include 4종 역할을 정리합니다.' },
      { id: 'build', label: 'Screen Program 만들기', hideCount: true, desc: '먼저 Program을 만드는 전체 과정 10단계를 살펴보세요. 화면을 하나씩 만들 때는 이어지는 8단계 고정 루틴을 따라가세요.' }
    ],
    summary: '좌측 사이드바의 **Screen Program 구조**(Report Program 비유 · 전체 중첩 구조 · PBO ↔ PAI 실행 흐름 · Include 4종)와 **Screen Program 만들기**(전체 생성 절차 10단계 · 화면별 고정 루틴 8단계) 하위 탭으로 나누어 정리했습니다. 세부 `Screen Attributes`와 `SCREEN` System Table · 3글자 `Group`은 [[bc410-01|BC410 Unit 1]]에서 확인하세요.',
    sections: [
      screenSec('structure', 'Report Program이랑 비유해서 이해하기',
        {
          type: 'callout',
          style: 'point',
          title: '한 줄 비유 — 1회성 자동 메뉴판 vs 직접 그린 대화형 화면',
          body: '지금까지 배운 **`Report Program` (`ZBC400_F##`)**이 자동 생성된 입력창(`Selection Screen`)에서 조건을 받아 **`F8` 한 번에 처리·출력하고 끝나는 1회성 방식**이라면, **`Screen Program` (`ZBC410_F##` · `SAPMZSCREEN_F##`)**은 내가 직접 그린 화면(`Screen 0100`)을 띄워 두고 **화면 뜨기 전(`PBO`) ↔ 입력 후 처리(`PAI`)를 계속 주고받는 대화형 방식**이에요.'
        },
        text('기존 `Report Program`에서 쓰던 코드 블록들이 `Screen Program`에서는 어디로 이사 갔는지 1:1로 대응해 보면 구조가 훨씬 빠르게 잡혀요.'),
        table(['Report Program (`ZBC400_F##`)', 'Screen Program (`ZBC410_F##` · `SAPMZSCREEN_F##`)', '왜 이렇게 비유할 수 있을까?'], [
          ['맨 위 `REPORT` + `DATA` / `TABLES` 선언', '**`TOP Include` (`MZSCREEN_F##TOP`)**', '프로그램 전체가 공유하는 전역 변수·Work Area(`sdyn_conn`, `wa_spfli`) 선언부예요. *(단, Layout에서 끌어오려면 `TOP` 먼저 `Activate` 필수!)*'],
          ['`PARAMETERS` · `SELECT-OPTIONS` (`Selection Screen`)', '**`Screen 0100 Layout` (`SE51 Screen Painter`)**', 'Report는 코드로 입력칸을 자동 생성하지만, Screen Program은 `SE51`에서 입출력 필드를 **직접 끌어다 배치**해요.'],
          ['`INITIALIZATION` / `AT SELECTION-SCREEN OUTPUT`', '**`PBO` · `O01 Include` (`MZSCREEN_F##O01`)**', '**화면을 사용자에게 보여 주기 직전**에 표시값과 초기 상태를 준비하는 역할이 똑같아요.'],
          ['`START-OF-SELECTION` (입력받고 `SELECT` 실행)', '**`PAI` · `I01 Include` (`MZSCREEN_F##I01`)**', '사용자가 값을 입력한 **직후** `SELECT` 등 실제 데이터 처리를 수행하는 역할이 같아요.'],
          ['아래쪽 `FORM ... ENDFORM` (`Subroutine`)', '**`F01 Include` (`MZSCREEN_F##F01`)**', '로직이 길어질 때 `PERFORM`으로 빼 두는 재사용 `Subroutine`을 별도 파일로 분리해 둔 거예요.'],
          ['`SE38` / `SE80`에서 **`F8` 바로 실행**', '**`SE93` `Dialog Transaction` (T-Code 실행)**', 'Module Pool은 어떤 초기 `Screen(0100)`부터 열지 함께 지정해야 하므로 `SE93` T-Code로 실행해요.'],
          ['`입력 → 처리 → 출력 → 종료` (1회성)', '**`PBO → 화면 대기/입력 → PAI → 다시 PBO`** (순환)', 'Report는 출력 후 끝나지만, Screen Program은 `Next Screen = 0100`처럼 다음 화면의 `PBO`로 계속 이어져요.']
        ]),
        {
          type: 'compare',
          items: [
            {
              tag: '기존에 배운 방식 · Type 1',
              title: 'Report Program (ZBC400_F##)',
              points: [
                '선언: `REPORT zabap_f##_##.` 한 파일에 위→아래 순서대로 작성',
                '화면: `PARAMETERS` · `SELECT-OPTIONS`로 `Selection Screen` 자동 생성',
                '실행: `SE38`/`SE80`에서 **`F8` 바로 실행**',
                '흐름: `INITIALIZATION` → `START-OF-SELECTION` → 출력 후 종료'
              ]
            },
            {
              tag: '지금 배우는 방식 · Type M',
              title: 'Screen Program / Module Pool (ZBC410_F##)',
              points: [
                '선언: `PROGRAM sapmzscreen_f##.` (`TOP` 내 선언) + `Main`이 `TOP`/`O01`/`I01`/`F01` 조립',
                '화면: `SE51 Screen Painter`에서 `Attributes`(`Normal`, `Next Screen = 0100`) · `Layout` · `Flow Logic` 직접 설계',
                '실행: `F8` 직접 실행 불가 → **`SE93` `Dialog Transaction`**으로 T-Code 실행',
                '흐름: `PBO(O01)` → Screen 전송 → 대기/입력 → 변수 전송 → `PAI(I01)` → 다음 `PBO` 순환'
              ]
            }
          ]
        },
        {
          type: 'callout',
          style: 'tip',
          title: '자주 헷갈리는 질문 — Report는 한 파일인데 왜 Screen Program은 Include를 4개로 나누나요?',
          body: '`Report Program`은 위에서 아래로 한 번 실행되고 끝나지만, `Screen Program`은 `Screen 0100`의 `Flow Logic`이 **화면 뜨기 직전(`PBO`)**과 **입력 직후(`PAI`)**에 필요한 `MODULE`만 골라 번갈아 호출해요. 그래서 선언(`TOP`), 출력 전(`O01`), 입력 후(`I01`), `Subroutine`(`F01`)을 파일별로 쪼개 두면 “이 코드가 언제 실행되는지” 한눈에 구분할 수 있어요.'
        }
      ),
      screenSec('structure', 'Screen Program 전체 구조 한눈에 보기',
        {
          type: 'nested',
          caption: 'Module Pool Program (SAPMZSCREEN_F##) 하나 안에 Main Program(Include 4종), Screen 0100(Attributes · Layout · Element List OK_CODE · Flow Logic), Dialog Transaction(SE93)이 연결돼요.',
          root: {
            badge: 'TYPE M · ZBC410_F##',
            title: 'MODULE POOL PROGRAM',
            code: 'SAPMZSCREEN_F##',
            desc: '고객 Screen Program은 **`SAPM` + `Z`/`Y`**로 시작하며(Screen 가능 유형: `Type 1` · `M` · `F` / 불가: `Type J` · `K` · `I`), `SE93` Dialog Transaction으로 시작해 사용자 화면(`Screen`)과 **PBO ↔ PAI**를 반복하며 대화해요.',
            children: [
              {
                badge: '조립 파일',
                title: 'MAIN PROGRAM (INCLUDE 목차)',
                code: 'SAPMZSCREEN_F##',
                desc: '실제 코드를 한 파일에 길게 쓰지 않고, 앞의 **`SAP`를 뺀 `MZ`/`MY` 이름의 `Include`**들을 순서대로 불러와 조립해요. 먼저 `TOP` / `O01` / `I01`(필요 시 `F01`) 주석을 풀고 각 `Include` 파일을 생성해 사용해요.',
                snippet: `*& Module Pool       SAPMZSCREEN_F##
INCLUDE mzscreen_f##top.    " Global Data (PROGRAM 선언 포함)
INCLUDE mzscreen_f##o01.    " PBO-Modules
INCLUDE mzscreen_f##i01.    " PAI-Modules
* INCLUDE mzscreen_f##f01.  " FORM-Routines (필요 시 주석 해제)`,
                layout: 'wide',
                items: [
                  {
                    name: 'TOP Include · 선언부 (먼저 Activate!)',
                    example: 'MZSCREEN_F##TOP',
                    sub: '`PROGRAM` 선언과 함께 `TABLES: sdyn_conn.`, `wa_spfli`, `ok_code TYPE sy-ucomm`을 선언해요. **`Layout`에서 변수를 끌어오려면 `TOP` 먼저 Activate** 필수! (`TYPE sy-ucomm`은 타입만 참조하며 **`Identical Name`**으로 값이 연결돼요.)',
                    snippet: `PROGRAM sapmzscreen_f##.

TABLES: sdyn_conn.
DATA: wa_spfli TYPE spfli,
      ok_code  TYPE sy-ucomm.`
                  },
                  {
                    name: 'O01 Include · PBO Modules (Output)',
                    example: 'MZSCREEN_F##O01',
                    sub: '**O = Output (PBO)**. `Flow Logic`의 PBO `MODULE`을 더블클릭해 `O01`에 생성해요. 화면 그리기 **직전**에 `GUI Status`/`Title` 지정이나 `SCREEN` System Table(`ADM`/`SEL`/`TRA`) 동적 제어를 작성해요. *(주의: 변수 선언은 `TOP`, `PBO`는 실행 로직)*',
                    snippet: `MODULE modify_screen OUTPUT.
  LOOP AT SCREEN.
    IF screen-group1 = 'ADM'.
      screen-input = '0'.
      MODIFY SCREEN.
    ENDIF.
  ENDLOOP.
ENDMODULE.`
                  },
                  {
                    name: 'I01 Include · PAI Modules (Input)',
                    example: 'MZSCREEN_F##I01',
                    sub: '**I = Input (PAI)**. `Flow Logic`의 PAI `MODULE`을 더블클릭해 `I01`에 생성해요. `SPFLI`(`CARRID`+`CONNID`) / `SFLIGHT`(`+FLDATE`) 조회와 **`CASE ok_code.` 분기 + `CLEAR ok_code.`**를 작성해요.',
                    snippet: `MODULE user_command_0100 INPUT.
  CASE ok_code.
    WHEN 'CHG'.
      " 버튼 클릭 시 처리 로직
    WHEN 'BACK'.
      LEAVE TO SCREEN 0.
  ENDCASE.
  CLEAR ok_code.
ENDMODULE.`
                  },
                  {
                    name: 'F01 Include · Subroutines (FORM)',
                    example: 'MZSCREEN_F##F01',
                    sub: '**F = Form**. 로직이 길어질 때 `O01`/`I01`에서 `PERFORM`으로 호출할 `FORM`을 분리해 두는 선택 `Include`예요. 처음엔 `* INCLUDE mzscreen_f##f01.` 주석 상태이며 필요 시 주석을 풀어 생성해요.',
                    snippet: `FORM get_flight_data.
  SELECT SINGLE *
    FROM sflight
    INTO wa_sflight
    WHERE carrid = sdyn_conn-carrid
      AND connid = sdyn_conn-connid
      AND fldate = sdyn_conn-fldate.
ENDFORM.`
                  }
                ]
              },
              {
                badge: 'SE51 · DYNPRO',
                title: 'SCREEN 0100 (화면 객체)',
                code: 'Screen Painter',
                desc: '사용자가 실제로 보고 입력하는 화면이에요. 일반 Screen 번호는 **100 단위**(`0100`), Modal 팝업은 **10 단위**(`0110`)로 부여하며 **Attributes · Layout · Element List · Flow Logic**이 함께 들어 있어요.',
                items: [
                  { name: 'Attributes', example: 'Normal · Next Screen = 0100', sub: '`Screen Type = Normal`, `Next Screen = 0100` (`0`이면 종료/뒤로)' },
                  { name: 'Layout (F6)', example: 'Dictionary/Program Fields · 버튼', sub: '`F6`으로 `SDYN_CONN` / `WA_SPFLI` 필드 배치 · `Push Button`에 대문자 `Function Code` 지정 (예: `\'CHG\'`)' },
                  { name: 'Element List', example: '맨 아래 OK 칸 → OK_CODE', sub: '화면 필드 목록 · 맨 아래 `OK` 칸에 **`OK_CODE`** 이름 부여 → `TOP`의 `ok_code`와 **`Identical Name`** 연결' }
                ],
                children: [
                  {
                    badge: '화면 실행 순서표',
                    title: 'FLOW LOGIC',
                    code: 'PBO · PAI 제어',
                    desc: '일반 ABAP 코드가 아니라 **Screen 0100 내부 전용 흐름 제어문**이에요. 직접 `SELECT`나 `IF`를 쓰지 않고 아래 두 블록에서 `O01`·`I01`의 `MODULE`을 순서대로 호출해요.',
                    children: [
                      {
                        badge: '화면 뜨기 직전',
                        title: 'PBO · PROCESS BEFORE OUTPUT',
                        code: 'O01 Include 호출',
                        desc: '화면 띄우기 **직전**에 실행할 `MODULE`을 작성해요. PBO가 끝나면 **ABAP 변수 → Screen Field**로 값이 전송된 뒤 화면이 대기 상태에 들어가요.',
                        snippet: `PROCESS BEFORE OUTPUT.
  MODULE modify_screen.`
                      },
                      {
                        badge: '입력 · 버튼 클릭 직후',
                        title: 'PAI · PROCESS AFTER INPUT',
                        code: 'I01 Include 호출',
                        desc: '사용자가 입력·버튼 클릭을 하면 먼저 **Screen 값 → ABAP 변수**(`OK_CODE` 포함)로 전송되고, 이어서 `PAI`의 `MODULE`들이 위에서 아래로 실행돼요.',
                        snippet: `PROCESS AFTER INPUT.
  MODULE get_data_connection.
  MODULE user_command_0100.`
                      }
                    ]
                  }
                ]
              },
              {
                badge: 'SE93 · 실행 진입점',
                title: 'DIALOG TRANSACTION (T-CODE)',
                code: 'SE93 Start object 1번',
                desc: 'Module Pool Program(`Type M`)은 `F8`로 바로 실행할 수 없어서 `SE93`에서 `Dialog Transaction`을 만들어 실행해요(T-Code 이름은 관례상 `SAPM` 제외).',
                items: [
                  { name: 'Dialog Transaction', example: 'SE93 · Start object 1번', sub: '`Start object`에서 **1번 = Screen (Dialog Transaction)** 선택 후 `SAPMZSCREEN_F##` + `Screen 0100` 연결 (**2번은 Report**)' }
                ]
              }
            ]
          }
        },
        text('핵심은 **역할 분리**예요. `Screen 0100`의 `Flow Logic`은 **언제 어떤 `MODULE`을 부를지 순서만 지시**하고, 변수 선언은 `TOP`, 화면 그리기 직전 처리(`O01`)는 `PBO`, 입력·버튼 `Function Code` 처리(`CASE ok_code.` + `CLEAR ok_code.`)와 `SELECT`는 `I01 (PAI)`, 필요 시 세부 `FORM`은 `F01`에 나누어 담아요.')
      ),
      screenSec('structure', '실행 시 실제 동작 순서 · PBO ↔ PAI 흐름 보기',
        text('`SAPMZ` 실행부터 `TOP` 변수 준비, `Initial Screen` 진입, 그리고 **`Flow Logic (PBO → 창 출력 → 유저 액션 → PAI → Next Screen)` 반복**까지 한눈에 따라가 보세요.'),
        { type: 'widget', widgetId: 'screen-program-flow' },
        {
          type: 'callout',
          style: 'tip',
          title: 'Screen이 개입하는 시점과 지금 눈에 보이는 화면 상태',
          body: '`Main Program`의 `INCLUDE` 4줄(`TOP` → `O01` → `I01` → `F01`)이 혼자 순서대로 도는 게 아니라, **`Screen (Flow Logic)`이 운전석**에서 시점마다 `O01`·`I01`을 불러 써요. 사용자 눈앞에 **`Screen`이 실제로 개입하는 시점은 `O01 (PBO)`이 끝난 직후(`ABAP → Screen` 전송 완료) ~ `I01 (PAI)` 시작 직전**이에요. 따라서 처음 켰을 때는 `PBO` 1회 후 멈추고, 그다음부터 사용자가 보고 있는 모든 화면은 **직전 행동의 `PAI`가 다 돌고 → `Next Screen`의 `PBO`까지 한 바퀴 돈 다음 → 다음 `PAI` 직전 상태**입니다.'
        }
      ),
      screenSec('structure', 'Include 4종 요약 & 꼭 기억할 기본 포인트',
        text('`Include`는 하나의 `Main Program (SAPMZSCREEN_F##)`을 역할별 파일(`SAP` 제외 `MZ`/`MY` 시작)로 나눈 **소스 분할 조각**이에요. 혼자서는 실행할 수 없고 `Main Program`이 `INCLUDE ...`로 묶어야 컴파일돼요.'),
        table(['Include 접미사', '실습 이름 (`SAPMZSCREEN_F##`)', '역할', '주로 들어가는 문법', '기억할 포인트'], [
          ['`TOP`', '`MZSCREEN_F##TOP`', '선언부 (Global Data)', '`PROGRAM`, `TABLES: sdyn_conn`, `DATA: ok_code`', '**Layout F6 끌어오기 전 TOP 먼저 Activate** · `TYPE sy-ucomm`은 타입만 참조'],
          ['`O01`', '`MZSCREEN_F##O01`', 'PBO Modules (**O**utput)', '`MODULE modify_screen OUTPUT`, `SET PF-STATUS`, `LOOP AT SCREEN`', '변수 선언은 `TOP` · `PBO`는 화면 그리기 직전 실행 로직'],
          ['`I01`', '`MZSCREEN_F##I01`', 'PAI Modules (**I**nput)', '`MODULE user_command_0100 INPUT`, `CASE ok_code`, `CLEAR ok_code`', '`SPFLI`=`CARRID`+`CONNID`, `SFLIGHT`=`+FLDATE` · 처리 후 반드시 **`CLEAR ok_code.`**'],
          ['`F01`', '`MZSCREEN_F##F01`', 'Subroutines (**F**orm)', '`FORM ... ENDFORM`', '필요 시 `* INCLUDE mzscreen_f##f01.` 주석 해제 후 생성 *(추가 Event 분리 시 `E01` 사용)*']
        ]),
        {
          type: 'callout',
          style: 'point',
          title: '누가 부르나요? — TOP은 SAPMZ가, O01·I01은 Screen이, F01은 O01·I01이 호출해요',
          body: '• **`TOP`의 주인 → `SAPMZ` (`Main Program` 전체):** `TOP`에는 실행할 `MODULE`이 없고 선언(`TABLES`·`TYPES`·`DATA`)만 있으므로 `Flow Logic`에서 부르지 않아요. `SAPMZSCREEN_F##` 맨 첫 줄에 놓여 프로그램 시작 시(`PBO` 전) 공용 메모리와 `VALUE` 초기값을 먼저 1번 올려 두고 모두가 공유해요.<br>• **`O01` / `I01`의 주인공 → `Screen` (`Flow Logic`):** `Screen`의 `Flow Logic`이 화면 출력 전(`PBO`)에는 `O01`을, 입력 후(`PAI`)에는 `I01`의 `MODULE`을 직접 불러 써요.<br>• **`F01`의 주인공 → `O01` / `I01` 코드 (`MODULE` 내부):** `Flow Logic` 안에서는 `PERFORM`을 직접 쓸 수 없고 `MODULE`만 호출할 수 있어요. 그래서 `F01`의 `FORM`은 `O01`·`I01` 내부 ABAP 코드에서 `PERFORM`으로 불러 쓰는 도구함이에요.'
        },
        table(['대상 (Include · Screen)', '누가 부르나요? (호출 주체)', '연결 · 실행 방식'], [
          ['`MZSCREEN_F##TOP`', '**`SAPMZ` (`Main Program`)**', '호출 대상이 아니라 프로그램 시작 시 맨 위에서 공용 메모리 먼저 준비 (`Flow Logic`에서 호출 안 함)'],
          ['`MZSCREEN_F##O01` · `I01`', '**`Screen 0100` (`Flow Logic`)**', '`PROCESS BEFORE OUTPUT` → `O01 MODULE` / `PROCESS AFTER INPUT` → `I01 MODULE` 직접 호출'],
          ['`MZSCREEN_F##F01`', '**`O01` · `I01` 코드 (`MODULE` 내부)**', '`Flow Logic`에서는 `PERFORM` 직접 호출 불가 → `MODULE` 안에서 `PERFORM`으로 `FORM` 호출']
        ]),
        {
          type: 'callout',
          style: 'point',
          title: '핵심 포인트 1 — TOP 먼저 Activate & OK_CODE TYPE sy-ucomm 주의!',
          body: '`MZSCREEN_F##TOP`에 `TABLES: sdyn_conn.`, `DATA: ok_code TYPE sy-ucomm.`을 작성한 뒤 **먼저 Activate**해야 `SE51 Layout Editor (F6)`에서 변수를 끌어올 수 있어요. 그리고 `ok_code TYPE sy-ucomm`은 **타입만 빌려올 뿐 값을 자동 할당해 주는 게 아니며**, `Screen Element List`의 `OK` 칸 이름(`OK_CODE`)과 `TOP` 변수 이름이 같아서 **`Identical Name`**으로 값이 들어오는 거예요.'
        },
        {
          type: 'callout',
          style: 'point',
          title: '핵심 포인트 2 — PAI에서 OK_CODE 처리 후 반드시 CLEAR ok_code.',
          body: '`PAI` (`I01 Include`)에서 `CASE ok_code.`로 버튼 `Function Code` 처리가 끝나면 반드시 **`CLEAR ok_code.`**로 값을 비워 주세요. 비우지 않으면 다음 Enter·화면 동작에 이전 버튼 값이 그대로 남아 의도치 않은 분기가 다시 실행될 수 있어요.'
        },
        {
          type: 'callout',
          style: 'tip',
          title: '핵심 포인트 3 — SET SCREEN vs LEAVE TO SCREEN · CALL SCREEN 복귀 & GUI Status/Title',
          body: '**`SET SCREEN 200.`**은 `Next Screen`만 `200`으로 바꿔 두고 **현재 남은 PAI 모듈을 끝까지 다 실행한 뒤** `Screen 200`으로 이동해요. 반대로 **`LEAVE TO SCREEN 200.`**은 남은 PAI를 건너뛰고 **즉시 `Screen 200`으로 바로 이동**해요 (`0`을 넣으면 종료/복귀). **`CALL SCREEN 110 STARTING AT <lc> <ur> ENDING AT <rc> <lr>.`**으로 Modal Dialog Box를 띄우면 `LEAVE TO SCREEN 0.` 시 호출한 Screen의 `CALL SCREEN` 다음 줄로 복귀하며, 메뉴·툴바·제목은 `O01`의 `SET PF-STATUS` · `SET TITLEBAR`([[bc410-02|BC410 Unit 2]])로 연결해요.'
        },
        {
          type: 'callout',
          style: 'tip',
          title: '핵심 포인트 4 — SELECT 키 조건(SPFLI vs SFLIGHT) & 전체 동시 Activate',
          body: '단건 조회 시 **`SPFLI`는 `CARRID` + `CONNID`**, **`SFLIGHT`는 `CARRID` + `CONNID` + `FLDATE`**가 키 조건이에요. 또한 `Main Program` + `TOP` + `O01` + `I01` + `Screen 0100`은 서로 참조하므로 `SE80` 최상위 **Program(`SAPMZSCREEN_F##`) 우클릭 → Activate**로 `Inactive Objects` 팝업에서 한꺼번에 동시 Activate하세요.'
        },
        {
          type: 'compare',
          items: [
            {
              tag: '화면 뜨기 직전 · O01 Include',
              title: 'PBO (Process Before Output)',
              points: [
                '실행 시점: Screen이 사용자 화면에 **표시되기 직전**',
                '데이터 전송 방향: **ABAP 변수 → Screen Field** (PBO 종료 시)',
                '작성 위치: `O01 Include` (`Flow Logic` PBO `MODULE` 더블클릭 → `O01` 선택)',
                '대표 작업: `SET PF-STATUS` / `SET TITLEBAR`, `LOOP AT SCREEN` · `MODIFY SCREEN` 동적 속성 제어 *(변수 선언은 `TOP`)*'
              ]
            },
            {
              tag: '입력 · 버튼 클릭 직후 · I01 Include',
              title: 'PAI (Process After Input)',
              points: [
                '실행 시점: 사용자가 입력 후 **Enter · Push Button 클릭 직후**',
                '데이터 전송 방향: **Screen Field → ABAP 변수** (`OK_CODE` 포함, PAI 시작 시)',
                '작성 위치: `I01 Include` (`Flow Logic` PAI `MODULE` 더블클릭 → `I01` 선택)',
                '대표 작업: `SELECT` 처리(`SPFLI`/`SFLIGHT`), `CASE ok_code.` 분기 + **`CLEAR ok_code.`**, `SET SCREEN` / `LEAVE TO SCREEN`'
              ]
            }
          ]
        }
      ),
      screenSec('build', 'Screen Program 생성 절차 (10단계)',
        {
          type: 'practice',
          title: 'Screen Program (Module Pool · SAPMZSCREEN_F##) 생성 절차 10단계',
          steps: [
            { step: '1', action: 'Main Program 생성 및 O01 · I01 Include 준비', detail: 'Main Program을 Create with TOP Include 체크해 생성한 뒤, Main Program에서 O01 · I01 주석을 해제하고 더블클릭으로 미리 생성해 둡니다.' },
            { step: '2', action: 'TOP Include 기본 선언 후 먼저 Activate', detail: 'TOP Include(MZSCREEN_F##TOP)에 TABLES 선언과 DATA: ok_code TYPE sy-ucomm. 기본 선언을 작성한 뒤 TOP을 먼저 Activate합니다.' },
            { step: '3', action: 'Screen 0100 생성 · Attributes 확인 · OK_CODE 입력', detail: 'Screen 0100을 생성하고 Attributes(Next Screen = 0100)를 확인한 뒤, Element List 맨 아래 OK 칸에 OK_CODE를 입력합니다.' },
            { step: '4', action: 'SE93에서 T-Code 생성', detail: 'SE93에서 Dialog Transaction(Start object 1번)으로 T-Code를 생성해 Main Program과 Screen 0100을 연결합니다.' },
            { step: '5', action: 'Flow Logic에서 STATUS_0100 · USER_COMMAND_0100 생성', detail: 'Screen 0100 Flow Logic에서 MODULE status_0100.과 MODULE user_command_0100. 주석을 해제한 뒤 둘 다 더블클릭으로 생성합니다(O01 · I01).' },
            { step: '6', action: 'O01 STATUS_0100에서 GUI Status · GUI Title 생성 및 설정', detail: 'O01의 STATUS_0100에 SET PF-STATUS와 SET TITLEBAR를 작성하고, 각각 더블클릭해 GUI Status(BACK, EXIT, CANC 등)와 GUI Title을 생성·설정합니다(All Titles Activate).' },
            { step: '7', action: 'I01 USER_COMMAND_0100에 CASE ok_code. · CLEAR ok_code. 작성', detail: 'I01의 USER_COMMAND_0100에 버튼 클릭 시 동작할 CASE ok_code. 문(BACK → LEAVE TO SCREEN 0. 등)을 작성하고 CLEAR ok_code. 처리합니다(필요 시 PBO에 clear_ok_code 모듈 추가).' },
            { step: '8', action: 'Layout에서 입력칸과 버튼 배치하기', detail: '기존 필드를 먼저 배치하고, 추가 변수는 TOP Include에 선언해 Activate한 뒤 Get from Program으로 불러옵니다. 자세한 배치 순서는 아래 **화면별 고정 루틴의 3~5단계**에서 확인하세요.' },
            { step: '9', action: 'PAI get_data (SELECT) · 필요 시 PBO modify_screen 작성', detail: 'Flow Logic PAI에 get_data 모듈을 추가하고 I01에 SELECT문을 작성합니다(BACK 처리를 get_data보다 위에 두거나 AT EXIT-COMMAND로 분리). 필요 시 PBO에 modify_screen (LOOP AT SCREEN)을 작성합니다.' },
            { step: '10', action: 'SE80 최상위 Program 우클릭 → 전체 동시 Activate 후 실행 테스트', detail: 'SE80에서 최상위 Program을 우클릭해 Inactive Objects를 한꺼번에 동시 Activate한 뒤, SE93에서 만든 T-Code로 실행 테스트합니다.' }
          ]
        }
      ),
      screenSec('build', 'Screen 만들 때마다 반복하는 고정 루틴 (Attributes · OK_CODE · Layout · Flow Logic)',
        {
          type: 'practice',
          title: '새 Screen을 만들 때마다 확인하는 8단계',
          steps: [
            { step: '1', action: 'Attributes에서 화면 종류와 다음 화면 정하기', detail: 'Short Description을 적고 Screen Type을 고릅니다. 같은 화면을 반복해서 보여 줄 때는 Next Screen에 자기 번호(예: 0100)를 입력합니다.' },
            { step: '2', action: 'Element List에서 OK_CODE 연결하기', detail: 'Normal Screen과 Modal Dialog Box는 맨 아래 OK 칸에 `OK_CODE`를 입력합니다. TOP의 `DATA ok_code TYPE sy-ucomm.`과 이름을 맞추세요. Subscreen은 이 칸을 비워 둡니다.' },
            {
              step: '3', action: 'Layout에서 필요한 입력칸과 버튼 정하기',
              detail: '먼저 화면에 표시할 값과 직접 입력받을 값을 구분합니다. `SE51`에서 Layout을 열고 `F6`을 눌러 Dictionary/Program Fields를 엽니다.',
              flow: {
                type: 'flow', caption: 'Layout 작업 순서 · 3~5단계',
                steps: [
                  { title: 'Get from Dictionary', desc: '`SDYN_CONN` 같은 기존 이름으로 조회하고 필요한 필드를 골라 배치해요.' },
                  { title: 'TOP 선언 · Activate', desc: '추가로 필요한 변수는 `TOP Include`에 선언하고 `Ctrl+F3`으로 활성화해요.' },
                  { title: 'Get from Program', desc: 'Layout으로 돌아와 `F6`을 누르고 방금 선언한 변수를 불러와 배치해요.' }
                ]
              }
            },
            { step: '4', action: '화면에 쓸 이름을 TOP Include에 선언하기', detail: '이미 배치한 필드에 필요한 `TABLES` 선언을 확인하세요. Status Icon, Checkbox, Radio Button 등에 쓸 변수는 화면과 이름을 맞춥니다. Radio Button의 초기값 `X`는 그룹마다 하나만 지정합니다.' },
            { step: '5', action: 'Layout으로 돌아와 배치를 마치고 속성 확인하기', detail: '입력칸은 Input/Output, Required, Parameter ID, Group1을 확인하세요. Push Button은 Function Code를 대문자로 지정하고, Radio Button은 그룹별로 Function Code를 하나씩 지정합니다. Tabstrip은 [[bc410-06|Local Scrolling]]이면 FctType을 `P`로, [[bc410-06|PAI Scrolling]]이면 공백으로 두고 Reference Field를 확인합니다.' },
            { step: '6', action: 'Flow Logic (PBO · PAI) 뼈대 작성 및 MODULE 더블클릭 생성', detail: 'PBO에 MODULE status_0xxx.(+ 필요 시 clear_ok_code · modify_screen · set_cursor · fill_dynnr + CALL SUBSCREEN INCLUDING)을, PAI에 MODULE exit AT EXIT-COMMAND. · CALL SUBSCREEN(복식부기!) · FIELD/CHAIN · MODULE user_command_0xxx.을 적고 더블클릭해 O01/I01에 생성합니다.' },
            { step: '7', action: 'O01 (SE41 Status/Title) · I01 (CASE ok_code + CLEAR ok_code) 채우기', detail: 'O01에서 SET PF-STATUS(EXIT/CANC는 Function Type = E)와 SET TITLEBAR(All Titles에서 반드시 Activate!)를 연결합니다(Subscreen은 금지). I01에서는 SE41/SE51과 대소문자를 맞춘 CASE ok_code.(BACK → LEAVE TO SCREEN 0., EXIT → LEAVE PROGRAM., Tabstrip → activetab = ok_code.)와 필수 CLEAR ok_code.를 작성합니다.' },
            { step: '8', action: 'SE80 최상위 Program 우클릭 → 전체 동시 Activate & T-Code 테스트', detail: 'Main + TOP + O01 + I01 + Screen + GUI Status + Title이 서로 참조하므로 최상위 Program 우클릭 → Activate로 Inactive Objects를 한꺼번에 활성화합니다. 첫 Screen이라면 SE93(Start object 1번 Dialog Transaction)을 연결해 T-Code로 실행 테스트합니다.' }
          ]
        },
        table(['체크 항목', 'Normal Screen (`0100`)', 'Modal Dialog Box (`0110`)', 'Subscreen (`0110` / `0120`)'], [
          ['`Element List` `OK_CODE`', '**필수 입력**', '**필수 입력**', '**입력 금지** (Main Screen이 처리)'],
          ['`SET PF-STATUS` · `SET TITLEBAR`', 'O01에서 설정 (`All Titles` Activate)', 'Modal 전용 Status/Title 설정 가능', '**사용 금지** (Main Screen이 처리)'],
          ['화면 호출 · 임베드 방식', '`SE93` / `SET SCREEN` / `LEAVE TO SCREEN` / `CALL SCREEN`', '`CALL SCREEN 110 STARTING AT ... ENDING AT ...`', 'Main `Flow Logic` PBO/PAI **`CALL SUBSCREEN` 복식부기**'],
          ['화면 종료 · 복귀', '`LEAVE TO SCREEN 0.` / `LEAVE PROGRAM.`', '`LEAVE TO SCREEN 0.` (호출 다음 줄 복귀)', '`SET/LEAVE/CALL SCREEN` **사용 금지**'],
          ['`AT EXIT-COMMAND` (`Type E`)', 'PAI 최상단 배치 가능', 'PAI 최상단 배치 가능', '**사용 금지** (Main Screen에서 처리)']
        ]),
        {
          type: 'callout',
          style: 'warning',
          title: '실행이 안 되거나 버튼이 안 먹을 때 10초 자가 점검 5가지',
          body: '1) **`TOP Include` 선행 Activate** 했는가? (`F6` `Get from Program`에 변수가 안 보일 때)\n2) 새로 만든 Screen마다 **`Element List` 맨 아래 `OK` 칸에 `OK_CODE`** 넣었는가?\n3) `SE41`/`SE51`의 **`Function Code` 대소문자**와 `I01` `CASE ok_code.`가 일치하며 **`CLEAR ok_code.`**를 넣었는가?\n4) `GUI Title`은 **`All Titles`에서 Activate**했고, 최상위 Program에서 **`Inactive Objects` 전체 동시 Activate** 했는가?\n5) `Subscreen` 사용 시 Main Screen **`PAI`에도 `CALL SUBSCREEN <subarea>.`**를 복식부기로 넣었는가?'
        },
        text('세부 `Screen Attributes` 5가지 영역, `SCREEN` System Table 속성, 자주 쓰는 3글자 `Modification Group` (`ADM` · `SEL` · `TRA` 등)과 `SAP Memory` (`Parameter ID`)는 [[bc410-01|BC410 Unit 1]], `GUI Status` · `Function Type` 6가지는 [[bc410-02|BC410 Unit 2]], `Status Icon` · `Checkbox` · `Radio Button Group`은 [[bc410-03|BC410 Unit 3]], `FIELD`/`CHAIN` · `AT EXIT-COMMAND`는 [[bc410-04|BC410 Unit 4]], `Subscreen` · `Tabstrip Control`은 [[bc410-05|BC410 Unit 5]] · [[bc410-06|BC410 Unit 6]]에서 이어서 확인하세요.'),
        { type: 'widget', widgetId: 'screen-map-entry', title: 'Screen Program 사고 흐름 한눈에 보기', summary: 'Module Pool 시작부터 TOP · Layout · GUI Status · PBO · PAI · 화면 이동 · 전체 Activate까지 행동별 지도로 바로 이동합니다.' }
      )
    ]
  };
  const basicSec = (tab, badge, title, ...blocks) => ({ tab, badge, title, blocks });
  docs['basic-session-review'] = {
    id: 'basic-session-review',
    track: 'abap',
    studentOnly: true,
    programReview: true,
    stepNum: '',
    categoryId: '학습 가이드',
    hideSectionNumbers: true,
    tabsAboveToc: true, filterTocByTab: true,
    defaultTab: 'all',
    title: '11/26 Basic Session',
    subtitle: '2026-11-26 ABAP 시험 대비 Basic Session 핵심 강조점 · 실전 코드 리뷰 · 사내 강사님 공식 답안',
    aliases: ['11/26 Basic Session', 'Basic Session Review', 'Basic Session', 'ABAP 시험 대비', 'ZPROG_BASIC_F_##', 'ZPROG_CL5_T14_005', 'ZBS_FLIGHT_F_##', 'ZBASIC_MSG_F_##', 'so_date[]'],
    tcodes: ['SE09', 'SE11', 'SE37', 'SE38', 'SE80', 'SE91', 'SE93'],
    specs: {
      '세션 일자': '2026-11-26 (목) · 수업 후 Basic Session',
      '실습 모델': 'SFLIGHT · SCARR (항공 실습 모델)',
      '네이밍 규칙': '`?_##` (`E`=5반 / `F`=6반 · `##`=본인 번호)',
      '핵심 범위': 'DDIC · Event · Subroutine · Open SQL · LOOP'
    },
    summary: '사내 강사님이 출제한 **ABAP 시험 대비 Basic Session** 문제의 핵심 강조 포인트와, 직접 작성한 Report 코드에서 놓치기 쉬운 **8가지 치명적·실무적 함정**, 그리고 **사내 강사님 공식 답안(`ZPROG_CL5_T14_005`)**을 원문 주석과 함께 한눈에 복습할 수 있게 정리했습니다.',
    sectionTabs: [
      {
        id: 'highlights',
        kind: 'lesson',
        badge: '핵심',
        label: '강사님 강조점',
        desc: 'Basic Session 문제 1~4의 전체 구조, 네이밍 룰, 그리고 사내 강사님이 시험 단골 함정으로 콕 짚은 5가지 포인트를 정리합니다.'
      },
      {
        id: 'review',
        kind: 'exercise',
        badge: '리뷰',
        label: '놓친 포인트 8선',
        desc: '직접 구현한 코드에서 발생한 구조적 오류(Event 누락 · so_fdt[] · WHERE IN · USING/CHANGING · 변수 덮어쓰기)와 실무 디테일을 원인·해결책과 함께 분석합니다.'
      },
      {
        id: 'solution',
        kind: 'lesson',
        badge: '답안',
        label: '강사님 공식 답안',
        desc: '사내 강사님의 공식 답안(ZPROG_CL5_T14_005) 전체 원문과 코드에 담긴 핵심 실무 포인트 6가지를 정리합니다.'
      },
      {
        id: 'checklist',
        kind: 'exercise',
        badge: '점검',
        label: '시험 직전 체크리스트',
        desc: '강사님이 제시한 13개 이해도 체크리스트와 관련 CodeWiki 문서 연결, 심화 실습(Function Module 전환) 가이드입니다.'
      }
    ],
    sections: [
      /* ===================== TAB 1: 강사님 핵심 강조점 ===================== */
      basicSec('highlights', '구조', 'Basic Session 문제 1–4 전체 설계 흐름과 네이밍 룰',
        text(
          '이번 Basic Session은 시험에 자주 출제되는 **Workbench 세팅 → DDIC(Domain · Data Element · Structure) → Message Class → Report Event · Subroutine → Open SQL JOIN · LOOP 출력**의 전 과정을 하나의 프로그램으로 꿰는 종합 점검 과제입니다.',
          '강사님이 안내사항에서 가장 먼저 강조한 두 가지는 **1) AI에 의존하지 않고 내가 막히는 지점을 직접 찾아 개념으로 메우는 것**, **2) 객체명뿐 아니라 변수 Prefix(`gt_`, `gs_`, `pa_`, `so_`, `pv_`, `pt_`, `gv_`, `lv_`)까지 네이밍 룰을 철저히 지키는 것**입니다.'
        ),
        {
          type: 'flow',
          caption: 'Basic Session 4단계 구현 흐름 (? = E:5반 / F:6반, ## = 본인 번호)',
          steps: [
            { badge: '문제 1', title: 'Workbench 기본 세팅', desc: 'CTS → Package → Program → T-Code 생성' },
            { badge: '문제 2', title: 'DDIC · Message Class', desc: 'Domain/DE · Global/Local Structure · ITAB · SE91' },
            { badge: '문제 3', title: 'Event · 입력/데이터 검증', desc: 'INITIALIZATION · AT SELECTION-SCREEN · MESSAGE E' },
            { badge: '문제 4', title: 'JOIN 조회 · LOOP 가공 · 출력', desc: 'START-OF-SELECTION · GET_DATA(USING/CHANGING) · cl_demo_output' }
          ]
        },
        table(['구분', '네이밍 룰 (`?`: E/F, `##`: 번호)', '생성 T-Code · 핵심 조건'], [
          ['CTS (Change Request)', '`Basic_ABAP1_?_##` (Short Description)', '`SE09` — 이후 생성하는 Package · DDIC · Program을 모두 연결'],
          ['Package', '`ZPAC_Basic_?_##`', '`SE80` — 로컬 `$TMP`가 아닌 전송 가능한 Package로 생성'],
          ['Program / T-Code', '`ZPROG_BASIC_?_##` / 기본 T-Code 룰', '`SE38` · `SE93` (Report Transaction 연결)'],
          ['Domain / Data Element', 'DO: `ZDO_SEATRE_?_##` / DE: `ZD_SEATRE_?_##`', '`SE11` — `INT4`, 길이 `10`, Description `Seats Remain` (DO·DE 혼동 주의)'],
          ['Global Structure', '`ZBS_FLIGHT_?_##`', '`SE11` — `SFLIGHT`·`SCARR` 기존 DE 8개 + `SEATS_REMAIN` 1개 (총 9필드)'],
          ['Local Structure & ITAB', '`ts_*` (`BEGIN OF ~ END OF`) → `gt_*`', 'Global Structure를 `INCLUDE TYPE`으로 포함하고 `status TYPE char10` 추가'],
          ['Message Class', '`ZBASIC_MSG_?_##`', '`SE91` — 모든 검증 오류를 하드코딩 문구가 아닌 Message Class로 출력']
        ])
      ),
      basicSec('highlights', 'SE91 · 선언', 'Message Class (SE91) 생성과 Report Program 선언 방법',
        text('Basic Session 문제 2-3과 문제 3에서는 모든 오류 처리를 하드코딩 문자열이 아닌 **`Message Class`(`SE91`)**로 작성해야 합니다. 자세한 원리는 [[unit-03|BC400 Unit 3 · ABAP 기본 언어 요소]]의 `직접 문구와 Message Class (SE91 · REPORT 선언)`에서도 함께 복습할 수 있습니다.'),
        {
          type: 'practice',
          title: 'SE91 Message Class 생성 → Report Program 선언 4단계',
          steps: [
            { step: '1', action: 'SE91에서 Message Class 생성 (ZBASIC_MSG_?_##)', detail: 'T-Code SE91을 열고 Message Class 이름 ZBASIC_MSG_?_##을 입력한 뒤 Create를 누릅니다.' },
            { step: '2', action: 'Short Text 입력 후 Messages 탭에 번호별 문구 등록', detail: '000: 입력값을 입력해주세요. / 001: 작년과 내년 데이터만 조회 가능합니다. / 002: 조회되는 데이터 없습니다. 를 등록하고 Ctrl + S로 저장(Package · CTS 연결)합니다.' },
            { step: '3', action: 'Report Program 첫 줄에 MESSAGE-ID 선언', detail: 'REPORT zprog_basic_?_## MESSAGE-ID zbasic_msg_?_##. 처럼 Program 헤더에 기본 Message Class를 선언합니다.' },
            { step: '4', action: 'AT SELECTION-SCREEN에서 MESSAGE e000. 형태로 호출', detail: 'MESSAGE-ID를 선언해 두면 (zbasic_msg_?_##)를 매번 쓰지 않고 MESSAGE e000. / MESSAGE e002. 만으로 오류 메시지를 띄워 다음 화면 진입을 막을 수 있습니다.' }
          ]
        },
        table(['선언 · 호출 패턴', '코드 표기', '장점 · 참고'], [
          ['**`REPORT` 헤더 `MESSAGE-ID` 선언 (권장)**', '`REPORT zprog_basic_f_## MESSAGE-ID zbasic_msg_f_##.`<br>호출: `MESSAGE e000.`', 'Program 내 모든 `MESSAGE` 호출에서 `Message Class` 이름 반복 생략'],
          ['**개별 `MESSAGE` 문에 직접 지정**', '`MESSAGE e000(zbasic_msg_f_##).`', '`REPORT` 줄에 `MESSAGE-ID`가 없거나 다른 `Message Class`를 섞어 쓸 때 사용'],
          ['**자리표시자 `&` 전달**', '`MESSAGE i001 WITH sy-uname.`', '문구의 `&` 위치에 변수 값을 최대 4개까지 동적으로 삽입']
        ])
      ),
      basicSec('highlights', '핵심 함정', '사내 강사님이 콕 짚은 시험 단골 함정 5가지',
        {
          type: 'callout',
          style: 'warning',
          title: '함정 1 · Global Structure Activate 오류 ("힌트: 금액")',
          body: '`ZBS_FLIGHT_?_##`에 금액 필드 `PRICE`(데이터 타입 `CURR`)를 넣고 그냥 활성화하면 오류가 발생합니다. `SE11`의 **`Currency/quantity fields`** 탭으로 이동해 `PRICE` 행의 **Reference Table = `ZBS_FLIGHT_?_##`(자기 자신)**, **Reference Field = `CURRENCY`**를 연결해야 정상 활성화됩니다.'
        },
        {
          type: 'callout',
          style: 'point',
          title: '함정 2 · SELECT-OPTIONS를 PERFORM 파라미터로 넘길 때 `so_date` vs `so_date[]`',
          body: '`SELECT-OPTIONS`로 선언한 `so_fdt`는 **Header(1행 Structure)**와 **Body(Internal Table)**를 함께 가집니다. `PERFORM ... USING so_fdt`처럼 `[]` 없이 넘기면 **헤더 1행만** 넘어가고, `FORM`에서도 테이블로 받을 수 없습니다. 반드시 **`so_fdt[]`**로 바디만 넘기고 `FORM`에서는 `TYPES tt_fdt TYPE RANGE OF s_date.` 같은 **Range Table Type**으로 받으세요.'
        },
        {
          type: 'compare',
          items: [
            {
              tag: '함정 3 · 구문법 (Classic Open SQL)',
              title: 'FROM → INTO → WHERE (@ · 쉼표 없음)',
              points: [
                '컬럼은 **공백**으로 구분하고 ABAP 변수 앞에 **`@`를 쓰지 않음**',
                '**`INTO TABLE`**이 **`WHERE` 앞**에 위치',
                '구문법 안에 `@`나 쉼표 `,`를 하나라도 섞으면 즉시 문법 에러 발생'
              ]
            },
            {
              tag: '함정 3 · 신문법 (ABAP 7.40+ Strict Mode)',
              title: 'FROM → JOIN ON → WHERE → ORDER BY → INTO',
              points: [
                '컬럼은 **쉼표 `,`**로 구분하고 모든 ABAP 변수 앞에 **`@` 필수**',
                '**`INTO TABLE @gt_tab`**은 **무조건 문장 맨 마지막**에 위치',
                '구문법과 신문법을 한 `SELECT` 안에서 절대 혼용하지 말 것'
              ]
            }
          ]
        },
        table(['추가 강조 함정', '시험 핵심 원리', '꼭 지켜야 할 구현 규칙'], [
          ['**함정 4 · Message Type & Event 위치**', '검증 실패 시 **다음 화면으로 넘어가면 안 됨**', '`AT SELECTION-SCREEN` 이벤트에서 **`MESSAGE E`**를 발생시켜 Selection Screen에 머무르며 재입력 유도'],
          ['**함정 5 · Subroutine 책임 분리**', '`USING`(입력) · `CHANGING`(결과) 분리 및 **내부 출력 금지**', '`GET_DATA`는 데이터 조회·가공만 수행해 `CHANGING`으로 ITAB을 돌려주고, `cl_demo_output=>display( )`는 **`START-OF-SELECTION` 호출부 아래**에서 실행 *(원문 노션의 `cl_demo_ouptut⇒display( )`는 오타 `output` · 연산자 `=>` 주의)*']
        ])
      ),

      /* ===================== TAB 2: 실전 코드 리뷰 (놓친 8가지) ===================== */
      basicSec('review', '치명 · 필수', '작성 코드 정밀 리뷰 ① — 구조적 오류 4가지 (반드시 수정)',
        text('직접 작성한 풀이 코드를 사내 강사님 요구사항과 ABAP 런타임 동작 기준으로 대조했을 때, 가장 먼저 잡아야 할 **치명적·필수 수정 포인트 4가지**입니다.'),
        table(['심각도 · 항목', '작성 코드에서 놓친 부분', '왜 문제가 되는가 (원인)', '올바른 수정 방향'], [
          [
            '**1. `[치명]`<br>AT SELECTION-SCREEN 누락**',
            '`SELECT-OPTIONS:` 직후 `INITIALIZATION.` 위에 `PERFORM input_check / data_check` 배치',
            '명시적 이벤트 없이 적은 실행문은 암묵적 `START-OF-SELECTION`으로 처리되므로, 아래 `INITIALIZATION.` · `START-OF-SELECTION.`과 충돌해 구문 오류가 나거나 Selection Screen 검증이 작동하지 않음',
            '**`AT SELECTION-SCREEN.`** 블록을 명시하고 `INITIALIZATION.` 아래, `START-OF-SELECTION.` 위에 검증 `PERFORM`을 배치'
          ],
          [
            '**2. `[치명]`<br>`so_fdt` 헤더 전달 + `BETWEEN` 사용**',
            '`USING so_fdt` + `VALUE(sv_fdt) LIKE so_fdt`("type으로 안받아짐") + `WHERE fldate BETWEEN so_fdt-low AND so_fdt-high`',
            '`so_fdt`는 헤더 1행만 넘어가 복수/제외 조건이 유실됨. 특히 `BETWEEN`은 사용자가 날짜를 **비워 뒀을 때**(`00000000`) 전체 조회가 아닌 **0건**을 반환하며, 단일 날짜(`EQ`) 조회도 깨짐',
            '`TYPES tt_fdt TYPE RANGE OF s_date.`를 선언해 **`USING so_fdt[]`** → **`pt_fdt TYPE tt_fdt`**로 받고, `WHERE` 절은 반드시 **`fldate IN pt_fdt`** 사용'
          ],
          [
            '**3. `[필수]`<br>`USING`/`CHANGING` 누락 및 전역변수 직접 참조**',
            '`PERFORM get_data.` (파라미터 없음), `FORM data_check`가 `pv_car` 대신 전역 `pa_car`·`so_fdt` 직접 참조',
            '강사님이 강조한 `USING`/`CHANGING` 파라미터 설계 요구사항 미충족. Formal Parameter를 받아 놓고 전역변수를 쓰면 Subroutine 재사용·독립성이 사라짐',
            '`PERFORM get_data USING pa_car pa_con so_fdt[] CHANGING gt_basic.`로 명시하고 모든 `FORM` 내부는 **Formal Parameter와 지역 변수(`lv_`, `ls_`)만** 사용'
          ],
          [
            '**4. `[필수]`<br>`INTO pa_car` 덮어쓰기 & 취약한 `sy-subrc` 체크**',
            '`SELECT SINGLE carrid ... INTO pa_car`, 그리고 `PERFORM data_check` 바깥에서 `IF sy-subrc <> 0` 판별',
            '조회 결과로 사용자 입력 변수 `pa_car`를 덮어씀. 또한 `ENDFORM` 뒤 암묵적 `sy-subrc` 참조는 `FORM` 내부에 다른 명령이 한 줄만 추가되어도 깨지는 취약한 패턴',
            '지역 변수 `DATA lv_carrid TYPE s_carr_id.`로 `INTO lv_carrid` 처리하고, **`CHANGING cv_subrc TYPE sy-subrc`**로 명시 반환(또는 `FORM` 안에서 즉시 `MESSAGE e002.`)'
          ]
        ]),
        {
          type: 'callout',
          style: 'tip',
          title: '왜 주석에 적은 것처럼 "type으로 안받아짐" 오류가 났을까?',
          body: '`so_fdt`는 **타입(Type)**이 아니라 **데이터 객체(Variable)**이기 때문에 `USING sv_fdt TYPE so_fdt`라고 쓰면 문법 오류가 납니다. `TYPE` 뒤에는 반드시 타입명이 와야 하므로, 상단에 **`TYPES tt_fdt TYPE RANGE OF s_date.`**를 먼저 선언한 뒤 **`USING pt_fdt TYPE tt_fdt`**로 받으면 깔끔하게 해결됩니다!'
        }
      ),
      basicSec('review', '주의 · 개선', '작성 코드 정밀 리뷰 ② — 실무 디테일 · 경계값 4가지',
        text('동작은 되는 것처럼 보이지만 시험 채점이나 실무 예외 상황에서 발목을 잡는 **4가지 디테일 인사이트**입니다.'),
        table(['항목', '작성 코드 패턴', '숨어 있는 함정 · 인사이트', '권장 개선 패턴'], [
          [
            '**5. `[주의]`<br>`= \'\'` vs `IS INITIAL` (`NUMC` 함정)**',
            '`IF pv_car = \'\' AND pv_con = \'\'.`',
            '`pa_con`의 타입 `S_CONN_ID`는 `NUMC 4`여서 비어 있을 때 내부 초기값이 공백이 아닌 **`\'0000\'`**입니다. 타입마다 다른 초기값을 안전하게 검사하는 ABAP 표준은 `IS INITIAL`입니다.',
            '`IF pv_car IS INITIAL AND pv_con IS INITIAL.`'
          ],
          [
            '**6. `[주의]`<br>부분 입력 논리 불일치**',
            '`INPUT_CHECK`는 `AND` (둘 다 비었을 때만 차단), `WHERE`는 `carrid = pv_car AND connid = pv_con`',
            '사용자가 `CARRID = \'LH\'`만 넣고 `CONNID`를 비워 실행하면 `INPUT_CHECK`는 통과하지만, `WHERE`에서 `connid = \'0000\'`인 행을 찾아 0건 오류가 발생합니다.',
            '시험 기본 조건(`=` vs `IN` 구분)에 맞춰 둘 다 입력을 전제하되, **둘 중 하나만 입력해도 조회되게 하려면** 로컬 Range로 변환해 `IN` 조건을 쓰거나, 둘 다 필수라면 `INPUT_CHECK`를 `OR`로 일치시켜야 합니다.'
          ],
          [
            '**7. `[주의]`<br>연도 하드코딩과 경계값 오류**',
            '`IF sv_fdt-low(4) < 2025 OR sv_fdt-high(4) > 2028.`',
            '2026년 기준 `±1년`은 **`2025 ~ 2027`**인데 `> 2028`은 2028년을 통과시킵니다. 또한 단건(`EQ`, `high` 미입력)이나 빈 Range일 때 `low(4)`가 `\'0000\'`이 되어 오탐합니다. *(노션에서 취소선으로 선택 사항 처리)*',
            '`sy-datum(4) - 1`, `sy-datum(4) + 1`로 동적 계산하고 `LOOP AT pt_fdt` 안에서 `IS NOT INITIAL` 검사 후 범위 비교'
          ],
          [
            '**8. `[개선]`<br>`SELECT *` · `LOOP MODIFY` · 출력문 간결화**',
            '`SELECT * ... INTO CORRESPONDING FIELDS`, `MODIFY gt_basic FROM gs_basic.`, `CALL METHOD cl_demo_output=>display EXPORTING ...`',
            '두 테이블 전체 컬럼(`*`)을 DB에서 전송하면 불필요한 네트워크 비용이 생깁니다. `LOOP` 내 `MODIFY`는 변경된 2개 필드만 지정하거나 `FIELD-SYMBOL`을 쓰는 것이 깔끔합니다.',
            '필요한 **8개 컬럼만 명시**해 `SELECT`, `MODIFY pt_basic FROM ls_basic TRANSPORTING seats_remain status.`, 출력은 **`cl_demo_output=>display( gt_basic ).`**'
          ]
        ])
      ),
      basicSec('review', 'Before / After', '핵심 습관 Before vs After 한눈에 비교',
        {
          type: 'compare',
          items: [
            {
              tag: 'Before · 놓치기 쉬운 패턴',
              title: '이벤트 누락 · 헤더 전달 · 전역 변수 직접 조작',
              points: [
                '`SELECT-OPTIONS` 바로 밑에 이벤트 없이 `PERFORM` 호출',
                '`PERFORM input_check USING pa_car pa_con so_fdt.` (헤더 1행)',
                '`WHERE a~fldate BETWEEN so_fdt-low AND so_fdt-high`',
                '`PERFORM get_data.` (파라미터 없이 `gt_basic` 직접 수정)',
                '`SELECT SINGLE carrid INTO pa_car` (입력 변수 덮어쓰기)'
              ]
            },
            {
              tag: 'After · 시험·실무 권장 패턴',
              title: '이벤트 분리 · 바디(`[]`) 전달 · 명시적 인터페이스',
              points: [
                '`INITIALIZATION` → `AT SELECTION-SCREEN` → `START-OF-SELECTION` 순서 고정',
                '`TYPES tt_fdt TYPE RANGE OF s_date.` + `USING so_fdt[]` → `pt_fdt TYPE tt_fdt`',
                '`WHERE a~fldate IN pt_fdt` (빈 조건·단건·다건·제외 모두 자동 지원)',
                '`PERFORM get_data USING pa_car pa_con so_fdt[] CHANGING gt_basic.`',
                '`INTO lv_carrid` 지역 변수 수신 + `CHANGING cv_subrc` 명시 반환'
              ]
            }
          ]
        }
      ),

      /* ===================== TAB 3: 사내 강사님 공식 답안 ===================== */
      basicSec('solution', '공식 답안', '사내 강사님 공식 답안 (ZPROG_CL5_T14_005)',
        text('사내 강사님이 작성·공유한 **Basic Session 공식 답안 원문**입니다. `READ-ME` 헤더 양식과 주석 설명까지 그대로 담았습니다. 본인 계정에서 직접 실행할 때는 `zmc_t14`와 `zbs_flight_t_14`를 본인이 생성한 `Message Class`(`ZBASIC_MSG_?_##`)와 `Global Structure`(`ZBS_FLIGHT_?_##`) 이름으로 맞춰 테스트하세요.'),
        code('사내 강사님 공식 답안 (ZPROG_CL5_T14_005)', `*&---------------------------------------------------------------------*
*& Report ZPROG_CL5_T14_005
*&---------------------------------------------------------------------*
*&
*&---------------------------------------------------------------------*
REPORT zprog_cl5_t14_005 MESSAGE-ID zmc_t14.

*&---------------------------------------------------------------------*
*& Program     : ZPROG_CL5_T14_005
*& Title       : ABAP1_시험직전_실습문제
*&---------------------------------------------------------------------*
*& Description :
*&   - CL5 & 6 ABAP 시험직전 실습문제
*&---------------------------------------------------------------------*
*& Author      : 천승환
*& Created     : 2026.11.25
*&---------------------------------------------------------------------*
*& 위는 READ-ME 라는 양식입니다. 본인이 개발한 굵직한 내용의 프로그램이 존재한다면
*& 해당 양식에 따라 정리해두시면 좋습니다. 이유는 본인이 나중에 봤을 때 + 유지보수 입장에서 타인이 프로그램을 처음 봤을 때를 위함
************************************************************************

**----------------------------------------------------------------------*
** 문제 2-1 , 2-2 Structure 및 Internal Table 만들기
**----------------------------------------------------------------------*
DATA : BEGIN OF gs_flight.
         INCLUDE TYPE zbs_flight_t_14.
DATA :   status TYPE c LENGTH 10,
       END OF gs_flight,                  "Local Structure 생성
       gt_flight LIKE TABLE OF gs_flight. "위 구조로 된 Internal tab 생성

DATA : gv_subrc TYPE sy-subrc.            "아래에서 sy-subrc 의 값을 담을 flag 변수 선언
**----------------------------------------------------------------------*
** 문제 3-1 Selection-Screen 구성
**----------------------------------------------------------------------*
PARAMETERS : pa_car TYPE zbs_flight_t_14-carrid,
             pa_con TYPE zbs_flight_t_14-connid.
"parameter -> 단일 입력값


SELECT-OPTIONS : so_date FOR gs_flight-fldate.
"select-options -> 범위 입력값 설정 가능하고 internal table 구조로 이뤄짐

**----------------------------------------------------------------------*
** 문제 3-2 초기값 할당
**----------------------------------------------------------------------*
INITIALIZATION.   "selection screen 안의 초기 입력값을 설정해주는 역할을 한다.
  "초기값 세팅 - Java Script 상 onInit( ) 과 비슷한 느낌

  pa_car = 'LH'.
  pa_con = '0400'.

  so_date-sign = 'I'.
  so_date-option = 'BT'.
  so_date-low    = '20260531'.
  so_date-high   = '20270619'.
  APPEND so_date TO so_date[].   "아래 설명
  CLEAR so_date.

  "본래 Table에 데이터를 추가하기 위해서는 Structure 구조를 가지고 Append/Modify/Delete 해야함
  "select-options는 "Header" 를 가진 Table 구조를 가지고 있음
  " => 본래 테이블 구조를 가진 Structure를 별도로 선언해줘야하는데 이럴 필요가 없고
  " so_date라는 테이블 명과 동일한 이름으로 Header를 가지고 있음
  " 그래서 APPEND so_date. 하면 축약으로 가능하나, 헷갈리지 말라고 위와 같이 작성하였고
  "[ ]이 표시는 위와같은 Header를 가진 테이블의 경우에 구분을 해주기 위해 사용. 없어도 무방.

**----------------------------------------------------------------------*
** 문제 3-2-2) Subroutine으로 메시지 처리
**----------------------------------------------------------------------*
AT SELECTION-SCREEN. "START-OF-SELECTION 에서 본격적인 코드가 시작되기 전에 유효성 처리를 하는 이벤트
                     "유효성 처리라는 말은 내가 작성한 여러 로직들이 실행되는 최소 조건이 갖춰지지 않았을 때
                     "그 아래로 못가게 막는 역할이라고 생각하면 됩니다.

  "입력값 유효성 체크
  PERFORM input_check USING pa_car
                            pa_con
                            so_date
                      CHANGING gv_subrc.

  "입력값에 따른 데이터 조회 유효성 체크
  IF gv_subrc IS INITIAL.
  PERFORM data_check USING pa_car
                           pa_con
                           so_date[]
                     CHANGING gv_subrc.
  ENDIF.

"해당 코드는 취향차이입니다. 저는 하나에 모으고 싶어서 이렇게 진행했고 꼭 이렇게 해야하는 것은 아닙니다.
"이러다보니 위 data_check 라는 subroutine 호출 전 IF 문으로 감싸줘야했습니다. 이유는 각자 디버깅으로 찾아보시길 바랍니다!
"gv_subrc라는 변수를 선언한 뒤, chainging parameter를 사용하여 메시지 처리를 하고자 함.
  IF gv_subrc = 1.
    MESSAGE e000.
  ELSEIF gv_subrc = 2.
    MESSAGE e001 WITH '작년과 내년 데이터만 조회 가능합니다.'.
  ELSEIF gv_subrc = 3.
    MESSAGE e001 WITH '조회되는 데이터 없습니다.'.
  ENDIF.

START-OF-SELECTION. "본격적인 로직 시작
**----------------------------------------------------------------------*
** 문제 4 Subroutine 이용하여 데이터 출력
**----------------------------------------------------------------------*
  PERFORM get_data USING      pa_car
                              pa_con
                              so_date[]
                   CHANGING   gt_flight.

  IF gt_flight IS NOT INITIAL.
    cl_demo_output=>display( gt_flight ).
  ENDIF.



**********************************************************************
*&---------------------------------------------------------------------*
*& Form INPUT_CHECK
*&---------------------------------------------------------------------*
*& text
*&---------------------------------------------------------------------*
*&      --> PA_CAR
*&      --> PA_CON
*&      --> SO_DATE
*&---------------------------------------------------------------------*
FORM input_check  USING VALUE(pv_car) LIKE pa_car     "LIKE 로 사용할 수도 있고
                        VALUE(pv_con) TYPE s_conn_id  "TYPE 으로 사용하려면 이렇게
                        VALUE(ps_date) LIKE so_date  "얘는 LIKE만 되네요 TYPE 으로 선언하면 에러납니다.

                  CHANGING pv_subrc LIKE gv_subrc.

  DATA : pv_year_low  TYPE i,   "select-options 의 low 값에서 년도 추출할 변수
         pv_year_high TYPE i.   "select-options 의 high 값에서 년도 추출할 변수

  CLEAR : pv_subrc.

  pv_year_low = ps_date-low(4).
  "pv_date는 20261031 이런식으로 나오는데 (4)를 통해 앞에서 4자리 자르겠다라는 의미입니다
  "그래서 2026 과 같이 연도만 추출하여 현재 날짜(sy-datum) 년도와 비교하고자 함입니다.
  pv_year_high = ps_date-high(4).


  IF pv_car IS INITIAL OR pv_con IS INITIAL.
    "제가 노션문제에는 AND 조건을 써야하는 것처럼 적어놨더라구요. 제가 모호하게 작성했기 때문에 AND로 설정하셨어도 상관없습니다
    pv_subrc = 1.
      "MESSAGE e000.
    RETURN.
  ELSEIF pv_year_low < sy-datum(4) - 1 OR pv_year_high > sy-datum(4) + 1.
    pv_subrc = 2.
    "MESSAGE e001 WITH '작년과 내년 데이터만 조회 가능합니다.'.
    RETURN.
  ENDIF.

"return 구문 => 해당 에러가 발생하면 아래쪽 추가 로직을 타지 않고 바로 subroutine을 빠져나가
"             호출부에 있는 IF 문쪽으로 가게 됩니다.
ENDFORM.

*&---------------------------------------------------------------------*
*& Form DATA_CHECK
*&---------------------------------------------------------------------*
*& text
*&---------------------------------------------------------------------*
*&      --> PA_CAR
*&      --> PA_CON
*&      <-- GV_SUBRC
*&---------------------------------------------------------------------*
FORM data_check  USING  VALUE(pv_car)
                        VALUE(pv_con)
                        VALUE(pt_date) LIKE so_date[]
                 CHANGING VALUE(pv_subrc).


  DATA : ls_data LIKE LINE OF gt_flight.

  CLEAR pv_subrc.

  SELECT SINGLE carrid connid fldate
    FROM sflight
    INTO CORRESPONDING FIELDS OF ls_data
    WHERE carrid = pv_car
      AND connid = pv_con
      AND fldate IN pt_date.

"데이터가 있는 지 없는 지 확인할 때는 한건만 확인해도 됨 -> select single 사용

  IF sy-subrc <> 0.  "정상적으로 데이터 조회 시, sy-subrc 에 0 값이 담기기 때문에
                     "해당 조건을 통해 pv_subrc 에 값을 임시로 주고 호출부에서 메시지 처리.
    pv_subrc = 3.
  ENDIF.

ENDFORM.

*&---------------------------------------------------------------------*
*& Form GET_DATA
*&---------------------------------------------------------------------*
*& text
*&---------------------------------------------------------------------*
*&      --> PA_CAR
*&      --> PA_CON
*&      <-- GT_FLIGHT
*&---------------------------------------------------------------------*
FORM get_data  USING VALUE(pv_car)  LIKE pa_car
                     VALUE(pv_con)  LIKE pa_con
                     VALUE(pt_date) LIKE so_date[]
               CHANGING VALUE(ct_flight) LIKE gt_flight.

**----------------------------------------------------------------------*
** 문제 4-1) INNER JOIN 이용하여 데이터 출력
**----------------------------------------------------------------------*
  SELECT a~carrid, a~connid, b~carrname,
         a~fldate, a~price, a~currency,
         a~seatsmax, a~seatsocc
    FROM sflight AS a
    INNER JOIN scarr AS b
    ON a~carrid = b~carrid
    WHERE a~carrid = @pv_car
      AND a~connid = @pv_con
      AND a~fldate IN @pt_date
    INTO CORRESPONDING FIELDS OF TABLE @ct_flight.

**----------------------------------------------------------------------*
** 문제 4-2) SEATS_REMAIN = SEATSMAX - SEATSOCC.
**----------------------------------------------------------------------*
  LOOP AT ct_flight INTO DATA(ls_flight).
    ls_flight-seats_remain = ls_flight-seatsmax - ls_flight-seatsocc.

    IF ls_flight-seats_remain < 10.
      ls_flight-status = '매진임박'.
    ELSEIF ls_flight-seats_remain < 30.
      ls_flight-status = '보통'.
    ELSE.
      ls_flight-status = '여유'.
    ENDIF.

    MODIFY ct_flight FROM ls_flight TRANSPORTING seats_remain status.
  ENDLOOP.


ENDFORM.`)
      ),
      basicSec('solution', '핵심 해설', '강사님 공식 답안에서 꼭 챙겨야 할 실무 포인트 6가지',
        table(['답안 핵심 패턴', '동작 원리와 실무 의도'], [
          ['**1. `READ-ME` 헤더 주석 양식**', 'Program 상단에 `Program` · `Title` · `Description` · `Author` · `Created` 블록을 남겨 본인 복습과 타인 유지보수 시 파악 속도를 높입니다.'],
          ['**2. `APPEND so_date TO so_date[].` + `CLEAR so_date.`**', '`SELECT-OPTIONS`는 Header와 Table Body(`[]`)가 함께 있으므로 `APPEND so_date.` 축약 대신 대상을 명시하고 Header를 비워 혼동을 방지합니다.'],
          ['**3. `gv_subrc` 중앙 처리 + `IF gv_subrc IS INITIAL.` 보호**', '`INPUT_CHECK`에서 `gv_subrc = 1` 또는 `2`가 세팅됐을 때 `IF` 없이 `DATA_CHECK`를 호출하면 `DATA_CHECK` 첫 줄의 `CLEAR pv_subrc.`가 이전 에러 코드를 지워 버리기 때문에 반드시 `IF gv_subrc IS INITIAL.`로 감싸야 합니다.'],
          ['**4. `MESSAGE e001 WITH \'...\'` 범용 메시지 재사용**', '`SE91` `Message Class`에 `&`만 등록한 메시지 `001` 하나를 두고 `WITH`로 문구를 동적 전달해 여러 오류 상황에 재사용할 수 있습니다.'],
          ['**5. `LIKE so_date` (Header) vs `LIKE so_date[]` (Body)**', '`INPUT_CHECK`에서는 `ps_date-low(4)`/`high(4)` 추출을 위해 `so_date`를, `DATA_CHECK` · `GET_DATA`에서는 `WHERE fldate IN pt_date` 조건을 위해 반드시 바디 `so_date[]`를 전달합니다.'],
          ['**6. 문장 단위 구문법(`DATA_CHECK`) · 신문법(`GET_DATA`) 분리**', '한 `SELECT` 안에서는 구/신문법을 절대 섞지 않고, `DATA_CHECK`는 구문법(`INTO ... WHERE`), `GET_DATA`는 신문법(쉼표 · `@` · 맨 끝 `INTO`)으로 문장 단위로 깔끔히 작성했습니다. 출력 전 `IF gt_flight IS NOT INITIAL.` 검사도 실무 필수 습관입니다.']
        ])
      ),

      /* ===================== TAB 4: 시험 직전 체크리스트 ===================== */
      basicSec('checklist', '13항목', '시험 직전 이해도 체크리스트 13항목 & 연결 복습 문서',
        text('강사님이 Basic Session 페이지 하단에 제시한 **13개 이해도 체크리스트**입니다. 각 항목의 핵심 확인 질문에 스스로 답할 수 있는지 점검하고, 헷갈리는 항목은 연결 문서로 바로 이동해 복습하세요.'),
        table(['#', '체크리스트 항목', '시험 직전 자가 점검 질문', '복습 문서'], [
          ['1', 'CTS (`Transport Request`)', 'Workbench Request를 생성하고 모든 객체를 동일 CTS에 묶어 관리했는가?', '[[unit-02|Unit 2 · Workbench]]'],
          ['2', 'Package', '`$TMP`가 아닌 `ZPAC_Basic_?_##` Package를 생성해 객체를 담았는가?', '[[unit-02|Unit 2 · Workbench]]'],
          ['3', 'Transaction Code', '`SE93`에서 Report Transaction으로 프로그램을 실행 연결했는가?', '[[unit-02|Unit 2 · Workbench]]'],
          ['4', 'Message Class', '`SE91`에 메시지 번호를 등록하고 `REPORT ... MESSAGE-ID` + `MESSAGE e000`으로 처리했는가?', '[[unit-03|Unit 3 · 기본 언어 요소]]'],
          ['5', 'Domain (신규 1개)', '`SE11`에서 `ZDO_SEATRE_?_##`(`INT4`, 길이 `10`)의 기술 속성을 정의·활성화했는가?', '[[bc430-02|BC430 Unit 2 · DDIC 타입]]'],
          ['6', 'Data Element (신규 1개)', '`ZD_SEATRE_?_##`에 Domain을 연결하고 Field Label(Description)을 입력했는가?', '[[bc430-02|BC430 Unit 2 · DDIC 타입]]'],
          ['7', 'Global Structure', '`ZBS_FLIGHT_?_##`에 `PRICE`의 `Currency/quantity fields` 참조(`CURRENCY`)를 연결해 활성화했는가?', '[[bc430-02|BC430 Unit 2 · DDIC 타입]]'],
          ['8', 'Local Structure', '`BEGIN OF ~ END OF` 안에서 `INCLUDE TYPE`으로 Global Structure를 포함하고 `STATUS`를 추가했는가?', '[[unit-05|Unit 5 · 복합 데이터 객체]]'],
          ['9', 'Text Element', 'Selection Texts에서 `pa_car`, `pa_con`, `so_fdt` 라벨(`Airline` 등)을 활성화했는가?', '[[unit-07|Unit 7 · Classic Reports]]'],
          ['10', 'JOIN 구문 이해', '`SFLIGHT AS a INNER JOIN SCARR AS b ON a~carrid = b~carrid`와 구/신문법 `INTO` 위치를 구분하는가?', '[[abap-sql-guide|ABAP SQL 가이드]]'],
          ['11', 'LOOP문 이해', '`LOOP AT`으로 `SEATS_REMAIN` 계산·`STATUS` 분기 후 `MODIFY ... TRANSPORTING`으로 반영할 수 있는가?', '[[unit-05|Unit 5 · 복합 데이터 객체]]'],
          ['12', 'Subroutine (`USING`/`CHANGING`)', '`so_fdt[]` 바디 전달, Formal Parameter 전용 사용, 호출부 출력 원칙을 지켰는가?', '[[unit-04|Unit 4 · 모듈화 기법]]'],
          ['13', '`WHERE`절 `PARAMETERS` vs `SELECT-OPTIONS`', '단일 값(`PARAMETERS`)은 `=`, 범위 테이블(`SELECT-OPTIONS`)은 `IN`으로 비교하는 이유를 설명할 수 있는가?', '[[abap-thinking-flow|Report Program 사고 흐름]]']
        ])
      ),
      basicSec('checklist', '추가 실습', '심화 확장 — GET_DATA를 Function Module로 전환하기',
        text('기본 과제를 완료한 뒤 강사님이 추천한 **추가 실습(Function Module 전환 · 코드 리팩터링)** 체크포인트입니다.'),
        {
          type: 'practice',
          title: 'Subroutine → Function Module 전환 4단계',
          steps: [
            { step: '1', action: 'SE11에서 Global Structure · Table Type 준비', detail: 'Function Module 인터페이스는 Local Type(`ts_structure`, `tt_fdt`)을 직접 참조할 수 없으므로, `STATUS`까지 포함된 Global Structure(또는 `Table Type`)와 표준 Range Table Type(예: `RANGE_T_DATS` 또는 커스텀 `ZTT_FDATE_?_##`)을 DDIC에 준비합니다.' },
            { step: '2', action: 'SE80 / SE37에서 Function Group · Function Module 생성', detail: 'Import 파라미터(`IV_CARRID`, `IV_CONNID`, `IT_FLDATE`), Export 파라미터(`ET_FLIGHT`), Exceptions(`NO_DATA_FOUND` 등)를 정의합니다.' },
            { step: '3', action: 'GET_DATA 로직 이관 및 CALL FUNCTION 교체', detail: '기존 `PERFORM get_data`를 주석 처리하고 `CALL FUNCTION`으로 교체한 뒤 `sy-subrc` 예외 분기를 확인합니다.' },
            { step: '4', action: '리팩터링 점검 (단순화 · 가독성)', detail: '중복 `WHERE` 조건, 불필요한 `CLEAR`, `IS INITIAL` 일관성, 변수 네이밍 Prefix를 한 번 더 점검합니다.' }
          ]
        }
      )
    ]
  };
  const sqlSection = (tab, mode, title, ...blocks) => ({ tab, mode, title, blocks });
  docs['abap-sql-guide'] = {
    id: 'abap-sql-guide',
    track: 'abap',
    studentOnly: true,
    stepNum: '',
    categoryId: '학습 가이드',
    hideSectionNumbers: true,
    hideToc: true,
    title: 'ABAP SQL 가이드',
    hideIntro: true,
    subtitle: 'Open SQL 구문법(Classic) · 신문법(7.40+) 레퍼런스와 브라우저 실습 30제',
    aliases: ['SQL 가이드', 'ABAP SQL 레퍼런스', 'ABAP SQL 연습문제', 'SQL 표현식', 'DB LUW', 'SAP LUW', 'Lock Object', 'ST05'],
    tcodes: ['SE11', 'SE16', 'SE38', 'ST05'],
    specs: {},
    summary: 'ABAP Program 안에서 데이터베이스를 읽고 변경할 때 사용하는 Open SQL 문법을 **구문법(Classic)** · **신문법(7.40+ · Strict Mode)** 탭으로 나누어 정리했고, **연습문제** 탭에서 테이블과 기대 결과를 보며 직접 SQL을 작성·채점할 수 있습니다.',
    defaultSyntaxMode: 'classic',
    syntaxModes: [
      {
        id: 'classic',
        label: '구문법',
        badge: 'Classic · 수업 기준',
        bannerTitle: '구문법 (Classic Open SQL)',
        desc: '현재 수업 기준 문법입니다. 컬럼 공백 구분, @ 미사용, INTO 절을 FROM 뒤·WHERE 앞에 배치하며 사전 TYPES/DATA 선언을 사용합니다.'
      },
      {
        id: 'new',
        label: '신문법',
        badge: '7.40+ · 참고',
        bannerTitle: '신문법 (ABAP 7.40+ / 7.5+ · Strict Mode)',
        desc: 'ABAP 7.40+ / 7.5+ 환경에서 사용하는 신문법 참고용입니다. 쉼표(,)로 컬럼을 구분하고 ABAP 변수 앞에 @를 붙이며, INTO 절을 문장 끝에 두고 @DATA(...) 인라인 선언·SQL 표현식을 활용합니다.'
      },
      {
        id: 'practice',
        label: '연습문제',
        badge: '30제 · 실습',
        bannerTitle: 'ABAP SQL 연습문제 30제',
        desc: 'SE16N 형식 테이블과 기대 결과를 보며 ABAP Open SQL을 직접 작성하고 브라우저에서 즉시 채점합니다. 01~24번은 구문법·신문법 모두 채점하며, 25~30번은 신문법(Strict Mode) 전용 문제입니다.',
        widgetId: 'abap-sql-practice'
      }
    ],
    sectionTabs: [
      {
        id: 'select',
        label: 'SELECT · INTO',
        desc: 'ABAP 안의 SQL 범위(Open SQL vs Native SQL), 단건·다건 조회, INTO TABLE · CORRESPONDING · APPENDING 패턴을 정리합니다.',
        descByMode: {
          classic: '구문법(Classic) 기준의 SELECT 절 순서, 공백 구분 단건·다건 조회, 사전 DATA 선언 기반 INTO TABLE · CORRESPONDING · APPENDING 패턴을 표시합니다.',
          new: '신문법(7.40+ Strict Mode) 기준의 SELECT 절 순서, 쉼표·@·INTO 문장 끝 배치, @DATA(...) 인라인 선언 기반 단건·다건 조회 패턴을 표시합니다.'
        }
      },
      {
        id: 'filter',
        label: '조건 · 집계',
        desc: 'WHERE 연산자, SELECT-OPTIONS, LIKE · NULL, DISTINCT · 집계 함수 · GROUP BY · HAVING과 0건 시 시스템 필드를 정리합니다.',
        descByMode: {
          classic: '구문법 기준의 WHERE(@ 미사용)·SELECT-OPTIONS·LIKE·NULL과 공백 구분 GROUP BY · HAVING 집계 패턴을 표시합니다.',
          new: '신문법 기준의 WHERE(@ 호스트 변수)·SELECT-OPTIONS(IN @so_)·LIKE·NULL과 쉼표 구분 GROUP BY · HAVING 집계 패턴을 표시합니다.'
        }
      },
      {
        id: 'join',
        label: 'JOIN · 서브쿼리 · FAE',
        desc: 'INNER / LEFT OUTER JOIN의 ON vs WHERE 차이, EXISTS · IN 서브쿼리, FOR ALL ENTRIES 안전 규칙을 정리합니다.',
        descByMode: {
          classic: '구문법 기준의 INNER / LEFT OUTER JOIN(ON 제약 포함), EXISTS 서브쿼리, @ 없는 FOR ALL ENTRIES 안전 패턴을 표시합니다.',
          new: '신문법 기준의 INNER / LEFT / RIGHT / CROSS JOIN, EXISTS 서브쿼리, @lt_keys 기반 FOR ALL ENTRIES 안전 패턴을 표시합니다.'
        }
      },
      {
        id: 'dml',
        label: '변경(CUD) · 트랜잭션',
        desc: 'INSERT · UPDATE · MODIFY · DELETE 문법과 DB LUW · SAP LUW · Lock Object 안전 원칙을 정리합니다.',
        descByMode: {
          classic: '구문법 기준의 INSERT · UPDATE · MODIFY · DELETE(@ 미사용 · TABLES 헤더 구문 주의)와 DB LUW · SAP LUW · Lock Object 원칙을 표시합니다.',
          new: '신문법 기준의 @ 호스트 변수 기반 INSERT · UPDATE · MODIFY · DELETE와 DB LUW · SAP LUW · Lock Object 원칙을 표시합니다.'
        }
      },
      {
        id: 'advanced',
        label: '표현식 · 성능 · Strict Mode',
        labelByMode: {
          classic: '구문법 규칙 · 후처리 · 성능',
          new: 'Strict Mode · 표현식 · 성능'
        },
        desc: '문법 규칙, 데이터 가공 패턴, Table Buffer와 ST05 성능 체크리스트를 정리합니다.',
        descByMode: {
          classic: '구문법(Classic Open SQL) 필수 규칙, SQL 표현식 미지원 시 ABAP LOOP 후처리 패턴, Table Buffer · ST05 성능 체크리스트를 표시합니다.',
          new: '신문법(Strict Mode) 필수 규칙, CASE·COALESCE·산술식·UNION·WITH(CTE) SQL 표현식, Table Buffer · ST05 성능 체크리스트를 표시합니다.'
        }
      }
    ],
    sections: [
      /* ===================== SELECT · INTO (신문법) ===================== */
      sqlSection('select', 'new', 'ABAP 안에서의 SQL 범위와 신문법 SELECT 절 순서',
        text(
          'ABAP Program에서 데이터베이스에 접근할 때는 기본적으로 **Open SQL**(ABAP SQL)을 사용합니다. Open SQL은 SAP Application Server의 데이터베이스 인터페이스가 실제 DB(HANA 등) 문법으로 변환해 주므로 DB 종류가 달라져도 ABAP 코드를 그대로 유지할 수 있습니다.',
          '반면 `EXEC SQL` 같은 Native SQL이나 AMDP는 특정 DB 전용 기능이 꼭 필요할 때만 제한적으로 사용하며, 클라이언트(`MANDT`) 자동 처리나 Table Buffer 혜택을 받지 못합니다.'
        ),
        table(['구분', 'Open SQL (ABAP SQL · 기본)', 'Native SQL / AMDP (특수 목적)'], [
          ['DB 독립성', 'SAP 지원 모든 DB에서 동일 코드 실행', '특정 DB(예: SAP HANA SQLScript)에 종속'],
          ['클라이언트(`MANDT`)', '현재 로그온 클라이언트(`sy-mandt`) 자동 필터링', '직접 `MANDT` 조건을 명시해야 함'],
          ['`Table Buffer`', 'SE11 버퍼 설정 테이블이면 자동 활용', '버퍼 우회(항상 DB 직접 접근)'],
          ['문법 · 타입 검사', 'ABAP 컴파일러가 DDIC 테이블·필드명을 정적 검증', '런타임에 DB 오류로 발견되기 쉬움'],
          ['권장 사용처', '일반 Report·화면 조회·업무 CRUD 대부분', '대용량 HANA 전용 계산·DB 고유 프로시저']
        ]),
        table(['신문법 `SELECT` 절 작성 순서 (7.40+ · Strict Mode)', '역할'], [
          ['`SELECT [SINGLE | DISTINCT] 열1, 열2`', '가져올 컬럼·집계 함수·SQL 표현식 지정 (**쉼표 `,` 필수**)'],
          ['`FROM 테이블 [JOIN ... ON ...]`', '조회 대상 ABAP Dictionary 테이블·View와 조인 조건'],
          ['`[FOR ALL ENTRIES IN @itab]`', '이미 보유한 Internal Table 행을 조건으로 집합 조회 (`@` 필수)'],
          ['`[WHERE 조건]`', '원본 행 필터링 (모든 ABAP 호스트 변수 앞 `@` 필수)'],
          ['`[GROUP BY 열1, 열2]` / `[HAVING 조건]`', '그룹 묶기(쉼표 구분)와 집계 결과 필터링'],
          ['`[ORDER BY 열1, 열2]`', 'DB 단계 정렬 (쉼표 구분, `PRIMARY KEY` 포함)'],
          ['`INTO [CORRESPONDING FIELDS OF] [TABLE] @대상`', '**문장 끝**에 배치 · `@DATA(...)` 인라인 선언 지원'],
          ['`[UP TO n ROWS] [OFFSET m]`', '최대 조회 건수 제한 및 건너뛰기(`OFFSET`은 7.51+ · `ORDER BY` 필요)']
        ])
      ),
      sqlSection('select', 'new', '단건 조회 — SELECT SINGLE vs UP TO 1 ROWS',
        text(
          '정확히 한 건만 읽을 때는 **Primary Key 전체**를 조건으로 주는 `SELECT SINGLE`이 가장 명확합니다. 키 전체를 주지 않거나 특정 정렬 기준(예: 가장 빠른 운항일, 최저 운임)의 첫 1건이 필요하면 `SELECT ... ORDER BY ... INTO TABLE @DATA(...) UP TO 1 ROWS`를 사용합니다(`SELECT SINGLE`에는 `ORDER BY`를 붙일 수 없습니다).',
          '조회 결과가 0건(`sy-subrc = 4`)이면 기존 변수나 Work Area에 이전 값이 그대로 남을 수 있으므로, 조회 전 `CLEAR` 하거나 조회 직후 반드시 `IF sy-subrc = 0.`을 검사하세요.'
        ),
        table(['신문법 패턴', '특징', '권장 상황'], [
          ['`SELECT SINGLE col1, col2 FROM dbtab WHERE ... INTO @gs_row.`', '최대 1행 반환, `ORDER BY` 불가, `INTO`를 문장 끝에 배치', 'Primary Key 전체 조건으로 유일한 1건 조회'],
          ['`SELECT ... FROM dbtab ORDER BY ... INTO TABLE @DATA(gt_top) UP TO 1 ROWS.`', '정렬 후 상위 1건만 추출, 인라인 Internal Table 선언', '가장 최근/최소/최대 1건처럼 정렬 기준이 필요한 조회'],
          ['`SELECT SINGLE @abap_true FROM dbtab WHERE ... INTO @DATA(lv_exists).`', '컬럼을 읽지 않고 존재 여부만 경량 확인 (7.40+ 지원)', '데이터 유무만 빠르게 판별할 때']
        ]),
        code('[신문법] 단건 조회: SELECT SINGLE과 UP TO 1 ROWS 비교', `REPORT zabap_f##_##.

PARAMETERS p_carr TYPE scarr-carrid DEFAULT 'LH'.

DATA gs_scarr TYPE scarr.

" 1) Primary Key 전체(carrid)로 단건 조회: SELECT SINGLE (신문법)
CLEAR gs_scarr.
SELECT SINGLE carrid, carrname, currcode
  FROM scarr
  WHERE carrid = @p_carr
  INTO CORRESPONDING FIELDS OF @gs_scarr.

IF sy-subrc = 0.
  WRITE: / '항공사:', gs_scarr-carrid, gs_scarr-carrname, gs_scarr-currcode.
ELSE.
  WRITE: / '해당 항공사를 찾지 못했습니다.'.
ENDIF.

" 2) 정렬 기준 첫 1건 조회: ORDER BY + UP TO 1 ROWS (신문법)
SELECT carrid, connid, fldate, price, currency
  FROM sflight
  WHERE carrid = @p_carr
  ORDER BY price ASCENDING, fldate ASCENDING
  INTO TABLE @DATA(gt_cheapest)
  UP TO 1 ROWS.

IF sy-subrc = 0.
  READ TABLE gt_cheapest INDEX 1 INTO DATA(gs_cheapest).
  WRITE: / '최저 운임:', gs_cheapest-carrid, gs_cheapest-connid,
           gs_cheapest-fldate, gs_cheapest-price, gs_cheapest-currency.
ENDIF.`)
      ),
      sqlSection('select', 'new', '다건 조회 — INTO TABLE · APPENDING · CORRESPONDING',
        text(
          '여러 행을 읽을 때는 `SELECT ... ENDSELECT` 루프보다 **한 번에 Internal Table로 받는 `INTO TABLE`**이 성능과 가독성 모두 유리합니다. 신문법에서는 필요한 컬럼만 쉼표로 나열해 `@DATA(gt_...)` 인라인 선언으로 받으면 별도 `TYPES` 선언 없이 바로 구조가 맞춰집니다.',
          '이미 선언해 둔 커스텀 Structure/Internal Table에 담을 때 컬럼 순서가 다르면 `INTO CORRESPONDING FIELDS OF TABLE @gt_out`으로 이름(`AS` 별칭 포함) 기준 매핑을 사용합니다. 기존 행을 유지하면서 결과를 덧붙여야 할 때만 `APPENDING TABLE`을 씁니다.'
        ),
        table(['신문법 INTO 절 형태', '기존 데이터 처리', '컬럼 매핑 기준'], [
          ['`INTO TABLE @DATA(gt_out)`', '새 Internal Table 인라인 생성·채움', 'SELECT 열 이름·별칭 그대로 컴포넌트 자동 생성'],
          ['`INTO TABLE @gt_out`', '기존 행을 모두 비우고 새로 채움', '열 순서와 타입이 Structure와 일치해야 함'],
          ['`INTO CORRESPONDING FIELDS OF TABLE @gt_out`', '기존 행을 비우고 새로 채움', '컬럼명(`AS` 별칭)과 컴포넌트 이름이 같은 필드만 매핑'],
          ['`APPENDING [CORRESPONDING FIELDS OF] TABLE @gt_out`', '기존 행을 유지하고 뒤에 추가', '중복 자동 제거 안 함(UNIQUE 키 테이블은 충돌 주의)']
        ]),
        code('[신문법] 다건 조회: INTO TABLE과 CORRESPONDING FIELDS OF TABLE', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_route,
         cityfrom TYPE spfli-cityfrom,
         cityto   TYPE spfli-cityto,
         carrid   TYPE spfli-carrid,
         connid   TYPE spfli-connid,
       END OF ts_route.

DATA gt_routes TYPE STANDARD TABLE OF ts_route WITH EMPTY KEY.

" 1) 컬럼 순서가 ts_route와 달라도 이름 기준으로 매핑 (신문법)
SELECT carrid, connid, cityfrom, cityto
  FROM spfli
  WHERE countryfr = 'DE'
  ORDER BY carrid, connid
  INTO CORRESPONDING FIELDS OF TABLE @gt_routes.

WRITE: / '독일 출발 노선 수:', sy-dbcnt.

" 2) 기존 행을 유지하며 미국 출발 노선 추가
SELECT carrid, connid, cityfrom, cityto
  FROM spfli
  WHERE countryfr = 'US'
  APPENDING CORRESPONDING FIELDS OF TABLE @gt_routes.

WRITE: / '합산 노선 수:', lines( gt_routes ).

" 3) 인라인 선언으로 필요한 컬럼만 간결하게 조회
SELECT carrid, connid, fltime
  FROM spfli
  WHERE carrid = 'LH'
  ORDER BY fltime DESCENDING
  INTO TABLE @DATA(gt_lh_routes).

LOOP AT gt_lh_routes INTO DATA(gs_lh).
  WRITE: / gs_lh-carrid, gs_lh-connid, gs_lh-fltime, '분'.
ENDLOOP.`)
      ),

      /* ===================== SELECT · INTO (구문법) ===================== */
      sqlSection('select', 'classic', 'ABAP 안에서의 SQL 범위와 구문법 SELECT 절 순서',
        text(
          'ABAP Program에서 데이터베이스에 접근할 때는 구문법 환경에서도 기본적으로 **Open SQL**을 사용합니다. Open SQL은 SAP Application Server의 DB 인터페이스가 실제 DB 문법으로 변환해 주므로 DB 독립성, 클라이언트(`MANDT`) 자동 처리, `Table Buffer`, 정적 타입 검사를 그대로 활용할 수 있습니다.',
          '구문법(Classic Open SQL)은 ABAP 7.40 SP05 이전이나 기존 레거시 프로그램·BC400 교재에서 널리 쓰이는 형식입니다. 컬럼·정렬 목록을 **공백으로 구분**하고, ABAP 변수에 `@`를 붙이지 않으며, `INTO` 절을 `FROM` 바로 뒤(`WHERE` 앞)에 두는 것이 일반적입니다.'
        ),
        table(['구분', 'Open SQL (Classic · 기본)', 'Native SQL (특수 목적)'], [
          ['DB 독립성', 'SAP 지원 모든 DB에서 동일 코드 실행', '특정 DB 문법에 종속'],
          ['클라이언트(`MANDT`)', '현재 로그온 클라이언트(`sy-mandt`) 자동 필터링', '직접 `MANDT` 조건을 명시해야 함'],
          ['`Table Buffer`', 'SE11 버퍼 설정 테이블이면 자동 활용', '버퍼 우회(항상 DB 직접 접근)'],
          ['문법 · 타입 검사', 'ABAP 컴파일러가 DDIC 테이블·필드명을 정적 검증', '런타임에 DB 오류로 발견되기 쉬움']
        ]),
        table(['구문법 `SELECT` 절 작성 순서 (Classic Open SQL)', '역할 및 주의사항'], [
          ['`SELECT [SINGLE | DISTINCT] 열1 열2`', '가져올 컬럼·집계 함수 지정 (**공백 구분 · 쉼표 사용 안 함**)'],
          ['`FROM 테이블 [JOIN ... ON ...]`', '조회 대상 ABAP Dictionary 테이블·View와 조인 조건'],
          ['`INTO [CORRESPONDING FIELDS OF] [TABLE] 대상`', '`FROM` 뒤·`WHERE` 앞 배치(사전 `DATA` 선언 필수 · `@` 미사용)'],
          ['`[UP TO n ROWS]`', '최대 조회 건수 제한 (`OFFSET`은 구문법 미지원)'],
          ['`[FOR ALL ENTRIES IN itab]`', '이미 보유한 Internal Table 행을 조건으로 집합 조회 (`@` 미사용)'],
          ['`[WHERE 조건]`', '원본 행 필터링 (ABAP 변수 그대로 기재, `@` 미사용)'],
          ['`[GROUP BY 열1 열2]` / `[HAVING 조건]`', '그룹 묶기(**공백 구분**)와 집계 결과 필터링'],
          ['`[ORDER BY 열1 열2]`', 'DB 단계 정렬 (**공백 구분** · `PRIMARY KEY` 포함)']
        ])
      ),
      sqlSection('select', 'classic', '단건 조회 — SELECT SINGLE vs UP TO 1 ROWS',
        text(
          '구문법에서도 Primary Key 전체로 유일한 1건을 읽을 때는 `SELECT SINGLE`, 정렬 기준의 첫 1건이 필요할 때는 `UP TO 1 ROWS` + `ORDER BY`를 사용합니다. 단, 구문법에서는 `@DATA(...)` 인라인 선언이나 `@abap_true` 리터럴 조회를 쓸 수 없으므로 **받는 Structure·Internal Table·존재 확인용 변수를 반드시 `TYPES`와 `DATA`로 먼저 선언**해야 합니다.',
          '조회 결과가 0건(`sy-subrc = 4`)이면 기존 Work Area에 이전 값이 남을 수 있으므로 조회 전 `CLEAR` 하고 직후 `IF sy-subrc = 0.`을 확인하세요.'
        ),
        table(['구문법 패턴', '특징', '권장 상황'], [
          ['`SELECT SINGLE col1 col2 FROM dbtab INTO gs_row WHERE ...`', '공백 구분, `@` 없음, `INTO`를 `WHERE` 앞에 배치', 'Primary Key 전체 조건으로 유일한 1건 조회'],
          ['`SELECT ... FROM dbtab INTO TABLE gt_top UP TO 1 ROWS WHERE ... ORDER BY ...`', '사전 선언된 `gt_top`에 정렬 후 첫 1건 수신', '가장 최근/최소/최대 1건처럼 정렬 기준이 필요한 조회'],
          ['`SELECT SINGLE carrid FROM scarr INTO lv_carrid WHERE ...`', '가벼운 키 컬럼 1개만 읽어 존재 여부 판별 (`@abap_true` 미지원)', '데이터 유무만 빠르게 확인할 때']
        ]),
        code('[구문법] 단건 조회: SELECT SINGLE과 UP TO 1 ROWS 비교', `REPORT zabap_f##_##.

PARAMETERS p_carr TYPE scarr-carrid DEFAULT 'LH'.

TYPES: BEGIN OF ts_cheapest,
         carrid   TYPE sflight-carrid,
         connid   TYPE sflight-connid,
         fldate   TYPE sflight-fldate,
         price    TYPE sflight-price,
         currency TYPE sflight-currency,
       END OF ts_cheapest.

DATA: gs_scarr    TYPE scarr,
      gt_cheapest TYPE STANDARD TABLE OF ts_cheapest,
      gs_cheapest TYPE ts_cheapest.

" 1) Primary Key 전체(carrid)로 단건 조회: SELECT SINGLE (구문법)
CLEAR gs_scarr.
SELECT SINGLE carrid carrname currcode
  FROM scarr
  INTO CORRESPONDING FIELDS OF gs_scarr
  WHERE carrid = p_carr.

IF sy-subrc = 0.
  WRITE: / '항공사:', gs_scarr-carrid, gs_scarr-carrname, gs_scarr-currcode.
ELSE.
  WRITE: / '해당 항공사를 찾지 못했습니다.'.
ENDIF.

" 2) 정렬 기준 첫 1건 조회: UP TO 1 ROWS + ORDER BY (구문법)
SELECT carrid connid fldate price currency
  FROM sflight
  INTO TABLE gt_cheapest
  UP TO 1 ROWS
  WHERE carrid = p_carr
  ORDER BY price ASCENDING fldate ASCENDING.

IF sy-subrc = 0.
  READ TABLE gt_cheapest INTO gs_cheapest INDEX 1.
  WRITE: / '최저 운임:', gs_cheapest-carrid, gs_cheapest-connid,
           gs_cheapest-fldate, gs_cheapest-price, gs_cheapest-currency.
ENDIF.`)
      ),
      sqlSection('select', 'classic', '다건 조회 — INTO TABLE · APPENDING · CORRESPONDING',
        text(
          '구문법에서도 `SELECT ... INTO gs_row ... ENDSELECT.` 루프보다는 **Internal Table로 한 번에 받는 `INTO TABLE gt_out`**을 사용해야 DB 왕복과 성능 저하를 피할 수 있습니다. 구문법에서는 `@DATA(...)`와 `lines( ... )` 대신 사전 `TYPES`·`DATA` 선언과 `DESCRIBE TABLE gt_out LINES lv_cnt.` 패턴을 자주 봅니다.',
          '기존 Internal Table의 행을 유지하면서 조회 결과를 이어 붙일 때는 `APPENDING [CORRESPONDING FIELDS OF] TABLE gt_out`을 사용합니다.'
        ),
        table(['구문법 INTO 절 형태', '기존 데이터 처리', '컬럼 매핑 · 참고'], [
          ['`INTO TABLE gt_out`', '기존 행을 모두 비우고 새로 채움', '사전 선언된 `gt_out`의 열 순서·타입이 SELECT 목록과 일치해야 함'],
          ['`INTO CORRESPONDING FIELDS OF TABLE gt_out`', '기존 행을 비우고 새로 채움', '컬럼명(`AS` 별칭)과 Structure 컴포넌트 이름이 같은 필드만 매핑'],
          ['`APPENDING [CORRESPONDING FIELDS OF] TABLE gt_out`', '기존 행을 유지하고 뒤에 추가', '중복 자동 제거 안 함(UNIQUE 키 테이블 충돌 주의)'],
          ['`SELECT ... INTO gs_row ... ENDSELECT.` (레거시)', '1행씩 반복 수신', '기존 코드 해석용으로만 알고, 신규 작성은 `INTO TABLE` 권장']
        ]),
        code('[구문법] 다건 조회: INTO TABLE과 CORRESPONDING FIELDS OF TABLE', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_route,
         cityfrom TYPE spfli-cityfrom,
         cityto   TYPE spfli-cityto,
         carrid   TYPE spfli-carrid,
         connid   TYPE spfli-connid,
       END OF ts_route,
       BEGIN OF ts_lh,
         carrid TYPE spfli-carrid,
         connid TYPE spfli-connid,
         fltime TYPE spfli-fltime,
       END OF ts_lh.

DATA: gt_routes    TYPE STANDARD TABLE OF ts_route,
      gt_lh_routes TYPE STANDARD TABLE OF ts_lh,
      gs_lh        TYPE ts_lh,
      lv_cnt       TYPE i.

" 1) 컬럼 순서가 ts_route와 달라도 이름 기준으로 매핑 (구문법)
SELECT carrid connid cityfrom cityto
  FROM spfli
  INTO CORRESPONDING FIELDS OF TABLE gt_routes
  WHERE countryfr = 'DE'
  ORDER BY carrid connid.

WRITE: / '독일 출발 노선 수:', sy-dbcnt.

" 2) 기존 행을 유지하며 미국 출발 노선 추가
SELECT carrid connid cityfrom cityto
  FROM spfli
  APPENDING CORRESPONDING FIELDS OF TABLE gt_routes
  WHERE countryfr = 'US'.

DESCRIBE TABLE gt_routes LINES lv_cnt.
WRITE: / '합산 노선 수:', lv_cnt.

" 3) 사전 선언한 Structure·Internal Table로 조회
SELECT carrid connid fltime
  FROM spfli
  INTO TABLE gt_lh_routes
  WHERE carrid = 'LH'
  ORDER BY fltime DESCENDING.

LOOP AT gt_lh_routes INTO gs_lh.
  WRITE: / gs_lh-carrid, gs_lh-connid, gs_lh-fltime, '분'.
ENDLOOP.`)
      ),

      /* ===================== 조건 · 집계 (신문법) ===================== */
      sqlSection('filter', 'new', 'WHERE 조건 · SELECT-OPTIONS · LIKE · NULL',
        text(
          '`WHERE` 절은 DB 서버에서 먼저 데이터를 걸러 네트워크 전송량과 메모리를 줄여 줍니다. 신문법에서는 모든 ABAP 프로그램 변수·`PARAMETERS`·`SELECT-OPTIONS` 앞에 `@`를 붙여 호스트 변수로 전달하며, `AND`가 `OR`보다 우선하므로 조건이 섞일 때는 반드시 괄호 `( ... )`로 묶어야 합니다.',
          '`SELECT-OPTIONS`를 `WHERE col IN @so_...`로 연결할 때 사용자가 아무 값도 입력하지 않아 **Range 테이블이 비어 있으면 조건이 생략되어 전체 행이 조회**됩니다(0건이 아님).'
        ),
        table(['신문법 연산자 / 표현', '의미 및 주의사항'], [
          ['`=`, `<>`, `<`, `>`, `<=`, `>=`', '비교 연산자 (`EQ`, `NE`, `LT`, `GT`, `LE`, `GE`도 동일)'],
          ['`BETWEEN @v1 AND @v2`', '`v1`과 `v2` 양 끝 값을 모두 포함하는 범위'],
          ['`IN ( \'LH\', \'AA\' )` / `IN @so_carr`', '고정 목록 또는 `SELECT-OPTIONS`/Range 테이블 조건 (`@` 필수)'],
          ['`LIKE \'L%\'` / `LIKE \'_A%\'`', '`%`: 0글자 이상, `_`: 정확히 1글자 (ABAP 문자열 연산자 `CP`의 `*`/`+`와 다름!)'],
          ['`IS NULL` / `IS NOT NULL`', 'DB NULL 검사 (`= NULL` 불가 · ABAP 초기값 공백/0과 개념이 다름)'],
          ['`AND` · `OR` · `NOT`', '우선순위 `NOT` → `AND` → `OR`. 혼합 시 괄호 `( ... )` 필수']
        ]),
        code('[신문법] SCUSTOM 조건 조회: SELECT-OPTIONS·LIKE·BETWEEN', `REPORT zabap_f##_##.

DATA gv_custid TYPE scustom-id.
SELECT-OPTIONS so_id FOR gv_custid.
PARAMETERS p_cntry TYPE scustom-country DEFAULT 'DE'.

SELECT id, name, city, country, discount
  FROM scustom
  WHERE id IN @so_id
    AND country = @p_cntry
    AND ( name LIKE 'A%' OR name LIKE 'S%' )
    AND discount BETWEEN '000' AND '020'
  ORDER BY id
  INTO TABLE @DATA(gt_customers)
  UP TO 20 ROWS.

IF sy-subrc = 0.
  LOOP AT gt_customers INTO DATA(gs_cust).
    WRITE: / gs_cust-id, gs_cust-name, gs_cust-city, gs_cust-discount.
  ENDLOOP.
ELSE.
  WRITE: / '조건에 맞는 고객이 없습니다.'.
ENDIF.`)
      ),
      sqlSection('filter', 'new', '집계 함수 · DISTINCT · GROUP BY · HAVING · 0건 주의',
        text(
          '집계 함수(`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`)와 `GROUP BY`를 사용하면 ABAP `LOOP`에서 직접 합산하지 않고 DB에서 요약 결과만 받아올 수 있습니다. 집계 전 원본 행을 거를 때는 `WHERE`, 집계된 그룹을 거를 때는 `HAVING`을 사용합니다.',
          '일반 컬럼과 집계 함수를 함께 조회할 때는 **집계하지 않는 모든 일반 컬럼을 `GROUP BY`에 쉼표로 빠짐없이 명시**해야 하며, 금액을 `SUM`/`AVG` 할 때는 통화(`currency`/`loccurkey`)를 함께 `GROUP BY` 해 서로 다른 통화가 섞이지 않게 해야 합니다.'
        ),
        table(['집계 / 절 (신문법)', '역할', '자주 하는 실수'], [
          ['`DISTINCT`', 'SELECT에 나열한 컬럼 조합 전체의 중복 제거', '특정 1개 컬럼만 중복 제거하는 기능이 아님'],
          ['`COUNT( * ) AS cnt`', '조건에 맞는 전체 행 수 (인라인 선언 시 `AS` 별칭 필수)', '`GROUP BY` 없는 집계에서 0건이어도 `sy-subrc = 0, sy-dbcnt = 1`'],
          ['`COUNT( DISTINCT col )`', 'NULL 제외한 서로 다른 값의 개수', '괄호 안쪽 공백(`COUNT( DISTINCT ... )`) 지키기'],
          ['`SUM( col )` / `AVG( col )`', '합계 / 평균 (신문법은 내부 SQL 표현식도 가능)', '통화가 다른 금액을 통화 그룹 없이 합산하면 의미 없는 값'],
          ['`WHERE` vs `HAVING`', '집계 전 원본 행 필터 vs 집계 후 그룹 필터', '집계 함수 조건(`COUNT( * ) >= 5`)은 `WHERE`가 아닌 `HAVING`에 작성']
        ]),
        {
          type: 'callout',
          style: 'warning',
          title: '집계 SELECT에서 0건 판별 주의',
          body: '`GROUP BY` 없이 `SELECT COUNT( * ) AS cnt, MAX( seatsocc ) AS max_occ ...`처럼 집계만 조회하면, 조건에 맞는 원본 행이 0건이어도 집계 결과 1행(`cnt = 0`)이 반환되어 `sy-subrc = 0`, `sy-dbcnt = 1`이 됩니다. 따라서 `sy-dbcnt` 대신 `COUNT` 결과 변수(`gs_stat-cnt > 0`)로 데이터 존재 여부를 판별하세요.'
        },
        code('[신문법] SBOOK 예약 집계: GROUP BY와 HAVING', `REPORT zabap_f##_##.

PARAMETERS p_year TYPE c LENGTH 4 DEFAULT '2026'.
DATA(lv_from) = CONV d( p_year && '0101' ).
DATA(lv_to)   = CONV d( p_year && '1231' ).

SELECT carrid,
       loccurkey,
       COUNT( * )          AS book_cnt,
       SUM( loccuram )     AS total_amt,
       MIN( order_date )   AS first_order,
       MAX( order_date )   AS last_order
  FROM sbook
  WHERE order_date BETWEEN @lv_from AND @lv_to
    AND cancelled = @space
  GROUP BY carrid, loccurkey
  HAVING COUNT( * ) >= 5
  ORDER BY carrid, loccurkey
  INTO TABLE @DATA(gt_stats).

IF sy-subrc = 0.
  LOOP AT gt_stats INTO DATA(gs_stat).
    WRITE: / gs_stat-carrid, gs_stat-book_cnt,
             gs_stat-total_amt CURRENCY gs_stat-loccurkey, gs_stat-loccurkey,
             gs_stat-first_order, '~', gs_stat-last_order.
  ENDLOOP.
ELSE.
  WRITE: / '집계 조건을 만족하는 예약이 없습니다.'.
ENDIF.`)
      ),

      /* ===================== 조건 · 집계 (구문법) ===================== */
      sqlSection('filter', 'classic', 'WHERE 조건 · SELECT-OPTIONS · LIKE · NULL',
        text(
          '구문법의 `WHERE` 절에서는 ABAP 변수·`PARAMETERS`·`SELECT-OPTIONS` 앞에 **`@`를 붙이지 않고 변수 이름 그대로** 적습니다(`WHERE id IN so_id AND country = p_cntry`). 비교 연산자와 `AND`·`OR` 우선순위(`NOT` → `AND` → `OR`), 괄호 `( ... )` 사용 원칙은 동일합니다.',
          '구문법 `WHERE` 안에서는 좌변에 SQL 표현식이나 함수(`UPPER( name )` 등)를 넣을 수 없으며, `SELECT-OPTIONS` Range 테이블이 비어 있으면 조건이 생략되어 전체 행이 조회되는 동작도 동일합니다.'
        ),
        table(['구문법 연산자 / 표현', '의미 및 주의사항'], [
          ['`=`, `<>`, `<`, `>`, `<=`, `>=`', '비교 연산자 (`EQ`, `NE`, `LT`, `GT`, `LE`, `GE` 동일 · `@` 미사용)'],
          ['`BETWEEN lv_v1 AND lv_v2`', '`lv_v1`과 `lv_v2` 양 끝 값을 모두 포함하는 범위'],
          ['`IN ( \'LH\', \'AA\' )` / `IN so_carr`', '고정 목록(괄호 안은 쉼표 구분) 또는 `SELECT-OPTIONS` 조건 (`@` 없음)'],
          ['`LIKE \'L%\'` / `LIKE \'_A%\'`', '`%`: 0글자 이상, `_`: 정확히 1글자 (`CP`의 `*`/`+`와 다름)'],
          ['`IS NULL` / `IS NOT NULL`', 'DB NULL 검사 (`= NULL` 불가 · ABAP 초기값과 다름)'],
          ['`AND` · `OR` · `NOT`', '우선순위 `NOT` → `AND` → `OR`. 혼합 시 괄호 `( ... )` 필수']
        ]),
        code('[구문법] SCUSTOM 조건 조회: SELECT-OPTIONS·LIKE·BETWEEN', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_cust,
         id       TYPE scustom-id,
         name     TYPE scustom-name,
         city     TYPE scustom-city,
         country  TYPE scustom-country,
         discount TYPE scustom-discount,
       END OF ts_cust.

DATA: gv_custid    TYPE scustom-id,
      gt_customers TYPE STANDARD TABLE OF ts_cust,
      gs_cust      TYPE ts_cust.

SELECT-OPTIONS so_id FOR gv_custid.
PARAMETERS p_cntry TYPE scustom-country DEFAULT 'DE'.

SELECT id name city country discount
  FROM scustom
  INTO TABLE gt_customers
  UP TO 20 ROWS
  WHERE id IN so_id
    AND country = p_cntry
    AND ( name LIKE 'A%' OR name LIKE 'S%' )
    AND discount BETWEEN '000' AND '020'
  ORDER BY id.

IF sy-subrc = 0.
  LOOP AT gt_customers INTO gs_cust.
    WRITE: / gs_cust-id, gs_cust-name, gs_cust-city, gs_cust-discount.
  ENDLOOP.
ELSE.
  WRITE: / '조건에 맞는 고객이 없습니다.'.
ENDIF.`)
      ),
      sqlSection('filter', 'classic', '집계 함수 · DISTINCT · GROUP BY · HAVING · 0건 주의',
        text(
          '구문법에서도 `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`와 `GROUP BY`·`HAVING`을 사용할 수 있습니다. 다만 **`SELECT`·`GROUP BY`·`ORDER BY`의 컬럼을 쉼표 없이 공백으로 구분**하고, 결과를 담을 Structure `TYPES`와 Internal Table `DATA`를 미리 선언해야 합니다.',
          '구문법에서는 `SUM( price * seatsocc )`처럼 집계 함수 안에 산술식·`CASE` 같은 SQL 표현식을 넣을 수 없으며, 순수 컬럼명만 전달해야 합니다.'
        ),
        table(['집계 / 절 (구문법)', '역할', '구문법 주의사항'], [
          ['`DISTINCT`', 'SELECT 컬럼 조합 전체의 중복 제거', '공백으로 컬럼 나열 (`SELECT DISTINCT carrid connid`)'],
          ['`COUNT( * )`', '조건에 맞는 전체 행 수', '결과 Structure에 `TYPE i` 컴포넌트 사전 선언 필요'],
          ['`COUNT( DISTINCT col )`', 'NULL 제외한 서로 다른 값의 개수', '괄호 안쪽 공백(`COUNT( DISTINCT col )`) 지키기'],
          ['`SUM( col )` / `AVG( col )`', '합계 / 평균', '함수 안에 산술식·표현식 불가, 통화 컬럼 함께 `GROUP BY`'],
          ['`GROUP BY col1 col2` / `HAVING`', '공백 구분 그룹 묶기 · 집계 후 필터', '집계하지 않는 모든 일반 컬럼을 `GROUP BY`에 명시']
        ]),
        {
          type: 'callout',
          style: 'warning',
          title: '집계 SELECT에서 0건 판별 주의',
          body: '구문법에서도 `GROUP BY` 없이 `SELECT COUNT( * ) MAX( seatsocc ) INTO (lv_cnt, lv_max) FROM ...`처럼 집계만 조회하면, 조건에 맞는 원본 행이 0건이어도 1행(`lv_cnt = 0`)이 반환되어 `sy-subrc = 0`, `sy-dbcnt = 1`이 됩니다. 반드시 `lv_cnt > 0`으로 존재 여부를 확인하세요.'
        },
        code('[구문법] SBOOK 예약 집계: GROUP BY와 HAVING', `REPORT zabap_f##_##.

PARAMETERS p_year TYPE c LENGTH 4 DEFAULT '2026'.

TYPES: BEGIN OF ts_stat,
         carrid      TYPE sbook-carrid,
         loccurkey   TYPE sbook-loccurkey,
         book_cnt    TYPE i,
         total_amt   TYPE sbook-loccuram,
         first_order TYPE sbook-order_date,
         last_order  TYPE sbook-order_date,
       END OF ts_stat.

DATA: lv_from  TYPE d,
      lv_to    TYPE d,
      gt_stats TYPE STANDARD TABLE OF ts_stat,
      gs_stat  TYPE ts_stat.

CONCATENATE p_year '0101' INTO lv_from.
CONCATENATE p_year '1231' INTO lv_to.

SELECT carrid
       loccurkey
       COUNT( * )
       SUM( loccuram )
       MIN( order_date )
       MAX( order_date )
  FROM sbook
  INTO TABLE gt_stats
  WHERE order_date BETWEEN lv_from AND lv_to
    AND cancelled = space
  GROUP BY carrid loccurkey
  HAVING COUNT( * ) >= 5
  ORDER BY carrid loccurkey.

IF sy-subrc = 0.
  LOOP AT gt_stats INTO gs_stat.
    WRITE: / gs_stat-carrid, gs_stat-book_cnt,
             gs_stat-total_amt CURRENCY gs_stat-loccurkey, gs_stat-loccurkey,
             gs_stat-first_order, '~', gs_stat-last_order.
  ENDLOOP.
ELSE.
  WRITE: / '집계 조건을 만족하는 예약이 없습니다.'.
ENDIF.`)
      ),

      /* ===================== JOIN · 서브쿼리 · FAE (신문법) ===================== */
      sqlSection('join', 'new', 'JOIN 종류와 ON vs WHERE 핵심 차이',
        text(
          '여러 테이블이 Foreign Key로 연결되어 있을 때 `JOIN`을 사용하면 DB에서 한 번의 조회로 결합된 결과를 가져올 수 있습니다. 테이블마다 `AS a`, `AS b` 별칭을 붙이고 `a~carrid`, `b~cityfrom`처럼 물결표(`~`)로 소속 테이블을 명시합니다.',
          '가장 자주 틀리는 부분은 **`LEFT OUTER JOIN`에서 오른쪽 테이블 필터 위치**입니다. 오른쪽 테이블 조건(`b~countryfr = \'DE\'`)을 `ON` 절에 쓰면 조건에 맞는 노선이 없는 항공사도 왼쪽 행이 유지되지만, 같은 조건을 `WHERE` 절로 옮기면 오른쪽이 `NULL`인 행이 제거되어 `INNER JOIN`과 같아집니다.'
        ),
        table(['신문법 JOIN 유형', '반환 결과', 'ABAP 7.40+ / 7.5+ 참고'], [
          ['`INNER JOIN`', '양쪽 테이블에서 `ON` 조건이 일치하는 행만', '기본 `JOIN`과 동일 · `ON` 절에 다양한 비교·호스트 변수 허용'],
          ['`LEFT OUTER JOIN`', '왼쪽 행 전체 유지, 오른쪽 미일치 열은 `NULL`', '오른쪽 테이블 필터를 `ON` vs `WHERE` 중 어디에 둘지 신중히 선택'],
          ['`RIGHT OUTER JOIN`', '오른쪽 행 전체 유지, 왼쪽 미일치 열은 `NULL`', 'ABAP 7.52+ 신문법 지원'],
          ['`CROSS JOIN`', '양쪽 모든 행의 곱집합(카테시안 곱)', 'ABAP 7.50+ 신문법 지원 · 행 수가 급격히 커지므로 소규모 조합에만 사용']
        ]),
        code('[신문법] SCARR·SPFLI·SFLIGHT 다중 LEFT OUTER JOIN', `REPORT zabap_f##_##.

SELECT a~carrid,
       a~carrname,
       b~connid,
       b~cityfrom,
       b~cityto,
       c~fldate,
       c~seatsocc
  FROM scarr AS a
  LEFT OUTER JOIN spfli AS b
    ON a~carrid = b~carrid
   AND b~countryfr = 'DE'
  LEFT OUTER JOIN sflight AS c
    ON b~carrid = c~carrid
   AND b~connid = c~connid
  ORDER BY a~carrid, b~connid, c~fldate
  INTO TABLE @DATA(gt_result)
  UP TO 30 ROWS.

LOOP AT gt_result INTO DATA(gs_row).
  WRITE: / gs_row-carrid, gs_row-carrname, gs_row-connid,
           gs_row-cityfrom, '->', gs_row-cityto,
           gs_row-fldate, gs_row-seatsocc.
ENDLOOP.`)
      ),
      sqlSection('join', 'new', '서브쿼리(EXISTS · IN)와 FOR ALL ENTRIES 안전 패턴',
        text(
          '상대 테이블의 컬럼을 출력할 필요 없이 **존재 여부만으로 필터링**할 때는 `JOIN`보다 `WHERE EXISTS ( SELECT * FROM ... )` 또는 `NOT EXISTS`가 중복 행이 생기지 않아 깔끔합니다.',
          '이미 메모리에 있는 Internal Table의 키 목록으로 DB를 조회할 때는 **`FOR ALL ENTRIES IN @gt_keys`**를 사용할 수 있습니다. 조건을 묶는 원리는 [[bc405-07|FOR ALL ENTRIES · GT_SPFLI로 SFLIGHT 조회하기]]를 참고하세요.'
        ),
        table(['`FOR ALL ENTRIES` 확인할 내용 (신문법)', '확인하는 이유'], [
          ['1. `IF gt_keys IS NOT INITIAL.` 선행 검사', '기준 테이블이 비어 있으면 `WHERE` 조건이 통째로 무시되어 대상 테이블 전체를 읽어 옴'],
          ['2. `SELECT` 목록에 대상 테이블의 **Key 컬럼 포함**', 'FAE는 결과의 중복 행을 자동 제거하므로, 키를 빼면 서로 다른 행이 같은 값으로 합쳐져 건수·합계가 누락됨'],
          ['3. 기준 키가 중복될 때 `SORT` + `DELETE ADJACENT DUPLICATES`', '반복되는 조회 조건을 줄일 수 있음'],
          ['4. `ORDER BY` · 집계 함수 · `GROUP BY` 제약 확인', 'FAE와 함께 쓸 수 있는 절이 일반 SELECT보다 제한적(정렬은 조회 후 Internal Table `SORT` 권장)']
        ]),
        code('[신문법] SCUSTOM·SBOOK: FOR ALL ENTRIES 안전 패턴과 EXISTS', `REPORT zabap_f##_##.

" 1) EXISTS: 예약 이력이 1건 이상 존재하는 독일 고객만 조회 (중복 없음)
SELECT a~id, a~name, a~city
  FROM scustom AS a
  WHERE a~country = 'DE'
    AND EXISTS ( SELECT * FROM sbook AS b
                   WHERE b~customid = a~id
                     AND b~cancelled = @space )
  ORDER BY a~id
  INTO TABLE @DATA(gt_active_cust)
  UP TO 20 ROWS.

" 2) FOR ALL ENTRIES: 조회된 고객의 예약 상세 일괄 조회
IF gt_active_cust IS NOT INITIAL.
  DATA(lt_keys) = gt_active_cust.
  SORT lt_keys BY id.
  DELETE ADJACENT DUPLICATES FROM lt_keys COMPARING id.

  " SBOOK Primary Key(carrid, connid, fldate, bookid)를 포함해 행 누락 방지
  SELECT carrid, connid, fldate, bookid, customid, order_date
    FROM sbook
    FOR ALL ENTRIES IN @lt_keys
    WHERE customid = @lt_keys-id
      AND cancelled = @space
    INTO TABLE @DATA(gt_books).

  SORT gt_books BY customid order_date DESCENDING.
  WRITE: / '대상 고객 수:', lines( gt_active_cust ),
           '/ 조회 예약 건수:', lines( gt_books ).
ELSE.
  WRITE: / '예약 이력이 있는 고객이 없습니다.'.
ENDIF.`)
      ),

      /* ===================== JOIN · 서브쿼리 · FAE (구문법) ===================== */
      sqlSection('join', 'classic', 'JOIN 종류와 ON vs WHERE 핵심 차이',
        text(
          '구문법(Classic Open SQL)에서는 **`INNER JOIN`과 `LEFT OUTER JOIN`**을 사용합니다. `RIGHT OUTER JOIN`과 `CROSS JOIN`은 구문법에서 지원되지 않으므로, 오른쪽 테이블을 기준으로 유지해야 할 때는 테이블 순서를 바꿔 `LEFT OUTER JOIN`으로 작성합니다.',
          '구문법 `LEFT OUTER JOIN`의 `ON` 절은 제약이 더 엄격해 오른쪽 테이블 필드를 포함하는 `=` / `AND` 조건 위주로 작성해야 하며(`OR`·`BETWEEN`·`LIKE` 등 제한), 오른쪽 테이블 필터를 `WHERE`에 두면 `INNER JOIN`처럼 변하는 주의점은 동일합니다.'
        ),
        table(['구문법 JOIN 유형', '반환 결과', '구문법 제약 · 참고'], [
          ['`INNER JOIN`', '양쪽 테이블에서 `ON` 조건이 일치하는 행만', '기본 `JOIN`과 동일 · 컬럼 목록은 공백 구분'],
          ['`LEFT OUTER JOIN`', '왼쪽 행 전체 유지, 오른쪽 미일치 열은 `NULL`', '`ON` 절은 `=` · `AND` 중심, 오른쪽 조건을 `WHERE`에 쓰면 미일치 행 탈락'],
          ['`RIGHT OUTER JOIN` / `CROSS JOIN`', '구문법 미지원', '테이블 순서를 바꾼 `LEFT OUTER JOIN`으로 대체']
        ]),
        code('[구문법] SCARR·SPFLI·SFLIGHT 다중 LEFT OUTER JOIN', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_join,
         carrid   TYPE scarr-carrid,
         carrname TYPE scarr-carrname,
         connid   TYPE spfli-connid,
         cityfrom TYPE spfli-cityfrom,
         cityto   TYPE spfli-cityto,
         fldate   TYPE sflight-fldate,
         seatsocc TYPE sflight-seatsocc,
       END OF ts_join.

DATA: gt_result TYPE STANDARD TABLE OF ts_join,
      gs_row    TYPE ts_join.

SELECT a~carrid
       a~carrname
       b~connid
       b~cityfrom
       b~cityto
       c~fldate
       c~seatsocc
  FROM scarr AS a
  LEFT OUTER JOIN spfli AS b
    ON a~carrid = b~carrid
   AND b~countryfr = 'DE'
  LEFT OUTER JOIN sflight AS c
    ON b~carrid = c~carrid
   AND b~connid = c~connid
  INTO TABLE gt_result
  UP TO 30 ROWS
  ORDER BY a~carrid b~connid c~fldate.

LOOP AT gt_result INTO gs_row.
  WRITE: / gs_row-carrid, gs_row-carrname, gs_row-connid,
           gs_row-cityfrom, '->', gs_row-cityto,
           gs_row-fldate, gs_row-seatsocc.
ENDLOOP.`)
      ),
      sqlSection('join', 'classic', '서브쿼리(EXISTS · IN)와 FOR ALL ENTRIES 안전 패턴',
        text(
          '구문법에서도 존재 여부 필터링은 `WHERE EXISTS ( SELECT * FROM ... )`, 이미 가진 Internal Table 기준 일괄 조회는 **`FOR ALL ENTRIES IN lt_keys`**(`@` 없음)를 사용합니다.',
          '구문법에서는 `INTO TABLE gt_books` 뒤에 `FOR ALL ENTRIES IN lt_keys`와 `WHERE customid = lt_keys-id`를 이어 씁니다. 두 필드를 한 쌍으로 비교하는 예시는 [[bc405-07|FOR ALL ENTRIES · GT_SPFLI로 SFLIGHT 조회하기]]에서 확인하세요.'
        ),
        table(['`FOR ALL ENTRIES` 확인할 내용 (구문법)', '확인하는 이유'], [
          ['1. `IF gt_keys IS NOT INITIAL.` 선행 검사', '기준 테이블이 비어 있으면 `WHERE` 조건이 무시되어 대상 테이블 전체를 읽어 옴'],
          ['2. `SELECT` 목록에 대상 테이블의 **Key 컬럼 포함**', 'FAE가 중복 행을 자동 제거하므로 키 누락 시 건수·합계가 빠짐'],
          ['3. 기준 키가 중복될 때 `SORT` + `DELETE ADJACENT DUPLICATES`', '반복되는 조회 조건을 줄일 수 있음'],
          ['4. `ORDER BY` · 집계 함수 · `GROUP BY` 미사용 (조회 후 `SORT`)', '구문법 FAE는 `ORDER BY PRIMARY KEY` 외 정렬 및 집계를 함께 쓰기 어려움']
        ]),
        code('[구문법] SCUSTOM·SBOOK: FOR ALL ENTRIES 안전 패턴과 EXISTS', `REPORT zabap_f##_##.

TYPES: BEGIN OF ts_cust,
         id   TYPE scustom-id,
         name TYPE scustom-name,
         city TYPE scustom-city,
       END OF ts_cust,
       BEGIN OF ts_book,
         carrid     TYPE sbook-carrid,
         connid     TYPE sbook-connid,
         fldate     TYPE sbook-fldate,
         bookid     TYPE sbook-bookid,
         customid   TYPE sbook-customid,
         order_date TYPE sbook-order_date,
       END OF ts_book.

DATA: gt_active_cust TYPE STANDARD TABLE OF ts_cust,
      lt_keys        TYPE STANDARD TABLE OF ts_cust,
      gt_books       TYPE STANDARD TABLE OF ts_book,
      lv_cust_cnt    TYPE i,
      lv_book_cnt    TYPE i.

" 1) EXISTS: 예약 이력이 1건 이상 존재하는 독일 고객만 조회 (구문법)
SELECT a~id a~name a~city
  FROM scustom AS a
  INTO TABLE gt_active_cust
  UP TO 20 ROWS
  WHERE a~country = 'DE'
    AND EXISTS ( SELECT * FROM sbook AS b
                   WHERE b~customid = a~id
                     AND b~cancelled = space )
  ORDER BY a~id.

" 2) FOR ALL ENTRIES: 조회된 고객의 예약 상세 일괄 조회 (구문법)
IF gt_active_cust IS NOT INITIAL.
  lt_keys = gt_active_cust.
  SORT lt_keys BY id.
  DELETE ADJACENT DUPLICATES FROM lt_keys COMPARING id.

  " SBOOK Primary Key(carrid, connid, fldate, bookid)를 포함해 행 누락 방지
  SELECT carrid connid fldate bookid customid order_date
    FROM sbook
    INTO TABLE gt_books
    FOR ALL ENTRIES IN lt_keys
    WHERE customid = lt_keys-id
      AND cancelled = space.

  SORT gt_books BY customid order_date DESCENDING.
  DESCRIBE TABLE gt_active_cust LINES lv_cust_cnt.
  DESCRIBE TABLE gt_books LINES lv_book_cnt.
  WRITE: / '대상 고객 수:', lv_cust_cnt,
           '/ 조회 예약 건수:', lv_book_cnt.
ELSE.
  WRITE: / '예약 이력이 있는 고객이 없습니다.'.
ENDIF.`)
      ),

      /* ===================== 변경(CUD) · 트랜잭션 ===================== */
      sqlSection('dml', 'new', 'DB 변경 문법 — INSERT · UPDATE · MODIFY · DELETE',
        text(
          'Open SQL의 `INSERT`, `UPDATE`, `MODIFY`, `DELETE`는 **데이터베이스 테이블의 실제 데이터**를 바꿉니다. 신문법(Strict Mode)에서는 조회와 마찬가지로 DML 문장에서도 Work Area·Internal Table·조건 변수 앞에 모두 `@`를 붙입니다.',
          '일부 컬럼만 변경할 때는 Work Area 전체를 덮어쓰는 `MODIFY` 대신 **`UPDATE dbtab SET col = @val WHERE ...`**를 쓰면 의도가 명확하고, 채우지 않은 필드가 초기값으로 덮어쓰이는 사고를 막을 수 있습니다.'
        ),
        {
          type: 'callout',
          style: 'warning',
          title: '실습 시 표준 테이블 직접 변경 금지',
          body: '`SCARR`, `SPFLI`, `SFLIGHT`, `SBOOK`, `SCUSTOM` 같은 교육용 표준 테이블이나 업무 테이블에 직접 `INSERT`/`UPDATE`/`DELETE`를 실행하지 마세요. DB 변경 실습은 반드시 `SE11`에서 본인이 만든 `Z` 연습용 테이블(예: `ZCARRIER_##`)에서만 수행하세요.'
        },
        table(['신문법 문장 (Z 연습 테이블 기준)', '동작', '실무 확인 포인트'], [
          ['`INSERT zcarrier_## FROM @gs_row.`', '새 1행 삽입', '동일 Primary Key가 이미 있으면 `sy-subrc = 4`'],
          ['`INSERT zcarrier_## FROM TABLE @gt_rows ACCEPTING DUPLICATE KEYS.`', '중복 Key를 건너뛰고 나머지 행 추가', '[[bc414-01|ACCEPTING DUPLICATE KEYS]]로 중복을 건너뛰면 `SY-SUBRC = 4`, `SY-DBCNT`는 추가한 행 수'],
          ['`UPDATE zcarrier_## SET carrname = @lv_name WHERE carrid = @lv_id.`', '조건에 맞는 행의 지정 컬럼만 변경', '실제 변경 행 수는 `sy-dbcnt`로 확인'],
          ['`MODIFY zcarrier_## FROM @gs_row.`', '키가 있으면 전체 덮어쓰기, 없으면 삽입', 'Work Area에 비어 있는 필드도 DB 값을 초기값으로 덮어쓸 수 있음'],
          ['`DELETE FROM zcarrier_## WHERE carrid = @lv_id.`', '조건에 맞는 행 삭제', '`WHERE` 절 누락 주의! 삭제 전 대상·건수 먼저 조회 확인'],
          ['`UPDATE` · `MODIFY` · `DELETE zcarrier_## FROM TABLE @gt_rows.`', '여러 행을 기본 키 기준으로 처리', '문법별 반환 코드는 [[bc414-01|UPDATE · MODIFY · DELETE 실행 결과 확인하기]]에서 확인']
        ])
      ),
      sqlSection('dml', 'classic', 'DB 변경 문법 — INSERT · UPDATE · MODIFY · DELETE',
        text(
          '구문법의 DB 변경 문장(`INSERT`, `UPDATE`, `MODIFY`, `DELETE`)은 Work Area·Internal Table·조건 변수 앞에 **`@`를 붙이지 않습니다**. [[unit-05|Internal Table]] 조작 문장과 이름이 비슷하므로 대상이 DB 테이블인지 Internal Table 변수인지 항상 구분하세요.',
          '오래된 레거시 프로그램에서는 `TABLES zcarrier_##.`로 테이블명과 같은 암묵적 Work Area를 선언한 뒤 `FROM` 없이 `INSERT zcarrier_##.`처럼 쓰는 짧은 형태도 볼 수 있지만, 가독성과 안전을 위해 구문법에서도 **명시적인 `FROM gs_row`** 사용을 권장합니다.'
        ),
        {
          type: 'callout',
          style: 'warning',
          title: '실습 시 표준 테이블 직접 변경 금지',
          body: '`SCARR`, `SPFLI`, `SFLIGHT`, `SBOOK`, `SCUSTOM` 같은 교육용 표준 테이블이나 업무 테이블에 직접 `INSERT`/`UPDATE`/`DELETE`를 실행하지 마세요. DB 변경 실습은 반드시 `SE11`에서 본인이 만든 `Z` 연습용 테이블(예: `ZCARRIER_##`)에서만 수행하세요.'
        },
        table(['구문법 문장 (Z 연습 테이블 기준)', '동작', '실무 · 레거시 확인 포인트'], [
          ['`INSERT ztconnect_f## FROM gs_connect.`', '새 1행 삽입 (`@` 없음)', '동일 Primary Key가 이미 있으면 `sy-subrc = 4`'],
          ['`INSERT ztconnect_f## FROM TABLE gt_connect.`', '여러 행 추가', '중복 Key가 있으면 `CX_SY_OPEN_SQL_DB`가 발생할 수 있습니다.'],
          ['`INSERT ztconnect_f## FROM TABLE gt_connect ACCEPTING DUPLICATE KEYS.`', '중복 Key를 건너뛰고 나머지 행 추가', '[[bc414-01|ACCEPTING DUPLICATE KEYS]]로 중복을 건너뛰면 `SY-SUBRC = 4`, `SY-DBCNT`는 추가한 행 수'],
          ['`UPDATE zcarrier_## SET carrname = lv_name WHERE carrid = lv_id.`', '조건에 맞는 행의 지정 컬럼만 변경', '실제 변경 행 수는 `sy-dbcnt`로 확인'],
          ['`MODIFY zcarrier_## FROM gs_row.`', '키가 있으면 전체 덮어쓰기, 없으면 삽입', '채우지 않은 필드가 초기값으로 덮어쓰일 수 있어 부분 변경은 `UPDATE SET` 권장'],
          ['`DELETE FROM zcarrier_## WHERE carrid = lv_id.`', '조건에 맞는 행 삭제', '`WHERE` 절 누락 주의! 삭제 전 대상·건수 먼저 조회 확인'],
          ['`UPDATE` · `MODIFY` · `DELETE zcarrier_## FROM TABLE gt_rows.`', '여러 행을 기본 키 기준으로 처리', '문법별 반환 코드는 [[bc414-01|UPDATE · MODIFY · DELETE 실행 결과 확인하기]]에서 확인'],
          ['`INSERT zcarrier_##.` / `MODIFY zcarrier_##.` (레거시)', '`TABLES` 선언 암묵적 Work Area 사용', '기존 코드 해석용으로만 알고 신규 작성에서는 `FROM gs_row` 명시']
        ])
      ),
      sqlSection('dml', 'both', '트랜잭션(COMMIT / ROLLBACK) · LUW · Lock Object',
        text('BC414 교재에서 [[bc414-01|Database Updates with ABAP Open SQL]]은 p. 1, [[bc414-02|Database Change Bundling]]은 p. 31, [[bc414-03|SAP Locking]]은 p. 49에서 시작합니다.'),
        text(
          'ABAP에서는 데이터베이스 단위의 트랜잭션인 **DB LUW**와, 여러 화면·단계를 하나의 업무 단위로 묶는 **SAP LUW**를 구분합니다. `COMMIT WORK`는 현재 LUW의 변경을 영구 확정하고, `ROLLBACK WORK`는 아직 커밋되지 않은 변경을 되돌립니다.',
          '화면 전환(Dynpro PBO/PAI), `CALL TRANSACTION`, 동기 RFC 호출 등에서는 **암묵적 DB 커밋**이 발생할 수 있으므로, `COMMIT WORK`를 적지 않았다고 변경이 절대 저장되지 않는다고 가정하면 안 됩니다. 또한 `SELECT ... ENDSELECT` 루프 안에서 `COMMIT WORK`를 호출하면 DB 커서가 닫혀 런타임 오류가 납니다.'
        ),
        table(['안전한 DB 변경 5단계 (구문법·신문법 공통)', '핵심 실천'], [
          ['1. 사전 확인', '변경/삭제 대상 행과 건수를 먼저 `SELECT`로 확인 (단, 조회와 변경 사이 타 사용자 수정 가능성 염두)'],
          ['2. 권한 검사', '업무 권한 객체(`AUTHORITY-CHECK`)로 실행 권한 검증 (Open SQL은 업무 권한을 자동 체크하지 않음)'],
          ['3. 잠금(`Lock Object`)', '`SE11`에 정의된 Lock Object의 `ENQUEUE_...` 함수로 동시 수정 방지'],
          ['4. 변경 및 오류 처리', '좁은 Primary Key 조건으로 변경 후 즉시 `sy-subrc`·`sy-dbcnt` 및 `CX_SY_OPEN_SQL_DB` 예외 처리'],
          ['5. 확정 / 복구 및 해제', '업무 단위가 모두 성공하면 `COMMIT WORK`, 하나라도 실패하면 `ROLLBACK WORK` 후 `DEQUEUE_...` 해제']
        ])
      ),

      /* ===================== 규칙 · 표현식 / 후처리 · 성능 ===================== */
      sqlSection('advanced', 'new', '신문법(Strict Mode) 필수 규칙',
        text(
          'ABAP 7.40 SP05 / 7.5+ Open SQL에서는 쉼표(`,`)로 컬럼을 구분하거나 `@` 호스트 변수·`@DATA(...)` 인라인 선언·SQL 표현식 등 최신 요소가 하나라도 들어가면 컴파일러가 **Strict Mode(신문법)**로 검사합니다.',
          'Strict Mode가 켜지면 아래 규칙을 **해당 SQL 문장 전체에 일관되게** 적용해야 합니다. 한 `SELECT` 안에서 쉼표와 `@` 없는 변수, 앞쪽 `INTO` 같은 구문법 요소를 섞어 쓰면 즉시 문법 오류가 발생합니다.'
        ),
        table(['신문법(Strict Mode) 규칙', '올바른 신문법 예시', '자주 나는 문법 오류'], [
          ['컬럼·정렬·그룹 **쉼표 `,` 필수**', '`SELECT carrid, carrname` / `GROUP BY carrid, loccurkey`', '공백으로만 나열하면 Strict Mode 컴파일 오류'],
          ['모든 ABAP 변수 앞 **`@` 필수**', '`WHERE carrid = @p_carr` / `INTO TABLE @gt_tab`', '하나의 변수라도 `@`를 빼먹으면 오류'],
          ['**`INTO` 절은 문장 끝**에 배치', '`FROM scarr WHERE ... ORDER BY ... INTO TABLE @gt_tab.`', '`FROM` 바로 뒤에 `INTO`를 두면 오류'],
          ['**`@DATA(...)` 인라인 선언** 지원', '`INTO @DATA(gs_row)` · `INTO TABLE @DATA(gt_tab)`', '집계·표현식 컬럼에 `AS 별칭`을 빼면 인라인 컴포넌트 생성 오류'],
          ['SQL 표현식 · 최신 JOIN 지원', '`CASE`, `COALESCE`, 산술식, `RIGHT OUTER JOIN`, `WITH`', '시스템 릴리스(7.40 vs 7.50 vs 7.52)별 지원 범위 확인']
        ])
      ),
      sqlSection('advanced', 'new', 'SQL 표현식 · 내장 함수 · UNION · WITH(CTE)',
        text(
          '신문법 Open SQL에서는 데이터를 ABAP 메모리로 옮긴 뒤 `LOOP`로 가공하는 대신, **DB 단계에서 조건 분기·NULL 치환·산술 계산·문자열 조합**까지 처리해 가져올 수 있습니다. 표현식 결과에는 `AS 별칭`을 붙여 대상 컴포넌트 이름을 명확히 지정합니다.',
          '여러 `SELECT` 결과를 세로로 합칠 때는 `UNION`(중복 제거) 또는 `UNION ALL`(중복 유지, 더 빠름)을 사용하고, 복잡한 중간 조회는 `WITH +cte AS ( SELECT ... ) SELECT ... FROM +cte`(ABAP 7.51+)로 단계를 나눌 수 있습니다.'
        ),
        table(['신문법 SQL 표현식 / 기능', '역할 · 예시', '참고'], [
          ['`CASE ... WHEN ... ELSE ... END`', '조건에 따른 값 분류 (`AS seat_status`)', 'Simple CASE와 Searched CASE 모두 지원'],
          ['`COALESCE( a, b )`', '`a`가 `NULL`이면 `b` 반환', '`LEFT OUTER JOIN` 오른쪽 `NULL` 기본값 처리에 유용'],
          ['산술식 (`+`, `-`, `*`)', '`( a~seatsmax - a~seatsocc ) AS seatsfree`', '나눗셈은 `DIVISION` / `DIV` / `MOD`·`FLTP` 타입 규칙 확인'],
          ['문자열 함수 (`CONCAT`, `SUBSTRING`, `UPPER`, `LOWER`, `LENGTH`)', 'DB에서 문자열 가공 (`CONCAT_WITH_SPACE` 포함)', '지원 함수 범위는 ABAP 7.5 / 7.52 릴리스별 F1 문서 확인'],
          ['`UNION` / `UNION ALL`', '컬럼 수·타입이 호환되는 두 결과 집합 결합', '중복 제거가 필요 없으면 `UNION ALL`이 유리'],
          ['`WITH +cte AS ( ... )` / `OFFSET`', '공통 테이블 식(CTE) · 정렬 결과 앞부분 건너뛰기', 'ABAP 7.51+ 지원 · `OFFSET`은 `ORDER BY`와 함께 사용']
        ]),
        code('[신문법] SFLIGHT SQL 표현식: CASE·산술식·COALESCE', `REPORT zabap_f##_##.

PARAMETERS p_carr TYPE sflight-carrid DEFAULT 'LH'.

SELECT a~carrid,
       a~connid,
       a~fldate,
       a~seatsmax,
       a~seatsocc,
       ( a~seatsmax - a~seatsocc ) AS seatsfree,
       CASE
         WHEN a~seatsocc >= a~seatsmax THEN '만석'
         WHEN a~seatsmax - a~seatsocc <= 20 THEN '마감임박'
         ELSE '여유'
       END AS seat_status,
       COALESCE( b~cityto, '미등록' ) AS dest_city
  FROM sflight AS a
  LEFT OUTER JOIN spfli AS b
    ON a~carrid = b~carrid
   AND a~connid = b~connid
  WHERE a~carrid = @p_carr
    AND a~seatsmax > 0
  ORDER BY a~fldate DESCENDING, a~connid ASCENDING
  INTO TABLE @DATA(gt_status)
  UP TO 20 ROWS.

LOOP AT gt_status INTO DATA(gs_st).
  WRITE: / gs_st-carrid, gs_st-connid, gs_st-fldate,
           '잔여:', gs_st-seatsfree, gs_st-seat_status, gs_st-dest_city.
ENDLOOP.`)
      ),
      sqlSection('advanced', 'classic', '구문법(Classic Open SQL) 필수 규칙과 혼용 주의',
        text(
          '구문법(Classic Open SQL)은 기존 SAP ECC·레거시 `Z` 프로그램을 유지보수하거나 BC400 기본 문법을 읽을 때 반드시 알아야 하는 형식입니다. 구문법은 컬럼과 절을 **공백으로 구분**하고 `@`를 쓰지 않으며, 모든 대상 변수를 사전에 선언합니다.',
          '가장 흔한 실수는 기존 구문법 `SELECT`를 수정할 때 새 조건에 `@lv_val`이나 컬럼 쉼표 `,`를 하나만 추가하는 것입니다. **신문법 요소가 단 하나라도 들어가면 컴파일러가 문장 전체를 Strict Mode로 전환**하므로, 한 문장 안에서는 구문법과 신문법을 절대 섞어 쓰지 마세요.'
        ),
        table(['구문법(Classic) 규칙', '올바른 구문법 예시', '혼용 시 주의사항'], [
          ['컬럼·정렬·그룹 **공백 구분**', '`SELECT carrid carrname` / `ORDER BY carrid connid`', '쉼표 `,`를 넣으면 Strict Mode가 켜져 나머지 구문법에서 오류'],
          ['ABAP 변수 앞 **`@` 미사용**', '`WHERE carrid = p_carr` / `INTO TABLE gt_tab`', '일부 변수에만 `@`를 붙이면 문법 오류'],
          ['**`INTO` 절은 `FROM` 뒤·`WHERE` 앞**', '`SELECT ... FROM scarr INTO TABLE gt_tab WHERE ...`', '구문법에서는 `INTO`를 문장 끝에 두는 스타일을 섞지 않기'],
          ['**사전 `TYPES`·`DATA` 선언 필수**', '`DATA gt_tab TYPE STANDARD TABLE OF ts_row.`', '`@DATA(...)` 인라인 선언 불가'],
          ['SQL 표현식 · `UNION` · `WITH` 미지원', '원본 컬럼 조회 후 ABAP `LOOP`에서 계산·가공', '표현식이 필요하면 문장 전체를 신문법으로 전환']
        ])
      ),
      sqlSection('advanced', 'classic', '구문법의 데이터 가공 — SELECT 후 ABAP LOOP 후처리',
        text(
          '구문법 Open SQL에서는 `SELECT` 문 안에서 `CASE`, `COALESCE`, 산술 계산(`seatsmax - seatsocc`), 문자열 함수, `UNION`, `WITH(CTE)`, `OFFSET`을 사용할 수 없습니다.',
          '따라서 구문법에서는 **필요한 원본 컬럼만 `INTO [CORRESPONDING FIELDS OF] TABLE`로 먼저 조회**한 뒤, ABAP `LOOP AT` 내부에서 계산·조건 분기(`IF`/`CASE`)·초기값 치환(`IS INITIAL`)을 처리합니다. 아래 예제는 신문법의 `CASE·산술식·COALESCE` 예제와 동일한 결과를 구문법으로 구현한 패턴입니다.'
        ),
        table(['필요한 가공 작업', '구문법(Classic) 처리 패턴', '참고'], [
          ['조건 분기 (`CASE` 대체)', '`LOOP AT` 안에서 `IF ... ELSEIF ... ELSE ... ENDIF.`', '결과를 Structure 추가 필드에 저장 후 `MODIFY gt_tab FROM gs_row.`'],
          ['`NULL`/미일치 기본값 (`COALESCE` 대체)', '`IF gs_row-dest_city IS INITIAL. gs_row-dest_city = \'미등록\'. ENDIF.`', '`LEFT OUTER JOIN` 미일치 열은 ABAP 초기값으로 들어옴'],
          ['산술 계산 (`seatsmax - seatsocc`)', '`gs_row-seatsfree = gs_row-seatsmax - gs_row-seatsocc.`', '결과 Structure(`TYPES`)에 계산용 필드를 미리 정의'],
          ['두 조회 결과 합치기 (`UNION` 대체)', '첫 조회 `INTO TABLE gt_all` + 두 번째 조회 `APPENDING TABLE gt_all`', '중복 제거가 필요하면 `SORT` 후 `DELETE ADJACENT DUPLICATES`'],
          ['부분 건수 조회 (`OFFSET` 대체)', '`UP TO n ROWS` 조회 후 필요한 범위 처리', '대량 데이터는 키 조건(`WHERE key > lv_last_key`)으로 페이징']
        ]),
        code('[구문법] SFLIGHT 가공: Classic SELECT 후 LOOP 계산·분기', `REPORT zabap_f##_##.

PARAMETERS p_carr TYPE sflight-carrid DEFAULT 'LH'.

TYPES: BEGIN OF ts_status,
         carrid      TYPE sflight-carrid,
         connid      TYPE sflight-connid,
         fldate      TYPE sflight-fldate,
         seatsmax    TYPE sflight-seatsmax,
         seatsocc    TYPE sflight-seatsocc,
         dest_city   TYPE spfli-cityto,
         seatsfree   TYPE i,
         seat_status TYPE c LENGTH 10,
       END OF ts_status.

DATA: gt_status TYPE STANDARD TABLE OF ts_status,
      gs_st     TYPE ts_status.

" 1) 구문법은 SELECT 안 CASE·산술식·COALESCE 불가 -> 원본 컬럼 먼저 조회
SELECT a~carrid
       a~connid
       a~fldate
       a~seatsmax
       a~seatsocc
       b~cityto AS dest_city
  FROM sflight AS a
  LEFT OUTER JOIN spfli AS b
    ON a~carrid = b~carrid
   AND a~connid = b~connid
  INTO CORRESPONDING FIELDS OF TABLE gt_status
  UP TO 20 ROWS
  WHERE a~carrid = p_carr
    AND a~seatsmax > 0
  ORDER BY a~fldate DESCENDING a~connid ASCENDING.

" 2) ABAP LOOP에서 잔여 좌석 계산·상태 분기·미등록 도시 치환
LOOP AT gt_status INTO gs_st.
  gs_st-seatsfree = gs_st-seatsmax - gs_st-seatsocc.

  IF gs_st-seatsocc >= gs_st-seatsmax.
    gs_st-seat_status = '만석'.
  ELSEIF gs_st-seatsfree <= 20.
    gs_st-seat_status = '마감임박'.
  ELSE.
    gs_st-seat_status = '여유'.
  ENDIF.

  IF gs_st-dest_city IS INITIAL.
    gs_st-dest_city = '미등록'.
  ENDIF.

  MODIFY gt_status FROM gs_st.
  WRITE: / gs_st-carrid, gs_st-connid, gs_st-fldate,
           '잔여:', gs_st-seatsfree, gs_st-seat_status, gs_st-dest_city.
ENDLOOP.`)
      ),
      sqlSection('advanced', 'both', 'ABAP SQL 성능 체크리스트 · Table Buffer · ST05',
        text(
          '구문법과 신문법 어느 쪽을 쓰더라도 ABAP 프로그램 성능 저하의 가장 흔한 원인은 **불필요하게 많은 DB 왕복 호출**과 **과도한 컬럼·행 전송**입니다. 감으로 추측하기보다 `ST05`(SQL Trace)로 실제 실행된 SQL 횟수와 소요 시간, 실행 계획을 확인하는 습관이 중요합니다.'
        ),
        table(['점검 항목 (구문법·신문법 공통)', '피해야 할 패턴', '권장 패턴'], [
          ['컬럼 선택', '항상 `SELECT *`로 수십 개 컬럼 전체 읽기', '화면에 실제로 쓰는 컬럼만 명시적으로 나열'],
          ['반복 DB 호출', '`LOOP AT gt_list` 안에서 매 행마다 `SELECT SINGLE` 호출', '`JOIN` 또는 `FOR ALL ENTRIES`로 한 번에 조회 후 `READ TABLE ... BINARY SEARCH` / `HASHED TABLE` 매칭'],
          ['행 수 제한', '전체 테이블을 읽고 ABAP `LOOP`에서 `IF`로 버리기', '`WHERE` 조건으로 DB에서 먼저 필터링, 목록은 `UP TO n ROWS` 고려'],
          ['인덱스 활용', '키/인덱스 앞쪽 컬럼을 빼거나 선택도 낮은 조건만 사용', '`SE11` Primary Key / Secondary Index 선두 컬럼 순서와 선택도 고려'],
          ['`Table Buffer`', '버퍼 테이블에 `JOIN`/`DISTINCT`/`GROUP BY` 등을 무심코 써서 버퍼 우회', '버퍼 우회가 꼭 필요한 실시간 조회에만 명시적으로 `BYPASSING BUFFER` 사용'],
          ['성능 측정', '느낌으로 튜닝 (`JOIN`이 항상 빠르다고 단정)', '`ST05` SQL Trace로 호출 수·읽은 행 수·실행 계획 측정 후 개선']
        ]),
        {
          type: 'callout',
          style: 'tip',
          title: '관련 문서 함께 보기',
          body: '수업 필기 원문과 연결 개념은 [[unit-06|BC400 Unit 6 · 데이터 모델링과 데이터 조회]] · [[bc430-01|BC430 Unit 1 · ABAP Dictionary]] · [[bc430-04|BC430 Unit 4 · 테이블 접근 성능]] · [[unit-05|BC400 Unit 5 · 복합 데이터 객체]] · [[abap-thinking-flow|Report Program 사고 흐름]] · [[basic-session-review|11/26 Basic Session]] · [[sap-tcode-reference|자주 쓰는 T-Code 모음]]에서 바로 이어서 볼 수 있습니다.'
        }
      )
    ]
  };
  docs['abap-thinking-flow'].sections.push(
    related(['unit-04', 'unit-05', 'unit-06', 'unit-07', 'bc430-02', 'abap-sql-guide', 'basic-session-review', 'sap-gui-programs', 'sap-tcode-reference', 'sap-gui-shortcuts'])
  );
  for (const sec of docs['abap-thinking-flow'].sections) {
    sec.tab = sec.title === 'Internal Table 구조' ? 'overview' : 'flow';
  }
  // Explicit sidebar-view links stay clickable within the same document.
  // Both arguments below are authored content, never user input.
  const thinkingGuideLink = (tab, label) => `<a href="#doc/abap-thinking-flow/${tab}" class="wiki-link" data-doc="abap-thinking-flow" data-doc-tab="${tab}">${label}</a>`;
  docs['abap-thinking-flow'].sections[0].blocks.push(text(
    `만들려는 Internal Table에서 출발해 필요한 타입을 거슬러 찾는 과정은 ${thinkingGuideLink('build-table', 'Internal Table 만들기')}, 선언 문법은 [[unit-05|Internal Table 타입과 변수 선언]], 참조하는 타입은 [[bc430-02|Data Element · Domain]]에서 이어서 확인하세요.`
  ));
  const tableBuildSections = [
    section('Internal Table 만들기',
      text('**“예약 목록을 담을 Internal Table이 필요하네? 그럼 한 행에 쓸 Structure가 있어야겠네.”** 여기서 출발해요. 맞는 Global Structure가 이미 있으면 쓰고, 없으면 새 Global Structure를 만들지 Local Structure로 선언할지 고릅니다. 새로 만들 때는 각 필드에 쓸 Data Element가 있는지, 없다면 그 Data Element에 연결할 Domain이 있는지까지 거슬러 확인해요.'),
      { type: 'widget', widgetId: 'internal-table-build-tree' },
      { type: 'callout', style: 'point', title: '타입 준비와 데이터 조회는 다른 단계예요', body: 'Structure는 **한 행에 어떤 필드와 타입이 있는지** 정해요. Internal Table 변수는 그 타입의 값을 여러 행 담아요. `DATA`로 선언만 하면 아직 0행이고, 이후 `SELECT`나 `APPEND`로 값을 채워요. **Global Structure를 만든다고 DB에 데이터를 저장하는 Table이 생기는 것은 아니에요.**' }
    ),
    section('Local Structure 또는 Global Structure 준비',
      text('**“Internal Table 한 행으로 쓸 Global Structure가 이미 있나?”** 필요한 필드와 각 필드의 타입을 확인해요. 맞는 Structure가 있으면 그 이름을 `TYPE TABLE OF` 뒤에 쓰면 됩니다. 기존 Structure 안의 Data Element·Domain을 다시 만들 필요는 없어요. 여기서는 CUSTOMID·FLDATE를 담는 한 행 타입을 예로 들어요.', '**“맞는 Global Structure가 없네. 어디에 새로 준비할까?”** 현재 Report에서만 쓸 거면 Local Structure를 선언하고, 여러 Program에서 같은 타입을 쓰거나 과제에서 요구하면 SE11에서 Global Structure를 만듭니다.'),
      table(['선택', '어디에서 준비하나요?', '언제 선택하나요?'], [
        ['Local Structure', '현재 Report 선언부에서 `TYPES`', '현재 Program 안에서 사용할 한 행의 타입을 정의할 때'],
        ['Global Structure', '[[sap-tcode-reference|SE11]]의 ABAP Dictionary', '여러 Program에서 같은 타입을 사용하거나, 과제·Interface에서 Global 타입을 요구할 때']
      ]),
      text('**“새 Structure에 CUSTOMID 필드를 넣으려는데, 어떤 타입을 쓰지?”** 이제 필드 하나씩 내려가며 확인해요. Local Structure를 골랐어도 이미 있는 Global Data Element를 그대로 사용할 수 있어요.'),
      table(['지금 드는 질문', '있다면', '없다면'], [
        ['이 필드의 의미·타입에 맞는 [[bc430-02|Data Element]]가 있나?', '그 Data Element를 사용해요. 예: Local Structure의 `customid TYPE s_customer`, Global Structure의 Component Type에 `S_CUSTOMER`.', '공통 의미·Field Label을 가진 타입이 필요하면 SE11에서 Data Element를 새로 준비해요.'],
        ['새 Data Element에 연결할 [[bc430-02|Domain]]이 있나?', '필요한 Data Type·길이·소수 자릿수·값 범위가 맞는 Domain을 연결해요. 이름이 비슷하다는 이유만으로 고르지 않아요.', 'Domain에서 필요한 기술 속성을 새로 정의하고 Activate한 뒤 Data Element에 연결해요.'],
        ['Data Element나 Domain을 꼭 새로 만들어야 하나?', '공통 정의가 필요한 경우에는 위 과정을 따라가요.', 'Local Structure는 `fldate TYPE d`처럼 직접 타입을 지정하거나 기존 필드의 타입 `TYPE sbook-fldate`를 참조할 수 있어요. Data Element 자체도 Domain 없이 Built-in Type을 직접 지정할 수 있어요.']
      ]),
      { type: 'callout', style: 'point', title: '찾아가는 순서와 실제로 준비하는 순서를 구분해요', body: '**필요한 것을 찾을 때:** Internal Table → Structure → 필드의 Data Element → Domain. **새 Domain까지 필요했다면 준비할 때:** Domain을 만들고 Activate → Data Element에서 Domain을 연결하고 Activate → Structure의 필드에 Data Element를 지정 → Report에서 Internal Table 선언. 이미 있는 객체를 찾으면 그 객체를 재사용하고 더 아래 객체를 새로 만들지 않아도 돼요. Global Structure는 SE11에서 Activate하고, Local Structure는 Report의 `TYPES`로 선언해요.' },
      text('**Report에서 `TYPES`로 정의하는 Local Type과 SE11에서 만드는 Data Element·Domain 객체는 달라요.** Report에서 `TYPE c`나 `TYPE d`를 썼다고 ABAP Dictionary에 Data Element·Domain이 새로 생기는 것은 아니에요. 자세한 생성 절차는 [[bc430-02|SE11에서 Domain 조회 · 만드는 법]]과 [[bc430-02|SE11에서 Data Element 조회 · 만드는 법]]에서 확인하세요.'),
      code('Internal Table 만들기 · Local Structure', `TYPES: BEGIN OF ts_data,
         customid TYPE sbook-customid,
         fldate   TYPE sbook-fldate,
       END OF ts_data.`),
      text('`ts_data`는 타입 이름이에요. 아직 데이터를 담는 변수는 만들지 않았어요. CUSTOMID와 FLDATE의 타입은 각각 SBOOK의 해당 필드 타입을 참조해요.'),
      {
        type: 'practice', title: 'Global Structure를 선택했다면 SE11에서 만들기', steps: [
          { step: '1', action: 'Data type 선택 → 이름 입력 → Create', detail: '`ZS_BOOKING_F##`처럼 수업 네이밍 규칙에 맞는 이름을 입력하고 Structure를 선택해요. ##은 본인 번호로 바꾸세요.' },
          { step: '2', action: 'Short Description과 Components 입력', detail: 'SE11에서 SBOOK을 Display해 원본 필드의 Data Element를 확인하고 재사용하세요. 이 예제는 Component CUSTOMID에 S_CUSTOMER, 다음 Component FLDATE에 S_DATE를 사용해요. SELECT와 같은 CUSTOMID → FLDATE 순서로 배치하세요.' },
          { step: '3', action: 'Save → Check → Activate', detail: '수업에서 정한 Package에 저장하고 필요한 Change Request를 지정해요. Enhancement Category를 요구하면 수업 기준에 맞게 설정하세요. 오류를 수정하고 Activate한 다음 Report에서 타입으로 참조해요.' }
        ]
      },
      text('이 준비는 **Program을 작성하는 단계**에서 해요. `INITIALIZATION`이나 `LOOP` 실행 중에 SE11 Structure를 만드는 것이 아니에요. Structure 설정은 [[bc430-02|Structure — 종류(Flat · Deep)와 .INCLUDE]], Package·Change Request는 [[unit-02|ABAP Workbench]]에서 더 볼 수 있어요.')
    ),
    section('Internal Table과 Work Area 선언',
      text('**Local / Global 중 선택한 한쪽 코드만** 사용하세요. 둘 다 같은 `gt_data`·`gs_data` 이름을 쓰므로 한 Program에 동시에 넣지 않아요.'),
      code('Internal Table 만들기 · Local 타입으로 변수 선언', `DATA gt_data TYPE TABLE OF ts_data.
DATA gs_data LIKE LINE OF gt_data.`),
      code('Internal Table 만들기 · Global 타입으로 변수 선언', `DATA gt_data TYPE TABLE OF zs_booking_f##.
DATA gs_data LIKE LINE OF gt_data.`),
      table(['선언', '이렇게 읽어요'], [
        ['<code>TYPE <mark class="declaration-modifier">TABLE OF</mark> ts_data</code>', 'ts_data를 **한 행 타입**으로 쓰는 Internal Table을 만들어요.'],
        ['<code>LIKE <mark class="declaration-modifier">LINE OF</mark> gt_data</code>', '이미 선언한 gt_data의 **한 행과 같은 타입**으로 별도 Work Area를 만들어요. 실제 행의 값을 가져오는 문장은 아니에요.']
      ]),
      text('`TYPE TABLE OF`는 여기서 STANDARD TABLE을 만들어요. 같은 고객·날짜의 예약이 여러 건이어도 행을 모두 담을 수 있어요. 이미 준비한 **Table Type**을 쓰는 경우에는 `DATA gt_data TYPE tt_data.`처럼 TYPE만 써요. TYPE·LIKE와 TABLE OF·LINE OF를 고르는 기준은 [[unit-05|Internal Table 타입과 변수 선언]]에서 비교해 보세요.')
    ),
    section('조회해서 채우고 확인하기',
      text('위에서 타입과 `gt_data`·`gs_data`를 먼저 선언한 뒤, 아래 검색조건과 실행부를 넣어요. **이 예제는 비행일을 한 해의 1월 1일~12월 31일로 입력하는 전제**예요. 예를 들어 2026년이면 20260101~20261231로 조회하세요. 날짜를 비우거나 여러 해를 선택하면 그 범위의 예약도 합쳐지므로, 연도별 결과가 필요하다면 연도 구분도 추가해야 해요.'),
      code('Internal Table 만들기 · 예약 조회와 한 행 읽기', `*선언부: gs_data를 먼저 선언한 뒤 검색조건을 선언
SELECT-OPTIONS: so_id   FOR gs_data-customid,
                so_date FOR gs_data-fldate.

START-OF-SELECTION.
  SELECT customid fldate
    INTO TABLE gt_data
    FROM sbook
    WHERE customid IN so_id
      AND fldate   IN so_date
      AND cancelled = space.

  LOOP AT gt_data INTO gs_data.
    WRITE: / gs_data-customid, gs_data-fldate.
  ENDLOOP.`),
      text('**INTO TABLE은 여기서 칼럼 순서대로 받아요.** SELECT의 CUSTOMID → FLDATE와 Structure의 필드 순서·타입을 맞추세요. 이름으로 받는 방법은 [[unit-06|INTO CORRESPONDING FIELDS OF TABLE]]에서 비교할 수 있어요.', '**확인할 것:** SELECT 뒤에 gt_data에 조건에 맞는 예약 행이 들어갔는지, LOOP 안에서 gs_data에 한 행의 CUSTOMID·FLDATE가 들어오는지 디버거로 확인하세요. **SELECT가 gs_data까지 채우지는 않아요.** gs_data에는 LOOP ... INTO에서 한 행씩 들어와요. 조회 결과가 0행이면 LOOP는 실행되지 않아요. 같은 고객·비행일에 예약이 여러 건일 수 있으므로, 건수를 세는 이 예제에서는 `DISTINCT`로 행을 합치지 않아요.'),
      { type: 'callout', style: 'tip', title: '여기까지가 계산 재료를 담는 과정이에요', body: `이제 \`gt_data\`에 예약 원본이 들어 있어요. 다음은 ${thinkingGuideLink('data-calculation', '데이터 계산 · Decision Tree')}에서 고객별 전체·분기별 건수를 만들고 \`gs_output\` → \`gt_output\`에 넣는 과정이에요. 입력 조건을 WHERE에 연결하는 기준은 ${thinkingGuideLink('selection-conditions', '검색조건 · Decision Tree')}, 전체 실행 순서는 ${thinkingGuideLink('flow', 'Report 구조별 사고 프로세스')}에서 이어집니다.` },
      text('관련 문법은 [[unit-05|Internal Table 타입과 변수 선언]] · [[unit-06|SELECT 기본 구조와 호스트 변수]] · [[abap-sql-guide|ABAP SQL 가이드]], 실습 Program은 [[sap-gui-programs|SAP GUI 프로그램 정리표]], 교재 Lesson은 [[abap-textbook|교재 목차]]에서 확인하세요.')
    ),
  ];
  const calculationColumnsSection = section('계산용 Internal Table의 칼럼 고르기',
      text('**출력 칼럼의 값을 어디서 구할지 정했다면, 계산용 테이블을 선언·SELECT하기 전에** 이 과정을 거쳐요. 여기서는 출력용 테이블 `gt_output`에 고객별 전체·분기별 예약 건수를 보여 주려고 해요. 계산용 테이블 `gt_data`에는 선택한 한 해의 SBOOK 예약 원본을 담고, **한 행 = 예약 한 건**으로 정해요.', '“계산용”은 ABAP에 정해진 Table 종류가 아니라 **이 Program에서 맡긴 역할**이에요. 원본 예약을 담을 수도 있고 DB에서 미리 센 건수를 담을 수도 있어요. **한 행의 의미에 따라 필요한 칼럼이 달라집니다.** 이 설계는 Program을 작성할 때 하며, 실행 중 LOOP 안에서 타입을 정하는 작업이 아니에요.'),
      table(['단계', '스스로 할 질문', '이 예제에서 고르는 값'], [
        ['1. 출력 칼럼', '출력용 테이블 gt_output에 무엇을 보여 줄까?', '고객 ID·이름·전체 건수·1~4분기 건수'],
        ['2. 값의 출처', 'DB에서 바로 가져올 값과 계산할 값은?', 'ID·이름은 `SCUSTOM`, 예약 건수는 `SBOOK`의 예약 행을 세어서 만들어요.'],
        ['3. 연결 키', '계산용 테이블의 예약이 출력할 어느 고객 것인지 알려면?', '`SBOOK-CUSTOMID`가 필요해요. 출력 고객의 `SCUSTOM-ID`와 연결할 키예요.'],
        ['4. 계산 재료', '계산용 테이블의 예약이 어느 분기인지 알려면?', '비행일 기준이므로 `SBOOK-FLDATE`가 필요해요. 예약을 접수한 날짜 기준이라면 `ORDER_DATE`를 골라요.'],
        ['5. 필요 없는 칼럼', '계산용 테이블을 조회한 뒤 LOOP에서 쓰지 않는 칼럼도 넣었나?', '취소 예약을 제외하려고 DB의 `WHERE cancelled = space`에서만 거른다면, `CANCELLED`는 `gt_data`에 넣지 않아도 돼요. 위 집계 예제는 취소 예약을 포함하고, Internal Table 만들기의 조회 예제는 제외해요.']
      ]),
      { type: 'callout', style: 'tip', title: '이 예제의 계산용 칼럼은 CUSTOMID · FLDATE', body: '**CUSTOMID = 누구의 예약인지 / FLDATE = 어느 분기인지.** 예약 한 건당 한 행을 받아서 세면 되므로, 전체 건수·분기별 건수는 출력 Work Area `gs_output`에서 누적해요. **출력 칼럼을 계산용 Internal Table에 전부 복제할 필요는 없어요.**' },
      table(['계산용 테이블 gt_data 한 행의 의미', '필요한 칼럼 예시', 'LOOP에서 할 일'], [
        ['예약 한 건', '`customid` · `fldate`', '고객·분기를 확인하고 1씩 더해요. 이 페이지에서 만드는 방식이에요.'],
        ['고객별·비행일별로 DB에서 미리 센 건수', '`customid` · `fldate` · `bookcnt`', '[[unit-06|GROUP BY]]로 집계한 `bookcnt`를 해당 고객·분기에 더해요.'],
        ['고객별 전체 건수만 DB에서 미리 센 결과', '`customid` · `bookcnt`', '전체 건수에는 쓸 수 있지만 **날짜별 구분이 없어 분기별 건수는 계산할 수 없어요.**']
      ]),
      text('**WHERE는 어떤 행을 가져올지, SELECT 뒤의 필드 목록은 어떤 칼럼을 가져올지 정해요.** WHERE에서만 쓰는 필드가 반드시 SELECT 목록에도 있어야 하는 것은 아니에요. 반대로 DB에서 거른 필드라도 이후 분기 판단에 쓰는 FLDATE는 가져와야 해요.',
        `예약 0건인 고객도 보여 주려면 \`SCUSTOM\`에서 고객 목록을 준비한 뒤 고객마다 예약 목록을 찾아 세세요. 예약 목록 \`gt_data\`만 LOOP하면 예약 없는 고객은 나오지 않아요. 실제 예약 건수 누적 코드는 ${thinkingGuideLink('data-calculation', '데이터 계산 · Decision Tree')}의 예제에서 이어서 볼 수 있어요.`)
    );
  tableBuildSections.forEach(sec => { sec.tab = 'build-table'; });
  docs['abap-thinking-flow'].sections.splice(1, 0, ...tableBuildSections);
  for (const id of ['unit-05', 'unit-06', 'bc430-02']) {
    docs[id].sections.find(sec => sec.title === '관련 문서').blocks[0].paragraphs.push(
      '[[abap-thinking-flow|Internal Table 만들기]]에서 Internal Table → 필요한 Structure → 필드의 Data Element → Domain을 거슬러 찾고, 없는 타입만 준비해 선언하는 과정을 볼 수 있어요.'
    );
  }
  docs['abap-thinking-flow'].sections.push({
    tab: 'decision-tree',
    title: '데이터 삽입 · Decision Tree',
    blocks: [
      text('**필요한 칼럼(값)이 DB Table에 있는지** 먼저 확인해요. 고객 이름처럼 원본 값이 있으면 SELECT로 가져오고, 여러 DB Table에 나뉘어 있으면 JOIN으로 연결해요. 고객별 총 Mileage처럼 원본에 없는 결과는 ' + thinkingGuideLink('data-calculation', '데이터 계산 · Decision Tree') + '에서 만드는 방법을 고르세요.'),
      text('DB Table 자체에 새 행을 저장하려면 [[bc414-01|INSERT로 DB Table에 한 행 또는 여러 행 추가하기]]를 보세요.'),
      { type: 'widget', widgetId: 'abap-decision-tree' },
      { type: 'subheading', text: '원본 조회 → 검색조건 → 데이터 계산 → 출력' },
      { type: 'flow', steps: [
        { title: '원본 조회', desc: '어느 DB Table의 어떤 칼럼을 가져올지 정하고, [[unit-06|SELECT]]·JOIN을 먼저 구성해요.' },
        { title: '검색조건', desc: '어떤 입력을 받았는지 확인하고 앞에서 만든 SELECT에 WHERE를 붙여요. ' + thinkingGuideLink('selection-conditions', '검색조건 · Decision Tree') },
        { title: '데이터 계산', desc: '가져온 원본으로 총 Mileage·등급 등 새 결과를 만들고 출력용 `gt_output`에 담아요. ' + thinkingGuideLink('data-calculation', '데이터 계산 · Decision Tree') },
        { title: '결과 조건 확인 후 출력', desc: '“총 Mileage 10만 이상”은 합계가 완성된 뒤 비교해요. 남은 결과를 [[exam-2026-12-01|CL_SALV_TABLE]]로 보여 줘요.' }
      ] },
      { type: 'callout', style: 'tip', title: '원본 조회를 구성한 뒤 검색조건을 붙여요', body: '위 도식은 **코드를 생각하고 작성하는 순서**예요. 실행할 때는 WHERE를 붙인 SELECT가 조건에 맞는 원본만 가져와요. **고객 ID·예약일·취소 여부**는 이 WHERE에 넣고, **고객별 총 Mileage·계산한 등급**은 결과를 만든 뒤 비교해요. SQL로 직접 집계하면 GROUP BY·HAVING을 사용할 수도 있어요. ' + thinkingGuideLink('selection-conditions', '검색조건을 어디에서 적용할까?') + '에서 비교하세요.' },
      text('조회한 값이 그대로 최종 결과라면 **SELECT → gt_output → ALV**로 끝낼 수 있어요. 계산용 테이블과 계산 단계를 항상 추가할 필요는 없어요. SQL 구문은 [[abap-sql-guide|ABAP SQL 가이드]], 원본 Table과 JOIN은 [[unit-06|Data Modeling and Data Retrieval]]에서 이어집니다.')
    ]
  }, {
    tab: 'data-calculation',
    title: '데이터 계산 · Decision Tree',
    blocks: [
      text(thinkingGuideLink('decision-tree', '데이터 삽입 · Decision Tree') + '에서 **검색조건에 맞는 DB 원본**을 가져왔다면, 이제 원본에 없는 합계·점유율·등급 등을 만들어요. DB 집계로 끝낼 수 있는지는 ' + thinkingGuideLink('data-calculation', '데이터 계산 방법 고르기 · 1순위부터 확인') + '에서 먼저 확인하세요. 아래는 ABAP에서 조회한 행을 처리하는 예제예요.'),
      { type: 'callout', style: 'tip', title: '행을 읽고 계산할 때 Work Area가 등장해요', body: '**계산용 gt_data → 한 행을 gs_data에 읽기 → 필요한 값을 계산 → 출력용 gt_output에 결과 담기** 순서로 생각해요. gs_data는 계산용 행을 담는 Work Area, gs_output은 출력용 행을 담는 Work Area예요. INTO로 읽은 Work Area만 수정해도 원래 Table이 자동으로 바뀌지는 않아요. ' + thinkingGuideLink('data-calculation', 'GS_DATA 사용 방식 · 읽기와 수정 반영') + '에서 MODIFY·APPEND·COLLECT의 대상을 구분하세요.' },
      text(`실행할 때는 **검색조건 → SELECT WHERE → 계산 → 결과 조건 확인 → 출력** 순서예요. 다만 코드를 작성할 때는 계산에 필요한 원본 칼럼을 SELECT 전에 정해야 해요. ${thinkingGuideLink('data-calculation', '계산용 Internal Table의 칼럼 고르기')}에서 미리 확인하고, 가져온 값을 다시 조회하지 않고 사용하세요.`),
      { type: 'widget', widgetId: 'abap-calculation-tree' }
    ]
  }, {
    ...calculationColumnsSection, tab: 'data-calculation'
  }, {
    tab: 'data-calculation',
    title: 'Function Module 계산 · 타입 확인과 변수 선언',
    blocks: [
      text('**“이 값은 Function Module로 계산해야겠네. 무엇을 보내고 무엇으로 받아야 하지?”** 계산용 테이블에 필요한 입력 칼럼과 결과를 받을 변수를 선언하기 전에, Function Module에 들어가 Interface를 먼저 확인해요. **EXPORTING·IMPORTING은 전달 방향이고, 단일 값·Structure·Internal Table 여부는 타입으로 판단해요.**'),
      { type: 'flow', steps: [
        { title: 'Pattern으로 찾기', desc: 'Program Editor → Pattern → CALL FUNCTION → 이름 입력 또는 F4 검색. 호출문을 넣어요.' },
        { title: 'Interface 열기', desc: 'Function Module 이름 더블클릭 또는 [[sap-tcode-reference|SE37]] → Display. Parameter의 방향·Typing·Associated Type을 확인해요.' },
        { title: '헷갈리면 테스트', desc: 'UNIT_CONVERSION_SIMPLE 같은 계산용 Function Module은 Test/Execute(F8)에서 실습값을 넣고 실행해 OUTPUT·Exceptions를 확인해요.' },
        { title: '변수 선언 후 연결', desc: '확인한 타입에 맞는 변수·Work Area·Internal Table을 선언해 호출문의 = 오른쪽에 연결하고, 호출 결과를 출력 Work Area에 넣어요.' }
      ] },
      table(['Interface에서 확인한 타입', 'Report에 무엇을 준비하나요?', '확인할 것'], [
        ['Elementary Type 또는 Data Element', '한 값을 담는 변수', '숫자·문자·날짜 등 타입, 길이, 소수 자릿수를 확인해요. 변환 결과가 소수라면 무조건 TYPE i로 선언하지 않아요.'],
        ['Structure', '그 Structure 타입의 Work Area', '반환된 Work Area의 필요한 필드를 gs_output의 출력 필드로 옮겨요.'],
        ['Table Type', '그 Table Type의 Internal Table', '`TYPE` 뒤에 확인한 Table Type 이름을 써요. Table Type에 다시 TABLE OF를 붙이지 않아요. 반환 행을 읽을 Work Area는 LIKE LINE OF로 준비해요.'],
        ['Generic 타입', '문서에서 허용하는 구체 타입의 변수', 'ANY 등의 Generic 타입은 그대로 DATA 변수의 완전한 타입으로 선언하지 않아요. 기능 설명·입출력 요구사항·테스트로 적절한 구체 타입을 정해요.']
      ]),
      text('**마일 변환 예제:** 계산용 테이블 `gt_routes`에는 `DISTANCE`·`DISTID`와 출력에 함께 넣을 `CARRID`·`CONNID`를 준비해요. Function Module의 OUTPUT을 받을 `gv_miles`는 예제에서 소수점 3자리 숫자로 선언하고, 호출 성공 후 `gs_output-miles`에 넣어요. 이 변수 선언은 LOOP 실행 전에 Program 선언부에 쓰고, 각 노선의 실제 변환은 LOOP 안에서 해요.', 'SE37의 Import에 보낼 값은 호출문에서 `EXPORTING`, Export에서 받을 값은 `IMPORTING`에 연결해요. **Pattern이 넣어 주는 것은 호출문 틀이며, 내 변수 선언과 입력값 준비까지 자동으로 해 주지는 않아요.** 방향별 표·TABLES Parameter의 행 타입 확인·단계별 테스트는 [[unit-04|호출자와 함수의 방향]]에서 이어서 볼 수 있어요.')
    ]
  }, {
    tab: 'data-calculation',
    title: '언제, 어디서 처리할까?',
    blocks: [
      {
        type: 'callout', style: 'tip', title: '언제, 어디서 처리할까?',
        body: '**Selection Screen 표시 전에 필요한가? → 출력할 모든 행이 같은 참조 목록을 쓰는가? → 현재 Work Area의 값에 따라 결과가 달라지는가?** 순서로 보세요. ‘한 번만 실행한다’는 이유로 INITIALIZATION에 넣는 것은 아니에요. INITIALIZATION에서는 Selection Screen의 기본값이나 입력 조건과 무관한 공통 Internal Table을 준비할 수 있어요. 사용자가 입력한 조건에 따른 DB 조회·가공은 START-OF-SELECTION에서 시작해요. 코드에 맞는 이름을 붙일 때도 ‘공통 Internal Table에 코드·설명 목록 준비’와 ‘현재 Work Area의 코드에 맞는 설명을 찾아 출력 필드에 대입’으로 나누세요. [[exam-2026-12-01|11/30 Exam 1-1]]의 GET_DOMAIN_VALUES와 READ TABLE이 그 예입니다.'
      },
      table(['무슨 작업인가요?', '어디에 두나요?', '항공 예제로 생각하기'], [
        ['입력하기 전에 기본값을 보여 주기', '[[unit-07|`INITIALIZATION`]]', 'Selection Screen이 열릴 때 `so_carr`에 기본 항공사 `LH`를 넣어 둬요. 사용자가 이후에 바꿀 수 있어요.'],
        ['입력한 조건에 맞는 원본 데이터 가져오기', '[[unit-07|`START-OF-SELECTION`]] · 메인 [[unit-05|`LOOP`]] 전', '사용자가 실행(F8)하면 `SPFLI`를 [[unit-06|`SELECT`]]해서 `gt_spfli`에 담아요. 이때 `WHERE carrid IN so_carr`로 입력한 조건을 적용해요.'],
        ['모든 행에서 같이 쓸 코드·설명 목록 준비하기', 'START-OF-SELECTION · 메인 LOOP 전, 한 번. 입력과 무관한 초기 준비라면 INITIALIZATION도 가능', '`SCARR`의 `CARRID`·`CARRNAME` 목록을 `gt_scarr`에 가져와요. 항공편마다 같은 목록을 다시 SELECT할 필요는 없어요. 11/30 답안은 INITIALIZATION에서 GET_DOMAIN_VALUES로 공통 설명 목록을 준비합니다. 어떤 목록이 필요한지가 입력 조건에 따라 달라지면 실행 후에 준비하세요.'],
        ['지금 행의 코드에 맞는 이름 찾기', '[[unit-05|`LOOP`]] 안에서 [[unit-05|`READ TABLE`]]', '`LOOP AT gt_spfli INTO gs_spfli.`로 항공편을 하나씩 읽어요. `READ TABLE gt_scarr INTO gs_scarr WITH KEY carrid = gs_spfli-carrid.`로 그 항공편의 이름을 찾고, 바로 `sy-subrc = 0`을 확인한 뒤 `gs_output-carrname`에 넣어요. 못 찾으면 해당 행의 이름은 비워 두거나 정한 기본값을 사용해요.'],
        ['지금 행의 값으로 계산·단위 변환하기', 'LOOP 안 · 각 행의 값을 읽은 뒤', '`gs_spfli`의 거리·단위는 항공편마다 달라요. 필요한 행마다 Function Module·Method에 값을 보내 변환하고, 반환 코드 확인 후 결과를 `gs_output`에 넣어요.'],
        ['완성된 결과를 한 번에 보여 주기', '메인 `ENDLOOP` 뒤', '모든 행의 이름·계산값을 `gt_output`에 채운 다음 [[exam-2026-12-01|`CL_SALV_TABLE`]]의 `FACTORY`로 연결하고 `DISPLAY`로 보여 줘요.']
      ]),
      text('DB에서 가져오는 방법은 [[unit-06|Data Modeling and Data Retrieval]] · [[abap-sql-guide|ABAP SQL 가이드]]에서 보세요. READ TABLE·LOOP·MODIFY·APPEND는 [[unit-05|Complex Data Objects]], Function Module·Method에 값을 보내고 받는 방법은 [[unit-04|Modularization Techniques in ABAP]]에 있어요.',
        'SE37 · SE24 사용법은 [[sap-tcode-reference|자주 쓰는 T-Code 모음]], 실습 Program 목록은 [[sap-gui-programs|SAP GUI 프로그램 정리표]]에서 찾을 수 있어요. 시험 복습은 [[basic-session-review|11/26 Basic Session]], 교재 페이지는 [[abap-textbook|교재 목차]]를 보세요.')
    ]
  });
  docs['abap-thinking-flow'].sections.push({
    tab: 'data-calculation',
    title: '데이터 계산 방법 고르기 · 1순위부터 확인',
    blocks: [
      text('출력에 필요한 값과 계산용 칼럼을 정했다면, **아래 1순위부터 먼저 검토해요.** 위 방법으로 요구한 결과를 만들기 어렵다면 다음 방법을 살펴봐요. 네 방법을 모두 순서대로 실행하거나, 언제나 위쪽 방법이 더 빠르다는 뜻은 아니에요. 한 Report에서 DB 조회는 1순위, 단위 변환 후 합산은 2순위, 등급 수정은 3순위처럼 조합할 수 있어요.'),
      { type: 'flow', caption: '데이터 계산 시 · 먼저 검토할 순서', steps: [
        { badge: '1순위', title: 'GROUP BY · SUM · COUNT', desc: 'DB에서 직접 집계할 수 있을 때' },
        { badge: '2순위', title: 'COLLECT', desc: 'ABAP에서 데이터를 가공한 후 Key별로 합산할 때' },
        { badge: '3순위', title: 'LOOP + MODIFY', desc: '복잡한 계산이나 개별 행 수정이 필요할 때' },
        { badge: '4순위', title: '중첩 LOOP', desc: '테이블 간 비교 및 복잡한 개별 처리가 필요할 때' }
      ] },
      table(['순위', '먼저 떠올릴 항공 예제', '적용 전에 확인해요'], [
        ['1 · [[unit-06|GROUP BY]] · SUM · COUNT', 'SBOOK에서 고객별 예약 수를 COUNT(*)로 세거나, 같은 통화·단위의 값을 SUM으로 합해요.', 'GROUP BY에는 묶을 기준을 넣어요. DB의 WHERE로 집계 재료를 고르고, 합계 조건은 HAVING으로 비교할 수 있어요. 원본 상세 행이 다른 계산에 필요하면 집계 결과만 조회해서는 부족할 수 있어요.'],
        ['2 · [[unit-05|COLLECT]]', '예약별 KM를 MI로 바꾼 뒤 고객별 Mileage·분기별 Mileage·건수를 합산해요.', '실제 Primary Key 전체가 같은 행을 묶고, Key가 아닌 필드는 모두 숫자형이어야 해요. DEFAULT KEY의 문자형 필드도 묶는 기준에 들어갈 수 있어요. 숫자 필드 중 합하면 안 되는 값이 있다면 그 행 타입을 그대로 쓰면 안 돼요.'],
        ['3 · [[unit-05|LOOP]] + [[unit-05|MODIFY]]', '고객별 합계로 Platinum·Diamond 등급을 정하고, gt_output의 grade·grade_txt를 반영해요.', '계산은 LOOP 안의 수식·IF·CASE·호출에서 해요. MODIFY는 Work Area의 계산값을 Table의 해당 행에 돌려놓을 뿐 자동 합산하지 않아요.'],
        ['4 · 중첩 [[unit-05|LOOP]]', '바깥 LOOP에서 고객 한 명을 읽고, 안쪽 LOOP에서 그 고객의 예약들을 하나씩 처리해요.', '안쪽 LOOP의 WHERE로 연결 키를 비교해요. 큰 STANDARD TABLE을 고객마다 다시 훑으면 느려질 수 있어요. 단순 조회·합산이면 JOIN·DB 집계·COLLECT나 알맞은 Table Key로 해결할 수 있는지 먼저 봐요.']
      ]),
      { type: 'callout', style: 'tip', title: '11/30 Exam 1-2는 2순위와 3순위를 연결해요', body: '예약별 [[unit-04|Function Module]]로 MI·분기를 구한 뒤 **COLLECT로 고객별 합산 → 합산이 끝난 gt_output을 LOOP → 등급을 계산하고 MODIFY**해요. 합산 중인 예약 한 건만 보고 최종 등급을 결정하지 않아요. [[exam-2026-11-30-2|11/30 Exam 1-2]]에서 원본 코드를 따라가세요.' },
      text('세 가지 집계 코드의 비교는 [[unit-07|SBOOK 흡연자·비흡연자 예약 건수 집계 3가지 방식 (Classic ABAP)]], 조건을 거는 시점은 ' + thinkingGuideLink('selection-conditions', '검색조건을 어디에서 적용할까?') + ', Work Area와 Table의 변경 관계는 아래 ' + thinkingGuideLink('data-calculation', 'GS_DATA 사용 방식 · 읽기와 수정 반영') + '으로 이어져요.')
    ]
  }, {
    tab: 'data-calculation',
    title: 'GS_DATA 사용 방식 · 읽기와 수정 반영',
    blocks: [
      { type: 'callout', style: 'tip', title: 'GT_DATA는 여러 행, GS_DATA는 현재 한 행의 복사본', body: '`LOOP AT gt_data INTO gs_data.` 또는 `READ TABLE gt_data INTO gs_data ...`는 Table의 한 행을 Work Area에 복사해요. **gs_data를 바꿔도 gt_data의 행은 자동으로 바뀌지 않아요.** 다음 행을 INTO로 읽으면 gs_data는 그 행의 값으로 바뀝니다. READ TABLE은 바로 sy-subrc = 0을 확인한 경우에만 읽은 값을 사용해요. 여기서는 INTO 방식만 비교해요.' },
      table(['먼저 할 질문', '선택할 방식', '바뀌는 곳'], [
        ['계산 결과를 출력에만 쓰나요?', 'Case 1 · gs_data는 읽고, gs_output에 계산 결과를 넣어요.', '출력용 gt_output. 계산용 gt_data는 그대로예요.'],
        ['계산 결과를 계산용 Table에 보관해서 나중에 다시 쓰나요?', 'Case 2 · gs_data를 바꾸고 MODIFY gt_data로 돌려놓아요.', '계산용 gt_data. gs_data만 바꾼 상태에서 끝내면 Table에는 남지 않아요.'],
        ['조회한 행이 이미 출력 모양과 같고 별도 계산 재료가 필요 없나요?', 'Case 3 · SELECT로 gt_output을 바로 채워요.', '출력용 gt_output. gt_data·gs_data를 반드시 만들 필요는 없어요.']
      ]),
      { type: 'subheading', text: 'Case 1 · GS_DATA는 읽고, 계산 결과는 GS_OUTPUT에 넣기' },
      { type: 'flow', steps: [
        { title: 'GT_DATA에서 한 행', desc: '예약 원본을 `LOOP AT ... INTO gs_data`로 읽어요.' },
        { title: 'GS_DATA → 계산', desc: '`distance`·`distid`를 Function Module에 보내 `gv_miles`로 MI 값을 받아요.' },
        { title: 'GS_OUTPUT에 대입', desc: '`gs_output-mileage = gv_miles`. 현재 예약의 출력 값이 돼요.' },
        { title: 'GT_OUTPUT에 반영', desc: '예약별 출력이면 APPEND, 고객별 합산이면 키·숫자 필드 조건을 확인해 COLLECT해요.' }
      ] },
      code('GS_DATA Case 1 · 출력 Work Area로 계산값 전달', `* 현재 예약을 읽고, MI 변환이 성공한 직후의 부분 코드
CLEAR gs_output.
MOVE-CORRESPONDING gs_data TO gs_output.
gs_output-mileage = gv_miles.
gs_output-distid = 'MI'.
* 분기 칸·book_cnt 등을 채운 뒤 COLLECT 또는 APPEND`),
      text('[[exam-2026-11-30-2|11/30 Exam 1-2]]가 이 방식이에요. 계산 재료인 `gs_data-distance`·`distid`는 읽고, 변환 결과·분기별 Mileage·건수는 `gs_output`에 채운 뒤 COLLECT해요. 원본 답안은 변환 결과를 `gs_output-mileage`로 직접 받아요. 위 부분 코드는 그 결과를 중간 변수 `gv_miles`로 받은 경우예요. 원본의 KM가 복사돼도 계산한 값의 단위는 MI로 맞춰요. **MODIFY gt_data를 할 필요는 없어요.**'),
      { type: 'subheading', text: 'Case 2 · GS_DATA를 계산한 뒤 GT_DATA에 돌려놓기' },
      { type: 'flow', steps: [
        { title: 'GT_DATA에서 한 행', desc: '원본 `distance`·`distid`와 계산값을 담을 `mileage` 칼럼을 준비해요.' },
        { title: 'GS_DATA를 계산', desc: 'MI 변환 성공 후 `gs_data-mileage`를 채워요. 아직 Work Area만 바뀌었어요.' },
        { title: 'MODIFY GT_DATA', desc: '현재 예약 행의 `mileage` 칼럼에 계산값을 반영해요.' },
        { title: '다음 처리에서 재사용', desc: '나중에 gt_data를 다시 읽어도 계산한 MI 값이 남아 있어요.' }
      ] },
      code('GS_DATA Case 2 · 계산값을 GT_DATA에 반영', `* LOOP AT gt_data INTO gs_data. 안에서
* 현재 예약의 MI 변환이 성공한 직후에 넣는 부분 코드
gs_data-mileage = gv_miles.
MODIFY gt_data FROM gs_data TRANSPORTING mileage.`),
      text('이 코드는 **현재 gt_data를 반복하는 LOOP 안**에 넣어요. INDEX를 생략한 MODIFY는 그 LOOP의 현재 행에 반영하므로, READ TABLE이 sy-tabix를 바꿨다는 이유로 `INDEX sy-tabix`를 덧붙이지 마세요. LOOP 밖에서 READ TABLE로 찾은 행을 수정하려면 찾은 직후 sy-subrc를 확인하고 행의 INDEX 또는 키를 별도로 지정해야 해요.',
        '**gt_data의 행 타입에 mileage 칼럼을 먼저 선언**해야 해요. `distance`·`distid`는 원본으로 남기고 MI 계산값을 별도 칼럼에 보관하면, 나중에 원본 단위를 다시 확인할 수 있어요. `MODIFY gt_data`는 Program 메모리의 Internal Table만 바꿔요. DB Table에 저장하는 경우는 [[bc414-01|Database Updates with ABAP Open SQL]]과 [[abap-sql-guide|DB 변경 문법]]을 참고하세요.'),
      { type: 'subheading', text: 'Case 3 · 조회 결과를 바로 GT_OUTPUT에 넣기' },
      { type: 'flow', steps: [
        { title: 'DB Table', desc: '예: SCARR의 항공사 코드·이름을 그대로 보여 줄 거예요.' },
        { title: 'SELECT → GT_OUTPUT', desc: '출력 행 타입에 맞춰 조회해 바로 담아요. 별도 계산용 Table은 필요 없어요.' },
        { title: '필요하면 GS_OUTPUT 수정', desc: '현재 출력 행을 바꾸면 MODIFY gt_output으로 반영하고 ALV로 보여 줘요.' }
      ] },
      { type: 'callout', style: 'point', title: '어느 Table의 행을 바꿨는지 따라가세요', body: '**gt_data → gs_data → MODIFY gt_data**는 계산용 행 수정이에요. **gt_data → gs_data → gs_output → APPEND/COLLECT gt_output**은 출력용 결과 만들기예요. **gt_output → gs_output → MODIFY gt_output**은 이미 만든 출력 행 수정이에요. 이름 자체에 특별한 기능은 없으며, INTO·대입·MODIFY의 대상을 따라가면 돼요.' },
      text('이 차이는 필터 위치에도 영향을 줘요. Case 2에서는 **gt_data 각 행의 mileage**가 예약별 MI이므로 이 값으로 예약을 고를 수 있지만, **고객별 총 Mileage 조건은 고객별 합계를 만든 뒤** 적용해야 해요. ' + thinkingGuideLink('selection-conditions', '검색조건을 어디에서 적용할까?') + '에서 집계 전·후를 비교하세요. Work Area와 Table의 관계는 ' + thinkingGuideLink('overview', 'Internal Table 구조') + ', 구문은 [[unit-05|행 추가·조회·수정·삭제]], 변환 호출 준비는 ' + thinkingGuideLink('data-calculation', 'Function Module 계산 · 타입 확인과 변수 선언') + '으로 이어집니다.')
    ]
  }, {
    tab: 'selection-conditions',
    title: '검색조건 · Decision Tree',
    blocks: [
      text('**어떤 입력을 받았나요?** 먼저 선언부에서 PARAMETERS·SELECT-OPTIONS·Radio Button을 구분해요. 그다음 입력값의 의미와 DB 필드를 비교해서, 앞에서 구성한 SELECT에 붙일 WHERE 조건을 정해요. PARAMETERS 값 하나는 `=` 또는 LIKE, SELECT-OPTIONS 조건 목록은 IN, Radio Button은 선택한 값을 DB 코드 조건으로 바꾸는 흐름으로 따라가세요.'),
      { type: 'widget', widgetId: 'abap-selection-tree' },
      text('입력 검사에서는 [[unit-07|SELECT-OPTIONS 입력 검사 · 첫 행과 전체 조건]]을 먼저 구분하세요. INDEX 1은 첫 조건만 읽으며, 입력 조건 전체가 옳다는 뜻은 아니에요. 입력 항목은 [[unit-07|Classic ABAP Reports]]의 Selection Screen, WHERE 비교는 [[abap-sql-guide|ABAP SQL 가이드]] · [[unit-06|Data Modeling and Data Retrieval]]에서 이어서 보세요. READ TABLE과 sy-subrc는 [[unit-05|Complex Data Objects]], 필드의 Data Element·Domain은 [[bc430-02|ABAP Dictionary Data Types]]와 연결됩니다.',
        '문제 풀이 점검은 [[basic-session-review|11/26 Basic Session]], 실습 Program은 [[sap-gui-programs|SAP GUI 프로그램 정리표]], SE38·Selection Texts는 [[sap-tcode-reference|자주 쓰는 T-Code 모음]] · [[sap-gui-shortcuts|단축키 모음]], 교재 페이지는 [[abap-textbook|교재 목차]]에서 찾으세요.')
    ]
  }, {
    tab: 'selection-conditions',
    title: '검색조건을 어디에서 적용할까?',
    blocks: [
      { type: 'callout', style: 'tip', title: '합계에 넣을 예약을 고르나요, 합계가 나온 고객을 고르나요?', body: '테이블 이름보다 **조건이 뜻하는 대상과 계산 시점**을 먼저 보세요. “이 기간의 예약만 합산”은 계산 재료를 거르는 조건이고, “총 Mileage가 1,000 이상인 고객만 표시”는 계산이 끝난 고객을 고르는 조건이에요. 계산용 `gt_data`와 출력용 `gt_output`은 Program에서 맡긴 역할이며, SQL이나 ABAP의 고정된 종류가 아니에요.' },
      { type: 'flow', steps: [
        { title: '무엇을 고르나요?', desc: '계산에 포함할 예약인가요? 완성된 고객별 합계·등급인가요?' },
        { title: '비교할 값이 어디 있나요?', desc: 'DB 원본 / gt_data에 조회한 행·계산한 칼럼 / gt_output의 완성된 합계 중에서 찾아요.' },
        { title: '해당 시점에 적용', desc: 'SELECT WHERE / LOOP AT ... WHERE / 집계 후 결과 필터 중에서 골라요. 셋을 무조건 모두 쓰는 것은 아니에요.' }
      ] },
      table(['조건의 의미', '어디에 적용하나요?', '코드로 떠올리기'], [
        ['조회할 고객의 ID·이름 범위', 'SCUSTOM 조회 또는 예약 JOIN의 고객 조건. 이후 계산할 고객 범위를 먼저 줄여요.', '`WHERE a~id IN so_id` · `AND a~name LIKE gv_name`'],
        ['합계에 넣을 예약의 날짜·취소 여부', 'SBOOK을 조회해 계산용 gt_data에 담기 전. DB에서 비교할 수 있고 다른 계산에도 제외할 예약이면 먼저 거르는 편이 좋아요.', '`WHERE b~fldate IN so_fdt AND b~cancelled <> \'X\'`'],
        ['이미 가져온 예약 중 현재 고객의 예약만 계산', '계산용 gt_data를 반복할 때. 다른 고객의 예약 행은 Table에 그대로 남아요.', '`LOOP AT gt_data INTO gs_data WHERE id = gs_output-id.`'],
        ['Function Module로 계산해 둔 예약별 MI 조건', '예약별 MI가 gt_data에 반영된 뒤. 아직 KM 원본인 distance와 MI 기준값을 비교하지 않아요.', thinkingGuideLink('data-calculation', 'GS_DATA 사용 방식 · 읽기와 수정 반영') + '의 Case 2 → `LOOP ... WHERE mileage >= pa_mile`'],
        ['고객별 총 Mileage·예약 건수·계산된 등급', '모든 대상 예약을 집계하고 등급까지 계산한 출력용 gt_output. 이 Report에서 처음 만드는 결과라면 계산 전에 비교할 수 없어요.', '`DELETE gt_output WHERE book_cnt < pa_cnt.` → 남은 결과를 ALV로 표시']
      ]),
      text('**여기서는 ABAP LOOP로 합계를 만드는 과정을 기준으로 설명해요.** SQL에서 GROUP BY로 먼저 집계한다면 합계 조건은 HAVING에 둘 수도 있어요. 핵심은 이름이 gt_data냐 gt_output이냐가 아니라 **원하는 합계가 완성된 뒤 그 합계와 비교하는 것**이에요.',
        '이미 조회한 Table에서 `LOOP ... WHERE`는 이번 LOOP의 처리 대상만 고릅니다. 모든 예약을 다시 쓸 필요가 있으면 원본을 지우지 않고 이런 방식으로 고를 수 있어요. 반면 DB에서 처음부터 제외한 행은 gt_data에 없으므로, 나중에 전체 합계를 내야 한다면 조회 범위부터 다시 생각해야 해요.'),
      { type: 'compare', items: [
        { title: '예약을 먼저 거르면 합계가 달라져요', points: ['고객 A의 예약별 Mileage는 600MI + 600MI예요.', '예약마다 1,000MI 이상만 고르면 두 예약 모두 빠져요.', '“총 Mileage 1,000 이상”이라는 요구와는 다른 결과예요.'] },
        { title: '고객 합계를 먼저 만든 뒤 고르기', points: ['고객 A의 총 Mileage는 1,200MI예요.', '완성된 gt_output에서 고객 A 행의 mileage가 1,000 이상인지 확인해요.', '고객 A는 표시 대상에 포함돼요.'] }
      ] },
      { type: 'subheading', text: '예제 · 기간 내 예약을 센 뒤, 예약 2건 이상인 고객만 표시' },
      code('검색조건 위치 · DB에서 계산 재료 조회', `* so_id: 고객 ID 조건 / so_fdt: 비행일 조건
* gt_data의 한 행: id · fldate (예약 한 건)
SELECT a~id b~fldate
  FROM scustom AS a
  INNER JOIN sbook AS b ON a~id = b~customid
  INTO CORRESPONDING FIELDS OF TABLE gt_data
  WHERE a~id IN so_id
    AND b~fldate IN so_fdt
    AND b~cancelled <> 'X'.`),
      code('검색조건 위치 · 계산용 행 반복 후 출력용 결과 필터', `* gt_output에는 SCUSTOM에서 가져온 고객별 행이 있어요.
* pa_cnt는 선언부에서 PARAMETERS pa_cnt TYPE i DEFAULT 2.
LOOP AT gt_output INTO gs_output.
  CLEAR gs_output-book_cnt.

  LOOP AT gt_data INTO gs_data WHERE id = gs_output-id.
    ADD 1 TO gs_output-book_cnt.
  ENDLOOP.

  MODIFY gt_output FROM gs_output TRANSPORTING book_cnt.
ENDLOOP.

* 고객별 합계가 완성된 다음, 기준 미만의 출력 행을 제외해요.
DELETE gt_output WHERE book_cnt < pa_cnt.
* 이제 남은 gt_output을 CL_SALV_TABLE로 보여 줘요.`),
      table(['처리 단계', '고객 A', '고객 B', '고객 C'], [
        ['SCUSTOM에서 준비한 출력 고객 목록', '있음', '있음', '있음'],
        ['날짜·취소 조건을 적용한 gt_data의 예약 수', '2건', '1건', '0건'],
        ['고객별 LOOP가 끝난 gt_output 각 행의 book_cnt', '2', '1', '0'],
        ['pa_cnt = 2를 적용한 최종 출력', '표시', '제외', '제외']
      ]),
      { type: 'callout', style: 'point', title: '예약 0건인 고객도 보여 줘야 한다면', body: '위 예제는 고객 목록을 따로 준비하므로 집계가 끝날 때까지 C도 0건으로 남아요. **마지막 최소 건수 필터를 적용할지는 문제의 요구**예요. “모든 고객 표시”라면 그 필터를 넣지 않아요. [[exam-2026-11-30-2|11/30 Exam 1-2]]처럼 예약 INNER JOIN 결과만 COLLECT하면 처음부터 예약 없는 고객의 출력 행이 생기지 않으므로 별도 고객 목록이 필요해요.' },
      text('`DELETE gt_output WHERE ...`는 **Program 메모리의 결과 행을 없애며 DB Table을 삭제하지 않아요.** 제거한 결과도 다시 필요하다면 별도 표시용 Table을 만들거나 ALV Filter를 사용하세요. ALV Filter는 표시 대상을 고르는 기능이며 원본 예약으로부터 고객별 합계를 다시 계산하지 않아요.',
        '날짜·취소 조건을 입력값과 비교하는 방법은 위 **검색조건 · Decision Tree**에서 고르세요. Table의 계산값을 어디에 남기는지는 ' + thinkingGuideLink('data-calculation', 'GS_DATA 사용 방식 · 읽기와 수정 반영') + ', 원본 조회는 [[unit-06|WHERE 조건과 NULL]], 반복·수정은 [[unit-05|행 추가·조회·수정·삭제]], 집계는 [[exam-2026-11-30-2|COLLECT가 실제로 더하는 모습을 따라가요]]에서 연결해 볼 수 있어요.')
    ]

  });
  for (const id of ['unit-06', 'unit-07']) {
    docs[id].sections.find(sec => sec.title === '관련 문서').blocks[0].paragraphs.push(
      '[[abap-thinking-flow|Report Program 사고 흐름]]의 검색조건에서 PARAMETERS·SELECT-OPTIONS·NO-EXTENSION·Radio Button을 WHERE에 연결하는 Decision Tree와 구문법 예제를 볼 수 있어요.'
    );
  }
  for (const id of ['unit-05', 'unit-06', 'unit-07']) {
    docs[id].sections.find(sec => sec.title === '관련 문서').blocks[0].paragraphs.push(
      '[[abap-thinking-flow|검색조건을 어디에서 적용할까?]]에서 DB 조회·계산용 행 반복·출력용 합계 필터를 구분하고, [[abap-thinking-flow|GS_DATA 사용 방식 · 읽기와 수정 반영]]에서 Work Area의 변경을 어느 Table에 돌려놓는지 비교하세요.'
    );
  }
  docs['unit-07'].sections.find(sec => sec.title === 'Report 처리 순서').blocks.push(text(
    'INITIALIZATION에 둘지, START-OF-SELECTION의 LOOP 전·안·뒤에 둘지 헷갈린다면 [[abap-thinking-flow|언제, 어디서 처리할까?]]에서 SCARR 목록 준비와 항공편별 이름 찾기를 비교해 보세요.'
  ));
  const methodRelated = docs['unit-04'].sections.find(sec => sec.title === '관련 문서');
  methodRelated.blocks[0].paragraphs.push('[[abap-thinking-flow|Report Program 사고 흐름]]의 Decision Tree에서 Function Module·Method를 불러오고, 값을 보내고 받는 순서를 볼 수 있어요.');
  docs['sap-gui-programs'].sections.push(
    { tab: 'zbc400', ...related(['unit-02', 'unit-04', 'unit-05', 'unit-07', 'bc430-02', 'bc430-03', 'bc430-09', 'basic-session-review', 'abap-thinking-flow', 'abap-sql-guide', 'sap-tcode-reference']) },
    { tab: 'zbc410', ...related(['bc410-01', 'bc410-02', 'bc410-03', 'bc410-04', 'bc410-05', 'bc410-06', 'screen-program-structure', 'bc405-03', 'bc405-04', 'unit-02', 'unit-04', 'unit-05', 'unit-07', 'abap-thinking-flow', 'sap-tcode-reference', 'sap-gui-shortcuts']) },
    { tab: 'zbc405', ...related(['bc405-01', 'bc405-02', 'bc405-03', 'bc405-04', 'bc405-05', 'unit-05', 'unit-06', 'abap-sql-guide', 'sap-tcode-reference', 'sap-gui-shortcuts']) }
  );
  docs['screen-program-structure'].sections.push(
    { tab: 'structure', ...related(['bc410-01', 'bc410-02', 'bc410-03', 'bc410-04', 'bc410-05', 'bc410-06', 'unit-02', 'sap-gui-programs', 'abap-thinking-flow', 'sap-tcode-reference', 'sap-gui-shortcuts']) },
    { tab: 'build', ...related(['bc410-01', 'bc410-02', 'bc410-03', 'bc410-04', 'bc410-05', 'bc410-06', 'unit-02', 'sap-gui-programs', 'abap-thinking-flow', 'sap-tcode-reference', 'sap-gui-shortcuts']) }
  );
  for (const screenDocId of ['bc410-01', 'bc410-02', 'bc410-03', 'bc410-04', 'bc410-05', 'bc410-06']) {
    const rel = docs[screenDocId]?.sections?.find(s => s.title === '관련 문서');
    if (rel?.blocks?.[0]?.paragraphs?.[0]) {
      rel.blocks[0].paragraphs[0] += ' · [[screen-program-structure|Screen Program 구조]]';
    }
  }
  for (const unit of ['bc410-01', 'bc410-03', 'bc405-03', 'bc405-04']) {
    const rel = docs[unit].sections.find(s => s.title === '관련 문서');
    rel.blocks[0].paragraphs.push('[[sap-gui-programs|SAPMZQUIZM3_F##]] · ZBC410_F##에서 Radio Button으로 예약 상태를 고르고 ALV Grid에 조회 결과를 표시하는 실습입니다.');
  }
  docs['basic-session-review'].sections.push(
    related(['unit-02', 'unit-03', 'unit-04', 'unit-05', 'unit-06', 'unit-07', 'bc430-02', 'abap-sql-guide', 'abap-thinking-flow', 'sap-tcode-reference'])
  );
  const unit06Rel = docs['unit-06']?.sections?.find(s => s.title === '관련 문서');
  if (unit06Rel?.blocks?.[0]?.paragraphs?.[0]) {
    unit06Rel.blocks[0].paragraphs[0] += ' · [[abap-sql-guide|ABAP SQL 가이드]]';
  }
  const bc40507Rel = docs['bc405-07']?.sections?.find(s => s.title === '관련 문서');
  if (bc40507Rel?.blocks?.[0]?.paragraphs?.[0]) {
    bc40507Rel.blocks[0].paragraphs[0] += ' · [[abap-sql-guide|ABAP SQL 가이드]]';
  }
  for (const [unit, programs] of Object.entries({
    'bc405-01': ['ZBC405_F##_COPY'],
    'bc405-02': ['ZBC405_ABAP_F##_01', 'ZBC405_F##_SOL', 'ZBC405_F##_COPY'],
    'bc405-03': ['ZALV_F##', 'ZBC405_F##_ALV', 'ZBC405_PROCESS'],
    'bc405-04': ['ZALV_F##', 'ZBC405_PROCESS'],
    'bc405-05': ['ZBC405_PROCESS'],
    'bc405-08': callPrograms.map(([name]) => name)
  })) {
    const rel = docs[unit].sections.find(s => s.title === '관련 문서');
    rel.blocks[0].paragraphs.push('[[sap-gui-programs|ZBC405_F##]] 실습 Program · ' + programs.map(name => '[[sap-gui-programs|' + name + ']]').join(' · '));
  }
  for (const [id, label] of Object.entries({
    'bc405-02': 'Pushbutton', 'bc405-03': 'Custom Control', 'bc405-05': 'Custom Control', 'bc410-01': 'I/O Field',
    'bc410-02': 'Application Toolbar', 'bc410-03': 'Checkbox', 'bc410-04': 'F1 · F4',
    'bc410-05': 'Subscreen', 'bc410-06': 'Tabstrip', 'bc430-09': 'Listbox'
  })) {
    const rel = docs[id].sections.find(s => s.title === '관련 문서');
    rel.blocks[0].paragraphs.push('Selection Screen과 Dynpro에서 비교하기 · [[screen-elements|' + label + ']]');
  }
  for (const reportDocId of ['bc405-01', 'bc405-02', 'bc405-04', 'bc405-05', 'bc405-07', 'bc405-08', 'bc414-01']) {
    const rel = docs[reportDocId]?.sections?.find(s => s.title === '관련 문서');
    if (rel?.blocks?.[0]?.paragraphs?.[0]) {
      rel.blocks[0].paragraphs[0] += ' · [[abap-thinking-flow|Report Program]]';
    }
  }
  for (const unitId of ['unit-02', 'unit-03', 'unit-04', 'unit-05', 'unit-06', 'unit-07', 'bc430-02']) {
    const rel = docs[unitId]?.sections?.find(s => s.title === '관련 문서');
    if (rel?.blocks?.[0]?.paragraphs?.[0]) {
      rel.blocks[0].paragraphs[0] += ' · [[basic-session-review|11/26 Basic Session]]';
    }
  }
  const sortedIds = ['welcome-abap', ...unitOrder];
  const sorted = Object.fromEntries([...sortedIds, ...Object.keys(docs).filter(id => !sortedIds.includes(id))].map(id => [id, docs[id]]));
  window.WIKI_DOCS = sorted;
})();
