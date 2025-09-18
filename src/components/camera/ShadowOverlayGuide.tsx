/**
 * Shadow Overlay Guide Component
 * Provides visual guidance for correct exercise positioning using shadow/outline overlays
 */

import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { colors } from '../../styles/colors';

interface ShadowOverlayGuideProps {
  exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift';
  currentPose?: {
    landmarks: Array<{ x: number; y: number; visibility: number }>;
  } | null;
  showIdealForm: boolean;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Ideal pose positions for each exercise (normalized coordinates 0-1)
const IDEAL_POSES = {
  pushup: {
    landmarks: [
      // Shoulders
      { x: 0.4, y: 0.3, visibility: 1 }, // Left shoulder
      { x: 0.6, y: 0.3, visibility: 1 }, // Right shoulder
      // Elbows
      { x: 0.35, y: 0.4, visibility: 1 }, // Left elbow
      { x: 0.65, y: 0.4, visibility: 1 }, // Right elbow
      // Wrists
      { x: 0.3, y: 0.5, visibility: 1 }, // Left wrist
      { x: 0.7, y: 0.5, visibility: 1 }, // Right wrist
      // Hips
      { x: 0.45, y: 0.6, visibility: 1 }, // Left hip
      { x: 0.55, y: 0.6, visibility: 1 }, // Right hip
      // Knees
      { x: 0.45, y: 0.75, visibility: 1 }, // Left knee
      { x: 0.55, y: 0.75, visibility: 1 }, // Right knee
      // Ankles
      { x: 0.45, y: 0.9, visibility: 1 }, // Left ankle
      { x: 0.55, y: 0.9, visibility: 1 }, // Right ankle
    ]
  },
  squat: {
    landmarks: [
      // Shoulders
      { x: 0.45, y: 0.2, visibility: 1 }, // Left shoulder
      { x: 0.55, y: 0.2, visibility: 1 }, // Right shoulder
      // Hips
      { x: 0.45, y: 0.55, visibility: 1 }, // Left hip
      { x: 0.55, y: 0.55, visibility: 1 }, // Right hip
      // Knees
      { x: 0.4, y: 0.7, visibility: 1 }, // Left knee
      { x: 0.6, y: 0.7, visibility: 1 }, // Right knee
      // Ankles
      { x: 0.35, y: 0.9, visibility: 1 }, // Left ankle
      { x: 0.65, y: 0.9, visibility: 1 }, // Right ankle
    ]
  },
  plank: {
    landmarks: [
      // Shoulders
      { x: 0.45, y: 0.3, visibility: 1 }, // Left shoulder
      { x: 0.55, y: 0.3, visibility: 1 }, // Right shoulder
      // Elbows
      { x: 0.45, y: 0.4, visibility: 1 }, // Left elbow
      { x: 0.55, y: 0.4, visibility: 1 }, // Right elbow
      // Hips
      { x: 0.45, y: 0.5, visibility: 1 }, // Left hip
      { x: 0.55, y: 0.5, visibility: 1 }, // Right hip
      // Knees
      { x: 0.45, y: 0.7, visibility: 1 }, // Left knee
      { x: 0.55, y: 0.7, visibility: 1 }, // Right knee
      // Ankles
      { x: 0.45, y: 0.9, visibility: 1 }, // Left ankle
      { x: 0.55, y: 0.9, visibility: 1 }, // Right ankle
    ]
  },
  deadlift: {
    landmarks: [
      // Shoulders
      { x: 0.45, y: 0.25, visibility: 1 }, // Left shoulder
      { x: 0.55, y: 0.25, visibility: 1 }, // Right shoulder
      // Hips
      { x: 0.45, y: 0.5, visibility: 1 }, // Left hip
      { x: 0.55, y: 0.5, visibility: 1 }, // Right hip
      // Knees
      { x: 0.45, y: 0.65, visibility: 1 }, // Left knee
      { x: 0.55, y: 0.65, visibility: 1 }, // Right knee
      // Ankles
      { x: 0.45, y: 0.9, visibility: 1 }, // Left ankle
      { x: 0.55, y: 0.9, visibility: 1 }, // Right ankle
    ]
  }
};

const ShadowOverlayGuide: React.FC<ShadowOverlayGuideProps> = ({
  exerciseType,
  currentPose,
  showIdealForm
}) => {
  const idealPose = IDEAL_POSES[exerciseType];

  const renderIdealPoseSkeleton = () => {
    if (!showIdealForm || !idealPose) return null;

    const landmarks = idealPose.landmarks;
    const connections = getSkeletonConnections(exerciseType);

    return (
      <Svg
        width={SCREEN_WIDTH}
        height={SCREEN_HEIGHT}
        style={StyleSheet.absoluteFillObject}
      >
        {/* Render connections */}
        {connections.map((connection, index) => {
          const [startIdx, endIdx] = connection;
          const start = landmarks[startIdx];
          const end = landmarks[endIdx];
          
          if (!start || !end) return null;

          return (
            <Line
              key={`ideal-connection-${index}`}
              x1={start.x * SCREEN_WIDTH}
              y1={start.y * SCREEN_HEIGHT}
              x2={end.x * SCREEN_WIDTH}
              y2={end.y * SCREEN_HEIGHT}
              stroke={colors.primary}
              strokeWidth="3"
              strokeOpacity="0.6"
              strokeDasharray="10,5"
            />
          );
        })}

        {/* Render joint points */}
        {landmarks.map((landmark, index) => (
          <Circle
            key={`ideal-point-${index}`}
            cx={landmark.x * SCREEN_WIDTH}
            cy={landmark.y * SCREEN_HEIGHT}
            r="8"
            fill={colors.primary}
            fillOpacity="0.7"
            stroke={colors.white}
            strokeWidth="2"
          />
        ))}
      </Svg>
    );
  };

  const renderCurrentPoseSkeleton = () => {
    if (!currentPose || !currentPose.landmarks) return null;

    const landmarks = currentPose.landmarks;
    const connections = getSkeletonConnections(exerciseType);

    return (
      <Svg
        width={SCREEN_WIDTH}
        height={SCREEN_HEIGHT}
        style={StyleSheet.absoluteFillObject}
      >
        {/* Render connections */}
        {connections.map((connection, index) => {
          const [startIdx, endIdx] = connection;
          const start = landmarks[startIdx];
          const end = landmarks[endIdx];
          
          if (!start || !end || start.visibility < 0.5 || end.visibility < 0.5) return null;

          // Calculate form accuracy for color coding
          const accuracy = calculatePoseAccuracy(currentPose, idealPose, exerciseType);
          const connectionColor = accuracy > 0.8 ? colors.success : accuracy > 0.6 ? colors.warning : colors.error;

          return (
            <Line
              key={`current-connection-${index}`}
              x1={start.x * SCREEN_WIDTH}
              y1={start.y * SCREEN_HEIGHT}
              x2={end.x * SCREEN_WIDTH}
              y2={end.y * SCREEN_HEIGHT}
              stroke={connectionColor}
              strokeWidth="4"
              strokeOpacity="0.8"
            />
          );
        })}

        {/* Render joint points */}
        {landmarks.map((landmark, index) => {
          if (landmark.visibility < 0.5) return null;

          const accuracy = calculateJointAccuracy(landmark, idealPose.landmarks[index]);
          const jointColor = accuracy > 0.8 ? colors.success : accuracy > 0.6 ? colors.warning : colors.error;

          return (
            <Circle
              key={`current-point-${index}`}
              cx={landmark.x * SCREEN_WIDTH}
              cy={landmark.y * SCREEN_HEIGHT}
              r="10"
              fill={jointColor}
              fillOpacity="0.9"
              stroke={colors.white}
              strokeWidth="2"
            />
          );
        })}
      </Svg>
    );
  };

  const renderFormGuidelines = () => {
    const guidelines = getFormGuidelines(exerciseType);

    return (
      <Svg
        width={SCREEN_WIDTH}
        height={SCREEN_HEIGHT}
        style={StyleSheet.absoluteFillObject}
      >
        {guidelines.map((guideline, index) => (
          <Path
            key={`guideline-${index}`}
            d={guideline.path}
            stroke={guideline.color}
            strokeWidth="2"
            strokeOpacity="0.5"
            strokeDasharray="5,5"
            fill="none"
          />
        ))}
      </Svg>
    );
  };

  return (
    <View style={styles.container}>
      {/* Form guidelines (alignment lines, etc.) */}
      {renderFormGuidelines()}
      
      {/* Ideal pose shadow/outline */}
      {renderIdealPoseSkeleton()}
      
      {/* Current pose overlay */}
      {renderCurrentPoseSkeleton()}
    </View>
  );
};

// Helper function to get skeleton connections for each exercise
const getSkeletonConnections = (exerciseType: string): number[][] => {
  switch (exerciseType) {
    case 'pushup':
      return [
        [0, 1], // Left to right shoulder
        [0, 2], // Left shoulder to left elbow
        [1, 3], // Right shoulder to right elbow
        [2, 4], // Left elbow to left wrist
        [3, 5], // Right elbow to right wrist
        [0, 6], // Left shoulder to left hip
        [1, 7], // Right shoulder to right hip
        [6, 7], // Left to right hip
        [6, 8], // Left hip to left knee
        [7, 9], // Right hip to right knee
        [8, 10], // Left knee to left ankle
        [9, 11], // Right knee to right ankle
      ];
    case 'squat':
      return [
        [0, 1], // Left to right shoulder
        [0, 2], // Left shoulder to left hip
        [1, 3], // Right shoulder to right hip
        [2, 3], // Left to right hip
        [2, 4], // Left hip to left knee
        [3, 5], // Right hip to right knee
        [4, 6], // Left knee to left ankle
        [5, 7], // Right knee to right ankle
      ];
    case 'plank':
      return [
        [0, 1], // Left to right shoulder
        [0, 2], // Left shoulder to left elbow
        [1, 3], // Right shoulder to right elbow
        [0, 4], // Left shoulder to left hip
        [1, 5], // Right shoulder to right hip
        [4, 5], // Left to right hip
        [4, 6], // Left hip to left knee
        [5, 7], // Right hip to right knee
        [6, 8], // Left knee to left ankle
        [7, 9], // Right knee to right ankle
      ];
    case 'deadlift':
      return [
        [0, 1], // Left to right shoulder
        [0, 2], // Left shoulder to left hip
        [1, 3], // Right shoulder to right hip
        [2, 3], // Left to right hip
        [2, 4], // Left hip to left knee
        [3, 5], // Right hip to right knee
        [4, 6], // Left knee to left ankle
        [5, 7], // Right knee to right ankle
      ];
    default:
      return [];
  }
};

// Helper function to calculate pose accuracy
const calculatePoseAccuracy = (currentPose: any, idealPose: any, exerciseType: string): number => {
  if (!currentPose || !idealPose) return 0;

  const currentLandmarks = currentPose.landmarks;
  const idealLandmarks = idealPose.landmarks;
  
  let totalAccuracy = 0;
  let validJoints = 0;

  for (let i = 0; i < Math.min(currentLandmarks.length, idealLandmarks.length); i++) {
    const current = currentLandmarks[i];
    const ideal = idealLandmarks[i];
    
    if (current && ideal && current.visibility > 0.5) {
      const accuracy = calculateJointAccuracy(current, ideal);
      totalAccuracy += accuracy;
      validJoints++;
    }
  }

  return validJoints > 0 ? totalAccuracy / validJoints : 0;
};

// Helper function to calculate individual joint accuracy
const calculateJointAccuracy = (currentJoint: any, idealJoint: any): number => {
  if (!currentJoint || !idealJoint) return 0;

  const distance = Math.sqrt(
    Math.pow(currentJoint.x - idealJoint.x, 2) + 
    Math.pow(currentJoint.y - idealJoint.y, 2)
  );

  // Convert distance to accuracy score (closer = higher score)
  const maxDistance = 0.2; // Maximum acceptable distance (20% of screen)
  const accuracy = Math.max(0, 1 - (distance / maxDistance));
  
  return accuracy;
};

// Helper function to get form guidelines for each exercise
const getFormGuidelines = (exerciseType: string): Array<{path: string, color: string}> => {
  switch (exerciseType) {
    case 'pushup':
      return [
        {
          path: `M ${SCREEN_WIDTH * 0.1} ${SCREEN_HEIGHT * 0.6} L ${SCREEN_WIDTH * 0.9} ${SCREEN_HEIGHT * 0.6}`,
          color: colors.info
        }, // Body alignment line
      ];
    case 'squat':
      return [
        {
          path: `M ${SCREEN_WIDTH * 0.5} ${SCREEN_HEIGHT * 0.2} L ${SCREEN_WIDTH * 0.5} ${SCREEN_HEIGHT * 0.9}`,
          color: colors.info
        }, // Vertical alignment line
        {
          path: `M ${SCREEN_WIDTH * 0.2} ${SCREEN_HEIGHT * 0.7} L ${SCREEN_WIDTH * 0.8} ${SCREEN_HEIGHT * 0.7}`,
          color: colors.warning
        }, // Knee depth guideline
      ];
    case 'plank':
      return [
        {
          path: `M ${SCREEN_WIDTH * 0.1} ${SCREEN_HEIGHT * 0.45} L ${SCREEN_WIDTH * 0.9} ${SCREEN_HEIGHT * 0.45}`,
          color: colors.info
        }, // Body line
      ];
    case 'deadlift':
      return [
        {
          path: `M ${SCREEN_WIDTH * 0.5} ${SCREEN_HEIGHT * 0.2} L ${SCREEN_WIDTH * 0.5} ${SCREEN_HEIGHT * 0.9}`,
          color: colors.info
        }, // Vertical bar path
      ];
    default:
      return [];
  }
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'none',
  },
});

export default ShadowOverlayGuide;