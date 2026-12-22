/* Private draft persistence and serialized, revision-checked server writes. */
(() => {
  function resolveTabId() {
    const fresh=globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
    try {
      const ss = globalThis.sessionStorage;
      if (!ss) return fresh;
      const storageKey = 'codewiki_study_tab_v1';
      const previous=ss.getItem(storageKey);
      // Duplicating a browser tab also copies its sessionStorage. An ordinary
      // reload releases this marker on pagehide, a duplicate inherits it.
      const activeKey=storageKey+':active';
      const id=previous&&!ss.getItem(activeKey)?previous:fresh;
      ss.setItem(storageKey,id);
      const mark=active=>{
        try {if(active)ss.setItem(activeKey,id);else if(ss.getItem(activeKey)===id)ss.removeItem(activeKey);} catch {}
      };
      window.addEventListener?.('pagehide',()=>mark(false));
      window.addEventListener?.('pageshow',()=>mark(true));
      mark(true);
      return id;
    } catch { /* Keep this page isolated even if session storage is disabled. */ }
    return fresh;
  }
  let pageTab;
  function create({rpc,storage,owner,token,onChange=()=>{},requestTimeout=15000,tabId}) {
    const isConflict=error=>error?.code==='PT409'||error?.code==='40001';
    const legacyKey='codewiki_study_draft_v1:'+owner;
    const prefix=legacyKey+':tab:';
    const myTab=tabId||(pageTab??=resolveTabId());
    const key=prefix+encodeURIComponent(myTab);
    const conflictMessage='서버에 다른 버전이 있습니다. 현재 글로 저장하면 서버 글을 바꿉니다.';
    let current=null,dirty=false,alive=true,pending=null,saving=false,conflicted=false,sequence=0,inFlightSeq=-1,queued=false,status='',cacheFailed=false;
    // Keep the existing per-note format, but never read/modify/write another
    // tab's slot. This also prevents concurrent edits to different notes racing.
    let ownedId=null,conflictRevision=null;
    const serverRevision=note=>note===null?0:Number.isInteger(note?.revision)&&note.revision>0?note.revision:null;
    const legacyIds=new Set();
    const emit=()=>{if(alive)onChange();};
    const validDraft=d=>d&&/^[a-f0-9-]{36}$/i.test(d.id)&&typeof d.title==='string'&&d.title.length<=120&&typeof d.body==='string'&&d.body.length<=200000&&Number.isInteger(d.revision)&&d.revision>=0;
    const isOwnDraft=d=>!d?.ownerTab||d.ownerTab===myTab;
    function readDrafts(slot) {
      let raw=null;
      try {raw=JSON.parse(storage.getItem(slot)||'null');} catch {return {};}
      if(!raw||typeof raw!=='object')return {};
      if(raw.v===2&&raw.drafts&&typeof raw.drafts==='object')return {...raw.drafts};
      return validDraft(raw)?{[raw.id]:raw}:{}; // legacy single-draft format
    }
    function writeDrafts(slot,drafts) {
      if(Object.keys(drafts).length)storage.setItem(slot,JSON.stringify({v:2,drafts}));
      else storage.removeItem(slot);
    }
    function readOwnDrafts() {
      const drafts=readDrafts(key);
      const legacy=readDrafts(legacyKey);
      for(const [id,d] of Object.entries(legacy)) {
        if(!validDraft(d)||d.id!==id||!isOwnDraft(d))continue;
        legacyIds.add(id);
        drafts[id]??=d;
      }
      return drafts;
    }
    // Recovery is opt-in. Copy to a new note, never take ownership of a
    // different tab's live buffer or write the recovered text to the server.
    function otherDrafts() {
      if(!alive)return [];
      const entries=[];
      const collect=slot=>{
        for(const d of Object.values(readDrafts(slot))) {
          if(!validDraft(d)||(slot===legacyKey&&isOwnDraft(d)))continue;
          const {id,title,savedAt}=d;
          entries.push({title,savedAt,read:()=>{
            const latest=alive&&readDrafts(slot)[id];
            return validDraft(latest)&&latest.id===id?latest:null;
          }});
        }
      };
      collect(legacyKey);
      try {
        for(let i=0;i<storage.length;i++){
          const slot=storage.key(i);
          if(slot?.startsWith(prefix)&&slot!==key)collect(slot);
        }
      } catch { /* Other tabs may have no accessible storage. */ }
      return entries.sort((a,b)=>(b.savedAt||0)-(a.savedAt||0));
    }
    const persist=()=>{
      try {
        const drafts=readDrafts(key);
        const previous=ownedId;
        if(current&&dirty){
          if(ownedId&&ownedId!==current.id)delete drafts[ownedId];
          drafts[current.id]={...current,saveConflict:conflicted,conflictRevision,savedAt:Date.now(),ownerTab:myTab};
          ownedId=current.id;
        } else if(ownedId){
          delete drafts[ownedId];
          ownedId=null;
        } else {cacheFailed=false;return;}
        writeDrafts(key,drafts);
        // Retire a legacy copy only after the new slot or server save succeeds.
        if(legacyIds.has(previous)){
          const legacy=readDrafts(legacyKey);
          if(legacy[previous]&&isOwnDraft(legacy[previous])){
            delete legacy[previous];
            writeDrafts(legacyKey,legacy);
          }
          legacyIds.delete(previous);
        }
        cacheFailed=false;
      }
      catch {cacheFailed=true;}
    };
    async function call(name,args={}) {
      const controller=new AbortController();let timer;
      try {
        const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{
          reject(Object.assign(new Error('request-timeout'),{code:'TIMEOUT'}));controller.abort();
        },requestTimeout);});
        const request=rpc(name,{p_token:token,...args});
        const result=await Promise.race([typeof request?.abortSignal==='function'?request.abortSignal(controller.signal):request,timeout]);
        if(result.error)throw result.error;return result.data;
      } finally {clearTimeout(timer);}
    }
    function applyRestoredDraft(rawDraft) {
      const d={...rawDraft};
      const own=isOwnDraft(d);
      conflicted=d.saveConflict===true;
      conflictRevision=conflicted&&Number.isInteger(d.conflictRevision)&&d.conflictRevision>=0?d.conflictRevision:null;
      delete d.saveConflict;delete d.conflictRevision;delete d.savedAt;delete d.ownerTab;
      current=d;dirty=true;ownedId=own?d.id:null;
      status=conflicted?conflictMessage:'이 브라우저의 미저장 필기를 복원했습니다.';
    }
    function restore() {
      try {
        const ownDrafts=Object.values(readOwnDrafts()).filter(d=>validDraft(d)&&isOwnDraft(d));
        if(!ownDrafts.length)return;
        const latest=ownDrafts.reduce((a,b)=>(Number(b.savedAt)||0)>(Number(a.savedAt)||0)?b:a);
        applyRestoredDraft(latest);
      } catch {status='임시 필기를 복원하지 못했습니다.';}
    }
    function getDraft(id) {
      if(!id)return null;
      const d=readOwnDrafts()[id];
      return validDraft(d)&&isOwnDraft(d)?d:null;
    }
    function restoreDraft(id) {
      if(saving)return false;
      const d=getDraft(id);
      if(!d)return false;
      applyRestoredDraft(d);
      sequence++;
      emit();
      return true;
    }
    function edit(title,body) {if(!alive||!current||(current.title===title&&current.body===body&&current.revision>0))return;current={...current,title,body};sequence++;dirty=true;status=conflicted?conflictMessage:'저장 대기';persist();emit();}
    function select(note) {if(saving)return false;current=note?{...note}:null;dirty=false;conflicted=false;conflictRevision=null;sequence++;status='';persist();emit();return true;}
    async function drain(overrideRevision=null) {
      let nextOverride=overrideRevision;
      do {
        queued=false;
        if(alive&&dirty&&current) {
          const snapshot={...current}, seq=sequence;
          const baseRevision=nextOverride!==null?nextOverride:snapshot.revision;
          const resolving=nextOverride!==null;
          nextOverride=null;
          inFlightSeq=seq;
          status='저장 중…';emit();
          try {
            const title=snapshot.title.trim()||'제목 없는 노트';
            let data;
            try {data=await call('cw_save_study_note',{p_id:snapshot.id,p_title:title,p_body:snapshot.body,p_revision:baseRevision});}
            catch(error){
              // A timed-out response may have committed. Accept only an exact,
              // owner-scoped readback; never overwrite a different server revision.
              if(!isConflict(error))throw error;
              conflictRevision=null;
              try {data=await call('cw_get_study_note',{p_id:snapshot.id});}
              catch {throw error;}
              conflictRevision=serverRevision(data);
              if(!data||data.title!==title||data.body!==snapshot.body||!Number.isInteger(data.revision)||data.revision<=baseRevision)throw error;
            }
            if(!alive)return false;
            if(!data||!Number.isInteger(data.revision)||data.revision<=baseRevision)throw Object.assign(new Error('invalid-save-response'),{code:'INVALID_RESPONSE'});
            conflicted=false;conflictRevision=null;
            current={...current,revision:data.revision,updated_at:data.updated_at||current.updated_at};
            if(sequence===seq){current.title=data.title;dirty=false;status='저장됨';}
            else status='저장 대기';
            persist();emit();
          } catch(error) {
            if(alive){
              conflicted=resolving||isConflict(error);
              status=isConflict(error)?conflictMessage:error.code==='TIMEOUT'?'저장 응답이 지연됩니다. 작성 내용은 유지됩니다. 다시 저장해 주세요.':error.code==='42501'?'로그인이 만료되었습니다. 다시 로그인하면 임시 필기를 복원합니다.':error.code==='22023'?'제목은 120자, 본문은 20만 자까지 저장할 수 있습니다.':error.code==='INVALID_RESPONSE'?'저장 결과를 확인하지 못했습니다. 작성 내용은 유지됩니다.':'저장하지 못했습니다. 작성 내용은 유지됩니다. 다시 시도해 주세요.';
              persist();emit();
            }
            return false;
          }
        }
      } while(queued&&alive&&dirty&&current&&!conflicted);
      return alive&&!dirty;
    }
    function save({confirmConflict}={}) {
      if(pending){
        // An approved overwrite can still be in flight. Drain another explicit
        // save only after that write succeeds and supplies a new revision.
        if(alive&&dirty&&inFlightSeq>=0&&sequence!==inFlightSeq)queued=true;
        return pending;
      }
      if(!alive)return Promise.resolve(false);
      if(conflicted&&typeof confirmConflict!=='function')return Promise.resolve(false);
      if(!dirty||!current)return Promise.resolve(true);
      saving=true;
      pending=(async()=>{
        let targetRevision=null;
        if(conflicted){
          // Only legacy drafts and failed readbacks lack a known conflict version.
          // Never silently advance the write target to a newer edit.
          if(conflictRevision===null){
            status='서버 버전 확인 중…';emit();
            try {
              const fresh=await call('cw_get_study_note',{p_id:current.id});
              if(!alive)return false;
              conflictRevision=serverRevision(fresh);
            } catch {if(!alive)return false;}
            if(conflictRevision===null){
              status='서버 버전을 확인하지 못했습니다. 현재 글은 유지됩니다.';persist();emit();
              return false;
            }
            status=conflictMessage;persist();
          }
          targetRevision=conflictRevision;
          if(confirmConflict(targetRevision)!==true||!alive)return false;
        }
        return drain(targetRevision);
      })().finally(()=>{pending=null;saving=false;queued=false;inFlightSeq=-1;emit();});return pending;
    }
    restore();
    return {get current(){return current;},get dirty(){return dirty;},get busy(){return saving;},
      get status(){return cacheFailed?'브라우저 임시 저장을 사용할 수 없습니다. 저장하거나 내려받아 주세요.':status;},
      edit,select,save,call,getDraft,restoreDraft,otherDrafts,dispose(){alive=false;},get conflicted(){return conflicted;},get alive(){return alive;}};
  }
  window.CodeWikiStudyStore={create};
})();
