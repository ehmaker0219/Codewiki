-- Disposable database only. Seed a snapshot from the earlier file-aware client.
begin;
reset role;
do $fixtures$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); doc uuid := gen_random_uuid();
  uid uuid; role_name text; fn text;
  legacy jsonb := jsonb_build_object(
    'files',jsonb_build_array(jsonb_build_object('id',doc,'name','old.pdf','size',5,'type','application/pdf')),
    'selected',doc,'views',jsonb_build_object(doc,'{"page":7,"zoom":1.5}'::jsonb));
begin
  insert into public.cw_users(username,password_hash,full_name,role,status,session_token,session_expires_at)
  values ('plan_old','fixture','A','student','approved',a,now()+interval '1 hour'),
         ('plan_new','fixture','B','admin','approved',b,now()+interval '1 hour');
  select id into strict uid from public.cw_users where session_token=a;
  insert into cw_auth_private.planner_snapshots(owner_id,revision,payload)
    values(uid,4,legacy || '{"lists":null,"screen":{"query":"para"}}'::jsonb);
  insert into cw_auth_private.planner_chunks(owner_id,file_id,part,bytes,mime,staged_at)
    values(uid,doc,0,'%PDF-'::bytea,'application/pdf',null);
  perform set_config('test.a',a::text,true);
  perform set_config('test.b',b::text,true);
  perform set_config('test.uid',uid::text,true);
  perform set_config('test.legacy',legacy::text,true);
  foreach role_name in array array['anon','authenticated'] loop
    assert not has_schema_privilege(role_name,'cw_auth_private','usage');
    assert not has_table_privilege(role_name,'cw_auth_private.planner_chunks','SELECT,INSERT,UPDATE,DELETE');
    assert not has_table_privilege(role_name,'cw_auth_private.planner_snapshots','SELECT,INSERT,UPDATE,DELETE');
    foreach fn in array array['public.cw_planner_get_chunk(uuid,uuid,integer)',
      'public.cw_planner_put_chunk(uuid,uuid,integer,text)',
      'cw_auth_private.planner_get_chunk(uuid,uuid,integer)',
      'cw_auth_private.planner_put_chunk(uuid,uuid,integer,text)'] loop
      assert not has_function_privilege(role_name,fn,'execute'), role_name || ' retained ' || fn;
    end loop;
  end loop;
end;
$fixtures$;

set local role anon;
do $checklist$
declare
  a uuid := current_setting('test.a')::uuid;
  b uuid := current_setting('test.b')::uuid;
  legacy jsonb := current_setting('test.legacy')::jsonb;
  task jsonb := '{"lists":{"active":0,"lists":[{"title":"A","draft":"draft","items":[{"text":"ALV","done":true}]}]},"screen":{"query":"alv"}}';
  empty_plan jsonb := '{"lists":null,"screen":null}';
  bad jsonb; denied uuid;
begin
  assert public.cw_planner_read(a)->>'owner' = current_setting('test.uid');
  assert public.cw_planner_read(a) - 'owner' =
    '{"checklist_only":true,"revision":4,"state":{"lists":null,"screen":{"query":"para"}}}'::jsonb;
  assert public.cw_planner_read(a,4) - 'owner' = '{"checklist_only":true,"revision":4}'::jsonb;
  assert public.cw_planner_read(b)->>'owner' <> current_setting('test.uid');
  assert public.cw_planner_read(b) - 'owner' = '{"checklist_only":true,"revision":0,"state":null}'::jsonb;
  assert public.cw_planner_read(b,0) - 'owner' = '{"checklist_only":true,"revision":0}'::jsonb;
  foreach denied in array array[null,gen_random_uuid()] loop
    begin perform public.cw_planner_read(denied);
      raise exception 'invalid session read'; exception when insufficient_privilege then null; end;
    begin perform public.cw_planner_save(denied,0,empty_plan);
      raise exception 'invalid session write'; exception when insufficient_privilege then null; end;
  end loop;
  foreach bad in array array[null, task-'lists', task-'screen', task || '{"screen":[]}',
    task || '{"lists":{"active":1,"lists":[]}}', jsonb_set(task,'{lists,lists,0,items,0,done}','1'),
    jsonb_set(task,'{lists,lists,0,items,0,extra}','[{"key":"invalid","text":"test"}]'),
    jsonb_set(task,'{screen,query}',to_jsonb(repeat('x',2097152)))] loop
    begin perform public.cw_planner_save(a,4,bad);
      raise exception 'invalid checklist accepted'; exception when invalid_parameter_value then null; end;
  end loop;
  assert public.cw_planner_save(a,4,task) = '{"checklist_only":true,"ok":true,"revision":5}'::jsonb;
  assert public.cw_planner_save(a,4,empty_plan) = '{"checklist_only":true,"ok":false,"revision":5}'::jsonb;
  assert public.cw_planner_read(a,4)->'state' = task;
  -- Old clients can neither erase an existing manifest nor attach one to another account.
  assert public.cw_planner_save(a,5,task || '{"files":[],"views":{},"selected":null}') = '{"checklist_only":true,"ok":true,"revision":6}'::jsonb;
  assert public.cw_planner_save(b,0,empty_plan || legacy) = '{"checklist_only":true,"ok":true,"revision":1}'::jsonb;
  assert public.cw_planner_read(b)->'state' = empty_plan;
  assert public.cw_planner_read(a)->'state' = task;
end;
$checklist$;

reset role;
update public.cw_users set session_expires_at=now()-interval '1 hour' where username='plan_old';
do $preserved$
declare
  uid uuid := current_setting('test.uid')::uuid;
  legacy jsonb := current_setting('test.legacy')::jsonb;
begin
  assert (select payload-'lists'-'screen' = legacy from cw_auth_private.planner_snapshots where owner_id=uid);
  assert (select bytes='%PDF-'::bytea and staged_at is null and mime='application/pdf'
    from cw_auth_private.planner_chunks where owner_id=uid and file_id=(legacy->>'selected')::uuid and part=0);
  assert (select payload='{"lists":null,"screen":null}'::jsonb from cw_auth_private.planner_snapshots
    where owner_id=(select id from public.cw_users where username='plan_new'));
end;
$preserved$;
set local role authenticated;
do $expired$
declare a uuid := current_setting('test.a')::uuid;
begin
  begin perform public.cw_planner_read(a);
    raise exception 'expired read'; exception when insufficient_privilege then null; end;
  begin perform public.cw_planner_save(a,6,'{"lists":null,"screen":null}');
    raise exception 'expired write'; exception when insufficient_privilege then null; end;
  assert public.cw_planner_read(current_setting('test.b')::uuid,1) - 'owner' =
    '{"checklist_only":true,"revision":1}'::jsonb;
end;
$expired$;
rollback;
