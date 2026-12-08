---
name: codewiki-mentoring-pdf
description: >-
  Generates submission-ready A4 Korean mentoring overview PDFs following the
  CL6-3_{주차}weeks_Overview.pdf naming convention from Discord-style mentoring
  session metadata ([CL6 이은호 멘토링 N회차], 일시, 참여 인원, 장소, 내용) and
  attached materials (.xlsx, .md, .txt, .abap, images). Use this skill whenever
  the user sends mentoring session metadata with an attachment or asks to create
  a mentoring submission PDF for CL6 3조.
---

# CodeWiki 멘토링 제출용 PDF 생성 절차

사용자가 디스코드 제출 형식의 멘토링 메타데이터와 첨부파일(`.xlsx`, `.md`, `.txt`, `.abap`, 이미지 등)을 함께 전달하면, 첨부파일 내용을 기준으로 제출 규격과 네이밍 룰을 준수한 A4 PDF 파일을 생성한다.

## 1. 입력 형식 · 네이밍 룰 · 멘토링 주차 기준

1. **사용자 입력 형식 (메타데이터 최우선 준수)**:
   ```text
   [CL6 이은호 멘토링 N회차]

   일시: M/D(요일) HH:MM ~ HH:MM
   참여 인원: N명 (이름1,이름2,...)
   장소: CL6 강의장

   내용:
   ...
   ```
   - 사용자가 입력한 `회차`, `일시`, `참여 인원`, `장소`, `내용`은 그대로 최우선 반영한다(기존 `js/mentoring-model.js` 기본값으로 임의 덮어쓰기 금지).
   - 참여 인원 괄호 안 이름은 PDF 표기 시 쉼표 뒤에 공백을 넣어 가독성 있게 정리한다(예: `3명 (이은호, 김성재, 김은철)`).
2. **PDF 파일명 네이밍 룰**:
   - **`CL6-3_{주차}weeks_Overview.pdf`**
   - 예: 4주차 → `CL6-3_4weeks_Overview.pdf`, 5주차 → `CL6-3_5weeks_Overview.pdf`, 6주차 → `CL6-3_6weeks_Overview.pdf`
   - 저장 위치: 워크스페이스 루트 (`./CL6-3_{주차}weeks_Overview.pdf`).
   - 사용자가 별도 요청하지 않는 한 생성된 PDF를 `git add`·커밋·푸시하지 않는다.
3. **멘토링 주차 계산 기준 (CODE 아카데미 전체 교육 주차와 별개)**:
   - **공식**: **`주차 = 회차 + 1`** (단, 사용자가 주차를 별도로 명시한 경우에는 사용자 입력 우선)
   - 예시: `3회차` → `4주차`(`CL6-3_4weeks_Overview.pdf`), `4회차` → `5주차`(`CL6-3_5weeks_Overview.pdf`), `5회차` → `6주차`(`CL6-3_6weeks_Overview.pdf`, 약 6주차 종료 예정)

## 2. 첨부파일 파싱 및 본문 구성 규칙

1. **첨부파일 전수 읽기**:
   - `.xlsx` 파일: Windows PowerShell `Expand-Archive`는 `.xlsx` 확장자를 거부하므로 `[System.IO.Compression.ZipFile]::ExtractToDirectory(...)`로 스크래치 폴더에 압축 해제한 뒤, Node 스크립트로 `xl/sharedStrings.xml`과 각 `xl/worksheets/sheet*.xml`을 파싱한다. XML 엔티티(`&apos;`, `&lt;`, `&gt;`, `&amp;`, `&quot;`)는 반드시 디코딩해 원문 그대로 복원한다.
   - `.md` / `.txt` / `.abap` / 이미지 파일: `read_file`로 전체 내용을 누락 없이 확인한다.
2. **원서(SAP/ABAP 원어) 표현 준수 (`AGENTS.md` 대원칙)**:
   - 첨부파일과 사용자 `내용:`에 등장하는 SAP/ABAP 영문 전문 용어(`Domain`, `Data Element`, `DB Table`, `Foreign Key`, `Fixed Values`, `Structure`, `Internal Table`, `Work Area`, `Selection Screen`, `SELECT-OPTIONS`, `PARAMETERS`, `RADIOBUTTON`, `RANGES`, `Open SQL`, `INNER JOIN`, `COLLECT`, `READ TABLE`, `MODIFY`, `DELETE`, `SALV`, `CL_SALV_TABLE`, `Function Module`, `Report Program`, `Screen Program`, `Module Pool`, `PBO`, `PAI`, `Text Symbol` 등)를 임의로 한국어로 번역하지 않는다.
3. **권장 A4 PDF 섹션 구성**:
   - **상단 헤더**: `SAP CODE 아카데미 2기 · 멘토링 활동 결과보고서` 아이브로우 + 우측 파일명 배지(`CL6-3_{주차}weeks_Overview.pdf`) + 제목(`[CL6 이은호 멘토링 N회차] {주차}주차 ... Overview`)
   - **메타데이터 바 (1줄 4열)**: `반 / 조 · 멘토`, `일시 (멘토링 N주차)`, `장소`, `참여 인원` — `white-space: nowrap`으로 1줄 정렬 유지
   - **1. 멘토링 진행 내용 요약**: 사용자가 `내용:`에 적은 모든 항목(실습 문제 풀이 + 보충설명 항목 포함)을 빠짐없이 반영하고, 핵심 흐름(예: 5단계 사고 흐름 카드)을 시각화한다.
   - **2. 첨부 자료 기반 핵심 명세 / 문제 / 실습 내용**: `SE11` 정의표, `Selection Screen` 시각 목업, 예상 `Output` 표, 요구사항 및 심화 과제, 실수 예방 점검표, 보충설명 요약 박스 등을 첨부파일 구조에 맞게 구성한다.
   - **3. 모범 답안 & 사고 흐름 체크포인트 (첨부파일에 코드/답안이 있는 경우)**: 단계별 카드(`break-inside: avoid`) + 구문 강조된 ABAP 코드 블록 + `사고 흐름 확인 포인트` 불릿으로 정리한다.

## 3. A4 PDF 렌더링 및 시각 품질 검증 (Windows)

1. **HTML/CSS 생성 규칙**:
   - 생성 스크립트와 중간 `.html` 파일은 `<Artifact Directory Path>/scratch/`에 저장한다(워크스페이스 오염 방지).
   - 페이지 설정: `@page { size: A4 portrait; margin: 11mm 12mm 13mm 12mm; }` 및 러닝 푸터 `@bottom-left` (`CL6-3_{주차}weeks_Overview · SAP CODE 아카데미 2기 6반 3조 멘토링`), `@bottom-right` (`counter(page) " / " counter(pages)`).
   - 타이포그래피: 오프라인 로컬 시스템 폰트(`"Pretendard", "Malgun Gothic", "Noto Sans KR", sans-serif` / 코드 `"D2Coding", "Consolas", monospace`), 본문 `word-break: keep-all; overflow-wrap: break-word;` 필수 적용(한국어 음절 단위 깨짐 방지).
   - 모든 표·카드·코드 블록에 `break-inside: avoid`를 적용하고, 페이지당 1블록만 남아 반쪽 여백이 생기지 않도록 간격과 줄 높이를 조정한다.
2. **Headless Edge PDF 변환 (필수 옵션)**:
   - Windows 샌드박스 내부에서는 Chromium 자식 프로세스가 멈추고, CLI `--print-to-pdf`에 한글 경로를 직접 넘기면 출력이 누락될 수 있다.
   - 따라서 반드시 **ASCII 전용 스크래치 경로**로 먼저 PDF를 출력하고, `Start-Process -Wait -PassThru` + `BypassSandbox: true`로 단일 Edge 명령만 실행한다:
     ```powershell
     Start-Process -FilePath 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' -ArgumentList '--headless=new','--disable-gpu','--no-pdf-header-footer','--user-data-dir=<SCRATCH>\edge-pdf-profile','--print-to-pdf=<SCRATCH>\CL6-3_<W>weeks_Overview.pdf','file:///<SCRATCH_FWD>/CL6-3_<W>weeks_Overview.html' -Wait -PassThru -RedirectStandardError '<SCRATCH>\edge-err.log'
     ```
3. **전 페이지 시각 검수 후 워크스페이스 복사 (필수)**:
   - 복사 전에 반드시 `read_file`로 `<SCRATCH>\CL6-3_<W>weeks_Overview.pdf`의 **모든 페이지**를 시각적으로 확인한다.
   - 체크 항목: (a) 메타데이터 바 1줄 정렬 여부, (b) 한국어 어색한 줄바꿈 없음, (c) `&apos;`/`&lt;` 등 미디코딩 엔티티 없음, (d) 반쪽 빈 페이지·잘린 표·잘린 코드 카드 없음, (e) 러닝 푸터 페이지 번호 정상.
   - 이상이 없으면 샌드박스 명령(`Copy-Item`)으로 워크스페이스 루트의 `CL6-3_{주차}weeks_Overview.pdf`에 복사하고 파일 크기를 확인한다.

## 4. 완료 보고 형식

- 워크스페이스에 저장된 `CL6-3_{주차}weeks_Overview.pdf` 클릭 가능한 `file:///` 링크와 페이지 수·파일 크기 제공
- 페이지별 구성 요약
- 바로 디스코드에 붙여넣어 첨부할 수 있는 제출 메시지 텍스트 제공 (`내용:`은 중첩 하위 불릿 없이 3~4개의 간결한 한 줄 `•` 불릿으로 핵심만 압축)
