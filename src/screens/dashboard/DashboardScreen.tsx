import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { 
  progressService, 
  sessionService, 
  UserProgress, 
  WorkoutSession,
  UserAchievement
} from '../../services/supabase';
import { supabase } from '../../lib/supabase';

const DashboardScreen: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [todayProgress, setTodayProgress] = useState<UserProgress | null>(null);
  const [weeklyProgress, setWeeklyProgress] = useState<UserProgress[]>([]);
  const [recentSessions, setRecentSessions] = useState<WorkoutSession[]>([]);
  const [achievements, setAchievements] = useState<UserAchievement[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Load today's progress
      const today = await progressService.getTodayProgress(user.id);
      setTodayProgress(today);

      // Load weekly progress
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - 7);
      const weekly = await progressService.getUserProgress(
        user.id,
        weekStart.toISOString().split('T')[0],
        new Date().toISOString().split('T')[0]
      );
      setWeeklyProgress(weekly);

      // Load recent sessions
      const sessions = await sessionService.getUserSessions(user.id, 5);
      setRecentSessions(sessions);

      // Load user achievements
      const userAchievements = await progressService.getUserAchievements(user.id);
      setAchievements(userAchievements);

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getTodayStats = () => {
    if (!todayProgress) {
      return {
        workouts: 0,
        duration: 0,
        calories: 0,
        exercises: 0,
      };
    }

    return {
      workouts: todayProgress.total_workouts || 0,
      duration: todayProgress.total_duration_minutes || 0,
      calories: Math.round(todayProgress.total_calories_burned || 0),
      exercises: todayProgress.exercises_completed || 0,
    };
  };

  const getWeeklyStats = () => {
    const totals = weeklyProgress.reduce(
      (acc, day) => ({
        workouts: acc.workouts + (day.total_workouts || 0),
        duration: acc.duration + (day.total_duration_minutes || 0),
        calories: acc.calories + (day.total_calories_burned || 0),
        exercises: acc.exercises + (day.exercises_completed || 0),
      }),
      { workouts: 0, duration: 0, calories: 0, exercises: 0 }
    );

    return {
      workouts: totals.workouts,
      duration: totals.duration,
      calories: Math.round(totals.calories),
      exercises: totals.exercises,
    };
  };

  const getCurrentStreak = () => {
    if (weeklyProgress.length === 0) return 0;
    
    let streak = 0;
    for (let i = weeklyProgress.length - 1; i >= 0; i--) {
      if ((weeklyProgress[i].total_workouts || 0) > 0) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  };

  const formatDuration = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const renderStatCard = (title: string, value: string | number, subtitle: string, color: string) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statSubtitle}>{subtitle}</Text>
    </View>
  );

  const renderRecentSession = (session: WorkoutSession) => (
    <View key={session.id} style={styles.sessionCard}>
      <View style={styles.sessionHeader}>
        <Text style={styles.sessionDate}>
          {new Date(session.started_at).toLocaleDateString()}
        </Text>
        <Text style={styles.sessionTime}>
          {new Date(session.started_at).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </Text>
      </View>
      
      <View style={styles.sessionStats}>
        {session.duration_seconds && (
          <Text style={styles.sessionStat}>
            ⏱️ {Math.floor(session.duration_seconds / 60)}m
          </Text>
        )}
        {session.calories_burned && (
          <Text style={styles.sessionStat}>
            🔥 {Math.round(session.calories_burned)} cal
          </Text>
        )}
        {session.mood && (
          <Text style={styles.sessionStat}>
            😊 {session.mood}
          </Text>
        )}
      </View>
    </View>
  );

  const renderAchievement = (achievement: UserAchievement) => (
    <View key={achievement.id} style={styles.achievementCard}>
      <View style={styles.achievementIcon}>
        <Text style={styles.achievementEmoji}>
          {achievement.achievement?.icon || '🏆'}
        </Text>
      </View>
      <View style={styles.achievementInfo}>
        <Text style={styles.achievementName}>
          {achievement.achievement?.name}
        </Text>
        <Text style={styles.achievementDate}>
          {new Date(achievement.earned_at).toLocaleDateString()}
        </Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4ECDC4" />
          <Text style={styles.loadingText}>Loading your progress...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const todayStats = getTodayStats();
  const weeklyStats = getWeeklyStats();
  const currentStreak = getCurrentStreak();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Your Fitness Dashboard</Text>
          <Text style={styles.subtitle}>Keep up the great work!</Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => {
                // Navigate to workout session
                navigation.navigate('WorkoutSession' as never);
              }}>
              <Text style={styles.actionButtonEmoji}>🏃‍♂️</Text>
              <Text style={styles.actionButtonText}>Start Workout</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => {
                // Navigate to exercises
                navigation.navigate('Exercises' as never);
              }}>
              <Text style={styles.actionButtonEmoji}>💪</Text>
              <Text style={styles.actionButtonText}>Browse Exercises</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Today's Progress */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Progress</Text>
          <View style={styles.statsGrid}>
            {renderStatCard('Workouts', todayStats.workouts, 'completed', '#4ECDC4')}
            {renderStatCard('Duration', formatDuration(todayStats.duration), 'active time', '#FF6B6B')}
            {renderStatCard('Calories', todayStats.calories, 'burned', '#FFA726')}
            {renderStatCard('Exercises', todayStats.exercises, 'completed', '#66BB6A')}
          </View>
        </View>

        {/* Weekly Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>This Week</Text>
          <View style={styles.weeklyCard}>
            <View style={styles.weeklyStats}>
              <View style={styles.weeklyStat}>
                <Text style={styles.weeklyValue}>{weeklyStats.workouts}</Text>
                <Text style={styles.weeklyLabel}>Workouts</Text>
              </View>
              <View style={styles.weeklyStat}>
                <Text style={styles.weeklyValue}>{formatDuration(weeklyStats.duration)}</Text>
                <Text style={styles.weeklyLabel}>Total Time</Text>
              </View>
              <View style={styles.weeklyStat}>
                <Text style={styles.weeklyValue}>{currentStreak}</Text>
                <Text style={styles.weeklyLabel}>Day Streak</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Recent Sessions */}
        {recentSessions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Workouts</Text>
            <View style={styles.sessionsList}>
              {recentSessions.slice(0, 3).map(renderRecentSession)}
            </View>
          </View>
        )}

        {/* Recent Achievements */}
        {achievements.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Achievements</Text>
            <View style={styles.achievementsList}>
              {achievements.slice(0, 3).map(renderAchievement)}
            </View>
          </View>
        )}

        {/* Motivational Message */}
        <View style={[styles.section, { marginBottom: 30 }]}>
          <View style={styles.motivationCard}>
            <Text style={styles.motivationText}>
              {todayStats.workouts === 0
                ? "Ready to start your fitness journey today? 🚀"
                : currentStreak >= 7
                ? "Amazing streak! You're on fire! 🔥"
                : "Great progress! Keep pushing forward! 💪"
              }
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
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
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 20,
    paddingVertical: 30,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionButtonEmoji: {
    fontSize: 32,
    marginBottom: 10,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 15,
  },
  statCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    flex: 1,
    minWidth: '45%',
    borderLeftWidth: 4,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statTitle: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  statSubtitle: {
    fontSize: 12,
    color: '#999',
  },
  weeklyCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  weeklyStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  weeklyStat: {
    alignItems: 'center',
  },
  weeklyValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4ECDC4',
    marginBottom: 5,
  },
  weeklyLabel: {
    fontSize: 14,
    color: '#666',
  },
  sessionsList: {
    gap: 10,
  },
  sessionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sessionDate: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  sessionTime: {
    fontSize: 14,
    color: '#666',
  },
  sessionStats: {
    flexDirection: 'row',
    gap: 15,
  },
  sessionStat: {
    fontSize: 14,
    color: '#666',
  },
  achievementsList: {
    gap: 10,
  },
  achievementCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  achievementIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  achievementEmoji: {
    fontSize: 24,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  achievementDate: {
    fontSize: 14,
    color: '#666',
  },
  motivationCard: {
    backgroundColor: '#E8F5E8',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  motivationText: {
    fontSize: 16,
    color: '#2E7D32',
    textAlign: 'center',
    fontWeight: '500',
  },
});

export default DashboardScreen;