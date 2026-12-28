// Test study workspace image upload, compression, batched loading, lightbox safety, and session revocation.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');

const elements=new Map(),savedNotes=new Map(),savedImages=new Map(),memory=new Map(),calls=[],alerts=[];
const createdUrls=new Map(),revokedUrls=[];
let urlSeq=0,uploadError=null,deferUpload=false,finishUpload=null;
const sampleWebpBase64=Buffer.from('52494646100000005745425056503820','hex').toString('base64');

function get(id){
  if(!elements.has(id)){
    elements.set(id,{
      id,innerHTML:'',textContent:'',value:'',hidden:false,disabled:false,src:'',alt:'',
      events:{},dataset:{},attributes:{},
      classList:{set:new Set(),toggle(c,v){if(v)this.set.add(c);else this.set.delete(c);},add(c){this.set.add(c);},remove(c){this.set.delete(c);},has(c){return this.set.has(c);}},
      addEventListener(name,handler){this.events[name]=handler;},
      querySelector(sel){return get(sel.replace(/^#/,''));},
      querySelectorAll(){return [];},
      focus(){},click(){this.clicked=(this.clicked||0)+1;},
      setAttribute(name,value){this.attributes[name]=value;},
      getAttribute(name){return this.attributes[name]??null;},
      removeAttribute(name){delete this.attributes[name];},
    });
  }
  return elements.get(id);
}

const events={};
const context={
  window:{location:{hash:'#study'},addEventListener(key,fn){events[key]=fn;},alert:m=>alerts.push(m),confirm:()=>true},
  document:{
    getElementById:get,
    querySelectorAll:()=>[],
    createElement(tag){
      if(tag==='canvas'){
        const canvas={
          width:0,height:0,
          getContext(){return {fillStyle:'',fillRect(){},clearRect(){},drawImage(){}};},
          toDataURL(mime){return 'data:'+mime+';base64,'+sampleWebpBase64;},
        };
        return canvas;
      }
      return {click(){}};
    },
  },
  Blob,
  atob:str=>Buffer.from(str,'base64').toString('binary'),
  createImageBitmap:async file=>({width:file._w||2000,height:file._h||1000,close(){file._closed=true;}}),
  URL:{
    createObjectURL(blob){
      const url='blob:study-img-'+(++urlSeq);
      createdUrls.set(url,blob);
      return url;
    },
    revokeObjectURL(url){revokedUrls.push(url);},
  },
  localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},
  crypto:{randomUUID},AbortController,setTimeout,clearTimeout,queueMicrotask,history:{replaceState(){}},console,
};

let activeOwner='';
const client={rpc:async(name,args)=>{
  calls.push({name,args});
  if(name==='cw_list_study_notes')return {data:[...savedNotes.values()]};
  if(name==='cw_get_study_note')return {data:savedNotes.get(args.p_id)};
  if(name==='cw_save_study_note'){
    const note={id:args.p_id,title:args.p_title,body:args.p_body,revision:args.p_revision+1,updated_at:new Date().toISOString()};
    savedNotes.set(note.id,note);
    return {data:note};
  }
  if(name==='cw_upload_study_image'){
    if(deferUpload)await new Promise(resolve=>{finishUpload=resolve;});
    if(uploadError)return {error:uploadError};
    savedImages.set(args.p_id,{id:args.p_id,owner:activeOwner,mime_type:args.p_mime_type,data_base64:args.p_data_base64,width:args.p_width,height:args.p_height});
    return {data:{id:args.p_id,mime_type:args.p_mime_type,width:args.p_width,height:args.p_height}};
  }
  if(name==='cw_delete_study_image')return {data:savedImages.delete(args.p_id)};
  if(name==='cw_get_study_images'){
    const rows=(args.p_ids||[]).map(id=>savedImages.get(id)).filter(row=>row&&row.owner===activeOwner);
    return {data:rows};
  }
  throw Error('unexpected RPC: '+name);
}};

context.window.CodeWikiAuth={getSessionToken:()=>'token-'+activeOwner,getSupabaseClient:()=>client};
let editorOpts=null,insertedImages=[],body='',rejectInsertion=false;
let cursor=0,selectAll=false;
const anchors=new Set();
context.window.CodeWikiStudyEditor={
  create(options){
    editorOpts=options;
    return {
      setContent(value){body=value;},
      trackImagePosition(dropPos){
        const point={pos:dropPos??cursor,release(){anchors.delete(point);}};
        anchors.add(point);
        return point;
      },
      insertImage(payload){
        if(rejectInsertion)return true; // transaction rejected by the size limit
        insertedImages.push(payload);
        if(payload.pos==null&&selectAll)body='';
        const pos=payload.pos??cursor;
        body=body.slice(0,pos)+payload.imageId+body.slice(pos);
        for(const point of anchors)if(point.pos>=pos)point.pos+=payload.imageId.length;
        options.onChange(body);
        return true;
      },
      text:()=>'',active:()=>false,can:()=>false,destroy(){},command(){},
    };
  },
};

for(const file of ['learning-tools','study-store','study'])vm.runInNewContext(fs.readFileSync('js/'+file+'.js','utf8'),context);
const flush=async()=>{for(let i=0;i<6;i++)await new Promise(resolve=>setImmediate(resolve));};

(async()=>{
  const api=context.window.CodeWikiStudy;
  const noteId=randomUUID();
  savedNotes.set(noteId,{id:noteId,title:'이미지 노트',body:'초기 본문',revision:1,updated_at:'2026-12-08T01:00:00Z'});
  activeOwner='student-a';
  api.setUser({id:'student-a',role:'student',status:'approved',full_name:'학생A'});
  await flush();

  // 1. Toolbar image button & hidden input exist and click forwards to file input.
  assert.match(get('studyWorkspace').innerHTML,/id="studyInsertImage"/);
  assert.match(get('studyWorkspace').innerHTML,/id="studyImageFile"[^>]*accept="image\/png,image\/jpeg,image\/webp,image\/gif"/);
  get('studyInsertImage').events.click();
  assert.equal(get('studyImageFile').clicked,1,'toolbar image button opens hidden file picker');

  // 2. Upload scales oversized 2000x1000 screenshot down to 1400x700, stores in DB, caches URL, and inserts studyImage.
  const screenshot={name:'SE38_실습화면.png',type:'image/png',size:450000,_w:2000,_h:1000};
  await get('studyImageFile').events.change({target:{files:[screenshot],value:'x'}});
  await flush();
  assert.equal(screenshot._closed,true,'ImageBitmap is closed after canvas draw');
  assert.equal(insertedImages.length,1);
  assert.equal(insertedImages[0].alt,'SE38_실습화면');
  const uploadCall=calls.find(c=>c.name==='cw_upload_study_image');
  assert.ok(uploadCall);
  assert.equal(uploadCall.args.p_mime_type,'image/webp');
  assert.equal(uploadCall.args.p_width,1400);
  assert.equal(uploadCall.args.p_height,700);
  assert.equal(uploadCall.args.p_id,insertedImages[0].imageId);

  // Already cached immediately after upload -> resolveImage makes ZERO network calls.
  const beforeCachedResolve=calls.length;
  const cachedUrl=await editorOpts.resolveImage(insertedImages[0].imageId);
  assert.match(cachedUrl,/^blob:study-img-/);
  assert.equal(calls.length,beforeCachedResolve,'freshly uploaded image is served from session cache without refetch');

  // 2b. Drag-and-drop onto #studyBody activates drop cue, uploads image, and ignores non-file drags.
  const bodyEl=get('studyBody');
  bodyEl.events.dragenter({dataTransfer:{types:['text/plain']}});
  assert.equal(bodyEl.classList.has('study-drop-active'),false,'note/text drag does not trigger file drop overlay');
  bodyEl.events.dragenter({dataTransfer:{types:['Files']}});
  assert.equal(bodyEl.classList.has('study-drop-active'),true,'file drag highlights editor drop zone');
  let dragOverPrevented=false;
  const dragOverTransfer={types:['Files'],dropEffect:''};
  bodyEl.events.dragover({dataTransfer:dragOverTransfer,preventDefault(){dragOverPrevented=true;}});
  assert.equal(dragOverPrevented,true);
  assert.equal(dragOverTransfer.dropEffect,'copy');
  let dropPrevented=false;
  const droppedFile={name:'드래그캡처.png',type:'',size:12000,_w:800,_h:600};
  bodyEl.events.drop({defaultPrevented:false,dataTransfer:{types:['Files'],files:[droppedFile]},preventDefault(){dropPrevented=true;}});
  await flush();
  assert.equal(dropPrevented,true,'drop prevents browser file navigation');
  assert.equal(bodyEl.classList.has('study-drop-active'),false,'drop clears drop zone highlight');
  assert.equal(insertedImages.length,2,'drag-and-drop inserts image even when MIME type is empty');
  assert.equal(insertedImages[1].alt,'드래그캡처');
  // Non-image file drop still prevents tab navigation without uploading; already-handled ProseMirror drop does not double-upload.
  let nonImagePrevented=false;
  bodyEl.events.drop({defaultPrevented:false,dataTransfer:{types:['Files'],files:[{name:'notes.pdf',type:'application/pdf',size:500}]},preventDefault(){nonImagePrevented=true;}});
  await flush();
  assert.equal(nonImagePrevented,true,'non-image file drop prevents browser navigation');
  assert.equal(insertedImages.length,2,'non-image file drop does not upload');
  bodyEl.events.drop({defaultPrevented:true,dataTransfer:{types:['Files'],files:[droppedFile]},preventDefault(){}});
  await flush();
  assert.equal(insertedImages.length,2,'already-handled ProseMirror drop does not double-insert');

  // 3. Unsupported SVG and >15MB files are rejected client-side without calling the server.
  const callsBeforeBad=calls.length;
  await editorOpts.onInsertImageFiles([
    {name:'xss.svg',type:'image/svg+xml',size:200},
    {name:'huge.png',type:'image/png',size:20*1024*1024},
  ],null);
  await flush();
  assert.equal(calls.length,callsBeforeBad,'SVG and oversized files never hit server RPC');
  assert.equal(alerts.length,1);
  assert.match(alerts[0],/PNG·JPG·WebP·GIF/);
  assert.match(alerts[0],/용량/);

  // 4. Batched resolveImage coalesces concurrent lookups and chunks > 8 IDs (8 + 2).
  const ids=[];
  for(let i=0;i<10;i++){
    const id=randomUUID();
    ids.push(id);
    savedImages.set(id,{id,owner:'student-a',mime_type:'image/webp',data_base64:sampleWebpBase64,width:400,height:300});
  }
  const fetchCallsBefore=calls.filter(c=>c.name==='cw_get_study_images').length;
  const resolved=await Promise.all(ids.map(id=>editorOpts.resolveImage(id)));
  assert.equal(resolved.filter(u=>typeof u==='string'&&u.startsWith('blob:')).length,10);
  const fetchCallsAfter=calls.filter(c=>c.name==='cw_get_study_images').slice(fetchCallsBefore);
  assert.equal(fetchCallsAfter.length,2,'10 concurrent images batch into 8 + 2 RPC calls');
  assert.equal(fetchCallsAfter[0].args.p_ids.length,8);
  assert.equal(fetchCallsAfter[1].args.p_ids.length,2);

  // Missing / other-owner image resolves safely to null.
  const otherId=randomUUID();
  savedImages.set(otherId,{id:otherId,owner:'student-b',mime_type:'image/webp',data_base64:sampleWebpBase64,width:100,height:100});
  assert.equal(await editorOpts.resolveImage(otherId),null,'other student image resolves to null');

  // 5. Lightbox opens only for safe blob/data URLs and closes on Escape / backdrop.
  editorOpts.onZoomImage({src:'javascript:alert(1)',alt:'bad'});
  assert.equal(get('studyImageLightbox').hidden,true,'lightbox ignores unsafe URLs');
  editorOpts.onZoomImage({src:cachedUrl,alt:'SE38_실습화면'});
  assert.equal(get('studyImageLightbox').hidden,false);
  assert.equal(get('studyLightboxImg').src,cachedUrl);
  assert.equal(get('studyLightboxCaption').textContent,'SE38_실습화면');
  get('studyWorkspace').events.keydown({key:'Escape',preventDefault(){}});
  assert.equal(get('studyImageLightbox').hidden,true,'Escape closes lightbox');

  // 6. Quota error alerts once and stops remaining files in the batch.
  uploadError={code:'P0001',details:'CW_IMAGE_QUOTA'};
  const alertsBeforeQuota=alerts.length;
  const uploadsBeforeQuota=calls.filter(c=>c.name==='cw_upload_study_image').length;
  await editorOpts.onInsertImageFiles([
    {name:'a.png',type:'image/png',size:1000,_w:100,_h:100},
    {name:'b.png',type:'image/png',size:1000,_w:100,_h:100},
  ],null);
  await flush();
  assert.equal(calls.filter(c=>c.name==='cw_upload_study_image').length,uploadsBeforeQuota+1,'quota failure halts remaining batch uploads');
  assert.equal(alerts.length,alertsBeforeQuota+1);
  assert.match(alerts.at(-1),/저장 한도/);
  uploadError=null;

  // 7. Saving during upload waits for the body to contain the new image.
  get('studySave').events.click();await flush();
  const writes=()=>calls.filter(call=>call.name==='cw_save_study_note').length;
  const beforeUpload=writes();
  deferUpload=true;
  cursor=3;
  editorOpts.onInsertImageFiles([screenshot]);await flush();
  const original=body;
  cursor=0;selectAll=true;
  let warned=false;
  events.beforeunload({preventDefault(){warned=true;}});assert.equal(warned,true);
  assert.equal(get('studyNew').disabled,true);
  for(const id of ['studyNew','studyReload','studyDelete'])get(id).events.click();
  get('studyWorkspace').events.keydown({key:'s',ctrlKey:true,preventDefault(){}});
  get('studySave').events.click();await flush();
  assert.equal(writes(),beforeUpload);
  assert.match(get('studyStatus').textContent,/이미지 삽입 후 저장 예정/);
  assert.equal(get('studySaveLabel').textContent,'저장 대기');
  assert.equal(get('studySave').disabled,true);
  finishUpload();await flush();
  assert.equal(get('studyNew').disabled,false);
  assert.equal(writes(),beforeUpload+1,'repeated save requests are coalesced');
  assert.equal(savedNotes.get(noteId).body,original.slice(0,3)+insertedImages.at(-1).imageId+original.slice(3),
    'selecting the whole note during upload must not replace its text');
  assert.equal(anchors.size,0);
  selectAll=false;
  warned=false;events.beforeunload({preventDefault(){warned=true;}});assert.equal(warned,false);

  // A rejected insertion neither consumes quota nor reports a successful save.
  const beforeRejected=savedImages.size;
  rejectInsertion=true;
  editorOpts.onInsertImageFiles([screenshot]);await flush();
  get('studySave').events.click();finishUpload();await flush();
  assert.equal(savedImages.size,beforeRejected);
  assert.equal(writes(),beforeUpload+1);
  assert.match(alerts.at(-1),/저장을 보류/);
  assert.equal(get('studySave').disabled,true,'rejection left no changes to save');
  assert.equal(anchors.size,0);
  rejectInsertion=false;

  // Later images follow the original drop, even if the user moves the cursor.
  const beforeBatch=body;
  editorOpts.onInsertImageFiles([screenshot,screenshot],2);await flush();
  assert.equal(get('studySave').disabled,false,'a new upload can request a save');
  finishUpload();await flush();cursor=body.length;
  finishUpload();await flush();
  const batchIds=insertedImages.slice(-2).map(img=>img.imageId).join('');
  assert.equal(body,beforeBatch.slice(0,2)+batchIds+beforeBatch.slice(2));
  assert.equal(anchors.size,0);

  // 8. Switching account revokes ALL Blob URLs and cancels in-flight uploads.
  deferUpload=true;
  const insertedBeforeCancel=insertedImages.length;
  const inFlight=editorOpts.onInsertImageFiles([{name:'late.png',type:'image/png',size:1000,_w:100,_h:100}],null);
  await flush();
  get('studySave').events.click();
  const cachedCountBeforeLogout=createdUrls.size;
  activeOwner='student-b';
  api.setUser({id:'student-b',role:'student',status:'approved',full_name:'학생B'});
  deferUpload=false;
  if(finishUpload)finishUpload();
  await inFlight;
  await flush();
  assert.equal(insertedImages.length,insertedBeforeCancel,'in-flight upload does not insert after account switch');
  assert.equal(anchors.size,0);
  assert.equal(writes(),beforeUpload+1,'pending save cannot carry over to another user');
  assert.equal(revokedUrls.length,cachedCountBeforeLogout,'account switch revokes every cached Blob URL');
  assert.equal(await editorOpts.resolveImage(insertedImages[0].imageId),null,'student B cannot see student A cached image');

  api.setUser(null);
  console.log('PASS: study image compression, upload, batched fetch, cache isolation, Blob revocation, quota handling and lightbox safety');
})().catch(error=>{console.error(error);process.exitCode=1;});
