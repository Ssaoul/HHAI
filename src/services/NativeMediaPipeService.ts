/**
 * Native MediaPipe Service
 * Interfaces with actual MediaPipe Android module for real pose detection
 */

import { NativeModules, Platform } from 'react-native';
import { logger } from '../utils/logger';
import { mediaPipeOptimizer, MediaPipeConfig } from '../config/mediapipe.config';
import { deviceMonitoringService, DeviceState } from './DeviceMonitoringService';

// Enhanced error types for better error handling
export class MediaPipeError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly severity: 'low' | 'medium' | 'high' | 'critical',
    public readonly context?: Record<string, unknown>,
    public readonly recoverable: boolean = true
  ) {
    super(message);
    this.name = 'MediaPipeError';
  }
}

export class MediaPipeInitializationError extends MediaPipeError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 'MEDIAPIPE_INIT_ERROR', 'critical', context, false);
  }
}

export class MediaPipeProcessingError extends MediaPipeError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 'MEDIAPIPE_PROCESSING_ERROR', 'medium', context, true);
  }
}

export class MediaPipePerformanceError extends MediaPipeError {
  constructor(message: string, context?: Record<string, unknown>) {
    super(message, 'MEDIAPIPE_PERFORMANCE_ERROR', 'medium', context, true);
  }
}

// Result type for operations that can fail
type Result<T, E = MediaPipeError> = {
  success: true;
  data: T;
} | {
  success: false;
  error: E;
};

interface MediaPipeNativeModule {
  initialize(): Promise<MediaPipeInitResult>;
  detectPose(imageUri: string): Promise<MediaPipeResult>;
  detectPoseFromBuffer(frameData: FrameData): Promise<MediaPipeResult>;
  setGpuAcceleration(enableGpu: boolean): Promise<MediaPipeConfigResult>;
  getPerformanceInfo(): Promise<MediaPipePerformanceInfo>;
  cleanup(): Promise<MediaPipeCleanupResult>;
}

// Enhanced result types for better type safety
interface MediaPipeInitResult {
  success: boolean;
  message: string;
  capabilities?: {
    gpuSupported?: boolean;
    maxModelComplexity?: 0 | 1 | 2;
    supportedResolutions?: Array<{ width: number; height: number }>;
  };
}

interface MediaPipeConfigResult {
  success: boolean;
  message: string;
  appliedConfig?: Partial<MediaPipeConfig>;
}

interface MediaPipeCleanupResult {
  success: boolean;
  message: string;
  resourcesFreed?: {
    memoryMb?: number;
    gpuContextsClosed?: number;
  };
}

interface MediaPipePerformanceInfo {
  gpuAcceleration: boolean;
  isInitialized: boolean;
  backend: 'GPU' | 'CPU' | 'UNKNOWN';
  capabilities: {
    maxModelComplexity: 0 | 1 | 2;
    supportedResolutions: readonly { width: number; height: number; }[];
    memoryLimitMb: number;
    maxFps: number;
  };
  currentUsage: {
    memoryMb: number;
    cpuPercent: number;
    gpuPercent?: number;
    temperature?: number;
  };
}

interface FrameData {
  readonly width: number;
  readonly height: number;
  readonly pixelFormat?: 'RGBA' | 'RGB' | 'YUV420' | 'NV21';
  readonly timestamp?: number;
  readonly metadata?: {
    readonly orientation?: 0 | 90 | 180 | 270;
    readonly quality?: 'low' | 'medium' | 'high';
    readonly source?: 'camera' | 'file' | 'stream';
  };
}

interface MediaPipeLandmark {
  readonly x: number; // Normalized x coordinate (0-1)
  readonly y: number; // Normalized y coordinate (0-1)
  readonly z: number; // Relative z coordinate (depth)
  readonly visibility: number; // Visibility score (0-1)
  readonly confidence?: number; // Detection confidence (0-1)
  readonly quality?: 'poor' | 'fair' | 'good' | 'excellent';
}

interface MediaPipeResult {
  readonly detected: boolean;
  readonly poseLandmarks: readonly MediaPipeLandmark[];
  readonly confidence: number;
  readonly timestamp: number;
  readonly processingTime: number;
  readonly metadata: {
    readonly modelComplexity?: 0 | 1 | 2;
    readonly backend: 'GPU' | 'CPU' | 'Mock';
    readonly frameSize?: { width: number; height: number };
    readonly detectionQuality?: 'poor' | 'fair' | 'good' | 'excellent';
    readonly landmarkCount: number;
  };
  readonly performance?: {
    readonly preprocessingTime: number;
    readonly inferenceTime: number;
    readonly postprocessingTime: number;
  };
}

// MediaPipe Pose landmark indices (33 total)
export enum MediaPipeLandmarkIndex {
  NOSE = 0,
  LEFT_EYE_INNER = 1,
  LEFT_EYE = 2,
  LEFT_EYE_OUTER = 3,
  RIGHT_EYE_INNER = 4,
  RIGHT_EYE = 5,
  RIGHT_EYE_OUTER = 6,
  LEFT_EAR = 7,
  RIGHT_EAR = 8,
  MOUTH_LEFT = 9,
  MOUTH_RIGHT = 10,
  LEFT_SHOULDER = 11,
  RIGHT_SHOULDER = 12,
  LEFT_ELBOW = 13,
  RIGHT_ELBOW = 14,
  LEFT_WRIST = 15,
  RIGHT_WRIST = 16,
  LEFT_PINKY = 17,
  RIGHT_PINKY = 18,
  LEFT_INDEX = 19,
  RIGHT_INDEX = 20,
  LEFT_THUMB = 21,
  RIGHT_THUMB = 22,
  LEFT_HIP = 23,
  RIGHT_HIP = 24,
  LEFT_KNEE = 25,
  RIGHT_KNEE = 26,
  LEFT_ANKLE = 27,
  RIGHT_ANKLE = 28,
  LEFT_HEEL = 29,
  RIGHT_HEEL = 30,
  LEFT_FOOT_INDEX = 31,
  RIGHT_FOOT_INDEX = 32
}

class NativeMediaPipeService {
  private nativeModule: MediaPipeNativeModule | null = null;
  private isInitialized = false;
  private initializationPromise: Promise<void> | null = null;
  private currentConfig: MediaPipeConfig | null = null;
  private performanceInfo: MediaPipePerformanceInfo | null = null;
  private deviceStateListener: ((state: DeviceState) => void) | null = null;
  private lastOptimizationCheck = 0;
  private optimizationCheckInterval = 10000; // Check every 10 seconds
  private retryCount = 0;
  private readonly maxRetries = 3;
  private errorHistory: MediaPipeError[] = [];
  private performanceMetrics = {
    avgProcessingTime: 0,
    fps: 0,
    successRate: 1.0,
    frameCount: 0,
    successCount: 0
  };

  constructor() {
    if (Platform.OS === 'android') {
      this.nativeModule = NativeModules.MediaPipeModule;
      if (!this.nativeModule) {
        logger.warn('MediaPipe native module not found. Using fallback implementation.');
      }
    } else {
      logger.warn('MediaPipe is only supported on Android. Using fallback implementation.');
    }
  }

  /**
   * Initialize MediaPipe native module with enhanced error handling
   */
  async initialize(): Promise<Result<boolean, MediaPipeInitializationError>> {
    if (this.isInitialized) {
      return { success: true, data: true };
    }

    if (this.initializationPromise) {
      await this.initializationPromise;
      return this.isInitialized 
        ? { success: true, data: true }
        : { success: false, error: new MediaPipeInitializationError('Initialization failed') };
    }

    this.initializationPromise = this.performInitialization();
    
    try {
      await this.initializationPromise;
      return this.isInitialized 
        ? { success: true, data: true }
        : { success: false, error: new MediaPipeInitializationError('Initialization completed but module not ready') };
    } catch (error) {
      const mediaError = error instanceof MediaPipeError 
        ? error 
        : new MediaPipeInitializationError(
            error instanceof Error ? error.message : 'Unknown initialization error',
            { originalError: error }
          );
      this.recordError(mediaError);
      return { success: false, error: mediaError };
    }
  }

  private async performInitialization(): Promise<void> {
    try {
      if (!this.nativeModule) {
        throw new MediaPipeInitializationError(
          'MediaPipe native module not available',
          { platform: Platform.OS, moduleName: 'MediaPipeModule' }
        );
      }

      // Initialize device capabilities analysis
      await mediaPipeOptimizer.analyzeDevice();
      
      // Get optimized configuration for balanced performance
      this.currentConfig = mediaPipeOptimizer.getOptimizedConfig('default', 'balanced');
      
      const result = await this.nativeModule.initialize();
      
      // Get performance info to check GPU acceleration status
      try {
        this.performanceInfo = await this.nativeModule.getPerformanceInfo();
        logger.info('MediaPipe performance info', {
          component: 'NativeMediaPipeService',
          performanceInfo: this.performanceInfo
        });
      } catch (perfError) {
        logger.warn('Could not get performance info', perfError as Error);
      }
      
      // Enable GPU acceleration if supported and device has high-end capabilities
      if (this.currentConfig.enableGpu && this.nativeModule.setGpuAcceleration) {
        try {
          await this.nativeModule.setGpuAcceleration(true);
          logger.info('GPU acceleration enabled successfully');
        } catch (gpuError) {
          logger.warn('GPU acceleration not available, using CPU', gpuError as Error);
        }
      }

      // Initialize device monitoring for adaptive optimization
      try {
        await deviceMonitoringService.initialize();
        
        // Listen for device state changes
        this.deviceStateListener = this.handleDeviceStateChange.bind(this);
        deviceMonitoringService.addListener(this.deviceStateListener);
        
        logger.info('Device monitoring initialized for adaptive optimization');
      } catch (monitoringError) {
        logger.warn('Device monitoring initialization failed', monitoringError as Error);
      }
      
      this.isInitialized = true;
      
      logger.info('Native MediaPipe initialized successfully', {
        component: 'NativeMediaPipeService',
        result,
        config: this.currentConfig,
        performanceInfo: this.performanceInfo
      });
    } catch (error) {
      logger.error('Failed to initialize native MediaPipe', error as Error, {
        component: 'NativeMediaPipeService'
      });
      this.isInitialized = false;
      throw error;
    }
  }

  /**
   * Check if MediaPipe is ready for pose detection
   */
  isReady(): boolean {
    return this.isInitialized && this.nativeModule !== null;
  }

  /**
   * Detect pose from image URI
   */
  async detectPoseFromImage(imageUri: string): Promise<MediaPipeResult | null> {
    if (!this.isReady()) {
      logger.warn('MediaPipe not ready for image processing');
      return null;
    }

    try {
      const result = await this.nativeModule!.detectPose(imageUri);
      
      logger.debug('Pose detection from image completed', {
        component: 'NativeMediaPipeService',
        landmarksCount: result.poseLandmarks.length,
        confidence: result.confidence
      });

      return result;
    } catch (error) {
      logger.error('Error detecting pose from image', error as Error, {
        component: 'NativeMediaPipeService',
        imageUri
      });
      return null;
    }
  }

  /**
   * Detect pose from camera frame buffer with enhanced error handling
   */
  async detectPoseFromFrame(frameData: FrameData): Promise<Result<MediaPipeResult, MediaPipeProcessingError>> {
    if (!this.isReady()) {
      const error = new MediaPipeProcessingError(
        'MediaPipe not ready for frame processing',
        { isInitialized: this.isInitialized, hasModule: !!this.nativeModule }
      );
      this.recordError(error);
      return { success: false, error };
    }

    try {
      const startTime = performance.now();
      
      // Apply current optimization settings
      const optimizedFrameData = this.applyFrameOptimizations(frameData);
      
      const result = await this.nativeModule!.detectPoseFromBuffer({
        ...optimizedFrameData,
        timestamp: frameData.timestamp || Date.now()
      });

      const processingTime = performance.now() - startTime;
      
      // Update performance metrics
      this.updatePerformanceMetrics(processingTime, result !== null);
      
      // Adaptive performance adjustment
      this.adaptPerformanceSettings();
      
      logger.debug('Pose detection from frame completed', {
        component: 'NativeMediaPipeService',
        frameSize: `${optimizedFrameData.width}x${optimizedFrameData.height}`,
        landmarksCount: result.poseLandmarks.length,
        confidence: result.confidence,
        processingTime: Math.round(processingTime),
        avgProcessingTime: Math.round(this.performanceMetrics.avgProcessingTime)
      });

      return {
        ...result,
        processingTime
      };
    } catch (error) {
      this.updatePerformanceMetrics(0, false);
      logger.error('Error detecting pose from frame', error as Error, {
        component: 'NativeMediaPipeService',
        frameData
      });
      return null;
    }
  }

  /**
   * Convert MediaPipe result to our internal format
   */
  convertToInternalFormat(result: MediaPipeResult): {
    keypoints: Array<{x: number, y: number, confidence: number}>;
    timestamp: number;
    confidence: number;
    processingTime: number;
  } {
    return {
      keypoints: result.poseLandmarks.map(landmark => ({
        x: landmark.x,
        y: landmark.y,
        confidence: landmark.visibility
      })),
      timestamp: result.timestamp,
      confidence: result.confidence,
      processingTime: result.processingTime || 0
    };
  }

  /**
   * Get specific landmark by index
   */
  getLandmark(result: MediaPipeResult, index: MediaPipeLandmarkIndex): MediaPipeLandmark | null {
    if (index < 0 || index >= result.poseLandmarks.length) {
      return null;
    }
    return result.poseLandmarks[index];
  }

  /**
   * Get exercise-specific key landmarks
   */
  getExerciseKeyLandmarks(result: MediaPipeResult, exerciseType: string): MediaPipeLandmark[] {
    const keyIndices = this.getExerciseKeyIndices(exerciseType);
    return keyIndices
      .map(index => this.getLandmark(result, index))
      .filter(landmark => landmark !== null) as MediaPipeLandmark[];
  }

  private getExerciseKeyIndices(exerciseType: string): MediaPipeLandmarkIndex[] {
    switch (exerciseType.toLowerCase()) {
      case 'pushup':
        return [
          MediaPipeLandmarkIndex.LEFT_SHOULDER,
          MediaPipeLandmarkIndex.RIGHT_SHOULDER,
          MediaPipeLandmarkIndex.LEFT_ELBOW,
          MediaPipeLandmarkIndex.RIGHT_ELBOW,
          MediaPipeLandmarkIndex.LEFT_WRIST,
          MediaPipeLandmarkIndex.RIGHT_WRIST,
          MediaPipeLandmarkIndex.LEFT_HIP,
          MediaPipeLandmarkIndex.RIGHT_HIP,
          MediaPipeLandmarkIndex.LEFT_KNEE,
          MediaPipeLandmarkIndex.RIGHT_KNEE
        ];
      case 'squat':
        return [
          MediaPipeLandmarkIndex.LEFT_SHOULDER,
          MediaPipeLandmarkIndex.RIGHT_SHOULDER,
          MediaPipeLandmarkIndex.LEFT_HIP,
          MediaPipeLandmarkIndex.RIGHT_HIP,
          MediaPipeLandmarkIndex.LEFT_KNEE,
          MediaPipeLandmarkIndex.RIGHT_KNEE,
          MediaPipeLandmarkIndex.LEFT_ANKLE,
          MediaPipeLandmarkIndex.RIGHT_ANKLE
        ];
      case 'plank':
        return [
          MediaPipeLandmarkIndex.LEFT_SHOULDER,
          MediaPipeLandmarkIndex.RIGHT_SHOULDER,
          MediaPipeLandmarkIndex.LEFT_ELBOW,
          MediaPipeLandmarkIndex.RIGHT_ELBOW,
          MediaPipeLandmarkIndex.LEFT_HIP,
          MediaPipeLandmarkIndex.RIGHT_HIP,
          MediaPipeLandmarkIndex.LEFT_ANKLE,
          MediaPipeLandmarkIndex.RIGHT_ANKLE
        ];
      case 'deadlift':
        return [
          MediaPipeLandmarkIndex.LEFT_SHOULDER,
          MediaPipeLandmarkIndex.RIGHT_SHOULDER,
          MediaPipeLandmarkIndex.LEFT_HIP,
          MediaPipeLandmarkIndex.RIGHT_HIP,
          MediaPipeLandmarkIndex.LEFT_KNEE,
          MediaPipeLandmarkIndex.RIGHT_KNEE,
          MediaPipeLandmarkIndex.LEFT_ANKLE,
          MediaPipeLandmarkIndex.RIGHT_ANKLE
        ];
      default:
        return [];
    }
  }

  /**
   * Calculate angle between three landmarks
   */
  calculateAngle(
    pointA: MediaPipeLandmark,
    pointB: MediaPipeLandmark,
    pointC: MediaPipeLandmark
  ): number {
    const radians = Math.atan2(pointC.y - pointB.y, pointC.x - pointB.x) - 
                   Math.atan2(pointA.y - pointB.y, pointA.x - pointB.x);
    let angle = Math.abs(radians * 180.0 / Math.PI);
    
    if (angle > 180.0) {
      angle = 360 - angle;
    }
    
    return angle;
  }

  /**
   * Calculate distance between two landmarks
   */
  calculateDistance(pointA: MediaPipeLandmark, pointB: MediaPipeLandmark): number {
    return Math.sqrt(
      Math.pow(pointA.x - pointB.x, 2) + 
      Math.pow(pointA.y - pointB.y, 2) + 
      Math.pow(pointA.z - pointB.z, 2)
    );
  }

  /**
   * Set configuration for specific exercise type
   */
  setExerciseConfig(exerciseType: string): void {
    if (!this.isInitialized) return;
    
    this.currentConfig = mediaPipeOptimizer.getOptimizedConfig(exerciseType, 'balanced');
    
    logger.info('Updated MediaPipe config for exercise', {
      component: 'NativeMediaPipeService',
      exerciseType,
      config: this.currentConfig
    });
  }

  /**
   * Apply frame optimizations based on current config
   */
  private applyFrameOptimizations(frameData: FrameData): FrameData {
    if (!this.currentConfig) return frameData;

    return {
      ...frameData,
      width: Math.min(frameData.width, this.currentConfig.imageWidth),
      height: Math.min(frameData.height, this.currentConfig.imageHeight)
    };
  }

  /**
   * Update performance metrics for adaptive optimization
   */
  private updatePerformanceMetrics(processingTime: number, success: boolean): void {
    this.performanceMetrics.frameCount++;
    
    if (success) {
      this.performanceMetrics.successCount++;
    }
    
    // Update rolling average for processing time
    const alpha = 0.1; // Smoothing factor
    this.performanceMetrics.avgProcessingTime = 
      alpha * processingTime + (1 - alpha) * this.performanceMetrics.avgProcessingTime;
    
    // Update success rate
    this.performanceMetrics.successRate = 
      this.performanceMetrics.successCount / this.performanceMetrics.frameCount;
    
    // Calculate approximate FPS (assuming regular intervals)
    if (this.performanceMetrics.avgProcessingTime > 0) {
      this.performanceMetrics.fps = Math.min(60, 1000 / this.performanceMetrics.avgProcessingTime);
    }
  }

  /**
   * Handle device state changes for adaptive optimization
   */
  private handleDeviceStateChange(deviceState: DeviceState): void {
    logger.info('Device state changed, checking for optimization opportunities', {
      component: 'NativeMediaPipeService',
      deviceState,
      currentMetrics: this.performanceMetrics
    });
    
    // Get optimization recommendation
    const recommendation = deviceMonitoringService.getOptimizationRecommendation();
    
    if (recommendation.level !== 'none') {
      logger.warn(`Device optimization needed: ${recommendation.level}`, {
        component: 'NativeMediaPipeService',
        reason: recommendation.reason,
        actions: recommendation.actions
      });
      
      // Force immediate optimization check
      this.performAdaptiveOptimization(deviceState);
    }
  }

  /**
   * Perform adaptive optimization based on device state and performance
   */
  private performAdaptiveOptimization(deviceState?: DeviceState): void {
    if (!this.currentConfig) return;
    
    const currentDeviceState = deviceState || deviceMonitoringService.getCurrentDeviceState();
    
    // Use enhanced optimizer with device state
    const optimizedConfig = mediaPipeOptimizer.getOptimalConfigForState(
      'default', // exercise type
      'balanced', // base preset  
      this.performanceMetrics.frameCount >= 30 ? this.performanceMetrics : undefined,
      currentDeviceState
    );
    
    // Check if configuration needs updating
    const configChanged = this.hasConfigurationChanged(this.currentConfig, optimizedConfig);
    
    if (configChanged) {
      this.currentConfig = optimizedConfig;
      
      logger.info('Adaptive configuration updated', {
        component: 'NativeMediaPipeService',
        newConfig: {
          modelComplexity: optimizedConfig.modelComplexity,
          imageSize: `${optimizedConfig.imageWidth}x${optimizedConfig.imageHeight}`,
          frameSkip: optimizedConfig.frameSkipInterval,
          gpuEnabled: optimizedConfig.enableGpu
        },
        deviceState: currentDeviceState,
        performanceMetrics: this.performanceMetrics
      });
      
      // Update device performance metrics
      deviceMonitoringService.updatePerformanceMetrics({
        cpuUsage: this.performanceMetrics.avgProcessingTime > 40 ? 80 : 50,
        memoryUsage: optimizedConfig.imageWidth > 720 ? 70 : 45
      });
    }
  }

  /**
   * Check if MediaPipe configuration has changed significantly
   */
  private hasConfigurationChanged(current: MediaPipeConfig, optimized: MediaPipeConfig): boolean {
    return (
      current.modelComplexity !== optimized.modelComplexity ||
      current.imageWidth !== optimized.imageWidth ||
      current.imageHeight !== optimized.imageHeight ||
      current.frameSkipInterval !== optimized.frameSkipInterval ||
      current.enableGpu !== optimized.enableGpu
    );
  }

  /**
   * Adaptive performance adjustment based on metrics
   */
  private adaptPerformanceSettings(): void {
    const now = Date.now();
    
    // Only check periodically to avoid excessive optimization
    if (now - this.lastOptimizationCheck < this.optimizationCheckInterval) {
      return;
    }
    
    if (!this.currentConfig || this.performanceMetrics.frameCount < 10) {
      return; // Need some samples
    }
    
    this.lastOptimizationCheck = now;
    this.performAdaptiveOptimization();
  }

  /**
   * Get current performance metrics
   */
  getPerformanceMetrics() {
    return { ...this.performanceMetrics };
  }

  /**
   * Get MediaPipe performance information including GPU status
   */
  async getPerformanceInfo(): Promise<MediaPipePerformanceInfo | null> {
    if (!this.nativeModule || !this.isInitialized) {
      return null;
    }
    
    try {
      this.performanceInfo = await this.nativeModule.getPerformanceInfo();
      return this.performanceInfo;
    } catch (error) {
      logger.error('Error getting performance info', error as Error, {
        component: 'NativeMediaPipeService'
      });
      return null;
    }
  }

  /**
   * Enable or disable GPU acceleration
   */
  async setGpuAcceleration(enableGpu: boolean): Promise<boolean> {
    if (!this.nativeModule || !this.isInitialized) {
      logger.warn('MediaPipe not initialized, cannot set GPU acceleration');
      return false;
    }
    
    try {
      await this.nativeModule.setGpuAcceleration(enableGpu);
      
      // Update performance info
      await this.getPerformanceInfo();
      
      logger.info('GPU acceleration setting updated', {
        component: 'NativeMediaPipeService',
        enabled: enableGpu,
        performanceInfo: this.performanceInfo
      });
      
      return true;
    } catch (error) {
      logger.error('Error setting GPU acceleration', error as Error, {
        component: 'NativeMediaPipeService',
        enableGpu
      });
      return false;
    }
  }

  /**
   * Check if GPU acceleration is enabled
   */
  isGpuAccelerationEnabled(): boolean {
    return this.performanceInfo?.gpuAcceleration ?? false;
  }

  /**
   * Get current backend type (GPU or CPU)
   */
  getCurrentBackend(): 'GPU' | 'CPU' | 'UNKNOWN' {
    return this.performanceInfo?.backend ?? 'UNKNOWN';
  }

  /**
   * Record error for analysis and recovery
   */
  private recordError(error: MediaPipeError): void {
    this.errorHistory.push(error);
    
    // Keep only last 10 errors
    if (this.errorHistory.length > 10) {
      this.errorHistory = this.errorHistory.slice(-10);
    }
    
    logger.error('MediaPipe error recorded', error, {
      component: 'NativeMediaPipeService',
      code: error.code,
      severity: error.severity,
      recoverable: error.recoverable,
      context: error.context
    });
  }

  /**
   * Get error history for debugging
   */
  public getErrorHistory(): readonly MediaPipeError[] {
    return [...this.errorHistory];
  }

  /**
   * Clear error history
   */
  public clearErrorHistory(): void {
    this.errorHistory = [];
    logger.info('Error history cleared', { component: 'NativeMediaPipeService' });
  }

  /**
   * Attempt to recover from errors
   */
  private async attemptRecovery(): Promise<Result<boolean, MediaPipeError>> {
    if (this.retryCount >= this.maxRetries) {
      return {
        success: false,
        error: new MediaPipeError(
          'Max retry attempts exceeded',
          'MAX_RETRIES_EXCEEDED',
          'critical',
          { retryCount: this.retryCount, maxRetries: this.maxRetries },
          false
        )
      };
    }
    
    this.retryCount++;
    
    try {
      logger.info('Attempting MediaPipe recovery', {
        component: 'NativeMediaPipeService',
        attempt: this.retryCount,
        maxRetries: this.maxRetries
      });
      
      // Reset state
      this.isInitialized = false;
      this.currentConfig = null;
      this.performanceInfo = null;
      
      // Re-initialize
      const initResult = await this.initialize();
      
      if (initResult.success) {
        this.retryCount = 0; // Reset on success
        logger.info('MediaPipe recovery successful', {
          component: 'NativeMediaPipeService'
        });
        return { success: true, data: true };
      } else {
        return { success: false, error: initResult.error };
      }
    } catch (error) {
      const recoveryError = new MediaPipeError(
        'Recovery attempt failed',
        'RECOVERY_FAILED',
        'high',
        { originalError: error, attempt: this.retryCount },
        true
      );
      this.recordError(recoveryError);
      return { success: false, error: recoveryError };
    }
  }

  /**
   * Health check for MediaPipe service
   */
  public async performHealthCheck(): Promise<{
    healthy: boolean;
    issues: string[];
    recommendations: string[];
    metrics: {
      errorCount: number;
      successRate: number;
      averageProcessingTime: number;
      memoryUsage?: number;
    };
  }> {
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    // Check initialization
    if (!this.isInitialized) {
      issues.push('MediaPipe not initialized');
      recommendations.push('Call initialize() method');
    }
    
    // Check recent errors
    const recentErrors = this.errorHistory.filter(
      error => Date.now() - error.context?.timestamp < 300000 // Last 5 minutes
    );
    
    if (recentErrors.length > 3) {
      issues.push(`High error rate: ${recentErrors.length} errors in last 5 minutes`);
      recommendations.push('Check device capabilities and network connectivity');
    }
    
    // Check performance
    if (this.performanceMetrics.avgProcessingTime > 100) {
      issues.push('High processing time detected');
      recommendations.push('Consider reducing model complexity or resolution');
    }
    
    // Check success rate
    if (this.performanceMetrics.successRate < 0.8) {
      issues.push('Low detection success rate');
      recommendations.push('Optimize detection thresholds or improve lighting conditions');
    }
    
    return {
      healthy: issues.length === 0,
      issues,
      recommendations,
      metrics: {
        errorCount: this.errorHistory.length,
        successRate: this.performanceMetrics.successRate,
        averageProcessingTime: this.performanceMetrics.avgProcessingTime,
        memoryUsage: this.performanceInfo?.currentUsage?.memoryMb
      }
    };
  }

  /**
   * Get current configuration
   */
  getCurrentConfig(): MediaPipeConfig | null {
    return this.currentConfig ? { ...this.currentConfig } : null;
  }

  /**
   * Get device monitoring status and recommendations
   */
  getDeviceOptimizationStatus() {
    const deviceState = deviceMonitoringService.getCurrentDeviceState();
    const recommendation = deviceMonitoringService.getOptimizationRecommendation();
    const performanceMetrics = deviceMonitoringService.getPerformanceMetrics();
    
    return {
      deviceState,
      recommendation,
      performanceMetrics,
      currentConfig: this.getCurrentConfig(),
      mediaPipeMetrics: this.getPerformanceMetrics(),
      lastOptimizationCheck: new Date(this.lastOptimizationCheck).toISOString()
    };
  }

  /**
   * Force immediate optimization check
   */
  forceOptimizationCheck(): void {
    logger.info('Forcing immediate optimization check', {
      component: 'NativeMediaPipeService'
    });
    
    this.lastOptimizationCheck = 0; // Reset to force check
    this.performAdaptiveOptimization();
  }

  /**
   * Set exercise-specific configuration with device optimization
   */
  setOptimizedExerciseConfig(exerciseType: string): void {
    if (!this.isInitialized) return;
    
    const deviceState = deviceMonitoringService.getCurrentDeviceState();
    const performanceMetrics = this.performanceMetrics.frameCount >= 10 ? this.performanceMetrics : undefined;
    
    this.currentConfig = mediaPipeOptimizer.getOptimalConfigForState(
      exerciseType,
      'balanced',
      performanceMetrics,
      deviceState
    );
    
    logger.info('Exercise-specific optimized config applied', {
      component: 'NativeMediaPipeService',
      exerciseType,
      config: {
        modelComplexity: this.currentConfig.modelComplexity,
        imageSize: `${this.currentConfig.imageWidth}x${this.currentConfig.imageHeight}`,
        frameSkip: this.currentConfig.frameSkipInterval,
        gpuEnabled: this.currentConfig.enableGpu
      },
      deviceState
    });
  }

  /**
   * Cleanup MediaPipe resources
   */
  async cleanup(): Promise<void> {
    try {
      // Cleanup device monitoring
      if (this.deviceStateListener) {
        deviceMonitoringService.removeListener(this.deviceStateListener);
        this.deviceStateListener = null;
      }
      
      if (this.nativeModule && this.isInitialized) {
        await this.nativeModule.cleanup();
        this.isInitialized = false;
        this.currentConfig = null;
        this.performanceInfo = null;
        
        // Reset performance metrics
        this.performanceMetrics = {
          avgProcessingTime: 0,
          fps: 0,
          successRate: 1.0,
          frameCount: 0,
          successCount: 0
        };
        
        logger.info('Native MediaPipe cleaned up successfully', {
          component: 'NativeMediaPipeService'
        });
      }
      
      // Cleanup device monitoring service
      deviceMonitoringService.cleanup();
    } catch (error) {
      logger.error('Error cleaning up native MediaPipe', error as Error, {
        component: 'NativeMediaPipeService'
      });
    }
  }
}

// Export singleton instance
export const nativeMediaPipeService = new NativeMediaPipeService();
export type { MediaPipeResult, MediaPipeLandmark, FrameData, MediaPipePerformanceInfo };