import React, { useState, useRef, useCallback } from 'react';
import { colors } from '../../styles/colors';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  Vibration,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { supabase } from '../../lib/supabase';

interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps?: number;
  duration_seconds?: number;
  rest_seconds: number;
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
  actualReps?: number[];
  actualWeights?: number[];
  heartRateData?: number[];
}

interface SessionRecording {
  id: string;
  workoutId: string;
  workoutName: string;
  startTime: string;
  endTime?: string;
  sessionData: WorkoutSessionData;
  recordingData: RecordingEntry[];
}

interface RecordingEntry {
  timestamp: number;
  type: 'exercise_start' | 'exercise_end' | 'set_complete' | 'rest_start' | 'rest_end' | 'note' | 'heart_rate';
  exerciseId?: string;
  setNumber?: number;
  data?: any;
}

interface WorkoutSessionRecorderProps {
  workout: {
    id: string;
    name: string;
    exercises: Exercise[];
  };
  visible: boolean;
  onComplete: (recording: SessionRecording) => void;
  onClose: () => void;
}

const WorkoutSessionRecorder: React.FC<WorkoutSessionRecorderProps> = ({
  workout,
  visible,
  onComplete,
  onClose,
}) => {
  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [recordingEntries, setRecordingEntries] = useState<RecordingEntry[]>([]);
  const [performanceData, setPerformanceData] = useState<ExercisePerformance[]>([]);
  const [exerciseStartTime, setExerciseStartTime] = useState<number | null>(null);
  
  // Additional tracking
  const [currentReps, setCurrentReps] = useState<number>(0);
  const [currentWeight, setCurrentWeight] = useState<number>(0);
  const [restStartTime, setRestStartTime] = useState<number | null>(null);
  const [notes, setNotes] = useState<string>('');

  const recordingId = useRef<string>('');

  const currentExercise = workout.exercises[currentExerciseIndex];
  const isLastExercise = currentExerciseIndex === workout.exercises.length - 1;
  const isLastSet = currentSet === currentExercise?.sets;

  const addRecordingEntry = useCallback((entry: Omit<RecordingEntry, 'timestamp'>) => {
    const newEntry: RecordingEntry = {
      ...entry,
      timestamp: Date.now(),
    };
    
    setRecordingEntries(prev => [...prev, newEntry]);
    
    // Provide haptic feedback
    if (Platform.OS === 'ios') {
      Vibration.vibrate(100);
    } else {
      Vibration.vibrate(100);
    }
  }, []);

  const startRecording = useCallback(() => {
    const startTime = Date.now();
    recordingId.current = `session_${startTime}`;
    
    setSessionStartTime(startTime);
    setIsRecording(true);
    setCurrentExerciseIndex(0);
    setCurrentSet(1);
    setRecordingEntries([]);
    setPerformanceData([]);
    
    addRecordingEntry({
      type: 'exercise_start',
      exerciseId: workout.exercises[0].id,
      data: { exerciseName: workout.exercises[0].name },
    });
    
    setExerciseStartTime(Date.now());
  }, [workout.exercises, addRecordingEntry]);

  const completeSet = useCallback(() => {
    if (!currentExercise || !exerciseStartTime) return;

    const setEndTime = Date.now();
    const setDuration = setEndTime - exerciseStartTime;

    addRecordingEntry({
      type: 'set_complete',
      exerciseId: currentExercise.id,
      setNumber: currentSet,
      data: {
        duration: setDuration,
        reps: currentReps || currentExercise.reps,
        weight: currentWeight,
      },
    });

    // Update performance data
    setPerformanceData(prev => {
      const existingIndex = prev.findIndex(p => p.exerciseId === currentExercise.id);
      const intensity = calculateIntensity(setDuration, currentExercise.duration_seconds || 30000);
      
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          setsCompleted: currentSet,
          totalTime: updated[existingIndex].totalTime + setDuration,
          intensity,
          actualReps: [...(updated[existingIndex].actualReps || []), currentReps || currentExercise.reps || 0],
          actualWeights: [...(updated[existingIndex].actualWeights || []), currentWeight],
        };
        return updated;
      } else {
        return [...prev, {
          exerciseId: currentExercise.id,
          setsCompleted: currentSet,
          totalTime: setDuration,
          restTime: 0,
          intensity,
          actualReps: [currentReps || currentExercise.reps || 0],
          actualWeights: [currentWeight],
        }];
      }
    });

    if (isLastSet && isLastExercise) {
      completeWorkout();
    } else if (isLastSet) {
      moveToNextExercise();
    } else {
      startRest();
    }
  }, [currentExercise, exerciseStartTime, currentSet, currentReps, currentWeight, isLastSet, isLastExercise, addRecordingEntry, completeWorkout, moveToNextExercise, startRest]);

  const startRest = useCallback(() => {
    setRestStartTime(Date.now());
    
    addRecordingEntry({
      type: 'rest_start',
      exerciseId: currentExercise.id,
      data: { restDuration: currentExercise.rest_seconds },
    });
  }, [currentExercise, addRecordingEntry]);

  const completeRest = useCallback(() => {
    if (!restStartTime) return;

    const restEndTime = Date.now();
    const restDuration = restEndTime - restStartTime;

    addRecordingEntry({
      type: 'rest_end',
      exerciseId: currentExercise.id,
      data: { actualRestDuration: restDuration },
    });

    // Update rest time in performance data
    setPerformanceData(prev => 
      prev.map(p => 
        p.exerciseId === currentExercise.id
          ? { ...p, restTime: p.restTime + restDuration }
          : p
      )
    );

    setCurrentSet(prev => prev + 1);
    setExerciseStartTime(Date.now());
    setRestStartTime(null);
  }, [restStartTime, currentExercise, addRecordingEntry]);

  const moveToNextExercise = useCallback(() => {
    const nextExerciseIndex = currentExerciseIndex + 1;
    const nextExercise = workout.exercises[nextExerciseIndex];

    if (nextExercise) {
      addRecordingEntry({
        type: 'exercise_start',
        exerciseId: nextExercise.id,
        data: { exerciseName: nextExercise.name },
      });

      setCurrentExerciseIndex(nextExerciseIndex);
      setCurrentSet(1);
      setExerciseStartTime(Date.now());
      setCurrentReps(0);
      setCurrentWeight(0);
    }
  }, [currentExerciseIndex, workout.exercises, addRecordingEntry]);

  const completeWorkout = useCallback(async () => {
    if (!sessionStartTime) return;

    const endTime = Date.now();
    const totalDuration = Math.floor((endTime - sessionStartTime) / 1000);
    const caloriesBurned = calculateCaloriesBurned(performanceData, totalDuration);

    const sessionData: WorkoutSessionData = {
      totalDuration,
      exercisesCompleted: workout.exercises.length,
      caloriesBurned,
      performanceData,
    };

    const recording: SessionRecording = {
      id: recordingId.current,
      workoutId: workout.id,
      workoutName: workout.name,
      startTime: new Date(sessionStartTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      sessionData,
      recordingData: recordingEntries,
    };

    try {
      await saveRecordingToDatabase(recording);
      onComplete(recording);
    } catch (error) {
      console.error('Failed to save recording:', error);
      Alert.alert('Error', 'Failed to save workout recording. Please try again.');
    }

    setIsRecording(false);
  }, [sessionStartTime, performanceData, workout, recordingEntries, onComplete]);

  const calculateIntensity = (actualTime: number, targetTime: number): 'low' | 'medium' | 'high' => {
    const ratio = actualTime / targetTime;
    if (ratio < 0.8) return 'high';
    if (ratio < 1.2) return 'medium';
    return 'low';
  };

  const calculateCaloriesBurned = (data: ExercisePerformance[], duration: number): number => {
    const totalMinutes = duration / 60;
    const averageIntensity = data.reduce((acc, perf) => {
      const intensityValue = perf.intensity === 'high' ? 1.5 : perf.intensity === 'medium' ? 1.2 : 1.0;
      return acc + intensityValue;
    }, 0) / (data.length || 1);
    
    return Math.round(totalMinutes * 8 * averageIntensity);
  };

  const saveRecordingToDatabase = async (recording: SessionRecording) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // Save workout session
    const { data: session, error: sessionError } = await supabase
      .from('workout_sessions')
      .insert({
        id: recording.id,
        user_id: user.id,
        workout_id: recording.workoutId,
        started_at: recording.startTime,
        completed_at: recording.endTime,
        duration_minutes: Math.ceil(recording.sessionData.totalDuration / 60),
        calories_burned: recording.sessionData.caloriesBurned,
        notes: notes,
      })
      .select()
      .single();

    if (sessionError) throw sessionError;

    // Save recording data
    const { error: recordingError } = await supabase
      .from('workout_recordings')
      .insert({
        session_id: recording.id,
        recording_data: recording.recordingData,
        performance_data: recording.sessionData.performanceData,
      });

    if (recordingError) throw recordingError;
  };

  const addNote = useCallback((note: string) => {
    addRecordingEntry({
      type: 'note',
      data: { note },
    });
    setNotes(prev => prev + (prev ? '\n' : '') + note);
  }, [addRecordingEntry]);

  const cancelRecording = useCallback(() => {
    Alert.alert(
      'Cancel Recording',
      'Are you sure you want to cancel this workout recording? All progress will be lost.',
      [
        { text: 'Continue', style: 'cancel' },
        { 
          text: 'Cancel', 
          style: 'destructive',
          onPress: () => {
            setIsRecording(false);
            setRecordingEntries([]);
            setPerformanceData([]);
            onClose();
          }
        },
      ]
    );
  }, [onClose]);

  if (!visible) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={cancelRecording} style={styles.headerButton}>
          <Icon name="close" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.workoutName}>{workout.name}</Text>
        <View style={styles.recordingIndicator}>
          <View style={[styles.recordingDot, { backgroundColor: isRecording ? colors.status.recording : colors.status.offline }]} />
          <Text style={styles.recordingText}>REC</Text>
        </View>
      </View>

      <View style={styles.progressContainer}>
        <Text style={styles.progressText}>
          Exercise {currentExerciseIndex + 1} of {workout.exercises.length} • Set {currentSet} of {currentExercise?.sets}
        </Text>
      </View>

      <View style={styles.exerciseContainer}>
        <Text style={styles.exerciseName}>{currentExercise?.name}</Text>
        
        <View style={styles.inputContainer}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Reps</Text>
            <View style={styles.counterContainer}>
              <TouchableOpacity 
                style={styles.counterButton}
                onPress={() => setCurrentReps(Math.max(0, currentReps - 1))}>
                <Icon name="minus" size={20} color="#666" />
              </TouchableOpacity>
              <Text style={styles.counterValue}>{currentReps || currentExercise?.reps || 0}</Text>
              <TouchableOpacity 
                style={styles.counterButton}
                onPress={() => setCurrentReps(currentReps + 1)}>
                <Icon name="plus" size={20} color="#666" />
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Weight (kg)</Text>
            <View style={styles.counterContainer}>
              <TouchableOpacity 
                style={styles.counterButton}
                onPress={() => setCurrentWeight(Math.max(0, currentWeight - 2.5))}>
                <Icon name="minus" size={20} color="#666" />
              </TouchableOpacity>
              <Text style={styles.counterValue}>{currentWeight}</Text>
              <TouchableOpacity 
                style={styles.counterButton}
                onPress={() => setCurrentWeight(currentWeight + 2.5)}>
                <Icon name="plus" size={20} color="#666" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.controlsContainer}>
        {!isRecording ? (
          <TouchableOpacity style={styles.startButton} onPress={startRecording}>
            <Icon name="play" size={24} color="#fff" />
            <Text style={styles.startButtonText}>Start Recording</Text>
          </TouchableOpacity>
        ) : (
          <>
            {restStartTime ? (
              <TouchableOpacity style={styles.actionButton} onPress={completeRest}>
                <Icon name="skip-next" size={24} color="#fff" />
                <Text style={styles.actionButtonText}>End Rest</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.actionButton} onPress={completeSet}>
                <Icon name="check" size={24} color="#fff" />
                <Text style={styles.actionButtonText}>Complete Set</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Icon name="clock-outline" size={20} color="#666" />
          <Text style={styles.statText}>
            {sessionStartTime ? Math.floor((Date.now() - sessionStartTime) / 1000 / 60) : 0}m
          </Text>
        </View>
        <View style={styles.statItem}>
          <Icon name="dumbbell" size={20} color="#666" />
          <Text style={styles.statText}>{performanceData.length}/{workout.exercises.length}</Text>
        </View>
        <View style={styles.statItem}>
          <Icon name="fire" size={20} color="#666" />
          <Text style={styles.statText}>
            {calculateCaloriesBurned(performanceData, sessionStartTime ? (Date.now() - sessionStartTime) / 1000 : 0)} cal
          </Text>
        </View>
      </View>
    </View>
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
    backgroundColor: '#fff',
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  workoutName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 10,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 5,
  },
  recordingText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#666',
  },
  progressContainer: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  progressText: {
    textAlign: 'center',
    fontSize: 14,
    color: '#666',
  },
  exerciseContainer: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exerciseName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 40,
  },
  inputContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 40,
  },
  inputGroup: {
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 16,
    color: '#666',
    marginBottom: 10,
  },
  counterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 5,
  },
  counterButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    minWidth: 50,
    textAlign: 'center',
  },
  controlsContainer: {
    padding: 20,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4ECDC4',
    padding: 16,
    borderRadius: 12,
  },
  startButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4ECDC4',
    padding: 16,
    borderRadius: 12,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#fff',
  },
  statItem: {
    alignItems: 'center',
  },
  statText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 5,
  },
});

export default WorkoutSessionRecorder;