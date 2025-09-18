import { supabase } from '../lib/supabase';
import { logger } from '../utils/logger';

export interface SignUpData {
  email: string;
  password: string;
  fullName?: string;
}

export interface SignInData {
  email: string;
  password: string;
}

export interface UserProfile {
  id: string;
  email?: string;
  username?: string;
  full_name?: string;
  avatar_url?: string;
  fitness_level?: 'beginner' | 'intermediate' | 'advanced';
  goals?: string[];
  height_cm?: number;
  weight_kg?: number;
  birth_date?: string;
}

class AuthService {
  async signUp({ email, password, fullName }: SignUpData) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) throw error;

      logger.info('User signed up successfully', {
        component: 'AuthService',
        action: 'signUp',
        userId: data.user?.id,
      });

      return { user: data.user, session: data.session };
    } catch (error) {
      logger.error('Sign up failed', error as Error, {
        component: 'AuthService',
        action: 'signUp',
      });
      throw error;
    }
  }

  async signIn({ email, password }: SignInData) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      logger.info('User signed in successfully', {
        component: 'AuthService',
        action: 'signIn',
        userId: data.user?.id,
      });

      return { user: data.user, session: data.session };
    } catch (error) {
      logger.error('Sign in failed', error as Error, {
        component: 'AuthService',
        action: 'signIn',
      });
      throw error;
    }
  }

  async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      logger.info('User signed out successfully', {
        component: 'AuthService',
        action: 'signOut',
      });
    } catch (error) {
      logger.error('Sign out failed', error as Error, {
        component: 'AuthService',
        action: 'signOut',
      });
      throw error;
    }
  }

  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return user;
    } catch (error) {
      logger.error('Get current user failed', error as Error, {
        component: 'AuthService',
        action: 'getCurrentUser',
      });
      return null;
    }
  }

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Get user profile failed', error as Error, {
        component: 'AuthService',
        action: 'getUserProfile',
      });
      return null;
    }
  }

  async updateUserProfile(userId: string, updates: Partial<UserProfile>) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;

      logger.info('User profile updated successfully', {
        component: 'AuthService',
        action: 'updateUserProfile',
        userId,
      });

      return data;
    } catch (error) {
      logger.error('Update user profile failed', error as Error, {
        component: 'AuthService',
        action: 'updateUserProfile',
      });
      throw error;
    }
  }

  async resetPassword(email: string) {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;

      logger.info('Password reset email sent', {
        component: 'AuthService',
        action: 'resetPassword',
      });
    } catch (error) {
      logger.error('Password reset failed', error as Error, {
        component: 'AuthService',
        action: 'resetPassword',
      });
      throw error;
    }
  }
}

export const authService = new AuthService();