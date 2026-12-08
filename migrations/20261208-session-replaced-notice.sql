-- Record session replacement on concurrent logins so the superseded device can show an explicit notice.
-- Apply after 20261204-tab-visit-history.sql. Idempotent; preserves cw_me(uuid) backward compatibility.
begin;
set local lock_timeout = '5s';

-- 1. Record the previously active session token with reason 'another_login' when a new login replaces it.
create or replace function cw_auth_private.cw_login(
  p_username text,
  p_password text
)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, public, extensions, pg_temp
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
  select session_token, session_expires_at
  into v_prev_token, v_prev_expires_at
  from public.cw_users
  where id = v_user.id
  for no key update;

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

-- 2. Keep cw_me(uuid) returning null for 'another_login' (preserving backward compatibility with deployed clients);
--    admin-initiated forced logouts continue to return { forced_logout: true, reason }.
create or replace function public.cw_me(p_token uuid)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, public, pg_temp
as $fn$
declare
  v_user public.cw_users;
  v_pending_count int := 0;
  v_security_alert_count int := 0;
  v_security_ack_at timestamptz := null;
  v_prev_seen timestamptz;
  v_forced_reason text;
begin
  select * into v_user
  from public.cw_users
  where session_token = p_token and session_expires_at > now();

  if not found then
    if p_token is not null then
      select f.reason into v_forced_reason
      from cw_auth_private.forced_logouts f
      where f.session_token = p_token
        and f.created_at > now() - interval '2 days'
        and f.reason <> 'another_login';
      if found then
        return jsonb_build_object('forced_logout', true, 'reason', coalesce(v_forced_reason, 'admin_logout_all'));
      end if;
    end if;
    return null;
  end if;

  if v_user.role = 'admin' then
    select count(*) into v_pending_count
    from public.cw_users
    where role <> 'admin' and status = 'pending';

    select r.ack_at into v_security_ack_at
    from cw_auth_private.admin_security_reads r
    where r.admin_id = v_user.id;

    select count(*)::integer into v_security_alert_count
    from cw_auth_private.security_events e
    where cw_auth_private.effective_security_severity(e.event_type, e.severity, e.details) in ('high', 'critical')
      and e.created_at >= now() - interval '24 hours'
      and (v_security_ack_at is null or e.created_at > v_security_ack_at);
  elsif v_user.role = 'student' and v_user.status <> 'rejected' then
    select p.last_seen into v_prev_seen
    from public.cw_presence p
    where p.user_id = v_user.id;

    perform cw_auth_private.record_student_revisit(v_user.id, v_user.role, v_user.status, v_prev_seen);
  end if;

  return jsonb_build_object(
    'id', v_user.id,
    'username', v_user.username,
    'full_name', v_user.full_name,
    'class_name', v_user.class_name,
    'mbti', v_user.mbti,
    'role', v_user.role,
    'status', v_user.status,
    'pending_count', v_pending_count,
    'security_alert_count', v_security_alert_count,
    'security_ack_at', v_security_ack_at,
    'tools', case
      when v_user.role = 'student' and v_user.status = 'approved'
        then cw_auth_private.get_student_tools_json(v_user.id)
      else '{}'::jsonb
    end
  );
end;
$fn$;

-- 3. Minimal PII-free lookup for why a revoked session token ended (called only when cw_me returns null).
create or replace function public.cw_session_end_reason(p_token uuid)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_reason text;
begin
  if p_token is null then
    return null;
  end if;

  select f.reason into v_reason
  from cw_auth_private.forced_logouts f
  where f.session_token = p_token
    and f.created_at > now() - interval '2 days';

  if not found then
    return null;
  end if;

  return jsonb_build_object('reason', coalesce(v_reason, 'admin_logout_all'));
end;
$fn$;

-- 4. Distinguish CW_SESSION_REPLACED from CW_ADMIN_LOGOUT in cw_presence_heartbeat.
create or replace function public.cw_presence_heartbeat(p_token uuid, p_list boolean default false)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  caller public.cw_users;
  v_prev_seen timestamptz;
  v_forced_reason text;
begin
  select * into caller
  from public.cw_users
  where session_token = p_token
    and session_expires_at > now()
    and (role = 'admin' or status = 'approved');

  if not found then
    if p_token is not null then
      select f.reason into v_forced_reason
      from cw_auth_private.forced_logouts f
      where f.session_token = p_token
        and f.created_at > now() - interval '2 days';
      if found then
        if v_forced_reason = 'another_login' then
          raise exception '다른 곳에서 로그인되어 자동 로그아웃되었습니다.'
            using errcode = '42501', detail = 'CW_SESSION_REPLACED';
        end if;
        raise exception '관리자에 의해 로그아웃되었습니다.'
          using errcode = '42501', detail = 'CW_ADMIN_LOGOUT';
      end if;
    end if;
    raise exception '접근 권한이 없습니다.' using errcode = '42501';
  end if;

  if coalesce(p_list, false) and caller.role <> 'admin' then
    raise exception '접근 권한이 없습니다.' using errcode = '42501';
  end if;

  if caller.role = 'student' then
    select p.last_seen into v_prev_seen
    from public.cw_presence p
    where p.user_id = caller.id;
  end if;

  insert into public.cw_presence(user_id, session_token, last_seen)
  values (caller.id, p_token, now())
  on conflict (user_id) do update
    set session_token = excluded.session_token,
        last_seen = excluded.last_seen
    where public.cw_presence.last_seen < now() - interval '55 seconds'
       or public.cw_presence.session_token <> excluded.session_token;

  if caller.role = 'student' then
    perform cw_auth_private.record_student_revisit(caller.id, caller.role, caller.status, v_prev_seen);
  end if;

  if not coalesce(p_list, false) then
    return null;
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', u.id,
      'full_name', u.full_name,
      'class_name', u.class_name,
      'role', u.role
    ) order by u.full_name, u.id)
    from public.cw_presence p
    join public.cw_users u on u.id = p.user_id
    where p.last_seen > now() - interval '2 minutes'
      and p.session_token = u.session_token
      and u.session_expires_at > now()
      and (u.role = 'admin' or u.status = 'approved')
  ), '[]'::jsonb);
end;
$fn$;

-- 5. Distinguish CW_SESSION_REPLACED from CW_ADMIN_LOGOUT in cw_client_sync.
create or replace function public.cw_client_sync(
  p_token uuid,
  p_doc_id text default null,
  p_doc_label text default null,
  p_device_type text default 'desktop',
  p_client_id text default null
)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_caller public.cw_users;
  v_device text := case when p_device_type in ('desktop', 'mobile', 'tablet') then p_device_type else 'desktop' end;
  v_doc_id text := left(nullif(trim(coalesce(p_doc_id, '')), ''), 120);
  v_doc_label text := left(nullif(trim(coalesce(p_doc_label, '')), ''), 120);
  v_client_id text := left(nullif(trim(coalesce(p_client_id, '')), ''), 64);
  v_prev_seen timestamptz;
  v_sync_wait integer := 0;
  v_settings jsonb;
  v_notice jsonb := null;
  v_dms jsonb := '[]'::jsonb;
  v_forced_reason text;
begin
  select * into v_caller
  from public.cw_users
  where session_token = p_token
    and session_expires_at > now()
    and (role = 'admin' or status = 'approved');

  if not found then
    if p_token is not null then
      select f.reason into v_forced_reason
      from cw_auth_private.forced_logouts f
      where f.session_token = p_token
        and f.created_at > now() - interval '2 days';
      if found then
        if v_forced_reason = 'another_login' then
          raise exception '다른 곳에서 로그인되어 자동 로그아웃되었습니다.'
            using errcode = '42501', detail = 'CW_SESSION_REPLACED';
        end if;
        raise exception '관리자에 의해 로그아웃되었습니다.'
          using errcode = '42501', detail = 'CW_ADMIN_LOGOUT';
      end if;
    end if;
    raise exception '접근 권한이 없습니다.' using errcode = '42501';
  end if;

  v_sync_wait := cw_auth_private.consume('client-sync:' || v_caller.id::text, 60, 60);

  if v_caller.role = 'student' and v_sync_wait = 0 then
    select p.last_seen into v_prev_seen
    from public.cw_presence p
    where p.user_id = v_caller.id;
  end if;

  if v_sync_wait = 0 then
    insert into public.cw_presence (user_id, session_token, last_seen, current_doc_id, current_label, device_type, client_id)
    values (v_caller.id, p_token, now(), v_doc_id, v_doc_label, v_device, v_client_id)
    on conflict (user_id) do update
      set session_token = excluded.session_token,
          last_seen = case
            when public.cw_presence.last_seen < now() - interval '55 seconds'
              or public.cw_presence.session_token <> excluded.session_token
            then excluded.last_seen
            else public.cw_presence.last_seen
          end,
          current_doc_id = coalesce(excluded.current_doc_id, public.cw_presence.current_doc_id),
          current_label = coalesce(excluded.current_label, public.cw_presence.current_label),
          device_type = excluded.device_type,
          client_id = coalesce(excluded.client_id, public.cw_presence.client_id)
      where public.cw_presence.last_seen < now() - interval '55 seconds'
         or public.cw_presence.session_token <> excluded.session_token
         or public.cw_presence.current_doc_id is distinct from coalesce(excluded.current_doc_id, public.cw_presence.current_doc_id)
         or public.cw_presence.device_type is distinct from excluded.device_type
         or public.cw_presence.client_id is distinct from coalesce(excluded.client_id, public.cw_presence.client_id);
  end if;

  if v_caller.role = 'student' then
    if v_sync_wait = 0 then
      perform set_config('codewiki.revisit_device', v_device, true);
      perform cw_auth_private.record_student_revisit(v_caller.id, v_caller.role, v_caller.status, v_prev_seen);
    end if;

    select jsonb_build_object(
      'id', n.id,
      'badge', n.badge,
      'title', n.title,
      'body', n.body,
      'cheer', n.cheer,
      'target_class', n.target_class,
      'created_at', n.created_at
    ) into v_notice
    from cw_auth_private.live_notices n
    where n.active = true
      and (n.target_class is null or n.target_class = '' or n.target_class = v_caller.class_name)
      and not exists (
        select 1 from cw_auth_private.live_notice_reads r
        where r.notice_id = n.id and r.user_id = v_caller.id
      )
    order by n.created_at desc
    limit 1;

    select coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id,
      'title', m.title,
      'body', m.body,
      'created_at', m.created_at
    ) order by m.created_at asc), '[]'::jsonb) into v_dms
    from (
      select id, title, body, created_at
      from cw_auth_private.direct_messages
      where target_user_id = v_caller.id
        and read_at is null
      order by created_at asc
      limit 10
    ) m;
  end if;

  v_settings := cw_auth_private.get_site_settings_json();

  return jsonb_build_object(
    'maintenance', v_settings->'maintenance',
    'feature_flags', v_settings->'feature_flags',
    'spotlight', v_settings->'spotlight',
    'active_notice', v_notice,
    'direct_messages', v_dms,
    'student_tools', case
      when v_caller.role = 'student' and v_caller.status = 'approved'
        then cw_auth_private.get_student_tools_json(v_caller.id)
      else '{}'::jsonb
    end
  );
end;
$fn$;

-- 6. Strict least-privilege grants.
revoke all on function cw_auth_private.cw_login(text, text) from public, anon, authenticated;

revoke all on function
  public.cw_me(uuid),
  public.cw_session_end_reason(uuid),
  public.cw_presence_heartbeat(uuid, boolean),
  public.cw_client_sync(uuid, text, text, text, text)
from public;

grant execute on function
  public.cw_me(uuid),
  public.cw_session_end_reason(uuid),
  public.cw_presence_heartbeat(uuid, boolean),
  public.cw_client_sync(uuid, text, text, text, text)
to anon, authenticated;

notify pgrst, 'reload schema';
commit;
