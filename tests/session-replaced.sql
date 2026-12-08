-- Disposable test database ONLY. Verifies concurrent login replacement detection and backward-compatible RPC contracts.
begin;

do $$
declare
  v_stu_pw constant text := 'Stu-Replace-123!';
  v_adm_pw constant text := 'Adm-Replace-123!';
  v_t1 uuid;
  v_t2 uuid;
  v_t3 uuid;
  v_a1 uuid;
  v_a2 uuid;
  v_expired uuid := gen_random_uuid();
  v_res jsonb;
  v_code text;
  v_detail text;
begin
  insert into public.cw_users (username, password_hash, full_name, class_name, role, status)
  values
    ('stu_replace_test', extensions.crypt(v_stu_pw, extensions.gen_salt('bf', 10)), '교체학생', '1반', 'student', 'approved'),
    ('adm_replace_test', extensions.crypt(v_adm_pw, extensions.gen_salt('bf', 10)), '교체관리자', '운영팀', 'admin', 'approved');

  -- 1. First login creates session t1; second login replaces it with t2 and records reason 'another_login'.
  v_t1 := (cw_auth_private.cw_login('stu_replace_test', v_stu_pw)->>'session_token')::uuid;
  v_t2 := (cw_auth_private.cw_login('stu_replace_test', v_stu_pw)->>'session_token')::uuid;

  assert v_t1 <> v_t2, 'second login must mint a fresh session token';

  -- Security: PUBLIC must not hold execute on new/updated RPCs.
  assert not has_function_privilege('public', 'public.cw_session_end_reason(uuid)', 'EXECUTE'), 'PUBLIC execute must be revoked on cw_session_end_reason';
  assert not has_function_privilege('anon', 'cw_auth_private.cw_login(text,text)', 'EXECUTE'), 'anon must not execute cw_auth_private.cw_login';

  set local role anon;

  -- Backward compatibility: cw_me(old_token) stays null so older deployed clients never show a false admin-logout message.
  assert public.cw_me(v_t1) is null, 'cw_me must return null for session replaced by another login';
  assert public.cw_me(v_t2)->>'username' = 'stu_replace_test', 'active replacement session t2 must work';

  -- Dedicated reason lookup reports 'another_login' for t1 and null for active t2 / unknown tokens.
  v_res := public.cw_session_end_reason(v_t1);
  assert v_res = jsonb_build_object('reason', 'another_login'), 'expected another_login reason for t1, got ' || coalesce(v_res::text, 'null');
  assert public.cw_session_end_reason(v_t2) is null, 'active token must have null end reason';
  assert public.cw_session_end_reason(gen_random_uuid()) is null, 'unknown token must have null end reason';
  assert public.cw_session_end_reason(null) is null, 'null token must return null';

  -- Heartbeat & client sync on replaced token t1 raise 42501 / CW_SESSION_REPLACED (not CW_ADMIN_LOGOUT).
  v_code := null; v_detail := null;
  begin
    perform public.cw_presence_heartbeat(v_t1, false);
    raise exception 'expected heartbeat rejection for replaced session';
  exception when others then
    get stacked diagnostics v_code = returned_sqlstate, v_detail = pg_exception_detail;
  end;
  assert v_code = '42501' and v_detail = 'CW_SESSION_REPLACED', 'expected 42501/CW_SESSION_REPLACED on heartbeat, got ' || coalesce(v_code,'') || '/' || coalesce(v_detail,'');

  v_code := null; v_detail := null;
  begin
    perform public.cw_client_sync(v_t1, 'unit-01', 'Unit 1', 'desktop', 'cli-1');
    raise exception 'expected client_sync rejection for replaced session';
  exception when others then
    get stacked diagnostics v_code = returned_sqlstate, v_detail = pg_exception_detail;
  end;
  assert v_code = '42501' and v_detail = 'CW_SESSION_REPLACED', 'expected 42501/CW_SESSION_REPLACED on client_sync, got ' || coalesce(v_code,'') || '/' || coalesce(v_detail,'');

  -- 2. Manual logout followed by new login must NOT record 'another_login'.
  perform public.cw_logout(v_t2);
  reset role;
  v_t3 := (cw_auth_private.cw_login('stu_replace_test', v_stu_pw)->>'session_token')::uuid;
  set local role anon;
  assert public.cw_session_end_reason(v_t2) is null, 'manually logged-out token must not report another_login';

  -- 3. Naturally expired session followed by new login must NOT record 'another_login'.
  reset role;
  update public.cw_users
  set session_token = v_expired,
      session_expires_at = now() - interval '5 minutes'
  where username = 'stu_replace_test';
  perform cw_auth_private.cw_login('stu_replace_test', v_stu_pw);
  set local role anon;
  assert public.cw_session_end_reason(v_expired) is null, 'expired token must not report another_login';

  -- 4. Admin concurrent login also records 'another_login' and raises CW_SESSION_REPLACED.
  reset role;
  v_a1 := (cw_auth_private.cw_login('adm_replace_test', v_adm_pw)->>'session_token')::uuid;
  v_a2 := (cw_auth_private.cw_login('adm_replace_test', v_adm_pw)->>'session_token')::uuid;
  set local role anon;
  assert public.cw_me(v_a1) is null;
  assert public.cw_session_end_reason(v_a1) = jsonb_build_object('reason', 'another_login');
  v_code := null; v_detail := null;
  begin
    perform public.cw_presence_heartbeat(v_a1, true);
    raise exception 'expected admin heartbeat rejection';
  exception when others then
    get stacked diagnostics v_code = returned_sqlstate, v_detail = pg_exception_detail;
  end;
  assert v_code = '42501' and v_detail = 'CW_SESSION_REPLACED', 'admin replaced session must raise CW_SESSION_REPLACED';

  -- 5. Admin forced logout still reports admin_logout_all in cw_me and CW_ADMIN_LOGOUT in heartbeat/sync.
  reset role;
  v_t3 := (cw_auth_private.cw_login('stu_replace_test', v_stu_pw)->>'session_token')::uuid;
  set local role anon;
  v_res := public.cw_admin_logout_all(v_a2);
  assert coalesce((v_res->>'ok')::boolean, false) is true;
  v_res := public.cw_me(v_t3);
  assert coalesce((v_res->>'forced_logout')::boolean, false) is true and v_res->>'reason' = 'admin_logout_all',
    'admin logout must still return forced_logout in cw_me';
  v_code := null; v_detail := null;
  begin
    perform public.cw_client_sync(v_t3, 'unit-01', 'Unit 1', 'desktop', 'cli-1');
    raise exception 'expected client_sync CW_ADMIN_LOGOUT';
  exception when others then
    get stacked diagnostics v_code = returned_sqlstate, v_detail = pg_exception_detail;
  end;
  assert v_code = '42501' and v_detail = 'CW_ADMIN_LOGOUT', 'admin logout must still raise CW_ADMIN_LOGOUT';

  reset role;
end $$;

rollback;
