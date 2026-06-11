/**
 * useVideoCapture Hook
 * Manages webcam stream capture and frame extraction
 */

import { useRef, useCallback, useEffect, useState } from 'react';

export interface UseVideoCaptureOptions {
  frameRate?: number; // Frames per second (default: 1)
  width?: number; // Canvas width (default: 640)
  height?: number; // Canvas height (default: 480)
  quality?: number; // JPEG quality 0-1 (default: 0.8)
}

export interface UseVideoCaptureReturn {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isLoading: boolean;
  error: Error | null;
  isStreaming: boolean;
  startCapture: () => Promise<void>;
  stopCapture: () => void;
  captureFrame: () => Promise<Blob | null>;
}

/**
 * Hook for managing video capture from user device
 */
export function useVideoCapture(
  options: UseVideoCaptureOptions = {}
): UseVideoCaptureReturn {
  const {
    frameRate = 1,
    width = 640,
    height = 480,
    quality = 0.8,
  } = options;

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  /**
   * Start video capture from user device
   */
  const startCapture = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Request camera access
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: width },
          height: { ideal: height },
          facingMode: 'environment', // Back camera on mobile
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;

        // Wait for video to be ready
        return new Promise<void>((resolve, reject) => {
          const handleLoadedMetadata = () => {
            videoRef.current?.removeEventListener(
              'loadedmetadata',
              handleLoadedMetadata
            );
            setIsStreaming(true);
            setIsLoading(false);
            resolve();
          };

          const handleError = (err: Event) => {
            videoRef.current?.removeEventListener('error', handleError);
            setError(new Error('Failed to load video stream'));
            setIsLoading(false);
            reject(err);
          };

          videoRef.current?.addEventListener(
            'loadedmetadata',
            handleLoadedMetadata
          );
          videoRef.current?.addEventListener('error', handleError);

          // Timeout after 10 seconds
          setTimeout(() => {
            reject(new Error('Video capture timeout'));
          }, 10000);
        });
      }
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : 'Failed to access camera';
      setError(new Error(errorMsg));
      setIsLoading(false);

      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError') {
          setError(new Error('Camera access denied by user'));
        } else if (err.name === 'NotFoundError') {
          setError(new Error('No camera device found'));
        }
      }

      throw err;
    }
  }, [width, height]);

  /**
   * Stop video capture
   */
  const stopCapture = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsStreaming(false);
  }, []);

  /**
   * Capture current video frame as Blob
   */
  const captureFrame = useCallback(async (): Promise<Blob | null> => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !isStreaming) {
      console.warn('Video not ready for capture');
      return null;
    }

    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not get canvas context');
      }

      // Set canvas size to match viewport
      const { videoWidth, videoHeight } = video;
      canvas.width = videoWidth;
      canvas.height = videoHeight;

      // Draw current video frame
      ctx.drawImage(video, 0, 0, videoWidth, videoHeight);

      // Convert to Blob
      return new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => {
          resolve(blob);
        }, 'image/jpeg', quality);
      });
    } catch (err) {
      console.error('Failed to capture frame:', err);
      return null;
    }
  }, [isStreaming, quality]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      stopCapture();
    };
  }, [stopCapture]);

  return {
    videoRef,
    canvasRef,
    isLoading,
    error,
    isStreaming,
    startCapture,
    stopCapture,
    captureFrame,
  };
}
