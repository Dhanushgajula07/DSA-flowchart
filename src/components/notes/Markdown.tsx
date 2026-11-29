import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';

// react-markdown does not render raw HTML, so note content cannot inject scripts.
const Markdown = ({ children }: { children: string }) => (
  <div className="prose prose-slate dark:prose-invert max-w-none prose-pre:bg-[#0d1117] prose-pre:p-0 prose-code:before:content-none prose-code:after:content-none prose-img:rounded-xl prose-a:text-blue-600 dark:prose-a:text-blue-400">
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeHighlight]}
      components={{
        a: ({ href, children: c }) => (
          <a href={href} target="_blank" rel="noopener noreferrer">{c}</a>
        ),
        img: ({ src, alt }) => <img src={src} alt={alt ?? ''} loading="lazy" className="max-w-full h-auto" />,
        pre: ({ children: c }) => <pre className="overflow-x-auto rounded-xl p-4">{c}</pre>,
        table: ({ children: c }) => <div className="overflow-x-auto"><table>{c}</table></div>,
      }}
    >
      {children}
    </ReactMarkdown>
  </div>
);

export default Markdown;
