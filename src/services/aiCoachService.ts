import { supabase } from '../lib/supabase';
import { logger } from '../utils/logger';

export interface AIConversation {
  id?: string;
  user_id: string;
  message: string;
  response?: string;
  message_type: 'user' | 'assistant';
  context?: any;
  created_at?: string;
}

export interface AIRecommendation {
  id?: string;
  user_id: string;
  recommendation_type: 'workout' | 'nutrition' | 'recovery' | 'form_improvement';
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  data?: any;
  is_read: boolean;
}

export interface WorkoutPlan {
  duration_weeks: number;
  workouts_per_week: number;
  fitness_goal: string;
  recommended_workouts: string[];
  progression_plan: any;
}

class AICoachService {
  async sendMessage(userId: string, message: string): Promise<string> {
    try {
      // Save user message
      await this.saveConversation({
        user_id: userId,
        message,
        message_type: 'user',
      });

      // Generate AI response based on context
      const response = await this.generateAIResponse(userId, message);

      // Save AI response
      await this.saveConversation({
        user_id: userId,
        message: response,
        message_type: 'assistant',
      });

      return response;
    } catch (error) {
      logger.error('Failed to send AI message', error as Error, {
        component: 'AICoachService',
        action: 'sendMessage',
      });
      return 'Sorry, I encountered an error. Please try again.';
    }
  }

  private async generateAIResponse(userId: string, message: string): Promise<string> {
    // Get user context
    const context = await this.getUserContext(userId);
    
    // Analyze message intent
    const intent = this.analyzeIntent(message);
    
    // Generate appropriate response
    switch (intent) {
      case 'workout_recommendation':
        return this.generateWorkoutRecommendation(context);
      case 'form_advice':
        return this.generateFormAdvice(context, message);
      case 'progress_analysis':
        return this.generateProgressAnalysis(context);
      case 'motivation':
        return this.generateMotivationalMessage(context);
      default:
        return this.generateGeneralAdvice(message);
    }
  }

  private analyzeIntent(message: string): string {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('workout') || lowerMessage.includes('exercise')) {
      return 'workout_recommendation';
    }
    if (lowerMessage.includes('form') || lowerMessage.includes('technique')) {
      return 'form_advice';
    }
    if (lowerMessage.includes('progress') || lowerMessage.includes('improvement')) {
      return 'progress_analysis';
    }
    if (lowerMessage.includes('motivat') || lowerMessage.includes('tired')) {
      return 'motivation';
    }
    
    return 'general';
  }

  private async getUserContext(userId: string): Promise<any> {
    try {
      // Get user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      // Get recent workouts
      const { data: recentWorkouts } = await supabase
        .from('workout_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('started_at', { ascending: false })
        .limit(5);

      // Get user progress
      const { data: progress } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(1);

      return {
        profile,
        recentWorkouts,
        progress: progress?.[0],
      };
    } catch (error) {
      logger.error('Failed to get user context', error as Error, {
        component: 'AICoachService',
        action: 'getUserContext',
      });
      return {};
    }
  }

  private generateWorkoutRecommendation(context: any): string {
    const { profile, recentWorkouts } = context;
    const fitnessLevel = profile?.fitness_level || 'beginner';
    
    const recommendations = {
      beginner: "I recommend starting with our Beginner Strength Training workout. Focus on proper form with bodyweight exercises like push-ups, squats, and planks. Aim for 3 sets of 8-12 reps with 60 seconds rest between sets.",
      intermediate: "Try mixing strength and cardio with our HIIT Circuit workout. This will challenge your endurance while building muscle. Include compound movements like burpees and mountain climbers for maximum efficiency.",
      advanced: "Challenge yourself with advanced variations and increased volume. Consider adding weighted exercises or reducing rest periods. Focus on progressive overload to continue seeing results.",
    };
    
    return recommendations[fitnessLevel] || recommendations.beginner;
  }

  private generateFormAdvice(context: any, message: string): string {
    const exerciseAdvice = {
      'push-up': "Keep your body in a straight line from head to heels. Engage your core throughout the movement. Lower yourself until your chest nearly touches the ground, then push back up explosively.",
      'squat': "Keep your chest up and weight on your heels. Push your knees out in line with your toes. Lower until your thighs are parallel to the ground, then drive through your heels to stand.",
      'plank': "Maintain a neutral spine with your body in a straight line. Engage your core and glutes. Breathe normally and avoid letting your hips sag or rise.",
      'lunge': "Keep your front knee over your ankle, not pushed out too far. Lower your hips until both knees are bent at 90 degrees. Push through your front heel to return to standing.",
    };
    
    for (const [exercise, advice] of Object.entries(exerciseAdvice)) {
      if (message.toLowerCase().includes(exercise)) {
        return advice;
      }
    }
    
    return "Focus on controlled movements and proper breathing. Quality over quantity - it's better to do fewer reps with perfect form than many reps with poor form. Record yourself to check your form or use our pose detection feature for real-time feedback.";
  }

  private generateProgressAnalysis(context: any): string {
    const { recentWorkouts } = context;
    const workoutCount = recentWorkouts?.length || 0;
    
    if (workoutCount === 0) {
      return "Let's start tracking your progress! Complete your first workout to begin building your fitness journey. Remember, consistency is key to seeing results.";
    }
    
    if (workoutCount < 3) {
      return `Great start with ${workoutCount} workout${workoutCount > 1 ? 's' : ''}! Keep building momentum. Aim for at least 3 workouts this week to establish a solid routine.`;
    }
    
    return `Excellent consistency with ${workoutCount} recent workouts! You're building great habits. Consider increasing intensity or duration by 10% to continue progressing. Track your performance metrics to see your improvements over time.`;
  }

  private generateMotivationalMessage(context: any): string {
    const messages = [
      "Every workout counts, no matter how small. You're already ahead of everyone still on the couch!",
      "Remember why you started. Your future self will thank you for not giving up today.",
      "Progress isn't always linear, but consistency always wins. Keep showing up!",
      "You're stronger than you think. Push through this moment - you've got this!",
      "Small steps daily lead to big changes yearly. Keep moving forward!",
    ];
    
    return messages[Math.floor(Math.random() * messages.length)];
  }

  private generateGeneralAdvice(message: string): string {
    return "I'm here to help you reach your fitness goals! Ask me about workout recommendations, form tips, progress analysis, or anything related to your fitness journey. Remember to listen to your body and stay consistent!";
  }

  private async saveConversation(conversation: AIConversation): Promise<void> {
    try {
      const { error } = await supabase
        .from('ai_coach_conversations')
        .insert(conversation);

      if (error) throw error;
    } catch (error) {
      logger.error('Failed to save conversation', error as Error, {
        component: 'AICoachService',
        action: 'saveConversation',
      });
    }
  }

  async getConversationHistory(userId: string, limit = 20): Promise<AIConversation[]> {
    try {
      const { data, error } = await supabase
        .from('ai_coach_conversations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      logger.error('Failed to get conversation history', error as Error, {
        component: 'AICoachService',
        action: 'getConversationHistory',
      });
      return [];
    }
  }

  async generateWorkoutPlan(userId: string, preferences: any): Promise<WorkoutPlan> {
    try {
      const context = await this.getUserContext(userId);
      const { fitnessGoal, workoutsPerWeek, duration } = preferences;
      
      // Generate personalized workout plan
      const plan: WorkoutPlan = {
        duration_weeks: duration || 4,
        workouts_per_week: workoutsPerWeek || 3,
        fitness_goal: fitnessGoal || 'general fitness',
        recommended_workouts: this.selectWorkouts(context, preferences),
        progression_plan: this.generateProgressionPlan(context, preferences),
      };

      // Save as recommendation
      await this.createRecommendation({
        user_id: userId,
        recommendation_type: 'workout',
        title: `${plan.duration_weeks}-Week Workout Plan`,
        description: `Customized plan for ${plan.fitness_goal} with ${plan.workouts_per_week} workouts per week`,
        priority: 'high',
        data: plan,
        is_read: false,
      });

      return plan;
    } catch (error) {
      logger.error('Failed to generate workout plan', error as Error, {
        component: 'AICoachService',
        action: 'generateWorkoutPlan',
      });
      throw error;
    }
  }

  private selectWorkouts(context: any, preferences: any): string[] {
    const { profile } = context;
    const fitnessLevel = profile?.fitness_level || 'beginner';
    const { fitnessGoal } = preferences;
    
    const workoutMap = {
      'weight_loss': ['Cardio Blast', 'HIIT Circuit', 'Core Crusher'],
      'muscle_gain': ['Beginner Strength Training', 'Upper Body Focus', 'Lower Body Power'],
      'endurance': ['Cardio Blast', 'HIIT Circuit', 'Endurance Builder'],
      'flexibility': ['Morning Yoga', 'Stretching Routine', 'Mobility Work'],
      'general_fitness': ['Full Body Workout', 'HIIT Circuit', 'Beginner Strength Training'],
    };
    
    return workoutMap[fitnessGoal] || workoutMap['general_fitness'];
  }

  private generateProgressionPlan(context: any, preferences: any): any {
    return {
      week_1_2: {
        focus: 'Form and foundation',
        intensity: 'Low to moderate',
        notes: 'Focus on learning proper form and building consistency',
      },
      week_3_4: {
        focus: 'Building endurance',
        intensity: 'Moderate',
        notes: 'Increase duration or reps by 10-15%',
      },
      week_5_6: {
        focus: 'Increasing intensity',
        intensity: 'Moderate to high',
        notes: 'Add more challenging variations or reduce rest periods',
      },
      week_7_8: {
        focus: 'Peak performance',
        intensity: 'High',
        notes: 'Push your limits while maintaining good form',
      },
    };
  }

  async createRecommendation(recommendation: AIRecommendation): Promise<void> {
    try {
      const { error } = await supabase
        .from('ai_recommendations')
        .insert(recommendation);

      if (error) throw error;

      logger.info('Recommendation created', {
        component: 'AICoachService',
        action: 'createRecommendation',
        type: recommendation.recommendation_type,
      });
    } catch (error) {
      logger.error('Failed to create recommendation', error as Error, {
        component: 'AICoachService',
        action: 'createRecommendation',
      });
    }
  }

  async getRecommendations(userId: string, unreadOnly = false): Promise<AIRecommendation[]> {
    try {
      let query = supabase
        .from('ai_recommendations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (unreadOnly) {
        query = query.eq('is_read', false);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    } catch (error) {
      logger.error('Failed to get recommendations', error as Error, {
        component: 'AICoachService',
        action: 'getRecommendations',
      });
      return [];
    }
  }

  async markRecommendationAsRead(recommendationId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('ai_recommendations')
        .update({ is_read: true })
        .eq('id', recommendationId);

      if (error) throw error;
    } catch (error) {
      logger.error('Failed to mark recommendation as read', error as Error, {
        component: 'AICoachService',
        action: 'markRecommendationAsRead',
      });
    }
  }
}

export const aiCoachService = new AICoachService();