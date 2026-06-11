/**
 * useTrafficAnalysis Hook
 * Manages communication with backend for frame processing
 */

import { useCallback, useRef, useEffect, useState } from 'react';
import {
  trafficApi,
  trafficWs,
  TrafficAnalysisResult,
} from '@/services/trafficApi';

export interface UseTrafficAnalysisOptions {
  frameInterval?: number; // Milliseconds between frame sends (default: 1000)
  autoProcess?: boolean; // Auto-process frames if true
  transport?: 'rest' | 'websocket';
}

export interface UseTrafficAnalysisReturn {
  analysis: TrafficAnalysisResult | null;
  isProcessing: boolean;
  error: Error | null;
  isHealthy: boolean;
  processedFrames: number;
  lastUpdated: Date | null;
  processFrame: (frameBlob: Blob) => Promise<TrafficAnalysisResult | null>;
  startAutoProcess: (frameGenerator: () => Promise<Blob | null>) => void;
  stopAutoProcess: () => void;
  retryLastFrame: () => Promise<void>;
}

/**
 * Hook for managing traffic frame analysis
 */
export function useTrafficAnalysis(
  options: UseTrafficAnalysisOptions = {}
): UseTrafficAnalysisReturn {
  const {
    frameInterval = 1000,
    autoProcess = false,
    transport = 'rest',
  } = options;

  const [analysis, setAnalysis] = useState<TrafficAnalysisResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isHealthy, setIsHealthy] = useState(false);
  const [processedFrames, setProcessedFrames] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const lastFrameRef = useRef<Blob | null>(null);
  const autoProcessIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const processingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isProcessingRef = useRef(false);
  const pendingResolveRef = useRef<
    ((value: TrafficAnalysisResult | null) => void) | null
  >(null);
  const pendingRejectRef = useRef<((reason?: unknown) => void) | null>(null);

  const blobToBase64 = useCallback(async (frameBlob: Blob): Promise<string> => {
    const buffer = await frameBlob.arrayBuffer();
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;

    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode(...chunk);
    }

    return btoa(binary);
  }, []);

  /**
   * Check backend health on mount
   */
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const health = await trafficApi.healthCheck();
        setIsHealthy(health.model_loaded);
      } catch (err) {
        console.warn('Backend health check failed:', err);
        setIsHealthy(false);
      }
    };

    checkHealth();
    const healthCheckInterval = setInterval(checkHealth, 30000); // Check every 30s

    return () => clearInterval(healthCheckInterval);
  }, []);

  useEffect(() => {
    if (transport !== 'websocket') {
      return;
    }

    let isMounted = true;

    const handleSuccess = (payload: {
      result: TrafficAnalysisResult;
    }) => {
      if (!isMounted) {
        return;
      }

      setAnalysis(payload.result);
      setProcessedFrames((prev) => prev + 1);
      setLastUpdated(new Date());
      setError(null);
      setIsProcessing(false);
      isProcessingRef.current = false;
      pendingResolveRef.current?.(payload.result);
      pendingResolveRef.current = null;
      pendingRejectRef.current = null;
    };

    const handleError = (payload: { message?: string }) => {
      if (!isMounted) {
        return;
      }

      const errorObj = new Error(
        payload.message || 'Failed to process frame over WebSocket'
      );
      setError(errorObj);
      setIsProcessing(false);
      isProcessingRef.current = false;
      pendingRejectRef.current?.(errorObj);
      pendingResolveRef.current = null;
      pendingRejectRef.current = null;
    };

    trafficWs.onMessage('success', handleSuccess);
    trafficWs.onMessage('error', handleError);

    trafficWs.connect().catch((err) => {
      if (!isMounted) {
        return;
      }

      const errorObj =
        err instanceof Error ? err : new Error('WebSocket connection failed');
      setError(errorObj);
    });

    return () => {
      isMounted = false;
      trafficWs.disconnect();
      pendingResolveRef.current = null;
      pendingRejectRef.current = null;
    };
  }, [transport]);

  /**
   * Process a single frame
   */
  const processFrame = useCallback(
    async (frameBlob: Blob): Promise<TrafficAnalysisResult | null> => {
      if (isProcessingRef.current) {
        console.warn('Already processing a frame');
        return null;
      }

      isProcessingRef.current = true;
      setIsProcessing(true);
      setError(null);
      lastFrameRef.current = frameBlob;

      try {
        let result: TrafficAnalysisResult;

        if (transport === 'websocket') {
          if (!trafficWs.isConnected()) {
            throw new Error('Live stream is not connected to the backend');
          }

          const frameData = await blobToBase64(frameBlob);
          result = await new Promise<TrafficAnalysisResult>((resolve, reject) => {
            pendingResolveRef.current = (value) => resolve(value as TrafficAnalysisResult);
            pendingRejectRef.current = reject;
            trafficWs.sendFrame(frameData).catch(reject);
          });
        } else {
          result = await trafficApi.processFrame(frameBlob, 30000);
        }

        setAnalysis(result);
        if (transport === 'rest') {
          setProcessedFrames((prev) => prev + 1);
          setLastUpdated(new Date());
        }
        return result;
      } catch (err) {
        const errorMsg =
          err instanceof Error ? err.message : 'Failed to process frame';
        const errorObj = new Error(errorMsg);
        setError(errorObj);
        return null;
      } finally {
        isProcessingRef.current = false;
        setIsProcessing(false);

        // Clear timeout if it exists
        if (processingTimeoutRef.current) {
          clearTimeout(processingTimeoutRef.current);
        }
      }
    },
    [blobToBase64, transport]
  );

  /**
   * Start auto-processing frames
   */
  const startAutoProcess = useCallback(
    (frameGenerator: () => Promise<Blob | null>) => {
      stopAutoProcess(); // Clear any existing interval

      autoProcessIntervalRef.current = setInterval(async () => {
        if (!isProcessingRef.current) {
          try {
            const frameBlob = await frameGenerator();
            if (frameBlob) {
              await processFrame(frameBlob);
            }
          } catch (err) {
            console.error('Auto-processing error:', err);
          }
        }
      }, frameInterval);
    },
    [frameInterval, processFrame]
  );

  /**
   * Stop auto-processing
   */
  const stopAutoProcess = useCallback(() => {
    if (autoProcessIntervalRef.current) {
      clearInterval(autoProcessIntervalRef.current);
      autoProcessIntervalRef.current = null;
    }
  }, []);

  /**
   * Retry last frame
   */
  const retryLastFrame = useCallback(async () => {
    if (lastFrameRef.current) {
      await processFrame(lastFrameRef.current);
    } else {
      setError(new Error('No previous frame to retry'));
    }
  }, [processFrame]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      stopAutoProcess();
      if (processingTimeoutRef.current) {
        clearTimeout(processingTimeoutRef.current);
      }
    };
  }, [stopAutoProcess]);

  return {
    analysis,
    isProcessing,
    error,
    isHealthy,
    processedFrames,
    lastUpdated,
    processFrame,
    startAutoProcess,
    stopAutoProcess,
    retryLastFrame,
  };
}
