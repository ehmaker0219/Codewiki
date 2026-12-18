-- Disposable PostgreSQL only. Simulate a real restore, not a write to a live account.
begin;
reset role;
do $fixtures$
declare
  a uuid := gen_random_uuid(); s uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  login_id bigint;
begin
  insert into public.cw_users(username,password_hash,full_name,role,status,session_token,session_expires_at)
  values ('tab_visit_admin','fixture','Admin','admin','approved',a,now()+interval '1 hour'),
         ('tab_visit_a','fixture','Student A','student','approved',s,now()+interval '1 hour'),
         ('tab_visit_b','fixture','Student B','student','approved',b,now()+interval '1 hour');
  insert into cw_auth_private.login_logs(user_id,logged_in_at)
    select id,now()-interval '4 hours' from public.cw_users where session_token=s returning id into login_id;
  perform set_config('test.visit_previous',login_id::text,true);
  insert into cw_auth_private.login_logs(user_id,logged_in_at)
    select id,now() from public.cw_users where session_token=b returning id into login_id;
  perform set_config('test.visit_other_login',login_id::text,true);
  perform set_config('test.visit_student',s::text,true);
  perform set_config('test.visit_other',b::text,true);
  perform set_config('test.visit_admin',a::text,true);
  assert not has_table_privilege('anon','cw_auth_private.tab_visits','SELECT');
  assert not has_table_privilege('authenticated','cw_auth_private.tab_visits','INSERT');
end;
$fixtures$;

set local role anon;
do $student$
declare
  s uuid := current_setting('test.visit_student')::uuid;
  a uuid := current_setting('test.visit_admin')::uuid;
  previous_id bigint := current_setting('test.visit_previous')::bigint;
  invalid text;
begin
  perform public.cw_me(s);
  perform public.cw_record_tab_visit(s,'abap-thinking-flow/flow');
  perform public.cw_record_tab_visit(s,'abap-thinking-flow/flow');
  perform public.cw_record_tab_visit(s,'abap-thinking-flow/decision-tree');
  perform public.cw_record_tab_visit(s,'abap-thinking-flow/flow');
  perform public.cw_record_tab_visit(current_setting('test.visit_other')::uuid,'page:study');
  assert public.cw_admin_tab_visits(a,previous_id)='[]'::jsonb;
  assert jsonb_array_length(public.cw_admin_tab_visits(a,current_setting('test.visit_other_login')::bigint))=1;
  begin perform public.cw_admin_tab_visits(s,previous_id);
    raise exception 'student read was allowed'; exception when insufficient_privilege then null; end;
  begin perform public.cw_record_tab_visit(a,'page:study');
    raise exception 'admin preview write was allowed'; exception when insufficient_privilege then null; end;
  begin perform public.cw_admin_tab_visits(null,previous_id);
    raise exception 'anonymous read was allowed'; exception when insufficient_privilege then null; end;
  foreach invalid in array array['https://site/doc','#search?word=private','page:unknown','page:admin','page:planner/private','page:alv/private','doc/private/body/title',repeat('a',121),null] loop
    begin perform public.cw_record_tab_visit(s,invalid);
      raise exception 'invalid route accepted'; exception when invalid_parameter_value then null; end;
  end loop;
end;
$student$;

reset role;
do $verify$
declare
  s uuid := current_setting('test.visit_student')::uuid;
  a uuid := current_setting('test.visit_admin')::uuid;
  b uuid := current_setting('test.visit_other')::uuid;
  other_login bigint := current_setting('test.visit_other_login')::bigint;
  latest_id bigint;
  r jsonb;
begin
  select l.id into strict latest_id from cw_auth_private.login_logs l
    join public.cw_users u on u.id=l.user_id where u.session_token=s and l.login_type='revisit';
  r := public.cw_admin_tab_visits(a,latest_id);
  assert jsonb_array_length(r)=3 and (r->0->>'tab_key')='abap-thinking-flow/flow'
    and (r->1->>'tab_key')='abap-thinking-flow/decision-tree' and (r->2->>'tab_key')='abap-thinking-flow/flow';
  assert ((r->0)-'tab_key'-'visited_at')='{}'::jsonb;
  perform public.cw_record_tab_visit(s,'page:planner');
  perform public.cw_record_tab_visit(s,'page:planner');
  perform public.cw_record_tab_visit(s,'page:screen-map');
  perform public.cw_record_tab_visit(s,'page:fi');
  perform public.cw_record_tab_visit(s,'page:planner');
  perform public.cw_record_tab_visit(s,'page:alv');
  perform public.cw_record_tab_visit(s,'page:alv');
  perform public.cw_record_tab_visit(s,'abap-thinking-flow/flow');
  r := public.cw_admin_tab_visits(a,latest_id);
  assert jsonb_array_length(r)=9 and r->3->>'tab_key'='page:planner'
    and r->4->>'tab_key'='page:screen-map' and r->5->>'tab_key'='page:fi'
    and r->6->>'tab_key'='page:planner' and r->7->>'tab_key'='page:alv'
    and r->8->>'tab_key'='abap-thinking-flow/flow';
  assert ((r->3)-'tab_key'-'visited_at')='{}'::jsonb;
  assert ((r->7)-'tab_key'-'visited_at')='{}'::jsonb;
  update cw_auth_private.tab_visits set visited_at=now()-interval '31 days' where login_id=other_login;
  assert public.cw_admin_tab_visits(a,other_login)='[]'::jsonb;
  for i in 1..105 loop perform public.cw_record_tab_visit(s,'doc-'||i::text); end loop;
  r := public.cw_admin_tab_visits(a,latest_id);
  assert jsonb_array_length(r)=100 and r->0->>'tab_key'='doc-6' and r->99->>'tab_key'='doc-105';
  assert (select count(*)=100 from cw_auth_private.tab_visits where login_id=latest_id);
  assert not exists(select from cw_auth_private.tab_visits where login_id=other_login);
  -- Waking an already-open page may send the visit before any cw_me or sync.
  update cw_auth_private.login_logs set logged_in_at=now()-interval '4 hours' where id=other_login;
  perform public.cw_record_tab_visit(b,'page:study');
  assert public.cw_admin_tab_visits(a,other_login)='[]'::jsonb;
  assert exists(select from cw_auth_private.login_logs l join public.cw_users u on u.id=l.user_id
    join cw_auth_private.tab_visits t on t.login_id=l.id
    where u.session_token=b and l.login_type='revisit' and t.tab_key='page:study');
  update public.cw_users set status='pending' where session_token=b;
  begin perform public.cw_record_tab_visit(b,'page:board');
    raise exception 'pending write was allowed'; exception when insufficient_privilege then null; end;
  update public.cw_users set session_expires_at=now()-interval '1 second' where session_token in (a,s);
  begin perform public.cw_record_tab_visit(s,'page:board');
    raise exception 'expired write was allowed'; exception when insufficient_privilege then null; end;
  begin perform public.cw_admin_tab_visits(a,latest_id);
    raise exception 'expired read was allowed'; exception when insufficient_privilege then null; end;
end;
$verify$;
rollback;
