-- Student navigation since installation. cw_me records a revisit before the
-- restored workspace opens; direct login/signup create their own login rows.
begin;
set local lock_timeout = '5s';

create table if not exists cw_auth_private.tab_visits (
  id bigint generated always as identity primary key,
  login_id bigint not null references cw_auth_private.login_logs(id) on delete cascade,
  tab_key text not null check (octet_length(tab_key) between 1 and 120),
  visited_at timestamptz not null default clock_timestamp()
);
create index if not exists cw_tab_visits_login_idx on cw_auth_private.tab_visits(login_id, id desc);
create index if not exists cw_tab_visits_expiry_idx on cw_auth_private.tab_visits(visited_at);
alter table cw_auth_private.tab_visits enable row level security;
revoke all on table cw_auth_private.tab_visits from public, anon, authenticated;

create or replace function public.cw_record_tab_visit(p_token uuid, p_tab_key text)
returns void language plpgsql security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_user_id uuid;
  v_login_id bigint;
  v_last_key text;
  v_prev_seen timestamptz;
begin
  select id into v_user_id from public.cw_users
    where session_token = p_token and session_expires_at > now() and role = 'student' and status = 'approved'
    for share;
  if not found then raise exception '승인된 학생 로그인이 필요합니다.' using errcode='42501'; end if;

  if p_tab_key is null or octet_length(p_tab_key) not between 1 and 120
    or (p_tab_key not in ('page:board','page:study','page:map','page:foundation','page:mentoring','page:data-game')
      and p_tab_key collate "C" !~ '^[a-z0-9][a-z0-9_-]*(/[a-z0-9][a-z0-9_-]*){0,2}$') then
    raise exception '탭 식별자가 올바르지 않습니다.' using errcode='22023';
  end if;

  -- Serialize against another navigation and the existing automatic revisit recorder.
  perform pg_advisory_xact_lock(hashtextextended('cw_revisit:' || v_user_id::text, 0));
  -- A visibility change can send navigation before the heartbeat on an open
  -- page. Classify a midnight/idle revisit before binding its first tab.
  select last_seen into v_prev_seen from public.cw_presence where user_id = v_user_id;
  perform cw_auth_private.record_student_revisit(v_user_id, 'student', 'approved', v_prev_seen);
  select id into v_login_id from cw_auth_private.login_logs
    where user_id = v_user_id order by logged_in_at desc, id desc limit 1;
  if not found then return; end if;
  select tab_key into v_last_key from cw_auth_private.tab_visits
    where login_id = v_login_id order by id desc limit 1;
  if v_last_key = p_tab_key then return; end if;
  if cw_auth_private.consume('tab-visits:' || v_user_id::text, 120, 60) > 0 then
    perform set_config('response.status','429',true);
    return;
  end if;
  insert into cw_auth_private.tab_visits(login_id, tab_key) values (v_login_id, p_tab_key);

  -- Keep only the latest 100 visits per login. Prune expired rows in small
  -- batches during use; the read cutoff also applies when the site is idle.
  delete from cw_auth_private.tab_visits where id in
    (select id from cw_auth_private.tab_visits where login_id = v_login_id order by id desc offset 100);
  delete from cw_auth_private.tab_visits where id in
    (select id from cw_auth_private.tab_visits where visited_at < now() - interval '30 days'
     order by visited_at limit 32 for update skip locked);
end;
$fn$;

create or replace function public.cw_admin_tab_visits(p_token uuid, p_login_id bigint)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $fn$
begin
  perform 1 from public.cw_users
    where session_token = p_token and session_expires_at > now() and role = 'admin' for share;
  if not found then raise exception '관리자 권한이 필요합니다.' using errcode='42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('tab_key', v.tab_key, 'visited_at', v.visited_at) order by v.id)
    from (
      select t.id, t.tab_key, t.visited_at from cw_auth_private.tab_visits t
        join cw_auth_private.login_logs l on l.id = t.login_id
        join public.cw_users u on u.id = l.user_id and u.role = 'student'
        where t.login_id = p_login_id and t.visited_at >= now() - interval '30 days'
        order by t.id desc limit 100
    ) v
  ), '[]'::jsonb);
end;
$fn$;

revoke all on function public.cw_record_tab_visit(uuid,text), public.cw_admin_tab_visits(uuid,bigint)
  from public, anon, authenticated;
grant execute on function public.cw_record_tab_visit(uuid,text), public.cw_admin_tab_visits(uuid,bigint)
  to anon, authenticated;
notify pgrst, 'reload schema';
commit;
