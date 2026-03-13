import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../utils/config';

// Validate environment variables
if (!SUPABASE_URL || !SUPABASE_URL.startsWith('http')) {
  console.warn('Invalid Supabase URL. Using placeholder URL.');
}

if (!SUPABASE_ANON_KEY) {
  console.warn('Missing Supabase anon key. Using placeholder key.');
}

// Create a single supabase client for interacting with the database
export const supabase = createClient(
  SUPABASE_URL || 'https://your-project.supabase.co',
  SUPABASE_ANON_KEY || 'your-anon-key-here',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);