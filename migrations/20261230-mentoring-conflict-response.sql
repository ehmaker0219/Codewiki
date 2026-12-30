-- Same rule as 20261118-study-conflict-response.sql: PostgREST retries 40001,
-- so a stale mentoring save hangs instead of reporting the conflict.
-- Change only the exception code; stored notebooks, checks and grants stay as they are.
begin;
set local lock_timeout = '5s';
do $migration$
declare
  definition text := pg_get_functiondef('public.cw_mentoring_save(uuid,uuid,bigint,jsonb,uuid)'::regprocedure);
begin
  if position('errcode=''40001''' in definition) > 0 then
    execute replace(definition, 'errcode=''40001''', 'errcode=''PT409''');
  elsif position('errcode=''PT409''' in definition) = 0 then
    raise exception 'Unexpected conflict definition in cw_mentoring_save';
  end if;
end;
$migration$;
notify pgrst, 'reload schema';
commit;
