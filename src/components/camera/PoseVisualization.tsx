/**
 * Real-time Pose Visualization Component
 * Displays detected pose landmarks and connections in real-time
 */

import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, { 
  Line, 
  Circle, 
  Path, 
  Text as SvgText,
  Defs,
  Marker,
  LinearGradient,
  Stop
} from 'react-native-svg';
import { colors } from '../../styles/colors';

interface PoseVisualizationProps {
  pose: {
    landmarks: Array<{ 
      x: number; 
      y: number; 
      visibility: number; 
      confidence?: number; 
    }>;
  } | null;
  exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift';
  showConfidence?: boolean;
  showAngles?: boolean;
  analysisData?: {
    angles: { [key: string]: number };
    formScore: number;
    feedback: string[];
  };
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// MediaPipe pose connections (based on MediaPipe Pose model)
const POSE_CONNECTIONS = [
  // Face
  [0, 1], [1, 2], [2, 3], [3, 7],
  [0, 4], [4, 5], [5, 6], [6, 8],
  
  // Torso
  [9, 10], [11, 12], [11, 23], [12, 24], [23, 24],
  
  // Left arm
  [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19],
  
  // Right arm  
  [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20],
  
  // Left leg
  [23, 25], [25, 27], [27, 29], [27, 31], [29, 31],
  
  // Right leg
  [24, 26], [26, 28], [28, 30], [28, 32], [30, 32]
];

// Exercise-specific landmark highlighting
const EXERCISE_KEY_LANDMARKS = {
  pushup: {
    primary: [11, 12, 13, 14, 15, 16, 23, 24], // shoulders, elbows, wrists, hips
    secondary: [25, 26, 27, 28] // knees, ankles
  },
  squat: {
    primary: [11, 12, 23, 24, 25, 26, 27, 28], // shoulders, hips, knees, ankles
    secondary: [13, 14] // elbows for arm position
  },
  plank: {
    primary: [11, 12, 13, 14, 23, 24, 27, 28], // shoulders, elbows, hips, ankles
    secondary: [25, 26] // knees
  },
  deadlift: {
    primary: [11, 12, 23, 24, 25, 26, 27, 28], // shoulders, hips, knees, ankles
    secondary: [13, 14] // elbows
  }
};

const PoseVisualization: React.FC<PoseVisualizationProps> = ({
  pose,
  exerciseType,
  showConfidence = false,
  showAngles = false,
  analysisData
}) => {
  if (!pose || !pose.landmarks || pose.landmarks.length === 0) {
    return null;
  }

  const landmarks = pose.landmarks;
  const keyLandmarks = EXERCISE_KEY_LANDMARKS[exerciseType];

  const getLandmarkColor = (index: number, landmark: any): string => {
    if (landmark.visibility < 0.5) return colors.gray[500];
    
    if (keyLandmarks.primary.includes(index)) {
      // Color based on confidence/form
      const confidence = landmark.confidence || landmark.visibility;
      if (confidence > 0.8) return colors.success;
      if (confidence > 0.6) return colors.warning;
      return colors.error;
    }
    
    if (keyLandmarks.secondary.includes(index)) {
      return colors.info;
    }
    
    return colors.gray[400];
  };

  const getConnectionColor = (connection: number[]): string => {
    const [startIdx, endIdx] = connection;
    const start = landmarks[startIdx];
    const end = landmarks[endIdx];
    
    if (!start || !end || start.visibility < 0.5 || end.visibility < 0.5) {
      return colors.gray[600];
    }
    
    // Check if this connection is exercise-relevant
    const isKeyConnection = keyLandmarks.primary.includes(startIdx) && keyLandmarks.primary.includes(endIdx);
    
    if (isKeyConnection) {
      const avgConfidence = ((start.confidence || start.visibility) + (end.confidence || end.visibility)) / 2;
      if (avgConfidence > 0.8) return colors.success;
      if (avgConfidence > 0.6) return colors.warning;
      return colors.error;
    }
    
    return colors.gray[500];
  };

  const renderPoseConnections = () => {
    return POSE_CONNECTIONS.map((connection, index) => {
      const [startIdx, endIdx] = connection;
      const start = landmarks[startIdx];
      const end = landmarks[endIdx];
      
      if (!start || !end || start.visibility < 0.3 || end.visibility < 0.3) {
        return null;
      }

      const connectionColor = getConnectionColor(connection);
      const strokeWidth = keyLandmarks.primary.includes(startIdx) && keyLandmarks.primary.includes(endIdx) ? 4 : 2;

      return (
        <Line
          key={`connection-${index}`}
          x1={start.x * SCREEN_WIDTH}
          y1={start.y * SCREEN_HEIGHT}
          x2={end.x * SCREEN_WIDTH}
          y2={end.y * SCREEN_HEIGHT}
          stroke={connectionColor}
          strokeWidth={strokeWidth}
          strokeOpacity="0.8"
        />
      );
    });
  };

  const renderLandmarks = () => {
    return landmarks.map((landmark, index) => {
      if (!landmark || landmark.visibility < 0.3) return null;

      const landmarkColor = getLandmarkColor(index, landmark);
      const isKeyLandmark = keyLandmarks.primary.includes(index);
      const radius = isKeyLandmark ? 8 : 5;

      return (
        <Circle
          key={`landmark-${index}`}
          cx={landmark.x * SCREEN_WIDTH}
          cy={landmark.y * SCREEN_HEIGHT}
          r={radius}
          fill={landmarkColor}
          fillOpacity="0.9"
          stroke={colors.white}
          strokeWidth="2"
        />
      );
    });
  };

  const renderConfidenceLabels = () => {
    if (!showConfidence) return null;

    return landmarks.map((landmark, index) => {
      if (!landmark || landmark.visibility < 0.5 || !keyLandmarks.primary.includes(index)) {
        return null;
      }

      const confidence = Math.round((landmark.confidence || landmark.visibility) * 100);

      return (
        <SvgText
          key={`confidence-${index}`}
          x={landmark.x * SCREEN_WIDTH + 15}
          y={landmark.y * SCREEN_HEIGHT - 5}
          fill={colors.white}
          fontSize="10"
          fontWeight="bold"
          textAnchor="start"
        >
          {confidence}%
        </SvgText>
      );
    });
  };

  const renderAngleMarkers = () => {
    if (!showAngles || !analysisData || !analysisData.angles) return null;

    const anglePositions = getAnglePositions(exerciseType, landmarks);
    
    return Object.entries(analysisData.angles).map(([angleName, angleValue], index) => {
      const position = anglePositions[angleName];
      if (!position) return null;

      const angle = Math.round(angleValue);
      const angleColor = getAngleColor(exerciseType, angleName, angle);

      return (
        <g key={`angle-${index}`}>
          <Circle
            cx={position.x * SCREEN_WIDTH}
            cy={position.y * SCREEN_HEIGHT}
            r="20"
            fill={angleColor}
            fillOpacity="0.3"
            stroke={angleColor}
            strokeWidth="2"
          />
          <SvgText
            x={position.x * SCREEN_WIDTH}
            y={position.y * SCREEN_HEIGHT + 3}
            fill={colors.white}
            fontSize="12"
            fontWeight="bold"
            textAnchor="middle"
          >
            {angle}°
          </SvgText>
        </g>
      );
    });
  };

  const renderFormIndicator = () => {
    if (!analysisData) return null;

    const formScore = analysisData.formScore;
    const indicatorColor = formScore > 80 ? colors.success : formScore > 60 ? colors.warning : colors.error;

    return (
      <g>
        {/* Form score indicator */}
        <Circle
          cx={SCREEN_WIDTH - 50}
          cy={80}
          r="25"
          fill={indicatorColor}
          fillOpacity="0.8"
          stroke={colors.white}
          strokeWidth="2"
        />
        <SvgText
          x={SCREEN_WIDTH - 50}
          y={85}
          fill={colors.white}
          fontSize="14"
          fontWeight="bold"
          textAnchor="middle"
        >
          {Math.round(formScore)}%
        </SvgText>
        <SvgText
          x={SCREEN_WIDTH - 50}
          y={65}
          fill={colors.white}
          fontSize="10"
          fontWeight="normal"
          textAnchor="middle"
        >
          FORM
        </SvgText>
      </g>
    );
  };

  return (
    <View style={styles.container}>
      <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT} style={StyleSheet.absoluteFillObject}>
        <Defs>
          <LinearGradient id="confidenceGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={colors.error} stopOpacity="0.8" />
            <Stop offset="50%" stopColor={colors.warning} stopOpacity="0.8" />
            <Stop offset="100%" stopColor={colors.success} stopOpacity="0.8" />
          </LinearGradient>
        </Defs>
        
        {/* Render pose connections */}
        {renderPoseConnections()}
        
        {/* Render landmarks */}
        {renderLandmarks()}
        
        {/* Render confidence labels */}
        {renderConfidenceLabels()}
        
        {/* Render angle markers */}
        {renderAngleMarkers()}
        
        {/* Render form indicator */}
        {renderFormIndicator()}
      </Svg>
    </View>
  );
};

// Helper function to get angle display positions
const getAnglePositions = (exerciseType: string, landmarks: any[]): { [key: string]: { x: number; y: number } } => {
  const positions: { [key: string]: { x: number; y: number } } = {};

  switch (exerciseType) {
    case 'pushup':
      if (landmarks[13] && landmarks[14]) { // Elbows
        positions.leftElbow = { x: landmarks[13].x - 0.05, y: landmarks[13].y };
        positions.rightElbow = { x: landmarks[14].x + 0.05, y: landmarks[14].y };
        positions.average = { x: (landmarks[13].x + landmarks[14].x) / 2, y: (landmarks[13].y + landmarks[14].y) / 2 - 0.1 };
      }
      break;
    case 'squat':
      if (landmarks[25] && landmarks[26]) { // Knees
        positions.leftKnee = { x: landmarks[25].x - 0.05, y: landmarks[25].y };
        positions.rightKnee = { x: landmarks[26].x + 0.05, y: landmarks[26].y };
        positions.average = { x: (landmarks[25].x + landmarks[26].x) / 2, y: (landmarks[25].y + landmarks[26].y) / 2 - 0.1 };
      }
      break;
    case 'deadlift':
      if (landmarks[23] && landmarks[24]) { // Hips
        positions.hip = { x: (landmarks[23].x + landmarks[24].x) / 2, y: (landmarks[23].y + landmarks[24].y) / 2 - 0.1 };
      }
      break;
    case 'plank':
      if (landmarks[23] && landmarks[24]) { // Hip area for hold duration
        positions.holdDuration = { x: (landmarks[23].x + landmarks[24].x) / 2, y: (landmarks[23].y + landmarks[24].y) / 2 - 0.1 };
      }
      break;
  }

  return positions;
};

// Helper function to get color for angle based on exercise form requirements
const getAngleColor = (exerciseType: string, angleName: string, angle: number): string => {
  switch (exerciseType) {
    case 'pushup':
      if (angleName.includes('Elbow') || angleName === 'average') {
        if (angle < 90) return colors.success; // Good depth
        if (angle < 120) return colors.warning; // Moderate depth
        return colors.error; // Too shallow
      }
      break;
    case 'squat':
      if (angleName.includes('Knee') || angleName === 'average') {
        if (angle < 100) return colors.success; // Good squat depth
        if (angle < 130) return colors.warning; // Moderate depth
        return colors.error; // Too shallow
      }
      break;
    case 'deadlift':
      if (angleName === 'hip') {
        if (angle >= 90 && angle <= 120) return colors.success; // Good hip hinge
        return colors.warning; // Needs adjustment
      }
      break;
  }
  
  return colors.info;
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'none',
  },
});

export default PoseVisualization;