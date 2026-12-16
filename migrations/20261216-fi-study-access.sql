-- Apply after 20261127-admin-command-center.sql. cw_me and cw_client_sync
-- already read the private helper. No existing grant rows need to be rewritten.
begin;
set local lock_timeout = '5s';

create or replace function cw_auth_private.get_student_tools_json(p_user_id uuid)
returns jsonb
language sql
security definer set search_path = pg_catalog, pg_temp
as $fn$
  -- Only a legacy grant without the FI key inherits the original FI student.
  -- Stored false overrides that default, including after a migration rerun.
  select jsonb_build_object(
    'mentoring', false, 'foundation', false,
    'fi', p_user_id is not distinct from '2eafc83d-09cd-4ea6-98a8-9bbb1ebdeb06'::uuid
  ) || coalesce(
    (select tools from cw_auth_private.student_tool_grants where user_id = p_user_id),
    '{}'::jsonb
  );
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

create or replace function public.cw_admin_set_student_tools(
  p_token uuid,
  p_target_id uuid,
  p_tools jsonb
)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_caller public.cw_users;
  v_target public.cw_users;
  v_wait integer;
  v_before jsonb;
  v_next jsonb;
begin
  perform set_config('response.status', '200', true);
  perform set_config('response.headers', '[]', true);

  select * into v_caller
  from public.cw_users
  where session_token = p_token
    and session_expires_at > now()
    and role = 'admin'
  for share;

  if not found then
    perform cw_auth_private.record_unauthorized_admin_call(p_token, 'cw_admin_set_student_tools');
    return cw_auth_private.error_response(403, 'CW_ADMIN_REQUIRED', '관리자 로그인이 필요합니다.');
  end if;

  v_wait := cw_auth_private.consume('admin-tools:' || v_caller.id::text, 60, 60);
  if v_wait > 0 then
    return cw_auth_private.error_response(429, 'CW_RATE_LIMIT', '요청이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.', v_wait);
  end if;

  if p_target_id is null or p_tools is null or jsonb_typeof(p_tools) <> 'object' then
    return cw_auth_private.error_response(400, 'CW_INVALID_INPUT', '권한 설정 형식이 올바르지 않습니다.');
  end if;

  select * into v_target
  from public.cw_users
  where id = p_target_id
    and role = 'student'
  for no key update;

  if not found then
    return cw_auth_private.error_response(404, 'CW_STUDENT_NOT_FOUND', '학생 계정을 찾을 수 없습니다.');
  end if;

  v_before := cw_auth_private.get_student_tools_json(v_target.id);
  v_next := jsonb_build_object(
    'mentoring', case
      when jsonb_typeof(p_tools->'mentoring') = 'boolean' then (p_tools->'mentoring')::boolean
      else coalesce((v_before->>'mentoring')::boolean, false)
    end,
    'foundation', case
      when jsonb_typeof(p_tools->'foundation') = 'boolean' then (p_tools->'foundation')::boolean
      else coalesce((v_before->>'foundation')::boolean, false)
    end,
    'fi', case
      when jsonb_typeof(p_tools->'fi') = 'boolean' then (p_tools->'fi')::boolean
      else coalesce((v_before->>'fi')::boolean, false)
    end
  );

  insert into cw_auth_private.student_tool_grants (user_id, tools, updated_by, updated_at)
  values (v_target.id, v_next, v_caller.id, now())
  on conflict (user_id) do update
    set tools = excluded.tools,
        updated_by = excluded.updated_by,
        updated_at = excluded.updated_at;

  perform cw_auth_private.log_admin_action(
    v_caller.id,
    v_caller.full_name,
    'update_student_tools',
    v_target.id,
    v_target.full_name || ' (@' || v_target.username || ')',
    jsonb_build_object('before', v_before, 'after', v_next)
  );

  return jsonb_build_object(
    'ok', true,
    'user_id', v_target.id,
    'tools', v_next
  );
end;
$fn$;

revoke all on function cw_auth_private.get_student_tools_json(uuid) from public, anon, authenticated;
revoke all on function public.cw_admin_student_directory(uuid),
  public.cw_admin_set_student_tools(uuid, uuid, jsonb) from public;
grant execute on function public.cw_admin_student_directory(uuid),
  public.cw_admin_set_student_tools(uuid, uuid, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
