/**
 * Camera Positioning Guide Component
 * Helps users position themselves correctly in frame for optimal pose detection
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
} from 'react-native';
import Svg, { 
  Rect, 
  Circle, 
  Path, 
  Defs, 
  LinearGradient, 
  Stop 
} from 'react-native-svg';
import { colors } from '../../styles/colors';

interface CameraPositioningGuideProps {
  exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift';
  currentPose?: {
    landmarks: Array<{ x: number; y: number; visibility: number }>;
  } | null;
  onPositionGood?: () => void;
  showGuide: boolean;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const CameraPositioningGuide: React.FC<CameraPositioningGuideProps> = ({
  exerciseType,
  currentPose,
  onPositionGood,
  showGuide
}) => {
  const [pulseAnim] = useState(new Animated.Value(1));
  const [positionStatus, setPositionStatus] = useState<'good' | 'adjust' | 'missing'>('missing');

  useEffect(() => {
    // Pulse animation for guide frame
    const pulse = Animated.sequence([
      Animated.timing(pulseAnim, {
        toValue: 1.1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]);

    const loop = Animated.loop(pulse);
    loop.start();

    return () => loop.stop();
  }, [pulseAnim]);

  useEffect(() => {
    const status = analyzePosition();
    setPositionStatus(status);

    if (status === 'good' && onPositionGood) {
      onPositionGood();
    }
  }, [currentPose, exerciseType]);

  const analyzePosition = (): 'good' | 'adjust' | 'missing' => {
    if (!currentPose || !currentPose.landmarks) {
      return 'missing';
    }

    const landmarks = currentPose.landmarks;
    const requirements = getPositionRequirements(exerciseType);

    // Check if key landmarks are visible and in good positions
    let visibleKeyPoints = 0;
    let wellPositionedPoints = 0;

    requirements.keyPoints.forEach(pointIndex => {
      const landmark = landmarks[pointIndex];
      if (landmark && landmark.visibility > 0.6) {
        visibleKeyPoints++;
        
        // Check if the landmark is within the ideal zone
        const idealZone = requirements.idealZones[pointIndex];
        if (idealZone && 
            landmark.x >= idealZone.minX && landmark.x <= idealZone.maxX &&
            landmark.y >= idealZone.minY && landmark.y <= idealZone.maxY) {
          wellPositionedPoints++;
        }
      }
    });

    const visibilityRatio = visibleKeyPoints / requirements.keyPoints.length;
    const positionRatio = wellPositionedPoints / requirements.keyPoints.length;

    if (visibilityRatio >= 0.8 && positionRatio >= 0.7) {
      return 'good';
    } else if (visibilityRatio >= 0.5) {
      return 'adjust';
    } else {
      return 'missing';
    }
  };

  const getPositionRequirements = (exercise: string) => {
    switch (exercise) {
      case 'pushup':
        return {
          keyPoints: [0, 1, 6, 7, 8, 9], // shoulders, hips, knees
          idealZones: {
            0: { minX: 0.3, maxX: 0.7, minY: 0.2, maxY: 0.6 }, // Left shoulder
            1: { minX: 0.3, maxX: 0.7, minY: 0.2, maxY: 0.6 }, // Right shoulder
            6: { minX: 0.3, maxX: 0.7, minY: 0.4, maxY: 0.8 }, // Left hip
            7: { minX: 0.3, maxX: 0.7, minY: 0.4, maxY: 0.8 }, // Right hip
            8: { minX: 0.3, maxX: 0.7, minY: 0.6, maxY: 0.9 }, // Left knee
            9: { minX: 0.3, maxX: 0.7, minY: 0.6, maxY: 0.9 }, // Right knee
          }
        };
      case 'squat':
        return {
          keyPoints: [0, 1, 2, 3, 4, 5], // shoulders, hips, knees
          idealZones: {
            0: { minX: 0.35, maxX: 0.65, minY: 0.1, maxY: 0.4 }, // Left shoulder
            1: { minX: 0.35, maxX: 0.65, minY: 0.1, maxY: 0.4 }, // Right shoulder
            2: { minX: 0.35, maxX: 0.65, minY: 0.4, maxY: 0.7 }, // Left hip
            3: { minX: 0.35, maxX: 0.65, minY: 0.4, maxY: 0.7 }, // Right hip
            4: { minX: 0.25, maxX: 0.75, minY: 0.6, maxY: 0.85 }, // Left knee
            5: { minX: 0.25, maxX: 0.75, minY: 0.6, maxY: 0.85 }, // Right knee
          }
        };
      case 'plank':
        return {
          keyPoints: [0, 1, 4, 5, 8, 9], // shoulders, hips, ankles
          idealZones: {
            0: { minX: 0.3, maxX: 0.7, minY: 0.2, maxY: 0.5 }, // Left shoulder
            1: { minX: 0.3, maxX: 0.7, minY: 0.2, maxY: 0.5 }, // Right shoulder
            4: { minX: 0.3, maxX: 0.7, minY: 0.4, maxY: 0.7 }, // Left hip
            5: { minX: 0.3, maxX: 0.7, minY: 0.4, maxY: 0.7 }, // Right hip
            8: { minX: 0.3, maxX: 0.7, minY: 0.7, maxY: 0.95 }, // Left ankle
            9: { minX: 0.3, maxX: 0.7, minY: 0.7, maxY: 0.95 }, // Right ankle
          }
        };
      case 'deadlift':
        return {
          keyPoints: [0, 1, 2, 3, 6, 7], // shoulders, hips, ankles
          idealZones: {
            0: { minX: 0.35, maxX: 0.65, minY: 0.15, maxY: 0.45 }, // Left shoulder
            1: { minX: 0.35, maxX: 0.65, minY: 0.15, maxY: 0.45 }, // Right shoulder
            2: { minX: 0.35, maxX: 0.65, minY: 0.4, maxY: 0.7 }, // Left hip
            3: { minX: 0.35, maxX: 0.65, minY: 0.4, maxY: 0.7 }, // Right hip
            6: { minX: 0.35, maxX: 0.65, minY: 0.8, maxY: 0.95 }, // Left ankle
            7: { minX: 0.35, maxX: 0.65, minY: 0.8, maxY: 0.95 }, // Right ankle
          }
        };
      default:
        return { keyPoints: [], idealZones: {} };
    }
  };

  const getPositionInstructions = () => {
    const instructions = {
      pushup: {
        missing: "📱 Position camera to show your full body\n🧍 Stand in frame, then get into pushup position",
        adjust: "🔄 Adjust position so your full body is centered\n📏 Ensure head to toes are visible",
        good: "✅ Perfect! You're well positioned for pushup analysis"
      },
      squat: {
        missing: "📱 Position camera to show your full body\n🧍 Stand facing the camera, arms at sides",
        adjust: "⬆️ Step back to show full body\n📐 Make sure knees and ankles are visible when squatting",
        good: "✅ Great positioning! Ready for squat analysis"
      },
      plank: {
        missing: "📱 Position camera to the side\n🏃 Show your profile from head to toe",
        adjust: "↔️ Adjust angle to show your side profile clearly\n📏 Ensure full body length is visible",
        good: "✅ Perfect side angle for plank analysis"
      },
      deadlift: {
        missing: "📱 Position camera to show your full body\n🧍 Stand facing camera, full body in frame",
        adjust: "📏 Step back to show complete movement range\n⬆️ Ensure you're centered in frame",
        good: "✅ Excellent position for deadlift form analysis"
      }
    };

    return instructions[exerciseType][positionStatus];
  };

  const renderPositioningFrame = () => {
    const frameConfig = getFrameConfig(exerciseType);
    
    return (
      <Animated.View style={[styles.frameContainer, { transform: [{ scale: pulseAnim }] }]}>
        <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT} style={StyleSheet.absoluteFillObject}>
          <Defs>
            <LinearGradient id="frameGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={getFrameColor()} stopOpacity="0.8" />
              <Stop offset="100%" stopColor={getFrameColor()} stopOpacity="0.4" />
            </LinearGradient>
          </Defs>
          
          {/* Main positioning frame */}
          <Rect
            x={frameConfig.x}
            y={frameConfig.y}
            width={frameConfig.width}
            height={frameConfig.height}
            fill="none"
            stroke="url(#frameGradient)"
            strokeWidth="4"
            strokeDasharray={positionStatus === 'good' ? "0" : "15,10"}
            rx="20"
            ry="20"
          />
          
          {/* Corner markers */}
          {renderCornerMarkers(frameConfig)}
          
          {/* Key position indicators */}
          {renderKeyPositionMarkers(frameConfig)}
        </Svg>
      </Animated.View>
    );
  };

  const getFrameConfig = (exercise: string) => {
    const configs = {
      pushup: {
        x: SCREEN_WIDTH * 0.1,
        y: SCREEN_HEIGHT * 0.15,
        width: SCREEN_WIDTH * 0.8,
        height: SCREEN_HEIGHT * 0.7
      },
      squat: {
        x: SCREEN_WIDTH * 0.2,
        y: SCREEN_HEIGHT * 0.1,
        width: SCREEN_WIDTH * 0.6,
        height: SCREEN_HEIGHT * 0.8
      },
      plank: {
        x: SCREEN_WIDTH * 0.05,
        y: SCREEN_HEIGHT * 0.25,
        width: SCREEN_WIDTH * 0.9,
        height: SCREEN_HEIGHT * 0.5
      },
      deadlift: {
        x: SCREEN_WIDTH * 0.25,
        y: SCREEN_HEIGHT * 0.1,
        width: SCREEN_WIDTH * 0.5,
        height: SCREEN_HEIGHT * 0.8
      }
    };

    return configs[exercise] || configs.pushup;
  };

  const getFrameColor = () => {
    switch (positionStatus) {
      case 'good':
        return colors.success;
      case 'adjust':
        return colors.warning;
      case 'missing':
        return colors.error;
      default:
        return colors.gray[400];
    }
  };

  const renderCornerMarkers = (frameConfig: any) => {
    const markerSize = 30;
    const corners = [
      { x: frameConfig.x, y: frameConfig.y }, // Top-left
      { x: frameConfig.x + frameConfig.width, y: frameConfig.y }, // Top-right
      { x: frameConfig.x, y: frameConfig.y + frameConfig.height }, // Bottom-left
      { x: frameConfig.x + frameConfig.width, y: frameConfig.y + frameConfig.height }, // Bottom-right
    ];

    return corners.map((corner, index) => (
      <Circle
        key={`corner-${index}`}
        cx={corner.x}
        cy={corner.y}
        r="8"
        fill={getFrameColor()}
        fillOpacity="0.8"
      />
    ));
  };

  const renderKeyPositionMarkers = (frameConfig: any) => {
    const requirements = getPositionRequirements(exerciseType);
    const markers: React.ReactElement[] = [];

    requirements.keyPoints.forEach((pointIndex, index) => {
      const idealZone = requirements.idealZones[pointIndex];
      if (idealZone) {
        const centerX = (idealZone.minX + idealZone.maxX) / 2 * SCREEN_WIDTH;
        const centerY = (idealZone.minY + idealZone.maxY) / 2 * SCREEN_HEIGHT;
        
        markers.push(
          <Circle
            key={`marker-${index}`}
            cx={centerX}
            cy={centerY}
            r="12"
            fill="none"
            stroke={colors.white}
            strokeWidth="2"
            strokeOpacity="0.6"
            strokeDasharray="4,4"
          />
        );
      }
    });

    return markers;
  };

  const renderCurrentPoseIndicators = () => {
    if (!currentPose || !currentPose.landmarks) return null;

    const requirements = getPositionRequirements(exerciseType);
    
    return (
      <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT} style={StyleSheet.absoluteFillObject}>
        {requirements.keyPoints.map((pointIndex, index) => {
          const landmark = currentPose.landmarks[pointIndex];
          if (!landmark || landmark.visibility < 0.5) return null;

          const isWellPositioned = () => {
            const idealZone = requirements.idealZones[pointIndex];
            if (!idealZone) return false;
            
            return landmark.x >= idealZone.minX && landmark.x <= idealZone.maxX &&
                   landmark.y >= idealZone.minY && landmark.y <= idealZone.maxY;
          };

          const indicatorColor = isWellPositioned() ? colors.success : colors.warning;

          return (
            <Circle
              key={`pose-indicator-${index}`}
              cx={landmark.x * SCREEN_WIDTH}
              cy={landmark.y * SCREEN_HEIGHT}
              r="6"
              fill={indicatorColor}
              fillOpacity="0.9"
              stroke={colors.white}
              strokeWidth="2"
            />
          );
        })}
      </Svg>
    );
  };

  if (!showGuide) return null;

  return (
    <View style={styles.container}>
      {/* Positioning frame and markers */}
      {renderPositioningFrame()}
      
      {/* Current pose indicators */}
      {renderCurrentPoseIndicators()}
      
      {/* Instruction text */}
      <View style={[styles.instructionContainer, { backgroundColor: getInstructionBackgroundColor() }]}>
        <Text style={styles.statusText}>
          {getStatusEmoji()} {getStatusTitle()}
        </Text>
        <Text style={styles.instructionText}>
          {getPositionInstructions()}
        </Text>
      </View>
    </View>
  );

  function getStatusEmoji(): string {
    switch (positionStatus) {
      case 'good': return '✅';
      case 'adjust': return '🔄';
      case 'missing': return '📱';
      default: return '📱';
    }
  }

  function getStatusTitle(): string {
    switch (positionStatus) {
      case 'good': return 'Perfect Position!';
      case 'adjust': return 'Adjust Position';
      case 'missing': return 'Position Yourself';
      default: return 'Position Yourself';
    }
  }

  function getInstructionBackgroundColor(): string {
    switch (positionStatus) {
      case 'good': return colors.success + '20';
      case 'adjust': return colors.warning + '20';
      case 'missing': return colors.error + '20';
      default: return colors.gray[800] + '80';
    }
  }
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'none',
  },
  frameContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  instructionContainer: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    padding: 20,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.white + '30',
  },
  statusText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  instructionText: {
    color: colors.white,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});

export default CameraPositioningGuide;