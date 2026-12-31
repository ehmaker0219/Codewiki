/** Date pages are curated from original notes, not whole topic copies. */
(() => {
  const docs = window.WIKI_DOCS;
  const text = (...paragraphs) => ({type: 'text', paragraphs});
  const table = (headers, rows) => ({type: 'table', headers, rows});
  const section = (sourceDocId, title, ...blocks) => ({sourceDocId, title, blocks});
  const from = (id, title) => {
    const source = docs[id].sections.find(s => s.title === title);
    if (!source) throw new Error(`Missing lesson section: ${id}/${title}`);
    return {...source, sourceDocId: id};
  };
  const days = [
    {date: '2026-11-11', source: '261111WED.md',
     scheduleSummary: 'SAP 시스템 구조 · SAP GUI · T-Code · Package · Change Request · ABAP 기초 문법',
     sections: [
      from('unit-01', '요청 처리 흐름'),
      from('unit-01', 'Work Process와 잠금'),
      from('unit-01', '통신 구성 요소'),
      section('sap-gui-shortcuts', 'SAP GUI 명령과 도움말', table(['입력 / 키', '용도'], [
        ['/nend', '확인 후 로그오프'], ['/nex', '확인 없이 로그오프'],
        ['/o', '세션 목록 확인 및 새 세션 열기'], ['/i', '현재 세션 닫기'],
        ['/n', '현재 트랜잭션 종료 후 초기 화면'], ['/nSE38 · /oSE38', '현재 세션 / 새 세션에서 SE38 실행'],
        ['F1 · F4', '필드 도움말 / 입력 가능한 값 도움말'], ['F8', 'Program 실행'],
        ['Ctrl+F3', '활성화'], ['Ctrl+, · Ctrl+.', '주석 처리 / 해제']
      ]), text('새 창 수의 제한이나 단축키 동작은 시스템 설정과 SAP GUI 환경에 따라 확인합니다. 전체 화면 전환과 실행 중단은 현재 화면의 메뉴를 확인하세요.')),
      section('sap-tcode-reference', '처음 확인한 T-Code', table(['코드', '도구'], [
        ['SM50', 'Work Process Overview'], ['SM04', '사용자·세션 조회'], ['SE16', 'Data Browser'],
        ['SE84', 'Repository Information System'], ['SE80', 'Object Navigator'], ['SE11', 'ABAP Dictionary'],
        ['SE37', 'Function Builder'], ['SE24', 'Class Builder'], ['SE38', 'ABAP Editor'],
        ['SE41', 'Menu Painter'], ['SE51', 'Screen Painter'], ['SE09', 'Transport Organizer']
      ])),
      from('unit-02', '개발·품질·운영 시스템'),
      from('unit-02', 'Package와 Change Request'),
      from('unit-02', '문장과 주석'),
      section('unit-03', '입력·변수·대입·출력', table(['문장', '역할'], [
        ['PARAMETERS', 'Selection Screen의 입력 필드'], ['DATA', '변수 선언'],
        ['MOVE 원본 TO 대상 / 대상 = 원본', '값 대입'], ['WRITE', '클래식 리스트 출력']
      ]), text('SE80에서 Program을 생성하고 활성화한 뒤 실행합니다. 문법을 확인할 때는 F1 도움말을 사용하고 obsolete로 표시된 구문의 대안을 확인합니다.'))
    ]},
    {date: '2026-11-12', source: '261112THU.txt',
     scheduleSummary: 'SE93 T-Code · SE09 릴리스 · ST22 덤프 · 기본 Data Type · 초기값 · Text Symbol',
     sections: [
      from('unit-02', 'Transaction Code 생성'),
      section('unit-02', '릴리스와 Package 변경', text('문법 검사와 활성화·실행 확인을 거친 뒤 SE09에서 Task와 Change Request를 릴리스합니다. 대상 시스템 반영에는 임포트 절차가 이어집니다.', 'Package 이동은 객체의 Additional Functions → Change Package에서 확인합니다. 새 Package와 Change Request의 전송 설정도 확인하세요.')),
      section('unit-03', '런타임 오류 조회', text('ST22에서 ABAP 런타임 오류의 덤프 내역을 확인합니다. 발생 시각, Program과 오류 위치를 살펴봅니다.')),
      from('unit-03', '주요 기본 타입'), from('unit-03', '길이를 지정하는 타입'),
      from('unit-03', '변수 선언과 대입'),
      from('unit-03', '초기값 확인'),
      from('unit-03', 'Text Symbol과 번역')
    ]},
    {date: '2026-11-13', source: '261113FRI.txt',
     scheduleSummary: '반복문(DO/WHILE/LOOP) · 시스템 필드(SY-*) · Debugger · Message Class(SE91)',
     sections: [
      from('unit-03', '반복문 비교'),
      section('unit-03', '반복 종료와 횟수', text('DO ... ENDDO는 내부에 종료 조건을 두고 EXIT로 종료할 수 있습니다. DO n TIMES는 지정한 횟수만 반복하고, WHILE은 조건이 참인 동안 반복합니다.', 'SELECT ... ENDSELECT는 조회 결과를, LOOP AT ... ENDLOOP는 Internal Table의 행을 처리합니다. sy-dbcnt와 sy-tabix를 일반 반복 회차인 sy-index와 구분하세요.')),
      from('unit-03', '자주 보는 시스템 필드'),
      section('unit-03', '중단점과 한 단계 실행', text('편집기에서 중단점을 설정하고 Program을 실행하면 해당 위치에서 디버거가 열립니다. F5로 한 단계씩 실행하며 변수와 시스템 필드의 변화를 확인합니다.')),
      from('unit-03', '메시지 유형'),
      from('unit-03', '직접 문구와 Message Class (SE91 · REPORT 선언)')
    ]},
    {date: '2026-11-16', source: '261116MON.txt',
     scheduleSummary: 'Debugging 실행 · Subroutine(FORM/PERFORM) · Function Module 호출',
     sections: [
      section('unit-03', '디버깅으로 실행', text('Program의 Execute → Debugging 메뉴 또는 중단점을 이용해 실행 흐름을 확인합니다.')),
      section('unit-04', 'Subroutine 생성과 호출', text('FORM ... ENDFORM으로 처리 단위를 정의하고 PERFORM으로 호출합니다. 편집기의 Subroutine 생성 기능이나 드래그 앤 드롭으로 호출 틀을 만들 수 있습니다.')),
      from('unit-04', 'Subroutine 매개변수'),
      section('unit-04', 'Function Module 호출', text('SE37에서 Function Module과 인터페이스를 확인하고 CALL FUNCTION으로 호출합니다.')),
      from('unit-04', '호출자와 함수의 방향')
    ]},
    {date: '2026-11-17', source: '261117TUE.txt',
     scheduleSummary: 'Function Group/Module · BAPI · RFC · Global Class(SE24) · 예외 · Include',
     sections: [
      from('unit-04', 'Function Group과 Function Module'),
      section('unit-04', 'Function Module 테스트 입력', text('Function Group의 글로벌 데이터와 상수는 TOP Include에서 관리합니다. Function Module과 관련 Include의 활성화 상태를 확인하세요.', 'SE37 테스트에서 문자 입력의 대소문자를 보존해야 한다면 해당 테스트 화면의 대소문자 구분 설정을 확인합니다.')),
      from('unit-04', 'BAPI와 RFC의 관계'), from('unit-04', '입출력과 오류 처리'),
      section('unit-04', 'BAPI 탐색', text('BAPI Explorer에서 업무 객체별 Method를 확인합니다. GetList, GetDetail, Create, Change, Delete 등은 기능 이름의 예이며 실제 제공 여부는 객체마다 다릅니다.')),
      from('unit-04', 'Global Class와 Local Class'), from('unit-04', 'Static 호출과 Instance 호출'),
      section('unit-04', 'Global Class 생성과 접근 범위', text('SE24에서 Class를 생성하고 Method 이름과 매개변수를 정의합니다. PRIVATE Method는 Class 외부에서 직접 호출할 수 없으므로 외부에 공개할 동작은 접근 범위를 확인합니다.')),
      from('unit-03', '예외와 반환 코드'),
      from('unit-01', 'Program과 저장소 객체'), from('unit-01', 'Include와 모듈화')
    ]},
    {date: '2026-11-18', source: '261118 수요일 (2).md',
     scheduleSummary: 'Local Class · Structure · MOVE-CORRESPONDING · Internal Table · Header Line',
     sections: [
      from('unit-04', 'Local Class의 정의와 구현'),
      from('unit-05', 'Structure 선언과 컴포넌트'),
      from('unit-05', 'Structure 간 MOVE-CORRESPONDING'),
      from('unit-05', 'Internal Table의 종류와 접근'),
      from('unit-05', 'Internal Table 타입과 변수 선언'),
      from('unit-05', '행 추가·조회·수정·삭제'),
      from('unit-05', 'Internal Table 정렬'),
      from('unit-05', 'CLEAR·REFRESH·FREE'),
      from('unit-05', 'Header Line과 OCCURS — 기존 코드 읽기')
    ]},
    {date: '2026-11-19', source: '261119 목요일.md',
     scheduleSummary: 'Open SQL(SELECT · INTO · WHERE · GROUP BY · JOIN · FOR ALL ENTRIES · CUD)',
     sections: [
      from('unit-06', 'Open SQL과 Transparent Table'),
      from('unit-06', 'SELECT 기본 구조와 호스트 변수'),
      from('unit-06', '한 행 조회와 정렬된 첫 행'),
      from('unit-06', 'Work Area·Internal Table·CORRESPONDING'),
      from('unit-06', 'INTO TABLE과 APPENDING TABLE'),
      from('unit-06', 'WHERE 조건과 NULL'),
      from('unit-06', 'DISTINCT·집계·GROUP BY·HAVING'),
      from('unit-06', '조회 결과가 없을 때와 시스템 필드'),
      from('unit-06', 'JOIN과 ON·WHERE의 차이'),
      from('unit-06', '보완: 서브쿼리와 FOR ALL ENTRIES'),
      from('unit-06', 'INSERT·UPDATE·MODIFY·DELETE'),
      from('unit-06', '보완: 트랜잭션과 안전한 변경'),
      from('unit-06', '보완: 성능과 다음 문법'),
      from('unit-06', '필기와 참고 자료')
    ]},
    {date: '2026-11-20', source: '261120 금요일 (1).md',
     scheduleSummary: 'Classic ABAP Report · Selection Screen · Report 이벤트 · Classic Open SQL 순서',
     sections: [
      from('unit-07', 'Classic ABAP Report와 Selection Screen'),
      from('unit-07', 'Report 처리 순서'),
      from('unit-02', 'SE80에서 Program이 안 보일 때'),
      from('unit-06', '구문법(Classic Open SQL) 작성 순서와 문법 오류 주의')
    ]},
    {date: '2026-11-23', source: '261123 월요일.md',
     scheduleSummary: 'ABAP List · ABAP Dictionary 3기능 · Domain · Data Element · Structure · Table Type',
     sections: [
      from('unit-07', '리스트 아이콘과 컬럼 서식 참고'),
      from('bc430-01', 'ABAP Dictionary의 역할과 3가지 기능'),
      from('bc430-01', 'View 4가지'),
      from('bc430-02', 'Data의 속성과 Domain · Data Element가 필요한 이유'),
      from('bc430-02', 'Domain — Technical Attribute와 SE11 절차'),
      from('bc430-02', 'Data Element — Semantic Attribute와 SE11 절차'),
      from('bc430-02', 'Structure — 종류(Flat · Deep)와 .INCLUDE'),
      from('bc430-02', 'Table Type — SE11 전역 Internal Table 타입'),
      from('bc430-02', '필기와 참고 자료')
    ]},
    {date: '2026-11-24', source: '261124 화요일.md',
     scheduleSummary: 'Transparent Table · Technical Settings · Index · Table Buffer · Fixed Values · Foreign Key',
     sections: [
      from('bc430-03', 'Transparent Table 생성과 Technical Settings'),
      from('bc430-04', 'Database Access Using Index — Primary · Secondary Index'),
      from('bc430-04', 'Database Access Using the Buffer — Table Buffer와 동기화'),
      from('bc430-05', 'Creating Fixed Values — Domain Value Range 입력 제한'),
      from('bc430-05', 'Defining Foreign Keys — Check Table과 Cardinality')
    ]},
    {date: '2026-11-25', source: '261125 수요일.md',
     scheduleSummary: 'Text Table(SPRAS) · Where-Used List · SE14 Conversion · Append Structure · View · SM30',
     sections: [
      from('bc430-05', 'Creating Text Tables — 언어전환용 테이블과 LANGU(SPRAS)'),
      from('bc430-06', 'Where-Used List로 Dictionary 객체 종속성 확인'),
      from('bc430-07', 'Table Changes — Table Conversion과 Database Utility(SE14)'),
      from('bc430-07', 'Enhancement — Standard Table과 Append Structure'),
      from('bc430-08', 'Creating Database Views — View 생성 · Join 규칙 · Dynamic Attachment'),
      from('bc430-08', 'Creating Maintenance Views — SM30과 Table Maintenance Generator')
    ]},
    {date: '2026-11-26', source: '261126 목요일.md',
     scheduleSummary: 'Search Help(Dialog Behavior · LPos/SPos · 연결 · MATCHCODE/LISTBOX · HANA Fuzzy)',
     sections: [
      from('bc430-09', 'Search Help 생성 절차와 Dialog Behavior · Parameter(LPos · SPos)'),
      from('bc430-09', 'Search Help 연결 방법 — Table · Structure · Data Element · ABAP 코드'),
      from('bc430-09', 'SAP HANA Enhanced Options — Full-Text · Linguistic · Fuzzy Search')
    ]},
    {date: '2026-12-08', source: '261208 화요일.md',
     scheduleSummary: 'BC410 Unit 1 시작 · Screen Program(SAPMZSCREEN_F##) · SE51 · Attributes · SAP Memory · SCREEN 동적 제어(ADM/SEL/TRA) · OK_CODE/CHG · SET/LEAVE TO SCREEN',
     sections: [
      from('bc410-01', 'User Dialog Programming Model · Program Types · Include · SE93'),
      from('bc410-01', 'Screen Programming 입문 · SE51 / SE41 · Screen Attributes'),
      from('bc410-01', 'Layout Editor(F6) · Identical Name · SAP Memory · Push Button · OK_CODE'),
      from('bc410-01', 'SCREEN System Table 동적 제어 · 3글자 Group · OK_CODE'),
      from('bc410-01', 'Screen Sequence · Next Screen · SET SCREEN vs LEAVE TO SCREEN')
    ]},
    {date: '2026-12-09', source: '261209 수요일.md',
     scheduleSummary: 'BC410 Unit 1–2 · Screen Sequence(Static/Dynamic) · CALL SCREEN 복귀 · SET CURSOR FIELD · Dialog Box(STARTING/ENDING AT) · GUI Title(SET TITLEBAR) · GUI Status(Function Type 6종) · OK_CODE 체크리스트',
     sections: [
      from('bc410-01', 'Screen Sequence (Static · Dynamic) · CALL SCREEN 복귀 · SET CURSOR FIELD'),
      from('bc410-01', 'Modal Dialog Box 동적 호출 · CALL SCREEN STARTING AT / ENDING AT'),
      from('bc410-02', 'GUI Title과 GUI Status — Program Interface 구성'),
      from('bc410-02', 'GUI Title (SET TITLEBAR) · GUI Status (SET PF-STATUS) 생성 절차와 체크리스트')
    ]},
    {date: '2026-12-10', source: '261210 목요일.md',
     scheduleSummary: 'BC410 Unit 3 · Status Icon (ICON_CREATE) · Checkbox · Radio Button Group (Identical Name · Function Code · CASE/IF)',
     sections: [
      from('bc410-03', 'Status Icon 동적 출력 · ICON_CREATE'),
      from('bc410-03', 'Checkbox와 Radio Button Group · Identical Name · Function Code')
    ]},
    {date: '2026-12-11', source: '261211 금요일.md',
     scheduleSummary: 'BC410 Unit 4 · Dialog Message Type · Automatic Input Check · FIELD/CHAIN · ON 조건 · AT EXIT-COMMAND · POPUP_TO_CONFIRM · Default Value · E01 LOAD-OF-PROGRAM · EXCLUDING',
     sections: [
      from('bc410-04', 'Screen Error Handling 전체 흐름 · Dialog Message Type · Automatic Input Check'),
      from('bc410-04', 'FIELD · CHAIN 입력 검증 · PAI 데이터 전달 시점 · ON 조건 4종'),
      from('bc410-04', 'AT EXIT-COMMAND (검증 무시 탈출) · Navigation · POPUP_TO_CONFIRM'),
      from('bc410-04', 'Default Value (SAP Memory · Parameter ID) 설정'),
      from('bc410-04', 'Exercise 6: Check Input Values (E01 · LOAD-OF-PROGRAM · EXCLUDING)')
    ]},
    {date: '2026-12-14', source: '261214 월요일.md',
     scheduleSummary: 'BC410 Unit 5–6 · Subscreen (CALL SUBSCREEN · PBO/PAI 복식부기 · SY-CPROG) · Tabstrip Control (CONTROLS · Local Scrolling FctType P vs PAI Scrolling · fill_dynnr)',
     sections: [
      from('bc410-05', 'Subscreen 개념과 CALL SUBSCREEN (PBO · PAI 복식부기 · SY-CPROG)'),
      from('bc410-06', 'Tabstrip Control 선언과 2가지 방식 비교 (Local Scrolling vs PAI Scrolling)'),
      from('bc410-06', 'Local Tabstrip · PAI Tabstrip 만드는 절차와 MODULE fill_dynnr')
    ]},
    {date: '2026-12-15', source: '261215 화요일.md',
     scheduleSummary: 'BC405 Unit 1–2 · WRITE 목록 서식 · PARAMETERS와 SELECT-OPTIONS · Selection Screen 구성 (BLOCK · TABBED BLOCK) · Input Check · F1/F4 · MODIF ID',
     sections: [
      from('bc405-01', 'WRITE 목록 서식 · COLOR COL_TOTAL · RIGHT-JUSTIFIED · USING EDIT MASK'),
      from('bc405-02', 'PARAMETERS 속성 · 입력 형식과 기본값'),
      from('bc405-02', 'SELECT-OPTIONS 속성 · 기본 범위와 입력칸'),
      from('bc405-02', 'Multiple Selection · Exclude Ranges에서 제외 범위 확인하기'),
      from('bc405-02', 'SELECTION-SCREEN BLOCK · COMMENT FOR FIELD'),
      from('bc405-02', 'Selection Screen을 나누는 Subscreen · TABBED BLOCK'),
      from('bc405-02', 'Input Check와 F1 · F4 요청 구분'),
      from('bc405-02', 'MODIF ID와 AT SELECTION-SCREEN OUTPUT')
    ]},
    {date: '2026-12-16', source: '261216 수요일.md',
     scheduleSummary: 'BC410 Unit 4 · Screen F4 Help (POV) · BC405 Unit 2–3 · PUSHBUTTON과 SSCRFIELDS-UCOMM · Custom Control · CREATE OBJECT · ALV Grid 최초 표시',
     sections: [
      from('bc410-04', 'POV · PROCESS ON VALUE-REQUEST로 공항 F4 Help 만들기'),
      from('bc405-02', 'SELECTION-SCREEN PUSHBUTTON · SSCRFIELDS-UCOMM으로 입력칸 숨기기'),
      from('bc405-03', 'Screen 0100 · Control Area와 Container Control'),
      from('bc405-03', 'ALV Grid Control · CREATE OBJECT와 SET_TABLE_FOR_FIRST_DISPLAY')
    ]},
    {date: '2026-12-17', source: '261217 목요일.md',
     scheduleSummary: 'BC405 Unit 4 · ALV Design · Layout Variant · Sort · 신호등 · 행과 Cell 색상 · Toolbar 기능 숨기기',
     sections: [
      from('bc405-04', 'Layout Variant · IS_VARIANT와 I_SAVE로 저장 범위 정하기'),
      from('bc405-04', 'IS_LAYOUT과 EXCP_FNAME · 신호등은 어느 필드에서 읽을까?'),
      from('bc405-04', 'IT_SORT · 항공사별로 최근 비행일부터 정렬하기'),
      from('bc405-04', 'INFO_FNAME과 CTAB_FNAME · 행 전체와 Cell 색상 구분하기'),
      from('bc405-04', 'IT_TOOLBAR_EXCLUDING · 합계 버튼을 숨기고 Grid에 연결하기')
    ]},
    {date: '2026-12-21', source: '261221 월요일.md',
     scheduleSummary: 'BC405 Unit 4 · Field Catalog 직접 구성 · LVC_FIELDCATALOG_MERGE · HOTSPOT_CLICK 보충 실습',
     sections: [
      from('bc405-04', 'Field Catalog 직접 만들기'),
      from('bc405-04', 'Global Structure로 Field Catalog 만들기'),
      from('bc405-04', 'NAME 클릭 처리하기')
    ]},
    {date: '2026-12-22', source: '261222 화요일.md',
     scheduleSummary: 'BC405 Unit 5 · ALV Event Handler (C01 Include) · SET HANDLER (O01) · DOUBLE_CLICK · HOTSPOT_CLICK · Toolbar Button (TOOLBAR · USER_COMMAND) · List Button (BUTTON_CLICK)',
     sections: [
      from('bc405-05', 'ALV Event Handler로 DOUBLE_CLICK과 HOTSPOT_CLICK 처리하기'),
      from('bc405-05', 'ALV Toolbar에 Button 추가하기'),
      from('bc405-05', 'ALV List에 Button 넣기')
    ]},
    {date: '2026-12-23', source: '261223 수요일.md',
     scheduleSummary: 'BC405 Unit 5 · ALV Grid Method · Context Menu (C01 · O01 · SE41) · Unit 7 · FOR ALL ENTRIES · SORT · DELETE ADJACENT DUPLICATES',
     sections: [
      from('bc405-05', 'ALV Grid Method · 현재 Cell과 선택한 Cell·행 구분하기'),
      from('bc405-05', 'Context Menu · 마우스 오른쪽 버튼으로 메뉴 열기'),
      from('bc405-07', 'FOR ALL ENTRIES · GT_SPFLI로 SFLIGHT 조회하기')
    ]},
    {date: '2026-12-24', source: '261224 목요일.md',
     scheduleSummary: 'BC405 Unit 8 · SUBMIT · ABAP Memory · SHDB · BDC · CALL TRANSACTION · BC414 Unit 1 · Database Updates with ABAP Open SQL · INSERT FROM TABLE · ACCEPTING DUPLICATE KEYS',
     summary: '[[bc405-08|BC405 Unit 8]]에서 다른 Report와 T-Code를 호출하고 데이터를 넘기는 방법을 정리했습니다. [[bc414-01|BC414 Unit 1]]에서는 DB Table에 한 행 또는 여러 행을 추가하고 중복 Key가 있을 때의 결과를 비교합니다.',
     sections: [
      from('bc405-08', 'SUBMIT으로 Report 호출하기'),
      from('bc405-08', 'ABAP Memory로 Internal Table 전달하기'),
      from('bc405-08', 'SHDB로 화면 입력 녹화하기'),
      from('bc405-08', 'BDCDATA로 CALL TRANSACTION 실행하기'),
      from('bc414-01', 'INSERT로 DB Table에 한 행 또는 여러 행 추가하기')
    ]},
    {date: '2026-12-28', source: '261228 월요일.md',
     scheduleSummary: 'BC414 Unit 1 · Database Updates with ABAP Open SQL · UPDATE · MODIFY · DELETE · SY-SUBRC · SY-DBCNT',
     summary: '[[bc414-01|BC414 Unit 1]]에서 DB Table의 기존 행을 변경하고 삭제하는 방법을 정리했습니다. MODIFY가 행을 추가하는 경우와 실행 결과를 확인하는 방법도 비교합니다.',
     sections: [
      from('bc414-01', 'UPDATE로 DB Table의 기존 행 변경하기'),
      from('bc414-01', 'MODIFY로 있는 행은 변경하고 없는 행은 추가하기'),
      from('bc414-01', 'DELETE로 DB Table의 행 삭제하기'),
      from('bc414-01', 'UPDATE · MODIFY · DELETE 실행 결과 확인하기')
    ]},
    {date: '2026-12-29', source: '261229 화요일.md',
     scheduleSummary: 'New Syntax · Internal Table · VALUE #( )로 여러 행 한 번에 넣기 · BASE',
     summary: 'New Syntax인 [[unit-05|VALUE #( )]]로 Internal Table에 여러 행을 한 번에 넣는 방법을 정리했습니다. APPEND와의 차이와 기존 행을 유지하는 방법도 비교합니다.',
     sections: [
      from('unit-05', 'VALUE #( )로 여러 행 한 번에 넣기 (New Syntax)')
    ]},
    {date: '2026-12-30', source: '261230 수요일.md',
     scheduleSummary: 'BC414 Unit 6 · Number Range Object · SNRO · BC401 Unit 2 · Local Class · CREATE OBJECT · Instance / Static Method · Functional Method · READ-ONLY',
     summary: '[[bc414-06|BC414 Unit 6]]에서 겹치지 않는 번호를 발급하는 Number Range Object를 만들었습니다. [[bc401-02|BC401 Unit 2]]에서는 Local Class를 작성하고 Object를 생성해 Method와 Attribute에 접근하는 방법을 정리했습니다.',
     sections: [
      from('bc414-06', 'SNRO에서 Number Range Object 만들기'),
      from('bc401-02', 'LCL_VEHICLE의 DEFINITION과 IMPLEMENTATION 작성하기'),
      from('bc401-02', 'CREATE OBJECT로 Object 생성하고 Reference Variable에 담기'),
      from('bc401-02', 'Object로 Instance Method, Class로 Static Method 호출하기'),
      from('bc401-02', 'Functional Method · RETURNING으로 값 하나 돌려받기'),
      from('bc401-02', 'Attribute 접근법 · READ-ONLY로 읽기만 허용하기')
    ]},
    {date: '2026-12-31', source: '261231 목요일.md',
     scheduleSummary: 'BC401 Unit 2 · CONSTRUCTOR · CLASS_CONSTRUCTOR · Self Reference · Unit 3 · Inheritance · Constructor 실행 순서 · PROTECTED SECTION',
     summary: '[[bc401-02|BC401 Unit 2]]에서 Object를 만들면서 값을 넣는 CONSTRUCTOR와 Class에서 한 번만 실행되는 CLASS_CONSTRUCTOR를 정리했습니다. [[bc401-03|BC401 Unit 3]]에서는 Inheritance와 Constructor 실행 순서, PROTECTED SECTION을 다룹니다. 필기의 Ctrl + U · Ctrl + L · Ctrl + N은 [[sap-gui-shortcuts|SAP GUI · ABAP 단축키]]에 있습니다.',
     sections: [
      from('bc401-02', 'CONSTRUCTOR로 Object를 만들면서 값 넣기'),
      from('bc401-02', 'CLASS_CONSTRUCTOR로 Static Attribute 초기화하기'),
      from('bc401-02', 'Self Reference · me->로 자기 Object 가리키기'),
      from('bc401-03', 'Inheritance · super->constructor로 Super Class 초기화하기'),
      from('bc401-03', 'Inheritance · Constructor 실행 순서 확인하기'),
      from('bc401-03', 'PROTECTED SECTION · Sub Class까지 접근 허용하기')
    ]}
  ];
  // Dates are rebuilt from explicit source associations, including split topics.
  for (const doc of Object.values(docs)) if (doc.track === 'abap') doc.lessonDates = [];
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  const ignoredTopicTitles = new Set(['필기와 참고 자료', '관련 문서', '참고', '참고 자료']);
  const weekOriginMs = Date.UTC(2026, 10, 9);
  const weekOf = date => {
    const [y, m, d] = date.split('-').map(Number);
    const week = Math.floor((Date.UTC(y, m - 1, d) - weekOriginMs) / 604800000) + 1;
    return week > 0 ? week : null;
  };
  window.WIKI_LESSON_DAYS = days.map(day => {
    const id = 'lesson-' + day.date;
    const title = `${day.date} (${weekdays[new Date(day.date + 'T12:00:00').getDay()]})`;
    const week = day.week ?? weekOf(day.date);
    const topics = day.sections.map(s => s.title).filter(t => t && !ignoredTopicTitles.has(t));
    const scheduleSummary = String(day.scheduleSummary || topics.slice(0, 4).join(' · ')).trim();
    for (const topic of new Set(day.sections.map(s => s.sourceDocId))) docs[topic].lessonDates.push(day.date);
    docs[id] = {id, title, track:'abap', isDailyLesson:true, week, aliases:[], tcodes:[], specs:{},
      sourceFile:day.source, sourceTopics:[...new Set(day.sections.map(s => s.sourceDocId))],
      scheduleSummary,
      summary:day.summary || '해당 날짜의 원본 필기 범위로 정리했습니다. 설명과 학습용 예제는 이해를 돕기 위해 보완했습니다.', sections:day.sections};
    return {date:day.date, title, docId:id, track:'abap', week, scheduleSummary, topics};
  });
})();
