/* Compact Report Program map. Leaf choices link to existing teaching sections. */
(function () {
  const link = (tab, term, label) => ({docId: 'abap-thinking-flow', tab, term, label});

  window.CodeWikiReportMapData = {
    title: 'ABAP 사고 흐름',
    subtitle: '필요한 판단을 따라가고, 자세한 설명은 연결된 하위 탭에서 확인하세요.',
    stages: [
      {
        id: 'inputs', step: '01', title: '어떤 입력을 받나요?',
        link: link('selection-conditions', '검색조건 · Decision Tree', '검색조건'),
        branches: [
          {id: 'parameter', label: '값 하나 → PARAMETERS',
            link: link('selection-conditions', '입력 코드와 DB 코드 비교', 'PARAMETERS 검색조건')},
          {id: 'select-options', label: '범위·여러 조건 → SELECT-OPTIONS',
            link: link('selection-conditions', '입력한 조건 목록으로 DB 조회', 'SELECT-OPTIONS 검색조건')},
          {id: 'radio', label: '선택지 하나 → Radio Button',
            link: link('selection-conditions', 'Radio Button을 DB 코드 조건으로 변환', 'Radio Button 검색조건')}
        ]
      },
      {
        id: 'output', step: '02', title: '출력 한 줄에 무엇을 담나요?',
        link: link('data-calculation', '계산용 Internal Table의 칼럼 고르기', '출력과 계산 재료 설계'),
        branches: [
          {id: 'row', label: '고객 한 명? 예약 한 건?',
            link: link('data-calculation', '한 행의 의미에 따라 필요한 칼럼이 달라집니다', '출력 한 줄의 기준')},
          {id: 'source-or-result', label: 'DB 칼럼인가요? 계산할 값인가요?',
            link: link('decision-tree', '데이터 삽입 · Decision Tree', '값의 출처 판단')},
          {id: 'ingredients', label: '계산 재료 고르기 → GT_DATA',
            link: link('data-calculation', '계산용 Internal Table의 칼럼 고르기', '계산용 칼럼 고르기')}
        ]
      },
      {
        id: 'types', step: '03', title: '어떤 타입으로 담나요?',
        link: link('build-table', 'Internal Table 만들기', 'Internal Table 만들기'),
        branches: [
          {id: 'structure', label: 'Structure → 기존·Local·Global',
            link: link('build-table', 'Local Structure 또는 Global Structure 준비', 'Structure 선택')},
          {id: 'field-type', label: '필드 타입 → Data Element·Domain',
            link: link('overview', 'Internal Table 구조', '필드와 타입의 연결')},
          {id: 'declaration', label: 'Table 선언 → Work Area 선언',
            link: link('build-table', 'Internal Table과 Work Area 선언', 'Table과 Work Area 선언')}
        ]
      },
      {
        id: 'events', step: '04', title: '언제 실행할까요?',
        link: link('flow', 'Report 구조별 사고 프로세스', 'Report Program Event'),
        branches: [
          {id: 'defaults', label: '기본값 → INITIALIZATION',
            link: link('flow', 'Selection Screen 표시 전 초기값 세팅', '기본 입력값 준비')},
          {id: 'validation', label: '입력 검사 → AT SELECTION-SCREEN',
            link: link('flow', '입력값 검증 · 권한 체크', '입력값 검사')},
          {id: 'execution', label: '조회·계산 → START-OF-SELECTION',
            link: link('flow', '메인 처리 로직', '실행 시 조회와 계산')}
        ]
      },
      {
        id: 'select', step: '05', title: '어떤 DB 원본을 가져오나요?',
        link: link('decision-tree', '데이터 삽입 · Decision Tree', 'DB 원본 조회'),
        branches: [
          {id: 'one-table', label: '한 DB Table → SELECT',
            link: link('decision-tree', '한 DB Table에서 가져오기', '한 Table의 원본 조회')},
          {id: 'join', label: '여러 DB Table → JOIN',
            link: link('decision-tree', '여러 DB Table을 연결해 가져오기', 'Table 연결과 Key')},
          {id: 'where', label: '입력조건 적용 → WHERE',
            link: link('selection-conditions', '검색조건을 어디에서 적용할까?', 'WHERE 적용 위치')}
        ]
      },
      {
        id: 'calculate', step: '06', title: '어떻게 계산할까요?',
        link: link('data-calculation', '데이터 계산 · Decision Tree', '데이터 계산'),
        branches: [
          {id: 'aggregate', label: '여러 행 합계 → SQL 집계·COLLECT',
            link: link('data-calculation', '데이터 계산 방법 고르기 · 1순위부터 확인', '계산 방법 선택')},
          {id: 'row-calculation', label: '행마다 계산 → LOOP·MODIFY',
            link: link('data-calculation', '전체 좌석 중 예약된 좌석이 몇 %인지 계산해요.', '행별 계산과 Table 반영')},
          {id: 'function', label: '제공 기능 → Function Module',
            link: link('data-calculation', 'Function Module 계산 · 타입 확인과 변수 선언', 'Pattern·타입·호출 확인')}
        ]
      },
      {
        id: 'result', step: '07', title: '출력 결과가 완성됐나요?',
        link: link('data-calculation', 'GS_DATA 사용 방식 · 읽기와 수정 반영', '출력 결과 반영'),
        branches: [
          {id: 'persist', label: '새 행·수정·합산 → GT_OUTPUT',
            link: link('data-calculation', 'GS_OUTPUT에 대입', 'Work Area 결과 반영')},
          {id: 'final-grade', label: '합계 완성 → 등급 결정',
            link: link('data-calculation', 'gt_output 각 행의 BOOKCNT를 보고 같은 행의 GRADE에 P · G · S를 넣어요.', '합산 후 최종 등급')},
          {id: 'result-filter', label: '최종 합계·등급 조건으로 거르기',
            link: link('selection-conditions', '검색조건을 어디에서 적용할까?', '계산 결과 필터')}
        ]
      },
      {
        id: 'alv', step: '08', title: 'ALV로 보여 줄까요?',
        link: link('flow', '완성된 출력용 Internal Table', 'ALV 출력'),
        branches: [
          {id: 'display', label: 'GT_OUTPUT → FACTORY → DISPLAY',
            link: link('flow', '완성된 출력용 Internal Table', 'SALV로 결과 표시')},
          {id: 'whole-program', label: '전체 Report 코드로 연결해 보기',
            link: link('flow', '전체 코드 (SCUSTOM · SBOOK)', '전체 Report 코드')}
        ]
      }
    ]
  };
}());
