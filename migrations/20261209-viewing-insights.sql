-- Enrich cw_admin_insights_and_security with granular content viewing intelligence
-- (per-doc unique viewers, cumulative & average stay time, 24h/48h recent activity,
-- exact sub-tab & feature-tool visits from tab_visits, and daily KST viewing volume).
-- Idempotent and preserves all existing security/audit fields verbatim.
begin;
set local lock_timeout = '5s';

create or replace function public.cw_admin_insights_and_security(
  p_token uuid,
  p_days integer default 14
)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_caller public.cw_users;
  v_ack_at timestamptz := null;
  v_days integer := greatest(1, least(coalesce(p_days, 14), 30));
  v_since timestamptz := now() - make_interval(days => v_days);
  v_since_24h timestamptz := now() - interval '24 hours';
  v_since_48h timestamptz := now() - interval '48 hours';
  v_start_day_kst date := (now() at time zone 'Asia/Seoul')::date - (v_days - 1);
  v_today_kst date := (now() at time zone 'Asia/Seoul')::date;
begin
  select * into v_caller from public.cw_users
    where session_token = p_token and session_expires_at > now() and role = 'admin'
    for share;
  if not found then
    raise exception '관리자 권한이 필요합니다.' using errcode = '42501';
  end if;

  select r.ack_at into v_ack_at
  from cw_auth_private.admin_security_reads r
  where r.admin_id = v_caller.id;

  return jsonb_build_object(
    'window_days', v_days,
    'security_ack_at', v_ack_at,
    'view_summary', (
      with doc_views as (
        select target_key, created_at
        from cw_auth_private.analytics_events
        where event_type = 'doc_view'
          and created_at >= v_since
      ),
      doc_stays as (
        select greatest(1, least((meta->>'duration_sec')::numeric, 3600))::integer as dur_sec
        from cw_auth_private.analytics_events
        where event_type = 'doc_stay'
          and created_at >= v_since
          and (meta->>'duration_sec') ~ '^[0-9]+$'
      ),
      student_tabs as (
        select tv.tab_key, ll.user_id
        from cw_auth_private.tab_visits tv
        join cw_auth_private.login_logs ll on ll.id = tv.login_id
        join public.cw_users u on u.id = ll.user_id and u.role = 'student'
        where tv.visited_at >= v_since
      )
      select jsonb_build_object(
        'total_views', (select count(*)::integer from doc_views),
        'unique_docs', (select count(distinct target_key)::integer from doc_views),
        'recent_24h_views', (select count(*) filter (where created_at >= v_since_24h)::integer from doc_views),
        'total_stay_sec', coalesce((select sum(dur_sec)::integer from doc_stays), 0),
        'avg_stay_sec', coalesce((select round(avg(dur_sec))::integer from doc_stays), 0),
        'stay_sessions', (select count(*)::integer from doc_stays),
        'total_tab_visits', (select count(*)::integer from student_tabs),
        'active_viewers', (select count(distinct user_id)::integer from student_tabs)
      )
    ),
    'top_docs', coalesce((
      with view_agg as (
        select
          target_key as doc_id,
          count(*)::integer as views,
          count(*) filter (where created_at >= v_since_24h)::integer as views_24h
        from cw_auth_private.analytics_events
        where event_type = 'doc_view'
          and created_at >= v_since
        group by target_key
      ),
      stay_agg as (
        select
          target_key as doc_id,
          round(avg(greatest(1, least((meta->>'duration_sec')::numeric, 3600))))::integer as avg_stay_sec,
          sum(greatest(1, least((meta->>'duration_sec')::numeric, 3600)))::integer as total_stay_sec,
          count(*)::integer as stay_sessions
        from cw_auth_private.analytics_events
        where event_type = 'doc_stay'
          and created_at >= v_since
          and (meta->>'duration_sec') ~ '^[0-9]+$'
        group by target_key
      ),
      copy_agg as (
        select
          target_key as doc_id,
          count(*)::integer as copies
        from cw_auth_private.analytics_events
        where event_type = 'code_copy'
          and created_at >= v_since
        group by target_key
      ),
      viewer_agg as (
        select
          split_part(tv.tab_key, '/', 1) as doc_id,
          count(distinct ll.user_id)::integer as unique_viewers,
          count(*)::integer as tab_visits
        from cw_auth_private.tab_visits tv
        join cw_auth_private.login_logs ll on ll.id = tv.login_id
        join public.cw_users u on u.id = ll.user_id and u.role = 'student'
        where tv.visited_at >= v_since
          and tv.tab_key not like 'page:%'
        group by split_part(tv.tab_key, '/', 1)
      ),
      merged as (
        select
          v.doc_id,
          v.views,
          v.views_24h,
          coalesce(s.avg_stay_sec, 0) as avg_stay_sec,
          coalesce(s.total_stay_sec, 0) as total_stay_sec,
          coalesce(s.stay_sessions, 0) as stay_sessions,
          coalesce(vw.unique_viewers, 0) as unique_viewers,
          coalesce(c.copies, 0) as copies
        from view_agg v
        left join stay_agg s on s.doc_id = v.doc_id
        left join viewer_agg vw on vw.doc_id = v.doc_id
        left join copy_agg c on c.doc_id = v.doc_id
        order by v.views desc, coalesce(s.total_stay_sec, 0) desc, v.doc_id
        limit 30
      )
      select jsonb_agg(jsonb_build_object(
        'doc_id', m.doc_id,
        'views', m.views,
        'views_24h', m.views_24h,
        'avg_stay_sec', m.avg_stay_sec,
        'total_stay_sec', m.total_stay_sec,
        'stay_sessions', m.stay_sessions,
        'unique_viewers', m.unique_viewers,
        'copies', m.copies
      ) order by m.views desc, m.total_stay_sec desc, m.doc_id)
      from merged m
    ), '[]'::jsonb),
    'top_tabs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'tab_key', t.tab_key,
        'visits', t.visits,
        'unique_students', t.unique_students,
        'visits_24h', t.visits_24h
      ) order by t.visits desc, t.unique_students desc, t.tab_key)
      from (
        select
          tv.tab_key,
          count(*)::integer as visits,
          count(distinct ll.user_id)::integer as unique_students,
          count(*) filter (where tv.visited_at >= v_since_24h)::integer as visits_24h
        from cw_auth_private.tab_visits tv
        join cw_auth_private.login_logs ll on ll.id = tv.login_id
        join public.cw_users u on u.id = ll.user_id and u.role = 'student'
        where tv.visited_at >= v_since
        group by tv.tab_key
        order by visits desc, unique_students desc, tv.tab_key
        limit 25
      ) t
    ), '[]'::jsonb),
    'feature_usage', coalesce((
      select jsonb_agg(jsonb_build_object(
        'page_key', f.page_key,
        'visits', f.visits,
        'unique_students', f.unique_students,
        'visits_24h', f.visits_24h
      ) order by f.visits desc, f.unique_students desc, f.page_key)
      from (
        select
          tv.tab_key as page_key,
          count(*)::integer as visits,
          count(distinct ll.user_id)::integer as unique_students,
          count(*) filter (where tv.visited_at >= v_since_24h)::integer as visits_24h
        from cw_auth_private.tab_visits tv
        join cw_auth_private.login_logs ll on ll.id = tv.login_id
        join public.cw_users u on u.id = ll.user_id and u.role = 'student'
        where tv.visited_at >= v_since
          and tv.tab_key like 'page:%'
        group by tv.tab_key
        order by visits desc, unique_students desc, tv.tab_key
      ) f
    ), '[]'::jsonb),
    'daily_views', coalesce((
      with days as (
        select gs::date as day
        from generate_series(v_start_day_kst, v_today_kst, interval '1 day') as gs
      ),
      day_views as (
        select
          (created_at at time zone 'Asia/Seoul')::date as day,
          count(*)::integer as views,
          count(distinct target_key)::integer as unique_docs
        from cw_auth_private.analytics_events
        where event_type = 'doc_view'
          and created_at >= (v_start_day_kst::timestamp at time zone 'Asia/Seoul')
        group by 1
      ),
      day_stays as (
        select
          (created_at at time zone 'Asia/Seoul')::date as day,
          round(sum(greatest(1, least((meta->>'duration_sec')::numeric, 3600))) / 60.0)::integer as stay_min
        from cw_auth_private.analytics_events
        where event_type = 'doc_stay'
          and created_at >= (v_start_day_kst::timestamp at time zone 'Asia/Seoul')
          and (meta->>'duration_sec') ~ '^[0-9]+$'
        group by 1
      )
      select jsonb_agg(jsonb_build_object(
        'day', to_char(d.day, 'YYYY-MM-DD'),
        'views', coalesce(v.views, 0),
        'unique_docs', coalesce(v.unique_docs, 0),
        'stay_min', coalesce(s.stay_min, 0)
      ) order by d.day asc)
      from days d
      left join day_views v on v.day = d.day
      left join day_stays s on s.day = d.day
    ), '[]'::jsonb),
    'recent_trending', coalesce((
      with recent_v as (
        select
          target_key as doc_id,
          count(*)::integer as views_48h,
          count(*) filter (where created_at >= v_since_24h)::integer as views_24h
        from cw_auth_private.analytics_events
        where event_type = 'doc_view'
          and created_at >= v_since_48h
          and target_key <> 'welcome-abap'
        group by target_key
      ),
      recent_u as (
        select
          split_part(tv.tab_key, '/', 1) as doc_id,
          count(distinct ll.user_id)::integer as unique_viewers
        from cw_auth_private.tab_visits tv
        join cw_auth_private.login_logs ll on ll.id = tv.login_id
        join public.cw_users u on u.id = ll.user_id and u.role = 'student'
        where tv.visited_at >= v_since_48h
          and tv.tab_key not like 'page:%'
        group by split_part(tv.tab_key, '/', 1)
      )
      select jsonb_agg(jsonb_build_object(
        'doc_id', r.doc_id,
        'views_48h', r.views_48h,
        'views_24h', r.views_24h,
        'unique_viewers', r.unique_viewers
      ) order by r.views_48h desc, r.views_24h desc, r.doc_id)
      from (
        select
          rv.doc_id,
          rv.views_48h,
          rv.views_24h,
          coalesce(ru.unique_viewers, 0) as unique_viewers
        from recent_v rv
        left join recent_u ru on ru.doc_id = rv.doc_id
        order by rv.views_48h desc, rv.views_24h desc, rv.doc_id
        limit 10
      ) r
    ), '[]'::jsonb),
    'top_searches', coalesce((
      select jsonb_agg(jsonb_build_object('query', s.q, 'count', s.cnt) order by s.cnt desc, s.q)
      from (
        select lower(target_key) as q, count(*)::integer as cnt
        from cw_auth_private.analytics_events
        where event_type = 'search' and created_at >= v_since
        group by lower(target_key)
        order by cnt desc, q
        limit 20
      ) s
    ), '[]'::jsonb),
    'failed_searches', coalesce((
      select jsonb_agg(jsonb_build_object('query', s.q, 'count', s.cnt) order by s.cnt desc, s.q)
      from (
        select lower(target_key) as q, count(*)::integer as cnt
        from cw_auth_private.analytics_events
        where event_type = 'search_empty' and created_at >= v_since
        group by lower(target_key)
        order by cnt desc, q
        limit 20
      ) s
    ), '[]'::jsonb),
    'top_copies', coalesce((
      select jsonb_agg(jsonb_build_object('doc_id', c.target_key, 'count', c.cnt) order by c.cnt desc, c.target_key)
      from (
        select target_key, count(*)::integer as cnt
        from cw_auth_private.analytics_events
        where event_type = 'code_copy' and created_at >= v_since
        group by target_key
        order by cnt desc, target_key
        limit 15
      ) c
    ), '[]'::jsonb),
    'hardest_quizzes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'target_key', q.target_key,
        'source', q.source,
        'label', q.label,
        'attempts', q.attempts,
        'wrong_count', q.wrong_count,
        'wrong_rate', q.wrong_rate
      ) order by q.wrong_rate desc, q.attempts desc, q.target_key)
      from (
        select
          target_key,
          coalesce(nullif(meta->>'source', ''), 'quiz') as source,
          coalesce(nullif(max(meta->>'label'), ''), target_key) as label,
          count(*)::integer as attempts,
          count(*) filter (where meta->'correct' is distinct from 'true'::jsonb)::integer as wrong_count,
          round((count(*) filter (where meta->'correct' is distinct from 'true'::jsonb)::numeric * 100) / nullif(count(*), 0), 1) as wrong_rate
        from cw_auth_private.analytics_events
        where event_type = 'quiz_answer' and created_at >= v_since
        group by target_key, coalesce(nullif(meta->>'source', ''), 'quiz')
        order by wrong_rate desc, attempts desc
        limit 15
      ) q
    ), '[]'::jsonb),
    'device_breakdown', coalesce((
      select jsonb_agg(jsonb_build_object('device_type', d.device_type, 'count', d.cnt) order by d.cnt desc)
      from (
        select device_type, count(*)::integer as cnt
        from cw_auth_private.analytics_events
        where event_type = 'doc_view' and created_at >= v_since
        group by device_type
      ) d
    ), '[]'::jsonb),
    'multi_device_alerts', '[]'::jsonb,
    'rate_limits', coalesce((
      select jsonb_agg(jsonb_build_object(
        'category', rl.category,
        'attempts', rl.attempts,
        'max_attempts', rl.max_attempts,
        'resets_at', rl.resets_at,
        'remaining_sec', rl.remaining_sec,
        'blocked', rl.blocked
      ) order by rl.blocked desc, rl.attempts desc, rl.resets_at desc)
      from (
        select
          rl_raw.category,
          rl_raw.attempts,
          rl_raw.max_attempts,
          rl_raw.resets_at,
          rl_raw.remaining_sec,
          (rl_raw.resets_at > now() and rl_raw.attempts >= rl_raw.max_attempts) as blocked
        from (
          select
            bucket,
            case
              when bucket = 'login:global' then '전체 로그인 상한'
              when bucket = 'signup:global' then '전체 가입 상한'
              when bucket = 'encrypted-auth:global' then '보안 인증 게이트웨이'
              when bucket like 'login:%' then '계정 로그인 시도'
              when bucket like 'signup:%' then '계정 가입 시도'
              when bucket like 'client:missing:%' then 'IP 미확인 클라이언트'
              when bucket like 'client:%' then '클라이언트 IP 요청'
              when bucket like 'admin-%' then '관리자 작업 제한'
              when bucket like 'track-event:%' then '이벤트 수집 제한'
              when bucket like 'session-activity:%' then '기기 전환 기록 제한'
              when bucket like 'client-sync:%' then '실시간 동기화 제한'
              else '기타 보안 버킷'
            end as category,
            attempts,
            case
              when bucket = 'login:global' then 3000
              when bucket = 'signup:global' then 600
              when bucket = 'encrypted-auth:global' then 6000
              when bucket like 'login:%' then 10
              when bucket like 'signup:%' then 3
              when bucket like 'client:login:%' or bucket = 'client:missing:login' then 120
              when bucket like 'client:%' then 60
              when bucket like 'admin-password-reset:%' or bucket like 'admin-logout-all:%' then 10
              when bucket like 'admin-notice:%' then 20
              when bucket like 'admin-setting:%' then 40
              when bucket like 'admin-tools:%' or bucket like 'admin-sec-ack:%' then 60
              when bucket like 'track-event:%' then 120
              when bucket like 'session-activity:%' then 20
              when bucket like 'client-sync:%' then 60
              else 30
            end as max_attempts,
            resets_at,
            greatest(0, floor(extract(epoch from (resets_at - now()))))::integer as remaining_sec
          from cw_auth_private.limits
          where resets_at > now() - interval '1 hour'
            and bucket not like 'sec-log:%'
        ) rl_raw
        where (rl_raw.resets_at > now() and rl_raw.attempts >= rl_raw.max_attempts)
           or (rl_raw.bucket not like 'track-event:%'
               and rl_raw.bucket not like 'client-sync:%'
               and rl_raw.bucket not like 'session-activity:%')
        order by (rl_raw.resets_at > now() and rl_raw.attempts >= rl_raw.max_attempts) desc, rl_raw.attempts desc, rl_raw.resets_at desc
        limit 40
      ) rl
    ), '[]'::jsonb),
    'security_summary', (
      select jsonb_build_object(
        'total_events', count(*)::integer,
        'alerts_24h', count(*) filter (where eff_sev in ('high', 'critical') and created_at >= now() - interval '24 hours')::integer,
        'unacked_alerts_24h', count(*) filter (where eff_sev in ('high', 'critical') and created_at >= now() - interval '24 hours' and (v_ack_at is null or created_at > v_ack_at))::integer,
        'unacked_high_or_critical', count(*) filter (where eff_sev in ('high', 'critical') and (v_ack_at is null or created_at > v_ack_at))::integer,
        'critical_count', count(*) filter (where eff_sev = 'critical')::integer,
        'high_count', count(*) filter (where eff_sev = 'high')::integer,
        'warn_count', count(*) filter (where eff_sev = 'warn')::integer,
        'info_count', count(*) filter (where eff_sev = 'info')::integer,
        'login_failures', count(*) filter (where event_type = 'login_failed')::integer,
        'rate_limit_blocks', count(*) filter (where event_type = 'rate_limit_blocked')::integer,
        'tamper_or_origin', count(*) filter (where event_type in ('envelope_tampered', 'origin_denied', 'replay_attack', 'method_abuse'))::integer,
        'unauthorized_admin', count(*) filter (where event_type in ('unauthorized_admin_access', 'admin_route_probe', 'admin_password_failed'))::integer,
        'suspicious_inputs', count(*) filter (where event_type = 'suspicious_input')::integer,
        'unique_sources', count(distinct nullif(client_fp, ''))::integer,
        'targeted_accounts_count', count(distinct nullif(lower(target_account), '')) filter (where target_account <> '' and target_account <> '미인증 요청')::integer
      )
      from (
        select
          e.event_type,
          e.target_account,
          e.client_fp,
          e.created_at,
          cw_auth_private.effective_security_severity(e.event_type, e.severity, e.details) as eff_sev
        from cw_auth_private.security_events e
        where e.created_at >= v_since
      ) s
    ),
    'security_events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', se.id,
        'severity', se.severity,
        'event_type', se.event_type,
        'target_account', se.target_account,
        'target_user_id', se.target_user_id,
        'user_full_name', se.user_full_name,
        'user_class_name', se.user_class_name,
        'user_role', se.user_role,
        'user_status', se.user_status,
        'client_fp', se.client_fp,
        'source', se.source,
        'reason_code', se.reason_code,
        'summary', se.summary,
        'details', se.details,
        'created_at', se.created_at
      ) order by se.created_at desc, se.id desc)
      from (
        select
          e.id,
          cw_auth_private.effective_security_severity(e.event_type, e.severity, e.details) as severity,
          e.event_type, e.target_account, e.target_user_id,
          u.full_name as user_full_name, u.class_name as user_class_name, u.role as user_role, u.status as user_status,
          e.client_fp, e.source, e.reason_code, e.summary, e.details, e.created_at
        from cw_auth_private.security_events e
        left join public.cw_users u on u.id = e.target_user_id
        where e.created_at >= v_since
        order by e.created_at desc, e.id desc
        limit 150
      ) se
    ), '[]'::jsonb),
    'targeted_accounts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'target_account', ta.target_account,
        'user_id', u.id,
        'full_name', u.full_name,
        'class_name', u.class_name,
        'role', u.role,
        'status', u.status,
        'total_events', ta.total_events,
        'login_failures', ta.login_failures,
        'high_or_critical', ta.high_or_critical,
        'unique_sources', ta.unique_sources,
        'event_types', ta.event_types,
        'last_seen_at', ta.last_seen_at
      ) order by ta.high_or_critical desc, ta.total_events desc, ta.last_seen_at desc)
      from (
        select
          lower(e.target_account) as account_key,
          max(e.target_account) as target_account,
          count(*)::integer as total_events,
          count(*) filter (where e.event_type = 'login_failed')::integer as login_failures,
          count(*) filter (where cw_auth_private.effective_security_severity(e.event_type, e.severity, e.details) in ('high', 'critical'))::integer as high_or_critical,
          count(distinct nullif(e.client_fp, ''))::integer as unique_sources,
          array_agg(distinct e.event_type) as event_types,
          max(e.created_at) as last_seen_at
        from cw_auth_private.security_events e
        where e.created_at >= v_since
          and e.target_account <> ''
          and e.target_account <> '미인증 요청'
        group by lower(e.target_account)
        order by count(*) filter (where cw_auth_private.effective_security_severity(e.event_type, e.severity, e.details) in ('high', 'critical')) desc, count(*) desc, max(e.created_at) desc
        limit 10
      ) ta
      left join public.cw_users u on lower(u.username) = ta.account_key
    ), '[]'::jsonb),
    'attack_breakdown', coalesce((
      select jsonb_agg(jsonb_build_object(
        'event_type', ab.event_type,
        'count', ab.cnt,
        'high_or_critical', ab.high_or_critical,
        'last_seen_at', ab.last_seen_at
      ) order by ab.cnt desc, ab.high_or_critical desc, ab.event_type)
      from (
        select
          e.event_type,
          count(*)::integer as cnt,
          count(*) filter (where cw_auth_private.effective_security_severity(e.event_type, e.severity, e.details) in ('high', 'critical'))::integer as high_or_critical,
          max(e.created_at) as last_seen_at
        from cw_auth_private.security_events e
        where e.created_at >= v_since
        group by e.event_type
      ) ab
    ), '[]'::jsonb),
    'top_sources', coalesce((
      select jsonb_agg(jsonb_build_object(
        'client_fp', ts.client_fp,
        'total_events', ts.total_events,
        'high_or_critical', ts.high_or_critical,
        'distinct_accounts', ts.distinct_accounts,
        'event_types', ts.event_types,
        'last_seen_at', ts.last_seen_at
      ) order by ts.high_or_critical desc, ts.total_events desc, ts.last_seen_at desc)
      from (
        select
          e.client_fp,
          count(*)::integer as total_events,
          count(*) filter (where cw_auth_private.effective_security_severity(e.event_type, e.severity, e.details) in ('high', 'critical'))::integer as high_or_critical,
          count(distinct nullif(lower(e.target_account), '')) filter (where e.target_account <> '' and e.target_account <> '미인증 요청')::integer as distinct_accounts,
          array_agg(distinct e.event_type) as event_types,
          max(e.created_at) as last_seen_at
        from cw_auth_private.security_events e
        where e.created_at >= v_since
          and e.client_fp <> ''
        group by e.client_fp
        order by count(*) filter (where cw_auth_private.effective_security_severity(e.event_type, e.severity, e.details) in ('high', 'critical')) desc, count(*) desc, max(e.created_at) desc
        limit 10
      ) ts
    ), '[]'::jsonb),
    'client_errors', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id,
        'target_key', e.target_key,
        'message', coalesce(e.meta->>'message', ''),
        'source', coalesce(e.meta->>'source', ''),
        'device_type', e.device_type,
        'created_at', e.created_at
      ) order by e.created_at desc, e.id desc)
      from (
        select id, target_key, meta, device_type, created_at
        from cw_auth_private.analytics_events
        where event_type = 'client_error'
          and created_at >= v_since
        order by created_at desc, id desc
        limit 30
      ) e
    ), '[]'::jsonb),
    'audit_logs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id,
        'admin_name', a.admin_name,
        'action', a.action,
        'target_label', a.target_label,
        'details', a.details,
        'created_at', a.created_at
      ) order by a.created_at desc, a.id desc)
      from (
        select id, admin_name, action, target_label, details, created_at
        from cw_auth_private.admin_audit_logs
        order by created_at desc, id desc
        limit 100
      ) a
    ), '[]'::jsonb)
  );
end;
$fn$;

revoke all on function public.cw_admin_insights_and_security(uuid, integer) from public, anon, authenticated;
grant execute on function public.cw_admin_insights_and_security(uuid, integer) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
