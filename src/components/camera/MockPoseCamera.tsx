/**
 * Mock Pose Detection Camera Component  
 * Simulates MediaPipe pose detection for development and testing
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../styles/colors';
import { logger } from '../../utils/logger';
import { simplePoseDetection, SimplePoseResult } from '../../services/SimplePoseDetection';

interface MockPoseCameraProps {
  onPoseDetected?: (pose: SimplePoseResult) => void;
  exerciseType?: 'pushup' | 'squat' | 'plank' | 'deadlift';
  isActive: boolean;
  onClose: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const MockPoseCamera: React.FC<MockPoseCameraProps> = ({
  onPoseDetected,
  exerciseType = 'pushup',
  isActive,
  onClose,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [fps, setFps] = useState(30);
  const [currentPhase, setCurrentPhase] = useState(0);
  
  // Animation and simulation refs
  const frameInterval = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const phaseInterval = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  // Exercise simulation state
  const [repCount, setRepCount] = useState(0);
  const [exerciseDirection, setExerciseDirection] = useState(1); // 1 = up, -1 = down

  useEffect(() => {
    if (isActive) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      cleanup();
    }

    return cleanup;
  }, [isActive]);

  const cleanup = useCallback(() => {
    if (frameInterval.current) {
      clearInterval(frameInterval.current);
    }
    if (phaseInterval.current) {
      clearInterval(phaseInterval.current);
    }
    setIsRecording(false);
  }, []);

  const startSimulation = useCallback(() => {
    // Simulate exercise phases
    phaseInterval.current = setInterval(() => {
      setCurrentPhase(prev => {
        let newPhase = prev + exerciseDirection * 0.05;
        
        // Handle phase boundaries and rep counting
        if (newPhase >= 1) {
          newPhase = 1;
          setExerciseDirection(-1);
        } else if (newPhase <= 0) {
          newPhase = 0;
          setExerciseDirection(1);
          setRepCount(prev => prev + 1); // Complete rep
        }
        
        return newPhase;
      });
    }, 50);

    // Simulate pose detection frames
    frameInterval.current = setInterval(async () => {
      if (!onPoseDetected) return;

      try {
        const poseResult = await simplePoseDetection.detectPose(
          null, // Mock frame data
          exerciseType,
          currentPhase
        );
        
        if (poseResult) {
          onPoseDetected(poseResult);
        }
      } catch (error) {
        logger.error('Error in mock pose detection', error as Error);
      }
    }, 1000 / 30); // 30 FPS simulation
  }, [onPoseDetected, exerciseType, currentPhase, exerciseDirection]);

  const stopSimulation = useCallback(() => {
    if (frameInterval.current) {
      clearInterval(frameInterval.current);
    }
    if (phaseInterval.current) {
      clearInterval(phaseInterval.current);
    }
  }, []);

  const handleStartRecording = useCallback(() => {
    setIsRecording(true);
    setRepCount(0);
    setCurrentPhase(0);
    setExerciseDirection(1);
    startSimulation();
    
    logger.info('Started mock pose detection recording', {
      component: 'MockPoseCamera',
      exerciseType,
    });
  }, [exerciseType, startSimulation]);

  const handleStopRecording = useCallback(() => {
    setIsRecording(false);
    stopSimulation();
    
    logger.info('Stopped mock pose detection recording', {
      component: 'MockPoseCamera',
      exerciseType,
      totalReps: repCount,
    });
  }, [exerciseType, repCount, stopSimulation]);

  const handleClose = useCallback(() => {
    if (isRecording) {
      handleStopRecording();
    }
    onClose();
  }, [isRecording, handleStopRecording, onClose]);

  const getPhaseDescription = useCallback(() => {
    if (currentPhase < 0.2) return 'Starting Position';
    if (currentPhase < 0.8) return 'In Motion';
    return 'Peak Position';
  }, [currentPhase]);

  const getExerciseVisual = useCallback(() => {
    // Simple visual representation of exercise phase
    const progress = currentPhase * 100;
    
    switch (exerciseType) {
      case 'pushup':
        return currentPhase > 0.5 ? '🏃‍♂️ Down' : '🏃‍♂️ Up';
      case 'squat':
        return currentPhase > 0.5 ? '🤸‍♂️ Down' : '🤸‍♂️ Up';
      case 'plank':
        return '🧘‍♂️ Hold';
      case 'deadlift':
        return currentPhase > 0.5 ? '🏋️‍♂️ Lift' : '🏋️‍♂️ Lower';
      default:
        return '💪 Exercise';
    }
  }, [exerciseType, currentPhase]);

  if (!isActive) return null;

  return (
    <View style={styles.container}>
      {/* Mock camera view */}
      <Animated.View style={[styles.cameraView, { opacity: fadeAnim }]}>
        <View style={styles.mockVideo}>
          <Text style={styles.mockVideoText}>📹 Mock Camera</Text>
          <Text style={styles.exerciseVisual}>{getExerciseVisual()}</Text>
          <Text style={styles.phaseText}>{getPhaseDescription()}</Text>
          
          {/* Progress bar for exercise phase */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[
                styles.progressFill,
                { width: `${currentPhase * 100}%` }
              ]} />
            </View>
            <Text style={styles.progressText}>
              Phase: {Math.round(currentPhase * 100)}%
            </Text>
          </View>
        </View>
      </Animated.View>
      
      {/* Overlay UI */}
      <View style={styles.overlay}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
            <Icon name="close" size={24} color={colors.white} />
          </TouchableOpacity>
          <Text style={styles.exerciseTitle}>
            {exerciseType.charAt(0).toUpperCase() + exerciseType.slice(1)} Simulation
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
            {isRecording ? 'SIMULATING' : 'READY'}
          </Text>
          {isRecording && (
            <Text style={styles.repCounter}>Reps: {repCount}</Text>
          )}
        </View>

        {/* Control Buttons */}
        <View style={styles.controls}>
          {!isRecording ? (
            <TouchableOpacity style={styles.startButton} onPress={handleStartRecording}>
              <Icon name="play" size={30} color={colors.white} />
              <Text style={styles.startButtonText}>Start Simulation</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.stopButton} onPress={handleStopRecording}>
              <Icon name="stop" size={30} color={colors.white} />
              <Text style={styles.stopButtonText}>Stop Simulation</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsTitle}>💡 Mock Mode</Text>
          <Text style={styles.instructionsText}>
            This simulates {exerciseType} movement and pose detection for development and testing.
            In production, this would be replaced with actual camera-based pose detection.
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
  cameraView: {
    flex: 1,
  },
  mockVideo: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.gray[800],
    margin: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
  },
  mockVideoText: {
    fontSize: 24,
    color: colors.white,
    marginBottom: 20,
  },
  exerciseVisual: {
    fontSize: 48,
    marginBottom: 10,
  },
  phaseText: {
    fontSize: 18,
    color: colors.white,
    marginBottom: 20,
  },
  progressContainer: {
    width: 200,
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 10,
    backgroundColor: colors.gray[600],
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  progressText: {
    fontSize: 14,
    color: colors.white,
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
  repCounter: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 15,
  },
  controls: {
    alignItems: 'center',
    paddingBottom: 100,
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
});

export default MockPoseCamera;