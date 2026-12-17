begin;

create table public.quiz_settings (
  singleton boolean primary key default true check (singleton),
  page_size integer not null default 20 check (page_size between 1 and 100)
);
insert into public.quiz_settings default values;
alter table public.quiz_settings enable row level security;
revoke all on public.quiz_settings from public, anon, authenticated;
grant select, update on public.quiz_settings to service_role;

alter table public.practice_sessions
  add column pending jsonb not null default '{}',
  add column flags jsonb not null default '[]';

-- Keep the revision lock, progress and newly confirmed choices in one transaction.
create function public.quiz_save_runs(uid uuid, cid text, payload jsonb)
returns void language plpgsql set search_path = public as $$
begin
  perform public.quiz_commit(uid, cid, payload);
  update public.practice_sessions s
    set pending = coalesce(r->'pending', '{}'), flags = coalesce(r->'flags', '[]')
    from jsonb_array_elements(payload->'runs') r
    where s.id = (r->>'id')::uuid and s.owner = uid and s.course = cid;
end $$;

create or replace view public.study_summary with (security_invoker=true) as
select s.*,
  (select jsonb_object_agg(n,ok) from question_progress where owner=s.owner and course=s.course) as last,
  (select jsonb_agg(jsonb_build_object(
    'id',r.id,'version',version,'mode',mode,'index',position,'started',started,'ended',ended,
    'pending',pending,'flags',flags,
    'order',(select jsonb_agg(n order by position) from practice_session_questions where session_id=r.id),
    'answers',coalesce((select jsonb_object_agg(n,jsonb_build_object('sel',sel,'ok',ok)) from attempts where session_id=r.id),'{}'))
    order by started desc, r.id desc)
    from practice_sessions r where owner=s.owner and course=s.course) as runs
from study_revisions s;

-- Cascade to choices, then restore the latest remaining grade for each question.
-- Keep the revision row and notebook even if all sessions are deleted.
create function public.quiz_delete_history(uid uuid, cid text, expected integer, sid uuid)
returns void language plpgsql set search_path = public as $$
begin
  update study_revisions set revision = revision + 1
    where owner = uid and course = cid and revision = expected;
  if not found then raise exception 'stale' using errcode='40001'; end if;

  delete from practice_sessions
    where owner = uid and course = cid and (sid is null or id = sid);
  if not found then raise exception 'stale' using errcode='40001'; end if;

  delete from question_progress where owner = uid and course = cid;
  insert into question_progress(owner,course,n,ok)
    select distinct on (a.n) uid,cid,a.n,a.ok
    from practice_sessions s join attempts a on s.id = a.session_id
    where s.owner = uid and s.course = cid
    order by a.n, s.started desc, s.id desc;
end $$;
revoke execute on function public.quiz_save_runs, public.quiz_delete_history from public, anon, authenticated;
grant execute on function public.quiz_save_runs, public.quiz_delete_history to service_role;
commit;
