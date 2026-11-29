import { learningDb } from '@/lib/learning';

// Untyped client (generated Supabase types do not include the notes tables).
export const notesDb = learningDb;

export type MediaType = 'image' | 'video' | 'link';
export interface MediaItem { type: MediaType; url: string; caption?: string }

export interface NoteSection {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  sort_order: number;
  is_published: boolean;
}

export interface NoteNode {
  id: string;
  section_id: string;
  parent_id: string | null;
  title: string;
  sort_order: number;
  is_published: boolean;
  is_important: boolean;
  updated_at: string;
}

export interface NoteDetail extends NoteNode {
  content: string;
  media: MediaItem[];
}

export interface TreeNode extends NoteNode { children: TreeNode[] }

export const NODE_LIST_COLUMNS = 'id, section_id, parent_id, title, sort_order, is_published, is_important, updated_at';

export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';

/** Turn the flat list into a sorted tree. */
export function buildTree(nodes: NoteNode[]): TreeNode[] {
  const byId = new Map<string, TreeNode>();
  nodes.forEach((n) => byId.set(n.id, { ...n, children: [] }));
  const roots: TreeNode[] = [];
  byId.forEach((n) => {
    const parent = n.parent_id ? byId.get(n.parent_id) : undefined;
    (parent ? parent.children : roots).push(n);
  });
  const sort = (list: TreeNode[]) => {
    list.sort((a, b) => a.sort_order - b.sort_order || a.title.localeCompare(b.title));
    list.forEach((c) => sort(c.children));
  };
  sort(roots);
  return roots;
}

export const flatten = (tree: TreeNode[]): TreeNode[] => tree.flatMap((n) => [n, ...flatten(n.children)]);

export const descendantCount = (n: TreeNode): number => n.children.reduce((s, c) => s + 1 + descendantCount(c), 0);

/** Ancestor ids of a node, nearest last. */
export function pathTo(tree: TreeNode[], id: string): TreeNode[] {
  const walk = (list: TreeNode[], trail: TreeNode[]): TreeNode[] | null => {
    for (const n of list) {
      const next = [...trail, n];
      if (n.id === id) return next;
      const found = walk(n.children, next);
      if (found) return found;
    }
    return null;
  };
  return walk(tree, []) ?? [];
}

/** Return an embeddable URL for YouTube / Vimeo links, or null if it is a plain link. */
export function embedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (u.pathname === '/watch' && u.searchParams.get('v')) return `https://www.youtube-nocookie.com/embed/${u.searchParams.get('v')}`;
      if (u.pathname.startsWith('/embed/') || u.pathname.startsWith('/shorts/')) return `https://www.youtube-nocookie.com/embed/${u.pathname.split('/')[2]}`;
    }
    if (host === 'vimeo.com' && /^\/\d+/.test(u.pathname)) return `https://player.vimeo.com/video/${u.pathname.split('/')[1]}`;
  } catch { /* not a valid URL */ }
  return null;
}

export const isHttpUrl = (s: string) => /^https?:\/\//i.test(s.trim());

// "Mark as done" is stored per browser so students can track their own progress without an account.
const doneKey = (sectionId: string) => `notes-done-${sectionId}`;
export const loadDone = (sectionId: string): Set<string> => {
  try { return new Set(JSON.parse(localStorage.getItem(doneKey(sectionId)) ?? '[]')); } catch { return new Set(); }
};
export const saveDone = (sectionId: string, done: Set<string>) => {
  try { localStorage.setItem(doneKey(sectionId), JSON.stringify([...done])); } catch { /* ignore */ }
};

export interface OutlineItem { title: string; depth: number }

/**
 * Turn pasted text into a topic outline. Nesting comes from indentation (tabs or spaces).
 * Bullets (-, *, +, a dot, 1. or 1)) and markdown heading marks (#) are stripped.
 */
export function parseOutline(text: string): OutlineItem[] {
  const items: OutlineItem[] = [];
  const indents: number[] = []; // stack of indent widths for each open level

  for (const raw of text.replace(/\r/g, '').split('\n')) {
    if (!raw.trim()) continue;
    const leading = raw.match(/^[ \t]*/)![0].replace(/\t/g, '    ').length;
    const title = raw.trim()
      .replace(/^#+\s+/, '')
      .replace(/^([-*+\u2022\u25AA\u25CF]|\d+[.)])\s+/, '')
      .trim();
    if (!title) continue;

    while (indents.length && leading < indents[indents.length - 1]) indents.pop();
    if (!indents.length || leading > indents[indents.length - 1]) indents.push(leading);
    items.push({ title: title.slice(0, 200), depth: indents.length - 1 });
  }
  // Never let a line jump more than one level deeper than the line above it.
  for (let i = 0; i < items.length; i++) {
    const maxDepth = i === 0 ? 0 : items[i - 1].depth + 1;
    if (items[i].depth > maxDepth) items[i].depth = maxDepth;
  }
  return items;
}
