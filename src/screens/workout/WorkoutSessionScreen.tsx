import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Modal,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { 
  sessionService, 
  progressService,
  WorkoutSession, 
  Exercise 
} from '../../services/supabase';
import { supabase } from '../../lib/supabase';

const WorkoutSessionScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { workoutId, exercises: initialExercises } = (route.params as any) || {};
  
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [exercises] = useState<Exercise[]>(initialExercises || []);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [sessionStats, setSessionStats] = useState({
    exercises_completed: 0,
    estimated_calories: 0,
  });

  useEffect(() => {
    if (isActive && !isPaused) {
      const interval = setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isActive, isPaused]);

  const startSession = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const newSession = await sessionService.startSession(user.id, workoutId);
      setSession(newSession);
      setIsActive(true);
      setElapsedTime(0);
    } catch (error) {
      console.error('Error starting session:', error);
      Alert.alert('Error', 'Failed to start workout session');
    }
  };

  const pauseSession = () => {
    setIsPaused(!isPaused);
  };

  const completeExercise = () => {
    if (currentExerciseIndex < exercises.length - 1) {
      setCurrentExerciseIndex(prev => prev + 1);
      setSessionStats(prev => ({
        ...prev,
        exercises_completed: prev.exercises_completed + 1,
        estimated_calories: prev.estimated_calories + 50, // Simple estimation
      }));
    } else {
      // All exercises completed
      setShowCompleteModal(true);
    }
  };

  const endSession = async () => {
    if (!session) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // End the session
      await sessionService.endSession(session.id, {
        duration_seconds: elapsedTime,
        calories_burned: sessionStats.estimated_calories,
      });

      // Update daily progress
      await progressService.incrementProgress(user.id, {
        workouts: 1,
        duration: Math.floor(elapsedTime / 60),
        calories: sessionStats.estimated_calories,
        exercises: sessionStats.exercises_completed,
      });

      // Check for achievements
      const newAchievements = await progressService.checkAndGrantAchievements(user.id);
      if (newAchievements.length > 0) {
        Alert.alert(
          'Achievement Unlocked!',
          `You earned: ${newAchievements.map(a => a.name).join(', ')}`,
          [{ text: 'Awesome!', onPress: () => navigation.goBack() }]
        );
      } else {
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error ending session:', error);
      Alert.alert('Error', 'Failed to save workout session');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const currentExercise = exercises[currentExerciseIndex];

  const renderExerciseProgress = () => (
    <View style={styles.progressContainer}>
      <Text style={styles.progressText}>
        Exercise {currentExerciseIndex + 1} of {exercises.length}
      </Text>
      <View style={styles.progressBar}>
        <View 
          style={[
            styles.progressFill, 
            { width: `${((currentExerciseIndex + 1) / exercises.length) * 100}%` }
          ]} 
        />
      </View>
    </View>
  );

  const renderExerciseCard = () => {
    if (!currentExercise) return null;

    return (
      <View style={styles.exerciseCard}>
        <Text style={styles.exerciseName}>{currentExercise.name}</Text>
        {currentExercise.description && (
          <Text style={styles.exerciseDescription}>{currentExercise.description}</Text>
        )}
        
        {currentExercise.instructions && (
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>Instructions:</Text>
            {currentExercise.instructions.map((instruction, index) => (
              <Text key={index} style={styles.instructionText}>
                {index + 1}. {instruction}
              </Text>
            ))}
          </View>
        )}

        <View style={styles.exerciseInfo}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Category</Text>
            <Text style={styles.infoValue}>{currentExercise.category}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Level</Text>
            <Text style={styles.infoValue}>
              {currentExercise.difficulty_level || 'N/A'}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderCompleteModal = () => (
    <Modal
      visible={showCompleteModal}
      animationType="slide"
      transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Workout Complete! 🎉</Text>
          
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatTime(elapsedTime)}</Text>
              <Text style={styles.statLabel}>Duration</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{sessionStats.exercises_completed}</Text>
              <Text style={styles.statLabel}>Exercises</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{sessionStats.estimated_calories}</Text>
              <Text style={styles.statLabel}>Calories</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.finishButton}
            onPress={endSession}>
            <Text style={styles.finishButtonText}>Finish Workout</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  if (!isActive) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.startContainer}>
          <Text style={styles.title}>Ready to Start?</Text>
          <Text style={styles.subtitle}>
            {exercises.length > 0 
              ? `${exercises.length} exercises ready to go!`
              : 'Free workout session'
            }
          </Text>
          
          <TouchableOpacity
            style={styles.startButton}
            onPress={startSession}>
            <Text style={styles.startButtonText}>Start Workout</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.timerContainer}>
          <Text style={styles.timer}>{formatTime(elapsedTime)}</Text>
          <Text style={styles.timerLabel}>
            {isPaused ? 'PAUSED' : 'ACTIVE'}
          </Text>
        </View>
      </View>

      {exercises.length > 0 && renderExerciseProgress()}

      <View style={styles.content}>
        {exercises.length > 0 ? (
          renderExerciseCard()
        ) : (
          <View style={styles.freeWorkoutContainer}>
            <Text style={styles.freeWorkoutTitle}>Free Workout</Text>
            <Text style={styles.freeWorkoutText}>
              Use this time to do any exercises you like!
            </Text>
          </View>
        )}
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlButton, styles.pauseButton]}
          onPress={pauseSession}>
          <Text style={styles.controlButtonText}>
            {isPaused ? 'Resume' : 'Pause'}
          </Text>
        </TouchableOpacity>

        {exercises.length > 0 ? (
          <TouchableOpacity
            style={[styles.controlButton, styles.nextButton]}
            onPress={completeExercise}>
            <Text style={styles.controlButtonText}>
              {currentExerciseIndex === exercises.length - 1 ? 'Finish' : 'Next Exercise'}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.controlButton, styles.finishButton]}
            onPress={() => setShowCompleteModal(true)}>
            <Text style={styles.controlButtonText}>Finish</Text>
          </TouchableOpacity>
        )}
      </View>

      {renderCompleteModal()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  startContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 40,
  },
  startButton: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 25,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  timerContainer: {
    alignItems: 'center',
  },
  timer: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#4ECDC4',
    fontFamily: 'monospace',
  },
  timerLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
    fontWeight: 'bold',
  },
  progressContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  progressText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    marginBottom: 10,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#eee',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4ECDC4',
    borderRadius: 3,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  exerciseCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  exerciseName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  exerciseDescription: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22,
    marginBottom: 15,
  },
  instructionsContainer: {
    marginBottom: 20,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  instructionText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 5,
  },
  exerciseInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 15,
  },
  infoItem: {
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4ECDC4',
  },
  freeWorkoutContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  freeWorkoutTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  freeWorkoutText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
  controls: {
    flexDirection: 'row',
    padding: 20,
    gap: 15,
  },
  controlButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  pauseButton: {
    backgroundColor: '#FF9800',
  },
  nextButton: {
    backgroundColor: '#4ECDC4',
  },
  finishButton: {
    backgroundColor: '#4CAF50',
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    width: '100%',
    maxWidth: 350,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 30,
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 30,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4ECDC4',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  finishButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default WorkoutSessionScreen;