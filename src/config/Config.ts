/**
 * Application Configuration
 * Hard-coded configuration values for production builds
 */

interface AppConfig {
  supabase: {
    url: string;
    anonKey: string;
  };
  app: {
    environment: 'development' | 'production' | 'test';
    version: string;
    name: string;
  };
  features: {
    enableMockMode: boolean;
    enableRealAI: boolean;
    enableLogging: boolean;
  };
}

// Hard-coded configuration to ensure it works in production builds
const config: AppConfig = {
  supabase: {
    url: 'https://xzyjodwhscfsahkvrbcl.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh6eWpvZHdoc2Nmc2Foa3ZyYmNsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY4MTU1OTgsImV4cCI6MjA3MjM5MTU5OH0.U0gg3cRv7H434fZZf7mwQh_GizFPa68S7gRGHlRviTk'
  },
  app: {
    environment: __DEV__ ? 'development' : 'production',
    version: '2.0.0',
    name: 'AI Home Training'
  },
  features: {
    enableMockMode: true,
    enableRealAI: true,
    enableLogging: __DEV__
  }
};

export default config;

// Export individual values for convenience
export const SUPABASE_URL = config.supabase.url;
export const SUPABASE_ANON_KEY = config.supabase.anonKey;
export const APP_ENV = config.app.environment;
export const APP_VERSION = config.app.version;
export const APP_NAME = config.app.name;

// Environment helpers
export const isDevelopment = config.app.environment === 'development';
export const isProduction = config.app.environment === 'production';
export const isTest = config.app.environment === 'test';

// Feature flags
export const ENABLE_MOCK_MODE = config.features.enableMockMode;
export const ENABLE_REAL_AI = config.features.enableRealAI;
export const ENABLE_LOGGING = config.features.enableLogging;

console.log(`🚀 AI Home Training ${config.app.version} - ${config.app.environment} mode`);
console.log(`📡 Supabase URL: ${config.supabase.url}`);
console.log(`🔑 Supabase Key configured: ${config.supabase.anonKey ? 'Yes' : 'No'}`);