-- One row per submitted CodePlanner search. Retried requests and later checklist
-- additions share the same search ID. No checklist text or session is stored.
begin;
set local lock_timeout = '5s';

create table if not exists cw_auth_private.planner_searches (
  search_id uuid primary key,
  owner_id uuid not null references public.cw_users(id) on delete cascade,
  query text not null check (char_length(query) between 1 and 300),
  match_count integer not null check (match_count between 0 and 8),
  added_count integer not null check (added_count between 0 and match_count),
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists cw_planner_searches_recent_idx
  on cw_auth_private.planner_searches(created_at desc, search_id desc);
create index if not exists cw_planner_searches_owner_idx on cw_auth_private.planner_searches(owner_id);
alter table cw_auth_private.planner_searches enable row level security;
revoke all on table cw_auth_private.planner_searches from public, anon, authenticated;

create or replace function public.cw_log_planner_search(
  p_token uuid, p_search_id uuid, p_query text, p_match_count integer, p_added_count integer
) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_owner uuid;
  v_query text;
  v_wait integer;
begin
  select id into v_owner from public.cw_users
    where session_token = p_token and session_expires_at > now() and role = 'student' and status = 'approved'
    for share;
  if not found then raise exception '승인된 학생 로그인이 필요합니다.' using errcode = '42501'; end if;
  if p_search_id is null or p_search_id in (v_owner, p_token)
     or p_query is null or octet_length(p_query) > 1200
     or p_match_count is null or p_match_count not between 0 and 8
     or p_added_count is null or p_added_count not between 0 and p_match_count then
    raise exception '검색 기록이 올바르지 않습니다.' using errcode = '22023';
  end if;
  v_query := btrim(regexp_replace(p_query, '[[:space:][:cntrl:]]+', ' ', 'g'));
  if char_length(v_query) not between 1 and 300 then
    raise exception '검색어 길이를 확인하세요.' using errcode = '22023';
  end if;
  v_wait := cw_auth_private.consume('track-event:planner:' || v_owner::text, 120, 60);
  if v_wait > 0 then
    return cw_auth_private.error_response(429, 'CW_RATE_LIMIT', '잠시 후 다시 시도해 주세요.', v_wait);
  end if;

  -- Also mask older clients' input. Drop the whole query for credential fields
  -- (including quoted JSON keys), since a value can contain spaces or newlines.
  if v_query ~* $re$-----BEGIN .*PRIVATE KEY|비밀번호|비번|패스워드|토큰|(password|passwd|pwd|pw|api[ _-]?key|token|secret|secret[ _-]?key|bearer|authorization)["']?[ :=]$re$ then
    v_query := '[가림]';
  else
    v_query := regexp_replace(v_query, '[[:alnum:]_.+%-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}', '[가림]', 'g');
    v_query := regexp_replace(v_query,
      '[a-z0-9_-]{32,}|eyJ[a-z0-9_-]+\.[a-z0-9_-]+\.[a-z0-9_-]+|(sk-|sb_secret_|gh[pousr]_)[a-z0-9_.-]{12,}',
      '[가림]', 'gi');
    v_query := regexp_replace(v_query,
      '(0|\+?82[ .-]?)[1-9][0-9]?[ .-]?[0-9]{3,4}[ .-]?[0-9]{4}|[0-9]{6}[ -]?[1-8][0-9]{6}',
      '[가림]', 'g');
  end if;

  insert into cw_auth_private.planner_searches as s (search_id, owner_id, query, match_count, added_count)
    values (p_search_id, v_owner, v_query, p_match_count, p_added_count)
    on conflict (search_id) do update set added_count = greatest(s.added_count, excluded.added_count)
      where s.owner_id = excluded.owner_id and s.query = excluded.query and s.match_count = excluded.match_count
        and s.created_at >= now() - interval '30 days';
  if not found then raise exception '검색 기록이 일치하지 않습니다.' using errcode = '22023'; end if;

  delete from cw_auth_private.planner_searches where search_id in (
    select search_id from cw_auth_private.planner_searches where created_at < now() - interval '30 days'
      order by created_at limit 64 for update skip locked
  );
  return jsonb_build_object('ok', true);
end;
$fn$;

create or replace function public.cw_admin_planner_searches(
  p_token uuid, p_days integer default 30, p_result text default 'all', p_added text default 'all',
  p_query text default '', p_limit integer default 50, p_offset integer default 0
) returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_query text;
begin
  perform 1 from public.cw_users
    where session_token = p_token and session_expires_at > now() and role = 'admin' and status = 'approved'
    for share;
  if not found then raise exception '관리자 권한이 필요합니다.' using errcode = '42501'; end if;
  if p_days is null or p_days not between 1 and 30
    or p_result is null or p_result not in ('all', 'matched', 'unmatched')
    or p_added is null or p_added not in ('all', 'yes', 'no')
    or p_limit is null or p_limit not between 1 and 100 or p_offset is null or p_offset < 0
    or char_length(p_query) > 300 then
    raise exception '검색 기록 조회 조건을 확인하세요.' using errcode = '22023';
  end if;
  v_query := lower(btrim(regexp_replace(coalesce(p_query, ''), '[[:space:][:cntrl:]]+', ' ', 'g')));
  return (
    with filtered as (
      select search_id, query, match_count, added_count, created_at from cw_auth_private.planner_searches
        where created_at >= now() - make_interval(days => p_days)
          and (p_result = 'all' or (match_count > 0) = (p_result = 'matched'))
          and (p_added = 'all' or (added_count > 0) = (p_added = 'yes'))
          and (v_query = '' or strpos(lower(query), v_query) > 0)
    ), page as (
      select * from filtered order by created_at desc, search_id desc limit p_limit offset p_offset
    )
    select jsonb_build_object(
      'total', count(*),
      'matched', count(*) filter (where match_count > 0),
      'unmatched', count(*) filter (where match_count = 0),
      'added', count(*) filter (where added_count > 0),
      'rows', coalesce((select jsonb_agg(page order by created_at desc, search_id desc) from page), '[]'::jsonb)
    ) from filtered
  );
end;
$fn$;

revoke all on function public.cw_log_planner_search(uuid,uuid,text,integer,integer),
  public.cw_admin_planner_searches(uuid,integer,text,text,text,integer,integer) from public, anon, authenticated;
grant execute on function public.cw_log_planner_search(uuid,uuid,text,integer,integer),
  public.cw_admin_planner_searches(uuid,integer,text,text,text,integer,integer) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
