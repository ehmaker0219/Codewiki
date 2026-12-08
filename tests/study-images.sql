-- Run in isolated DB after 20261208-study-images.sql.
begin;
do $fixtures$
declare
  s1 uuid := gen_random_uuid();
  s2 uuid := gen_random_uuid();
  adm uuid := gen_random_uuid();
  pend uuid := gen_random_uuid();
begin
  insert into public.cw_users(username,password_hash,full_name,role,status,session_token,session_expires_at)
  values
    ('img-student-1-'||s1,'not-a-password-hash','Student One','student','approved',s1,now()+interval '1 hour'),
    ('img-student-2-'||s2,'not-a-password-hash','Student Two','student','approved',s2,now()+interval '1 hour'),
    ('img-admin-'||adm,'not-a-password-hash','Admin User','admin','approved',adm,now()+interval '1 hour'),
    ('img-pending-'||pend,'not-a-password-hash','Pending Student','student','pending',pend,now()+interval '1 hour');
  perform set_config('test.img_s1', s1::text, true);
  perform set_config('test.img_s2', s2::text, true);
  perform set_config('test.img_adm', adm::text, true);
  perform set_config('test.img_pend', pend::text, true);
end;
$fixtures$;

set local role anon;
do $test$
declare
  s1 uuid := current_setting('test.img_s1')::uuid;
  s2 uuid := current_setting('test.img_s2')::uuid;
  adm uuid := current_setting('test.img_adm')::uuid;
  pend uuid := current_setting('test.img_pend')::uuid;
  img_png uuid := gen_random_uuid();
  img_jpg uuid := gen_random_uuid();
  img_webp uuid := gen_random_uuid();
  -- Minimal valid headers for PNG, JPEG, WebP.
  b64_png text := encode(E'\\x89504e470d0a1a0a0000000d49484452'::bytea, 'base64');
  b64_jpg text := encode(E'\\xffd8ffe000104a464946'::bytea, 'base64');
  b64_webp text := encode(E'\\x52494646100000005745425056503820'::bytea, 'base64');
  b64_html text := encode('<svg onload=alert(1)></svg>'::bytea, 'base64');
  res jsonb;
  fetched jsonb;
  t uuid;
begin
  -- 1. Approved student uploads PNG, JPEG, WebP successfully.
  res := public.cw_upload_study_image(s1, img_png, 'image/png', b64_png, 320, 200);
  assert res->>'id' = img_png::text;
  assert res->>'mime_type' = 'image/png';
  assert (res->>'width')::int = 320;
  assert (res->>'height')::int = 200;

  -- Idempotent retry with same owner & id returns existing metadata without failing.
  res := public.cw_upload_study_image(s1, img_png, 'image/png', b64_png, 320, 200);
  assert res->>'id' = img_png::text;

  perform public.cw_upload_study_image(s1, img_jpg, 'image/jpeg', b64_jpg, 640, 480);
  perform public.cw_upload_study_image(s1, img_webp, 'image/webp', b64_webp, 800, 600);

  -- 2. Owner can fetch their images in batch; empty array returns [].
  assert jsonb_array_length(public.cw_get_study_images(s1, array[]::uuid[])) = 0;
  fetched := public.cw_get_study_images(s1, array[img_png, img_jpg, img_webp]);
  assert jsonb_array_length(fetched) = 3;
  assert exists (
    select 1 from jsonb_array_elements(fetched) el
    where el->>'id' = img_png::text and el->>'data_base64' = b64_png
  );

  -- 3. Strict cross-student isolation: s2 cannot read, overwrite, or delete s1's images.
  assert jsonb_array_length(public.cw_get_study_images(s2, array[img_png, img_jpg])) = 0;
  assert public.cw_delete_study_image(s2, img_png) = false;
  begin
    perform public.cw_upload_study_image(s2, img_png, 'image/png', b64_png, 10, 10);
    raise exception 'cross-owner id collision allowed';
  exception when sqlstate 'PT409' then null;
  end;

  -- 4. Denied roles (admin, pending student, random token, null) cannot upload/get/delete.
  foreach t in array array[adm, pend, gen_random_uuid(), null::uuid] loop
    begin perform public.cw_upload_study_image(t, gen_random_uuid(), 'image/png', b64_png, 10, 10); raise exception 'unauthorized upload'; exception when insufficient_privilege then null; end;
    begin perform public.cw_get_study_images(t, array[img_png]); raise exception 'unauthorized get'; exception when insufficient_privilege then null; end;
    begin perform public.cw_delete_study_image(t, img_png); raise exception 'unauthorized delete'; exception when insufficient_privilege then null; end;
  end loop;

  -- 5. Content validation: SVG/HTML smuggling, MIME mismatch, invalid base64, batch > 20 rejected.
  begin perform public.cw_upload_study_image(s1, gen_random_uuid(), 'image/svg+xml', b64_html, 10, 10); raise exception 'svg mime allowed'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_upload_study_image(s1, gen_random_uuid(), 'image/png', b64_html, 10, 10); raise exception 'html disguised as png allowed'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_upload_study_image(s1, gen_random_uuid(), 'image/jpeg', b64_png, 10, 10); raise exception 'png disguised as jpeg allowed'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_upload_study_image(s1, gen_random_uuid(), 'image/webp', b64_png, 10, 10); raise exception 'png disguised as webp allowed'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_upload_study_image(s1, gen_random_uuid(), 'image/png', 'not!valid!base64', 10, 10); raise exception 'bad base64 allowed'; exception when invalid_parameter_value then null; end;
  begin perform public.cw_upload_study_image(s1, gen_random_uuid(), 'image/png', b64_png, 0, 10); raise exception 'zero width allowed'; exception when invalid_parameter_value then null; end;
  begin
    perform public.cw_get_study_images(s1, (select array_agg(gen_random_uuid()) from generate_series(1, 21)));
    raise exception 'oversized batch allowed';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform public.cw_get_study_images(s1, array[array[img_png, img_jpg]]);
    raise exception '2d array batch bypass allowed';
  exception when invalid_parameter_value then null;
  end;

  -- 6. Direct table access must remain denied under anon role.
  begin perform 1 from public.cw_study_images; raise exception 'direct table access allowed'; exception when insufficient_privilege then null; end;

  -- 7. Owner delete removes only their image.
  assert public.cw_delete_study_image(s1, img_png) = true;
  assert public.cw_delete_study_image(s1, img_png) = false;
  assert jsonb_array_length(public.cw_get_study_images(s1, array[img_png, img_jpg])) = 1;
end;
$test$;
reset role;

-- 8. Verify PUBLIC execute is revoked and RLS is enabled.
do $priv$
begin
  assert (select relrowsecurity from pg_class where oid = 'public.cw_study_images'::regclass) = true;
  assert has_function_privilege('public', 'public.cw_upload_study_image(uuid,uuid,text,text,integer,integer)', 'execute') = false;
  assert has_function_privilege('public', 'public.cw_get_study_images(uuid,uuid[])', 'execute') = false;
  assert has_function_privilege('public', 'public.cw_delete_study_image(uuid,uuid)', 'execute') = false;
  assert has_function_privilege('anon', 'public.cw_upload_study_image(uuid,uuid,text,text,integer,integer)', 'execute') = true;
  assert has_function_privilege('anon', 'public.cw_get_study_images(uuid,uuid[])', 'execute') = true;
  assert has_function_privilege('anon', 'public.cw_delete_study_image(uuid,uuid)', 'execute') = true;
end;
$priv$;
rollback;
