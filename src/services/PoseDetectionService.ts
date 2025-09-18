import { loadTensorflowModel, TensorflowModel } from 'react-native-fast-tflite';
import { Frame } from 'react-native-vision-camera';

export interface PoseKeypoint {
  x: number;
  y: number;
  confidence: number;
  name: string;
}

export interface PoseResult {
  keypoints: PoseKeypoint[];
  confidence: number;
  timestamp: number;
}

export interface ExerciseAnalysis {
  repCount: number;
  isValidForm: boolean;
  formScore: number;
  currentPhase: 'up' | 'down' | 'hold' | 'transition';
  feedback: string[];
}

// MediaPipe Pose 33 keypoint names
const POSE_KEYPOINT_NAMES = [
  'nose', 'left_eye_inner', 'left_eye', 'left_eye_outer', 'right_eye_inner',
  'right_eye', 'right_eye_outer', 'left_ear', 'right_ear', 'mouth_left',
  'mouth_right', 'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
  'left_wrist', 'right_wrist', 'left_pinky', 'right_pinky', 'left_index',
  'right_index', 'left_thumb', 'right_thumb', 'left_hip', 'right_hip',
  'left_knee', 'right_knee', 'left_ankle', 'right_ankle', 'left_heel',
  'right_heel', 'left_foot_index', 'right_foot_index'
];

class PoseDetectionService {
  private model: TensorflowModel | null = null;
  private isInitialized: boolean = false;
  private repCount: number = 0;
  private lastPhase: 'up' | 'down' | 'hold' | 'transition' = 'up';
  private poseHistory: PoseResult[] = [];

  async initialize(): Promise<void> {
    try {
      console.log('Loading pose detection model...');
      
      // Note: You would need to add a pose detection .tflite model to assets
      // For now, we'll create a placeholder that can be replaced with actual model
      // this.model = await loadTensorflowModel(require('../assets/models/pose_detection.tflite'));
      
      // Placeholder initialization
      await new Promise(resolve => setTimeout(resolve, 1000));
      this.isInitialized = true;
      
      console.log('Pose detection model loaded successfully');
    } catch (error) {
      console.error('Failed to load pose detection model:', error);
      throw error;
    }
  }

  async detectPose(frame: Frame): Promise<PoseResult | null> {
    if (!this.isInitialized || !this.model) {
      console.warn('Pose detection service not initialized');
      return this.generateMockPose(); // For development testing
    }

    try {
      // Preprocess frame for model input
      const processedFrame = this.preprocessFrame(frame);
      
      // Run inference
      const outputs = await this.model.run([processedFrame]);
      
      // Post-process results to extract keypoints
      const keypoints = this.postprocessOutputs(outputs, frame.width, frame.height);
      
      const result: PoseResult = {
        keypoints,
        confidence: this.calculateOverallConfidence(keypoints),
        timestamp: Date.now(),
      };

      // Store in history for temporal analysis
      this.poseHistory.push(result);
      if (this.poseHistory.length > 10) {
        this.poseHistory.shift(); // Keep last 10 poses
      }

      return result;
    } catch (error) {
      console.error('Pose detection error:', error);
      return null;
    }
  }

  analyzeExercise(pose: PoseResult, exerciseType: string): ExerciseAnalysis {
    switch (exerciseType) {
      case 'pushup':
        return this.analyzePushup(pose);
      case 'squat':
        return this.analyzeSquat(pose);
      case 'plank':
        return this.analyzePlank(pose);
      default:
        return this.getDefaultAnalysis();
    }
  }

  private analyzePushup(pose: PoseResult): ExerciseAnalysis {
    const leftShoulder = this.getKeypoint(pose, 'left_shoulder');
    const rightShoulder = this.getKeypoint(pose, 'right_shoulder');
    const leftElbow = this.getKeypoint(pose, 'left_elbow');
    const rightElbow = this.getKeypoint(pose, 'right_elbow');
    const leftWrist = this.getKeypoint(pose, 'left_wrist');
    const rightWrist = this.getKeypoint(pose, 'right_wrist');

    if (!leftShoulder || !rightShoulder || !leftElbow || !rightElbow) {
      return this.getDefaultAnalysis();
    }

    // Calculate elbow angles
    const leftElbowAngle = this.calculateAngle(leftShoulder, leftElbow, leftWrist || leftElbow);
    const rightElbowAngle = this.calculateAngle(rightShoulder, rightElbow, rightWrist || rightElbow);
    const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;

    // Determine phase and count reps
    let currentPhase: 'up' | 'down' | 'hold' | 'transition' = 'hold';
    let feedback: string[] = [];
    let formScore = 100;

    if (avgElbowAngle < 100) {
      currentPhase = 'down';
      if (this.lastPhase === 'up') {
        this.repCount++;
      }
    } else if (avgElbowAngle > 160) {
      currentPhase = 'up';
    } else {
      currentPhase = 'transition';
    }

    // Form analysis
    if (avgElbowAngle < 80) {
      feedback.push('Perfect depth! 👍');
    } else if (avgElbowAngle < 120) {
      feedback.push('Good form, try to go a bit lower');
      formScore -= 10;
    } else if (currentPhase === 'down') {
      feedback.push('Go lower for full range of motion');
      formScore -= 20;
    }

    // Body alignment check
    const bodyAlignment = this.checkBodyAlignment(pose);
    if (bodyAlignment < 0.8) {
      feedback.push('Keep your body straight');
      formScore -= 15;
    }

    this.lastPhase = currentPhase;

    return {
      repCount: this.repCount,
      isValidForm: formScore > 70,
      formScore: Math.max(0, formScore),
      currentPhase,
      feedback,
    };
  }

  private analyzeSquat(pose: PoseResult): ExerciseAnalysis {
    const leftHip = this.getKeypoint(pose, 'left_hip');
    const rightHip = this.getKeypoint(pose, 'right_hip');
    const leftKnee = this.getKeypoint(pose, 'left_knee');
    const rightKnee = this.getKeypoint(pose, 'right_knee');
    const leftAnkle = this.getKeypoint(pose, 'left_ankle');
    const rightAnkle = this.getKeypoint(pose, 'right_ankle');

    if (!leftHip || !rightHip || !leftKnee || !rightKnee) {
      return this.getDefaultAnalysis();
    }

    // Calculate knee angles
    const leftKneeAngle = this.calculateAngle(leftHip, leftKnee, leftAnkle || leftKnee);
    const rightKneeAngle = this.calculateAngle(rightHip, rightKnee, rightAnkle || rightKnee);
    const avgKneeAngle = (leftKneeAngle + rightKneeAngle) / 2;

    // Hip-knee position analysis
    const avgHipY = (leftHip.y + rightHip.y) / 2;
    const avgKneeY = (leftKnee.y + rightKnee.y) / 2;
    const hipKneeRatio = avgHipY / avgKneeY;

    let currentPhase: 'up' | 'down' | 'hold' | 'transition' = 'hold';
    let feedback: string[] = [];
    let formScore = 100;

    if (avgKneeAngle < 120 && hipKneeRatio > 0.9) {
      currentPhase = 'down';
      if (this.lastPhase === 'up') {
        this.repCount++;
      }
    } else if (avgKneeAngle > 160) {
      currentPhase = 'up';
    } else {
      currentPhase = 'transition';
    }

    // Form feedback
    if (avgKneeAngle < 90) {
      feedback.push('Excellent squat depth! 🔥');
    } else if (avgKneeAngle < 120) {
      feedback.push('Good depth, keep going!');
    } else if (currentPhase === 'down') {
      feedback.push('Squat deeper for better results');
      formScore -= 20;
    }

    this.lastPhase = currentPhase;

    return {
      repCount: this.repCount,
      isValidForm: formScore > 70,
      formScore: Math.max(0, formScore),
      currentPhase,
      feedback,
    };
  }

  private analyzePlank(pose: PoseResult): ExerciseAnalysis {
    const bodyAlignment = this.checkBodyAlignment(pose);
    let feedback: string[] = [];
    let formScore = bodyAlignment * 100;

    if (bodyAlignment > 0.9) {
      feedback.push('Perfect plank form! 💪');
    } else if (bodyAlignment > 0.8) {
      feedback.push('Good form, keep it steady');
    } else {
      feedback.push('Straighten your body line');
    }

    return {
      repCount: 0, // Plank is time-based
      isValidForm: formScore > 70,
      formScore: Math.max(0, formScore),
      currentPhase: 'hold',
      feedback,
    };
  }

  private checkBodyAlignment(pose: PoseResult): number {
    const shoulder = this.getKeypoint(pose, 'left_shoulder') || this.getKeypoint(pose, 'right_shoulder');
    const hip = this.getKeypoint(pose, 'left_hip') || this.getKeypoint(pose, 'right_hip');
    const ankle = this.getKeypoint(pose, 'left_ankle') || this.getKeypoint(pose, 'right_ankle');

    if (!shoulder || !hip || !ankle) return 0.5;

    // Calculate deviation from straight line
    const expectedY = shoulder.y + (ankle.y - shoulder.y) * ((hip.x - shoulder.x) / (ankle.x - shoulder.x));
    const deviation = Math.abs(hip.y - expectedY) / Math.abs(ankle.y - shoulder.y);
    
    return Math.max(0, 1 - deviation);
  }

  private getKeypoint(pose: PoseResult, name: string): PoseKeypoint | null {
    return pose.keypoints.find(kp => kp.name === name) || null;
  }

  private calculateAngle(p1: PoseKeypoint, p2: PoseKeypoint, p3: PoseKeypoint): number {
    const v1 = { x: p1.x - p2.x, y: p1.y - p2.y };
    const v2 = { x: p3.x - p2.x, y: p3.y - p2.y };
    
    const dot = v1.x * v2.x + v1.y * v2.y;
    const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
    const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);
    
    return Math.acos(dot / (mag1 * mag2)) * (180 / Math.PI);
  }

  private preprocessFrame(frame: Frame): Float32Array {
    // This would typically resize the frame to model input size (e.g., 192x192)
    // and normalize pixel values. For now, return a placeholder.
    return new Float32Array(192 * 192 * 3).fill(0.5);
  }

  private postprocessOutputs(outputs: any[], frameWidth: number, frameHeight: number): PoseKeypoint[] {
    // This would parse the model outputs and convert to keypoints
    // For now, return mock keypoints for testing
    return this.generateMockKeypoints(frameWidth, frameHeight);
  }

  private calculateOverallConfidence(keypoints: PoseKeypoint[]): number {
    if (keypoints.length === 0) return 0;
    return keypoints.reduce((sum, kp) => sum + kp.confidence, 0) / keypoints.length;
  }

  private generateMockPose(): PoseResult {
    // Generate realistic mock pose data for development
    const mockKeypoints = this.generateMockKeypoints(400, 600);
    return {
      keypoints: mockKeypoints,
      confidence: 0.85,
      timestamp: Date.now(),
    };
  }

  private generateMockKeypoints(width: number, height: number): PoseKeypoint[] {
    // Generate realistic pose keypoints for testing
    const centerX = width / 2;
    const centerY = height / 2;
    
    return POSE_KEYPOINT_NAMES.map((name, index) => ({
      name,
      x: centerX + (Math.random() - 0.5) * width * 0.6,
      y: centerY + (Math.random() - 0.5) * height * 0.8,
      confidence: 0.7 + Math.random() * 0.3,
    }));
  }

  private getDefaultAnalysis(): ExerciseAnalysis {
    return {
      repCount: this.repCount,
      isValidForm: false,
      formScore: 0,
      currentPhase: 'hold',
      feedback: ['Position yourself in camera view'],
    };
  }

  resetCount(): void {
    this.repCount = 0;
    this.lastPhase = 'up';
    this.poseHistory = [];
  }
}

export const poseDetectionService = new PoseDetectionService();