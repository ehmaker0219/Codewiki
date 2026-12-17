-- Run after 20261216-planner-sync.sql. Keep existing snapshots and blobs in place.
-- Retire both file endpoints without removing any account data.
begin;
set local lock_timeout = '5s';

revoke all on function
  public.cw_planner_put_chunk(uuid,uuid,integer,text),
  public.cw_planner_get_chunk(uuid,uuid,integer),
  cw_auth_private.planner_put_chunk(uuid,uuid,integer,text),
  cw_auth_private.planner_get_chunk(uuid,uuid,integer)
  from public, anon, authenticated;

-- The existing invoker wrappers continue to use the same session and owner checks.
create or replace function cw_auth_private.planner_read(p_token uuid, p_known bigint)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  uid uuid := cw_auth_private.planner_owner(p_token, false);
  result jsonb;
begin
  select jsonb_build_object('revision', revision) ||
    case when revision = p_known then '{}'::jsonb
      else jsonb_build_object('state', jsonb_build_object('lists', payload->'lists', 'screen', payload->'screen'))
    end into result
    from cw_auth_private.planner_snapshots where owner_id = uid;
  return jsonb_build_object('owner', uid, 'checklist_only', true) ||
    coalesce(result, case when p_known = 0 then '{"revision":0}'::jsonb else '{"revision":0,"state":null}'::jsonb end);
end;
$fn$;

create or replace function cw_auth_private.planner_save(p_token uuid, p_expected bigint, p_state jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp
as $fn$
declare
  uid uuid := cw_auth_private.planner_owner(p_token, true);
  rev bigint;
  item jsonb;
  lists jsonb := p_state->'lists';
begin
  if p_expected is null or p_expected < 0 then
    raise exception 'invalid planner revision' using errcode = '22023';
  end if;
  select revision into rev from cw_auth_private.planner_snapshots where owner_id = uid;
  rev := coalesce(rev,0);
  if p_expected <> rev then
    return jsonb_build_object('ok',false,'revision',rev,'checklist_only',true);
  end if;
  if jsonb_typeof(p_state) is distinct from 'object' or octet_length(p_state::text) > 2097152
      or not (p_state ?& array['lists','screen'])
      or jsonb_typeof(lists) not in ('object','null')
      or jsonb_typeof(p_state->'screen') not in ('object','null') then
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

  -- Only replace the two active fields. Even an older client sending an
  -- empty file list cannot overwrite the original manifest or its chunks.
  insert into cw_auth_private.planner_snapshots as target(owner_id,revision,payload)
    values(uid, rev+1, jsonb_build_object('lists', lists, 'screen', p_state->'screen'))
    on conflict (owner_id) do update set
      revision = excluded.revision, payload = target.payload || excluded.payload, updated_at = now();
  return jsonb_build_object('ok',true,'revision',rev+1,'checklist_only',true);
end;
$fn$;

notify pgrst, 'reload schema';
commit;
