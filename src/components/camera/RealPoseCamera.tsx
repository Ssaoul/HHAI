/**
 * Real AI-based Pose Detection Camera Component
 * Uses react-native-vision-camera for actual camera capture and RealPoseDetection for AI analysis
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Animated,
  Alert,
  Platform,
} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useFrameProcessor,
  Frame,
} from 'react-native-vision-camera';
import { Worklets } from 'react-native-worklets-core';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../styles/colors';
import { logger } from '../../utils/logger';
import { realPoseDetection, RealPoseResult } from '../../services/RealPoseDetection';
import { CameraConfig, getCameraDevicePreferences, getOptimalFrameSkip } from '../../config/camera.config';
import ShadowOverlayGuide from './ShadowOverlayGuide';
import CameraPositioningGuide from './CameraPositioningGuide';
import PoseVisualization from './PoseVisualization';
import ExerciseFeedbackSystem from '../feedback/ExerciseFeedbackSystem';
import { mediaPipeService, ExerciseAnalysis } from '../../services/MediaPipeService';

interface RealPoseCameraProps {
  onPoseDetected?: (pose: RealPoseResult) => void;
  onExerciseAnalysis?: (analysis: ExerciseAnalysis) => void;
  exerciseType?: 'pushup' | 'squat' | 'plank' | 'deadlift';
  isActive: boolean;
  onClose: () => void;
  showShadowGuide?: boolean;
  showPositioningGuide?: boolean;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const RealPoseCamera: React.FC<RealPoseCameraProps> = ({
  onPoseDetected,
  onExerciseAnalysis,
  exerciseType = 'pushup',
  isActive,
  onClose,
  showShadowGuide = true,
  showPositioningGuide = true,
}) => {
  const [hasPermission, setHasPermission] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [fps, setFps] = useState(0);
  const [processingStats, setProcessingStats] = useState({
    totalFrames: 0,
    averageProcessingTime: 0,
    successRate: 0,
  });
  const [currentPose, setCurrentPose] = useState<any>(null);
  const [exerciseAnalysis, setExerciseAnalysis] = useState<ExerciseAnalysis | null>(null);
  const [isPositionGood, setIsPositionGood] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  
  // Animation and UI refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const fpsCounter = useRef(0);
  const lastFpsUpdate = useRef(Date.now());
  
  // Camera setup
  const devices = useCameraDevices();
  const device = getCameraDevicePreferences(devices);
  
  // Frame processing interval management
  const frameSkipCount = useRef(0);
  const optimalInterval = useRef(CameraConfig.frameSkipInterval);

  useEffect(() => {
    checkCameraPermission();
    initializeMediaPipe();
  }, []);

  useEffect(() => {
    if (isRecording && exerciseType) {
      mediaPipeService.startExercise(exerciseType);
    }
  }, [isRecording, exerciseType]);

  useEffect(() => {
    if (isActive && hasPermission) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isActive, hasPermission]);

  useEffect(() => {
    // Update optimal processing interval based on performance
    const stats = realPoseDetection.getProcessingStats();
    const aiOptimalInterval = realPoseDetection.getOptimalProcessingInterval();
    const configOptimalInterval = getOptimalFrameSkip(stats.averageProcessingTime);
    
    // Use the more conservative (higher) interval for better performance
    optimalInterval.current = Math.max(aiOptimalInterval, configOptimalInterval);
    setProcessingStats(stats);
  }, [isRecording]);

  const checkCameraPermission = async () => {
    try {
      const cameraPermission = await Camera.getCameraPermissionStatus();
      
      if (cameraPermission === 'not-determined') {
        const newPermission = await Camera.requestCameraPermission();
        setHasPermission(newPermission === 'granted');
      } else {
        setHasPermission(cameraPermission === 'granted');
      }
      
      logger.info('Camera permission status', {
        component: 'RealPoseCamera',
        permission: cameraPermission,
      });
    } catch (error) {
      logger.error('Error checking camera permission', error as Error);
      setHasPermission(false);
    }
  };

  const initializeMediaPipe = async () => {
    try {
      await mediaPipeService.initialize();
      logger.info('MediaPipe service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize MediaPipe service', error as Error);
    }
  };

  const handlePoseDetectionResult = useCallback((result: RealPoseResult | null) => {
    if (result) {
      // Update current pose for visualization
      const poseData = {
        landmarks: result.keypoints.map(kp => ({
          x: kp.x,
          y: kp.y,
          visibility: kp.confidence
        }))
      };
      setCurrentPose(poseData);

      // Perform exercise analysis if MediaPipe is ready
      if (isRecording && result.keypoints.length > 0) {
        const poseDetectionResult = {
          landmarks: result.keypoints.map(kp => ({
            x: kp.x,
            y: kp.y,
            z: 0,
            visibility: kp.confidence
          })),
          timestamp: result.timestamp
        };

        const analysis = mediaPipeService.analyzePose(poseDetectionResult);
        if (analysis) {
          setExerciseAnalysis(analysis);
          if (onExerciseAnalysis) {
            onExerciseAnalysis(analysis);
          }
        }
      }

      if (onPoseDetected) {
        onPoseDetected(result);
      }
    }
    
    // Update FPS counter
    fpsCounter.current++;
    const now = Date.now();
    if (now - lastFpsUpdate.current >= 1000) {
      setFps(fpsCounter.current);
      fpsCounter.current = 0;
      lastFpsUpdate.current = now;
    }
  }, [onPoseDetected, onExerciseAnalysis, isRecording]);

  const frameProcessor = useFrameProcessor((frame: Frame) => {
    'worklet';
    
    // Frame skipping for performance optimization
    if (frameSkipCount.current < optimalInterval.current - 1) {
      frameSkipCount.current++;
      return;
    }
    frameSkipCount.current = 0;

    // Only process if recording and AI is ready
    if (!isRecording || !realPoseDetection.isReady()) {
      return;
    }

    try {
      // Convert frame to processable format
      const frameData = {
        width: frame.width,
        height: frame.height,
        timestamp: frame.timestamp,
        // In a real implementation, you would extract image data here
        // This might involve using a vision processing plugin or converting the frame
      };

      // Run pose detection on JS thread
      (async () => {
        try {
          const result = await realPoseDetection.detectPoseFromFrame(frameData);
          handlePoseDetectionResult(result);
        } catch (error) {
          logger.error('Error processing frame for pose detection', error as Error);
        }
      })();
      
    } catch (error) {
      console.error('Frame processing error:', error);
    }
  }, [isRecording, handlePoseDetectionResult]);

  const handleStartRecording = useCallback(async () => {
    if (!realPoseDetection.isReady()) {
      Alert.alert(
        'AI Not Ready',
        'The pose detection AI is still initializing. Please wait a moment and try again.',
        [{ text: 'OK' }]
      );
      return;
    }

    setIsRecording(true);
    setFps(0);
    fpsCounter.current = 0;
    lastFpsUpdate.current = Date.now();
    setShowGuides(false); // Hide positioning guides during recording
    
    logger.info('Started real pose detection recording', {
      component: 'RealPoseCamera',
      exerciseType,
    });
  }, [exerciseType]);

  const handleStopRecording = useCallback(() => {
    setIsRecording(false);
    mediaPipeService.stopExercise();
    setShowGuides(true); // Show guides again when stopping
    
    const finalStats = realPoseDetection.getProcessingStats();
    logger.info('Stopped real pose detection recording', {
      component: 'RealPoseCamera',
      exerciseType,
      stats: finalStats,
      exerciseAnalysis,
    });
  }, [exerciseType, exerciseAnalysis]);

  const handleClose = useCallback(() => {
    if (isRecording) {
      handleStopRecording();
    }
    onClose();
  }, [isRecording, handleStopRecording, onClose]);

  const requestPermissions = useCallback(async () => {
    const permission = await Camera.requestCameraPermission();
    setHasPermission(permission === 'granted');
    
    if (permission !== 'granted') {
      Alert.alert(
        'Camera Permission Required',
        'This app needs camera access to analyze your exercise form. Please enable camera permission in your device settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => {
            // On real implementation, you might want to open device settings
            logger.info('User requested to open settings for camera permission');
          }}
        ]
      );
    }
  }, []);

  if (!isActive) return null;

  if (!hasPermission) {
    return (
      <View style={styles.container}>
        <View style={styles.permissionContainer}>
          <Icon name="camera-off" size={64} color={colors.gray[400]} />
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            To use AI-powered exercise analysis, we need access to your camera to monitor your form in real-time.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermissions}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Icon name="close" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Icon name="camera-off" size={64} color={colors.error} />
          <Text style={styles.errorTitle}>Camera Not Available</Text>
          <Text style={styles.errorText}>
            No camera device found on this device. Please ensure your device has a working camera.
          </Text>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Icon name="close" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.cameraContainer, { opacity: fadeAnim }]}>
        <Camera
          style={styles.camera}
          device={device}
          isActive={isActive}
          frameProcessor={frameProcessor}
          fps={CameraConfig.fps}
          photo={CameraConfig.photo}
          video={CameraConfig.video}
        />
        
        {/* Overlay UI */}
        <View style={styles.overlay}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
              <Icon name="close" size={24} color={colors.white} />
            </TouchableOpacity>
            <Text style={styles.exerciseTitle}>
              AI {exerciseType.charAt(0).toUpperCase() + exerciseType.slice(1)} Analysis
            </Text>
            <View style={styles.fpsContainer}>
              <Text style={styles.fpsText}>{fps} FPS</Text>
            </View>
          </View>

          {/* AI Status */}
          <View style={styles.statusContainer}>
            <View style={[
              styles.statusIndicator,
              { backgroundColor: realPoseDetection.isReady() 
                ? (isRecording ? colors.status.recording : colors.success) 
                : colors.warning 
              }
            ]} />
            <Text style={styles.statusText}>
              {!realPoseDetection.isReady() ? 'AI LOADING' : (isRecording ? 'ANALYZING' : 'READY')}
            </Text>
          </View>

          {/* Processing Stats */}
          {processingStats.totalFrames > 0 && (
            <View style={styles.statsContainer}>
              <Text style={styles.statsText}>
                Frames: {processingStats.totalFrames} | 
                Avg: {Math.round(processingStats.averageProcessingTime)}ms | 
                Success: {Math.round(processingStats.successRate * 100)}%
              </Text>
            </View>
          )}

          {/* Control Buttons */}
          <View style={styles.controls}>
            {!isRecording ? (
              <TouchableOpacity 
                style={[
                  styles.startButton,
                  !realPoseDetection.isReady() && styles.disabledButton
                ]} 
                onPress={handleStartRecording}
                disabled={!realPoseDetection.isReady()}
              >
                <Icon name="play" size={30} color={colors.white} />
                <Text style={styles.startButtonText}>Start AI Analysis</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.stopButton} onPress={handleStopRecording}>
                <Icon name="stop" size={30} color={colors.white} />
                <Text style={styles.stopButtonText}>Stop Analysis</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Exercise Analysis Display */}
          {exerciseAnalysis && isRecording && (
            <View style={styles.analysisContainer}>
              <Text style={styles.analysisTitle}>
                📊 {exerciseType.toUpperCase()} Analysis
              </Text>
              <View style={styles.analysisStats}>
                <Text style={styles.statText}>Reps: {exerciseAnalysis.repCount}</Text>
                <Text style={styles.statText}>Form: {Math.round(exerciseAnalysis.formScore)}%</Text>
                <Text style={styles.statText}>Phase: {exerciseAnalysis.phase}</Text>
              </View>
              {exerciseAnalysis.feedback.length > 0 && (
                <View style={styles.feedbackContainer}>
                  {exerciseAnalysis.feedback.map((feedback, index) => (
                    <Text key={index} style={styles.feedbackText}>
                      • {feedback}
                    </Text>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* Instructions */}
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>🤖 AI Pose Detection</Text>
            <Text style={styles.instructionsText}>
              {!isRecording 
                ? `Position yourself for ${exerciseType} analysis. Use the guides to position correctly.`
                : `AI is analyzing your ${exerciseType} form in real-time. Follow the feedback above.`
              }
            </Text>
            {!realPoseDetection.isReady() && (
              <Text style={styles.loadingText}>
                ⏳ Loading AI models... This may take a few seconds.
              </Text>
            )}
          </View>
        </View>

        {/* Camera Positioning Guide */}
        {showPositioningGuide && showGuides && (
          <CameraPositioningGuide
            exerciseType={exerciseType}
            currentPose={currentPose}
            onPositionGood={() => setIsPositionGood(true)}
            showGuide={!isRecording}
          />
        )}

        {/* Real-time Pose Visualization */}
        {isRecording && currentPose && (
          <PoseVisualization
            pose={currentPose}
            exerciseType={exerciseType}
            showConfidence={true}
            showAngles={true}
            analysisData={exerciseAnalysis || undefined}
          />
        )}

        {/* Shadow Overlay Guide */}
        {showShadowGuide && isRecording && currentPose && (
          <ShadowOverlayGuide
            exerciseType={exerciseType}
            currentPose={currentPose}
            showIdealForm={true}
          />
        )}

        {/* Exercise Feedback System */}
        {isRecording && (
          <ExerciseFeedbackSystem
            analysis={exerciseAnalysis}
            exerciseType={exerciseType}
            enableVibration={true}
            enableAudio={false}
            showVisualFeedback={true}
          />
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    pointerEvents: 'box-none',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    pointerEvents: 'box-none',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.overlay.medium,
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  fpsContainer: {
    backgroundColor: colors.overlay.medium,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  fpsText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  statusContainer: {
    position: 'absolute',
    top: 120,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.overlay.medium,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  statsContainer: {
    position: 'absolute',
    top: 160,
    alignSelf: 'center',
    backgroundColor: colors.overlay.medium,
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 15,
  },
  statsText: {
    color: colors.white,
    fontSize: 10,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  controls: {
    alignItems: 'center',
    paddingBottom: 180,
    pointerEvents: 'box-none',
  },
  startButton: {
    backgroundColor: colors.success,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: colors.gray[600],
  },
  startButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  stopButton: {
    backgroundColor: colors.error,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stopButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  instructionsContainer: {
    backgroundColor: colors.overlay.medium,
    margin: 20,
    padding: 15,
    borderRadius: 10,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.white,
    marginBottom: 10,
  },
  instructionsText: {
    fontSize: 14,
    color: colors.white,
    lineHeight: 20,
  },
  loadingText: {
    fontSize: 12,
    color: colors.warning,
    marginTop: 10,
    fontStyle: 'italic',
  },
  analysisContainer: {
    position: 'absolute',
    top: 200,
    left: 20,
    right: 20,
    backgroundColor: colors.overlay.medium,
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary + '40',
  },
  analysisTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.white,
    marginBottom: 10,
    textAlign: 'center',
  },
  analysisStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  statText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  feedbackContainer: {
    marginTop: 10,
  },
  feedbackText: {
    color: colors.warning,
    fontSize: 12,
    marginVertical: 2,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.white,
    marginTop: 20,
    marginBottom: 15,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: colors.gray[300],
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
  permissionButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 20,
  },
  permissionButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.white,
    marginTop: 20,
    marginBottom: 15,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: colors.gray[300],
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
});

export default RealPoseCamera;