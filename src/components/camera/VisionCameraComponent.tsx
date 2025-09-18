import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useFrameProcessor,
  CameraPermissionStatus,
} from 'react-native-vision-camera';
import { Worklets } from 'react-native-worklets-core';
import { request, PERMISSIONS } from 'react-native-permissions';
import { poseDetectionService, PoseResult, ExerciseAnalysis } from '../../services/PoseDetectionService';
import SkiaOverlay from './SkiaOverlay';

interface VisionCameraComponentProps {
  onPoseDetected?: (poses: any) => void;
  exerciseType?: 'pushup' | 'squat' | 'plank' | 'deadlift';
}

export const VisionCameraComponent: React.FC<VisionCameraComponentProps> = ({
  onPoseDetected,
  exerciseType = 'pushup',
}) => {
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [cameraPermission, setCameraPermission] = useState<CameraPermissionStatus>('not-determined');
  const [currentPose, setCurrentPose] = useState<PoseResult | null>(null);
  const [currentAnalysis, setCurrentAnalysis] = useState<ExerciseAnalysis | null>(null);
  const [isServiceInitialized, setIsServiceInitialized] = useState<boolean>(false);

  const devices = useCameraDevices();
  const device = devices.find(d => d.position === 'back');

  // Handle pose detection results
  const handlePoseDetected = useCallback(async (pose: PoseResult) => {
    if (!pose) return;
    
    setCurrentPose(pose);
    
    // Analyze the pose for the current exercise
    const analysis = poseDetectionService.analyzeExercise(pose, exerciseType);
    setCurrentAnalysis(analysis);
    
    // Notify parent component
    if (onPoseDetected) {
      onPoseDetected({ pose, analysis });
    }
  }, [exerciseType, onPoseDetected]);

  // Frame processor for real-time analysis
  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';
    
    // Skip processing if service not ready
    if (!isServiceInitialized) return;
    
    // Throttle processing to 2 FPS for better performance
    const now = Date.now();
    // Simple time-based throttling without relying on frameProcessor properties
    const processingThreshold = 500; // 500ms = ~2 FPS
    if (Date.now() % processingThreshold < 16) { // Rough processing gate
      
      // Run pose detection asynchronously
      // Run pose detection on JS thread
      (async () => {
        try {
          // Mock frame data for now since we can't pass actual frame
          const pose = await poseDetectionService.detectPose(null as any);
          if (pose) {
            await handlePoseDetected(pose);
          }
        } catch (error) {
          console.error('Frame processing error:', error);
        }
      })();
    }
  }, [isServiceInitialized, handlePoseDetected]);

  // Request camera permissions
  const requestCameraPermission = useCallback(async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'AI Home Training needs camera access to analyze your workout form.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        setHasPermission(granted === PermissionsAndroid.RESULTS.GRANTED);
      } else {
        const result = await request(PERMISSIONS.IOS.CAMERA);
        setHasPermission(result === 'granted');
      }
      
      const permission = await Camera.getCameraPermissionStatus();
      setCameraPermission(permission);
      
      if (permission === 'denied') {
        const newPermission = await Camera.requestCameraPermission();
        setCameraPermission(newPermission);
        setHasPermission(newPermission === 'granted');
      }
    } catch (error) {
      console.error('Permission request failed:', error);
      Alert.alert('Error', 'Failed to request camera permission');
    }
  }, []);

  // Initialize pose detection service
  useEffect(() => {
    const initializeService = async () => {
      try {
        await poseDetectionService.initialize();
        setIsServiceInitialized(true);
        console.log('Pose detection service initialized');
      } catch (error) {
        console.error('Failed to initialize pose detection service:', error);
        // Continue with mock data for development
        setIsServiceInitialized(true);
      }
    };

    initializeService();
  }, []);

  useEffect(() => {
    requestCameraPermission();
  }, [requestCameraPermission]);

  // Reset analysis when exercise type changes
  useEffect(() => {
    poseDetectionService.resetCount();
    setCurrentAnalysis(null);
    setCurrentPose(null);
  }, [exerciseType]);

  if (!hasPermission || cameraPermission !== 'granted') {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>Camera permission is required</Text>
        <TouchableOpacity style={styles.permissionButton} onPress={requestCameraPermission}>
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>No camera device available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        style={styles.camera}
        device={device}
        isActive={isActive}
        frameProcessor={frameProcessor}
        pixelFormat="rgb"
        enableFpsGraph={__DEV__} // Show FPS graph in development
      />
      
      {/* Skia overlay for pose visualization */}
      <SkiaOverlay
        pose={currentPose}
        analysis={currentAnalysis}
        exerciseType={exerciseType}
        showIdealGuide={true}
      />

      {/* Exercise info overlay */}
      <View style={styles.overlay}>
        <View style={styles.exerciseInfo}>
          <Text style={styles.exerciseTitle}>Exercise: {exerciseType.toUpperCase()}</Text>
          <Text style={styles.exerciseStatus}>
            {isServiceInitialized ? 'Analyzing your form...' : 'Initializing AI...'}
          </Text>
          {currentAnalysis && (
            <>
              <Text style={styles.repCount}>Reps: {currentAnalysis.repCount}</Text>
              <Text style={[styles.formScore, { color: currentAnalysis.isValidForm ? '#4FFFB0' : '#FF6B6B' }]}>
                Form: {Math.round(currentAnalysis.formScore)}%
              </Text>
            </>
          )}
        </View>
      </View>
      
      {/* Control buttons */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, !isActive && styles.activeButton]}
          onPress={() => setIsActive(!isActive)}
        >
          <Text style={styles.controlButtonText}>
            {isActive ? 'Pause' : 'Start'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.controlButton, styles.resetButton]}
          onPress={() => {
            poseDetectionService.resetCount();
            setCurrentAnalysis(null);
            setCurrentPose(null);
          }}
        >
          <Text style={styles.controlButtonText}>Reset</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  permissionText: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  permissionButton: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  overlay: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
  },
  exerciseInfo: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  exerciseTitle: {
    color: '#4ECDC4',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  exerciseStatus: {
    color: 'white',
    fontSize: 14,
  },
  controls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
  },
  controlButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  activeButton: {
    backgroundColor: '#4ECDC4',
    borderColor: '#4ECDC4',
  },
  resetButton: {
    backgroundColor: 'rgba(255, 107, 107, 0.8)',
    borderColor: '#FF6B6B',
  },
  controlButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  repCount: {
    color: '#4ECDC4',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 5,
  },
  formScore: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 3,
  },
});

export default VisionCameraComponent;