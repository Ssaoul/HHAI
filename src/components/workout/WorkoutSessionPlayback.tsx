import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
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

interface RecordingEntry {
  timestamp: number;
  type: 'exercise_start' | 'exercise_end' | 'set_complete' | 'rest_start' | 'rest_end' | 'note' | 'heart_rate';
  exerciseId?: string;
  setNumber?: number;
  data?: any;
}

interface SessionRecording {
  id: string;
  workoutId: string;
  workoutName: string;
  startTime: string;
  endTime?: string;
  sessionData: {
    totalDuration: number;
    exercisesCompleted: number;
    caloriesBurned: number;
    performanceData: ExercisePerformance[];
  };
  recordingData: RecordingEntry[];
}

interface WorkoutSessionPlaybackProps {
  recording: SessionRecording;
  exercises: Exercise[];
  visible: boolean;
  onClose: () => void;
}


const WorkoutSessionPlayback: React.FC<WorkoutSessionPlaybackProps> = ({
  recording,
  exercises,
  visible,
  onClose,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentEntryIndex, setCurrentEntryIndex] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<string | null>(null);

  // Animation values
  const progressAnim = useRef(new Animated.Value(0)).current;

  // Playback control
  const playbackTimer = useRef<NodeJS.Timeout | null>(null);
  const startTime = useRef<number>(0);

  const sortedEntries = recording.recordingData.sort((a, b) => a.timestamp - b.timestamp);
  const sessionStart = new Date(recording.startTime).getTime();

  useEffect(() => {
    if (isPlaying && currentEntryIndex < sortedEntries.length) {
      const currentEntry = sortedEntries[currentEntryIndex];
      const nextEntry = sortedEntries[currentEntryIndex + 1];
      
      if (nextEntry) {
        const delay = (nextEntry.timestamp - currentEntry.timestamp) / playbackSpeed;
        
        playbackTimer.current = setTimeout(() => {
          setCurrentEntryIndex(prev => prev + 1);
          animateProgress();
        }, delay);
      } else {
        // End of playback
        setIsPlaying(false);
      }
    }

    return () => {
      if (playbackTimer.current) {
        clearTimeout(playbackTimer.current);
      }
    };
  }, [isPlaying, currentEntryIndex, playbackSpeed, sortedEntries]);

  const animateProgress = useCallback(() => {
    const progress = currentEntryIndex / (sortedEntries.length - 1);
    
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [currentEntryIndex, sortedEntries.length, progressAnim]);

  const startPlayback = useCallback(() => {
    if (currentEntryIndex >= sortedEntries.length - 1) {
      setCurrentEntryIndex(0);
    }
    setIsPlaying(true);
    startTime.current = Date.now();
  }, [currentEntryIndex, sortedEntries.length]);

  const pausePlayback = useCallback(() => {
    setIsPlaying(false);
    if (playbackTimer.current) {
      clearTimeout(playbackTimer.current);
    }
  }, []);

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    setCurrentEntryIndex(0);
    if (playbackTimer.current) {
      clearTimeout(playbackTimer.current);
    }
    
    Animated.timing(progressAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [progressAnim]);

  const seekToEntry = useCallback((entryIndex: number) => {
    setCurrentEntryIndex(entryIndex);
    setIsPlaying(false);
    
    const progress = entryIndex / (sortedEntries.length - 1);
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 100,
      useNativeDriver: false,
    }).start();
  }, [sortedEntries.length, progressAnim]);

  const getCurrentEntry = (): RecordingEntry | null => {
    return sortedEntries[currentEntryIndex] || null;
  };

  const getExerciseById = (exerciseId: string): Exercise | undefined => {
    return exercises.find(ex => ex.id === exerciseId);
  };

  const formatTimestamp = (timestamp: number): string => {
    const elapsed = timestamp - sessionStart;
    const seconds = Math.floor(elapsed / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getEntryDescription = (entry: RecordingEntry): string => {
    const exercise = entry.exerciseId ? getExerciseById(entry.exerciseId) : null;
    
    switch (entry.type) {
      case 'exercise_start':
        return `Started ${exercise?.name || 'exercise'}`;
      case 'set_complete':
        const reps = entry.data?.reps || 0;
        const weight = entry.data?.weight || 0;
        return `Completed set ${entry.setNumber}: ${reps} reps${weight ? ` @ ${weight}kg` : ''}`;
      case 'rest_start':
        return `Started rest period`;
      case 'rest_end':
        return `Finished rest period`;
      case 'note':
        return `Note: ${entry.data?.note || ''}`;
      default:
        return entry.type;
    }
  };

  const getEntryIcon = (entry: RecordingEntry): string => {
    switch (entry.type) {
      case 'exercise_start':
        return 'play-circle';
      case 'set_complete':
        return 'check-circle';
      case 'rest_start':
        return 'pause-circle';
      case 'rest_end':
        return 'skip-next-circle';
      case 'note':
        return 'note-text';
      default:
        return 'circle';
    }
  };

  const renderExercisePerformance = (performance: ExercisePerformance) => {
    const exercise = getExerciseById(performance.exerciseId);
    if (!exercise) return null;

    const averageReps = performance.actualReps?.reduce((a, b) => a + b, 0) / (performance.actualReps?.length || 1);
    const averageWeight = performance.actualWeights?.reduce((a, b) => a + b, 0) / (performance.actualWeights?.length || 1);
    
    return (
      <TouchableOpacity
        key={performance.exerciseId}
        style={[
          styles.exerciseCard,
          selectedExercise === performance.exerciseId && styles.selectedExerciseCard
        ]}
        onPress={() => setSelectedExercise(
          selectedExercise === performance.exerciseId ? null : performance.exerciseId
        )}>
        <View style={styles.exerciseHeader}>
          <Text style={styles.exerciseName}>{exercise.name}</Text>
          <View style={[styles.intensityBadge, styles[`${performance.intensity}Intensity`]]}>
            <Text style={styles.intensityText}>{performance.intensity.toUpperCase()}</Text>
          </View>
        </View>
        
        <View style={styles.exerciseStats}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Sets</Text>
            <Text style={styles.statValue}>{performance.setsCompleted}/{exercise.sets}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Avg Reps</Text>
            <Text style={styles.statValue}>{Math.round(averageReps || 0)}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Avg Weight</Text>
            <Text style={styles.statValue}>{averageWeight?.toFixed(1) || 0}kg</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Time</Text>
            <Text style={styles.statValue}>{Math.round(performance.totalTime / 1000)}s</Text>
          </View>
        </View>

        {selectedExercise === performance.exerciseId && (
          <View style={styles.exerciseDetails}>
            <Text style={styles.detailsTitle}>Set Details:</Text>
            {performance.actualReps?.map((reps, index) => (
              <View key={index} style={styles.setDetail}>
                <Text style={styles.setDetailText}>
                  Set {index + 1}: {reps} reps {performance.actualWeights?.[index] ? `@ ${performance.actualWeights[index]}kg` : ''}
                </Text>
              </View>
            ))}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (!visible) return null;

  const currentEntry = getCurrentEntry();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.headerButton}>
          <Icon name="close" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>Workout Playback</Text>
        <TouchableOpacity 
          onPress={() => setShowDetails(!showDetails)} 
          style={styles.headerButton}>
          <Icon name={showDetails ? "chart-line" : "format-list-bulleted"} size={24} color="#333" />
        </TouchableOpacity>
      </View>

      <View style={styles.workoutInfo}>
        <Text style={styles.workoutName}>{recording.workoutName}</Text>
        <Text style={styles.workoutDate}>
          {new Date(recording.startTime).toLocaleDateString()} • {Math.ceil(recording.sessionData.totalDuration / 60)} minutes
        </Text>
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
              },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          Entry {currentEntryIndex + 1} of {sortedEntries.length}
        </Text>
      </View>

      {/* Playback Controls */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity style={styles.controlButton} onPress={stopPlayback}>
          <Icon name="stop" size={24} color="#666" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.controlButton, styles.playButton]}
          onPress={isPlaying ? pausePlayback : startPlayback}>
          <Icon name={isPlaying ? "pause" : "play"} size={32} color="#fff" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.controlButton} onPress={() => {
          const speeds = [0.5, 1, 1.5, 2];
          const currentIndex = speeds.indexOf(playbackSpeed);
          const nextIndex = (currentIndex + 1) % speeds.length;
          setPlaybackSpeed(speeds[nextIndex]);
        }}>
          <Text style={styles.speedText}>{playbackSpeed}x</Text>
        </TouchableOpacity>
      </View>

      {/* Current Entry Display */}
      {currentEntry && (
        <View style={styles.currentEntryContainer}>
          <Icon name={getEntryIcon(currentEntry)} size={24} color="#4ECDC4" />
          <View style={styles.entryInfo}>
            <Text style={styles.entryDescription}>{getEntryDescription(currentEntry)}</Text>
            <Text style={styles.entryTime}>{formatTimestamp(currentEntry.timestamp)}</Text>
          </View>
        </View>
      )}

      {/* Content Area */}
      <ScrollView style={styles.content}>
        {showDetails ? (
          // Performance Details View
          <View style={styles.performanceContainer}>
            <Text style={styles.sectionTitle}>Performance Summary</Text>
            
            <View style={styles.summaryStats}>
              <View style={styles.summaryStatItem}>
                <Icon name="clock-outline" size={20} color="#666" />
                <Text style={styles.summaryStatValue}>{Math.ceil(recording.sessionData.totalDuration / 60)}m</Text>
                <Text style={styles.summaryStatLabel}>Duration</Text>
              </View>
              <View style={styles.summaryStatItem}>
                <Icon name="fire" size={20} color="#666" />
                <Text style={styles.summaryStatValue}>{recording.sessionData.caloriesBurned}</Text>
                <Text style={styles.summaryStatLabel}>Calories</Text>
              </View>
              <View style={styles.summaryStatItem}>
                <Icon name="dumbbell" size={20} color="#666" />
                <Text style={styles.summaryStatValue}>{recording.sessionData.exercisesCompleted}</Text>
                <Text style={styles.summaryStatLabel}>Exercises</Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Exercise Performance</Text>
            {recording.sessionData.performanceData.map(renderExercisePerformance)}
          </View>
        ) : (
          // Timeline View
          <View style={styles.timelineContainer}>
            <Text style={styles.sectionTitle}>Workout Timeline</Text>
            {sortedEntries.map((entry, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.timelineEntry,
                  index === currentEntryIndex && styles.currentTimelineEntry
                ]}
                onPress={() => seekToEntry(index)}>
                <View style={styles.timelineMarker}>
                  <Icon 
                    name={getEntryIcon(entry)} 
                    size={16} 
                    color={index === currentEntryIndex ? "#4ECDC4" : "#666"} 
                  />
                </View>
                <View style={styles.timelineContent}>
                  <Text style={[
                    styles.timelineDescription,
                    index === currentEntryIndex && styles.currentTimelineDescription
                  ]}>
                    {getEntryDescription(entry)}
                  </Text>
                  <Text style={styles.timelineTime}>{formatTimestamp(entry.timestamp)}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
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
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  workoutInfo: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  workoutName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  workoutDate: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  progressContainer: {
    padding: 20,
    backgroundColor: '#fff',
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(78, 205, 196, 0.2)',
    borderRadius: 3,
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4ECDC4',
    borderRadius: 3,
  },
  progressText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#666',
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  controlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 10,
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#4ECDC4',
  },
  speedText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#666',
  },
  currentEntryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#4ECDC4',
  },
  entryInfo: {
    marginLeft: 15,
    flex: 1,
  },
  entryDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  entryTime: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.8,
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  performanceContainer: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  summaryStatItem: {
    alignItems: 'center',
  },
  summaryStatValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 5,
  },
  summaryStatLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  exerciseCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
  },
  selectedExerciseCard: {
    borderWidth: 2,
    borderColor: '#4ECDC4',
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  intensityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  highIntensity: {
    backgroundColor: '#FF6B6B20',
  },
  mediumIntensity: {
    backgroundColor: '#FFD93D20',
  },
  lowIntensity: {
    backgroundColor: '#95E77E20',
  },
  intensityText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#666',
  },
  exerciseStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 2,
  },
  exerciseDetails: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  detailsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  setDetail: {
    paddingVertical: 5,
  },
  setDetailText: {
    fontSize: 14,
    color: '#666',
  },
  timelineContainer: {
    padding: 20,
  },
  timelineEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  currentTimelineEntry: {
    backgroundColor: '#4ECDC4',
  },
  timelineMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  timelineContent: {
    flex: 1,
  },
  timelineDescription: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  currentTimelineDescription: {
    color: '#fff',
  },
  timelineTime: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
});

export default WorkoutSessionPlayback;