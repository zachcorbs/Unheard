// The app's connection to Supabase. It only ever holds the PUBLIC (publishable) key.
// The secret key must never appear anywhere in mobile/.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const configProblem: string | null =
  !url || !publishableKey
    ? 'Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in mobile/.env. Copy .env.example to .env, fill it in, then restart Expo.'
    : publishableKey.startsWith('sb_secret_')
      ? 'mobile/.env contains a SECRET key. Use the publishable key (sb_publishable_...) instead.'
      : null;

export const supabase = createClient(url ?? 'http://invalid.local', publishableKey ?? 'missing', {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Only refresh the sign-in token while the app is on screen.
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
