import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft, ArrowRight, ArrowDown, ArrowUp, BookOpen, Boxes, Brain, CheckCircle2, Circle, Code2, Coffee, Database, Edit3,
  Layers, Leaf, ListTree, Network, Plus, Search, Server, Star, Trash2, X, ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  NODE_LIST_COLUMNS, buildTree, descendantCount, flatten, loadDone, notesDb, pathTo, saveDone, slugify,
  type NoteDetail, type NoteNode, type NoteSection, type TreeNode,
} from '@/lib/notes';
import NoteTree from '@/components/notes/NoteTree';
import NoteEditor from '@/components/notes/NoteEditor';
import OutlineImport from '@/components/notes/OutlineImport';
import Markdown from '@/components/notes/Markdown';
import MediaView from '@/components/notes/MediaView';

const ICONS: Record<string, React.ElementType> = {
  book: BookOpen, brain: Brain, network: Network, coffee: Coffee, leaf: Leaf, database: Database,
  layers: Layers, boxes: Boxes, server: Server, code: Code2,
};
const SectionIcon = ({ name, size = 22 }: { name: string; size?: number }) => {
  const Icon = ICONS[name] ?? BookOpen;
  return <Icon size={size} />;
};

const field = 'w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 dark:text-white text-sm';

const SetupNotice = ({ onRetry }: { onRetry: () => void }) => (
  <div className="max-w-2xl mx-auto rounded-2xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-gray-800 p-6">
    <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Notes Hub is not set up yet</h2>
    <p className="text-slate-600 dark:text-slate-300 mb-3">
      In the Supabase dashboard, open SQL Editor and run <code>supabase/migrations/20251126000000_notes_hub.sql</code>, then{' '}
      <code>20251126000100_seed_notes_hub.sql</code>. Reload this page afterwards.
    </p>
    <button onClick={onRetry} className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700">Check again</button>
  </div>
);

/* ---------------------------------------------------------------- Hub (all sections) */

const HubIndex = ({ isAdmin }: { isAdmin: boolean }) => {
  const [sections, setSections] = useState<NoteSection[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await notesDb.from('notes_sections').select('*').order('sort_order').order('title');
    if (error) {
      if (error.code === '42P01' || /notes_sections/.test(error.message)) setMissing(true);
      else toast.error('Could not load sections');
      setLoading(false);
      return;
    }
    setMissing(false);
    setSections((data ?? []) as NoteSection[]);
    const { data: nodes } = await notesDb.from('notes_nodes').select('section_id');
    const c: Record<string, number> = {};
    ((nodes ?? []) as { section_id: string }[]).forEach((n) => { c[n.section_id] = (c[n.section_id] ?? 0) + 1; });
    setCounts(c);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const addSection = async () => {
    const title = window.prompt('Name of the new section (e.g. Operating Systems)');
    if (!title?.trim()) return;
    const base = slugify(title);
    let slug = base;
    for (let i = 2; sections.some((s) => s.slug === slug); i++) slug = `${base}-${i}`;
    const { error } = await notesDb.from('notes_sections').insert({
      title: title.trim(), slug, sort_order: (sections.at(-1)?.sort_order ?? 0) + 1,
    });
    if (error) toast.error(`Could not create: ${error.message}`);
    else { toast.success('Section created'); navigate(`/notes/${slug}`); }
  };

  const moveSection = async (section: NoteSection, dir: -1 | 1) => {
    const i = sections.findIndex((s) => s.id === section.id);
    const other = sections[i + dir];
    if (!other) return;

    const reordered = [...sections];
    [reordered[i], reordered[i + dir]] = [reordered[i + dir], reordered[i]];
    const results = await Promise.all(reordered.map((s, idx) =>
      notesDb.from('notes_sections').update({ sort_order: idx + 1 }).eq('id', s.id)
    ));
    if (results.some((r) => r.error)) { toast.error('Could not reorder sections'); return; }
    toast.success('Section moved');
    load();
  };

  const [draggedSectionId, setDraggedSectionId] = useState<string | null>(null);

  const dropSection = async (targetId: string) => {
    if (!draggedSectionId || draggedSectionId === targetId) return;
    const from = sections.findIndex((s) => s.id === draggedSectionId);
    const to = sections.findIndex((s) => s.id === targetId);
    if (from < 0 || to < 0) return;

    const reordered = [...sections];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    const results = await Promise.all(reordered.map((s, idx) =>
      notesDb.from('notes_sections').update({ sort_order: idx + 1 }).eq('id', s.id)
    ));
    setDraggedSectionId(null);
    if (results.some((r) => r.error)) { toast.error('Could not reorder sections'); return; }
    toast.success('Section moved');
    load();
  };

  if (missing) return <SetupNotice onRetry={load} />;

  return (
    <div>
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-3">Notes Hub</h1>
        <p className="text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
          My learning notes and guides, organised by topic. Pick a section, follow the topics in order, and tick them off as you go.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => <div key={i} className="h-40 rounded-2xl bg-slate-200 dark:bg-gray-800 animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {sections.map((s, index) => (
            <div
              key={s.id}
              draggable={isAdmin}
              onDragStart={() => isAdmin && setDraggedSectionId(s.id)}
              onDragOver={(e) => { if (isAdmin) e.preventDefault(); }}
              onDrop={() => isAdmin && dropSection(s.id)}
              onDragEnd={() => setDraggedSectionId(null)}
              className={`relative group rounded-2xl border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:shadow-xl hover:-translate-y-1 transition-all ${isAdmin ? 'cursor-grab active:cursor-grabbing' : ''}`}
            >
              {isAdmin && (
                <div className="absolute right-3 top-3 z-10 hidden group-hover:flex items-center rounded-lg border border-slate-200 dark:border-gray-600 bg-white dark:bg-gray-800 shadow-sm">
                  <button type="button" title="Move up" disabled={index === 0} onClick={(e) => { e.preventDefault(); moveSection(s, -1); }} className="p-1.5 text-slate-500 hover:text-blue-600 disabled:opacity-30"><ArrowUp size={14} /></button>
                  <button type="button" title="Move down" disabled={index === sections.length - 1} onClick={(e) => { e.preventDefault(); moveSection(s, 1); }} className="p-1.5 text-slate-500 hover:text-blue-600 disabled:opacity-30"><ArrowDown size={14} /></button>
                </div>
              )}
              <Link to={`/notes/${s.slug}`} className="block p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="p-3 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"><SectionIcon name={s.icon} /></span>
                  {!s.is_published && <span className="text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-800">Draft</span>}
                </div>
                <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-1">{s.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 line-clamp-2">{s.description || 'Notes coming soon.'}</p>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">{counts[s.id] ?? 0} topics</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 group-hover:gap-2 transition-all">Open <ArrowRight size={14} /></span>
                </div>
              </Link>
            </div>
          ))}
          {isAdmin && (
            <button onClick={addSection} className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-gray-600 p-6 text-slate-500 dark:text-slate-400 hover:border-blue-500 hover:text-blue-600 flex flex-col items-center justify-center gap-2 min-h-[10rem]">
              <Plus /> New section
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------------------------------------------------------- One section */

const SectionView = ({ slug, isAdmin }: { slug: string; isAdmin: boolean }) => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('n');

  const [section, setSection] = useState<NoteSection | null>(null);
  const [nodes, setNodes] = useState<NoteNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [detail, setDetail] = useState<NoteDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editingSection, setEditingSection] = useState(false);
  const [importing, setImporting] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [query, setQuery] = useState('');
  const [done, setDone] = useState<Set<string>>(new Set());

  const tree = useMemo(() => buildTree(nodes), [nodes]);
  const flat = useMemo(() => flatten(tree), [tree]);

  const loadSection = useCallback(async () => {
    setLoading(true);
    const { data: sec, error } = await notesDb.from('notes_sections').select('*').eq('slug', slug).maybeSingle();
    if (error || !sec) { setNotFound(true); setLoading(false); return; }
    setNotFound(false);
    setSection(sec as NoteSection);
    setDone(loadDone(sec.id));
    const { data: list } = await notesDb.from('notes_nodes').select(NODE_LIST_COLUMNS).eq('section_id', sec.id);
    setNodes((list ?? []) as NoteNode[]);
    setLoading(false);
  }, [slug]);
  useEffect(() => { loadSection(); }, [loadSection]);

  const reloadNodes = useCallback(async () => {
    if (!section) return;
    const { data } = await notesDb.from('notes_nodes').select(NODE_LIST_COLUMNS).eq('section_id', section.id);
    setNodes((data ?? []) as NoteNode[]);
  }, [section]);

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    const { data, error } = await notesDb.from('notes_nodes').select('*').eq('id', id).maybeSingle();
    setDetailLoading(false);
    if (error || !data) { setDetail(null); return; }
    setDetail({ ...(data as NoteDetail), media: Array.isArray(data.media) ? data.media : [] });
  }, []);

  // When a topic was just created, open its editor right away instead of resetting to read mode.
  const openEditorFor = useRef<string | null>(null);

  useEffect(() => {
    setEditing(openEditorFor.current !== null && openEditorFor.current === selectedId);
    openEditorFor.current = null;
    if (selectedId) loadDetail(selectedId); else setDetail(null);
  }, [selectedId, loadDetail]);

  const select = (id: string) => { setParams({ n: id }); setDrawer(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const toggleDone = (id: string) => {
    if (!section) return;
    const next = new Set(done);
    if (next.has(id)) next.delete(id); else next.add(id);
    setDone(next);
    saveDone(section.id, next);
  };

  /* ---- admin actions ---- */
  const addNode = async (parent: TreeNode | null) => {
    if (!section) return;
    const title = window.prompt(parent ? `New topic under "${parent.title}"` : 'New top-level topic');
    if (!title?.trim()) return;
    const siblings = parent ? parent.children : tree;
    const { data, error } = await notesDb.from('notes_nodes').insert({
      section_id: section.id, parent_id: parent?.id ?? null, title: title.trim(), sort_order: (siblings.at(-1)?.sort_order ?? 0) + 1,
    }).select('id').single();
    if (error) { toast.error(`Could not add: ${error.message}`); return; }
    await reloadNodes();
    openEditorFor.current = data.id;
    select(data.id);
  };

  const moveNode = async (node: TreeNode, dir: -1 | 1) => {
    const siblings = node.parent_id ? flat.find((n) => n.id === node.parent_id)?.children ?? [] : tree;
    const i = siblings.findIndex((s) => s.id === node.id);
    const other = siblings[i + dir];
    if (!other) return;
    const updates = siblings.map((s, idx) => ({ id: s.id, sort_order: idx + 1 }));
    [updates[i], updates[i + dir]] = [updates[i + dir], updates[i]];
    const results = await Promise.all(updates.map((u) => notesDb.from('notes_nodes').update({ sort_order: u.sort_order }).eq('id', u.id)));
    if (results.some((r) => r.error)) toast.error('Reorder failed');
    await reloadNodes();
  };

  const toggleImportant = async (node: TreeNode) => {
    const next = !node.is_important;
    const { error } = await notesDb.from('notes_nodes').update({ is_important: next }).eq('id', node.id);
    if (error) { toast.error('Could not update important status'); return; }
    toast.success(next ? 'Marked as important' : 'Removed from important');
    await reloadNodes();
    if (detail?.id === node.id) setDetail({ ...detail, is_important: next });
  };

  const deleteNode = async (node: TreeNode) => {
    const extra = descendantCount(node);
    const msg = extra ? `Delete "${node.title}" and its ${extra} sub-topic${extra > 1 ? 's' : ''}? This cannot be undone.` : `Delete "${node.title}"? This cannot be undone.`;
    if (!window.confirm(msg)) return;
    const { error } = await notesDb.from('notes_nodes').delete().eq('id', node.id);
    if (error) { toast.error('Delete failed'); return; }
    toast.success('Deleted');
    if (selectedId && (selectedId === node.id || flatten(node.children).some((c) => c.id === selectedId))) setParams({});
    await reloadNodes();
  };

  const saveSection = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!section) return;
    const f = new FormData(e.currentTarget);
    const { error } = await notesDb.from('notes_sections').update({
      title: String(f.get('title')).trim() || section.title,
      description: String(f.get('description') ?? ''),
      icon: String(f.get('icon')),
      is_published: f.get('published') === 'on',
    }).eq('id', section.id);
    if (error) { toast.error('Could not save section'); return; }
    toast.success('Section saved');
    setEditingSection(false);
    loadSection();
  };

  const deleteSection = async () => {
    if (!section) return;
    if (!window.confirm(`Delete the whole "${section.title}" section with all ${nodes.length} topics? This cannot be undone.`)) return;
    const { error } = await notesDb.from('notes_sections').delete().eq('id', section.id);
    if (error) { toast.error('Delete failed'); return; }
    toast.success('Section deleted');
    navigate('/notes');
  };

  /* ---- render ---- */
  if (notFound) return (
    <div className="text-center py-20">
      <p className="text-xl text-slate-700 dark:text-slate-200 mb-4">Section not found.</p>
      <Link to="/notes" className="text-blue-600 hover:underline">Back to Notes Hub</Link>
    </div>
  );
  if (loading || !section) return <div className="h-96 rounded-2xl bg-slate-200 dark:bg-gray-800 animate-pulse" />;

  const publishedFlat = flat.filter((n) => n.is_published);
  const doneCount = publishedFlat.filter((n) => done.has(n.id)).length;
  const pct = publishedFlat.length ? Math.round((doneCount / publishedFlat.length) * 100) : 0;
  const trail = selectedId ? pathTo(tree, selectedId) : [];
  const idx = selectedId ? flat.findIndex((n) => n.id === selectedId) : -1;
  const prev = idx > 0 ? flat[idx - 1] : null;
  const next = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null;
  const selectedNode = idx >= 0 ? flat[idx] : null;

  const sidebar = (
    <div className="space-y-3">
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search topics" aria-label="Search topics" className={`${field} pl-8`} />
      </div>
      <NoteTree tree={tree} selectedId={selectedId} done={done} query={query} isAdmin={isAdmin} onSelect={select} onAdd={addNode} onMove={moveNode} onDelete={deleteNode} onToggleImportant={toggleImportant} />
    </div>
  );

  return (
    <div>
      <div className="mb-6">
        <Link to="/notes" className="inline-flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400 hover:underline mb-3"><ArrowLeft size={14} /> All sections</Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3"><SectionIcon name={section.icon} size={28} /> {section.title}</h1>
            {section.description && <p className="text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">{section.description}</p>}
          </div>
          <div className="w-full sm:w-64">
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1"><span>Your progress</span><span>{doneCount} / {publishedFlat.length} ({pct}%)</span></div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-gray-700 overflow-hidden"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} /></div>
            <p className="text-[11px] text-slate-400 mt-1">Saved on this device only.</p>
          </div>
        </div>
        {isAdmin && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => setImporting(true)} className="inline-flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg bg-blue-600 text-white"><ListTree size={14} /> Import topic list</button>
            <button onClick={() => setEditingSection((v) => !v)} className="inline-flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 text-slate-700 dark:text-slate-200"><Edit3 size={14} /> Edit section</button>
            <button onClick={deleteSection} className="inline-flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border border-red-300 text-red-600"><Trash2 size={14} /> Delete section</button>
          </div>
        )}
        {isAdmin && editingSection && (
          <form onSubmit={saveSection} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-gray-300 dark:border-gray-600 p-4 bg-white dark:bg-gray-800">
            <input name="title" defaultValue={section.title} className={field} placeholder="Title" aria-label="Section title" />
            <select name="icon" defaultValue={section.icon} className={field} aria-label="Icon">
              {Object.keys(ICONS).map((k) => <option key={k}>{k}</option>)}
            </select>
            <textarea name="description" defaultValue={section.description} className={`${field} sm:col-span-2`} rows={2} placeholder="Short description" aria-label="Description" />
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"><input type="checkbox" name="published" defaultChecked={section.is_published} /> Published</label>
            <div className="sm:col-span-2 flex gap-2">
              <button className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm">Save section</button>
              <button type="button" onClick={() => setEditingSection(false)} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm text-slate-700 dark:text-slate-200">Cancel</button>
            </div>
          </form>
        )}
      </div>

      {importing && <OutlineImport sectionId={section.id} flat={flat} tree={tree} initialParentId={selectedId} onClose={() => setImporting(false)} onDone={() => { setImporting(false); reloadNodes(); }} />}

      <div className="lg:hidden mb-4">
        <button onClick={() => setDrawer(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-slate-700 dark:text-slate-200">
          <ListTree size={16} /> Topics
        </button>
      </div>
      {drawer && (
        <div className="fixed inset-0 z-[100000] lg:hidden" role="dialog" aria-label="Topics">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-[85%] max-w-sm bg-white dark:bg-gray-900 p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-slate-800 dark:text-white">Topics</h2>
              <button onClick={() => setDrawer(false)} aria-label="Close"><X size={18} /></button>
            </div>
            {sidebar}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-8">
        <aside className="hidden lg:block sticky top-20 self-start max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">{sidebar}</aside>

        <main className="min-w-0">
          {!selectedId && (
            <div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Start here</h2>
              {tree.length === 0 ? (
                <p className="text-slate-500 dark:text-slate-400">{isAdmin ? 'This section is empty. Use "Add top-level topic" on the left.' : 'Notes for this section are coming soon.'}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {tree.map((n) => (
                    <button key={n.id} onClick={() => select(n.id)} className="text-left rounded-xl border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 hover:shadow-md transition-shadow">
                      <div className="font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                        {n.is_important && <Star size={14} className="shrink-0 fill-amber-400 text-amber-500" />}
                        <span className="truncate">{n.title}</span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{n.children.length ? `${descendantCount(n)} sub-topics` : 'Topic'}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {selectedId && detailLoading && <div className="h-64 rounded-2xl bg-slate-200 dark:bg-gray-800 animate-pulse" />}

          {selectedId && !detailLoading && !detail && <p className="text-slate-500">This topic is not available.</p>}

          {selectedId && !detailLoading && detail && (
            <article className="rounded-2xl border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 sm:p-8">
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-slate-500 dark:text-slate-400 mb-3">
                <span>{section.title}</span>
                {trail.map((t) => (<React.Fragment key={t.id}><ChevronRight size={12} /><button onClick={() => select(t.id)} className="hover:underline">{t.title}</button></React.Fragment>))}
              </nav>

              {editing && isAdmin ? (
                <NoteEditor node={detail} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); loadDetail(detail.id); reloadNodes(); }} />
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      {detail.is_important && <Star size={20} className="shrink-0 fill-amber-400 text-amber-500" aria-label="Important" />}
                      {detail.title}
                    </h2>
                    <div className="flex gap-2">
                      <button onClick={() => toggleDone(detail.id)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border ${done.has(detail.id) ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-300 text-emerald-700 dark:text-emerald-300' : 'border-gray-300 dark:border-gray-600 text-slate-700 dark:text-slate-200'}`}>
                        {done.has(detail.id) ? <CheckCircle2 size={16} /> : <Circle size={16} />} {done.has(detail.id) ? 'Done' : 'Mark as done'}
                      </button>
                      {isAdmin && <button onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-blue-600 text-white"><Edit3 size={14} /> Edit</button>}
                    </div>
                  </div>

                  {detail.content.trim() ? <Markdown>{detail.content}</Markdown> : (
                    <p className="text-slate-500 dark:text-slate-400">{isAdmin ? 'No notes yet. Click Edit to write them.' : 'Notes for this topic are coming soon.'}</p>
                  )}

                  {selectedNode && selectedNode.children.length > 0 && (
                    <div className="mt-8">
                      <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-3">In this topic</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedNode.children.map((c) => (
                          <button key={c.id} onClick={() => select(c.id)} className="text-left rounded-lg border border-slate-200 dark:border-gray-700 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-gray-700 flex items-center justify-between">
                            <span className="truncate">{c.title}</span>{done.has(c.id) && <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <MediaView items={detail.media} />
                </>
              )}

              {!editing && (
                <div className="mt-10 pt-6 border-t border-slate-200 dark:border-gray-700 flex justify-between gap-3">
                  {prev ? <button onClick={() => select(prev.id)} className="inline-flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:underline min-w-0"><ArrowLeft size={14} /> <span className="truncate">{prev.title}</span></button> : <span />}
                  {next ? <button onClick={() => select(next.id)} className="inline-flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:underline min-w-0"><span className="truncate">{next.title}</span> <ArrowRight size={14} /></button> : <span />}
                </div>
              )}
            </article>
          )}
        </main>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------- Page */

const NotesHub = () => {
  const { slug } = useParams();
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  useEffect(() => { document.title = 'Notes | DG Study Hub'; }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {slug ? <SectionView key={slug} slug={slug} isAdmin={isAdmin} /> : <HubIndex isAdmin={isAdmin} />}
      </div>
    </div>
  );
};

export default NotesHub;
