/**
 * Centralized MediaPipe Type Definitions
 * 
 * This file contains all MediaPipe-related TypeScript interfaces and types
 * for consistent typing across the application.
 * 
 * @fileoverview MediaPipe type definitions for pose detection and device monitoring
 * @version 1.0.0
 * @author AIHomeTraining Development Team
 */

// ============================================================================
// CORE MEDIAPIPE INTERFACES
// ============================================================================

/**
 * Represents a single pose landmark with spatial coordinates and confidence
 * 
 * @interface MediaPipeLandmark
 * @property {number} x - Normalized x coordinate (0-1) relative to image width
 * @property {number} y - Normalized y coordinate (0-1) relative to image height  
 * @property {number} z - Relative z coordinate (depth), not normalized
 * @property {number} visibility - Visibility score (0-1), higher means more visible
 * @property {number} [confidence] - Detection confidence (0-1), optional
 * @property {LandmarkQuality} [quality] - Subjective quality assessment
 */
export interface MediaPipeLandmark {
  readonly x: number;
  readonly y: number; 
  readonly z: number;
  readonly visibility: number;
  readonly confidence?: number;
  readonly quality?: LandmarkQuality;
}

/**
 * Quality assessment levels for landmarks
 */
export type LandmarkQuality = 'poor' | 'fair' | 'good' | 'excellent';

/**
 * Complete result from MediaPipe pose detection
 * 
 * @interface MediaPipeResult
 * @property {readonly MediaPipeLandmark[]} poseLandmarks - Array of 33 pose landmarks
 * @property {number} confidence - Overall detection confidence (0-1)
 * @property {number} timestamp - Unix timestamp when detection occurred
 * @property {number} processingTime - Time spent processing in milliseconds
 * @property {MediaPipeResultMetadata} metadata - Additional result information
 * @property {MediaPipePerformanceData} [performance] - Detailed performance breakdown
 */
export interface MediaPipeResult {
  readonly poseLandmarks: readonly MediaPipeLandmark[];
  readonly confidence: number;
  readonly timestamp: number;
  readonly processingTime: number;
  readonly metadata: MediaPipeResultMetadata;
  readonly performance?: MediaPipePerformanceData;
}

/**
 * Metadata accompanying MediaPipe detection results
 */
export interface MediaPipeResultMetadata {
  readonly modelComplexity: ModelComplexity;
  readonly backend: MediaPipeBackend;
  readonly frameSize: { width: number; height: number };
  readonly detectionQuality: LandmarkQuality;
  readonly landmarkCount: number;
}

/**
 * Detailed performance timing breakdown
 */
export interface MediaPipePerformanceData {
  readonly preprocessingTime: number;
  readonly inferenceTime: number;
  readonly postprocessingTime: number;
}

/**
 * MediaPipe backend execution environment
 */
export type MediaPipeBackend = 'GPU' | 'CPU' | 'UNKNOWN';

/**
 * Model complexity levels for MediaPipe
 * 0 = Lite (fastest, least accurate)
 * 1 = Full (balanced speed and accuracy) 
 * 2 = Heavy (slowest, most accurate)
 */
export type ModelComplexity = 0 | 1 | 2;

// ============================================================================
// FRAME DATA INTERFACES
// ============================================================================

/**
 * Input frame data for pose detection
 * 
 * @interface FrameData
 * @property {number} width - Frame width in pixels
 * @property {number} height - Frame height in pixels
 * @property {PixelFormat} [pixelFormat] - Pixel format of the frame data
 * @property {number} [timestamp] - Frame capture timestamp
 * @property {FrameMetadata} [metadata] - Additional frame information
 */
export interface FrameData {
  readonly width: number;
  readonly height: number;
  readonly pixelFormat?: PixelFormat;
  readonly timestamp?: number;
  readonly metadata?: FrameMetadata;
}

/**
 * Supported pixel formats for frame data
 */
export type PixelFormat = 'RGBA' | 'RGB' | 'YUV420' | 'NV21';

/**
 * Additional metadata for frame data
 */
export interface FrameMetadata {
  readonly orientation?: ImageOrientation;
  readonly quality?: FrameQuality;
  readonly source?: FrameSource;
}

/**
 * Image orientation in degrees
 */
export type ImageOrientation = 0 | 90 | 180 | 270;

/**
 * Frame quality levels
 */
export type FrameQuality = 'low' | 'medium' | 'high';

/**
 * Source of frame data
 */
export type FrameSource = 'camera' | 'file' | 'stream';

// ============================================================================
// DEVICE MONITORING INTERFACES
// ============================================================================

/**
 * Current device state for optimization decisions
 * 
 * @interface DeviceState
 * @property {number} [batteryLevel] - Battery percentage (0-100)
 * @property {ThermalState} [thermalState] - Device thermal condition
 * @property {MemoryPressureLevel} [memoryPressure] - Memory pressure level
 * @property {boolean} [backgroundMode] - Whether app is in background
 * @property {boolean} [isLowPowerMode] - Whether device is in power saving mode
 * @property {number} [timestamp] - When state was captured
 * @property {NetworkConnection} [networkConnection] - Network connectivity type
 * @property {PerformanceMode} [performanceMode] - Device performance profile
 */
export interface DeviceState {
  readonly batteryLevel?: number;
  readonly thermalState?: ThermalState;
  readonly memoryPressure?: MemoryPressureLevel;
  readonly backgroundMode?: boolean;
  readonly isLowPowerMode?: boolean;
  readonly timestamp?: number;
  readonly networkConnection?: NetworkConnection;
  readonly performanceMode?: PerformanceMode;
}

/**
 * Device thermal states
 */
export type ThermalState = 'normal' | 'fair' | 'serious' | 'critical';

/**
 * Memory pressure levels
 */
export type MemoryPressureLevel = 'normal' | 'warning' | 'urgent' | 'critical';

/**
 * Network connection types
 */
export type NetworkConnection = 'wifi' | 'cellular' | 'none';

/**
 * Performance mode profiles
 */
export type PerformanceMode = 'power-saving' | 'balanced' | 'performance';

/**
 * Device performance metrics for monitoring
 */
export interface DevicePerformanceMetrics {
  readonly cpuUsage?: number; // 0-100 percentage
  readonly memoryUsage?: number; // 0-100 percentage  
  readonly temperature?: number; // Celsius
  readonly availableMemory?: number; // MB
  readonly networkLatency?: number; // ms
  readonly storageAvailable?: number; // MB
  readonly batteryTemperature?: number; // Celsius
  readonly gpuUsage?: number; // 0-100 percentage
}

/**
 * Static device capabilities
 */
export interface DeviceCapabilities {
  readonly hasGpu: boolean;
  readonly maxMemoryMb: number;
  readonly cpuCores: number;
  readonly supportedFormats: readonly string[];
  readonly maxResolution: { width: number; height: number };
  readonly thermalThrottleSupported: boolean;
}

// ============================================================================
// ERROR HANDLING TYPES
// ============================================================================

/**
 * Error severity levels for MediaPipe operations
 */
export type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical';

/**
 * Standard error codes for MediaPipe operations
 */
export type MediaPipeErrorCode = 
  | 'MEDIAPIPE_INIT_ERROR'
  | 'MEDIAPIPE_PROCESSING_ERROR' 
  | 'MEDIAPIPE_PERFORMANCE_ERROR'
  | 'MAX_RETRIES_EXCEEDED'
  | 'RECOVERY_FAILED'
  | 'INVALID_FRAME_DATA'
  | 'GPU_NOT_AVAILABLE'
  | 'INSUFFICIENT_MEMORY'
  | 'THERMAL_THROTTLE'
  | 'DEVICE_NOT_SUPPORTED';

/**
 * Result wrapper for operations that can fail
 */
export type Result<T, E = Error> = {
  success: true;
  data: T;
} | {
  success: false;
  error: E;
};

// ============================================================================
// CONFIGURATION TYPES
// ============================================================================

/**
 * MediaPipe configuration interface with validation constraints
 */
export interface MediaPipeConfig {
  // Model Configuration
  readonly modelComplexity: ModelComplexity;
  readonly smoothLandmarks: boolean;
  readonly enableSegmentation: boolean;
  readonly smoothSegmentation: boolean;
  
  // Detection Settings
  readonly minDetectionConfidence: number; // 0.0-1.0
  readonly minTrackingConfidence: number; // 0.0-1.0
  readonly staticImageMode: boolean;
  
  // Performance Settings
  readonly maxNumPoses: number; // 1-10
  readonly enableGpu: boolean;
  
  // Processing Settings  
  readonly imageWidth: number; // 480-1920
  readonly imageHeight: number; // 360-1080
  readonly frameSkipInterval: number; // 1-10
  
  // Quality Settings
  readonly landmarkSmoothingFactor: number; // 0.0-1.0
  readonly visibilityThreshold: number; // 0.0-1.0
  
  // Advanced Settings
  readonly enableMultiThreading?: boolean;
  readonly memoryLimitMb?: number;
  readonly cacheEnabled?: boolean;
  readonly adaptiveQuality?: boolean;
}

/**
 * Exercise types supported by the system
 */
export type ExerciseType = 'pushup' | 'squat' | 'plank' | 'deadlift';

/**
 * Configuration preset names
 */
export type ConfigPreset = 'performance' | 'balanced' | 'accuracy';

// ============================================================================
// UTILITY TYPES
// ============================================================================

/**
 * Utility type for making all properties optional
 */
export type PartialMediaPipeConfig = Partial<MediaPipeConfig>;

/**
 * Utility type for readonly arrays
 */
export type ReadonlyArray<T> = readonly T[];

/**
 * Utility type for optional properties with defaults
 */
export type WithDefaults<T, D> = T & D;

/**
 * MediaPipe landmark indices enum for type-safe landmark access
 */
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

/**
 * Type guard to check if a number is a valid landmark index
 */
export function isValidLandmarkIndex(index: number): index is MediaPipeLandmarkIndex {
  return Number.isInteger(index) && index >= 0 && index <= 32;
}

/**
 * Type guard to check if a value is a valid model complexity
 */
export function isValidModelComplexity(value: unknown): value is ModelComplexity {
  return typeof value === 'number' && (value === 0 || value === 1 || value === 2);
}

/**
 * Type guard to check if backend type is valid
 */
export function isValidBackend(backend: string): backend is MediaPipeBackend {
  return backend === 'GPU' || backend === 'CPU' || backend === 'UNKNOWN';
}