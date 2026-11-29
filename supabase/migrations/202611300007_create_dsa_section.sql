-- Create the DSA Patterns section if it is missing.
-- Safe to run repeatedly; it does not delete any existing section or topics.

insert into public.notes_sections
  (id, slug, title, description, icon, sort_order, is_published)
values
  (
    'c13396cf-d952-441a-8dae-09298471641d',
    'dsa-patterns',
    'DSA Patterns',
    'A pattern-by-pattern map of data structures and algorithms: arrays, pointers, dynamic programming, graphs and more.',
    'brain',
    1,
    true
  )
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  description = excluded.description,
  icon = excluded.icon,
  sort_order = excluded.sort_order,
  is_published = excluded.is_published;
