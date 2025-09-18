/**
 * MediaPipe Logger Test Suite
 * Tests logging utilities, performance tracking, and error analysis
 */

import { MediaPipeLogger } from '../src/utils/MediaPipeLogger';
import type { MediaPipeResult, DevicePerformanceMetrics } from '../src/types/MediaPipeTypes';

// Mock the logger dependency
jest.mock('../src/utils/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn()
  }
}));

import { logger } from '../src/utils/logger';

describe('MediaPipeLogger', () => {
  let mediaPipeLogger: MediaPipeLogger;
  const mockLogger = logger as jest.Mocked<typeof logger>;

  beforeEach(() => {
    mediaPipeLogger = MediaPipeLogger.getInstance();
    jest.clearAllMocks();
  });

  describe('Performance Logging', () => {
    const mockResult: MediaPipeResult = {
      poseLandmarks: [
        { x: 0.5, y: 0.5, z: 0, visibility: 1 }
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
      },
      performance: {
        preprocessingTime: 2.1,
        inferenceTime: 12.3,
        postprocessingTime: 2.3
      }
    };

    test('logs detection performance with correct emoji', () => {
      mediaPipeLogger.logDetectionPerformance('TestComponent', mockResult, 'GPU_OPTIMIZED');

      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('🚀'),
        expect.objectContaining({
          component: 'TestComponent',
          method: 'GPU_OPTIMIZED',
          performance: expect.objectContaining({
            processingTime: 16.7,
            confidence: 0.95,
            preprocessing: 2.1,
            inference: 12.3,
            postprocessing: 2.3
          }),
          grade: 'A'
        })
      );
    });

    test('calculates performance grade correctly', () => {
      // Test different processing times for different grades
      const fastResult = { ...mockResult, processingTime: 10 }; // A grade
      const slowResult = { ...mockResult, processingTime: 50 }; // Lower grade

      mediaPipeLogger.logDetectionPerformance('Fast', fastResult, 'TEST');
      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('🚀'),
        expect.objectContaining({ grade: 'A' })
      );

      mediaPipeLogger.logDetectionPerformance('Slow', slowResult, 'TEST');
      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('🐌'),
        expect.objectContaining({ grade: 'D' })
      );
    });

    test('tracks performance metrics over time', () => {
      const results = [
        { ...mockResult, processingTime: 15 },
        { ...mockResult, processingTime: 18 },
        { ...mockResult, processingTime: 12 }
      ];

      results.forEach((result, index) => {
        mediaPipeLogger.logDetectionPerformance(`Test${index}`, result, 'TEST');
      });

      // Should have tracked metrics
      expect(mockLogger.info).toHaveBeenCalledTimes(3);
      
      // Last call should include aggregated metrics
      const lastCall = mockLogger.info.mock.calls[2][1];
      expect(lastCall).toHaveProperty('metrics');
      expect(lastCall.metrics).toHaveProperty('count', 3);
      expect(lastCall.metrics).toHaveProperty('averageProcessingTime');
    });
  });

  describe('Device Metrics Logging', () => {
    const mockMetrics: DevicePerformanceMetrics = {
      cpuUsage: 45,
      memoryUsage: 60,
      temperature: 38,
      availableMemory: 2048,
      networkLatency: 50,
      storageAvailable: 10240,
      batteryTemperature: 35,
      gpuUsage: 30
    };

    test('logs device metrics with appropriate emoji', () => {
      mediaPipeLogger.logDeviceMetrics('TestComponent', mockMetrics);

      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('📊'),
        expect.objectContaining({
          component: 'TestComponent',
          deviceMetrics: mockMetrics,
          healthStatus: expect.any(String)
        })
      );
    });

    test('determines correct health status', () => {
      // Test different scenarios
      const healthyMetrics = { cpuUsage: 30, memoryUsage: 40, temperature: 35 };
      const unhealthyMetrics = { cpuUsage: 90, memoryUsage: 85, temperature: 50 };

      mediaPipeLogger.logDeviceMetrics('Healthy', healthyMetrics);
      let lastCall = mockLogger.info.mock.calls[mockLogger.info.mock.calls.length - 1][1];
      expect(lastCall.healthStatus).toBe('healthy');

      mediaPipeLogger.logDeviceMetrics('Unhealthy', unhealthyMetrics);
      lastCall = mockLogger.info.mock.calls[mockLogger.info.mock.calls.length - 1][1];
      expect(lastCall.healthStatus).toBe('critical');
    });
  });

  describe('Error Logging', () => {
    const mockError = new Error('Test MediaPipe error');

    test('logs errors with context and suggestions', () => {
      const context = { operation: 'pose_detection', frame: 123 };
      
      mediaPipeLogger.logError('TestComponent', mockError, context);

      expect(mockLogger.error).toHaveBeenCalledWith(
        expect.stringContaining('💥'),
        expect.objectContaining({
          component: 'TestComponent',
          error: expect.objectContaining({
            message: 'Test MediaPipe error',
            name: 'Error'
          }),
          context,
          troubleshooting: expect.any(Array),
          sessionStats: expect.objectContaining({
            totalErrors: 1
          })
        })
      );
    });

    test('provides relevant troubleshooting suggestions', () => {
      mediaPipeLogger.logError('TestComponent', mockError, { operation: 'gpu_init' });

      const lastCall = mockLogger.error.mock.calls[mockLogger.error.mock.calls.length - 1][1];
      expect(lastCall.troubleshooting).toContain('Check GPU availability and permissions');
    });

    test('tracks error frequency', () => {
      const sameError = new Error('Repeated error');
      
      // Log the same error multiple times
      mediaPipeLogger.logError('Test', sameError, {});
      mediaPipeLogger.logError('Test', sameError, {});
      mediaPipeLogger.logError('Test', sameError, {});

      const lastCall = mockLogger.error.mock.calls[mockLogger.error.mock.calls.length - 1][1];
      expect(lastCall.sessionStats.totalErrors).toBe(3);
    });
  });

  describe('Configuration Changes', () => {
    test('logs configuration changes with validation', () => {
      const oldConfig = { modelComplexity: 1, enableGpu: true };
      const newConfig = { modelComplexity: 0, enableGpu: false };

      mediaPipeLogger.logConfigurationChange('TestComponent', oldConfig, newConfig);

      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('⚙️'),
        expect.objectContaining({
          component: 'TestComponent',
          configChange: {
            from: oldConfig,
            to: newConfig,
            changes: expect.any(Array)
          },
          impact: expect.any(String)
        })
      );
    });

    test('identifies specific configuration changes', () => {
      const oldConfig = { modelComplexity: 2, minDetectionConfidence: 0.7 };
      const newConfig = { modelComplexity: 1, minDetectionConfidence: 0.5 };

      mediaPipeLogger.logConfigurationChange('Test', oldConfig, newConfig);

      const lastCall = mockLogger.info.mock.calls[mockLogger.info.mock.calls.length - 1][1];
      expect(lastCall.configChange.changes).toEqual(
        expect.arrayContaining([
          'modelComplexity: 2 → 1',
          'minDetectionConfidence: 0.7 → 0.5'
        ])
      );
    });
  });

  describe('Session Management', () => {
    test('logs session start with initial parameters', () => {
      const config = { modelComplexity: 1, enableGpu: true };
      
      mediaPipeLogger.logSessionStart('TestComponent', config);

      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('🚀'),
        expect.objectContaining({
          component: 'TestComponent',
          sessionId: expect.any(String),
          config,
          timestamp: expect.any(Number)
        })
      );
    });

    test('logs session end with summary statistics', () => {
      // First log some activity
      const mockResult: MediaPipeResult = {
        poseLandmarks: [],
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

      mediaPipeLogger.logDetectionPerformance('Test', mockResult, 'TEST');
      mediaPipeLogger.logSessionEnd('TestComponent');

      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('🏁'),
        expect.objectContaining({
          component: 'TestComponent',
          sessionSummary: expect.objectContaining({
            totalDetections: expect.any(Number),
            averageProcessingTime: expect.any(Number),
            totalErrors: expect.any(Number)
          })
        })
      );
    });
  });

  describe('Health Check', () => {
    test('logs health check with system status', () => {
      mediaPipeLogger.logHealthCheck('TestComponent');

      expect(mockLogger.debug).toHaveBeenCalledWith(
        expect.stringContaining('❤️'),
        expect.objectContaining({
          component: 'TestComponent',
          healthCheck: expect.objectContaining({
            sessionActive: expect.any(Boolean),
            metricsCount: expect.any(Number),
            lastActivity: expect.any(Number)
          }),
          recommendations: expect.any(Array)
        })
      );
    });

    test('provides health recommendations based on metrics', () => {
      // Log some slow performance first
      const slowResult: MediaPipeResult = {
        poseLandmarks: [],
        confidence: 0.95,
        timestamp: Date.now(),
        processingTime: 100, // Very slow
        metadata: {
          modelComplexity: 2,
          backend: 'CPU',
          frameSize: { width: 1920, height: 1080 },
          detectionQuality: 'poor',
          landmarkCount: 33
        }
      };

      mediaPipeLogger.logDetectionPerformance('Test', slowResult, 'CPU');
      mediaPipeLogger.logHealthCheck('TestComponent');

      const lastCall = mockLogger.debug.mock.calls[mockLogger.debug.mock.calls.length - 1][1];
      expect(lastCall.recommendations).toEqual(
        expect.arrayContaining([
          expect.stringContaining('performance')
        ])
      );
    });
  });
});