import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

// Untyped client: the notes tables are not in any generated Supabase types.
export const learningDb = supabase as unknown as SupabaseClient;
