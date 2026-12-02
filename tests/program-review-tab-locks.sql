-- Disposable PostgreSQL only: dynamic review flags, partial updates and authority.
begin;
reset role;

do $fixtures$
declare
  a uuid := gen_random_uuid();
  s uuid := gen_random_uuid();
  expired uuid := gen_random_uuid();
begin
  insert into public.cw_users (username, password_hash, full_name, class_name, role, status, session_token, session_expires_at)
  values
    ('review_lock_admin', extensions.crypt('Test-Only-42!', extensions.gen_salt('bf', 4)), 'Review Admin', '운영팀', 'admin', 'approved', a, now() + interval '1 hour'),
    ('review_lock_student', extensions.crypt('Test-Only-42!', extensions.gen_salt('bf', 4)), 'Review Student', '1반', 'student', 'approved', s, now() + interval '1 hour'),
    ('review_lock_expired', extensions.crypt('Test-Only-42!', extensions.gen_salt('bf', 4)), 'Expired Admin', '운영팀', 'admin', 'approved', expired, now() - interval '1 second');
  perform set_config('test.review_admin', a::text, true);
  perform set_config('test.review_student', s::text, true);
  perform set_config('test.review_expired', expired::text, true);
  update cw_auth_private.site_settings
    set value = cw_auth_private.normalize_program_review_flags('{}'::jsonb)
    where key = 'feature_flags';
  assert not has_table_privilege('anon', 'cw_auth_private.site_settings', 'UPDATE');
  assert not has_function_privilege('anon', 'cw_auth_private.normalize_program_review_flags(jsonb)', 'EXECUTE');
end;
$fixtures$;

set local role anon;
do $tests$
declare
  a uuid := current_setting('test.review_admin')::uuid;
  s uuid := current_setting('test.review_student')::uuid;
  expired uuid := current_setting('test.review_expired')::uuid;
  r jsonb;
  bad jsonb;
  map jsonb;
begin
  r := public.cw_admin_update_setting(s, 'feature_flags', '{"programReviewTabs":{"basic-session-review":false}}');
  assert r->>'code' = 'CW_ADMIN_REQUIRED', 'students cannot change review availability';
  r := public.cw_admin_update_setting(expired, 'feature_flags', '{"programReviewTabs":{"basic-session-review":false}}');
  assert r->>'code' = 'CW_ADMIN_REQUIRED', 'expired admin sessions cannot change review availability';
  r := public.cw_admin_update_setting(null, 'feature_flags', '{"programReviewTabs":{"basic-session-review":false}}');
  assert r->>'code' = 'CW_ADMIN_REQUIRED', 'anonymous caller cannot change review availability';

  r := public.cw_admin_update_setting(a, 'feature_flags', '{"programReviewTabs":{"basic-session-review":false}}');
  assert (r->>'ok')::boolean;
  assert r->'value'->'programReviewTabs'->'basic-session-review' = 'false';
  assert r->'value'->'programReviewTabs'->'exam-2026-12-01' = 'true', 'locking one existing review leaves its sibling open';
  assert r->'value'->'basicSession' = 'true' and r->'value'->'study' = 'true';

  -- Future IDs need no new SQL migration or hardcoded allowlist entry.
  r := public.cw_admin_update_setting(a, 'feature_flags', '{"programReviewTabs":{"exam-2030-01-02":false}}');
  assert r->'value'->'programReviewTabs'->'exam-2030-01-02' = 'false';
  assert r->'value'->'programReviewTabs'->'basic-session-review' = 'false', 'partial updates preserve changes to other tabs';
  r := public.cw_admin_update_setting(a, 'feature_flags', '{"programReviewTabs":{"basic-session-review":true}}');
  assert r->'value'->'programReviewTabs'->'basic-session-review' = 'true';
  assert r->'value'->'programReviewTabs'->'exam-2030-01-02' = 'false';
  r := public.cw_client_sync(s, 'unit-03', 'ABAP', 'desktop', 'review-lock-client');
  assert r->'feature_flags'->'programReviewTabs'->'exam-2030-01-02' = 'false', 'student runtime receives tab-level state';
  assert not (r->'feature_flags'->'programReviewTabs' ? 'future-unconfigured-review'), 'new tabs remain unset/available';

  for bad in select value from jsonb_array_elements('[
    {}, {"dataGame":false}, {"programReviewTabs":null}, {"programReviewTabs":[]},
    {"programReviewTabs":{"ok":"false"}}, {"programReviewTabs":{"ok":null}},
    {"programReviewTabs":{"ok":0}}, {"programReviewTabs":{"ok":{}}},
    {"programReviewTabs":{"../study":false}}, {"programReviewTabs":{"doc/child":false}},
    {"programReviewTabs":{"constructor":false}}, {"programReviewTabs":{"__proto__":false}},
    {"programReviewTabs":{"ok":false},"study":false}
  ]'::jsonb)
  loop
    r := public.cw_admin_update_setting(a, 'feature_flags', bad);
    assert r->>'code' = 'CW_INVALID_INPUT', 'malformed or legacy feature writes are rejected';
  end loop;
  r := public.cw_admin_update_setting(a, 'feature_flags', jsonb_build_object('programReviewTabs', jsonb_build_object(repeat('a', 121), false)));
  assert r->>'code' = 'CW_INVALID_INPUT', 'document IDs are bounded';
  select jsonb_object_agg('review-' || n, false) into map from generate_series(1, 201) n;
  r := public.cw_admin_update_setting(a, 'feature_flags', jsonb_build_object('programReviewTabs', map));
  assert r->>'code' = 'CW_INVALID_INPUT', 'oversized patch maps are rejected';
  r := public.cw_admin_update_setting(a, 'feature_flags', jsonb_build_object('programReviewTabs', jsonb_build_object(repeat('a', 33000), false)));
  assert r->>'code' = 'CW_INVALID_INPUT', 'payload byte size is bounded before walking its entries';

  -- Three configured IDs already exist; another 197 reaches the 200-entry cap.
  select jsonb_object_agg('review-' || n, false) into map from generate_series(1, 197) n;
  r := public.cw_admin_update_setting(a, 'feature_flags', jsonb_build_object('programReviewTabs', map));
  assert (r->>'ok')::boolean;
  r := public.cw_admin_update_setting(a, 'feature_flags', '{"programReviewTabs":{"one-too-many":false}}');
  assert r->>'code' = 'CW_INVALID_INPUT', 'bounded patches cannot bypass the total map size limit';
  r := public.cw_admin_update_setting(a, 'feature_flags', '{"programReviewTabs":{"review-1":true}}');
  assert (r->>'ok')::boolean, 'existing entries can be unlocked at capacity';

  -- Existing operational controls keep their established semantics.
  r := public.cw_admin_update_setting(a, 'maintenance', '{"enabled":true,"message":"점검"}');
  assert (r->>'ok')::boolean and r->'value'->'enabled' = 'true';
  r := public.cw_admin_update_setting(a, 'spotlight', '{"active":true,"doc_id":"unit-03","section_id":"sec-1","label":"ABAP","message":"여기"}');
  assert (r->>'ok')::boolean and r->'value'->>'doc_id' = 'unit-03';
end;
$tests$;

reset role;
do $audit$
begin
  assert exists (
    select 1 from cw_auth_private.admin_audit_logs
    where action = 'update_feature_flags' and details->'programReviewTabs'->'exam-2030-01-02' = 'false'
  ), 'successful review changes are audited';
  assert not ((select value->'programReviewTabs' from cw_auth_private.site_settings where key='feature_flags') ? 'one-too-many'), 'rejected patches do not alter saved settings';
end;
$audit$;
rollback;
