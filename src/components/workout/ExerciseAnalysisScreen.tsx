/**
 * Exercise Analysis Screen with MediaPipe Integration
 * Real-time exercise form analysis and feedback
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import MockPoseCamera from '../camera/MockPoseCamera';
import RealPoseCamera from '../camera/RealPoseCamera';
import { MediaPipeService, ExerciseAnalysis, mediaPipeService } from '../../services/MediaPipeService';
import { SimplePoseResult } from '../../services/SimplePoseDetection';
import { RealPoseResult, realPoseDetection } from '../../services/RealPoseDetection';
import { colors } from '../../styles/colors';
import { designSystem, commonStyles } from '../../styles/designSystem';
import { logger } from '../../utils/logger';

interface ExerciseAnalysisScreenProps {
  visible: boolean;
  onClose: () => void;
  exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift';
  workoutName: string;
  onComplete?: (analysisData: ExerciseAnalysisData) => void;
}

interface ExerciseAnalysisData {
  totalReps: number;
  averageFormScore: number;
  duration: number;
  formFeedback: string[];
  performanceData: {
    timestamp: number;
    repCount: number;
    formScore: number;
    phase: string;
  }[];
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const ExerciseAnalysisScreen: React.FC<ExerciseAnalysisScreenProps> = ({
  visible,
  onClose,
  exerciseType,
  workoutName,
  onComplete,
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState<ExerciseAnalysis | null>(null);
  const [analysisHistory, setAnalysisHistory] = useState<ExerciseAnalysisData['performanceData']>([]);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [useRealAI, setUseRealAI] = useState(true);
  const [showCameraSelection, setShowCameraSelection] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scoreAnim = useRef(new Animated.Value(0)).current;
  const repCountAnim = useRef(new Animated.Value(0)).current;

  // Exercise phase tracking
  const [currentPhase, setCurrentPhase] = useState(0);
  const phaseUpdateTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (visible) {
      initializeAnalysis();
      startPhaseSimulation();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      stopPhaseSimulation();
      setIsAnalyzing(false);
      setCurrentAnalysis(null);
      setAnalysisHistory([]);
    }

    return () => {
      stopPhaseSimulation();
    };
  }, [visible]);

  // Animate score and rep count changes
  useEffect(() => {
    if (currentAnalysis) {
      Animated.parallel([
        Animated.spring(scoreAnim, {
          toValue: currentAnalysis.formScore / 100,
          useNativeDriver: false,
        }),
        Animated.spring(repCountAnim, {
          toValue: currentAnalysis.repCount,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [currentAnalysis, scoreAnim, repCountAnim]);

  const initializeAnalysis = useCallback(async () => {
    try {
      await mediaPipeService.initialize();
      logger.info('Exercise analysis initialized', {
        component: 'ExerciseAnalysisScreen',
        exerciseType,
      });
    } catch (error) {
      logger.error('Failed to initialize exercise analysis', error as Error);
    }
  }, [exerciseType]);

  const startPhaseSimulation = useCallback(() => {
    // Simulate exercise phases for demonstration
    let phase = 0;
    let direction = 1;
    
    phaseUpdateTimer.current = setInterval(() => {
      phase += direction * 0.1;
      
      if (phase >= 1) {
        direction = -1;
      } else if (phase <= 0) {
        direction = 1;
      }
      
      setCurrentPhase(phase);
    }, 100);
  }, []);

  const stopPhaseSimulation = useCallback(() => {
    if (phaseUpdateTimer.current) {
      clearInterval(phaseUpdateTimer.current);
    }
  }, []);

  const handlePoseDetected = useCallback(async (poseResult: SimplePoseResult | RealPoseResult) => {
    if (!isAnalyzing) return;

    try {
      // Convert pose result and analyze
      mediaPipeService.startExercise(exerciseType);
      
      // Convert pose result to MediaPipe format
      let analysisResult;
      
      if ('keypoints' in poseResult && Array.isArray(poseResult.keypoints)) {
        // RealPoseResult format
        const realPose = poseResult as RealPoseResult;
        const mockPoseResult = {
          landmarks: realPose.keypoints.map(kp => ({
            x: kp.x,
            y: kp.y,
            z: 0,
            visibility: kp.confidence,
          })),
          timestamp: realPose.timestamp,
        };
        analysisResult = mediaPipeService.analyzePose(mockPoseResult);
      } else {
        // SimplePoseResult format (from mock camera)
        const simplePose = poseResult as SimplePoseResult;
        const mockPoseResult = {
          landmarks: simplePose.keypoints.map(kp => ({
            x: kp.x,
            y: kp.y,
            z: 0,
            visibility: kp.confidence,
          })),
          timestamp: simplePose.timestamp,
        };
        analysisResult = mediaPipeService.analyzePose(mockPoseResult);
      }
      
      if (analysisResult) {
        setCurrentAnalysis(analysisResult);
        
        // Record performance data
        const performanceEntry = {
          timestamp: Date.now(),
          repCount: analysisResult.repCount,
          formScore: analysisResult.formScore,
          phase: analysisResult.phase,
        };
        
        setAnalysisHistory(prev => [...prev, performanceEntry]);
        
        logger.debug('Exercise analysis updated', {
          component: 'ExerciseAnalysisScreen',
          repCount: analysisResult.repCount,
          formScore: analysisResult.formScore,
          phase: analysisResult.phase,
          aiType: useRealAI ? 'real' : 'mock',
        });
      }
    } catch (error) {
      logger.error('Error analyzing pose', error as Error);
    }
  }, [isAnalyzing, exerciseType, useRealAI]);

  const handleStartAnalysis = useCallback(() => {
    setIsAnalyzing(true);
    setStartTime(Date.now());
    mediaPipeService.startExercise(exerciseType);
    
    logger.info('Started exercise analysis', {
      component: 'ExerciseAnalysisScreen',
      exerciseType,
    });
  }, [exerciseType]);

  const handleStopAnalysis = useCallback(() => {
    setIsAnalyzing(false);
    mediaPipeService.stopExercise();
    
    if (startTime && currentAnalysis) {
      const duration = Date.now() - startTime;
      const averageFormScore = analysisHistory.length > 0 
        ? analysisHistory.reduce((sum, entry) => sum + entry.formScore, 0) / analysisHistory.length
        : currentAnalysis.formScore;
      
      const analysisData: ExerciseAnalysisData = {
        totalReps: currentAnalysis.repCount,
        averageFormScore,
        duration,
        formFeedback: currentAnalysis.feedback,
        performanceData: analysisHistory,
      };
      
      if (onComplete) {
        onComplete(analysisData);
      }
      
      logger.info('Completed exercise analysis', {
        component: 'ExerciseAnalysisScreen',
        totalReps: analysisData.totalReps,
        averageFormScore: analysisData.averageFormScore,
        duration: analysisData.duration,
      });
    }
  }, [startTime, currentAnalysis, analysisHistory, onComplete]);

  const getExerciseInstructions = useCallback(() => {
    switch (exerciseType) {
      case 'pushup':
        return 'Keep your body straight and lower until elbows reach 90°';
      case 'squat':
        return 'Lower until hips go below knees, keep chest up';
      case 'plank':
        return 'Hold straight line from head to heels';
      case 'deadlift':
        return 'Hinge at hips, keep back straight, drive with hips';
      default:
        return 'Follow proper form for best results';
    }
  }, [exerciseType]);

  const getFormScoreColor = useCallback((score: number) => {
    if (score >= 80) return colors.success;
    if (score >= 60) return colors.warning;
    return colors.error;
  }, []);

  const renderFeedbackItem = useCallback((feedback: string, index: number) => (
    <View key={index} style={styles.feedbackItem}>
      <Icon name="alert-circle" size={16} color={colors.warning} />
      <Text style={styles.feedbackText}>{feedback}</Text>
    </View>
  ), []);

  const handleSwitchToMock = useCallback(() => {
    Alert.alert(
      'Switch to Mock Mode',
      'This will use simulated pose detection instead of real AI. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Switch to Mock', 
          onPress: () => {
            setUseRealAI(false);
            logger.info('Switched to mock pose detection', { component: 'ExerciseAnalysisScreen' });
          }
        }
      ]
    );
  }, []);

  const handleSwitchToReal = useCallback(() => {
    setUseRealAI(true);
    logger.info('Switched to real AI pose detection', { component: 'ExerciseAnalysisScreen' });
  }, []);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      presentationStyle="fullScreen"
      animationType="slide"
    >
      <View style={styles.container}>
        {useRealAI ? (
          <RealPoseCamera
            onPoseDetected={handlePoseDetected}
            exerciseType={exerciseType}
            isActive={visible}
            onClose={onClose}
          />
        ) : (
          <MockPoseCamera
            onPoseDetected={handlePoseDetected}
            exerciseType={exerciseType}
            isActive={visible}
            onClose={onClose}
          />
        )}
        
        {/* Analysis Overlay */}
        <Animated.View style={[styles.analysisOverlay, { opacity: fadeAnim }]}>
          {/* Exercise Info */}
          <View style={styles.exerciseInfo}>
            <Text style={styles.exerciseTitle}>
              {exerciseType.charAt(0).toUpperCase() + exerciseType.slice(1)} Analysis
            </Text>
            <Text style={styles.workoutName}>{workoutName}</Text>
            <Text style={styles.instructions}>{getExerciseInstructions()}</Text>
          </View>

          {/* Real-time Metrics */}
          {currentAnalysis && (
            <View style={styles.metricsContainer}>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Reps</Text>
                <Animated.Text style={styles.metricValue}>
                  {repCountAnim}
                </Animated.Text>
              </View>
              
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Form Score</Text>
                <Animated.Text style={[
                  styles.metricValue,
                  { color: getFormScoreColor(currentAnalysis.formScore) }
                ]}>
                  {Math.round(currentAnalysis.formScore)}%
                </Animated.Text>
              </View>
              
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Phase</Text>
                <Text style={styles.metricValue}>
                  {currentAnalysis.phase.toUpperCase()}
                </Text>
              </View>
            </View>
          )}

          {/* Feedback Panel */}
          {currentAnalysis && currentAnalysis.feedback.length > 0 && (
            <View style={styles.feedbackContainer}>
              <Text style={styles.feedbackTitle}>Form Tips</Text>
              {currentAnalysis.feedback.map(renderFeedbackItem)}
            </View>
          )}

          {/* AI Mode Toggle */}
          <View style={styles.aiModeContainer}>
            <Text style={styles.aiModeLabel}>AI Mode:</Text>
            <TouchableOpacity 
              style={[styles.aiModeButton, useRealAI && styles.aiModeButtonActive]} 
              onPress={handleSwitchToReal}
            >
              <Icon name="robot" size={16} color={useRealAI ? colors.white : colors.gray[400]} />
              <Text style={[styles.aiModeText, useRealAI && styles.aiModeTextActive]}>Real AI</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.aiModeButton, !useRealAI && styles.aiModeButtonActive]} 
              onPress={handleSwitchToMock}
            >
              <Icon name="play-outline" size={16} color={!useRealAI ? colors.white : colors.gray[400]} />
              <Text style={[styles.aiModeText, !useRealAI && styles.aiModeTextActive]}>Mock</Text>
            </TouchableOpacity>
          </View>

          {/* Control Button */}
          <View style={styles.controlContainer}>
            {!isAnalyzing ? (
              <TouchableOpacity style={styles.startButton} onPress={handleStartAnalysis}>
                <Icon name="play" size={24} color={colors.white} />
                <Text style={styles.startButtonText}>Start Analysis</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.stopButton} onPress={handleStopAnalysis}>
                <Icon name="stop" size={24} color={colors.white} />
                <Text style={styles.stopButtonText}>Stop Analysis</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.dark.background,
  },
  
  // Analysis Overlay
  analysisOverlay: {
    position: 'absolute',
    top: designSystem.spacing['4xl'],
    left: designSystem.spacing.lg,
    right: designSystem.spacing.lg,
    bottom: designSystem.spacing['6xl'],
    justifyContent: 'space-between',
  },
  
  // Exercise Info Card
  exerciseInfo: {
    ...commonStyles.glassCard,
    backgroundColor: colors.glass.dark,
    padding: designSystem.spacing.lg,
    marginBottom: designSystem.spacing.lg,
  },
  exerciseTitle: {
    ...designSystem.typography.h3,
    color: colors.white,
    marginBottom: designSystem.spacing.xs,
  },
  workoutName: {
    ...designSystem.typography.bodySmall,
    color: colors.gray[300],
    marginBottom: designSystem.spacing.md,
    opacity: 0.8,
  },
  instructions: {
    ...designSystem.typography.body,
    color: colors.white,
    lineHeight: 22,
  },
  
  // Metrics Container
  metricsContainer: {
    ...commonStyles.flexRow,
    justifyContent: 'space-around',
    ...commonStyles.glassCard,
    backgroundColor: colors.glass.dark,
    padding: designSystem.spacing.xl,
    marginBottom: designSystem.spacing.lg,
  },
  metric: {
    ...commonStyles.centerContent,
    flex: 1,
  },
  metricLabel: {
    ...designSystem.typography.caption,
    color: colors.gray[300],
    marginBottom: designSystem.spacing.sm,
    textTransform: 'uppercase',
  },
  metricValue: {
    ...designSystem.typography.display,
    color: colors.white,
    fontSize: 28,
    textAlign: 'center',
  },
  
  // Feedback Container
  feedbackContainer: {
    ...commonStyles.glassCard,
    backgroundColor: colors.glass.dark,
    padding: designSystem.spacing.lg,
    marginBottom: designSystem.spacing.lg,
  },
  feedbackTitle: {
    ...designSystem.typography.h5,
    color: colors.white,
    marginBottom: designSystem.spacing.md,
    ...commonStyles.flexRow,
  },
  feedbackItem: {
    ...commonStyles.flexRow,
    alignItems: 'flex-start',
    marginBottom: designSystem.spacing.sm,
    backgroundColor: colors.glass.light,
    padding: designSystem.spacing.md,
    borderRadius: designSystem.radius.md,
  },
  feedbackText: {
    ...designSystem.typography.body,
    color: colors.white,
    marginLeft: designSystem.spacing.sm,
    flex: 1,
    lineHeight: 20,
  },
  
  // AI Mode Toggle
  aiModeContainer: {
    ...commonStyles.flexRow,
    ...commonStyles.centerContent,
    justifyContent: 'center',
    ...commonStyles.glassCard,
    backgroundColor: colors.glass.dark,
    padding: designSystem.spacing.lg,
    marginBottom: designSystem.spacing.lg,
  },
  aiModeLabel: {
    ...designSystem.typography.label,
    color: colors.white,
    marginRight: designSystem.spacing.lg,
  },
  aiModeButton: {
    ...commonStyles.flexRow,
    ...commonStyles.centerContent,
    paddingHorizontal: designSystem.spacing.md,
    paddingVertical: designSystem.spacing.sm,
    borderRadius: designSystem.radius.xl,
    backgroundColor: colors.gray[800],
    marginHorizontal: designSystem.spacing.xs,
    borderWidth: 1,
    borderColor: colors.gray[700],
    minWidth: 80,
  },
  aiModeButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    ...designSystem.shadows.sm,
  },
  aiModeText: {
    ...designSystem.typography.labelSmall,
    color: colors.gray[400],
    marginLeft: designSystem.spacing.xs,
  },
  aiModeTextActive: {
    color: colors.white,
    fontWeight: '600',
  },
  
  // Control Container
  controlContainer: {
    ...commonStyles.centerContent,
  },
  startButton: {
    ...designSystem.components.modernButton,
    backgroundColor: colors.success,
    paddingHorizontal: designSystem.spacing['3xl'],
    paddingVertical: designSystem.spacing.lg,
  },
  startButtonText: {
    ...designSystem.typography.button,
    color: colors.white,
    marginLeft: designSystem.spacing.sm,
  },
  stopButton: {
    ...designSystem.components.modernButton,
    backgroundColor: colors.error,
    paddingHorizontal: designSystem.spacing['3xl'],
    paddingVertical: designSystem.spacing.lg,
  },
  stopButtonText: {
    ...designSystem.typography.button,
    color: colors.white,
    marginLeft: designSystem.spacing.sm,
  },
});

export default ExerciseAnalysisScreen;