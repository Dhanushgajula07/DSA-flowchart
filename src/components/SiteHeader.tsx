import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ExternalLink, LogIn, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { PORTFOLIO_URL, SITE_NAME } from '@/config/site';

const useDark = () => {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('darkMode') === 'true'; } catch { return false; }
  });
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.setItem('darkMode', String(dark)); } catch { /* ignore */ }
  }, [dark]);
  return [dark, () => setDark((d) => !d)] as const;
};

const SiteHeader = () => {
  const { session, profile, signOut } = useAuth();
  const [dark, toggle] = useDark();
  const isAdmin = profile?.role === 'admin';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-300 dark:border-gray-700 bg-slate-50/95 dark:bg-gray-900/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <Link to="/notes" className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <span className="p-1.5 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 text-white"><BookOpen size={16} /></span>
          {SITE_NAME}
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2 text-sm">
          <a href={PORTFOLIO_URL} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-gray-800">
            Portfolio <ExternalLink size={13} />
          </a>
          <button onClick={toggle} aria-label="Toggle dark mode" className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-gray-800">
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          {session ? (
            <button onClick={signOut} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-gray-800" title={isAdmin ? 'Signed in as admin' : 'Signed in'}>
              <LogOut size={14} /> <span className="hidden sm:inline">{isAdmin ? 'Admin' : 'Sign out'}</span>
            </button>
          ) : (
            <Link to="/login" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-gray-800">
              <LogIn size={14} /> <span className="hidden sm:inline">Admin login</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
};

export default SiteHeader;
