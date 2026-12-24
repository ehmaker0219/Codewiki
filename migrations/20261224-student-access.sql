-- Apply after 20261218-alv-tab-visits.sql. Keep sign-up status and course grants intact.
begin;
set local lock_timeout = '5s';

alter table public.cw_users
  add column if not exists access_blocked boolean not null default false
  constraint cw_blocked_student_no_session check (
    not access_blocked or (role = 'student' and session_token is null and session_expires_at is null)
  );

create or replace function cw_auth_private.cw_login(
  p_username text,
  p_password text
)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_user public.cw_users;
  v_new_token uuid := gen_random_uuid();
  v_prev_token uuid;
  v_prev_expires_at timestamptz;
  v_dummy_hash constant text := '$2a$10$CwTycUXWue0Thq9StjUM0uJ8hG2eJ4kR3nW6z9P2rX5qL1vB8mK7u';
  v_cost integer;
  v_next_hash text;
begin
  select * into v_user
  from public.cw_users
  where lower(username) = lower(trim(p_username))
  limit 1;

  if not found then
    perform extensions.crypt(coalesce(p_password, ''), v_dummy_hash);
    raise exception '아이디 또는 비밀번호를 확인해 주세요.';
  end if;

  if v_user.password_hash is distinct from extensions.crypt(p_password, v_user.password_hash) then
    raise exception '아이디 또는 비밀번호를 확인해 주세요.';
  end if;

  v_cost := coalesce(substring(v_user.password_hash from '^\$2[aby]\$(\d{2})\$')::integer, 0);
  if v_cost < 10 then
    v_next_hash := extensions.crypt(p_password, extensions.gen_salt('bf', 10));
  else
    v_next_hash := v_user.password_hash;
  end if;

  -- Lock only after credentials are verified so wrong-password probes never hold row locks.
  -- Serialize with access changes. Do not issue a token from a stale credential check.
  select u.* into v_user
  from public.cw_users u
  where u.id = v_user.id and u.username = v_user.username and u.password_hash = v_user.password_hash
  for no key update;
  if not found then
    raise exception '아이디 또는 비밀번호를 확인해 주세요.';
  end if;
  if v_user.access_blocked then
    return cw_auth_private.error_response(403, 'CW_ACCESS_BLOCKED', '관리자가 이 계정의 접속을 차단했습니다.');
  end if;
  v_prev_token := v_user.session_token;
  v_prev_expires_at := v_user.session_expires_at;

  if v_prev_token is not null and v_prev_expires_at > now() then
    delete from cw_auth_private.forced_logouts
    where session_token in (
      select session_token
      from cw_auth_private.forced_logouts
      where created_at < now() - interval '2 days'
      order by session_token
      limit 50
      for update skip locked
    );

    insert into cw_auth_private.forced_logouts (session_token, reason, created_at)
    values (v_prev_token, 'another_login', now())
    on conflict (session_token) do update
      set reason = excluded.reason,
          created_at = excluded.created_at;
  end if;

  update public.cw_users
  set password_hash = v_next_hash,
      session_token = v_new_token,
      session_expires_at = now() + case when v_user.role = 'admin' then interval '12 hours' else interval '24 hours' end
  where id = v_user.id;

  if v_user.role = 'student' and v_user.status <> 'rejected' then
    perform cw_auth_private.insert_login_log(v_user.id, clock_timestamp(), 'login', null);
  end if;

  return jsonb_build_object(
    'id', v_user.id,
    'username', v_user.username,
    'full_name', v_user.full_name,
    'class_name', v_user.class_name,
    'mbti', v_user.mbti,
    'role', v_user.role,
    'status', v_user.status,
    'session_token', v_new_token
  );
end;
$fn$;

create or replace function public.cw_admin_student_directory(p_token uuid)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, pg_temp
as $fn$
begin
  perform 1 from public.cw_users
    where session_token = p_token and session_expires_at > now() and role = 'admin'
    for share;
  if not found then
    raise exception '관리자 권한이 필요합니다.' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', u.id,
      'username', u.username,
      'full_name', u.full_name,
      'class_name', u.class_name,
      'student_number', u.student_number,
      'mbti', u.mbti,
      'status', u.status,
      'access_blocked', u.access_blocked,
      'birth_date', b.birth_date,
      'created_at', u.created_at,
      'last_login_at', l.last_login_at,
      'login_count', coalesce(l.login_count, 0),
      'completed_docs', coalesce(pr.completed_docs, 0),
      'tools', cw_auth_private.get_student_tools_json(u.id)
    ) order by u.full_name, u.id)
    from public.cw_users u
    left join public.cw_birthdays b on b.user_id = u.id
    left join (
      select user_id, max(logged_in_at) as last_login_at, count(*)::integer as login_count
      from cw_auth_private.login_logs
      group by user_id
    ) l on l.user_id = u.id
    left join (
      select user_id, count(*)::integer as completed_docs
      from public.cw_learning_progress
      where completed = true
      group by user_id
    ) pr on pr.user_id = u.id
    where u.role = 'student'
  ), '[]'::jsonb);
end;
$fn$;

-- Like the other account RPCs, the browser supplies a CodeWiki session.
-- Browser roles have no table rights. Check the admin and lock the student before changing anything.
create or replace function public.cw_admin_set_student_access(
  p_token uuid,
  p_target_id uuid,
  p_blocked boolean
)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_admin public.cw_users;
  v_target public.cw_users;
  v_wait integer;
begin
  perform set_config('response.status', '200', true);
  perform set_config('response.headers', '[]', true);

  select * into v_admin from public.cw_users
    where session_token = p_token and session_expires_at > now() and role = 'admin'
    for share;
  if not found then
    perform cw_auth_private.record_unauthorized_admin_call(p_token, 'cw_admin_set_student_access');
    return cw_auth_private.error_response(403, 'CW_ADMIN_REQUIRED', '관리자 로그인이 필요합니다.');
  end if;

  v_wait := cw_auth_private.consume('admin-student-access:' || v_admin.id::text, 30, 60);
  if v_wait > 0 then
    return cw_auth_private.error_response(429, 'CW_RATE_LIMIT', '잠시 후 다시 시도해 주세요.', v_wait);
  end if;
  if p_blocked is null then
    return cw_auth_private.error_response(400, 'CW_INVALID_INPUT', '차단 여부를 지정해 주세요.');
  end if;

  select * into v_target from public.cw_users
    where id = p_target_id and role = 'student'
    for no key update;
  if not found then
    return cw_auth_private.error_response(404, 'CW_STUDENT_NOT_FOUND', '학생 계정을 찾을 수 없습니다.');
  end if;

  -- An explicit desired state makes a retry safe, even after the student logs in again.
  if v_target.access_blocked <> p_blocked then
    if p_blocked and v_target.session_token is not null and v_target.session_expires_at > now() then
      insert into cw_auth_private.forced_logouts(session_token, reason, created_at)
      values (v_target.session_token, 'admin_access_blocked', now())
      on conflict (session_token) do update
        set reason = excluded.reason, created_at = excluded.created_at;
    end if;
    update public.cw_users
      set access_blocked = p_blocked, session_token = null, session_expires_at = null
      where id = v_target.id;
    delete from public.cw_presence where user_id = v_target.id;
    perform cw_auth_private.log_admin_action(
      v_admin.id, v_admin.full_name,
      case when p_blocked then 'block_student' else 'unblock_student' end,
      v_target.id, v_target.full_name || ' (@' || v_target.username || ')',
      jsonb_build_object('access_blocked', p_blocked)
    );
  end if;
  return jsonb_build_object('ok', true, 'user_id', v_target.id, 'access_blocked', p_blocked);
end;
$fn$;

revoke all on function cw_auth_private.cw_login(text, text) from public, anon, authenticated;
revoke all on function public.cw_admin_student_directory(uuid),
  public.cw_admin_set_student_access(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.cw_admin_student_directory(uuid),
  public.cw_admin_set_student_access(uuid, uuid, boolean) to anon, authenticated;
commit;
