/* One bounded heartbeat per minute while visible; realtime wakeup verifies authoritatively in Postgres. */
(() => {
  const SIGNAL_CHANNEL = 'cw:session-signal';
  const SIGNAL_EVENT = 'session_check';
  let session=null,timer=null,wakeTimer=null,signalChannel=null,accountChannel=null,accountChannelTopic=null,accountSignalSetupPromise=null,signalClient=null,accountSignalSeq=0,liveSeq=0;
  const ADMIN_HASHES = new Set(['#admin/students','#admin/accounts','#admin/approvals','#admin/logins','#admin/notices','#admin/dashboard','#admin/controls','#admin/insights','#admin/security']);
  const listing=s=>s?.role==='admin'&&ADMIN_HASHES.has(window.location.hash);
  const publish=value=>window.CodeWikiAdminMembers?.setPresence(value);
  const publishLive=value=>window.CodeWikiAdminMembers?.setLivePresence?.(value);
  async function accountSignalTopic(userId){
    const webCrypto=typeof crypto!=='undefined'?crypto:null;
    if(!userId||typeof webCrypto?.subtle?.digest!=='function'||typeof TextEncoder!=='function')return null;
    try{
      const bytes=new TextEncoder().encode('cw-acct-wake-v1:'+String(userId));
      const digest=await webCrypto.subtle.digest('SHA-256',bytes);
      const hex=Array.from(new Uint8Array(digest).slice(0,8),b=>b.toString(16).padStart(2,'0')).join('');
      return 'cw:acct:'+hex;
    }catch{return null;}
  }
  function onWakeSignal(s){
    if(session!==s||s.stopped)return;
    const now=Date.now();
    if(now-s.wakeAt<10000)return;
    s.wakeAt=now;
    if(document.hidden){s.needsVerify=true;return;}
    s.needsVerify=true;
    clearTimeout(wakeTimer);
    const jitter=150+Math.floor(Math.random()*550);
    wakeTimer=setTimeout(()=>{wakeTimer=null;if(session===s&&!s.stopped)void tick(true);},jitter);
  }
  function teardownSignal(){
    accountSignalSeq++;
    accountSignalSetupPromise=null;
    clearTimeout(wakeTimer);wakeTimer=null;
    const ch=signalChannel,acctCh=accountChannel,client=signalClient;
    signalChannel=null;accountChannel=null;accountChannelTopic=null;signalClient=null;
    if(ch){
      try{client?.removeChannel?.(ch);}catch{}
    }
    if(acctCh){
      try{client?.removeChannel?.(acctCh);}catch{}
    }
  }
  function setupSignal(s){
    teardownSignal();
    if(!s)return;
    const client=window.CodeWikiAuth?.getSupabaseClient?.();
    if(typeof client?.channel!=='function')return;
    signalClient=client;
    if(s.role==='student'){
      try{
        const ch=client.channel(SIGNAL_CHANNEL);
        signalChannel=ch;
        ch.on('broadcast',{event:SIGNAL_EVENT},()=>onWakeSignal(s)).subscribe();
      }catch{teardownSignal();return;}
    }
    const webCrypto=typeof crypto!=='undefined'?crypto:null;
    if(s.id&&typeof webCrypto?.subtle?.digest==='function'){
      const seq=++accountSignalSeq;
      const setup=accountSignalTopic(s.id).then(topic=>{
        if(!topic||session!==s||s.stopped||seq!==accountSignalSeq||signalClient!==client)return;
        try{
          const ch=client.channel(topic);
          accountChannel=ch;
          accountChannelTopic=topic;
          ch.on('broadcast',{event:SIGNAL_EVENT},()=>onWakeSignal(s)).subscribe();
        }catch{accountChannel=null;accountChannelTopic=null;}
      }).finally(()=>{if(accountSignalSetupPromise===setup)accountSignalSetupPromise=null;});
      accountSignalSetupPromise=setup;
    }
  }
  async function broadcastWake(topic,existingChannel=null){
    if(!topic)return false;
    const client=window.CodeWikiAuth?.getSupabaseClient?.();
    if(!existingChannel&&typeof client?.channel!=='function')return false;
    let ch=existingChannel,owned=!existingChannel;
    try{
      if(!ch)ch=client.channel(topic);
      if(typeof ch.httpSend==='function'){
        const res=await ch.httpSend(SIGNAL_EVENT,{at:Date.now()});
        return res?.success===true||res==='ok';
      }
      const status=await ch.send({type:'broadcast',event:SIGNAL_EVENT,payload:{at:Date.now()}});
      return status==='ok';
    }catch{return false;}
    finally{if(owned&&ch){try{client?.removeChannel?.(ch);}catch{}}}
  }
  function notifySessionCheck(){
    return broadcastWake(SIGNAL_CHANNEL);
  }
  async function notifyAccountSessionCheck(userId){
    if(session?.id===userId&&accountSignalSetupPromise){
      try{await accountSignalSetupPromise;}catch{}
    }
    const topic=await accountSignalTopic(userId);
    if(!topic)return false;
    if(session?.id===userId)session.wakeAt=Date.now();
    const existing=accountChannel&&accountChannelTopic===topic?accountChannel:null;
    return broadcastWake(topic,existing);
  }
  function schedule(s,delay=60000){clearTimeout(timer);if(session===s&&!s.stopped&&!document.hidden)timer=setTimeout(()=>void tick(),Math.max(1000,delay));}
  async function tick(force=false){
    const s=session;if(!s||s.stopped||document.hidden||s.busy)return;
    const forceCheck=Boolean(force||s.needsVerify);
    const list=listing(s),now=Date.now();
    if(!forceCheck&&now<s.retryAt){schedule(s,s.retryAt-now);return;}
    if(!forceCheck&&now-s.at<55000&&(!list||now-s.listAt<55000)){
      const refAt=list?Math.min(s.at,s.listAt):s.at;
      schedule(s,60000-(now-refAt));
      return;
    }
    s.needsVerify=false;
    s.busy=true;
    const controller=new AbortController();s.controller=controller;let deadline,failed=false;
    try{
      const client=window.CodeWikiAuth?.getSupabaseClient();
      if(!client)throw Error('no-client');
      const request=client.rpc('cw_presence_heartbeat',{p_token:s.token,p_list:list});
      const timeout=new Promise((_,reject)=>{deadline=setTimeout(()=>{controller.abort();reject(Error('timeout'));},15000);});
      const result=await Promise.race([typeof request?.abortSignal==='function'?request.abortSignal(controller.signal):request,timeout]);
      if(result.error)throw result.error;
      if(session!==s)return;
      const doneAt=Date.now();
      s.at=doneAt;if(list)s.listAt=doneAt;s.retryAt=0;
      if(list&&listing(s)){
        publish(Array.isArray(result.data)?result.data:false);
        if(typeof window.CodeWikiAdminMembers?.setLivePresence==='function'){
          const seq=++liveSeq;
          Promise.resolve(client.rpc('cw_admin_live_presence',{p_token:s.token}))
            .then(liveRes=>{
              if(session===s&&seq===liveSeq&&listing(s)&&!liveRes?.error&&liveRes?.data&&Array.isArray(liveRes.data.online)){
                publishLive(liveRes.data);
              }
            }).catch(()=>{});
        }
      }
    }catch(error){
      failed=true;
      if(session===s){
        if(list&&listing(s))publish(false);
        if(error?.code==='42501'){
          s.stopped=true;clearTimeout(timer);teardownSignal();
          const detail=error?.details||error?.detail;
          if(detail==='CW_ADMIN_LOGOUT'&&typeof window.CodeWikiAuth?.handleForcedLogout==='function'){
            window.CodeWikiAuth.handleForcedLogout('관리자에 의해 로그아웃되었습니다.',{reason:'admin_logout'});
          }else if(detail==='CW_SESSION_REPLACED'&&typeof window.CodeWikiAuth?.handleForcedLogout==='function'){
            window.CodeWikiAuth.handleForcedLogout('다른 곳에서 로그인되어 자동 로그아웃되었습니다.',{reason:'another_login'});
          }else{
            void window.CodeWikiAuth?.refresh?.();
          }
        }else{
          if(forceCheck)s.needsVerify=true;
          s.retryAt=Date.now()+10000;
        }
      }
    }
    finally{
      clearTimeout(deadline);s.busy=false;s.controller=null;
      if(session===s&&!s.stopped){
        schedule(s,failed?10000:60000);
        if(!failed&&s.needsVerify)void tick(true);
        else if(!failed&&!list&&listing(s))void tick();
      }
    }
  }
  function setUser(user){
    const token=window.CodeWikiAuth?.getSessionToken();
    if(session?.id===user?.id&&session?.token===token&&session?.role===user?.role&&session?.status===user?.status)return;
    clearTimeout(timer);teardownSignal();session?.controller?.abort();liveSeq++;session=null;publish(null);
    if(token&&(user?.role==='admin'||(user?.role==='student'&&user.status==='approved'))){
      session={id:user.id,role:user.role,status:user.status,token,at:0,listAt:0,retryAt:0,wakeAt:0,needsVerify:false,busy:false,stopped:false};
      setupSignal(session);
      void tick();
    }
  }
  document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden)void tick();});
  window.addEventListener('hashchange',()=>{if(listing(session))void tick();});
  window.CodeWikiPresence={setUser,refresh:(force=false)=>void tick(Boolean(force)),notifySessionCheck,notifyAccountSessionCheck};
})();
