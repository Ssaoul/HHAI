import { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from '../utils/logger';

interface RecordingEntry {
  timestamp: number;
  type: 'exercise_start' | 'exercise_end' | 'set_complete' | 'rest_start' | 'rest_end' | 'note' | 'heart_rate';
  exerciseId?: string;
  setNumber?: number;
  data?: any;
}

interface ExercisePerformance {
  exerciseId: string;
  setsCompleted: number;
  totalTime: number;
  restTime: number;
  intensity: 'low' | 'medium' | 'high';
  actualReps?: number[];
  actualWeights?: number[];
  heartRateData?: number[];
}

interface SessionRecording {
  id: string;
  workoutId: string;
  workoutName: string;
  startTime: string;
  endTime?: string;
  sessionData: {
    totalDuration: number;
    exercisesCompleted: number;
    caloriesBurned: number;
    performanceData: ExercisePerformance[];
  };
  recordingData: RecordingEntry[];
  notes?: string;
}

interface RecordingFilter {
  workoutId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  limit?: number;
  offset?: number;
}

export class WorkoutRecordingService {
  private client: SupabaseClient;

  constructor() {
    this.client = supabase;
  }

  // Save recording to database
  async saveRecording(recording: SessionRecording): Promise<void> {
    const { data: { user } } = await this.client.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    try {
      // Start transaction by saving to local storage first
      await this.saveRecordingLocally(recording);

      // Save workout session
      const { data: session, error: sessionError } = await this.client
        .from('workout_sessions')
        .insert({
          id: recording.id,
          user_id: user.id,
          workout_id: recording.workoutId,
          started_at: recording.startTime,
          completed_at: recording.endTime,
          duration_minutes: Math.ceil(recording.sessionData.totalDuration / 60),
          calories_burned: recording.sessionData.caloriesBurned,
          notes: recording.notes,
        })
        .select()
        .single();

      if (sessionError) throw sessionError;

      // Save recording data
      const { error: recordingError } = await this.client
        .from('workout_recordings')
        .insert({
          session_id: recording.id,
          recording_data: recording.recordingData,
          performance_data: recording.sessionData.performanceData,
        });

      if (recordingError) throw recordingError;

      // Save individual exercise performances for easier querying
      const performanceInserts = recording.sessionData.performanceData.map(perf => ({
        session_id: recording.id,
        exercise_id: perf.exerciseId,
        sets_completed: perf.setsCompleted,
        total_time: perf.totalTime,
        rest_time: perf.restTime,
        intensity: perf.intensity,
        actual_reps: perf.actualReps,
        actual_weights: perf.actualWeights,
        heart_rate_data: perf.heartRateData,
      }));

      if (performanceInserts.length > 0) {
        const { error: perfError } = await this.client
          .from('exercise_performances')
          .insert(performanceInserts);

        if (perfError) throw perfError;
      }

      // Remove from local storage after successful save
      await this.removeRecordingLocally(recording.id);

    } catch (error) {
      logger.error('Failed to save recording to database', error as Error, {
        component: 'WorkoutRecordingService',
        action: 'saveToDatabase',
        recordingId: recording.id
      });
      throw error;
    }
  }

  // Get recordings from database
  async getRecordings(filter: RecordingFilter = {}): Promise<SessionRecording[]> {
    const { data: { user } } = await this.client.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    let query = this.client
      .from('workout_sessions')
      .select(`
        id,
        workout_id,
        started_at,
        completed_at,
        duration_minutes,
        calories_burned,
        notes,
        workouts(name),
        workout_recordings(recording_data, performance_data)
      `)
      .eq('user_id', user.id)
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false });

    if (filter.workoutId) {
      query = query.eq('workout_id', filter.workoutId);
    }

    if (filter.dateFrom) {
      query = query.gte('completed_at', filter.dateFrom.toISOString());
    }

    if (filter.dateTo) {
      query = query.lte('completed_at', filter.dateTo.toISOString());
    }

    if (filter.limit) {
      query = query.limit(filter.limit);
    }

    if (filter.offset) {
      query = query.range(filter.offset, filter.offset + (filter.limit || 50) - 1);
    }

    const { data, error } = await query;

    if (error) throw error;

    return data?.map(session => ({
      id: session.id,
      workoutId: session.workout_id,
      workoutName: session.workouts?.name || 'Unknown Workout',
      startTime: session.started_at,
      endTime: session.completed_at,
      sessionData: {
        totalDuration: (session.duration_minutes || 0) * 60,
        exercisesCompleted: session.workout_recordings?.performance_data?.length || 0,
        caloriesBurned: session.calories_burned || 0,
        performanceData: session.workout_recordings?.performance_data || [],
      },
      recordingData: session.workout_recordings?.recording_data || [],
      notes: session.notes,
    })) || [];
  }

  // Get single recording by ID
  async getRecording(recordingId: string): Promise<SessionRecording | null> {
    const { data: { user } } = await this.client.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await this.client
      .from('workout_sessions')
      .select(`
        id,
        workout_id,
        started_at,
        completed_at,
        duration_minutes,
        calories_burned,
        notes,
        workouts(name),
        workout_recordings(recording_data, performance_data)
      `)
      .eq('id', recordingId)
      .eq('user_id', user.id)
      .single();

    if (error || !data) return null;

    return {
      id: data.id,
      workoutId: data.workout_id,
      workoutName: data.workouts?.name || 'Unknown Workout',
      startTime: data.started_at,
      endTime: data.completed_at,
      sessionData: {
        totalDuration: (data.duration_minutes || 0) * 60,
        exercisesCompleted: data.workout_recordings?.performance_data?.length || 0,
        caloriesBurned: data.calories_burned || 0,
        performanceData: data.workout_recordings?.performance_data || [],
      },
      recordingData: data.workout_recordings?.recording_data || [],
      notes: data.notes,
    };
  }

  // Delete recording
  async deleteRecording(recordingId: string): Promise<void> {
    const { data: { user } } = await this.client.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // Delete in order due to foreign key constraints
    await this.client
      .from('exercise_performances')
      .delete()
      .eq('session_id', recordingId);

    await this.client
      .from('workout_recordings')
      .delete()
      .eq('session_id', recordingId);

    const { error } = await this.client
      .from('workout_sessions')
      .delete()
      .eq('id', recordingId)
      .eq('user_id', user.id);

    if (error) throw error;
  }

  // Get workout statistics
  async getWorkoutStatistics(workoutId: string): Promise<{
    totalSessions: number;
    averageDuration: number;
    bestTime: number;
    totalCalories: number;
    progressData: Array<{ date: string; duration: number; calories: number }>;
  }> {
    const { data: { user } } = await this.client.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await this.client
      .from('workout_sessions')
      .select('duration_minutes, calories_burned, completed_at')
      .eq('user_id', user.id)
      .eq('workout_id', workoutId)
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: true });

    if (error) throw error;

    if (!data || data.length === 0) {
      return {
        totalSessions: 0,
        averageDuration: 0,
        bestTime: 0,
        totalCalories: 0,
        progressData: [],
      };
    }

    const totalSessions = data.length;
    const totalDuration = data.reduce((sum, session) => sum + (session.duration_minutes || 0), 0);
    const averageDuration = totalDuration / totalSessions;
    const bestTime = Math.min(...data.map(session => session.duration_minutes || Infinity));
    const totalCalories = data.reduce((sum, session) => sum + (session.calories_burned || 0), 0);
    
    const progressData = data.map(session => ({
      date: new Date(session.completed_at).toISOString().split('T')[0],
      duration: session.duration_minutes || 0,
      calories: session.calories_burned || 0,
    }));

    return {
      totalSessions,
      averageDuration,
      bestTime: bestTime === Infinity ? 0 : bestTime,
      totalCalories,
      progressData,
    };
  }

  // Get exercise performance trends
  async getExercisePerformanceTrends(exerciseId: string, limit: number = 10): Promise<{
    averageReps: number[];
    averageWeights: number[];
    intensityTrend: string[];
    dates: string[];
  }> {
    const { data: { user } } = await this.client.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await this.client
      .from('exercise_performances')
      .select(`
        actual_reps,
        actual_weights,
        intensity,
        workout_sessions!inner(completed_at, user_id)
      `)
      .eq('exercise_id', exerciseId)
      .eq('workout_sessions.user_id', user.id)
      .not('workout_sessions.completed_at', 'is', null)
      .order('workout_sessions.completed_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    if (!data || data.length === 0) {
      return {
        averageReps: [],
        averageWeights: [],
        intensityTrend: [],
        dates: [],
      };
    }

    const averageReps = data.map(perf => {
      const reps = perf.actual_reps || [];
      return reps.reduce((sum: number, rep: number) => sum + rep, 0) / (reps.length || 1);
    });

    const averageWeights = data.map(perf => {
      const weights = perf.actual_weights || [];
      return weights.reduce((sum: number, weight: number) => sum + weight, 0) / (weights.length || 1);
    });

    const intensityTrend = data.map(perf => perf.intensity);
    const dates = data.map(perf => new Date(perf.workout_sessions.completed_at).toISOString().split('T')[0]);

    return {
      averageReps: averageReps.reverse(),
      averageWeights: averageWeights.reverse(),
      intensityTrend: intensityTrend.reverse(),
      dates: dates.reverse(),
    };
  }

  // Local storage methods for offline capability
  private async saveRecordingLocally(recording: SessionRecording): Promise<void> {
    try {
      const key = `recording_${recording.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(recording));
      
      // Update index
      const index = await this.getLocalRecordingsIndex();
      index.push(recording.id);
      await AsyncStorage.setItem('recordings_index', JSON.stringify(index));
    } catch (error) {
      logger.error('Failed to save recording locally', error as Error, {
        component: 'WorkoutRecordingService',
        action: 'saveLocally',
        recordingId: recording.id
      });
    }
  }

  private async removeRecordingLocally(recordingId: string): Promise<void> {
    try {
      const key = `recording_${recordingId}`;
      await AsyncStorage.removeItem(key);
      
      // Update index
      const index = await this.getLocalRecordingsIndex();
      const updatedIndex = index.filter(id => id !== recordingId);
      await AsyncStorage.setItem('recordings_index', JSON.stringify(updatedIndex));
    } catch (error) {
      logger.error('Failed to remove local recording', error as Error, {
        component: 'WorkoutRecordingService',
        action: 'removeLocalRecording'
      });
    }
  }

  private async getLocalRecordingsIndex(): Promise<string[]> {
    try {
      const index = await AsyncStorage.getItem('recordings_index');
      return index ? JSON.parse(index) : [];
    } catch (error) {
      logger.error('Failed to get local recordings index', error as Error, {
        component: 'WorkoutRecordingService',
        action: 'getLocalRecordingsIndex'
      });
      return [];
    }
  }

  async getLocalRecordings(): Promise<SessionRecording[]> {
    try {
      const index = await this.getLocalRecordingsIndex();
      const recordings: SessionRecording[] = [];
      
      for (const recordingId of index) {
        const key = `recording_${recordingId}`;
        const recordingData = await AsyncStorage.getItem(key);
        if (recordingData) {
          recordings.push(JSON.parse(recordingData));
        }
      }
      
      return recordings.sort((a, b) => 
        new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
      );
    } catch (error) {
      logger.error('Failed to get local recordings', error as Error, {
        component: 'WorkoutRecordingService',
        action: 'getLocalRecordings'
      });
      return [];
    }
  }

  // Sync local recordings to database
  async syncLocalRecordings(): Promise<void> {
    const localRecordings = await this.getLocalRecordings();
    
    for (const recording of localRecordings) {
      try {
        await this.saveRecording(recording);
        logger.info(`Recording synced successfully`, {
          component: 'WorkoutRecordingService',
          action: 'syncRecording',
          recordingId: recording.id
        });
      } catch (error) {
        logger.error(`Failed to sync recording`, error as Error, {
          component: 'WorkoutRecordingService',
          action: 'syncRecording',
          recordingId: recording.id
        });
      }
    }
  }

  // Compare recordings
  async compareRecordings(recordingIds: string[]): Promise<{
    recordings: SessionRecording[];
    comparison: {
      duration: number[];
      calories: number[];
      averageIntensity: string[];
      exerciseCount: number[];
    };
  }> {
    const recordings = await Promise.all(
      recordingIds.map(id => this.getRecording(id))
    );
    
    const validRecordings = recordings.filter(r => r !== null) as SessionRecording[];
    
    const comparison = {
      duration: validRecordings.map(r => r.sessionData.totalDuration),
      calories: validRecordings.map(r => r.sessionData.caloriesBurned),
      averageIntensity: validRecordings.map(r => {
        const intensities = r.sessionData.performanceData.map(p => p.intensity);
        const intensityScores = intensities.map(i => i === 'high' ? 3 : i === 'medium' ? 2 : 1);
        const avgScore = intensityScores.reduce((a, b) => a + b, 0) / intensityScores.length;
        return avgScore > 2.5 ? 'high' : avgScore > 1.5 ? 'medium' : 'low';
      }),
      exerciseCount: validRecordings.map(r => r.sessionData.exercisesCompleted),
    };
    
    return {
      recordings: validRecordings,
      comparison,
    };
  }
}

export const workoutRecordingService = new WorkoutRecordingService();