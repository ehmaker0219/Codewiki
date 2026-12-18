-- Regression checks for 20261209-viewing-insights.sql
begin;

do $$
declare
  v_admin_token uuid := gen_random_uuid();
  v_stu1_id uuid := gen_random_uuid();
  v_stu2_id uuid := gen_random_uuid();
  v_stu1_token uuid := gen_random_uuid();
  v_stu2_token uuid := gen_random_uuid();
  v_login1 bigint;
  v_login2 bigint;
  v_res jsonb;
  v_top_doc jsonb;
  feature text;
  features constant text[] := array['page:board','page:study','page:mentoring','page:foundation','page:fi',
                                   'page:planner','page:alv','page:map','page:screen-map','page:data-game'];
begin
  -- Create temporary admin + two approved students in this rolled-back transaction.
  insert into public.cw_users (username, password_hash, full_name, role, status, session_token, session_expires_at)
  values ('vi_admin', 'x', 'VI Admin', 'admin', 'approved', v_admin_token, now() + interval '1 hour');

  insert into public.cw_users (id, username, password_hash, full_name, class_name, role, status, session_token, session_expires_at)
  values
    (v_stu1_id, 'vi_stu1', 'x', '학생1', '1반', 'student', 'approved', v_stu1_token, now() + interval '1 hour'),
    (v_stu2_id, 'vi_stu2', 'x', '학생2', '1반', 'student', 'approved', v_stu2_token, now() + interval '1 hour');

  insert into cw_auth_private.login_logs (user_id, logged_in_at) values (v_stu1_id, now()) returning id into v_login1;
  insert into cw_auth_private.login_logs (user_id, logged_in_at) values (v_stu2_id, now()) returning id into v_login2;

  -- Seed viewing telemetry + tab visits.
  insert into cw_auth_private.analytics_events (event_type, target_key, meta, device_type, created_at)
  values
    ('doc_view', 'screen-program-structure', '{}'::jsonb, 'desktop', now() - interval '1 hour'),
    ('doc_view', 'screen-program-structure', '{}'::jsonb, 'desktop', now() - interval '2 hours'),
    ('doc_view', 'screen-program-structure', '{}'::jsonb, 'mobile', now() - interval '3 days'),
    ('doc_stay', 'screen-program-structure', '{"duration_sec":180}'::jsonb, 'desktop', now() - interval '1 hour'),
    ('doc_stay', 'screen-program-structure', '{"duration_sec":120}'::jsonb, 'desktop', now() - interval '2 hours'),
    ('code_copy', 'screen-program-structure', '{}'::jsonb, 'desktop', now() - interval '1 hour'),
    ('doc_view', 'welcome-abap', '{}'::jsonb, 'desktop', now() - interval '1 hour');

  insert into cw_auth_private.tab_visits (login_id, tab_key, visited_at)
  values
    (v_login1, 'screen-program-structure', now() - interval '1 hour'),
    (v_login2, 'screen-program-structure', now() - interval '2 hours'),
    (v_login1, 'page:study', now() - interval '30 minutes'),
    (v_login2, 'abap-thinking-flow/decision-tree', now() - interval '40 minutes');

  -- Go through the same recorder as the client, including the two map variants.
  foreach feature in array features loop
    perform public.cw_record_tab_visit(v_stu1_token,feature);
  end loop;

  -- Non-admin must still be rejected.
  begin
    perform public.cw_admin_insights_and_security(v_stu1_token, 14);
    raise exception 'student token should not access cw_admin_insights_and_security';
  exception when sqlstate '42501' then
    null;
  end;

  v_res := public.cw_admin_insights_and_security(v_admin_token, 14);

  if (v_res->'view_summary'->>'total_views')::integer < 4 then
    raise exception 'expected total_views >= 4, got %', v_res->'view_summary';
  end if;
  if (v_res->'view_summary'->>'total_stay_sec')::integer < 300 then
    raise exception 'expected total_stay_sec >= 300, got %', v_res->'view_summary';
  end if;
  if (v_res->'view_summary'->>'active_viewers')::integer < 2 then
    raise exception 'expected active_viewers >= 2, got %', v_res->'view_summary';
  end if;

  select item into v_top_doc
  from jsonb_array_elements(v_res->'top_docs') item
  where item->>'doc_id' = 'screen-program-structure'
  limit 1;

  if v_top_doc is null
    or (v_top_doc->>'views')::integer < 3
    or (v_top_doc->>'views_24h')::integer < 2
    or (v_top_doc->>'total_stay_sec')::integer < 300
    or (v_top_doc->>'unique_viewers')::integer < 2
    or (v_top_doc->>'copies')::integer < 1 then
    raise exception 'unexpected screen-program-structure metrics: %', v_top_doc;
  end if;

  foreach feature in array features loop
    assert exists (select from jsonb_array_elements(v_res->'feature_usage') f
      where f->>'page_key'=feature and (f->>'visits')::integer >= 1 and (f->>'unique_students')::integer >= 1), feature;
    assert exists (select from jsonb_array_elements(v_res->'top_tabs') t
      where t->>'tab_key'=feature and (t->>'visits_24h')::integer >= 1), feature;
  end loop;

  if not exists (
    select 1 from jsonb_array_elements(v_res->'top_tabs') t
    where t->>'tab_key' = 'abap-thinking-flow/decision-tree'
  ) then
    raise exception 'expected abap-thinking-flow/decision-tree in top_tabs: %', v_res->'top_tabs';
  end if;

  if jsonb_array_length(v_res->'daily_views') <> 14 then
    raise exception 'expected 14 daily_views entries, got %', jsonb_array_length(v_res->'daily_views');
  end if;

  if not exists (
    select 1 from jsonb_array_elements(v_res->'recent_trending') r
    where r->>'doc_id' = 'screen-program-structure' and (r->>'views_48h')::integer >= 2
  ) then
    raise exception 'expected screen-program-structure in recent_trending: %', v_res->'recent_trending';
  end if;
end $$;

rollback;
