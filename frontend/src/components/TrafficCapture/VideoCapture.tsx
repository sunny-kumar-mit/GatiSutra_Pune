/**
 * VideoCapture Component
 * Manages camera access and displays live video stream
 */

import React, { useState, useCallback, useEffect } from 'react';
import { useVideoCapture } from '@/hooks/useVideoCapture';
import { AlertCircle, Camera, CameraOff } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export interface VideoCaptureProps {
  onFrame?: (blob: Blob) => void;
  autoCapture?: boolean;
  autoStart?: boolean;
  frameRate?: number;
  width?: number;
  height?: number;
  quality?: number;
  className?: string;
  showControls?: boolean;
}

/**
 * Video capture component with live preview
 */
export const VideoCapture: React.FC<VideoCaptureProps> = ({
  onFrame,
  autoCapture = false,
  autoStart = false,
  frameRate = 1,
  width = 640,
  height = 480,
  quality = 0.8,
  className = '',
  showControls = true,
}) => {
  const {
    videoRef,
    canvasRef,
    isLoading,
    error,
    isStreaming,
    startCapture,
    stopCapture,
    captureFrame,
  } = useVideoCapture({
    frameRate,
    width,
    height,
    quality,
  });

  const [isCapturing, setIsCapturing] = useState(false);
  const captureIntervalRef = React.useRef<NodeJS.Timeout | null>(null);

  /**
   * Handle capture frame and send to parent
   */
  const handleCaptureFrame = useCallback(async () => {
    const blob = await captureFrame();
    if (blob && onFrame) {
      onFrame(blob);
    }
  }, [captureFrame, onFrame]);

  /**
   * Start auto-capture at specified frame rate
   */
  const startAutoCapture = useCallback(() => {
    if (!isStreaming) return;

    if (captureIntervalRef.current) {
      clearInterval(captureIntervalRef.current);
    }

    setIsCapturing(true);
    const interval = Math.max(100, 1000 / frameRate); // Minimum 100ms

    captureIntervalRef.current = setInterval(() => {
      handleCaptureFrame();
    }, interval);
  }, [isStreaming, frameRate, handleCaptureFrame]);

  /**
   * Stop auto-capture
   */
  const stopAutoCapture = useCallback(() => {
    if (captureIntervalRef.current) {
      clearInterval(captureIntervalRef.current);
      captureIntervalRef.current = null;
    }
    setIsCapturing(false);
  }, []);

  /**
   * Toggle video streaming
   */
  const toggleStreaming = useCallback(async () => {
    if (isStreaming) {
      stopAutoCapture();
      stopCapture();
    } else {
      try {
        await startCapture();
      } catch (err) {
        console.error('Failed to start capture:', err);
      }
    }
  }, [isStreaming, startCapture, stopCapture, stopAutoCapture]);

  /**
   * Auto-start video on mount if autoStart is true
   */
  useEffect(() => {
    if (autoStart && !isStreaming && !isLoading) {
      startCapture().catch((err) => {
        console.error('Failed to auto-start camera:', err);
      });
    }
  }, [autoStart, isStreaming, isLoading, startCapture]);

  /**
   * Auto-start capture if autoCapture is true
   */
  useEffect(() => {
    if (autoCapture && isStreaming) {
      startAutoCapture();
    } else {
      stopAutoCapture();
    }

    return () => {
      stopAutoCapture();
    };
  }, [autoCapture, isStreaming, frameRate, startAutoCapture, stopAutoCapture]);

  const errorMessage =
    error instanceof DOMException
      ? error.message
      : error?.message || 'Unknown error';

  return (
    <div className={`w-full space-y-4 ${className}`}>
      {/* Video Preview */}
      <div className="relative w-full rounded-lg overflow-hidden bg-black">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-auto aspect-video object-cover"
          style={{ display: isStreaming ? 'block' : 'none' }}
        />
        {!isStreaming && (
          <div className="w-full aspect-video bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
            <div className="text-center text-slate-400">
              <Camera className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-sm">Camera not active</p>
            </div>
          </div>
        )}
        {isLoading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="text-white text-sm">Initializing camera...</div>
          </div>
        )}
      </div>

      {/* Hidden Canvas for Frame Capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      {/* Status Information */}
      <div className="grid grid-cols-3 gap-2 text-sm text-slate-500">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${
              isStreaming ? 'bg-green-500' : 'bg-red-500'
            }`}
          />
          <span>{isStreaming ? 'Streaming' : 'Stopped'}</span>
        </div>
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4" />
          <span>{frameRate} FPS</span>
        </div>
        <div className="text-right">
          {isCapturing ? (
            <span className="text-blue-500 font-medium">Capturing</span>
          ) : (
            <span>Idle</span>
          )}
        </div>
      </div>

      {/* Control Buttons */}
      {showControls && (
      <div className="flex gap-2">
        <Button
          onClick={toggleStreaming}
          disabled={isLoading}
          variant={isStreaming ? 'destructive' : 'default'}
          className="flex-1"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
              Initializing...
            </>
          ) : isStreaming ? (
            <>
              <CameraOff className="w-4 h-4 mr-2" />
              Stop Camera
            </>
          ) : (
            <>
              <Camera className="w-4 h-4 mr-2" />
              Start Camera
            </>
          )}
        </Button>

        {isStreaming && !autoCapture && (
          <Button
            onClick={handleCaptureFrame}
            variant="secondary"
            className="flex-1"
          >
            <Camera className="w-4 h-4 mr-2" />
            Capture Now
          </Button>
        )}

      </div>
      )}

      {/* Info Text */}
      <div className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-900 p-3 rounded">
        {autoCapture && isCapturing ? (
          <p>📹 Automatically detecting and counting vehicles at {frameRate} FPS</p>
        ) : autoCapture && isStreaming ? (
          <p>📹 Automatic vehicle detection is getting ready for the live stream</p>
        ) : (
          <p>💡 Start the camera to begin live vehicle detection</p>
        )}
      </div>
    </div>
  );
};
