import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import config, { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config/Config';
import { logger } from '../utils/logger';

// Initialize Supabase client with hard-coded configuration
export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

// Log successful initialization
logger.info('Supabase client initialized', {
  component: 'supabase',
  action: 'initialize',
  environment: config.app.environment,
  url: SUPABASE_URL,
  hasKey: !!SUPABASE_ANON_KEY,
});