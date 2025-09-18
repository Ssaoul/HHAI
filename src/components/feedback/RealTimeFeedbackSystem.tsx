/**
 * Real-Time Feedback System
 * Provides visual, audio, and haptic feedback for exercise form and progress
 */

import React, { useEffect, useRef, useState } from 'react';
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
import { RealTimeFeedback } from '../../services/autoWorkoutService';

interface RealTimeFeedbackSystemProps {
  feedback: RealTimeFeedback[];
  onFeedbackComplete?: (feedback: RealTimeFeedback) => void;
  showVisualFeedback?: boolean;
  enableAudio?: boolean;
  enableVibration?: boolean;
}

interface AnimatedFeedbackItem extends RealTimeFeedback {
  id: string;
  opacity: Animated.Value;
  translateY: Animated.Value;
  scale: Animated.Value;
}

const RealTimeFeedbackSystem: React.FC<RealTimeFeedbackSystemProps> = ({
  feedback,
  onFeedbackComplete,
  showVisualFeedback = true,
  enableAudio = true,
  enableVibration = true,
}) => {
  const [activeFeedback, setActiveFeedback] = useState<AnimatedFeedbackItem[]>([]);
  const feedbackQueue = useRef<RealTimeFeedback[]>([]);
  const isProcessing = useRef(false);

  useEffect(() => {
    if (feedback.length > 0) {
      feedbackQueue.current.push(...feedback);
      processFeedbackQueue();
    }
  }, [feedback]);

  const processFeedbackQueue = async () => {
    if (isProcessing.current || feedbackQueue.current.length === 0) return;
    
    isProcessing.current = true;

    while (feedbackQueue.current.length > 0) {
      const nextFeedback = feedbackQueue.current.shift();
      if (nextFeedback) {
        await displayFeedback(nextFeedback);
      }
    }

    isProcessing.current = false;
  };

  const displayFeedback = async (feedbackItem: RealTimeFeedback): Promise<void> => {
    return new Promise((resolve) => {
      const animatedFeedback: AnimatedFeedbackItem = {
        ...feedbackItem,
        id: `${Date.now()}-${Math.random()}`,
        opacity: new Animated.Value(0),
        translateY: new Animated.Value(50),
        scale: new Animated.Value(0.8),
      };

      // Add to active feedback
      setActiveFeedback(prev => [...prev, animatedFeedback]);

      // Trigger haptic feedback
      if (enableVibration && feedbackItem.vibrationEnabled) {
        triggerHapticFeedback(feedbackItem.priority);
      }

      // Trigger audio feedback (simulated - would integrate with TTS in real app)
      if (enableAudio && feedbackItem.audioEnabled) {
        triggerAudioFeedback(feedbackItem);
      }

      // Animate in
      Animated.parallel([
        Animated.timing(animatedFeedback.opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(animatedFeedback.translateY, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(animatedFeedback.scale, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto-dismiss after duration
      setTimeout(() => {
        // Animate out
        Animated.parallel([
          Animated.timing(animatedFeedback.opacity, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(animatedFeedback.translateY, {
            toValue: -50,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(animatedFeedback.scale, {
            toValue: 0.8,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start(() => {
          // Remove from active feedback
          setActiveFeedback(prev => prev.filter(item => item.id !== animatedFeedback.id));
          
          if (onFeedbackComplete) {
            onFeedbackComplete(feedbackItem);
          }
          
          resolve();
        });
      }, feedbackItem.duration);
    });
  };

  const triggerHapticFeedback = (priority: RealTimeFeedback['priority']) => {
    if (Platform.OS === 'android') {
      switch (priority) {
        case 'critical':
          Vibration.vibrate([0, 500, 100, 500]); // Strong double vibration
          break;
        case 'high':
          Vibration.vibrate(400); // Strong single vibration
          break;
        case 'medium':
          Vibration.vibrate(200); // Medium vibration
          break;
        case 'low':
          Vibration.vibrate(100); // Light vibration
          break;
      }
    } else {
      // iOS
      switch (priority) {
        case 'critical':
        case 'high':
          Vibration.vibrate();
          break;
        case 'medium':
        case 'low':
          // Light vibration would require additional iOS haptic feedback library
          Vibration.vibrate();
          break;
      }
    }
  };

  const triggerAudioFeedback = (feedbackItem: RealTimeFeedback) => {
    // In a real implementation, this would use Text-to-Speech
    // For now, we'll log the audio feedback that would be spoken
    console.log(`🔊 Audio Feedback [${feedbackItem.type.toUpperCase()}]: ${feedbackItem.message}`);
    
    // You could integrate with react-native-tts here:
    // import Tts from 'react-native-tts';
    // Tts.speak(feedbackItem.message);
  };

  const getFeedbackIcon = (type: RealTimeFeedback['type']): string => {
    switch (type) {
      case 'form':
        return 'account-check';
      case 'pace':
        return 'speedometer';
      case 'rest':
        return 'pause-circle';
      case 'encouragement':
        return 'thumb-up';
      case 'warning':
        return 'alert';
      default:
        return 'information';
    }
  };

  const getFeedbackColor = (type: RealTimeFeedback['type'], priority: RealTimeFeedback['priority']) => {
    if (priority === 'critical') return colors.error;
    
    switch (type) {
      case 'form':
        return priority === 'high' ? colors.error : colors.warning;
      case 'pace':
        return colors.info;
      case 'rest':
        return colors.warning;
      case 'encouragement':
        return colors.success;
      case 'warning':
        return colors.error;
      default:
        return colors.info;
    }
  };

  const getBorderColor = (priority: RealTimeFeedback['priority']) => {
    switch (priority) {
      case 'critical':
        return colors.error;
      case 'high':
        return colors.warning;
      case 'medium':
        return colors.info;
      case 'low':
        return colors.success;
      default:
        return colors.gray[400];
    }
  };

  if (!showVisualFeedback || activeFeedback.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {activeFeedback.map((item) => (
        <Animated.View
          key={item.id}
          style={[
            styles.feedbackCard,
            {
              borderLeftColor: getBorderColor(item.priority),
              borderLeftWidth: 4,
              opacity: item.opacity,
              transform: [
                { translateY: item.translateY },
                { scale: item.scale }
              ],
            }
          ]}
        >
          <View style={styles.feedbackHeader}>
            <View style={[
              styles.iconContainer,
              { backgroundColor: getFeedbackColor(item.type, item.priority) + '20' }
            ]}>
              <Icon
                name={getFeedbackIcon(item.type)}
                size={20}
                color={getFeedbackColor(item.type, item.priority)}
              />
            </View>
            <View style={styles.feedbackContent}>
              <Text style={[
                styles.feedbackType,
                { color: getFeedbackColor(item.type, item.priority) }
              ]}>
                {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
              </Text>
              <Text style={styles.feedbackMessage}>
                {item.message}
              </Text>
            </View>
            <View style={[
              styles.priorityIndicator,
              {
                backgroundColor: getBorderColor(item.priority),
                width: item.priority === 'critical' ? 12 : item.priority === 'high' ? 10 : 8,
                height: item.priority === 'critical' ? 12 : item.priority === 'high' ? 10 : 8,
              }
            ]} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 120,
    left: 15,
    right: 15,
    zIndex: 1000,
  },
  feedbackCard: {
    backgroundColor: colors.overlay.medium,
    borderRadius: 10,
    marginBottom: 10,
    padding: 15,
    shadowColor: colors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  feedbackContent: {
    flex: 1,
  },
  feedbackType: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  feedbackMessage: {
    fontSize: 14,
    color: colors.white,
    fontWeight: '500',
    lineHeight: 18,
  },
  priorityIndicator: {
    borderRadius: 6,
    marginLeft: 8,
  },
});

export default RealTimeFeedbackSystem;