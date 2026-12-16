begin;
insert into storage.buckets(id,name,public) values ('certificates','certificates',false)
on conflict(id) do update set public=false;
alter table public.quiz_members rename to memberships;
create table public.profiles(id uuid primary key references auth.users on delete cascade, name text);
insert into public.profiles select id,split_part(email,'@',1) from auth.users;
create function public.quiz_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles values(new.id, split_part(new.email,'@',1)); return new; end $$;
create trigger quiz_new_user after insert on auth.users for each row execute function public.quiz_profile();

create table public.certificates(
 id text primary key, version integer not null, metadata jsonb not null,
 registry jsonb not null, ids jsonb not null, numbers jsonb not null, digest text not null);
create table public.certificate_versions(
 id text references public.certificates,version integer,path text unique not null,digest text not null,
 created_at timestamptz default now(),primary key(id,version));
create table public.audit_logs(id bigint generated always as identity primary key,
 actor text, action text, target text,created_at timestamptz default now());
create function public.quiz_publish(doc jsonb,expected int,author text) returns void
 language plpgsql set search_path=public as $$
declare k text:=doc->>'id'; v int:=expected+1;
begin
 insert into certificates values (k,v,doc->'metadata',doc->'registry',doc->'ids',doc->'numbers',doc->>'digest')
 on conflict(id) do update set version=v,metadata=excluded.metadata,registry=excluded.registry,
 ids=excluded.ids,numbers=excluded.numbers,digest=excluded.digest where certificates.version=expected;
 if not found then raise exception 'stale' using errcode='40001'; end if;
 insert into certificate_versions(id,version,path,digest) values(k,v,doc->>'path',doc->>'digest');
 insert into audit_logs(actor,action,target) values(author,'publish',k||'/'||v);
end $$;

create table public.study_revisions(owner uuid references auth.users on delete cascade,course text,revision int,primary key(owner,course));
create table public.practice_sessions(
 id uuid primary key,owner uuid references auth.users on delete cascade,course text,version int,
 mode text,position int,started text,ended text);
create index practice_by_user on public.practice_sessions(owner,course,started desc);
create table public.practice_session_questions(session_id uuid references public.practice_sessions on delete cascade,n bigint,position int,primary key(session_id,n));
create table public.attempts(session_id uuid,n bigint,sel jsonb,ok boolean,primary key(session_id,n),
 foreign key(session_id,n) references public.practice_session_questions on delete cascade);
create table public.question_progress(owner uuid references auth.users on delete cascade,course text,n bigint,ok boolean,primary key(owner,course,n));
create table public.notes(owner uuid references auth.users on delete cascade,course text,n bigint,body text,primary key(owner,course,n));
create table public.bookmarks(owner uuid references auth.users on delete cascade,course text,n bigint,primary key(owner,course,n));
create table public.highlights(owner uuid references auth.users on delete cascade,course text,n bigint,strokes jsonb,primary key(owner,course,n));

-- Optimistic lock and one transaction for the session, answer and progress.
create function public.quiz_commit(uid uuid,cid text,payload jsonb,entry_id bigint default null,bootstrap boolean default false)
returns void language plpgsql set search_path=public as $$
declare rev int:=(payload->>'revision')::int; r jsonb; sid uuid; item record;
begin
 insert into study_revisions values(uid,cid,rev)
 on conflict(owner,course) do update set revision=rev where study_revisions.revision=rev-1;
 if not found then raise exception 'stale' using errcode='40001';end if;
 if entry_id is null then
 for r in select value from jsonb_array_elements(payload->'runs') loop
 sid:=(r->>'id')::uuid;
 insert into practice_sessions values(sid,uid,cid,(r->>'version')::int,r->>'mode',(r->>'index')::int,r->>'started',r->>'ended')
 on conflict(id) do update set position=excluded.position,ended=excluded.ended
 where practice_sessions.owner=uid and practice_sessions.course=cid;
 if not found then raise exception 'invalid owner';end if;
 if not exists(select 1 from practice_session_questions where session_id=sid) then
 insert into practice_session_questions select sid,value::bigint,ordinality from jsonb_array_elements_text(r->'order') with ordinality;
 end if;
 insert into attempts select sid,key::bigint,value->'sel',(value->>'ok')::boolean from jsonb_each(r->'answers')
 on conflict do nothing;
 end loop;
 insert into question_progress select uid,cid,key::bigint,value::boolean from jsonb_each(payload->'last')
 on conflict(owner,course,n) do update set ok=excluded.ok where question_progress.ok is distinct from excluded.ok;
 end if;
 for item in select key::bigint n,value as entry from jsonb_each(payload->'entries') where bootstrap or key::bigint=entry_id loop
 delete from notes t where t.owner=uid and t.course=cid and t.n=item.n;
 delete from highlights t where t.owner=uid and t.course=cid and t.n=item.n;
 delete from bookmarks t where t.owner=uid and t.course=cid and t.n=item.n;
 if item.entry->>'note'<>'' then insert into notes values(uid,cid,item.n,item.entry->>'note');end if;
 if jsonb_array_length(item.entry->'strokes')>0 then insert into highlights values(uid,cid,item.n,item.entry->'strokes'); end if;
 if (item.entry->>'marked')::boolean then insert into bookmarks values(uid,cid,item.n); end if;
 end loop;
end $$;
select public.quiz_commit(owner,course,content,null,true) from public.quiz_studies;

create view public.study_summary with (security_invoker=true) as
 select s.*,
 (select jsonb_object_agg(n,ok) from question_progress where owner=s.owner and course=s.course) as last,
 (select jsonb_agg(jsonb_build_object('id',r.id,'version',version,'mode',mode,'index',position,'started',started,'ended',ended,
 'order',(select jsonb_agg(n order by position) from practice_session_questions where session_id=r.id),
 'answers',coalesce((select jsonb_object_agg(n,jsonb_build_object('sel',sel,'ok',ok)) from attempts where session_id=r.id),'{}'))
 order by started desc) from practice_sessions r where owner=s.owner and course=s.course) as runs
 from study_revisions s;
create view public.notebook_summary with (security_invoker=true) as
 select s.owner,s.course,
 (select jsonb_object_agg(n,body) from notes where owner=s.owner and course=s.course) as notes,
 (select jsonb_object_agg(n,strokes) from highlights where owner=s.owner and course=s.course) as highlights,
 (select jsonb_agg(n) from bookmarks where owner=s.owner and course=s.course) as bookmarks
 from study_revisions s;
do $$
declare t text;
begin
 foreach t in array array['profiles','certificates','certificate_versions','audit_logs','study_revisions','practice_sessions','practice_session_questions','attempts','question_progress','notes','bookmarks','highlights','memberships'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
revoke all on public.study_summary,public.notebook_summary from public,anon,authenticated;
grant select on public.study_summary,public.notebook_summary to service_role;
revoke execute on function public.quiz_commit,public.quiz_publish,public.quiz_profile from public,authenticated,anon;
grant execute on function public.quiz_commit,public.quiz_publish to service_role;
commit;
