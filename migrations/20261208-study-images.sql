-- Private per-student study note images stored separately from note markdown body.
-- Apply after 20261119-student-only-study.sql and 20261119-auth-hardening.sql. Idempotent.
begin;
set local lock_timeout = '5s';

create table if not exists public.cw_study_images (
  id uuid primary key,
  owner_id uuid not null references public.cw_users(id) on delete cascade,
  mime_type text not null check (mime_type in ('image/webp', 'image/jpeg', 'image/png')),
  data_base64 text not null check (length(data_base64) between 1 and 700000),
  byte_size integer not null check (byte_size between 1 and 525000),
  width integer check (width is null or width between 1 and 4096),
  height integer check (height is null or height between 1 and 4096),
  created_at timestamptz not null default now()
);

create index if not exists cw_study_images_owner_created
  on public.cw_study_images (owner_id, created_at desc);

alter table public.cw_study_images enable row level security;
revoke all on public.cw_study_images from public, anon, authenticated;

create or replace function public.cw_upload_study_image(
  p_token uuid,
  p_id uuid,
  p_mime_type text,
  p_data_base64 text,
  p_width integer default null,
  p_height integer default null
)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, public, pg_temp
as $fn$
declare
  uid uuid := public.cw_study_owner(p_token);
  v_wait integer := 0;
  v_bytes bytea;
  v_byte_size integer;
  v_count integer;
  v_total_bytes bigint;
  v_saved record;
begin
  if p_id is null
     or p_mime_type is null
     or p_mime_type not in ('image/webp', 'image/jpeg', 'image/png')
     or p_data_base64 is null
     or length(p_data_base64) not between 1 and 700000
     or length(p_data_base64) % 4 <> 0
     or p_data_base64 !~ '^[A-Za-z0-9+/]+={0,2}$'
     or (p_width is not null and p_width not between 1 and 4096)
     or (p_height is not null and p_height not between 1 and 4096) then
    raise exception '지원하지 않거나 용량이 너무 큰 이미지입니다. (PNG·JPEG·WebP, 압축 후 500KB 이하)'
      using errcode = '22023';
  end if;

  begin
    v_bytes := pg_catalog.decode(p_data_base64, 'base64');
  exception when others then
    raise exception '올바른 이미지 데이터가 아닙니다.' using errcode = '22023';
  end;

  v_byte_size := pg_catalog.octet_length(v_bytes);
  if v_byte_size < 1 or v_byte_size > 525000 then
    raise exception '이미지 용량이 허용 한도를 초과했습니다.' using errcode = '22023';
  end if;

  -- Verify binary magic header matches the declared MIME type (blocks HTML/SVG smuggling).
  if p_mime_type = 'image/png' then
    if v_byte_size < 8 or pg_catalog.substring(v_bytes, 1, 8) <> E'\\x89504e470d0a1a0a'::bytea then
      raise exception 'PNG 이미지 형식이 올바르지 않습니다.' using errcode = '22023';
    end if;
  elsif p_mime_type = 'image/jpeg' then
    if v_byte_size < 3 or pg_catalog.substring(v_bytes, 1, 3) <> E'\\xffd8ff'::bytea then
      raise exception 'JPEG 이미지 형식이 올바르지 않습니다.' using errcode = '22023';
    end if;
  elsif p_mime_type = 'image/webp' then
    if v_byte_size < 12
       or pg_catalog.substring(v_bytes, 1, 4) <> E'\\x52494646'::bytea
       or pg_catalog.substring(v_bytes, 9, 4) <> E'\\x57454250'::bytea then
      raise exception 'WebP 이미지 형식이 올바르지 않습니다.' using errcode = '22023';
    end if;
  end if;

  -- Serialize concurrent uploads per student before checking quotas.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('cw_study_images:' || uid::text, 0));

  -- Idempotent retry for the same owner & image id.
  select id, mime_type, byte_size, width, height, created_at
  into v_saved
  from public.cw_study_images
  where id = p_id and owner_id = uid;

  if found then
    return jsonb_build_object(
      'id', v_saved.id,
      'mime_type', v_saved.mime_type,
      'byte_size', v_saved.byte_size,
      'width', v_saved.width,
      'height', v_saved.height,
      'created_at', v_saved.created_at
    );
  end if;

  if exists (select 1 from public.cw_study_images where id = p_id) then
    raise exception '이미 사용 중인 이미지 식별자입니다.' using errcode = 'PT409';
  end if;

  v_wait := cw_auth_private.consume('study-img:' || uid::text, 30, 60);
  if v_wait > 0 then
    raise exception '이미지 업로드 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.'
      using errcode = 'P0001', detail = 'CW_RATE_LIMIT';
  end if;

  select count(*)::integer, coalesce(sum(byte_size), 0)::bigint
  into v_count, v_total_bytes
  from public.cw_study_images
  where owner_id = uid;

  if v_count >= 200 or v_total_bytes + v_byte_size > 41943040 then
    raise exception '개인 공부방 이미지 저장 한도(200장 · 40MB)를 초과했습니다.'
      using errcode = 'P0001', detail = 'CW_IMAGE_QUOTA';
  end if;

  insert into public.cw_study_images (id, owner_id, mime_type, data_base64, byte_size, width, height)
  values (p_id, uid, p_mime_type, p_data_base64, v_byte_size, p_width, p_height)
  returning id, mime_type, byte_size, width, height, created_at
  into v_saved;

  return jsonb_build_object(
    'id', v_saved.id,
    'mime_type', v_saved.mime_type,
    'byte_size', v_saved.byte_size,
    'width', v_saved.width,
    'height', v_saved.height,
    'created_at', v_saved.created_at
  );
end;
$fn$;

create or replace function public.cw_get_study_images(
  p_token uuid,
  p_ids uuid[]
)
returns jsonb
language plpgsql
security definer set search_path = pg_catalog, public, pg_temp
as $fn$
declare
  uid uuid := public.cw_study_owner(p_token);
  v_wait integer := 0;
begin
  if p_ids is null or pg_catalog.cardinality(p_ids) = 0 then
    return '[]'::jsonb;
  end if;
  if coalesce(pg_catalog.array_ndims(p_ids), 0) > 1 or pg_catalog.cardinality(p_ids) > 20 then
    raise exception '한 번에 최대 20개의 이미지만 불러올 수 있습니다.' using errcode = '22023';
  end if;

  v_wait := cw_auth_private.consume('study-img-get:' || uid::text, 120, 60);
  if v_wait > 0 then
    raise exception '이미지 조회 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.'
      using errcode = 'P0001', detail = 'CW_RATE_LIMIT';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', i.id,
      'mime_type', i.mime_type,
      'data_base64', i.data_base64,
      'width', i.width,
      'height', i.height
    ) order by i.created_at asc, i.id asc)
    from public.cw_study_images i
    where i.owner_id = uid
      and i.id = any(p_ids)
  ), '[]'::jsonb);
end;
$fn$;

create or replace function public.cw_delete_study_image(
  p_token uuid,
  p_id uuid
)
returns boolean
language plpgsql
security definer set search_path = pg_catalog, public, pg_temp
as $fn$
declare
  uid uuid := public.cw_study_owner(p_token);
begin
  if p_id is null then
    raise exception '삭제할 이미지 식별자가 필요합니다.' using errcode = '22023';
  end if;
  delete from public.cw_study_images where id = p_id and owner_id = uid;
  return found;
end;
$fn$;

revoke all on function
  public.cw_upload_study_image(uuid, uuid, text, text, integer, integer),
  public.cw_get_study_images(uuid, uuid[]),
  public.cw_delete_study_image(uuid, uuid)
from public;

grant execute on function
  public.cw_upload_study_image(uuid, uuid, text, text, integer, integer),
  public.cw_get_study_images(uuid, uuid[]),
  public.cw_delete_study_image(uuid, uuid)
to anon, authenticated;

notify pgrst, 'reload schema';
commit;
