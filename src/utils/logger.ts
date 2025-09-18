/**
 * Centralized logging utility for AI Home Training
 * Provides structured logging with different levels and context
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export interface LogContext {
  userId?: string;
  component?: string;
  action?: string;
  sessionId?: string;
  timestamp?: Date;
  keypoints?: number;
  confidence?: number;
  exerciseType?: string;
  repCount?: number;
  formScore?: number;
  phase?: string;
  results?: any;
  feature?: string;
  [key: string]: any;
}

class Logger {
  private logLevel: LogLevel = __DEV__ ? LogLevel.DEBUG : LogLevel.WARN;

  private formatMessage(level: LogLevel, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString();
    const levelStr = LogLevel[level];
    const contextStr = context ? ` [${JSON.stringify(context)}]` : '';
    
    return `[${timestamp}] ${levelStr}: ${message}${contextStr}`;
  }

  debug(message: string, context?: LogContext): void {
    if (this.logLevel <= LogLevel.DEBUG) {
      console.log(this.formatMessage(LogLevel.DEBUG, message, context));
    }
  }

  info(message: string, context?: LogContext): void {
    if (this.logLevel <= LogLevel.INFO) {
      console.info(this.formatMessage(LogLevel.INFO, message, context));
    }
  }

  warn(message: string, context?: LogContext): void {
    if (this.logLevel <= LogLevel.WARN) {
      console.warn(this.formatMessage(LogLevel.WARN, message, context));
    }
  }

  error(message: string, error?: Error, context?: LogContext): void {
    if (this.logLevel <= LogLevel.ERROR) {
      const errorMsg = error ? `${message} - ${error.message}` : message;
      const errorContext = error ? { ...context, stack: error.stack } : context;
      console.error(this.formatMessage(LogLevel.ERROR, errorMsg, errorContext));
    }
  }

  setLevel(level: LogLevel): void {
    this.logLevel = level;
  }
}

export const logger = new Logger();