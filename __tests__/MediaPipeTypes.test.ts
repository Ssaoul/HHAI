/**
 * MediaPipe Types Test Suite
 * Tests type guards, interfaces, and enum functionality
 */

import {
  MediaPipeLandmarkIndex,
  isValidLandmarkIndex,
  isValidModelComplexity,
  isValidBackend,
  type MediaPipeLandmark,
  type MediaPipeResult,
  type DeviceState,
  type MediaPipeConfig
} from '../src/types/MediaPipeTypes';

describe('MediaPipeTypes', () => {
  describe('Type Guards', () => {
    describe('isValidLandmarkIndex', () => {
      test('returns true for valid landmark indices', () => {
        expect(isValidLandmarkIndex(0)).toBe(true);
        expect(isValidLandmarkIndex(16)).toBe(true);
        expect(isValidLandmarkIndex(32)).toBe(true);
      });

      test('returns false for invalid landmark indices', () => {
        expect(isValidLandmarkIndex(-1)).toBe(false);
        expect(isValidLandmarkIndex(33)).toBe(false);
        expect(isValidLandmarkIndex(1.5)).toBe(false);
        expect(isValidLandmarkIndex(NaN)).toBe(false);
      });
    });

    describe('isValidModelComplexity', () => {
      test('returns true for valid model complexity values', () => {
        expect(isValidModelComplexity(0)).toBe(true);
        expect(isValidModelComplexity(1)).toBe(true);
        expect(isValidModelComplexity(2)).toBe(true);
      });

      test('returns false for invalid model complexity values', () => {
        expect(isValidModelComplexity(-1)).toBe(false);
        expect(isValidModelComplexity(3)).toBe(false);
        expect(isValidModelComplexity(1.5)).toBe(false);
        expect(isValidModelComplexity('1')).toBe(false);
        expect(isValidModelComplexity(null)).toBe(false);
      });
    });

    describe('isValidBackend', () => {
      test('returns true for valid backend types', () => {
        expect(isValidBackend('GPU')).toBe(true);
        expect(isValidBackend('CPU')).toBe(true);
        expect(isValidBackend('UNKNOWN')).toBe(true);
      });

      test('returns false for invalid backend types', () => {
        expect(isValidBackend('gpu')).toBe(false);
        expect(isValidBackend('TPU')).toBe(false);
        expect(isValidBackend('')).toBe(false);
        expect(isValidBackend('INVALID')).toBe(false);
      });
    });
  });

  describe('MediaPipeLandmarkIndex Enum', () => {
    test('contains correct landmark indices', () => {
      expect(MediaPipeLandmarkIndex.NOSE).toBe(0);
      expect(MediaPipeLandmarkIndex.LEFT_SHOULDER).toBe(11);
      expect(MediaPipeLandmarkIndex.RIGHT_SHOULDER).toBe(12);
      expect(MediaPipeLandmarkIndex.LEFT_HIP).toBe(23);
      expect(MediaPipeLandmarkIndex.RIGHT_HIP).toBe(24);
      expect(MediaPipeLandmarkIndex.RIGHT_FOOT_INDEX).toBe(32);
    });

    test('has 33 total landmarks', () => {
      const indices = Object.values(MediaPipeLandmarkIndex).filter(v => typeof v === 'number');
      expect(indices).toHaveLength(33);
    });
  });

  describe('Interface Validation', () => {
    test('MediaPipeLandmark interface structure', () => {
      const landmark: MediaPipeLandmark = {
        x: 0.5,
        y: 0.3,
        z: 0.1,
        visibility: 0.9,
        confidence: 0.8,
        quality: 'good'
      };

      expect(landmark.x).toBe(0.5);
      expect(landmark.visibility).toBe(0.9);
      expect(landmark.quality).toBe('good');
    });

    test('MediaPipeResult interface structure', () => {
      const result: MediaPipeResult = {
        poseLandmarks: [
          { x: 0.5, y: 0.5, z: 0, visibility: 1 },
          { x: 0.3, y: 0.4, z: 0.1, visibility: 0.9 }
        ],
        confidence: 0.95,
        timestamp: Date.now(),
        processingTime: 16.7,
        metadata: {
          modelComplexity: 1,
          backend: 'GPU',
          frameSize: { width: 640, height: 480 },
          detectionQuality: 'excellent',
          landmarkCount: 33
        }
      };

      expect(result.confidence).toBe(0.95);
      expect(result.poseLandmarks).toHaveLength(2);
      expect(result.metadata.backend).toBe('GPU');
    });

    test('DeviceState interface structure', () => {
      const deviceState: DeviceState = {
        batteryLevel: 85,
        thermalState: 'normal',
        memoryPressure: 'normal',
        backgroundMode: false,
        isLowPowerMode: false,
        timestamp: Date.now(),
        networkConnection: 'wifi',
        performanceMode: 'balanced'
      };

      expect(deviceState.batteryLevel).toBe(85);
      expect(deviceState.thermalState).toBe('normal');
      expect(deviceState.performanceMode).toBe('balanced');
    });

    test('MediaPipeConfig interface validation', () => {
      const config: MediaPipeConfig = {
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: false,
        smoothSegmentation: false,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
        staticImageMode: false,
        maxNumPoses: 1,
        enableGpu: true,
        imageWidth: 640,
        imageHeight: 480,
        frameSkipInterval: 1,
        landmarkSmoothingFactor: 0.7,
        visibilityThreshold: 0.5
      };

      expect(config.modelComplexity).toBe(1);
      expect(config.minDetectionConfidence).toBe(0.5);
      expect(config.imageWidth).toBe(640);
    });
  });
});