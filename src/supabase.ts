import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://urbuafcxmhoyquhtrxza.supabase.co'
  process.env.EXPO_PUBLIC_SUPABASE_URL  || 'https://urbuafcxmhoyquhtrxza.supabase.co/';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVyYnVhZmN4bWhveXF1aHRyeHphIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MDgyMjMsImV4cCI6MjExMTI4NDIyM30.HkK7taNFLhKpbhL0uMP6O8RxcofBDg4v5hsVXdb0CYw'
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_l8WBt4RAYxI1n91sQ6AOEg_N_ZKns0u';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
  },
});
