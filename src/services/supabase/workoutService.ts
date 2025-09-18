import { supabase } from '../../lib/supabase';

export interface Workout {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  duration_minutes?: number;
  difficulty_level?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  category?: 'strength' | 'cardio' | 'flexibility' | 'balance' | 'sports' | 'mixed';
  is_public?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface WorkoutExercise {
  id: string;
  workout_id: string;
  exercise_id: string;
  order_index: number;
  sets?: number;
  reps?: number;
  duration_seconds?: number;
  rest_seconds?: number;
  notes?: string;
  exercise?: any;
}

export const workoutService = {
  async getUserWorkouts(userId: string) {
    const { data, error } = await supabase
      .from('workouts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  async getPublicWorkouts() {
    const { data, error } = await supabase
      .from('workouts')
      .select('*')
      .eq('is_public', true)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  async getWorkoutById(id: string) {
    const { data, error } = await supabase
      .from('workouts')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  async getWorkoutWithExercises(workoutId: string) {
    const { data, error } = await supabase
      .from('workout_exercises')
      .select(`
        *,
        exercise:exercises(*)
      `)
      .eq('workout_id', workoutId)
      .order('order_index');
    
    if (error) throw error;
    return data;
  },

  async createWorkout(workout: Partial<Workout>) {
    const { data, error } = await supabase
      .from('workouts')
      .insert(workout)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateWorkout(id: string, updates: Partial<Workout>) {
    const { data, error } = await supabase
      .from('workouts')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteWorkout(id: string) {
    const { error } = await supabase
      .from('workouts')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async addExerciseToWorkout(workoutExercise: Partial<WorkoutExercise>) {
    const { data, error } = await supabase
      .from('workout_exercises')
      .insert(workoutExercise)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async removeExerciseFromWorkout(id: string) {
    const { error } = await supabase
      .from('workout_exercises')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async updateWorkoutExercise(id: string, updates: Partial<WorkoutExercise>) {
    const { data, error } = await supabase
      .from('workout_exercises')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};