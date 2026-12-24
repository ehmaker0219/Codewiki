-- Disposable database only. Blocking is independent of approval and must survive a new login attempt.
begin;
reset role;
do $access$
declare
  rpc constant text := 'public.cw_admin_set_student_access(uuid,uuid,boolean)';
  admin_id_ uuid := gen_random_uuid();
  student_id uuid := gen_random_uuid();
  admin_token uuid := gen_random_uuid();
  expired_token uuid := gen_random_uuid();
  old_token uuid := gen_random_uuid();
  other_token uuid := gen_random_uuid();
  new_token uuid;
  other_id uuid;
  status_ text;
  args jsonb := jsonb_build_object('p_username','access_student','p_password','Fixture-Access-42!');
  saved jsonb := '{"lists":null,"screen":{"query":"para"}}';
  r jsonb;
  login_count_before bigint;
begin
  assert not has_function_privilege('public', rpc, 'execute');
  assert has_function_privilege('anon', rpc, 'execute');
  assert has_function_privilege('authenticated', rpc, 'execute');
  assert not has_column_privilege('anon', 'public.cw_users', 'access_blocked', 'update');
  assert not has_column_privilege('authenticated', 'public.cw_users', 'access_blocked', 'update');

  insert into public.cw_users(id, username, password_hash, full_name, role, status, session_token, session_expires_at)
  values
    (admin_id_, 'access_admin', 'unused', '관리자', 'admin', 'approved', admin_token, now()+interval '1 hour'),
    (gen_random_uuid(), 'access_expired', 'unused', '만료', 'admin', 'approved', expired_token, now()-interval '1 minute'),
    (gen_random_uuid(), 'access_peer', 'unused', '다른 학생', 'student', 'approved', other_token, now()+interval '1 hour'),
    (student_id, 'access_student', extensions.crypt(args->>'p_password', extensions.gen_salt('bf',10)),
      '접속 확인', 'student', 'approved', old_token, now()+interval '1 hour');
  insert into cw_auth_private.student_tool_grants(user_id,tools) values(student_id,'{"fi":true}');

  set local role anon;
  assert public.cw_admin_student_directory(admin_token) @>
    jsonb_build_array(jsonb_build_object('id',student_id,'access_blocked',false));
  assert public.cw_admin_set_student_access(other_token,student_id,true)->>'code' = 'CW_ADMIN_REQUIRED';
  assert public.cw_admin_set_student_access(expired_token,student_id,true)->>'code' = 'CW_ADMIN_REQUIRED';
  assert public.cw_admin_set_student_access(null,student_id,true)->>'code' = 'CW_ADMIN_REQUIRED';
  assert public.cw_admin_set_student_access(admin_token,admin_id_,true)->>'code' = 'CW_STUDENT_NOT_FOUND';
  assert public.cw_admin_set_student_access(admin_token,gen_random_uuid(),true)->>'code' = 'CW_STUDENT_NOT_FOUND';
  assert public.cw_admin_set_student_access(admin_token,student_id,null)->>'code' = 'CW_INVALID_INPUT';
  perform public.cw_presence_heartbeat(old_token,false);
  assert public.cw_planner_save(old_token,0,saved)->>'ok' = 'true';
  reset role;
  select count(*) into login_count_before from cw_auth_private.login_logs where user_id = student_id;
  assert exists(select 1 from public.cw_presence where user_id = student_id);

  set local role anon;
  r := public.cw_admin_set_student_access(admin_token,student_id,true);
  assert r @> jsonb_build_object('ok',true,'user_id',student_id,'access_blocked',true);
  assert public.cw_admin_set_student_access(admin_token,student_id,true)->>'ok' = 'true';
  assert public.cw_admin_set_student_access(other_token,student_id,false)->>'code' = 'CW_ADMIN_REQUIRED';
  assert public.cw_admin_student_directory(admin_token) @>
    jsonb_build_array(jsonb_build_object('id',student_id,'status','approved','access_blocked',true));
  assert public.cw_me(old_token) @> '{"forced_logout":true,"reason":"admin_access_blocked"}'::jsonb;
  assert public.cw_session_end_reason(old_token)->>'reason' = 'admin_access_blocked';
  assert public.cw_me(other_token)->>'username' = 'access_peer', 'blocking affected another student';
  begin
    perform public.cw_presence_heartbeat(old_token,false);
    raise exception 'blocked session retained presence access';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.cw_client_sync(old_token);
    raise exception 'blocked session retained sync access';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.cw_planner_save(old_token,1,'{"lists":null,"screen":null}');
    raise exception 'blocked session could overwrite checklist';
  exception when insufficient_privilege then null;
  end;

  -- Check the same service gateway used by the browser. Only valid credentials can disclose a block.
  set local role service_role;
  r := public.cw_secure_auth('cw_login',args || '{"p_password":"wrong"}',gen_random_uuid(),clock_timestamp()+interval '60 seconds');
  assert r = '{"code":"CW_INVALID_CREDENTIALS"}'::jsonb, 'wrong password disclosed block status';
  r := public.cw_secure_auth('cw_login',args,gen_random_uuid(),clock_timestamp()+interval '60 seconds');
  assert r = '{"code":"CW_ACCESS_BLOCKED"}'::jsonb, 'valid password must not mint a blocked session';
  reset role;
  assert (select access_blocked and session_token is null and session_expires_at is null
          from public.cw_users where id = student_id);
  assert not exists(select 1 from public.cw_presence where user_id = student_id);
  assert (select count(*) from cw_auth_private.login_logs where user_id = student_id) = login_count_before;

  set local role authenticated;
  r := public.cw_admin_set_student_access(admin_token,student_id,false);
  assert r @> jsonb_build_object('ok',true,'user_id',student_id,'access_blocked',false);
  assert public.cw_admin_set_student_access(admin_token,student_id,false)->>'ok' = 'true';
  assert public.cw_me(old_token)->>'forced_logout' = 'true', 'unblocking restored a revoked token';
  set local role service_role;
  r := public.cw_secure_auth('cw_login',args,gen_random_uuid(),clock_timestamp()+interval '60 seconds');
  new_token := (r->>'session_token')::uuid;
  assert new_token is not null and new_token <> old_token, 'unblocked account needs a fresh session';
  set local role anon;
  assert public.cw_me(new_token) @> '{"status":"approved","tools":{"fi":true}}'::jsonb;
  assert public.cw_planner_read(new_token)->'state' = saved, 'blocking lost saved work';
  reset role;
  assert (select array_agg(action order by id) from cw_auth_private.admin_audit_logs
          where admin_id = admin_id_ and target_user_id = student_id) = array['block_student','unblock_student'],
    'record one audit entry per actual access change';

  foreach status_ in array array['pending','rejected'] loop
    insert into public.cw_users(username,password_hash,full_name,role,status)
      values('access_' || status_, 'unused', status_, 'student', status_) returning id into other_id;
    assert public.cw_admin_set_student_access(admin_token,other_id,true)->>'access_blocked' = 'true';
    assert public.cw_admin_set_student_access(admin_token,other_id,false)->>'access_blocked' = 'false';
    assert (select status = status_ and session_token is null from public.cw_users where id = other_id);
  end loop;
end;
$access$;
rollback;
