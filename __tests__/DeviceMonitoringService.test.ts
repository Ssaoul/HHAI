/**
 * Device Monitoring Service Test Suite
 * Tests device monitoring, state management, and optimization recommendations
 */

import { deviceMonitoringService } from '../src/services/DeviceMonitoringService';
import type { DeviceState } from '../src/services/DeviceMonitoringService';

// Mock React Native modules
jest.mock('react-native', () => ({
  Platform: {
    OS: 'android'
  },
  AppState: {
    addEventListener: jest.fn(() => ({ remove: jest.fn() }))
  }
}));

describe('DeviceMonitoringService', () => {
  beforeEach(() => {
    deviceMonitoringService.cleanup();
  });

  afterEach(() => {
    deviceMonitoringService.cleanup();
  });

  describe('Singleton Pattern', () => {
    test('returns same instance', () => {
      const instance1 = deviceMonitoringService;
      const instance2 = deviceMonitoringService;
      expect(instance1).toBe(instance2);
    });
  });

  describe('Listener Management', () => {
    test('adds listeners successfully', () => {
      const listener = jest.fn();
      const result = deviceMonitoringService.addListener(listener);
      
      expect(result).toBe(true);
      expect(deviceMonitoringService.getListenerCount()).toBe(1);
    });

    test('removes listeners successfully', () => {
      const listener = jest.fn();
      deviceMonitoringService.addListener(listener);
      
      const removed = deviceMonitoringService.removeListener(listener);
      expect(removed).toBe(true);
      expect(deviceMonitoringService.getListenerCount()).toBe(0);
    });

    test('enforces maximum listener limit', () => {
      const maxListeners = 10;
      const listeners: Array<(state: DeviceState) => void> = [];

      // Add max listeners
      for (let i = 0; i < maxListeners; i++) {
        const listener = jest.fn();
        listeners.push(listener);
        expect(deviceMonitoringService.addListener(listener)).toBe(true);
      }

      // Try to add one more
      const extraListener = jest.fn();
      expect(deviceMonitoringService.addListener(extraListener)).toBe(false);
      expect(deviceMonitoringService.getListenerCount()).toBe(maxListeners);
    });

    test('prevents duplicate listeners', () => {
      const listener = jest.fn();
      
      deviceMonitoringService.addListener(listener);
      deviceMonitoringService.addListener(listener); // Try to add same listener
      
      expect(deviceMonitoringService.getListenerCount()).toBe(1);
    });
  });

  describe('Device State Management', () => {
    test('returns current device state', () => {
      const state = deviceMonitoringService.getCurrentDeviceState();
      
      expect(typeof state).toBe('object');
      expect(state).not.toBeNull();
    });

    test('returns performance metrics', () => {
      const metrics = deviceMonitoringService.getPerformanceMetrics();
      
      expect(typeof metrics).toBe('object');
      expect(metrics).not.toBeNull();
    });

    test('updates performance metrics', () => {
      const newMetrics = {
        cpuUsage: 45,
        memoryUsage: 60,
        temperature: 38
      };

      deviceMonitoringService.updatePerformanceMetrics(newMetrics);
      const metrics = deviceMonitoringService.getPerformanceMetrics();

      expect(metrics.cpuUsage).toBe(45);
      expect(metrics.memoryUsage).toBe(60);
      expect(metrics.temperature).toBe(38);
    });
  });

  describe('Optimization Recommendations', () => {
    test('recommends no optimization for optimal conditions', () => {
      deviceMonitoringService.updatePerformanceMetrics({
        cpuUsage: 30,
        memoryUsage: 40,
        temperature: 35
      });

      const recommendation = deviceMonitoringService.getOptimizationRecommendation();
      
      expect(recommendation.level).toBe('none');
      expect(recommendation.reason).toContain('optimal');
    });

    test('recommends light optimization for high CPU usage', () => {
      deviceMonitoringService.updatePerformanceMetrics({
        cpuUsage: 75,
        memoryUsage: 40,
        temperature: 35
      });

      const recommendation = deviceMonitoringService.getOptimizationRecommendation();
      
      expect(recommendation.level).toBe('light');
      expect(recommendation.reason).toContain('High CPU usage');
    });

    test('recommends aggressive optimization for critical conditions', () => {
      // Simulate critical thermal state by setting high temperature
      deviceMonitoringService.updatePerformanceMetrics({
        cpuUsage: 90,
        memoryUsage: 85,
        temperature: 50 // This will trigger critical thermal state
      });

      const recommendation = deviceMonitoringService.getOptimizationRecommendation();
      
      expect(recommendation.level).toBe('aggressive');
      expect(recommendation.reason).toContain('Critical');
      expect(recommendation.actions).toContain('Use lite model complexity (0)');
    });

    test('includes specific optimization actions', () => {
      deviceMonitoringService.updatePerformanceMetrics({
        cpuUsage: 85,
        memoryUsage: 75,
        temperature: 42
      });

      const recommendation = deviceMonitoringService.getOptimizationRecommendation();
      
      expect(Array.isArray(recommendation.actions)).toBe(true);
      expect(recommendation.actions.length).toBeGreaterThan(0);
    });
  });

  describe('Device Capabilities', () => {
    test('returns device capabilities', async () => {
      const capabilities = await deviceMonitoringService.getDeviceCapabilities();
      
      expect(capabilities).toHaveProperty('hasGpu');
      expect(capabilities).toHaveProperty('maxMemoryMb');
      expect(capabilities).toHaveProperty('cpuCores');
      expect(capabilities).toHaveProperty('supportedFormats');
      expect(capabilities).toHaveProperty('maxResolution');
      expect(capabilities).toHaveProperty('thermalThrottleSupported');
      
      expect(typeof capabilities.hasGpu).toBe('boolean');
      expect(typeof capabilities.maxMemoryMb).toBe('number');
      expect(Array.isArray(capabilities.supportedFormats)).toBe(true);
    });

    test('has expected supported formats', async () => {
      const capabilities = await deviceMonitoringService.getDeviceCapabilities();
      
      expect(capabilities.supportedFormats).toContain('RGBA');
      expect(capabilities.supportedFormats).toContain('RGB');
      expect(capabilities.supportedFormats).toContain('YUV420');
      expect(capabilities.supportedFormats).toContain('NV21');
    });
  });

  describe('Service Lifecycle', () => {
    test('initializes service successfully', async () => {
      // This shouldn't throw
      await expect(deviceMonitoringService.initialize()).resolves.not.toThrow();
    });

    test('cleans up resources properly', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      
      deviceMonitoringService.addListener(listener1);
      deviceMonitoringService.addListener(listener2);
      expect(deviceMonitoringService.getListenerCount()).toBe(2);
      
      deviceMonitoringService.cleanup();
      expect(deviceMonitoringService.getListenerCount()).toBe(0);
      
      const state = deviceMonitoringService.getCurrentDeviceState();
      expect(Object.keys(state)).toHaveLength(0);
    });

    test('stops monitoring properly', () => {
      deviceMonitoringService.stopMonitoring();
      // Should not throw - service should handle being stopped when not running
    });
  });

  describe('Error Handling', () => {
    test('handles listener errors gracefully', async () => {
      const goodListener = jest.fn();
      const badListener = jest.fn(() => {
        throw new Error('Listener error');
      });

      deviceMonitoringService.addListener(goodListener);
      deviceMonitoringService.addListener(badListener);
      
      expect(deviceMonitoringService.getListenerCount()).toBe(2);
      
      // Initialize to trigger listeners
      await deviceMonitoringService.initialize();
      
      // Wait a bit for async listener notification
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Good listener should still be there, bad listener should be removed
      expect(deviceMonitoringService.getListenerCount()).toBe(1);
    });
  });
});