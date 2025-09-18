import { supabase } from '../lib/supabase';
import { logger } from '../utils/logger';

export interface WorkoutCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
}

export interface Exercise {
  id: string;
  name: string;
  description: string;
  muscle_groups: string[];
  equipment: string;
  instructions: string[];
  tips: string[];
  image_url?: string;
  video_url?: string;
  pose_landmarks?: any;
  movement_pattern?: any;
}

export interface Workout {
  id: string;
  category_id: string;
  name: string;
  description: string;
  duration_minutes: number;
  difficulty: 'easy' | 'medium' | 'hard';
  equipment_needed: string[];
  calories_burned: number;
  image_url?: string;
  video_url?: string;
  ai_generated: boolean;
  exercises?: WorkoutExercise[];
}

export interface WorkoutExercise {
  id: string;
  workout_id: string;
  exercise_id: string;
  exercise?: Exercise;
  order_index: number;
  sets: number;
  reps?: number;
  duration_seconds?: number;
  rest_seconds: number;
}

export interface WorkoutSession {
  id?: string;
  user_id: string;
  workout_id: string;
  started_at: Date;
  completed_at?: Date;
  duration_minutes?: number;
  calories_burned?: number;
  notes?: string;
  rating?: number;
  pose_accuracy_avg?: number;
  form_corrections?: number;
}

export interface ExercisePerformance {
  id?: string;
  session_id: string;
  exercise_id: string;
  sets_completed: number;
  reps_completed?: number;
  duration_seconds?: number;
  form_score?: number;
  pose_data?: any;
}

class WorkoutService {
  async getWorkoutCategories(): Promise<WorkoutCategory[]> {
    try {
      const { data, error } = await supabase
        .from('workout_categories')
        .select('*')
        .order('name');

      if (error) throw error;
      return data || [];
    } catch (error) {
      logger.error('Failed to fetch workout categories', error as Error, {
        component: 'WorkoutService',
        action: 'getWorkoutCategories',
      });
      return [];
    }
  }

  async getWorkouts(categoryId?: string): Promise<Workout[]> {
    try {
      let query = supabase.from('workouts').select('*');
      
      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }

      const { data, error } = await query.order('name');

      if (error) throw error;
      return data || [];
    } catch (error) {
      logger.error('Failed to fetch workouts', error as Error, {
        component: 'WorkoutService',
        action: 'getWorkouts',
      });
      return [];
    }
  }

  async getWorkoutDetails(workoutId: string): Promise<Workout | null> {
    try {
      const { data: workout, error: workoutError } = await supabase
        .from('workouts')
        .select('*')
        .eq('id', workoutId)
        .single();

      if (workoutError) throw workoutError;

      const { data: exercises, error: exercisesError } = await supabase
        .from('workout_exercises')
        .select(`
          *,
          exercise:exercises(*)
        `)
        .eq('workout_id', workoutId)
        .order('order_index');

      if (exercisesError) throw exercisesError;

      return {
        ...workout,
        exercises: exercises || [],
      };
    } catch (error) {
      logger.error('Failed to fetch workout details', error as Error, {
        component: 'WorkoutService',
        action: 'getWorkoutDetails',
      });
      return null;
    }
  }

  async getExercises(): Promise<Exercise[]> {
    try {
      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .order('name');

      if (error) throw error;
      return data || [];
    } catch (error) {
      logger.error('Failed to fetch exercises', error as Error, {
        component: 'WorkoutService',
        action: 'getExercises',
      });
      return [];
    }
  }

  async startWorkoutSession(workoutId: string, userId: string): Promise<WorkoutSession | null> {
    try {
      const { data, error } = await supabase
        .from('workout_sessions')
        .insert({
          user_id: userId,
          workout_id: workoutId,
          started_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      logger.info('Workout session started', {
        component: 'WorkoutService',
        action: 'startWorkoutSession',
        sessionId: data.id,
      });

      return data;
    } catch (error) {
      logger.error('Failed to start workout session', error as Error, {
        component: 'WorkoutService',
        action: 'startWorkoutSession',
      });
      return null;
    }
  }

  async completeWorkoutSession(
    sessionId: string,
    updates: Partial<WorkoutSession>
  ): Promise<WorkoutSession | null> {
    try {
      const { data, error } = await supabase
        .from('workout_sessions')
        .update({
          ...updates,
          completed_at: new Date().toISOString(),
        })
        .eq('id', sessionId)
        .select()
        .single();

      if (error) throw error;

      logger.info('Workout session completed', {
        component: 'WorkoutService',
        action: 'completeWorkoutSession',
        sessionId,
      });

      return data;
    } catch (error) {
      logger.error('Failed to complete workout session', error as Error, {
        component: 'WorkoutService',
        action: 'completeWorkoutSession',
      });
      return null;
    }
  }

  async recordExercisePerformance(performance: ExercisePerformance): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('exercise_performance')
        .insert(performance);

      if (error) throw error;

      logger.info('Exercise performance recorded', {
        component: 'WorkoutService',
        action: 'recordExercisePerformance',
        sessionId: performance.session_id,
      });

      return true;
    } catch (error) {
      logger.error('Failed to record exercise performance', error as Error, {
        component: 'WorkoutService',
        action: 'recordExercisePerformance',
      });
      return false;
    }
  }

  async getUserWorkoutHistory(userId: string, limit = 10): Promise<WorkoutSession[]> {
    try {
      const { data, error } = await supabase
        .from('workout_sessions')
        .select(`
          *,
          workout:workouts(name, duration_minutes, difficulty)
        `)
        .eq('user_id', userId)
        .order('started_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      logger.error('Failed to fetch workout history', error as Error, {
        component: 'WorkoutService',
        action: 'getUserWorkoutHistory',
      });
      return [];
    }
  }

  async getUserStats(userId: string): Promise<any> {
    try {
      const { data: sessions, error } = await supabase
        .from('workout_sessions')
        .select('*')
        .eq('user_id', userId)
        .not('completed_at', 'is', null);

      if (error) throw error;

      const stats = {
        totalWorkouts: sessions?.length || 0,
        totalMinutes: sessions?.reduce((sum, s) => sum + (s.duration_minutes || 0), 0) || 0,
        totalCalories: sessions?.reduce((sum, s) => sum + (s.calories_burned || 0), 0) || 0,
        averageAccuracy: sessions?.reduce((sum, s) => sum + (s.pose_accuracy_avg || 0), 0) / (sessions?.length || 1) || 0,
        currentStreak: 0, // Calculate streak logic
        lastWorkout: sessions?.[0]?.started_at || null,
      };

      return stats;
    } catch (error) {
      logger.error('Failed to fetch user stats', error as Error, {
        component: 'WorkoutService',
        action: 'getUserStats',
      });
      return null;
    }
  }
}

export const workoutService = new WorkoutService();