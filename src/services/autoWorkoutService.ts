/**
 * Auto Workout Service - Self-Mode Exercise Tracking
 * Provides automatic rep counting, form analysis, and intelligent workout progression
 */

import { logger } from '../utils/logger';
import { mediaPipeService, ExerciseAnalysis } from './MediaPipeService';
import { workoutService, ExercisePerformance } from './workoutService';
import { authService } from './authService';

export interface AutoWorkoutSession {
  id: string;
  exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift';
  targetReps?: number;
  targetDuration?: number;
  autoMode: boolean;
  startTime: Date;
  endTime?: Date;
  status: 'active' | 'paused' | 'completed';
  analytics: {
    totalReps: number;
    averageFormScore: number;
    bestFormScore: number;
    worstFormScore: number;
    timePerRep: number;
    restTime: number;
    formFeedback: string[];
    poseAccuracy: number;
    improvements: string[];
  };
}

export interface RealTimeFeedback {
  type: 'form' | 'pace' | 'rest' | 'encouragement' | 'warning';
  message: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  duration: number;
  audioEnabled: boolean;
  vibrationEnabled: boolean;
}

export interface SmartRepCounter {
  currentRep: number;
  targetReps: number;
  phase: 'ready' | 'down' | 'up' | 'hold' | 'rest' | 'complete';
  confidence: number;
  lastRepTimestamp: number;
  repDurations: number[];
  formScores: number[];
  isValidRep: boolean;
  predictionAccuracy: number;
}

class AutoWorkoutService {
  private currentSession: AutoWorkoutSession | null = null;
  private repCounter: SmartRepCounter | null = null;
  private feedbackQueue: RealTimeFeedback[] = [];
  private analysisHistory: ExerciseAnalysis[] = [];
  private restTimer: NodeJS.Timeout | null = null;
  private voiceGuidanceEnabled = true;
  private adaptiveCoaching = true;
  
  // Audio feedback phrases
  private audioFeedback = {
    encouragement: [
      "Great form! Keep it up!",
      "You're doing amazing!",
      "Perfect technique!",
      "Strong rep! Keep going!",
      "Excellent control!"
    ],
    formCorrection: [
      "Watch your form",
      "Slow down, focus on technique",
      "Keep your core engaged",
      "Maintain proper alignment",
      "Control the movement"
    ],
    pacing: [
      "Slow down for better form",
      "Speed up, you've got this",
      "Find your rhythm",
      "Maintain steady pace",
      "Perfect timing"
    ],
    milestones: [
      "Halfway there!",
      "Quarter remaining!",
      "Final push!",
      "You're almost done!",
      "Last few reps!"
    ]
  };

  /**
   * Start a new auto workout session
   */
  async startAutoSession(
    exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift',
    targetReps: number = 10,
    targetDuration?: number
  ): Promise<AutoWorkoutSession> {
    try {
      const user = await authService.getCurrentUser();
      if (!user) throw new Error('User not authenticated');

      // Initialize MediaPipe
      await mediaPipeService.initialize();
      mediaPipeService.startExercise(exerciseType);

      // Create session
      this.currentSession = {
        id: `auto-${Date.now()}`,
        exerciseType,
        targetReps,
        targetDuration,
        autoMode: true,
        startTime: new Date(),
        status: 'active',
        analytics: {
          totalReps: 0,
          averageFormScore: 0,
          bestFormScore: 0,
          worstFormScore: 100,
          timePerRep: 0,
          restTime: 0,
          formFeedback: [],
          poseAccuracy: 0,
          improvements: [],
        }
      };

      // Initialize smart rep counter
      this.repCounter = {
        currentRep: 0,
        targetReps,
        phase: 'ready',
        confidence: 0,
        lastRepTimestamp: Date.now(),
        repDurations: [],
        formScores: [],
        isValidRep: false,
        predictionAccuracy: 0.9,
      };

      logger.info('Auto workout session started', {
        component: 'AutoWorkoutService',
        sessionId: this.currentSession.id,
        exerciseType,
        targetReps,
      });

      return this.currentSession;
    } catch (error) {
      logger.error('Failed to start auto workout session', error as Error);
      throw error;
    }
  }

  /**
   * Process pose data and provide intelligent feedback
   */
  processPoseData(poseResult: any): {
    analysis: ExerciseAnalysis | null;
    feedback: RealTimeFeedback[];
    repUpdate: SmartRepCounter | null;
  } {
    if (!this.currentSession || !this.repCounter) {
      return { analysis: null, feedback: [], repUpdate: null };
    }

    try {
      // Analyze pose with MediaPipe
      const analysis = mediaPipeService.analyzePose(poseResult);
      if (!analysis) {
        return { analysis: null, feedback: [], repUpdate: null };
      }

      // Update analysis history
      this.analysisHistory.push(analysis);
      if (this.analysisHistory.length > 100) {
        this.analysisHistory.shift(); // Keep last 100 analyses
      }

      // Smart rep counting
      this.updateSmartRepCounter(analysis);

      // Generate real-time feedback
      const feedback = this.generateRealTimeFeedback(analysis);

      // Update session analytics
      this.updateSessionAnalytics(analysis);

      return {
        analysis,
        feedback,
        repUpdate: { ...this.repCounter }
      };
    } catch (error) {
      logger.error('Error processing pose data', error as Error);
      return { analysis: null, feedback: [], repUpdate: null };
    }
  }

  /**
   * Smart rep counting with validation
   */
  private updateSmartRepCounter(analysis: ExerciseAnalysis): void {
    if (!this.repCounter || !this.currentSession) return;

    const previousPhase = this.repCounter.phase;
    const currentTime = Date.now();

    // Update phase
    this.repCounter.phase = analysis.phase as any;

    // Detect valid rep completion
    if (this.isValidRepCompleted(analysis, previousPhase)) {
      const repDuration = currentTime - this.repCounter.lastRepTimestamp;
      
      this.repCounter.currentRep = analysis.repCount;
      this.repCounter.repDurations.push(repDuration);
      this.repCounter.formScores.push(analysis.formScore);
      this.repCounter.lastRepTimestamp = currentTime;
      this.repCounter.isValidRep = analysis.formScore >= 60; // Minimum form threshold

      // Add encouraging feedback for good reps
      if (analysis.formScore >= 80) {
        this.addFeedback({
          type: 'encouragement',
          message: this.getRandomMessage('encouragement'),
          priority: 'medium',
          duration: 2000,
          audioEnabled: this.voiceGuidanceEnabled,
          vibrationEnabled: true,
        });
      }

      // Check for milestones
      this.checkMilestones();
    }

    // Update confidence based on pose quality
    this.repCounter.confidence = this.calculateConfidence(analysis);
  }

  /**
   * Determine if a valid rep was completed
   */
  private isValidRepCompleted(analysis: ExerciseAnalysis, previousPhase: string): boolean {
    // Rep completed when transitioning from 'down' to 'up' or reaching target for timed exercises
    if (analysis.exerciseType === 'plank') {
      // For plank, count time-based "reps" (every 10 seconds)
      return analysis.repCount > (this.repCounter?.currentRep || 0);
    }
    
    return (
      analysis.repCount > (this.repCounter?.currentRep || 0) &&
      previousPhase === 'down' &&
      analysis.phase === 'up' &&
      analysis.formScore >= 50 // Minimum form threshold
    );
  }

  /**
   * Calculate confidence score for rep detection
   */
  private calculateConfidence(analysis: ExerciseAnalysis): number {
    const factors = {
      formScore: analysis.formScore / 100 * 0.4,
      phaseConsistency: this.calculatePhaseConsistency() * 0.3,
      temporalConsistency: this.calculateTemporalConsistency() * 0.2,
      historicalAccuracy: this.repCounter?.predictionAccuracy || 0.9 * 0.1,
    };

    return Math.min(1.0, Object.values(factors).reduce((sum, val) => sum + val, 0));
  }

  /**
   * Generate intelligent real-time feedback
   */
  private generateRealTimeFeedback(analysis: ExerciseAnalysis): RealTimeFeedback[] {
    const feedback: RealTimeFeedback[] = [];

    // Form feedback
    if (analysis.formScore < 60) {
      feedback.push({
        type: 'form',
        message: `Form Score: ${Math.round(analysis.formScore)}% - ${analysis.feedback[0] || 'Focus on technique'}`,
        priority: 'high',
        duration: 3000,
        audioEnabled: this.voiceGuidanceEnabled,
        vibrationEnabled: true,
      });
    }

    // Pace feedback
    const averageRepTime = this.calculateAverageRepTime();
    const currentRepTime = this.getCurrentRepTime();
    
    if (currentRepTime > averageRepTime * 1.5) {
      feedback.push({
        type: 'pace',
        message: 'Speed up - maintain steady rhythm',
        priority: 'medium',
        duration: 2000,
        audioEnabled: this.voiceGuidanceEnabled,
        vibrationEnabled: false,
      });
    } else if (currentRepTime < averageRepTime * 0.7) {
      feedback.push({
        type: 'pace',
        message: 'Slow down - control the movement',
        priority: 'medium',
        duration: 2000,
        audioEnabled: this.voiceGuidanceEnabled,
        vibrationEnabled: false,
      });
    }

    // Adaptive coaching
    if (this.adaptiveCoaching) {
      const adaptiveFeedback = this.generateAdaptiveFeedback(analysis);
      feedback.push(...adaptiveFeedback);
    }

    return feedback;
  }

  /**
   * Generate adaptive coaching feedback
   */
  private generateAdaptiveFeedback(analysis: ExerciseAnalysis): RealTimeFeedback[] {
    const feedback: RealTimeFeedback[] = [];
    
    if (!this.repCounter) return feedback;

    // Analyze user's performance patterns
    const recentFormScores = this.repCounter.formScores.slice(-5);
    const averageFormScore = recentFormScores.reduce((sum, score) => sum + score, 0) / recentFormScores.length;

    // If form is declining, suggest rest
    if (recentFormScores.length >= 3 && averageFormScore < 70) {
      feedback.push({
        type: 'rest',
        message: 'Consider taking a short break to maintain form',
        priority: 'medium',
        duration: 5000,
        audioEnabled: this.voiceGuidanceEnabled,
        vibrationEnabled: true,
      });
    }

    // Provide exercise-specific tips
    const exerciseTips = this.getExerciseSpecificTips(analysis);
    if (exerciseTips) {
      feedback.push(exerciseTips);
    }

    return feedback;
  }

  /**
   * Get exercise-specific improvement tips
   */
  private getExerciseSpecificTips(analysis: ExerciseAnalysis): RealTimeFeedback | null {
    if (!analysis.angles) return null;

    switch (analysis.exerciseType) {
      case 'pushup':
        if (analysis.angles.average > 120) {
          return {
            type: 'form',
            message: 'Lower your chest closer to the ground',
            priority: 'medium',
            duration: 3000,
            audioEnabled: this.voiceGuidanceEnabled,
            vibrationEnabled: false,
          };
        }
        break;
      
      case 'squat':
        if (analysis.angles.average > 110) {
          return {
            type: 'form',
            message: 'Squat deeper - hips below knees',
            priority: 'medium',
            duration: 3000,
            audioEnabled: this.voiceGuidanceEnabled,
            vibrationEnabled: false,
          };
        }
        break;
      
      case 'plank':
        if (analysis.angles.holdDuration && analysis.angles.holdDuration > 30000) {
          return {
            type: 'encouragement',
            message: 'Amazing hold! Keep that strong position',
            priority: 'low',
            duration: 2000,
            audioEnabled: this.voiceGuidanceEnabled,
            vibrationEnabled: false,
          };
        }
        break;
    }

    return null;
  }

  /**
   * Check for milestone achievements
   */
  private checkMilestones(): void {
    if (!this.repCounter || !this.currentSession) return;

    const progress = this.repCounter.currentRep / this.repCounter.targetReps;
    const milestoneMessages = this.audioFeedback.milestones;

    if (progress >= 0.5 && progress < 0.6) {
      this.addFeedback({
        type: 'encouragement',
        message: milestoneMessages[0], // "Halfway there!"
        priority: 'medium',
        duration: 2000,
        audioEnabled: this.voiceGuidanceEnabled,
        vibrationEnabled: true,
      });
    } else if (progress >= 0.75 && progress < 0.85) {
      this.addFeedback({
        type: 'encouragement',
        message: milestoneMessages[1], // "Quarter remaining!"
        priority: 'medium',
        duration: 2000,
        audioEnabled: this.voiceGuidanceEnabled,
        vibrationEnabled: true,
      });
    } else if (progress >= 0.9 && progress < 1.0) {
      this.addFeedback({
        type: 'encouragement',
        message: milestoneMessages[2], // "Final push!"
        priority: 'high',
        duration: 3000,
        audioEnabled: this.voiceGuidanceEnabled,
        vibrationEnabled: true,
      });
    }
  }

  /**
   * Add feedback to queue
   */
  private addFeedback(feedback: RealTimeFeedback): void {
    this.feedbackQueue.push(feedback);
  }

  /**
   * Get and clear feedback queue
   */
  getFeedbackQueue(): RealTimeFeedback[] {
    const feedback = [...this.feedbackQueue];
    this.feedbackQueue = [];
    return feedback;
  }

  /**
   * Complete the current auto workout session
   */
  async completeSession(): Promise<AutoWorkoutSession | null> {
    if (!this.currentSession || !this.repCounter) return null;

    try {
      // Stop MediaPipe analysis
      mediaPipeService.stopExercise();

      // Finalize analytics
      this.currentSession.endTime = new Date();
      this.currentSession.status = 'completed';
      this.currentSession.analytics.totalReps = this.repCounter.currentRep;
      this.currentSession.analytics.averageFormScore = this.calculateAverageFormScore();
      this.currentSession.analytics.timePerRep = this.calculateAverageRepTime();
      this.currentSession.analytics.poseAccuracy = this.repCounter.confidence;

      // Save session to database
      const user = await authService.getCurrentUser();
      if (user) {
        const sessionData = await workoutService.startWorkoutSession('auto-workout', user.id);
        if (sessionData) {
          await workoutService.completeWorkoutSession(sessionData.id!, {
            duration_minutes: Math.floor((this.currentSession.endTime.getTime() - this.currentSession.startTime.getTime()) / 60000),
            calories_burned: this.estimateCaloriesBurned(),
            notes: `Auto mode: ${this.currentSession.analytics.totalReps} reps, ${Math.round(this.currentSession.analytics.averageFormScore)}% avg form`,
            pose_accuracy_avg: this.currentSession.analytics.poseAccuracy,
          });
        }
      }

      logger.info('Auto workout session completed', {
        component: 'AutoWorkoutService',
        sessionId: this.currentSession.id,
        totalReps: this.currentSession.analytics.totalReps,
        averageFormScore: this.currentSession.analytics.averageFormScore,
      });

      const completedSession = { ...this.currentSession };
      this.currentSession = null;
      this.repCounter = null;
      this.analysisHistory = [];

      return completedSession;
    } catch (error) {
      logger.error('Error completing auto workout session', error as Error);
      return null;
    }
  }

  /**
   * Pause/Resume session
   */
  pauseSession(): boolean {
    if (!this.currentSession) return false;
    this.currentSession.status = 'paused';
    return true;
  }

  resumeSession(): boolean {
    if (!this.currentSession) return false;
    this.currentSession.status = 'active';
    return true;
  }

  /**
   * Get current session status
   */
  getCurrentSession(): AutoWorkoutSession | null {
    return this.currentSession;
  }

  /**
   * Get current rep counter
   */
  getCurrentRepCounter(): SmartRepCounter | null {
    return this.repCounter;
  }

  /**
   * Settings
   */
  setVoiceGuidance(enabled: boolean): void {
    this.voiceGuidanceEnabled = enabled;
  }

  setAdaptiveCoaching(enabled: boolean): void {
    this.adaptiveCoaching = enabled;
  }

  // Helper methods
  private calculatePhaseConsistency(): number {
    // Analyze phase transitions for consistency
    const recentAnalyses = this.analysisHistory.slice(-10);
    if (recentAnalyses.length < 3) return 0.8;

    let validTransitions = 0;
    let totalTransitions = 0;

    for (let i = 1; i < recentAnalyses.length; i++) {
      const prevPhase = recentAnalyses[i - 1].phase;
      const currentPhase = recentAnalyses[i].phase;
      
      totalTransitions++;
      if (this.isValidPhaseTransition(prevPhase, currentPhase)) {
        validTransitions++;
      }
    }

    return totalTransitions > 0 ? validTransitions / totalTransitions : 0.8;
  }

  private isValidPhaseTransition(from: string, to: string): boolean {
    const validTransitions = {
      'ready': ['down', 'ready'],
      'down': ['up', 'down'],
      'up': ['ready', 'down', 'complete'],
      'hold': ['complete', 'hold'],
      'complete': ['ready', 'complete']
    };

    return validTransitions[from]?.includes(to) || false;
  }

  private calculateTemporalConsistency(): number {
    if (!this.repCounter || this.repCounter.repDurations.length < 2) return 0.8;

    const durations = this.repCounter.repDurations.slice(-5);
    const average = durations.reduce((sum, d) => sum + d, 0) / durations.length;
    const variance = durations.reduce((sum, d) => sum + Math.pow(d - average, 2), 0) / durations.length;
    const standardDeviation = Math.sqrt(variance);

    // Lower deviation = higher consistency
    return Math.max(0, 1 - (standardDeviation / average));
  }

  private calculateAverageFormScore(): number {
    const formScores = this.analysisHistory.map(a => a.formScore);
    return formScores.length > 0 ? formScores.reduce((sum, score) => sum + score, 0) / formScores.length : 0;
  }

  private calculateAverageRepTime(): number {
    if (!this.repCounter || this.repCounter.repDurations.length === 0) return 3000; // Default 3 seconds
    return this.repCounter.repDurations.reduce((sum, duration) => sum + duration, 0) / this.repCounter.repDurations.length;
  }

  private getCurrentRepTime(): number {
    if (!this.repCounter) return 0;
    return Date.now() - this.repCounter.lastRepTimestamp;
  }

  private estimateCaloriesBurned(): number {
    if (!this.currentSession) return 0;
    
    const exerciseCaloriesPerRep = {
      pushup: 0.5,
      squat: 0.6,
      plank: 1.2, // per 10 seconds
      deadlift: 0.8,
    };

    return Math.round(this.currentSession.analytics.totalReps * exerciseCaloriesPerRep[this.currentSession.exerciseType]);
  }

  private updateSessionAnalytics(analysis: ExerciseAnalysis): void {
    if (!this.currentSession) return;

    const analytics = this.currentSession.analytics;
    analytics.bestFormScore = Math.max(analytics.bestFormScore, analysis.formScore);
    analytics.worstFormScore = Math.min(analytics.worstFormScore, analysis.formScore);
    
    // Add unique form feedback
    analysis.feedback.forEach(feedback => {
      if (!analytics.formFeedback.includes(feedback)) {
        analytics.formFeedback.push(feedback);
      }
    });
  }

  private getRandomMessage(type: keyof typeof this.audioFeedback): string {
    const messages = this.audioFeedback[type];
    return messages[Math.floor(Math.random() * messages.length)];
  }
}

export const autoWorkoutService = new AutoWorkoutService();