import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import VisionCameraComponent from '../components/camera/VisionCameraComponent';
import { PoseResult, ExerciseAnalysis } from '../services/PoseDetectionService';

const EXERCISE_OPTIONS = [
  { id: 'pushup', name: 'Push-ups', icon: '💪' },
  { id: 'squat', name: 'Squats', icon: '🏋️' },
  { id: 'plank', name: 'Plank', icon: '🤸' },
] as const;

type ExerciseType = typeof EXERCISE_OPTIONS[number]['id'];

export const WorkoutScreen: React.FC = () => {
  const [selectedExercise, setSelectedExercise] = useState<ExerciseType>('pushup');
  const [isWorkoutActive, setIsWorkoutActive] = useState<boolean>(false);
  const [workoutData, setWorkoutData] = useState<{
    totalReps: number;
    averageForm: number;
    duration: number;
  }>({
    totalReps: 0,
    averageForm: 0,
    duration: 0,
  });

  const handlePoseDetected = useCallback((data: { pose: PoseResult; analysis: ExerciseAnalysis }) => {
    const { analysis } = data;
    
    // Update workout data
    setWorkoutData(prev => ({
      ...prev,
      totalReps: analysis.repCount,
      averageForm: analysis.formScore,
    }));
  }, []);

  const startWorkout = useCallback(() => {
    setIsWorkoutActive(true);
    setWorkoutData({ totalReps: 0, averageForm: 0, duration: 0 });
  }, []);

  const endWorkout = useCallback(() => {
    setIsWorkoutActive(false);
    
    Alert.alert(
      'Workout Complete! 🎉',
      `Exercise: ${EXERCISE_OPTIONS.find(e => e.id === selectedExercise)?.name}\n` +
      `Reps: ${workoutData.totalReps}\n` +
      `Average Form: ${Math.round(workoutData.averageForm)}%`,
      [{ text: 'Great!', style: 'default' }]
    );
  }, [selectedExercise, workoutData]);

  if (isWorkoutActive) {
    return (
      <SafeAreaView style={styles.container}>
        <VisionCameraComponent
          exerciseType={selectedExercise}
          onPoseDetected={handlePoseDetected}
        />
        
        {/* Workout controls overlay */}
        <View style={styles.workoutControls}>
          <TouchableOpacity style={styles.endWorkoutButton} onPress={endWorkout}>
            <Text style={styles.endWorkoutText}>End Workout</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.setupContainer}>
        <Text style={styles.title}>AI Home Training 🏠💪</Text>
        <Text style={styles.subtitle}>Choose your exercise and let AI guide your form</Text>

        {/* Exercise selection */}
        <View style={styles.exerciseSelector}>
          <Text style={styles.sectionTitle}>Select Exercise:</Text>
          <View style={styles.exerciseOptions}>
            {EXERCISE_OPTIONS.map((exercise) => (
              <TouchableOpacity
                key={exercise.id}
                style={[
                  styles.exerciseOption,
                  selectedExercise === exercise.id && styles.selectedExercise,
                ]}
                onPress={() => setSelectedExercise(exercise.id)}
              >
                <Text style={styles.exerciseIcon}>{exercise.icon}</Text>
                <Text style={[
                  styles.exerciseName,
                  selectedExercise === exercise.id && styles.selectedExerciseText,
                ]}>
                  {exercise.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Features list */}
        <View style={styles.features}>
          <Text style={styles.sectionTitle}>AI Features:</Text>
          <View style={styles.featuresList}>
            <Text style={styles.featureItem}>🎯 Real-time form analysis</Text>
            <Text style={styles.featureItem}>📊 Automatic rep counting</Text>
            <Text style={styles.featureItem}>👁️ Visual pose guidance</Text>
            <Text style={styles.featureItem}>🔥 Instant feedback</Text>
            <Text style={styles.featureItem}>📈 Performance scoring</Text>
          </View>
        </View>

        {/* Start button */}
        <TouchableOpacity style={styles.startButton} onPress={startWorkout}>
          <Text style={styles.startButtonText}>Start AI Workout</Text>
        </TouchableOpacity>

        {/* Instructions */}
        <View style={styles.instructions}>
          <Text style={styles.instructionsTitle}>How it works:</Text>
          <Text style={styles.instructionText}>1. Position yourself in camera view</Text>
          <Text style={styles.instructionText}>2. Follow the AI visual guides</Text>
          <Text style={styles.instructionText}>3. Get real-time form feedback</Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  setupContainer: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4ECDC4',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 15,
  },
  exerciseSelector: {
    marginBottom: 30,
  },
  exerciseOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  exerciseOption: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    minWidth: 100,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedExercise: {
    borderColor: '#4ECDC4',
    backgroundColor: '#1a3a37',
  },
  exerciseIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  exerciseName: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '600',
  },
  selectedExerciseText: {
    color: '#4ECDC4',
  },
  features: {
    marginBottom: 30,
  },
  featuresList: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
  },
  featureItem: {
    color: '#ccc',
    fontSize: 16,
    marginBottom: 8,
    lineHeight: 24,
  },
  startButton: {
    backgroundColor: '#4ECDC4',
    paddingVertical: 20,
    borderRadius: 30,
    alignItems: 'center',
    marginBottom: 30,
    elevation: 5,
    shadowColor: '#4ECDC4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  instructions: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 15,
  },
  instructionsTitle: {
    color: '#4ECDC4',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },
  instructionText: {
    color: '#ccc',
    fontSize: 14,
    marginBottom: 5,
    lineHeight: 20,
  },
  workoutControls: {
    position: 'absolute',
    top: 60,
    right: 20,
  },
  endWorkoutButton: {
    backgroundColor: 'rgba(255, 107, 107, 0.9)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  endWorkoutText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default WorkoutScreen;