// Saved checklists refer to IDs. Keep the searchable label separate from the optional SAP checklist title.
window.CodeWikiPlannerActions = [
  // Report input and list formatting
  {
    id: 'checkbox', scope: 'report', stage: 2,
    terms: ['AS CHECKBOX', 'Checkbox', '체크박스', '체크 버튼', '선택 여부'],
    label: 'Selection Screen에 Checkbox 추가하기', where: 'Report 선언부 · 입력 조건을 표시할 위치',
    instruction: "PARAMETERS 뒤에 항목 이름과 AS CHECKBOX를 쓰세요. 체크하면 값이 'X'인지 확인하세요.",
    syntax: 'PARAMETERS … AS CHECKBOX.',
    docId: 'bc405-02', tab: 'l1', term: 'PARAMETERS 속성 · 입력 형식과 기본값'
  },
  {
    id: 'lower-case', scope: 'report', stage: 2, terms: ['LOWER CASE', '소문자', '대소문자 유지'],
    label: '입력한 소문자 유지하기', title: 'LOWER CASE로 입력한 소문자 유지하기',
    where: 'Report 선언부 · 해당 입력 필드 선언 끝',
    instruction: '마침표 앞에 LOWER CASE를 붙이고 소문자를 입력해 대문자로 바뀌지 않는지 확인하세요.',
    syntax: 'PARAMETERS … TYPE … LOWER CASE.',
    docId: 'bc405-02', tab: 'l1', term: 'PARAMETERS 속성 · 입력 형식과 기본값'
  },
  {
    id: 'value-check', scope: 'report', stage: 2, terms: ['VALUE CHECK', '허용값 확인', '허용값 검사'],
    label: '입력값을 Check Table과 대조하기', title: 'VALUE CHECK로 입력값 검사하기',
    where: 'Report 선언부 · PARAMETERS',
    instruction: '참조 필드를 더블클릭해 Check Table 연결을 확인하고 선언 끝에 VALUE CHECK를 붙이세요.',
    syntax: 'PARAMETERS … TYPE … VALUE CHECK.',
    docId: 'bc405-02', tab: 'l1', term: 'PARAMETERS 속성 · 입력 형식과 기본값'
  },
  {
    id: 'memory-id', scope: 'report', stage: 2, terms: ['MEMORY ID', 'Parameter ID', 'SAP Memory 기본값'],
    label: 'SAP Memory에서 입력 기본값 가져오기', title: 'MEMORY ID로 Default 값 가져오기',
    where: 'Report 선언부 · 입력 필드 선언 끝',
    instruction: '참조 필드의 Data Element에서 Parameter ID를 확인하고 MEMORY ID 뒤에 지정하세요.',
    syntax: 'PARAMETERS … TYPE … MEMORY ID ….',
    docId: 'bc405-02', tab: 'l1', term: 'PARAMETERS 속성 · 입력 형식과 기본값'
  },
  {
    id: 'listbox', scope: 'report', stage: 2, terms: ['AS LISTBOX', 'LISTBOX', 'VISIBLE LENGTH', '드롭다운', '목록에서 선택'],
    label: '입력값을 Listbox에서 선택하기', where: 'Report 선언부 · PARAMETERS',
    instruction: '선택 가능한 값이 있는 필드를 참조하고 VISIBLE LENGTH 뒤에 화면에 보일 너비를 쓰세요.',
    syntax: 'PARAMETERS … TYPE … AS LISTBOX VISIBLE LENGTH ….',
    docId: 'bc430-09', tab: 'l1', term: 'Search Help 연결 방법 — Table · Structure · Data Element · ABAP 코드'
  },
  {
    id: 'matchcode', scope: 'report', stage: 2, terms: ['MATCHCODE OBJECT', 'Search Help 지정', 'F4 연결'],
    label: '입력 필드에 Search Help 지정하기', where: 'Report 선언부 · PARAMETERS',
    instruction: 'MATCHCODE OBJECT 뒤에 지정된 Search Help 이름을 쓰고 입력칸에서 F4로 확인하세요.',
    syntax: 'PARAMETERS … TYPE … MATCHCODE OBJECT ….',
    docId: 'bc430-09', tab: 'l1', term: 'Search Help 연결 방법 — Table · Structure · Data Element · ABAP 코드'
  },
  {
    id: 'list-color', scope: 'report', stage: 8, terms: ['COLOR', 'COL_TOTAL', '색상', '색깔'],
    label: '목록에서 특정 값에 색상 넣기', title: 'WRITE에 COLOR로 색상 넣기',
    where: '결과 출력부 · WRITE',
    instruction: '색을 넣을 출력 항목 뒤에 COLOR와 과제에서 요구한 색상 상수를 쓰세요.',
    syntax: 'WRITE … COLOR ….',
    docId: 'bc405-01', tab: 'l2', term: 'WRITE 목록 서식 · COLOR COL_TOTAL · RIGHT-JUSTIFIED · USING EDIT MASK'
  },
  {
    id: 'edit-mask', scope: 'report', stage: 8, terms: ['USING EDIT MASK', 'EDIT MASK', '출력 형식', '표시 형식'],
    label: 'WRITE에 출력 형식 지정하기', title: 'EDIT MASK로 출력 형식 지정하기',
    where: '결과 출력부 · WRITE',
    instruction: 'USING EDIT MASK 뒤에 필요한 형식을 쓰세요. 값이 들어갈 자리는 밑줄로 표시하세요.',
    syntax: "WRITE … USING EDIT MASK '…'.",
    docId: 'bc405-01', tab: 'l2', term: 'WRITE 목록 서식 · COLOR COL_TOTAL · RIGHT-JUSTIFIED · USING EDIT MASK'
  },
  // Internal Table and Structure
  {
    id: 'sort', scope: 'both', stage: 7, terms: ['SORT', '정렬', '오름차순', '내림차순', 'ASCENDING', 'DESCENDING'],
    label: 'Internal Table 정렬하기', title: 'SORT로 Internal Table 정렬하기',
    where: 'Standard Table을 채운 직후',
    instruction: 'SORT의 BY 뒤에 정렬할 필드를 우선순위대로 쓰고 각 필드의 정렬 방향을 지정하세요.',
    syntax: 'SORT … BY … ASCENDING … DESCENDING.',
    docId: 'unit-05', tab: 'l2', term: 'Internal Table 정렬'
  },
  {
    id: 'binary-search', scope: 'both', stage: 7, terms: ['BINARY SEARCH', '이진 탐색', '이진 검색'],
    label: '정렬된 목록에서 BINARY SEARCH로 찾기', title: 'BINARY SEARCH로 행 찾기',
    where: 'READ TABLE · 검색 키 뒤',
    instruction: 'Standard Table을 검색 키 순서대로 오름차순 정렬한 뒤 BINARY SEARCH를 붙이세요.',
    syntax: 'READ TABLE … WITH KEY … BINARY SEARCH.',
    docId: 'abap-sql-guide', tab: 'advanced', mode: 'classic', term: 'ABAP SQL 성능 체크리스트 · Table Buffer · ST05'
  },
  {
    id: 'delete-adjacent', scope: 'both', stage: 7, terms: ['DELETE ADJACENT DUPLICATES', '중복 제거', '중복 행 삭제', 'COMPARING'],
    label: 'Internal Table에서 중복 행 지우기', title: 'DELETE ADJACENT DUPLICATES 적용하기',
    where: '비교할 필드로 SORT한 직후',
    instruction: 'FROM 뒤에 정렬한 목록을 쓰고 COMPARING 뒤에 중복을 판단할 필드를 적으세요.',
    syntax: 'DELETE ADJACENT DUPLICATES FROM …\n  COMPARING ….',
    docId: 'abap-sql-guide', tab: 'join', mode: 'classic', term: '서브쿼리(EXISTS · IN)와 FOR ALL ENTRIES 안전 패턴'
  },
  {
    id: 'append', scope: 'both', stage: 7, terms: ['APPEND', '맨 뒤에 추가', '마지막에 행 추가', '행 추가'],
    label: 'Standard Table 끝에 한 행 추가하기', title: 'APPEND로 마지막에 한 행 추가하기',
    where: 'Work Area에 한 행을 채운 직후',
    instruction: 'APPEND 뒤에 채운 Work Area를 쓰고 TO 뒤에 행을 받을 Standard Table을 쓰세요.',
    syntax: 'APPEND … TO ….',
    docId: 'unit-05', tab: 'l2', term: '행 추가·조회·수정·삭제'
  },
  {
    id: 'insert', scope: 'both', stage: 7, terms: ['INSERT', 'INSERT INTO TABLE', '행 삽입', '행 추가'],
    label: 'Internal Table에 행 삽입하기', title: 'INSERT로 Internal Table에 행 삽입하기',
    where: 'Work Area에 넣을 값을 채운 직후',
    instruction: '대상의 키 규칙을 확인하고 INSERT 뒤에 Work Area, INTO TABLE 뒤에 대상을 쓰세요.',
    syntax: 'INSERT … INTO TABLE ….',
    docId: 'unit-05', tab: 'l2', term: '행 추가·조회·수정·삭제'
  },
  {
    id: 'refresh', scope: 'both', stage: 7, terms: ['REFRESH', 'Internal Table 비우기', '본문 초기화', '모든 행 지우기'],
    label: 'Internal Table의 모든 행 비우기', title: 'REFRESH로 Internal Table 비우기',
    where: '같은 Internal Table을 다시 채우기 직전',
    instruction: '기존 행이 더 필요 없는지 확인하고 REFRESH 뒤에 비울 Internal Table을 쓰세요.',
    syntax: 'REFRESH ….',
    docId: 'unit-05', tab: 'l2', term: 'CLEAR·REFRESH·FREE'
  },
  {
    id: 'free', scope: 'both', stage: 7, terms: ['FREE', '메모리 해제', '메모리 반환'],
    label: 'Internal Table의 메모리 해제하기', title: 'FREE로 Internal Table 메모리 해제하기',
    where: '임시 목록을 마지막으로 사용한 직후',
    instruction: '목록을 더 읽지 않는지 확인하고 FREE 뒤에 메모리를 해제할 Internal Table을 쓰세요.',
    syntax: 'FREE ….',
    docId: 'unit-05', tab: 'l2', term: 'CLEAR·REFRESH·FREE'
  },
  {
    id: 'clear', scope: 'both', stage: 7, terms: ['CLEAR', 'Work Area 초기화', '변수 초기화', '이전 값 지우기'],
    label: 'Work Area의 이전 값 지우기', title: 'CLEAR로 Work Area 초기화하기',
    where: '다음 행의 값을 대입하기 직전',
    instruction: 'CLEAR 뒤에 초기화할 Work Area 전체 또는 지울 필드 하나를 지정하세요.',
    syntax: 'CLEAR ….',
    docId: 'unit-05', tab: 'l2', term: 'CLEAR·REFRESH·FREE'
  },
  {
    id: 'loop-at', scope: 'both', stage: 7, terms: ['LOOP AT', 'ENDLOOP', '행별 처리', '행 순회', '한 줄씩 읽기'],
    label: 'Internal Table을 한 행씩 처리하기', title: 'LOOP AT으로 한 행씩 처리하기',
    where: '목록을 채운 뒤 · LOOP AT과 ENDLOOP 사이',
    instruction: 'INTO 뒤에 한 행을 받을 Work Area를 쓰고 반복할 처리를 안에 넣으세요.',
    syntax: 'LOOP AT … INTO ….\n  …\nENDLOOP.',
    docId: 'unit-05', tab: 'l2', term: '행 추가·조회·수정·삭제'
  },
  {
    id: 'loop-where', scope: 'both', stage: 7, terms: ['LOOP AT WHERE', 'LOOP WHERE', '조건에 맞는 행만 반복', '일부 행만 순회'],
    label: '조건에 맞는 행만 반복하기', title: 'LOOP AT에 WHERE 조건 지정하기',
    where: 'LOOP AT · INTO 대상 뒤',
    instruction: 'WHERE 뒤에 행의 필드명과 조건을 적고 처리할 행만 남는지 확인하세요.',
    syntax: 'LOOP AT … INTO … WHERE ….\n  …\nENDLOOP.',
    docId: 'unit-05', tab: 'l2', term: '행 추가·조회·수정·삭제'
  },
  {
    id: 'modify-transporting', scope: 'both', stage: 7, terms: ['MODIFY', 'TRANSPORTING', '행 수정', '일부 필드만 수정'],
    label: '현재 행의 지정한 필드만 수정하기', title: 'TRANSPORTING으로 수정할 필드 지정하기',
    where: 'LOOP AT … INTO 안 · Work Area 수정 직후',
    instruction: 'MODIFY로 현재 행을 갱신하고 TRANSPORTING 뒤에 변경할 필드만 나열하세요.',
    syntax: 'MODIFY … FROM … TRANSPORTING ….',
    docId: 'unit-05', tab: 'l2', term: '행 추가·조회·수정·삭제'
  },
  {
    id: 'delete-where', scope: 'both', stage: 7, terms: ['DELETE WHERE', '조건 삭제', '행 삭제', '조건에 맞는 행 지우기'],
    label: 'Internal Table에서 조건에 맞는 행 지우기', title: 'DELETE로 조건에 맞는 행 지우기',
    where: '목록을 채운 뒤 · 남은 행을 처리하기 전',
    instruction: 'DELETE 뒤에 Internal Table을 쓰고 WHERE에는 지울 행의 조건을 적으세요.',
    syntax: 'DELETE … WHERE ….',
    docId: 'unit-05', tab: 'l2', term: '행 추가·조회·수정·삭제'
  },
  {
    id: 'describe-table', scope: 'both', stage: 7, terms: ['DESCRIBE TABLE', 'LINES', '행 수', '행 개수', '건수 확인'],
    label: 'Internal Table의 행 수 세기', title: 'DESCRIBE TABLE로 행 수 확인하기',
    where: '목록을 완성한 뒤 · 건수를 사용하기 전',
    instruction: 'DESCRIBE TABLE 뒤에 목록을 쓰고 LINES 뒤에 건수를 받을 정수형 변수를 쓰세요.',
    syntax: 'DESCRIBE TABLE … LINES ….',
    docId: 'unit-06', tab: 'l3', term: 'INTO TABLE과 APPENDING TABLE'
  },
  {
    id: 'move-corresponding', scope: 'both', stage: 7, terms: ['MOVE-CORRESPONDING', '같은 이름의 필드 복사', 'Structure 복사'],
    label: '두 Structure에서 이름이 같은 필드 복사하기', title: 'MOVE-CORRESPONDING으로 필드 복사하기',
    where: '원본 행을 읽은 뒤 · 대상 행을 추가하기 전',
    instruction: 'MOVE-CORRESPONDING 뒤에 원본을 쓰고 TO 뒤에 값을 받을 Structure를 쓰세요.',
    syntax: 'MOVE-CORRESPONDING … TO ….',
    docId: 'unit-05', tab: 'l1', term: 'Structure 간 MOVE-CORRESPONDING'
  },
  {
    id: 'field-symbols', scope: 'both', stage: 2, terms: ['FIELD-SYMBOLS', 'FIELD SYMBOL', 'Field Symbol 선언'],
    label: '행을 가리킬 Field Symbol 선언하기', where: '선언부 · 대상 Internal Table 선언 아래',
    instruction: 'FIELD-SYMBOLS 뒤에 꺾쇠로 감싼 이름을 쓰고 TYPE 뒤에 한 행의 타입을 쓰세요.',
    syntax: 'FIELD-SYMBOLS <…> TYPE ….',
    docId: 'abap-error-guide', tab: 'dump', term: 'GETWA_NOT_ASSIGNED · Field Symbol이 연결되지 않았어요'
  },
  {
    id: 'assigning', scope: 'both', stage: 7, terms: ['ASSIGNING', 'IS ASSIGNED', 'GETWA_NOT_ASSIGNED', 'Field Symbol 연결'],
    label: '찾은 행을 Field Symbol에 연결하기', title: 'ASSIGNING으로 Field Symbol 연결하기',
    where: 'READ TABLE · ASSIGNING 사용 직후',
    instruction: '조회가 성공하고 Field Symbol이 IS ASSIGNED인 경우에만 해당 행을 사용하세요.',
    syntax: 'READ TABLE … ASSIGNING <…> WITH KEY ….',
    docId: 'abap-error-guide', tab: 'dump', term: 'GETWA_NOT_ASSIGNED · Field Symbol이 연결되지 않았어요'
  },

  // Classic Open SQL
  {
    id: 'group-by', scope: 'both', stage: 6, terms: ['GROUP BY', '그룹별 집계', '그룹으로 묶기', '그룹화'],
    label: '기준 필드별로 조회 결과 묶기', title: 'GROUP BY로 조회 결과 묶기',
    where: 'SELECT · WHERE 뒤, HAVING과 ORDER BY 앞',
    instruction: 'SELECT에 쓴 필드 중 집계 함수에 넣지 않은 필드를 모두 GROUP BY 뒤에 나열하세요.',
    syntax: 'GROUP BY …',
    docId: 'unit-06', tab: 'l3', term: 'DISTINCT·집계·GROUP BY·HAVING'
  },
  {
    id: 'having', scope: 'both', stage: 6, terms: ['HAVING', '집계 후 조건', '합계 조건', '그룹 조건'],
    label: '집계 결과에 조건 걸기', title: 'HAVING으로 집계 결과에 조건 걸기',
    where: 'SELECT · GROUP BY 뒤, ORDER BY 앞',
    instruction: 'HAVING 뒤에 집계 함수와 비교 조건을 적어 조건을 만족하는 그룹만 남기세요.',
    syntax: 'HAVING …',
    docId: 'unit-06', tab: 'l3', term: 'DISTINCT·집계·GROUP BY·HAVING'
  },
  {
    id: 'distinct', scope: 'both', stage: 6, terms: ['DISTINCT', 'SELECT DISTINCT', '중복 제거', '중복 없이 조회'],
    label: '조회할 때 중복 행 제외하기', title: 'DISTINCT로 중복 행 제외하기',
    where: 'SELECT 바로 뒤 · 조회 필드 목록 앞',
    instruction: 'DISTINCT를 넣고 나열한 필드 조합 전체가 중복 판단 기준인지 확인하세요.',
    syntax: 'SELECT DISTINCT … FROM …',
    docId: 'unit-06', tab: 'l3', term: 'DISTINCT·집계·GROUP BY·HAVING'
  },
  {
    id: 'order-by', scope: 'both', stage: 6, terms: ['ORDER BY', '정렬 조회', 'DB 정렬', '조회 순서'],
    label: '정렬된 순서로 조회하기', title: 'ORDER BY로 조회 순서 지정하기',
    where: 'SELECT · 조회 조건 뒤, 마침표 앞',
    instruction: 'ORDER BY 뒤에 정렬할 필드를 나열하고 같은 값의 순서를 가를 필드도 지정하세요.',
    syntax: 'ORDER BY … ASCENDING … DESCENDING.',
    docId: 'unit-06', tab: 'l2', term: '한 행 조회와 정렬된 첫 행'
  },
  {
    id: 'up-to', scope: 'both', stage: 6, terms: ['UP TO', 'UP TO ROWS', '조회 건수 제한', '상위 몇 건', '첫 행 조회'],
    label: '조회할 최대 행 수 지정하기', title: 'UP TO … ROWS로 조회 건수 제한하기',
    where: 'SELECT · INTO TABLE 대상 뒤, WHERE 앞',
    instruction: 'UP TO와 ROWS 사이에 최대 건수를 쓰고 ORDER BY로 먼저 가져올 순서를 정하세요.',
    syntax: 'UP TO … ROWS',
    docId: 'unit-06', tab: 'l2', term: '한 행 조회와 정렬된 첫 행'
  },
  {
    id: 'select-single', scope: 'both', stage: 6, terms: ['SELECT SINGLE', '단건 조회', '한 행 조회', 'DB 한 건'],
    label: '키로 DB에서 한 행 조회하기', title: 'SELECT SINGLE로 한 행 조회하기',
    where: '조회할 위치 · SELECT 바로 뒤',
    instruction: 'SINGLE을 붙이고 INTO에 한 행을 받을 대상, WHERE에 모든 키 조건을 쓰세요.',
    syntax: 'SELECT SINGLE … FROM … INTO … WHERE ….',
    docId: 'unit-06', tab: 'l2', term: '한 행 조회와 정렬된 첫 행'
  },
  {
    id: 'corresponding-fields', scope: 'both', stage: 6, terms: ['INTO CORRESPONDING FIELDS OF TABLE', 'CORRESPONDING FIELDS', '필드명으로 받기'],
    label: '조회한 열을 이름이 같은 필드에 받기', title: 'CORRESPONDING FIELDS로 필드명 맞추기',
    where: 'SELECT · FROM 뒤의 INTO 절',
    instruction: '조회 열의 이름이나 AS 별칭을 대상 Internal Table의 필드명과 맞추세요.',
    syntax: 'INTO CORRESPONDING FIELDS OF TABLE …',
    docId: 'unit-06', tab: 'l3', term: 'Work Area·Internal Table·CORRESPONDING'
  },
  {
    id: 'appending-table', scope: 'both', stage: 6, terms: ['APPENDING TABLE', '조회 결과 합치기', '기존 행 유지', '추가 조회'],
    label: '기존 목록에 조회 결과 이어 붙이기', title: 'APPENDING TABLE로 조회 결과 이어 붙이기',
    where: '추가 SELECT · FROM 뒤, WHERE 앞',
    instruction: 'APPENDING TABLE 뒤에 이전 조회 결과를 담아 둔 Internal Table을 쓰세요.',
    syntax: 'APPENDING TABLE …',
    docId: 'unit-06', tab: 'l3', term: 'INTO TABLE과 APPENDING TABLE'
  },
  {
    id: 'left-outer-join', scope: 'both', stage: 6, terms: ['LEFT OUTER JOIN', 'LEFT JOIN', '왼쪽 행 유지', '연결되지 않은 행'],
    label: '짝이 없는 왼쪽 행도 조회하기', title: 'LEFT OUTER JOIN으로 왼쪽 행 유지하기',
    where: 'SELECT · FROM의 기준 Table 뒤',
    instruction: 'LEFT OUTER JOIN으로 연결하고 왼쪽 행을 유지하려면 오른쪽 필터를 ON에 넣으세요.',
    syntax: 'LEFT OUTER JOIN … ON …',
    docId: 'unit-06', tab: 'l4', term: 'JOIN과 ON·WHERE의 차이'
  },
  {
    id: 'for-all-entries', scope: 'both', stage: 6, terms: ['FOR ALL ENTRIES', 'FAE', '목록의 키로 조회', '반복 조회 줄이기'],
    label: '기준 목록의 키로 한 번에 조회하기', title: 'FOR ALL ENTRIES로 여러 키 조회하기',
    where: 'SELECT · INTO TABLE과 WHERE 사이',
    instruction: '기준 목록이 비어 있지 않을 때만 SELECT를 실행하고 WHERE에서 기준 행의 키와 비교하세요.',
    syntax: 'FOR ALL ENTRIES IN …\nWHERE … = …-…',
    docId: 'unit-06', tab: 'l4', term: '보완: 서브쿼리와 FOR ALL ENTRIES'
  },
  {
    id: 'exists', scope: 'both', stage: 6, terms: ['EXISTS', 'WHERE EXISTS', '서브쿼리', '존재 여부', '관련 행 확인'],
    label: '관련 행이 있는 경우만 조회하기', title: 'EXISTS로 관련 행이 있는 경우만 조회하기',
    where: '바깥 SELECT · WHERE 뒤',
    instruction: 'EXISTS 괄호 안에 하위 SELECT를 쓰고 두 Table의 키를 연결하는 조건을 넣으세요.',
    syntax: 'WHERE EXISTS ( SELECT * FROM … WHERE … )',
    docId: 'unit-06', tab: 'l4', term: '보완: 서브쿼리와 FOR ALL ENTRIES'
  },
  {
    id: 'between', scope: 'both', stage: 6, terms: ['BETWEEN', 'BETWEEN AND', '범위 조회', '양 끝 포함'],
    label: '시작값과 끝값을 포함해 조회하기', title: 'BETWEEN으로 양 끝값을 포함해 조회하기',
    where: 'SELECT · WHERE의 비교 필드 뒤',
    instruction: 'BETWEEN 뒤에 시작값을 쓰고 AND 뒤에 끝값을 쓰세요.',
    syntax: 'WHERE … BETWEEN … AND …',
    docId: 'unit-06', tab: 'l3', term: 'WHERE 조건과 NULL'
  },
  {
    id: 'is-null', scope: 'both', stage: 6, terms: ['IS NULL', 'IS NOT NULL', 'NULL 검사', 'NULL 값 조회'],
    label: 'DB에서 NULL 여부로 걸러내기', title: 'IS NULL로 NULL인 행 조회하기',
    where: 'SELECT · WHERE의 검사할 필드 뒤',
    instruction: 'NULL인 행만 남길 때는 IS NULL을, NULL인 행을 뺄 때는 IS NOT NULL을 쓰세요.',
    syntax: 'WHERE … IS NULL',
    docId: 'unit-06', tab: 'l3', term: 'WHERE 조건과 NULL'
  },

  // Control flow, text processing and Report output
  {
    id: 'continue', scope: 'both', stage: 7, terms: ['CONTINUE', '건너뛰기', '다음 행으로', '다음 반복'],
    label: '현재 반복만 건너뛰기', title: 'CONTINUE로 현재 반복만 건너뛰기',
    where: '반복문 안 · 건너뛸 조건의 IF 블록',
    instruction: 'CONTINUE를 넣고 이번 회차에서 생략할 처리는 ENDIF 뒤에 쓰세요.',
    syntax: 'IF ….\n  CONTINUE.\nENDIF.',
    docId: 'unit-03', tab: 'l2', term: 'CONTINUE와 EXIT'
  },
  {
    id: 'exit', scope: 'both', stage: 7, terms: ['EXIT', '반복 종료', '반복문 탈출', 'LOOP 중단'],
    label: '조건을 만족하면 반복 끝내기', title: 'EXIT로 반복 끝내기',
    where: '끝낼 반복문 안 · 종료 조건의 IF 블록',
    instruction: 'EXIT를 넣고 반복이 끝난 뒤 실행할 처리는 반복문 밖에 쓰세요.',
    syntax: 'IF ….\n  EXIT.\nENDIF.',
    docId: 'unit-03', tab: 'l2', term: 'CONTINUE와 EXIT'
  },
  {
    id: 'concatenate', scope: 'both', stage: 7, terms: ['CONCATENATE', 'SEPARATED BY', '문자열 연결', '문자열 합치기', '구분자'],
    label: '문자열을 순서대로 이어 붙이기', title: 'CONCATENATE로 문자열 이어 붙이기',
    where: '원본 값이 준비된 뒤 · 결과를 쓰기 전',
    instruction: '연결할 값을 순서대로 나열하고 INTO 뒤에 결과 변수, SEPARATED BY 뒤에 구분자를 쓰세요.',
    syntax: 'CONCATENATE … … INTO … SEPARATED BY ….',
    docId: 'abap-useful-syntax', term: '문자열 연결 · &&와 CONCATENATE'
  },
  {
    id: 'offset', scope: 'both', stage: 7, terms: ['OFFSET', 'OFFSET LENGTH', '일부 문자 추출', '문자열 자르기', '부분 문자열'],
    label: '문자열에서 필요한 부분만 꺼내기', title: 'Offset과 Length로 문자열 자르기',
    where: '대입문 오른쪽 · 원본 변수명 뒤',
    instruction: '원본 길이를 넘지 않도록 시작 위치와 꺼낼 문자 수를 확인한 뒤 +위치(길이)를 붙이세요.',
    syntax: '… = …+…(…).',
    docId: 'abap-useful-syntax', term: '일부 문자 추출 · offset(length)'
  },
  {
    id: 'perform', scope: 'report', stage: 7, terms: ['PERFORM', 'FORM', 'ENDFORM', 'Subroutine', 'USING', 'CHANGING'],
    label: 'Subroutine에 입력과 결과 전달하기', title: 'PERFORM으로 Subroutine에 값 전달하기',
    where: '호출할 위치의 PERFORM과 아래쪽 FORM 선언',
    instruction: 'PERFORM과 FORM에서 USING 뒤의 입력값과 CHANGING 뒤의 결과값 순서를 맞추세요.',
    syntax: 'PERFORM … USING … CHANGING ….',
    docId: 'unit-04', tab: 'l2', term: 'Subroutine 매개변수'
  },
  {
    id: 'write', scope: 'report', stage: 8, terms: ['WRITE', 'NEW-LINE', '줄바꿈', '리스트 출력', '한 줄 출력'],
    label: 'WRITE로 결과를 새 줄에 출력하기', where: 'START-OF-SELECTION · 출력할 값 계산 뒤',
    instruction: 'WRITE 뒤에 줄을 바꾸는 슬래시를 넣고 출력할 값이나 변수를 쓰세요.',
    syntax: 'WRITE / ….',
    docId: 'unit-03', tab: 'l2', term: '입력과 출력'
  },

  // Screen
  {
    id: 'set-cursor', scope: 'screen', stage: 13, terms: ['SET CURSOR FIELD', 'SET CURSOR', '커서 위치', '커서 이동', '입력칸 포커스'],
    label: 'Screen을 열 때 커서 위치 정하기', title: 'SET CURSOR FIELD로 커서 위치 지정하기',
    where: 'O01 Include · 대상 Screen의 PBO MODULE 안',
    instruction: 'Layout에서 확인한 입력 필드명을 SET CURSOR FIELD 뒤에 대문자 문자열로 쓰세요.',
    syntax: "SET CURSOR FIELD '…'.",
    docId: 'bc410-01', tab: 'l5', term: 'Screen Sequence (Static · Dynamic) · CALL SCREEN 복귀 · SET CURSOR FIELD'
  },
  {
    id: 'set-screen', scope: 'screen', stage: 14, terms: ['SET SCREEN', 'Next Screen', 'PAI 후 이동', '다음 화면 지정'],
    label: 'PAI가 끝난 뒤 이동할 Screen 정하기', title: 'SET SCREEN으로 다음 Screen 지정하기',
    where: 'I01 Include · Main Screen의 명령 처리 분기',
    instruction: '남은 PAI 처리를 마친 뒤 이동하려면 SET SCREEN 뒤에 대상 Screen 번호를 쓰세요.',
    syntax: 'SET SCREEN ….',
    docId: 'bc410-01', tab: 'l5', term: 'Screen Sequence · Next Screen · SET SCREEN vs LEAVE TO SCREEN'
  },
  {
    id: 'on-input', scope: 'screen', stage: 12, terms: ['ON INPUT', '초기값 제외', '값이 있을 때만 검사'],
    label: '필드에 값이 있을 때만 검사하기', title: 'ON INPUT으로 값이 있을 때만 검사하기',
    where: 'Flow Logic · PROCESS AFTER INPUT 아래',
    instruction: 'FIELD 뒤에 검사할 필드를 쓰고 MODULE 이름 뒤에 ON INPUT을 붙이세요.',
    syntax: 'FIELD … MODULE … ON INPUT.',
    docId: 'bc410-04', tab: 'l1', term: 'FIELD · CHAIN 입력 검증 · PAI 데이터 전달 시점 · ON 조건 4종'
  },
  {
    id: 'set-parameter-id', scope: 'screen', stage: 14, terms: ['SET PARAMETER ID', 'SAP Memory 저장', '입력값 기억'],
    label: '입력한 값을 SAP Memory에 저장하기', title: 'SET PARAMETER ID로 입력값 저장하기',
    where: 'I01 Include · 입력값을 확인한 직후',
    instruction: 'Data Element에서 Parameter ID를 확인하고 FIELD 뒤에 저장할 변수를 쓰세요.',
    syntax: "SET PARAMETER ID '…' FIELD ….",
    docId: 'bc410-04', tab: 'l2', term: 'Default Value (SAP Memory · Parameter ID) 설정'
  },
  {
    id: 'get-parameter-id', scope: 'screen', stage: 9, terms: ['GET PARAMETER ID', 'SAP Memory 읽기', '저장한 기본값 불러오기'],
    label: 'SAP Memory에서 기본값 읽기', title: 'GET PARAMETER ID로 Default 값 읽기',
    where: '첫 Screen을 표시하기 전 · LOAD-OF-PROGRAM',
    instruction: 'GET PARAMETER ID 뒤에 저장할 때 쓴 ID를 적고 FIELD 뒤에 값을 받을 변수를 쓰세요.',
    syntax: "GET PARAMETER ID '…' FIELD ….",
    docId: 'bc410-04', tab: 'l2', term: 'Default Value (SAP Memory · Parameter ID) 설정'
  }
];
