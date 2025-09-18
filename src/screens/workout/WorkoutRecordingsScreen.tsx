import React, { useState, useCallback } from 'react';
import { colors } from '../../styles/colors';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { MainStackParamList } from '../../navigation/MainNavigator';
import { workoutRecordingService } from '../../services/WorkoutRecordingService';
import WorkoutSessionPlayback from '../../components/workout/WorkoutSessionPlayback';

type WorkoutRecordingsScreenNavigationProp = StackNavigationProp<MainStackParamList, 'WorkoutRecordings'>;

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
    performanceData: any[];
  };
  recordingData: any[];
  notes?: string;
}

interface WorkoutRecordingsScreenProps {
  route?: {
    params?: {
      workoutId?: string;
    };
  };
}

const WorkoutRecordingsScreen: React.FC<WorkoutRecordingsScreenProps> = ({ route }) => {
  const navigation = useNavigation<WorkoutRecordingsScreenNavigationProp>();
  const [recordings, setRecordings] = useState<SessionRecording[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRecording, setSelectedRecording] = useState<SessionRecording | null>(null);
  const [showPlayback, setShowPlayback] = useState(false);
  const [filter, setFilter] = useState<'all' | 'recent' | 'favorites'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'duration' | 'calories'>('date');

  const workoutId = route?.params?.workoutId;

  useFocusEffect(
    useCallback(() => {
      loadRecordings();
    }, [workoutId, filter, sortBy])
  );

  const loadRecordings = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const filterOptions = workoutId ? { workoutId } : {};
      const fetchedRecordings = await workoutRecordingService.getRecordings(filterOptions);
      
      // Apply sorting
      const sortedRecordings = sortRecordings(fetchedRecordings, sortBy);
      setRecordings(sortedRecordings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load recordings');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRecordings();
    setRefreshing(false);
  };

  const sortRecordings = (recordings: SessionRecording[], sortBy: string): SessionRecording[] => {
    return [...recordings].sort((a, b) => {
      switch (sortBy) {
        case 'duration':
          return b.sessionData.totalDuration - a.sessionData.totalDuration;
        case 'calories':
          return b.sessionData.caloriesBurned - a.sessionData.caloriesBurned;
        case 'date':
        default:
          return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
      }
    });
  };

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const getIntensityColor = (performanceData: any[]): string => {
    if (!performanceData || performanceData.length === 0) return '#95E77E';
    
    const intensities = performanceData.map(p => p.intensity);
    const highCount = intensities.filter(i => i === 'high').length;
    const mediumCount = intensities.filter(i => i === 'medium').length;
    
    const highRatio = highCount / intensities.length;
    const mediumRatio = mediumCount / intensities.length;
    
    if (highRatio > 0.5) return '#FF6B6B';
    if (mediumRatio > 0.5) return '#FFD93D';
    return '#95E77E';
  };

  const handlePlayRecording = (recording: SessionRecording) => {
    setSelectedRecording(recording);
    setShowPlayback(true);
  };

  const handleDeleteRecording = (recording: SessionRecording) => {
    Alert.alert(
      'Delete Recording',
      `Are you sure you want to delete this workout recording from ${formatDate(recording.startTime)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await workoutRecordingService.deleteRecording(recording.id);
              setRecordings(prev => prev.filter(r => r.id !== recording.id));
            } catch (error) {
              Alert.alert('Error', 'Failed to delete recording');
            }
          },
        },
      ]
    );
  };

  const renderRecordingCard = (recording: SessionRecording) => {
    const intensityColor = getIntensityColor(recording.sessionData.performanceData);
    
    return (
      <TouchableOpacity
        key={recording.id}
        style={styles.recordingCard}
        onPress={() => handlePlayRecording(recording)}>
        <View style={styles.recordingHeader}>
          <View style={styles.workoutInfo}>
            <Text style={styles.workoutName}>{recording.workoutName}</Text>
            <Text style={styles.recordingDate}>{formatDate(recording.startTime)}</Text>
          </View>
          <View style={[styles.intensityIndicator, { backgroundColor: intensityColor }]} />
        </View>

        <View style={styles.recordingStats}>
          <View style={styles.statItem}>
            <Icon name="clock-outline" size={16} color="#666" />
            <Text style={styles.statText}>{formatDuration(recording.sessionData.totalDuration)}</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="fire" size={16} color="#666" />
            <Text style={styles.statText}>{recording.sessionData.caloriesBurned} cal</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="dumbbell" size={16} color="#666" />
            <Text style={styles.statText}>{recording.sessionData.exercisesCompleted} exercises</Text>
          </View>
          <View style={styles.statItem}>
            <Icon name="chart-line" size={16} color="#666" />
            <Text style={styles.statText}>{recording.recordingData.length} events</Text>
          </View>
        </View>

        {recording.notes && (
          <Text style={styles.recordingNotes} numberOfLines={2}>
            {recording.notes}
          </Text>
        )}

        <View style={styles.recordingActions}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handlePlayRecording(recording)}>
            <Icon name="play" size={20} color="#4ECDC4" />
            <Text style={styles.actionButtonText}>Play</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleDeleteRecording(recording)}>
            <Icon name="delete" size={20} color={colors.error} />
            <Text style={[styles.actionButtonText, { color: colors.error }]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFilterControls = () => (
    <View style={styles.filterContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>Sort by:</Text>
          {['date', 'duration', 'calories'].map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.filterButton,
                sortBy === option && styles.activeFilterButton
              ]}
              onPress={() => setSortBy(option as any)}>
              <Text style={[
                styles.filterButtonText,
                sortBy === option && styles.activeFilterButtonText
              ]}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Icon name="history" size={64} color="#ccc" />
      <Text style={styles.emptyStateTitle}>No Recordings Yet</Text>
      <Text style={styles.emptyStateText}>
        Complete workouts with recording enabled to see your session history here.
      </Text>
    </View>
  );

  const renderSummaryStats = () => {
    if (recordings.length === 0) return null;

    const totalDuration = recordings.reduce((sum, r) => sum + r.sessionData.totalDuration, 0);
    const totalCalories = recordings.reduce((sum, r) => sum + r.sessionData.caloriesBurned, 0);
    const averageDuration = totalDuration / recordings.length;

    return (
      <View style={styles.summaryContainer}>
        <Text style={styles.summaryTitle}>Summary</Text>
        <View style={styles.summaryStats}>
          <View style={styles.summaryStatItem}>
            <Icon name="history" size={20} color="#4ECDC4" />
            <Text style={styles.summaryStatValue}>{recordings.length}</Text>
            <Text style={styles.summaryStatLabel}>Sessions</Text>
          </View>
          <View style={styles.summaryStatItem}>
            <Icon name="clock-outline" size={20} color="#4ECDC4" />
            <Text style={styles.summaryStatValue}>{formatDuration(Math.round(averageDuration))}</Text>
            <Text style={styles.summaryStatLabel}>Avg Duration</Text>
          </View>
          <View style={styles.summaryStatItem}>
            <Icon name="fire" size={20} color="#4ECDC4" />
            <Text style={styles.summaryStatValue}>{totalCalories}</Text>
            <Text style={styles.summaryStatLabel}>Total Calories</Text>
          </View>
        </View>
      </View>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4ECDC4" />
        <Text style={styles.loadingText}>Loading recordings...</Text>
      </View>
    );
  }

  if (error && recordings.length === 0) {
    return (
      <View style={styles.errorContainer}>
        <Icon name="alert-circle" size={64} color="#FF6B6B" />
        <Text style={styles.errorTitle}>Failed to Load</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadRecordings}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          style={styles.backButton}>
          <Icon name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>Workout Recordings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }>
        
        {renderSummaryStats()}
        {renderFilterControls()}

        <View style={styles.recordingsList}>
          {recordings.length === 0 ? (
            renderEmptyState()
          ) : (
            recordings.map(renderRecordingCard)
          )}
        </View>
      </ScrollView>

      {/* Playback Modal */}
      {selectedRecording && (
        <Modal
          visible={showPlayback}
          animationType="slide"
          presentationStyle="fullScreen">
          <WorkoutSessionPlayback
            recording={selectedRecording}
            exercises={[]} // You would fetch the actual exercises here
            visible={showPlayback}
            onClose={() => {
              setShowPlayback(false);
              setSelectedRecording(null);
            }}
          />
        </Modal>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 10,
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
  },
  errorText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  retryButton: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  summaryContainer: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryStatItem: {
    alignItems: 'center',
  },
  summaryStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 4,
  },
  summaryStatLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  filterContainer: {
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  filterLabel: {
    fontSize: 14,
    color: '#666',
    marginRight: 12,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    marginRight: 8,
  },
  activeFilterButton: {
    backgroundColor: '#4ECDC4',
  },
  filterButtonText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  activeFilterButtonText: {
    color: '#fff',
  },
  recordingsList: {
    padding: 16,
  },
  recordingCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  recordingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  workoutInfo: {
    flex: 1,
  },
  workoutName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  recordingDate: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  intensityIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  recordingStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  recordingNotes: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 12,
  },
  recordingActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  actionButtonText: {
    fontSize: 14,
    color: '#4ECDC4',
    marginLeft: 4,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 40,
  },
});

export default WorkoutRecordingsScreen;