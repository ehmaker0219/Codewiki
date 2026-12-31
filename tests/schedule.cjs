const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx={window:{WIKI_DOCS:{},addEventListener(){}}};
for(const name of ['schedule-data','schedule-courses','schedule'])vm.runInNewContext(fs.readFileSync(`js/${name}.js`,'utf8'),ctx);
const data=ctx.window.WIKI_SCHEDULE, api=ctx.window.CodeWikiSchedule;
assert.equal(data.entries.length,193);
assert.equal(new Set(data.entries.map(e=>e.date)).size,193);
assert.equal(data.entries.filter(e=>e.kind==='holiday').length,13);
assert.equal(data.entries.filter(e=>e.kind==='assessment').length,4);
assert.equal(data.milestones.length,8);
const originalSchedule=JSON.stringify(data);
assert.deepEqual(JSON.parse(JSON.stringify(api.completionAt80(data))), {
 date:'2027-05-24',title:'80% 수료 시점 (수업일 기준)',completedDays:144,totalDays:180
});
assert.equal(JSON.stringify(data),originalSchedule,'completion calculation must not mutate the imported workbook data');
assert.equal(api.completionAt80({...data,entries:[]}),null);
const sample={start:'2027-05-24',end:'2027-05-30',entries:[
 {date:'2027-05-28',kind:'project'}, {date:'2027-05-24',kind:'ui'},
 {date:'2027-05-25',kind:'holiday'}, {date:'2027-05-26',kind:'assessment'},
 {date:'2027-05-27',kind:'abap',isBreak:true}, {date:'2027-05-29',kind:'ui'},
 {date:'2027-06-01',kind:'abap'}, {date:'2027-05-24',kind:'ui'}
]};
assert.deepEqual(JSON.parse(JSON.stringify(api.completionAt80(sample))), {
 date:'2027-05-28',title:'80% 수료 시점 (수업일 기준)',completedDays:3,totalDays:3
},'sort/deduplicate dates, exclude closures/weekends/out-of-period days and round up the threshold');
assert.deepEqual(JSON.parse(JSON.stringify(api.progressAt(data,'2026-10-18'))), {
 date:'2026-10-18',completedDays:0,remainingDays:180,totalDays:180,elapsedPercent:0,remainingPercent:100,isTeachingDay:false,status:'before'
},'before course start reports 0% elapsed and 100% remaining');
assert.deepEqual(JSON.parse(JSON.stringify(api.progressAt(data,'2026-12-09'))), {
 date:'2026-12-09',completedDays:36,remainingDays:144,totalDays:180,elapsedPercent:20,remainingPercent:80,isTeachingDay:true,status:'ongoing'
},'mid-course teaching day reports exact teaching-day progress and remaining share');
assert.deepEqual(JSON.parse(JSON.stringify(api.progressAt(data,'2026-11-27'))), {
 date:'2026-11-27',completedDays:28,remainingDays:152,totalDays:180,elapsedPercent:15.6,remainingPercent:84.4,isTeachingDay:false,status:'ongoing'
},'holiday counts completed teaching days without marking the closure as a teaching day');
assert.deepEqual(JSON.parse(JSON.stringify(api.progressAt(data,'2027-07-14'))), {
 date:'2027-07-14',completedDays:180,remainingDays:0,totalDays:180,elapsedPercent:100,remainingPercent:0,isTeachingDay:true,status:'ongoing'
},'final day reaches 100% elapsed and 0% remaining');
assert.deepEqual(JSON.parse(JSON.stringify(api.progressAt(data,'2027-07-20'))), {
 date:'2027-07-20',completedDays:180,remainingDays:0,totalDays:180,elapsedPercent:100,remainingPercent:0,isTeachingDay:false,status:'after'
},'after course end reports after status with 100% completed');
assert.equal(api.progressAt({...data,entries:[]},'2026-12-09'),null);
assert.equal(data.entries.filter(e=>api.isPouEntry(e)).length,29,'all 29 POU1-4 and RAP POU days are identified');
assert.ok(!api.isPouEntry({title:'BC400/BC430',kind:'abap'}) && !api.isPouEntry({title:'평가2',kind:'assessment'}));
const entries=new Map(data.entries.map(e=>[e.date,e]));
for(const [date,title] of [['2026-10-19','UX399'],['2026-11-11','BC400/BC430'],['2026-11-27','휴강'],['2027-01-01','신정'],['2027-01-07','평가3'],['2027-06-17','S4D430(RAP)'],['2027-07-14','수료식']])assert.equal(entries.get(date).title,title);
assert.equal(entries.get('2027-01-07').milestones[0],'평가3 (ABAP2)'); // preserve original label
assert.equal(api.months[0],'2026-10');assert.equal(api.months.at(-1),'2027-07');assert.equal(api.months.length,10);
assert.equal(api.monthCells('2027-02').filter(Boolean).length,28);
assert.equal(api.monthCells('2026-11')[0],'2026-11-01');
assert.equal(api.monthCells('2026-10')[4],'2026-10-01');
for(const month of api.months){
 const cells=api.monthCells(month);assert.equal(cells.length%7,0);
 for(const key of cells.filter(Boolean))assert.ok(key.startsWith(month));
}
assert.ok(data.entries.every(e=>e.date>=data.start && e.date<=data.end && new Date(e.date+'T12:00:00').getDay()%6!==0));
assert.ok(data.entries.filter(e=>e.kind!=='holiday').every(e=>data.phases.some(p=>p.id===e.phaseId&&p.ranges.some(r=>r.start<=e.date&&r.end>=e.date))));
// Exercise controls against a lightweight DOM surface and inspect rendered content.
const nodes=new Map();const listeners={};
const node=id=>nodes.get(id)|| (nodes.set(id,{addEventListener(type,fn){listeners[id+':'+type]=fn},focus(){}}),nodes.get(id));
const container={innerHTML:'',querySelector:node,querySelectorAll(selector){
  if(selector==='[data-schedule-jump]')return [...this.innerHTML.matchAll(/data-schedule-jump="([\d-]+)"/g)].map(([,date])=>({dataset:{scheduleJump:date},addEventListener(type,fn){listeners['jump-'+date+':'+type]=fn;}}));
  if(selector==='[data-calendar-day]')return [...this.innerHTML.matchAll(/data-calendar-day="([\d-]+)"/g)].map(([,date])=>({dataset:{calendarDay:date},addEventListener(type,fn){listeners['day-'+date+':'+type]=fn;}}));
  if(selector==='[data-schedule-view]')return ['calendar','list'].map(view=>({dataset:{scheduleView:view},addEventListener(type,fn){listeners['view-'+view+':'+type]=fn;}}));
  if(selector!=='[data-birthday-member]')return [];
  return [...this.innerHTML.matchAll(/data-birthday-member="(\d+)"/g)].map(([,index])=>({dataset:{birthdayMember:index},addEventListener(type,fn){listeners['member-'+index+':'+type]=fn;}}));
},scrollIntoView(){}};
function dayButton(date){
 const match=container.innerHTML.match(new RegExp(`(<button\\b[^>]*data-calendar-day="${date}"[^>]*>)([\\s\\S]*?)</button>`));
 assert.ok(match,`expected a visible date button for ${date}`);
 const text=match[2].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
 const label=match[1].match(/aria-label="([^"]*)"/)?.[1]??text;
 return {text,label,opening:match[1],content:match[2]};
}
function selectDay(date){
 listeners['day-'+date+':click']();
 const detail=container.innerHTML.match(/<div id="scheduleDetailPanel">([\s\S]*?)<\/div>\s*<\/div>\s*<details/);
 assert.ok(detail,'expected the selected date detail panel');
 assert.ok(detail[1].includes(date.replaceAll('-','.')),`detail must show the selected date ${date}`);
 return detail[1];
}
api.render(container);
assert.ok(container.innerHTML.includes('교육 일정'));
assert.match(container.innerHTML,/id="scheduleBirthdays" aria-pressed="false"/);
assert.match(container.innerHTML,/<svg width="18"/);
assert.match(container.innerHTML,/class="schedule-progress" aria-label="오늘 수업일 기준 진행률"/);
assert.match(container.innerHTML,/role="progressbar" aria-label="전체 수업일 대비 진행률"/);
assert.match(container.innerHTML,/class="kind-pou"[^>]*><\/i>POU 주간/);
assert.match(container.innerHTML,/class="schedule-completion" data-schedule-jump="2027-05-24"/);
assert.ok(container.innerHTML.includes('180일 중 144일째 종료'));
listeners['jump-2027-05-24:click']();
assert.ok(container.innerHTML.includes('value="2027-05" selected'));
assert.match(container.innerHTML,/data-calendar-day="2027-05-24" aria-pressed="true"/);
assert.match(container.innerHTML,/schedule-completion-badge">80% 수료 시점/);
assert.ok(container.innerHTML.includes('144일째 수업 종료 시점'));
listeners['view-list:click']();
assert.match(container.innerHTML,/class="schedule-list-item selected"[^>]*data-calendar-day="2027-05-24"[^>]*>[\s\S]*?<span>80% 수료 시점 \(수업일 기준\)<\/span>/);
listeners['#scheduleFilter:change']({target:{value:'abap'}});
listeners['jump-2027-05-24:click']();
assert.ok(container.innerHTML.includes('144일째 수업 종료 시점'),'jump resets the filter to reveal the milestone');
listeners['view-calendar:click']();
const sapTraining='https://training.sap.com/course/';
const classicCatalog='https://cdn.training.sap.com/uploads/Course_Schedule.pdf';
const courseDays=[
 {date:'2026-10-19',title:'UX399',field:'웹 기초',topic:/jQuery|HTML5/i,links:['https://cdn.training.sap.com/cdn/pdf/SAP-MENA.pdf']},
 {date:'2026-10-21',title:'UX400',field:'SAPUI5',topic:/Data Binding/i,links:[sapTraining+'ux400']},
 {date:'2026-11-04',title:'POU1',field:'아카데미 실습',topic:/실습/,links:[]},
 {date:'2026-11-11',title:'BC400/BC430',field:'Classic ABAP',topic:/Data Element/i,
  links:[classicCatalog,sapTraining+'bc430','#doc/bc400-textbook','#doc/bc430-textbook']},
 {date:'2026-12-08',title:'BC405/BC410',field:'Classic ABAP',topic:/Dynpro/i,links:[classicCatalog,sapTraining+'bc410','#doc/bc405-textbook','#doc/bc410-textbook']},
 {date:'2026-12-24',title:'BC414',field:'Classic ABAP',topic:/SAP LUW/i,links:[sapTraining+'bc414','#doc/bc414-textbook']},
 {date:'2026-12-30',title:'BC401',field:'Classic ABAP',topic:/Interface/i,links:[classicCatalog,'#doc/bc401-textbook']},
 {date:'2027-01-21',title:'S4D400',field:'ABAP Cloud',topic:/ADT|ABAP Development Tools/i,links:[sapTraining+'s4d400']},
 {date:'2027-01-27',title:'S4D401',field:'ABAP Cloud',topic:/Internal Table/i,links:[sapTraining+'s4d401']},
 {date:'2027-02-01',title:'S4D430',field:'ABAP Cloud',topic:/CDS View Entity/i,links:[sapTraining+'s4d430']},
 {date:'2027-02-04',title:'GW100',field:'SAP Gateway',topic:/OData/i,links:['https://learning.sap.com/courses/building-odata-services-with-sap-gateway']},
 {date:'2027-02-15',title:'UX410',field:'SAP Fiori',topic:/Launchpad/i,links:[sapTraining+'ux410']},
 {date:'2027-02-22',title:'HA400',field:'ABAP for SAP HANA',topic:/AMDP/i,links:['https://cdn.training.sap.com/cdn/course-pdf/HA400']},
 {date:'2027-06-17',title:'S4D430(RAP)',field:'ABAP Cloud',topic:/Data Modelling in ABAP Dictionary and ABAP Core Data Services/i,links:[sapTraining+'s4d430']},
 {date:'2027-06-21',title:'S4D437(RAP)',field:'ABAP Cloud',topic:/Draft/i,links:[sapTraining+'s4d437']},
 {date:'2027-06-28',title:'RAP POU',field:'아카데미 실습',topic:/실습/,links:[]}
];
for(const {date,title,field,topic,links} of courseDays){
 assert.equal(entries.get(date).title,title);
 listeners['#scheduleMonth:change']({target:{value:date.slice(0,7)}});
 for(const view of ['calendar','list']){
  listeners['view-'+view+':click']();
  const button=dayButton(date);
  assert.ok(button.text.includes(title),`${view} should preserve the schedule label ${title}`);
  assert.ok(button.text.includes(field),`${view} should identify ${title} as ${field}`);
  assert.ok(button.label.includes(field),`${view} should announce ${field} on the date button`);
  assert.doesNotMatch(button.opening, /\bis-pou\b/, `${view} should leave the date container unstyled on ${date}`);
  if(api.isPouEntry(entries.get(date))){
   assert.match(button.content, /<span class="schedule-event kind-\w+ is-pou">/, `${view} should highlight the event on ${date}`);
   assert.ok(button.label.includes('POU 주간'),`${view} should announce POU week on ${date}`);
  } else {
   assert.doesNotMatch(button.content, /\bis-pou\b/, `${view} should not mark non-POU day ${date} as POU`);
  }
 }
 const detail=selectDay(date);
 assert.ok(detail.includes(title),`detail should preserve the schedule label ${title}`);
 assert.match(detail,topic,`expected a course topic for ${title}`);
 if(api.isPouEntry(entries.get(date))) assert.ok(detail.includes('schedule-pou-tag">POU 주간'),`detail should show POU tag on ${date}`);
 else assert.ok(!detail.includes('schedule-pou-tag'),`detail should not show POU tag on non-POU ${date}`);
 const sources=[...detail.matchAll(/href="([^"]+)"/g)].map(match=>match[1]);
 if(field==='아카데미 실습')assert.ok(sources.every(url=>!url.includes('training.sap.com/')),'academy practice days should not claim an SAP course');
 for(const link of links)assert.ok(sources.some(url=>url.startsWith(link)),`expected a link to ${link} on ${date}`);
}
listeners['#scheduleMonth:change']({target:{value:'2027-01'}});
for(const date of ['2027-01-01','2027-01-07']){
 assert.doesNotMatch(dayButton(date).text,/ABAP Cloud/i);
 assert.doesNotMatch(selectDay(date),/training\.sap\.com\/course\/|ABAP Cloud/i);
}
listeners['view-calendar:click']();
listeners['#scheduleFilter:change']({target:{value:'assessment'}});
assert.doesNotMatch(dayButton('2027-01-21').text,/S4D400|ABAP Cloud/);
assert.doesNotMatch(selectDay('2027-01-21'),/training\.sap\.com\/course\/|ABAP Cloud/i);
listeners['#scheduleFilter:change']({target:{value:'all'}});
assert.equal(JSON.stringify(data),originalSchedule,'rendering must leave the imported schedule unchanged');
listeners['#scheduleMonth:change']({target:{value:'2027-02'}});
assert.ok(container.innerHTML.includes('2027년 2월'));
assert.ok(container.innerHTML.includes('설날'));
listeners['#scheduleFilter:change']({target:{value:'assessment'}});
assert.ok(container.innerHTML.includes('평가4'));
listeners['#scheduleMonth:change']({target:{value:'2027-04'}});
assert.ok(container.innerHTML.includes('이번 달에는 선택한 분류의 일정이 없습니다.'));
const people=[{full_name:'김테스트',month:8,day:2},{full_name:'<Birthday>',month:2,day:6},{full_name:'윤테스트',month:2,day:29}];
ctx.window.CodeWikiBirthdays={forDate:key=>people.filter(p=>p.month===Number(key.slice(5,7))&&p.day===Number(key.slice(8))),getStatus:()=> 'ready',getMembers:()=>people};
listeners['#scheduleMonth:change']({target:{value:'2027-02'}});
listeners['#scheduleBirthdays:click']();
assert.match(container.innerHTML,/id="scheduleBirthdays" aria-pressed="true"/);
assert.ok(container.innerHTML.includes('🎂 &lt;Birthday&gt; 생일'));
assert.ok(container.innerHTML.includes('이름을 선택하면 생일이 표시됩니다.'));
listeners['#scheduleMonth:change']({target:{value:'2026-11'}});
listeners['member-1:click']();
assert.ok(container.innerHTML.includes('value="2027-02" selected'));
assert.match(container.innerHTML,/data-calendar-day="2027-02-06" aria-pressed="true"/);
assert.ok(container.innerHTML.includes('<strong>&lt;Birthday&gt;</strong><p>🎂 2월 6일</p>'));
listeners['member-0:click']();
assert.ok(container.innerHTML.includes('<strong>김테스트</strong><p>🎂 8월 2일</p>')); // outside education months remains discoverable
assert.ok(container.innerHTML.includes('value="2027-08" selected'));
assert.match(container.innerHTML,/data-calendar-day="2027-08-02" aria-pressed="true"/);
assert.ok(!container.innerHTML.includes('이번 달에는 선택한 분류의 일정이 없습니다.'));
listeners['member-2:click']();
assert.ok(container.innerHTML.includes('value="2028-02" selected'));
assert.match(container.innerHTML,/data-calendar-day="2028-02-29" aria-pressed="true"/);
ctx.window.CodeWikiBirthdays.getMembers=()=>[];
api.render(container);
assert.ok(container.innerHTML.includes('공개된 생일이 아직 없습니다.'));
assert.ok(!container.innerHTML.includes('<strong>김테스트</strong>'));
listeners['#scheduleBirthdays:click']();
assert.match(container.innerHTML,/id="scheduleBirthdays" aria-pressed="false"/);
assert.ok(!container.innerHTML.includes('id="birthdayDirectoryTitle"'));

// Daily lesson summaries from js/lesson-days.js automatically appear in calendar, list, and detail views.
const lessonCtx={window:{WIKI_DOCS:{},WIKI_CATEGORIES:[],WIKI_DOC_REDIRECTS:{},WIKI_DOC_REDIRECT_TABS:{},addEventListener(){}}};
for(const name of ['data','class-notes','lesson-days','schedule-data','schedule-courses','schedule'])vm.runInNewContext(fs.readFileSync(`js/${name}.js`,'utf8'),lessonCtx);
const lessonNodes=new Map(),lessonListeners={};
const lessonNode=id=>lessonNodes.get(id)||(lessonNodes.set(id,{addEventListener(type,fn){lessonListeners[id+':'+type]=fn;},focus(){}}),lessonNodes.get(id));
const lessonContainer={innerHTML:'',querySelector:lessonNode,querySelectorAll(selector){
  if(selector==='[data-calendar-day]')return [...this.innerHTML.matchAll(/data-calendar-day="([\d-]+)"/g)].map(([,date])=>({dataset:{calendarDay:date},addEventListener(type,fn){lessonListeners['day-'+date+':'+type]=fn;}}));
  if(selector==='[data-schedule-view]')return ['calendar','list'].map(view=>({dataset:{scheduleView:view},addEventListener(type,fn){lessonListeners['view-'+view+':'+type]=fn;}}));
  return [];
},scrollIntoView(){}};
lessonCtx.window.CodeWikiSchedule.render(lessonContainer);
const lessonsByMonth=new Map();
for(const day of lessonCtx.window.WIKI_LESSON_DAYS){
  const ym=day.date.slice(0,7);
  if(!lessonsByMonth.has(ym))lessonsByMonth.set(ym,[]);
  lessonsByMonth.get(ym).push(day);
}
const dec15=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-15');
assert.match(dec15.scheduleSummary,/BC405.*WRITE.*SELECT-OPTIONS.*TABBED BLOCK.*F1\/F4.*MODIF ID/);
assert.ok(dec15.topics.some(title=>title.includes('COMMENT FOR FIELD')));
assert.ok(dec15.topics.some(title=>title.includes('AT SELECTION-SCREEN OUTPUT')));
const dec16=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-16');
assert.match(dec16.scheduleSummary,/BC410.*F4 Help.*BC405.*PUSHBUTTON.*CREATE OBJECT.*ALV Grid/);
for (const term of ['PROCESS ON VALUE-REQUEST','SSCRFIELDS-UCOMM','Control Area','SET_TABLE_FOR_FIRST_DISPLAY']) {
  assert.ok(dec16.topics.some(title=>title.includes(term)), term);
}
const dec17=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-17');
for (const term of ['ALV Design', 'Layout Variant', 'Sort']) {
  assert.ok(dec17.scheduleSummary.includes(term), term);
}
for (const term of ['EXCP_FNAME', 'IT_SORT', 'CTAB_FNAME', 'IT_TOOLBAR_EXCLUDING']) {
  assert.ok(dec17.topics.some(title=>title.includes(term)), term);
}
const dec21=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-21');
assert.match(dec21.scheduleSummary,/BC405.*Field Catalog.*LVC_FIELDCATALOG_MERGE.*HOTSPOT_CLICK/);
assert.deepEqual(Array.from(dec21.topics), ['Field Catalog 직접 만들기', 'Global Structure로 Field Catalog 만들기', 'NAME 클릭 처리하기']);
const dec22=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-22');
assert.match(dec22.scheduleSummary,/BC405 Unit 5.*C01 Include.*SET HANDLER.*O01.*DOUBLE_CLICK.*HOTSPOT_CLICK.*TOOLBAR.*USER_COMMAND.*BUTTON_CLICK/);
assert.deepEqual(Array.from(dec22.topics), [
  'ALV Event Handler로 DOUBLE_CLICK과 HOTSPOT_CLICK 처리하기',
  'ALV Toolbar에 Button 추가하기',
  'ALV List에 Button 넣기'
]);
const dec23=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-23');
assert.equal(entries.get(dec23.date).title,'BC405/BC410');
assert.match(dec23.scheduleSummary,/BC405 Unit 5.*ALV Grid Method.*Context Menu.*SE41.*Unit 7.*FOR ALL ENTRIES.*SORT.*DELETE ADJACENT DUPLICATES/);
assert.deepEqual(Array.from(dec23.topics), [
  'ALV Grid Method · 현재 Cell과 선택한 Cell·행 구분하기',
  'Context Menu · 마우스 오른쪽 버튼으로 메뉴 열기',
  'FOR ALL ENTRIES · GT_SPFLI로 SFLIGHT 조회하기'
]);
const dec24=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-24');
assert.match(dec24.scheduleSummary,/BC405.*SUBMIT.*SHDB.*BC414.*Database Updates with ABAP Open SQL.*ACCEPTING DUPLICATE KEYS/);
assert.deepEqual(Array.from(lessonCtx.window.WIKI_DOCS[dec24.docId].sourceTopics),['bc405-08','bc414-01']);
const dec28=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-28');
assert.equal(entries.get(dec28.date).title,'BC414');
assert.match(dec28.scheduleSummary,/BC414 Unit 1.*UPDATE.*MODIFY.*DELETE.*SY-SUBRC.*SY-DBCNT/);
const dec29=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-29');
assert.equal(entries.get(dec29.date).title,'BC414');
assert.match(dec29.scheduleSummary,/New Syntax.*VALUE #\( \)/);
const dec30=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-30');
assert.equal(entries.get(dec30.date).title,'BC401');
assert.match(dec30.scheduleSummary,/BC414 Unit 6.*SNRO.*BC401 Unit 2.*CREATE OBJECT.*Functional Method.*READ-ONLY/);
const dec31=lessonsByMonth.get('2026-12').find(day=>day.date==='2026-12-31');
assert.equal(entries.get(dec31.date).title,'BC401');
assert.match(dec31.scheduleSummary,/BC401 Unit 2.*CONSTRUCTOR.*CLASS_CONSTRUCTOR.*Self Reference.*Unit 3.*Inheritance.*PROTECTED SECTION/);
for(const [ym,monthDays] of lessonsByMonth){
  lessonListeners['#scheduleMonth:change']({target:{value:ym}});
  lessonListeners['view-calendar:click']();
  assert.ok(lessonContainer.innerHTML.includes(`수업 정리 ${monthDays.length}일`),`${ym} summary should report ${monthDays.length} recorded lesson days`);
  for(const day of monthDays){
    assert.ok(day.scheduleSummary && day.scheduleSummary.length>10,`lesson ${day.date} must expose a concise scheduleSummary`);
    assert.ok(Array.isArray(day.topics)&&day.topics.length>0,`lesson ${day.date} must expose non-empty topics`);
    const cellMatch=lessonContainer.innerHTML.match(new RegExp(`<button\\b[^>]*data-calendar-day="${day.date}"[^>]*>[\\s\\S]*?</button>`));
    assert.ok(cellMatch && cellMatch[0].includes('schedule-lesson-summary') && cellMatch[0].includes(day.scheduleSummary),`calendar cell ${day.date} must show its daily lesson summary`);
    lessonListeners['day-'+day.date+':click']();
    const detailMatch=lessonContainer.innerHTML.match(/<div id="scheduleDetailPanel">([\s\S]*?)<\/div>\s*<\/div>\s*<details/);
    assert.ok(detailMatch && detailMatch[1].includes('수업 내용 정리'),`detail panel for ${day.date} must show 수업 내용 정리`);
    assert.ok(detailMatch[1].includes(day.scheduleSummary),`detail panel for ${day.date} must show scheduleSummary`);
    assert.ok(detailMatch[1].includes(`href="#doc/lesson-${day.date}" data-doc="lesson-${day.date}"`),`lesson ${day.date} must support native links and shared wiki navigation`);
    assert.ok(detailMatch[1].includes(day.topics[0]),`detail panel for ${day.date} must list daily lesson topics`);
    if(day===dec24) assert.match(detailMatch[1],/href="#doc\/bc414-textbook" data-doc="abap-textbook" data-doc-tab="bc414"/);
  }
  lessonListeners['view-list:click']();
  for(const day of monthDays){
    assert.ok(lessonContainer.innerHTML.includes(day.scheduleSummary),`list view must show daily lesson summary for ${day.date}`);
  }
}
lessonListeners['#scheduleMonth:change']({target:{value:'2026-11'}});
lessonListeners['view-calendar:click']();
lessonListeners['day-2026-11-27:click']();
const offDetail=lessonContainer.innerHTML.match(/<div id="scheduleDetailPanel">([\s\S]*?)<\/div>\s*<\/div>\s*<details/);
assert.ok(offDetail && !offDetail[1].includes('schedule-lesson-card'),'days without lessons must not render a lesson summary card');
// Future lesson entries without explicit scheduleSummary fall back to section titles and escape HTML.
lessonCtx.window.WIKI_DOCS['lesson-2027-03-02']={id:'lesson-2027-03-02',title:'2027-03-02 (화)',sections:[{title:'<Dynpro> 기본 흐름'},{title:'필기와 참고 자료'}]};
lessonListeners['#scheduleMonth:change']({target:{value:'2027-03'}});
lessonListeners['view-calendar:click']();
lessonListeners['day-2027-03-02:click']();
assert.ok(lessonContainer.innerHTML.includes('&lt;Dynpro&gt; 기본 흐름'),'fallback lesson summary must escape HTML and ignore reference sections');
assert.ok(!lessonContainer.innerHTML.includes('<Dynpro>'),'raw HTML must never be injected in schedule lesson summaries');
console.log('PASS: 193 source dates, course labels, daily lesson summaries in calendar/list/detail, 13 closures, 4 assessments, 8 source milestones + derived 80% date, calendar/list/jump, year boundaries, phase ranges and birthday filters');
