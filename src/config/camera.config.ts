/**
 * Camera Configuration for AI Pose Detection
 * Configures react-native-vision-camera settings and optimization parameters
 */

import { CameraDevice } from 'react-native-vision-camera';

export const CameraConfig = {
  // Camera settings
  fps: 30,
  photo: false,
  video: false,
  
  // AI Processing settings  
  frameSkipInterval: 1, // Process every frame initially
  maxFrameSkip: 4, // Max frames to skip for performance
  
  // Frame processing
  targetProcessingTime: 33, // 30fps = 33ms per frame
  maxProcessingTime: 100, // Max acceptable processing time
  
  // Device selection preferences
  preferFrontCamera: true,
  
  // Performance optimization
  adaptiveFrameSkipping: true,
  performanceMonitoring: true,
  
  // Error handling
  maxRetries: 3,
  retryDelay: 1000, // ms
  
  // Pose detection thresholds
  minConfidence: 0.5,
  minKeypoints: 10,
  
  // Debug settings
  showDebugOverlay: __DEV__,
  logFrameProcessing: __DEV__,
};

export const getCameraDevicePreferences = (devices: CameraDevice[]) => {
  // Prefer front camera for exercise analysis
  const frontCamera = devices.find(device => device.position === 'front');
  const backCamera = devices.find(device => device.position === 'back');
  
  if (CameraConfig.preferFrontCamera && frontCamera) {
    return frontCamera;
  }
  
  return backCamera || frontCamera || devices[0];
};

export const getOptimalFrameSkip = (avgProcessingTime: number): number => {
  if (!CameraConfig.adaptiveFrameSkipping) {
    return CameraConfig.frameSkipInterval;
  }
  
  // Dynamic frame skipping based on processing performance
  if (avgProcessingTime < 20) return 1; // Process every frame
  if (avgProcessingTime < 40) return 2; // Skip 1 frame
  if (avgProcessingTime < 60) return 3; // Skip 2 frames
  return Math.min(CameraConfig.maxFrameSkip, 4); // Skip 3 frames max
};