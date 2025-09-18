/**
 * Custom hooks for async operations and data fetching
 */

import { useCallback, useEffect, useState } from 'react';
import { logger } from '../utils/logger';

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
}

/**
 * Hook for handling async operations with loading states
 */
export function useAsync<T>(
  asyncFunction: () => Promise<T>,
  dependencies: readonly unknown[] = []
): AsyncState<T> & { refetch: () => Promise<void> } {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: null,
  });

  const execute = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const data = await asyncFunction();
      setState({ data, loading: false, error: null });
    } catch (error) {
      const errorObj = error instanceof Error ? error : new Error(String(error));
      setState({ data: null, loading: false, error: errorObj });
      logger.error('Async operation failed', errorObj);
    }
  }, [asyncFunction]);

  useEffect(() => {
    execute();
  }, [execute, ...dependencies]);

  return {
    ...state,
    refetch: execute,
  };
}

/**
 * Hook for debounced async operations (useful for search)
 */
export function useDebouncedAsync<T>(
  asyncFunction: (query: string) => Promise<T>,
  delay: number = 300
): {
  data: T | null;
  loading: boolean;
  error: Error | null;
  search: (query: string) => void;
} {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: false,
    error: null,
  });

  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null);

  const search = useCallback((query: string) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    if (!query.trim()) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    setState(prev => ({ ...prev, loading: true, error: null }));

    const newTimeoutId = setTimeout(async () => {
      try {
        const data = await asyncFunction(query);
        setState({ data, loading: false, error: null });
      } catch (error) {
        const errorObj = error instanceof Error ? error : new Error(String(error));
        setState({ data: null, loading: false, error: errorObj });
        logger.error('Debounced async operation failed', errorObj);
      }
    }, delay);

    setTimeoutId(newTimeoutId);
  }, [asyncFunction, delay, timeoutId]);

  useEffect(() => {
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [timeoutId]);

  return {
    ...state,
    search,
  };
}