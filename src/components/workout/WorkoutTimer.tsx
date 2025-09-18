import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Dimensions,
  Alert,
  Platform,
  Vibration,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps?: number;
  duration_seconds?: number;
  rest_seconds: number;
}

interface WorkoutTimerProps {
  exercises: Exercise[];
  visible: boolean;
  onClose: () => void;
  onComplete: (sessionData: WorkoutSessionData) => void;
  workoutName: string;
}

interface WorkoutSessionData {
  totalDuration: number;
  exercisesCompleted: number;
  caloriesBurned: number;
  performanceData: ExercisePerformance[];
}

interface ExercisePerformance {
  exerciseId: string;
  setsCompleted: number;
  totalTime: number;
  restTime: number;
  intensity: 'low' | 'medium' | 'high';
}

type TimerPhase = 'exercise' | 'rest' | 'preparation' | 'complete';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const WorkoutTimer: React.FC<WorkoutTimerProps> = ({
  exercises,
  visible,
  onClose,
  onComplete,
  workoutName,
}) => {
  // Timer state
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [phase, setPhase] = useState<TimerPhase>('preparation');
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  
  // Session tracking
  const [sessionStartTime] = useState(Date.now());
  const [totalElapsedTime, setTotalElapsedTime] = useState(0);
  const [performanceData, setPerformanceData] = useState<ExercisePerformance[]>([]);
  
  // Animation values
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const colorAnim = useRef(new Animated.Value(0)).current;
  
  // Refs
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const exerciseStartTimeRef = useRef<number>(0);
  const setStartTimeRef = useRef<number>(0);
  
  const currentExercise = exercises[currentExerciseIndex];
  const isLastExercise = currentExerciseIndex === exercises.length - 1;
  const isLastSet = currentSet === currentExercise?.sets;

  // Initialize timer when exercise changes
  useEffect(() => {
    if (!currentExercise) return;
    
    if (phase === 'preparation') {
      setTimeRemaining(5); // 5 second prep time
    } else if (phase === 'exercise') {
      const exerciseTime = currentExercise.duration_seconds || 30;
      setTimeRemaining(exerciseTime);
      exerciseStartTimeRef.current = Date.now();
      setStartTimeRef.current = Date.now();
    } else if (phase === 'rest') {
      setTimeRemaining(currentExercise.rest_seconds);
    }
  }, [currentExercise, phase, currentSet]);

  // Main timer logic
  useEffect(() => {
    if (!isRunning || isPaused || timeRemaining <= 0) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        const newTime = prev - 1;
        setTotalElapsedTime(Date.now() - sessionStartTime);
        
        // Animate progress
        const progress = currentExercise 
          ? (currentExercise.duration_seconds || 30 - newTime) / (currentExercise.duration_seconds || 30)
          : 0;
        
        Animated.timing(progressAnim, {
          toValue: progress,
          duration: 100,
          useNativeDriver: false,
        }).start();
        
        return newTime;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRunning, isPaused, timeRemaining, currentExercise, sessionStartTime]);

  // Handle timer completion
  useEffect(() => {
    if (timeRemaining <= 0 && isRunning) {
      handleTimerComplete();
    }
  }, [timeRemaining, isRunning]);

  const handleTimerComplete = useCallback(() => {
    // Vibration and sound feedback
    if (Platform.OS === 'ios') {
      Vibration.vibrate([0, 500, 200, 500]);
    } else {
      Vibration.vibrate(500);
    }

    if (phase === 'preparation') {
      // Start exercise
      setPhase('exercise');
      setIsRunning(true);
      startPulseAnimation();
    } else if (phase === 'exercise') {
      // Record performance data
      recordExercisePerformance();
      
      if (isLastSet && isLastExercise) {
        // Workout complete
        completeWorkout();
      } else if (isLastSet) {
        // Next exercise
        moveToNextExercise();
      } else {
        // Rest period
        setPhase('rest');
        startColorAnimation('rest');
      }
    } else if (phase === 'rest') {
      // Next set
      setCurrentSet(prev => prev + 1);
      setPhase('exercise');
      startColorAnimation('exercise');
    }
  }, [phase, isLastSet, isLastExercise, currentExercise, currentSet]);

  const recordExercisePerformance = useCallback(() => {
    const exerciseEndTime = Date.now();
    const exerciseDuration = exerciseEndTime - exerciseStartTimeRef.current;
    const setDuration = exerciseEndTime - setStartTimeRef.current;
    
    setPerformanceData(prev => {
      const existingIndex = prev.findIndex(p => p.exerciseId === currentExercise.id);
      const intensity = calculateIntensity(setDuration, currentExercise.duration_seconds || 30);
      
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          setsCompleted: currentSet,
          totalTime: updated[existingIndex].totalTime + setDuration,
          intensity,
        };
        return updated;
      } else {
        return [...prev, {
          exerciseId: currentExercise.id,
          setsCompleted: currentSet,
          totalTime: setDuration,
          restTime: 0,
          intensity,
        }];
      }
    });
  }, [currentExercise, currentSet]);

  const calculateIntensity = (actualTime: number, targetTime: number): 'low' | 'medium' | 'high' => {
    const ratio = actualTime / (targetTime * 1000);
    if (ratio < 0.8) return 'high';
    if (ratio < 1.2) return 'medium';
    return 'low';
  };

  const moveToNextExercise = useCallback(() => {
    setCurrentExerciseIndex(prev => prev + 1);
    setCurrentSet(1);
    setPhase('preparation');
    setIsRunning(true);
  }, []);

  const completeWorkout = useCallback(() => {
    setPhase('complete');
    setIsRunning(false);
    
    const sessionData: WorkoutSessionData = {
      totalDuration: Math.floor(totalElapsedTime / 1000),
      exercisesCompleted: exercises.length,
      caloriesBurned: calculateCaloriesBurned(),
      performanceData,
    };
    
    setTimeout(() => {
      onComplete(sessionData);
    }, 2000);
  }, [totalElapsedTime, exercises.length, performanceData, onComplete]);

  const calculateCaloriesBurned = (): number => {
    // Simple calorie calculation based on exercise time and intensity
    const totalMinutes = totalElapsedTime / (1000 * 60);
    const averageIntensity = performanceData.reduce((acc, data) => {
      const intensityValue = data.intensity === 'high' ? 1.5 : data.intensity === 'medium' ? 1.2 : 1.0;
      return acc + intensityValue;
    }, 0) / performanceData.length;
    
    return Math.round(totalMinutes * 8 * (averageIntensity || 1.2)); // Base 8 calories per minute
  };

  const startPulseAnimation = useCallback(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const startColorAnimation = useCallback((nextPhase: TimerPhase) => {
    const toValue = nextPhase === 'exercise' ? 1 : nextPhase === 'rest' ? 0.5 : 0;
    Animated.timing(colorAnim, {
      toValue,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, []);

  const handlePlayPause = useCallback(() => {
    if (phase === 'preparation') {
      setIsRunning(true);
    } else {
      setIsPaused(prev => !prev);
    }
  }, [phase]);

  const handleSkipExercise = useCallback(() => {
    Alert.alert(
      'Skip Exercise',
      'Are you sure you want to skip this exercise?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Skip', 
          style: 'destructive',
          onPress: () => {
            if (isLastExercise) {
              completeWorkout();
            } else {
              moveToNextExercise();
            }
          }
        },
      ]
    );
  }, [isLastExercise, completeWorkout, moveToNextExercise]);

  const handleQuit = useCallback(() => {
    Alert.alert(
      'Quit Workout',
      'Are you sure you want to quit? Your progress will be lost.',
      [
        { text: 'Continue', style: 'cancel' },
        { 
          text: 'Quit', 
          style: 'destructive',
          onPress: onClose
        },
      ]
    );
  }, [onClose]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(Math.abs(seconds) / 60);
    const secs = Math.abs(seconds) % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getPhaseColor = (): string => {
    switch (phase) {
      case 'exercise': return '#4ECDC4';
      case 'rest': return '#FFD93D';
      case 'preparation': return '#95E77E';
      case 'complete': return '#FF6B6B';
      default: return '#4ECDC4';
    }
  };

  const getPhaseMessage = (): string => {
    switch (phase) {
      case 'preparation': return 'Get Ready!';
      case 'exercise': return 'Exercise Time!';
      case 'rest': return 'Rest Time';
      case 'complete': return 'Workout Complete!';
      default: return '';
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" statusBarHidden>
      <View style={[styles.container, { backgroundColor: getPhaseColor() + '20' }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleQuit} style={styles.headerButton}>
            <Icon name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.workoutName}>{workoutName}</Text>
          <TouchableOpacity onPress={handleSkipExercise} style={styles.headerButton}>
            <Icon name="skip-next" size={24} color="#333" />
          </TouchableOpacity>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                  backgroundColor: getPhaseColor(),
                },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            Exercise {currentExerciseIndex + 1} of {exercises.length} • Set {currentSet} of {currentExercise?.sets}
          </Text>
        </View>

        {/* Main Timer Display */}
        <View style={styles.timerContainer}>
          <Text style={styles.phaseMessage}>{getPhaseMessage()}</Text>
          <Text style={styles.exerciseName}>{currentExercise?.name}</Text>
          
          <Animated.View style={[styles.timerCircle, { transform: [{ scale: pulseAnim }] }]}>
            <Text style={[styles.timerText, { color: getPhaseColor() }]}>
              {formatTime(timeRemaining)}
            </Text>
          </Animated.View>
          
          {phase === 'exercise' && (
            <Text style={styles.instructionText}>
              {currentExercise.reps ? `${currentExercise.reps} reps` : 'Hold the position'}
            </Text>
          )}
        </View>

        {/* Controls */}
        <View style={styles.controlsContainer}>
          <TouchableOpacity
            style={[styles.controlButton, styles.playPauseButton]}
            onPress={handlePlayPause}>
            <Icon
              name={isPaused ? 'play' : isRunning ? 'pause' : 'play'}
              size={32}
              color="#fff"
            />
          </TouchableOpacity>
        </View>

        {/* Session Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Icon name="clock-outline" size={20} color="#666" />
            <Text style={styles.statText}>{formatTime(Math.floor(totalElapsedTime / 1000))}</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="fire" size={20} color="#666" />
            <Text style={styles.statText}>{calculateCaloriesBurned()} cal</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="target" size={20} color="#666" />
            <Text style={styles.statText}>{performanceData.length}/{exercises.length}</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  workoutName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    flex: 1,
  },
  progressContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 3,
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#666',
  },
  timerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  phaseMessage: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  exerciseName: {
    fontSize: 20,
    color: '#666',
    textAlign: 'center',
    marginBottom: 40,
  },
  timerCircle: {
    width: SCREEN_WIDTH * 0.6,
    height: SCREEN_WIDTH * 0.6,
    borderRadius: SCREEN_WIDTH * 0.3,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  timerText: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  instructionText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  controlsContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  controlButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPauseButton: {
    backgroundColor: '#4ECDC4',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingBottom: 40,
    backgroundColor: '#fff',
  },
  statItem: {
    alignItems: 'center',
  },
  statText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginTop: 5,
  },
});

export default WorkoutTimer;