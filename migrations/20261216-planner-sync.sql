-- Account-owned CodePlanner snapshot, including an ordered manifest of private
-- PDFs/images. Uploading a chunk never publishes a partial document.
begin;
set local lock_timeout = '5s';

create table if not exists cw_auth_private.planner_snapshots (
  owner_id uuid primary key references public.cw_users(id) on delete cascade,
  revision bigint not null check (revision > 0),
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists cw_auth_private.planner_chunks (
  owner_id uuid not null references public.cw_users(id) on delete cascade,
  file_id uuid not null,
  part integer not null check (part between 0 and 99),
  bytes bytea not null check (octet_length(bytes) between 1 and 524288),
  mime text,
  staged_at timestamptz default now(), -- null only after a successful save
  primary key (owner_id, file_id, part),
  check ((part = 0) = (mime is not null))
);
alter table cw_auth_private.planner_snapshots enable row level security;
alter table cw_auth_private.planner_chunks enable row level security;
revoke all on cw_auth_private.planner_snapshots, cw_auth_private.planner_chunks from public, anon, authenticated;

-- Custom CodeWiki sessions. A previewing admin still owns only their own data.
-- Hold the session row through each operation, including the revision check.
create or replace function cw_auth_private.planner_owner(p_token uuid, p_write boolean)
returns uuid language plpgsql security invoker set search_path = pg_catalog, pg_temp
as $fn$
declare uid uuid;
begin
  select id into uid from public.cw_users
    where session_token = p_token and session_expires_at > clock_timestamp()
      and role in ('student','admin') and status = 'approved' for share;
  if not found then raise exception 'planner access denied' using errcode = '42501'; end if;
  if p_write then
    -- Includes the very first save, when there is no snapshot row to lock.
    perform pg_advisory_xact_lock(hashtextextended('planner:' || uid, 0));
    if cw_auth_private.consume('planner:write:' || uid, 600, 60) > 0 then
      raise exception 'planner rate limit' using errcode = 'PT429';
    end if;
  end if;
  return uid;
end;
$fn$;
revoke all on function cw_auth_private.planner_owner(uuid,boolean) from public, anon, authenticated;

create or replace function cw_auth_private.planner_read(p_token uuid, p_known bigint)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $fn$
declare uid uuid := cw_auth_private.planner_owner(p_token, false);
  result jsonb;
begin
  select jsonb_build_object('revision', revision) ||
    case when revision = p_known then '{}'::jsonb else jsonb_build_object('state', payload) end
    into result from cw_auth_private.planner_snapshots where owner_id = uid;
  -- Let a client verify the token owner before importing an older device cache.
  return jsonb_build_object('owner', uid) || coalesce(result, case when p_known = 0 then '{"revision":0}'::jsonb
    else '{"revision":0,"state":null}'::jsonb end);
end;
$fn$;

create or replace function cw_auth_private.planner_put_chunk(p_token uuid, p_file uuid, p_index integer, p_data text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $fn$
declare uid uuid := cw_auth_private.planner_owner(p_token, true);
  buf bytea; kind text; same boolean; used bigint; parts bigint;
begin
  if p_file is null or p_file in (uid, p_token) or p_index is null or p_index not between 0 and 99
      or p_data is null or octet_length(p_data) not between 4 and 699052 then
    raise exception 'invalid planner chunk' using errcode = '22023';
  end if;
  begin
    buf := decode(p_data, 'base64');
  exception when data_exception then
    raise exception 'invalid planner chunk' using errcode = '22023';
  end;
  if octet_length(buf) not between 1 and 524288
     or replace(encode(buf,'base64'), E'\n','') <> p_data then
    raise exception 'invalid planner chunk' using errcode = '22023';
  end if;
  -- Match paperType() in exam-checklist.js. Never trust a name or browser MIME.
  if p_index = 0 then
    kind := case
      when substr(buf,1,5) = '%PDF-'::bytea then 'application/pdf'
      when substr(buf,1,8) = decode('89504e470d0a1a0a','hex') then 'image/png'
      when substr(buf,1,3) = decode('ffd8ff','hex') then 'image/jpeg'
      when substr(buf,1,4) = 'RIFF'::bytea and substr(buf,9,4) = 'WEBP'::bytea then 'image/webp'
      when substr(buf,1,6) in ('GIF87a'::bytea,'GIF89a'::bytea) then 'image/gif'
      when substr(buf,1,2) = 'BM'::bytea then 'image/bmp'
      when substr(buf,5,8) = 'ftypavif'::bytea then 'image/avif'
    end;
    if kind is null then raise exception 'unsupported planner file' using errcode = '22023'; end if;
  end if;
  delete from cw_auth_private.planner_chunks
    where owner_id = uid and staged_at < now() - interval '1 day';
  select bytes = buf into same from cw_auth_private.planner_chunks
    where owner_id = uid and file_id = p_file and part = p_index;
  if same then
    update cw_auth_private.planner_chunks set staged_at = now()
      where owner_id = uid and file_id = p_file and part = p_index and staged_at is not null;
    return '{"ok":true}'::jsonb;
  end if;
  if same is false or exists(select from cw_auth_private.planner_chunks
      where owner_id = uid and file_id = p_file and staged_at is null) then
    raise exception 'planner file is immutable' using errcode = '22023';
  end if;
  -- Space for the current 50 MiB and a full replacement, including small
  -- files. Bound the number of rows even for incomplete one-byte requests.
  select count(*), coalesce(sum(octet_length(bytes)), 0) into parts, used
    from cw_auth_private.planner_chunks where owner_id = uid;
  if parts >= 512 or used + octet_length(buf) > 104857600 then
    raise exception 'planner file quota' using errcode = '22023';
  end if;
  insert into cw_auth_private.planner_chunks(owner_id,file_id,part,bytes,mime)
    values(uid,p_file,p_index,buf,kind);
  return '{"ok":true}'::jsonb;
end;
$fn$;

create or replace function cw_auth_private.planner_get_chunk(p_token uuid, p_file uuid, p_index integer)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $fn$
declare uid uuid := cw_auth_private.planner_owner(p_token, false);
  result text;
begin
  select replace(encode(bytes, 'base64'), E'\n', '') into result
    from cw_auth_private.planner_chunks
    where owner_id = uid and file_id = p_file and part = p_index and staged_at is null;
  if not found then raise exception 'planner file unavailable' using errcode = '22023'; end if;
  return jsonb_build_object('data',result);
end;
$fn$;

create or replace function cw_auth_private.planner_save(p_token uuid, p_expected bigint, p_state jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $fn$
declare uid uuid := cw_auth_private.planner_owner(p_token, true);
  rev bigint; previous_files jsonb; files_changed boolean; item jsonb; doc jsonb; ids uuid[] := '{}';
  file_key uuid; size_bytes integer; last_part integer; total bigint := 0;
  lists jsonb := p_state->'lists';
begin
  if p_expected is null or p_expected < 0 then
    raise exception 'invalid planner revision' using errcode = '22023';
  end if;
  select revision, payload->'files' into rev, previous_files
    from cw_auth_private.planner_snapshots where owner_id = uid;
  rev := coalesce(rev,0);
  if p_expected <> rev then return jsonb_build_object('ok',false,'revision',rev); end if;
  if jsonb_typeof(p_state) is distinct from 'object' or octet_length(p_state::text) > 2097152
      or not (p_state ?& array['lists','screen','selected','views','files'])
      or jsonb_typeof(lists) not in ('object','null')
      or jsonb_typeof(p_state->'screen') not in ('object','null')
      or jsonb_typeof(p_state->'selected') not in ('string','null')
      or jsonb_typeof(p_state->'views') <> 'object'
      or jsonb_typeof(p_state->'files') <> 'array' then
    raise exception 'invalid planner snapshot' using errcode = '22023';
  end if;
  if lists <> 'null'::jsonb then
    if jsonb_typeof(lists->'active') is distinct from 'number' or lists->>'active' !~ '^[0-9]{1,7}$'
        or jsonb_typeof(lists->'lists') is distinct from 'array' then
      raise exception 'invalid planner lists' using errcode = '22023';
    end if;
    if (lists->>'active')::int >= jsonb_array_length(lists->'lists') then
      raise exception 'invalid active list' using errcode = '22023';
    end if;
    for item in select value from jsonb_array_elements(lists->'lists') loop
      if jsonb_typeof(item->'title') is distinct from 'string'
          or jsonb_typeof(item->'draft') is distinct from 'string'
          or jsonb_typeof(item->'items') is distinct from 'array' then
        raise exception 'invalid checklist' using errcode = '22023';
      end if;
      if exists(select from jsonb_array_elements(item->'items') as t
          where jsonb_typeof(t->'text') is distinct from 'string' or jsonb_typeof(t->'done') is distinct from 'boolean'
             or case when not (t ? 'extra') then false
                when jsonb_typeof(t->'extra') <> 'array' then true
                else exists(select from jsonb_array_elements(t->'extra') as extra
                  where jsonb_typeof(extra->'text') is distinct from 'string'
                     or jsonb_typeof(extra->'key') is distinct from 'string'
                     or extra->>'key' !~ '^extra-[A-Za-z0-9_-]+$') end) then
        raise exception 'invalid checklist entry' using errcode = '22023';
      end if;
    end loop;
  end if;
  if jsonb_array_length(p_state->'files') > 128 then
    raise exception 'planner file limit' using errcode = '22023';
  end if;
  files_changed := previous_files is distinct from p_state->'files';
  for doc in select value from jsonb_array_elements(p_state->'files') loop
    if jsonb_typeof(doc->'id') is distinct from 'string'
        or doc->>'id' !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
        or jsonb_typeof(doc->'type') is distinct from 'string'
        or jsonb_typeof(doc->'name') is distinct from 'string' or octet_length(doc->>'name') not between 1 and 1024
        or jsonb_typeof(doc->'size') is distinct from 'number' or doc->>'size' !~ '^[1-9][0-9]{0,7}$' then
      raise exception 'invalid planner file metadata' using errcode = '22023';
    end if;
    file_key := (doc->>'id')::uuid;
    size_bytes := (doc->>'size')::int;
    total := total + size_bytes;
    if file_key = any(ids) or total > 52428800 then
      raise exception 'duplicate planner file or quota exceeded' using errcode = '22023';
    end if;
    ids := array_append(ids, file_key);
    -- Unchanged manifests on checklist clicks do not need another chunk scan.
    if files_changed then
      if exists(select from jsonb_array_elements(previous_files) as prev
          where prev->>'id' = doc->>'id' and prev <> doc) then
        raise exception 'planner file is immutable' using errcode = '22023';
      end if;
      last_part := (size_bytes - 1) / 524288;
      if not (select count(*) = last_part + 1 and max(part) = last_part
          and bool_and(part = last_part or octet_length(bytes) = 524288)
          and sum(octet_length(bytes)) = size_bytes and max(mime) = doc->>'type'
          from cw_auth_private.planner_chunks where owner_id = uid and file_id = file_key) then
        raise exception 'incomplete or mismatched planner file' using errcode = '22023';
      end if;
    end if;
  end loop;
  if (p_state->>'selected' is not null and not (p_state->>'selected' = any(ids::text[])))
      or exists(select from jsonb_each(p_state->'views')
        where not (key = any(ids::text[])) or jsonb_typeof(value) <> 'object') then
    raise exception 'invalid planner selection' using errcode = '22023';
  end if;
  -- Publish complete files and prune only previously committed removals in
  -- the same transaction. Other tabs may still be staging different files.
  if files_changed then
    update cw_auth_private.planner_chunks set staged_at = null
      where owner_id = uid and file_id = any(ids) and staged_at is not null;
    delete from cw_auth_private.planner_chunks
      where owner_id = uid and staged_at is null and file_id <> all(ids);
  end if;
  insert into cw_auth_private.planner_snapshots(owner_id,revision,payload)
    values(uid,rev+1,p_state)
    on conflict (owner_id) do update set revision = excluded.revision, payload = excluded.payload, updated_at = now();
  return jsonb_build_object('ok',true,'revision',rev+1);
end;
$fn$;

-- SQL-standard RETURN binds function references at definition time. The
-- Data API gets invoker-only endpoints, with no USAGE on the private schema.
create or replace function public.cw_planner_read(p_token uuid, p_known bigint default null)
returns jsonb language sql security invoker set search_path = pg_catalog, pg_temp
return cw_auth_private.planner_read(p_token,p_known);
create or replace function public.cw_planner_put_chunk(p_token uuid, p_file uuid, p_index integer, p_data text)
returns jsonb language sql security invoker set search_path = pg_catalog, pg_temp
return cw_auth_private.planner_put_chunk(p_token,p_file,p_index,p_data);
create or replace function public.cw_planner_get_chunk(p_token uuid, p_file uuid, p_index integer)
returns jsonb language sql security invoker set search_path = pg_catalog, pg_temp
return cw_auth_private.planner_get_chunk(p_token,p_file,p_index);
create or replace function public.cw_planner_save(p_token uuid, p_expected bigint, p_state jsonb)
returns jsonb language sql security invoker set search_path = pg_catalog, pg_temp
return cw_auth_private.planner_save(p_token,p_expected,p_state);

revoke all on function
  cw_auth_private.planner_read(uuid,bigint), cw_auth_private.planner_save(uuid,bigint,jsonb),
  cw_auth_private.planner_put_chunk(uuid,uuid,integer,text), cw_auth_private.planner_get_chunk(uuid,uuid,integer),
  public.cw_planner_read(uuid,bigint), public.cw_planner_save(uuid,bigint,jsonb),
  public.cw_planner_put_chunk(uuid,uuid,integer,text), public.cw_planner_get_chunk(uuid,uuid,integer)
  from public, anon, authenticated;
grant execute on function
  cw_auth_private.planner_read(uuid,bigint), cw_auth_private.planner_save(uuid,bigint,jsonb),
  cw_auth_private.planner_put_chunk(uuid,uuid,integer,text), cw_auth_private.planner_get_chunk(uuid,uuid,integer),
  public.cw_planner_read(uuid,bigint), public.cw_planner_save(uuid,bigint,jsonb),
  public.cw_planner_put_chunk(uuid,uuid,integer,text), public.cw_planner_get_chunk(uuid,uuid,integer)
  to anon, authenticated;
notify pgrst, 'reload schema';
commit;
