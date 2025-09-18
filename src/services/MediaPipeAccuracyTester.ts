/**
 * MediaPipe Accuracy Tester
 * Tests and validates MediaPipe pose detection accuracy for different exercises
 */

import { logger } from '../utils/logger';
import { nativeMediaPipeService, MediaPipeResult } from './NativeMediaPipeService';
import { realPoseDetection, RealPoseResult } from './RealPoseDetection';
import { deviceMonitoringService } from './DeviceMonitoringService';

export interface ExerciseTestCase {
  exerciseType: 'pushup' | 'squat' | 'plank' | 'deadlift';
  expectedLandmarks: number; // Expected number of valid landmarks
  confidenceThreshold: number; // Minimum acceptable confidence
  keyLandmarkIndices: number[]; // Critical landmarks for this exercise
  testDescription: string;
}

export interface AccuracyTestResult {
  testCase: ExerciseTestCase;
  detectionResults: RealPoseResult[];
  accuracyMetrics: {
    averageConfidence: number;
    landmarkConsistency: number; // How consistent landmark positions are
    detectionSuccessRate: number; // Percentage of successful detections
    keyLandmarkAccuracy: number; // Accuracy of critical landmarks
    performanceScore: number; // Overall performance score (0-100)
  };
  performanceMetrics: {
    averageProcessingTime: number;
    fps: number;
    detectionMethods: Record<string, number>; // Which detection methods were used
  };
  qualityReport: {
    grade: 'A' | 'B' | 'C' | 'D' | 'F';
    issues: string[];
    recommendations: string[];
  };
}

export interface TestSuite {
  suiteName: string;
  testResults: AccuracyTestResult[];
  overallMetrics: {
    totalTests: number;
    passedTests: number;
    averageGrade: string;
    totalProcessingTime: number;
    recommendedConfig: any;
  };
}

class MediaPipeAccuracyTester {
  private static instance: MediaPipeAccuracyTester;
  
  public static getInstance(): MediaPipeAccuracyTester {
    if (!MediaPipeAccuracyTester.instance) {
      MediaPipeAccuracyTester.instance = new MediaPipeAccuracyTester();
    }
    return MediaPipeAccuracyTester.instance;
  }

  /**
   * Predefined test cases for different exercises
   */
  private getTestCases(): ExerciseTestCase[] {
    return [
      {
        exerciseType: 'pushup',
        expectedLandmarks: 33,
        confidenceThreshold: 0.7,
        keyLandmarkIndices: [11, 12, 13, 14, 15, 16, 23, 24], // Shoulders, elbows, wrists, hips
        testDescription: 'Push-up form detection with upper body focus'
      },
      {
        exerciseType: 'squat', 
        expectedLandmarks: 33,
        confidenceThreshold: 0.75,
        keyLandmarkIndices: [11, 12, 23, 24, 25, 26, 27, 28], // Shoulders, hips, knees, ankles
        testDescription: 'Squat form detection with lower body focus'
      },
      {
        exerciseType: 'plank',
        expectedLandmarks: 33,
        confidenceThreshold: 0.8,
        keyLandmarkIndices: [11, 12, 13, 14, 23, 24, 27, 28], // Shoulders, elbows, hips, ankles  
        testDescription: 'Plank hold detection with core stability focus'
      },
      {
        exerciseType: 'deadlift',
        expectedLandmarks: 33,
        confidenceThreshold: 0.75,
        keyLandmarkIndices: [11, 12, 15, 16, 23, 24, 25, 26], // Full body movement
        testDescription: 'Deadlift form detection with full body analysis'
      }
    ];
  }

  /**
   * Run comprehensive accuracy test suite
   */
  public async runAccuracyTestSuite(): Promise<TestSuite> {
    logger.info('Starting MediaPipe accuracy test suite', {
      component: 'MediaPipeAccuracyTester'
    });

    const testCases = this.getTestCases();
    const testResults: AccuracyTestResult[] = [];
    let totalProcessingTime = 0;
    let passedTests = 0;

    for (const testCase of testCases) {
      logger.info(`Running accuracy test: ${testCase.testDescription}`, {
        exerciseType: testCase.exerciseType
      });

      try {
        // Set optimized config for exercise
        nativeMediaPipeService.setOptimizedExerciseConfig(testCase.exerciseType);
        
        const result = await this.runSingleExerciseTest(testCase);
        testResults.push(result);
        totalProcessingTime += result.performanceMetrics.averageProcessingTime;
        
        if (result.qualityReport.grade !== 'F' && result.qualityReport.grade !== 'D') {
          passedTests++;
        }
      } catch (error) {
        logger.error(`Test failed for ${testCase.exerciseType}`, error as Error);
      }
    }

    // Generate overall metrics
    const averageGrades = testResults.map(r => r.qualityReport.grade);
    const gradeScores = { 'A': 4, 'B': 3, 'C': 2, 'D': 1, 'F': 0 };
    const averageScore = averageGrades.reduce((sum, grade) => sum + gradeScores[grade], 0) / averageGrades.length;
    const averageGrade = Object.keys(gradeScores)[Math.round(averageScore)] || 'C';

    const testSuite: TestSuite = {
      suiteName: 'MediaPipe Exercise Accuracy Test Suite',
      testResults,
      overallMetrics: {
        totalTests: testCases.length,
        passedTests,
        averageGrade,
        totalProcessingTime,
        recommendedConfig: nativeMediaPipeService.getCurrentConfig()
      }
    };

    // Log comprehensive test results
    logger.info('MediaPipe accuracy test suite completed', {
      component: 'MediaPipeAccuracyTester',
      summary: {
        totalTests: testSuite.overallMetrics.totalTests,
        passedTests: testSuite.overallMetrics.passedTests,
        successRate: `${((passedTests / testCases.length) * 100).toFixed(1)}%`,
        averageGrade: testSuite.overallMetrics.averageGrade,
        avgProcessingTime: `${(totalProcessingTime / testCases.length).toFixed(1)}ms`
      }
    });

    return testSuite;
  }

  /**
   * Run accuracy test for a single exercise type
   */
  private async runSingleExerciseTest(testCase: ExerciseTestCase): Promise<AccuracyTestResult> {
    const testFrames = 30; // Number of test frames to analyze
    const detectionResults: RealPoseResult[] = [];
    const startTime = performance.now();

    // Simulate pose detection for test frames
    for (let i = 0; i < testFrames; i++) {
      try {
        // Create mock frame data for testing
        const frameData = {
          width: 720,
          height: 540,
          timestamp: Date.now()
        };

        const result = await realPoseDetection.detectPoseFromFrame(frameData);
        if (result) {
          detectionResults.push(result);
        }

        // Small delay to simulate real-time processing
        await new Promise(resolve => setTimeout(resolve, 33)); // ~30 FPS
      } catch (error) {
        logger.warn(`Frame ${i} detection failed`, error as Error);
      }
    }

    const totalTime = performance.now() - startTime;

    // Calculate accuracy metrics
    const accuracyMetrics = this.calculateAccuracyMetrics(detectionResults, testCase);
    const performanceMetrics = this.calculatePerformanceMetrics(detectionResults, totalTime);
    const qualityReport = this.generateQualityReport(accuracyMetrics, performanceMetrics, testCase);

    return {
      testCase,
      detectionResults,
      accuracyMetrics,
      performanceMetrics,
      qualityReport
    };
  }

  /**
   * Calculate accuracy metrics for detection results
   */
  private calculateAccuracyMetrics(results: RealPoseResult[], testCase: ExerciseTestCase) {
    if (results.length === 0) {
      return {
        averageConfidence: 0,
        landmarkConsistency: 0,
        detectionSuccessRate: 0,
        keyLandmarkAccuracy: 0,
        performanceScore: 0
      };
    }

    // Average confidence
    const averageConfidence = results.reduce((sum, r) => sum + r.confidence, 0) / results.length;

    // Detection success rate (results that meet minimum standards)
    const successfulDetections = results.filter(r => 
      r.confidence >= testCase.confidenceThreshold && 
      r.keypoints.length >= testCase.expectedLandmarks
    );
    const detectionSuccessRate = successfulDetections.length / results.length;

    // Landmark consistency (how stable landmark positions are across frames)
    const landmarkConsistency = this.calculateLandmarkConsistency(results);

    // Key landmark accuracy (accuracy of exercise-specific critical landmarks)
    const keyLandmarkAccuracy = this.calculateKeyLandmarkAccuracy(results, testCase.keyLandmarkIndices);

    // Overall performance score (0-100)
    const performanceScore = (
      averageConfidence * 25 +
      detectionSuccessRate * 30 +
      landmarkConsistency * 25 +
      keyLandmarkAccuracy * 20
    );

    return {
      averageConfidence: Math.round(averageConfidence * 100) / 100,
      landmarkConsistency: Math.round(landmarkConsistency * 100) / 100,
      detectionSuccessRate: Math.round(detectionSuccessRate * 100) / 100,
      keyLandmarkAccuracy: Math.round(keyLandmarkAccuracy * 100) / 100,
      performanceScore: Math.round(performanceScore * 100) / 100
    };
  }

  /**
   * Calculate how consistent landmark positions are across frames
   */
  private calculateLandmarkConsistency(results: RealPoseResult[]): number {
    if (results.length < 2) return 1.0;

    let totalVariance = 0;
    let landmarkCount = 0;

    // Calculate variance for each landmark across all frames
    for (let i = 0; i < 33; i++) {
      const xPositions: number[] = [];
      const yPositions: number[] = [];

      results.forEach(result => {
        if (result.keypoints[i]) {
          xPositions.push(result.keypoints[i].x);
          yPositions.push(result.keypoints[i].y);
        }
      });

      if (xPositions.length > 1) {
        const xVariance = this.calculateVariance(xPositions);
        const yVariance = this.calculateVariance(yPositions);
        totalVariance += (xVariance + yVariance);
        landmarkCount++;
      }
    }

    if (landmarkCount === 0) return 0;

    // Convert variance to consistency score (lower variance = higher consistency)
    const averageVariance = totalVariance / landmarkCount;
    return Math.max(0, 1 - (averageVariance * 10)); // Scale appropriately
  }

  /**
   * Calculate accuracy of exercise-specific key landmarks
   */
  private calculateKeyLandmarkAccuracy(results: RealPoseResult[], keyIndices: number[]): number {
    if (results.length === 0 || keyIndices.length === 0) return 0;

    let totalConfidence = 0;
    let count = 0;

    results.forEach(result => {
      keyIndices.forEach(index => {
        if (result.keypoints[index]) {
          totalConfidence += result.keypoints[index].confidence;
          count++;
        }
      });
    });

    return count > 0 ? totalConfidence / count : 0;
  }

  /**
   * Calculate variance of an array of numbers
   */
  private calculateVariance(numbers: number[]): number {
    if (numbers.length < 2) return 0;
    
    const mean = numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
    const variance = numbers.reduce((sum, n) => sum + Math.pow(n - mean, 2), 0) / numbers.length;
    
    return variance;
  }

  /**
   * Calculate performance metrics
   */
  private calculatePerformanceMetrics(results: RealPoseResult[], totalTime: number) {
    const averageProcessingTime = results.length > 0 
      ? results.reduce((sum, r) => sum + r.processingTime, 0) / results.length 
      : 0;

    const fps = results.length > 0 ? (results.length / (totalTime / 1000)) : 0;

    // Count detection methods used
    const detectionMethods: Record<string, number> = {};
    results.forEach(result => {
      if (result.detectionMethod) {
        detectionMethods[result.detectionMethod] = (detectionMethods[result.detectionMethod] || 0) + 1;
      }
    });

    return {
      averageProcessingTime: Math.round(averageProcessingTime * 100) / 100,
      fps: Math.round(fps * 100) / 100,
      detectionMethods
    };
  }

  /**
   * Generate quality report with grade and recommendations
   */
  private generateQualityReport(accuracyMetrics: any, performanceMetrics: any, testCase: ExerciseTestCase) {
    const issues: string[] = [];
    const recommendations: string[] = [];
    
    // Determine grade based on performance score
    let grade: 'A' | 'B' | 'C' | 'D' | 'F' = 'F';
    if (accuracyMetrics.performanceScore >= 85) grade = 'A';
    else if (accuracyMetrics.performanceScore >= 75) grade = 'B';
    else if (accuracyMetrics.performanceScore >= 65) grade = 'C';
    else if (accuracyMetrics.performanceScore >= 50) grade = 'D';

    // Analyze issues and recommendations
    if (accuracyMetrics.averageConfidence < testCase.confidenceThreshold) {
      issues.push(`Low average confidence: ${accuracyMetrics.averageConfidence.toFixed(2)}`);
      recommendations.push('Consider improving lighting conditions or camera positioning');
    }

    if (accuracyMetrics.detectionSuccessRate < 0.8) {
      issues.push(`Low detection success rate: ${(accuracyMetrics.detectionSuccessRate * 100).toFixed(1)}%`);
      recommendations.push('Optimize MediaPipe configuration for this exercise type');
    }

    if (accuracyMetrics.landmarkConsistency < 0.7) {
      issues.push(`Inconsistent landmark detection: ${(accuracyMetrics.landmarkConsistency * 100).toFixed(1)}%`);
      recommendations.push('Improve tracking stability or reduce frame skip interval');
    }

    if (performanceMetrics.averageProcessingTime > 50) {
      issues.push(`Slow processing: ${performanceMetrics.averageProcessingTime.toFixed(1)}ms per frame`);
      recommendations.push('Consider reducing model complexity or resolution');
    }

    // Check detection method distribution
    const nativeMethods = Object.keys(performanceMetrics.detectionMethods).filter(method => 
      method.includes('native_mediapipe')
    );
    const nativeUsage = nativeMethods.reduce((sum, method) => 
      sum + performanceMetrics.detectionMethods[method], 0
    );
    const totalDetections = Object.values(performanceMetrics.detectionMethods).reduce((sum: number, count: any) => sum + count, 0);
    
    if (nativeUsage / totalDetections < 0.7) {
      issues.push('Heavy reliance on fallback detection methods');
      recommendations.push('Check MediaPipe initialization and device compatibility');
    }

    return {
      grade,
      issues,
      recommendations
    };
  }

  /**
   * Generate detailed test report
   */
  public generateDetailedReport(testSuite: TestSuite): string {
    let report = `
# MediaPipe Exercise Accuracy Test Report

## Test Suite Summary
- **Total Tests**: ${testSuite.overallMetrics.totalTests}
- **Passed Tests**: ${testSuite.overallMetrics.passedTests}
- **Success Rate**: ${((testSuite.overallMetrics.passedTests / testSuite.overallMetrics.totalTests) * 100).toFixed(1)}%
- **Average Grade**: ${testSuite.overallMetrics.averageGrade}
- **Total Processing Time**: ${testSuite.overallMetrics.totalProcessingTime.toFixed(1)}ms

## Device Status
${JSON.stringify(nativeMediaPipeService.getDeviceOptimizationStatus(), null, 2)}

## Individual Test Results

`;

    testSuite.testResults.forEach((result, index) => {
      report += `
### Test ${index + 1}: ${result.testCase.testDescription}
- **Exercise Type**: ${result.testCase.exerciseType}
- **Grade**: ${result.qualityReport.grade}
- **Performance Score**: ${result.accuracyMetrics.performanceScore.toFixed(1)}/100

#### Accuracy Metrics
- Average Confidence: ${(result.accuracyMetrics.averageConfidence * 100).toFixed(1)}%
- Detection Success Rate: ${(result.accuracyMetrics.detectionSuccessRate * 100).toFixed(1)}%
- Landmark Consistency: ${(result.accuracyMetrics.landmarkConsistency * 100).toFixed(1)}%
- Key Landmark Accuracy: ${(result.accuracyMetrics.keyLandmarkAccuracy * 100).toFixed(1)}%

#### Performance Metrics
- Average Processing Time: ${result.performanceMetrics.averageProcessingTime.toFixed(1)}ms
- FPS: ${result.performanceMetrics.fps.toFixed(1)}

#### Detection Methods Used
${Object.entries(result.performanceMetrics.detectionMethods)
  .map(([method, count]) => `- ${method}: ${count} times`)
  .join('\n')}

#### Issues Found
${result.qualityReport.issues.length > 0 
  ? result.qualityReport.issues.map(issue => `- ${issue}`).join('\n')
  : '- No significant issues detected'}

#### Recommendations
${result.qualityReport.recommendations.length > 0
  ? result.qualityReport.recommendations.map(rec => `- ${rec}`).join('\n') 
  : '- Current configuration appears optimal'}

---
`;
    });

    return report;
  }
}

// Export singleton instance
export const mediaPipeAccuracyTester = MediaPipeAccuracyTester.getInstance();
export type { ExerciseTestCase, AccuracyTestResult, TestSuite };