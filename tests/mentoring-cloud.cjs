const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};
const ctx=vm.createContext({window,structuredClone,crypto:require('node:crypto').webcrypto,Blob,TextEncoder,atob,btoa,AbortController,setTimeout,clearTimeout});
for(const name of ['model','cloud'])vm.runInContext(fs.readFileSync('js/mentoring-'+name+'.js','utf8'),ctx);
const model=window.CodeWikiMentoringModel, actor=model.members[0].id;
let server={revision:0,state:null},uploads=0,token='session',loseResponse=false,conflictCode='PT409';
const files=new Map();
const rpc=(name,p)=>({async abortSignal(){
  assert.equal(p.p_token,'session');assert.equal(p.p_actor,actor);
  switch(name){
    case 'cw_mentoring_load':return {data:structuredClone(server)};
    case 'cw_mentoring_save':
      if(server.revision!==p.p_expected)return {error:{code:conflictCode}};
      if(p.p_state.activities.some(a=>a.attachments?.some(f=>!files.has(f.blobHash))))return {error:{code:'22023',message:'missing file'}};
      server={revision:server.revision+1,state:structuredClone(p.p_state),writeId:p.p_write_id};
      if(loseResponse){loseResponse=false;return {error:{code:'timeout'}};}
      return {data:server.revision};
    case 'cw_mentoring_put_file':{
      uploads++;
      const hash=require('node:crypto').createHash('sha256').update(p.p_data).digest('hex');
      files.set(hash,p.p_data);return {data:hash};
    }
    case 'cw_mentoring_get_file':return {data:files.get(p.p_digest)};
    default:throw Error(name);
  }
}});
window.CodeWikiAuth={getCurrentUser:()=>({id:actor}),getSessionToken:()=>token,getSupabaseClient:()=>({rpc})};
const row={id:'activity',title:'First',date:'2026-12-01',revision:1,task:'original',attachments:[{id:'a',type:'text/plain',size:3,name:'a.txt'}]};
const source={...model.empty(),activities:[row],folders:[{id:'folder',name:'Reports',revision:1}],folderAssignments:{activity:'folder'},checklists:{activity:['notice']}};
const original=JSON.stringify(source);
const legacy={list:async()=>[{id:'previous',activity:'history',date:'2026-12-01',attachments:[{id:'doc',size:3}]}],file:async()=>new Blob(['old'])};
const local={read:async()=>structuredClone(source),file:async()=>new Blob(['abc'])};
const open=(cache=local,old=legacy)=>window.CodeWikiMentoringCloud.create(actor,'session',cache,old);
(async()=>{
  const first=open();
  const data=await first.read();
  assert.equal(uploads,2);assert.equal(data.activities.length,2);
  assert.equal(data.folderAssignments.activity,'folder');assert.equal(data.checklists.activity[0],'notice');
  assert.equal(await (await first.file('activity',actor,'a')).text(),'abc');
  assert.equal(await (await first.file('legacy-previous',actor,'doc')).text(),'old');
  assert.equal(await first.file('activity','other','a'),null);
  const second=open({read:async()=>model.empty()},{list:async()=>[]});
  assert.equal((await second.read()).activities.length,2);
  const command={type:'activity',id:'activity',revision:1,value:{...row,task:'new'}};
  loseResponse=true;
  const latest=await first.execute(command);
  assert.equal(latest.activities[0].task,'new');
  assert.equal(uploads,2,'text edits retain the uploaded objects');
  await assert.rejects(second.execute(command),/conflict/);
  conflictCode='40001';await assert.rejects(second.execute(command),/conflict/,'databases without the conflict migration');
  assert.equal((await second.read()).activities[0].task,'new');
  const repeated=await first.read();
  assert.equal(repeated.activities.length,2);assert.equal(uploads,2);
  assert.equal(repeated.activities[0].task,'new');
  const other=open({...local,read:async()=>({...source,activities:[{...row,task:'divergent'}]})});
  const merged=await other.read();
  assert.equal(merged.activities.length,3);assert.equal(merged.activities[0].task,'new');
  assert.equal(merged.activities[2].task,'divergent');assert.notEqual(merged.activities[2].id,'activity');
  await other.execute({type:'delete',id:'activity',revision:2});
  assert.equal((await first.read()).activities.length,2,'deleted items stay deleted after reload');
  const savedRevision=server.revision;
  const restore=value=>first.execute({type:'recover',id:'recovered',value:{...row,...value}});
  await assert.rejects(restore({date:''}),/invalid/);
  await assert.rejects(restore({startTime:'18:00',endTime:''}),/time/);
  await assert.rejects(restore({attachments:[{...row.attachments[0],blobHash:'0'.repeat(64)}]}),/missing-file/);
  assert.equal(server.revision,savedRevision,'incomplete copies must stay out of the saved list until repaired');
  const copy=await first.execute({type:'recover',id:'recovered',value:{...row,title:'Recovered'}},[{id:'a',blob:new Blob(['xyz'])}]);
  assert.equal(copy.activities[0].title,'Recovered');
  assert.equal(await (await first.file('recovered',actor,'a')).text(),'xyz');
  assert.equal(JSON.stringify(source),original,'migration keeps originals intact');
  const broken=open({...local,read:async()=>({...source,activities:[{...row,id:'broken'}]}),file:async()=>null});
  const before=server.revision;await broken.read();assert.ok(broken.notice);assert.equal(server.revision,before);
  token='other';await assert.rejects(first.read(),/session-changed/);
  console.log('PASS: mentor migration, duplicate prevention, conflict copies, attachment integrity, timeout readback and session isolation');
})().catch(e=>{console.error(e);process.exitCode=1;});
