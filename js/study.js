(() => {
  const host=document.getElementById('studyWorkspace');
  const shell=document.getElementById('appShell');
  const esc=window.CodeWikiLearning.escape;
  let session=null,previewStudent=null,store=null,notes=[],editor=null,loading=false,loadVersion=0,transition=false;
  let editorLoad=null,mounted=false;
  let listChanges=null,listMarkup=null;
  let folders=null;
  const imageCache=new Map(),pendingImages=new Map(),queuedImageIds=new Set();
  let imageQueueScheduled=false,uploadingImages=0,imageUploadMessage='',saveAfterImages=false,uploadFailed=false;
  const ALLOWED_IMAGE_TYPES=new Set(['image/png','image/jpeg','image/webp','image/gif']);
  const ALLOWED_FETCH_MIMES=new Set(['image/webp','image/jpeg','image/png']);
  const MAX_RAW_IMAGE_BYTES=15*1024*1024,MAX_IMAGE_EDGE=1400,MAX_BASE64_LENGTH=680000,MAX_IMAGE_BATCH=10,FETCH_CHUNK_SIZE=8;
  const visible=()=>Boolean(session||previewStudent)&&window.location.hash==='#study';
  const savedDateFormat=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const noteTitleFormat=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'2-digit',month:'2-digit',day:'2-digit',weekday:'long'});
  function defaultNoteTitle() {
    if(!session||session.id!==window.CodeWikiFoundation?.OWNER_ID)return '';
    const parts=Object.fromEntries(noteTitleFormat.formatToParts(new Date()).map(({type,value})=>[type,value]));
    return `${parts.year}${parts.month}${parts.day} ${parts.weekday}`;
  }
  const date=value=>{if(!value)return '';const parsed=new Date(value);return Number.isNaN(parsed.getTime())?'':savedDateFormat.format(parsed);};
  const byId=id=>host.querySelector('#'+id);
  const titleCollator=new Intl.Collator('ko',{numeric:true,sensitivity:'base'});
  function titleDate(title) {
    // Class-note filenames: 261118WED, 20261118, or 2026-11-18 (also / and .).
    const match=title.match(/(?:^|\D)(\d{4})[-./](\d{1,2})[-./](\d{1,2})(?=\D|$)/)
      ||title.match(/(?:^|\D)(\d{4})(\d{2})(\d{2})(?=\D|$)/)
      ||title.match(/(?:^|\D)(\d{2})(\d{2})(\d{2})(?=\D|$)/);
    if(!match)return 0;
    const year=Number(match[1])+(match[1].length===2?2000:0),month=Number(match[2]),day=Number(match[3]);
    const value=new Date(Date.UTC(year,month-1,day));
    return value.getUTCFullYear()===year&&value.getUTCMonth()===month-1&&value.getUTCDate()===day?year*10000+month*100+day:0;
  }
  const compareTitles=(a,b)=>titleDate(b.title)-titleDate(a.title)||titleCollator.compare(a.title,b.title)||a.id.localeCompare(b.id);
  function lock(value){
    if(value)closeToolMenus();
    transition=value;const editorEl=byId('studyEditor');if(editorEl)editorEl.inert=value;
    updateNoteActions();
  }
  function updateNoteActions(){
    for(const id of ['studyNew','studyImport','studyReload','studyDelete','studyDownload']){
      const button=byId(id);
      if(button)button.disabled=transition||uploadingImages>0;
    }
    updateImageAction();
  }
  function updateImageAction(inCode=editor?.active('code')){
    const insert=byId('studyInsertImage');
    if(insert)insert.disabled=transition||uploadingImages>0||Boolean(inCode);
  }
  function closeImageLightbox(){
    const lb=byId('studyImageLightbox');
    if(!lb||lb.hidden)return;
    lb.hidden=true;
    const img=byId('studyLightboxImg');
    if(img){img.removeAttribute?.('src');img.alt='';}
    const cap=byId('studyLightboxCaption');
    if(cap)cap.textContent='';
  }
  function openImageLightbox({src,alt='노트 이미지'}={}){
    if(!src||typeof src!=='string'||!/^blob:|^data:image\/(?:webp|jpeg|png);base64,/i.test(src))return;
    const lb=byId('studyImageLightbox'),img=byId('studyLightboxImg'),cap=byId('studyLightboxCaption');
    if(!lb||!img)return;
    img.src=src;img.alt=alt;
    if(cap)cap.textContent=alt&&alt!=='노트 이미지'?alt:'';
    lb.hidden=false;
    byId('studyLightboxClose')?.focus?.();
  }
  function clearImageCache(){
    imageCache.forEach(url=>{try{URL.revokeObjectURL(url);}catch{}});
    imageCache.clear();
    pendingImages.forEach(entry=>entry.resolve(null));
    pendingImages.clear();
    queuedImageIds.clear();
    imageQueueScheduled=false;
    uploadingImages=0;
    imageUploadMessage='';
    saveAfterImages=false;uploadFailed=false;
    closeImageLightbox();
  }
  function base64ToBlob(base64,mimeType){
    const raw=atob(base64);
    const bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    return new Blob([bytes],{type:mimeType});
  }
  async function flushImageQueue(s){
    imageQueueScheduled=false;
    if(!queuedImageIds.size)return;
    const ids=[...queuedImageIds];
    queuedImageIds.clear();
    if(store!==s){
      ids.forEach(id=>{const entry=pendingImages.get(id);if(entry?.store===s){pendingImages.delete(id);entry.resolve(null);}});
      return;
    }
    for(let offset=0;offset<ids.length;offset+=FETCH_CHUNK_SIZE){
      if(store!==s)return;
      const chunk=ids.slice(offset,offset+FETCH_CHUNK_SIZE);
      try {
        const rows=await s.call('cw_get_study_images',{p_ids:chunk});
        if(store!==s){
          chunk.forEach(id=>{const entry=pendingImages.get(id);if(entry?.store===s){pendingImages.delete(id);entry.resolve(null);}});
          return;
        }
        const byIdMap=new Map();
        for(const row of (Array.isArray(rows)?rows:[])){
          if(row&&typeof row.id==='string'&&ALLOWED_FETCH_MIMES.has(row.mime_type)&&typeof row.data_base64==='string'){
            byIdMap.set(row.id.toLowerCase(),row);
          }
        }
        chunk.forEach(id=>{
          const entry=pendingImages.get(id);
          if(entry?.store===s)pendingImages.delete(id);
          const row=byIdMap.get(id);
          if(!row){if(entry?.store===s)entry.resolve(null);return;}
          try {
            let url=imageCache.get(id);
            if(!url){
              const blob=base64ToBlob(row.data_base64,row.mime_type);
              url=URL.createObjectURL(blob);
              imageCache.set(id,url);
            }
            if(entry?.store===s)entry.resolve(url);
          } catch {if(entry?.store===s)entry.resolve(null);}
        });
      } catch {
        if(store!==s){
          chunk.forEach(id=>{const entry=pendingImages.get(id);if(entry?.store===s){pendingImages.delete(id);entry.resolve(null);}});
          return;
        }
        chunk.forEach(id=>{const entry=pendingImages.get(id);if(entry?.store===s){pendingImages.delete(id);entry.reject(new Error('image-fetch-failed'));}});
      }
    }
  }
  function resolveImage(imageId){
    const id=typeof imageId==='string'?imageId.toLowerCase():'';
    if(!id||!store)return Promise.resolve(null);
    if(imageCache.has(id))return Promise.resolve(imageCache.get(id));
    if(pendingImages.has(id))return pendingImages.get(id).promise;
    const currentStore=store;
    let resolve,reject;
    const promise=new Promise((res,rej)=>{resolve=res;reject=rej;});
    pendingImages.set(id,{store:currentStore,promise,resolve,reject});
    queuedImageIds.add(id);
    if(!imageQueueScheduled){
      imageQueueScheduled=true;
      queueMicrotask(()=>void flushImageQueue(currentStore));
    }
    return promise;
  }
  async function decodeImageSource(file){
    if(typeof createImageBitmap==='function'){
      const bitmap=await createImageBitmap(file);
      return {source:bitmap,width:bitmap.width,height:bitmap.height,cleanup:()=>bitmap.close?.()};
    }
    const objectUrl=URL.createObjectURL(file);
    return new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>resolve({source:img,width:img.naturalWidth||img.width,height:img.naturalHeight||img.height,cleanup:()=>{try{URL.revokeObjectURL(objectUrl);}catch{}}});
      img.onerror=()=>{try{URL.revokeObjectURL(objectUrl);}catch{}reject(new Error('decode-failed'));};
      img.src=objectUrl;
    });
  }
  async function prepareImageFile(file){
    if(!file)throw Object.assign(new Error('invalid-image'),{reason:'unsupported'});
    const mime=(file.type||'').toLowerCase();
    const validType=ALLOWED_IMAGE_TYPES.has(mime)||(!mime&&/\.(png|jpe?g|webp|gif)$/i.test(file.name||''));
    if(!validType)throw Object.assign(new Error('unsupported-image'),{reason:'unsupported'});
    if(!file.size||file.size>MAX_RAW_IMAGE_BYTES)throw Object.assign(new Error('too-large'),{reason:'too-large'});
    const decoded=await decodeImageSource(file);
    try {
      const natW=decoded.width,natH=decoded.height;
      if(!natW||!natH)throw Object.assign(new Error('empty-dimensions'),{reason:'corrupt'});
      const maxSide=Math.max(natW,natH);
      let scale=maxSide>MAX_IMAGE_EDGE?MAX_IMAGE_EDGE/maxSide:1;
      let w=Math.max(1,Math.round(natW*scale)),h=Math.max(1,Math.round(natH*scale));
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d');
      if(!ctx)throw Object.assign(new Error('canvas-unavailable'),{reason:'corrupt'});
      const encode=(targetMime,quality,fillWhite)=>{
        canvas.width=w;canvas.height=h;
        if(fillWhite){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);}
        else ctx.clearRect(0,0,w,h);
        ctx.drawImage(decoded.source,0,0,w,h);
        const dataUrl=canvas.toDataURL(targetMime,quality);
        const prefix='data:'+targetMime+';base64,';
        if(!dataUrl||!dataUrl.startsWith(prefix))return null;
        return dataUrl.slice(prefix.length);
      };
      const qualities=[0.86,0.74,0.62,0.48];
      let chosenMime='image/webp',chosenBase64=null;
      for(let pass=0;pass<3;pass++){
        let supportsWebp=true;
        for(const q of qualities){
          const b64=encode('image/webp',q,false);
          if(b64===null){supportsWebp=false;break;}
          if(b64.length<=MAX_BASE64_LENGTH){chosenMime='image/webp';chosenBase64=b64;break;}
        }
        if(chosenBase64)break;
        if(!supportsWebp){
          for(const q of qualities){
            const b64=encode('image/jpeg',q,true);
            if(b64&&b64.length<=MAX_BASE64_LENGTH){chosenMime='image/jpeg';chosenBase64=b64;break;}
          }
          if(chosenBase64)break;
        }
        w=Math.max(1,Math.round(w*0.72));
        h=Math.max(1,Math.round(h*0.72));
      }
      if(!chosenBase64)throw Object.assign(new Error('still-too-large'),{reason:'too-large'});
      return {mimeType:chosenMime,base64:chosenBase64,width:w,height:h,blob:base64ToBlob(chosenBase64,chosenMime)};
    } finally {
      decoded.cleanup();
    }
  }
  async function insertImageFiles(rawFiles,insertPos=null){
    const s=store,currentNote=s?.current;
    if(!s||!currentNote||transition||!editor)return;
    const allFiles=Array.from(rawFiles||[]).filter(Boolean);
    if(!allFiles.length)return;
    const position=editor.trackImagePosition(insertPos);
    if(!position)return;
    const files=allFiles.slice(0,MAX_IMAGE_BATCH);
    const overflow=allFiles.length>MAX_IMAGE_BATCH;
    const noteId=currentNote.id;
    const errors=[];
    let inserted=0;
    uploadingImages++;
    updateNoteActions();
    try {
      for(let i=0;i<files.length;i++){
        if(store!==s||s.current?.id!==noteId||transition)return;
        const file=files[i];
        imageUploadMessage=files.length>1?`이미지 올리는 중 (${i+1}/${files.length})…`:'이미지 올리는 중…';
        update();
        let prepared;
        try {prepared=await prepareImageFile(file);}
        catch(err){
          if(store!==s)return;
          const label=file.name||'클립보드 이미지';
          if(err?.reason==='unsupported')errors.push(`${label}: PNG·JPG·WebP·GIF 이미지만 넣을 수 있습니다.`);
          else if(err?.reason==='too-large')errors.push(`${label}: 이미지 용량이 너무 큽니다.`);
          else errors.push(`${label}: 이미지를 읽지 못했습니다.`);
          continue;
        }
        if(store!==s||s.current?.id!==noteId||transition)return;
        const imageId=crypto.randomUUID();
        try {
          await s.call('cw_upload_study_image',{
            p_id:imageId,
            p_mime_type:prepared.mimeType,
            p_data_base64:prepared.base64,
            p_width:prepared.width,
            p_height:prepared.height,
          });
        } catch(err){
          if(store!==s)return;
          const detail=err?.details||err?.detail||'';
          const label=file.name||'클립보드 이미지';
          if(detail==='CW_IMAGE_QUOTA')errors.push('개인 공부방 이미지 저장 한도(200장 · 40MB)를 초과했습니다.');
          else if(detail==='CW_RATE_LIMIT')errors.push('이미지 업로드가 너무 빠릅니다. 잠시 후 다시 시도해 주세요.');
          else if(err?.code==='42501')errors.push('로그인이 만료되어 이미지를 올리지 못했습니다.');
          else errors.push(`${label}: 이미지를 서버에 저장하지 못했습니다.`);
          if(detail==='CW_IMAGE_QUOTA'||detail==='CW_RATE_LIMIT'||err?.code==='42501')break;
          continue;
        }
        if(store!==s||s.current?.id!==noteId||transition)return;
        const url=URL.createObjectURL(prepared.blob);
        imageCache.set(imageId,url);
        const alt=(file.name||'').replace(/\.[^.]+$/,'').trim().slice(0,120)||'노트 이미지';
        try {editor.insertImage({imageId,alt,pos:position.pos});}
        catch { /* Check the serialized body below even if the view threw. */ }
        // A size-limit transaction filter can reject the image even when the
        // editor command returns true. Never count a missing image as saved.
        if(s.current.body.includes(imageId))inserted++;
        else {
          imageCache.delete(imageId);URL.revokeObjectURL(url);
          errors.push((file.name||'클립보드 이미지')+': 본문에 삽입하지 못했습니다.');
          try {await s.call('cw_delete_study_image',{p_id:imageId});}
          catch {errors.push('삽입하지 못한 이미지의 저장 공간을 정리하지 못했습니다.');}
        }
      }
    } finally {
      position.release();
      if(store===s){
        uploadingImages=Math.max(0,uploadingImages-1);
        if(inserted!==files.length||overflow)uploadFailed=true;
        if(uploadingImages===0){
          const requested=saveAfterImages,failed=uploadFailed;
          saveAfterImages=false;uploadFailed=false;imageUploadMessage='';
          if(requested){
            if(failed)errors.push('이미지를 모두 넣지 못해 저장을 보류했습니다. 본문을 확인한 뒤 다시 저장해 주세요.');
            else saveCurrent();
          }
        }
        updateNoteActions();update();
      }
    }
    if(store!==s)return;
    if(overflow)errors.push(`한 번에 최대 ${MAX_IMAGE_BATCH}장까지 넣을 수 있어 앞의 ${MAX_IMAGE_BATCH}장만 처리했습니다.`);
    if(errors.length)window.alert([...new Set(errors)].join('\n'));
  }
  function setUser(user) {
    const token=window.CodeWikiAuth?.getSessionToken()||'';
    const allowed=user?.role==='student'&&user.status==='approved';
    const previewing=user?.role==='admin'&&Boolean(token)&&Boolean(window.CodeWikiAuth?.isAdminPreviewMode?.());
    const nextPreview=previewing?(window.CodeWikiAuth?.getAdminPreviewStudent?.()||{id:'default',full_name:'일반 학생',class_name:''}):null;
    if(allowed&&session?.id===user.id&&session.token===token&&!previewStudent){
      session.name=user.full_name;
      if(mounted)byId('studyHeading').textContent=session.name+'님의 공부방';
      return;
    }
    if(nextPreview&&previewStudent&&previewStudent.id===nextPreview.id&&previewStudent.full_name===nextPreview.full_name&&!session){
      route();
      return;
    }
    clearImageCache();
    folders?.dispose();folders=null;
    store?.dispose();store=null;session=null;previewStudent=nextPreview;notes=[];loadVersion++;transition=false;
    loading=false;listChanges=null;listMarkup=null;
    editor?.destroy();editor=null;mounted=false;host.innerHTML='';
    if(allowed&&token) {
      session={id:user.id,name:user.full_name,token};
      store=window.CodeWikiStudyStore.create({owner:user.id,token,storage:localStorage,
        rpc:(...args)=>{const c=window.CodeWikiAuth.getSupabaseClient();return c?c.rpc(...args):Promise.reject(Error('supabase-unavailable'));},onChange:update});
    }
    route();
  }
  function renderPreviewNotice() {
    if(!previewStudent)return;
    const displayName=previewStudent.full_name||'일반 학생';
    host.innerHTML=`<header class="study-header"><div><span class="study-eyebrow">PERSONAL STUDY · PREVIEW</span><h1 id="studyHeading">${esc(displayName)}님의 공부방</h1><p>오늘 배운 내용을 나만의 언어로.</p></div><span class="study-private">나만 보는 노트</span></header>
      <div class="admin-preview-notice-card"><strong>학생 개인 노트 보호 안내</strong><p>내 공부방은 승인된 학생 본인만 열람·편집할 수 있도록 보호되어 있습니다. 미리보기 모드에서는 메뉴 위치와 화면 헤더만 확인할 수 있으며, 실제 개인 필기 데이터는 조회하지 않습니다.</p></div>`;
  }
  function route() {
    const open=visible();
    host.hidden=!open;shell.classList.toggle('study-hidden',open);
    document.getElementById('openStudyBtn')?.classList.toggle('active',open);
    if(!open){closeImageLightbox();return;}
    window.CodeWikiApp?.clearDocumentSelection?.();
    window.CodeWikiApp?.setPageTitle?.('내 공부방');
    document.getElementById('quizModeBtn')?.classList.add('hidden');
    if(previewStudent&&!session){renderPreviewNotice();return;}
    if(!window.CodeWikiStudyEditor){loadEditor();return;}
    if(!mounted)mount();else void folders?.load();
    void list();
  }
  function loadEditor() {
    if(editorLoad)return;
    host.innerHTML='<p role="status">필기 편집기를 준비하고 있습니다…</p>';
    // Load the editor only when an eligible member opens their study workspace.
    editorLoad=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=document.getElementById('studyEditorSource').dataset.src;
      script.onload=()=>{if(window.CodeWikiStudyEditor)resolve();else{script.remove();reject(new Error('editor-init'));}};
      script.onerror=()=>{script.remove();reject(new Error('editor-load'));};
      document.head.append(script);
    });
    editorLoad.then(()=>{editorLoad=null;if(visible())route();}).catch(()=>{
      editorLoad=null;if(!visible())return;
      host.innerHTML='<p role="status">편집기를 불러오지 못했습니다.</p><button id="studyRetryEditor" type="button" class="toss-chip-btn">다시 시도</button>';
      byId('studyRetryEditor').addEventListener('click',loadEditor);
    });
  }
  function mount() {
    mounted=true;
    const icon=(paths)=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
    const line=path=>icon(`<path d="${path}"/>`);
    const icons={bold:'<b>B</b>',italic:'<i>I</i>',underline:'<u>U</u>',strike:'<s>S</s>',
      list:line('M9 6h12M9 12h12M9 18h12M3 6h.01M3 12h.01M3 18h.01'),
      orderedList:line('M10 6h11M10 12h11M10 18h11M3 3h1v6M2 9h4M2 14c0-3 4-3 4 0 0 2-4 2-4 5h4'),
      alignLeft:line('M3 5h18M3 10h12M3 15h18M3 20h12'),
      alignCenter:line('M3 5h18M6 10h12M3 15h18M6 20h12'),
      alignRight:line('M3 5h18M9 10h12M3 15h18M9 20h12'),
      alignJustify:line('M3 5h18M3 10h18M3 15h18M3 20h18'),
      indent:line('M10 5h11M10 10h11M10 15h11M10 20h11M2 9l4 3-4 3'),
      outdent:line('M10 5h11M10 10h11M10 15h11M10 20h11M6 9l-4 3 4 3'),
      quote:line('M4 7h6v6H4zM14 7h6v6h-6zM10 13c0 3-2 5-5 5M20 13c0 3-2 5-5 5'),
      code:line('m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18'),
      clear:line('m14 3 7 7-10 10H7l-5-5L14 3M7 10l7 7M12 20h10'),
    };
    const formatButtons=items=>items.map(([key,label])=>`<button type="button" data-format="${key}" aria-label="${label}" ${key==='clear'?'':'aria-pressed="false"'} title="${label}">${icons[key]||label}</button>`).join('');
    const palette=(kind,label,colors)=>`<details class="study-color-menu"><summary aria-label="${label}" title="${label}${kind==='highlight'?' (Ctrl+Alt+H)':''}"><span class="study-color-symbol ${kind}" aria-hidden="true">${kind==='highlight'?'▰':'A'}</span><span class="study-menu-arrow" aria-hidden="true">⌄</span></summary><div class="study-color-options" role="group" aria-label="${label} 선택"><span>${label}</span><button type="button" data-color-kind="${kind}" data-color="" class="study-color-reset">${kind==='highlight'?'강조 없음':'자동 색상'}</button><div class="study-swatches">${colors.map(([color,name])=>`<button type="button" data-color-kind="${kind}" data-color="${color}" style="--swatch:${color}" aria-label="${label} ${name}" title="${name}"></button>`).join('')}</div></div></details>`;
    const tableMenus=[
      ['행 추가',[['addRowBefore','↑ 위쪽','위 행 추가'],['addRow','↓ 아래쪽','아래 행 추가']]],
      ['행 삭제',[['deleteRowBefore','↑ 위쪽','위 행 삭제'],['deleteRow','↓ 아래쪽','아래 행 삭제']]],
      ['열 추가',[['addColumnBefore','← 왼쪽','왼쪽 열 추가'],['addColumn','→ 오른쪽','오른쪽 열 추가']]],
      ['열 삭제',[['deleteColumnBefore','← 왼쪽','왼쪽 열 삭제'],['deleteColumn','→ 오른쪽','오른쪽 열 삭제']]],
    ];
    host.innerHTML=`<header class="study-header"><div><span class="study-eyebrow">PERSONAL STUDY</span><h1 id="studyHeading">${esc(session.name)}님의 공부방</h1><p>오늘 배운 내용을 나만의 언어로.</p></div><span class="study-private">나만 보는 노트</span></header>
      <div class="study-layout" id="studyLayout"><aside class="study-library" aria-label="내 필기"><div class="study-library-heading"><h2>내 필기</h2><div class="study-library-actions"><button type="button" id="studyNew" class="toss-primary-btn">+ 새 노트</button><button type="button" id="studyLibraryToggle" class="study-library-toggle" aria-controls="studyLibraryContent" aria-expanded="true" aria-label="내 필기 접기" title="내 필기 접기">${line('m14 6-6 6 6 6')}</button></div></div>
      <div class="study-library-content" id="studyLibraryContent">
      <label class="sr-only" for="studySearch">노트 제목 검색</label><input id="studySearch" type="search" placeholder="노트 제목 검색"><div class="study-import"><button type="button" id="studyImport" class="toss-chip-btn" title="TXT·MD 파일을 여러 개 선택할 수 있습니다">TXT · MD 가져오기</button><input type="file" id="studyFile" accept=".txt,.md,text/plain,text/markdown" multiple hidden><p id="studyImportStatus" role="status" aria-live="polite"></p></div>
      <details id="studyDrafts" class="study-drafts" hidden><summary>다른 탭의 임시 필기</summary><div id="studyDraftList" class="study-list"></div></details>
      <div id="studyFolders" class="study-folders"></div><p id="studyListStatus" role="status"></p><button type="button" id="studyRetryList" class="toss-chip-btn" hidden>목록 다시 불러오기</button><div id="studyList" class="study-list"></div></div></aside>
      <section class="study-notebook"><div id="studyEmpty" class="study-empty"><span aria-hidden="true">✎</span><h2>첫 페이지를 펼쳐 보세요</h2><p>새 노트를 만들거나 메모장 파일을 가져오세요.</p></div>
      <div id="studyEditor" hidden><div class="study-note-heading"><label class="sr-only" for="studyTitle">노트 제목</label><input id="studyTitle" class="study-title" maxlength="120" placeholder="노트 제목">
      <div class="study-note-actions" role="group" aria-label="노트 작업"><button type="button" id="studyDelete" class="study-action-icon study-delete-icon" aria-label="노트 삭제" title="노트 삭제">${line('M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6')}</button><span class="study-action-divider" aria-hidden="true"></span><button type="button" id="studyDownload" class="toss-chip-btn study-action-icon" aria-label="노트 내려받기" title="노트 내려받기">${line('M12 3v12m-5-5 5 5 5-5M5 16v5h14v-5')}</button>
      <button type="button" id="studySave" class="toss-primary-btn study-action-icon" aria-label="저장" title="저장" aria-busy="false"><span class="study-save-symbol">${icon('<path d="M5 3h12l4 4v14H3V3h2Z"/><path d="M7 3v6h9V3M7 21v-8h10v8M13 5v2"/>')}</span><span class="study-saved-symbol">${line('M5 12l4 4L19 6')}</span><span class="study-save-spinner" aria-hidden="true"></span><span id="studySaveLabel">저장</span></button></div></div>
      <div id="studyFolderMove" class="study-folder-move"></div>
      <div class="study-editor-meta"><span id="studyStatus" role="status" aria-live="polite"></span></div>
      <div class="study-editor-tools">
      <div class="study-toolbar study-word-tools" role="toolbar" aria-label="필기 서식 도구">
        <div class="study-tool-group"><button type="button" data-history="undo" aria-label="실행 취소" title="실행 취소">${line('M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12')}</button><button type="button" data-history="redo" aria-label="다시 실행" title="다시 실행">${line('m15 4 6 6-6 6m6-6H10a6 6 0 0 0 0 12')}</button></div>
        <div class="study-tool-group"><label class="sr-only" for="studyParagraphStyle">문단 스타일</label><select id="studyParagraphStyle" title="문단 스타일 (제목 1~3: Ctrl+Alt+1~3)"><option value="paragraph">일반 텍스트</option>${[1,2,3,4,5,6].map(n=>`<option value="h${n}">제목 ${n}</option>`).join('')}<option value="code" disabled>코드 블록</option></select></div>
        <div class="study-tool-group study-size-group"><button type="button" data-size-step="-1" aria-label="글자 작게" title="글자 작게">−</button><label class="sr-only" for="studyFontSize">글자 크기</label><select id="studyFontSize" title="글자 크기"><option value="">기본</option>${(window.CodeWikiStudyEditor.fontSizes||[]).map(size=>`<option value="${size}">${size}</option>`).join('')}</select><button type="button" data-size-step="1" aria-label="글자 크게" title="글자 크게">+</button></div>
        <div class="study-tool-group">${formatButtons([['bold','굵게'],['italic','기울임'],['underline','밑줄'],['strike','취소선']])}</div>
        <div class="study-tool-group">${palette('textColor','글자색',window.CodeWikiStudyEditor.textColors||[])}${palette('highlight','형광펜',window.CodeWikiStudyEditor.highlightColors||[])}</div>
        <div class="study-tool-group">${formatButtons([['alignLeft','왼쪽 정렬'],['alignCenter','가운데 정렬'],['alignRight','오른쪽 정렬'],['alignJustify','양쪽 정렬']])}</div>
        <div class="study-tool-group">${formatButtons([['list','글머리 기호'],['orderedList','번호 목록'],['outdent','목록 내어쓰기'],['indent','목록 들여쓰기']])}</div>
        <div class="study-tool-group">${formatButtons([['quote','인용'],['code','코드 블록']])}<button type="button" data-table="table" title="표 삽입" aria-label="표 삽입">${icon('<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>')}</button><button type="button" id="studyInsertImage" title="이미지 삽입 (붙여넣기 · 드래그 지원)" aria-label="이미지 삽입">${icon('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m21 16-5-5-4 4-2-2-7 7"/>')}</button><input type="file" id="studyImageFile" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden>${formatButtons([['clear','서식 지우기']])}</div>
      </div>
      <div id="studyTableTools" class="study-table-tools" role="group" aria-label="표 편집" hidden><span>표 편집</span>${tableMenus.map(([label,items])=>`<details class="study-table-menu"><summary>${label}<span aria-hidden="true"> ▾</span></summary><div class="study-table-options" role="group" aria-label="${label} 방향">${items.map(([key,text,label])=>`<button type="button" data-table="${key}" aria-label="${label}" title="${label}">${text}</button>`).join('')}</div></details>`).join('')}<button type="button" data-table="deleteTable">표 삭제</button></div>
      </div>
      <div id="studyBody" class="study-rich-editor"></div>
      <footer class="study-note-footer"><span id="studyCount"></span><div><button type="button" id="studyReload">서버 글 불러오기</button></div></footer></div></section></div>
      <div id="studyImageLightbox" class="study-image-lightbox" role="dialog" aria-modal="true" aria-label="이미지 크게 보기" hidden><button type="button" id="studyLightboxClose" class="study-lightbox-close" aria-label="닫기" title="닫기 (Esc)">✕</button><img id="studyLightboxImg" class="study-lightbox-img" alt=""><p id="studyLightboxCaption" class="study-lightbox-caption"></p></div>`;
    setLibraryCollapsed(false);
    byId('studyLibraryToggle').addEventListener('click',()=>setLibraryCollapsed(!byId('studyLibraryContent').hidden));
    byId('studyNew').addEventListener('click',()=>createNote());
    byId('studyRetryList').addEventListener('click',()=>{void list();void folders?.load();});
    byId('studySearch').addEventListener('input',renderList);
    byId('studyImport').addEventListener('click',()=>byId('studyFile').click());
    byId('studyFile').addEventListener('change',async e=>{
      const files=Array.from(e.target.files||[]);e.target.value='';
      await importFiles(files);
    });
    byId('studyInsertImage').addEventListener('mousedown',e=>e.preventDefault());
    byId('studyInsertImage').addEventListener('click',()=>{closeToolMenus();byId('studyImageFile').click();});
    byId('studyImageFile').addEventListener('change',async e=>{
      const files=Array.from(e.target.files||[]);e.target.value='';
      await insertImageFiles(files);
    });
    byId('studyLightboxClose').addEventListener('click',closeImageLightbox);
    byId('studyImageLightbox').addEventListener('click',e=>{if(e.target===byId('studyImageLightbox'))closeImageLightbox();});
    const bodyEl=byId('studyBody');
    let dragDepth=0;
    const hasFileDrag=e=>Array.from(e.dataTransfer?.types||[]).includes('Files');
    const extractDroppedImages=dt=>Array.from(dt?.files||[]).filter(file=>Boolean(file&&(/^image\//i.test(file.type||'')||(!file.type&&/\.(png|jpe?g|webp|gif)$/i.test(file.name||'')))));
    bodyEl.addEventListener('dragenter',e=>{if(!hasFileDrag(e))return;dragDepth++;bodyEl.classList.add('study-drop-active');});
    bodyEl.addEventListener('dragover',e=>{if(!hasFileDrag(e))return;e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy';});
    bodyEl.addEventListener('dragleave',e=>{if(!hasFileDrag(e))return;if(dragDepth>0&&--dragDepth===0)bodyEl.classList.remove('study-drop-active');});
    bodyEl.addEventListener('drop',e=>{
      dragDepth=0;bodyEl.classList.remove('study-drop-active');
      const alreadyHandled=Boolean(e.defaultPrevented);
      if(hasFileDrag(e))e.preventDefault();
      if(alreadyHandled)return;
      const dropped=extractDroppedImages(e.dataTransfer);
      if(!dropped.length)return;
      void insertImageFiles(dropped,null);
    });
    editor=window.CodeWikiStudyEditor.create({element:bodyEl,onChange:body=>changed(body),onState:updateToolbar,
      resolveImage,onInsertImageFiles:(files,pos)=>void insertImageFiles(files,pos),onZoomImage:openImageLightbox,
      onLimit:()=>window.alert('본문은 20만 자까지 저장할 수 있습니다. 새 노트로 나눠 작성해 주세요.')});
    byId('studyTitle').addEventListener('input',()=>changed());
    byId('studyFontSize').addEventListener('change',e=>{editor.setFontSize(e.target.value);updateToolbar();});
    byId('studyParagraphStyle').addEventListener('change',e=>{editor.setParagraphStyle(e.target.value);updateToolbar();});
    host.querySelectorAll('[data-color-kind],[data-size-step]').forEach(button=>{
      button.addEventListener('mousedown',e=>e.preventDefault());
      button.addEventListener('click',()=>{
        closeToolMenus();
        if(button.dataset.colorKind)editor.setColor(button.dataset.colorKind,button.dataset.color);
        else {
          const sizes=window.CodeWikiStudyEditor.fontSizes,current=Number(editor.fontSize())||14;
          const step=Number(button.dataset.sizeStep),index=sizes.indexOf(current);
          editor.setFontSize(String(sizes[Math.max(0,Math.min(sizes.length-1,index+step))]));
        }
      });
    });
    byId('studySave').addEventListener('click',saveCurrent);
    byId('studyDownload').addEventListener('click',download);
    byId('studyReload').addEventListener('click',()=>void reload());
    byId('studyDelete').addEventListener('click',()=>void remove());
    host.querySelectorAll('[data-format],[data-history],[data-table]').forEach(button=>{
      const kind=button.dataset.format||button.dataset.history||button.dataset.table;
      const shortcut=window.CodeWikiStudyEditor.shortcut?.(kind,/Mac|iPhone|iPad/.test(window.navigator?.platform||''));
      if(shortcut)button.title=(button.title||button.textContent.trim())+' ('+shortcut+')';
      button.addEventListener('mousedown',e=>e.preventDefault());
      button.addEventListener('click',()=>{closeToolMenus();editor.command(kind);});
    });
    host.querySelectorAll('.study-table-menu,.study-color-menu').forEach(menu=>{
      menu.querySelector('summary').addEventListener('mousedown',e=>e.preventDefault());
      menu.addEventListener('toggle',()=>{if(menu.open)closeToolMenus(menu);});
    });
    const folderStore=store;
    folders=window.CodeWikiStudyFolders?.create({element:byId('studyFolders'),moveElement:byId('studyFolderMove'),listElement:byId('studyList'),
      call:(...args)=>folderStore.call(...args),getNote:()=>folderStore.current,getNotes:()=>notes,onChange:renderList});
    void folders?.load();
    fill();
  }
  function setLibraryCollapsed(collapsed) {
    byId('studyLayout').classList.toggle('library-collapsed',collapsed);
    byId('studyLibraryContent').hidden=collapsed;
    const button=byId('studyLibraryToggle'),label=collapsed?'내 필기 펼치기':'내 필기 접기';
    button.setAttribute('aria-expanded',String(!collapsed));
    button.setAttribute('aria-label',label);
    button.title=label;
  }
  function saveCurrent(){
    if(transition||!store?.current)return;
    if(uploadingImages){
      saveAfterImages=true;update();return;
    }
    void store.save({confirmConflict:revision=>visible()&&window.confirm(revision===0
      ?'서버에서 삭제된 노트입니다. 현재 글로 다시 만들까요?'
      :`서버에 다른 버전이 있습니다. 서버 버전 ${revision}을 현재 글로 덮어써서 저장할까요?`)});
  }
  function shortcuts(e) {
    if(e.key==='Escape'){
      const lb=byId('studyImageLightbox');
      if(lb&&!lb.hidden){e.preventDefault();closeImageLightbox();return;}
      const menu=host.querySelector('.study-table-menu[open],.study-color-menu[open]');
      if(menu){e.preventDefault();closeToolMenus();menu.querySelector('summary').focus();}
      return;
    }
    if(e.defaultPrevented||e.isComposing||!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey)return;
    if(e.key.toLowerCase()==='s'){
      e.preventDefault();
      if(!e.repeat)saveCurrent();
    }
  }
  function closeToolMenus(except=null){
    host.querySelectorAll('.study-table-menu[open],.study-color-menu[open]').forEach(menu=>{if(menu!==except)menu.open=false;});
  }
  function changed(body=store?.current?.body||'') {
    if(!store?.current)return;
    store.edit(byId('studyTitle').value,body);
  }
  function updateToolbar() {
    if(!editor)return;
    byId('studyFontSize').value=String(editor.fontSize?.()||'');
    byId('studyFontSize').disabled=editor.active('code');
    byId('studyParagraphStyle').value=editor.paragraphStyle?.()||'paragraph';
    host.querySelectorAll('[data-format]').forEach(button=>{
      if(button.dataset.format!=='clear')button.setAttribute('aria-pressed',String(editor.active(button.dataset.format)));
      button.disabled=!editor.can(button.dataset.format);
    });
    const inCode=editor.active('code');
    host.querySelectorAll('[data-size-step]').forEach(button=>button.disabled=inCode);
    host.querySelectorAll('.study-color-menu').forEach(menu=>{if(inCode)menu.open=false;menu.inert=inCode;});
    host.querySelectorAll('[data-color-kind]').forEach(button=>button.setAttribute('aria-pressed',String((editor.color?.(button.dataset.colorKind)||'')===button.dataset.color)));
    host.querySelectorAll('[data-history]').forEach(button=>button.disabled=!editor.can(button.dataset.history));
    host.querySelectorAll('[data-table]').forEach(button=>button.disabled=!editor.can(button.dataset.table));
    updateImageAction(inCode);
    byId('studyTableTools').hidden=!editor.active('table');
    if(byId('studyTableTools').hidden)host.querySelectorAll('.study-table-menu[open]').forEach(menu=>menu.open=false);
    byId('studyCount').textContent=editor.text().length.toLocaleString('ko-KR')+'자';
  }
  function updateSaveState(newerVersion) {
    const busy=store.busy||saveAfterImages;
    const canSave=store.dirty||uploadingImages>0;
    const savedAt=date((newerVersion||store.current)?.updated_at);
    const status=saveAfterImages?'이미지 삽입 후 저장 예정':store.status||
      (store.busy?'저장 중…':store.dirty?(store.current.revision?'저장 필요':'아직 저장하지 않음'):'');
    const message=[imageUploadMessage,status,newerVersion&&!store.conflicted?'서버에 더 최근 저장본이 있어요.':'',
      savedAt?'마지막 저장 '+savedAt:''].filter(Boolean).join(' · ');
    const statusEl=byId('studyStatus');
    if(statusEl.textContent!==message)statusEl.textContent=message;
    const saveButton=byId('studySave');
    const saveLabel=saveAfterImages?'저장 대기':store.busy?'저장 중…':store.conflicted?'현재 글로 저장':canSave?'저장':'저장됨';
    saveButton.disabled=busy||!canSave;
    saveButton.setAttribute('aria-busy',String(busy));
    saveButton.setAttribute('aria-label',saveLabel);
    const labelEl=byId('studySaveLabel');
    if(labelEl.textContent!==saveLabel)labelEl.textContent=saveLabel;
    saveButton.title=saveButton.disabled?saveLabel:saveLabel+' ('+(/Mac|iPhone|iPad/.test(window.navigator?.platform||'')?'⌘':'Ctrl')+'+S)';
  }
  function update() {
    if(!store||!byId('studyStatus'))return;
    const index=store.current?notes.findIndex(n=>n.id===store.current.id):-1;
    const previous=notes[index];
    // A restored draft keeps its original write revision, even if the list has a newer save.
    const newerVersion=previous?.revision>store.current?.revision?previous:null;
    updateSaveState(newerVersion);
    if(newerVersion)return;
    if(store.current&&store.current.revision){
      const titleInput=byId('studyTitle');
      if(!store.dirty&&titleInput&&titleInput.value!==store.current.title)titleInput.value=store.current.title;
      // Server-confirmed metadata (revision/timestamp) also updates the list while
      // the user keeps typing during a save; the unsaved title stays in the editor.
      const note={...store.current,body:undefined,title:store.dirty?(previous?.title??store.current.title):store.current.title};
      if(previous&&previous.title===note.title&&previous.updated_at===note.updated_at&&previous.revision===note.revision)return;
      // Selection and save timestamps never affect title-based list ordering.
      if(index<0)notes.unshift(note);else notes[index]=note;
      listChanges?.set(note.id,note);
      folders?.refresh();
      renderList();
    }
  }
  function fill() {
    closeToolMenus();
    closeImageLightbox();
    const n=store?.current;
    byId('studyEditor').hidden=!n;byId('studyEmpty').hidden=Boolean(n);
    if(n){byId('studyTitle').value=n.title;editor.setContent(n.body);updateToolbar();}
    else editor?.destroy();
    update();folders?.refresh();renderList();
  }
  function renderList() {
    if(!byId('studyList'))return;
    const q=byId('studySearch').value.trim().toLocaleLowerCase();
    const items=notes.filter(n=>(!folders||folders.includesNote(n))&&n.title.toLocaleLowerCase().includes(q)).sort(compareTitles);
    const markup=items.map(n=>`<button type="button" class="study-note-link${store?.current?.id===n.id?' active':''}" data-note="${esc(n.id)}" draggable="true" title="폴더로 드래그하여 이동"><strong>${esc(n.title)}</strong><span>${esc(date(n.updated_at))}</span></button>`).join('')||(!loading?'<p class="study-list-empty">'+(q?'검색 결과가 없습니다.':'저장된 노트가 없습니다.')+'</p>':'');
    if(markup===listMarkup)return;
    const listEl=byId('studyList');
    const activeNoteId=document.activeElement?.closest?.('[data-note]')?.dataset?.note;
    const scrollTop=listEl.scrollTop;
    listEl.innerHTML=markup;listMarkup=markup;
    listEl.scrollTop=scrollTop;
    listEl.querySelectorAll('[data-note]').forEach(b=>b.addEventListener('click',()=>void select(b.dataset.note)));
    if(activeNoteId&&listEl.contains?.(document.activeElement)===false){
      const match=listEl.querySelector?.(`[data-note="${CSS.escape ? CSS.escape(activeNoteId) : activeNoteId}"]`);
      if(match&&document.activeElement===document.body)match.focus({preventScroll:true});
    }
  }
  function renderDrafts() {
    if(!mounted||!store||host.hidden)return;
    const s=store,entries=s.otherDrafts();
    const details=byId('studyDrafts'),list=byId('studyDraftList');
    details.hidden=!entries.length;
    list.innerHTML=entries.map(({title,savedAt},index)=>
      `<button type="button" class="study-note-link" data-draft="${index}"><strong>${esc(title||'제목 없는 노트')}</strong><span>${esc(date(savedAt))} · 사본으로 열기</span></button>`
    ).join('');
    list.querySelectorAll('[data-draft]').forEach(button=>button.addEventListener('click',()=>{
      if(store!==s||transition||s.busy)return;
      const draft=entries[button.dataset.draft].read();
      if(!draft){renderDrafts();window.alert('이미 저장했거나 삭제한 임시 필기입니다.');return;}
      createNote((draft.title||'제목 없는 노트').slice(0,115)+' (사본)',draft.body);
    }));
  }
  async function list() {
    if(!store||loading)return;
    renderDrafts();
    const s=store,version=++loadVersion,changes=new Map();listChanges=changes;
    loading=true;byId('studyListStatus').textContent='목록 불러오는 중…';byId('studyRetryList').hidden=true;
    try {
      const data=await s.call('cw_list_study_notes');if(store!==s||loadVersion!==version)return;
      // Preserve saves/deletions completed while this older list was in flight.
      const merged=new Map((data||[]).map(note=>[note.id,note]));
      changes.forEach((note,id)=>{
        if(!note)merged.delete(id);
        else if(!merged.has(id)||note.revision>=merged.get(id).revision)merged.set(id,note);
      });
      notes=[...merged.values()];byId('studyListStatus').textContent='';
      if(s.current){
        const latest=merged.get(s.current.id);
        updateSaveState(latest?.revision>s.current.revision?latest:null);
      }
      // Open the most recently edited note only on an empty workspace. A restored
      // draft or a note chosen/created while loading always takes precedence.
      if(!s.current&&!transition&&visible()&&notes.length){
        const latest=notes.reduce((a,b)=>(Date.parse(b.updated_at)||0)>(Date.parse(a.updated_at)||0)?b:a);
        await select(latest.id);
      }
    }
    catch {if(store===s&&loadVersion===version){byId('studyListStatus').textContent='목록을 불러오지 못했습니다.';byId('studyRetryList').hidden=false;}}
    finally {if(store===s&&loadVersion===version){loading=false;listChanges=null;folders?.refresh();renderList();}}
  }
  async function select(id) {
    if(transition||store?.current?.id===id)return;
    if(uploadingImages){window.alert('이미지를 모두 넣고 저장한 뒤 다른 노트를 선택해 주세요.');return;}
    lock(true);const s=store;
    try {
      if(s.dirty){window.alert('현재 글을 저장한 뒤 다른 노트를 선택해 주세요.');return;}
      const localDraft=s.getDraft?.(id);
      if(localDraft&&window.confirm('이 노트에 저장되지 않은 로컬 임시 필기가 있습니다. 임시 필기를 불러올까요?')){
        if(s.restoreDraft(id)){fill();return;}
      }
      const n=await s.call('cw_get_study_note',{p_id:id});if(store!==s)return;if(!n)throw new Error();if(s.dirty){window.alert('현재 노트를 편집 중입니다. 저장 후 다시 선택해 주세요.');return;}if(!s.select(n))return;fill();
    }
    catch {if(store===s)window.alert('노트를 불러오지 못했습니다. 다시 시도해 주세요.');}
    finally {if(store===s)lock(false);}
  }
  function createNote(title='',body='') {
    if(transition||uploadingImages||!store)return;lock(true);const s=store;let created=false;
    try {
      if(s.dirty){window.alert('현재 글을 저장한 뒤 새 노트를 만들어 주세요.');return;}
      const nextTitle=(title||defaultNoteTitle()).slice(0,120);
      if(!s.select({id:crypto.randomUUID(),title:nextTitle,body,revision:0}))return;
      created=true;s.edit(nextTitle,body);fill();
    }
    finally {if(store===s){lock(false);if(created)byId('studyTitle').focus();}}
  }
  async function importFiles(files) {
    if(!files.length||transition||uploadingImages||!store)return;
    const s=store,skipped=[];let completed=0,stopped=false;
    lock(true);
    try {
      if(s.dirty){window.alert('현재 글을 저장한 뒤 파일을 가져와 주세요.');stopped=true;return;}
      for(let i=0;i<files.length;i++){
        const file=files[i];
        byId('studyImportStatus').textContent=`가져오는 중 ${i+1}/${files.length} · ${file.name}`;
        if(!/\.(txt|md)$/i.test(file.name)||file.size>800000){skipped.push(file.name);continue;}
        let body;
        try {body=await file.text();}
        catch {if(store!==s)return;skipped.push(file.name);continue;}
        if(store!==s)return;
        if(body.length>200000){skipped.push(file.name);continue;}
        const title=file.name.replace(/\.(txt|md)$/i,'').slice(0,120);
        s.select({id:crypto.randomUUID(),title,body,revision:0});s.edit(title,body);fill();
        // Await each save so a failure never replaces the unsaved imported draft.
        const saved=await s.save();if(store!==s)return;
        if(!saved){stopped=true;break;}
        completed++;
      }
    } finally {
      if(store===s){
        lock(false);
        byId('studyImportStatus').textContent=`${completed}개 가져오기 완료${skipped.length?' · '+skipped.length+'개 제외':''}${stopped?' · 저장 실패로 중단됨. 현재 노트를 저장한 뒤 나머지 파일을 다시 선택해 주세요.':''}`;
        if(skipped.length)window.alert('가져오지 못한 파일: '+skipped.join(', ')+'\nUTF-8 TXT·MD 파일인지 확인해 주세요. 파일당 본문은 20만 자까지 지원합니다.');
      }
    }
  }
  function download() {
    const n=store?.current;if(!n)return;
    // Keep the lossless editor payload: this download is also the note's backup.
    const blob=new Blob([n.body],{type:'text/markdown;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=(n.title||'필기').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function reload() {
    const s=store,n=s?.current;if(!n||transition||uploadingImages||s.busy)return;
    if(s.dirty&&!window.confirm('미저장 내용을 서버 글로 바꿀까요? 필요한 내용은 먼저 내려받아 주세요.'))return;
    lock(true);
    const originalTitle=n.title,originalBody=n.body;
    try {const fresh=await s.call('cw_get_study_note',{p_id:n.id});if(store!==s)return;if(!fresh){window.alert('서버에 없는 노트입니다. 현재 글은 유지합니다.');return;}if(s.current.title!==originalTitle||s.current.body!==originalBody){window.alert('불러오는 동안 작성한 내용이 있어 현재 글을 유지합니다.');return;}if(!s.select(fresh))return;fill();}
    catch {if(store===s)window.alert('서버 글을 불러오지 못했습니다.');}
    finally {if(store===s)lock(false);}
  }
  async function remove() {
    const s=store,n=s?.current;if(!n||transition||uploadingImages||s.busy)return;
    if(!window.confirm('이 노트를 삭제할까요? 삭제한 노트는 복구할 수 없습니다.'))return;
    lock(true);
    try {if(n.revision)await s.call('cw_delete_study_note',{p_id:n.id,p_revision:n.revision});if(store!==s)return;notes=notes.filter(item=>item.id!==n.id);listChanges?.set(n.id,null);if(!s.select(null)){renderList();window.alert('저장이 끝난 뒤 다시 확인해 주세요. 노트는 삭제되었습니다.');return;}fill();}
    catch {if(store===s)window.alert('삭제하지 못했습니다. 서버 글을 다시 확인해 주세요.');}
    finally {if(store===s)lock(false);}
  }
  window.CodeWikiStudy={setUser,leave(){if(visible()){history.replaceState(null,'','#doc/'+(window.CodeWikiApp?.getCurrentDocId()||'welcome-abap'));route();}}};
  host.addEventListener('keydown',shortcuts);
  window.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||host.hidden)return;
    const lb=byId('studyImageLightbox');
    if(lb&&!lb.hidden){e.preventDefault();closeImageLightbox();}
  });
  if (window.CodeWikiApp?.registerPage) window.CodeWikiApp.registerPage('study', route);
  else window.addEventListener('hashchange', route);
  window.addEventListener('pointerdown',e=>{
    if(host.hidden)return;
    host.querySelectorAll('.study-table-menu[open],.study-color-menu[open]').forEach(menu=>{if(!menu.contains(e.target))menu.open=false;});
  });
  window.addEventListener('beforeunload',e=>{if(store?.dirty||uploadingImages){e.preventDefault();e.returnValue='';}});
  window.addEventListener('focus',renderDrafts);
})();
