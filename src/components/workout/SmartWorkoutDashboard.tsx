/**
 * Smart Workout Dashboard
 * Enhanced exercise tracking with real-time analytics, AI coaching, and self-mode
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
  Alert,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Svg, { Circle, Path, Line } from 'react-native-svg';
import PoseDetectionCamera from '../camera/PoseDetectionCamera';
import ShadowOverlayGuide from '../camera/ShadowOverlayGuide';
import RealTimeFeedbackSystem from '../feedback/RealTimeFeedbackSystem';
import { 
  autoWorkoutService, 
  AutoWorkoutSession, 
  SmartRepCounter, 
  RealTimeFeedback 
} from '../../services/autoWorkoutService';
import { colors } from '../../styles/colors';
import { logger } from '../../utils/logger';

interface SmartWorkoutDashboardProps {
  exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift';
  targetReps?: number;
  targetDuration?: number;
  onComplete?: (session: AutoWorkoutSession) => void;
  onClose?: () => void;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const SmartWorkoutDashboard: React.FC<SmartWorkoutDashboardProps> = ({
  exerciseType,
  targetReps = 10,
  targetDuration,
  onComplete,
  onClose,
}) => {
  const [session, setSession] = useState<AutoWorkoutSession | null>(null);
  const [repCounter, setRepCounter] = useState<SmartRepCounter | null>(null);
  const [feedback, setFeedback] = useState<RealTimeFeedback[]>([]);
  const [currentPose, setCurrentPose] = useState<any>(null);
  const [showShadowGuide, setShowShadowGuide] = useState(true);
  const [isAutoMode, setIsAutoMode] = useState(true);
  const [sessionStarted, setSessionStarted] = useState(false);

  // Animation values
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const formScoreAnim = useRef(new Animated.Value(0)).current;

  // Timers and intervals
  const sessionTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pulseTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    startPulseAnimation();
    return () => {
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (repCounter) {
      // Animate progress
      const progress = repCounter.currentRep / repCounter.targetReps;
      Animated.timing(progressAnim, {
        toValue: progress,
        duration: 500,
        useNativeDriver: false,
      }).start();

      // Pulse animation on rep completion
      if (repCounter.isValidRep) {
        triggerPulse();
      }
    }
  }, [repCounter]);

  const startPulseAnimation = useCallback(() => {
    const pulse = () => {
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
    };

    pulseTimer.current = setInterval(pulse, 2000);
  }, []);

  const triggerPulse = useCallback(() => {
    Animated.sequence([
      Animated.timing(pulseAnim, {
        toValue: 1.3,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleStartSession = useCallback(async () => {
    try {
      const newSession = await autoWorkoutService.startAutoSession(
        exerciseType,
        targetReps,
        targetDuration
      );
      setSession(newSession);
      setSessionStarted(true);
      
      logger.info('Smart workout session started', {
        component: 'SmartWorkoutDashboard',
        exerciseType,
        targetReps,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to start workout session');
      logger.error('Failed to start smart workout session', error as Error);
    }
  }, [exerciseType, targetReps, targetDuration]);

  const handlePoseDetected = useCallback((poseResult: any) => {
    if (!sessionStarted) return;

    setCurrentPose(poseResult);
    
    const result = autoWorkoutService.processPoseData(poseResult);
    
    if (result.repUpdate) {
      setRepCounter(result.repUpdate);
    }
    
    if (result.feedback.length > 0) {
      setFeedback(result.feedback);
    }

    // Check if session is complete
    if (result.repUpdate && result.repUpdate.currentRep >= targetReps) {
      handleCompleteSession();
    }
  }, [sessionStarted, targetReps]);

  const handleCompleteSession = useCallback(async () => {
    try {
      const completedSession = await autoWorkoutService.completeSession();
      if (completedSession && onComplete) {
        onComplete(completedSession);
      }
      setSessionStarted(false);
    } catch (error) {
      logger.error('Error completing session', error as Error);
    }
  }, [onComplete]);

  const handlePauseSession = useCallback(() => {
    autoWorkoutService.pauseSession();
    setSessionStarted(false);
  }, []);

  const handleResumeSession = useCallback(() => {
    autoWorkoutService.resumeSession();
    setSessionStarted(true);
  }, []);

  const cleanup = useCallback(() => {
    if (sessionTimer.current) clearInterval(sessionTimer.current);
    if (pulseTimer.current) clearInterval(pulseTimer.current);
  }, []);

  const renderProgressRing = () => {
    if (!repCounter) return null;

    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    const progress = repCounter.currentRep / repCounter.targetReps;

    return (
      <View style={styles.progressRingContainer}>
        <Svg width={120} height={120} style={styles.progressRing}>
          {/* Background circle */}
          <Circle
            cx={60}
            cy={60}
            r={radius}
            stroke={colors.gray[700]}
            strokeWidth={8}
            fill="none"
          />
          {/* Progress circle */}
          <Circle
            cx={60}
            cy={60}
            r={radius}
            stroke={colors.primary}
            strokeWidth={8}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            strokeLinecap="round"
            transform={`rotate(-90 60 60)`}
          />
        </Svg>
        <View style={styles.progressContent}>
          <Text style={styles.repCountText}>{repCounter.currentRep}</Text>
          <Text style={styles.targetRepsText}>/ {repCounter.targetReps}</Text>
        </View>
      </View>
    );
  };

  const renderFormScoreGauge = () => {
    if (!session?.analytics.averageFormScore) return null;

    const score = session.analytics.averageFormScore;
    const scoreColor = score >= 80 ? colors.success : score >= 60 ? colors.warning : colors.error;

    return (
      <View style={styles.formScoreContainer}>
        <Text style={styles.formScoreLabel}>Form Score</Text>
        <View style={styles.formScoreGauge}>
          <Animated.View
            style={[
              styles.formScoreFill,
              {
                width: `${score}%`,
                backgroundColor: scoreColor,
              }
            ]}
          />
        </View>
        <Text style={[styles.formScoreText, { color: scoreColor }]}>
          {Math.round(score)}%
        </Text>
      </View>
    );
  };

  const renderPhaseIndicator = () => {
    if (!repCounter) return null;

    const phaseIcons = {
      ready: 'play-circle-outline',
      down: 'arrow-down-circle',
      up: 'arrow-up-circle',
      hold: 'pause-circle',
      rest: 'coffee',
      complete: 'check-circle',
    };

    const phaseColors = {
      ready: colors.info,
      down: colors.warning,
      up: colors.success,
      hold: colors.primary,
      rest: colors.gray[400],
      complete: colors.success,
    };

    return (
      <View style={styles.phaseIndicatorContainer}>
        <Icon
          name={phaseIcons[repCounter.phase] || 'help-circle'}
          size={24}
          color={phaseColors[repCounter.phase] || colors.gray[400]}
        />
        <Text style={[
          styles.phaseText,
          { color: phaseColors[repCounter.phase] || colors.gray[400] }
        ]}>
          {repCounter.phase.toUpperCase()}
        </Text>
      </View>
    );
  };

  const renderConfidenceIndicator = () => {
    if (!repCounter) return null;

    const confidence = Math.round(repCounter.confidence * 100);
    const confidenceColor = confidence >= 80 ? colors.success : confidence >= 60 ? colors.warning : colors.error;

    return (
      <View style={styles.confidenceContainer}>
        <Text style={styles.confidenceLabel}>AI Confidence</Text>
        <View style={styles.confidenceBar}>
          <Animated.View
            style={[
              styles.confidenceFill,
              {
                width: `${confidence}%`,
                backgroundColor: confidenceColor,
              }
            ]}
          />
        </View>
        <Text style={[styles.confidenceText, { color: confidenceColor }]}>
          {confidence}%
        </Text>
      </View>
    );
  };

  const renderSessionStats = () => {
    if (!session) return null;

    const duration = session.endTime 
      ? Math.floor((session.endTime.getTime() - session.startTime.getTime()) / 1000)
      : Math.floor((Date.now() - session.startTime.getTime()) / 1000);

    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;

    return (
      <ScrollView horizontal style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Icon name="timer" size={16} color={colors.info} />
          <Text style={styles.statValue}>{minutes}:{seconds.toString().padStart(2, '0')}</Text>
          <Text style={styles.statLabel}>Time</Text>
        </View>
        
        <View style={styles.statItem}>
          <Icon name="fire" size={16} color={colors.error} />
          <Text style={styles.statValue}>{session.analytics.totalReps}</Text>
          <Text style={styles.statLabel}>Calories</Text>
        </View>
        
        <View style={styles.statItem}>
          <Icon name="target" size={16} color={colors.success} />
          <Text style={styles.statValue}>{Math.round(session.analytics.poseAccuracy * 100)}%</Text>
          <Text style={styles.statLabel}>Accuracy</Text>
        </View>
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.black} />
      
      {/* Camera View */}
      <PoseDetectionCamera
        onPoseDetected={handlePoseDetected}
        exerciseType={exerciseType}
        isActive={true}
        onClose={onClose || (() => {})}
      />

      {/* Shadow Guide Overlay */}
      {showShadowGuide && (
        <ShadowOverlayGuide
          exerciseType={exerciseType}
          currentPose={currentPose}
          showIdealForm={true}
        />
      )}

      {/* Real-time Feedback */}
      <RealTimeFeedbackSystem
        feedback={feedback}
        onFeedbackComplete={() => setFeedback([])}
        showVisualFeedback={true}
        enableAudio={true}
        enableVibration={true}
      />

      {/* Dashboard Overlay */}
      <View style={styles.dashboardOverlay}>
        {/* Header Controls */}
        <View style={styles.headerControls}>
          <TouchableOpacity style={styles.controlButton} onPress={onClose}>
            <Icon name="close" size={24} color={colors.white} />
          </TouchableOpacity>
          
          <Text style={styles.exerciseTitle}>
            {exerciseType.charAt(0).toUpperCase() + exerciseType.slice(1)}
          </Text>
          
          <TouchableOpacity 
            style={styles.controlButton} 
            onPress={() => setShowShadowGuide(!showShadowGuide)}
          >
            <Icon 
              name={showShadowGuide ? "eye" : "eye-off"} 
              size={24} 
              color={colors.white} 
            />
          </TouchableOpacity>
        </View>

        {/* Main Dashboard */}
        <Animated.View style={[styles.mainDashboard, { transform: [{ scale: pulseAnim }] }]}>
          {/* Progress Ring */}
          {renderProgressRing()}
          
          {/* Phase Indicator */}
          {renderPhaseIndicator()}
        </Animated.View>

        {/* Secondary Metrics */}
        <View style={styles.secondaryMetrics}>
          {renderFormScoreGauge()}
          {renderConfidenceIndicator()}
        </View>

        {/* Session Stats */}
        {renderSessionStats()}

        {/* Control Panel */}
        <View style={styles.controlPanel}>
          {!sessionStarted ? (
            <TouchableOpacity style={styles.startButton} onPress={handleStartSession}>
              <Icon name="play" size={32} color={colors.white} />
              <Text style={styles.startButtonText}>Start Workout</Text>
            </TouchableOpacity>
          ) : session?.status === 'paused' ? (
            <TouchableOpacity style={styles.resumeButton} onPress={handleResumeSession}>
              <Icon name="play" size={32} color={colors.white} />
              <Text style={styles.resumeButtonText}>Resume</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.activeControls}>
              <TouchableOpacity style={styles.pauseButton} onPress={handlePauseSession}>
                <Icon name="pause" size={24} color={colors.white} />
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.stopButton} onPress={handleCompleteSession}>
                <Icon name="stop" size={24} color={colors.white} />
              </TouchableOpacity>
            </View>
          )}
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
  dashboardOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingBottom: 100,
    paddingHorizontal: 20,
  },
  headerControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  controlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.overlay.medium,
    justifyContent: 'center',
    alignItems: 'center',
  },
  exerciseTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.white,
  },
  mainDashboard: {
    alignItems: 'center',
    marginBottom: 30,
  },
  progressRingContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  progressRing: {
    transform: [{ rotate: '-90deg' }],
  },
  progressContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  repCountText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.white,
  },
  targetRepsText: {
    fontSize: 16,
    color: colors.gray[400],
  },
  phaseIndicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.overlay.medium,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  phaseText: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryMetrics: {
    marginBottom: 20,
  },
  formScoreContainer: {
    backgroundColor: colors.overlay.medium,
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  formScoreLabel: {
    fontSize: 14,
    color: colors.gray[300],
    marginBottom: 8,
  },
  formScoreGauge: {
    height: 8,
    backgroundColor: colors.gray[700],
    borderRadius: 4,
    marginBottom: 8,
  },
  formScoreFill: {
    height: 8,
    borderRadius: 4,
  },
  formScoreText: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  confidenceContainer: {
    backgroundColor: colors.overlay.medium,
    padding: 15,
    borderRadius: 10,
  },
  confidenceLabel: {
    fontSize: 14,
    color: colors.gray[300],
    marginBottom: 8,
  },
  confidenceBar: {
    height: 6,
    backgroundColor: colors.gray[700],
    borderRadius: 3,
    marginBottom: 8,
  },
  confidenceFill: {
    height: 6,
    borderRadius: 3,
  },
  confidenceText: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  statsContainer: {
    marginBottom: 20,
  },
  statItem: {
    backgroundColor: colors.overlay.medium,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginRight: 10,
    minWidth: 80,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.white,
    marginTop: 5,
  },
  statLabel: {
    fontSize: 12,
    color: colors.gray[400],
    marginTop: 2,
  },
  controlPanel: {
    alignItems: 'center',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success,
    paddingHorizontal: 40,
    paddingVertical: 18,
    borderRadius: 30,
  },
  startButtonText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  resumeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 40,
    paddingVertical: 18,
    borderRadius: 30,
  },
  resumeButtonText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  activeControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: 200,
  },
  pauseButton: {
    backgroundColor: colors.warning,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stopButton: {
    backgroundColor: colors.error,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default SmartWorkoutDashboard;