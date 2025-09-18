/**
 * Environment configuration utilities
 * Validates and provides fallbacks for environment variables
 */

import { logger } from './logger';
import { SUPABASE_URL, SUPABASE_ANON_KEY, APP_ENV } from '../config/Config';

interface EnvironmentConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  environment: 'development' | 'production' | 'test';
}

class EnvironmentManager {
  private config: EnvironmentConfig;

  constructor() {
    this.config = this.loadConfiguration();
    this.validateConfiguration();
  }

  private loadConfiguration(): EnvironmentConfig {
    return {
      supabaseUrl: SUPABASE_URL || '',
      supabaseAnonKey: SUPABASE_ANON_KEY || '',
      environment: this.determineEnvironment(),
    };
  }

  private determineEnvironment(): 'development' | 'production' | 'test' {
    if (__DEV__) return 'development';
    if (process.env.NODE_ENV === 'test') return 'test';
    return 'production';
  }

  private validateConfiguration(): void {
    const issues: string[] = [];

    if (!this.config.supabaseUrl) {
      issues.push('SUPABASE_URL is required but not provided');
    } else if (!this.isValidUrl(this.config.supabaseUrl)) {
      issues.push('SUPABASE_URL is not a valid URL');
    }

    if (!this.config.supabaseAnonKey) {
      issues.push('SUPABASE_ANON_KEY is required but not provided');
    }

    if (issues.length > 0) {
      const errorMessage = `Environment configuration issues: ${issues.join(', ')}`;
      logger.error(errorMessage, undefined, { 
        component: 'EnvironmentManager',
        action: 'validateConfiguration' 
      });
      
      if (this.config.environment === 'production') {
        throw new Error(errorMessage);
      }
    }
  }

  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  get supabaseUrl(): string {
    return this.config.supabaseUrl;
  }

  get supabaseAnonKey(): string {
    return this.config.supabaseAnonKey;
  }

  get environment(): string {
    return this.config.environment;
  }

  get isDevelopment(): boolean {
    return this.config.environment === 'development';
  }

  get isProduction(): boolean {
    return this.config.environment === 'production';
  }

  get isTest(): boolean {
    return this.config.environment === 'test';
  }
}

export const environmentManager = new EnvironmentManager();