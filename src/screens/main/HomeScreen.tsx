import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../../navigation/MainNavigator';
import { authService } from '../../services/authService';
import { workoutService } from '../../services/workoutService';
import { logger } from '../../utils/logger';
import { usePerformanceMonitor } from '../../utils/performance';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../styles/colors';
import { designSystem, commonStyles } from '../../styles/designSystem';

type HomeScreenNavigationProp = StackNavigationProp<MainStackParamList, 'HomeTabs'>;

interface WorkoutCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
}

interface RecentWorkout {
  id: string;
  name: string;
  duration_minutes: number;
  completed_at: string;
}

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const { logPerformance } = usePerformanceMonitor('HomeScreen');
  
  const [userName, setUserName] = useState('');
  const [categories, setCategories] = useState<WorkoutCategory[]>([]);
  const [recentWorkouts, setRecentWorkouts] = useState<RecentWorkout[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalWorkouts: 0,
    totalMinutes: 0,
    totalCalories: 0,
    currentStreak: 0,
    averageAccuracy: 0,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([
      loadUserData(),
      loadCategories(),
      loadRecentWorkouts(),
      loadStats(),
    ]);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const loadUserData = async () => {
    try {
      const user = await authService.getCurrentUser();
      if (user) {
        const profile = await authService.getUserProfile(user.id);
        if (profile) {
          setUserName(profile.full_name || profile.username || 'User');
        }
      }
      logPerformance('loadUserData');
    } catch (error) {
      logger.error('Error loading user data', error as Error, {
        component: 'HomeScreen',
        action: 'loadUserData'
      });
      setUserName('User');
    }
  };

  const loadCategories = async () => {
    try {
      const data = await workoutService.getWorkoutCategories();
      setCategories(data.slice(0, 5));
      logPerformance('loadCategories');
    } catch (error) {
      logger.error('Error loading categories', error as Error, {
        component: 'HomeScreen',
        action: 'loadCategories'
      });
    }
  };

  const loadRecentWorkouts = async () => {
    try {
      const user = await authService.getCurrentUser();
      if (user) {
        const sessions = await workoutService.getUserWorkoutHistory(user.id, 3);
        setRecentWorkouts(sessions.map(session => ({
          id: session.id || '',
          name: (session as any).workout?.name || 'Workout',
          duration_minutes: session.duration_minutes || 0,
          completed_at: session.completed_at?.toString() || new Date().toISOString(),
        })));
      }
      logPerformance('loadRecentWorkouts');
    } catch (error) {
      logger.error('Error loading recent workouts', error as Error, {
        component: 'HomeScreen',
        action: 'loadRecentWorkouts'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const user = await authService.getCurrentUser();
      if (user) {
        const userStats = await workoutService.getUserStats(user.id);
        if (userStats) {
          setStats({
            totalWorkouts: userStats.totalWorkouts,
            totalMinutes: userStats.totalMinutes,
            totalCalories: userStats.totalCalories,
            currentStreak: userStats.currentStreak,
            averageAccuracy: Math.round(userStats.averageAccuracy),
          });
        }
      }
      logPerformance('loadStats');
    } catch (error) {
      logger.error('Error loading stats', error as Error, {
        component: 'HomeScreen',
        action: 'loadStats'
      });
    }
  };

  const calculateStreak = useMemo(() => (sessions: any[]): number => {
    if (sessions.length === 0) return 0;
    
    const sortedSessions = sessions.sort((a, b) => 
      new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
    );
    
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    
    for (const session of sortedSessions) {
      const sessionDate = new Date(session.completed_at);
      sessionDate.setHours(0, 0, 0, 0);
      
      const dayDiff = Math.floor((currentDate.getTime() - sessionDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (dayDiff === streak) {
        streak++;
      } else if (dayDiff > streak) {
        break;
      }
    }
    
    return streak;
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.gradientHeader}>
        <View style={styles.header}>
          <Text style={styles.greeting}>Hello, {userName}!</Text>
          <Text style={styles.subGreeting}>Ready for today's workout?</Text>
          <View style={styles.streakBadge}>
            <Icon name="fire" size={20} color={colors.warning} />
            <Text style={styles.streakText}>{stats.currentStreak} day streak</Text>
          </View>
        </View>
      </View>

      <ScrollView 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
        }
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >

        <View style={styles.statsContainer}>
          <View style={[styles.statCard, commonStyles.glassCard]}>
            <View style={styles.statIconContainer}>
              <Icon name="dumbbell" size={28} color={colors.primary} />
            </View>
            <Text style={styles.statValue}>{stats.totalWorkouts}</Text>
            <Text style={styles.statLabel}>Total Workouts</Text>
          </View>
          
          <View style={[styles.statCard, commonStyles.glassCard]}>
            <View style={styles.statIconContainer}>
              <Icon name="clock-outline" size={28} color={colors.success} />
            </View>
            <Text style={styles.statValue}>{stats.totalMinutes}</Text>
            <Text style={styles.statLabel}>Minutes</Text>
          </View>
          
          <View style={[styles.statCard, commonStyles.glassCard]}>
            <View style={styles.statIconContainer}>
              <Icon name="fire-circle" size={28} color={colors.warning} />
            </View>
            <Text style={styles.statValue}>{stats.totalCalories}</Text>
            <Text style={styles.statLabel}>Calories</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Start</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScrollContent}>
            {categories.map((category, index) => (
              <TouchableOpacity
                key={category.id}
                style={[styles.categoryCard, commonStyles.modernCard]}
                onPress={() => navigation.navigate('Workouts', { categoryId: category.id })}>
                <View style={[styles.categoryIconContainer, { backgroundColor: colors.primary }]}>
                  <Icon name={category.icon} size={32} color={colors.white} />
                </View>
                <Text style={styles.categoryName}>{category.name}</Text>
                <Text style={styles.categoryDescription} numberOfLines={2}>{category.description}</Text>
              </TouchableOpacity>
            ))}
            
            <TouchableOpacity style={[styles.categoryCard, styles.allWorkoutsCard, commonStyles.modernCard]}>
              <View style={styles.allWorkoutsIconContainer}>
                <Icon name="view-grid" size={32} color={colors.primary} />
              </View>
              <Text style={styles.categoryName}>View All</Text>
              <Text style={styles.categoryDescription}>Browse all workouts</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Progress')} style={styles.seeAllButton}>
              <Text style={styles.seeAll}>See All</Text>
              <Icon name="chevron-right" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>
          
          {recentWorkouts.length > 0 ? (
            recentWorkouts.map((workout, index) => (
              <TouchableOpacity key={workout.id} style={[styles.recentWorkoutCard, commonStyles.glassCard]}>
                <View style={[styles.workoutIcon, { backgroundColor: colors.success }]}>
                  <Icon name="dumbbell" size={20} color={colors.white} />
                </View>
                <View style={styles.workoutInfo}>
                  <Text style={styles.workoutName}>{workout.name}</Text>
                  <View style={styles.workoutMetrics}>
                    <View style={styles.metricItem}>
                      <Icon name="clock-outline" size={14} color={colors.text.tertiary} />
                      <Text style={styles.workoutDate}>{workout.duration_minutes} min</Text>
                    </View>
                    <View style={styles.metricItem}>
                      <Icon name="calendar" size={14} color={colors.text.tertiary} />
                      <Text style={styles.workoutDate}>
                        {new Date(workout.completed_at).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.workoutArrow}>
                  <Icon name="chevron-right" size={20} color={colors.text.tertiary} />
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={[styles.emptyState, commonStyles.glassCard]}>
              <Icon name="run" size={48} color={colors.text.tertiary} />
              <Text style={styles.emptyStateTitle}>Ready to start?</Text>
              <Text style={styles.emptyStateText}>Your workout journey begins here!</Text>
              <TouchableOpacity style={styles.startButton}>
                <Text style={styles.startButtonText}>Start First Workout</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <TouchableOpacity 
          style={[styles.aiCoachCard, commonStyles.modernCard]}
          onPress={() => navigation.navigate('AICoach')}>
          <View style={[styles.aiCoachGradient, { backgroundColor: colors.primary }]}>
            <View style={styles.aiCoachContent}>
              <View style={styles.aiRobotContainer}>
                <Icon name="robot" size={40} color={colors.white} />
                <View style={styles.aiStatusDot} />
              </View>
              <View style={styles.aiCoachText}>
                <Text style={styles.aiCoachTitle}>AI Coach Ready</Text>
                <Text style={styles.aiCoachSubtitle}>Personalized training • Real-time feedback</Text>
                <View style={styles.aiFeatures}>
                  <View style={styles.aiFeature}>
                    <Icon name="target" size={12} color={colors.white} />
                    <Text style={styles.aiFeatureText}>Form Analysis</Text>
                  </View>
                  <View style={styles.aiFeature}>
                    <Icon name="trending-up" size={12} color={colors.white} />
                    <Text style={styles.aiFeatureText}>Progress Tracking</Text>
                  </View>
                </View>
              </View>
            </View>
            <Icon name="chevron-right" size={24} color={colors.white} />
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.background,
  },
  loadingContainer: {
    flex: 1,
    ...commonStyles.centerContent,
    backgroundColor: colors.light.background,
  },
  
  // Header Styles
  gradientHeader: {
    backgroundColor: colors.primary,
    paddingTop: designSystem.spacing['5xl'],
    paddingBottom: designSystem.spacing.xl,
  },
  header: {
    paddingHorizontal: designSystem.spacing.lg,
    paddingTop: designSystem.spacing.sm,
  },
  greeting: {
    ...designSystem.typography.h1,
    color: colors.white,
    marginBottom: designSystem.spacing.xs,
  },
  subGreeting: {
    ...designSystem.typography.body,
    color: colors.white,
    opacity: 0.9,
    marginBottom: designSystem.spacing.md,
  },
  streakBadge: {
    ...commonStyles.flexRow,
    backgroundColor: colors.glass.light,
    paddingHorizontal: designSystem.spacing.md,
    paddingVertical: designSystem.spacing.sm,
    borderRadius: designSystem.radius.full,
    alignSelf: 'flex-start',
  },
  streakText: {
    ...designSystem.typography.labelSmall,
    color: colors.white,
    marginLeft: designSystem.spacing.xs,
    fontWeight: '600',
  },
  
  // ScrollView Styles
  scrollView: {
    flex: 1,
    marginTop: -designSystem.spacing.lg,
  },
  scrollContent: {
    paddingTop: designSystem.spacing.lg,
    paddingBottom: designSystem.spacing['4xl'],
  },
  
  // Stats Container
  statsContainer: {
    ...commonStyles.flexRow,
    justifyContent: 'space-between',
    paddingHorizontal: designSystem.spacing.lg,
    marginBottom: designSystem.spacing.xl,
  },
  statCard: {
    flex: 1,
    ...commonStyles.centerContent,
    paddingVertical: designSystem.spacing.lg,
    marginHorizontal: designSystem.spacing.xs,
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: designSystem.radius.full,
    ...commonStyles.centerContent,
    backgroundColor: colors.glass.light,
    marginBottom: designSystem.spacing.sm,
  },
  statValue: {
    ...designSystem.typography.h3,
    color: colors.text.primary,
    marginBottom: designSystem.spacing.xs,
  },
  statLabel: {
    ...designSystem.typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  
  // Section Styles
  section: {
    marginBottom: designSystem.spacing['3xl'],
    paddingHorizontal: designSystem.spacing.lg,
  },
  sectionHeader: {
    ...commonStyles.flexRowBetween,
    marginBottom: designSystem.spacing.lg,
  },
  sectionTitle: {
    ...designSystem.typography.h2,
    color: colors.text.primary,
  },
  seeAllButton: {
    ...commonStyles.flexRow,
  },
  seeAll: {
    ...designSystem.typography.label,
    color: colors.primary,
    marginRight: designSystem.spacing.xs,
  },
  
  // Category Cards
  categoriesScrollContent: {
    paddingRight: designSystem.spacing.lg,
  },
  categoryCard: {
    width: 160,
    padding: designSystem.spacing.lg,
    marginRight: designSystem.spacing.md,
  },
  categoryIconContainer: {
    width: 64,
    height: 64,
    borderRadius: designSystem.radius.xl,
    ...commonStyles.centerContent,
    marginBottom: designSystem.spacing.md,
  },
  categoryName: {
    ...designSystem.typography.h6,
    color: colors.text.primary,
    marginBottom: designSystem.spacing.xs,
  },
  categoryDescription: {
    ...designSystem.typography.bodySmall,
    color: colors.text.secondary,
    lineHeight: 18,
  },
  allWorkoutsCard: {
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
  },
  allWorkoutsIconContainer: {
    width: 64,
    height: 64,
    borderRadius: designSystem.radius.xl,
    ...commonStyles.centerContent,
    backgroundColor: colors.primary + '20',
    marginBottom: designSystem.spacing.md,
  },
  
  // Recent Workout Cards
  recentWorkoutCard: {
    ...commonStyles.flexRow,
    padding: designSystem.spacing.lg,
    marginBottom: designSystem.spacing.md,
  },
  workoutIcon: {
    width: 48,
    height: 48,
    borderRadius: designSystem.radius.md,
    ...commonStyles.centerContent,
  },
  workoutInfo: {
    flex: 1,
    marginLeft: designSystem.spacing.md,
  },
  workoutName: {
    ...designSystem.typography.h6,
    color: colors.text.primary,
    marginBottom: designSystem.spacing.xs,
  },
  workoutMetrics: {
    ...commonStyles.flexRow,
  },
  metricItem: {
    ...commonStyles.flexRow,
    marginRight: designSystem.spacing.md,
  },
  workoutDate: {
    ...designSystem.typography.bodySmall,
    color: colors.text.tertiary,
    marginLeft: designSystem.spacing.xs,
  },
  workoutArrow: {
    ...commonStyles.centerContent,
    width: 32,
    height: 32,
  },
  
  // Empty State
  emptyState: {
    ...commonStyles.centerContent,
    padding: designSystem.spacing['3xl'],
  },
  emptyStateTitle: {
    ...designSystem.typography.h4,
    color: colors.text.primary,
    marginTop: designSystem.spacing.lg,
    marginBottom: designSystem.spacing.xs,
  },
  emptyStateText: {
    ...designSystem.typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: designSystem.spacing.lg,
  },
  startButton: {
    ...designSystem.components.modernButton,
    backgroundColor: colors.primary,
  },
  startButtonText: {
    ...designSystem.typography.button,
    color: colors.white,
  },
  
  // AI Coach Card
  aiCoachCard: {
    marginHorizontal: designSystem.spacing.lg,
    marginBottom: designSystem.spacing.lg,
    overflow: 'hidden',
  },
  aiCoachGradient: {
    ...commonStyles.flexRow,
    padding: designSystem.spacing.lg,
  },
  aiCoachContent: {
    flex: 1,
    ...commonStyles.flexRow,
  },
  aiRobotContainer: {
    position: 'relative',
    width: 64,
    height: 64,
    borderRadius: designSystem.radius.full,
    backgroundColor: colors.glass.light,
    ...commonStyles.centerContent,
  },
  aiStatusDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
  },
  aiCoachText: {
    flex: 1,
    marginLeft: designSystem.spacing.md,
  },
  aiCoachTitle: {
    ...designSystem.typography.h4,
    color: colors.white,
    marginBottom: designSystem.spacing.xs,
  },
  aiCoachSubtitle: {
    ...designSystem.typography.body,
    color: colors.white,
    opacity: 0.9,
    marginBottom: designSystem.spacing.sm,
  },
  aiFeatures: {
    ...commonStyles.flexRow,
  },
  aiFeature: {
    ...commonStyles.flexRow,
    marginRight: designSystem.spacing.lg,
  },
  aiFeatureText: {
    ...designSystem.typography.labelSmall,
    color: colors.white,
    marginLeft: designSystem.spacing.xs,
    opacity: 0.8,
  },
});

export default HomeScreen;