/**
 * Performance utilities for React Native optimization
 * Provides memoization, debouncing, and performance monitoring
 */

import { useCallback, useMemo, useRef } from 'react';
import { logger } from './logger';

/**
 * Debounce function calls to improve performance
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

/**
 * Throttle function calls to limit execution frequency
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Memoize expensive calculations
 */
export function memoize<T extends (...args: any[]) => any>(
  fn: T,
  keyGenerator?: (...args: Parameters<T>) => string
): T {
  const cache = new Map<string, ReturnType<T>>();
  
  return ((...args: Parameters<T>): ReturnType<T> => {
    const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args);
    
    if (cache.has(key)) {
      return cache.get(key)!;
    }
    
    const result = fn(...args);
    cache.set(key, result);
    
    // Limit cache size to prevent memory leaks
    if (cache.size > 100) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
    }
    
    return result;
  }) as T;
}

/**
 * Performance monitoring hook
 */
export function usePerformanceMonitor(componentName: string) {
  const renderCount = useRef(0);
  const startTime = useRef(Date.now());

  renderCount.current += 1;

  const logPerformance = useCallback((action: string) => {
    const endTime = Date.now();
    const duration = endTime - startTime.current;
    
    logger.debug(`Performance: ${componentName}.${action}`, {
      component: componentName,
      action,
      duration: `${duration}ms`,
      renderCount: renderCount.current,
    });
  }, [componentName]);

  return { logPerformance };
}

/**
 * Optimized array comparison for dependency arrays
 */
export function useShallowMemo<T>(
  factory: () => T,
  deps: readonly unknown[]
): T {
  return useMemo(factory, deps);
}

/**
 * Debounced callback hook
 */
export function useDebouncedCallback<T extends (...args: any[]) => any>(
  callback: T,
  delay: number,
  deps: readonly unknown[]
): T {
  const debouncedCallback = useMemo(
    () => debounce(callback, delay),
    [callback, delay, ...deps]
  );

  return debouncedCallback as T;
}

/**
 * Memory-efficient list processing
 */
export function processInBatches<T, R>(
  items: T[],
  processor: (item: T) => R,
  batchSize: number = 10
): Promise<R[]> {
  return new Promise((resolve) => {
    const results: R[] = [];
    let currentIndex = 0;

    function processBatch() {
      const endIndex = Math.min(currentIndex + batchSize, items.length);
      
      for (let i = currentIndex; i < endIndex; i++) {
        results.push(processor(items[i]));
      }
      
      currentIndex = endIndex;
      
      if (currentIndex < items.length) {
        // Use setTimeout to prevent blocking the main thread
        setTimeout(processBatch, 0);
      } else {
        resolve(results);
      }
    }

    processBatch();
  });
}