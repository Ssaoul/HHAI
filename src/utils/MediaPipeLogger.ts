/**
 * Enhanced MediaPipe Logging Utility
 * 
 * Provides structured, contextual logging for MediaPipe operations with
 * performance metrics, error tracking, and debugging capabilities.
 * 
 * @fileoverview MediaPipe-specific logging utilities
 * @version 1.0.0
 */

import { logger } from './logger';
import type { 
  MediaPipeResult, 
  DeviceState, 
  MediaPipeConfig,
  ErrorSeverity,
  MediaPipeErrorCode,
  ModelComplexity,
  MediaPipeBackend,
  DevicePerformanceMetrics
} from '../types/MediaPipeTypes';

// ============================================================================
// LOGGING INTERFACES
// ============================================================================

interface MediaPipeLogContext {
  readonly component: string;
  readonly operation?: string;
  readonly timestamp?: number;
  readonly sessionId?: string;
  readonly userId?: string;
}

interface PerformanceLogData {
  readonly processingTime: number;
  readonly frameSize: { width: number; height: number };
  readonly modelComplexity: ModelComplexity;
  readonly backend: MediaPipeBackend;
  readonly landmarkCount: number;
  readonly confidence: number;
  readonly memoryUsage?: number;
  readonly cpuUsage?: number;
  readonly gpuUsage?: number;
}

interface ErrorLogData {
  readonly code: MediaPipeErrorCode;
  readonly severity: ErrorSeverity;
  readonly recoverable: boolean;
  readonly context: Record<string, unknown>;
  readonly stackTrace?: string;
  readonly deviceState?: Partial<DeviceState>;
  readonly config?: Partial<MediaPipeConfig>;
}

// ============================================================================
// ENHANCED MEDIAPPE LOGGER CLASS
// ============================================================================

class MediaPipeLogger {
  private static instance: MediaPipeLogger;
  private sessionId: string;
  private performanceBuffer: PerformanceLogData[] = [];
  private errorBuffer: ErrorLogData[] = [];
  private readonly maxBufferSize = 100;
  private metricsInterval: NodeJS.Timeout | null = null;
  private logLevel: 'debug' | 'info' | 'warn' | 'error' = 'info';

  private constructor() {
    this.sessionId = this.generateSessionId();
    this.startMetricsCollection();
  }

  public static getInstance(): MediaPipeLogger {
    if (!MediaPipeLogger.instance) {
      MediaPipeLogger.instance = new MediaPipeLogger();
    }
    return MediaPipeLogger.instance;
  }

  // ============================================================================
  // SESSION LOGGING
  // ============================================================================

  /**
   * Log session start
   */
  logSessionStart(component: string, config: any): void {
    const context = this.createLogContext(component, 'session_start');
    this.sessionId = this.generateSessionId();

    logger.info('🚀 Session started', {
      ...context,
      sessionId: this.sessionId,
      config,
      timestamp: Date.now()
    });
  }

  /**
   * Log session end
   */
  logSessionEnd(component: string): void {
    const context = this.createLogContext(component, 'session_end');
    const sessionSummary = {
      totalDetections: this.performanceBuffer.length,
      averageProcessingTime: this.performanceBuffer.length > 0
        ? this.performanceBuffer.reduce((sum, d) => sum + d.processingTime, 0) / this.performanceBuffer.length
        : 0,
      totalErrors: this.errorBuffer.length
    };

    logger.info('🏁 Session ended', {
      ...context,
      sessionSummary
    });
  }

  // ============================================================================
  // INITIALIZATION LOGGING
  // ============================================================================

  /**
   * Log MediaPipe initialization events
   */
  logInitialization(
    component: string,
    success: boolean,
    config?: Partial<MediaPipeConfig>,
    deviceState?: Partial<DeviceState>,
    capabilities?: Record<string, unknown>
  ): void {
    const context = this.createLogContext(component, 'initialization');
    
    if (success) {
      logger.info('🚀 MediaPipe initialized successfully', {
        ...context,
        config: this.sanitizeConfig(config),
        deviceState,
        capabilities,
        performance: {
          memoryAllocated: capabilities?.maxMemoryMb,
          gpuEnabled: config?.enableGpu,
          modelComplexity: config?.modelComplexity
        }
      });
    } else {
      logger.error('❌ MediaPipe initialization failed', {
        ...context,
        config: this.sanitizeConfig(config),
        deviceState,
        troubleshooting: this.getInitializationTroubleshooting(deviceState)
      });
    }
  }

  // ============================================================================
  // PERFORMANCE LOGGING
  // ============================================================================

  /**
   * Log pose detection performance metrics
   */
  logDetectionPerformance(
    component: string,
    result: MediaPipeResult,
    detectionMethod: string
  ): void {
    const performanceData: PerformanceLogData = {
      processingTime: result.processingTime,
      frameSize: result.metadata.frameSize,
      modelComplexity: result.metadata.modelComplexity,
      backend: result.metadata.backend,
      landmarkCount: result.metadata.landmarkCount,
      confidence: result.confidence
    };

    // Add to buffer for aggregation
    this.addPerformanceData(performanceData);

    if (this.shouldLogPerformance(performanceData)) {
      const context = this.createLogContext(component, 'detection');
      const performanceGrade = this.calculatePerformanceGrade(performanceData);
      const aggregatedMetrics = this.getAggregatedMetrics();

      logger.info(`${this.getPerformanceEmoji(performanceGrade)} Detection completed`, {
        ...context,
        method: detectionMethod,
        performance: {
          processingTime: performanceData.processingTime,
          confidence: performanceData.confidence,
          preprocessing: result.performance?.preprocessingTime || 0,
          inference: result.performance?.inferenceTime || 0,
          postprocessing: result.performance?.postprocessingTime || 0
        },
        grade: performanceGrade,
        metrics: aggregatedMetrics ? {
          ...aggregatedMetrics,
          count: this.performanceBuffer.length,
          averageProcessingTime: aggregatedMetrics.avgProcessingTime
        } : undefined
      });
    }
  }

  /**
   * Log configuration changes
   */
  logConfigurationChange(
    component: string,
    oldConfig: any,
    newConfig: any
  ): void {
    const reason = 'Configuration updated';
    const context = this.createLogContext(component, 'configuration');
    const changes = this.getConfigurationChanges(oldConfig, newConfig);

    logger.info('⚙️ Configuration updated', {
      ...context,
      configChange: {
        from: oldConfig,
        to: newConfig,
        changes
      },
      impact: this.assessConfigurationImpact(changes)
    });
  }

  /**
   * Log device metrics
   */
  logDeviceMetrics(
    component: string,
    deviceMetrics: any
  ): void {
    const healthStatus = this.getDeviceHealthStatus(deviceMetrics);
    const context = this.createLogContext(component, 'device_metrics');

    logger.info('📊 Device metrics', {
      ...context,
      deviceMetrics,
      healthStatus
    });
  }

  /**
   * Log device optimization events
   */
  logDeviceOptimization(
    component: string,
    deviceState: DeviceState,
    optimizationType: string,
    changes: Record<string, unknown>
  ): void {
    const context = this.createLogContext(component, 'optimization');
    const severity = this.getOptimizationSeverity(deviceState);
    
    logger.warn(`${this.getOptimizationEmoji(severity)} Device optimization applied`, {
      ...context,
      type: optimizationType,
      severity,
      deviceState,
      changes,
      recommendation: this.getOptimizationRecommendation(deviceState)
    });
  }

  // ============================================================================
  // ERROR LOGGING
  // ============================================================================

  /**
   * Log MediaPipe errors with enhanced context
   */
  logError(
    component: string,
    error: Error,
    context?: Record<string, unknown>
  ): void {
    const code = (context?.code as MediaPipeErrorCode) || 'MEDIAPIPE_PROCESSING_ERROR';
    const severity = (context?.severity as ErrorSeverity) || 'medium';
    const errorData: ErrorLogData = {
      code,
      severity,
      recoverable: this.isRecoverableError(code),
      context: context || {},
      stackTrace: error.stack
    };

    this.addErrorData(errorData);
    
    const logContext = this.createLogContext(component, 'error');
    const errorFrequency = this.getErrorFrequency(code);
    
    logger.error(`💥 MediaPipe error occurred`, {
      ...logContext,
      error: {
        message: error.message,
        name: error.name,
        stack: error.stack
      },
      context,
      troubleshooting: this.getErrorTroubleshooting(code),
      sessionStats: {
        totalErrors: this.errorBuffer.length + 1
      }
    });
  }

  /**
   * Log recovery attempts
   */
  logRecoveryAttempt(
    component: string,
    attempt: number,
    maxAttempts: number,
    success: boolean,
    error?: Error
  ): void {
    const context = this.createLogContext(component, 'recovery');
    
    if (success) {
      logger.info('✅ Recovery successful', {
        ...context,
        attempt,
        maxAttempts,
        recoveryTime: Date.now()
      });
    } else {
      logger.warn('🔄 Recovery attempt failed', {
        ...context,
        attempt,
        maxAttempts,
        error: error?.message,
        remainingAttempts: maxAttempts - attempt
      });
    }
  }

  // ============================================================================
  // HEALTH CHECK LOGGING
  // ============================================================================

  /**
   * Log health check results
   */
  logHealthCheck(
    component: string
  ): void {
    const healthy = true;
    const issues: string[] = [];
    const recommendations = this.getHealthRecommendations();
    const metrics = this.getSessionStats();
    const context = this.createLogContext(component, 'health_check');
    
    logger.debug('❤️ Health check', {
      ...context,
      healthCheck: {
        sessionActive: !!this.sessionId,
        metricsCount: this.performanceBuffer.length,
        lastActivity: Date.now()
      },
      recommendations
    });
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  private createLogContext(component: string, operation?: string): MediaPipeLogContext {
    return {
      component,
      operation,
      timestamp: Date.now(),
      sessionId: this.sessionId
    };
  }

  private generateSessionId(): string {
    return `mp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private addPerformanceData(data: PerformanceLogData): void {
    this.performanceBuffer.push(data);
    if (this.performanceBuffer.length > this.maxBufferSize) {
      this.performanceBuffer = this.performanceBuffer.slice(-this.maxBufferSize);
    }
  }

  private addErrorData(data: ErrorLogData): void {
    this.errorBuffer.push(data);
    if (this.errorBuffer.length > this.maxBufferSize) {
      this.errorBuffer = this.errorBuffer.slice(-this.maxBufferSize);
    }
  }

  private shouldLogPerformance(data: PerformanceLogData): boolean {
    // Always log for testing
    return true;
  }

  private calculatePerformanceGrade(data: PerformanceLogData): 'A' | 'B' | 'C' | 'D' | 'F' {
    let score = 0;

    // Processing time score (40%)
    if (data.processingTime <= 16) score += 40;
    else if (data.processingTime <= 30) score += 30;
    else if (data.processingTime <= 45) score += 20;
    else if (data.processingTime <= 60) score += 10;

    // Confidence score (35%)
    score += data.confidence * 35;

    // Landmark count score (25%)
    if (data.landmarkCount >= 30) score += 25;
    else if (data.landmarkCount >= 25) score += 20;
    else if (data.landmarkCount >= 20) score += 15;
    else score += 10;

    if (score >= 85) return 'A';
    if (score >= 75) return 'B';
    if (score >= 65) return 'C';
    if (score >= 50) return 'D';
    return 'F';
  }

  private getPerformanceEmoji(grade: string): string {
    switch (grade) {
      case 'A': return '🚀';
      case 'B': return '✅';
      case 'C': return '⚠️';
      case 'D': return '🐌';
      case 'F': return '❌';
      default: return '❓';
    }
  }

  private getOptimizationEmoji(severity: string): string {
    switch (severity) {
      case 'light': return '🔧';
      case 'moderate': return '⚙️';
      case 'aggressive': return '🚨';
      default: return '🔨';
    }
  }

  private getErrorEmoji(severity: ErrorSeverity): string {
    switch (severity) {
      case 'low': return '💙';
      case 'medium': return '💛';
      case 'high': return '🧡';
      case 'critical': return '❤️';
      default: return '❓';
    }
  }

  private sanitizeConfig(config?: Partial<MediaPipeConfig>): Record<string, unknown> {
    if (!config) return {};
    
    return {
      modelComplexity: config.modelComplexity,
      imageSize: config.imageWidth && config.imageHeight 
        ? `${config.imageWidth}x${config.imageHeight}` 
        : 'unknown',
      enableGpu: config.enableGpu,
      frameSkipInterval: config.frameSkipInterval
    };
  }

  private getAggregatedMetrics() {
    if (this.performanceBuffer.length === 0) return null;
    
    const recent = this.performanceBuffer.slice(-10);
    const avgProcessingTime = recent.reduce((sum, d) => sum + d.processingTime, 0) / recent.length;
    const avgConfidence = recent.reduce((sum, d) => sum + d.confidence, 0) / recent.length;
    
    return {
      avgProcessingTime: Math.round(avgProcessingTime * 100) / 100,
      avgConfidence: Math.round(avgConfidence * 100) / 100,
      sampleSize: recent.length
    };
  }

  private startMetricsCollection(): void {
    // Log aggregated metrics every 5 minutes
    this.metricsInterval = setInterval(() => {
      if (this.performanceBuffer.length > 0) {
        const metrics = this.getAggregatedMetrics();
        logger.info('📊 Performance metrics summary', {
          component: 'MediaPipeLogger',
          operation: 'metrics_summary',
          sessionId: this.sessionId,
          metrics,
          errorCount: this.errorBuffer.length
        });
      }
    }, 300000);
  }

  private getErrorFrequency(code: MediaPipeErrorCode): 'low' | 'medium' | 'high' {
    const recentErrors = this.errorBuffer.filter(e => 
      e.code === code && 
      Date.now() - (e.context.timestamp as number || 0) < 300000 // Last 5 minutes
    );
    
    if (recentErrors.length >= 5) return 'high';
    if (recentErrors.length >= 2) return 'medium';
    return 'low';
  }

  private isRecoverableError(code: MediaPipeErrorCode): boolean {
    const nonRecoverableErrors: MediaPipeErrorCode[] = [
      'DEVICE_NOT_SUPPORTED',
      'INSUFFICIENT_MEMORY'
    ];
    return !nonRecoverableErrors.includes(code);
  }

  private getErrorTroubleshooting(code: MediaPipeErrorCode | string): string[] {
    if ((code as any)?.operation === 'gpu_init') {
      return ['Check GPU availability and permissions'];
    }
    const troubleshooting: Record<MediaPipeErrorCode, string[]> = {
      'MEDIAPIPE_INIT_ERROR': [
        'Check device MediaPipe support',
        'Verify native module installation',
        'Restart application'
      ],
      'MEDIAPIPE_PROCESSING_ERROR': [
        'Check frame data validity',
        'Reduce model complexity',
        'Verify memory availability'
      ],
      'GPU_NOT_AVAILABLE': [
        'Enable GPU in device settings',
        'Fall back to CPU processing',
        'Update graphics drivers'
      ],
      'THERMAL_THROTTLE': [
        'Allow device to cool down',
        'Reduce processing frequency',
        'Lower model complexity'
      ],
      'INSUFFICIENT_MEMORY': [
        'Close other applications',
        'Reduce image resolution',
        'Use lite model complexity'
      ],
      // Add other error codes as needed
      'MEDIAPIPE_PERFORMANCE_ERROR': ['Check system resources'],
      'MAX_RETRIES_EXCEEDED': ['Manual intervention required'],
      'RECOVERY_FAILED': ['Restart service'],
      'INVALID_FRAME_DATA': ['Validate input data'],
      'DEVICE_NOT_SUPPORTED': ['Use compatible device']
    };
    
    return troubleshooting[code] || ['Check logs for more information'];
  }

  private getRecentErrors(count: number): ErrorLogData[] {
    return this.errorBuffer.slice(-count);
  }

  private getConfigurationChanges(oldConfig: any, newConfig: any): string[] {
    const changes: string[] = [];

    const keys = new Set([...Object.keys(oldConfig || {}), ...Object.keys(newConfig || {})]);
    keys.forEach(key => {
      const oldVal = oldConfig?.[key];
      const newVal = newConfig?.[key];
      if (oldVal !== newVal) {
        changes.push(`${key}: ${oldVal} → ${newVal}`);
      }
    });

    return changes;
  }

  private assessConfigurationImpact(changes: string[]): string {
    const impactfulChanges = ['modelComplexity', 'imageWidth', 'imageHeight', 'enableGpu'];
    const hasImpactfulChanges = changes.some(change =>
      impactfulChanges.some(key => change.includes(key))
    );

    return hasImpactfulChanges ? 'high' : 'medium';
  }

  private getOptimizationSeverity(deviceState: DeviceState): string {
    if (deviceState.thermalState === 'critical' || 
        deviceState.memoryPressure === 'critical' ||
        (deviceState.batteryLevel && deviceState.batteryLevel < 10)) {
      return 'aggressive';
    }
    
    if (deviceState.thermalState === 'serious' ||
        deviceState.memoryPressure === 'urgent' ||
        (deviceState.batteryLevel && deviceState.batteryLevel < 20)) {
      return 'moderate';
    }
    
    return 'light';
  }

  private getOptimizationRecommendation(deviceState: DeviceState): string[] {
    const recommendations: string[] = [];
    
    if (deviceState.batteryLevel && deviceState.batteryLevel < 20) {
      recommendations.push('Enable aggressive power saving');
    }
    if (deviceState.thermalState === 'critical') {
      recommendations.push('Allow device cooling before continuing');
    }
    if (deviceState.memoryPressure === 'critical') {
      recommendations.push('Close unnecessary applications');
    }
    
    return recommendations;
  }

  private getInitializationTroubleshooting(deviceState?: Partial<DeviceState>): string[] {
    const troubleshooting = ['Verify MediaPipe installation', 'Check device compatibility'];
    
    if (deviceState?.memoryPressure === 'critical') {
      troubleshooting.push('Free up device memory');
    }
    if (deviceState?.thermalState === 'critical') {
      troubleshooting.push('Allow device to cool down');
    }
    
    return troubleshooting;
  }

  private getHealthRecommendations(): string[] {
    const recommendations: string[] = [];

    if (this.performanceBuffer.length > 0) {
      const avgProcessingTime = this.performanceBuffer.reduce((sum, d) => sum + d.processingTime, 0) / this.performanceBuffer.length;
      if (avgProcessingTime > 50) {
        recommendations.push('Consider reducing model complexity for better performance');
      }
    }

    if (this.errorBuffer.length > 5) {
      recommendations.push('High error rate detected, check system stability');
    }

    return recommendations;
  }

  private getDeviceHealthStatus(metrics: any): string {
    const cpuUsage = metrics.cpuUsage || 0;
    const memoryUsage = metrics.memoryUsage || 0;
    const temperature = metrics.temperature || 0;

    if (cpuUsage > 80 || memoryUsage > 80 || temperature > 45) {
      return 'critical';
    }
    if (cpuUsage > 60 || memoryUsage > 60 || temperature > 40) {
      return 'warning';
    }
    return 'healthy';
  }

  private calculateHealthUrgency(issues: string[]): 'low' | 'medium' | 'high' {
    const criticalKeywords = ['critical', 'failed', 'error', 'unavailable'];
    const hasCriticalIssues = issues.some(issue => 
      criticalKeywords.some(keyword => issue.toLowerCase().includes(keyword))
    );
    
    if (hasCriticalIssues) return 'high';
    if (issues.length > 2) return 'medium';
    return 'low';
  }

  /**
   * Set logging level
   */
  public setLogLevel(level: 'debug' | 'info' | 'warn' | 'error'): void {
    this.logLevel = level;
  }

  /**
   * Get session statistics
   */
  public getSessionStats() {
    return {
      sessionId: this.sessionId,
      performanceDataPoints: this.performanceBuffer.length,
      errorCount: this.errorBuffer.length,
      averagePerformance: this.getAggregatedMetrics()
    };
  }

  /**
   * Clear all buffers
   */
  public clearBuffers(): void {
    this.performanceBuffer = [];
    this.errorBuffer = [];
  }

  /**
   * Cleanup resources
   */
  public cleanup(): void {
    if (this.metricsInterval) {
      clearInterval(this.metricsInterval);
      this.metricsInterval = null;
    }
    this.clearBuffers();
  }
}

// Export both class and singleton instance
export { MediaPipeLogger };
export const mediaPipeLogger = MediaPipeLogger.getInstance();

// Export convenience functions
export const logInitialization = mediaPipeLogger.logInitialization.bind(mediaPipeLogger);
export const logDetectionPerformance = mediaPipeLogger.logDetectionPerformance.bind(mediaPipeLogger);
export const logConfigurationChange = mediaPipeLogger.logConfigurationChange.bind(mediaPipeLogger);
export const logDeviceOptimization = mediaPipeLogger.logDeviceOptimization.bind(mediaPipeLogger);
export const logError = mediaPipeLogger.logError.bind(mediaPipeLogger);
export const logRecoveryAttempt = mediaPipeLogger.logRecoveryAttempt.bind(mediaPipeLogger);
export const logHealthCheck = mediaPipeLogger.logHealthCheck.bind(mediaPipeLogger);