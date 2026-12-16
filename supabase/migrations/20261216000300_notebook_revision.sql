create or replace view public.notebook_summary with (security_invoker=true) as
 select s.owner,s.course,
 (select jsonb_object_agg(n,body) from notes where owner=s.owner and course=s.course) as notes,
 (select jsonb_object_agg(n,strokes) from highlights where owner=s.owner and course=s.course) as highlights,
 (select jsonb_agg(n) from bookmarks where owner=s.owner and course=s.course) as bookmarks,s.revision
 from study_revisions s;

