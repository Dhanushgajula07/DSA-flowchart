import { createClient } from '@supabase/supabase-js';

// Same Supabase project as the portfolio ("Portfolio_Studyfolio"), so one admin account manages both sites.
// Set these in a .env file locally and in the Vercel project settings (Settings -> Environment Variables).
// The publishable (anon) key is public by design; Row Level Security protects the data.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://xxobfcacgqypyporfkqu.supabase.co';
// Supabase calls it the "publishable key"; either variable name works.
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';

if (!SUPABASE_PUBLISHABLE_KEY) {
  console.error('Missing VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY). Add your Supabase publishable key to .env (and to Vercel).');
}

// A placeholder keeps the page from crashing while the key is missing; requests simply fail.
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY || 'missing-key');
