-- Only in the disposable PostgreSQL regression database. All RPCs below use
-- the actual anon/authenticated privileges, not a privileged test bypass.
begin;
reset role;
do $fixtures$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); adm uuid := gen_random_uuid();
  expired uuid := gen_random_uuid(); pending uuid := gen_random_uuid();
  role_name text; tab text;
begin
  insert into public.cw_users(username,password_hash,full_name,role,status,session_token,session_expires_at)
  values ('sync_a','fixture','A','student','approved',a,now()+interval '1 hour'),
         ('sync_b','fixture','B','student','approved',b,now()+interval '1 hour'),
         ('sync_adm','fixture','Admin','admin','approved',adm,now()+interval '1 hour'),
         ('sync_exp','fixture','Expired','student','approved',expired,now()-interval '1 hour'),
         ('sync_pending','fixture','Pending','student','pending',pending,now()+interval '1 hour');
  perform set_config('test.a',a::text,true);
  perform set_config('test.uid',(select id::text from public.cw_users where session_token=a),true);
  perform set_config('test.b',b::text,true);
  perform set_config('test.adm',adm::text,true);
  perform set_config('test.expired',expired::text,true);
  perform set_config('test.pending',pending::text,true);
  perform set_config('test.file',gen_random_uuid()::text,true);
  perform set_config('test.extra',gen_random_uuid()::text,true);
  foreach role_name in array array['anon','authenticated'] loop
    assert not has_schema_privilege(role_name, 'cw_auth_private', 'usage');
    assert not has_function_privilege(role_name,'cw_auth_private.planner_owner(uuid,boolean)','execute');
    foreach tab in array array['cw_auth_private.planner_snapshots','cw_auth_private.planner_chunks'] loop
      assert (select relrowsecurity from pg_class where oid = tab::regclass);
      assert not has_table_privilege(role_name,tab,'SELECT,INSERT,UPDATE,DELETE');
    end loop;
  end loop;
  assert (select count(*) = 4 and not bool_or(prosecdef) from pg_proc
    where pronamespace = 'public'::regnamespace and proname in
    ('cw_planner_read','cw_planner_put_chunk','cw_planner_get_chunk','cw_planner_save'));
end;
$fixtures$;

set local role anon;
do $sync$
declare
  a uuid := current_setting('test.a')::uuid;
  b uuid := current_setting('test.b')::uuid;
  adm uuid := current_setting('test.adm')::uuid;
  doc uuid := current_setting('test.file')::uuid;
  extra uuid := current_setting('test.extra')::uuid;
  denied uuid; invalid text; bad jsonb;
  base jsonb := '{"lists":null,"screen":null,"selected":null,"views":{},"files":[]}';
  snapshot jsonb := '{"lists":{"active":0,"lists":[{"title":"과제 1","program":"report","draft":"입력 중","items":[{"text":"Report","done":true}]}]},"screen":{"query":"para","panel":{"mode":"reader"}}}';
  chunk text := replace(encode(('%PDF-' || repeat('x',524283))::bytea,'base64'), E'\n','');
  metadata jsonb := jsonb_build_object('id',doc,'name','연습.pdf','type','application/pdf','size',524291);
  another jsonb := jsonb_build_object('id',extra,'name','참고.png','type','image/png','size',8);
begin
  foreach denied in array array[null, gen_random_uuid(), current_setting('test.pending')::uuid,
                               current_setting('test.expired')::uuid] loop
    begin perform public.cw_planner_read(denied);
      raise exception 'signed-out read'; exception when insufficient_privilege then null; end;
    begin perform public.cw_planner_put_chunk(denied,doc,0,'JVBERi0=');
      raise exception 'signed-out upload'; exception when insufficient_privilege then null; end;
    begin perform public.cw_planner_get_chunk(denied,doc,0);
      raise exception 'signed-out download'; exception when insufficient_privilege then null; end;
    begin perform public.cw_planner_save(denied,0,base);
      raise exception 'signed-out save'; exception when insufficient_privilege then null; end;
  end loop;
  assert public.cw_planner_read(a)->>'owner' = current_setting('test.uid');
  assert public.cw_planner_read(a) - 'owner' = '{"revision":0,"state":null}'::jsonb;
  assert public.cw_planner_read(a,0) - 'owner' = '{"revision":0}'::jsonb;
  assert public.cw_planner_save(a,0,base) = '{"ok":true,"revision":1}'::jsonb;
  foreach invalid in array array[null,'','@@@@','YWJj','PHN2Zz4=','JVBERi0= ',repeat('A',699056)] loop
    begin perform public.cw_planner_put_chunk(a,doc,0,invalid);
      raise exception 'invalid chunk accepted'; exception when invalid_parameter_value then null; end;
  end loop;
  begin perform public.cw_planner_put_chunk(a,doc,100,'YWJj');
    raise exception 'unbounded chunk index'; exception when invalid_parameter_value then null; end;
  assert public.cw_planner_put_chunk(a,doc,1,'YWJj') = '{"ok":true}'::jsonb;
  begin perform public.cw_planner_save(a,1,base || jsonb_build_object('files',jsonb_build_array(metadata)));
    raise exception 'missing first part published'; exception when invalid_parameter_value then null; end;
  assert public.cw_planner_put_chunk(a,doc,0,chunk) = '{"ok":true}'::jsonb;
  assert public.cw_planner_put_chunk(a,doc,0,chunk) = '{"ok":true}'::jsonb;
  assert public.cw_planner_put_chunk(a,extra,0,'iVBORw0KGgo=') = '{"ok":true}'::jsonb;
  begin perform public.cw_planner_get_chunk(a,doc,0);
    raise exception 'uncommitted upload exposed'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_planner_put_chunk(a,doc,1,'QUJD');
    raise exception 'pending bytes changed'; exception when invalid_parameter_value then null; end;

  snapshot := snapshot || jsonb_build_object('files',jsonb_build_array(metadata),'selected',doc,
    'views',jsonb_build_object(doc,jsonb_build_object('page',7,'zoom',1.25)));
  foreach bad in array array[
    null, '{}'::jsonb, base - 'files', base || '{"lists":{"active":1,"lists":[]}}',
    jsonb_set(snapshot, '{lists,lists,0,items,0,done}', '1'),
    jsonb_set(snapshot, '{lists,lists,0,items,0,extra}', '[{"text":"check","key":"<bad>"}]'),
    base || jsonb_build_object('screen',jsonb_build_object('query',repeat('x',2097152))),
    jsonb_set(snapshot,'{files,0,id}','"not-a-uuid"'),
    jsonb_set(snapshot,'{files,0,name}',to_jsonb(repeat('가',342))),
    jsonb_set(snapshot,'{files,0,size}','524290'),
    jsonb_set(snapshot,'{files,0,size}','52428801'),
    jsonb_set(snapshot,'{files,0,type}','"image/png"'),
    jsonb_set(snapshot,'{files}',jsonb_build_array(metadata,metadata)),
    jsonb_set(snapshot,'{files}',(select jsonb_agg(metadata) from generate_series(1,129))),
    jsonb_set(snapshot,'{selected}',to_jsonb(extra)),
    jsonb_set(snapshot,'{views}',jsonb_build_object(extra,'{}'::jsonb))
  ] loop
    begin perform public.cw_planner_save(a,1,bad);
      raise exception 'invalid state accepted'; exception when invalid_parameter_value then null; end;
  end loop;
  assert public.cw_planner_read(a)->'state' = base;
  assert public.cw_planner_save(a,1,snapshot) = '{"ok":true,"revision":2}'::jsonb;
  assert public.cw_planner_read(a,2) - 'owner' = '{"revision":2}'::jsonb;
  assert public.cw_planner_read(a,1)->'state' = snapshot;
  assert public.cw_planner_get_chunk(a,doc,0)->>'data' = chunk;
  assert public.cw_planner_get_chunk(a,doc,1)->>'data' = 'YWJj';
  assert public.cw_planner_put_chunk(a,doc,1,'YWJj') = '{"ok":true}'::jsonb;
  begin perform public.cw_planner_put_chunk(a,doc,2,'YWJj');
    raise exception 'appended to committed file'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_planner_put_chunk(a,doc,1,'QUJD');
    raise exception 'changed committed file'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_planner_save(a,2,jsonb_set(snapshot,'{files,0,name}','"changed.pdf"'));
    raise exception 'changed committed metadata'; exception when invalid_parameter_value then null; end;
  assert public.cw_planner_save(a,1,base) = '{"ok":false,"revision":2}'::jsonb;
  assert public.cw_planner_read(a)->'state' = snapshot;
  foreach denied in array array[b,adm] loop
    assert public.cw_planner_read(denied) - 'owner' = '{"revision":0,"state":null}'::jsonb;
    begin perform public.cw_planner_get_chunk(denied,doc,0);
      raise exception 'another account read a file'; exception when invalid_parameter_value then null; end;
    begin perform public.cw_planner_save(denied,0,snapshot);
      raise exception 'another account claimed a file'; exception when invalid_parameter_value then null; end;
  end loop;
  -- Reusing a random ID in another account cannot affect the original.
  perform public.cw_planner_put_chunk(b,doc,0,'JVBERi0=');
  perform public.cw_planner_save(b,0,jsonb_set(snapshot,'{files,0,size}','5'));
  assert public.cw_planner_get_chunk(b,doc,0)->>'data' = 'JVBERi0=';
  assert public.cw_planner_get_chunk(a,doc,0)->>'data' = chunk;
  -- Checklist and reader changes retain the original chunks. A second tab's
  -- pending PNG is still available when the first tab later removes the PDF.
  snapshot := jsonb_set(snapshot,array['views',doc::text,'page'],'9');
  assert public.cw_planner_save(a,2,snapshot) = '{"ok":true,"revision":3}'::jsonb;
  assert public.cw_planner_read(a)->'state' = snapshot;
  snapshot := jsonb_set(snapshot,'{files}',jsonb_build_array(metadata,another));
  assert public.cw_planner_save(a,3,snapshot) = '{"ok":true,"revision":4}'::jsonb;
  assert public.cw_planner_save(a,4,base || jsonb_build_object('files',jsonb_build_array(another)))
    = '{"ok":true,"revision":5}'::jsonb;
  begin perform public.cw_planner_get_chunk(a,doc,1);
    raise exception 'deleted document accessible'; exception when invalid_parameter_value then null; end;
  assert public.cw_planner_get_chunk(a,extra,0)->>'data' = 'iVBORw0KGgo=';
  assert public.cw_planner_get_chunk(b,doc,0)->>'data' = 'JVBERi0=';
end;
$sync$;

do $images$
declare
  adm uuid := current_setting('test.adm')::uuid;
  snapshot jsonb := '{"lists":null,"screen":null,"selected":null,"views":{},"files":[]}';
  images jsonb := '[]'; image record; k uuid; buf bytea;
begin
  for image in select * from (values
    ('jpeg','ffd8ff'),('gif','474946383761'),('gif','474946383961'),('bmp','424d'),
    ('webp','524946460000000057454250'),('avif','000000006674797061766966')
  ) as cases(mime,signature) loop
    k := gen_random_uuid();
    buf := decode(image.signature,'hex');
    perform public.cw_planner_put_chunk(adm,k,0,encode(buf,'base64'));
    images := images || jsonb_build_object('id',k,'name','file.'||image.mime,
      'type','image/'||image.mime,'size',octet_length(buf));
  end loop;
  snapshot := jsonb_set(snapshot,'{files}',images);
  assert public.cw_planner_save(adm,0,snapshot) = '{"ok":true,"revision":1}'::jsonb;
  assert public.cw_planner_read(adm)->'state' = snapshot;
end;
$images$;

reset role;
update public.cw_users set session_token = gen_random_uuid() where username='sync_a';
select set_config('test.next',(select session_token::text from public.cw_users where username='sync_a'),true) is not null;
insert into cw_auth_private.planner_chunks(owner_id,file_id,part,bytes,staged_at)
  select id,gen_random_uuid(),1,'abc'::bytea,now()-interval '2 days' from public.cw_users where username='sync_a';
set local role authenticated;
do $again$
declare
  next_token uuid := current_setting('test.next')::uuid;
  old_token uuid := current_setting('test.a')::uuid;
  extra uuid := current_setting('test.extra')::uuid;
begin
  begin perform public.cw_planner_read(old_token);
    raise exception 'old session still valid'; exception when insufficient_privilege then null; end;
  assert public.cw_planner_read(next_token)->>'revision' = '5';
  assert public.cw_planner_get_chunk(next_token,extra,0)->>'data' = 'iVBORw0KGgo=';
  perform public.cw_planner_put_chunk(next_token,gen_random_uuid(),0,'JVBERi0=');
end;
$again$;
reset role;
do $cleanup$
declare uid uuid := (select id from public.cw_users where username = 'sync_a');
begin
  assert (select count(*) = 2 from cw_auth_private.planner_chunks where owner_id = uid);
  delete from public.cw_users where id = uid;
  assert not exists(select from cw_auth_private.planner_snapshots where owner_id = uid);
  assert not exists(select from cw_auth_private.planner_chunks where owner_id = uid);
end;
$cleanup$;
rollback;
