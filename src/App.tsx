import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import SiteHeader from '@/components/SiteHeader';
import InstallApp from '@/components/InstallApp';
import NotesHub from '@/pages/NotesHub';
import Login from '@/pages/Login';

const NotFound = () => (
  <div className="text-center py-24">
    <p className="text-xl text-slate-700 dark:text-slate-200 mb-3">Page not found.</p>
    <Link to="/notes" className="text-blue-600 dark:text-blue-400 hover:underline">Go to the notes</Link>
  </div>
);

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <SiteHeader />
      <Routes>
        <Route path="/" element={<Navigate to="/notes" replace />} />
        <Route path="/notes" element={<NotesHub />} />
        <Route path="/notes/:slug" element={<NotesHub />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <InstallApp />
      <Toaster richColors position="top-center" />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
