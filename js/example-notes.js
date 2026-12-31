/** Expected results are explanatory; none of these examples has been run in SAP here. */
(() => {
  const sqlRequirements = 'Standard ABAP 7.52 기준입니다. SCARR·SPFLI·SFLIGHT·SBOOK·SCUSTOM 교육용 테이블이 있는 시스템에서 실행하세요. 실제 출력은 현재 클라이언트의 데이터에 따라 달라집니다.';
  const classicSqlRequirements = 'Classic Open SQL 기준입니다. SCARR·SPFLI·SFLIGHT·SBOOK·SCUSTOM 교육용 테이블이 있는 Standard ABAP 시스템에서 실행하세요. 실제 출력은 현재 클라이언트의 데이터에 따라 달라집니다.';
  const sqlExample = (input, expected) => ({input, expected, requirements:sqlRequirements});
  const classicSqlExample = (input, expected) => ({input, expected, requirements:classicSqlRequirements});
  const notes = {
    "NUMBER_GET_NEXT · Internal 구간에서 다음 번호 받기": {
      input: "SNRO에서 만든 Object 이름과 Internal 구간 번호 01을 넘깁니다.",
      expected: "SY-SUBRC가 0이면 GV_NUMBER에 다음 번호가 들어 있습니다. 실행할 때마다 번호가 하나씩 사용됩니다.",
      placement: "번호가 필요한 위치에서 저장하기 전에 호출하세요.",
      requirements: "<OBJECT_NAME>을 본인이 만든 Number Range Object 이름으로 바꾸세요. GV_NUMBER의 길이는 Number Length Domain에 맞추세요."
    },
    "CONSTRUCTOR · DEFINITION에 선언": {
      input: "선언만 추가하므로 입력값은 없습니다.",
      expected: "IMPLEMENTATION까지 작성하면 문법 검사를 통과합니다.",
      placement: "LCL_VEHICLE DEFINITION의 PUBLIC SECTION에 넣으세요.",
      requirements: "앞에서 만든 LCL_VEHICLE이 필요합니다."
    },
    "CONSTRUCTOR · IMPLEMENTATION에 구현": {
      input: "CREATE OBJECT에서 넘긴 IV_MAKE와 IV_MODEL을 사용합니다.",
      expected: "SVEHICLE에 있는 차량이면 Attribute에 값이 들어가고 GV_N_O_VEHICLE이 1 늘어납니다. 없으면 no_vehicle 예외가 발생합니다.",
      placement: "LCL_VEHICLE IMPLEMENTATION에 넣으세요.",
      requirements: "수업 시스템의 SVEHICLE Table에 MAKE와 MODEL 필드가 있어야 합니다. SE11에서 먼저 확인하세요."
    },
    "CONSTRUCTOR · CREATE OBJECT에서 값 전달": {
      input: "필기의 Audi와 i8을 넘깁니다.",
      expected: "SVEHICLE에 같은 차량이 있으면 SY-SUBRC가 0이고 GT_VEHICLES에 한 행이 추가됩니다. 없으면 SY-SUBRC가 1이고 GO_VEHICLE1은 비어 있습니다.",
      placement: "START-OF-SELECTION에서 기존 CREATE OBJECT go_vehicle1. 대신 넣으세요.",
      requirements: "GO_VEHICLE1과 GT_VEHICLES 선언이 필요합니다. SE16에서 SVEHICLE에 있는 값을 확인해 넣으세요."
    },
    "Self Reference · me->로 Attribute 접근": {
      input: "SET_ATTRIBUTES를 호출할 때 넘긴 IV_MAKE와 IV_MODEL을 사용합니다.",
      expected: "Method를 호출한 Object의 MV_MAKE와 MV_MODEL에 값이 들어갑니다.",
      placement: "LCL_VEHICLE IMPLEMENTATION의 기존 set_attributes를 바꾸세요.",
      requirements: "me->는 Instance Method 안에서만 쓸 수 있습니다. 차량 수는 CONSTRUCTOR에서 세는 상태를 기준으로 합니다."
    },
    "CLASS_CONSTRUCTOR · DEFINITION에 선언": {
      input: "선언만 추가하므로 입력값은 없습니다.",
      expected: "IMPLEMENTATION까지 작성하면 문법 검사를 통과합니다.",
      placement: "LCL_VEHICLE DEFINITION에 이미 있는 PUBLIC SECTION 안에 두 선언을 넣으세요.",
      requirements: "CLASS_CONSTRUCTOR는 PUBLIC SECTION에 선언해야 합니다."
    },
    "CLASS_CONSTRUCTOR · IMPLEMENTATION에 구현": {
      input: "입력값은 받을 수 없습니다.",
      expected: "Class에 처음 접근하기 전에 GV_MAX_VEHICLE이 100이 됩니다.",
      placement: "LCL_VEHICLE IMPLEMENTATION에 넣으세요.",
      requirements: "GV_MAX_VEHICLE을 CLASS-DATA로 선언해야 합니다."
    },
    "CLASS_CONSTRUCTOR · 첫 접근으로 확인": {
      input: "입력 화면 없이 F8로 실행합니다.",
      expected: "100이 출력됩니다.",
      placement: "START-OF-SELECTION에 넣으세요.",
      requirements: "CLASS_CONSTRUCTOR 선언과 구현이 모두 필요합니다."
    },
    "Inheritance · Constructor 실행 순서 Report": {
      input: "입력 화면 없이 F8로 실행합니다.",
      expected: "1 → 2 → 3 시작 → 4 → 3 계속 순서로 다섯 줄이 출력되고 마지막 줄에 Volvo가 함께 나옵니다.",
      requirements: "DB Table은 사용하지 않습니다. 앞의 LCL_VEHICLE Report와 별도 Program으로 만드세요."
    },
    "LCL_VEHICLE · DEFINITION과 IMPLEMENTATION": {
      input: "Class만 작성한 상태라 입력값은 없습니다.",
      expected: "문법 검사를 통과합니다. Object를 생성해 Method를 호출하기 전에는 출력이 없습니다.",
      placement: "REPORT 선언 다음에 DEFINITION과 IMPLEMENTATION을 순서대로 넣으세요.",
      requirements: "선언한 세 Method를 모두 구현해야 합니다."
    },
    "LCL_VEHICLE · Reference Variable 선언": {
      input: "입력값은 없습니다.",
      expected: "세 변수는 아직 Object를 가리키지 않고 GT_VEHICLES의 행 수는 0입니다.",
      placement: "LCL_VEHICLE Class 다음, START-OF-SELECTION 앞에 넣으세요.",
      requirements: "LCL_VEHICLE이 먼저 선언되어 있어야 합니다."
    },
    "LCL_VEHICLE · CREATE OBJECT": {
      input: "GO_VEHICLE1과 GO_VEHICLE2에 Object를 생성합니다.",
      expected: "Object 2개가 생기고 GO_VEHICLE3은 GO_VEHICLE1과 같은 Object를 가리킵니다.",
      placement: "START-OF-SELECTION 바로 다음, Method 호출 앞에 넣으세요.",
      requirements: "Reference Variable 선언이 필요합니다."
    },
    "LCL_VEHICLE · CALL METHOD로 호출": {
      input: "Hyundai Sonata와 BMW M4를 IV_MAKE와 IV_MODEL로 넘깁니다.",
      expected: "두 차량의 Make와 Model이 출력되고 Number of Vehicle은 2입니다.",
      placement: "CREATE OBJECT 다음에 넣으세요.",
      requirements: "Object를 생성하지 않고 Instance Method를 호출하면 OBJECTS_OBJREF_NOT_ASSIGNED가 발생합니다."
    },
    "LCL_VEHICLE · Short Syntax로 호출": {
      input: "Hyundai와 Sonata를 넘깁니다.",
      expected: "CALL METHOD로 호출한 것과 결과가 같습니다.",
      placement: "CALL METHOD go_vehicle1->set_attributes 문장 대신 넣으세요.",
      requirements: "Method 이름과 여는 괄호는 붙이고, 괄호 안쪽에는 공백이나 줄바꿈을 두세요."
    },
    "LCL_VEHICLE · 전체 Report": {
      input: "입력 화면 없이 F8로 실행합니다.",
      expected: "Hyundai Sonata와 BMW M4가 차례로 출력되고 마지막 줄의 Number of Vehicle은 2입니다.",
      placement: "SE38에서 실행 가능 Program을 만들고 REPORT 이름을 본인 Program 이름에 맞춘 뒤 활성화·실행하세요.",
      requirements: "GT_VEHICLES는 필기대로 선언만 했습니다. 이 예제에서는 행을 넣지 않습니다."
    },
    "Functional Method · GET_FUEL 정의와 구현": {
      input: "MV_FUEL에 담긴 값을 돌려줍니다.",
      expected: "GET_FUEL을 호출하면 MV_FUEL이 RV_FUEL로 돌아옵니다. 값을 넣지 않았다면 0입니다.",
      placement: "LCL_VEHICLE의 주석에 적힌 세 위치에 나누어 넣으세요.",
      requirements: "Data Element S_CONSUM이 있는 교육용 시스템 기준입니다. RETURNING Parameter는 VALUE( )로 선언합니다."
    },
    "Functional Method · RECEIVING과 연산식": {
      input: "GO_VEHICLE1과 GO_VEHICLE2의 GET_FUEL을 호출합니다.",
      expected: "첫 호출은 GV_FUEL에 한 차량의 값을, 마지막 문장은 두 차량 값의 합을 담습니다.",
      placement: "CREATE OBJECT 다음에 넣으세요.",
      requirements: "LCL_VEHICLE에 GET_FUEL을 먼저 추가하세요. MV_FUEL에 값을 넣지 않았다면 결과는 0입니다."
    },
    "Attribute · READ-ONLY 선언": {
      input: "입력값은 없습니다.",
      expected: "Class 밖에서는 값을 읽을 수 있고 바꾸려고 하면 문법 오류가 납니다.",
      placement: "LCL_VEHICLE DEFINITION의 PUBLIC SECTION에 넣으세요.",
      requirements: "PRIVATE SECTION에 있던 같은 이름의 선언은 지우세요."
    },
    "Attribute · Class 밖에서 읽기": {
      input: "SET_ATTRIBUTES로 값을 넣은 GO_VEHICLE1을 사용합니다.",
      expected: "GV_MAKE에는 Hyundai, GV_NUMBER에는 GV_N_O_VEHICLE의 현재 값이 들어갑니다.",
      placement: "START-OF-SELECTION에서 SET_ATTRIBUTES 호출 다음에 넣으세요.",
      requirements: "두 Attribute가 PUBLIC SECTION에 선언되어 있어야 합니다."
    },
    'SUBMIT · Selection Screen에 항공사와 연결번호 전달': {
      input: '호출하는 Report에서 PA_CAR와 PA_CON을 채웁니다.',
      expected: 'BC405_EVENT_S4의 SO_CAR와 SO_CON에 전달한 값이 보입니다. 실행을 마치고 돌아오면 SUBMIT 다음 문장이 이어집니다.',
      requirements: 'BC405_EVENT_S4와 해당 Selection Screen 필드가 있어야 합니다. 실습 소스에서 주석 처리된 호출 부분만 발췌했습니다.'
    },
    'ZBC405_SUBMIT_F## · 조회한 항공편을 내보내고 호출': {
      input: 'SFLIGHT에서 조회한 행을 GT_FLIGHT에 담습니다.',
      expected: "ABAP Memory의 'FLT'에 GT_FLIGHT가 저장되고 ZBC405_AMEM1_F##가 실행됩니다.",
      requirements: '##는 본인 번호로 바꿉니다. 호출할 Report가 활성화되어 있어야 합니다.'
    },
    'ZBC405_AMEM1_F## · 항공편을 GT_SF로 받기': {
      input: "ZBC405_SUBMIT_F##에서 MEMORY ID 'FLT'로 GT_FLIGHT를 내보내고 이 Report를 호출합니다.",
      expected: 'GT_SF에서 보낸 항공편 목록을 확인합니다. IMPORT 직후 SY-SUBRC와 실제 행을 함께 보세요.',
      requirements: '같은 호출 흐름에서 실행하고 GT_SF를 GT_FLIGHT와 호환되는 Internal Table로 선언합니다.'
    },
    'BDC · BDCDATA 선언': {
      input: 'ZBC405_BDC_F## 선언부에 넣습니다.',
      expected: 'GT_BDC는 화면 입력 순서를 담을 Internal Table, GS_BDC는 한 행이 됩니다.',
      requirements: 'BDCDATA 타입이 필요합니다. 실행할 값은 SHDB Recording을 보고 따로 채웁니다.'
    },
    'CALL TRANSACTION · 녹화한 순서로 화면 실행': {
      input: 'SHDB에서 확인한 화면 시작 행과 필드·명령 행을 GT_BDC에 순서대로 넣습니다.',
      expected: "MODE 'A'로 화면을 보면서 재생합니다. 호출 직후 SY-SUBRC와 실제 처리 결과를 확인하세요.",
      requirements: 'BC402_CALD_CRE_CUST 실행 권한이 있는 실습 시스템에서만 사용하세요. 녹화·재생 중 저장한 데이터는 Recording을 지워도 남습니다.'
    },
    'INSERT · Work Area 한 행 추가': {
      input: 'GS_CONNECT에 새 Key와 필수 필드를 채웁니다.',
      expected: '한 행이 추가되면 SY-SUBRC는 0, 이미 존재하는 Key라면 4입니다.',
      requirements: '##를 본인 번호로 바꾸고 실습용 ZTCONNECT_F##와 호환되는 Work Area를 사용하세요. 실제 DB 변경이 발생합니다.'
    },
    'INSERT FROM TABLE · 여러 행 추가': {
      input: 'GT_CONNECT에 서로 다른 새 Key를 가진 행을 담습니다.',
      expected: '추가한 행 수는 SY-DBCNT로 확인합니다. Key가 겹치면 CX_SY_OPEN_SQL_DB가 발생할 수 있습니다.',
      requirements: '##를 본인 번호로 바꾸고 실습용 ZTCONNECT_F##와 행 타입이 맞는 Internal Table을 사용하세요. 다른 INSERT 예제와 따로 실행하세요.'
    },
    'INSERT FROM TABLE · 중복 Key 건너뛰기': {
      input: '실습용 GT_CONNECT에 기존 Key 1행과 서로 다른 새 Key 2행을 담습니다.',
      expected: '기존 행은 유지되고 2행이 추가됩니다. SY-SUBRC는 4, SY-DBCNT는 2입니다.',
      requirements: '##를 본인 번호로 바꾸세요. 실습용 ZTCONNECT_F##에서 다른 제약 조건을 만족하는 행으로만 확인합니다.'
    },
    'UPDATE SET · 지정한 필드만 변경': {
      input: 'GV_CARRID에 이미 있는 Key를, GV_CARRNAME에 새 이름을 넣습니다.',
      expected: '해당 행의 CARRNAME만 바뀌고 SY-SUBRC는 0입니다. 일치하는 행이 없으면 4입니다.',
      requirements: '##를 본인 번호로 바꾸고 실습용 ZCARRIER_##에서만 확인하세요. 실제 DB 변경이 발생합니다.'
    },
    'UPDATE FROM · Work Area와 Internal Table로 변경': {
      input: 'GS_CARRIER 또는 GT_CARRIER에 기존 Key와 유지할 값을 포함한 전체 필드를 채웁니다.',
      expected: 'Key가 같은 행이 전달한 내용으로 바뀝니다. 변경한 행 수는 SY-DBCNT로 확인합니다.',
      requirements: '##를 본인 번호로 바꾸고 실습용 ZCARRIER_##에서만 확인하세요. 실제 DB 변경이 발생합니다. 주석으로 둔 문장은 여러 행을 처리할 때 대신 사용합니다.'
    },
    'MODIFY · 있으면 변경하고 없으면 추가': {
      input: 'GS_CARRIER 또는 GT_CARRIER에 Key와 전체 필드를 채웁니다.',
      expected: '같은 Key가 있으면 변경하고 없으면 추가합니다. 처리한 행 수는 SY-DBCNT로 확인합니다.',
      requirements: '##를 본인 번호로 바꾸고 실습용 ZCARRIER_##에서만 확인하세요. 실제 DB 변경이 발생합니다. 채우지 않은 필드는 초기값으로 바뀝니다.'
    },
    'DELETE FROM WHERE · 조건에 맞는 행 삭제': {
      input: 'GV_CARRID에 삭제할 행의 Key를 넣습니다.',
      expected: '조건에 맞는 행이 삭제되면 SY-SUBRC는 0, 삭제한 행이 없으면 4입니다.',
      requirements: '##를 본인 번호로 바꾸고 실습용 ZCARRIER_##에서만 확인하세요. 실제 DB 변경이 발생합니다. 같은 조건으로 먼저 조회하세요.'
    },
    'DELETE FROM · 기본 키로 삭제': {
      input: 'GS_CARRIER 또는 GT_CARRIER에 삭제할 행의 Key를 채웁니다.',
      expected: 'Key가 같은 행이 삭제됩니다. 삭제한 행 수는 SY-DBCNT로 확인합니다.',
      requirements: '##를 본인 번호로 바꾸고 실습용 ZCARRIER_##에서만 확인하세요. 실제 DB 변경이 발생합니다. 주석으로 둔 문장은 여러 행을 처리할 때 대신 사용합니다.'
    },
    'WRITE · 항공사와 출발 시각, 예약 합계 표시': {
      input: 'AA, 093000, 예약 12건을 예시 값으로 사용합니다.',
      expected: 'AA는 10칸 안에서 오른쪽에, 출발 시각은 09:30:00으로 표시됩니다. Total과 12는 합계 색으로 강조됩니다.',
      requirements: 'Classic List를 지원하는 SAP GUI와 SCARR 타입이 필요합니다. DB 조회 없이 실행하며 색상은 테마에 따라 다릅니다.'
    },
    'PARAMETERS · 항공사 필수 입력과 출력 방식 선택': {
      input: 'AA를 지우거나 다른 항공사를 입력합니다. pa_name에는 Abc를 넣고 Radio Button을 바꿉니다.',
      expected: '필수값이 비면 실행이 멈춥니다. pa_name에는 소문자가 유지되고 r1 중 한 항목만 선택됩니다.',
      placement: 'Report 선언부에 넣습니다. 결과 목록을 출력하는 코드는 생략했습니다.',
      requirements: 'SPFLI-CARRID의 Check Table 설정과 현재 Client의 SCARR 데이터를 확인하세요.'
    },
    'SELECT-OPTIONS · 항공사 기본 범위 한 줄': {
      input: '처음 열 때 AA부터 LH까지 자동으로 채웁니다.',
      expected: 'LOW와 HIGH가 보이고 Multiple Selection 버튼은 숨겨집니다. 첫 행은 I / BT / AA / LH입니다.',
      placement: 'Report 선언부에서 gv_carr를 먼저 선언합니다.',
      requirements: 'SCARR-CARRID 타입을 사용합니다. 저장된 Variant 없이 처음 실행하세요.'
    },
    'Multiple Selection · NW부터 SA까지 제외': {
      input: '처음 실행해 Multiple Selection의 Exclude Ranges를 열고 NW와 SA를 확인합니다.',
      expected: '조건을 그대로 실행하면 SCARR에서 NW 이상 SA 이하인 코드를 제외한 나머지만 출력합니다.',
      requirements: 'SCARR에 항공사가 있어야 합니다. 다른 포함 조건이나 Variant 없이 시험하세요.'
    },
    'Selection Screen · Block 제목과 항공사 설명': {
      input: '항공사 코드 AA를 입력합니다.',
      expected: '테두리 위에 제목이 표시되고 항공사 설명 옆에 입력칸이 나타납니다.',
      placement: 'Report 선언부에 넣습니다.',
      requirements: 'Text Elements에서 Text Symbols 001과 C01을 작성하고 Activate하세요. SCARR가 필요합니다.'
    },
    'Selection Screen · 입력칸 사이에 가로선 넣기': {
      input: 'Activate 후 F8로 Selection Screen을 엽니다.',
      expected: '항공사와 항공편 번호 입력칸 사이에 가로선이 표시됩니다.',
      placement: 'Report 선언부에 넣습니다. 두 입력칸이 이미 있으면 SELECTION-SCREEN ULINE 문장만 사이에 추가하세요.',
      requirements: 'SCARR-CARRID와 SPFLI-CONNID 타입을 사용합니다.'
    },
    'Selection Screen · 항공사와 항공편 번호를 같은 줄에 놓기': {
      input: 'Activate 후 F8로 Selection Screen을 엽니다.',
      expected: '항공사와 항공편 번호 입력칸이 한 줄에 나란히 표시됩니다.',
      placement: 'Report 선언부에 넣습니다. 위의 구분선 예제와 같은 이름을 쓰므로 각 예제를 따로 실행하세요.',
      requirements: 'SCARR-CARRID와 SPFLI-CONNID 타입을 사용합니다.'
    },
    'Selection Screen · 탭 세 개와 기본 탭 지정': {
      input: '두 번째 탭에서 항공편 번호를 넣고 첫 번째와 세 번째 탭에서 항공사와 날짜를 입력합니다.',
      expected: '처음에는 0102가 열립니다. 탭마다 다른 입력칸이 나타나고 실행하면 입력한 세 값이 한 줄로 출력됩니다.',
      requirements: 'SCARR, SPFLI, SFLIGHT 타입과 비어 있는 Screen 번호 101~103이 필요합니다. 이 예제에서는 SE51로 화면을 따로 만들지 않습니다.'
    },
    'F1 설명과 F4 항공사 목록 · LOW와 HIGH에 연결': {
      input: 'LOW에 커서를 두고 F1을 누릅니다. 이어서 LOW와 HIGH에서 각각 F4로 다른 항공사를 선택합니다.',
      expected: 'F1은 설명을 보여주고 F4는 선택한 항공사 코드를 요청한 칸에 채웁니다. 별도 결과 목록은 없습니다.',
      requirements: 'SCARR 데이터와 F4IF_INT_TABLE_VALUE_REQUEST가 필요합니다. SE37에서 대상 시스템의 Interface를 확인하세요.'
    },
    'MODIF ID · Checkbox로 항공편 입력 허용': {
      input: 'pa_more를 체크하고 항공편 번호를 입력한 뒤 다시 해제합니다.',
      expected: '체크할 때만 항공편 번호를 편집할 수 있습니다. 해제해도 입력한 값은 자동으로 삭제되지 않습니다.',
      placement: 'PARAMETERS는 선언부, LOOP AT SCREEN은 AT SELECTION-SCREEN OUTPUT에 둡니다.',
      requirements: 'SPFLI-CONNID 타입을 사용합니다. 다른 예시와 합칠 때 pa_more와 pa_conn의 중복 선언에 주의하세요.'
    },
    'TOP Include · Container와 ALV Grid의 Reference Variable': {
      kind: 'Screen 0100 · 전역 선언',
      placement: 'Main Program이 연결한 TOP Include에 한 번만 선언합니다.',
      input: 'TOP Include를 저장하고 Main Program에서 Syntax Check를 실행합니다.',
      expected: '두 Reference Variable은 초기 상태이고 gt_books의 행 수는 0입니다. Object는 PBO의 CREATE OBJECT에서 생성됩니다.',
      requirements: 'CL_GUI_CUSTOM_CONTAINER, CL_GUI_ALV_GRID와 DDIC Table SBOOK이 필요합니다.'
    },
    'Screen 0100 · PBO에서 INIT_CONTROL_PROCESSING 호출': {
      kind: 'Screen 0100 · Flow Logic',
      placement: 'Screen 0100의 PROCESS BEFORE OUTPUT 아래, PROCESS AFTER INPUT 앞에 추가합니다.',
      input: 'init_control_processing을 더블클릭해 O01 Include에 OUTPUT MODULE을 생성합니다.',
      expected: 'Screen 0100을 표시하기 전에 PBO에서 이 MODULE을 실행합니다. 실제 Grid 생성은 다음 예제의 MODULE 본문에서 처리합니다.',
      requirements: 'Screen 0100과 O01 Include가 필요합니다. 이미 같은 초기화 MODULE이 연결되어 있으면 중복 호출하지 않습니다.'
    },
    'O01 Include · Container와 ALV Grid 생성 후 최초 표시': {
      kind: 'Screen 0100 · PBO',
      placement: 'O01 Include에 작성합니다. 자동 생성한 MODULE과 ENDMODULE이 있으면 그 사이에 본문만 넣으세요.',
      input: 'gt_books를 비워 둔 상태로 관련 객체를 Activate하고 F8로 Screen 0100을 엽니다.',
      expected: 'MY_CONTROL_AREA에 SBOOK 기준 Column이 보이고 표시된 예약은 0건입니다. 같은 화면의 PBO가 반복돼도 두 Object를 다시 만들지 않습니다.',
      requirements: 'SAP GUI에서 실행합니다. Layout의 Custom Control Name과 container_name이 일치하고 TOP Include 선언과 PBO 호출이 준비되어 있어야 합니다.'
    },
    'TOP Include · SBOOK에 표시용 필드와 ALV 설정 추가': {
      kind: 'TOP Include',
      placement: '기존 gt_books 선언을 교체하고 pa_vari는 Selection Screen 선언부에 한 번만 둡니다.',
      input: 'Unit 3의 SBOOK 기반 Grid에서 구문 검사를 실행하세요.',
      expected: '기존 SBOOK 필드에 LIGHT, COLOR, CTAB이 추가되고 pa_vari로 Layout 이름을 받습니다.',
      requirements: 'SBOOK과 LVC 관련 Type이 필요합니다. go_container와 go_alv_grid는 유지합니다.'
    },
    'Report · 조회와 표시값 준비 후 Screen 0100 호출': {
      kind: 'Report · 실행 순서',
      placement: '기존 START-OF-SELECTION에 두 PERFORM을 넣고 마지막에 화면을 엽니다.',
      input: 'F8로 Report를 실행하세요.',
      expected: '예약을 읽고 표시값을 채운 뒤 Screen 0100의 PBO가 실행됩니다.',
      requirements: '두 FORM과 Screen 0100 및 최초 표시 MODULE을 먼저 준비하세요.'
    },
    'F01 Include · SBOOK에서 예약 읽기': {
      kind: 'F01 Include · 조회',
      placement: '기존 get_data가 없을 때만 F01에 추가합니다.',
      input: 'START-OF-SELECTION에서 PERFORM get_data를 실행하세요.',
      expected: '현재 Client의 SBOOK에서 최대 100건을 읽습니다. 표시용 필드는 아직 비어 있습니다.',
      requirements: 'TOP에 ts_booking과 gt_books가 있어야 합니다. Classic Open SQL 기준입니다.'
    },
    'F01 Include · SET_LAYOUT에서 표시용 필드 연결': {
      kind: 'F01 Include · Layout',
      placement: 'F01에 작성하고 최초 표시 전 PERFORM set_layout을 실행하세요.',
      input: 'Debugger에서 gs_layout을 확인하세요.',
      expected: 'EXCP_FNAME에는 LIGHT, INFO_FNAME에는 COLOR, CTAB_FNAME에는 CTAB이 들어갑니다. 너비 자동 조정과 줄무늬도 켜집니다.',
      requirements: 'gs_layout TYPE lvc_s_layo를 선언하고 gt_books의 행에 LIGHT, COLOR, CTAB을 추가하세요.'
    },
    'F01 Include · SET_SORTING에서 두 정렬 기준 설정': {
      kind: 'F01 Include · Sort',
      placement: 'F01에 작성하고 최초 표시 전 PERFORM set_sorting을 실행하세요.',
      input: '같은 CARRID에 여러 비행일이 있는 목록으로 확인하세요.',
      expected: 'gt_sort 두 행을 IT_SORT에 넘기면 CARRID 오름차순, 같은 항공사 안에서 FLDATE 내림차순으로 표시됩니다.',
      requirements: 'gt_sort TYPE lvc_t_sort를 선언하세요. 저장된 Layout에서 다른 정렬이 적용됐는지도 확인하세요.'
    },
    'F01 Include · SET_APPEARANCE에서 신호등과 색상 지정': {
      kind: 'F01 Include · 예약별 표시',
      placement: 'F01에 작성하고 PERFORM get_data 직후 호출합니다.',
      input: 'CANCELLED가 X인 행, RESERVED만 X인 행, 둘 다 비어 있는 행을 비교하세요.',
      expected: '각 행의 신호등 번호가 1, 2, 3으로 나뉩니다. 첫 행은 C610, 둘째 행의 CTAB에는 RESERVED 한 건이 들어갑니다.',
      requirements: '확장한 gt_books와 gs_booking이 필요합니다. 조건을 만족하는 데이터가 있는 경우에만 해당 색상이 보입니다.'
    },
    'O01 Include · 최초 표시할 때 ALV Design 설정 전달': {
      kind: 'O01 Include · 첫 PBO',
      placement: 'Unit 3에서 Grid 생성에 성공한 뒤 기존 최초 표시 호출을 교체합니다.',
      input: '기존 Layout 이름을 넣거나 빈칸으로 실행해 합계 버튼, 정렬, 신호등을 확인하세요.',
      expected: '같은 Grid에 예약 목록이 표시되고 합계 버튼은 보이지 않습니다. 저장 범위는 본인 전용과 공용입니다.',
      requirements: 'SAP GUI, Screen 0100, go_alv_grid와 Unit 4의 선언·FORM이 필요합니다. 공용 저장은 권한에 따릅니다.'
    },
    'F01 Include · NAME과 TELNO의 Field Catalog': {
      kind: 'F01 Include · SET_FIELDCATALOG',
      placement: 'F01에 한 번만 작성합니다. 같은 이름의 FORM이 있다면 그 안에서 열 설정을 수정하세요.',
      input: 'NAME과 TELNO를 채운 예약을 준비하고 SET_FIELDCATALOG 실행 직후 GT_FCAT을 확인하세요.',
      expected: 'NAME과 TELNO 설정이 한 행씩 생기고 NAME에만 HOTSPOT이 켜집니다.',
      requirements: 'TOP에 DATA gt_fcat TYPE lvc_t_fcat.을 선언합니다. TELNO는 SCUSTOM-TELEPHONE을 참조합니다.'
    },
    'O01 Include · IT_FIELDCATALOG와 IT_OUTTAB 연결': {
      kind: 'O01 Include · 첫 PBO',
      placement: 'INIT_ALV에서 Grid를 만든 뒤 기존 최초 표시 호출에 해당 항목을 추가합니다.',
      input: '고객이 있는 예약을 조회합니다. 저장된 Layout을 적용하지 않은 상태로 확인하세요.',
      expected: '예약별 고객 이름과 전화번호가 표시됩니다. 열만 보이고 값이 비면 GT_DATA를 확인하세요.',
      requirements: 'SBOOK에 NAME과 TELNO를 추가한 GT_DATA, GT_FCAT, SET_FIELDCATALOG와 생성된 GO_ALV_GRID가 필요합니다.'
    },
    'F01 Include · LVC_FIELDCATALOG_MERGE로 CARRID 제목 바꾸기': {
      kind: 'F01 Include · 항공편 예제',
      placement: '항공편 Program에서 이 FORM을 선택하고 첫 PBO에 호출합니다.',
      input: 'BC400_S_FLIGHT 기준으로 GT_DATA를 채우고 생성된 GT_FCAT의 CARRID 행을 확인합니다.',
      expected: '기존 CARRID 열 제목이 Airline으로 바뀌고 항공편 건수는 그대로입니다.',
      requirements: '활성화된 BC400_S_FLIGHT와 GT_FCAT이 필요합니다. 최초 표시의 IT_FIELDCATALOG에 GT_FCAT을 전달하세요.'
    },
    'C01 Include · HOTSPOT_CLICK으로 고객 이름 확인': {
      kind: 'Local Class · 보충 실습',
      placement: 'TOP에서 GT_DATA를 선언한 뒤 C01 Include에 DEFINITION과 IMPLEMENTATION을 함께 작성합니다. O01에서 Grid 생성 직후 SET HANDLER를 실행합니다.',
      input: 'Booking Lists의 NAME 열에서 서로 다른 두 고객을 차례로 클릭합니다.',
      expected: '클릭한 고객의 이름이 Status Bar에 표시됩니다. TELNO를 클릭하면 이 처리가 실행되지 않습니다.',
      requirements: 'GT_DATA에 NAME 값이 있어야 합니다. NAME의 HOTSPOT과 Grid의 Event Handler 등록을 모두 확인하세요.'
    },
    'C01 Include · 두 Click Event의 Local Class 선언과 구현': {
      kind: 'ALV Grid · Local Class',
      placement: 'Main Program의 TOP 다음, O01 앞에 C01 Include를 추가합니다. 아래 코드는 C01에 넣습니다.',
      input: 'DOUBLE_CLICK은 E_COLUMN, HOTSPOT_CLICK은 E_COLUMN_ID로 열 정보를 받습니다.',
      expected: 'O01에서 등록한 뒤 클릭하면 각 Method에서 행 번호와 열 이름을 표시합니다.',
      requirements: 'CL_GUI_ALV_GRID와 BC405_408의 Message 016을 사용합니다. Grid 등록 코드는 다음 O01 예제를 참고하세요.'
    },
    'O01 Include · INIT_ALV에서 두 Click Event 등록': {
      kind: 'ALV Grid · Event 등록',
      placement: 'O01의 INIT_ALV에서 GO_ALV_GRID 생성 성공 후 SET_TABLE_FOR_FIRST_DISPLAY 호출 전에 작성합니다.',
      input: '일반 열 CARRID를 두 번 누르고 HOTSPOT을 지정한 NAME을 한 번 누릅니다.',
      expected: '각각 ON_DOUBLE_CLICK과 ON_HOTSPOT에서 클릭한 행의 번호와 열 이름을 확인할 수 있습니다.',
      requirements: 'C01에 두 Method를 작성하고 F01의 SET_FIELDCATALOG에서 NAME 열의 HOTSPOT을 켜세요.'
    },
    'TOP · F01에서 예약마다 Invoice Detail 표시': {
      kind: 'ALV List · 행마다 Button Style 준비',
      placement: 'TOP에서 출력 행을 확장하고 F01의 GET_DATA에서 예약 조회가 끝난 뒤 LOOP를 실행합니다. 기존 TS_DATA에는 BTN_TEXT와 ITAB_BTN만 추가합니다.',
      input: '예약을 GT_DATA에 조회한 뒤 GET_DATA의 LOOP를 실행합니다.',
      expected: '각 행의 BTN_TEXT에는 Invoice Detail이 들어 있고, ITAB_BTN에는 BTN_TEXT의 Button Style이 한 건씩 있습니다.',
      requirements: 'GT_DATA는 TS_DATA를 행으로 쓰는 Standard Table입니다. 화면에 표시하려면 다음 예제의 Layout과 Field Catalog도 연결하세요.'
    },
    'F01 · O01에서 Button 열과 Layout 연결': {
      kind: 'ALV List · Button 열 표시',
      placement: 'F01의 SET_LAYOUT과 SET_FIELDCATALOG에 해당 부분을 넣습니다. O01의 기존 INIT_ALV에서 최초 표시 호출의 인자를 보완합니다.',
      input: 'BTN_TEXT와 ITAB_BTN을 채운 GT_DATA로 Screen 0100을 처음 엽니다.',
      expected: 'Invoice Button 열에 예약마다 Invoice Detail 버튼이 보입니다. ITAB_BTN은 별도 열로 나타나지 않습니다.',
      requirements: 'GO_ALV_GRID를 먼저 생성합니다. BTN_TEXT의 길이는 20, 열 위치인 COL_POS는 14로 둡니다.'
    },
    'C01 Include · BUTTON_CLICK으로 Screen 0110 열기': {
      kind: 'ALV List · BUTTON_CLICK과 상세 화면',
      placement: 'C01의 PUBLIC SECTION에 Method를 선언하고 같은 Class의 IMPLEMENTATION에 본문을 작성합니다.',
      input: '목록에서 Invoice Detail을 누릅니다.',
      expected: '클릭한 행의 BOOKID가 Screen 0110에 표시됩니다.',
      requirements: 'LCL_EVENT_HANDLER를 먼저 선언합니다. 같은 Program의 Screen 0110에 GS_DATA-BOOKID를 배치하고 활성화하세요.'
    },
    'O01 Include · INIT_ALV에서 BUTTON_CLICK 등록': {
      kind: 'ALV List · Event 등록',
      placement: 'O01의 INIT_ALV에서 Grid 생성 후 SET_TABLE_FOR_FIRST_DISPLAY 호출 전에 작성합니다.',
      input: 'Screen 0100에서 Invoice Detail을 누릅니다.',
      expected: '해당 Grid에서 C01의 ON_BUTTON_CLICK이 실행됩니다.',
      requirements: 'C01에 ON_BUTTON_CLICK을 선언하고 구현하세요. FOR 뒤에는 Button을 표시한 Grid를 지정합니다.'
    },
    'C01 Include · TOOLBAR에서 STB_BUTTON으로 FC1과 FC2 추가': {
      kind: 'ALV Toolbar · 사용자 Button 표시',
      placement: 'C01의 PUBLIC SECTION에 두 Method를 선언하고 같은 Class의 IMPLEMENTATION에 ON_TOOLBAR를 작성합니다.',
      input: 'ON_USER_COMMAND를 구현하고 O01에서 두 Method를 등록한 뒤 Screen 0100을 엽니다.',
      expected: 'Grid Toolbar에 구분선, Button 1, 아이콘이 순서대로 보입니다. 아이콘 위에 마우스를 놓으면 Button 2가 표시됩니다.',
      requirements: 'E_OBJECT의 MT_TOOLBAR에 구분선과 두 Button을 추가합니다.'
    },
    'C01 Include · USER_COMMAND에서 Function Code별 동작 연결': {
      kind: 'ALV Toolbar · 버튼별 동작 처리',
      placement: 'C01의 IMPLEMENTATION에서 ON_TOOLBAR의 ENDMETHOD 다음에 ON_USER_COMMAND를 작성합니다.',
      input: 'Grid 위의 Button 1과 아이콘을 각각 한 번 누르고 E_UCOMM에 전달된 값을 확인합니다.',
      expected: 'FC1이면 Button 1 Clicked, FC2이면 Button 2 Clicked가 한 번씩 표시됩니다.',
      requirements: '앞 예제에서 지정한 FUNCTION과 WHEN의 값이 같아야 합니다.'
    },
    'O01 Include · INIT_ALV에서 Toolbar Event 등록': {
      kind: 'ALV Toolbar · Event 등록',
      placement: 'O01의 INIT_ALV에서 Grid 생성 후 SET_TABLE_FOR_FIRST_DISPLAY 호출 전에 작성합니다.',
      input: 'Screen 0100을 열고 Toolbar의 두 Button을 각각 누릅니다.',
      expected: 'ON_TOOLBAR에서 Button을 만들고 클릭하면 ON_USER_COMMAND가 실행됩니다.',
      requirements: 'C01에 두 Method를 선언하고 구현하세요. 두 줄의 FOR 뒤에는 같은 Grid 이름을 씁니다.'
    },
    'C01 Include · Context Menu 불러오기': {
      kind: 'ALV Grid · Context Menu',
      placement: 'C01의 LCL_EVENT_HANDLER에서 CLASS-METHODS는 PUBLIC SECTION에, METHOD 본문은 IMPLEMENTATION에 작성합니다.',
      input: '다음 O01 코드로 등록한 뒤 Grid의 Cell에서 마우스 오른쪽 버튼을 누릅니다.',
      expected: 'E_OBJECT에 SE41에서 만든 메뉴 항목이 추가됩니다.',
      requirements: '현재 Program의 Context Menu를 Activate하고 ZMENU를 실제 GUI Status 이름에 맞춥니다.'
    },
    'O01 Include · INIT_ALV에서 CONTEXT_MENU_REQUEST 등록': {
      kind: 'ALV Grid · Event 등록',
      placement: 'O01의 INIT_ALV에서 GO_ALV_GRID를 생성한 직후 최초 표시 전에 작성합니다.',
      input: 'Grid에서 마우스 오른쪽 버튼을 누릅니다.',
      expected: 'C01의 ON_CONTEXT_MENU_REQUEST가 실행됩니다.',
      requirements: 'C01에 선언한 Static Method와 실제 Grid 이름을 확인합니다.'
    },
    '노선 목록으로 SFLIGHT 조회 · FOR ALL ENTRIES': {
      kind: 'Open SQL · 노선별 항공편 조회',
      placement: 'DATA는 선언부에, SORT부터 ENDIF까지는 GT_SPFLI에 조회할 노선을 담은 뒤 작성합니다.',
      input: 'GT_SPFLI에 LH/0400과 LH/0402를 담아 실행한 뒤, 빈 목록으로 다시 실행합니다.',
      expected: '첫 실행에서는 두 노선에 해당하는 항공편만 담깁니다. 빈 목록에서는 SELECT를 건너뛰고 GT_FLIGHTS에 이전 결과도 남지 않습니다.',
      requirements: 'GT_SPFLI는 조회 조건으로 쓸 목록입니다. 이미 선언한 변수는 다시 선언하지 마세요.'
    },
    'PUSHBUTTON · HID로 PA_CON 숨기기': {
      input: 'F8로 실행하고 항공편 번호를 입력한 후 숨기기 버튼을 누릅니다. 이어서 Enter를 누릅니다.',
      expected: 'SSCRFIELDS-UCOMM에 HID가 전달되고 PA_CON 입력칸이 사라집니다. Enter를 눌러도 입력칸은 계속 숨겨져 있습니다.',
      placement: 'Executable Program에 전체 예제를 작성합니다. INITIALIZATION에서 버튼 문구를 지정하고 AT SELECTION-SCREEN에서 명령을 받습니다.',
      requirements: 'SPFLI-CONNID와 SSCRFIELDS를 사용합니다. USER-COMMAND hid와 CASE의 WHEN \'HID\'가 일치해야 합니다.'
    },
    'SELECT-OPTIONS · SCREEN-NAME과 MODIF ID로 입력칸 찾기': {
      kind: 'Selection Screen · 입력칸을 묶어서 제어하는 부분 코드',
      input: 'LOW와 HIGH를 입력하고 숨기기를 누릅니다. Debugger에서 SCREEN-NAME과 SCREEN-GROUP1을 비교합니다.',
      expected: 'CON 그룹의 입력 요소가 함께 사라집니다. CS 조건으로 바꾸면 이름에 SO_CON이 들어간 요소가 선택됩니다.',
      placement: 'PUSHBUTTON 예제에서 PA_CON 선언을 DATA와 SELECT-OPTIONS로 교체합니다. AT SELECTION-SCREEN OUTPUT의 IF gv_hide 안에서 LOOP 구간을 교체합니다.',
      requirements: '앞 예제의 BTN, GV_HIDE와 Event Block을 유지합니다. IF 조건 두 줄 중 하나만 사용하세요.'
    },
    'GS_DATA Case 1 · 출력 Work Area로 계산값 전달': {
      input: '현재 예약을 gs_data로 읽고, 단위 변환이 성공해 gv_miles에 이번 예약의 MI 값이 들어 있는 상태입니다.',
      expected: 'gs_output을 비운 뒤 이름이 같은 필드와 이번 예약의 MI 값이 들어갑니다. distid는 MI로 맞춥니다. gt_data는 바뀌지 않으며, 이 부분 코드만으로 gt_output에 행이 추가되지는 않습니다.',
      placement: '예약 LOOP 안에서 이번 예약의 변환 성공을 확인한 뒤, 분기·건수 설정 및 COLLECT/APPEND 전에 넣습니다.',
      requirements: 'gs_data·gs_output 선언과 숫자형 gv_miles, gs_output의 숫자형 mileage 및 단위 distid 필드가 필요합니다. 변환 호출 자체는 포함하지 않은 부분 코드입니다. 원답안의 gs_output 직접 반환 방식과 둘 중 하나를 사용하세요.'
    },
    'GS_DATA Case 2 · 계산값을 GT_DATA에 반영': {
      input: 'LOOP AT gt_data INTO gs_data 안에서 현재 예약의 변환이 성공했고 gv_miles=600인 상황입니다.',
      expected: 'gs_data-mileage와 gt_data의 현재 예약 행 mileage가 600으로 바뀝니다. 원본 distance·distid와 다른 행은 그대로입니다. DB 저장은 하지 않습니다.',
      placement: '현재 gt_data를 반복하는 LOOP 안에서 각 예약의 MI 변환 성공을 확인한 직후, ENDLOOP 전에 넣습니다.',
      requirements: 'gt_data는 STANDARD TABLE로 선언하고 행 타입에 원본 distance·distid와 별도 숫자형 mileage를 준비합니다. gs_data는 LIKE LINE OF gt_data, gv_miles는 소수 자릿수가 맞는 숫자형입니다. 변환 호출은 포함하지 않았습니다.'
    },
    '검색조건 위치 · DB에서 계산 재료 조회': {
      input: 'so_id의 고객 조건과 so_fdt의 비행일 조건. 예: 한 해의 1월 1일~12월 31일을 입력합니다.',
      expected: '고객·비행일 조건을 만족하고 취소되지 않은 예약 한 건당 gt_data에 한 행이 들어갑니다. 같은 고객·날짜의 여러 예약도 각각 남으며 아직 고객별 건수를 계산하지 않습니다.',
      placement: 'START-OF-SELECTION에서 고객별 집계 LOOP를 시작하기 전에 넣습니다.',
      requirements: 'SCUSTOM·SBOOK이 있는 교육 시스템용 부분 코드입니다. gt_data에는 id TYPE scustom-id, fldate TYPE sbook-fldate를, gs_data는 LIKE LINE OF gt_data로 선언합니다. so_id·so_fdt는 해당 타입 변수를 FOR 대상으로 선언한 SELECT-OPTIONS여야 합니다.'
    },
    '검색조건 위치 · 계산용 행 반복 후 출력용 결과 필터': {
      input: 'SCUSTOM의 대상 고객 A·B·C가 gt_output에 각각 한 행씩 있고, 앞의 조회로 gt_data에 A의 예약 2행·B의 예약 1행·C의 예약 0행이 들어 있다고 가정합니다. pa_cnt=2입니다.',
      expected: '집계 직후 gt_output 각 행의 book_cnt는 A=2·B=1·C=0입니다. DELETE 후 A만 출력용 Table에 남습니다. 계산용 gt_data와 DB의 고객·예약 행은 그대로입니다.',
      placement: 'DB 조회 후 START-OF-SELECTION에 넣고, 마지막 DELETE까지 수행한 뒤 ALV를 호출합니다.',
      requirements: 'gt_output은 id TYPE scustom-id와 book_cnt TYPE i를 가진 STANDARD TABLE이며 고객별 행을 먼저 채워야 합니다. gs_output은 LIKE LINE OF gt_output, gt_data·gs_data는 앞의 조회 예제 선언을 사용합니다. 선언부에 PARAMETERS pa_cnt TYPE i DEFAULT 2.를 추가하고 필요하면 음수 입력을 검사하세요.'
    },
    'Internal Table 만들기 · Local Structure': {
      input: 'SBOOK의 CUSTOMID·FLDATE 필드 타입을 참조합니다.',
      expected: '두 필드로 된 Structure Type ts_data만 정의됩니다. gt_data·gs_data 변수나 데이터 행은 아직 만들어지지 않습니다.',
      placement: 'REPORT 선언 아래의 선언부에 넣고, 다음 단계의 DATA 선언보다 먼저 둡니다.'
    },
    'Internal Table 만들기 · Local 타입으로 변수 선언': {
      input: '앞 단계에서 정의한 Structure Type ts_data',
      expected: 'gt_data는 빈 STANDARD TABLE, gs_data는 같은 행 타입의 초기값 Work Area가 됩니다.',
      placement: 'ts_data 정의 뒤의 선언부에 넣습니다. Global 타입 버전과 둘 중 하나만 선택하세요.'
    },
    'Internal Table 만들기 · Global 타입으로 변수 선언': {
      input: 'SE11에서 CUSTOMID·FLDATE 순서로 만들고 Activate한 Structure ZS_BOOKING_F##',
      expected: 'Global Structure를 행 타입으로 쓰는 빈 gt_data와 별도 Work Area gs_data가 선언됩니다.',
      placement: 'REPORT 아래 선언부에 넣습니다. ##은 본인 번호로 바꾸고 Local 타입 버전과 둘 중 하나만 선택하세요.'
    },
    'Internal Table 만들기 · 예약 조회와 한 행 읽기': {
      input: 'so_id는 고객 ID 범위 또는 비움, so_date는 한 해의 1월 1일~12월 31일. 예: 20260101~20261231',
      expected: '입력 조건에 맞고 취소되지 않은 SBOOK 예약이 gt_data에 담깁니다. LOOP마다 gs_data에 한 행이 들어오고 고객 ID·비행일이 출력됩니다. 0행이면 출력이 없습니다.',
      placement: 'REPORT 아래에 앞 단계의 타입과 gt_data·gs_data를 먼저 선언하고 이 코드를 붙입니다. 이미 START-OF-SELECTION이 있으면 SELECT·LOOP 부분을 그 Event 안에 넣으세요.',
      requirements: 'SBOOK 교육용 Table이 있는 Standard ABAP 시스템용 구문법 예제입니다. CUSTOMID·FLDATE 순서의 행 타입을 사용합니다. 실제 행 수는 시스템 데이터와 입력 조건에 따라 달라집니다.'
    },
    '11/30 · 원본과 출력용 Internal Table 선언': {
      input: 'YVSAWON_F00 · YSSAWON_F00 · YT1001_F00 · DD07V가 있는 수업 시스템',
      expected: '원본·출력·성별 설명 Internal Table과 성별 조건 Range Table이 비어 있는 상태로 선언됩니다.',
      placement: 'Report 선언부에 넣습니다. 이 페이지의 코드는 강사님 답안의 부분 발췌입니다.'
    },
    '11/30 · 공통 Domain 목록 미리 받기': {
      input: 'Domain YDGESCH_F00와 GT_GENTEXT 선언',
      expected: '호출 성공 시 GT_GENTEXT에 Fixed Values와 Text 목록이 채워집니다. 오류 처리 본문은 원답안처럼 비어 있습니다.',
      placement: 'INITIALIZATION Event입니다. 입력 조건과 무관한 공통 목록을 준비합니다.'
    },
    '11/30 · Selection Screen과 입력 검사': {
      input: 'SO_PERNR·SO_ORGEH·SO_YEAR, 성명·부서명, 성별 Radio Button',
      expected: '성별 전체가 기본 선택됩니다. 성명·부서명이 비어 있으면 통과하고, 입력한 값이 1~2자이면 Message E007/E008로 실행을 막습니다.',
      placement: '입력 항목은 선언부, 검사는 AT SELECTION-SCREEN Event에 둡니다.',
      requirements: 'GS_DATA 선언, YVSAWON_F00, Message Class ZMESSAGE_F00의 007·008이 필요합니다.'
    },
    '11/30 · Radio Button을 Range Table로 만들기': {
      input: '비어 있는 RT_GESCH와 선택한 PA_ALL / PA_MAN / PA_WON',
      expected: 'PA_MAN이면 I/EQ/1, PA_WON이면 I/EQ/2 한 행이 추가됩니다. PA_ALL이면 빈 Range를 유지해 성별을 제한하지 않습니다.',
      placement: 'START-OF-SELECTION에서 SELECT 전에 수행합니다. 재호출할 때는 기존 Range를 먼저 비웁니다.'
    },
    '11/30 · 출생년도 첫 행을 날짜로 바꾸기': {
      input: 'SO_YEAR 첫 행의 LOW/HIGH. 예: 1990 ~ 2000',
      expected: '예시 입력이면 GV_BEGDA=19900101, GV_ENDDA=20001231입니다. 첫 행이 없으면 19000101~99991231입니다. SIGN/OPTION은 이 발췌에서 처리하지 않습니다.',
      placement: 'START-OF-SELECTION의 SELECT 앞에 둡니다. GV_BEGDA·GV_ENDDA는 TYPE DATS로 먼저 선언합니다.',
      requirements: '포함 연도/구간 입력 전제입니다. 원답안의 중복 마침표 한 곳을 수정했습니다.'
    },
    '11/30 · Classic SELECT로 원본 조회': {
      input: '입력 조건으로 준비한 GV_NAME·GV_ORGTX, RT_GESCH, GV_BEGDA·GV_ENDDA',
      expected: '모든 WHERE 조건을 만족하는 View 행이 GT_DATA에 들어갑니다. 성별 설명·나이·근속년수는 아직 가공 전입니다.',
      placement: 'START-OF-SELECTION 안에서 CASE와 출생년도 변환을 먼저 실행하고 SELECT합니다.',
      requirements: 'YVSAWON_F00 View, GT_DATA 선언과 TYPE STRING의 GV_NAME·GV_ORGTX 선언이 필요합니다. @ 없는 Classic Open SQL 발췌입니다.'
    },
    '11/30 · LOOP에서 출력 한 행 만들기': {
      input: '조회된 GT_DATA, 미리 받은 GT_GENTEXT, 비어 있는 GT_OUTPUT',
      expected: '원본 각 행의 동일 이름 필드·성별 설명·나이·근속년수를 GS_OUTPUT에 채워 GT_OUTPUT에 한 행씩 추가합니다.',
      placement: 'SELECT 뒤에 둡니다. GV_WYEAR TYPE INT4와 원본·출력 Work Area 선언이 필요합니다.',
      requirements: 'Z_CALC_AGE_F00 및 FIMA_DAYS_AND_MONTHS_AND_YEARS의 실제 Interface·Exceptions를 확인하세요. Custom Function Module 내부는 제공되지 않아 만 나이 계산 검증은 별도입니다.'
    },
    '11/30 · SALV 연결과 표시': {
      input: '모든 출력 행을 채운 GT_OUTPUT',
      expected: 'SALV 생성 성공 시 Column 폭을 자동 조정한 결과 목록을 표시합니다. 원답안의 CATCH 본문은 비어 있습니다.',
      placement: 'GO_SALV·GO_COLUMNS는 선언부, TRY~ENDTRY는 메인 ENDLOOP 뒤에 둡니다.',
      requirements: 'CL_SALV_TABLE을 사용할 수 있는 SAP GUI 기반 Standard ABAP 환경이 필요합니다.'
    },
    'Open SQL 기본 조회': classicSqlExample('p_carr = LH', 'LH가 있으면 항공사 코드·이름·통화가 출력되고, 없으면 조회 결과가 없습니다가 출력됩니다.'),
    '항공사 이름과 가장 빠른 운항일': classicSqlExample('p_carr = LH', '항공사 이름과 해당 항공사의 가장 이른 운항일 한 건을 출력합니다. 같은 날짜라면 노선 번호가 작은 행을 선택합니다. 데이터가 없는 조회 부분은 출력되지 않습니다.'),
    '이름 기준으로 Work Area와 테이블에 받기': classicSqlExample('SCARR의 LH 행', '대상 필드 순서가 달라도 이름으로 매핑됩니다. LH가 있으면 코드·이름과 행 수 1, 없으면 행 수 0이 출력됩니다.'),
    '조회 결과를 이어 담기': classicSqlExample('SCARR의 LH·AA 행', '두 항공사가 모두 있으면 합친 행 수 2, 다시 채운 행 수 1입니다. 없는 항공사는 추가되지 않습니다.'),
    '선택 범위와 문자열 조건': classicSqlExample('s_carr에 항공사 범위 입력 또는 비워 두기', '선택한 코드 범위 안에서 이름이 L 또는 A로 시작하는 항공사만 코드순으로 출력됩니다. 범위를 비우면 코드 제한 없이 이름 조건을 적용합니다.'),
    '항공사별 좌석 집계': classicSqlExample('SFLIGHT에 저장된 데이터', '총 좌석 수가 양수인 운항을 대상으로 항공사별 건수와 점유 좌석 통계를 출력합니다. 조건을 만족하는 운항이 2건 미만인 항공사는 제외됩니다.'),
    '집계 결과와 실제 원본 건수 비교': classicSqlExample('carrid가 LH이면서 AA인 불가능한 조건', '원본 0건에도 집계 결과 한 행이 생겨 0, 0, 0, 1이 출력됩니다. 순서는 matched, max_occupied, sy-subrc, sy-dbcnt입니다.'),
    '항공사와 독일 출발 노선 연결': classicSqlExample('SCARR·SPFLI의 현재 데이터', '항공사별 독일 출발 노선을 출력합니다. 해당 노선이 없는 항공사도 표시되며 오른쪽 열은 ABAP 초기값으로 보입니다.'),
    '노선이 있는 항공사만 조회': classicSqlExample('SCARR·SPFLI의 현재 데이터', 'SPFLI에 노선이 하나 이상 있는 항공사를 한 행씩 코드순으로 출력합니다.'),
    '빈 기준 테이블을 막는 FOR ALL ENTRIES': classicSqlExample('독일 출발 노선과 운항 데이터', '해당 노선의 운항 건수를 출력합니다. 기준 노선이 없으면 두 번째 조회를 실행하지 않고 조회할 노선이 없습니다를 출력합니다.'),
    '[신문법] 단건 조회: SELECT SINGLE과 UP TO 1 ROWS 비교': sqlExample('p_carr = LH', 'SCARR에서 LH 항공사 기본 정보를 1건 출력하고, SFLIGHT에서 최저 운임·가장 이른 운항일 1건을 출력합니다.'),
    '[신문법] 다건 조회: INTO TABLE과 CORRESPONDING FIELDS OF TABLE': sqlExample('SPFLI의 DE·US·LH 노선 데이터', '독일 출발 노선 수, 미국 출발 노선을 이어 담은 합산 노선 수, LH 노선의 비행시간 내림차순 목록이 순서대로 출력됩니다.'),
    '[신문법] SCUSTOM 조건 조회: SELECT-OPTIONS·LIKE·BETWEEN': sqlExample('so_id 비움 또는 고객 ID 범위, p_cntry = DE', '독일 고객 중 이름이 A 또는 S로 시작하고 할인율이 000~020 사이인 고객을 최대 20건 출력합니다.'),
    '[신문법] SBOOK 예약 집계: GROUP BY와 HAVING': sqlExample('p_year = 2026 (취소되지 않은 SBOOK 예약)', '해당 연도에 5건 이상 예약이 있는 항공사·통화 조합별 예약 건수, 총액, 최초/최종 예약일을 출력합니다.'),
    '[신문법] SCARR·SPFLI·SFLIGHT 다중 LEFT OUTER JOIN': sqlExample('SCARR·SPFLI·SFLIGHT의 현재 데이터', '모든 항공사를 유지하면서 독일 출발 노선과 운항일·점유 좌석을 최대 30건 출력합니다. 독일 노선이 없는 항공사는 오른쪽 열이 초기값으로 보입니다.'),
    '[신문법] SCUSTOM·SBOOK: FOR ALL ENTRIES 안전 패턴과 EXISTS': sqlExample('SCUSTOM·SBOOK의 독일 고객과 취소되지 않은 예약', '예약 이력이 있는 독일 고객 최대 20명을 먼저 조회한 뒤, 중복 키를 제거한 기준 테이블로 해당 고객들의 예약 상세 총 건수를 출력합니다.'),
    '[신문법] SFLIGHT SQL 표현식: CASE·산술식·COALESCE': sqlExample('p_carr = LH', 'LH 운항편의 잔여 좌석(seatsmax - seatsocc), 좌석 상태(만석/마감임박/여유), 도착 도시(미등록 시 기본값)를 최신 운항일순으로 최대 20건 출력합니다.'),
    '[구문법] 단건 조회: SELECT SINGLE과 UP TO 1 ROWS 비교': classicSqlExample('p_carr = LH', '구문법(공백 구분·@ 미사용)으로 SCARR에서 LH 항공사 1건과 SFLIGHT 최저 운임·가장 이른 운항일 1건을 출력합니다.'),
    '[구문법] 다건 조회: INTO TABLE과 CORRESPONDING FIELDS OF TABLE': classicSqlExample('SPFLI의 DE·US·LH 노선 데이터', '구문법 사전 선언 테이블과 DESCRIBE TABLE로 독일 출발 노선 수, 합산 노선 수, LH 비행시간 내림차순 목록을 출력합니다.'),
    '[구문법] SCUSTOM 조건 조회: SELECT-OPTIONS·LIKE·BETWEEN': classicSqlExample('so_id 비움 또는 고객 ID 범위, p_cntry = DE', '구문법 WHERE(id IN so_id, @ 미사용)로 독일 고객 중 이름이 A 또는 S로 시작하고 할인율이 000~020 사이인 고객을 최대 20건 출력합니다.'),
    '[구문법] SBOOK 예약 집계: GROUP BY와 HAVING': classicSqlExample('p_year = 2026 (취소되지 않은 SBOOK 예약)', '구문법 공백 구분 GROUP BY와 사전 선언 Structure로 5건 이상 예약이 있는 항공사·통화 조합별 통계를 출력합니다.'),
    '[구문법] SCARR·SPFLI·SFLIGHT 다중 LEFT OUTER JOIN': classicSqlExample('SCARR·SPFLI·SFLIGHT의 현재 데이터', '구문법 공백 구분 다중 LEFT OUTER JOIN으로 모든 항공사와 독일 출발 노선·운항일·점유 좌석을 최대 30건 출력합니다.'),
    '[구문법] SCUSTOM·SBOOK: FOR ALL ENTRIES 안전 패턴과 EXISTS': classicSqlExample('SCUSTOM·SBOOK의 독일 고객과 취소되지 않은 예약', '구문법 EXISTS와 @ 없는 FOR ALL ENTRIES IN lt_keys로 예약 이력이 있는 독일 고객 수와 예약 상세 총 건수를 출력합니다.'),
    '[구문법] SFLIGHT 가공: Classic SELECT 후 LOOP 계산·분기': classicSqlExample('p_carr = LH', '구문법 SELECT로 원본 컬럼을 먼저 읽은 뒤 ABAP LOOP에서 잔여 좌석·좌석 상태(만석/마감임박/여유)·도착 도시 기본값(미등록)을 계산해 최대 20건 출력합니다.'),
    'Local Class의 Static Method': {input:'iv_number = 5', expected:'10이 출력됩니다.'},
    'Structure Type과 Structure Variable': {input:'carrid = LH, carrname = Lufthansa', expected:'LH Lufthansa / Lufthansa가 출력됩니다.', requirements:'SCARR 교육용 테이블이 있는 시스템에서 실행하세요.'},
    '같은 이름의 필드만 복사': {input:'원본 gs_spfli(LH / 0400 / FRANKFURT), 대상 gs_flight-seatsocc = 320', expected:'LH 0400 320이 출력됩니다. seatsocc는 원본에 같은 이름의 필드가 없어 유지되고, cityfrom은 대상에 없어 복사되지 않습니다.', requirements:'SPFLI·SFLIGHT 교육용 테이블이 있는 시스템에서 실행하세요.'},
    'Structure 하나를 기준으로 읽어 보기': {input:'Structure Type ts_flight가 먼저 정의되어 있어야 합니다.', expected:'gs_flight와 gs_flight2는 ts_flight와 같은 타입의 Work Area이고, gt_flights는 ts_flight를 한 행 타입으로 쓰는 빈 Internal Table입니다. 기존 값이나 Table 행을 복사하지 않으며 출력문은 없습니다.', placement:'REPORT 선언 아래에 이어지는 Local Type 예제의 ts_flight 정의를 먼저 넣고, 그 뒤에 이 DATA 선언을 넣으세요. 표의 선언들은 개별 비교 예시이므로 같은 이름의 변수를 중복 선언하지 마세요.'},
    '비교 예제의 Local Type 선언': {input:'별도 입력 없음', expected:'로컬 structure ts_flight와 로컬 table type tt_flights가 정의됩니다. 타입만 정의하므로 데이터 변수나 테이블 행은 생성되지 않으며 출력문도 없습니다.', placement:'REPORT 선언 아래, 이어지는 표의 DATA 선언보다 먼저 넣으세요.', requirements:'BC400_S_FLIGHT와 S_CARR_ID·S_CONN_ID·S_DATE·S_SEATSMAX·S_SEATSOCC Data Element가 있는 수업 실습 시스템 기준입니다.'},
    '행 타입과 세 가지 테이블 선언': {input:'별도 입력 없음', expected:'SPFLI 필드 기반의 빈 Internal Table 3개와 초기값의 Work Area gs_spfli가 선언됩니다. 출력문은 없습니다.', requirements:'SPFLI 교육용 테이블이 있는 시스템에서 실행하세요.'},
    'Internal Table 조작 전체 예제': {input:'LH 0400 (FRANKFURT, 545분) / AA 0017 (NEW YORK, 361분)', expected:'LH 0400 FRANKFURT 560만 출력됩니다. LH 0400의 비행시간(fltime)을 수정하고 AA 0017을 삭제한 결과입니다.', requirements:'SPFLI 교육용 테이블이 있는 시스템에서 실행하세요.'},
    '비행시간 내림차순·항공사 오름차순': {input:'gt_spfli에 비행시간(fltime)과 항공사 코드(carrid)가 있는 여러 행', expected:'비행시간 내림차순, 동점이면 항공사 코드 오름차순으로 행 순서가 바뀝니다. 출력문은 없습니다.', requirements:'Internal Table 조작 전체 예제의 gt_spfli 선언과 데이터 추가 뒤에 넣고 디버거에서 확인하세요.'},
    'Header Line과 테이블 본문 구분': {input:'Header Line에 SCARR 행(LH / Lufthansa)을 담아 한 행 추가', expected:'1, 0이 순서대로 출력됩니다. 첫 CLEAR는 Header Line만, 두 번째 CLEAR는 본문을 비웁니다.', requirements:'SCARR 교육용 테이블이 있고 Header Line을 허용하는 클래식 실행 가능 Report에서 기존 문법 학습용으로만 사용하세요. Class 내부나 ABAP Cloud용 예제가 아닙니다.'},
    'SELECT-OPTIONS와 cl_demo_output 출력': classicSqlExample('so_carr에 항공사 범위 입력 또는 비워 두기', '선택 조건에 맞는 SPFLI 노선 목록이 cl_demo_output 화면에 표 형태로 출력됩니다. 조건을 비워 두면 전체 노선이 출력됩니다.'),
    'Classic ABAP Report 이벤트 흐름': classicSqlExample('Selection Screen 초기값 LH 그대로 실행하거나 다른 항공사 범위 입력', '초기 화면에 LH가 미리 채워지며, 조건을 모두 비우고 실행하면 오류 메시지가 표시됩니다. 유효한 조건으로 실행하면 SPFLI 노선 목록이 cl_demo_output으로 출력됩니다.'),
    '고객별 예약 건수 조회 Report 사고 흐름 전체 예제': {input:'so_id에 고객 ID 범위 입력(또는 비워 두기), so_date에 예약일 범위 입력(초기값: 올해 1월 1일~오늘)', expected:'so_date를 비우고 실행하면 AT SELECTION-SCREEN에서 오류 메시지가 표시됩니다. 유효한 기간으로 실행하면 SCUSTOM 고객 목록에 기간 내 SBOOK 예약 건수(bookcnt)와 등급(10건 초과 P, 5~10건 G, 4건 이하 S)이 합쳐져 cl_demo_output 표로 출력됩니다.', requirements:'Classic Open SQL 기준입니다. SCUSTOM·SBOOK 교육용 테이블이 있는 Standard ABAP 시스템에서 실행하세요. 실제 출력은 현재 클라이언트의 데이터와 예약일 범위에 따라 달라집니다.'},
    'Data Element를 참조한 PARAMETERS와 변수 선언': {input:'p_carr = LH, p_conn = 0400 (또는 F4 Search Help로 선택)', expected:'Selection Screen에서 S_CARR_ID·S_CONN_ID의 Field Label과 F4 도움말을 확인할 수 있으며, 실행 시 일치하는 노선의 출발 도시 -> 도착 도시(예: LH 0400 FRANKFURT -> NEW YORK)가 출력됩니다.', requirements:'Classic Open SQL 기준입니다. SPFLI 테이블과 S_CARR_ID·S_CONN_ID Data Element가 있는 시스템에서 실행하세요.'},
    'Nested Structure와 INCLUDE TYPE 접근 비교': {input:'carrid = LH, connid = 0400, cityfrom = FRANKFURT, cityto = NEW YORK', expected:'Nested : LH FRANKFURT NEW YORK / Include : LH FRANKFURT NEW YORK 두 줄이 출력됩니다. Nested structure는 route를 한 번 더 거쳐 접근하고, INCLUDE TYPE은 바로 하위 필드명으로 접근합니다.', requirements:'SPFLI·SFLIGHT 교육용 테이블이 있는 시스템에서 실행하세요.'},
    'Deep Structure와 전역 Table Type 활용': {input:'SCARR·SPFLI의 LH 항공사 데이터', expected:'LH 항공사의 코드·이름과 SPFLI에서 조회되어 gs_carrier-routes Internal Table 컴포넌트에 담긴 보유 노선 수가 출력됩니다.', requirements:'Classic Open SQL 기준입니다. SCARR·SPFLI 교육용 테이블이 있는 시스템에서 실행하세요. 실제 출력은 현재 클라이언트의 데이터에 따라 달라집니다.'},
    'Table Buffer 조회와 BYPASSING BUFFER': {input:'SCARR 테이블의 LH 항공사 행', expected:'버퍼/표준 조회와 DB 직접 조회(BYPASSING BUFFER) 모두 LH와 항공사 이름(Lufthansa)을 출력합니다. Table Buffer가 활성화된 환경에서는 첫 조회가 Application Server 버퍼를 활용하고, 두 번째 조회는 버퍼를 우회해 DB에서 직접 읽습니다.', requirements:'Classic Open SQL 기준입니다. SCARR 교육용 테이블이 있는 시스템에서 실행하세요.'},
    'Text Table(T005T)과 sy-langu로 언어별 국가명 조회': {input:'p_carr = LH (현재 로그온 언어 sy-langu 기준)', expected:'LH 항공사의 각 노선과 출발 국가 코드(countryfr)에 대응하는 표준 Text Table(T005T)의 현재 로그온 언어별 국가명(landx), 출발/도착 도시가 출력됩니다.', requirements:'Classic Open SQL 기준입니다. SPFLI 교육용 테이블과 표준 국가 Text Table(T005T)이 있는 시스템에서 실행하세요.'},
    'MATCHCODE OBJECT와 AS LISTBOX로 Search Help 적용': {input:'p_carr에서 F4 Search Help(h_scarr)로 LH 선택, 또는 p_carrlb 드롭다운 리스트박스에서 항공사 선택', expected:'Selection Screen에서 p_carr은 h_scarr F4 도움말로, p_carrlb는 길이 20의 드롭다운 리스트박스로 표시됩니다. 실행 시 선택한 항공사의 코드·이름·통화(예: LH Lufthansa EUR)가 출력됩니다.', requirements:'Classic Open SQL 기준입니다. SCARR 교육용 테이블, S_CARR_ID Data Element, 표준 Search Help H_SCARR가 있는 시스템에서 실행하세요. 직접 만든 Z/Y Search Help가 있다면 h_scarr 대신 해당 이름을 넣으세요.'},
    '사내 강사님 공식 답안 (ZPROG_CL5_T14_005)': {input:'초기값(pa_car = LH, pa_con = 0400, so_date = 2026.05.31 ~ 2027.06.19) 그대로 실행 또는 빈 값·연도 초과·미존재 항공사(ZZ) 테스트', expected:'입력 누락 시 gv_subrc=1(e000), 연도 ±1년 초과 시 gv_subrc=2(e001), 데이터 없음 시 gv_subrc=3(e001) 오류 메시지가 Selection Screen에 표시됩니다. 유효 조건 실행 시 SFLIGHT·SCARR INNER JOIN 결과에 SEATS_REMAIN과 STATUS(매진임박/보통/여유)가 계산되어 cl_demo_output 표로 출력됩니다.', requirements:'SE11에서 Global Structure(zbs_flight_t_14 → 본인 ZBS_FLIGHT_?_##, PRICE Currency Reference = CURRENCY 포함)와 SE91에서 Message Class(zmc_t14 → 본인 ZBASIC_MSG_?_##, 000번 및 & 자리표시자 001번)를 먼저 생성·저장한 뒤 실행하세요.'},
    'TYPE · LIKE · VALUE · CLEAR': {input:'별도 입력 없음', expected:'0, 17, 20이 각각 한 줄씩 출력됩니다.'},
    'Selection Screen에서 숫자 입력받기': {input:'p_count = 3', expected:'입력: 3 / 두 배: 6'},
    '문자와 숫자의 초기값': {input:'코드의 초기값 그대로', expected:'정수 초기값은 0 / 0000이 출력됩니다. lv_text는 공백 5자리로 초기화됩니다.'},
    'Text Symbol 사용': {input:'Text Symbol 001 = 환영합니다, 002 = 안녕하세요', expected:'환영합니다 / 안녕하세요', requirements:'편집기의 Text Element에서 001과 002를 만들고 활성화하세요. 로그온 언어의 번역에 따라 문구가 달라집니다.'},
    '짝수는 건너뛰고 7에서 종료': {input:'별도 입력 없음', expected:'1, 3, 5가 각각 한 줄씩 출력됩니다.'},
    '직접 문구': {input:'별도 입력 없음', expected:'입력값을 확인하세요라는 정보 메시지가 표시됩니다.'},
    'Message Class 예시 — ZCW와 001을 먼저 생성': {input:'로그온 사용자 이름(sy-uname)', expected:'안녕하세요 & 문구의 & 자리에 로그온 사용자 이름이 들어갑니다.', requirements:'SE91에서 Message Class ZCW와 001번 문구 «안녕하세요 &»를 먼저 생성·저장하세요.'},
    'REPORT 선언부 MESSAGE-ID로 Message Class 연결': {input:'p_carr 비우고 실행(오류 확인) 또는 LH 입력 후 실행', expected:'p_carr을 비우고 실행하면 AT SELECTION-SCREEN에서 zcw 000번 오류 메시지가 표시되어 Selection Screen에 머뭅니다. 값을 입력하고 실행하면 zcw 001번 문구의 & 자리에 sy-uname이 들어가 표시됩니다.', requirements:'SE91에서 Message Class ZCW를 생성하고 000번(예: 입력값을 입력해주세요.)과 001번(예: 안녕하세요 &) 문구를 저장한 뒤 실행하세요.'},
    '입력은 복사하고 결과는 반영': {input:'PERFORM의 입력값 3', expected:'6이 출력됩니다.'},
    'Local Class의 Instance Method': {input:'별도 입력 없음', expected:'Hello ABAP이 출력됩니다.'},
    '길이 비교': {input:'lv_text = ABAP', expected:'lv_length = 4, lv_first = 1. WRITE가 없으므로 디버거에서 확인하세요.'},
    '연결과 구분자': {input:'코드에 지정된 문자열', expected:'lv_result가 차례로 Hello ABAP → SAP ABAP → 2026-11-17이 됩니다. 각 대입 직후 디버거에서 확인하세요.'},
    '시스템 날짜에서 연·월·일 추출': {input:'예: 시스템 날짜가 20261117인 날', expected:'lv_year = 2026, lv_month = 11, lv_day = 17. 실제 값은 실행한 시스템 날짜에 따릅니다.'},
    '계산 결과 저장': {input:'-7, 밑 2와 지수 3', expected:'lv_absolute = 7, lv_power = 8. WRITE가 없으므로 디버거에서 확인하세요.', requirements:'ipow 함수를 지원하는 Standard ABAP 환경에서 실행하세요.'},
    '초기값과 범위 검사': {input:'lv_count 초기값 0, 이후 5 대입', expected:'초기값 0입니다 / 1부터 10 사이입니다 / 3이 아닙니다가 순서대로 출력됩니다.'},
    '문자 집합과 부분 문자열 구분': {input:'lv_text = cat', expected:'a, b, c 중 하나 이상 포함만 출력됩니다. CS 조건은 거짓입니다.'},
    '3을 건너뛰고 출력': {input:'별도 입력 없음', expected:'1, 2, 4, 5가 각각 한 줄씩 출력됩니다.'},
    '오류 메시지': {input:'Selection Screen에서 잘못된 값을 입력한 경우', expected:'입력 내용을 확인해 주세요. 메시지가 표시되며 Selection Screen에서 값을 수정하게 됩니다.', requirements:'실행 가능 Report의 AT SELECTION-SCREEN 이벤트에서 입력값 검증 IF문 안에 넣으세요. E 메시지는 실행 위치에 따라 동작이 달라집니다.'},
    'SELECT-OPTIONS 첫 행 검사와 조건 조회': {input:'so_carr에 LH 하나를 포함(I)·같음(EQ)으로 입력. 미입력·제외(E)·범위(BT)도 비교하세요.', expected:'미입력이나 한 줄 I/EQ 규칙에 맞지 않는 조건은 E 메시지로 막습니다. 정상 입력이면 SCARR에서 해당 항공사만 조회해 표시합니다. READ TABLE 성공은 입력 조건 한 행을 읽었다는 뜻이며, SCARR에 행이 없으면 조회 결과는 0행입니다.', requirements:'SCARR가 있는 Standard ABAP 7.5/7.52 교육 시스템에서 실행하세요. 구문법 예제이며 SAP에서 직접 실행해 검증하지 않았습니다.'},
    'Class-Based Exception (TRY ~ CATCH ~ ENDTRY)': {input:'p_num1 = 10, p_num2 = 0 (또는 0이 아닌 정수)', expected:'p_num2 = 0이면 cx_sy_zerodivide 예외가 포착되어 get_text( ) 오류 문구가 출력되고 Short Dump 없이 정상 종료됩니다. 0이 아니면 나눗셈 몫이 출력됩니다.'},
    'LOOP AT WHERE로 항공사에 맞는 행만 반복': {
      input: 'gt_spfli에 LH / 0400 / 545, AA / 0017 / 361, LH / 0401 / 530 행이 이미 있다고 가정합니다.',
      expected: 'LH 0400 545와 LH 0401 530 두 행만 출력합니다. AA 행은 처리하지 않으며 gt_spfli에는 그대로 남습니다. LH 행이 없으면 LOOP 본문을 실행하지 않습니다.',
      placement: 'gt_spfli·gs_spfli를 선언하고 gt_spfli를 채운 뒤 START-OF-SELECTION 실행부에 넣으세요.',
      requirements: '이 페이지의 ts_spfli·gt_spfli·gs_spfli 선언처럼 carrid·connid·fltime 필드가 있어야 합니다. 위 입력은 동작 설명용 예시이며 실제 조회 결과에 따라 출력이 달라집니다.'
    },
    'VALUE #( ) 기본 형태': {
      input: '안쪽 괄호마다 한 행의 Field와 값을 적습니다.',
      expected: '안쪽 괄호 수만큼 행이 들어갑니다. 기존 행은 남지 않습니다.',
      placement: 'Internal Table을 선언한 다음, 행을 넣을 실행부에 작성하세요.',
      requirements: 'ABAP 7.40 이상에서 사용하세요. <Internal Table>, <FIELD1>, <FIELD2>, <값>은 본인 Program에 맞게 바꾸세요.'
    },
    'VALUE #( )로 채우고 BASE로 추가하기': {
      input: '입력 화면 없이 F8로 실행합니다.',
      expected: 'AA American Airlines, LH Lufthansa, UA United Airlines가 차례로 출력됩니다. BASE gt_scarr를 빼면 UA 한 행만 남습니다.',
      requirements: 'ABAP 7.40 이상(BASE는 7.40 SP08 이상)과 SCARR가 필요합니다. DB Table은 조회하거나 변경하지 않습니다.'
    },
    'COLLECT로 항공사별 점유 좌석 합계 집계': {input:'LH 120, AA 95, LH 80 순으로 COLLECT 수행', expected:'LH 200 / AA 95 두 행이 출력됩니다. 같은 키(LH)의 숫자 필드 seatsocc가 자동 합산됩니다.'},
    'SBOOK 흡연자·비흡연자 예약 건수 집계 3가지 방식 (Classic ABAP)': classicSqlExample('초기값(전월 1일~전월 말일) 그대로 실행 또는 SBOOK 예약일 범위 지정', '취소되지 않은 SBOOK 예약을 항공사·흡연 여부(SMOKER)별로 집계한 건수가 cl_demo_output 표로 출력됩니다. gt_cnt1(LOOP+READ+MODIFY)·gt_cnt2(COLLECT)·gt_cnt3(GROUP BY+COUNT(*)) 모두 동일한 집계 결과를 만듭니다.'),
    'PBO · MODULE modify_screen으로 3글자 Group 동적 제어': {
      kind: 'Module Pool PBO (O01) 코드',
      input: 'SE51 Screen 0100의 각 필드 Attributes → Groups(Group1)에 SEL, ADM, TRA를 지정한 상태입니다.',
      expected: '화면이 뜨기 직전(PBO)에 SEL 그룹 필드는 입력 가능(1), ADM 그룹 필드는 비활성화+숨김(active=0), TRA 그룹 필드는 읽기 전용(input=0)으로 바뀐 상태로 Screen 0100이 표시됩니다.',
      placement: 'Screen 0100 Flow Logic의 PROCESS BEFORE OUTPUT 블록에 MODULE modify_screen.을 적고, O01 Include(MZSCREEN_F##O01)에 MODULE modify_screen OUTPUT.을 작성하세요.',
      requirements: 'SAPMZSCREEN_F##(Package ZBC410_F##) 등 Module Pool Program의 Screen 0100과 O01 Include가 필요하며, SE51에서 대상 필드의 Group1 값과 CASE의 3글자(SEL/ADM/TRA)를 대소문자까지 일치시켜야 합니다.'
    },
    'Push Button(CHG) · OK_CODE와 PBO/PAI 연동': {
      kind: 'Module Pool TOP · PBO(O01) · PAI(I01) 연동 코드',
      input: 'SE51 Screen 0100에서 대상 필드 Group1 = ADM, Push Button Function Code = CHG(대문자), Element List 맨 아래 OK 칸 = OK_CODE로 설정한 뒤 CHG 버튼을 클릭합니다.',
      expected: 'PBO(modify_screen)에서 ADM 그룹 필드의 screen-input을 제어하고, 버튼 클릭 시 PAI(user_command_0100)에서 CASE ok_code.로 CHG/BACK 분기를 실행한 뒤 CLEAR ok_code.로 비웁니다.',
      placement: '선언은 MZSCREEN_F##TOP, MODULE modify_screen OUTPUT은 MZSCREEN_F##O01, MODULE user_command_0100 INPUT은 MZSCREEN_F##I01에 나눠 작성하고 Screen 0100 Flow Logic에서 각각 호출하세요.',
      requirements: 'Package ZBC410_F##의 SAPMZSCREEN_F##과 Screen 0100·SE93 Dialog Transaction(Start object 1번)이 필요합니다. Main Program + TOP + O01 + I01 + Screen 0100을 동시에 Activate한 뒤 T-Code로 실행하세요.'
    },
    'CALL SCREEN 복귀 · SET CURSOR FIELD · Dialog Box 동적 호출': {
      kind: 'Module Pool PBO(O01) · PAI(I01) 코드',
      input: 'Screen 0100을 열거나 PAI에서 Function Code = DETAIL 버튼을 클릭해 Modal Dialog Box(Screen 0110)를 호출합니다.',
      expected: 'PBO의 SET CURSOR FIELD로 SDYN_CONN-CARRID 입력 필드에 초기 커서가 놓입니다. DETAIL 클릭 시 Screen 0110이 지정 좌표(10, 5 ~ 70, 18)에 팝업으로 열리고, 0110에서 LEAVE TO SCREEN 0.을 실행하면 0100의 CALL SCREEN 다음 줄로 복귀합니다.',
      placement: 'MODULE set_cursor_0100 OUTPUT은 MZSCREEN_F##O01(PBO), MODULE user_command_0100 INPUT은 MZSCREEN_F##I01(PAI)에 작성하고 Screen 0100 Flow Logic에서 호출하세요.',
      requirements: 'SE51에서 Screen 0110의 Screen Type을 Modal dialog box로 생성하고 각 Screen Element List의 OK 칸에 OK_CODE를 등록해 Activate해야 합니다.'
    },
    'GUI Title(SET TITLEBAR) · GUI Status(SET PF-STATUS)와 PAI 연동': {
      kind: 'Module Pool PBO(O01) · PAI(I01) Interface 연동 코드',
      input: 'SE41(Menu Painter)에서 STATUS_0100(Function Type E: EXIT/CANC, Normal: BACK/SAVE)과 TITLE_0100(&1 &2 포함)을 생성·Activate한 뒤 Screen 0100을 실행합니다.',
      expected: 'PBO(status_0100)가 상단 제목과 Menu Bar·Application Toolbar·Function Keys를 연결합니다. EXIT/CANC 클릭 시 필수 입력 검증을 건너뛰고 AT EXIT-COMMAND 모듈로 즉시 탈출하며, BACK 클릭 시 LEAVE TO SCREEN 0.으로 복귀합니다.',
      placement: 'Screen 0100 Flow Logic에서 MODULE status_0100(PBO)과 MODULE exit_command_0100 AT EXIT-COMMAND / MODULE user_command_0100(PAI)을 선언하고 O01·I01 Include에 구현하세요.',
      requirements: 'TOP Include에 DATA ok_code TYPE sy-ucomm. 선언, Screen별 Element List OK_CODE 등록, Function Code 대소문자 일치, GUI Status 및 All Titles Activate가 모두 필요합니다.'
    },
    'PBO · ICON_CREATE로 Status Icon 동적 출력': {
      kind: 'Module Pool TOP · PBO(O01) 코드',
      input: 'SE51 Screen 0100 Layout에 Status Icon Output Field(ICON_STATUS1)를 배치하고 TOP Include에 DATA icon_status1 TYPE icons-text.를 선언·Activate한 상태입니다.',
      expected: '화면이 뜨기 직전(PBO)에 Function Module ICON_CREATE가 실행되어 ICON_STATUS1 자리에 초록 신호등 아이콘과 Complete 텍스트가 동적으로 표시됩니다.',
      placement: '선언은 MZSCREEN_F##TOP, MODULE set_status_icon OUTPUT은 MZSCREEN_F##O01에 작성하고 Screen 0100 Flow Logic PBO에서 호출하세요.',
      requirements: 'Status Icon Output Field의 출력 길이가 부족하면 OUTPUTFIELD_TOO_SHORT 예외가 발생하므로 충분한 Vis.Length를 지정하세요.'
    },
    'Radio Button Group(CASE)과 Checkbox(IF) 분기 처리': {
      kind: 'Module Pool TOP · PAI(I01) 코드',
      input: 'SE51에서 Radio Button들을 하나의 Radio Button Group으로 Define하고 단일 Function Code를 지정했으며, Checkbox와 함께 TOP Include에 Identical Name 변수를 선언했습니다.',
      expected: 'Radio Button 클릭 시 PAI에서 CASE \'X\'.가 선택된 변수(gv_display 또는 gv_change) 분기를 실행하고, Checkbox는 선택된 각 변수별로 독립된 IF 문 로직을 실행합니다.',
      placement: '변수 선언은 MZSCREEN_F##TOP, MODULE user_command_0100 INPUT은 MZSCREEN_F##I01에 작성하세요.',
      requirements: 'Radio Button Group 변수 중 초기값 VALUE \'X\'는 반드시 1개만 지정해야 DYNP_TOO_MANY_RADIOBUTTONS_ON Short Dump를 예방할 수 있습니다.'
    },
    'PAI · FIELD와 CHAIN 입력 검증 (ON REQUEST · ON CHAIN-REQUEST)': {
      kind: 'Module Pool Flow Logic · PAI(I01) 검증 코드',
      input: 'Screen 0100에서 출발 공항(airpfrom) 또는 항공편 키(carrid/connid/fldate)에 존재하지 않는 값을 입력하고 Enter를 누릅니다.',
      expected: 'check_airpfrom에서 Error(E) 발생 시 airpfrom 필드 1개만 입력 가능 상태로 남고 나머지가 잠기며, check_sflight에서 Error(E) 발생 시 CHAIN으로 묶인 3개 필드만 입력 가능 상태로 유지됩니다.',
      placement: 'FIELD/CHAIN 구문은 Screen 0100 Flow Logic의 PROCESS AFTER INPUT에, MODULE check_airpfrom / check_sflight INPUT은 I01 Include에 작성하세요.',
      requirements: 'Message Class(BC410 또는 ZMESSAGE_F##)가 존재해야 하며, FIELD에 선언된 필드는 해당 FIELD 줄 실행 시점에 ABAP으로 전달됩니다.'
    },
    'AT EXIT-COMMAND와 POPUP_TO_CONFIRM 이탈 처리': {
      kind: 'Module Pool Flow Logic · PAI(I01) Exit Command 코드',
      input: 'SE41 GUI Status에서 CANCEL과 EXIT의 Function Type을 E(Exit Command)로 지정한 뒤, 필수 필드가 비어 있는 상태에서 CANCEL 버튼을 클릭합니다.',
      expected: 'Automatic Input Check를 건너뛰고 MODULE exit가 최우선 실행되어 POPUP_TO_CONFIRM 확인 팝업을 띄우며, Yes(gv_answer = \'1\') 선택 시 LEAVE TO SCREEN 0.으로 탈출합니다.',
      placement: 'Screen 0100 Flow Logic PAI에 MODULE exit AT EXIT-COMMAND.을 선언하고 I01 Include에 MODULE exit INPUT.을 작성하세요.',
      requirements: 'AT EXIT-COMMAND 시점에는 OK_CODE만 전달되며 일반 화면 필드는 아직 ABAP으로 넘어오지 않습니다. SE41에서 Function Type = E 설정 후 Activate해야 합니다.'
    },
    'POV · 공항 목록 선언과 Screen 0100 Flow Logic': {
      kind: 'TOP Include · Dynpro Flow Logic',
      input: 'Screen 0100의 SDYN_CONN-AIRPFROM에 커서를 두고 F4를 누릅니다.',
      expected: 'POV가 MODULE f4_airpfrom INPUT을 호출합니다. MODULE 첫 줄에 Breakpoint를 두면 실행 시점을 확인할 수 있습니다.',
      placement: 'TABLES와 DATA는 TOP Include에, PROCESS ON VALUE-REQUEST와 FIELD는 Screen 0100의 기존 PBO·PAI 아래에 각각 작성합니다.',
      requirements: 'SDYN_CONN은 한 번만 선언합니다. 입력 가능한 SDYN_CONN-AIRPFROM을 Layout에 배치하고 다음 예제의 MODULE까지 연결한 뒤 전체 Activate하세요.'
    },
    'F4IF_INT_TABLE_VALUE_REQUEST · 출발 공항 ID 반환': {
      kind: 'I01 Include · POV에서 호출하는 MODULE',
      input: 'Screen 0100의 출발 공항 칸에서 F4를 누르고 공항 한 곳을 선택합니다.',
      expected: 'GT_AIRPORT 목록이 열리고 선택한 행의 ID가 SDYN_CONN-AIRPFROM에 표시됩니다. 호출에 실패하면 안내 메시지가 나옵니다.',
      placement: 'Screen 0100 Flow Logic의 f4_airpfrom을 더블클릭해 I01 Include에 MODULE을 만듭니다. 이미 만들어진 MODULE과 ENDMODULE 사이에 본문만 넣으세요.',
      requirements: 'SAIRPORT 데이터와 TOP Include의 GT_AIRPORT 선언이 필요합니다. DYNPROFIELD는 Element List의 필드명과 대문자로 일치해야 합니다.'
    },
    'Exercise 6 · LOAD-OF-PROGRAM (E01)과 SET PF-STATUS EXCLUDING': {
      kind: 'Module Pool E01(LOAD-OF-PROGRAM) · PBO(O01) 코드',
      input: 'SAP Memory(CAR/CON/DAY)에 이전 항공편 키가 저장된 상태로 T-Code를 실행하고, gt_fcode에 숨길 Function Code를 담은 뒤 Screen 0100을 엽니다.',
      expected: '최초 PBO 전 LOAD-OF-PROGRAM이 1회 실행되어 SAP Memory 값으로 SFLIGHT 초기 데이터를 불러오고, PBO에서 gt_fcode에 담긴 버튼이 제외된 GUI Status와 동적 Title Bar가 표시됩니다.',
      placement: 'Main Program에 INCLUDE mzbc410_solution_f##e01.을 추가해 LOAD-OF-PROGRAM을 작성하고, MODULE status_0100 OUTPUT은 O01 Include에 작성하세요.',
      requirements: 'TOP Include에 sdyn_conn, wa_sflight, gt_fcode TYPE TABLE OF sy-ucomm 선언 및 Text Symbol(text-vie) 등록이 필요합니다.'
    },
    'Subscreen 동적 호출 · PBO INCLUDING과 PAI 복식부기': {
      kind: 'Module Pool TOP · Flow Logic · PBO(O01) Subscreen 코드',
      input: 'SE51에서 Screen Type = Subscreen인 0110을 만들고, Main Screen 0100 Layout에 SUB_AREA(Subscreen Area)를 배치한 뒤 실행합니다.',
      expected: 'PBO의 fill_dynnr가 gv_dynnr = \'0110\'을 할당하고 CALL SUBSCREEN이 현재 Program(sy-cprog)의 0110 Subscreen을 SUB_AREA에 표시하며, PAI의 CALL SUBSCREEN으로 입력값이 정상 전달됩니다.',
      placement: 'gv_dynnr은 TOP Include, CALL SUBSCREEN 구문은 Main Screen 0100 Flow Logic PBO/PAI 양쪽, MODULE fill_dynnr OUTPUT은 O01 Include에 작성하세요.',
      requirements: 'Subscreen에는 OK_CODE · SET PF-STATUS · SET TITLEBAR · LEAVE TO SCREEN을 넣을 수 없으며, Main Screen PAI에 CALL SUBSCREEN을 반드시 복식부기로 작성해야 합니다.'
    },
    'PAI Tabstrip · CONTROLS 선언 · MODULE fill_dynnr · Flow Logic': {
      kind: 'Module Pool TOP · Flow Logic · PBO(O01) · PAI(I01) Tabstrip 코드',
      input: 'SE51 Main Screen 0100에 Tabstrip(MY_TAB_STRIP, 탭 FctCode FC1/FC2 · FctType 공백)과 공용 Subscreen Area(SUB_AREA)를 배치하고 Subscreen 0110/0120을 생성한 뒤 탭을 클릭합니다.',
      expected: '최초 진입 시 WHEN OTHERS에서 기본 탭 FC1과 0110 Subscreen이 열리고, FC2 탭 클릭 시 PAI에서 activetab이 FC2로 바뀌어 다음 PBO에서 0120 Subscreen으로 전환됩니다.',
      placement: 'CONTROLS/DATA는 TOP Include, CALL SUBSCREEN은 Screen 0100 Flow Logic, fill_dynnr은 O01 Include, user_command_0100은 I01 Include에 작성하세요.',
      requirements: 'TOP의 CONTROLS 이름과 Layout Tabstrip 이름이 Identical Name으로 일치해야 하며, 모든 탭의 Reference Field에 SUB_AREA를 연결하고 전체 동시 Activate해야 합니다.'
    }
  };
  for (const doc of Object.values(window.WIKI_DOCS)) {
    if (doc.track !== 'abap') continue;
    for (const section of doc.sections || []) for (const block of section.blocks || []) {
      if (block.type !== 'code') continue;
      const full = /^\s*REPORT\s/im.test(block.code || '');
      block.example = {kind:full ? 'SE38 Report 전체 코드' : 'Report에 넣는 일부 코드',
        placement:full ? 'SE38에서 실행 가능 Program을 만들고 REPORT 이름(zabap_f##_##)을 본인 Program 이름에 맞춘 뒤 활성화·실행하세요.' : 'REPORT 선언이 있는 실행 가능 Program의 실행부에 넣으세요. 아래 추가 조건이 있으면 그 위치를 우선합니다.',
        verification:'SAP 실행 미확인', ...notes[block.label], ...block.example};
    }
  }
})();
