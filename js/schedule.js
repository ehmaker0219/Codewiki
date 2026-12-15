(() => {
  const data = window.WIKI_SCHEDULE;
  const labels = {ui:'UI 수업', abap:'ABAP 수업', project:'프로젝트·행사', assessment:'평가', holiday:'휴강'};
  const cakeIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21h16v-9H4zM3 21h18M4 15c2 3 4-3 6 0s4-3 6 0 4 0 4 0M8 12V8m4 4V7m4 5V8M8 5V3m4 1V2m4 3V3"/></svg>';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dateKey = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const localDate = key => new Date(key+'T12:00:00');
  const dateFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
  const today = () => dateFormatter.format(new Date());
  const weekdays = ['일','월','화','수','목','금','토'];
  const isPouEntry = entry => Boolean(entry && /^(POU[1-4]|RAP POU)$/.test(entry.title));
  // Derived from the imported schedule; never alter source dates or claim
  // attendance-based eligibility. Every scheduled teaching day has equal weight.
  const teachingDatesCache = new WeakMap();
  function teachingDates(schedule) {
    if (schedule && typeof schedule === 'object') {
      const cached = teachingDatesCache.get(schedule);
      if (cached && cached.entries === schedule.entries && cached.start === schedule.start && cached.end === schedule.end) return cached.dates;
    }
    const dates = [...new Set(schedule.entries.filter(entry=>
      entry.date>=schedule.start && entry.date<=schedule.end &&
      entry.kind!=='holiday' && !entry.isBreak &&
      ![0,6].includes(localDate(entry.date).getDay())
    ).map(entry=>entry.date))].sort();
    if (schedule && typeof schedule === 'object') {
      teachingDatesCache.set(schedule, { entries: schedule.entries, start: schedule.start, end: schedule.end, dates });
    }
    return dates;
  }
  function completionAt80(schedule) {
    const dates=teachingDates(schedule);
    if(!dates.length) return null;
    const completedDays=Math.ceil(dates.length*0.8);
    return {date:dates[completedDays-1],title:'80% 수료 시점 (수업일 기준)',completedDays,totalDays:dates.length};
  }
  function progressAt(schedule, referenceDate = today()) {
    const dates=teachingDates(schedule);
    if(!dates.length) return null;
    const totalDays=dates.length;
    const completedDays=dates.filter(d=>d<=referenceDate).length;
    const remainingDays=totalDays-completedDays;
    const elapsedTenths=Math.round((completedDays/totalDays)*1000);
    const elapsedPercent=elapsedTenths/10;
    const remainingPercent=(1000-elapsedTenths)/10;
    const isTeachingDay=dates.includes(referenceDate);
    const status=referenceDate<schedule.start?'before':referenceDate>schedule.end?'after':'ongoing';
    return {
      date:referenceDate,
      completedDays,
      remainingDays,
      totalDays,
      elapsedPercent,
      remainingPercent,
      isTeachingDay,
      status
    };
  }
  const completion=completionAt80(data);
  const scheduleEntries=data.entries.map(entry=>({
    ...entry,
    courseInfo: window.CodeWikiScheduleCourses.describe(entry.title),
    milestones: entry.date===completion?.date ? [...entry.milestones,completion.title] : entry.milestones
  }));
  const milestones=[...data.milestones,...(completion?[completion]:[])].sort((a,b)=>a.date.localeCompare(b.date));
  const baseMonths = [];
  for (let date=localDate(data.start.slice(0,7)+'-01');dateKey(date).slice(0,7)<=data.end.slice(0,7);date.setMonth(date.getMonth()+1)) baseMonths.push(dateKey(date).slice(0,7));
  const byDate = new Map(scheduleEntries.map(entry=>[entry.date,entry]));
  const initialToday = today();
  let month = baseMonths.includes(initialToday.slice(0,7)) ? initialToday.slice(0,7) : initialToday<data.start ? baseMonths[0] : baseMonths[baseMonths.length-1];
  let selected = initialToday.startsWith(month) ? initialToday : month+'-01';
  let filter='all', view='calendar';
  let overviewOpen=true;
  let selectedBirthday='';
  let birthdayDayPicked=false;
  let container;
  const birthdayKey = person => JSON.stringify([person.full_name,person.month,person.day]);
  const birthdayMembers = () => window.CodeWikiBirthdays?.getMembers?.()||[];
  const birthdaysFor = key => (filter==='all'||filter==='birthday') ? window.CodeWikiBirthdays?.forDate(key)||[] : [];
  const birthdayBadges = key => birthdaysFor(key).map(b=>`<span class="schedule-birthday">🎂 ${esc(b.full_name)} 생일</span>`).join('');
  const ignoredLessonSections = new Set(['필기와 참고 자료','관련 문서','참고','참고 자료']);
  let lessonDayListRef = null, lessonDayMap = new Map();
  function lessonMetaFor(key) {
    const list = window.WIKI_LESSON_DAYS;
    if (!Array.isArray(list)) return null;
    if (list !== lessonDayListRef) {
      lessonDayListRef = list;
      lessonDayMap = new Map();
      for (const item of list) if (item?.date) lessonDayMap.set(item.date, item);
    }
    return lessonDayMap.get(key) || null;
  }
  function lessonFor(key) {
    const docId='lesson-'+key;
    const doc=window.WIKI_DOCS?.[docId];
    const dayMeta=lessonMetaFor(key);
    if(!doc && !dayMeta) return null;
    const docTopics=(doc?.sections||[]).map(s=>s?.title).filter(title=>title && !ignoredLessonSections.has(title));
    const metaTopics=Array.isArray(dayMeta?.topics)?dayMeta.topics.filter(title=>title && !ignoredLessonSections.has(title)):[];
    const topics=docTopics.length?docTopics:metaTopics;
    const summary=String(doc?.scheduleSummary||dayMeta?.scheduleSummary||topics.slice(0,4).join(' · ')||'').trim();
    return {docId:doc?.id||dayMeta?.docId||docId, title:doc?.title||dayMeta?.title||fullDate(key), summary, topics};
  }
  function lessonDetails(lesson) {
    if(!lesson) return '';
    const topicList=lesson.topics.length
      ? `<ul class="schedule-lesson-topics">${lesson.topics.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`
      : '';
    return `<section class="schedule-lesson-card" aria-label="이날 배운 수업 내용 정리">
      <div class="schedule-lesson-head"><h4>수업 내용 정리</h4>${lesson.topics.length?`<span class="schedule-lesson-count">${lesson.topics.length}개 주제</span>`:''}</div>
      ${lesson.summary?`<p class="schedule-lesson-overview">${esc(lesson.summary)}</p>`:''}
      ${topicList}
      <a class="schedule-note-link" href="#doc/${esc(lesson.docId)}" data-schedule-doc="${esc(lesson.docId)}">이날 수업 필기 전체 보기 →</a>
    </section>`;
  }
  const matches = entry => Boolean(entry && (filter==='all' || entry.kind===filter));
  const monthEntries = () => scheduleEntries.filter(entry=>entry.date.startsWith(month) && matches(entry));
  const phaseFor = entry => data.phases.find(phase=>phase.id===entry?.phaseId);
  const fullDate = key => `${key.replaceAll('-','.')} (${weekdays[localDate(key).getDay()]})`;
  const monthTitle = key => `${key.slice(0,4)}년 ${Number(key.slice(5))}월`;
  function viewMonths() {
    const start=month<baseMonths[0]?month:baseMonths[0];
    const end=month>baseMonths[baseMonths.length-1]?month:baseMonths[baseMonths.length-1];
    const list=[];
    for(let date=localDate(start+'-01');dateKey(date).slice(0,7)<=end;date.setMonth(date.getMonth()+1)) list.push(dateKey(date).slice(0,7));
    return list;
  }
  function birthdayDate(person) {
    const suffix=`${String(person.month).padStart(2,'0')}-${String(person.day).padStart(2,'0')}`;
    const valid=key=>dateKey(localDate(key))===key;
    const candidates=baseMonths.filter(m=>Number(m.slice(5))===person.month).map(m=>`${m}-${String(person.day).padStart(2,'0')}`).filter(valid);
    const inRange=candidates.find(key=>key.slice(0,4)===month.slice(0,4))||candidates[0];
    if(inRange) return inRange;
    // Birthdays outside the course months remain reachable; leap days use the next leap year.
    let year=Number(month.slice(0,4));
    while(!valid(`${year}-${suffix}`)) year++;
    return `${year}-${suffix}`;
  }
  function monthCells(key) {
    const first=localDate(key+'-01');
    const count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
    const size=Math.ceil((first.getDay()+count)/7)*7;
    return Array.from({length:size},(_,i)=>{
      const day=i-first.getDay()+1;
      return day<1 || day>count ? null : `${key}-${String(day).padStart(2,'0')}`;
    });
  }
  function eventBadge(entry) {
    const pou = isPouEntry(entry);
    return `<span class="schedule-event kind-${entry.kind}${pou?' is-pou':''}">${pou?'<span class="schedule-pou-pill">POU 주간</span>':''}${esc(entry.title)}${entry.courseInfo ? `<small class="schedule-course-area">${esc(entry.courseInfo.area)}</small>` : ''}</span>`;
  }
  function progressBanner(progress) {
    if (!progress) return '';
    const pct = progress.elapsedPercent.toFixed(1);
    const remPct = progress.remainingPercent.toFixed(1);
    const statusBadge = progress.status === 'before'
      ? '개강 전'
      : progress.status === 'after'
        ? '교육 종료'
        : progress.isTeachingDay
          ? '수업일 기준'
          : '수업일 기준 · 비수업일';
    const headline = progress.status === 'before'
      ? `개강 전 · 전체 ${progress.totalDays}수업일 남음 (종료까지 ${remPct}%)`
      : progress.status === 'after'
        ? `전체 ${progress.totalDays}일 완료 (${pct}%) · 교육 종료`
        : `${progress.totalDays}일 중 ${progress.isTeachingDay ? `${progress.completedDays}일차` : `${progress.completedDays}일 완료`} (${pct}%) · 종료까지 ${progress.remainingDays}일 (${remPct}%) 남음`;
    const to80Days = completion ? Math.max(0, completion.completedDays - progress.completedDays) : 0;
    const subCopy = progress.status === 'after'
      ? `종료일 ${fullDate(data.end)} · 주말·휴강 제외`
      : `오늘 ${fullDate(progress.date)} · 종료일 ${fullDate(data.end)}${completion && to80Days > 0 ? ` · 80% 수료까지 ${to80Days}수업일 남음` : completion && progress.completedDays >= completion.completedDays ? ' · 80% 수료 시점 도달' : ''}`;
    return `<section class="schedule-progress" aria-label="오늘 수업일 기준 진행률">
      <span class="schedule-progress-mark" aria-hidden="true">${pct}%</span>
      <div class="schedule-progress-copy">
        <strong>오늘 진행률 <small>${statusBadge}</small></strong>
        <span>${headline}</span>
        <div class="schedule-progress-bar" role="progressbar" aria-label="전체 수업일 대비 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
          <span class="schedule-progress-fill" style="width:${pct}%"></span>
          <span class="schedule-progress-target" title="80% 수료 시점" aria-hidden="true"></span>
        </div>
        <small>${subCopy}</small>
      </div>
    </section>`;
  }
  function courseDetails(entry, phase) {
    const info=entry.courseInfo;
    if (!info) return '';
    if (!info.courses.length) {
      return `<p class="schedule-course-description">${esc(phase.name)} 과정에 편성된 아카데미 실습입니다.</p>`;
    }
    return `<div class="schedule-course-details"><p class="schedule-course-field">${esc(info.area)}</p>
      ${info.cloud ? '<p>SAP 공식 과정의 실습 환경은 SAP BTP, ABAP environment입니다.</p>' : ''}
      ${info.rap ? '<p>교육 일정표에서 RAP 수업으로 편성한 날짜입니다.</p>' : ''}
      ${info.courses.map(course=>`<section class="schedule-course"><h4>${esc(course.code)} · ${esc(course.title)}</h4>
        <p>${esc(course.summary)}</p><div class="schedule-course-links">
        <a href="${esc(course.source)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(course.code)} SAP 과정 자료 (새 탭)">SAP 과정 자료 ↗</a>
        ${course.textbook ? `<a href="#doc/${course.textbook}-textbook" data-doc="abap-textbook" data-doc-tab="${course.textbook}">${esc(course.code)} 교재 목차 →</a>` : ''}
        </div></section>`).join('')}</div>`;
  }
  function dayButton(key, currentDate) {
    if (!key) return '<div class="schedule-day empty" aria-hidden="true"></div>';
    const entry=byDate.get(key), visible=matches(entry), day=localDate(key).getDay(), isToday=key===currentDate;
    const pou=visible && isPouEntry(entry);
    const lesson=visible?lessonFor(key):null;
    const heading=(entry ? entry.title : day===0 || day===6 ? '주말' : '등록 일정 없음')+(pou ? ' · POU 주간' : '')+(visible && entry.courseInfo ? ' · '+entry.courseInfo.area : '')+(lesson?.summary ? ' · 수업 정리: '+lesson.summary : '')+birthdaysFor(key).map(b=>' · '+b.full_name+' 생일').join('');
    const badge=visible ? eventBadge(entry)+(lesson?.summary?`<span class="schedule-lesson-summary" title="${esc(lesson.summary)}">${esc(lesson.summary)}</span>`:'')+entry.milestones.map(m=>`<span class="schedule-milestone${m===completion?.title?' schedule-completion-badge':''}">${esc(m)}</span>`).join('') : '';
    return `<button type="button" class="schedule-day ${selected===key?'selected':''} ${isToday?'today':''} ${pou?'is-pou':''} ${lesson?'has-lesson':''} ${day===0?'sunday':day===6?'saturday':''}" data-calendar-day="${key}" aria-pressed="${selected===key}" aria-label="${esc(fullDate(key)+' · '+heading+(entry?.milestones.length?' · '+entry.milestones.join(', '):''))}" ${isToday?'aria-current="date"':''}>
      <span class="schedule-date-number">${Number(key.slice(-2))}${isToday?'<small>오늘</small>':''}</span>${badge}${birthdayBadges(key)}</button>`;
  }
  function detail() {
    if(filter==='birthday') return birthdayDirectory();
    const entry=byDate.get(selected), phase=phaseFor(entry);
    const lesson=lessonFor(selected);
    return `<section class="schedule-detail" aria-labelledby="scheduleDetailTitle" aria-live="polite">
      <p class="schedule-eyebrow">선택한 날짜</p><h2 id="scheduleDetailTitle">${fullDate(selected)}</h2>
      ${!matches(entry) ? `<p class="schedule-empty">${entry?'선택한 분류의 일정이 없습니다.':selected<data.start||selected>data.end?'교육기간 밖의 날짜입니다.':[0,6].includes(localDate(selected).getDay())?'주말 · 등록된 교육 일정이 없습니다.':'등록된 교육 일정이 없습니다.'}</p>${!entry&&lesson?lessonDetails(lesson):''}` : `
        <div class="schedule-detail-badges"><span class="schedule-kind kind-${entry.kind}">${labels[entry.kind]}</span>${isPouEntry(entry)?'<span class="schedule-pou-tag">POU 주간</span>':''}</div><h3>${esc(entry.title)}</h3>
        <dl><dt>시간</dt><dd>${entry.kind==='holiday'?'수업 없음':data.hours}</dd>
        ${phase?`<dt>교육 단계</dt><dd>${esc(phase.name)}</dd>`:''}<dt>교육 주차</dt><dd>${entry.week}주차</dd></dl>
        ${lessonDetails(lesson)}
        ${courseDetails(entry, phase)}
        ${entry.isBreak?'<p>BREAK · 수업 없는 날</p>':''}${entry.holiday?`<p>${esc(entry.holiday)} · 원본 휴강 일정</p>`:''}
        ${entry.milestones.length?`<div class="schedule-detail-milestones">${entry.milestones.map(m=>`<p>${esc(m)}</p>`).join('')}</div>`:''}
        ${selected===completion?.date?`<p class="schedule-completion-detail">교육 ${completion.totalDays}일 중 ${completion.completedDays}일째 수업 종료 시점입니다. 주말·휴강일을 제외하고 평가·프로젝트·행사를 포함한 일정 기준 예상일입니다.</p>`:''}
        `}
      ${birthdaysFor(selected).length?`<div class="schedule-birthday-detail"><h3>우리 반 생일</h3>${birthdaysFor(selected).map(b=>`<p>🎂 ${esc(b.full_name)} · ${Number(selected.slice(5,7))}월 ${Number(selected.slice(8))}일</p>`).join('')}</div>`:''}
    </section>`;
  }
  function birthdayDirectory() {
    const people=birthdayMembers();
    const person=people.find(p=>birthdayKey(p)===selectedBirthday);
    const dayMatches=birthdayDayPicked?birthdaysFor(selected):[];
    const status=window.CodeWikiBirthdays?.getStatus();
    const classes=window.CodeWikiBirthdays?.getClasses?.()||[],className=window.CodeWikiBirthdays?.getClassName?.()||'';
    const detailHtml=dayMatches.length>1
      ? `<strong>${fullDate(selected)}</strong>${dayMatches.map(b=>`<p>🎂 ${esc(b.full_name)} · ${b.month}월 ${b.day}일</p>`).join('')}`
      : person
        ? `<strong>${esc(person.full_name)}</strong><p>🎂 ${person.month}월 ${person.day}일</p>`
        : birthdayDayPicked
          ? `<strong>${fullDate(selected)}</strong><p>이 날짜에 공개된 생일이 없습니다.</p>`
          : people.length?'<p>이름을 선택하면 생일이 표시됩니다.</p>':'';
    return `<section class="schedule-detail birthday-directory" aria-labelledby="birthdayDirectoryTitle">
      <p class="schedule-eyebrow">가나다순 · ${people.length}명</p><h2 id="birthdayDirectoryTitle">우리 반 생일</h2>
      ${classes.length?`<label class="birthday-class-label">반 선택<select id="birthdayClass">${classes.map(name=>`<option value="${esc(name)}" ${name===className?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`:''}
      ${people.length?`<div class="birthday-member-list" role="group" aria-label="반 회원 이름">${people.map((p,i)=>`<button type="button" data-birthday-member="${i}" aria-pressed="${birthdayKey(p)===selectedBirthday}" aria-controls="birthdayMemberDetail">${esc(p.full_name)}</button>`).join('')}</div>`:
        `<p class="birthday-directory-empty">${status==='loading'?'이름을 불러오는 중…':status==='error'?'이름을 불러오지 못했습니다. 아래의 다시 시도를 눌러 주세요.':'공개된 생일이 아직 없습니다.'}</p>`}
      <div id="birthdayMemberDetail" class="birthday-member-detail" aria-live="polite">${detailHtml}</div>
    </section>`;
  }
  function render() {
    const currentDate = today();
    const progress = progressAt(data, currentDate);
    const months=viewMonths();
    const entries=monthEntries(), index=months.indexOf(month);
    const birthdayStatus=window.CodeWikiBirthdays?.getStatus();
    const birthdayMessage=birthdayStatus==='error'?'반 생일을 불러오지 못했습니다. <button type="button" id="retryBirthdays" class="toss-chip-btn">다시 시도</button>':birthdayStatus==='loading'?'반 생일을 불러오는 중…':'';
    const cells=monthCells(month);
    const listDates=cells.filter(key=>key && (matches(byDate.get(key)) || birthdaysFor(key).length));
    const active=entries.filter(e=>e.kind!=='holiday').length, off=entries.filter(e=>e.kind==='holiday').length;
    const notedDays=entries.filter(e=>Boolean(lessonFor(e.date))).length;
    const isScheduleVisible=()=>{
      if(typeof document!=='undefined'&&typeof document.getElementById==='function'){
        const shell=document.getElementById('appShell');
        if(shell&&['study-hidden','map-hidden','mentoring-hidden','object-game-hidden','members-hidden','foundation-hidden','fi-study-hidden','planner-hidden','board-mode-shell'].some(cls=>shell.classList?.contains?.(cls)))return false;
      }
      const hash=typeof window!=='undefined'?window.location?.hash:'';
      if(hash&&hash!=='#doc/education-schedule'&&hash!=='#education-schedule')return false;
      return true;
    };
    if(isScheduleVisible())window.CodeWikiApp?.setPageTitle?.(filter==='birthday'?'교육 일정 · 우리 반 생일':'교육 일정');
    container.innerHTML=`<header class="schedule-header"><div><p class="schedule-eyebrow">SAP CODE 아카데미 2기</p><h1 class="article-main-title">교육 일정</h1><p>${data.start.replaceAll('-','.')} – ${data.end.replaceAll('-','.')} <span>월–금 ${data.hours}</span></p></div><div class="schedule-header-actions"><span class="schedule-revision">${data.revision.replaceAll('-','.')} 기준</span><div class="schedule-header-tools"><button type="button" id="scheduleBirthdays" aria-pressed="${filter==='birthday'}" aria-controls="scheduleDetailPanel">${cakeIcon}<span>우리 반 생일</span></button><div class="schedule-view-controls" role="group" aria-label="일정 보기 방식"><button type="button" data-schedule-view="calendar" aria-pressed="${view==='calendar'}">달력</button><button type="button" data-schedule-view="list" aria-pressed="${view==='list'}">목록</button></div></div></div></header>
      ${(progress||completion)?`<div class="schedule-summary-strip">${progressBanner(progress)}${completion?`<button type="button" class="schedule-completion" data-schedule-jump="${completion.date}" aria-label="80% 수료 시점 ${fullDate(completion.date)} 일정 보기"><span class="schedule-completion-mark" aria-hidden="true">80%</span><span class="schedule-completion-copy"><strong>80% 수료 시점 <small>수업일 기준 예상</small></strong><span><time datetime="${completion.date}">${fullDate(completion.date)}</time> · ${completion.totalDays}일 중 ${completion.completedDays}일째 종료</span><small>주말·휴강 제외 · 평가·프로젝트·행사 포함</small></span><span class="schedule-completion-link" aria-hidden="true">일정 보기 →</span></button>`:''}</div>`:''}
      <div class="schedule-controls"><button type="button" id="scheduleToday" ${!baseMonths.includes(currentDate.slice(0,7))?'disabled title="오늘은 교육기간 밖입니다."':''}>오늘</button><div class="schedule-month-controls"><button type="button" data-month-step="-1" aria-label="이전 달" ${index===0?'disabled':''}>‹</button><label class="visually-hidden" for="scheduleMonth">월 선택</label><select id="scheduleMonth">${months.map(m=>`<option value="${m}" ${m===month?'selected':''}>${monthTitle(m)}</option>`).join('')}</select><button type="button" data-month-step="1" aria-label="다음 달" ${index===months.length-1?'disabled':''}>›</button></div>
      <div class="schedule-view-controls"><label class="visually-hidden" for="scheduleFilter">일정 분류</label><select id="scheduleFilter"><option value="all">전체 일정</option>${Object.entries(labels).map(([key,label])=>`<option value="${key}" ${filter===key?'selected':''}>${label}</option>`).join('')}<option value="birthday" ${filter==='birthday'?'selected':''}>우리 반 생일</option></select></div></div>
      <div class="schedule-month-meta"><p id="scheduleMonthSummary" aria-live="polite">${monthTitle(month)} · 교육 ${active}일 · 휴강 ${off}일${notedDays?` · 수업 정리 ${notedDays}일`:''}${filter!=='all'?' · '+(filter==='birthday'?'우리 반 생일':labels[filter]):''}</p><div class="schedule-legend" aria-label="일정 색상 범례">${Object.entries(labels).map(([key,label])=>`<span><i class="kind-${key}" aria-hidden="true"></i>${label}</span>`).join('')}<span><i class="kind-pou" aria-hidden="true"></i>POU 주간</span></div></div>
      <div class="schedule-layout"><div class="schedule-main">
        ${view==='calendar'?`<div class="schedule-calendar" role="group" aria-label="${monthTitle(month)} 교육 일정"><div class="schedule-weekdays">${weekdays.map(d=>`<span>${d}</span>`).join('')}</div><div class="schedule-grid">${cells.map(key=>dayButton(key,currentDate)).join('')}</div></div>`:
          `<div class="schedule-list">${listDates.length?listDates.map(key=>{const e=byDate.get(key),pou=matches(e)&&isPouEntry(e),lesson=matches(e)?lessonFor(key):null,ms=matches(e)?esc(e.milestones.join(' · ')):'',ls=lesson?.summary?`<span class="schedule-list-lesson">${esc(lesson.summary)}</span>`:'',noteCell=ms&&ls?`${ms} ${ls}`:(ms||ls);return `<button type="button" class="schedule-list-item${selected===key?' selected':''}${pou?' is-pou':''}" data-calendar-day="${key}" aria-pressed="${selected===key}"><span>${fullDate(key)}</span><span>${matches(e)?eventBadge(e):''}${birthdayBadges(key)}</span><span>${noteCell}</span></button>`}).join(''):'<p class="schedule-empty">이번 달에는 선택한 분류의 일정이 없습니다.</p>'}</div>`}
        ${view==='calendar'&&!listDates.length?'<p class="schedule-empty">이번 달에는 선택한 분류의 일정이 없습니다.</p>':''}
      </div><div id="scheduleDetailPanel">${detail()}</div></div>
      <details class="schedule-overview"${overviewOpen?' open':''}><summary>전체 과정과 주요 일정</summary><div class="schedule-phase-grid">${data.phases.map(p=>`<section><h3>${esc(p.name)}</h3><p class="schedule-phase-period">${esc(p.period)}</p><p>${esc(p.description)}</p></section>`).join('')}</div><h2>주요 일정</h2><div class="schedule-key-dates">${milestones.map(m=>`<button type="button" data-schedule-jump="${m.date}"><time>${m.date.replaceAll('-','.')}</time><span>${esc(m.title)}</span></button>`).join('')}</div></details>
      ${birthdayMessage?`<p class="schedule-birthday-status">${birthdayMessage}</p>`:''}
      <footer class="schedule-footer"><p>${esc(data.note)}</p></footer>`;
    container.querySelector('.schedule-overview').addEventListener('toggle',e=>{if(e.target.isConnected)overviewOpen=e.target.open;});
    container.querySelector('#retryBirthdays')?.addEventListener('click',()=>window.CodeWikiBirthdays?.refresh({ force: true }));
    container.querySelector('#birthdayClass')?.addEventListener('change',e=>{selectedBirthday='';birthdayDayPicked=false;window.CodeWikiBirthdays?.setClass(e.target.value);container.querySelector('#birthdayClass')?.focus();});
    container.querySelector('#scheduleBirthdays').addEventListener('click',()=>{
      filter=filter==='birthday'?'all':'birthday';
      birthdayDayPicked=false;
      selected=(filter==='birthday'?monthCells(month).find(key=>key&&birthdaysFor(key).length):monthEntries()[0]?.date)||month+'-01';
      render();container.querySelector('#scheduleBirthdays').focus();
      if(filter==='birthday'&&window.matchMedia?.('(max-width:1150px)').matches)container.querySelector('#scheduleDetailPanel')?.scrollIntoView?.({behavior:'smooth',block:'start'});
    });
    container.querySelectorAll('[data-birthday-member]').forEach(b=>b.addEventListener('click',()=>{
      const person=birthdayMembers()[Number(b.dataset.birthdayMember)];
      if(!person) return;
      selectedBirthday=birthdayKey(person);
      birthdayDayPicked=false;
      selected=birthdayDate(person);month=selected.slice(0,7);view='calendar';render();
      const day=container.querySelector(`[data-calendar-day="${selected}"]`);
      day?.focus();day?.scrollIntoView?.({block:'nearest',inline:'nearest'});
    }));
    container.querySelectorAll('[data-month-step]').forEach(b=>b.addEventListener('click',()=>changeMonth(months[index+Number(b.dataset.monthStep)])));
    container.querySelector('#scheduleMonth').addEventListener('change',e=>changeMonth(e.target.value));
    container.querySelector('#scheduleFilter').addEventListener('change',e=>{filter=e.target.value;birthdayDayPicked=false;selected=(filter==='birthday'?monthCells(month).find(key=>key&&birthdaysFor(key).length):monthEntries()[0]?.date)||month+'-01';render();container.querySelector('#scheduleFilter').focus();});
    container.querySelector('#scheduleToday').addEventListener('click',()=>{month=today().slice(0,7);selected=today();filter='all';birthdayDayPicked=false;render();container.querySelector('#scheduleToday').focus();});
    container.querySelectorAll('[data-schedule-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.scheduleView;render();container.querySelector(`[data-schedule-view="${view}"]`).focus();}));
    container.querySelectorAll('[data-calendar-day]').forEach(b=>b.addEventListener('click',()=>{
      selected=b.dataset.calendarDay;
      if(filter==='birthday'){
        const onDay=birthdaysFor(selected);
        birthdayDayPicked=true;
        selectedBirthday=onDay[0]?birthdayKey(onDay[0]):'';
      }
      render();container.querySelector(`[data-calendar-day="${selected}"]`)?.focus();
    }));
    container.querySelectorAll('[data-schedule-jump]').forEach(b=>b.addEventListener('click',()=>{month=b.dataset.scheduleJump.slice(0,7);selected=b.dataset.scheduleJump;filter='all';birthdayDayPicked=false;render();container.querySelector(`[data-calendar-day="${selected}"]`)?.focus();container.scrollIntoView({behavior:'smooth',block:'start'});}));
    container.querySelectorAll('[data-schedule-doc]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();window.CodeWikiApp.openDoc(a.dataset.scheduleDoc);}));
  }
  function changeMonth(next) {
    if(!next || (!viewMonths().includes(next) && !baseMonths.includes(next))) return;
    month=next;
    birthdayDayPicked=false;
    selected=(filter==='birthday'?monthCells(month).find(key=>key&&birthdaysFor(key).length):monthEntries()[0]?.date)||month+'-01';
    render();container.querySelector('#scheduleMonth').focus();
  }
  window.addEventListener('cw-birthdays-change',()=>{if(container?.querySelector('#scheduleMonth'))render();});
  window.CodeWikiSchedule={render(target){container=target;render();},monthCells,months:baseMonths,completionAt80,progressAt,isPouEntry};
  window.WIKI_DOCS['education-schedule']={id:'education-schedule',track:'abap',title:'교육 일정',subtitle:data.period,summary:`수업·평가·프로젝트·휴강을 월별로 확인합니다.${completion?` 수업일 기준 80% 수료 시점은 ${fullDate(completion.date)}, ${completion.totalDays}일 중 ${completion.completedDays}일째 종료 시점입니다.`:''}`,aliases:['교육 일정','캘린더','80% 수료 시점'],isCalendar:true,sections:[],tcodes:[],specs:{}};
})();
