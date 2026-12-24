/* Local suggestions. Reuse the same examples and exact destinations as the learning tools. */
(() => {
  'use strict';
  const phases = [
    ['prepare', '사전 준비'], ['declare', '선언부'], ['init', '초기값 설정'],
    ['check', '입력 검사'], ['query', '데이터 조회'], ['calc', '데이터 계산'],
    ['display', '결과 출력'], ['other', '직접 분류']
  ];
  const link = (docId, term, label, tab, mode) => ({ docId, term, label, tab, mode });
  const flow = (tab, term, label) => link('abap-thinking-flow', term, label, tab);
  const first = term => link('exam-2026-12-01', term, '11/30 Exam 1-1');
  const second = term => link('exam-2026-11-30-2', term, '11/30 Exam 1-2');
  const sql = term => link('abap-sql-guide', term, 'ABAP SQL · 구문법', 'filter', 'classic');
  const calc = 'data-calculation', filters = 'selection-conditions';
  const tree = {
    [filters]: window.CodeWikiSelectionTreeData,
    [calc]: window.CodeWikiDecisionTreeData,
    'decision-tree': window.CodeWikiInsertionTreeData
  };
  function example(tab, id, phase, label, pattern, links = []) {
    const scenario = tree[tab].scenarios.find(s => s.id === id);
    const target = flow(tab, tab === calc ? scenario.goal : scenario.label,
      tab === filters ? '검색조건' : tab === calc ? '데이터 계산' : '데이터 삽입');
    return {
      id, phase, label, pattern, scenarioId: id, links: [target, ...links],
      keywords: scenario.keywords || scenario.firstThought.keywords,
      steps: scenario.reasoning, code: scenario.code, note: scenario.goal
    };
  }
  const table = flow('build-table', 'Internal Table과 Work Area 선언', 'Internal Table 만들기');
  const check = flow('flow', '입력값 검증 · 권한 체크', '입력값 검사');
  const timing = flow(calc, '언제, 어디서 처리할까?', '처리 시점');
  const methods = flow(calc, '데이터 계산 방법 고르기 · 1순위부터 확인', '계산 방법 선택');
  const topics = [
    ...window.CodeWikiPlannerTopics,
    window.CodeWikiExamWorkflows.screenRadio,
    {
      id: 'domain', phase: 'init', scope: 'both', label: 'Domain Fixed Value · 코드 옆 열에 설명 표시하기',
      pattern: /get_domain_values|성별.*(문자|텍스트|표시|text|변환)|domain.*(설명|text|고정값)|도메인.*(설명|텍스트|고정값)/,
      keywords: ['Fixed Value', 'GET_DOMAIN_VALUES', 'DD07V', 'DOMVALUE_L', 'DDTEXT', 'READ TABLE'],
      steps: ['SE11에서 성별 코드에 연결된 Domain 이름을 확인해요.', '공통 목록은 LOOP 전에 한 번만 받아요.', 'LOOP 안에서는 현재 사람의 코드와 일치하는 행을 찾아 설명을 넣어요.'],
      note: '성별 예시예요. Domain 이름과 필드명은 실습 환경에 맞추세요.',
      code: `DATA: gt_gentext TYPE TABLE OF dd07v,
      gs_gentext LIKE LINE OF gt_gentext.

INITIALIZATION.
  CALL FUNCTION 'GET_DOMAIN_VALUES'
    EXPORTING domname = 'YDGESCH_F00'
    TABLES values_tab = gt_gentext
    EXCEPTIONS OTHERS = 1.
  IF sy-subrc <> 0.
    CLEAR gt_gentext.
  ENDIF.

* START-OF-SELECTION의 사원별 LOOP 안
  CLEAR gs_output-gestx.
  READ TABLE gt_gentext INTO gs_gentext
    WITH KEY domvalue_l = gs_data-gesch.
  IF sy-subrc = 0.
    gs_output-gestx = gs_gentext-ddtext.
  ENDIF.`,
      links: [link('bc430-05', 'Creating Fixed Values — Domain Value Range 입력 제한', 'Domain · Fixed Values', 'l1'),
        timing, first('한 사람씩 출력 행을 완성한다'), link('unit-05', 'READ TABLE', 'READ TABLE', 'l2')]
    },
    {
      id: 'length', phase: 'check', label: '입력 길이 검사',
      pattern: /strlen|최소\d+|[0-9]+(자|글자|자리).*(미만|이상|검사|오류|에러|체크|입력)|길이(확인|검사|제한)/,
      keywords: ['AT SELECTION-SCREEN', 'STRLEN', 'MESSAGE'],
      steps: ['빈칸을 허용하는지 확인해요.', '입력한 글자 수를 최소 길이와 비교해요.', '짧으면 오류를 보여 주고 다시 입력받아요.'],
      note: '선택 입력이며 최소 3자인 경우예요. Message Class 지정 시 해당 메시지 번호로 교체하세요.',
      code: "AT SELECTION-SCREEN.\n  IF pa_name IS NOT INITIAL AND\n     strlen( pa_name ) < 3.\n    MESSAGE '3자 이상 입력하세요.' TYPE 'E'.\n  ENDIF.",
      links: [check, second('보완 예제 · 날짜 Header Line과 입력 조건 검사')]
    },
    {
      id: 'required', phase: 'check', label: '필수 입력 확인',
      pattern: /필수입력|입력필수|입력(값)?(검사|체크|검증)|inputcheck|누락|미입력|비어있|atselection-?screen|obligatory/,
      keywords: ['AT SELECTION-SCREEN', 'READ TABLE', 'SY-SUBRC'],
      steps: ['어떤 입력칸이 필수인지 확인해요.', 'SELECT-OPTIONS에 첫 조건 행이 있는지 읽어요.', '읽은 직후 SY-SUBRC를 검사해요.'],
      note: '날짜 조건이 비었는지 확인하는 예시예요. 날짜의 유효성은 별도로 검사하세요.',
      code: "AT SELECTION-SCREEN.\n  READ TABLE so_fdt INDEX 1.\n  IF sy-subrc <> 0.\n    MESSAGE '날짜를 입력하세요.' TYPE 'E'.\n  ENDIF.",
      links: [check, second('보완 예제 · 날짜 Header Line과 입력 조건 검사')]
    },
    {
      id: 'initial', phase: 'init', label: '시작할 때 기본값 채우기',
      pattern: /initialization|기본(값|날짜|일자)|초기값|초깃값|default|전년도|작년|현재일|오늘날짜/,
      keywords: ['INITIALIZATION', 'SY-DATUM', 'APPEND'],
      steps: ['처음 화면에 보여 줄 날짜를 정해요.', '시작일과 종료일을 LOW와 HIGH에 넣어요.', '범위 조건을 한 행으로 추가해요.'],
      note: '작년 1월 1일부터 오늘까지 조회하는 예시예요.',
      code: "DATA gv_year TYPE n LENGTH 4.\nINITIALIZATION.\n  gv_year = sy-datum(4) - 1.\n  so_fdt-sign = 'I'.\n  so_fdt-option = 'BT'.\n  CONCATENATE gv_year '0101' INTO so_fdt-low.\n  so_fdt-high = sy-datum.\n  APPEND so_fdt.",
      links: [flow('flow', 'Selection Screen 표시 전 초기값 세팅', '초기값 설정'), second('기본 날짜는 두 연도, 집계는 분기 번호 기준이에요')]
    },
    example(filters, 'year', 'query', '연도를 날짜 조건으로 변환', /출생년|생년(도|으로)|연도.*(검색|조회|기간|조건)|년도.*(검색|조회|기간|조건)|gv_begda|gv_endda/, [first('출생년도는 날짜 구간으로 만든다')]),
    example(filters, 'radio', 'declare', 'Report · Radio Button 검색조건', /라디오|radiobutton|모든성별|성별.*(선택|검색|필터|조건)|rt_gesch/, [first('입력 항목을 WHERE가 읽을 형태로 바꾼다')]),
    example(filters, 'parameter-like', 'query', '이름 일부로 검색', /와일드카드|wildcard|like(%|검색|조건)|%.*%|(성명|이름|고객명|부서명|문자|name|parameter).*(포함|부분|일부|like)|포함.*(검색|조회)/, [sql('WHERE 조건 · SELECT-OPTIONS · LIKE · NULL')]),
    example(filters, 'no-extension', 'declare', '다중 선택 버튼 숨기기', /no-?extension|다중선택.*(제거|숨|없|막)|multipleselection.*hide|한줄만입력/),
    example(filters, 'ranges', 'declare', '코드로 검색 범위 만들기', /ranges?|레인지/),
    example(filters, 'options', 'declare', '범위나 여러 값 입력', /select-?options?|여러값|범위입력|^기간$|기간(?:을|으로)?(?:검색|조회|입력)|다중선택|multipleselection/),
    example(filters, 'parameter', 'declare', '값 하나 입력', /parameters?|파라미터|단일값|값하나/),
    {
      id: 'salv', phase: 'display', label: '결과를 표로 출력',
      pattern: /salv|alv|결과.*(표시|출력|리스트|목록)|열너비|컬럼너비|칼럼너비|set_optimize/,
      keywords: ['CL_SALV_TABLE', 'SET_OPTIMIZE', 'DISPLAY'],
      steps: ['선언부에 두 참조 변수를 준비해요.', '모든 계산을 마치고 GT_OUTPUT을 FACTORY에 넘겨요.', '열 너비를 맞춘 뒤 DISPLAY를 한 번 호출해요.'],
      code: `DATA: go_salv TYPE REF TO cl_salv_table,
      go_columns TYPE REF TO cl_salv_columns.

* 출력용 테이블을 완성한 뒤
TRY.
    CALL METHOD cl_salv_table=>factory
      IMPORTING r_salv_table = go_salv
      CHANGING  t_table = gt_output.
    go_columns = go_salv->get_columns( ).
    go_columns->set_optimize( value = abap_true ).
    go_salv->display( ).
  CATCH cx_salv_msg.
    MESSAGE '출력에 실패했습니다.' TYPE 'E'.
ENDTRY.`,
      links: [flow('flow', '완성된 출력용 Internal Table', 'Report 출력'), first('완성된 GT_OUTPUT을 SALV에 넘긴다')]
    },
    {
      id: 'screen', phase: 'display', label: '버튼으로 화면 이동',
      pattern: /화면(으로)?(이동|전환)|버튼.*(이동|전환)|버튼(?:동작|분기)|functioncode|leavetoscreen|setscreen|ok_code/,
      keywords: ['PAI', 'OK_CODE', 'LEAVE TO SCREEN'],
      steps: ['Layout에서 버튼의 Function Code를 정해요.', 'PAI에서 누른 버튼 값을 보관하고 OK_CODE를 비워요.', '저장한 값으로 다음 화면을 정해요.'],
      note: 'Screen 0100에서 Screen 0200으로 이동하는 예시예요. OK_CODE와 SAVE_OK는 TOP Include에 한 번만 선언하세요.',
      code: `${window.CodeWikiExamWorkflows.commandTop}

" Screen 0100 Flow Logic
PROCESS AFTER INPUT.
  MODULE user_command_0100.

" I01
MODULE user_command_0100 INPUT.
  save_ok = ok_code.
  CLEAR ok_code.
  CASE save_ok.
    WHEN 'NEXT'.
      LEAVE TO SCREEN 0200.
  ENDCASE.
ENDMODULE.`,
      links: [link('bc410-02', 'OK_CODE', '버튼 처리', 'l2'), link('bc410-01', 'LEAVE TO SCREEN', '화면 이동', 'l5')]
    },

    {
      id: 'collect', phase: 'calc', label: '같은 키끼리 합산',
      pattern: /collect|마일(리지)?.*(합계|합산|누적|더하|집계)|고객별.*마일리지(?!.*변환)/,
      keywords: ['CLEAR', 'COLLECT', 'KEY'],
      steps: ['출력 한 줄을 구분할 키를 정해요.', '예약 한 건마다 Work Area를 비우고 같은 단위로 변환한 값을 넣어요.', 'COLLECT로 키가 같은 행의 숫자 필드를 더해요. 등급은 집계 후에 정해요.'],
      note: '고객 ID가 키이고 다른 필드는 합산할 숫자라고 가정해요. GS_DATA-MILEAGE는 이미 변환한 값이에요.',
      code: "LOOP AT gt_data INTO gs_data.\n  CLEAR gs_output.\n  gs_output-id = gs_data-id.\n  gs_output-mileage = gs_data-mileage.\n  gs_output-book_cnt = 1.\n  COLLECT gs_output INTO gt_output.\nENDLOOP.",
      links: [methods, second('COLLECT가 실제로 더하는 모습을 따라가요')]
    },
    example(calc, 'aggregate', 'calc', '분기별로 나누어 누적', /분기|quarter|q1.*q4|중첩loop/, [second('예약마다 MI로 바꾸고 해당 분기 칸에 넣어요')]),
    example(calc, 'condition', 'calc', '행별 등급 결정', /등급|grade|조건별|구간별|등급분류/, [second('모든 예약을 더한 뒤 두 번째 LOOP에서 등급을 정해요')]),
    example(calc, 'api', 'calc', '거리 단위 변환', /unit_conversion_simple|마일.*변환|마일로|mile.*변환|거리.*변환|단위변환|km.*mi/, [second('보완 예제 · 변환 실패를 합계에 섞지 않기')]),
    example(calc, 'calculate', 'calc', '비율 계산', /비율|점유율|탑승률|예약률|백분율|퍼센트|나누기|percentage/),
    {
      id: 'sum', phase: 'query', label: 'DB에서 합계·건수 구하기',
      pattern: /groupby|sum\(|count\(|집계|합계|합산|건수|총액/,
      keywords: ['GROUP BY', 'SUM', 'COUNT'],
      steps: ['어떤 기준으로 한 줄을 만들지 정해요.', '원본 값으로 바로 계산할 수 있으면 DB에서 집계해요.', '금액을 더한다면 통화가 같은지 확인해요. 행마다 변환해야 하면 계산 단계의 합산을 검토해요.'],
      note: '항공사별로 운항 건수를 세는 예시예요. GT_COUNT에는 항공사와 건수 필드를 순서대로 준비하세요.',
      code: "SELECT carrid COUNT( * )\n  FROM sflight\n  INTO TABLE gt_count\n  GROUP BY carrid.",
      links: [methods, sql('집계 함수 · DISTINCT · GROUP BY · HAVING · 0건 주의')]
    },
    {
      id: 'view', phase: 'prepare', label: '조회용 View 준비',
      pattern: /view|뷰생성|뷰만들|yvsawon/,
      keywords: ['SE11', 'View', 'Activate'],
      steps: ['출력에 필요한 필드와 원본 Table을 적어요.', 'SE11에서 기존 View의 필드와 연결 키를 확인해요. 없으면 생성하고 Activate해요.', 'Report에서 활성화된 View를 참조해요.'],
      note: '예시의 View 이름을 본인이 만든 이름으로 바꾸세요.',
      code: "DATA gt_data TYPE TABLE OF yvsawon_f00.\nDATA gs_data LIKE LINE OF gt_data.",
      links: [flow('decision-tree', '여러 DB Table을 연결해 가져오기', 'Table 연결'), first('View와 Structure는 언제 만들까?')]
    },
    {
      id: 'structure', phase: 'prepare', label: '출력용 Structure 준비',
      pattern: /글로벌.*구조|구조체생성|(?<!local)structure|yssawon|se11|dataelement|domain생성/,
      keywords: ['SE11', 'Structure', 'Data Element'],
      steps: ['출력 한 줄에 들어갈 필드를 정해요.', 'SE11에서 기존 Structure를 찾아보고, 없다면 각 필드의 타입을 지정해 만들어요.', 'Activate한 뒤 Report 선언부에서 사용해요.'],
      note: 'SCUSTOM의 한 행과 같은 모양으로 선언하는 예시예요.',
      code: "DATA gt_output TYPE TABLE OF scustom.\nDATA gs_output LIKE LINE OF gt_output.",
      links: [flow('build-table', 'Local Structure 또는 Global Structure 준비', 'Structure 선택'), first('View와 Structure는 언제 만들까?')]
    },
    {
      id: 'data', phase: 'declare', label: '계산용 테이블 선언',
      pattern: /계산용|조회용테이블|gt_data|gs_data|ts_data|localstructure|typesbeginof/,
      keywords: ['TYPES', 'TYPE TABLE OF', 'LIKE LINE OF'],
      steps: ['계산하기 전의 원본 한 줄이 무엇인지 정해요.', '출력 행과 연결할 키, 계산할 숫자, 단위와 날짜를 골라요.', '그 필드로 행 타입을 만들고 테이블과 Work Area를 선언해요.'],
      code: "TYPES: BEGIN OF ts_data,\n         customid TYPE sbook-customid,\n         fldate TYPE sbook-fldate,\n       END OF ts_data.\nDATA gt_data TYPE TABLE OF ts_data.\nDATA gs_data LIKE LINE OF gt_data.",
      links: [flow(calc, '계산용 Internal Table의 칼럼 고르기', '계산용 칼럼 선택'), table, second('계산용 GT_DATA에 어떤 칼럼을 넣을까?')]
    },
    {
      id: 'output', phase: 'declare', label: '출력용 테이블 선언',
      pattern: /출력용|gt_output|gs_output|ts_output|internaltable|테이블(선언|생성)|workarea/,
      keywords: ['TYPE TABLE OF', 'LIKE LINE OF'],
      steps: ['최종 결과 한 줄의 기준을 정해요.', '필요한 출력 필드를 가진 타입을 찾아요.', '테이블을 먼저 선언하고 그 한 줄과 같은 타입으로 Work Area를 선언해요.'],
      code: "DATA gt_output TYPE TABLE OF scustom.\nDATA gs_output LIKE LINE OF gt_output.",
      links: [table, link('unit-05', 'Internal Table 타입과 변수 선언', '선언 방법 비교', 'l2')]
    },
    {
      id: 'lookup', phase: 'calc', label: '목록에서 한 건 찾기',
      pattern: /readtable|한(건|행)찾|항공사(명|이름)|carrname/,
      keywords: ['READ TABLE', 'WITH KEY', 'SY-SUBRC'],
      steps: ['이미 읽어 둔 목록과 현재 행의 공통 키를 찾아요.', 'READ TABLE 직후에 찾았는지 확인해요.', '성공했을 때만 출력 칸에 옮겨요. DB에서 함께 읽을 수 있으면 JOIN도 검토해요.'],
      note: 'GT_SCARR에 항공사 목록이 있을 때 출력 LOOP 안에 넣는 예시예요.',
      code: "CLEAR gs_output-carrname.\nREAD TABLE gt_scarr INTO gs_scarr\n  WITH KEY carrid = gs_output-carrid.\nIF sy-subrc = 0.\n  gs_output-carrname = gs_scarr-carrname.\nENDIF.",
      links: [link('unit-05', 'READ TABLE', 'READ TABLE', 'l2'), flow('decision-tree', '여러 DB Table을 연결해 가져오기', 'JOIN 비교')]
    },
    example('decision-tree', 'join', 'query', '여러 Table 연결', /join|조인|테이블.*연결|table.*연결/, [second('JOIN으로 예약 한 건의 재료를 모아요')]),
    example('decision-tree', 'select', 'query', 'DB에서 원본 조회', /select(?!ion|-?option)|조회|데이터가져|원본읽|where/)
  ];
  for (const topic of topics) {
    topic.groups = window.CodeWikiExamWorkflows.groupsFor(topic);
    // A reusable preparation step keeps its own Wiki destination in every goal.
    for (const { doc } of topic.groups) {
      if (!doc) continue;
      const [docId, tab, term, label] = doc;
      if (!topic.links.some(ref => ref.docId === docId && ref.tab === tab && ref.term === term)) {
        topic.links.push(link(docId, term, label, tab));
      }
    }
  }
  const wikiSync = window.CodeWikiPlannerWikiSync?.sync?.(
    window.WIKI_DOCS,
    topics,
    window.WIKI_CATEGORIES
  ) || { topics: [], branches: [], meta: { syncedDocs: 0, coreCount: topics.length, autoCount: 0, totalCount: topics.length, enrichedCoreCount: 0, courses: [], latestLesson: null } };
  for (const autoTopic of wikiSync.topics) topics.push(autoTopic);
  const rank = new Map(phases.map(([id], index) => [id, index]));
  const compact = text => text.toLowerCase().replace(/\s+/g, '');
  const shared = t => t.course === 'BC430' || t.docId === 'bc405-05' || t.scope === 'both' || ['structure', 'view'].includes(t.id);
  const screenTask = t => t.id.startsWith('screen') || t.course === 'BC410';
  const programTopics = {
    report: topics.filter(t => t.id !== 'screen-start'),
    screen: topics.filter(t => t.id !== 'screen-report' && (shared(t) || screenTask(t)))
  };
  const topicsFor = scope => Object.hasOwn(programTopics, scope) ? programTopics[scope] : topics;
  // Extra goals are available for explicit selection and restoring saved IDs.
  // A new lesson must never reclassify a previously typed checklist item.
  function suggest(query, scope) {
    // A pasted SET HANDLER can name multiple Methods on one Grid. Rank the
    // named handlers ahead of general Grid results without changing saved text.
    const search = String(query || '').replace(/\bSET\s+HANDELR\b/gi, 'SET HANDLER')
      .replace(/\bon_usercommand\b/gi, 'on_user_command');
    const methods = search.toUpperCase().match(/\bON_\w+\b/g);
    const handlers = methods && topicsFor(scope).filter(t =>
      t.docId === 'bc405-05' && t.exactTerms?.some(term => methods.includes(term)));
    // Prioritize the Dynpro workflow in search without reclassifying saved
    // free-text tasks or treating a specific Screen number as a requirement.
    const request = compact(search);
    const numberedScreen = /^(?:(?:call)?(?:screen|dynpro|스크린|화면)\d{1,4}(?:번)?|\d{1,4}번?(?:화면|스크린|screen))(?:을|를)?(?:만들기?|생성|추가|호출)?\.?$/;
    // GET_SELECTED_* is an ALV Grid Method, not a database SELECT.
    const primary = /^get_?selected_?(?:rows|cells(?:_?id)?)$/.test(request) ? [] :
      handlers?.length ? handlers :
      scope === 'report' && numberedScreen.test(request) ? [byId.get('screen-report')] :
      matchAll(search, scope, Boolean(wikiIndex));
    if (scope === 'report' && request === 'alv') primary.sort((a,b) => Number(b.id === 'screen-grid') - Number(a.id === 'screen-grid'));
    return wikiIndex?.search(search, scope, primary) || { tasks: primary, reading: [], related: [] };
  }

  function resolve(item, scope = 'all') {
    const scoped = Object.hasOwn(programTopics, scope);
    let matches;
    if (scoped) {
      matches = matchAll(item.text, scope);
    } else {
      // Keep the original wiki checklist's automatic classification independent
      // of planner search aliases and partial queries.
      const text = compact(item.text);
      matches = topics.filter(t => t.pattern.test(text));
      if (matches[0]?.id === 'screen-radio' && /report|selectionscreen|성별|검색조건|range|parameter|rt_gesch/.test(text)
        && !/dynpro|layout|ok_code|pai|modulepool|즉시/.test(text)) {
        matches.unshift(matches.splice(matches.indexOf(byId.get('radio')), 1)[0]);
      }
    }
    const topic = topicFor(item.topic || (item.direct ? undefined : matches[0]?.id), scope);
    const phase = rank.has(item.phase) ? item.phase : topic?.phase || 'other';
    return scoped ? { topic, phase, matches, scope } : { topic, phase, matches };
  }
  // Students often describe the result before they know the SAP keyword.
  const actions = {
    domain: /fixed[_-]?values?|get[_-]?domain[_-]?values|dd07v|ddtext|domvalue_?l|custtype_?txt|코드옆.*(?:설명|텍스트)|(?:domain|도메인).*(?:텍스트|text|옆열|옆행)/,
    options: /(?:날짜|기간)(?:를|을)?(?:입력|받|선택)|기간에맞|시작일.*종료일.*(?:입력|받|선택)/,
    salv: /표(?:로|형태로)(?:보|출력|표시)|목록으로보여/,
    parameter: /(?:값|항공사코드)(?:을|를)?(?:한개|하나)(?:만)?(?:입력|받)|입력칸(?:을)?(?:하나|한개)/,
    'screen-fields': /입력칸(?:을)?(?:만들|추가|넣)/,
    screen: /(?<!라디오)버튼.*(?:다른화면|다음화면|화면(?:이|을)?(?:바뀌|바꾸|열|띄))|화면에버튼(?:을)?(?:만들|추가)/,
    'screen-back': /뒤로가기(?:버튼)?(?:를|을)?(?:만들|추가|눌|누르)/,
    required: /(?:비워|빈칸|입력하지않|입력안하).*(?:막|오류|에러|안되|경고)/
  };
  // Search-only names. A partial query must never classify a legacy exam item.
  const plannerNames = [
    { id: 'report-start', aliases: ['Executable Program', '리포트 프로그램 만들기', '레포트 프로그램 만들기', '리포트 만들기', '레포트 만들기'] },
    { id: 'screen-start', aliases: ['Screen Program', '스크린 프로그램 만들기', '스크린 만들기', '모듈 풀', 'Dynpro'] },
    { id: 'screen-report', aliases: ['Screen 생성', '스크린 만들기', '화면 생성', 'CALL SCREEN', 'Dynpro', 'PBO', 'PAI', 'OK_CODE', 'SAVE_OK', 'GUI Status', 'GUI Title', 'SET PF-STATUS', 'SET TITLEBAR'] },
    { id: 'parameter', aliases: ['파라미터', 'PARAMETERS'] },
    { id: 'options', aliases: ['셀렉트 옵션', '기간 입력', 'SELECT-OPTIONS'] },
    { id: 'radio', aliases: ['라디오 버튼', 'Radio Button'] },
    { id: 'screen-radio', aliases: ['라디오 버튼'] },
    { id: 'domain', aliases: ['Fixed Value', 'Domain Fixed Values', '도메인 고정값', 'GET_DOMAIN_VALUES', 'DDTEXT', '코드 옆에 설명 표시하기'] },
    { id: 'screen-tabs', aliases: ['탭스트립', '탭 전환'] },
    { id: 'screen-toggle', aliases: ['체크박스'] },
    { id: 'screen-fields', aliases: ['입력칸 배치'] },
    { id: 'screen-dialog', aliases: ['팝업 화면'] },
    { id: 'salv', aliases: ['SALV', 'ALV', '표로 출력'] },
    { id: 'output', aliases: ['Internal Table', 'Work Area'] },
    { id: 'lookup', aliases: ['READ TABLE'] }
  ];
  // The same beginner request can mean a Selection Screen input or a field
  // on a Dynpro. Only resolve a whole short request here. Longer tasks still
  // use the specific patterns and compound-query ranking below.
  const starterQueries = [
    { aliases: ['프로그램', '새 프로그램', 'Program', '새 Program'], report: ['report-start'], screen: ['screen-start'] },
    { aliases: ['Report', 'Report Program', '리포트', '레포트'], report: ['report-start'] },
    { aliases: ['Screen', 'Screen Program', '스크린', 'Dynpro'], report: ['screen-report'], screen: ['screen-start'] },
    { aliases: ['Module Pool', 'Module Pool Program', '모듈 풀', 'Type M'], screen: ['screen-start'] },
    { aliases: ['PBO', 'PAI', 'Flow Logic', 'PROCESS BEFORE OUTPUT', 'PROCESS AFTER INPUT'], report: ['screen-report'], screen: ['screen-start'] },
    { aliases: ['CALL SCREEN'], report: ['screen-report', 'screen-dialog'], screen: ['screen-dialog'] },
    { aliases: ['ALV'], report: ['salv', 'screen-grid'], screen: ['screen-grid'] },
    { aliases: ['입력', '입력칸', '입력값', '값 입력', '사용자 입력', '입력 필드', 'Input'],
      report: ['parameter', 'options', 'radio'], screen: ['screen-fields'] },
    { aliases: ['검색조건', '조건', 'Selection Screen', 'SELECTION-SCREEN'], report: ['parameter', 'options', 'radio'] },
    { aliases: ['기간', '날짜', '범위'], report: ['options'] },
    { aliases: ['라디오', '라디오 버튼', 'Radio Button'], report: ['radio'], screen: ['screen-radio'] },
    { aliases: ['버튼', 'Button'], report: ['radio', 'screen'], screen: ['screen'] },
    { aliases: ['버튼 동작', '버튼 클릭', 'Pushbutton'], report: ['screen'], screen: ['screen'] },
    { aliases: ['화면'], report: ['screen-report', 'parameter', 'options', 'salv'], screen: ['screen-start', 'screen-fields', 'screen'] },
    { aliases: ['필드'], report: ['parameter', 'structure'], screen: ['screen-fields', 'screen-validate'] },
    { aliases: ['필드 배치', '입력칸 배치', 'Layout'], report: ['screen-fields'], screen: ['screen-fields'] },
    { aliases: ['검사', '검증', '필드 검사', '필드 검증', '입력값 검사', '입력값 검증'],
      report: ['required', 'length'], screen: ['screen-validate', 'screen-chain'] },
    { aliases: ['결과 출력', '출력 화면'], report: ['salv'], screen: ['screen-fields'] },
    { aliases: ['탭', '탭 전환'], screen: ['screen-tabs'] }
  ];
  const requests = new Map(starterQueries.flatMap(entry => entry.aliases.map(term => [compact(term), entry])));
  const wikiIndex = window.CodeWikiPlannerWikiIndex?.build(
    window.CodeWikiApp?.getSearchIndex?.() || window.CodeWikiLearning.indexDocuments(Object.values(window.WIKI_DOCS)),
    topics, topicsFor, plannerNames);
  const byId = new Map([...topics, ...(wikiIndex?.topics || [])].map(topic => [topic.id, topic]));
  // Keep the saved goal ID and its checks. Only the prerequisite groups differ
  // when a Dynpro is called from an Executable Program.
  const reportScreen = byId.get('screen-report');
  const setupKeys = new Set(reportScreen.groups.flatMap(g => Object.keys(g.checks)));
  const screenSetupKey = key => setupKeys.has(key) || ['pool', 'transaction', 'active'].includes(key);
  const isSharedSetup = (topic, key) => (screenTask(topic) || topic.dynpro) &&
    !['screen-start', 'screen-report'].includes(topic.id) && screenSetupKey(key);
  const reportVariants = new Map();
  const screenDomain = {
    ...byId.get('domain'), phase: 'calc',
    ...window.CodeWikiExamWorkflows.screenDomain,
    links: byId.get('domain').links.filter(ref => ref.docId !== 'unit-02')
  };
  function topicFor(id, scope) {
    if (scope === 'screen' && id === 'domain') return screenDomain;
    const topic = byId.get(id);
    if (scope !== 'report' || !topic || id === 'screen-start' || id === 'screen-report' ||
        !(screenTask(topic) || topic.dynpro)) return topic;
    if (!reportVariants.has(id)) {
      const groups = topic.groups.map(group => ({
        ...group, checks: Object.fromEntries(Object.entries(group.checks).filter(([key]) =>
          !screenSetupKey(key)))
      })).filter(group => Object.keys(group.checks).length);
      reportVariants.set(id, { ...topic, dynproSetup: true, groups: [...reportScreen.groups, ...groups],
        links: [...topic.links.filter(ref => ref.term !== 'Screen Program 생성 절차 (10단계)'), ...reportScreen.links] });
    }
    return reportVariants.get(id);
  }
  const checkTopic = (topic, key) => topic?.dynproSetup && setupKeys.has(key) ? reportScreen : topic;
  function starterGoals(query, scope) {
    if (!Object.hasOwn(programTopics, scope)) return [];
    const request = compact(query).replace(/(?:을|를)?(?:만들(?:기|고싶어(?:요)?|어줘)?|추가(?:하기)?|생성(?:하기)?)$/, '');
    return requests.get(request)?.[scope] || [];
  }
  const prefixes = new Map(topics.map(topic => {
    const aliases = plannerNames.find(entry => entry.id === topic.id)?.aliases || [];
    const names = [topic.displayLabel || topic.label, ...(topic.exactTerms || [])];
    return [topic, { aliases: aliases.map(compact), names: names.map(compact), keywords: topic.keywords.map(compact) }];
  }));
  function prefixMatches(candidates, query, expanded) {
    if (query.length < 2) return [];
    const primary = [], named = [], keyword = [];
    const starts = term => term.startsWith(query);
    for (const topic of candidates) {
      const index = prefixes.get(topic);
      if (index.aliases.some(starts)) primary.push(topic);
      else if (index.names.some(starts)) named.push(topic);
      else if (query.length >= 3 && index.keywords.some(starts)) keyword.push(topic);
    }
    // Don't mix unrelated wiki exercises into a short, known task name.
    if (expanded) return [...primary, ...named, ...keyword];
    return (primary.length ? primary : [...named, ...keyword]).slice(0, 6);
  }

  function matchAll(rawQuery, scope = 'all', expanded = false) {
    // Keep compound identifiers together so SELECT OPTIONS is not ranked as SELECT.
    const clean = String(rawQuery || '').trim()
      .replace(/^(?:selection[ -]?screen(?:에서|에)?\s*)?(?:line|라인|가로줄|밑줄)(?:을|를)?\s*(?:그리|그려|긋|넣|추가|표시).*$/i, '구분선')
      .replace(/^(?:가로줄|밑줄)$/, '구분선')
      .replace(/^(?:selection[ -]?screen\s+)?라인$/i, 'line')
      .replace(/^screen[-_ ]input$/i, 'MODIFY SCREEN')
      .replace(/\bselect\s+options?\b/gi, 'SELECT-OPTIONS')
      .replace(/\bno\s+extension\b/gi, 'NO-EXTENSION')
      .replace(/\bno-intervals\b/gi, 'NO INTERVALS')
      .replace(/\bok\s+code\b/gi, 'OK_CODE');
    if (!clean) return [];
    const normalized = compact(clean);
    // Apply the scope before ranking and disambiguating Radio Button recipes.
    const candidates = topicsFor(scope).filter(t => t.id !== 'screen-report' || scope === 'report');
    const exact = candidates.filter(t => t.exactTerms?.some(term => compact(term) === normalized));
    if (exact.length) return scope === 'report' ? exact.sort((a,b) => Number(screenTask(a)) - Number(screenTask(b))) : exact;
    const starters = starterGoals(clean, scope);
    if (starters.length) return starters.map(id => byId.get(id)).filter(t => candidates.includes(t));
    const clauses = clean
      .split(/[,·/\n]|(?:\s+(?:하고|그리고|및|와|과)\s+)|(?:하고|면서|인데|으면|고\s+)/)
      .map(part => part.trim())
      .filter(Boolean);
    const tokens = clean.toLowerCase().split(/[\s,·/()+]+/).filter(tok => tok.length >= 2);
    const scores = new Map();
    const direct = new Set();
    const bump = (topic, pts) => scores.set(topic.id, (scores.get(topic.id) || 0) + pts);
    function matchesPattern(topic, value) {
      if (actions[topic.id]?.test(value)) return true;
      const hit = topic.pattern.exec(value);
      if (!hit) return false;
      // Whitespace removal can join two identifiers into an unrelated
      // acronym (e.g. the CTS across SELECT SINGLE).
      if (expanded && topic.source === 'wiki-auto' && /^[a-z]{2,3}$/i.test(hit[0])) {
        return tokens.includes(hit[0]) || !/[a-z]/.test(value[hit.index - 1] || '') &&
          !/[a-z]/.test(value[hit.index + hit[0].length] || '');
      }
      return true;
    }

    for (const topic of candidates) {
      if (matchesPattern(topic, normalized)) bump(topic, 10);
      for (const clause of clauses) {
        const c = clause.toLowerCase().replace(/\s+/g, '');
        if (c && matchesPattern(topic, c)) bump(topic, 6);
      }
      if (scores.has(topic.id)) direct.add(topic.id);
      const haystack = (topic.label + ' ' + topic.keywords.join(' ') + ' ' + (topic.course || '') + ' ' + (topic.docTitle || '')).toLowerCase();
      // A single shared word (e.g. Local in Local Scrolling) is not a recipe.
      if (!direct.has(topic.id)) {
        // A labelled procedure needs at least one identifying keyword. Words
        // such as 입력칸 and 배치 also occur together in other program types.
        if (topic.exactTerms?.length && !topic.exactTerms.some(term =>
          compact(term).startsWith(normalized) || tokens.includes(compact(term)))) continue;
        const identifiers = haystack.match(/[a-z0-9][a-z0-9_-]*/g) || [];
        if (!tokens.every(tok => /^[a-z0-9_-]+$/.test(tok) ? identifiers.includes(tok) : haystack.includes(tok))) continue;
      }
      for (const tok of tokens) {
        if (topic.keywords.some(k => k.toLowerCase().includes(tok))) bump(topic, 3);
        else if (haystack.includes(tok)) bump(topic, 1);
      }
    }

    // Refine overlapping pairs so multi-intent queries stay crisp and accurate.
    // Weak label matches ('전환', 'NO') alone must not erase the intended recipe.
    if (direct.has('screen-tabs-pai') || direct.has('screen-tabs-local')) scores.delete('screen-tabs');
    if (direct.has('screen-grid')) scores.delete('salv');
    if (scope === 'report' && !/dynpro|layout|ok_code|pai|pbo|tabstrip|스크린|화면.*(?:입력|표시)/.test(normalized)) {
      if (scores.has('screen-toggle') && /checkbox|체크박스|modifyscreen|loopatscreen/.test(normalized)) scores.delete('screen-toggle');
      if (scores.has('parameter')) scores.delete('screen-fields');
    }
    if (direct.has('options') && !/chain|검사|검증|묶음/.test(normalized)) scores.delete('screen-chain');
    if (direct.has('single-option')) {
      scores.delete('no-intervals');
      scores.delete('no-extension');
    } else if (direct.has('no-intervals') || direct.has('no-extension')) scores.delete('single-option');
    if (scores.has('screen-radio') && scores.has('radio')) {
      const wantsReport = (scope === 'report' || /report|selectionscreen|성별|검색조건|range|parameter|rt_gesch/.test(normalized))
        && !/dynpro|layout|ok_code|pai|modulepool|화면|즉시|(?<!selection-?)screen에서/.test(normalized);
      scores.delete(wantsReport ? 'screen-radio' : 'radio');
    }
    if (scores.has('screen-chain') && /chain|묶음|복합|여러필드/.test(normalized) && !/단일/.test(normalized)) {
      scores.delete('screen-validate');
    }

    const strong = [...scores.entries()]
      .filter(([, score]) => score >= 4)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => byId.get(id));
    if (strong.length) return expanded ? strong : strong.slice(0, 8);
    const matches = [...scores.entries()]
      .filter(([, score]) => score >= 3)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => byId.get(id));
    if (matches.length) return expanded ? matches : matches.slice(0, 6);
    return prefixMatches(candidates, normalized, expanded);
  }
  // Convert each row before accumulating it, then grade the completed totals.
  const calculationOrder = new Map([['api', 0], ['aggregate', 2], ['collect', 3], ['condition', 4]]);
  function order(list, pending, scope = 'all') {
    const rows = list.items.map((item, index) => ({ item, index, ...resolve(item, scope) }))
      .filter(row => !pending || !row.item.done);
    if (list.grouped === true) rows.sort((a, b) => {
      if (a.phase !== b.phase) return rank.get(a.phase) - rank.get(b.phase);
      if (a.phase !== 'calc') return 0;
      return (calculationOrder.get(a.topic?.id) ?? 1) - (calculationOrder.get(b.topic?.id) ?? 1);
    });
    return rows;
  }
  const escape = window.CodeWikiLearning.escape;
  function documentLink({ docId, term, label, tab, mode, sectionId }) {
    const doc = window.WIKI_DOCS[docId];
    if (!doc || window.CodeWikiTelemetry?.isMenuEnabled?.(docId, tab, mode) === false ||
        (doc.programReview && window.CodeWikiTelemetry?.isProgramReviewEnabled?.(docId) === false)) return '';
    const path = window.CodeWikiApp?.documentPath?.(doc, tab, mode) || [docId, mode, tab].filter(Boolean).join('/');
    const hash = '#doc/' + path;
    const standalone = Boolean(window.CODEWIKI_PLANNER_STANDALONE);
    // A new tab cannot read data-doc-* from the opener. Carry just the curated
    // reference in the fragment, never the learner's search or checklist text.
    const hints = [];
    if (term) hints.push('term=' + encodeURIComponent(term));
    if (sectionId) hints.push('section=' + encodeURIComponent(sectionId));
    // The checklist DOM can move into an about:blank popup. Always resolve
    // its links against the wiki, without copying the opener's query or hash.
    const base = standalone ? 'index.html' : window.location?.href?.split(/[?#]/, 1)[0] || '';
    const href = base + hash + (hints.length ? '?' + hints.join('&') : '');
    const external = standalone ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a class="wiki-link" href="${escape(href)}"${external} data-doc="${escape(docId)}" data-doc-term="${escape(term)}"
      ${tab ? 'data-doc-tab="' + escape(tab) + '"' : ''} ${mode ? 'data-doc-mode="' + escape(mode) + '"' : ''}
      ${sectionId ? 'data-doc-section="' + escape(sectionId) + '"' : ''}
      title="${escape(term)}">${escape(label)} ↗</a>`;
  }

  function selectOptions(options, value) {
    return options.map(([id, label]) =>
      `<option value="${id}"${id === value ? ' selected' : ''}>${escape(label)}</option>`).join('');
  }

  const highlights = { aggregate: 'LOOP · CASE · ADD', collect: 'COLLECT', api: 'UNIT_CONVERSION_SIMPLE',
    year: 'READ TABLE · BETWEEN', 'parameter-like': 'LIKE · %', 'no-extension': 'NO-EXTENSION',
    radio: "CASE 'X' · RANGE", length: 'STRLEN · MESSAGE', condition: 'IF · MODIFY' };
  // Finish standalone Report goals with an observable result, while keeping
  // the original exam questions and their saved keys intact.
  const reportChecks = {
    parameter: '입력한 값과 일치하는 행만 남았나요?',
    options: '값 하나와 범위를 각각 입력했을 때 조회 결과가 달라지나요?',
    ranges: 'Range에 넣은 항공사만 조회되나요?',
    sum: '항공사별 건수의 합이 원본 운항 건수와 같나요?',
    api: '같은 거리를 SE37에서 변환했을 때와 결과가 같나요?',
    domain: '코드가 바뀌면 설명도 바뀌고, 일치하는 값이 없으면 빈칸인가요?',
    lookup: '일치하는 항공사가 없을 때 이전 행의 항공사명이 남지 않나요?',
    calculate: '분모가 0이어도 실행되고 나머지 행의 비율은 맞나요?',
    salv: 'F8로 실행했을 때 GT_OUTPUT과 같은 행이 표에 표시되나요?'
  };
  function work(item, topic) {
    const source = item.setup === true && item.template === 'alv' && topic?.id === 'screen-report'
      ? window.CodeWikiReportAlv.groups : topic?.groups || [];
    const groups = source.filter(group => !group.setupOnly || item.setup).map(group => ({
      ...group, tasks: Object.entries(group.checks).map(([key, text]) => ({ key, text }))
    }));
    if (item.planner && reportChecks[topic?.id] && !groups.some(g => /^실행/.test(g.title))) {
      groups.push({ title: '실행 · 결과 확인', tasks: [{ key: 'reportVerify', text: reportChecks[topic.id] }] });
    }
    if (Array.isArray(item.extra) && item.extra.length) {
      groups.push({title: '내가 추가한 작업', tasks: item.extra.map(({key, text}) => ({key, text, custom: true}))});
    }
    const tasks = groups.flatMap(group => group.tasks);
    const saved = item.completed?.[topic?.id || 'other'];
    const keys = new Set(Array.isArray(saved) ? saved : []);
    // Older checklists used a single checkbox for both Includes.
    if (topic?.id === 'screen-start' && keys.has('includes')) {
      keys.add('o01');
      keys.add('i01');
    }
    for (const task of tasks) task.done = item.done || keys.has(task.key);
    return { groups, tasks, count: tasks.filter(task => task.done).length };
  }

  // Keep progress separate when an automatic match or a manual choice changes.
  function updateWork(item, topic, changes = {}) {
    const id = topic?.id || 'other';
    const previous = item.done;
    item.done = false;
    const { tasks } = work(item, topic);
    if (!tasks.length) {
      item.done = changes.all ?? previous;
      return;
    }
    const completed = tasks.filter(task => changes.all ?? (changes.key === task.key ? changes.checked :
      (changes.restore ? task.done : (previous || task.done)))).map(task => task.key);
    item.completed = { ...item.completed, [id]: completed };
    item.done = completed.length === tasks.length;
  }

  function taskHint(topic, task, stage, plan) {
    if (!topic || task.custom || stage === 16 || task.key.startsWith('extra-')) return { title: task.text };
    topic = checkTopic(topicFor(topic.id, plan?.program) || topic, task.key);
    if (plan?.alvSetup && (topic.id === 'screen-report' || topic.id === 'report-start')) {
      const info = window.CodeWikiReportAlv.steps.get(task.key);
      if (info && !(plan.ids?.has('screen-back') && ['backNormal', 'clear'].includes(task.key))) return info;
    }
    if (topic.source === 'wiki-search') return topic.hint;
    if (topic.hints?.[task.key]) return topic.hints[task.key];
    const workflows = window.CodeWikiExamWorkflows;
    const getHint = topic.source === 'wiki-auto' ? window.CodeWikiPlannerWikiSync.wikiHint
      : topic.id.startsWith('screen') ? workflows.screenHint : workflows.reportHint;
    const hint = getHint?.(topic, task, stage, plan) || {
      title: topic.displayLabel || topic.label,
      instruction: '요구사항에 맞는지 확인하세요.'
    };
    if (plan?.alvSetup && hint.where === 'REPORT 아래 · 첫 Event 앞') {
      return { ...hint, where: 'TOP Include · 선언부' };
    }
    return hint;
  }
  const isPlanner = (item, scope) => item.planner || window.CODEWIKI_PLANNER_STANDALONE ||
    window.CodeWikiPlanner?.isActive?.() || Object.hasOwn(programTopics, scope);

  function summary({ topic, item, scope }) {
    const { tasks, count } = work(item, topic);
    if (isPlanner(item, scope)) return tasks.length ? `세부 작업 ${count}/${tasks.length}` : '세부 작업 추가';
    const label = topic?.id === 'screen-radio' ? 'Radio Button · 화면 변경' :
      topic ? highlights[topic.id] || topic.keywords[0] : '직접 작성';
    return tasks.length ? `작업 ${count}/${tasks.length} · ${label}` : '세부 작업 추가';
  }

  function checklist(item, topic, compact = false, scope, alvSetup = false) {
    const { groups } = work(item, topic);
    const firstPending = groups.findIndex(g => g.tasks.some(t => !t.done));
    return groups.map(({title, tasks, doc, code}, i) => {
      const done = tasks.filter(t => t.done).length;
      const wiki = topic?.source === 'wiki-auto' && !tasks[0]?.custom;
      const hints = compact && !tasks[0]?.custom ? new Map(tasks.map(t => [t, taskHint(topic, t, undefined,
        { program: scope, defaultScreen: item.setup && topic?.id === 'screen-report', alvSetup })])) : null;
      const groupTitle = hints ? (hints.get(tasks[0])?.where || topic.displayLabel || topic.label) :
        wiki ? topic.displayLabel : title.replace(/^SE\d\d · /, '');
      const taskText = task => hints ? hints.get(task).title :
        wiki ? window.CodeWikiPlannerWikiSync.wikiStep(topic, task)?.title || task.text : task.text;
      const target = doc && topic.links.find(ref => ref.term === doc[2] && ref.docId === doc[0]);
      return `<details class="exam-step" ${i === firstPending || tasks[0]?.custom ? 'open' : ''}>
        <summary><span>${i + 1}. ${escape(groupTitle)}</span><small>${done}/${tasks.length}</small></summary>
        ${tasks.map(t => `<div class="exam-check"><label><input type="checkbox" data-task="${escape(t.key)}" ${t.done ? 'checked' : ''}><span>${escape(taskText(t))}</span></label>
          ${t.custom ? '<button type="button" data-remove-task="' + t.key + '" aria-label="세부 작업 삭제">×</button>' : ''}</div>`).join('')}
        ${!compact && code ? '<details><summary>이 단계 코드</summary><pre><code>' + escape(code) + '</code></pre></details>' : ''}
        ${target ? '<div class="exam-links">' + documentLink(target) + '</div>' : ''}
      </details>`;
    }).join('') + '<form class="exam-extra"><input type="text" placeholder="세부 작업 직접 추가" aria-label="세부 작업 직접 추가" required><button>추가</button></form>';
  }

  function hint({ item, topic, matches, scope, alvSetup }) {
    if (!topic && !matches.length) return checklist(item);
    const choices = [...new Set([...matches, ...topicsFor(scope)])];
    // Keep an explicitly selected guide available on lists saved before scopes.
    if (topic && !choices.some(choice => choice.id === topic.id)) choices.push(topic);
    const topicOptions = [['', item.direct ? '직접 입력' : '자동 · ' + (matches[0]?.displayLabel || matches[0]?.label || '직접 작성')],
      ...choices.map(t => [t.id, (matches.includes(t) ? '추천 · ' : '') + (t.displayLabel || t.label)])];
    const phaseName = phases.find(([id]) => id === topic?.phase)?.[1] || '직접 분류';
    const settings = `<div class="exam-settings">
      <label>풀이<select data-field="topic">${selectOptions(topicOptions, item.topic)}</select></label>
      <label>단계<select data-field="phase">${selectOptions([['', '자동 · ' + phaseName], ...phases], item.phase)}</select></label>
    </div>`;
    if (item.direct) return '<p>풀이를 선택하면 입력한 문구를 유지한 채 세부 단계가 연결돼요.</p>' + settings + checklist(item);
    const config = item.planner ? '' : `<details class="exam-config"><summary>풀이와 구현 단계 변경</summary>${settings}</details>`;
    if (isPlanner(item, scope)) return config + checklist(item, topic, true, scope, alvSetup);
    return `<strong>${escape(topic.displayLabel || topic.label)}</strong>
      <div class="exam-keywords">${topic.keywords.map(k => '<code>' + escape(k) + '</code>').join('')}</div>
      ${topic.id === 'screen-radio' ? '<p>' + escape(topic.note) + '</p>' : ''}
      ${config}
      ${checklist(item, topic)}
      ${topic.id === 'screen-radio' ? '' : `<details><summary>구문법 예시</summary>${topic.note ? '<p>' + escape(topic.note) + '</p>' : ''}<pre><code>${escape(topic.code)}</code></pre></details>
      <div class="exam-links">${topic.links.map(documentLink).join('')}</div>`}`;
  }

  window.CodeWikiExamGuidance = { phases, topics, topicsFor, topicFor, checkTopic, isSharedSetup, byId, wikiSync, resolve, matchAll, suggest, starterGoals, order, summary, hint, taskHint, work, updateWork, documentLink };
})();
