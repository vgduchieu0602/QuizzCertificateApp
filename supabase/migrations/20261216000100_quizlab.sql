-- Run once in a dedicated Supabase project. Only the trusted Next.js API accesses these tables.
begin;
create table public.quiz_members(
  email text primary key check (email = lower(trim(email)) and length(email)>0),
  admin boolean not null default false,
  active boolean not null default true
);
create table public.quiz_editions(
  id text not null,
  version integer not null check(version>0),
  title text not null,
  provider text,
  code text,
  ids jsonb not null,
  questions jsonb not null,
  created_at timestamptz not null default now(),
  primary key(id,version)
);
create view public.quiz_catalog with (security_invoker = true) as
  select distinct on (id) id,version,title,provider,code,ids
  from public.quiz_editions order by id,version desc;
create table public.quiz_studies(
  owner uuid not null references auth.users(id) on delete cascade,
  course text not null,
  revision integer not null check(revision>0),
  content jsonb not null,
  primary key(owner,course)
);
alter table public.quiz_members enable row level security;
alter table public.quiz_editions enable row level security;
alter table public.quiz_studies enable row level security;

-- Deny direct Data API access, including signed-in browser clients.
revoke all on public.quiz_catalog,public.quiz_members,public.quiz_editions,public.quiz_studies from public,anon,authenticated;
grant select on public.quiz_catalog,public.quiz_members to service_role;
grant select,insert on public.quiz_editions to service_role;
grant select,insert,update on public.quiz_studies to service_role;
create policy own_study on public.quiz_studies for select to authenticated using (owner = (select auth.uid()));
commit;
