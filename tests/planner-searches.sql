-- Disposable PostgreSQL fixtures only, with real RPC privileges.
begin;
reset role;
do $fixtures$
declare
  a uuid := gen_random_uuid(); s uuid := gen_random_uuid(); b uuid := gen_random_uuid();
begin
  insert into public.cw_users(username,password_hash,full_name,role,status,session_token,session_expires_at)
  values ('plan_admin','fixture','Admin','admin','approved',a,now()+interval '1 hour'),
         ('plan_a','fixture','Student A','student','approved',s,now()+interval '1 hour'),
         ('plan_b','fixture','Student B','student','approved',b,now()+interval '1 hour');
  perform set_config('test.plan_admin',a::text,true);
  perform set_config('test.plan_student',s::text,true);
  perform set_config('test.plan_other',b::text,true);
  perform set_config('test.plan_search',gen_random_uuid()::text,true);
  assert (select relrowsecurity from pg_class where oid='cw_auth_private.planner_searches'::regclass);
  assert not has_table_privilege('anon','cw_auth_private.planner_searches','SELECT,INSERT,UPDATE,DELETE');
  assert not has_table_privilege('authenticated','cw_auth_private.planner_searches','SELECT,INSERT,UPDATE,DELETE');
end;
$fixtures$;

set local role anon;
do $events$
declare
  a uuid := current_setting('test.plan_admin')::uuid;
  s uuid := current_setting('test.plan_student')::uuid;
  b uuid := current_setting('test.plan_other')::uuid;
  k uuid := current_setting('test.plan_search')::uuid;
  invalid text;
  r jsonb;
  created text;
begin
  begin perform public.cw_admin_planner_searches(s);
    raise exception 'student read'; exception when insufficient_privilege then null; end;
  begin perform public.cw_admin_planner_searches(null);
    raise exception 'anonymous read'; exception when insufficient_privilege then null; end;
  begin perform public.cw_log_planner_search(a,k,'ABAP',1,0);
    raise exception 'admin wrote'; exception when insufficient_privilege then null; end;
  begin perform public.cw_log_planner_search(null,k,'ABAP',1,0);
    raise exception 'anonymous write'; exception when insufficient_privilege then null; end;
  foreach invalid in array array['  ', E' \t\n', repeat('가',301), null] loop
    begin perform public.cw_log_planner_search(s,k,invalid,0,0);
      raise exception 'invalid search'; exception when invalid_parameter_value then null; end;
  end loop;
  begin perform public.cw_log_planner_search(s,k,'ABAP',0,1);
    raise exception 'impossible addition'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_log_planner_search(s,k,'ABAP',9,0);
    raise exception 'invalid result count'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_log_planner_search(s,k,'ABAP',1,null);
    raise exception 'missing addition count'; exception when invalid_parameter_value then null; end;

  assert public.cw_log_planner_search(s,k,E'  ALV\t  표시 ',3,0)='{"ok":true}'::jsonb;
  created := public.cw_admin_planner_searches(a)->'rows'->0->>'created_at';
  perform public.cw_log_planner_search(s,k,'ALV 표시',3,2);
  perform public.cw_log_planner_search(s,k,'ALV 표시',3,1);
  perform public.cw_log_planner_search(s,k,'ALV 표시',3,2);
  begin perform public.cw_log_planner_search(b,k,'ALV 표시',3,3);
    raise exception 'other student changed event'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_log_planner_search(s,k,'ABAP',3,3);
    raise exception 'changed query'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_log_planner_search(s,k,'ALV 표시',4,3);
    raise exception 'changed match count'; exception when invalid_parameter_value then null; end;
  perform public.cw_log_planner_search(s,gen_random_uuid(),'ALV 표시',3,0);
  perform public.cw_log_planner_search(b,gen_random_uuid(),'예시 %_ 단어',0,0);
  r := public.cw_admin_planner_searches(a,30,'all','all','',1,0);
  assert r-'rows'='{"total":3,"matched":2,"unmatched":1,"added":1}'::jsonb;
  assert jsonb_array_length(r->'rows')=1;
  assert r->'rows'->0 <> public.cw_admin_planner_searches(a,30,'all','all','',1,1)->'rows'->0;
  assert public.cw_admin_planner_searches(a,30,'all','all','',1,3)->'rows'='[]'::jsonb;
  r := public.cw_admin_planner_searches(a,30,'matched','yes','alv');
  assert r-'rows'='{"total":1,"matched":1,"unmatched":0,"added":1}'::jsonb;
  assert r->'rows'->0=jsonb_build_object('search_id',k,'match_count',3,'added_count',2,'created_at',created,'query','ALV 표시');
  assert public.cw_admin_planner_searches(a,30,'matched','no')->>'total'='1';
  assert public.cw_admin_planner_searches(a,30,'unmatched','yes')->>'total'='0';
  assert public.cw_admin_planner_searches(a,30,'all','all','%_')->>'total'='1';
  begin perform public.cw_admin_planner_searches(a,31);
    raise exception 'invalid days'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_admin_planner_searches(a,30,'other');
    raise exception 'invalid status'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_admin_planner_searches(a,30,'all','no','',101);
    raise exception 'invalid page'; exception when invalid_parameter_value then null; end;

  perform public.cw_log_planner_search(s,gen_random_uuid(),
    '보호 test@school.example 010-1234-5678 991122-1234567 00000000-aaaa-bbbb-cccc-000000000000',1,1);
  r := public.cw_admin_planner_searches(a,30,'all','all','보호');
  assert r->'rows'->0->>'query'='보호 [가림] [가림] [가림] [가림]', 'scrubbed search';
end;
$events$;

savepoint masking;
do $masking$
declare
  s uuid := current_setting('test.plan_student')::uuid;
  a uuid := current_setting('test.plan_admin')::uuid;
  sample text;
  samples text[] := array['{"password":"example"}', '{"access_token" : "example"}',
    'api_key = example', '비밀번호는 example', '토큰은 example', 'Authorization: Bearer example',
    'eyJtest.subject.example', 'sb_secret_123456789abc', s::text];
  r jsonb;
begin
  foreach sample in array samples loop
    perform public.cw_log_planner_search(s,gen_random_uuid(),sample,0,0);
  end loop;
  perform public.cw_log_planner_search(s,gen_random_uuid(),'sy-subrc = 0',0,0);
  r := public.cw_admin_planner_searches(a,30,'unmatched');
  assert (select count(*) from jsonb_array_elements(r->'rows') row where row->>'query'='[가림]')=cardinality(samples);
  assert r->'rows' @> '[{"query":"sy-subrc = 0"}]'::jsonb;
  assert strpos(r::text,s::text)=0 and strpos(r::text,'example')=0;
end;
$masking$;
rollback to masking;
reset role;

do $verify$
declare
  a uuid := current_setting('test.plan_admin')::uuid;
  s uuid := current_setting('test.plan_student')::uuid;
  b uuid := current_setting('test.plan_other')::uuid;
  k uuid := current_setting('test.plan_search')::uuid;
begin
  update cw_auth_private.planner_searches set created_at=now()-interval '5 days' where search_id=k;
  assert public.cw_admin_planner_searches(a,1)->>'total'='3';
  assert public.cw_admin_planner_searches(a,7)->>'total'='4';
  assert public.cw_admin_planner_searches(a,7)->'rows'->3->>'search_id'=k::text;
  update cw_auth_private.planner_searches set created_at=now()-interval '31 days' where search_id=k;
  assert public.cw_admin_planner_searches(a)->>'total'='3';
  perform public.cw_log_planner_search(s,gen_random_uuid(),'다른 검색',1,0);
  assert not exists(select from cw_auth_private.planner_searches where search_id=k);
  update cw_auth_private.limits set attempts=120 where bucket='track-event:planner:' ||
    (select id::text from public.cw_users where session_token=s);
  assert public.cw_log_planner_search(s,k,'ABAP',1,0)->>'code'='CW_RATE_LIMIT';
  assert not exists(select from cw_auth_private.planner_searches where search_id=k);
  update public.cw_users set status='pending' where session_token=b;
  begin perform public.cw_log_planner_search(b,k,'ABAP',1,0);
    raise exception 'pending write'; exception when insufficient_privilege then null; end;
  update public.cw_users set session_expires_at=now()-interval '1 second' where session_token in (a,s);
  begin perform public.cw_log_planner_search(s,k,'ABAP',1,0);
    raise exception 'expired write'; exception when insufficient_privilege then null; end;
  begin perform public.cw_admin_planner_searches(a);
    raise exception 'expired read'; exception when insufficient_privilege then null; end;
  delete from public.cw_users where session_token=b;
  assert not exists(select from cw_auth_private.planner_searches where match_count=0);
end;
$verify$;
rollback;
