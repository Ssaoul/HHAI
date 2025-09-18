/**
 * Device Monitoring Service
 * Monitors device performance metrics for MediaPipe optimization
 */

import { Platform, AppState, AppStateStatus } from 'react-native';
import { logger } from '../utils/logger';

export interface DeviceState {
  readonly batteryLevel?: number; // 0-100
  readonly thermalState?: ThermalState;
  readonly memoryPressure?: MemoryPressureLevel;
  readonly backgroundMode?: boolean;
  readonly isLowPowerMode?: boolean;
  readonly timestamp?: number;
  readonly networkConnection?: 'wifi' | 'cellular' | 'none';
  readonly performanceMode?: 'power-saving' | 'balanced' | 'performance';
}

export type ThermalState = 'normal' | 'fair' | 'serious' | 'critical';
export type MemoryPressureLevel = 'normal' | 'warning' | 'urgent' | 'critical';

export interface DeviceCapabilities {
  readonly hasGpu: boolean;
  readonly maxMemoryMb: number;
  readonly cpuCores: number;
  readonly supportedFormats: readonly string[];
  readonly maxResolution: { width: number; height: number };
  readonly thermalThrottleSupported: boolean;
}

export interface DevicePerformanceMetrics {
  readonly cpuUsage?: number; // 0-100 percentage
  readonly memoryUsage?: number; // 0-100 percentage
  readonly temperature?: number; // Celsius
  readonly availableMemory?: number; // MB
  readonly networkLatency?: number; // ms
  readonly storageAvailable?: number; // MB
  readonly batteryTemperature?: number; // Celsius
  readonly gpuUsage?: number; // 0-100 percentage (if available)
}

class DeviceMonitoringService {
  private static instance: DeviceMonitoringService;
  private currentDeviceState: DeviceState = {};
  private performanceMetrics: DevicePerformanceMetrics = {};
  private listeners = new Set<(state: DeviceState) => void>();
  private readonly maxListeners = 10;
  private monitoringInterval: NodeJS.Timeout | null = null;
  private appStateSubscription: any = null;

  public static getInstance(): DeviceMonitoringService {
    if (!DeviceMonitoringService.instance) {
      DeviceMonitoringService.instance = new DeviceMonitoringService();
    }
    return DeviceMonitoringService.instance;
  }

  /**
   * Initialize device monitoring
   */
  public async initialize(): Promise<void> {
    try {
      logger.info('Initializing device monitoring service');
      
      // Monitor app state changes
      this.appStateSubscription = AppState.addEventListener(
        'change',
        this.handleAppStateChange.bind(this)
      );

      // Start performance monitoring
      this.startMonitoring();

      // Initial state check
      await this.updateDeviceState();

      logger.info('Device monitoring service initialized', {
        component: 'DeviceMonitoringService',
        platform: Platform.OS,
        initialState: this.currentDeviceState
      });
    } catch (error) {
      logger.error('Failed to initialize device monitoring', error as Error, {
        component: 'DeviceMonitoringService'
      });
    }
  }

  /**
   * Start monitoring device performance
   */
  private startMonitoring(): void {
    if (this.monitoringInterval) {
      return;
    }

    // Monitor every 5 seconds
    this.monitoringInterval = setInterval(async () => {
      await this.updateDeviceState();
    }, 5000);
  }

  /**
   * Stop monitoring
   */
  public stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }
  }

  /**
   * Update current device state
   */
  private async updateDeviceState(): Promise<void> {
    try {
      const previousState = { ...this.currentDeviceState };
      
      // Get battery level (mock implementation - would use react-native-device-info)
      this.currentDeviceState.batteryLevel = await this.getBatteryLevel();
      
      // Get thermal state (mock implementation - would use native modules)
      this.currentDeviceState.thermalState = await this.getThermalState();
      
      // Get memory pressure (mock implementation)
      this.currentDeviceState.memoryPressure = await this.getMemoryPressure();
      
      // Check if state changed significantly
      if (this.hasSignificantStateChange(previousState, this.currentDeviceState)) {
        logger.info('Device state changed', {
          component: 'DeviceMonitoringService',
          previousState,
          newState: this.currentDeviceState,
          metrics: this.performanceMetrics
        });
        
        // Notify listeners
        this.notifyListeners(this.currentDeviceState);
      }
    } catch (error) {
      logger.error('Error updating device state', error as Error, {
        component: 'DeviceMonitoringService'
      });
    }
  }

  /**
   * Mock battery level implementation
   * In production, use react-native-device-info or native modules
   */
  private async getBatteryLevel(): Promise<number> {
    try {
      // Mock implementation - randomly fluctuating battery between 20-100%
      // In production: use DeviceInfo.getBatteryLevel()
      const mockLevel = Math.max(20, Math.min(100, 
        (this.currentDeviceState.batteryLevel || 80) + (Math.random() - 0.5) * 5
      ));
      return Math.round(mockLevel);
    } catch (error) {
      logger.warn('Could not get battery level', error as Error);
      return 50; // Default fallback
    }
  }

  /**
   * Mock thermal state implementation
   * In production, use native thermal monitoring APIs
   */
  private async getThermalState(): Promise<'normal' | 'fair' | 'serious' | 'critical'> {
    try {
      // Mock implementation based on processing load
      // In production: use native thermal APIs or ProcessInfo.thermalState on iOS
      const temperature = this.performanceMetrics.temperature || 35;
      
      if (temperature >= 50) return 'critical';
      if (temperature >= 45) return 'serious';  
      if (temperature >= 40) return 'fair';
      return 'normal';
    } catch (error) {
      logger.warn('Could not get thermal state', error as Error);
      return 'normal';
    }
  }

  /**
   * Mock memory pressure implementation
   * In production, use native memory monitoring
   */
  private async getMemoryPressure(): Promise<'normal' | 'warning' | 'urgent' | 'critical'> {
    try {
      // Mock implementation - simulate memory pressure based on usage
      const memoryUsage = this.performanceMetrics.memoryUsage || 30;
      
      if (memoryUsage > 85) return 'critical';
      if (memoryUsage > 70) return 'urgent';
      if (memoryUsage > 55) return 'warning';
      return 'normal';
    } catch (error) {
      logger.warn('Could not get memory pressure', error as Error);
      return 'normal';
    }
  }

  /**
   * Handle app state changes
   */
  private handleAppStateChange(nextAppState: AppStateStatus): void {
    const isBackground = nextAppState === 'background';
    
    if (this.currentDeviceState.backgroundMode !== isBackground) {
      this.currentDeviceState.backgroundMode = isBackground;
      
      logger.info('App state changed', {
        component: 'DeviceMonitoringService',
        newState: nextAppState,
        backgroundMode: isBackground
      });
      
      this.notifyListeners(this.currentDeviceState);
    }
  }

  /**
   * Check if device state has changed significantly
   */
  private hasSignificantStateChange(previous: DeviceState, current: DeviceState): boolean {
    // Battery level change > 10%
    if (previous.batteryLevel && current.batteryLevel) {
      if (Math.abs(previous.batteryLevel - current.batteryLevel) > 10) {
        return true;
      }
    }

    // Thermal state change
    if (previous.thermalState !== current.thermalState) {
      return true;
    }

    // Memory pressure change
    if (previous.memoryPressure !== current.memoryPressure) {
      return true;
    }

    // Background mode change
    if (previous.backgroundMode !== current.backgroundMode) {
      return true;
    }

    return false;
  }

  /**
   * Notify all listeners of device state changes with async batching
   */
  private notifyListeners(state: DeviceState): void {
    if (this.listeners.size === 0) return;
    
    // Add timestamp to state
    const timestampedState: DeviceState = {
      ...state,
      timestamp: Date.now()
    };
    
    // Notify listeners asynchronously to avoid blocking
    setTimeout(() => {
      this.listeners.forEach(listener => {
        try {
          listener(timestampedState);
        } catch (error) {
          logger.error('Error in device state listener', error as Error, {
            component: 'DeviceMonitoringService',
            listenerCount: this.listeners.size
          });
          // Remove faulty listener to prevent future errors
          this.listeners.delete(listener);
        }
      });
    }, 0);
  }

  /**
   * Add listener for device state changes with duplicate prevention
   */
  public addListener(listener: (state: DeviceState) => void): boolean {
    if (this.listeners.size >= this.maxListeners) {
      logger.warn('Max device monitoring listeners reached', {
        component: 'DeviceMonitoringService',
        maxListeners: this.maxListeners,
        currentCount: this.listeners.size
      });
      return false;
    }
    
    this.listeners.add(listener);
    return true;
  }

  /**
   * Remove listener
   */
  public removeListener(listener: (state: DeviceState) => void): boolean {
    return this.listeners.delete(listener);
  }

  /**
   * Get current device state
   */
  public getCurrentDeviceState(): DeviceState {
    return { ...this.currentDeviceState };
  }

  /**
   * Get current performance metrics
   */
  public getPerformanceMetrics(): DevicePerformanceMetrics {
    return { ...this.performanceMetrics };
  }

  /**
   * Update performance metrics (called by MediaPipe processing)
   */
  public updatePerformanceMetrics(metrics: Partial<DevicePerformanceMetrics>): void {
    this.performanceMetrics = { ...this.performanceMetrics, ...metrics };
    
    // Only simulate temperature if not explicitly provided and CPU usage is available
    if (metrics.temperature === undefined && metrics.cpuUsage !== undefined) {
      this.performanceMetrics.temperature = 30 + (metrics.cpuUsage / 100) * 20;
    }
  }

  /**
   * Get device optimization recommendation
   */
  public getOptimizationRecommendation(): {
    level: 'none' | 'light' | 'moderate' | 'aggressive';
    reason: string;
    actions: string[];
  } {
    const state = this.currentDeviceState;
    const metrics = this.performanceMetrics;

    // Critical conditions
    if (state.thermalState === 'critical' || state.memoryPressure === 'critical') {
      return {
        level: 'aggressive',
        reason: 'Critical device conditions detected',
        actions: [
          'Use lite model complexity (0)',
          'Maximum frame skipping (5)',
          'Minimum resolution (480x360)',
          'Disable GPU acceleration if overheating',
          'Consider pausing detection temporarily'
        ]
      };
    }

    // Serious conditions
    if (state.batteryLevel && state.batteryLevel < 20 || 
        state.thermalState === 'serious' || 
        state.memoryPressure === 'urgent') {
      return {
        level: 'aggressive',
        reason: 'Low battery or serious device stress',
        actions: [
          'Force lite model (0)',
          'Increase frame skipping (3-4)',
          'Reduce resolution to 640x480',
          'Monitor thermal state closely'
        ]
      };
    }

    // Moderate conditions
    if (state.batteryLevel && state.batteryLevel < 50 || 
        state.thermalState === 'fair' ||
        state.memoryPressure === 'warning' ||
        state.backgroundMode) {
      return {
        level: 'moderate', 
        reason: 'Moderate device stress or power saving needed',
        actions: [
          'Reduce to balanced model (1)',
          'Increase frame skipping (2)',
          'Monitor performance metrics',
          'Adjust based on performance feedback'
        ]
      };
    }

    // Light optimization for background or minor issues
    if (metrics.cpuUsage && metrics.cpuUsage > 70) {
      return {
        level: 'light',
        reason: 'High CPU usage detected',
        actions: [
          'Monitor processing time',
          'Ready to reduce quality if needed',
          'Track performance trends'
        ]
      };
    }

    return {
      level: 'none',
      reason: 'Device performance is optimal',
      actions: [
        'Continue with current settings',
        'Monitor for changes'
      ]
    };
  }

  /**
   * Get device capabilities
   */
  public async getDeviceCapabilities(): Promise<DeviceCapabilities> {
    // Mock implementation - in production would query actual device capabilities
    return {
      hasGpu: true, // Would check actual GPU availability
      maxMemoryMb: 8192, // Would query actual memory
      cpuCores: 8, // Would query actual CPU info
      supportedFormats: ['RGBA', 'RGB', 'YUV420', 'NV21'],
      maxResolution: { width: 1920, height: 1080 },
      thermalThrottleSupported: Platform.OS === 'android'
    };
  }

  /**
   * Get listener count for debugging
   */
  public getListenerCount(): number {
    return this.listeners.size;
  }

  /**
   * Cleanup resources with enhanced cleanup
   */
  public cleanup(): void {
    this.stopMonitoring();
    
    const listenerCount = this.listeners.size;
    this.listeners.clear();
    
    // Reset state
    this.currentDeviceState = {};
    this.performanceMetrics = {};
    
    logger.info('Device monitoring service cleaned up', {
      component: 'DeviceMonitoringService',
      listenersRemoved: listenerCount
    });
  }
}

// Export singleton instance
export const deviceMonitoringService = DeviceMonitoringService.getInstance();
export type { DeviceState, DevicePerformanceMetrics };