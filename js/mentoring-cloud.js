/* Keep IndexedDB originals intact. Only an authenticated mentor can open a server notebook. */
(() => {
  const model=window.CodeWikiMentoringModel;
  const uuid=()=>crypto.randomUUID();
  const hashPattern=/^[a-f0-9]{64}$/;
  async function fingerprint(value){
    const bytes=new TextEncoder().encode(JSON.stringify(value));
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function encode(blob){
    const bytes=new Uint8Array(await blob.arrayBuffer());
    const chunks=[];
    for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));
    return btoa(chunks.join(''));
  }
  function legacyActivity(record){
    const date=record.date||String(record.updatedAt||record.createdAt||'').slice(0,10);
    return {
      ...record,id:'legacy-'+record.id,title:record.title||'이전 개인 기록',date,revision:1,status:'active',
      task:record.activity||record.task||'',summary:record.reflection||record.summary||'',
      attachments:record.attachments||[]
    };
  }
  function create(actor,token,local,legacy){
    const auth=window.CodeWikiAuth;
    let state=null,rev=0,closed=false;
    const live=()=>{
      if(closed||auth.getSessionToken()!==token||auth.getCurrentUser()?.id!==actor||!model.member(actor))throw Error('session-changed');
    };
    async function rpc(action,params={}){
      live();
      const client=auth.getSupabaseClient();
      if(!client)throw Error('offline');
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),45000);
      try{
        const {data,error}=await client.rpc('cw_mentoring_'+action,{p_token:token,p_actor:actor,...params}).abortSignal(controller.signal);
        live();
        if(error){
          if(error.code==='PT409'||error.code==='40001')throw Error('conflict');
          if(error.code==='42501')throw Error('forbidden');
          if(error.code==='22023'&&error.message==='missing file')throw Error('missing-file');
          if(error.code==='22023')throw Error(error.message==='quota'?'quota':'files');
          throw Error('offline');
        }
        return data;
      }finally{clearTimeout(timer);}
    }
    async function upload(file,blob){
      if(!(blob instanceof Blob)||blob.size>5242880||(file.size!=null&&file.size!==blob.size))throw Error('missing-file');
      file.size=blob.size;
      file.blobHash=await rpc('put_file',{p_data:await encode(blob)});
      if(!hashPattern.test(file.blobHash))throw Error('files');
    }
    function accept(data){
      if(!Number.isSafeInteger(data?.revision)||data.revision<0||(!data.state&&data.revision!==0))throw Error('offline');
      const next=model.view(data.state||model.empty(),actor);
      state=next;rev=data.revision;
    }
    async function commit(next){
      const writeId=uuid();
      try{
        const result=await rpc('save',{p_expected:rev,p_state:next,p_write_id:writeId});
        if(result!==rev+1)throw Error('offline');
        rev=result;state=next;
      }catch(e){
        if(e.message!=='offline')throw e;
        // A timeout can arrive after the database committed. Never blindly overwrite a newer book.
        const current=await rpc('load');
        if(current.writeId!==writeId)throw e;
        accept(current);
      }
    }
    async function migrate(){
      const [source,old]=await Promise.all([local.read(),legacy.list()]);
      live();
      if(!source.activities.length&&!source.folders.length&&!old.length)return 0;
      const next=structuredClone(state);
      const imported=new Set(next.imports||[]);
      const folderIds=new Map();
      let count=0;
      for(const folder of source.folders){
        const tag=await fingerprint(['folder',folder]);
        const match=next.folders.find(f=>f.name===folder.name);
        if(match){folderIds.set(folder.id,match.id);imported.add(tag);continue;}
        if(imported.has(tag))continue;
        const id=next.folders.some(f=>f.id===folder.id)?uuid():folder.id;
        next.folders.push({...folder,id});folderIds.set(folder.id,id);imported.add(tag);
      }
      async function add(item,previous){
        const original=item.id;
        const related={};
        if(!previous){
          for(const bucket of ['drafts','submissions','feedback']){
            related[bucket]=Object.values(source[bucket]).filter(row=>row.activity===original);
          }
          related.comments=source.comments.filter(row=>row.activity===original);
          related.checklist=source.checklists[original];
          related.folder=source.folderAssignments[original];
        }
        const tag=await fingerprint([item,related]);
        if(imported.has(tag))return;
        const copy=structuredClone(item);
        if(next.activities.some(a=>a.id===original)){
          copy.id=uuid();copy.title=String(copy.title).slice(0,108)+' (이전 기록)';
        }
        for(const f of copy.attachments||[]){
          await upload(f,previous?await legacy.file(previous.id,f.id):await local.file(original,actor,f.id));
        }
        for(const bucket of ['drafts','submissions','feedback']){
          for(const row of related[bucket]||[]){
            const other=structuredClone(row);
            for(const f of other.attachments||[])await upload(f,await local.file(original,row.owner,f.id));
            other.activity=copy.id;next[bucket][model.key(copy.id,row.owner)]=other;
          }
        }
        for(const c of related.comments||[])next.comments.push({...c,activity:copy.id});
        if(related.checklist)next.checklists[copy.id]=related.checklist;
        if(folderIds.has(related.folder))next.folderAssignments[copy.id]=folderIds.get(related.folder);
        next.activities.push(copy);imported.add(tag);count++;
      }
      for(const a of source.activities)await add(a);
      for(const record of old)await add(legacyActivity(record),record);
      if(imported.size!==(next.imports||[]).length){
        next.imports=[...imported];
        await commit(next);
      }
      return count;
    }
    async function execute(command,uploads=[]){
      live();
      if(!state)throw Error('offline');
      const restore=command.type==='recover';
      const base=restore?model.apply(state,actor,{type:'create',id:command.id,date:command.value.date}):state;
      const next=model.apply(base,actor,restore?{...command,type:'activity',revision:1}:command);
      if(command.type==='activity'||restore){
        const before=state.activities.find(a=>a.id===command.id);
        const updated=next.activities.find(a=>a.id===command.id);
        for(const f of updated.attachments){
          const data=uploads.find(u=>u.id===f.id);
          if(data)await upload(f,data.blob);
          else f.blobHash=(restore?command.value:before).attachments?.find(item=>item.id===f.id)?.blobHash;
          if(!hashPattern.test(f.blobHash))throw Error('missing-file');
        }
      }
      await commit(next);
      return model.view(state,actor);
    }
    return {
      close(){closed=true;},
      async read(){
        accept(await rpc('load'));
        this.notice='';
        try{
          const imported=await migrate();
          if(imported)this.notice='이 브라우저에서 활동 '+imported+'건을 서버에 복사했습니다. 원본은 그대로 보관합니다.';
        }catch(e){
          if(e.message==='session-changed'||e.message==='forbidden')throw e;
          this.notice='이전 기록을 모두 옮기지 못했습니다. 브라우저 원본은 유지됩니다. 새로고침으로 다시 시도하세요.';
        }
        return model.view(state,actor);
      },
      execute,
      async file(activity,owner,id){
        const entry=owner===actor?state.activities.find(a=>a.id===activity):state.submissions[model.key(activity,owner)];
        const file=entry?.attachments?.find(f=>f.id===id);
        if(!file?.blobHash)return null;
        const data=await rpc('get_file',{p_digest:file.blobHash});
        if(typeof data!=='string')throw Error('missing-file');
        const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
        if(bytes.length!==file.size)throw Error('missing-file');
        const type=['image/png','image/jpeg','image/gif','image/webp'].includes(file.type)?file.type:'application/octet-stream';
        return new Blob([bytes],{type});
      }
    };
  }
  window.CodeWikiMentoringCloud={create};
})();
