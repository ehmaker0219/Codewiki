/* Preserve the original notebook for imports. Recovery drafts use separate, owner-scoped keys. */
(() => {
  const model=window.CodeWikiMentoringModel;
  let opening;
  function database(){
    if(!opening)opening=new Promise((resolve,reject)=>{
      const request=indexedDB.open('codewiki-mentoring-team-v1',1);let rejected=false;
      request.onupgradeneeded=()=>{request.result.createObjectStore('team');request.result.createObjectStore('files');};
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>{rejected=true;reject(Error('storage-blocked'));};
      request.onsuccess=()=>{const db=request.result;if(rejected){db.close();return;}db.onversionchange=()=>{db.close();opening=null;};db.onclose=()=>{opening=null;};resolve(db);};
    }).catch(error=>{opening=null;throw error;});
    return opening;
  }
  const fileKey=(activity,owner,id)=>`${activity}:${owner}:${id}`;
  function references(state,owner){
    const refs=new Set();
    for(const a of state.activities)for(const f of a.attachments||[]){
      if(f.owner)refs.add(fileKey(a.id,f.owner,f.id));
      else if(owner)refs.add(fileKey(a.id,owner,f.id));
      else for(const m of model.members)refs.add(fileKey(a.id,m.id,f.id));
    }
    for(const collection of [state.drafts,state.submissions])for(const item of Object.values(collection))for(const f of item.attachments||[])refs.add(fileKey(item.activity,item.owner,f.id));
    return refs;
  }
  async function transaction(mode,work){
    const db=await database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(['team','files'],mode);let result,error;
      tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error||tx.error||Error('storage'));tx.onerror=()=>{};
      const fail=e=>{error=e;tx.abort();};
      try{work(tx,value=>{result=value;},fail);}catch(e){fail(e);}
    });
  }
  function create(actor){
    if(!model.member(actor))throw Error('forbidden');
    const storeKey=model.storageKeyFor(actor);
    const draftPrefix='unsent:'+actor+':';
    return {
      draft:record=>transaction('readwrite',tx=>{
        tx.objectStore('team').put(record,draftPrefix+record.id);
      }),
      // Another tab may have replaced this draft since the recovery list was read.
      // Compare and delete in one transaction. Older records only have a timestamp.
      removeDraft:expected=>transaction('readwrite',(tx,done)=>{
        const drafts=tx.objectStore('team'),key=draftPrefix+expected.id,req=drafts.get(key);
        req.onsuccess=()=>{
          const current=req.result;
          if(!current)return;
          if(current.stamp!==expected.stamp||current.at!==expected.at){done(current);return;}
          drafts.delete(key);
        };
      }),
      drafts:()=>transaction('readonly',(tx,done)=>{
        const req=tx.objectStore('team').getAll(IDBKeyRange.bound(draftPrefix,draftPrefix+'\uffff'));
        req.onsuccess=()=>done(req.result);
      }),
      read:()=>transaction('readonly',(tx,done)=>{
        const req=tx.objectStore('team').get(storeKey);req.onsuccess=()=>done(model.view(req.result||model.empty(),actor));
      }),
      execute:(command,uploads=[])=>transaction('readwrite',(tx,done,fail)=>{
        const table=tx.objectStore('team'),blobs=tx.objectStore('files'),req=table.get(storeKey);
        req.onsuccess=()=>{
          try{
            const before=req.result||model.empty(),after=model.apply(before,actor,command),refs=references(after,actor);
            if(uploads.length&&command.type!=='activity')throw Error('files');
            for(const f of uploads){
              const metadata=after.activities.find(a=>a.id===command.id)?.attachments.find(a=>a.id===f.id);
              if(!metadata||!(f.blob instanceof Blob)||metadata.size!==f.blob.size)throw Error('files');
              blobs.put(f.blob,fileKey(command.id,actor,f.id));
            }
            for(const ref of references(before,actor))if(!refs.has(ref))blobs.delete(ref);
            table.put(after,storeKey);done(model.view(after,actor));
          }catch(e){fail(e);}
        };
      }),
      file:(activity,owner,id)=>transaction('readonly',(tx,done)=>{
        const req=tx.objectStore('team').get(storeKey);req.onsuccess=()=>{
          const state=model.view(req.result||model.empty(),actor),k=model.key(activity,owner);
          const own=owner===actor?state.activities.find(a=>a.id===activity):null;
          if(![own,state.drafts[k],state.submissions[k]].some(s=>s?.attachments?.some(f=>f.id===id))){done(null);return;}
          const f=tx.objectStore('files').get(fileKey(activity,owner,id));f.onsuccess=()=>done(f.result||null);
        };
      })
    };
  }
  window.CodeWikiMentoringTeamStore={create};
})();
