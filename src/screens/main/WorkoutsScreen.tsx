import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../../navigation/MainNavigator';
import { supabase } from '../../lib/supabase';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

type WorkoutsScreenNavigationProp = StackNavigationProp<MainStackParamList, 'HomeTabs'>;

interface Workout {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  difficulty: string;
  calories_burned: number;
  category_name: string;
  equipment_needed: string[];
}

const WorkoutsScreen: React.FC = () => {
  const navigation = useNavigation<WorkoutsScreenNavigationProp>();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [filteredWorkouts, setFilteredWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | null>(null);

  useEffect(() => {
    loadWorkouts();
  }, []);

  useEffect(() => {
    filterWorkouts();
  }, [filterWorkouts, searchQuery, selectedDifficulty, workouts]);

  const loadWorkouts = async () => {
    try {
      const { data, error } = await supabase
        .from('workouts')
        .select(`
          *,
          workout_categories(name)
        `)
        .order('name');

      if (error) throw error;

      const formattedWorkouts = data?.map(workout => ({
        ...workout,
        category_name: workout.workout_categories?.name || 'General',
      })) || [];

      setWorkouts(formattedWorkouts);
      setFilteredWorkouts(formattedWorkouts);
    } catch (error) {
      console.error('Error loading workouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterWorkouts = useCallback(() => {
    let filtered = [...workouts];

    if (searchQuery) {
      filtered = filtered.filter(workout =>
        workout.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        workout.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        workout.category_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedDifficulty) {
      filtered = filtered.filter(workout => workout.difficulty === selectedDifficulty);
    }

    setFilteredWorkouts(filtered);
  }, [searchQuery, selectedDifficulty, workouts]);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return '#95E77E';
      case 'medium':
        return '#FFD93D';
      case 'hard':
        return '#FF6B6B';
      default:
        return '#999';
    }
  };

  const getDifficultyIcon = (difficulty: string) => {
    switch (difficulty) {
      case 'easy':
        return 'walk';
      case 'medium':
        return 'run';
      case 'hard':
        return 'run-fast';
      default:
        return 'help-circle';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4ECDC4" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Workouts</Text>
        <View style={styles.searchContainer}>
          <Icon name="magnify" size={20} color="#999" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search workouts..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterChip, !selectedDifficulty && styles.filterChipActive]}
            onPress={() => setSelectedDifficulty(null)}>
            <Text style={[styles.filterText, !selectedDifficulty && styles.filterTextActive]}>
              All Levels
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, selectedDifficulty === 'easy' && styles.filterChipActive]}
            onPress={() => setSelectedDifficulty('easy')}>
            <Text style={[styles.filterText, selectedDifficulty === 'easy' && styles.filterTextActive]}>
              Easy
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, selectedDifficulty === 'medium' && styles.filterChipActive]}
            onPress={() => setSelectedDifficulty('medium')}>
            <Text style={[styles.filterText, selectedDifficulty === 'medium' && styles.filterTextActive]}>
              Medium
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, selectedDifficulty === 'hard' && styles.filterChipActive]}
            onPress={() => setSelectedDifficulty('hard')}>
            <Text style={[styles.filterText, selectedDifficulty === 'hard' && styles.filterTextActive]}>
              Hard
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.content}>
        {filteredWorkouts.length > 0 ? (
          filteredWorkouts.map((workout) => (
            <TouchableOpacity
              key={workout.id}
              style={styles.workoutCard}
              onPress={() => navigation.navigate('WorkoutDetail', { workoutId: workout.id })}>
              <View style={styles.workoutHeader}>
                <View style={styles.workoutTitleContainer}>
                  <Text style={styles.workoutName}>{workout.name}</Text>
                  <Text style={styles.workoutCategory}>{workout.category_name}</Text>
                </View>
                <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(workout.difficulty) + '30' }]}>
                  <Icon name={getDifficultyIcon(workout.difficulty)} size={16} color={getDifficultyColor(workout.difficulty)} />
                  <Text style={[styles.difficultyText, { color: getDifficultyColor(workout.difficulty) }]}>
                    {workout.difficulty}
                  </Text>
                </View>
              </View>
              
              {workout.description && (
                <Text style={styles.workoutDescription} numberOfLines={2}>
                  {workout.description}
                </Text>
              )}
              
              <View style={styles.workoutStats}>
                <View style={styles.statItem}>
                  <Icon name="clock-outline" size={16} color="#666" />
                  <Text style={styles.statText}>{workout.duration_minutes} min</Text>
                </View>
                <View style={styles.statItem}>
                  <Icon name="fire" size={16} color="#666" />
                  <Text style={styles.statText}>{workout.calories_burned} cal</Text>
                </View>
                {workout.equipment_needed && workout.equipment_needed.length > 0 && (
                  <View style={styles.statItem}>
                    <Icon name="dumbbell" size={16} color="#666" />
                    <Text style={styles.statText}>{workout.equipment_needed.join(', ')}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Icon name="magnify-close" size={64} color="#ccc" />
            <Text style={styles.emptyStateText}>No workouts found</Text>
            <Text style={styles.emptyStateSubtext}>Try adjusting your filters</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 15,
    marginBottom: 15,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
  },
  filterContainer: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    marginRight: 10,
  },
  filterChipActive: {
    backgroundColor: '#4ECDC4',
  },
  filterText: {
    fontSize: 14,
    color: '#666',
  },
  filterTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  workoutCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  workoutTitleContainer: {
    flex: 1,
  },
  workoutName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  workoutCategory: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  difficultyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
    textTransform: 'uppercase',
  },
  workoutDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
    lineHeight: 20,
  },
  workoutStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
    marginTop: 5,
  },
  statText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyStateText: {
    fontSize: 18,
    color: '#999',
    marginTop: 15,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#bbb',
    marginTop: 5,
  },
});

export default WorkoutsScreen;