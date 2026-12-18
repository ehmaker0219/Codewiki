const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const flush = () => new Promise(resolve => setImmediate(resolve));
const docs = { window: { addEventListener() {} } };
for (const name of ['data', 'class-notes', 'exam-reviews', 'error-guide', 'textbook', 'schedule-data', 'schedule-courses', 'schedule']) {
  vm.runInNewContext(fs.readFileSync('js/' + name + '.js', 'utf8'), docs);
}

async function main() {
  const docId = 'abap-thinking-flow';
  const dom = { id: docId, tab: 'data-calculation', mode: null, feature: '' };
  const records = [], winEvents = {}, docEvents = {}, timers = new Map();
  let token = 'token-a', visit = () => ({}), now = 0, timerId = 0, observer;
  const shell = { classList: { contains: k => k === dom.feature } };
  const document = { hidden: false, getElementById: id => id === 'appShell' ? shell : null,
    addEventListener: (name, fn) => { docEvents[name] = fn; } };
  const window = { WIKI_DOCS: docs.window.WIKI_DOCS, location: { hash: '#doc/' + docId },
    CodeWikiApp: { getCurrentDocView: () => ({id: dom.id, tabId: dom.tab, modeId: dom.mode}) },
    CodeWikiAuth: { getSessionToken: () => token, getSupabaseClient: () => ({rpc(name, args) {
      if (name !== 'cw_record_tab_visit') return Promise.resolve({data:{}});
      records.push({...args});return visit();
    }}) }, addEventListener: (name, fn) => { winEvents[name] = fn; } };
  const telemetry=fs.readFileSync('js/telemetry.js','utf8');
  const sql=fs.readFileSync('migrations/20261218-alv-tab-visits.sql','utf8');
  const featureKeys=src=>[...src.matchAll(/'(page:[a-z-]+)'/g)].map(m=>m[1]).sort();
  const pages=featureKeys(telemetry.split('const featurePages = [')[1].split('];')[0]);
  assert.deepEqual(featureKeys(sql.split('p_tab_key not in (')[1].split(')')[0]),pages,
    'the deployed visit allowlist must match the complete student feature catalog');
  vm.runInNewContext(telemetry,{window,document,navigator:{},AbortController,
    Date: class extends Date { static now() { return now; } },
    setTimeout: (fn,ms) => { timers.set(++timerId,{fn,ms});return timerId; }, clearTimeout: id => timers.delete(id),
    MutationObserver: class { constructor(fn){this.fire=fn;observer=this;} observe(el,options){assert.equal(el,shell);assert.equal(options.attributeFilter.join(','),'class');} disconnect(){this.off=true;} }
  });
  const tel=window.CodeWikiTelemetry;
  const user=(id,role='student',status='approved')=>({id,role,status});
  const ready=()=>winEvents['cw-workspace-ready']();
  const doc=(id,tabId,modeId)=>{dom.id=id;dom.tab=tabId;dom.mode=modeId;window.location.hash='#doc/'+id;tel.trackDocView(id,'private title',{tabId,modeId});};
  const keys=()=>records.map(r=>r.p_tab_key);
  tel.setUser(user('a','student','pending'));ready();doc(docId,dom.tab);assert.equal(records.length,0);
  tel.setUser(user('admin','admin'));ready();doc(docId,dom.tab);assert.equal(records.length,0);
  tel.setUser(user('a'));doc(docId,dom.tab);assert.equal(records.length,0,'initial rendering behind login gate is excluded');
  ready();await flush();
  assert.deepEqual(keys(),[docId+'/data-calculation'],'the starting sidebar tab is recorded without any in-article tab button');
  ready();doc(docId,dom.tab);await tel.syncNow(true);assert.equal(records.length,1,'mounts, polls and repeated ready events do not add visits');

  let resume;
  visit=()=>new Promise(resolve=>{resume=resolve;});
  doc(docId,'decision-tree');doc('abap-sql-guide','filter','classic');doc(docId,'decision-tree');
  assert.equal(keys().at(-1),docId+'/decision-tree');
  visit=()=>({});resume({});await flush();
  assert.deepEqual(keys().slice(-3),[docId+'/decision-tree','abap-sql-guide/classic/filter',docId+'/decision-tree']);
  assert.match(tel.tabVisitLabel('abap-sql-guide/classic/filter'),/구문법/);
  assert.equal(tel.tabVisitLabel('abap-sql-guide/unknown'),'');
  assert.equal(tel.tabVisitLabel('page:board'),'건의 게시판');
  const before=records.length;
  tel.trackDocView('unrecognized-private-text','private');tel.trackSearch('private search',0);tel.trackCodeCopy(docId);
  assert.equal(records.length,before);
  dom.feature='board-mode-shell';observer.fire();observer.fire();await flush();
  assert.equal(keys().at(-1),'page:board','the board can open without a hashchange');
  const onBoard=records.length;
  doc(docId,'decision-tree');await flush();
  assert.equal(records.length,onBoard,'a document rendered behind the board is not a visit');
  dom.feature='';observer.fire();await flush();
  assert.equal(keys().at(-1),docId+'/decision-tree','hiding the board records the document revealed underneath');
  dom.feature='study-hidden';window.location.hash='#study';observer.fire();await flush();
  assert.deepEqual(keys().slice(-3),['page:board',docId+'/decision-tree','page:study']);
  const feature=async (hash,cls)=>{
    window.location.hash=hash;
    const changed=dom.feature!==cls;
    dom.feature=cls;
    winEvents.hashchange();
    if(changed)observer.fire();
    await flush();
  };
  await feature('#planner','planner-hidden');
  await feature('#alv','alv-hidden');
  await feature('#alv','alv-hidden');
  await feature('#map','map-hidden');
  await feature('#screen-map','map-hidden');
  await feature('#fi','fi-study-hidden');
  await feature('#planner','planner-hidden');
  assert.deepEqual(keys().slice(-6),['page:planner','page:alv','page:map','page:screen-map','page:fi','page:planner']);
  assert.equal(tel.tabVisitLabel('page:planner'),'코드플래너');
  assert.equal(tel.tabVisitLabel('page:alv'),'ALV 만들기');
  assert.equal(tel.tabVisitLabel('page:alv/private'),'');
  assert.equal(tel.tabVisitLabel('page:fi'),'FI 공부');
  assert.equal(tel.tabVisitLabel('page:screen-map'),'Screen Program');
  // A rejected key cannot block the document that follows it.
  visit=()=>new Promise(resolve=>{resume=resolve;});
  await feature('#study','study-hidden');
  await feature('#planner','planner-hidden');
  dom.feature='';doc(docId,'decision-tree');
  visit=()=>({});resume({error:{code:'22023'}});await flush();
  assert.deepEqual(keys().slice(-3),['page:study','page:planner',docId+'/decision-tree']);
  document.hidden=true;docEvents.visibilitychange();dom.feature='';doc(docId,'selection-conditions');
  const hiddenCount=records.length;document.hidden=false;docEvents.visibilitychange();await flush();
  assert.equal(records.length,hiddenCount+1);assert.equal(keys().at(-1),docId+'/selection-conditions');
  document.hidden=true;dom.id='abap-sql-guide';dom.mode='practice';dom.tab='filter';
  window.location.hash='#doc/abap-sql-guide/practice';
  document.hidden=false;docEvents.visibilitychange();await flush();
  assert.equal(keys().at(-1),'abap-sql-guide/practice','the SQL widget does not inherit its previously selected section');

  // Timed-out navigation must not become a backdated visit under a later login.
  visit=()=>new Promise(()=>{});doc('abap-sql-guide','filter','classic');
  doc('education-schedule');
  const expired=records.length;
  [...timers.values()].find(t=>t.ms===12000).fn();await flush();now+=120000;
  visit=()=>({});await tel.syncNow(true);await flush();
  assert.deepEqual(keys().slice(expired),['education-schedule']);
  const oldObserver=observer;
  visit=()=>new Promise(resolve=>{resume=resolve;});doc(docId,'data-calculation');doc(docId,'decision-tree');
  token='token-b';tel.setUser(user('b'));assert.ok(oldObserver.off);
  dom.feature='map-hidden';window.location.hash='#map';visit=()=>({});ready();
  resume({});oldObserver.fire();await flush();
  assert.deepEqual(records.filter(r=>r.p_token==='token-b').map(r=>r.p_tab_key),['page:map']);
  assert.equal(keys().at(-1),'page:map');assert.ok(records.every(r=>Object.keys(r).sort().join(',')==='p_tab_key,p_token'));
  tel.setUser(null);ready();observer.fire();assert.equal(keys().at(-1),'page:map');
  console.log('PASS: login-linked rendered tab visits, canonical keys, serial delivery, stale queue expiry, visibility and account isolation');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
