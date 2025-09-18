/**
 * Exercise Form Feedback System
 * Provides real-time audio and visual feedback for exercise form correction
 */

import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Vibration,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../styles/colors';
import { ExerciseAnalysis } from '../../services/MediaPipeService';

interface ExerciseFeedbackSystemProps {
  analysis: ExerciseAnalysis | null;
  exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift';
  enableVibration?: boolean;
  enableAudio?: boolean;
  showVisualFeedback?: boolean;
}

interface FeedbackState {
  type: 'success' | 'warning' | 'error' | 'info';
  message: string;
  priority: number;
  timestamp: number;
}

const ExerciseFeedbackSystem: React.FC<ExerciseFeedbackSystemProps> = ({
  analysis,
  exerciseType,
  enableVibration = true,
  enableAudio = false,
  showVisualFeedback = true
}) => {
  const [currentFeedback, setCurrentFeedback] = useState<FeedbackState | null>(null);
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackState[]>([]);
  const [repProgress, setRepProgress] = useState(0);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const lastRepCount = useRef(0);
  const lastFormScore = useRef(100);
  const feedbackCooldown = useRef<{ [key: string]: number }>({});

  useEffect(() => {
    if (analysis) {
      processAnalysis(analysis);
    }
  }, [analysis]);

  const processAnalysis = (analysis: ExerciseAnalysis) => {
    const feedback = generateFeedback(analysis);
    
    if (feedback) {
      showFeedback(feedback);
    }

    // Update rep progress
    updateRepProgress(analysis);
    
    // Check for rep completion
    if (analysis.repCount > lastRepCount.current) {
      handleRepCompletion(analysis);
      lastRepCount.current = analysis.repCount;
    }

    // Check for significant form score changes
    if (Math.abs(analysis.formScore - lastFormScore.current) > 15) {
      handleFormScoreChange(analysis.formScore, lastFormScore.current);
      lastFormScore.current = analysis.formScore;
    }
  };

  const generateFeedback = (analysis: ExerciseAnalysis): FeedbackState | null => {
    const now = Date.now();
    
    // Priority feedback (form issues)
    if (analysis.feedback && analysis.feedback.length > 0) {
      const highestPriorityFeedback = analysis.feedback[0]; // Assume first is highest priority
      const feedbackKey = `form_${highestPriorityFeedback}`;
      
      // Check cooldown to avoid spam
      if (feedbackCooldown.current[feedbackKey] && 
          now - feedbackCooldown.current[feedbackKey] < 3000) {
        return null;
      }
      
      feedbackCooldown.current[feedbackKey] = now;
      
      return {
        type: 'warning',
        message: highestPriorityFeedback,
        priority: 3,
        timestamp: now
      };
    }

    // Form score feedback
    if (analysis.formScore < 60) {
      const feedbackKey = 'poor_form';
      if (!feedbackCooldown.current[feedbackKey] || 
          now - feedbackCooldown.current[feedbackKey] > 5000) {
        feedbackCooldown.current[feedbackKey] = now;
        return {
          type: 'error',
          message: `Focus on your form - ${Math.round(analysis.formScore)}% accuracy`,
          priority: 2,
          timestamp: now
        };
      }
    } else if (analysis.formScore > 85) {
      const feedbackKey = 'good_form';
      if (!feedbackCooldown.current[feedbackKey] || 
          now - feedbackCooldown.current[feedbackKey] > 10000) {
        feedbackCooldown.current[feedbackKey] = now;
        return {
          type: 'success',
          message: `Excellent form! Keep it up!`,
          priority: 1,
          timestamp: now
        };
      }
    }

    // Phase-specific feedback
    const phaseFeedback = getPhaseSpecificFeedback(analysis);
    if (phaseFeedback) {
      return phaseFeedback;
    }

    return null;
  };

  const getPhaseSpecificFeedback = (analysis: ExerciseAnalysis): FeedbackState | null => {
    const now = Date.now();
    
    switch (exerciseType) {
      case 'pushup':
        if (analysis.phase === 'down' && analysis.angles?.average) {
          const elbowAngle = analysis.angles.average;
          if (elbowAngle > 100) {
            return {
              type: 'warning',
              message: 'Go lower - bend your elbows more',
              priority: 2,
              timestamp: now
            };
          }
        }
        break;
        
      case 'squat':
        if (analysis.phase === 'down' && analysis.angles?.average) {
          const kneeAngle = analysis.angles.average;
          if (kneeAngle > 110) {
            return {
              type: 'warning',
              message: 'Squat deeper - thighs parallel to floor',
              priority: 2,
              timestamp: now
            };
          }
        }
        break;
        
      case 'plank':
        if (analysis.phase === 'hold') {
          const duration = Math.floor((analysis.angles?.holdDuration || 0) / 1000);
          if (duration > 0 && duration % 10 === 0) { // Every 10 seconds
            return {
              type: 'info',
              message: `${duration} seconds - keep holding!`,
              priority: 1,
              timestamp: now
            };
          }
        }
        break;
        
      case 'deadlift':
        if (analysis.phase === 'up' && analysis.angles?.back) {
          const backAngle = analysis.angles.back;
          if (backAngle < 70 || backAngle > 110) {
            return {
              type: 'warning',
              message: 'Keep your back straight',
              priority: 3,
              timestamp: now
            };
          }
        }
        break;
    }
    
    return null;
  };

  const showFeedback = (feedback: FeedbackState) => {
    setCurrentFeedback(feedback);
    setFeedbackHistory(prev => [...prev.slice(-4), feedback]); // Keep last 5
    
    // Animate feedback appearance
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1.1,
          duration: 150,
          useNativeDriver: true,
        })
      ]),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.delay(2000),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start(() => {
      setCurrentFeedback(null);
    });
    
    // Provide haptic feedback
    if (enableVibration && Platform.OS === 'android') {
      switch (feedback.type) {
        case 'error':
          Vibration.vibrate([0, 200, 100, 200]);
          break;
        case 'warning':
          Vibration.vibrate([0, 100]);
          break;
        case 'success':
          Vibration.vibrate([0, 50]);
          break;
      }
    }
  };

  const updateRepProgress = (analysis: ExerciseAnalysis) => {
    let progress = 0;
    
    switch (exerciseType) {
      case 'pushup':
      case 'squat':
        if (analysis.phase === 'down') {
          progress = 0.5;
        } else if (analysis.phase === 'up') {
          progress = 1;
        }
        break;
        
      case 'plank':
        const duration = (analysis.angles?.holdDuration || 0) / 1000;
        progress = Math.min(duration / 30, 1); // 30-second target
        break;
        
      case 'deadlift':
        if (analysis.phase === 'down') {
          progress = 0.3;
        } else if (analysis.phase === 'up') {
          progress = 1;
        }
        break;
    }
    
    setRepProgress(progress);
  };

  const handleRepCompletion = (analysis: ExerciseAnalysis) => {
    const repFeedback: FeedbackState = {
      type: analysis.formScore > 80 ? 'success' : analysis.formScore > 60 ? 'warning' : 'error',
      message: `Rep ${analysis.repCount} complete! Form: ${Math.round(analysis.formScore)}%`,
      priority: 2,
      timestamp: Date.now()
    };
    
    showFeedback(repFeedback);
    setRepProgress(0);
  };

  const handleFormScoreChange = (newScore: number, oldScore: number) => {
    if (newScore > oldScore + 15) {
      showFeedback({
        type: 'success',
        message: 'Form improving!',
        priority: 1,
        timestamp: Date.now()
      });
    } else if (newScore < oldScore - 15) {
      showFeedback({
        type: 'warning',
        message: 'Watch your form',
        priority: 2,
        timestamp: Date.now()
      });
    }
  };

  const getFeedbackIcon = (type: string): string => {
    switch (type) {
      case 'success': return 'check-circle';
      case 'warning': return 'alert-circle';
      case 'error': return 'close-circle';
      case 'info': return 'information';
      default: return 'information';
    }
  };

  const getFeedbackColor = (type: string): string => {
    switch (type) {
      case 'success': return colors.success;
      case 'warning': return colors.warning;
      case 'error': return colors.error;
      case 'info': return colors.info;
      default: return colors.gray[400];
    }
  };

  if (!showVisualFeedback) return null;

  return (
    <View style={styles.container}>
      {/* Main feedback display */}
      {currentFeedback && (
        <Animated.View
          style={[
            styles.feedbackContainer,
            {
              backgroundColor: getFeedbackColor(currentFeedback.type) + '20',
              borderColor: getFeedbackColor(currentFeedback.type),
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }]
            }
          ]}
        >
          <Icon
            name={getFeedbackIcon(currentFeedback.type)}
            size={24}
            color={getFeedbackColor(currentFeedback.type)}
          />
          <Text style={[styles.feedbackText, { color: getFeedbackColor(currentFeedback.type) }]}>
            {currentFeedback.message}
          </Text>
        </Animated.View>
      )}

      {/* Rep progress indicator */}
      {exerciseType !== 'plank' && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill,
                { 
                  width: `${repProgress * 100}%`,
                  backgroundColor: repProgress > 0.8 ? colors.success : colors.warning
                }
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {exerciseType === 'plank' ? 'Hold Progress' : 'Rep Progress'}
          </Text>
        </View>
      )}

      {/* Recent feedback history */}
      <View style={styles.historyContainer}>
        {feedbackHistory.slice(-3).reverse().map((feedback, index) => (
          <View
            key={`${feedback.timestamp}-${index}`}
            style={[
              styles.historyItem,
              { opacity: 1 - (index * 0.3) }
            ]}
          >
            <Icon
              name={getFeedbackIcon(feedback.type)}
              size={16}
              color={getFeedbackColor(feedback.type)}
            />
            <Text style={[styles.historyText, { color: getFeedbackColor(feedback.type) }]}>
              {feedback.message}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
    justifyContent: 'space-between',
  },
  feedbackContainer: {
    position: 'absolute',
    top: '40%',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    borderWidth: 2,
    elevation: 5,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  feedbackText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
    flex: 1,
  },
  progressContainer: {
    position: 'absolute',
    bottom: 200,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 6,
    backgroundColor: colors.gray[600],
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    color: colors.white,
    fontSize: 12,
    marginTop: 5,
  },
  historyContainer: {
    position: 'absolute',
    top: 120,
    right: 20,
    width: 200,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.black + '40',
    padding: 8,
    borderRadius: 5,
    marginVertical: 2,
  },
  historyText: {
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
  },
});

export default ExerciseFeedbackSystem;