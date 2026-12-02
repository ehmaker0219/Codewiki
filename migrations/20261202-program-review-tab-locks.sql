-- Limit student remote menu locks to Program Review documents.
-- Apply after 20261128-relax-security-thresholds.sql. No user/note data is changed.
begin;
set local lock_timeout = '5s';

-- A missing entry means available. Legacy shared locks migrate only to the two
-- existing reviews; a future review starts available rather than inheriting it.
create or replace function cw_auth_private.normalize_program_review_flags(p_flags jsonb)
returns jsonb
language sql immutable
set search_path = pg_catalog, pg_temp
as $fn$
  select jsonb_build_object(
    'basicSession', true, 'sqlGuide', true, 'dataGame', true, 'study', true,
    'mentoring', true, 'knowledgeMap', true, 'practice', true,
    'programReviewTabs', case
      when jsonb_typeof(p_flags->'programReviewTabs') = 'object' then p_flags->'programReviewTabs'
      else jsonb_build_object(
        'basic-session-review', coalesce(p_flags->'basicSession' <> 'false'::jsonb, true),
        'exam-2026-12-01', coalesce(p_flags->'basicSession' <> 'false'::jsonb, true)
      )
    end
  );
$fn$;
revoke all on function cw_auth_private.normalize_program_review_flags(jsonb) from public, anon, authenticated;

insert into cw_auth_private.site_settings (key, value)
values ('feature_flags', cw_auth_private.normalize_program_review_flags('{}'::jsonb))
on conflict (key) do update
  set value = cw_auth_private.normalize_program_review_flags(cw_auth_private.site_settings.value)
  where cw_auth_private.site_settings.value is distinct from
    cw_auth_private.normalize_program_review_flags(cw_auth_private.site_settings.value);

create or replace function public.cw_admin_update_setting(
  p_token uuid,
  p_key text,
  p_value jsonb
)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_caller public.cw_users;
  v_wait integer;
  v_clean jsonb;
  v_action text;
  v_current jsonb;
  v_tabs jsonb;
begin
  perform set_config('response.status', '200', true);
  perform set_config('response.headers', '[]', true);

  select * into v_caller from public.cw_users
    where session_token = p_token and session_expires_at > now() and role = 'admin'
    for share;
  if not found then
    perform cw_auth_private.record_unauthorized_admin_call(p_token, 'cw_admin_update_setting');
    return cw_auth_private.error_response(403, 'CW_ADMIN_REQUIRED', '관리자 로그인이 필요합니다.');
  end if;

  v_wait := cw_auth_private.consume('admin-setting:' || v_caller.id::text, 40, 60);
  if v_wait > 0 then
    return cw_auth_private.error_response(429, 'CW_RATE_LIMIT', '요청이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.', v_wait);
  end if;

  if p_key is null or p_key not in ('maintenance', 'feature_flags', 'spotlight')
     or p_value is null or jsonb_typeof(p_value) <> 'object' then
    return cw_auth_private.error_response(400, 'CW_INVALID_INPUT', '설정 값을 확인해 주세요.');
  end if;

  if p_key = 'maintenance' then
    v_clean := jsonb_build_object(
      'enabled', case when jsonb_typeof(p_value->'enabled') = 'boolean' then (p_value->>'enabled')::boolean else false end,
      'message', left(coalesce(nullif(trim(p_value->>'message'), ''), '현재 사이트 점검 중입니다. 잠시 후 다시 이용해 주세요.'), 500),
      'updated_at', now()
    );
    v_action := 'update_maintenance';
  elsif p_key = 'feature_flags' then
    -- Accept a bounded partial map, never a stale replacement of all settings.
    if octet_length(p_value::text) > 32768
       or not (p_value ? 'programReviewTabs')
       or jsonb_typeof(p_value->'programReviewTabs') <> 'object'
       or exists (select 1 from jsonb_object_keys(p_value) k where k <> 'programReviewTabs') then
      return cw_auth_private.error_response(400, 'CW_INVALID_INPUT', 'Program Review 탭 설정을 확인해 주세요.');
    end if;
    v_tabs := p_value->'programReviewTabs';
    if (select count(*) from jsonb_each(v_tabs)) > 200
       or exists (
         select 1 from jsonb_each(v_tabs) e
         where e.key !~ '^[a-z0-9][a-z0-9_-]{0,119}$'
            or e.key in ('constructor', 'prototype', '__proto__')
            or jsonb_typeof(e.value) <> 'boolean'
       ) then
      return cw_auth_private.error_response(400, 'CW_INVALID_INPUT', '탭 ID와 공개 여부를 확인해 주세요.');
    end if;
    insert into cw_auth_private.site_settings (key, value)
    values ('feature_flags', cw_auth_private.normalize_program_review_flags('{}'::jsonb))
    on conflict (key) do nothing;
    select value into v_current from cw_auth_private.site_settings
      where key = 'feature_flags' for update;
    v_clean := cw_auth_private.normalize_program_review_flags(v_current);
    v_tabs := (v_clean->'programReviewTabs') || v_tabs;
    if (select count(*) from jsonb_each(v_tabs)) > 200 then
      return cw_auth_private.error_response(400, 'CW_INVALID_INPUT', '설정 가능한 탭 수를 초과했습니다.');
    end if;
    v_clean := jsonb_set(v_clean, '{programReviewTabs}', v_tabs);
    v_action := 'update_feature_flags';
  else
    v_clean := jsonb_build_object(
      'active', case when jsonb_typeof(p_value->'active') = 'boolean' then (p_value->>'active')::boolean else false end,
      'doc_id', left(trim(coalesce(p_value->>'doc_id', '')), 120),
      'section_id', left(trim(coalesce(p_value->>'section_id', '')), 120),
      'label', left(trim(coalesce(p_value->>'label', '')), 140),
      'message', left(trim(coalesce(p_value->>'message', '')), 300),
      'sent_at', case when jsonb_typeof(p_value->'active') = 'boolean' and (p_value->>'active')::boolean then now() else null end
    );
    v_action := 'update_spotlight';
  end if;

  insert into cw_auth_private.site_settings (key, value, updated_by, updated_at)
  values (p_key, v_clean, v_caller.id, now())
  on conflict (key) do update
    set value = excluded.value,
        updated_by = excluded.updated_by,
        updated_at = excluded.updated_at;

  perform cw_auth_private.log_admin_action(
    v_caller.id,
    v_caller.full_name,
    v_action,
    null,
    p_key,
    v_clean
  );

  return jsonb_build_object('ok', true, 'key', p_key, 'value', v_clean);
end;
$fn$;

revoke all on function public.cw_admin_update_setting(uuid, text, jsonb) from public;
grant execute on function public.cw_admin_update_setting(uuid, text, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
