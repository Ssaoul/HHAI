/**
 * MediaPipe Configuration
 * Performance and accuracy settings for pose detection
 */

export interface MediaPipeConfig {
  // Model Configuration
  readonly modelComplexity: ModelComplexity;
  readonly smoothLandmarks: boolean;
  readonly enableSegmentation: boolean;
  readonly smoothSegmentation: boolean;
  
  // Detection Settings
  readonly minDetectionConfidence: number; // 0.0-1.0
  readonly minTrackingConfidence: number; // 0.0-1.0
  readonly staticImageMode: boolean;
  
  // Performance Settings
  readonly maxNumPoses: number; // 1-10
  readonly enableGpu: boolean;
  
  // Processing Settings
  readonly imageWidth: number; // 480-1920
  readonly imageHeight: number; // 360-1080
  readonly frameSkipInterval: number; // 1-10
  
  // Quality Settings
  readonly landmarkSmoothingFactor: number; // 0.0-1.0
  readonly visibilityThreshold: number; // 0.0-1.0
  
  // Advanced Settings
  readonly enableMultiThreading?: boolean;
  readonly memoryLimitMb?: number;
  readonly cacheEnabled?: boolean;
  readonly adaptiveQuality?: boolean;
}

export type ModelComplexity = 0 | 1 | 2; // 0=Lite, 1=Full, 2=Heavy

// Validation utilities
export const MediaPipeConfigValidator = {
  isValidConfig(config: Partial<MediaPipeConfig>): config is MediaPipeConfig {
    return (
      typeof config.modelComplexity === 'number' &&
      config.modelComplexity >= 0 && config.modelComplexity <= 2 &&
      typeof config.minDetectionConfidence === 'number' &&
      config.minDetectionConfidence >= 0 && config.minDetectionConfidence <= 1 &&
      typeof config.imageWidth === 'number' &&
      config.imageWidth >= 480 && config.imageWidth <= 1920
    );
  },
  
  sanitizeConfig(config: Partial<MediaPipeConfig>): MediaPipeConfig {
    return {
      modelComplexity: Math.max(0, Math.min(2, config.modelComplexity || 1)) as ModelComplexity,
      smoothLandmarks: config.smoothLandmarks ?? true,
      enableSegmentation: config.enableSegmentation ?? false,
      smoothSegmentation: config.smoothSegmentation ?? false,
      minDetectionConfidence: Math.max(0, Math.min(1, config.minDetectionConfidence || 0.6)),
      minTrackingConfidence: Math.max(0, Math.min(1, config.minTrackingConfidence || 0.6)),
      staticImageMode: config.staticImageMode ?? false,
      maxNumPoses: Math.max(1, Math.min(10, config.maxNumPoses || 1)),
      enableGpu: config.enableGpu ?? true,
      imageWidth: Math.max(480, Math.min(1920, config.imageWidth || 720)),
      imageHeight: Math.max(360, Math.min(1080, config.imageHeight || 540)),
      frameSkipInterval: Math.max(1, Math.min(10, config.frameSkipInterval || 2)),
      landmarkSmoothingFactor: Math.max(0, Math.min(1, config.landmarkSmoothingFactor || 0.7)),
      visibilityThreshold: Math.max(0, Math.min(1, config.visibilityThreshold || 0.6)),
      enableMultiThreading: config.enableMultiThreading ?? true,
      memoryLimitMb: config.memoryLimitMb ?? 512,
      cacheEnabled: config.cacheEnabled ?? true,
      adaptiveQuality: config.adaptiveQuality ?? true
    };
  }
};

// Preset configurations for different performance profiles
export const MediaPipePresets: Record<string, MediaPipeConfig> = {
  // High performance, lower accuracy - for real-time analysis
  performance: {
    modelComplexity: 0,
    smoothLandmarks: true,
    enableSegmentation: false,
    smoothSegmentation: false,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
    staticImageMode: false,
    maxNumPoses: 1,
    enableGpu: true,
    imageWidth: 480,
    imageHeight: 360,
    frameSkipInterval: 3,
    landmarkSmoothingFactor: 0.8,
    visibilityThreshold: 0.5,
  },
  
  // Balanced performance and accuracy
  balanced: {
    modelComplexity: 1,
    smoothLandmarks: true,
    enableSegmentation: false,
    smoothSegmentation: false,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6,
    staticImageMode: false,
    maxNumPoses: 1,
    enableGpu: true,
    imageWidth: 720,
    imageHeight: 540,
    frameSkipInterval: 2,
    landmarkSmoothingFactor: 0.7,
    visibilityThreshold: 0.6,
  },
  
  // High accuracy, lower performance - for detailed analysis
  accuracy: {
    modelComplexity: 2,
    smoothLandmarks: true,
    enableSegmentation: true,
    smoothSegmentation: true,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7,
    staticImageMode: false,
    maxNumPoses: 1,
    enableGpu: true,
    imageWidth: 1280,
    imageHeight: 720,
    frameSkipInterval: 1,
    landmarkSmoothingFactor: 0.6,
    visibilityThreshold: 0.7,
  },
};

// Exercise-specific configurations
export const ExerciseConfigs: Record<string, Partial<MediaPipeConfig>> = {
  pushup: {
    // Focus on upper body landmarks
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6,
    frameSkipInterval: 2,
    visibilityThreshold: 0.6,
  },
  
  squat: {
    // Focus on lower body landmarks
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7,
    frameSkipInterval: 2,
    visibilityThreshold: 0.7,
  },
  
  plank: {
    // Static pose, can use higher accuracy
    modelComplexity: 1,
    minDetectionConfidence: 0.8,
    minTrackingConfidence: 0.8,
    frameSkipInterval: 3,
    staticImageMode: false,
    visibilityThreshold: 0.8,
  },
  
  deadlift: {
    // Full body movement analysis
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7,
    frameSkipInterval: 1,
    visibilityThreshold: 0.7,
  },
};

// Device capabilities interface
interface DeviceCapabilities {
  readonly isHighEnd: boolean;
  readonly hasGpu: boolean;
  readonly memoryGb: number;
  readonly cpuCores: number;
  readonly thermalProfile: 'cool' | 'warm' | 'hot';
  readonly powerProfile: 'battery' | 'plugged';
  readonly networkType: 'wifi' | 'cellular' | 'none';
}

// Device-specific optimization
export class MediaPipeOptimizer {
  private static instance: MediaPipeOptimizer;
  private deviceCapabilities: DeviceCapabilities | null = null;
  private configCache = new Map<string, MediaPipeConfig>();
  private readonly cacheMaxSize = 50;
  private readonly cacheTimeout = 300000; // 5 minutes
  private cacheTimestamps = new Map<string, number>();

  public static getInstance(): MediaPipeOptimizer {
    if (!MediaPipeOptimizer.instance) {
      MediaPipeOptimizer.instance = new MediaPipeOptimizer();
    }
    return MediaPipeOptimizer.instance;
  }

  /**
   * Get optimized config with caching for better performance
   */
  public getOptimizedConfig(
    exerciseType: string,
    basePreset: keyof typeof MediaPipePresets = 'balanced'
  ): MediaPipeConfig {
    const cacheKey = `${exerciseType}_${basePreset}_${this.getDeviceFingerprint()}`;
    
    // Check cache first
    const cachedConfig = this.getCachedConfig(cacheKey);
    if (cachedConfig) {
      return cachedConfig;
    }
    
    // Generate new config
    const baseConfig = { ...MediaPipePresets[basePreset] };
    const exerciseConfig = ExerciseConfigs[exerciseType] || {};
    
    // Merge configs with validation
    const mergedConfig = MediaPipeConfigValidator.sanitizeConfig({
      ...baseConfig,
      ...exerciseConfig
    });
    
    // Apply device-specific optimizations
    const optimizedConfig = this.deviceCapabilities 
      ? this.applyDeviceOptimizations(mergedConfig)
      : mergedConfig;
    
    // Cache the result
    this.setCachedConfig(cacheKey, optimizedConfig);
    
    return optimizedConfig;
  }

  /**
   * Get device fingerprint for cache keying
   */
  private getDeviceFingerprint(): string {
    if (!this.deviceCapabilities) return 'unknown';
    
    return `${this.deviceCapabilities.isHighEnd ? 'h' : 'l'}_${this.deviceCapabilities.hasGpu ? 'g' : 'c'}_${this.deviceCapabilities.memoryGb}`;
  }

  /**
   * Get cached configuration
   */
  private getCachedConfig(key: string): MediaPipeConfig | null {
    const timestamp = this.cacheTimestamps.get(key);
    if (!timestamp || Date.now() - timestamp > this.cacheTimeout) {
      this.configCache.delete(key);
      this.cacheTimestamps.delete(key);
      return null;
    }
    
    return this.configCache.get(key) || null;
  }

  /**
   * Set cached configuration with size management
   */
  private setCachedConfig(key: string, config: MediaPipeConfig): void {
    // Manage cache size
    if (this.configCache.size >= this.cacheMaxSize) {
      // Remove oldest entry
      const oldestKey = Array.from(this.cacheTimestamps.entries())
        .sort(([,a], [,b]) => a - b)[0][0];
      this.configCache.delete(oldestKey);
      this.cacheTimestamps.delete(oldestKey);
    }
    
    this.configCache.set(key, config);
    this.cacheTimestamps.set(key, Date.now());
  }

  /**
   * Clear configuration cache
   */
  public clearCache(): void {
    this.configCache.clear();
    this.cacheTimestamps.clear();
  }

  /**
   * Analyze device capabilities and cache results
   */
  public async analyzeDevice(): Promise<void> {
    try {
      // In a real implementation, you would:
      // 1. Check device specs (RAM, CPU, GPU)
      // 2. Run benchmark tests
      // 3. Determine optimal settings
      
      // For now, use heuristics based on available info
      this.deviceCapabilities = {
        isHighEnd: true, // Could check device model, RAM, etc.
        hasGpu: true,
        memoryGb: 4, // Estimated
        cpuCores: 8, // Estimated
      };
    } catch (error) {
      console.warn('Failed to analyze device capabilities:', error);
      // Use conservative defaults
      this.deviceCapabilities = {
        isHighEnd: false,
        hasGpu: false,
        memoryGb: 2,
        cpuCores: 4,
      };
    }
  }

  private applyDeviceOptimizations(config: MediaPipeConfig): MediaPipeConfig {
    if (!this.deviceCapabilities) return config;

    const optimized = { ...config };
    const { isHighEnd, hasGpu, memoryGb, cpuCores } = this.deviceCapabilities;

    // GPU optimization - Enhanced logic
    if (!hasGpu) {
      optimized.enableGpu = false;
      optimized.modelComplexity = Math.min(optimized.modelComplexity, 1);
      console.log('GPU not available, using CPU with reduced complexity');
    } else {
      optimized.enableGpu = true;
      if (isHighEnd && memoryGb >= 4) {
        // High-end device with GPU can handle more complexity
        optimized.modelComplexity = Math.min(2, config.modelComplexity + 1);
        console.log('High-end GPU device detected, enabling maximum performance');
      }
    }

    // Memory optimization with GPU considerations
    if (memoryGb < 3) {
      optimized.imageWidth = Math.min(optimized.imageWidth, 640);
      optimized.imageHeight = Math.min(optimized.imageHeight, 480);
      optimized.enableSegmentation = false;
      optimized.frameSkipInterval = Math.max(optimized.frameSkipInterval, 2);
      if (hasGpu) {
        // GPU helps even on low memory devices
        optimized.modelComplexity = Math.max(optimized.modelComplexity, 1);
      }
    } else if (memoryGb >= 6 && hasGpu) {
      // High memory + GPU = optimal settings
      optimized.imageWidth = Math.max(optimized.imageWidth, 1280);
      optimized.imageHeight = Math.max(optimized.imageHeight, 720);
      optimized.frameSkipInterval = Math.min(optimized.frameSkipInterval, 1);
    }

    // CPU + GPU optimization
    if (!isHighEnd) {
      optimized.modelComplexity = Math.min(optimized.modelComplexity, hasGpu ? 1 : 0);
      optimized.frameSkipInterval = Math.max(optimized.frameSkipInterval, hasGpu ? 2 : 3);
      optimized.smoothLandmarks = true; // Helps with consistency on slower devices
    } else if (cpuCores >= 8 && hasGpu) {
      // High-end CPU + GPU = maximum performance
      optimized.frameSkipInterval = 1;
      optimized.modelComplexity = 2;
      optimized.enableSegmentation = true;
    }

    console.log('Device optimization applied', {
      isHighEnd,
      hasGpu,
      memoryGb,
      cpuCores,
      optimizations: {
        enableGpu: optimized.enableGpu,
        modelComplexity: optimized.modelComplexity,
        imageSize: `${optimized.imageWidth}x${optimized.imageHeight}`,
        frameSkipInterval: optimized.frameSkipInterval
      }
    });

    return optimized;
  }

  /**
   * Get frame skip interval based on current performance
   */
  public getAdaptiveFrameSkip(
    currentFps: number,
    targetFps: number = 30,
    baseSkipInterval: number = 2
  ): number {
    if (currentFps >= targetFps) {
      return Math.max(1, baseSkipInterval - 1);
    } else if (currentFps < targetFps * 0.7) {
      return baseSkipInterval + 1;
    }
    return baseSkipInterval;
  }

  /**
   * Adjust quality settings based on performance metrics and device state
   */
  public adaptQualitySettings(
    config: MediaPipeConfig,
    performanceMetrics: {
      avgProcessingTime: number;
      fps: number;
      successRate: number;
    },
    deviceState?: {
      batteryLevel?: number;
      thermalState?: 'normal' | 'fair' | 'serious' | 'critical';
      memoryPressure?: 'normal' | 'warning' | 'urgent' | 'critical';
      backgroundMode?: boolean;
    }
  ): Partial<MediaPipeConfig> {
    const adjustments: Partial<MediaPipeConfig> = {};

    // Performance-based adjustments
    if (performanceMetrics.avgProcessingTime > 50) { // > 50ms
      if (config.modelComplexity > 0) {
        adjustments.modelComplexity = Math.max(0, config.modelComplexity - 1) as 0 | 1 | 2;
      }
      adjustments.frameSkipInterval = Math.min(5, config.frameSkipInterval + 1);
      console.log('Performance adjustment: Reducing complexity due to slow processing');
    }

    // FPS optimization
    if (performanceMetrics.fps < 20) {
      adjustments.imageWidth = Math.max(480, Math.floor(config.imageWidth * 0.8));
      adjustments.imageHeight = Math.max(360, Math.floor(config.imageHeight * 0.8));
      adjustments.frameSkipInterval = Math.min(5, config.frameSkipInterval + 1);
      console.log('FPS optimization: Reducing resolution and increasing frame skip');
    } else if (performanceMetrics.fps > 35 && config.imageWidth < 1280) {
      // If performance is good, we can increase quality
      adjustments.imageWidth = Math.min(1280, Math.floor(config.imageWidth * 1.1));
      adjustments.imageHeight = Math.min(720, Math.floor(config.imageHeight * 1.1));
      console.log('Performance headroom: Increasing resolution');
    }

    // Success rate adjustments
    if (performanceMetrics.successRate < 0.7) {
      adjustments.minDetectionConfidence = Math.min(0.9, config.minDetectionConfidence + 0.1);
      adjustments.minTrackingConfidence = Math.min(0.9, config.minTrackingConfidence + 0.1);
      console.log('Accuracy adjustment: Increasing confidence thresholds');
    }

    // Device state optimizations
    if (deviceState) {
      // Battery optimization
      if (deviceState.batteryLevel !== undefined && deviceState.batteryLevel < 20) {
        adjustments.modelComplexity = 0 as 0 | 1 | 2; // Force lite model
        adjustments.frameSkipInterval = Math.max(adjustments.frameSkipInterval || config.frameSkipInterval, 3);
        adjustments.imageWidth = Math.min(640, adjustments.imageWidth || config.imageWidth);
        adjustments.imageHeight = Math.min(480, adjustments.imageHeight || config.imageHeight);
        console.log('Battery optimization: Aggressive power saving mode');
      } else if (deviceState.batteryLevel !== undefined && deviceState.batteryLevel < 50) {
        adjustments.frameSkipInterval = Math.max(adjustments.frameSkipInterval || config.frameSkipInterval, 2);
        console.log('Battery optimization: Moderate power saving');
      }

      // Thermal management
      if (deviceState.thermalState === 'critical') {
        adjustments.modelComplexity = 0 as 0 | 1 | 2;
        adjustments.frameSkipInterval = 5;
        adjustments.imageWidth = 480;
        adjustments.imageHeight = 360;
        console.log('Thermal management: Critical - maximum power reduction');
      } else if (deviceState.thermalState === 'serious') {
        adjustments.modelComplexity = Math.min(1, adjustments.modelComplexity || config.modelComplexity) as 0 | 1 | 2;
        adjustments.frameSkipInterval = Math.max(3, adjustments.frameSkipInterval || config.frameSkipInterval);
        console.log('Thermal management: Serious - significant power reduction');
      } else if (deviceState.thermalState === 'fair') {
        adjustments.frameSkipInterval = Math.max(2, adjustments.frameSkipInterval || config.frameSkipInterval);
        console.log('Thermal management: Fair - moderate power reduction');
      }

      // Memory pressure management
      if (deviceState.memoryPressure === 'critical' || deviceState.memoryPressure === 'urgent') {
        adjustments.imageWidth = Math.min(480, adjustments.imageWidth || config.imageWidth);
        adjustments.imageHeight = Math.min(360, adjustments.imageHeight || config.imageHeight);
        adjustments.enableSegmentation = false;
        console.log('Memory management: Reducing memory usage due to pressure');
      }

      // Background mode optimization
      if (deviceState.backgroundMode) {
        adjustments.frameSkipInterval = Math.max(5, adjustments.frameSkipInterval || config.frameSkipInterval);
        adjustments.modelComplexity = Math.min(1, adjustments.modelComplexity || config.modelComplexity) as 0 | 1 | 2;
        console.log('Background mode: Reducing performance for background operation');
      }
    }

    return adjustments;
  }

  /**
   * Get optimal configuration for current device and performance state
   */
  public getOptimalConfigForState(
    exerciseType: string,
    basePreset: keyof typeof MediaPipePresets = 'balanced',
    performanceMetrics?: {
      avgProcessingTime: number;
      fps: number;
      successRate: number;
    },
    deviceState?: {
      batteryLevel?: number;
      thermalState?: 'normal' | 'fair' | 'serious' | 'critical';
      memoryPressure?: 'normal' | 'warning' | 'urgent' | 'critical';
      backgroundMode?: boolean;
    }
  ): MediaPipeConfig {
    let config = this.getOptimizedConfig(exerciseType, basePreset);
    
    if (performanceMetrics) {
      const adjustments = this.adaptQualitySettings(config, performanceMetrics, deviceState);
      config = { ...config, ...adjustments };
    }
    
    console.log('Optimal config generated', {
      exerciseType,
      basePreset,
      performanceMetrics: performanceMetrics ? {
        avgTime: performanceMetrics.avgProcessingTime + 'ms',
        fps: performanceMetrics.fps,
        success: (performanceMetrics.successRate * 100).toFixed(1) + '%'
      } : 'none',
      deviceState,
      finalConfig: {
        modelComplexity: config.modelComplexity,
        imageSize: `${config.imageWidth}x${config.imageHeight}`,
        frameSkip: config.frameSkipInterval,
        gpuEnabled: config.enableGpu
      }
    });
    
    return config;
  }
}

// Configuration Manager class to match test expectations
export class MediaPipeConfigManager {
  private static instance: MediaPipeConfigManager;
  private configCache = new Map<string, MediaPipeConfig>();
  private presetCache = new Map<string, MediaPipeConfig>();
  private readonly cacheMaxSize = 50;
  private readonly cacheTimeout = 300000; // 5 minutes

  public static getInstance(): MediaPipeConfigManager {
    if (!MediaPipeConfigManager.instance) {
      MediaPipeConfigManager.instance = new MediaPipeConfigManager();
    }
    return MediaPipeConfigManager.instance;
  }

  public validateConfig(config: Partial<MediaPipeConfig>): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (config === null || config === undefined) {
      return { isValid: false, errors: ['Configuration cannot be null or undefined'] };
    }

    // Model complexity validation
    if (config.modelComplexity !== undefined) {
      if (!Number.isInteger(config.modelComplexity) || config.modelComplexity < 0 || config.modelComplexity > 2) {
        errors.push('modelComplexity must be 0, 1, or 2');
      }
    }

    // Confidence validation
    if (config.minDetectionConfidence !== undefined) {
      if (typeof config.minDetectionConfidence !== 'number' || config.minDetectionConfidence < 0 || config.minDetectionConfidence > 1) {
        errors.push('minDetectionConfidence must be between 0 and 1');
      }
    }

    if (config.minTrackingConfidence !== undefined) {
      if (typeof config.minTrackingConfidence !== 'number' || config.minTrackingConfidence < 0 || config.minTrackingConfidence > 1) {
        errors.push('minTrackingConfidence must be between 0 and 1');
      }
    }

    // Image dimensions validation
    if (config.imageWidth !== undefined) {
      if (typeof config.imageWidth !== 'number' || config.imageWidth < 480 || config.imageWidth > 1920) {
        errors.push('imageWidth must be between 480 and 1920');
      }
    }

    if (config.imageHeight !== undefined) {
      if (typeof config.imageHeight !== 'number' || config.imageHeight < 360 || config.imageHeight > 1080) {
        errors.push('imageHeight must be between 360 and 1080');
      }
    }

    // Frame skip validation
    if (config.frameSkipInterval !== undefined) {
      if (typeof config.frameSkipInterval !== 'number' || config.frameSkipInterval < 1 || config.frameSkipInterval > 10) {
        errors.push('frameSkipInterval must be between 1 and 10');
      }
    }

    // Max poses validation
    if (config.maxNumPoses !== undefined) {
      if (typeof config.maxNumPoses !== 'number' || config.maxNumPoses < 1 || config.maxNumPoses > 10) {
        errors.push('maxNumPoses must be between 1 and 10');
      }
    }

    return { isValid: errors.length === 0, errors };
  }

  public processConfig(config: MediaPipeConfig): { success: true; data: MediaPipeConfig } | { success: false; error: string } {
    if (!config) {
      return { success: false, error: 'Configuration cannot be null' };
    }

    const validation = this.validateConfig(config);
    if (!validation.isValid) {
      return { success: false, error: `Invalid configuration: ${validation.errors.join(', ')}` };
    }

    const cacheKey = JSON.stringify(config);
    const cached = this.configCache.get(cacheKey);
    if (cached) {
      return { success: true, data: cached };
    }

    // Cache management
    if (this.configCache.size >= this.cacheMaxSize) {
      const firstKey = this.configCache.keys().next().value;
      this.configCache.delete(firstKey);
    }

    this.configCache.set(cacheKey, config);
    return { success: true, data: config };
  }

  public getPresetConfig(preset: 'performance' | 'balanced' | 'accuracy'): MediaPipeConfig {
    const cached = this.presetCache.get(preset);
    if (cached) {
      return cached;
    }

    const config = { ...MediaPipePresets[preset] };
    this.presetCache.set(preset, config);
    return config;
  }

  public getOptimizedConfig(
    config: MediaPipeConfig, 
    deviceState?: {
      batteryLevel?: number;
      thermalState?: 'normal' | 'fair' | 'serious' | 'critical';
      memoryPressure?: 'normal' | 'warning' | 'urgent' | 'critical';
      backgroundMode?: boolean;
    }
  ): MediaPipeConfig {
    if (!deviceState) {
      return config;
    }

    const optimized = { ...config };

    // Battery optimization
    if (deviceState.batteryLevel !== undefined && deviceState.batteryLevel < 20) {
      optimized.modelComplexity = 0;
      optimized.frameSkipInterval = Math.max(optimized.frameSkipInterval, 3);
      optimized.imageWidth = Math.min(optimized.imageWidth, 640);
      optimized.imageHeight = Math.min(optimized.imageHeight, 480);
    } else if (deviceState.batteryLevel !== undefined && deviceState.batteryLevel < 50) {
      optimized.frameSkipInterval = Math.max(optimized.frameSkipInterval, 2);
    }

    // Thermal optimization
    if (deviceState.thermalState === 'critical') {
      optimized.modelComplexity = 0;
      optimized.frameSkipInterval = 5;
      optimized.imageWidth = 480;
      optimized.imageHeight = 360;
    } else if (deviceState.thermalState === 'serious') {
      optimized.modelComplexity = Math.min(1, optimized.modelComplexity) as 0 | 1 | 2;
      optimized.frameSkipInterval = Math.max(3, optimized.frameSkipInterval);
    }

    // Memory pressure optimization
    if (deviceState.memoryPressure === 'critical' || deviceState.memoryPressure === 'urgent') {
      optimized.imageWidth = Math.min(480, optimized.imageWidth);
      optimized.imageHeight = Math.min(360, optimized.imageHeight);
      optimized.enableSegmentation = false;
    }

    return optimized;
  }
}

// Export singleton instance
export const mediaPipeOptimizer = MediaPipeOptimizer.getInstance();