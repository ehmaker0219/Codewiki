const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const ctx={window:{}};
for(const name of ['data','ui5-data','class-notes','exam-reviews', 'error-guide', 'lesson-days','textbook','example-notes','learning-tools']) vm.runInNewContext(fs.readFileSync(`js/${name}.js`,'utf8'),ctx);
const docs=ctx.window.WIKI_DOCS, tools=ctx.window.CodeWikiLearning;
const index=tools.indexDocuments(Object.values(docs));
const practiceIndex=tools.indexDocuments([{id:'practice-search',title:'실습',sections:[{title:'과제',blocks:[
  {type:'practice',planner:{phase:'declare',groupPrefix:'group-internal',keywords:['입력칸 켜기']}},
  {type:'text',phase:'학습 단계'}
]}]}]);
for(const term of ['declare','group-internal']){
  assert.equal(tools.search(practiceIndex,term).length,0,'planner metadata must not appear in search results');
  assert.equal(tools.resolveLinkTarget(practiceIndex,'practice-search',term),null);
}
assert.equal(tools.resolveLinkTarget(practiceIndex,'practice-search','입력칸 켜기').blockIndex,0,'planner keywords still locate the practice block');
assert.equal(tools.search(practiceIndex,'학습 단계').length,1,'fields outside practice.planner remain searchable');
const errorGuide=docs['abap-error-guide'];
assert.equal(errorGuide.studentOnly,true);
assert.deepEqual(Array.from(errorGuide.sectionTabs,t=>t.id),['editor','dump']);
assert.ok(errorGuide.sections.every(section=>errorGuide.sectionTabs.some(tab=>tab.id===section.tab)), 'all error guide content remains visible in a category');
for(const term of [
  'BCD_ZERODIVIDE','COMPUTE_FLOAT_ZERODIVIDE','COMPUTE_INT_ZERODIVIDE',
  'CONVT_NO_NUMBER','GETWA_NOT_ASSIGNED','OBJECTS_OBJREF_NOT_ASSIGNED',
  'CALL_FUNCTION_CONFLICT_TYPE','ITAB_DUPLICATE_KEY','DBSQL_DUPLICATE_KEY_ERROR','SAPSQL_ARRAY_INSERT_DUPREC',
  'DATA_LENGTH_0','GEN_INCLUDE_NOT_EXEC','DYNPRO_NOT_FOUND','DYNPRO_SYNTAX_ERROR',
  'LOAD_PROGRAM_NOT_FOUND','SYNTAX_ERROR','TYPELOAD_NEW_VERSION',
  'COLLECT_OVERFLOW','COLLECT_OVERFLOW_TYPE_P','CALL_METHOD_CONFLICT_TYPE',
  'COMPUTE_BCD_OVERFLOW','COMPUTE_INT_PLUS_OVERFLOW','TABLE_ILLEGAL_STATEMENT','SAPSQL_PARSE_ERROR'
]) {
  const hit=tools.search(index,term).find(result=>result.doc.id===errorGuide.id);
  assert.ok(hit,`${term}: error name is searchable`);
  assert.equal(hit.sectionTab,'dump');
  const diagnostic=errorGuide.sections[Number(hit.sectionId.slice(4))-1];
  assert.ok(diagnostic.title.split(' · ').includes(term) || diagnostic.aliases?.includes(term),`${term}: search opens its own diagnostic rather than a similar error name`);
}
for(const [oldTerm,screenMessage] of [
  ['Field is unknown','Field "GV_CARRID" is unknown.'],
  ['Type is unknown','Type "TS_FLIGHT" is unknown.'],
  ['Host Variable @ 오류','The variable "GT_DATA" must be escaped using "@".'],
  ['INTO 위치','The INTO/APPENDING clause must be at the end of the SELECT.']
]) {
  const oldHit=tools.search(index,oldTerm).find(result=>result.doc.id===errorGuide.id);
  const messageHit=tools.search(index,screenMessage).find(result=>result.doc.id===errorGuide.id);
  assert.ok(oldHit,`${oldTerm}: original wording remains searchable`);
  assert.ok(messageHit,`${screenMessage}: displayed error message is searchable`);
  assert.equal(oldHit.sectionId,messageHit.sectionId,`${oldTerm}: aliases locate the actual explanation`);
  assert.equal(oldHit.sectionTab,'editor');
  assert.equal(messageHit.sectionTab,'editor');
  assert.ok(oldHit.sectionTitle.startsWith(screenMessage),'search results retain the actual diagnostic heading rather than the alias');
}
for(const term of ['CHANGING','sy-subrc','lv_double','LZDEMOTOP']) assert.ok(tools.search(index,term).some(r=>r.snippet.toLowerCase().includes(term.toLowerCase())),term);
assert.equal(tools.search(index,'ABAP 기초')[0].doc.id,'unit-03');
assert.equal(tools.search(index,'zz-nonexistent-123').length,0);
assert.equal(tools.highlight('<img onerror="oops">','img'),'&lt;<mark>img</mark> onerror=&quot;oops&quot;&gt;');
assert.equal(tools.plain('< / LT · > / GT · <= / LE · >= / GE · <>'),'< / LT · > / GT · <= / LE · >= / GE · <>','ABAP comparison operators must survive plain()');
assert.equal(tools.plain('~~삭제~~와 {{빈칸}} 및 <strong>굵게</strong>'),'삭제와 빈칸 및 굵게');
assert.ok(tools.search(index,'< / LT').some(r=>r.doc.id==='unit-06'),'comparison operators remain searchable');
assert.equal(docs['abap-thinking-flow'].studentOnly,true);
assert.equal(docs['sap-gui-programs'].studentOnly,true);
assert.equal(docs['basic-session-review'].studentOnly,true);
const ranked=tools.relatedGroups(docs['unit-05'],[docs['welcome-abap'],docs['sap-gui-programs'],docs['unit-03']],Object.values(docs));
assert.equal(ranked.concepts[0].id,'unit-03','concept documents rank ahead of home/catalog pages');
for(const u of [1,2,3,4,5,6,7,13]){
  const id=`unit-${String(u).padStart(2,'0')}`;
  assert.ok(docs[id],`${id} must exist`);
  assert.equal(docs[id].unitMeta.course,'BC400');
  assert.equal(docs[id].unitMeta.number,u);
  assert.equal(docs[id].defaultTab,'all');
  assert.ok(docs[id].sectionTabs.length>=1);
  assert.ok(docs[id].sectionTabs.every(t=>!t.pending),`${id}: BC400 must not include pending tabs`);
  assert.ok(docs[id].sections.every(s=>!s.pendingNote),`${id}: BC400 must not include pending sections`);
  assert.ok(docs[id].sections.filter(s=>s.tab).every(s=>docs[id].sectionTabs.some(t=>t.id===s.tab)),`${id}: every tabbed section belongs to a declared tab`);
}
for(const removed of ['unit-08','unit-09','unit-10','unit-11','unit-12']){
  assert.equal(docs[removed],undefined,`${removed} must be removed from BC400`);
  assert.ok(docs[ctx.window.WIKI_DOC_REDIRECTS[removed]],`${removed} legacy redirect must point to an existing doc`);
}
assert.ok(!JSON.stringify(docs['abap-textbook'].sections.filter(s=>s.tab==='bc400')).includes('준비 중'),'BC400 textbook tab excludes pending items');
for(let u=1;u<=9;u++){
  const id=`bc430-${String(u).padStart(2,'0')}`;
  assert.ok(docs[id],`${id} must exist`);
  assert.equal(docs[id].unitMeta.course,'BC430');
  assert.equal(docs[id].unitMeta.number,u);
  assert.equal(docs[id].defaultTab,'all');
  assert.ok(docs[id].sectionTabs.length>=1);
  assert.ok(docs[id].sections.filter(s=>s.tab).every(s=>docs[id].sectionTabs.some(t=>t.id===s.tab)),`${id}: every tabbed section belongs to a declared tab`);
}
for(const [oldId,targetId] of Object.entries(ctx.window.WIKI_DOC_REDIRECTS)){
  assert.ok(docs[targetId],`redirect ${oldId} -> ${targetId} must point to an existing doc`);
}
const daily=n=>docs['lesson-2026-11-'+n];
assert.equal(daily('11').sourceFile,'261111WED.md');
assert.ok(!daily('11').sections.some(s=>/초기값|Transaction Code 생성/.test(s.title)));
assert.ok(daily('12').sections.some(s=>s.title==='Text Symbol과 번역'));
assert.ok(!daily('13').sections.some(s=>s.title==='예외와 반환 코드'));
assert.ok(daily('13').sections.some(s=>s.title==='직접 문구와 Message Class (SE91 · REPORT 선언)'));
assert.ok(daily('16').sections.some(s=>s.title==='Subroutine 매개변수'));
assert.ok(!daily('16').sections.some(s=>/Function Group|BAPI|클래스|Class/.test(s.title)));
assert.ok(daily('17').sections.some(s=>s.title==='Function Group과 Function Module'));
assert.ok(daily('17').sections.some(s=>s.title==='예외와 반환 코드'));
assert.deepEqual(Array.from(docs['unit-04'].lessonDates),['2026-11-16','2026-11-17','2026-11-18']);
assert.deepEqual(Array.from(docs['unit-05'].lessonDates),['2026-11-18','2026-12-29']);
assert.deepEqual(Array.from(docs['unit-07'].lessonDates),['2026-11-20','2026-11-23']);
assert.equal(daily('18').sourceFile,'261118 수요일 (2).md');
assert.equal(daily('18').sections.length,9);
assert.equal(daily('19').sourceFile,'261119 목요일.md');
assert.equal(daily('19').title,'2026-11-19 (목)');
assert.deepEqual(Array.from(docs['unit-06'].lessonDates),['2026-11-19','2026-11-20']);
assert.deepEqual(Array.from(docs['unit-02'].lessonDates),['2026-11-11','2026-11-12','2026-11-20']);
assert.deepEqual(Array.from(docs['bc430-01'].lessonDates),['2026-11-23']);
assert.deepEqual(Array.from(docs['bc430-02'].lessonDates),['2026-11-23']);
assert.deepEqual(Array.from(docs['bc430-03'].lessonDates),['2026-11-24']);
assert.deepEqual(Array.from(docs['bc430-04'].lessonDates),['2026-11-24']);
assert.deepEqual(Array.from(docs['bc430-05'].lessonDates),['2026-11-24','2026-11-25']);
assert.deepEqual(Array.from(docs['bc430-06'].lessonDates),['2026-11-25']);
assert.deepEqual(Array.from(docs['bc430-07'].lessonDates),['2026-11-25']);
assert.deepEqual(Array.from(docs['bc430-08'].lessonDates),['2026-11-25']);
assert.deepEqual(Array.from(docs['bc430-09'].lessonDates),['2026-11-26']);
assert.deepEqual(Array.from(docs['bc410-01'].lessonDates),['2026-12-08','2026-12-09']);
assert.deepEqual(Array.from(docs['bc410-02'].lessonDates),['2026-12-09']);
const dec08=docs['lesson-2026-12-08'];
assert.equal(dec08.sourceFile,'261208 화요일.md');
assert.equal(dec08.title,'2026-12-08 (화)');
assert.equal(dec08.week,5);
assert.ok(dec08.sections.some(s=>s.title==='User Dialog Programming Model · Program Types · Include · SE93'));
assert.ok(dec08.sections.some(s=>s.title==='Screen Programming 입문 · SE51 / SE41 · Screen Attributes'));
assert.ok(dec08.sections.some(s=>s.title==='Layout Editor(F6) · Identical Name · SAP Memory · Push Button · OK_CODE'));
assert.ok(dec08.sections.some(s=>s.title==='SCREEN System Table 동적 제어 · 3글자 Group · OK_CODE'));
assert.ok(dec08.sections.some(s=>s.title==='Screen Sequence · Next Screen · SET SCREEN vs LEAVE TO SCREEN'));
assert.ok(!JSON.stringify(dec08).includes('codewiki-rich-v1'));
assert.ok(!JSON.stringify(dec08).includes('codewiki-table-v1'));
assert.ok(!JSON.stringify(dec08).toLowerCase().includes('f22'));
const dec09=docs['lesson-2026-12-09'];
assert.equal(dec09.sourceFile,'261209 수요일.md');
assert.equal(dec09.title,'2026-12-09 (수)');
assert.equal(dec09.week,5);
assert.ok(dec09.sections.some(s=>s.title==='Screen Sequence (Static · Dynamic) · CALL SCREEN 복귀 · SET CURSOR FIELD'));
assert.ok(dec09.sections.some(s=>s.title==='Modal Dialog Box 동적 호출 · CALL SCREEN STARTING AT / ENDING AT'));
assert.ok(dec09.sections.some(s=>s.title==='GUI Title과 GUI Status — Program Interface 구성'));
assert.ok(dec09.sections.some(s=>s.title==='GUI Title (SET TITLEBAR) · GUI Status (SET PF-STATUS) 생성 절차와 체크리스트'));
assert.ok(!JSON.stringify(dec09).includes('codewiki-rich-v1'));
assert.ok(!JSON.stringify(dec09).includes('codewiki-table-v1'));
assert.ok(!JSON.stringify(dec09).includes('studyImage'));
assert.ok(!JSON.stringify(dec09).toLowerCase().includes('f22'));
assert.ok(JSON.stringify(docs['bc410-02']).includes('assets/guides/se41-standard-function-keys.webp'));
const taughtBc410 = Object.values(docs).filter(doc => doc.course === 'BC410');
assert.deepEqual(taughtBc410.map(doc => doc.unitNum), [1,2,3,4,5,6]);
assert.ok(taughtBc410.every(doc => doc.sectionTabs.every(tab => !tab.pending) && doc.sections.every(section => !section.pendingNote)));
assert.deepEqual(Array.from(docs['bc410-03'].sectionTabs, tab => tab.id), ['l1','l3','ex']);
assert.equal(docs['bc410-03'].unitMeta.lessonCount, 2);
assert.ok(tools.search(index,'Identical Name').some(r=>r.doc.id==='bc410-01'));
assert.ok(tools.search(index,'SAP Memory').some(r=>r.doc.id==='bc410-01'));
assert.ok(!JSON.stringify(docs['bc410-01']).includes('gv_gubun'));
assert.ok(!JSON.stringify(docs['screen-program-structure']).includes('gv_gubun'));
assert.ok(tools.search(index,'LEAVE TO SCREEN').some(r=>r.doc.id==='bc410-01'));
assert.ok(tools.search(index,'SET CURSOR FIELD').some(r=>r.doc.id==='bc410-01'));
assert.ok(tools.search(index,'STARTING AT').some(r=>r.doc.id==='bc410-01'));
assert.ok(tools.search(index,'SET TITLEBAR').some(r=>r.doc.id==='bc410-02'));
assert.ok(tools.search(index,'SET PF-STATUS').some(r=>r.doc.id==='bc410-02'));
assert.ok(tools.search(index,'Function Type').some(r=>r.doc.id==='bc410-02'));
assert.ok(tools.search(index,'Pushbuttons').some(r=>r.doc.id==='bc410-01'));
assert.ok(!tools.search(index,'Splitter Control').some(r=>r.doc.id.startsWith('bc410-')));
assert.ok(tools.search(index,'Dictionary/Program Fields').some(r=>r.doc.id==='sap-gui-shortcuts'));
assert.equal(daily('20').sourceFile,'261120 금요일 (1).md');
assert.equal(daily('20').title,'2026-11-20 (금)');
assert.ok(daily('20').sections.some(s=>s.title==='Classic ABAP Report와 Selection Screen'));
assert.ok(daily('20').sections.some(s=>s.title==='Report 처리 순서'));
assert.equal(daily('23').sourceFile,'261123 월요일.md');
assert.equal(daily('23').title,'2026-11-23 (월)');
assert.ok(daily('23').sections.some(s=>s.title==='리스트 아이콘과 컬럼 서식 참고'));
assert.ok(daily('23').sections.some(s=>s.title==='View 4가지'));
assert.ok(daily('23').sections.some(s=>s.title==='Structure — 종류(Flat · Deep)와 .INCLUDE'));
assert.ok(!JSON.stringify(daily('23')).includes('codewiki-rich-v1'));
assert.equal(daily('24').sourceFile,'261124 화요일.md');
assert.equal(daily('24').title,'2026-11-24 (화)');
assert.ok(daily('24').sections.some(s=>s.title==='Transparent Table 생성과 Technical Settings'));
assert.ok(daily('24').sections.some(s=>s.title==='Database Access Using Index — Primary · Secondary Index'));
assert.ok(daily('24').sections.some(s=>s.title==='Database Access Using the Buffer — Table Buffer와 동기화'));
assert.ok(daily('24').sections.some(s=>s.title==='Creating Fixed Values — Domain Value Range 입력 제한'));
assert.ok(daily('24').sections.some(s=>s.title==='Defining Foreign Keys — Check Table과 Cardinality'));
assert.ok(!JSON.stringify(daily('24')).includes('codewiki-rich-v1'));
assert.ok(!JSON.stringify(daily('24')).includes('codewiki-table-v1'));
assert.ok(!JSON.stringify(daily('24')).toLowerCase().includes('f22'));
assert.equal(daily('25').sourceFile,'261125 수요일.md');
assert.equal(daily('25').title,'2026-11-25 (수)');
assert.ok(daily('25').sections.some(s=>s.title==='Creating Text Tables — 언어전환용 테이블과 LANGU(SPRAS)'));
assert.ok(daily('25').sections.some(s=>s.title==='Where-Used List로 Dictionary 객체 종속성 확인'));
assert.ok(daily('25').sections.some(s=>s.title==='Table Changes — Table Conversion과 Database Utility(SE14)'));
assert.ok(daily('25').sections.some(s=>s.title==='Enhancement — Standard Table과 Append Structure'));
assert.ok(daily('25').sections.some(s=>s.title==='Creating Database Views — View 생성 · Join 규칙 · Dynamic Attachment'));
assert.ok(daily('25').sections.some(s=>s.title==='Creating Maintenance Views — SM30과 Table Maintenance Generator'));
assert.ok(!JSON.stringify(daily('25')).includes('codewiki-rich-v1'));
assert.ok(!JSON.stringify(daily('25')).includes('codewiki-table-v1'));
assert.equal(daily('26').sourceFile,'261126 목요일.md');
assert.equal(daily('26').title,'2026-11-26 (목)');
assert.ok(daily('26').sections.some(s=>s.title==='Search Help 생성 절차와 Dialog Behavior · Parameter(LPos · SPos)'));
assert.ok(daily('26').sections.some(s=>s.title==='Search Help 연결 방법 — Table · Structure · Data Element · ABAP 코드'));
assert.ok(daily('26').sections.some(s=>s.title==='SAP HANA Enhanced Options — Full-Text · Linguistic · Fuzzy Search'));
assert.ok(!JSON.stringify(daily('26')).includes('codewiki-rich-v1'));
assert.ok(!JSON.stringify(daily('26')).includes('codewiki-table-v1'));
assert.ok(tools.search(index,'Dialog Behavior').some(r=>r.doc.id==='bc430-09'));
assert.ok(tools.search(index,'Fuzzy Search').some(r=>r.doc.id==='bc430-09'));
assert.ok(tools.search(index,'MATCHCODE OBJECT').some(r=>r.doc.id==='bc430-09'));
assert.ok(tools.search(index,'AS LISTBOX').some(r=>r.doc.id==='bc430-09'));
assert.ok(tools.search(index,'Text Table').some(r=>r.doc.id==='bc430-05'));
assert.ok(tools.search(index,'Where-Used List').some(r=>r.doc.id==='bc430-06'));
assert.ok(tools.search(index,'Table Conversion').some(r=>r.doc.id==='bc430-07'));
assert.ok(tools.search(index,'Append Structure').some(r=>r.doc.id==='bc430-07'));
assert.ok(tools.search(index,'Table Maintenance Generator').some(r=>r.doc.id==='bc430-08'));
assert.ok(tools.search(index,'Dynamic Attachment').some(r=>r.doc.id==='bc430-08'));
assert.ok(tools.search(index,'Search Help').some(r=>r.doc.id==='bc430-09'));
assert.ok(tools.search(index,'SE14').some(r=>r.doc.id==='sap-tcode-reference'));
assert.ok(tools.search(index,'SM30').some(r=>r.doc.id==='sap-tcode-reference'));
assert.ok(tools.search(index,'Delivery Class').some(r=>r.doc.id==='bc430-03'));
assert.ok(tools.search(index,'Generic Buffering').some(r=>r.doc.id==='bc430-04'));
assert.ok(tools.search(index,'Synchronization Table').some(r=>r.doc.id==='bc430-04'));
assert.ok(tools.search(index,'Check Table').some(r=>r.doc.id==='bc430-05'));
assert.ok(tools.search(index,'Cardinality').some(r=>r.doc.id==='bc430-05'));
assert.ok(tools.search(index,'BC400_RPS_REP_A').some(r=>r.doc.id==='unit-07'));
assert.ok(tools.search(index,'Semantic Attribute').some(r=>r.doc.id==='bc430-02'));
assert.ok(tools.search(index,'Projection view').some(r=>r.doc.id==='lesson-2026-11-23'));
assert.ok(tools.search(index,'.INCLUDE').some(r=>r.doc.id==='bc430-02'));
assert.ok(tools.search(index,'SELECT-OPTIONS').some(r=>r.doc.id==='unit-07'));
assert.ok(tools.search(index,'cl_demo_output').some(r=>r.doc.id==='lesson-2026-11-20'));
assert.ok(tools.search(index,'Rebuild Object List').some(r=>r.doc.id==='unit-02'));
assert.ok(daily('19').sections.some(s=>s.title==='JOIN과 ON·WHERE의 차이'));
assert.ok(daily('19').sections.some(s=>s.title==='조회 결과가 없을 때와 시스템 필드'));
assert.ok(!daily('18').sections.some(s=>s.sourceDocId==='unit-06'));
assert.ok(tools.search(index,'Open SQL').some(r=>r.doc.id==='unit-06'));
assert.ok(tools.search(index,'FOR ALL ENTRIES').some(r=>r.doc.id==='lesson-2026-11-19'));
assert.ok(JSON.stringify(docs['welcome-abap']).includes('[[bc430-01|Unit 1]]'));
assert.ok(JSON.stringify(docs['welcome-abap']).includes('[[bc410-01|Unit 1]]'));
assert.ok(JSON.stringify(docs['welcome-abap']).includes('[[bc405-01|Unit 1]]'));
assert.ok(JSON.stringify(docs['abap-textbook']).includes('[[unit-13|'));
assert.ok(JSON.stringify(docs['abap-textbook']).includes('[[bc430-08|'));
const bc410Contents = docs['abap-textbook'].sections.filter(section => section.tab === 'bc410');
assert.equal(bc410Contents.length, 7);
assert.ok(JSON.stringify(bc410Contents).includes('[[bc410-06|'));
assert.doesNotMatch(JSON.stringify(bc410Contents), /준비 중|Creating Input\/Output Fields|Creating Pushbuttons/);
assert.doesNotMatch(JSON.stringify(docs), /bc410-0[789]|\[\[bc405-(?:06|09|10)[|\]]/);
const taughtBc405 = Object.values(docs).filter(doc => doc.course === 'BC405');
assert.deepEqual(taughtBc405.map(doc => doc.unitNum), [1,2,3,4,5,7,8]);
const bc405Contents = docs['abap-textbook'].sections.filter(s => s.tab === 'bc405');
assert.equal(bc405Contents.length, 1 + taughtBc405.length);
assert.doesNotMatch(JSON.stringify(bc405Contents), /준비 중|진행 중/);
for (const doc of taughtBc405) {
  assert.ok(doc.sectionTabs.every(tab => !tab.pending && doc.sections.some(s => s.tab === tab.id && s.blocks.length)), doc.id);
  assert.ok(doc.sections.every(s => !s.pendingNote), doc.id);
  assert.ok(JSON.stringify(bc405Contents).includes('[[' + doc.id + '|'), doc.id);
}
for (const removed of ['bc405-06','bc405-09','bc405-10']) {
  assert.equal(docs[removed], undefined);
  assert.equal(ctx.window.WIKI_DOC_REDIRECTS[removed], 'abap-textbook');
  assert.equal(ctx.window.WIKI_DOC_REDIRECT_TABS[removed], 'bc405');
}

// Keep the printed Unit, Lesson and Exercise pages distinct in BC414 Contents.
const bc414Pages = [
  [1, [2], [15,21]], [31, [32], [37]], [49, [50,61,68], [57,77]],
  [95, [97,103,127], [117]], [139, [141], []], [151, [152,175], [165]],
  [185, [186], [203]], [213, [215], []], [227, [229], []], [239, [241], []]
];
const bc414Contents = docs['abap-textbook'].sections.filter(s => s.tab === 'bc414');
assert.equal(bc414Contents.length, 1 + bc414Pages.length);
assert.match(docs['abap-textbook'].specs.BC414, /Course Overview p\. vii\b/);
assert.ok(JSON.stringify(docs['welcome-abap']).includes('[[bc414-01|'));
let exerciseNumber = 0;
for (const [i, [page, lessons, exercises]] of bc414Pages.entries()) {
  const id = 'bc414-' + String(i + 1).padStart(2, '0');
  const doc = docs[id];
  assert.equal(doc.categoryId, 'abap-bc414');
  assert.equal(doc.unitMeta.page, page, id);
  assert.equal(doc.unitMeta.lessonCount, lessons.length, id);
  assert.ok(JSON.stringify(bc414Contents[i + 1]).includes('[[' + id + '|'), id);
  const entries = doc.textbookParts.find(p => p.course === 'BC414' && p.unit === i + 1).entries;
  assert.deepEqual(Array.from(entries.filter(e => e.title.startsWith('Lesson:')), e => e.page), lessons, id);
  assert.deepEqual(Array.from(entries.filter(e => e.title.startsWith('Exercise ')), e => [e.page, e.title.split(':')[0]]),
    exercises.map(p => [p, 'Exercise ' + (++exerciseNumber)]), id);
}
for (const [term, id] of [['SAP Locking','bc414-03'], ['Cluster Tables','bc414-09'], ['Program-Controlled Program Calls','bc414-10']]) {
  assert.ok(tools.search(index, term).some(hit => hit.doc.id === id), term);
}
// Only the BC401 Lessons taught on 12/30 and 12/31 are open; everything else stays pending.
const bc401Taught = new Set([39, 60, 71, 83, 95, 118]);
const bc401Dates = { 'bc401-02': ['2026-12-30', '2026-12-31'], 'bc401-03': ['2026-12-31'] };
const bc401Pages = [
  [1, [3,15], [27]], [37, [39,60,71,83,95], [53,67,77,87,99]], [117, [118,137,146,157], [127,141,151,161]],
  [177, [178,193,204], [183,197,207]], [227, [228,250], [237,251]], [265, [266,287,303], [277,291]],
  [315, [316,339], [323,329]], [353, [354], [363,375]], [387, [389,395,417], [403,425]], [445, [446], [453]],
  [467, [469,479,492], [483,495]], [513, [514], [521]], [529, [531], []], [541, [542], [547,551]]
];
const bc401Contents = docs['abap-textbook'].sections.filter(s => s.tab === 'bc401');
assert.equal(bc401Contents.length, 1 + bc401Pages.length);
assert.match(docs['abap-textbook'].specs.BC401, /Course Overview p\. ix\b/);
let bc401Exercise = 0;
for (const [i, [page, lessons, exercises]] of bc401Pages.entries()) {
  const id = 'bc401-' + String(i + 1).padStart(2, '0');
  const doc = docs[id];
  assert.equal(doc.categoryId, 'abap-bc401');
  assert.equal(doc.unitMeta.page, page, id);
  assert.ok(doc.sectionTabs.every(tab => Boolean(tab.pending) !== bc401Taught.has(Number(tab.page.slice(3)))), id);
  assert.deepEqual(Array.from(doc.lessonDates), bc401Dates[id] || [], id);
  assert.ok(doc.unitMeta.contents.every(entry => (entry.status !== '준비 중') === bc401Taught.has(entry.page)), id);
  assert.ok(JSON.stringify(docs['welcome-abap']).includes('[[' + id + '|'), id);
  assert.ok(JSON.stringify(bc401Contents[i + 1]).includes('[[' + id + '|'), id);
  assert.deepEqual(Array.from(doc.unitMeta.contents.filter(e => e.label === 'Lesson'), e => e.page), lessons, id);
  assert.deepEqual(Array.from(doc.unitMeta.contents.filter(e => e.label !== 'Lesson'), e => [e.page, e.label]),
    exercises.map(p => [p, 'Exercise ' + (++bc401Exercise)]), id);
}
assert.equal(bc401Exercise, 29);
for (const [term, id] of [['Inheritance and Casting','bc401-03'], ['Singleton','bc401-11'], ['RTTI','bc401-12'], ['BAdI','bc401-07']]) {
  assert.ok(tools.search(index, term).some(hit => hit.doc.id === id), term);
}
for (const [term, id] of [['Local Class','unit-04'], ['Global Class','unit-04'], ['SET HANDLER','bc405-04']]) {
  assert.equal(tools.search(index, term)[0].doc.id, id, term + ' still opens the taught notes first');
}
assert.equal(ctx.window.WIKI_DOC_REDIRECTS['bc401-textbook'], 'abap-textbook');
assert.equal(ctx.window.WIKI_DOC_REDIRECT_TABS['bc401-textbook'], 'bc401');
assert.equal(docs['abap-textbook'].hideAllTab, true);
assert.equal(docs['abap-textbook'].defaultTab, 'bc400');
assert.equal(docs['abap-textbook'].filterTocByTab, true);
assert.equal(ctx.window.WIKI_DOC_REDIRECTS['bc430-textbook'], 'abap-textbook');
assert.equal(ctx.window.WIKI_DOC_REDIRECT_TABS['bc430-textbook'], 'bc430');
assert.equal(ctx.window.WIKI_DOC_REDIRECTS['bc410-textbook'], 'abap-textbook');
assert.equal(ctx.window.WIKI_DOC_REDIRECT_TABS['bc410-textbook'], 'bc410');
assert.equal(ctx.window.WIKI_DOC_REDIRECTS['bc405-textbook'], 'abap-textbook');
assert.equal(ctx.window.WIKI_DOC_REDIRECT_TABS['bc405-textbook'], 'bc405');
assert.equal(ctx.window.WIKI_DOC_REDIRECTS['bc414-textbook'], 'abap-textbook');
assert.equal(ctx.window.WIKI_DOC_REDIRECT_TABS['bc414-textbook'], 'bc414');
assert.deepEqual(Array.from(ctx.window.WIKI_CATEGORIES.filter(c=>c.track==='abap').slice(0,6),c=>c.id),['abap-bc401','abap-bc414','abap-bc405','abap-bc410','abap-bc430','abap-curriculum'],'sidebar textbook categories stack newest course on top');
assert.ok(!daily('17').sections.some(s=>s.title==='Local Class의 정의와 구현'));
assert.ok(!JSON.stringify(daily('18')).includes('codewiki-rich-v1'));
assert.ok(tools.search(index,'MOVE-CORRESPONDING').some(r=>r.doc.id==='unit-05'));
assert.ok(tools.search(index,'DYNP_TOO_MANY_RADIOBUTTONS_ON').some(r=>r.doc.id==='abap-error-guide'&&r.sectionTab==='dump'));
assert.ok(tools.search(index,'to many radio button').some(r=>r.doc.id==='abap-error-guide'));
assert.ok(tools.search(index,'OCCURS').some(r=>r.doc.id==='unit-05'));
assert.ok(tools.search(index,'Ctrl + Y').some(r=>r.doc.id==='sap-gui-shortcuts'));
assert.equal(docs['abap-thinking-flow'].categoryId,'학습 가이드');
assert.equal(docs['abap-thinking-flow'].title,'Report Program');
assert.equal(docs['abap-thinking-flow'].hideSectionNumbers,true);
assert.equal(docs['abap-thinking-flow'].hideToc,true);
assert.equal(Object.keys(docs['abap-thinking-flow'].specs).length,0);
assert.ok(tools.search(index,'트레이').some(r=>r.doc.id==='abap-thinking-flow'));
assert.ok(tools.search(index,'계산용 테이블').some(r=>r.doc.id==='abap-thinking-flow'));
assert.ok(tools.search(index,'ABAP 사고 흐름')[0].doc.id==='abap-thinking-flow');
assert.ok(tools.search(index,'Report Program')[0].doc.id==='abap-thinking-flow');
assert.equal(docs['abap-thinking-flow'].sectionTabs.find(t=>t.id==='flow').label,'사고 흐름');
const indexHtml=fs.readFileSync('index.html','utf8');
const mapAt=indexHtml.indexOf('id="openKnowledgeMapBtn"');
const flowAt=indexHtml.indexOf('id="sbThinkingFlowItem"');
const progAt=indexHtml.indexOf('id="sbProgramCatalogItem"');
const progZbc400At=indexHtml.indexOf('id="sbProgramZbc400Item"');
const progZbc410At=indexHtml.indexOf('id="sbProgramZbc410Item"');
const progZbc405At=indexHtml.indexOf('id="sbProgramZbc405Item"');
const progEndAt=indexHtml.indexOf('</details>',progAt);
const errorAt=indexHtml.indexOf('id="sbErrorGuideItem"');
const basicSessionAt=indexHtml.indexOf('id="sbProgramReviewGroup"');
const sqlAt=indexHtml.indexOf('id="sbSqlGuideItem"');
const sqlClassicAt=indexHtml.indexOf('id="sbSqlClassicItem"');
const sqlNewAt=indexHtml.indexOf('id="sbSqlNewItem"');
const sqlPracticeAt=indexHtml.indexOf('id="sbSqlPracticeItem"');
const sqlEndAt=indexHtml.indexOf('</details>',sqlAt);
const toolsAt=indexHtml.indexOf('id="learningToolsGroup"');
const textbookSiteAt=indexHtml.indexOf('id="openTextbookSiteLink"');
const toolsEndAt=indexHtml.indexOf('</details>',toolsAt);
assert.ok(flowAt!==-1&&flowAt<mapAt&&mapAt<sqlAt&&sqlAt<errorAt&&errorAt<progAt&&progAt<progZbc400At&&progZbc400At<progZbc410At&&progZbc410At<progZbc405At&&progZbc405At<progEndAt&&progEndAt<basicSessionAt&&basicSessionAt<toolsAt);
assert.ok(mapAt<indexHtml.indexOf('</summary>',flowAt),'the map link is the thinking-flow parent title');
assert.ok(indexHtml.indexOf('</details>',flowAt)<sqlAt,'ABAP SQL follows thinking flow at the same menu level');
assert.equal(docs['basic-session-review'].title,'11/26 Basic Session');
assert.equal(docs['basic-session-review'].sectionTabs.length,4);
assert.ok(docs['basic-session-review'].sections.filter(s=>s.tab).every(s=>docs['basic-session-review'].sectionTabs.some(t=>t.id===s.tab)),'every tabbed Basic Session Review section must belong to a declared tab');
assert.ok(!JSON.stringify(docs['basic-session-review']).toLowerCase().includes('f_22')&&!JSON.stringify(docs['basic-session-review']).toLowerCase().includes('f22'),'Basic Session Review must generalize student numbers');
assert.ok(tools.search(index,'Basic Session Review')[0].doc.id==='basic-session-review');
assert.ok(tools.search(index,'ZPROG_CL5_T14_005').some(r=>r.doc.id==='basic-session-review'));
assert.ok(tools.search(index,'so_fdt[]').some(r=>r.doc.id==='basic-session-review'));
assert.ok(tools.search(index,'ZBS_FLIGHT_F_##').some(r=>r.doc.id==='basic-session-review'));
assert.ok(tools.search(index,'MESSAGE-ID').some(r=>r.doc.id==='unit-03'));
assert.ok(tools.search(index,'SE91').some(r=>r.doc.id==='sap-tcode-reference'));
assert.ok(tools.search(index,'CTS').some(r=>r.doc.id==='unit-02'));
assert.ok(tools.search(index,'Selection Texts').some(r=>r.doc.id==='unit-03'));
assert.ok(tools.search(index,'Function Group').some(r=>r.doc.id==='unit-04'));
assert.ok(tools.search(index,'Work Area').some(r=>r.doc.id==='unit-05'));
assert.ok(tools.search(index,'Currency/quantity fields').some(r=>r.doc.id==='bc430-02'));
assert.ok(JSON.stringify(docs['unit-02']).includes('SE09에서 Change Request (CTS) 만드는 법'));
assert.ok(JSON.stringify(docs['unit-02']).includes('SE93에서 Report Transaction Code (T-Code) 만드는 법'));
assert.ok(JSON.stringify(docs['unit-03']).includes('REPORT zabap_f##_## MESSAGE-ID zcw.'));
assert.ok(JSON.stringify(docs['unit-04']).includes('SE37에서 Function Module 만드는 법'));
assert.ok(JSON.stringify(docs['unit-04']).includes('SE24에서 Global Class · Method 만드는 법'));
const msgHit=tools.search(index,'MESSAGE-ID').find(r=>r.doc.id==='unit-03');
assert.equal(msgHit.sectionTitle,'직접 문구와 Message Class (SE91 · REPORT 선언)');
assert.equal(msgHit.sectionTab,'l2');
assert.match(msgHit.sectionId,/^sec-\d+$/);
const tcodeHit=tools.search(index,'SE93').find(r=>r.doc.id==='unit-02');
assert.equal(tcodeHit.sectionTitle,'Transaction Code 생성');
assert.equal(tcodeHit.sectionTab,'l4');
const fmHit=tools.search(index,'SE37에서 Function Module').find(r=>r.doc.id==='unit-04');
assert.equal(fmHit.sectionTitle,'Function Group과 Function Module');
const classicSqlHit=tools.search(index,'DESCRIBE TABLE').find(r=>r.doc.id==='abap-sql-guide');
assert.equal(classicSqlHit.sectionMode,'classic');
assert.ok(classicSqlHit.sectionId);
const officialAnsHit=tools.search(index,'ZPROG_CL5_T14_005').find(r=>r.doc.id==='basic-session-review');
assert.equal(officialAnsHit.sectionTab,'solution');
assert.equal(officialAnsHit.sectionTitle,'사내 강사님 공식 답안 (ZPROG_CL5_T14_005)');
for(const doc of Object.values(docs).filter(d=>d.track==='abap')){
  const visible=JSON.stringify({title:doc.title,subtitle:doc.subtitle,summary:doc.summary,sectionTabs:doc.sectionTabs,sections:doc.sections});
  assert.ok(!/(클래스|함수 모듈|함수 그룹|서브루틴|내부 테이블|인터널 테이블|작업 영역|워크에어리어|구조체|선택 화면|텍스트 심볼|텍스트 요소|트랜잭션 코드|메서드)/.test(visible),`${doc.id}: translated SAP/ABAP term leaked into visible content`);
}
assert.ok(sqlClassicAt>sqlAt&&sqlNewAt>sqlClassicAt&&sqlPracticeAt>sqlNewAt&&sqlPracticeAt<sqlEndAt,'ABAP SQL sidebar group must contain classic, new, and practice sub-links');
assert.ok(textbookSiteAt>toolsAt&&textbookSiteAt<toolsEndAt,'external textbook site link must live inside learningToolsGroup');
assert.ok(indexHtml.includes('id="openTextbookSiteLink" href="https://abapsharebyreza.blogspot.com/" target="_blank" rel="noopener noreferrer"'),'external textbook site link must preserve exact URL and safe target attributes');
assert.ok(indexHtml.slice(textbookSiteAt,toolsEndAt).includes('id="openAlvTextbookSiteLink" href="https://engineering-student.tistory.com/131" target="_blank" rel="noopener noreferrer"'),'ALV textbook link must follow the original site in learningToolsGroup and open safely in a new tab');
assert.equal(docs['abap-sql-guide'].studentOnly,true);
assert.equal(docs['abap-sql-guide'].sectionTabs.length,5);
assert.deepEqual(Array.from(docs['abap-sql-guide'].syntaxModes,m=>m.id),['classic','new','practice']);
assert.equal(docs['abap-sql-guide'].syntaxModes[2].widgetId,'abap-sql-practice');
assert.equal(docs['abap-sql-guide'].defaultSyntaxMode,'classic');
assert.ok(docs['abap-sql-guide'].sections.every(s=>docs['abap-sql-guide'].sectionTabs.some(t=>t.id===s.tab)),'every SQL guide section must belong to a declared tab');
assert.ok(docs['abap-sql-guide'].sections.every(s=>['classic','new','both'].includes(s.mode)),'every SQL guide section must declare a valid syntax mode');
for(const tab of docs['abap-sql-guide'].sectionTabs){
  assert.ok(docs['abap-sql-guide'].sections.some(s=>s.tab===tab.id&&s.mode==='classic'),`${tab.id}: missing classic syntax section`);
  assert.ok(docs['abap-sql-guide'].sections.some(s=>s.tab===tab.id&&s.mode==='new'),`${tab.id}: missing new syntax section`);
}
const classicSqlCodes=docs['abap-sql-guide'].sections.filter(s=>s.mode==='classic').flatMap(s=>s.blocks).filter(b=>b.type==='code');
const newSqlCodes=docs['abap-sql-guide'].sections.filter(s=>s.mode==='new').flatMap(s=>s.blocks).filter(b=>b.type==='code');
assert.equal(classicSqlCodes.length,7);
assert.equal(newSqlCodes.length,7);
assert.ok(classicSqlCodes.every(b=>!b.code.includes('@')&&!/\bDATA\(/.test(b.code)),'classic SQL examples must not mix Strict Mode @ or inline DATA()');
assert.ok(newSqlCodes.every(b=>b.code.includes('@DATA(')),'new SQL examples use Strict Mode inline declarations');
for(const doc of Object.values(docs).filter(d=>d.track==='abap'&&d.id!=='abap-sql-guide'&&d.id!=='basic-session-review')){
  for(const sec of doc.sections||[]){
    for(const b of sec.blocks||[]){
      if(b.type==='code'){
        assert.ok(!/@[a-zA-Z_]/.test(b.code)&&!/\bDATA\s*\(/.test(b.code)&&!/WITH EMPTY KEY/i.test(b.code)&&!/\blines\s*\(/i.test(b.code),`${doc.id}/${b.label}: main body code must use Classic ABAP syntax`);
      }
    }
  }
}
assert.ok(tools.search(index,'FOR ALL ENTRIES').some(r=>r.doc.id==='abap-sql-guide'));
assert.ok(tools.search(index,'COALESCE').some(r=>r.doc.id==='abap-sql-guide'));
assert.ok(tools.search(index,'DESCRIBE TABLE').some(r=>r.doc.id==='abap-sql-guide'));
const elements=docs['screen-elements'];
assert.ok(elements.studentOnly && elements.hideAllTab);
assert.equal(elements.defaultTab,'pushbutton');
assert.match(indexHtml,/id="sbScreenElementsItem" data-doc="screen-elements" hidden/);
const requiredElements=['input','range','pushbutton','checkbox','radio','listbox','layout','attributes','help','validation','subscreen','tabstrip','toolbar','control'];
assert.deepEqual(Array.from(elements.sectionTabs,t=>t.id),requiredElements);
assert.deepEqual(Array.from(elements.sections,s=>s.tab),requiredElements);
for(const id of requiredElements){
  const tab=elements.sectionTabs.find(t=>t.id===id);
  const section=elements.sections.find(s=>s.tab===id);
  assert.ok(tab && section,id);
  assert.equal(tools.resolveLinkTarget(index,elements.id,tab.label)?.tabId,id);
  const grid=section.blocks[0];
  assert.deepEqual(Array.from(grid.headers),['단계','Report · Selection Screen','Dynpro · Screen Painter']);
  assert.ok(grid.rowHeaders && grid.rows.length>=3 && grid.rows.every(row=>row.length===3 && row.every(Boolean)));
}
const buttonRows=elements.sections.find(s=>s.tab==='pushbutton').blocks[0].rows;
assert.match(buttonRows.map(row=>row[1]).join(' '),/SELECTION-SCREEN PUSHBUTTON.*USER-COMMAND hid.*AT SELECTION-SCREEN.*sscrfields-ucomm/);
assert.match(buttonRows.map(row=>row[2]).join(' '),/OK_CODE.*Layout.*Function Code.*PAI.*user_command_0100.*CASE ok_code/);
assert.ok(tools.search(index,'버튼 비교').some(r=>r.doc.id===elements.id && r.sectionTab==='pushbutton'));
const folderIcons=[...indexHtml.matchAll(/id="sbProgramZbc\d+Item"[^>]*>(<svg.*?<\/svg>)/g)].map(m=>m[1]);
assert.equal(folderIcons.length,3);
assert.equal(new Set(folderIcons).size,1);
assert.equal(docs['sap-gui-programs'].title,'SAP GUI 프로그램 정리표');
assert.equal(docs['sap-gui-programs'].sidebarTabs,true,'program catalog sub-tabs live in the left sidebar');
assert.deepEqual(Array.from(docs['sap-gui-programs'].sectionTabs,t=>t.id),['zbc400','zbc410','zbc405']);
assert.equal(docs['sap-gui-programs'].defaultTab,'zbc400');
assert.ok(docs['sap-gui-programs'].sections.every(s=>['zbc400','zbc410','zbc405'].includes(s.tab)),'every program catalog section belongs to a Package tab');
assert.ok(tools.search(index,'ZABAP_F##_19').some(r=>r.doc.id==='sap-gui-programs'));
assert.ok(tools.search(index,'ZBC410_F##').some(r=>r.doc.id==='sap-gui-programs'));
const bc405Programs=docs['sap-gui-programs'].sections.filter(s=>s.tab==='zbc405');
const catalogRows=bc405Programs[0].blocks.find(b=>b.type==='table').rows;
const programNames=['ZALV_F##','ZBC405_ABAP_F##_01','ZBC405_F##_ALV','ZBC405_F##_COPY','ZBC405_F##_SOL','ZBC405_PROCESS','ZQUIZ_F##_11',
  'ZBC405_SUBMIT_F##','ZBC405_AMEM1_F##','ZBC405_BDC_F##'];
assert.deepEqual(Array.from(catalogRows,row=>tools.plain(row[0])),programNames);
assert.equal(catalogRows[3][1],'Program ZBC405_F##_SOL');
assert.equal(catalogRows[4][1],'Include ZBC405_F##_SOL');
for (const [i,name] of programNames.entries()) {
  const target=tools.resolveLinkTarget(index,'sap-gui-programs',name);
  assert.equal(target?.tabId,'zbc405',name);
  assert.equal(target.rowIndex,i,name);
  assert.ok(tools.search(index,name).some(r=>r.doc.id==='sap-gui-programs' && r.sectionTab==='zbc405'),name);
}
const compare=bc405Programs[1].blocks.find(b=>b.type==='table');
assert.match(compare.headers[1],/SOL/);
assert.match(compare.headers[2],/COPY/);
const [sol,copy]=[1,2].map(i=>compare.rows.map(row=>row[i]).join(' '));
assert.match(sol,/1100.*1200.*1300.*HID.*PERFORM write_display USING gs_flight/);
assert.match(copy,/INTO TABLE gt_flights.*LOOP AT.*USING EDIT MASK/);
for(const [tab,mode] of [['TAB1','Local'],['TAB2','PAI']]){
  const program='SAPMZSCREEN_'+tab+'_F##';
  const target=tools.resolveLinkTarget(index,'sap-gui-programs',program);
  assert.equal(target?.tabId,'zbc410');
  const rows=docs['sap-gui-programs'].sections.filter(s=>s.tab==='zbc410')
    .flatMap(s=>s.blocks.flatMap(b=>b.rows||[])).filter(row=>row[0].includes(program));
  assert.equal(rows.length,1);
  assert.ok(rows[0][1].includes(mode+' Scrolling'));
  const label=mode+' Tabstrip 만드는 방법';
  assert.ok(rows[0][2].includes('[[bc410-06|'+label+']]'));
  assert.equal(tools.resolveLinkTarget(index,'bc410-06',label)?.tabId,'l2');
  assert.ok(tools.search(index,program).some(r=>r.doc.id==='bc410-06'));
}
for(const prog of ['SAPMZSCREEN_F##','SAPMZBC410_SOLUTION_F##','SAPMZNAVI_SCREEN_F##','SAPMZQUIZM1_F##','SAPMZQUIZM3_F##']){
  const hits=tools.search(index,prog).map(r=>r.doc.id);
  assert.ok(hits.includes('sap-gui-programs'),`${prog} must appear in sap-gui-programs`);
  assert.ok(hits.includes('bc410-01'),`${prog} must link back to bc410-01`);
}
const quizm3 = 'SAPMZQUIZM3_F##';
const quizm3Row = tools.resolveLinkTarget(index,'sap-gui-programs',quizm3);
assert.equal(quizm3Row.tabId,'zbc410');
const quizm3List = docs['sap-gui-programs'].sections[Number(quizm3Row.sectionId.slice(4))-1];
assert.equal(tools.plain(quizm3List.blocks[quizm3Row.blockIndex].rows[quizm3Row.rowIndex][0]),quizm3);
for (const name of [quizm3, 'Z_GET_EARLY_BOOKING_F##', 'YBOOKCUST_F##', 'ZTTBOOK_F##',
  ...['TOP','O01','I01','F01'].map(suffix => quizm3 + '_' + suffix)]) {
  const hit = tools.search(index,name)[0];
  assert.equal(hit.doc.id,'sap-gui-programs',name);
  assert.equal(hit.sectionTab,'zbc410',name);
  const fromSap = tools.search(index,name.replace('##','07').toLowerCase())[0];
  assert.equal(fromSap.sectionId,hit.sectionId,name);
  assert.deepEqual(fromSap.location,hit.location,name);
}
const quizm3Details = docs['sap-gui-programs'].sections.find(s=>s.tab==='zbc410' && s.title.startsWith('QUIZM3'));
const quizm3Text = tools.plain(JSON.stringify(quizm3Details.blocks));
assert.match(quizm3Text,/pa_all → A.*pa_val → V.*pa_can → C.*ok_code = 'SCH'/);
assert.match(quizm3Text,/100 초과 → 3.*50 이상 100 이하 → 2.*50 미만 → 1/);
assert.match(quizm3Text,/CANCELLED = 'X'.*C610.*DAYS >= 150.*COL_NEGATIVE.*ITAB_COL/);
assert.match(quizm3Text,/SET_SORT.*IT_SORT.*주석/);
for (const unit of ['bc410-01','bc410-03','bc405-03','bc405-04']) {
  assert.ok(JSON.stringify(docs[unit]).includes('[[sap-gui-programs|'+quizm3+']]'),unit);
}
for(const [prog, unitId] of [['ZABAP_F##_20','bc430-03'],['ZABAP_F##_21','unit-05'],['ZABAP_F##_22','bc430-09'],['ZABAP_F##_23','abap-thinking-flow']]){
  const hits=tools.search(index,prog).map(r=>r.doc.id);
  assert.ok(hits.includes('sap-gui-programs'),`${prog} must appear in sap-gui-programs`);
  assert.ok(hits.includes(unitId),`${prog} must link back to ${unitId}`);
}
assert.ok(tools.search(index,'CL_SALV_TABLE').some(r=>r.doc.id==='abap-thinking-flow'));
assert.ok(!JSON.stringify(docs['sap-gui-programs']).toLowerCase().includes('f22'));
assert.ok(JSON.stringify(docs['abap-thinking-flow']).includes("sy-datum(4) && '0101'"));
const overview=docs['abap-thinking-flow'].sections[0].blocks[0];
assert.equal(overview.type,'nested');
assert.equal(overview.root.title,'INTERNAL TABLE');
assert.equal(overview.root.children[0].title,'WORK AREA');
const workArea=overview.root.children[0];
const fields=[['CARRID','gs_booking-carrid','S_CARR_ID',"'LH'"],['CONNID','gs_booking-connid','S_CONN_ID',"'0400'"],['FLDATE','gs_booking-fldate','S_DATE',"'20261201'"]];
assert.equal(workArea.items.length,fields.length,'one Work Area shows multiple independently typed fields');
for(const [field,variable,element,value] of fields){
  const item=workArea.items.find(item=>item.name.includes(field));
  assert.ok(item,`${field}: field card present`);
  assert.equal(item.example,value,`${field}: actual field value is separate from its type`);
  assert.ok(item.sub.includes(variable)&&item.sub.includes(element)&&item.sub.includes('[[bc430-02|Data Element]]'),`${field}: value location and linked Data Element reference are explicit`);
}
assert.equal(workArea.children[0].code,'S_CONN_ID','the expanded reference describes the CONNID field');
const domain=workArea.children[0].children[0];
assert.equal(domain.title,'Domain');
assert.equal(domain.badge,'참조');
assert.deepEqual(Array.from(domain.items,item=>item.name),['DATA TYPE','길이 · 소수 자릿수','값 범위']);
const groups=tools.relatedGroups(docs['unit-04'],[daily('13'),docs['unit-05']],Object.values(docs));
assert.ok(groups.concepts.every(d=>!d.isDailyLesson));
assert.deepEqual(Array.from(groups.dates.map(d=>d.id)),['lesson-2026-11-16','lesson-2026-11-17','lesson-2026-11-18']);
let codes=0;
for(const doc of Object.values(docs).filter(d=>d.track==='abap'))for(const sec of doc.sections||[])for(const b of sec.blocks||[])if(b.type==='code'){
 codes++;assert.ok(b.example?.kind && b.example.expected && b.example.input,b.label);assert.equal(b.example.verification,'SAP 실행 미확인');
}
assert.ok(codes>=20);
const guideSrcs=new Set();
for(const doc of Object.values(docs).filter(d=>d.track==='abap'))for(const sec of doc.sections||[])for(const b of sec.blocks||[]){
  const imgs=b.type==='image'?[b]:b.type==='gallery'?(b.items||[]):[];
  for(const item of imgs){
    assert.match(item.src,/^assets\/guides\/[a-z0-9][a-z0-9._-]*\.(?:png|jpe?g|webp)$/i,`unsafe guide image src: ${item.src}`);
    assert.ok(fs.existsSync(item.src),`missing guide image on disk: ${item.src}`);
    guideSrcs.add(item.src);
  }
}
const diskGuides=fs.readdirSync('assets/guides').filter(f=>/\.(?:png|jpe?g|webp)$/i.test(f)).map(f=>'assets/guides/'+f);
assert.ok(guideSrcs.size>=30,`expected >=30 embedded guide images, got ${guideSrcs.size}`);
assert.deepEqual([...guideSrcs].sort(),diskGuides.sort(),'every file in assets/guides must be embedded in WIKI_DOCS');
assert.ok(tools.search(index,'assets/guides/').length===0,'guide image file paths must not pollute search index');
assert.ok(tools.search(index,'TYPE-POOL').some(r=>r.doc.id==='bc430-02'));
assert.ok(tools.search(index,'Active(Revised)').some(r=>r.doc.id==='bc430-06'));
assert.ok(tools.search(index,'STMS').some(r=>r.doc.id==='sap-tcode-reference'));
assert.ok(tools.search(index,'Parameter Transaction').some(r=>r.doc.id==='bc430-08'));
assert.ok(tools.search(index,'COLLECT').some(r=>r.doc.id==='unit-05'));
const inputValidationTitle='SELECT-OPTIONS 입력 검사 · 첫 행과 전체 조건';
const inputValidation=docs['unit-07'].sections.find(s=>s.title===inputValidationTitle);
assert.ok(inputValidation, 'input validation has a dedicated Selection Screen section');
assert.equal(inputValidation.tab,'l2');
const validationTarget=tools.resolveLinkTarget(index,'unit-07',inputValidationTitle);
assert.equal(validationTarget.tabId,'l2');
assert.equal(validationTarget.sectionId,`sec-${docs['unit-07'].sections.indexOf(inputValidation)+1}`);
assert.ok(JSON.stringify(docs['abap-useful-syntax']).includes(`[[unit-07|${inputValidationTitle}]]`), 'syntax reference links to exact validation section');
const dec10 = docs['lesson-2026-12-10'];
const dec11 = docs['lesson-2026-12-11'];
const dec14 = docs['lesson-2026-12-14'];
const dec15 = docs['lesson-2026-12-15'];
assert.equal(dec15.title, '2026-12-15 (화)');
assert.equal(dec15.sourceFile, '261215 화요일.md');
assert.deepEqual(Array.from(dec15.sourceTopics), ['bc405-01', 'bc405-02']);
assert.deepEqual(Array.from(dec15.sections, s => s.tab), ['l2','l1','l1','l1','l1','l2','l3','l4']);
const excludedCarriers = dec15.sections.find(s => s.title.includes('Exclude Ranges')).blocks.find(b => b.type === 'code').code;
assert.match(excludedCarriers, /INITIALIZATION\.[\s\S]*'E'[\s\S]*'BT'[\s\S]*'NW'[\s\S]*'SA'[\s\S]*APPEND so_car\.[\s\S]*START-OF-SELECTION\.[\s\S]*IN so_car/);
assert.doesNotMatch(excludedCarriers, /NO-EXTENSION/);
for (const section of dec15.sections) {
  const unit = docs[section.sourceDocId];
  assert.ok(unit.lessonDates.includes('2026-12-15'));
  assert.ok(unit.sectionTabs.some(t => t.id === section.tab && !t.pending));
  assert.ok(section.blocks.length && !section.pendingNote);
}
for (const [term, unit] of [
  ['USING EDIT MASK', 'bc405-01'], ['NO INTERVALS', 'bc405-02'], ['NO-EXTENSION', 'bc405-02'],
  ['OBLIGATORY', 'bc405-02'], ['COMMENT FOR FIELD', 'bc405-02'], ['TABBED BLOCK', 'bc405-02'],
  ['F4IF_INT_TABLE_VALUE_REQUEST', 'bc405-02'], ['F4IF_FIELD_VALUE_REQUEST', 'bc405-02'], ['MODIF ID', 'bc405-02']
]) {
  const hits = tools.search(index, term);
  for (const docId of [unit, dec15.id]) assert.ok(hits.some(r => r.doc.id === docId && r.sectionId), term + ' in ' + docId);
}
assert.ok(!JSON.stringify(dec15).includes('studyImage'));
const dec16 = docs['lesson-2026-12-16'];
assert.equal(dec16.title, '2026-12-16 (수)');
assert.equal(dec16.sourceFile, '261216 수요일.md');
assert.deepEqual(Array.from(dec16.sourceTopics), ['bc410-04','bc405-02','bc405-03']);
assert.deepEqual(Array.from(dec16.sections, s => s.tab), ['l2','l4','l2','l3']);
for (const [i, term] of ['PROCESS ON VALUE-REQUEST', 'SSCRFIELDS-UCOMM', 'Control Area', 'SET_TABLE_FOR_FIRST_DISPLAY'].entries()) {
  const section = dec16.sections[i];
  const doc = docs[section.sourceDocId];
  assert.ok(section.title.includes(term) && doc.lessonDates.includes('2026-12-16'));
  assert.ok(doc.sectionTabs.some(tab => tab.id === section.tab && !tab.pending));
  const hits = tools.search(index, term);
  for (const id of [doc.id, dec16.id]) assert.ok(hits.some(r => r.doc.id === id && r.sectionId), term + ' in ' + id);
}
const gridParams = dec16.sections[3].blocks.find(b => b.type === 'table' && b.headers[0] === 'Parameter');
assert.deepEqual(Array.from(gridParams.rows, row => [row[0], row[1]]), [
  ['`CONTAINER_NAME`', "`'MY_CONTROL_AREA'`"], ['`I_PARENT`', '`go_container`'],
  ['`I_STRUCTURE_NAME`', "`'SBOOK'`"], ['`IT_OUTTAB`', '`gt_books`']
]);
assert.match(JSON.stringify(dec16.sections[2]), /Name에 MY_CONTROL_AREA/);
const gridTop = dec16.sections[2].blocks.find(b => b.type === 'code' && b.label.startsWith('TOP Include'));
assert.match(gridTop.code, /go_alv_grid\s+TYPE REF TO cl_gui_alv_grid\.\s+DATA gt_books TYPE STANDARD TABLE OF sbook\./,
  'Unit 4 can replace just the output table declaration without breaking the Unit 3 DATA chain');
assert.match(JSON.stringify(dec16.sections[3]), /container_name\s*=\s*'MY_CONTROL_AREA'/);
for (const term of ['MY_CONTROL_AREA', 'CONTAINER_NAME', 'I_PARENT', 'go_container', 'go_alv_grid', 'REFRESH_TABLE_DISPLAY']) {
  const hits = tools.search(index, term);
  for (const id of ['bc405-03', dec16.id]) assert.ok(hits.some(r => r.doc.id === id), term + ' in ' + id);
}
assert.doesNotMatch(JSON.stringify(dec16), /codewiki-rich-v1|codewiki-table-v1|studyImage/);
const dec17 = docs['lesson-2026-12-17'];
const alvDesign = docs['bc405-04'];
assert.equal(dec17.title, '2026-12-17 (목)');
assert.equal(dec17.sourceFile, '261217 목요일.md');
assert.deepEqual(Array.from(dec17.sourceTopics), [alvDesign.id]);
assert.ok(alvDesign.lessonDates.includes('2026-12-17'));
assert.deepEqual(Array.from(alvDesign.sectionTabs.filter(t => !t.pending), t => t.id), ['l1', 'l2', 'l3', 'l4']);
const dec21 = docs['lesson-2026-12-21'];
assert.equal(dec21.title, '2026-12-21 (월)');
assert.equal(dec21.sourceFile, '261221 월요일.md');
assert.deepEqual(Array.from(dec21.sourceTopics), [alvDesign.id]);
assert.ok(alvDesign.lessonDates.includes('2026-12-21'));
assert.ok(dec21.sections.every(s => s.tab === 'l4' && !s.pendingNote));
assert.ok(dec17.sections.every(s => s.tab !== 'l4'));
assert.doesNotMatch(JSON.stringify(dec21), /codewiki-rich-v1|codewiki-table-v1|studyImage/);
for (const [term, section] of [['REF_FIELD',0], ['LVC_FIELDCATALOG_MERGE',1], ['HOTSPOT_CLICK',2]]) {
  assert.ok(alvDesign.aliases.includes(term));
  const hits = tools.search(index, term);
  for (const doc of [alvDesign, dec21]) {
    const hit = hits.find(result => result.doc.id === doc.id);
    assert.ok(hit?.sectionId && hit.sectionTitle === dec21.sections[section].title, term + ' in ' + doc.id);
  }
}
const catalogCodes = dec21.sections.map(s => s.blocks.filter(b => b.type === 'code').map(b => b.code).join('\n'));
assert.match(catalogCodes[0], /'NAME'[\s\S]*hotspot\s*= 'X'[\s\S]*CLEAR ls_fcat\.[\s\S]*'TELNO'[\s\S]*ref_field = 'TELEPHONE'[\s\S]*it_fieldcatalog\s*= gt_fcat/);
assert.match(catalogCodes[1], /'BC400_S_FLIGHT'[\s\S]*ct_fieldcat\s*= gt_fcat[\s\S]*sy-subrc <> 0[\s\S]*READ TABLE gt_fcat[\s\S]*'CARRID'[\s\S]*MODIFY gt_fcat/);
assert.match(catalogCodes[2], /FOR EVENT hotspot_click[\s\S]*e_column_id-fieldname = 'NAME'[\s\S]*INDEX es_row_no-row_id/);
const dec22 = docs['lesson-2026-12-22'];
const alvEvents = docs['bc405-05'];
assert.equal(dec22.title, '2026-12-22 (화)');
assert.equal(dec22.sourceFile, '261222 화요일.md');
assert.deepEqual(Array.from(dec22.sourceTopics), [alvEvents.id]);
assert.ok(alvEvents.lessonDates.includes('2026-12-22'));
assert.doesNotMatch(JSON.stringify(dec22), /codewiki-rich-v1|codewiki-table-v1|studyImage/);
const eventPages = alvEvents.textbookParts.find(part => part.course === 'BC405' && part.unit === 5).entries;
assert.deepEqual(Array.from(eventPages.filter(entry => entry.status !== '준비 중'), e => e.page), [200, 216, 231, 243]);
// The lesson follows the note order. Each item still opens its own textbook tab.
for (const [i, tab, steps, handlers, ...terms] of [
  [0, 'l1', 6, ['on_double_click', 'on_hotspot'], 'C01 Include', 'DOUBLE_CLICK', 'HOTSPOT_CLICK', 'SET HANDLER'],
  [1, 'l3', 7, ['on_toolbar', 'on_user_command'], 'MT_TOOLBAR', 'E_UCOMM'],
  [2, 'l2', 17, ['on_button_click'], 'MC_STYLE_BUTTON', 'BUTTON_CLICK']
]) {
  const section = dec22.sections[i];
  assert.ok(alvEvents.sectionTabs.some(t => t.id === tab && !t.pending));
  assert.equal(section.tab, tab);
  const practice = section.blocks.find(b => b.type === 'practice');
  assert.ok(practice?.steps.length && practice.steps.every(step => step.action && step.where && step.detail), section.title);
  assert.equal(practice.steps.length, steps);
  const locations = practice.steps.map(step => step.where);
  const classSteps = locations.filter(where => where.startsWith('C01'));
  assert.ok(classSteps.some(where => where.includes('PUBLIC SECTION')), section.title);
  assert.ok(classSteps.some(where => /IMPLEMENTATION|METHOD ON_/.test(where)), section.title);
  assert.doesNotMatch(locations.join('\n'), /(?:TOP|F01)[^\n]*(?:LCL_EVENT_HANDLER|METHOD ON_|IMPLEMENTATION|DEFINITION)/);
  const register = practice.steps.at(-2);
  assert.match(register.where, /O01.*INIT_ALV/);
  const snippets = section.blocks.filter(b => b.type === 'code');
  const classCode = snippets.filter(b => b.label.startsWith('C01 Include')).map(b => b.code).join('\n').toLowerCase();
  const binding = snippets.find(b => /^O01 Include.*INIT_ALV/.test(b.label));
  assert.match(binding.code, /^SET HANDLER\b/);
  assert.doesNotMatch(classCode, /top include|f01 include|set handler/);
  const codeText = binding.code.toLowerCase();
  const registrations = codeText.match(/\bset handler\b[^.]+\./g)?.join('\n') || '';
  assert.deepEqual(Array.from(registrations.matchAll(/lcl_event_handler=>(\w+)\s+for go_alv_grid\b/g), m => m[1]), handlers);
  for (const handler of handlers) {
    assert.ok(register.detail.toLowerCase().includes(handler), handler);
    assert.ok(classCode.includes(handler + ' for event ') && classCode.includes('method ' + handler + '.'), handler);
  }
  for (const term of terms) {
    assert.equal(tools.resolveLinkTarget(index, alvEvents.id, term)?.tabId, tab, term);
    const hits = tools.search(index, term);
    for (const doc of [alvEvents, dec22]) {
      const hit = hits.find(r => r.doc.id === doc.id);
      assert.equal(hit?.sectionTitle, section.title, term + ' in ' + doc.id);
      assert.equal(hit.sectionTab, tab);
    }
  }
}
for (const term of ['ALV List에 Button 넣기', 'ALV Toolbar에 Button 추가하기']) {
  assert.ok(JSON.stringify(docs['welcome-abap']).includes('[[bc405-05|' + term + ']]'));
  assert.equal(tools.resolveLinkTarget(index, alvEvents.id, term)?.tabId, alvEvents.sections.find(s => s.title === term).tab, term);
}
const dec23 = docs['lesson-2026-12-23'];
const dec24 = docs['lesson-2026-12-24'];
assert.equal(dec24.title, '2026-12-24 (목)');
assert.equal(dec24.sourceFile, '261224 목요일.md');
assert.deepEqual(Array.from(dec24.sourceTopics), ['bc405-08', 'bc414-01']);
assert.match(dec24.scheduleSummary, /BC405.*SUBMIT.*ABAP Memory.*SHDB.*BDC.*BC414.*INSERT FROM TABLE.*ACCEPTING DUPLICATE KEYS/);
assert.deepEqual(Array.from(dec24.sections, s => s.title), [
  'SUBMIT으로 Report 호출하기', 'ABAP Memory로 Internal Table 전달하기', 'SHDB로 화면 입력 녹화하기',
  'BDCDATA로 CALL TRANSACTION 실행하기', 'INSERT로 DB Table에 한 행 또는 여러 행 추가하기'
]);
for (const id of dec24.sourceTopics) assert.ok(docs[id].lessonDates.includes('2026-12-24'));
assert.ok(!ctx.window.WIKI_DOC_REDIRECTS['bc405-08']);
for (const name of ['ZBC405_SUBMIT_F##','ZBC405_AMEM1_F##','ZBC405_BDC_F##']) {
  assert.ok(JSON.stringify(docs['sap-gui-programs']).includes(name));
  assert.ok(JSON.stringify(docs['bc405-08']).includes(name));
}
for (const [term, id] of [['SUBMIT','bc405-08'],['ABAP Memory','bc405-08'],['CALL TRANSACTION','bc405-08'],
  ['BDCDATA','bc405-08'],['ACCEPTING DUPLICATE KEYS','bc414-01']]) {
  assert.equal(tools.resolveLinkTarget(index, id, term)?.tabId, 'l1', term);
}
const dbUpdates = docs['bc414-01'];
assert.ok(!dbUpdates.sectionTabs.find(tab=>tab.id==='l1').pending);
assert.ok(dbUpdates.sectionTabs.find(tab=>tab.id==='ex').pending);
assert.deepEqual(Array.from(dbUpdates.unitMeta.contents, item=>item.status), ['실습 정리 · INSERT · UPDATE · MODIFY · DELETE','준비 중','준비 중']);
assert.match(JSON.stringify(dec24), /SY-DBCNT/);
assert.doesNotMatch(JSON.stringify(dec24), /_F22|수업 필기 준비 중/);
assert.doesNotMatch(JSON.stringify(dec24), /codewiki-rich-v1|codewiki-table-v1|studyImage/);
const dec28 = docs['lesson-2026-12-28'];
assert.equal(dec28.title, '2026-12-28 (월)');
assert.equal(dec28.sourceFile, '261228 월요일.md');
assert.deepEqual(Array.from(dec28.sourceTopics), ['bc414-01']);
assert.deepEqual(Array.from(dbUpdates.lessonDates), ['2026-12-24', '2026-12-28']);
assert.deepEqual(Array.from(dec28.sections, s => s.title), [
  'UPDATE로 DB Table의 기존 행 변경하기', 'MODIFY로 있는 행은 변경하고 없는 행은 추가하기',
  'DELETE로 DB Table의 행 삭제하기', 'UPDATE · MODIFY · DELETE 실행 결과 확인하기'
]);
for (const [term, title] of [['DB UPDATE', dec28.sections[0].title], ['DB MODIFY', dec28.sections[1].title],
  ['DB DELETE', dec28.sections[2].title], ['DB 변경 SY-DBCNT', dec28.sections[3].title]]) {
  assert.equal(tools.resolveLinkTarget(index, dbUpdates.id, term)?.tabId, 'l1', term);
  const hits = tools.search(index, term);
  for (const target of [dbUpdates, dec28]) {
    assert.equal(hits.find(hit => hit.doc.id === target.id)?.sectionTitle, title, term + ' in ' + target.id);
  }
}
assert.doesNotMatch(JSON.stringify(dec28), /codewiki-rich-v1|codewiki-table-v1|studyImage|수업 필기 준비 중/);
const dec29 = docs['lesson-2026-12-29'];
assert.equal(dec29.title, '2026-12-29 (화)');
assert.equal(dec29.sourceFile, '261229 화요일.md');
assert.deepEqual(Array.from(dec29.sourceTopics), ['unit-05']);
const unit05Titles = Array.from(docs['unit-05'].sections, s => s.title);
assert.equal(unit05Titles.indexOf(dec29.sections[0].title), unit05Titles.indexOf('행 추가·조회·수정·삭제') + 1);
assert.equal(tools.resolveLinkTarget(index, 'unit-05', 'VALUE #( )')?.tabId, 'l2');
for (const target of [docs['unit-05'], dec29]) {
  assert.equal(tools.search(index, 'VALUE #( )').find(hit => hit.doc.id === target.id)?.sectionTitle, dec29.sections[0].title);
}
assert.match(JSON.stringify(docs['abap-useful-syntax']), /\[\[unit-05\|VALUE #\( \)\]\]/);
const valueReport = dec29.sections[0].blocks.filter(b => b.type === 'code').at(-1).code;
assert.match(valueReport, /^REPORT zabap_f##_##\.[\s\S]*gt_scarr = VALUE #\([\s\S]*VALUE #\( BASE gt_scarr/);
const dec30 = docs['lesson-2026-12-30'];
assert.equal(dec30.title, '2026-12-30 (수)');
assert.equal(dec30.sourceFile, '261230 수요일.md');
assert.deepEqual(Array.from(dec30.sourceTopics), ['bc414-06', 'bc401-02']);
assert.deepEqual(Array.from(docs['bc414-06'].unitMeta.contents, item => item.status), ['실습 정리 · SNRO', '준비 중', '준비 중']);
for (const [term, id, i] of [['SNRO', 'bc414-06', 0], ['NUMBER_GET_NEXT', 'bc414-06', 0], ['LCL_VEHICLE', 'bc401-02', 1],
  ['TABLE OF REF TO', 'bc401-02', 2], ['Functional Method', 'bc401-02', 4], ['READ-ONLY Attribute', 'bc401-02', 5]]) {
  const hits = tools.search(index, term);
  for (const target of [docs[id], dec30]) {
    assert.equal(hits.find(hit => hit.doc.id === target.id)?.sectionTitle, dec30.sections[i].title, term + ' in ' + target.id);
  }
}
assert.ok(tools.search(index, 'SNRO').some(hit => hit.doc.id === 'sap-tcode-reference'));
const vehicleReport = dec30.sections[3].blocks.find(b => b.label === 'LCL_VEHICLE · 전체 Report').code;
assert.match(vehicleReport, /^REPORT zabap_f##_##\.[\s\S]*CLASS lcl_vehicle DEFINITION\.[\s\S]*CLASS lcl_vehicle IMPLEMENTATION\.[\s\S]*START-OF-SELECTION\.[\s\S]*CREATE OBJECT go_vehicle1\.[\s\S]*lcl_vehicle=>display_n_o_vehicle\.$/);
assert.doesNotMatch(JSON.stringify(dec30), /codewiki-rich-v1|codewiki-table-v1|studyImage|수업 필기 준비 중|\[보강/);
const dec31 = docs['lesson-2026-12-31'];
assert.equal(dec31.title, '2026-12-31 (목)');
assert.equal(dec31.sourceFile, '261231 목요일.md');
assert.deepEqual(Array.from(dec31.sourceTopics), ['bc401-02', 'bc401-03']);
for (const [term, id, i] of [['CONSTRUCTOR Method', 'bc401-02', 0], ['CLASS_CONSTRUCTOR', 'bc401-02', 1], ['me->', 'bc401-02', 2],
  ['super->constructor', 'bc401-03', 3], ['Constructor 실행 순서', 'bc401-03', 4], ['PROTECTED SECTION', 'bc401-03', 5]]) {
  const hits = tools.search(index, term);
  for (const target of [docs[id], dec31]) {
    assert.equal(hits.find(hit => hit.doc.id === target.id)?.sectionTitle, dec31.sections[i].title, term + ' in ' + target.id);
  }
}
const constructorCode = dec31.sections[0].blocks.find(b => b.label === 'CONSTRUCTOR · IMPLEMENTATION에 구현').code;
assert.match(constructorCode, /IF sy-subrc <> 0\.\s+RAISE no_vehicle\./);
const inheritanceCode = dec31.sections[4].blocks.find(b => b.type === 'code').code;
assert.match(inheritanceCode, /^REPORT zabap_f##_##\.[\s\S]*INHERITING FROM lcl_vehicle\.[\s\S]*super->constructor\( iv_make = iv_make \)\.[\s\S]*CREATE OBJECT go_truck/);
assert.ok(['Ctrl + U', 'Ctrl + L'].every(key => JSON.stringify(docs['sap-gui-shortcuts']).includes(key)));
assert.doesNotMatch(JSON.stringify(dec31), /codewiki-rich-v1|codewiki-table-v1|studyImage|수업 필기 준비 중/);
const retrieval = docs['bc405-07'];
assert.equal(dec23.title, '2026-12-23 (수)');
assert.equal(dec23.sourceFile, '261223 수요일.md');
assert.deepEqual(Array.from(dec23.sourceTopics), [alvEvents.id, retrieval.id]);
assert.deepEqual(Array.from(alvEvents.lessonDates), ['2026-12-22', '2026-12-23']);
assert.deepEqual(Array.from(retrieval.lessonDates), ['2026-12-23']);
assert.doesNotMatch(JSON.stringify(dec23), /codewiki-rich-v1|codewiki-table-v1|studyImage|ADD_FUNTION|ADD_SEPERATOR|ENABLE_FUNTIONS/);
const retrievalPages = retrieval.textbookParts.find(part => part.course === 'BC405' && part.unit === 7).entries;
assert.deepEqual(Array.from(retrievalPages.filter(entry => entry.status !== '준비 중'), e => e.page), [302]);
const [methods, contextMenu, flights] = dec23.sections;
for (const [section, doc, tab, ...terms] of [
  [methods, alvEvents, 'l3', 'GET_CURRENT_CELL', 'GET_SELECTED_CELLS', 'GET_SELECTED_CELLS_ID', 'GET_SELECTED_ROWS', 'GET_SUBTOTALS', 'SET_TOOLBAR_INTERACTIVE', 'SET_USER_COMMAND'],
  [contextMenu, alvEvents, 'l4', 'Context Menu', 'CONTEXT_MENU_REQUEST', 'LOAD_GUI_STATUS', 'ADD_FUNCTION', 'ADD_SEPARATOR', 'HIDE_FUNCTIONS', 'SHOW_FUNCTIONS', 'DISABLE_FUNCTIONS', 'ENABLE_FUNCTIONS'],
  [flights, retrieval, 'l1', 'FOR ALL ENTRIES', 'DELETE ADJACENT DUPLICATES']
]) {
  assert.equal(section.tab, tab);
  assert.ok(doc.sectionTabs.some(t => t.id === tab && !t.pending));
  for (const term of terms) {
    assert.equal(tools.resolveLinkTarget(index, doc.id, term)?.tabId, tab, term);
    const hits = tools.search(index, term);
    for (const target of [doc, dec23]) {
      assert.equal(hits.find(hit => hit.doc.id === target.id)?.sectionTitle, section.title, term + ' in ' + target.id);
    }
  }
}
assert.deepEqual(Array.from(contextMenu.blocks.find(b => b.type === 'practice').steps, s => s.where.split(' · ')[0]), ['C01', 'C01', 'O01', 'SE41', 'C01']);
const [menuClass, menuRegistration] = contextMenu.blocks.filter(b => b.type === 'code');
assert.match(menuClass.code, /FOR EVENT context_menu_request OF cl_gui_alv_grid\s+IMPORTING e_object\./i);
assert.match(menuClass.code, /cl_ctmenu=>load_gui_status\s+EXPORTING\s+program = sy-cprog\s+status\s+= 'ZMENU'\s+menu\s+= e_object\./i);
assert.match(menuRegistration.code, /SET HANDLER lcl_event_handler=>on_context_menu_request FOR go_alv_grid\./i);
assert.equal(flights.blocks.find(b => b.type === 'practice').steps.length, 3);
const flightSelect = flights.blocks.find(b => b.type === 'code').code;
assert.match(flightSelect, /SORT gt_spfli BY carrid connid\.\s+DELETE ADJACENT DUPLICATES FROM gt_spfli COMPARING carrid connid\./i);
assert.match(flightSelect, /CLEAR gt_flights\.\s+IF gt_spfli IS NOT INITIAL\.\s+SELECT \*\s+INTO TABLE gt_flights\s+FROM sflight\s+FOR ALL ENTRIES IN gt_spfli\s+WHERE carrid = gt_spfli-carrid\s+AND connid = gt_spfli-connid\.\s+ENDIF\./i);
// C01 and O01 have separate copy buttons, including on the daily lesson.
for (const doc of [alvEvents, dec22]) {
  const examples = doc.sections.find(s => s.tab === 'l1').blocks.filter(b => b.type === 'code');
  assert.equal(examples.length, 2);
  const [localClass] = examples;
  assert.match(localClass.code, /CLASS lcl_event_handler DEFINITION\.[\s\S]*ENDCLASS\.\s+CLASS lcl_event_handler IMPLEMENTATION\.[\s\S]*ENDCLASS\.$/);
}
const cellButtonCode = dec22.sections[2].blocks.filter(b => b.type === 'code').map(b => b.code).join('\n');
assert.match(cellButtonCode, /btn_text TYPE c LENGTH 20,/i);
assert.match(cellButtonCode, /ls_fcat-coltext\s*= 'Invoice Button'\.\s+ls_fcat-col_pos\s*= 14\.\s+APPEND ls_fcat TO gt_fcat\./i);
assert.doesNotMatch(JSON.stringify(dec22.sections), /중복 방지|중복 생성|DELETE gs_data-itab_btn|set_toolbar_interactive|close_0110/i);
assert.match(cellButtonCode, /\bstylefname\s*=\s*'ITAB_BTN'/i);
assert.match(cellButtonCode, /\bmc_style_button\b[\s\S]*INSERT ls_style INTO TABLE gs_data-itab_btn[\s\S]*MODIFY gt_data FROM gs_data TRANSPORTING btn_text itab_btn/i);
assert.match(cellButtonCode, /FOR EVENT button_click[\s\S]*INDEX es_row_no-row_id[\s\S]*sy-subrc = 0[\s\S]*CALL SCREEN 0?110/i);
assert.ok(alvDesign.aliases.includes('CTAB_FNAME'));
for (const section of dec17.sections) {
  assert.ok(alvDesign.sectionTabs.some(t => t.id === section.tab && !t.pending));
  assert.ok(section.blocks.length && !section.pendingNote);
}
for (const term of ['Layout Variant', 'EXCP_FNAME', 'IT_SORT', 'CTAB_FNAME', 'IT_TOOLBAR_EXCLUDING']) {
  const hits = tools.search(index, term);
  for (const doc of [alvDesign, dec17]) {
    const hit = hits.find(result => result.doc.id === doc.id);
    assert.ok(hit?.sectionId && hit.sectionTitle.includes(term), term + ' in ' + doc.id);
  }
}
assert.doesNotMatch(JSON.stringify(dec17), /codewiki-rich-v1|codewiki-table-v1|studyImage/);
const designBlocks = dec17.sections.flatMap(s => s.blocks);
const colorTable = designBlocks.find(b => b.type === 'table' && b.headers.includes('ALV 대표색'));
assert.deepEqual(Array.from(colorTable.rows.slice(3), row => row[2]), ['Yellow', 'Blue Green', 'Green', 'Red', 'Orange']);
const designCode = designBlocks.filter(b => b.type === 'code').map(b => b.code).join('\n');
for (const [field, name] of [['excp', 'LIGHT'], ['info', 'COLOR'], ['ctab', 'CTAB']]) {
  assert.ok(designCode.includes(`gs_layout-${field}_fname = '${name}'`));
}
assert.match(designCode, /light\s+TYPE c LENGTH 1,/);
assert.match(designCode, /CLEAR: gs_booking-light,/);
assert.deepEqual([...designCode.matchAll(/gs_booking-light\s*=\s*'([123])'\./g)].map(m => m[1]), ['1', '2', '3']);
assert.match(designCode, /APPEND ls_cell TO gs_booking-ctab\.[\s\S]*MODIFY gt_books FROM gs_booking\s+TRANSPORTING light color ctab\./);
assert.doesNotMatch(JSON.stringify(dec17), /\bEXCP\b/i);
assert.match(designCode, /APPEND cl_gui_alv_grid=>mc_fc_sum TO gt_exclude\.[\s\S]*it_toolbar_excluding\s*= gt_exclude[\s\S]*CHANGING[\s\S]*it_sort\s*= gt_sort/);
assert.equal(dec10.title, '2026-12-10 (목)');
assert.equal(dec11.title, '2026-12-11 (금)');
assert.equal(dec14.title, '2026-12-14 (월)');
assert.ok(dec10.sections.some(s => s.title === 'Status Icon 동적 출력 · ICON_CREATE'));
assert.ok(dec10.sections.some(s => s.title === 'Checkbox와 Radio Button Group · Identical Name · Function Code'));
assert.ok(dec11.sections.some(s => s.title === 'FIELD · CHAIN 입력 검증 · PAI 데이터 전달 시점 · ON 조건 4종'));
assert.ok(dec11.sections.some(s => s.title === 'AT EXIT-COMMAND (검증 무시 탈출) · Navigation · POPUP_TO_CONFIRM'));
assert.ok(dec14.sections.some(s => s.title === 'Subscreen 개념과 CALL SUBSCREEN (PBO · PAI 복식부기 · SY-CPROG)'));
assert.ok(dec14.sections.some(s => s.title === 'Local Tabstrip · PAI Tabstrip 만드는 절차와 MODULE fill_dynnr'));
for (const d of [dec10, dec11, dec14, dec15, docs['bc405-01'], docs['bc405-02'], docs['bc410-03'], docs['bc410-04'], docs['bc410-05'], docs['bc410-06']]) {
  const s = JSON.stringify(d);
  assert.ok(!s.includes('codewiki-rich-v1') && !s.includes('codewiki-table-v1'), `${d.id}: no raw editor tokens`);
  assert.ok(!/f16|f22/i.test(s) && !s.includes('gv_gubun'), `${d.id}: generalized F## and no gv_gubun`);
}
assert.ok(tools.search(index, 'ICON_CREATE').some(r => r.doc.id === 'bc410-03'));
assert.ok(tools.search(index, 'ON CHAIN-REQUEST').some(r => r.doc.id === 'bc410-04'));
assert.ok(tools.search(index, 'POPUP_TO_CONFIRM').some(r => r.doc.id === 'bc410-04'));
assert.ok(tools.search(index, 'LOAD-OF-PROGRAM').some(r => r.doc.id === 'bc410-04'));
assert.ok(tools.search(index, 'CALL SUBSCREEN').some(r => r.doc.id === 'bc410-05'));
assert.ok(tools.search(index, 'SY-CPROG').some(r => r.doc.id === 'bc410-05'));
assert.ok(tools.search(index, 'Local Scrolling').some(r => r.doc.id === 'bc410-06'));
assert.ok(tools.search(index, 'PAI Scrolling').some(r => r.doc.id === 'bc410-06'));
console.log('PASS: full-text/code search, safe highlights, exact lesson dates, related groups, example guidance, guide images');
