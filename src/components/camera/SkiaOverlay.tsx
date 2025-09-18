import React from 'react';
import { Canvas, Circle, Path, Text, useFont, Skia, Paint } from '@shopify/react-native-skia';
import { Dimensions, StyleSheet, View } from 'react-native';
import { PoseResult, PoseKeypoint, ExerciseAnalysis } from '../../services/PoseDetectionService';

interface SkiaOverlayProps {
  pose: PoseResult | null;
  analysis: ExerciseAnalysis | null;
  exerciseType: string;
  showIdealGuide?: boolean;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Ideal pose guides for different exercises
const IDEAL_POSES = {
  pushup: [
    { name: 'left_shoulder', x: 0.3, y: 0.4 },
    { name: 'right_shoulder', x: 0.7, y: 0.4 },
    { name: 'left_elbow', x: 0.25, y: 0.5 },
    { name: 'right_elbow', x: 0.75, y: 0.5 },
    { name: 'left_wrist', x: 0.2, y: 0.6 },
    { name: 'right_wrist', x: 0.8, y: 0.6 },
    { name: 'left_hip', x: 0.35, y: 0.7 },
    { name: 'right_hip', x: 0.65, y: 0.7 },
  ],
  squat: [
    { name: 'left_shoulder', x: 0.35, y: 0.3 },
    { name: 'right_shoulder', x: 0.65, y: 0.3 },
    { name: 'left_hip', x: 0.35, y: 0.55 },
    { name: 'right_hip', x: 0.65, y: 0.55 },
    { name: 'left_knee', x: 0.38, y: 0.75 },
    { name: 'right_knee', x: 0.62, y: 0.75 },
    { name: 'left_ankle', x: 0.4, y: 0.9 },
    { name: 'right_ankle', x: 0.6, y: 0.9 },
  ],
  plank: [
    { name: 'left_shoulder', x: 0.3, y: 0.4 },
    { name: 'right_shoulder', x: 0.7, y: 0.4 },
    { name: 'left_elbow', x: 0.25, y: 0.5 },
    { name: 'right_elbow', x: 0.75, y: 0.5 },
    { name: 'left_hip', x: 0.35, y: 0.6 },
    { name: 'right_hip', x: 0.65, y: 0.6 },
    { name: 'left_ankle', x: 0.4, y: 0.8 },
    { name: 'right_ankle', x: 0.6, y: 0.8 },
  ],
};

export const SkiaOverlay: React.FC<SkiaOverlayProps> = ({ 
  pose, 
  analysis, 
  exerciseType,
  showIdealGuide = true 
}) => {
  // Create paints for different elements
  const createPaint = (color: string, strokeWidth = 2) => {
    const paint = Skia.Paint();
    paint.setColor(Skia.Color(color));
    paint.setStyle(1); // PaintStyle.Stroke
    paint.setStrokeWidth(strokeWidth);
    return paint;
  };

  const createFilledPaint = (color: string) => {
    const paint = Skia.Paint();
    paint.setColor(Skia.Color(color));
    paint.setStyle(0); // PaintStyle.Fill
    return paint;
  };

  // Paint configurations
  const idealPosePaint = createPaint('rgba(78, 205, 196, 0.5)', 3);
  const currentPosePaint = createPaint('#FFFFFF', 2);
  const goodFormPaint = createPaint('#4FFFB0', 3);
  const badFormPaint = createPaint('#FF6B6B', 3);
  const connectionPaint = createPaint('rgba(255, 255, 255, 0.6)', 1);
  
  const backgroundPaint = createFilledPaint('rgba(0, 0, 0, 0.3)');
  const textPaint = createFilledPaint('#FFFFFF');

  // Draw ideal pose guide
  const drawIdealGuide = (canvas: any) => {
    if (!showIdealGuide) return;
    
    const idealPose = IDEAL_POSES[exerciseType as keyof typeof IDEAL_POSES];
    if (!idealPose) return;

    idealPose.forEach(point => {
      const x = point.x * screenWidth;
      const y = point.y * screenHeight;
      canvas.drawCircle(x, y, 8, idealPosePaint);
    });

    // Draw connections between key points
    drawIdealConnections(canvas, idealPose);
  };

  const drawIdealConnections = (canvas: any, points: any[]) => {
    const connections = getConnectionsForExercise(exerciseType);
    
    connections.forEach(([startName, endName]) => {
      const startPoint = points.find(p => p.name === startName);
      const endPoint = points.find(p => p.name === endName);
      
      if (startPoint && endPoint) {
        const path = Skia.Path.Make();
        path.moveTo(startPoint.x * screenWidth, startPoint.y * screenHeight);
        path.lineTo(endPoint.x * screenWidth, endPoint.y * screenHeight);
        canvas.drawPath(path, idealPosePaint);
      }
    });
  };

  // Draw current pose
  const drawCurrentPose = (canvas: any) => {
    if (!pose || !pose.keypoints.length) return;

    const paint = analysis?.isValidForm ? goodFormPaint : badFormPaint;
    
    pose.keypoints
      .filter(kp => kp.confidence > 0.5)
      .forEach(keypoint => {
        const radius = 6 + (keypoint.confidence - 0.5) * 8; // Size based on confidence
        canvas.drawCircle(keypoint.x, keypoint.y, radius, paint);
      });

    // Draw skeleton connections
    drawPoseConnections(canvas, pose.keypoints, paint);
  };

  const drawPoseConnections = (canvas: any, keypoints: PoseKeypoint[], paint: any) => {
    const connections = getConnectionsForExercise(exerciseType);
    
    connections.forEach(([startName, endName]) => {
      const startPoint = keypoints.find(kp => kp.name === startName);
      const endPoint = keypoints.find(kp => kp.name === endName);
      
      if (startPoint && endPoint && startPoint.confidence > 0.5 && endPoint.confidence > 0.5) {
        const path = Skia.Path.Make();
        path.moveTo(startPoint.x, startPoint.y);
        path.lineTo(endPoint.x, endPoint.y);
        canvas.drawPath(path, connectionPaint);
      }
    });
  };

  const getConnectionsForExercise = (exercise: string): [string, string][] => {
    const baseConnections: [string, string][] = [
      ['left_shoulder', 'right_shoulder'],
      ['left_shoulder', 'left_elbow'],
      ['right_shoulder', 'right_elbow'],
      ['left_elbow', 'left_wrist'],
      ['right_elbow', 'right_wrist'],
      ['left_shoulder', 'left_hip'],
      ['right_shoulder', 'right_hip'],
      ['left_hip', 'right_hip'],
      ['left_hip', 'left_knee'],
      ['right_hip', 'right_knee'],
      ['left_knee', 'left_ankle'],
      ['right_knee', 'right_ankle'],
    ];

    return baseConnections;
  };

  // Draw exercise feedback
  const drawFeedback = (canvas: any) => {
    if (!analysis) return;

    // Draw rep counter
    const repText = `Reps: ${analysis.repCount}`;
    canvas.drawText(repText, 30, 80, textPaint, null);

    // Draw form score
    const scoreColor = analysis.formScore > 80 ? '#4FFFB0' : 
                      analysis.formScore > 60 ? '#FFD93D' : '#FF6B6B';
    const scorePaint = createFilledPaint(scoreColor);
    const scoreText = `Form: ${Math.round(analysis.formScore)}%`;
    canvas.drawText(scoreText, 30, 110, scorePaint, null);

    // Draw current phase
    const phaseText = `Phase: ${analysis.currentPhase.toUpperCase()}`;
    canvas.drawText(phaseText, 30, 140, textPaint, null);

    // Draw feedback messages
    analysis.feedback.forEach((feedback, index) => {
      const y = 180 + (index * 25);
      canvas.drawText(feedback, 30, y, textPaint, null);
    });
  };

  // Draw form guide overlay
  const drawFormGuide = (canvas: any) => {
    if (!analysis) return;

    const guideY = screenHeight - 120;
    const guideHeight = 100;
    
    // Background for guide
    canvas.drawRect(Skia.XYWHRect(10, guideY, screenWidth - 20, guideHeight), backgroundPaint);

    // Form indicators based on exercise
    if (exerciseType === 'pushup') {
      drawPushupGuide(canvas, guideY);
    } else if (exerciseType === 'squat') {
      drawSquatGuide(canvas, guideY);
    }
  };

  const drawPushupGuide = (canvas: any, startY: number) => {
    const centerX = screenWidth / 2;
    
    // Draw range of motion indicator
    const romWidth = 200;
    const romHeight = 20;
    const romY = startY + 30;
    
    // Background bar
    const bgRect = Skia.XYWHRect(centerX - romWidth/2, romY, romWidth, romHeight);
    canvas.drawRect(bgRect, createFilledPaint('rgba(255, 255, 255, 0.2)'));
    
    // Current position indicator
    const currentPos = analysis?.currentPhase === 'down' ? 0.8 : 0.2;
    const indicatorX = (centerX - romWidth/2) + (currentPos * romWidth);
    canvas.drawCircle(indicatorX, romY + romHeight/2, 8, 
      analysis?.isValidForm ? goodFormPaint : badFormPaint);
    
    // Labels
    canvas.drawText('UP', centerX - romWidth/2 - 30, romY + 15, textPaint, null);
    canvas.drawText('DOWN', centerX + romWidth/2 + 10, romY + 15, textPaint, null);
  };

  const drawSquatGuide = (canvas: any, startY: number) => {
    const centerX = screenWidth / 2;
    
    // Draw depth indicator
    const depthWidth = 200;
    const depthHeight = 20;
    const depthY = startY + 30;
    
    // Background bar
    const bgRect = Skia.XYWHRect(centerX - depthWidth/2, depthY, depthWidth, depthHeight);
    canvas.drawRect(bgRect, createFilledPaint('rgba(255, 255, 255, 0.2)'));
    
    // Target depth zone (last third)
    const targetZone = Skia.XYWHRect(centerX + depthWidth/6, depthY, depthWidth/3, depthHeight);
    canvas.drawRect(targetZone, createFilledPaint('rgba(78, 205, 196, 0.3)'));
    
    // Current depth indicator
    const currentDepth = analysis?.currentPhase === 'down' ? 0.7 : 0.1;
    const indicatorX = (centerX - depthWidth/2) + (currentDepth * depthWidth);
    canvas.drawCircle(indicatorX, depthY + depthHeight/2, 8,
      analysis?.isValidForm ? goodFormPaint : badFormPaint);
    
    // Labels
    canvas.drawText('SHALLOW', centerX - depthWidth/2 - 50, depthY + 15, textPaint, null);
    canvas.drawText('DEEP', centerX + depthWidth/2 + 10, depthY + 15, textPaint, null);
  };

  return (
    <View style={styles.overlay}>
      {/* Canvas with proper drawing approach */}
      <Canvas style={styles.canvas} />
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none', // Allow camera interactions to pass through
  },
  canvas: {
    flex: 1,
  },
});

export default SkiaOverlay;