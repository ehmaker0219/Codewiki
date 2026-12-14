/* Compact Screen Program (BC410 Module Pool) map. Leaf choices link to existing teaching sections. */
(function () {
  const link = (docId, tab, term, label) => ({ docId, tab, term, label });

  window.CodeWikiScreenMapData = {
    title: 'Screen Program',
    subtitle: 'BC410 Module Pool (Screen Program)에서 지금 하려는 작업을 고르면, 알맞은 단계와 세부 문서로 바로 연결해 드려요.',
    placeholder: '예: TOP Activate, OK_CODE, Layout F6, GUI Status, LOOP AT SCREEN, AT EXIT-COMMAND, 팝업',
    stages: [
      {
        id: 'setup', step: '01', title: 'Module Pool Program과 Include·T-Code를 어떻게 시작해야 할까요?',
        overviewLabel: 'Type M Main Program · Include 4종 · SE93 T-Code 뼈대부터 준비해야 해요',
        prompt: 'Screen Program과 T-Code를 처음 만들어야 해요',
        keywords: ['생성', '시작', 'Module Pool', 'Type M', 'SE80', 'SE93', 'T-Code', 'Include', 'SAPMZSCREEN_F##'],
        link: link('screen-program-structure', 'build', 'Screen Program 생성 절차 (10단계)', 'Screen Program 생성 절차'),
        branches: [
          {
            id: 'main-includes',
            label: 'Type M Main Program을 만들고 TOP · O01 · I01 · F01 Include를 준비해야 해요',
            keywords: ['Type M', 'Main Program', 'Include', 'TOP', 'O01', 'I01', 'F01', 'SE80', '주석 해제'],
            link: link('screen-program-structure', 'structure', 'Include 4종 요약 & 꼭 기억할 기본 포인트', 'Include 4종 역할')
          },
          {
            id: 'build-order',
            label: '1단계부터 10단계까지 생성 순서를 놓치지 않고 따라가야 해요',
            keywords: ['생성 절차', '만들기', '순서', '10단계', 'Step', '처음'],
            link: link('screen-program-structure', 'build', 'Screen Program 생성 절차 (10단계)', '10단계 생성 절차')
          },
          {
            id: 'dialog-tcode',
            label: 'Module Pool은 F8로 바로 못 돌리니 SE93에서 Dialog Transaction(T-Code)을 만들어야 해요',
            keywords: ['SE93', 'T-Code', 'Dialog Transaction', '실행', 'F8', 'Initial Screen'],
            link: link('bc410-01', 'l1', 'SE93', 'SE93 Dialog Transaction')
          }
        ]
      },
      {
        id: 'top', step: '02', title: 'TOP Include에 어떤 변수와 OK_CODE를 먼저 선언해야 할까요?',
        overviewLabel: 'TOP Include에 TABLES · Work Area · OK_CODE를 선언하고 먼저 Activate해야 해요',
        prompt: '화면과 주고받을 변수·OK_CODE를 선언해야 해요',
        keywords: ['TOP', 'TOP Include', '선언', 'TABLES', 'Work Area', 'OK_CODE', 'sy-ucomm', '변수'],
        link: link('screen-program-structure', 'structure', 'Include 4종 요약 & 꼭 기억할 기본 포인트', 'TOP Include 선언'),
        branches: [
          {
            id: 'identical-name',
            label: 'Screen 필드와 이름이 같아야 자동 전송되니 TABLES · Work Area를 TOP에 선언해야 해요',
            keywords: ['TABLES', 'Work Area', 'SDYN_CONN', 'Identical Name', '필드 전송', '전역 변수'],
            link: link('bc410-01', 'l3', 'Identical Name', 'Identical Name과 자동 전송')
          },
          {
            id: 'ok-code-decl',
            label: '버튼 Function Code를 받을 ok_code TYPE sy-ucomm을 선언하고 OK 칸에 연결해야 해요',
            keywords: ['OK_CODE', 'ok_code', 'sy-ucomm', 'Element List', 'OK 칸', 'save_ok'],
            link: link('bc410-01', 'l3', 'OK_CODE', 'OK_CODE 선언과 Element List')
          },
          {
            id: 'top-activate',
            label: 'Layout Editor(F6)에서 필드를 끌어오려면 반드시 TOP Include를 먼저 Activate해야 해요',
            keywords: ['TOP 먼저 Activate', 'Activate', '활성화', 'F6', '선행 활성화'],
            link: link('screen-program-structure', 'build', 'TOP Include 기본 선언 후 먼저 Activate', 'TOP 선행 Activate')
          }
        ]
      },
      {
        id: 'layout', step: '03', title: 'Screen 0100과 Layout Editor(F6)에서 화면 요소를 어떻게 배치해야 할까요?',
        overviewLabel: 'Screen Attributes(Next Screen)와 Layout Editor(F6)로 입력 필드·버튼을 배치해야 해요',
        prompt: 'Screen 0100을 만들고 화면 요소를 배치해야 해요',
        keywords: ['Screen', 'Screen 0100', 'SE51', 'Layout', 'F6', 'Attributes', 'Element List', 'Pushbutton'],
        link: link('bc410-01', 'l2', 'Screen Attributes', 'Screen 기초 · Attributes'),
        branches: [
          {
            id: 'screen-attributes',
            label: 'Screen Attributes에서 Screen Type · Next Screen을 확인하고 Element List를 점검해야 해요',
            keywords: ['Screen Attributes', 'Next Screen', 'Normal', 'Subscreen', 'Modal', 'Element List'],
            link: link('bc410-01', 'l2', 'Screen Attributes', 'Screen Attributes 설정')
          },
          {
            id: 'layout-fields',
            label: 'Layout Editor(F6)에서 Dictionary/Program Fields로 입력·출력 필드와 버튼을 배치해야 해요',
            keywords: ['Layout Editor', 'F6', 'Dictionary/Program Fields', 'Pushbutton', 'Radio Button', 'Checkbox', '배치'],
            link: link('bc410-01', 'l3', 'Layout Editor', 'Layout Editor 필드 배치')
          },
          {
            id: 'param-id',
            label: 'SAP Memory(SET/GET Parameter ID)로 이전 입력값을 화면 필드에 자동 기억하게 해야 해요',
            keywords: ['SAP Memory', 'Parameter ID', 'SET Parameter', 'GET Parameter', '자동 입력', '기억'],
            link: link('bc410-01', 'l3', 'SAP Memory', 'SAP Memory와 Parameter ID')
          }
        ]
      },
      {
        id: 'interface', step: '04', title: 'GUI Status와 GUI Title을 어떻게 만들어 PBO에 연결해야 할까요?',
        overviewLabel: 'O01의 STATUS_0100에서 SET PF-STATUS와 SET TITLEBAR로 화면 인터페이스를 연결해야 해요',
        prompt: '메뉴·툴바(GUI Status)와 제목(GUI Title)을 달아야 해요',
        keywords: ['GUI Status', 'GUI Title', 'SE41', 'SET PF-STATUS', 'SET TITLEBAR', 'BACK', 'EXIT', 'CANC', '툴바'],
        link: link('bc410-02', 'l2', 'SET PF-STATUS', 'GUI Title · GUI Status'),
        branches: [
          {
            id: 'gui-status',
            label: 'Menu Bar · Standard Toolbar(BACK/EXIT/CANC) · Application Toolbar를 GUI Status로 구성해야 해요',
            keywords: ['GUI Status', 'Standard Toolbar', 'Menu Bar', 'Application Toolbar', 'Function Keys', 'SE41'],
            link: link('bc410-02', 'l1', 'GUI Status', 'GUI Status 3대 영역')
          },
          {
            id: 'gui-title',
            label: 'STATUS_0100에서 SET TITLEBAR와 SET PF-STATUS를 작성하고 더블클릭으로 생성·Activate해야 해요',
            keywords: ['SET TITLEBAR', 'SET PF-STATUS', 'STATUS_0100', 'All Titles', 'GUI Title', '제목'],
            link: link('bc410-02', 'l2', 'SET TITLEBAR', 'GUI Title · Status 생성 절차')
          },
          {
            id: 'function-type',
            label: 'EXIT · CANC처럼 필수 입력 검사를 건너뛰고 바로 나가려면 Function Type을 E(Exit)로 지정해야 해요',
            keywords: ['Function Type', 'E', 'Exit', 'EXIT', 'CANC', '필수 입력 건너뛰기'],
            link: link('bc410-02', 'l1', 'Function Type', 'Function Type 구분')
          }
        ]
      },
      {
        id: 'pbo', step: '05', title: '화면이 열리기 직전(PBO · O01)에 어떤 준비와 동적 제어를 해야 할까요?',
        overviewLabel: 'PBO(O01)에서 LOOP AT SCREEN · Modification Group · 커서 위치 · OK_CODE 초기화를 처리해야 해요',
        prompt: '화면 뜨기 전(PBO)에 필드 속성·커서를 제어해야 해요',
        keywords: ['PBO', 'O01', 'OUTPUT', 'LOOP AT SCREEN', 'MODIFY SCREEN', 'Group', '커서', '동적 제어'],
        link: link('bc410-01', 'l4', 'LOOP AT SCREEN', '런타임 동적 제어'),
        branches: [
          {
            id: 'loop-screen',
            label: '입력 잠금·숨김·필수 표시를 런타임에 바꾸려면 PBO에서 LOOP AT SCREEN · MODIFY SCREEN을 써야 해요',
            keywords: ['LOOP AT SCREEN', 'MODIFY SCREEN', 'SCREEN', 'input', 'active', 'invisible', 'required', '잠금', '숨김'],
            link: link('bc410-01', 'l4', 'LOOP AT SCREEN', 'SCREEN System Table 동적 제어')
          },
          {
            id: 'mod-group',
            label: '여러 필드를 한 번에 제어하려면 SE51 Attributes의 3글자 Group(ADM · SEL · TRA 등)으로 묶어야 해요',
            keywords: ['Modification Group', 'group1', '3글자', 'ADM', 'SEL', 'TRA', 'DSP', 'BTN', '그룹'],
            link: link('bc410-01', 'l4', 'Modification Group', '3글자 Modification Group')
          },
          {
            id: 'cursor-position',
            label: '화면이 열릴 때 원하는 입력 칸에 커서를 두려면 PBO에 SET CURSOR FIELD를 작성해야 해요',
            keywords: ['SET CURSOR FIELD', '커서', '포커스', '초기 커서', 'PBO'],
            link: link('bc410-01', 'l5', 'SET CURSOR FIELD', 'SET CURSOR FIELD')
          }
        ]
      },
      {
        id: 'pai', step: '06', title: '사용자 버튼 클릭과 입력값 처리(PAI · I01)를 어떻게 작성해야 할까요?',
        overviewLabel: 'PAI(I01)에서 AT EXIT-COMMAND · USER_COMMAND(OK_CODE) · SELECT 조회를 순서대로 처리해야 해요',
        prompt: '버튼 클릭·입력 후(PAI) 처리를 구현해야 해요',
        keywords: ['PAI', 'I01', 'INPUT', 'USER_COMMAND', 'CASE', 'ok_code', 'get_data', 'SELECT', 'AT EXIT-COMMAND'],
        link: link('screen-program-structure', 'structure', '실행 시 실제 동작 순서 · PBO ↔ PAI 흐름 보기', 'PBO ↔ PAI 흐름'),
        branches: [
          {
            id: 'ok-code-case',
            label: 'USER_COMMAND에서 ok_code를 CASE문으로 분기하고 반드시 CLEAR ok_code로 비워야 해요',
            keywords: ['USER_COMMAND_0100', 'CASE', 'ok_code', 'CLEAR ok_code', 'save_ok', '버튼 분기'],
            link: link('bc410-02', 'l2', 'OK_CODE', 'OK_CODE 처리와 체크리스트')
          },
          {
            id: 'exit-command',
            label: '필수 입력 오류를 건너뛰고 즉시 종료하려면 PAI에 MODULE ... AT EXIT-COMMAND를 분리해야 해요',
            keywords: ['AT EXIT-COMMAND', 'EXIT', 'CANC', '즉시 종료', '필수 입력', 'Type E'],
            link: link('bc410-02', 'l1', 'Function Type', 'AT EXIT-COMMAND와 Type E')
          },
          {
            id: 'get-data',
            label: '입력 키로 DB를 조회하는 get_data 모듈을 I01에 작성하고, BACK 처리는 get_data보다 위에 둬야 해요',
            keywords: ['get_data', 'SELECT', '조회', 'BACK', 'I01', 'Flow Logic 순서'],
            link: link('screen-program-structure', 'build', 'get_data', 'PAI get_data와 모듈 순서')
          }
        ]
      },
      {
        id: 'navigation', step: '07', title: '다른 Screen 전환과 Modal Dialog Box 팝업을 어떻게 제어해야 할까요?',
        overviewLabel: 'SET SCREEN · LEAVE TO SCREEN · CALL SCREEN STARTING AT으로 화면 이동과 팝업을 제어해야 해요',
        prompt: '다른 Screen이나 팝업(Dialog Box)으로 이동해야 해요',
        keywords: ['화면 이동', 'Screen Sequence', 'SET SCREEN', 'LEAVE TO SCREEN', 'CALL SCREEN', '팝업', 'Modal Dialog Box'],
        link: link('bc410-01', 'l5', 'Screen Sequence', 'Screen Sequence'),
        branches: [
          {
            id: 'set-vs-leave',
            label: '현재 PAI를 끝까지 돌고 이동할지(SET SCREEN) 즉시 빠져나갈지(LEAVE TO SCREEN) 구분해야 해요',
            keywords: ['SET SCREEN', 'LEAVE TO SCREEN', 'LEAVE TO SCREEN 0', 'Next Screen', '즉시 이동'],
            link: link('bc410-01', 'l5', 'LEAVE TO SCREEN', 'SET SCREEN vs LEAVE TO SCREEN')
          },
          {
            id: 'call-return',
            label: '서브 화면에 다녀온 뒤 원래 위치로 돌아오려면 CALL SCREEN을 쓰고 복귀 시 LEAVE TO SCREEN 0을 써야 해요',
            keywords: ['CALL SCREEN', '복귀', '호출 스택', 'LEAVE TO SCREEN 0', 'Screen Sequence'],
            link: link('bc410-01', 'l5', 'CALL SCREEN', 'CALL SCREEN과 복귀')
          },
          {
            id: 'modal-dialog',
            label: '팝업창으로 띄우려면 Modal dialog box로 만들고 CALL SCREEN ... STARTING AT / ENDING AT으로 호출해야 해요',
            keywords: ['Modal Dialog Box', 'Dialog Box', '팝업', 'STARTING AT', 'ENDING AT', '좌표'],
            link: link('bc410-01', 'l6', 'STARTING AT', 'Modal Dialog Box 동적 호출')
          }
        ]
      },
      {
        id: 'activate', step: '08', title: 'Screen Program을 어떻게 전체 Activate하고 막히는 오류를 잡아야 할까요?',
        overviewLabel: 'SE80 최상위 Program에서 전체 동시 Activate 후 T-Code로 테스트하고 PBO/PAI 순환 오류를 점검해야 해요',
        prompt: '전체 Activate·실행 테스트하고 오류를 잡아야 해요',
        keywords: ['Activate', '전체 활성화', 'Inactive Objects', '테스트', '오류', '에러', '반복', '디버깅'],
        link: link('screen-program-structure', 'build', '전체 동시 Activate', '전체 Activate & 테스트'),
        branches: [
          {
            id: 'activate-all',
            label: 'SE80 최상위 Program 우클릭 → Activate로 Inactive Objects를 한꺼번에 활성화하고 T-Code로 실행해야 해요',
            keywords: ['Inactive Objects', '전체 동시 Activate', 'SE80', 'T-Code 테스트', '활성화'],
            link: link('screen-program-structure', 'build', 'Inactive Objects', '전체 동시 Activate')
          },
          {
            id: 'pbo-pai-cycle',
            label: '화면 값이 안 보이거나 실행 순서가 헷갈리면 PBO → 창 출력 → 유저 액션 → PAI → Next Screen 순환을 확인해야 해요',
            keywords: ['PBO', 'PAI', '순환', '실행 순서', 'Flow Logic', 'Next Screen'],
            link: link('screen-program-structure', 'structure', '실행 시 실제 동작 순서 · PBO ↔ PAI 흐름 보기', 'PBO ↔ PAI 실행 흐름')
          },
          {
            id: 'screen-errors',
            label: 'TOP 미활성화 · OK_CODE 미초기화 · Inactive Objects 같은 Screen Program 대표 오류를 바로 점검해야 해요',
            keywords: ['오류', '에러', 'TOP 미활성화', 'OK_CODE 미초기화', 'DYNPRO', 'DYNP_TOO_MANY_RADIOBUTTONS_ON', 'Radio Button 덤프', '트러블슈팅'],
            link: link('abap-error-guide', 'editor', 'Screen Program · TOP 미활성화 · OK_CODE 미초기화 · Inactive Objects 오류', 'Screen Program 오류 모음')
          }
        ]
      }
    ]
  };
}());
