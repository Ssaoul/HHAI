/**
 * MediaPipe Exercise Analysis Service
 * Provides real-time pose detection and exercise form analysis
 */

import { logger } from '../utils/logger';

// MediaPipe Pose Detection Results
export interface PoseLandmarks {
  x: number;
  y: number;
  z: number;
  visibility: number;
}

export interface PoseDetectionResult {
  landmarks: PoseLandmarks[];
  timestamp: number;
}

// Simple pose result interface for fallback
interface SimplePoseResult {
  keypoints: Array<{x: number; y: number; confidence: number}>;
  timestamp: number;
}

// Convert SimplePoseResult to PoseDetectionResult
function convertSimplePoseResult(simplePose: SimplePoseResult): PoseDetectionResult {
  return {
    landmarks: simplePose.keypoints.map(kp => ({
      x: kp.x,
      y: kp.y,
      z: 0, // Simple implementation doesn't provide z
      visibility: kp.confidence,
    })),
    timestamp: simplePose.timestamp,
  };
}

// Exercise Analysis Results
export interface ExerciseAnalysis {
  exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift';
  repCount: number;
  formScore: number; // 0-100
  phase: 'ready' | 'down' | 'up' | 'hold' | 'complete';
  feedback: string[];
  angles: {
    [key: string]: number;
  };
}

// Angle calculation utilities
class AngleCalculator {
  static calculateAngle(a: PoseLandmarks, b: PoseLandmarks, c: PoseLandmarks): number {
    const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
    let angle = Math.abs(radians * 180.0 / Math.PI);
    if (angle > 180.0) {
      angle = 360 - angle;
    }
    return angle;
  }

  static calculateDistance(a: PoseLandmarks, b: PoseLandmarks): number {
    return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
  }
}

// Exercise-specific analyzers
abstract class ExerciseAnalyzer {
  protected repCount: number = 0;
  protected phase: ExerciseAnalysis['phase'] = 'ready';
  protected formIssues: string[] = [];

  abstract analyze(pose: PoseDetectionResult): ExerciseAnalysis;
  
  protected resetFormIssues(): void {
    this.formIssues = [];
  }
}

class PushupAnalyzer extends ExerciseAnalyzer {
  private isDown: boolean = false;
  private minElbowAngle: number = 180;

  analyze(pose: PoseDetectionResult): ExerciseAnalysis {
    this.resetFormIssues();
    
    const landmarks = pose.landmarks;
    
    // Key landmarks for pushup analysis
    const leftShoulder = landmarks[11];  // Left shoulder
    const rightShoulder = landmarks[12]; // Right shoulder
    const leftElbow = landmarks[13];     // Left elbow
    const rightElbow = landmarks[14];    // Right elbow
    const leftWrist = landmarks[15];     // Left wrist
    const rightWrist = landmarks[16];    // Right wrist
    const leftHip = landmarks[23];       // Left hip
    const rightHip = landmarks[24];      // Right hip

    // Calculate arm angles
    const leftElbowAngle = AngleCalculator.calculateAngle(leftShoulder, leftElbow, leftWrist);
    const rightElbowAngle = AngleCalculator.calculateAngle(rightShoulder, rightElbow, rightWrist);
    const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;

    // Calculate body alignment (shoulder to hip)
    const leftBodyAngle = Math.abs(leftShoulder.y - leftHip.y);
    const rightBodyAngle = Math.abs(rightShoulder.y - rightHip.y);
    const bodyAlignment = Math.abs(leftBodyAngle - rightBodyAngle);

    // Rep counting logic
    if (avgElbowAngle < 90 && !this.isDown) {
      this.isDown = true;
      this.phase = 'down';
      this.minElbowAngle = avgElbowAngle;
    } else if (avgElbowAngle > 160 && this.isDown) {
      this.isDown = false;
      this.phase = 'up';
      this.repCount++;
    }

    // Form analysis
    let formScore = 100;

    // Check elbow angle depth
    if (this.minElbowAngle > 90) {
      this.formIssues.push('Go deeper - bend elbows to 90 degrees');
      formScore -= 20;
    }

    // Check body alignment
    if (bodyAlignment > 0.1) {
      this.formIssues.push('Keep your body straight');
      formScore -= 15;
    }

    // Check hand position (should be shoulder-width apart)
    const handDistance = AngleCalculator.calculateDistance(leftWrist, rightWrist);
    const shoulderDistance = AngleCalculator.calculateDistance(leftShoulder, rightShoulder);
    if (Math.abs(handDistance - shoulderDistance) > 0.1) {
      this.formIssues.push('Adjust hand positioning to shoulder-width');
      formScore -= 10;
    }

    if (this.isDown) {
      this.minElbowAngle = Math.min(this.minElbowAngle, avgElbowAngle);
    } else {
      this.minElbowAngle = 180;
    }

    return {
      exerciseType: 'pushup',
      repCount: this.repCount,
      formScore: Math.max(0, formScore),
      phase: this.phase,
      feedback: this.formIssues,
      angles: {
        leftElbow: leftElbowAngle,
        rightElbow: rightElbowAngle,
        average: avgElbowAngle
      }
    };
  }
}

class SquatAnalyzer extends ExerciseAnalyzer {
  private isDown: boolean = false;
  private minKneeAngle: number = 180;

  analyze(pose: PoseDetectionResult): ExerciseAnalysis {
    this.resetFormIssues();
    
    const landmarks = pose.landmarks;
    
    // Key landmarks for squat analysis
    const leftHip = landmarks[23];       // Left hip
    const rightHip = landmarks[24];      // Right hip
    const leftKnee = landmarks[25];      // Left knee
    const rightKnee = landmarks[26];     // Right knee
    const leftAnkle = landmarks[27];     // Left ankle
    const rightAnkle = landmarks[28];    // Right ankle

    // Calculate knee angles
    const leftKneeAngle = AngleCalculator.calculateAngle(leftHip, leftKnee, leftAnkle);
    const rightKneeAngle = AngleCalculator.calculateAngle(rightHip, rightKnee, rightAnkle);
    const avgKneeAngle = (leftKneeAngle + rightKneeAngle) / 2;

    // Calculate hip depth
    const hipHeight = (leftHip.y + rightHip.y) / 2;
    const kneeHeight = (leftKnee.y + rightKnee.y) / 2;

    // Rep counting logic
    if (avgKneeAngle < 100 && !this.isDown) {
      this.isDown = true;
      this.phase = 'down';
      this.minKneeAngle = avgKneeAngle;
    } else if (avgKneeAngle > 160 && this.isDown) {
      this.isDown = false;
      this.phase = 'up';
      this.repCount++;
    }

    // Form analysis
    let formScore = 100;

    // Check squat depth
    if (hipHeight < kneeHeight && this.isDown) {
      // Good depth - hips below knees
    } else if (this.isDown) {
      this.formIssues.push('Go deeper - hips should go below knees');
      formScore -= 25;
    }

    // Check knee alignment (shouldn't cave inward)
    const kneeDistance = AngleCalculator.calculateDistance(leftKnee, rightKnee);
    const ankleDistance = AngleCalculator.calculateDistance(leftAnkle, rightAnkle);
    if (kneeDistance < ankleDistance * 0.8) {
      this.formIssues.push('Keep knees aligned with toes');
      formScore -= 20;
    }

    // Check back posture (shoulders over hips)
    const shoulderCenter = {
      x: (landmarks[11].x + landmarks[12].x) / 2,
      y: (landmarks[11].y + landmarks[12].y) / 2,
      z: 0,
      visibility: 1
    };
    const hipCenter = { x: (leftHip.x + rightHip.x) / 2, y: hipHeight, z: 0, visibility: 1 };
    
    if (Math.abs(shoulderCenter.x - hipCenter.x) > 0.1) {
      this.formIssues.push('Keep chest up and back straight');
      formScore -= 15;
    }

    if (this.isDown) {
      this.minKneeAngle = Math.min(this.minKneeAngle, avgKneeAngle);
    } else {
      this.minKneeAngle = 180;
    }

    return {
      exerciseType: 'squat',
      repCount: this.repCount,
      formScore: Math.max(0, formScore),
      phase: this.phase,
      feedback: this.formIssues,
      angles: {
        leftKnee: leftKneeAngle,
        rightKnee: rightKneeAngle,
        average: avgKneeAngle
      }
    };
  }
}

class PlankAnalyzer extends ExerciseAnalyzer {
  private startTime: number = 0;
  private holdDuration: number = 0;

  analyze(pose: PoseDetectionResult): ExerciseAnalysis {
    this.resetFormIssues();
    
    const landmarks = pose.landmarks;
    
    // Key landmarks for plank analysis
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const leftElbow = landmarks[13];
    const rightElbow = landmarks[14];
    const leftHip = landmarks[23];
    const rightHip = landmarks[24];
    const leftAnkle = landmarks[27];
    const rightAnkle = landmarks[28];

    // Calculate body line (shoulder to ankle)
    const leftBodyLine = Math.abs((leftShoulder.y - leftAnkle.y) / (leftShoulder.x - leftAnkle.x));
    const rightBodyLine = Math.abs((rightShoulder.y - rightAnkle.y) / (rightShoulder.x - rightAnkle.x));
    
    // Check if in plank position
    const isInPlankPosition = 
      leftElbow.y > leftShoulder.y && // Elbows below shoulders
      rightElbow.y > rightShoulder.y &&
      Math.abs(leftHip.y - rightHip.y) < 0.05; // Hips level

    if (isInPlankPosition) {
      if (this.startTime === 0) {
        this.startTime = pose.timestamp;
        this.phase = 'hold';
      }
      this.holdDuration = pose.timestamp - this.startTime;
    } else {
      if (this.startTime > 0) {
        this.phase = 'complete';
        this.repCount = Math.floor(this.holdDuration / 1000); // Convert to seconds
      }
    }

    // Form analysis
    let formScore = 100;

    if (isInPlankPosition) {
      // Check hip alignment (no sagging or piking)
      const hipHeight = (leftHip.y + rightHip.y) / 2;
      const shoulderHeight = (leftShoulder.y + rightShoulder.y) / 2;
      const hipShouderDiff = Math.abs(hipHeight - shoulderHeight);
      
      if (hipShouderDiff > 0.1) {
        this.formIssues.push('Keep hips in line with shoulders');
        formScore -= 20;
      }

      // Check elbow position (directly under shoulders)
      const leftElbowAlignment = Math.abs(leftElbow.x - leftShoulder.x);
      const rightElbowAlignment = Math.abs(rightElbow.x - rightShoulder.x);
      
      if (leftElbowAlignment > 0.05 || rightElbowAlignment > 0.05) {
        this.formIssues.push('Keep elbows directly under shoulders');
        formScore -= 15;
      }
    }

    return {
      exerciseType: 'plank',
      repCount: Math.floor(this.holdDuration / 1000), // Duration in seconds
      formScore: Math.max(0, formScore),
      phase: this.phase,
      feedback: this.formIssues,
      angles: {
        holdDuration: this.holdDuration,
        leftBodyLine: leftBodyLine,
        rightBodyLine: rightBodyLine
      }
    };
  }
}

class DeadliftAnalyzer extends ExerciseAnalyzer {
  private isDown: boolean = false;
  private minHipAngle: number = 180;

  analyze(pose: PoseDetectionResult): ExerciseAnalysis {
    this.resetFormIssues();
    
    const landmarks = pose.landmarks;
    
    // Key landmarks for deadlift analysis
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const leftHip = landmarks[23];
    const rightHip = landmarks[24];
    const leftKnee = landmarks[25];
    const rightKnee = landmarks[26];

    // Calculate hip angle (torso to thigh)
    const shoulderCenter = { x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2, z: 0, visibility: 1 };
    const hipCenter = { x: (leftHip.x + rightHip.x) / 2, y: (leftHip.y + rightHip.y) / 2, z: 0, visibility: 1 };
    const kneeCenter = { x: (leftKnee.x + rightKnee.x) / 2, y: (leftKnee.y + rightKnee.y) / 2, z: 0, visibility: 1 };

    const hipAngle = AngleCalculator.calculateAngle(shoulderCenter, hipCenter, kneeCenter);

    // Rep counting logic
    if (hipAngle < 120 && !this.isDown) {
      this.isDown = true;
      this.phase = 'down';
      this.minHipAngle = hipAngle;
    } else if (hipAngle > 160 && this.isDown) {
      this.isDown = false;
      this.phase = 'up';
      this.repCount++;
    }

    // Form analysis
    let formScore = 100;

    // Check back posture (should be straight)
    const backAngle = Math.abs(Math.atan2(shoulderCenter.y - hipCenter.y, shoulderCenter.x - hipCenter.x) * 180 / Math.PI);
    if (backAngle < 70 || backAngle > 110) {
      this.formIssues.push('Keep back straight and neutral');
      formScore -= 25;
    }

    // Check knee position (shouldn't go too far forward)
    if (kneeCenter.x > shoulderCenter.x + 0.1) {
      this.formIssues.push('Keep knees behind toes');
      formScore -= 20;
    }

    // Check hip hinge movement
    if (this.isDown && hipAngle > 100) {
      this.formIssues.push('Hinge at hips more - push hips back');
      formScore -= 15;
    }

    if (this.isDown) {
      this.minHipAngle = Math.min(this.minHipAngle, hipAngle);
    } else {
      this.minHipAngle = 180;
    }

    return {
      exerciseType: 'deadlift',
      repCount: this.repCount,
      formScore: Math.max(0, formScore),
      phase: this.phase,
      feedback: this.formIssues,
      angles: {
        hip: hipAngle,
        back: backAngle,
        minHip: this.minHipAngle
      }
    };
  }
}

// Main MediaPipe Service
export class MediaPipeService {
  private analyzers: Map<string, ExerciseAnalyzer> = new Map();
  private currentExercise: string | null = null;

  constructor() {
    this.analyzers.set('pushup', new PushupAnalyzer());
    this.analyzers.set('squat', new SquatAnalyzer());
    this.analyzers.set('plank', new PlankAnalyzer());
    this.analyzers.set('deadlift', new DeadliftAnalyzer());
  }

  /**
   * Initialize MediaPipe pose detection
   */
  async initialize(): Promise<boolean> {
    try {
      // Initialize simple pose detection system
      logger.info('MediaPipe service initialized with SimplePoseDetection', {
        component: 'MediaPipeService',
        action: 'initialize'
      });
      return true;
    } catch (error) {
      logger.error('Failed to initialize MediaPipe', error as Error, {
        component: 'MediaPipeService',
        action: 'initialize'
      });
      return false;
    }
  }

  /**
   * Start exercise analysis
   */
  startExercise(exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift'): void {
    this.currentExercise = exerciseType;
    const analyzer = this.analyzers.get(exerciseType);
    if (analyzer) {
      // Reset analyzer state
      (analyzer as any).repCount = 0;
      (analyzer as any).phase = 'ready';
    }
  }

  /**
   * Analyze pose for current exercise
   */
  analyzePose(poseResult: PoseDetectionResult): ExerciseAnalysis | null {
    if (!this.currentExercise) {
      return null;
    }

    const analyzer = this.analyzers.get(this.currentExercise);
    if (!analyzer) {
      return null;
    }

    return analyzer.analyze(poseResult);
  }

  /**
   * Stop current exercise analysis
   */
  stopExercise(): void {
    this.currentExercise = null;
  }

  /**
   * Get supported exercises
   */
  getSupportedExercises(): string[] {
    return Array.from(this.analyzers.keys());
  }
}

export const mediaPipeService = new MediaPipeService();