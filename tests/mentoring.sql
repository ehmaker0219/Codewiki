begin;
do $$
declare t uuid; uid uuid;
begin
  for i in 1..4 loop
    t := gen_random_uuid();
    insert into public.cw_users(username,password_hash,full_name,role,status,session_token,session_expires_at)
      values('mentor-'||t,'test','Mentor',case when i=4 then 'admin' else 'student' end,'approved',t,now()+interval '1 hour')
      returning id into uid;
    if i<>3 then
      insert into cw_auth_private.student_tool_grants(user_id,tools) values(uid,'{"mentoring":true}');
    end if;
    perform set_config('test.mentor_'||i,uid::text,true);
    perform set_config('test.session_'||i,t::text,true);
  end loop;
end $$;
set local role anon;
do $$
declare t uuid:=current_setting('test.session_1')::uuid; uid uuid:=current_setting('test.mentor_1')::uuid;
  t2 uuid:=current_setting('test.session_2')::uuid; uid2 uuid:=current_setting('test.mentor_2')::uuid;
  w uuid:=gen_random_uuid(); hash text; book jsonb; empty_book jsonb:='{"activities":[],"folders":[],"drafts":{},"submissions":{},"feedback":{},"folderAssignments":{},"checklists":{},"comments":[]}';
begin
  begin perform 1 from cw_auth_private.mentoring_books; raise exception 'direct access'; exception when insufficient_privilege then null; end;
  for i in 3..4 loop
    begin perform public.cw_mentoring_load(current_setting('test.session_'||i)::uuid,current_setting('test.mentor_'||i)::uuid);
      raise exception 'ungranted'; exception when insufficient_privilege then null; end;
  end loop;
  begin perform public.cw_mentoring_load(t,uid2); raise exception 'spoof'; exception when insufficient_privilege then null; end;
  assert public.cw_mentoring_load(t,uid)->>'revision'='0';
  hash:=public.cw_mentoring_put_file(t,uid,'YWJj');
  assert hash=public.cw_mentoring_put_file(t,uid,'YWJj');
  book:=jsonb_set(empty_book,'{activities}',jsonb_build_array(jsonb_build_object('id','test','title','Example','attachments',
     jsonb_build_array(jsonb_build_object('size',3,'blobHash',hash)))));
  assert public.cw_mentoring_save(t,uid,0,book,w)=1;
  assert public.cw_mentoring_save(t,uid,0,book,w)=1;
  assert public.cw_mentoring_get_file(t,uid,hash)='YWJj';
  assert public.cw_mentoring_get_file(t2,uid2,hash) is null;
  begin perform public.cw_mentoring_save(t2,uid2,0,book,gen_random_uuid()); raise exception 'foreign file'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_mentoring_save(t,uid,0,empty_book,gen_random_uuid()); raise exception 'lost update'; exception when serialization_failure then null; end;
  assert public.cw_mentoring_load(t,uid)->'state'=book;
  assert public.cw_mentoring_save(t,uid,1,empty_book,gen_random_uuid())=2;
  assert public.cw_mentoring_get_file(t,uid,hash) is null;
end $$;
rollback;
