import { supabase } from '../../lib/supabase';

export interface Exercise {
  id: string;
  name: string;
  description?: string;
  category: 'strength' | 'cardio' | 'flexibility' | 'balance' | 'sports';
  muscle_groups?: string[];
  equipment?: string[];
  difficulty_level?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  instructions?: string[];
  video_url?: string;
  thumbnail_url?: string;
  calories_per_minute?: number;
  is_ai_trackable?: boolean;
  tracking_points?: string[];
  created_at?: string;
  updated_at?: string;
}

export const exerciseService = {
  async getAllExercises() {
    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .order('name');
    
    if (error) throw error;
    return data;
  },

  async getExercisesByCategory(category: string) {
    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .eq('category', category)
      .order('name');
    
    if (error) throw error;
    return data;
  },

  async getExerciseById(id: string) {
    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  async getAITrackableExercises() {
    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .eq('is_ai_trackable', true)
      .order('name');
    
    if (error) throw error;
    return data;
  },

  async searchExercises(searchTerm: string) {
    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`)
      .order('name');
    
    if (error) throw error;
    return data;
  },

  async createCustomExercise(exercise: Partial<Exercise>) {
    const { data, error } = await supabase
      .from('exercises')
      .insert(exercise)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};