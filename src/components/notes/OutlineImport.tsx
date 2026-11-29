import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { notesDb, parseOutline, type NoteNode, type TreeNode } from '@/lib/notes';

interface Props {
  sectionId: string;
  flat: TreeNode[];
  tree: TreeNode[];
  initialParentId?: string | null;
  onClose: () => void;
  onDone: () => void;
}

const field = 'w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 dark:text-white text-sm';
const MAX_ITEMS = 500;

const OutlineImport = ({ sectionId, flat, tree, initialParentId = null, onClose, onDone }: Props) => {
  const [text, setText] = useState('');
  const [parentId, setParentId] = useState<string>(initialParentId ?? '');
  const [busy, setBusy] = useState(false);

  const items = useMemo(() => parseOutline(text), [text]);
  const tooMany = items.length > MAX_ITEMS;

  const parent = flat.find((n) => n.id === parentId) ?? null;
  const siblings: NoteNode[] = parent ? parent.children : tree;
  const startOrder = (siblings.at(-1)?.sort_order ?? 0) + 1;

  const run = async () => {
    if (!items.length || tooMany) return;
    setBusy(true);
    try {
      // Insert one depth level at a time so every child knows its parent's new id.
      const idsByIndex: (string | undefined)[] = new Array(items.length);
      const maxDepth = Math.max(...items.map((i) => i.depth));
      const lastParentAtDepth: (number | undefined)[] = [];
      const parentIndex: (number | null)[] = items.map((it, idx) => {
        lastParentAtDepth[it.depth] = idx;
        return it.depth === 0 ? null : lastParentAtDepth[it.depth - 1] ?? null;
      });
      const orderWithinParent = new Map<string, number>();

      for (let d = 0; d <= maxDepth; d++) {
        const level = items.map((it, idx) => ({ it, idx })).filter((x) => x.it.depth === d);
        if (!level.length) continue;
        const rows = level.map(({ idx }) => {
          const pIdx = parentIndex[idx];
          const pid = pIdx === null ? (parentId || null) : idsByIndex[pIdx] ?? null;
          const key = pid ?? 'root';
          const base = pIdx === null ? startOrder : 1;
          const n = (orderWithinParent.get(key) ?? 0);
          orderWithinParent.set(key, n + 1);
          return { section_id: sectionId, parent_id: pid, title: items[idx].title, sort_order: base + n };
        });
        const { data, error } = await notesDb.from('notes_nodes').insert(rows).select('id');
        if (error) throw error;
        (data as { id: string }[]).forEach((row, i) => { idsByIndex[level[i].idx] = row.id; });
      }
      toast.success(`Imported ${items.length} topic${items.length > 1 ? 's' : ''}`);
      onDone();
    } catch (e) {
      toast.error(`Import stopped: ${(e as { message?: string }).message ?? 'unknown error'}. Some topics may already have been added.`);
      onDone();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4" role="dialog" aria-label="Import outline">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-gray-900 p-6 shadow-2xl">
        <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 text-slate-500 hover:text-slate-800 dark:hover:text-white"><X size={18} /></button>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Import a topic list</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          Paste an outline. Use indentation (Tab or spaces) for sub-topics. Bullets and numbers are removed automatically. ChatGPT can draft one for you: ask for "an indented topic outline for Spring Boot".
        </p>

        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Add under</label>
        <select className={`${field} mb-4`} value={parentId} onChange={(e) => setParentId(e.target.value)}>
          <option value="">Top level of this section</option>
          {flat.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
        </select>

        <textarea
          className={`${field} font-mono min-h-[220px]`}
          placeholder={'Core Concepts\n  Dependency Injection\n  Beans and Scopes\nREST APIs\n  Controllers\n  Exception Handling\n  Validation'}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Outline text"
        />

        {items.length > 0 && (
          <div className="mt-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-slate-800 dark:text-white">Preview: {items.length} topics</span>
              {tooMany && <span className="text-red-600">Max {MAX_ITEMS} at a time</span>}
            </div>
            <ul className="max-h-48 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700 p-3 text-sm space-y-0.5">
              {items.slice(0, 200).map((it, i) => (
                <li key={i} style={{ paddingLeft: it.depth * 16 }} className="text-slate-700 dark:text-slate-200">
                  {it.depth > 0 ? '↳ ' : ''}{it.title}
                </li>
              ))}
              {items.length > 200 && <li className="text-slate-500">...and {items.length - 200} more</li>}
            </ul>
          </div>
        )}

        <div className="flex gap-3 mt-5">
          <button onClick={run} disabled={busy || !items.length || tooMany} className="px-5 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50">
            {busy ? 'Importing...' : `Import ${items.length || ''} topics`}
          </button>
          <button onClick={onClose} className="px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-slate-700 dark:text-slate-200">Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default OutlineImport;
