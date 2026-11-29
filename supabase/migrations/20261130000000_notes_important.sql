-- Allow each Notes Hub topic or sub-topic to be marked as important.
alter table public.notes_nodes
  add column if not exists is_important boolean not null default false;

create index if not exists notes_nodes_important_idx
  on public.notes_nodes (section_id, is_important);
