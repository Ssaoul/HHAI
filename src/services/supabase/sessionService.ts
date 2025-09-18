import { supabase } from '../../lib/supabase';

export interface WorkoutSession {
  id: string;
  user_id: string;
  workout_id?: string;
  started_at: string;
  completed_at?: string;
  duration_seconds?: number;
  calories_burned?: number;
  notes?: string;
  mood?: 'great' | 'good' | 'okay' | 'tired' | 'exhausted';
  created_at?: string;
}

export interface ExercisePerformance {
  id: string;
  session_id: string;
  exercise_id: string;
  sets_completed?: number;
  reps_completed?: number[];
  weight_kg?: number[];
  duration_seconds?: number;
  form_score?: number;
  calories_burned?: number;
  ai_feedback?: any;
  video_url?: string;
  created_at?: string;
}

export const sessionService = {
  async startSession(userId: string, workoutId?: string) {
    const { data, error } = await supabase
      .from('workout_sessions')
      .insert({
        user_id: userId,
        workout_id: workoutId,
        started_at: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async endSession(sessionId: string, sessionData: Partial<WorkoutSession>) {
    const { data, error } = await supabase
      .from('workout_sessions')
      .update({
        ...sessionData,
        completed_at: new Date().toISOString()
      })
      .eq('id', sessionId)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getUserSessions(userId: string, limit = 10) {
    const { data, error } = await supabase
      .from('workout_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    return data;
  },

  async getSessionById(sessionId: string) {
    const { data, error } = await supabase
      .from('workout_sessions')
      .select('*')
      .eq('id', sessionId)
      .single();
    
    if (error) throw error;
    return data;
  },

  async recordExercisePerformance(performance: Partial<ExercisePerformance>) {
    const { data, error } = await supabase
      .from('exercise_performance')
      .insert(performance)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getSessionPerformance(sessionId: string) {
    const { data, error } = await supabase
      .from('exercise_performance')
      .select(`
        *,
        exercise:exercises(*)
      `)
      .eq('session_id', sessionId)
      .order('created_at');
    
    if (error) throw error;
    return data;
  },

  async updateExercisePerformance(id: string, updates: Partial<ExercisePerformance>) {
    const { data, error } = await supabase
      .from('exercise_performance')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};