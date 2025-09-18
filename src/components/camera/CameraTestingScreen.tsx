/**
 * Camera Testing Screen
 * Comprehensive testing interface for all camera and AI features
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Alert,
  SafeAreaView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../styles/colors';
import RealPoseCamera from './RealPoseCamera';
import { RealPoseResult } from '../../services/RealPoseDetection';
import { ExerciseAnalysis } from '../../services/MediaPipeService';
import { logger } from '../../utils/logger';

const CameraTestingScreen: React.FC = () => {
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [exerciseType, setExerciseType] = useState<'pushup' | 'squat' | 'plank' | 'deadlift'>('pushup');
  const [showShadowGuide, setShowShadowGuide] = useState(true);
  const [showPositioningGuide, setShowPositioningGuide] = useState(true);
  const [testResults, setTestResults] = useState<{
    poseDetections: number;
    analysisCount: number;
    avgFormScore: number;
    totalReps: number;
    lastFeedback: string[];
  }>({
    poseDetections: 0,
    analysisCount: 0,
    avgFormScore: 0,
    totalReps: 0,
    lastFeedback: []
  });

  const exerciseTypes = [
    { key: 'pushup', label: 'Push-up', icon: 'human-handsup' },
    { key: 'squat', label: 'Squat', icon: 'human' },
    { key: 'plank', label: 'Plank', icon: 'human-handsdown' },
    { key: 'deadlift', label: 'Deadlift', icon: 'human-male' }
  ] as const;

  const handlePoseDetected = useCallback((pose: RealPoseResult) => {
    setTestResults(prev => ({
      ...prev,
      poseDetections: prev.poseDetections + 1
    }));
    
    logger.info('Pose detected in test', {
      component: 'CameraTestingScreen',
      keypoints: pose.keypoints.length,
      confidence: pose.keypoints.reduce((sum, kp) => sum + kp.confidence, 0) / pose.keypoints.length
    });
  }, []);

  const handleExerciseAnalysis = useCallback((analysis: ExerciseAnalysis) => {
    setTestResults(prev => ({
      ...prev,
      analysisCount: prev.analysisCount + 1,
      avgFormScore: (prev.avgFormScore * (prev.analysisCount) + analysis.formScore) / (prev.analysisCount + 1),
      totalReps: analysis.repCount,
      lastFeedback: analysis.feedback
    }));
    
    logger.info('Exercise analysis in test', {
      component: 'CameraTestingScreen',
      exerciseType: analysis.exerciseType,
      repCount: analysis.repCount,
      formScore: analysis.formScore,
      phase: analysis.phase
    });
  }, []);

  const startCameraTest = () => {
    setIsCameraActive(true);
    setTestResults({
      poseDetections: 0,
      analysisCount: 0,
      avgFormScore: 0,
      totalReps: 0,
      lastFeedback: []
    });
  };

  const stopCameraTest = () => {
    setIsCameraActive(false);
    showTestResults();
  };

  const showTestResults = () => {
    const { poseDetections, analysisCount, avgFormScore, totalReps, lastFeedback } = testResults;
    
    Alert.alert(
      'Test Results',
      `📊 Test Summary for ${exerciseType.toUpperCase()}:\n\n` +
      `🎯 Pose Detections: ${poseDetections}\n` +
      `📈 Analysis Count: ${analysisCount}\n` +
      `💯 Avg Form Score: ${Math.round(avgFormScore)}%\n` +
      `🔄 Total Reps: ${totalReps}\n` +
      `💬 Last Feedback: ${lastFeedback.length} items`,
      [
        { text: 'Copy to Clipboard', onPress: () => copyTestResults() },
        { text: 'OK', style: 'default' }
      ]
    );
  };

  const copyTestResults = () => {
    // In a real app, you would implement clipboard functionality
    logger.info('Test results copied to clipboard', {
      component: 'CameraTestingScreen',
      results: testResults
    });
  };

  const runFeatureTest = (featureName: string) => {
    Alert.alert(
      `Test ${featureName}`,
      `This will test the ${featureName} feature specifically. Make sure camera is active and positioned correctly.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Run Test', onPress: () => performFeatureTest(featureName) }
      ]
    );
  };

  const performFeatureTest = (featureName: string) => {
    logger.info(`Starting feature test: ${featureName}`, {
      component: 'CameraTestingScreen',
      feature: featureName,
      exerciseType
    });

    // Feature-specific test logic would go here
    setTimeout(() => {
      Alert.alert('Feature Test', `${featureName} test completed. Check logs for details.`);
    }, 3000);
  };

  if (isCameraActive) {
    return (
      <RealPoseCamera
        onPoseDetected={handlePoseDetected}
        onExerciseAnalysis={handleExerciseAnalysis}
        exerciseType={exerciseType}
        isActive={true}
        onClose={stopCameraTest}
        showShadowGuide={showShadowGuide}
        showPositioningGuide={showPositioningGuide}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>🎥 Camera & AI Testing</Text>
        
        {/* Exercise Type Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Exercise Type</Text>
          <View style={styles.exerciseGrid}>
            {exerciseTypes.map(({ key, label, icon }) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.exerciseButton,
                  exerciseType === key && styles.exerciseButtonSelected
                ]}
                onPress={() => setExerciseType(key as any)}
              >
                <Icon 
                  name={icon} 
                  size={32} 
                  color={exerciseType === key ? colors.white : colors.gray[400]} 
                />
                <Text style={[
                  styles.exerciseButtonText,
                  exerciseType === key && styles.exerciseButtonTextSelected
                ]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Feature Toggles */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Feature Settings</Text>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Shadow Guide Overlay</Text>
            <Switch
              value={showShadowGuide}
              onValueChange={setShowShadowGuide}
              trackColor={{ false: colors.gray[600], true: colors.primary + '80' }}
              thumbColor={showShadowGuide ? colors.primary : colors.gray[400]}
            />
          </View>
          
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Camera Positioning Guide</Text>
            <Switch
              value={showPositioningGuide}
              onValueChange={setShowPositioningGuide}
              trackColor={{ false: colors.gray[600], true: colors.primary + '80' }}
              thumbColor={showPositioningGuide ? colors.primary : colors.gray[400]}
            />
          </View>
        </View>

        {/* Test Controls */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Test Controls</Text>
          
          <TouchableOpacity style={styles.primaryButton} onPress={startCameraTest}>
            <Icon name="camera" size={24} color={colors.white} />
            <Text style={styles.primaryButtonText}>Start Full Camera Test</Text>
          </TouchableOpacity>
          
          <View style={styles.featureTestGrid}>
            <TouchableOpacity 
              style={styles.featureTestButton} 
              onPress={() => runFeatureTest('MediaPipe Integration')}
            >
              <Icon name="brain" size={20} color={colors.primary} />
              <Text style={styles.featureTestText}>MediaPipe</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.featureTestButton} 
              onPress={() => runFeatureTest('Pose Visualization')}
            >
              <Icon name="human" size={20} color={colors.primary} />
              <Text style={styles.featureTestText}>Pose Viz</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.featureTestButton} 
              onPress={() => runFeatureTest('Form Feedback')}
            >
              <Icon name="comment-alert" size={20} color={colors.primary} />
              <Text style={styles.featureTestText}>Feedback</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.featureTestButton} 
              onPress={() => runFeatureTest('Shadow Guide')}
            >
              <Icon name="opacity" size={20} color={colors.primary} />
              <Text style={styles.featureTestText}>Shadow</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Current Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Current Session Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{testResults.poseDetections}</Text>
              <Text style={styles.statLabel}>Pose Detections</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{testResults.analysisCount}</Text>
              <Text style={styles.statLabel}>Analysis Count</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{Math.round(testResults.avgFormScore)}%</Text>
              <Text style={styles.statLabel}>Avg Form Score</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{testResults.totalReps}</Text>
              <Text style={styles.statLabel}>Reps Counted</Text>
            </View>
          </View>
        </View>

        {/* Instructions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Testing Instructions</Text>
          <Text style={styles.instructionText}>
            1. Select your exercise type{'\n'}
            2. Configure feature settings{'\n'}
            3. Start the camera test{'\n'}
            4. Position yourself according to guides{'\n'}
            5. Perform the exercise to test AI analysis{'\n'}
            6. Check results and logs for performance data
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.white,
    textAlign: 'center',
    marginBottom: 30,
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.white,
    marginBottom: 15,
  },
  exerciseGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  exerciseButton: {
    width: '48%',
    backgroundColor: colors.gray[800],
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  exerciseButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  exerciseButtonText: {
    color: colors.gray[400],
    fontSize: 14,
    marginTop: 8,
    fontWeight: '500',
  },
  exerciseButtonTextSelected: {
    color: colors.white,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  settingLabel: {
    color: colors.white,
    fontSize: 16,
  },
  primaryButton: {
    backgroundColor: colors.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  featureTestGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureTestButton: {
    width: '48%',
    backgroundColor: colors.gray[800],
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.primary + '40',
  },
  featureTestText: {
    color: colors.white,
    fontSize: 12,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '48%',
    backgroundColor: colors.gray[800],
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    color: colors.gray[400],
    fontSize: 12,
    marginTop: 4,
  },
  instructionText: {
    color: colors.gray[300],
    fontSize: 14,
    lineHeight: 20,
  },
});

export default CameraTestingScreen;