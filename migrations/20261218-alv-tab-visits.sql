-- Apply after 20261216-feature-tab-visits.sql. Allow the dedicated ALV page.
-- Keep the existing student, login, retention and payload limits unchanged.
begin;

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
    or (p_tab_key not in ('page:board','page:study','page:mentoring','page:foundation','page:fi',
                          'page:planner','page:alv','page:map','page:screen-map','page:data-game')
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

revoke all on function public.cw_record_tab_visit(uuid,text) from public, anon, authenticated;
grant execute on function public.cw_record_tab_visit(uuid,text) to anon, authenticated;
commit;
