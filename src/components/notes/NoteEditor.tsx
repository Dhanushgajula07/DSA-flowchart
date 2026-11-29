import React, { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Image as ImageIcon, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { notesDb, isHttpUrl, type MediaItem, type MediaType, type NoteDetail } from '@/lib/notes';
import Markdown from './Markdown';

const field = 'w-full p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 dark:text-white text-sm';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const SNIPPETS: { label: string; text: string }[] = [
  { label: 'Code block', text: '\n```java\n// your code\n```\n' },
  { label: 'Table', text: '\n| Column A | Column B |\n|---|---|\n| value | value |\n' },
  { label: 'Checklist', text: '\n- [ ] item one\n- [ ] item two\n' },
  { label: 'Tip', text: '\n> **Tip:** ' },
];

interface Props {
  node: NoteDetail;
  onSaved: () => void;
  onCancel: () => void;
}

const NoteEditor = ({ node, onSaved, onCancel }: Props) => {
  const [title, setTitle] = useState(node.title);
  const [content, setContent] = useState(node.content);
  const [media, setMedia] = useState<MediaItem[]>(node.media ?? []);
  const [published, setPublished] = useState(node.is_published);
  const [important, setImportant] = useState(node.is_important);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const insertAtCursor = (text: string) => {
    const el = textRef.current;
    if (!el) { setContent((c) => c + text); return; }
    const { selectionStart: s, selectionEnd: e } = el;
    setContent((c) => c.slice(0, s) + text + c.slice(e));
    requestAnimationFrame(() => { el.focus(); el.selectionStart = el.selectionEnd = s + text.length; });
  };

  const updateMedia = (i: number, patch: Partial<MediaItem>) =>
    setMedia((m) => m.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));

  const upload = async (file: File) => {
    if (!file.type.startsWith('image/')) { toast.error('Please choose an image file'); return; }
    if (file.size > MAX_IMAGE_BYTES) { toast.error('Image is larger than 5 MB'); return; }
    setUploading(true);
    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
    const path = `${node.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('notes-media').upload(path, file, { contentType: file.type, upsert: false });
    if (error) { setUploading(false); toast.error(`Upload failed: ${error.message}`); return; }
    const { data } = supabase.storage.from('notes-media').getPublicUrl(path);
    setUploading(false);
    setMedia((m) => [...m, { type: 'image', url: data.publicUrl, caption: file.name.replace(/\.[^.]+$/, '') }]);
    toast.success('Image uploaded. It appears under Resources; use "Insert in text" to place it in the notes.');
  };

  const save = async () => {
    if (!title.trim()) { toast.error('Title cannot be empty'); return; }
    const bad = media.find((m) => !isHttpUrl(m.url));
    if (bad) { toast.error('Every resource needs a full link starting with http:// or https://'); return; }
    setSaving(true);
    const { error } = await notesDb.from('notes_nodes').update({
      title: title.trim(), content, media: media.map((m) => ({ ...m, url: m.url.trim() })), is_published: published, is_important: important,
    }).eq('id', node.id);
    setSaving(false);
    if (error) { toast.error(`Save failed: ${error.message}`); return; }
    toast.success('Saved');
    onSaved();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input className={`${field} flex-1 min-w-[200px] text-base font-semibold`} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
        <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
          Published
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={important} onChange={(e) => setImportant(e.target.checked)} />
          Important
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {SNIPPETS.map((s) => (
          <button key={s.label} type="button" onClick={() => insertAtCursor(s.text)} className="px-2.5 py-1 text-xs rounded-md border border-gray-300 dark:border-gray-600 text-slate-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-gray-700">
            + {s.label}
          </button>
        ))}
        <button type="button" onClick={() => setPreview((p) => !p)} className="ml-auto px-3 py-1 text-xs rounded-md bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900">
          {preview ? 'Edit' : 'Preview'}
        </button>
      </div>

      {preview ? (
        <div className="min-h-[300px] rounded-lg border border-gray-300 dark:border-gray-600 p-4 bg-white dark:bg-gray-800">
          {content.trim() ? <Markdown>{content}</Markdown> : <p className="text-slate-500">Nothing to preview yet.</p>}
        </div>
      ) : (
        <textarea
          ref={textRef}
          className={`${field} font-mono min-h-[320px]`}
          placeholder={'Write notes in Markdown.\n\n# Heading\n- bullets\n`inline code`\n\n```java\ncode block\n```'}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          aria-label="Notes in Markdown"
        />
      )}

      <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-600 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-slate-800 dark:text-white">Images, videos and links</h4>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setMedia((m) => [...m, { type: 'video', url: '', caption: '' }])} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md border border-gray-300 dark:border-gray-600 text-slate-700 dark:text-slate-200">
              <Plus size={12} /> Video link
            </button>
            <button type="button" onClick={() => setMedia((m) => [...m, { type: 'link', url: '', caption: '' }])} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md border border-gray-300 dark:border-gray-600 text-slate-700 dark:text-slate-200">
              <Plus size={12} /> Web link
            </button>
            <button type="button" onClick={() => setMedia((m) => [...m, { type: 'image', url: '', caption: '' }])} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md border border-gray-300 dark:border-gray-600 text-slate-700 dark:text-slate-200">
              <ImageIcon size={12} /> Image link
            </button>
            <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md bg-blue-600 text-white disabled:opacity-60">
              <Upload size={12} /> {uploading ? 'Uploading...' : 'Upload image'}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
          </div>
        </div>

        {media.length === 0 && <p className="text-xs text-slate-500 dark:text-slate-400">Add YouTube links, diagrams, screenshots or reference articles. Students see them under Resources.</p>}

        {media.map((m, i) => (
          <div key={i} className="grid grid-cols-12 gap-2 items-start">
            <select className={`${field} col-span-3 sm:col-span-2`} value={m.type} onChange={(e) => updateMedia(i, { type: e.target.value as MediaType })} aria-label="Resource type">
              <option value="image">Image</option>
              <option value="video">Video</option>
              <option value="link">Link</option>
            </select>
            <input className={`${field} col-span-9 sm:col-span-5`} placeholder="https://..." value={m.url} onChange={(e) => updateMedia(i, { url: e.target.value })} aria-label="URL" />
            <input className={`${field} col-span-8 sm:col-span-3`} placeholder="Caption" value={m.caption ?? ''} onChange={(e) => updateMedia(i, { caption: e.target.value })} aria-label="Caption" />
            <div className="col-span-4 sm:col-span-2 flex gap-1 justify-end">
              {m.type === 'image' && m.url && (
                <button type="button" onClick={() => insertAtCursor(`\n![${m.caption ?? ''}](${m.url})\n`)} className="px-2 py-2 text-xs rounded-md border border-gray-300 dark:border-gray-600 text-slate-700 dark:text-slate-200" title="Insert this image inside the notes text">
                  Insert in text
                </button>
              )}
              <button type="button" onClick={() => setMedia((x) => x.filter((_, idx) => idx !== i))} aria-label="Remove" className="p-2 rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-60">
          <Save size={16} /> {saving ? 'Saving...' : 'Save'}
        </button>
        <button type="button" onClick={onCancel} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 text-slate-700 dark:text-slate-200">
          <X size={16} /> Cancel
        </button>
      </div>
    </div>
  );
};

export default NoteEditor;
