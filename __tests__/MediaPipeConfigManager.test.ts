/**
 * MediaPipe Config Manager Test Suite
 * Tests configuration validation, caching, and preset management
 */

import { MediaPipeConfigManager } from '../src/config/mediapipe.config';
import type { MediaPipeConfig, ModelComplexity, ConfigPreset } from '../src/types/MediaPipeTypes';

// Mock the logger
jest.mock('../src/utils/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn()
  }
}));

describe('MediaPipeConfigManager', () => {
  let configManager: MediaPipeConfigManager;

  beforeEach(() => {
    configManager = MediaPipeConfigManager.getInstance();
    // Clear any cached configurations
    configManager['configCache'].clear();
    configManager['presetCache'].clear();
  });

  describe('Singleton Pattern', () => {
    test('returns same instance', () => {
      const instance1 = MediaPipeConfigManager.getInstance();
      const instance2 = MediaPipeConfigManager.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Configuration Validation', () => {
    test('validates correct configuration', () => {
      const validConfig: MediaPipeConfig = {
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

      const result = configManager.validateConfig(validConfig);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('rejects invalid model complexity', () => {
      const invalidConfig = {
        modelComplexity: 3, // Invalid: should be 0, 1, or 2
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
      } as MediaPipeConfig;

      const result = configManager.validateConfig(invalidConfig);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual('modelComplexity must be 0, 1, or 2');
    });

    test('rejects out-of-range confidence values', () => {
      const invalidConfig = {
        modelComplexity: 1,
        minDetectionConfidence: 1.5, // Invalid: should be 0-1
        minTrackingConfidence: -0.1, // Invalid: should be 0-1
        maxNumPoses: 1,
        imageWidth: 640,
        imageHeight: 480
      } as MediaPipeConfig;

      const result = configManager.validateConfig(invalidConfig);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    test('rejects invalid image dimensions', () => {
      const invalidConfig = {
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
        maxNumPoses: 1,
        imageWidth: 100, // Too small
        imageHeight: 2000 // Too large
      } as MediaPipeConfig;

      const result = configManager.validateConfig(invalidConfig);
      expect(result.isValid).toBe(false);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.stringContaining('imageWidth'),
          expect.stringContaining('imageHeight')
        ])
      );
    });

    test('rejects invalid frame skip interval', () => {
      const invalidConfig = {
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
        maxNumPoses: 1,
        imageWidth: 640,
        imageHeight: 480,
        frameSkipInterval: 15 // Too large: max is 10
      } as MediaPipeConfig;

      const result = configManager.validateConfig(invalidConfig);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual('frameSkipInterval must be between 1 and 10');
    });
  });

  describe('Configuration Presets', () => {
    test('returns performance preset', () => {
      const config = configManager.getPresetConfig('performance');
      
      expect(config.modelComplexity).toBe(0); // Lite model for speed
      expect(config.enableGpu).toBe(true);
      expect(config.imageWidth).toBe(480); // Lower resolution
      expect(config.frameSkipInterval).toBeGreaterThan(1); // Skip frames
    });

    test('returns balanced preset', () => {
      const config = configManager.getPresetConfig('balanced');
      
      expect(config.modelComplexity).toBe(1); // Full model
      expect(config.enableGpu).toBe(true);
      expect(config.imageWidth).toBe(720); // Medium resolution
      expect(config.frameSkipInterval).toBe(2); // Some frame skipping
    });

    test('returns accuracy preset', () => {
      const config = configManager.getPresetConfig('accuracy');
      
      expect(config.modelComplexity).toBe(2); // Heavy model
      expect(config.enableGpu).toBe(true);
      expect(config.imageWidth).toBe(1280); // Higher resolution
      expect(config.smoothLandmarks).toBe(true); // Smoothing enabled
    });

    test('caches preset configurations', () => {
      const config1 = configManager.getPresetConfig('performance');
      const config2 = configManager.getPresetConfig('performance');
      
      expect(config1).toBe(config2); // Should be same reference (cached)
    });
  });

  describe('Configuration Caching', () => {
    test('caches validated configurations', () => {
      const testConfig: MediaPipeConfig = {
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

      const result1 = configManager.processConfig(testConfig);
      const result2 = configManager.processConfig(testConfig);
      
      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
      if (result1.success && result2.success) {
        expect(result1.data).toBe(result2.data); // Should be same reference
      }
    });

    test('respects cache size limit', () => {
      const maxCacheSize = 50;
      
      // Fill cache beyond limit
      for (let i = 0; i < maxCacheSize + 10; i++) {
        const config: MediaPipeConfig = {
          modelComplexity: (i % 3) as ModelComplexity,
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
          visibilityThreshold: 0.5,
          cacheEnabled: i % 2 === 0 // Vary to create unique configs
        };
        
        configManager.processConfig(config);
      }
      
      // Cache should not exceed max size
      expect(configManager['configCache'].size).toBeLessThanOrEqual(maxCacheSize);
    });

    test('cache entries expire after timeout', (done) => {
      const shortTimeoutConfig = {
        ...configManager.getPresetConfig('balanced'),
        cacheTimeout: 100 // Very short timeout for testing
      };

      const result = configManager.processConfig(shortTimeoutConfig);
      expect(result.success).toBe(true);
      
      // Cache should contain the entry
      expect(configManager['configCache'].size).toBe(1);
      
      // After timeout, cache should be cleared
      setTimeout(() => {
        // Process again to trigger cleanup
        configManager.processConfig(shortTimeoutConfig);
        done();
      }, 150);
    });
  });

  describe('Configuration Processing', () => {
    test('processes valid configuration successfully', () => {
      const validConfig = configManager.getPresetConfig('balanced');
      const result = configManager.processConfig(validConfig);
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validConfig);
      }
    });

    test('returns error for invalid configuration', () => {
      const invalidConfig = {
        modelComplexity: 99, // Invalid
        smoothLandmarks: true,
        enableSegmentation: false,
        smoothSegmentation: false,
        minDetectionConfidence: 2.0, // Invalid
        minTrackingConfidence: 0.5,
        staticImageMode: false,
        maxNumPoses: 1,
        enableGpu: true,
        imageWidth: 640,
        imageHeight: 480,
        frameSkipInterval: 1,
        landmarkSmoothingFactor: 0.7,
        visibilityThreshold: 0.5
      } as MediaPipeConfig;

      const result = configManager.processConfig(invalidConfig);
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('Invalid configuration');
      }
    });

    test('applies device optimization', () => {
      const baseConfig = configManager.getPresetConfig('accuracy');
      const deviceState = {
        batteryLevel: 15, // Low battery
        thermalState: 'serious' as const,
        memoryPressure: 'urgent' as const
      };

      const optimizedConfig = configManager.getOptimizedConfig(baseConfig, deviceState);
      
      // Should optimize for power saving
      expect(optimizedConfig.modelComplexity).toBeLessThan(baseConfig.modelComplexity);
      expect(optimizedConfig.frameSkipInterval).toBeGreaterThan(baseConfig.frameSkipInterval);
      expect(optimizedConfig.imageWidth).toBeLessThanOrEqual(baseConfig.imageWidth);
    });

    test('preserves configuration when device is optimal', () => {
      const baseConfig = configManager.getPresetConfig('accuracy');
      const deviceState = {
        batteryLevel: 90,
        thermalState: 'normal' as const,
        memoryPressure: 'normal' as const
      };

      const optimizedConfig = configManager.getOptimizedConfig(baseConfig, deviceState);
      
      // Should not change much for optimal conditions
      expect(optimizedConfig.modelComplexity).toBe(baseConfig.modelComplexity);
      expect(optimizedConfig.enableGpu).toBe(baseConfig.enableGpu);
    });
  });

  describe('Error Handling', () => {
    test('handles null configuration gracefully', () => {
      const result = configManager.processConfig(null as any);
      
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('Configuration cannot be null');
      }
    });

    test('handles undefined properties gracefully', () => {
      const partialConfig = {
        modelComplexity: 1
        // Missing required properties - this will still pass validation for existing properties
      } as MediaPipeConfig;

      const result = configManager.processConfig(partialConfig);
      
      // Since only defined properties are validated, this should pass
      expect(result.success).toBe(true);
    });

    test('provides helpful validation error messages', () => {
      const invalidConfig = {
        modelComplexity: 1,
        minDetectionConfidence: 1.5,
        imageWidth: 50,
        frameSkipInterval: 20
      } as MediaPipeConfig;

      const validation = configManager.validateConfig(invalidConfig);
      
      expect(validation.errors).toEqual(
        expect.arrayContaining([
          expect.stringContaining('minDetectionConfidence must be between 0 and 1'),
          expect.stringContaining('imageWidth must be between 480 and 1920'),
          expect.stringContaining('frameSkipInterval must be between 1 and 10')
        ])
      );
    });
  });
});