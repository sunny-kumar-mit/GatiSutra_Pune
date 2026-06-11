/**
 * LiveTrafficStream Page
 * Real-time traffic analysis using webcam streams
 */

import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Zap,
  Info,
  AlertTriangle,
  Settings,
  Activity,
  Car,
  TimerReset,
} from 'lucide-react';
import { useTrafficAnalysis } from '@/hooks/useTrafficAnalysis';
import { VideoCapture } from '@/components/TrafficCapture';
import { TrafficAnalysisPanel } from '@/components/TrafficCapture';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const LiveTrafficStream: React.FC = () => {
  // Video Capture
  const [frameRate, setFrameRate] = useState(1); // 1 FPS
  const [quality, setQuality] = useState(0.8);

  // Traffic Analysis
  const {
    analysis,
    isProcessing,
    error,
    isHealthy,
    processedFrames,
    lastUpdated,
    processFrame,
    retryLastFrame,
  } =
    useTrafficAnalysis({
      frameInterval: 1000 / frameRate,
      transport: 'websocket',
    });

  const liveVehicleCount = Math.round(
    analysis?.smoothed_vehicle_count ?? analysis?.vehicle_count ?? 0
  );
  const liveDensity = analysis?.traffic_density ?? 'waiting';
  const liveSignalTime = analysis?.green_signal_time ?? 0;

  // Process frame handler
  const handleFrame = useCallback(
    async (frameBlob: Blob) => {
      await processFrame(frameBlob);
    },
    [processFrame]
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold gati-gradient-text">
            Live Traffic Stream
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Real-time AI-powered traffic analysis from your device
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 text-sm font-medium">
          <Zap className="w-4 h-4" />
          Live Analysis Enabled
        </div>
      </motion.div>

      {/* Info Banner */}
      {!isHealthy && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Backend service is currently unavailable. Some features may not work.
            Please ensure the backend is running on {import.meta.env.VITE_API_BASE_URL}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="border-blue-200 bg-blue-50/80 dark:border-blue-900 dark:bg-blue-950/60">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-blue-700 dark:text-blue-300">
                  Live Vehicle Counter
                </p>
                <p className="mt-2 text-4xl font-bold text-blue-700 dark:text-blue-200">
                  {liveVehicleCount}
                </p>
                <p className="mt-2 text-sm text-blue-700/80 dark:text-blue-300/80">
                  Refreshes automatically after each detected frame
                </p>
              </div>
              <Car className="h-10 w-10 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Update Status
                </p>
                <p className="mt-2 text-2xl font-bold">
                  {isProcessing ? 'Updating...' : 'Live'}
                </p>
                <p className="mt-2 text-sm text-muted-foreground capitalize">
                  {liveDensity}
                </p>
              </div>
              <Activity className={`h-10 w-10 ${isProcessing ? 'animate-pulse text-orange-500' : 'text-green-500'}`} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Frames Processed
                </p>
                <p className="mt-2 text-2xl font-bold">{processedFrames}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {lastUpdated
                    ? `Last refresh ${lastUpdated.toLocaleTimeString()}`
                    : 'Waiting for first result'}
                </p>
              </div>
              <TimerReset className="h-10 w-10 text-slate-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Video and Controls */}
        <div className="lg:col-span-2 space-y-6">
          {/* Video Capture Component */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Video Stream</CardTitle>
              </CardHeader>
              <CardContent>
                <VideoCapture
                  onFrame={handleFrame}
                  autoStart={true}
                  autoCapture={true}
                  frameRate={frameRate}
                  quality={quality}
                />
              </CardContent>
            </Card>
          </motion.div>

          {/* Settings and Controls */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Capture Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Frame Rate Control */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <label className="text-sm font-medium">Frame Rate (FPS)</label>
                    <span className="text-lg font-bold text-blue-600">
                      {frameRate}
                    </span>
                  </div>
                  <Slider
                    value={[frameRate]}
                    onValueChange={(value) => setFrameRate(value[0])}
                    min={0.5}
                    max={5}
                    step={0.5}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Higher values = More accurate but higher server load
                  </p>
                </div>

                {/* Quality Control */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <label className="text-sm font-medium">Image Quality</label>
                    <span className="text-sm font-semibold">
                      {(quality * 100).toFixed(0)}%
                    </span>
                  </div>
                  <Slider
                    value={[quality]}
                    onValueChange={(value) => setQuality(value[0])}
                    min={0.5}
                    max={1}
                    step={0.1}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Higher quality = Larger file size but better detection
                  </p>
                </div>

                {/* Stats */}
                <div className="pt-3 border-t grid grid-cols-2 gap-3">
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">
                      Processing Mode
                    </p>
                    <p className="text-sm font-semibold mt-1">
                      Automatic
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">
                      Signal Time
                    </p>
                    <p className="text-sm font-semibold mt-1">
                      {liveSignalTime > 0 ? `${liveSignalTime}s` : 'Waiting'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Right Column: Analysis Results */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <TrafficAnalysisPanel
              analysis={analysis}
              isProcessing={isProcessing}
              error={error}
              isHealthy={isHealthy}
              onRetry={retryLastFrame}
            />
          </motion.div>
        </div>
      </div>

      {/* Info Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-blue-900 dark:text-blue-100">
              <Info className="w-5 h-5" />
              How It Works
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-blue-800 dark:text-blue-200 space-y-2">
            <p>
              🎥 <strong>Step 1:</strong> Start your camera using the "Start Camera" button
            </p>
            <p>
              ⚙️ <strong>Step 2:</strong> Adjust frame rate and quality settings to your
              preference
            </p>
            <p>
              🤖 <strong>Step 3:</strong> Vehicle detection starts automatically as soon as
              the camera starts streaming
            </p>
            <p>
              📊 <strong>Step 4:</strong> View real-time vehicle detection, traffic density,
              and signal recommendations
            </p>
            <p className="pt-2 text-xs border-t border-blue-300 dark:border-blue-700">
              💡 Tip: Start with 1 FPS for quick processing, increase for higher accuracy
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Technical Details Tab */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Technical Information</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="config" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="config">Configuration</TabsTrigger>
                <TabsTrigger value="api">API Info</TabsTrigger>
                <TabsTrigger value="requirements">Requirements</TabsTrigger>
              </TabsList>

              <TabsContent value="config" className="space-y-3">
                <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded font-mono text-xs space-y-1">
                  <div>
                    <span className="text-slate-600 dark:text-slate-400">
                      Backend URL:{' '}
                    </span>
                    <span className="text-green-600 dark:text-green-400">
                      {import.meta.env.VITE_API_BASE_URL}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400">
                      Frame Rate:{' '}
                    </span>
                    <span className="text-blue-600 dark:text-blue-400">{frameRate} FPS</span>
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400">
                      Quality:{' '}
                    </span>
                    <span className="text-blue-600 dark:text-blue-400">
                      {(quality * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400">
                      Detection Mode:{' '}
                    </span>
                    <span className="text-blue-600 dark:text-blue-400">
                      BACKEND WEBSOCKET STREAM
                    </span>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="api" className="space-y-3">
                <div className="space-y-2 text-sm">
                  <p className="font-semibold">Available Endpoints:</p>
                  <ul className="space-y-1 text-xs font-mono ml-3">
                    <li>✓ POST /api/v1/stream/process-frame</li>
                    <li>✓ WebSocket /api/v1/ws/traffic-stream/{'{client_id}'}</li>
                    <li>✓ GET /api/v1/health</li>
                    <li>✓ GET /api/v1/stats</li>
                  </ul>
                </div>
              </TabsContent>

              <TabsContent value="requirements" className="space-y-2 text-sm">
                <p className="text-muted-foreground">
                  Your browser must support:
                </p>
                <ul className="space-y-1 text-xs ml-3">
                  <li>✓ WebRTC (navigator.mediaDevices.getUserMedia)</li>
                  <li>✓ Canvas API for frame capture</li>
                  <li>✓ Fetch API for HTTP requests</li>
                  <li>✓ WebSocket for real-time streaming (optional)</li>
                </ul>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default LiveTrafficStream;
