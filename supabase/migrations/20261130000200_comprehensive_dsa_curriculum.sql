-- Comprehensive interview-oriented DSA curriculum expansion.
-- Safe and idempotent: existing IDs, notes, problem mappings, relationships and progress are preserved.
-- Only missing topics/subtopics are inserted. Existing non-empty content is never overwritten.

alter table public.notes_nodes
  add column if not exists is_important boolean not null default false;

create temporary table dsa_desired (
  parent_title text,
  title text,
  sort_order integer,
  phase integer
) on commit drop;

insert into dsa_desired (parent_title, title, sort_order, phase) values
  (null, 'Arrays and Strings', 25, 1),
  (null, 'Sorting Algorithms', 26, 1),
  (null, 'Disjoint Set Union', 27, 1),
  (null, 'Segment Trees', 28, 1),
  (null, 'Fenwick Trees', 29, 1),
  (null, 'Number Theory and Mathematics', 30, 1),
  ('Linked List', 'Introduction to Linked Lists', 1, 2),
  ('Linked List', 'Singly Linked List', 2, 2),
  ('Linked List', 'Doubly Linked List', 3, 2),
  ('Linked List', 'Circular Linked List', 4, 2),
  ('Linked List', 'Insertion and Deletion Operations', 5, 2),
  ('Linked List', 'Reversal', 6, 2),
  ('Linked List', 'Fast and Slow Pointer', 7, 2),
  ('Linked List', 'Middle of Linked List', 8, 2),
  ('Linked List', 'Cycle Detection', 9, 2),
  ('Linked List', 'Cycle Entry Point', 10, 2),
  ('Linked List', 'Merge Sorted Linked Lists', 11, 2),
  ('Linked List', 'Intersection', 12, 2),
  ('Linked List', 'Remove Nth Node from End', 13, 2),
  ('Linked List', 'Palindrome Linked List', 14, 2),
  ('Linked List', 'Reorder and Rotate', 15, 2),
  ('Linked List', 'Sorting Linked Lists', 16, 2),
  ('Linked List', 'Flattening Linked Lists', 17, 2),
  ('Linked List', 'Advanced Linked List Problems', 18, 2),
  ('Stack', 'Monotonic Stack Variations', 8, 2),
  ('Queue', 'Monotonic Queue', 7, 2),
  ('Binary Tree', 'Morris Traversal', 8, 2),
  ('Binary Tree', 'Lowest Common Ancestor', 9, 2),
  ('Binary Tree', 'Tree Views', 10, 2),
  ('Binary Tree', 'Tree DP', 11, 2),
  ('Graphs', 'Disjoint Set Union', 12, 2),
  ('Graphs', 'Minimum Spanning Tree', 13, 2),
  ('Graphs', 'Bridges and Articulation Points', 14, 2),
  ('Graphs', 'Strongly Connected Components', 15, 2),
  ('Binary Search', 'Binary Search on Answer', 8, 2),
  ('Dynamic Programming (Level 1)', 'Bitmask DP', 10, 2),
  ('Dynamic Programming (Level 2)', 'Digit DP', 6, 2),
  ('Dynamic Programming (Level 2)', 'Tree DP', 7, 2),
  ('Dynamic Programming (Level 1)', 'DP on Strings', 11, 2),
  ('String Matching Algorithms', 'KMP', 1, 2),
  ('String Matching Algorithms', 'Z Algorithm', 2, 2),
  ('String Matching Algorithms', 'Rabin-Karp', 3, 2),
  ('String Matching Algorithms', 'Rolling Hash', 4, 2),
  ('Greedy', 'Interval Scheduling', 6, 2),
  ('Greedy', 'Exchange Arguments', 7, 2),
  ('Heap (Priority Queue)', 'K-way Merge', 6, 2),
  ('Heap (Priority Queue)', 'Two Heaps', 7, 2),
  ('Doubly Linked List', 'Node structure and implementation', 1, 3),
  ('Doubly Linked List', 'Forward and backward traversal', 2, 3),
  ('Doubly Linked List', 'Insertion at head and tail', 3, 3),
  ('Doubly Linked List', 'Insertion before and after a node', 4, 3),
  ('Doubly Linked List', 'Deletion from head and tail', 5, 3),
  ('Doubly Linked List', 'Deletion of a given node', 6, 3),
  ('Doubly Linked List', 'Reversal', 7, 3),
  ('Doubly Linked List', 'Circular Doubly Linked List', 8, 3),
  ('Doubly Linked List', 'Java implementation', 9, 3),
  ('Doubly Linked List', 'Complexity analysis', 10, 3),
  ('Doubly Linked List', 'LRU Cache applications', 11, 3),
  ('Doubly Linked List', 'LFU Cache applications', 12, 3),
  ('Doubly Linked List', 'Browser history and Undo/Redo applications', 13, 3);

do $$
declare
  v_section_id uuid;
  desired record;
  v_parent_id uuid;
  v_existing_id uuid;
  placeholder text;
begin
  select id into v_section_id
  from public.notes_sections
  where slug = 'dsa-patterns';

  if v_section_id is null then
    raise exception 'DSA Patterns section not found';
  end if;

  for desired in select * from dsa_desired order by phase, sort_order, title loop
    v_parent_id := null;

    if desired.parent_title is not null then
      select n.id into v_parent_id
      from public.notes_nodes n
      where n.section_id = v_section_id
        and n.parent_id is null
        and lower(btrim(n.title)) = lower(btrim(desired.parent_title))
      limit 1;

      if v_parent_id is null then
        select n.id into v_parent_id
        from public.notes_nodes n
        where n.section_id = v_section_id
          and n.parent_id is not null
          and lower(btrim(n.title)) = lower(btrim(desired.parent_title))
        limit 1;
      end if;

      if v_parent_id is null then
        raise exception 'DSA curriculum parent not found: %', desired.parent_title;
      end if;
    end if;

    select n.id into v_existing_id
    from public.notes_nodes n
    where n.section_id = v_section_id
      and (n.parent_id = v_parent_id or (n.parent_id is null and v_parent_id is null))
      and lower(btrim(n.title)) = lower(btrim(desired.title))
    limit 1;

    if v_existing_id is null then
      placeholder :=
        '# ' || desired.title || E'\n\n'
        || '## Definition' || E'\n\n[Admin input required: add the formal definition.]' || E'\n\n'
        || '## Intuition' || E'\n\n[Admin input required: explain the core intuition.]' || E'\n\n'
        || '## Recognition Clues' || E'\n\n[Admin input required: list when this pattern should be recognized.]' || E'\n\n'
        || '## Algorithm' || E'\n\n[Admin input required: provide step-by-step algorithm.]' || E'\n\n'
        || '## Java Code' || E'\n\n```java\n// Admin input required: add a reviewed Java implementation.\n```' || E'\n\n'
        || '## Dry Run' || E'\n\n[Admin input required: add a small worked dry run.]' || E'\n\n'
        || '## Complexity' || E'\n\n[Admin input required: add time and space complexity.]' || E'\n\n'
        || '## Edge Cases' || E'\n\n[Admin input required: list important edge cases.]' || E'\n\n'
        || '## Common Mistakes' || E'\n\n[Admin input required: list common mistakes and pitfalls.]' || E'\n\n'
        || '## Practice Problems' || E'\n\n[Admin input required: add approved interview problems and links.]';

      insert into public.notes_nodes (
        section_id, parent_id, title, content, media, sort_order, is_published, is_important
      ) values (
        v_section_id, v_parent_id, desired.title, placeholder, '[]'::jsonb,
        desired.sort_order, true, false
      );
    end if;
  end loop;
end;
$$;

-- Add the standard interview-learning placeholder only to notes that are currently blank.
-- Existing learning content and media are never changed.
update public.notes_nodes n
set content =
  '# ' || n.title || E'\n\n'
  || '## Definition' || E'\n\n[Admin input required: add the formal definition.]' || E'\n\n'
  || '## Intuition' || E'\n\n[Admin input required: explain the core intuition.]' || E'\n\n'
  || '## Recognition Clues' || E'\n\n[Admin input required: list when this pattern should be recognized.]' || E'\n\n'
  || '## Algorithm' || E'\n\n[Admin input required: provide step-by-step algorithm.]' || E'\n\n'
  || '## Java Code' || E'\n\n```java\n// Admin input required: add a reviewed Java implementation.\n```' || E'\n\n'
  || '## Dry Run' || E'\n\n[Admin input required: add a small worked dry run.]' || E'\n\n'
  || '## Complexity' || E'\n\n[Admin input required: add time and space complexity.]' || E'\n\n'
  || '## Edge Cases' || E'\n\n[Admin input required: list important edge cases.]' || E'\n\n'
  || '## Common Mistakes' || E'\n\n[Admin input required: list common mistakes and pitfalls.]' || E'\n\n'
  || '## Practice Problems' || E'\n\n[Admin input required: add approved interview problems and links.]'
where n.section_id = (
  select id from public.notes_sections where slug = 'dsa-patterns'
) and btrim(coalesce(n.content, '')) = '';
