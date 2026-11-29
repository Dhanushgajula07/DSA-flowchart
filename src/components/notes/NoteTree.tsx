import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, ChevronRight, Plus, Star, Trash2 } from 'lucide-react';
import { pathTo, type TreeNode } from '@/lib/notes';

interface Props {
  tree: TreeNode[];
  selectedId: string | null;
  done: Set<string>;
  query: string;
  isAdmin: boolean;
  onSelect: (id: string) => void;
  onAdd: (parent: TreeNode | null) => void;
  onMove: (node: TreeNode, dir: -1 | 1) => void;
  onDelete: (node: TreeNode) => void;
  onToggleImportant: (node: TreeNode) => void;
}

const matches = (n: TreeNode, q: string): boolean =>
  n.title.toLowerCase().includes(q) || n.children.some((c) => matches(c, q));

const NoteTree = ({ tree, selectedId, done, query, isAdmin, onSelect, onAdd, onMove, onDelete, onToggleImportant }: Props) => {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const q = query.trim().toLowerCase();

  // Keep the path to the selected note open.
  useEffect(() => {
    if (!selectedId) return;
    const ids = pathTo(tree, selectedId).map((n) => n.id);
    setOpen((prev) => new Set([...prev, ...ids]));
  }, [selectedId, tree]);

  const toggle = (id: string) => setOpen((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const visibleRoots = useMemo(() => (q ? tree.filter((n) => matches(n, q)) : tree), [tree, q]);

  const renderNode = (n: TreeNode, siblings: TreeNode[], depth: number): React.ReactNode => {
    const kids = q ? n.children.filter((c) => matches(c, q)) : n.children;
    const hasKids = kids.length > 0;
    const isOpen = q ? true : open.has(n.id);
    const idx = siblings.findIndex((s) => s.id === n.id);
    const selected = n.id === selectedId;

    return (
      <li key={n.id}>
        <div
          className={`group flex items-center gap-1 rounded-lg pr-1 ${selected ? 'bg-blue-100 dark:bg-blue-900/40' : 'hover:bg-slate-100 dark:hover:bg-gray-800'}`}
          style={{ paddingLeft: depth * 12 }}
        >
          <button
            type="button"
            onClick={() => (hasKids ? toggle(n.id) : undefined)}
            aria-label={hasKids ? (isOpen ? 'Collapse' : 'Expand') : undefined}
            className={`p-1 shrink-0 ${hasKids ? 'text-blue-600 dark:text-blue-400' : 'invisible'}`}
          >
            <ChevronRight size={14} className={`transition-transform ${isOpen ? 'rotate-90' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => { onSelect(n.id); if (hasKids && !isOpen) toggle(n.id); }}
            className={`flex-1 min-w-0 text-left py-1.5 text-sm ${selected ? 'font-semibold text-blue-700 dark:text-blue-300' : 'text-slate-700 dark:text-slate-200'} ${n.is_published ? '' : 'opacity-60 italic'}`}
          >
            <span className="flex items-center gap-1 truncate">
              {n.is_important && <Star size={12} className="shrink-0 fill-amber-400 text-amber-500" aria-label="Important" />}
              <span className="truncate">{n.title}</span>
              {!n.is_published && <span className="shrink-0">(draft)</span>}
            </span>
          </button>
          {done.has(n.id) && <Check size={14} className="shrink-0 text-emerald-600" aria-label="Done" />}
          {isAdmin && (
            <span className="hidden group-hover:flex items-center shrink-0">
              <button type="button" title={n.is_important ? 'Remove important' : 'Mark important'} onClick={() => onToggleImportant(n)} className={`p-1 ${n.is_important ? 'text-amber-500' : 'text-slate-500 hover:text-amber-500'}`}><Star size={13} className={n.is_important ? 'fill-current' : ''} /></button>
              <button type="button" title="Add child" onClick={() => onAdd(n)} className="p-1 text-slate-500 hover:text-blue-600"><Plus size={13} /></button>
              <button type="button" title="Move up" disabled={idx <= 0} onClick={() => onMove(n, -1)} className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30"><ArrowUp size={13} /></button>
              <button type="button" title="Move down" disabled={idx >= siblings.length - 1} onClick={() => onMove(n, 1)} className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-30"><ArrowDown size={13} /></button>
              <button type="button" title="Delete" onClick={() => onDelete(n)} className="p-1 text-slate-500 hover:text-red-600"><Trash2 size={13} /></button>
            </span>
          )}
        </div>
        {hasKids && isOpen && <ul>{kids.map((c) => renderNode(c, n.children, depth + 1))}</ul>}
      </li>
    );
  };

  return (
    <div>
      <ul className="space-y-0.5">{visibleRoots.map((n) => renderNode(n, tree, 0))}</ul>
      {q && visibleRoots.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400 p-2">No topics match "{query}".</p>}
      {isAdmin && (
        <button type="button" onClick={() => onAdd(null)} className="mt-3 inline-flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400 hover:underline">
          <Plus size={14} /> Add top-level topic
        </button>
      )}
    </div>
  );
};

export default NoteTree;
