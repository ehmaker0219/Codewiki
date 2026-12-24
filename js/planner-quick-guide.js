// The search preview describes just the requested action. Never create a goal
// or modify checklist progress to display it. Foundation snippets retain their
// access checks, and wiki examples come only from the linked public section.
(() => {
  const step = (where, instruction, snippet, note) => ({ where, instruction, snippet, note });
  const action = (id, title, steps) => ({ id, title, steps });
  const init = (where, instruction, snippet) => step('O01 · INIT_ALV · ' + where, instruction, snippet);
  const applyLayout = () => init('EXPORTING', 'IS_LAYOUT에 GS_LAYOUT을 넘기세요.', 'layout-export');
  const applyCatalog = () => init('CHANGING', 'IT_FIELDCATALOG에 GT_FCAT을 넘기세요.', 'catalog-change');

  function range(scope) {
    const screen = scope === 'screen';
    const id = screen ? 'screen-customer-range' : 'customer-range';
    return action(id, '입력칸 두 개로 고객 번호 범위 조회하기', [
      step(screen ? 'TOP · 선언부' : 'Report · 선언부',
        'SCUSTOM-ID를 기준으로 입력값 GV_FLD1, GV_FLD2와 GR_CNUM, GS_CNUM을 선언하세요.', id + '-declarations'),
      ...(screen ? [step('Layout · F6', 'Get from Program으로 GV_FLD1과 GV_FLD2 배치')] : []),
      step(screen ? 'I01 · PAI · SELECT 직전' : 'START-OF-SELECTION · SELECT 직전',
        'GR_CNUM을 비우고 두 값이면 BT, 시작값만 있으면 GE, 끝값만 있으면 LE로 한 행을 추가하세요. 값이 하나면 LOW에 넣어요.', id),
      step('SCUSTOM 조회 · SELECT의 WHERE', 'WHERE id IN gr_cnum으로 비교하세요.', 'range-where')
    ]);
  }

  function domainText(scope) {
    const screen = scope === 'screen';
    const output = screen ? 'GT_DATA' : 'GT_OUTPUT';
    return action('domain', 'Domain Fixed Value · 코드 옆 열에 설명 표시하기', [
      step('SE11 · SCUSTOM → CUSTTYPE → Data Element → Domain',
        'S_CUSTTYPE의 Value Range에서 코드와 설명을 확인하세요. 예를 들어 P 옆 열에 Private Customer를 표시해요.'),
      step(screen ? 'TOP · 선언부' : 'Report · 선언부',
        'CUSTTYPE 옆에 CUSTTYPE_TXT TYPE DD07V-DDTEXT를 추가하고 GT_DOMAIN과 GS_DOMAIN을 선언하세요.',
        'domain-' + scope + '-top', '기존 출력용 Structure에는 CUSTTYPE_TXT만 추가하세요. 이미 선언한 변수는 빼세요.'),
      step(screen ? 'F01 · GET_DATA · LOOP 직전' : 'INITIALIZATION · 공통 목록 준비',
        'GET_DOMAIN_VALUES에 Domain 이름을 넘기고 VALUES_TAB으로 설명 목록을 한 번 받으세요.',
        'domain-values', 'DOMNAME에는 SE11에서 확인한 Domain 이름을 넣으세요.'),
      step((screen ? 'F01 · GET_DATA' : 'START-OF-SELECTION') + ' · ' + output + ' 조회 후',
        '현재 행의 CUSTTYPE으로 GT_DOMAIN의 DOMVALUE_L을 찾아 DDTEXT를 CUSTTYPE_TXT에 넣으세요. MODIFY로 설명 열만 반영하세요.',
        'domain-' + scope + '-loop', 'SELECT로 ' + output + '에 CUSTTYPE을 채운 뒤 실행하세요. 일치하는 코드가 없으면 설명만 비워요.'),
      ...(screen ? [
        step('F01 · SET_FIELDCATALOG', 'CUSTTYPE과 CUSTTYPE_TXT의 COL_POS를 연속으로 지정하세요.',
          'domain-catalog', '9·10은 예시예요. 기존 CUSTTYPE 열이 있으면 COL_POS만 조정하세요.'),
        init('최초 표시 직전', 'SET_FIELDCATALOG를 실행하세요.', 'catalog-perform'), applyCatalog()
      ] : [step('SALV · DISPLAY 직전', '완성한 GT_OUTPUT을 FACTORY의 T_TABLE에 넘기세요.')])
    ]);
  }

  function handler(id, title, event, body, before = []) {
    return action(id, title, [
      ...before,
      step('C01 · DEFINITION', 'PUBLIC SECTION에 ' + event + ' 처리용 Method를 선언하세요.', id + '-declarations'),
      step('C01 · IMPLEMENTATION', body, id),
      init('Grid 생성 직후', '최초 표시 전에 SET HANDLER로 연결하세요.', id + '-registration')
    ]);
  }

  function radio(screen) {
    if (screen) return action('screen-radio', 'Radio Button · 전체 예약 / 취소 예약', [
      step('TOP · 선언부', 'PA_ALL과 PA_CAN은 XFELD, OK_CODE는 LIKE sy-ucomm으로 선언하세요.', 'radio-screen-top'),
      step('Layout · F6', 'Get from Program → PA_ALL과 PA_CAN을 한 그룹으로 묶기 · Function Code는 RAD, OK 필드는 OK_CODE'),
      step('Flow Logic · PAI', 'PROCESS AFTER INPUT에 USER_COMMAND_0100을 연결하세요.', 'command-pai', 'PAI가 있으면 MODULE만 추가'),
      step('I01 · USER_COMMAND_0100', "RAD를 받으면 CASE 'X'.로 선택한 변수에 맞는 SELECT를 실행하세요.", 'radio-command')
    ]);
    return action('radio', 'Radio Button · 전체 예약 / 취소 예약', [
      step('Report · 선언부', 'PARAMETERS를 같은 RADIOBUTTON GROUP으로 묶고 Range Table을 선언하세요.', 'radio-report-top'),
      step('START-OF-SELECTION · SELECT 직전', "CASE 'X'.로 PA_CAN을 고른 경우에만 조건을 추가하세요.", 'radio-condition'),
      step('START-OF-SELECTION · 조회', 'WHERE cancelled IN rt_cancel로 조회하세요.', 'radio-select')
    ]);
  }

  function foundation(query, scope) {
    const item = window.CodeWikiFoundation?.plannerFeature?.(query, scope);
    if (!item) return null;
    const steps = [];
    if (item.declarations) steps.push(step(item.registration ? 'C01 · DEFINITION' :
      scope === 'screen' ? 'TOP · 선언부' : 'Report · 선언부', '', item.id + '-declarations'));
    steps.push(step(item.registration ? 'C01 · IMPLEMENTATION' : item.where, item.note, item.id));
    if (item.registration) steps.push(init('Grid 생성 직후', '', item.id + '-registration'));
    return action(item.id, item.title, steps);
  }

  // Read the Method tables directly so their descriptions stay in sync with the lesson.
  const gridMethods = new Map();
  const plain = window.CodeWikiLearning?.plain || String;
  for (const section of window.WIKI_DOCS?.['bc405-05']?.sections || []) {
    for (const table of section.blocks || []) {
      if (table.type !== 'table' || !table.headers || !table.rows) continue;
      const column = table.headers.findIndex(h => /^(CL_GUI_ALV_GRID|CL_CTMENU) Method$/i.test(h));
      if (column < 0) continue;
      for (const row of table.rows) {
        const name = row[column];
        const where = column === 0 ? 'C01 · ON_CONTEXT_MENU_REQUEST' : row[0];
        gridMethods.set(name.toLowerCase().replaceAll('_', ''), {
          tab: section.tab, mode: section.mode,
          preview: action('method-' + name, table.headers[column] + ' · ' + name, [step(where, plain(row[column + 1]))])
        });
      }
    }
  }

  function lookup(query, scope) {
    const key = query.toLowerCase().replace(/[\s_-]/g, '');
    const screen = scope === 'screen';
    const method = gridMethods.get(key);
    if (method) {
      // Admin menu locks can change while a search is on screen.
      if (window.CodeWikiTelemetry?.isMenuEnabled?.('bc405-05', method.tab, method.mode) === false) return null;
      return method.preview;
    }
    if (/contextmenu|clctmenu|loadguistatus|우클릭|오른쪽(?:버튼|클릭)/.test(key)) {
      return handler('process-context-menu', 'ALV Grid에 Context Menu 추가하기', 'CONTEXT_MENU_REQUEST',
        'CL_CTMENU=>LOAD_GUI_STATUS에 현재 Program, Status 이름과 E_OBJECT를 넘기세요.', [
          step('SE41 · Context Menu', '현재 Program에 Context Menu를 만들고 Activate하세요. 아래 MENU_STATUS에 같은 이름을 넣으세요.')
        ]);
    }
    if (/forallentries|^fae$|목록의키로|반복조회줄이기/.test(key)) {
      const id = screen ? 'screen-flight-entries' : 'flight-entries';
      return action(id, 'FOR ALL ENTRIES로 목록의 키를 한 번에 조회하기', [
        step(screen ? 'TOP · 선언부' : 'Report · 선언부',
          '조회 조건을 담을 GT_SPFLI와 조회 결과를 담을 GT_FLIGHTS를 선언하세요.', id + '-declarations'),
        step(screen ? 'PAI → F01 · GET_DATA · GT_SPFLI 조회 직후' : 'START-OF-SELECTION · GT_SPFLI 조회 직후',
          '같은 키로 정렬하고 중복을 지운 뒤 GT_SPFLI에 행이 있을 때만 SELECT하세요.', id,
          'GT_SPFLI의 중복 행을 지워도 되는지 확인하세요. 목록이 비면 WHERE 전체가 무시되므로 IF가 필요해요.')
      ]);
    }
    if (/deleteadjacentduplicates|인접(?:한)?중복/.test(key)) {
      return action('action-delete-adjacent', 'Internal Table에서 중복 행 지우기', [
        step('조회 기준 목록을 채운 직후', '비교할 필드로 정렬하고 같은 필드 순서로 중복을 지우세요.',
          'distinct-flight-keys', '원본을 남겨야 하면 먼저 조회용 목록에 복사하세요.')
      ]);
    }
    if (/getdomainvalues|fixedvalues?|dd07v|ddtext|domvaluel|custtypetxt|(?:domain|도메인).*(?:설명|고정값|텍스트|text)|코드옆.*(?:설명|텍스트)/.test(key)) return domainText(scope);
    const component = window.CodeWikiFoundation?.plannerComponent?.(query);
    if (component && !/hotspot/.test(key)) {
      const layout = component.id.startsWith('gs_layout-');
      const field = component.id.toUpperCase();
      const note = component.choices ? '사용할 값 한 줄만 골라 앞의 * 제거' : '';
      return action(component.id, field, [
        step(layout ? 'F01 · SET_LAYOUT' : 'F01 · SET_FIELDCATALOG · 대상 열 APPEND 직전', field, component.id, note),
        init('최초 표시 직전', 'FORM 호출', layout ? 'layout-perform' : 'catalog-perform'),
        layout ? applyLayout() : applyCatalog()
      ]);
    }
    if (/rangetable|typerangeof|레인지테이블|grcnum|gscnum|gvcnum|gvfld[12]|^ranges?$|고객번호.*범위/.test(key)) return range(scope);
    if (/^(selectoptions?|범위입력)$/.test(key)) {
      if (screen) return { ...range(scope), id: 'screen-options' };
      return action('options', '고객 번호 범위 입력하기', [
        step('Report · 선언부', 'SCUSTOM-ID 타입의 참조 변수를 선언하고 SELECT-OPTIONS의 FOR 뒤에 쓰세요.', 'customer-options'),
        step('START-OF-SELECTION', 'WHERE id IN so_id로 조회하세요.', 'customer-options-select')
      ]);
    }
    if (/^(f4|f4help|f4ifinttablevaluerequest|값도움말)$/.test(key)) {
      return screen ? action('screen-f4', 'F4 · 공항 목록에서 선택하기', [
        step('TOP · Flow Logic · POV', 'PROCESS ON VALUE-REQUEST에서 입력 필드와 MODULE을 연결하세요.', 'pov-flow'),
        step('I01 · F4_AIRPFROM', '선택한 공항 ID를 해당 Screen 필드로 돌려주세요.', 'pov-module')
      ]) : action('carrier-f4', 'F4 · 항공사 목록에서 선택하기', [
        step('Report · 선언부', '목록용 GT_CARR를 선언하세요.', 'carrier-f4-declarations'),
        step('AT SELECTION-SCREEN ON VALUE-REQUEST', 'SO_CARR-LOW에 F4를 연결하세요.', 'carrier-f4')
      ]);
    }
    if (/^(입력값|단일값|parameters?|파라미터|단일값입력)$/.test(key)) {
      return screen ? action('single-screen', '항공사 코드 한 개로 조회하기', [
        step('TOP · 선언부', '항공사 코드와 결과 목록, OK_CODE를 선언하세요.', 'single-screen-top'),
        step('Layout · F6', 'GV_CARRID 배치 · 조회 버튼 SCH · OK 필드 OK_CODE'),
        step('Flow Logic · PAI', 'USER_COMMAND_0100 연결', 'command-pai', 'PAI가 있으면 MODULE만 추가'),
        step('I01 · USER_COMMAND_0100', '조회 버튼을 누르면 GV_CARRID와 CARRID를 비교하세요.', 'single-screen-select')
      ]) : action('single-report', '항공사 코드 한 개로 조회하기', [
        step('Report · 선언부', 'PARAMETERS로 PA_CARR를 선언하세요.', 'single-report-top'),
        step('START-OF-SELECTION', 'WHERE에서 CARRID와 PA_CARR를 비교하세요.', 'single-report-select')
      ]);
    }
    if (/^(getdata|select|데이터조회|db조회)$/.test(key)) {
      return screen ? action('screen-get-data', 'Screen 입력값으로 한 건 조회하기', [
        step('TOP · 선언부', '화면과 이름이 같은 TABLES 필드와 WA_DATA를 선언하세요.', 'screen-top'),
        step('I01 · PAI · GET_DATA', '입력한 키로 SELECT SINGLE을 실행하세요.', 'screen-get-data')
      ]) : action('select', '검색조건에 맞는 목록 조회하기', [
        step('Report · 선언부', 'GT_DATA를 선언하세요.', 'tables'),
        step('Report · 검색조건', 'GS_DATA의 필드를 SELECT-OPTIONS에 연결하세요.', 'selection'),
        step('START-OF-SELECTION', 'WHERE에서 IN으로 조회하세요.', 'select')
      ]);
    }
    if (/라디오|radio/.test(key)) return radio(scope === 'screen');
    if (/^((clear)?okcode|usercommand0100)$/.test(key)) return action('ok-code', '화면에서 누른 버튼 구분하기', [
      step('TOP · 선언부', '명령을 받을 OK_CODE를 LIKE sy-ucomm으로 선언하세요.', 'ok-code-top'),
      step('Screen · Element List', 'OK 필드에 OK_CODE 연결 · 버튼별 Function Code 지정'),
      step('Flow Logic', 'PBO에는 CLEAR_OK_CODE, PAI에는 USER_COMMAND_0100을 연결하세요.', 'ok-code-flow'),
      step('O01 · CLEAR_OK_CODE', '다음 입력을 받기 전에 이전 명령을 비우세요.', 'process-clear'),
      step('I01 · USER_COMMAND_0100', 'CASE ok_code. 아래에 버튼별 Function Code를 WHEN으로 나누세요.', 'process-buttons')
    ]);
    if (/toolbar|툴바/.test(key)) {
      if (/notoolbar|없애|숨기|숨겨|제거/.test(key) && !/버튼|button|일부|특정/.test(key)) {
        return action('no-toolbar', 'ALV Grid의 Toolbar 전체 숨기기', [
          step('TOP · 선언부', 'GS_LAYOUT을 LVC_S_LAYO 타입으로 선언하세요.', 'layout-top'),
          step('F01 · SET_LAYOUT', "GS_LAYOUT-NO_TOOLBAR를 'X'로 설정하세요.", 'gs_layout-no_toolbar'),
          init('최초 표시 직전', 'SET_LAYOUT을 호출하세요.', 'layout-perform'), applyLayout()
        ]);
      }
      if (/excluding|제외|없애|숨기|숨겨|제거/.test(key)) return action('process-exclude', 'Toolbar에서 특정 Button 숨기기', [
        step('TOP · 선언부', 'GT_UIFUNC를 UI_FUNCTIONS 타입으로 선언하세요.', 'exclude-top'),
        step('F01 · SET_EXCLUDE_FUNTIONS', '숨길 기능의 상수를 골라 GT_UIFUNC에 APPEND하세요.', 'process-exclude'),
        init('최초 표시 직전', 'SET_EXCLUDE_FUNTIONS를 호출하세요.', 'exclude-perform'),
        init('EXPORTING', 'IT_TOOLBAR_EXCLUDING에 GT_UIFUNC를 넘기세요.', 'exclude-export')
      ]);
      return handler('process-toolbar', 'ALV Toolbar에 Button 추가하기', 'TOOLBAR와 USER_COMMAND',
        'ON_TOOLBAR에서 Button을 추가하고 ON_USER_COMMAND에서 같은 Function Code를 처리하세요.');
    }
    if (/buttonclick|버튼클릭|버튼을?눌/.test(key) && /buttonclick|목록|리스트|list|btntext|alv/.test(key)) {
      return handler('process-button-click', 'List Button을 눌러 상세 Screen 열기', 'BUTTON_CLICK',
        'BTN_TEXT 열이면 ES_ROW_NO-ROW_ID로 GT_DATA를 읽고, 행을 찾았을 때 준비한 상세 Screen을 여세요.');
    }
    if (/(list|목록|리스트|셀|행마다|cell|alv)(에|에다|안에)?(button|버튼)|itabbtn|btntext|mcstylebutton|stylefname/.test(key)) {
      return action('process-list-button', 'ALV 목록의 각 행에 Button 넣기', [
        step('TOP · TS_DATA · END OF 직전', '문구를 담을 BTN_TEXT(20자)와 Style 목록 ITAB_BTN을 추가하세요.', 'process-list-button-declarations'),
        step('F01 · GET_DATA', '조회 후 LOOP에서 각 행의 BTN_TEXT와 Button 모양을 채우고 MODIFY로 반영하세요.', 'process-list-button'),
        step('F01 · SET_LAYOUT', 'STYLEFNAME에 Style 목록 필드 이름 ITAB_BTN을 넣으세요.', 'process-button-layout-declarations'),
        step('F01 · SET_FIELDCATALOG', 'BTN_TEXT를 표시할 열로 추가하세요.', 'process-button-layout'),
        init('최초 표시 직전', '두 FORM을 호출하세요.', 'list-perform'), applyLayout(), applyCatalog()
      ]);
    }
    if (/hotspot|핫스팟|핫스폿|열클릭/.test(key)) return handler('process-hotspot', 'ALV 열을 클릭할 수 있게 만들기', 'HOTSPOT_CLICK',
      'E_COLUMN_ID-FIELDNAME으로 열을 구분하고 ES_ROW_NO-ROW_ID로 행을 확인하세요.', [
        step('F01 · SET_FIELDCATALOG · 대상 열 APPEND 직전', "LS_FCAT-HOTSPOT에 'X'를 넣으세요.", 'catalog-hotspot'),
        init('최초 표시 직전', 'SET_FIELDCATALOG를 실행하세요.', 'catalog-perform'), applyCatalog()
      ]);
    if (/doubleclick|더블클릭/.test(key)) return handler('process-double-click', 'ALV에서 더블클릭한 행과 열 확인하기', 'DOUBLE_CLICK',
      'ES_ROW_NO-ROW_ID로 행 번호를, E_COLUMN-FIELDNAME으로 열 이름을 확인하세요.');
    if (/merge/.test(key)) return foundation('MERGE', scope);
    if (/fieldcatalog|필드카탈로그|lvcsfcat|gtfcat|lsfcat|^fcat$/.test(key)) return action('process-fieldcatalog', 'Field Catalog로 ALV 열 설정하기', [
      step('TOP · 선언부', 'GT_FCAT을 LVC_T_FCAT 타입으로 선언하세요.', 'catalog-top'),
      step('F01 · SET_FIELDCATALOG', 'LS_FCAT에 FIELDNAME과 원하는 속성을 채우고 열마다 GT_FCAT에 APPEND하세요.', 'process-fieldcatalog'),
      init('최초 표시 직전', 'SET_FIELDCATALOG를 호출하세요.', 'catalog-perform'), applyCatalog()
    ]);
    if (/^((alv)?layout|setlayout|gslayout|lvcslayo)$/.test(key)) return action('process-layout', 'ALV Grid의 Layout 설정하기', [
      step('TOP · 선언부', 'GS_LAYOUT을 LVC_S_LAYO 타입으로 선언하세요.', 'layout-top'),
      step('F01 · SET_LAYOUT', 'GS_LAYOUT에서 적용할 속성의 주석을 풀고 값을 지정하세요.', 'process-layout'),
      init('최초 표시 직전', 'SET_LAYOUT을 호출하세요.', 'layout-perform'), applyLayout()
    ]);
    if (/setsort|gtsort|itsort|alv정렬/.test(key)) return action('process-sort', 'ALV Grid의 정렬 기준 지정하기', [
      step('TOP · 선언부', 'GT_SORT를 LVC_T_SORT 타입으로 선언하세요.', 'sort-top'),
      step('F01 · SET_SORT', '정렬할 FIELDNAME을 적고 오름차순은 UP, 내림차순은 DOWN을 켜서 GT_SORT에 APPEND하세요.', 'process-sort'),
      init('최초 표시 직전', 'SET_SORT를 호출하세요.', 'sort-perform'),
      init('CHANGING', 'IT_SORT에 GT_SORT를 넘기세요.', 'sort-change')
    ]);
    if (!screen && key === 'alv') return lookup('SALV', scope);
    if (/initalv|^alv(grid)?$|settableforfirstdisplay/.test(key)) return action('process-init', 'Screen에 ALV Grid 표시하기', [
      step('TOP · 선언부', 'GO_CONTAINER, GO_ALV_GRID와 출력용 GT_DATA를 선언하세요.', 'process-top'),
      step('Screen 0100 · Layout', 'Custom Control 이름을 CONTAINER_NAME과 맞추세요.'),
      screen ? step('I01 · USER_COMMAND_0100', '조회 명령 SCH에서 GET_DATA를 실행하세요.', 'grid-screen-start', '조회 버튼의 Function Code는 SCH') :
        step('E01 · START-OF-SELECTION', 'GET_DATA를 실행하고 Screen 0100을 여세요.', 'grid-report-start'),
      step('Flow Logic · PBO', 'PROCESS BEFORE OUTPUT에서 MODULE init_alv를 호출하세요.', 'grid-pbo', 'PBO가 있으면 MODULE만 추가'),
      step('O01 · INIT_ALV', 'Container와 Grid를 만들고 IT_OUTTAB에 조회한 GT_DATA를 넘기세요.', 'process-init')
    ]);
    if (/salv/.test(key) && !screen) return action('salv', 'SALV로 조회 결과 표시하기', [
      step('Report · 선언부', 'GO_SALV와 GO_COLUMNS를 선언하세요.', 'salv-declarations'),
      step('START-OF-SELECTION · GT_OUTPUT 완성 후', 'FACTORY에 GT_OUTPUT을 넘기고 DISPLAY를 호출하세요.', 'salv')
    ]);
    if (/^collect$|collect로|키별합산/.test(key)) return action('collect', '같은 키의 숫자 합산하기', [
      step(screen ? 'TOP · 선언부' : 'Report · 선언부', '고객별 건수를 담을 GT_OUTPUT과 GS_OUTPUT을 선언하세요.', 'collect-top'),
      step(screen ? 'F01 · GET_DATA · 조회 후' : 'START-OF-SELECTION · 조회 후', '매번 GS_OUTPUT을 비우고 건수에 1을 넣어 COLLECT gs_output INTO gt_output으로 합산하세요.', 'collect-loop', 'GT_DATA는 SBOOK 예약 목록')
    ]);
    if (/^setcursor$/.test(key)) return foundation('SET CURSOR FIELD', scope);
    return foundation(query, scope);
  }

  const text = value => typeof value === 'string' ? plain(value) : '';
  const normalized = value => text(value).toLowerCase().replace(/[\s_-]/g, '');
  const example = value => typeof value === 'string' && value.trim() ? value : undefined;
  const canRead = link => !!link && !!window.CodeWikiExamGuidance.documentLink(link);

  // Wiki hits already have a section. Map branches instead name a term,
  // sometimes a specific table row or a scenario in a Decision Tree.
  function readingTarget(doc, link) {
    if (link.sectionId || !link.term || link.term === plain(doc.title)) return link;
    const learning = window.CodeWikiLearning;
    const index = window.CodeWikiApp?.getSearchIndex?.() || learning.indexDocuments([doc]);
    return learning.resolveLinkTarget(index, doc.id, link.term, { tabId: link.tab, modeId: link.mode }) || link;
  }

  function procedureSteps(block) {
    return block.steps.map(item => {
      const name = text(item.action || item.title || item.label);
      const where = text(item.where) || name || text(block.title || block.caption);
      const instruction = text(item.detail || item.desc || item.body || item.check || item) || (name !== where ? name : '');
      return { where, instruction, syntax: example(item.code) };
    }).filter(s => s.where && (s.instruction || s.syntax));
  }

  function readingSteps(doc, section, target, scope, query) {
    const blocks = section.blocks || [];
    const focused = blocks[target.blockIndex];
    const needle = normalized(query);
    const matches = value => needle && normalized(value).includes(needle);
    if (doc.id === 'screen-elements') {
      const table = blocks.find(b => b.type === 'table');
      const column = scope === 'screen' ? 2 : 1;
      if (table) return table.rows.map(row => ({
        where: text(table.headers[column]) + ' · ' + text(row[0]), instruction: text(row[column])
      }));
    }
    const scenario = focused?.scenarios?.find(item => item.id === target.scenarioId);
    if (scenario) return [{
      where: text(scenario.label || section.title),
      instruction: text(scenario.hint || scenario.detail || scenario.goal),
      syntax: example(scenario.code)
    }];

    const steps = [];
    const procedures = blocks.filter(b => ['practice', 'flow'].includes(b.type) && b.steps?.length);
    const procedure = procedures.find(b => b === focused || matches(b.title || b.caption)) ||
      procedures.find(b => b.type === 'practice') || procedures[0];
    const tables = blocks.filter(b => b.type === 'table');
    const tableRows = tables.flatMap(b => b.rows).filter(Array.isArray);
    const row = focused?.rows?.[target.rowIndex];
    const rows = row ? [row] : tableRows.filter(cells => cells.some(matches));
    if (procedure && !row) steps.push(...procedureSteps(procedure));
    if (!steps.length) {
      const paragraphs = blocks.flatMap(b => b.paragraphs || [b.text || b.body || b.caption])
        .map(text).filter(p => p && !/^관련 문서/.test(p));
      const paragraph = paragraphs.find(matches) || paragraphs[0];
      if (rows.length || !paragraph) {
        for (const cells of (rows.length ? rows : tableRows).slice(0, 3)) {
          const instruction = cells.slice(1).map(text).filter(Boolean).join(' · ');
          if (instruction) steps.push(step(text(cells[0]) || text(section.title), instruction));
        }
      }
      if (!steps.length && paragraph) steps.push(step(text(section.title), paragraph));
    }
    // Never synthesize ABAP from explanatory prose or join independent
    // examples. Keep one complete authored code block, including comments.
    const codes = blocks.filter(b => b.type === 'code' && example(b.code) &&
      !/잘못된|오류 예|틀린|정답|답안|풀이/.test(b.label));
    const code = codes.find(b => b === focused || matches(b.label)) ||
      codes.find(b => matches(b.code)) || codes[0];
    if (code && !steps.some(s => s.syntax)) steps.push({
      where: text(code.label || code.example?.kind) || '코드 예시',
      instruction: text(code.example?.placement || code.example?.requirements),
      syntax: code.code
    });
    return steps;
  }

  function fromReading(concept, scope, query = '') {
    const link = concept?.link;
    const doc = window.WIKI_DOCS?.[link?.docId];
    if (!doc || (doc.track && doc.track !== 'abap') || !canRead(link)) return null;
    const target = readingTarget(doc, link);
    const section = target.sectionId && doc.sections?.[Number(target.sectionId.slice(4)) - 1];
    if (target.sectionId && !section) return null;
    const title = text((concept.step === '참고' && link.term) || concept.label || link.term || doc.title);
    const where = text(link.label || doc.title);
    if (section) {
      const tab = section.tab || link.tab;
      const mode = section.mode && section.mode !== 'both' ? section.mode : link.mode;
      if (!canRead({ ...link, tab, mode })) return null;
      // Daily notes may mirror a separate, independently locked lesson.
      if (section.sourceDocId && !canRead({ ...link, docId: section.sourceDocId, tab, mode })) return null;
    }
    const source = window.WIKI_DOCS[section?.sourceDocId];
    if (doc.programReview || source?.programReview || section?.tab === 'ex' || /정답|답안|풀이/.test(section?.title)) {
      return action(concept.id, title, [step(where, '연결된 문서에서 문제의 조건을 읽고 작성한 결과와 비교하세요.')]);
    }
    const steps = section ? readingSteps(doc, section, target, scope, query) : [];
    if (!steps.length) steps.push(step(where, text(section?.pendingNote || concept.context ||
      doc.summary || doc.subtitle) || '연결된 문서에서 필요한 조건을 확인하세요.'));
    return action(concept.id, title, steps);
  }

  // For other keywords read the existing task instructions, excluding generic
  // program setup and final verification from an individual action.
  function fromTopic(match, scope, orderedTasks, query = '') {
    if (!match) return null;
    const guide = window.CodeWikiExamGuidance;
    const topic = guide.topicFor(match.id, scope);
    if (!topic) return null;
    // Report variants can include additional setup links. Check the original
    // topic so those links cannot accidentally make a hidden lesson readable.
    const original = guide.byId.get(match.id);
    if (match.id.startsWith('ref-')) return fromReading({
      id: match.id, label: match.displayLabel || original.label, link: original.links[0]
    }, scope, query);
    if (['wiki-auto', 'wiki-search'].includes(original.source) && !original.links.some(canRead)) return null;
    if (topic.id === 'domain') return domainText(scope);
    if (topic.id === 'screen-radio' || topic.id === 'radio') return radio(topic.id === 'screen-radio');
    if (topic.id === 'screen-grid') return lookup('INIT_ALV', scope);
    if (topic.id === 'salv' && scope === 'report') return lookup('SALV', scope);
    if (topic.id === 'collect') return lookup('COLLECT', scope);
    if (topic.id === 'action-delete-adjacent') return lookup('DELETE ADJACENT DUPLICATES', scope);
    if (topic.exactTerms?.includes('CONTEXT_MENU_REQUEST')) return lookup('Context Menu', scope);
    if (topic.exactTerms?.includes('FOR ALL ENTRIES')) return lookup('FOR ALL ENTRIES', scope);
    if (topic.docId === 'bc405-05' && topic.label.includes('List에 Button')) return lookup('List Button', scope);
    const { groups } = guide.work({ planner: true }, topic);
    const tasks = groups.flatMap(g => g.tasks.map(t => ({ ...t, group: g.title })))
      .filter(task => !guide.isSharedSetup(topic, task.key));
    const rows = orderedTasks([{ index: 0, topic: topic.id, text: topic.label, tasks }], scope);
    const work = rows.filter(row => (row.key !== 'reportName' || topic.id === 'report-start') && row.stage < 15);
    const steps = (work.length ? work : rows).map(row => {
      const hint = guide.taskHint(topic, row, row.stage, row.report);
      return {
        where: hint?.where || row.where || row.group,
        instruction: hint?.instruction || row.text,
        syntax: (original.links[0]?.tab !== 'ex' && example(topic.wikiSteps?.[row.key]?.code)) || hint?.syntax
      };
    });
    if (topic.source === 'wiki-search' && !steps.length && topic.hint) steps.push(topic.hint);
    // Wiki topics sometimes store a generated comment outline in topic.code.
    // Only use a real example from the same lesson when hints are incomplete.
    if (topic.source === 'wiki-auto' && !steps.some(s => s.syntax && !s.syntax.includes('…'))) {
      const lesson = fromReading({ id: topic.id, link: original.links[0] }, scope, query);
      const sample = lesson?.steps.find(s => s.syntax);
      if (sample) steps.push(sample);
    }
    if (!topic.source && example(topic.code) && !steps.some(s => s.syntax)) {
      steps.push({ where: '코드 예시', instruction: '과제에 맞게 이름과 값을 바꾸고 각 위치에 나누어 작성하세요.', syntax: topic.code });
    }
    return steps.length ? action(topic.id, match.displayLabel || topic.label, steps) : null;
  }

  // Only pair actions with an equivalent implementation in the other Program.
  const equivalents = new Map([
    ['domain', 'Fixed Value'],
    ['customer-range', 'Range Table'], ['screen-customer-range', 'Range Table'],
    ['flight-entries', 'FOR ALL ENTRIES'], ['screen-flight-entries', 'FOR ALL ENTRIES'],
    ['options', 'SELECT-OPTIONS'], ['screen-options', 'SELECT-OPTIONS'],
    ['radio', 'radio'], ['screen-radio', 'radio'],
    ['carrier-f4', 'F4'], ['screen-f4', 'F4'],
    ['single-report', 'parameter'], ['single-screen', 'parameter'],
    ['salv', 'ALV'], ['process-init', 'ALV Grid']
  ]);
  function compare(id, scope, query) {
    const keyword = equivalents.get(id);
    if (!keyword) return null;
    const genericAlv = id === 'process-init' && query.trim().toLowerCase() === 'alv';
    return lookup(genericAlv ? 'ALV' : keyword, scope === 'screen' ? 'report' : 'screen');
  }

  window.CodeWikiPlannerQuickGuide = { lookup, fromTopic, fromReading, compare };
})();
