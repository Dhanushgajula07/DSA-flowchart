import React from 'react';
import { ExternalLink, PlayCircle } from 'lucide-react';
import { embedUrl, isHttpUrl, type MediaItem } from '@/lib/notes';

const MediaView = ({ items }: { items: MediaItem[] }) => {
  const safe = items.filter((m) => m.url && isHttpUrl(m.url));
  if (!safe.length) return null;

  return (
    <div className="mt-8 space-y-6">
      <h3 className="text-lg font-bold text-slate-800 dark:text-white">Resources</h3>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {safe.map((m, i) => {
          if (m.type === 'image') {
            return (
              <figure key={i} className="rounded-xl overflow-hidden border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                <img src={m.url} alt={m.caption ?? ''} loading="lazy" className="w-full h-auto" />
                {m.caption && <figcaption className="p-3 text-sm text-slate-600 dark:text-slate-300">{m.caption}</figcaption>}
              </figure>
            );
          }
          if (m.type === 'video') {
            const embed = embedUrl(m.url);
            return (
              <figure key={i} className="rounded-xl overflow-hidden border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                {embed ? (
                  <div className="aspect-video">
                    <iframe
                      src={embed}
                      title={m.caption || 'Video'}
                      loading="lazy"
                      className="w-full h-full"
                      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <a href={m.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-4 text-blue-600 dark:text-blue-400 hover:underline">
                    <PlayCircle size={20} /> Watch video
                  </a>
                )}
                {m.caption && <figcaption className="p-3 text-sm text-slate-600 dark:text-slate-300">{m.caption}</figcaption>}
              </figure>
            );
          }
          return (
            <a key={i} href={m.url} target="_blank" rel="noopener noreferrer"
               className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 hover:shadow-md transition-shadow">
              <span className="min-w-0">
                <span className="block font-medium text-slate-800 dark:text-white truncate">{m.caption || m.url}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">{m.url}</span>
              </span>
              <ExternalLink size={16} className="shrink-0 text-blue-600" />
            </a>
          );
        })}
      </div>
    </div>
  );
};

export default MediaView;
