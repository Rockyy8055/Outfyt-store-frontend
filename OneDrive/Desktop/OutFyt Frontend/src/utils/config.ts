import Constants from 'expo-constants';

// Supabase configuration
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || Constants.expoConfig?.extra?.supabaseUrl || 'https://your-project.supabase.co';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || Constants.expoConfig?.extra?.supabaseAnonKey || 'your-anon-key-here';

if (__DEV__) {
  console.log('Supabase config', SUPABASE_URL, SUPABASE_ANON_KEY?.slice(0, 8));
}

// Validate Supabase URL
if (!SUPABASE_URL || !SUPABASE_URL.startsWith('http')) {
  console.warn('Invalid Supabase URL. Please check your environment variables.');
}