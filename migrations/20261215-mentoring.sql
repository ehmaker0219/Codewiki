-- Per-mentor notebook with compare-and-swap writes and private immutable attachments.
begin;
set local lock_timeout='5s';

create table if not exists cw_auth_private.mentoring_books (
  owner_id uuid primary key references public.cw_users(id) on delete cascade,
  revision bigint not null default 0,
  last_write uuid,
  notebook jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists cw_auth_private.mentoring_files (
  owner_id uuid not null references public.cw_users(id) on delete cascade,
  digest text not null,
  bytes bytea not null check (octet_length(bytes) <= 5242880),
  staged_at timestamptz default now(),
  primary key(owner_id,digest)
);
alter table cw_auth_private.mentoring_books enable row level security;
alter table cw_auth_private.mentoring_files enable row level security;
revoke all on cw_auth_private.mentoring_books, cw_auth_private.mentoring_files from public, anon, authenticated;

create or replace function cw_auth_private.mentor_owner(p_token uuid,p_actor uuid)
returns uuid language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare uid uuid := public.cw_study_owner(p_token);
begin
  if uid is distinct from p_actor or
     (cw_auth_private.get_student_tools_json(uid)->'mentoring') is distinct from 'true'::jsonb then
    raise exception 'mentoring denied' using errcode='42501';
  end if;
  return uid;
end $$;
revoke all on function cw_auth_private.mentor_owner(uuid,uuid) from public,anon,authenticated;

create or replace function public.cw_mentoring_load(p_token uuid,p_actor uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare uid uuid := cw_auth_private.mentor_owner(p_token,p_actor);
  book cw_auth_private.mentoring_books%rowtype;
begin
  select * into book from cw_auth_private.mentoring_books where owner_id=uid;
  return jsonb_build_object('revision',coalesce(book.revision,0),'state',book.notebook,'writeId',book.last_write);
end $$;

create or replace function public.cw_mentoring_put_file(p_token uuid,p_actor uuid,p_data text)
returns text language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare uid uuid := cw_auth_private.mentor_owner(p_token,p_actor);
  buf bytea; hash text; used bigint; total bigint;
begin
  if p_data is null or octet_length(p_data)>6990508 then raise exception 'files' using errcode='22023'; end if;
  buf := decode(p_data,'base64');
  if octet_length(buf)>5242880 then raise exception 'files' using errcode='22023'; end if;
  hash := encode(sha256(buf),'hex');
  perform pg_advisory_xact_lock(hashtextextended('mentoring:'||uid,0));
  delete from cw_auth_private.mentoring_files where owner_id=uid and staged_at < now()-interval '1 day';
  if exists(select from cw_auth_private.mentoring_files where owner_id=uid and digest=hash) then
    update cw_auth_private.mentoring_files set staged_at=now() where owner_id=uid and digest=hash and staged_at is not null;
    return hash;
  end if;
  select count(*),coalesce(sum(octet_length(bytes)),0) into total,used
    from cw_auth_private.mentoring_files where owner_id=uid;
  if used+octet_length(buf)>268435456 or total>=2048 then raise exception 'quota' using errcode='22023'; end if;
  insert into cw_auth_private.mentoring_files(owner_id,digest,bytes) values(uid,hash,buf);
  return hash;
end $$;

create or replace function public.cw_mentoring_get_file(p_token uuid,p_actor uuid,p_digest text)
returns text language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare uid uuid := cw_auth_private.mentor_owner(p_token,p_actor);
begin
  return (select encode(bytes,'base64') from cw_auth_private.mentoring_files
    where owner_id=uid and digest=p_digest and staged_at is null);
end $$;

create or replace function public.cw_mentoring_save(
  p_token uuid,p_actor uuid,p_expected bigint,p_state jsonb,p_write_id uuid
) returns bigint language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
declare uid uuid := cw_auth_private.mentor_owner(p_token,p_actor);
  rev bigint; previous uuid; file jsonb; hashes text[] := '{}';
begin
  if p_write_id is null or jsonb_typeof(p_state) is distinct from 'object'
     or octet_length(p_state::text)>8388608
     or jsonb_typeof(p_state->'activities') is distinct from 'array'
     or jsonb_typeof(p_state->'folders') is distinct from 'array'
     or jsonb_typeof(p_state->'comments') is distinct from 'array'
     or exists(select from unnest(array['folderAssignments','checklists','submissions','drafts','feedback']) k
         where jsonb_typeof(p_state->k) is distinct from 'object') then
    raise exception 'invalid' using errcode='22023';
  end if;
  if exists(select from jsonb_array_elements(p_state->'activities') a
    where coalesce(a->>'id','') !~ '^[A-Za-z0-9_-]{1,100}$' or jsonb_typeof(a->'title') is distinct from 'string'
       or coalesce(jsonb_typeof(a->'attachments'),'null') not in ('null','array'))
    or exists(select from jsonb_array_elements(p_state->'activities') a group by a->>'id' having count(*)>1) then
    raise exception 'invalid' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mentoring:'||uid,0));
  insert into cw_auth_private.mentoring_books(owner_id) values(uid) on conflict do nothing;
  select revision,last_write into rev,previous from cw_auth_private.mentoring_books where owner_id=uid for update;
  if previous=p_write_id then return rev; end if;
  if rev is distinct from p_expected then raise exception 'conflict' using errcode='40001'; end if;
  for file in
    select f from (
      select value as item from jsonb_array_elements(p_state->'activities')
      union all select value from jsonb_each(p_state->'submissions')
      union all select value from jsonb_each(p_state->'drafts')
    ) records cross join lateral jsonb_array_elements(nullif(item->'attachments','null'::jsonb)) f
  loop
    if not exists(select from cw_auth_private.mentoring_files where owner_id=uid
        and digest=file->>'blobHash' and octet_length(bytes)::text=file->>'size') then
      raise exception 'missing file' using errcode='22023';
    end if;
    hashes := array_append(hashes,file->>'blobHash');
  end loop;
  update cw_auth_private.mentoring_files set staged_at=null where owner_id=uid and staged_at is not null and digest=any(hashes);
  delete from cw_auth_private.mentoring_files where owner_id=uid and staged_at is null and not(digest=any(hashes));
  update cw_auth_private.mentoring_books set notebook=p_state,revision=rev+1,last_write=p_write_id,updated_at=now()
    where owner_id=uid;
  return rev+1;
end $$;

revoke all on function public.cw_mentoring_load(uuid,uuid), public.cw_mentoring_save(uuid,uuid,bigint,jsonb,uuid),
  public.cw_mentoring_put_file(uuid,uuid,text), public.cw_mentoring_get_file(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.cw_mentoring_load(uuid,uuid), public.cw_mentoring_save(uuid,uuid,bigint,jsonb,uuid),
  public.cw_mentoring_put_file(uuid,uuid,text), public.cw_mentoring_get_file(uuid,uuid,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
