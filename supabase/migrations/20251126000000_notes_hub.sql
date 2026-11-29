-- Notes Hub: sections (DSA Patterns, Computer Networks, ...) containing a tree of notes.
-- Anyone can read published content. Only admins can create, edit, reorder or delete.

create table if not exists public.notes_sections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  icon text not null default 'book',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notes_nodes (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.notes_sections(id) on delete cascade,
  parent_id uuid references public.notes_nodes(id) on delete cascade,
  title text not null,
  content text not null default '',
  -- [{ "type": "image" | "video" | "link", "url": "...", "caption": "..." }]
  media jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notes_nodes_section_idx on public.notes_nodes (section_id);
create index if not exists notes_nodes_parent_idx on public.notes_nodes (parent_id);

alter table public.notes_sections enable row level security;
alter table public.notes_nodes enable row level security;

-- Reusable check: is the current user an admin?
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

drop policy if exists "Read published sections" on public.notes_sections;
create policy "Read published sections" on public.notes_sections
  for select using (is_published or public.is_admin());

drop policy if exists "Admins manage sections" on public.notes_sections;
create policy "Admins manage sections" on public.notes_sections
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Read published nodes" on public.notes_nodes;
create policy "Read published nodes" on public.notes_nodes
  for select using (is_published or public.is_admin());

drop policy if exists "Admins manage nodes" on public.notes_nodes;
create policy "Admins manage nodes" on public.notes_nodes
  for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.touch_notes_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists notes_sections_touch on public.notes_sections;
create trigger notes_sections_touch before update on public.notes_sections
  for each row execute function public.touch_notes_updated_at();

drop trigger if exists notes_nodes_touch on public.notes_nodes;
create trigger notes_nodes_touch before update on public.notes_nodes
  for each row execute function public.touch_notes_updated_at();

-- Image uploads for notes (public to read, admin-only to write).
insert into storage.buckets (id, name, public)
values ('notes-media', 'notes-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read notes media" on storage.objects;
create policy "Public read notes media" on storage.objects
  for select using (bucket_id = 'notes-media');

drop policy if exists "Admins upload notes media" on storage.objects;
create policy "Admins upload notes media" on storage.objects
  for insert with check (bucket_id = 'notes-media' and public.is_admin());

drop policy if exists "Admins update notes media" on storage.objects;
create policy "Admins update notes media" on storage.objects
  for update using (bucket_id = 'notes-media' and public.is_admin());

drop policy if exists "Admins delete notes media" on storage.objects;
create policy "Admins delete notes media" on storage.objects
  for delete using (bucket_id = 'notes-media' and public.is_admin());
