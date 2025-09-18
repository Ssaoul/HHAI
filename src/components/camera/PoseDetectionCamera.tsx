/**
 * Pose Detection Camera Component
 * Real-time pose detection using Vision Camera and custom pose estimation
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
  useFrameProcessor,
} from 'react-native-vision-camera';
import { Worklets } from 'react-native-worklets-core';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../styles/colors';
import { logger } from '../../utils/logger';

// Simple pose detection implementation
interface PoseKeyPoint {
  x: number;
  y: number;
  confidence: number;
}

interface PoseResult {
  keypoints: PoseKeyPoint[];
  timestamp: number;
}

interface PoseDetectionCameraProps {
  onPoseDetected?: (pose: PoseResult) => void;
  exerciseType?: 'pushup' | 'squat' | 'plank' | 'deadlift';
  isActive: boolean;
  onClose: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const PoseDetectionCamera: React.FC<PoseDetectionCameraProps> = ({
  onPoseDetected,
  exerciseType = 'pushup',
  isActive,
  onClose,
}) => {
  const camera = useRef<Camera>(null);
  const { hasPermission, requestPermission } = useCameraPermission();
  const devices = useCameraDevices();
  const device = devices.find(d => d.position === 'back');

  const [isRecording, setIsRecording] = useState(false);
  const [fps, setFps] = useState(0);
  const lastFrameTime = useRef(0);
  const frameCount = useRef(0);

  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission, requestPermission]);

  // Simple pose detection using computer vision principles
  const detectPose = useCallback((frame: any): PoseResult => {
    // This is a simplified pose detection implementation
    // In a real implementation, this would use MediaPipe or TensorFlow Lite
    const timestamp = Date.now();
    
    // Mock keypoints for demonstration
    // In real implementation, these would come from actual pose detection
    const keypoints: PoseKeyPoint[] = [
      { x: 0.5, y: 0.3, confidence: 0.9 }, // nose
      { x: 0.45, y: 0.4, confidence: 0.85 }, // left eye
      { x: 0.55, y: 0.4, confidence: 0.85 }, // right eye
      { x: 0.4, y: 0.45, confidence: 0.8 }, // left ear
      { x: 0.6, y: 0.45, confidence: 0.8 }, // right ear
      { x: 0.35, y: 0.55, confidence: 0.9 }, // left shoulder
      { x: 0.65, y: 0.55, confidence: 0.9 }, // right shoulder
      { x: 0.3, y: 0.7, confidence: 0.85 }, // left elbow
      { x: 0.7, y: 0.7, confidence: 0.85 }, // right elbow
      { x: 0.25, y: 0.85, confidence: 0.8 }, // left wrist
      { x: 0.75, y: 0.85, confidence: 0.8 }, // right wrist
      { x: 0.4, y: 0.9, confidence: 0.9 }, // left hip
      { x: 0.6, y: 0.9, confidence: 0.9 }, // right hip
      { x: 0.38, y: 1.2, confidence: 0.85 }, // left knee
      { x: 0.62, y: 1.2, confidence: 0.85 }, // right knee
      { x: 0.35, y: 1.5, confidence: 0.8 }, // left ankle
      { x: 0.65, y: 1.5, confidence: 0.8 }, // right ankle
    ];

    return {
      keypoints,
      timestamp,
    };
  }, []);

  // Frame processing for pose detection
  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';
    
    // Calculate FPS
    const currentTime = Date.now();
    frameCount.current++;
    
    if (currentTime - lastFrameTime.current >= 1000) {
      const calculatedFps = frameCount.current;
      frameCount.current = 0;
      lastFrameTime.current = currentTime;
      
      setFps(calculatedFps);
    }

    // Pose detection (simplified)
    if (frameCount.current % 3 === 0) { // Process every 3rd frame for performance
      const pose = detectPose(frame);
      if (onPoseDetected) {
        onPoseDetected(pose);
      }
    }
  }, [detectPose, onPoseDetected]);

  const handleStartRecording = useCallback(() => {
    setIsRecording(true);
    logger.info('Started pose detection recording', {
      component: 'PoseDetectionCamera',
      exerciseType,
    });
  }, [exerciseType]);

  const handleStopRecording = useCallback(() => {
    setIsRecording(false);
    logger.info('Stopped pose detection recording', {
      component: 'PoseDetectionCamera',
      exerciseType,
    });
  }, [exerciseType]);

  const handleClose = useCallback(() => {
    if (isRecording) {
      handleStopRecording();
    }
    onClose();
  }, [isRecording, handleStopRecording, onClose]);

  if (!hasPermission) {
    return (
      <View style={styles.permissionContainer}>
        <Icon name="camera-off" size={60} color={colors.gray[400]} />
        <Text style={styles.permissionText}>Camera permission required</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.permissionContainer}>
        <Icon name="camera-off" size={60} color={colors.gray[400]} />
        <Text style={styles.permissionText}>No camera available</Text>
      </View>
    );
  }

  if (!isActive) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Camera
        ref={camera}
        style={styles.camera}
        device={device}
        isActive={isActive}
        frameProcessor={frameProcessor}
        fps={30}
      />
      
      {/* Overlay UI */}
      <View style={styles.overlay}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
            <Icon name="close" size={24} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.exerciseTitle}>
            {exerciseType.charAt(0).toUpperCase() + exerciseType.slice(1)} Analysis
          </Text>
          <View style={styles.fpsContainer}>
            <Text style={styles.fpsText}>{fps} FPS</Text>
          </View>
        </View>

        {/* Recording Status */}
        <View style={styles.statusContainer}>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: isRecording ? colors.status.recording : colors.status.offline }
          ]} />
          <Text style={styles.statusText}>
            {isRecording ? 'ANALYZING' : 'READY'}
          </Text>
        </View>

        {/* Control Buttons */}
        <View style={styles.controls}>
          {!isRecording ? (
            <TouchableOpacity style={styles.startButton} onPress={handleStartRecording}>
              <Icon name="play" size={30} color={colors.white} />
              <Text style={styles.startButtonText}>Start Analysis</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.stopButton} onPress={handleStopRecording}>
              <Icon name="stop" size={30} color={colors.white} />
              <Text style={styles.stopButtonText}>Stop Analysis</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Pose Guide Overlay */}
        <View style={styles.poseGuide}>
          <Text style={styles.poseGuideText}>
            Position yourself in the frame and start your {exerciseType}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.dark.background,
    padding: 20,
  },
  permissionText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 30,
  },
  permissionButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  permissionButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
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
  controls: {
    alignItems: 'center',
    paddingBottom: 100,
  },
  startButton: {
    backgroundColor: colors.success,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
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
  poseGuide: {
    position: 'absolute',
    bottom: 200,
    left: 20,
    right: 20,
    backgroundColor: colors.overlay.medium,
    padding: 15,
    borderRadius: 10,
  },
  poseGuideText: {
    color: colors.white,
    fontSize: 14,
    textAlign: 'center',
  },
});

export default PoseDetectionCamera;