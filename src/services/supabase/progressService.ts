import { supabase } from '../../lib/supabase';

export interface UserProgress {
  id: string;
  user_id: string;
  date: string;
  total_workouts?: number;
  total_duration_minutes?: number;
  total_calories_burned?: number;
  exercises_completed?: number;
  streak_days?: number;
  weight_kg?: number;
  body_fat_percentage?: number;
  measurements?: any;
  created_at?: string;
  updated_at?: string;
}

export interface Achievement {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  category?: 'workout' | 'streak' | 'milestone' | 'challenge';
  requirement_type?: 'count' | 'streak' | 'time' | 'custom';
  requirement_value?: number;
  points?: number;
  created_at?: string;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  earned_at: string;
  achievement?: Achievement;
}

export const progressService = {
  async getUserProgress(userId: string, startDate?: string, endDate?: string) {
    let query = supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false });
    
    if (startDate) {
      query = query.gte('date', startDate);
    }
    
    if (endDate) {
      query = query.lte('date', endDate);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    return data;
  },

  async getTodayProgress(userId: string) {
    const today = new Date().toISOString().split('T')[0];
    
    const { data, error } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async updateProgress(userId: string, date: string, updates: Partial<UserProgress>) {
    const { data, error } = await supabase
      .from('user_progress')
      .upsert({
        user_id: userId,
        date,
        ...updates
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async incrementProgress(userId: string, increments: {
    workouts?: number;
    duration?: number;
    calories?: number;
    exercises?: number;
  }) {
    const today = new Date().toISOString().split('T')[0];
    const currentProgress = await this.getTodayProgress(userId);
    
    const updates: Partial<UserProgress> = {
      total_workouts: (currentProgress?.total_workouts || 0) + (increments.workouts || 0),
      total_duration_minutes: (currentProgress?.total_duration_minutes || 0) + (increments.duration || 0),
      total_calories_burned: (currentProgress?.total_calories_burned || 0) + (increments.calories || 0),
      exercises_completed: (currentProgress?.exercises_completed || 0) + (increments.exercises || 0),
    };
    
    return this.updateProgress(userId, today, updates);
  },

  async getAllAchievements() {
    const { data, error } = await supabase
      .from('achievements')
      .select('*')
      .order('points');
    
    if (error) throw error;
    return data;
  },

  async getUserAchievements(userId: string) {
    const { data, error } = await supabase
      .from('user_achievements')
      .select(`
        *,
        achievement:achievements(*)
      `)
      .eq('user_id', userId)
      .order('earned_at', { ascending: false });
    
    if (error) throw error;
    return data;
  },

  async grantAchievement(userId: string, achievementId: string) {
    const { data, error } = await supabase
      .from('user_achievements')
      .insert({
        user_id: userId,
        achievement_id: achievementId
      })
      .select()
      .single();
    
    if (error && error.code !== '23505') throw error;
    return data;
  },

  async checkAndGrantAchievements(userId: string) {
    const achievements = await this.getAllAchievements();
    const userAchievements = await this.getUserAchievements(userId);
    const earnedIds = userAchievements.map(ua => ua.achievement_id);
    
    const newAchievements = [];
    
    for (const achievement of achievements) {
      if (!earnedIds.includes(achievement.id)) {
        const earned = await this.checkAchievementCriteria(userId, achievement);
        if (earned) {
          const granted = await this.grantAchievement(userId, achievement.id);
          if (granted) newAchievements.push(achievement);
        }
      }
    }
    
    return newAchievements;
  },

  async checkAchievementCriteria(userId: string, achievement: Achievement): Promise<boolean> {
    switch (achievement.requirement_type) {
      case 'count':
        if (achievement.name === 'First Workout') {
          const sessions = await supabase
            .from('workout_sessions')
            .select('id')
            .eq('user_id', userId)
            .limit(1);
          return (sessions.data?.length || 0) >= 1;
        }
        break;
      
      case 'streak':
        const progress = await this.getUserProgress(userId);
        const currentStreak = progress?.[0]?.streak_days || 0;
        return currentStreak >= (achievement.requirement_value || 0);
      
      default:
        return false;
    }
    
    return false;
  }
};