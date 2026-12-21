---
name: codewiki-daily-lesson
description: >-
  Integrates daily SAP/ABAP or UI5 class notes — either from attached .txt/.md
  files (such as "261123 월요일.md") or fetched directly read-only from the
  owner's private CodeWiki Study workspace (`public.cw_study_notes` /
  `public.cw_study_images` via `supabase_mcp`) — into CodeWiki's topic pages,
  curated daily lesson pages, education schedule summaries, code example guides,
  textbook mappings, and regression tests. Use this skill whenever the user
  provides a daily lesson note file or asks to pull/reflect today's or a
  specific date's learned class content onto the CodeWiki site.
---

# CodeWiki 일일 수업 필기 반영 절차

사용자가 전달한 `.txt`·`.md` 필기 파일 또는 `내 공부방`(`public.cw_study_notes`)에 저장된 본인 필기를 CodeWiki의 주제별 문서와 일자별 수업 페이지·교육 일정에 일관되게 반영하기 위한 절차다.

## 1. 원본 필기 확보 · 파싱 및 보완 기준

0. **파일 미첨부 시 `내 공부방` DB 직접 조회 (읽기 전용 · 본인 계정 한정)**:
   - 사용자가 필기 파일을 따로 첨부하지 않고 "오늘 필기 따와서 반영해 줘", "261208 필기 반영해 줘"처럼 요청하면 `supabase_mcp`(`execute_sql`, 프로젝트 `sqsvecjixslleecobunq`)로 `public.cw_study_notes`에서 **반드시 `js/foundation.js`의 `OWNER_ID` 본인 계정(`WHERE owner_id = '<OWNER_ID>'`)만** 읽기 전용으로 조회한다. 다른 학생의 노트·폴더·이미지는 절대 조회하지 않는다.
   - 요청한 날짜(`YYMMDD` / `YYYY-MM-DD`)나 제목으로 해당 노트를 찾고, 날짜가 생략된 경우 본인 노트의 최근 제목·`updated_at` 목록을 `js/lesson-days.js`의 이미 반영된 날짜와 대조해 오늘(KST) 또는 최신 미반영 수업 노트를 선택한다(후보가 여러 개로 모호하면 사용자에게 먼저 확인한다).
   - 노트의 `title`을 기준으로 원본 `source` 표기(예: `261208 화요일.md`)를 정한다.
   - 본문 `codewiki-rich-v1` 안에 `studyImage` 노드가 있고 화면 캡처를 위키 가이드 이미지로 함께 반영해야 하면, 동일하게 `WHERE owner_id = '<OWNER_ID>' AND id = ANY(...)` 조건으로 `public.cw_study_images`에서 해당 이미지 데이터만 읽어 `assets/guides/`에 안전하게 저장한 뒤 연동한다.
1. **날짜 · 원본 파일명 확인**: 파일명(예: `261123 월요일.md`, `261124TUE.txt`) 또는 공부방 노트 제목·본문에서 수업 날짜(`YYYY-MM-DD`)와 `source` 문자열을 확인한다. 날짜가 불명확하면 추측하지 말고 사용자에게 먼저 확인한다.
2. **`codewiki-rich-v1` · `codewiki-table-v1` 블록 복원 및 제거**:
   - CodeWiki `#study` 학습 노트 에디터에서 저장·내보낸 `.md` 본문에는 ```` ```codewiki-rich-v1 ... ``` ```` · ```` ```codewiki-table-v1 ... ``` ```` JSON 블록(`studyImage` 블록 포함)과 마크다운 이스케이프(`1\.`, `\-`, `\_`, `\~`)가 포함될 수 있다.
   - JSON 블록 내부의 문단·인용문·목록·복합 표 텍스트와 빈칸으로 남겨 둔 순서 번호(`orderedList`의 빈 `listItem` 등)를 빠짐없이 해석한다.
   - 최종 생성된 `window.WIKI_DOCS` 데이터에는 `codewiki-rich-v1`·`codewiki-table-v1`·`studyImage` 원문 JSON이나 불필요한 백슬래시 이스케이프가 절대 남지 않아야 한다.
3. **빈칸 · 약칭 보완**:
   - 수업 중 필기 속도로 인해 번호만 적혀 비어 있는 항목(예: `SE11`의 4가지 View 중 2·3번 누락)이나 명백한 철자 오타는 SAP 공식 문서 기준(실습 시스템 Standard ABAP `7.5` / `7.52`)으로 정확히 보완하고, 보완한 항목임을 본문에 짧게 밝힌다.

## 2. 핵심 대원칙 — 원서 표현 준수 · 유기적 문서 연동 · ABAP 예제 규칙 (`AGENTS.md` 준수)

- **원서(SAP/ABAP 원어) 표현 준수 · 임의 한국어 번역 금지**: 사용자가 필기에 적었거나 SAP/ABAP 원서·교재·GUI에서 사용하는 영문 전문 용어를 임의로 한국어로 해석·번역하지 않고 보이는 본문·제목·표·예제 안내·학습툴 전체에 원어 표기를 유지한다(`Change Request`, `Task`, `Package`, `Program`, `Report`, `Class`, `Local Class`, `Global Class`, `Static`, `Instance`, `Method`, `Message Class`, `Subroutine`, `Function Module`, `Function Group`, `Structure`, `Internal Table`, `Work Area`, `Selection Screen`, `ABAP Dictionary`, `Type Definitions`, `DB Objects`, `Services`, `Search Help`, `Domain`, `Data Element`, `Text Symbol`, `Text Element`, `Work Process`, `Table Buffer`, `Technical Attribute`, `Semantic Attribute`, `Field Label`, `SET/GET Parameters`, `Flat structure`, `Simple structure`, `Nested structure`, `Deep structure`, `.INCLUDE`, `Table Type`, `Line Type` 등). 한글 검색 편의를 위한 표현은 오직 `aliases` 배열에만 추가한다.
- **문서의 유기적 연동 (사이트 전역 점검)**: 새 내용을 추가할 때 단독 섹션으로 고립시키지 말고, 관련 Unit·가이드 문서(`Basic Session Review`, `ABAP 사고 흐름`, `ABAP SQL 가이드`, `자주 쓰는 T-Code 모음` 등)와의 양방향 `[[docId|라벨]]` · `관련 문서` · 충돌 없는 `aliases` · 백링크 연결을 함께 점검한다. 새 T-Code나 객체 생성 절차가 나오면 `js/data.js`(`sap-tcode-reference`)와 `practice` 단계별 생성 가이드도 함께 보강한다.
- **SAP 항공 실습 모델 사용**: 수업 중 이해를 돕기 위해 든 개념 비유(예: `사람-이름-성` 접근, 오븐·트레이 비유)는 설명 문단에 살리되, **ABAP `TYPES`·`DATA`·`SELECT` 코드 예제는 학생/더미 데이터 대신 반드시 SAP 항공 실습 모델(`SCARR`, `SPFLI`, `SFLIGHT`, `SBOOK`, `SCUSTOM`, `SAPLANE`, `S_CARR_ID`, `S_CONN_ID`, `BC400_*` 등)로 작성**한다.
- **Report 선언 규칙**: 실행 가능한 ABAP Report 전체 예제는 첫 줄을 `REPORT zabap_f##_##.`으로 작성한다.

## 3. 사이트 전역 빠짐없는 반영 체크리스트 (전 영역 전수 점검 필수)

일일 수업 필기를 반영할 때는 주제별 문서·일자별 페이지만 고치고 끝내지 말고, **아래 CodeWiki 사이트 전체 영역을 하나씩 빠짐없이 대조해 해당 내용이 있는 모든 곳에 함께 반영**한다. (관련 내용이 실제로 없는 영역만 명시적으로 건너뛴다.)

### A. 커리큘럼 · 문서 · 참고표 · 오류 가이드
1. **`js/class-notes.js` (교재 Unit별 커리큘럼 문서 — BC400 · BC430 · BC410 · 홈 요약 · 프로그램 정리표)**
   - 수업 내용의 교재 소속에 따라 **BC400 (`unit-01`~`unit-13`, `putUnit`)**, **BC430 ABAP Dictionary (`bc430-01`~`bc430-09`, `putBc430`)**, **BC410 Screen Programming (`bc410-01`~`bc410-09`, `putBc410`)**의 해당 Unit과 Lesson/Exercise 탭(`sectionTabs`, `tab` · `badge` · `page`)에 맞춰 배치한다. (11/23 이후 ABAP Dictionary 수업 내용은 BC430, 12/08 이후 Screen Programming 수업 내용은 BC410 단원에 분배한다.)
   - 하루치 필기에 여러 단원·주제가 섞여 있으면 각 Unit의 대응 Lesson 섹션으로 나누어 배치하고, `준비 중` 상태였던 Lesson/Exercise가 채워지면 `pending: true`와 안내 문구를 실제 본문으로 교체한다.
   - **기존 일자 페이지 호환성 유지**: 이미 `js/lesson-days.js`의 이전 날짜들이 `from(docId, sectionTitle)`로 참조하고 있는 섹션의 제목을 바꾸거나 삭제하지 않는다. 기존 문서에 새 날짜 내용을 더할 때는 새 `section(...)`을 추가하고 `source(...)`의 날짜 표기(예: `'11/18 · 11/20 · 11/23'`)를 갱신한다.
   - 파일 상단 날짜 주석과 `welcome-abap`(홈) 단계별 요약 표 상태를 최신 날짜에 맞게 갱신한다.
   - **별칭(`aliases`) 충돌 금지**: 비-UI5 문서 전체에서 `title`과 `aliases`는 대소문자 무시 기준으로 유일해야 한다(`tests/wiki-links.cjs` 검증).
   - 절차 설명에는 `practice` 블록, 대비 개념에는 `compare`·`table` 블록, 핵심 요약에는 `callout`(`style: 'point' | 'tip'`) 블록, 실행 예제에는 `code(label, code)` 블록을 적절히 활용한다.
   - **실습 Program 목록 (`programs` & `sap-gui-programs`)**: 별도 요청이 없는 한 외부 SAP/ABAP 사이트 링크는 넣지 않으며, `SE80` 실습 Program 목록이 있을 때 해당 Unit의 `programs` 인자와 `docs['sap-gui-programs']`(SAP GUI 프로그램 정리표)에 빠짐없이 반영한다. `Package`는 기존 BC400·BC430 실습은 `ZBC400_F##`, Screen Program(BC410 · Dynpro) 신규 실습은 `ZBC410_F##`(기본 Module Pool Program: `SAPMZSCREEN_F##`, Include: `MZSCREEN_F##TOP` · `O01` · `I01` · `F01`)으로 구분해 기록하며 개인 번호는 항상 `F##`으로 일반화한다.
2. **`js/data.js` (`자주 쓰는 T-Code 모음`, `단축키 모음`, `ABAP SQL 가이드`, 기본 문서)**
   - 새로운 T-Code(`SE09`, `SE11`, `SE14`, `SE24`, `SE37`, `SE38`, `SE80`, `SE91`, `SE93`, `SM30` 등), SAP GUI 단축키, `ABAP SQL` 문법·조인·성능 팁이 나오면 `sap-tcode-reference` · `sap-shortcuts` · `abap-sql-guide` 등 관련 참고 문서까지 모두 반영한다.
3. **`js/error-guide.js` (자주 발생하는 오류 & 디버깅 가이드)**
   - 수업 중 강조된 컴파일 오류, 런타임 Dump, 디버깅 포인트, 실수하기 쉬운 함정이 있으면 오류 가이드에 항목을 추가·보강하고 해당 Unit 문서와 양방향 링크(`[[...]]`)로 연결한다.

### B. 일자별 수업 · 교육 일정 · 교재 목차 · 실행 안내
4. **`js/lesson-days.js` · `js/schedule.js` · `js/schedule-data.js` · `js/schedule-courses.js` (일자별 수업 페이지 & 교육 일정)**
   - `js/lesson-days.js`의 `days` 배열 끝에 `{ date: 'YYYY-MM-DD', source: '<원본 파일명>', scheduleSummary: '<한 줄 핵심 요약>', sections: [...] }`를 추가한다.
   - `scheduleSummary`는 `교육 일정`(`js/schedule.js`)의 달력 셀·목록 보기·선택 날짜 상세 패널(`수업 내용 정리`)에 자동 반영되므로, **원서(SAP/ABAP 원어) 표기를 유지해 해당 날짜의 핵심 키워드·T-Code를 `·`로 간결하게 요약**한다(개인 번호는 `F##`으로 일반화).
   - 해당 날짜 필기에서 실제로 다룬 섹션만 필기 흐름 순서대로 `from(topicId, sectionTitle)` 또는 날짜 전용 요약 `section(topicId, title, ...blocks)`으로 연결한다.
   - 수업 일정·시험·과정 계획 변동이 필기에 언급됐으면 `js/schedule-data.js` · `js/schedule-courses.js`도 함께 동기화한다.
5. **`js/textbook.js` (교재 목차 — BC400 · BC430 · BC410)**
   - 새로 채운 Lesson/Exercise 항목의 상태를 `준비 중` → `완료` 또는 `실습 정리`로 갱신하고, `abap-textbook` 반영 범위와 보조 참고 문서(`abap-sql-guide`, `sap-tcode-reference` 등) 대상 문서 ID 배열을 빠짐없이 최신화한다.
6. **`js/example-notes.js` (코드 블록 실행 안내 — 필수)**
   - 새로 추가한 모든 ABAP `code(label, code)` 블록의 `label`을 키로 `{ input, expected, requirements }` 메타데이터를 추가한다. 하나라도 빠지면 `tests/learning-tools.cjs`가 실패한다.

### C. 사고 흐름 · 결정 트리 · 시각화 · 하이라이팅
7. **`js/report-map-data.js` · `js/knowledge-map.js` (ABAP 사고 흐름 & 흐름 지도)**
   - 새로운 ABAP Report 작성 단계·분기·키워드·관련 문서가 생기면 `ABAP 사고 흐름` 노드·검색 키워드·링크에 반영한다(`~해야 해요` 자연어 문체 유지). 새 커리큘럼 문서 ID를 신설한 경우에도 반드시 연결한다.
8. **`js/decision-tree-data.js` · `js/selection-tree-data.js` · `js/table-build-tree.js` · `js/visualizers.js` (인터랙티브 결정 트리 & 시각화)**
   - 변수/Structure/Internal Table 선언 분기(`decision-tree-data.js`), Selection Screen 구성(`selection-tree-data.js`), ABAP Dictionary Table 생성 절차(`table-build-tree.js`), 개념 시각화(`visualizers.js`)에 해당하는 새 옵션·규칙·예외가 나오면 빠짐없이 반영한다.
9. **`js/app.js` (코드 하이라이팅 · 전역 내비게이션)**
   - 예제 코드에 새로운 ABAP 핵심 키워드가 추가되어 코드 하이라이팅이 필요하면 `renderEditorCode`의 `keywords` 집합을 보강한다.

### D. 실습 · 복습 · 미니게임 · 스니펫 · 시험 리뷰
10. **`js/sql-practice-bank.js` (ABAP SQL 실습)**
    - 새로운 `SELECT` 절·`JOIN`·집계·서브쿼리·`FOR ALL ENTRIES` 등 SQL 실습 주제를 배웠다면 실습 문제·해설·관련 문서 링크를 보강한다.
11. **`js/object-game-bank.js` (데이터 객체 미니게임)**
    - 새로운 ABAP Dictionary 객체, Data Object, Type, Structure, Internal Table, Modularization 개념이 추가됐을 때 문항/오답/해설을 보강해 학습 게임이 최신 진도를 반영하도록 한다.
12. **`js/exam-reviews.js` · `js/program-review.js` · `js/foundation.js` · `코드플래너` 자동 연동 (`js/planner-wiki-sync.js`)**
    - 필기에 시험 풀이·과제 리뷰 프로그램이 포함돼 있으면 리뷰 문서에 반영하고, 반복 사용하는 핵심 ABAP 스니펫이 새로 등장하면 `js/foundation.js` 반영 여부도 함께 점검한다.
    - **`코드플래너` 자동 동기화**: `js/class-notes.js`에 추가한 `practice` 단계별 절차 블록(또는 신규 과정 `BC405` 등의 `flow` + 구문법 `code` 블록)은 `js/planner-wiki-sync.js`가 사이트 기동 시 자동으로 읽어 `코드플래너` 체크리스트·자연어 검색·작업 순서·Part 1 링크에 반영한다. 새 실습 절차를 정리할 때는 가능한 `practice(title, steps)` 블록과 구문법 `code` 예제를 함께 구조화해 두면 별도 플래너 수정 없이 즉시 연동된다.

### E. 전역 양방향 연결 · 검색 · 가이드 이미지 최종 대조
13. **양방향 링크(`[[docId|라벨]]`) · 백링크 · `aliases` · 가이드 이미지(`assets/guides/`)**
    - 새로 추가·수정한 모든 문서가 고립되지 않도록 관련 Unit·가이드·참고표 간 양방향 링크와 검색 별칭을 점검한다.
    - 공부방 노트에 포함된 화면 캡처(`cw_study_images`)가 본문 이해에 필요하면 `assets/guides/`로 저장해 해당 문서에 함께 연동한다.
    - 반영 완료 보고 시, **사이트 전 영역(문서 · 일자별 · 교육 일정 · 교재 목차 · T-Code/단축키/오류/SQL 가이드 · 사고 흐름/결정 트리 · 실습/미니게임/리뷰) 중 어디에 반영했고 어디는 해당 내용이 없어 유지했는지** 한눈에 확인할 수 있게 정리한다.

## 4. 회귀 테스트 갱신 및 검증

1. **`tests/lesson-navigation.cjs`**:
   - 날짜 목록(`day`), 총 날짜 링크 개수(`href=`), 주차 순서 단언을 새 날짜에 맞게 갱신한다.
   - 새 날짜가 새로운 주차(`2026-11-09` 월요일 1주차 기준)의 첫 수업일이면 `nav-week-divider` 개수도 함께 갱신한다.
2. **`tests/learning-tools.cjs`**:
   - `daily('<DD>')`의 `sourceFile`, `title`, 핵심 섹션 존재 여부, 각 주제 문서의 `lessonDates` 배열, 신규 키워드 검색 결과, `!JSON.stringify(daily('<DD>')).includes('codewiki-rich-v1')` 및 `!JSON.stringify(daily('<DD>')).includes('codewiki-table-v1')` 단언을 추가한다.
3. **`tests/schedule.cjs`**:
   - `js/lesson-days.js`에 추가한 새 날짜의 `scheduleSummary`와 주제 목록이 `교육 일정` 달력·목록·상세 패널(`수업 내용 정리`)에 자동 반영되는지 확인한다(월별 `WIKI_LESSON_DAYS` 전수 검증 포함).
4. **정적 에셋 동기화 및 통합 검사 실행**:
   - `node scripts/update-assets.cjs`
   - `node scripts/check.cjs`
   - `git diff --check`
5. **배포 주의**:
   - `AGENTS.md` 지침에 따라 사용자의 **명시적인 배포 요청**이 있을 때만 커밋·푸시·배포를 진행하며, 필기 반영만 요청받은 경우에는 로컬 반영과 위 검증 통과까지만 완료하고 결과를 보고한다.
