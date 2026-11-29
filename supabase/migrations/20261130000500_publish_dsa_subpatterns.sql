-- Publish all DSA subtopics and pattern leaves.
-- Existing titles, IDs, content, relationships and progress remain unchanged.

update public.notes_nodes n
set is_published = true
where n.section_id = (
  select id
  from public.notes_sections
  where slug = 'dsa-patterns'
)
and n.parent_id is not null;
