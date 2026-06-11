/**
 * Automated Traffic Control Dashboard
 * Real-time signal management with vehicle-count-based automation
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useTrafficAnalysis } from '@/hooks/useTrafficAnalysis';
import { SignalTimer } from '@/components/TrafficControl/SignalTimer';
import { VideoCapture } from '@/components/TrafficCapture';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Settings,
  Zap,
  Video,
} from 'lucide-react';

const AutomatedTrafficControl: React.FC = () => {
  // Frame capture
  const [frameRate, setFrameRate] = useState(2); // 2 FPS for continuous monitoring
  const [quality, setQuality] = useState(0.8);

  // Analysis
  const { analysis, isProcessing, error, isHealthy, processFrame } =
    useTrafficAnalysis({
      frameInterval: 1000 / frameRate,
    });

  // Frame history
  const [frameHistory, setFrameHistory] = useState<number[]>([]);

  /**
   * Track vehicle count history
   */
  useEffect(() => {
    if (analysis?.vehicle_count !== undefined) {
      setFrameHistory((prev) => [...prev.slice(-99), analysis.vehicle_count]);
    }
  }, [analysis?.vehicle_count]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8"
        >
          <div>
            <h1 className="text-4xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <Zap className="w-9 h-9 text-blue-600" />
              Automated Traffic Control
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">
              Real-time signal optimization based on vehicle detection
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <ThemeToggle />
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-sm font-bold"
            >
              <div className="w-2 h-2 rounded-full bg-green-600 animate-pulse" />
              Auto Mode Active
            </motion.div>
          </div>
        </motion.div>

        {/* Status Alerts */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Analysis Error: {error.message}
            </AlertDescription>
          </Alert>
        )}

        {!isHealthy && (
          <Alert className="mb-6">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Backend service health check failed. Some features may not work correctly.
            </AlertDescription>
          </Alert>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Left Column: Video Feed & Controls */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 space-y-6"
          >
            {/* Video Capture Card */}
            <Card className="border-2 border-blue-200 dark:border-blue-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Video className="w-5 h-5" />
                  Live Video Stack
                </CardTitle>
              </CardHeader>
              <CardContent>
                <VideoCapture
                  onFrame={processFrame}
                  autoStart={true}
                  autoCapture={true}
                  frameRate={frameRate}
                  quality={quality}
                />
              </CardContent>
            </Card>

            {/* Settings Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Capture Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Frame Rate */}
                <div>
                  <div className="flex justify-between mb-3">
                    <label className="font-medium text-sm">Frame Rate (FPS)</label>
                    <span className="text-lg font-bold text-blue-600">
                      {frameRate}
                    </span>
                  </div>
                  <Slider
                    value={[frameRate]}
                    onValueChange={(v) => setFrameRate(v[0])}
                    min={0.5}
                    max={5}
                    step={0.5}
                    className="w-full"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    Higher = more accurate but higher CPU/network usage
                  </p>
                </div>

                {/* Quality */}
                <div>
                  <div className="flex justify-between mb-3">
                    <label className="font-medium text-sm">Image Quality</label>
                    <span className="text-sm font-bold">
                      {(quality * 100).toFixed(0)}%
                    </span>
                  </div>
                  <Slider
                    value={[quality]}
                    onValueChange={(v) => setQuality(v[0])}
                    min={0.5}
                    max={1}
                    step={0.1}
                    className="w-full"
                  />
                </div>

                {/* Status Grid */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-slate-900 p-3 rounded text-sm">
                  <div className="text-center">
                    <p className="text-xs text-slate-500">Stream</p>
                    <p className="font-bold text-green-600 mt-1">
                      Auto
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-slate-500">Processing</p>
                    <p className="font-bold text-blue-600 mt-1">
                      {isProcessing ? '◐' : '○'}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-slate-500">Frames</p>
                    <p className="font-bold text-slate-600 dark:text-slate-400 mt-1">
                      {frameHistory.length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Right Column: Signal Timer & Analysis */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-6"
          >
            {/* Signal Timer */}
            {analysis ? (
              <SignalTimer
                vehicleCount={analysis.vehicle_count}
                smoothedCount={analysis.smoothed_vehicle_count}
                signalDuration={analysis.green_signal_time}
                trafficDensity={analysis.traffic_density}
                isActive={true}
              />
            ) : (
              <Card className="h-full flex items-center justify-center min-h-[400px]">
                <div className="text-center text-slate-500">
                  <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Waiting for analysis...</p>
                </div>
              </Card>
            )}

            {/* Quick Stats */}
            {analysis && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Real-Time Metrics
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">Detection Confidence</p>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-green-400 to-blue-500 h-2 rounded-full transition-all"
                        style={{
                          width: `${analysis.confidence_score * 100}%`,
                        }}
                      />
                    </div>
                    <p className="text-sm font-bold">
                      {(analysis.confidence_score * 100).toFixed(1)}%
                    </p>
                  </div>

                  <div className="pt-3 border-t space-y-2">
                    <p className="text-xs text-slate-500 font-semibold">
                      Processing Speed
                    </p>
                    <p className="text-lg font-bold text-blue-600">
                      {analysis.processing_time_ms}ms
                    </p>
                  </div>

                  {analysis.alerts.length > 0 && (
                    <div className="pt-3 border-t">
                      <p className="text-xs font-semibold text-red-600 mb-2">
                        Active Alerts
                      </p>
                      <div className="space-y-1">
                        {analysis.alerts.map((alert, idx) => (
                          <div
                            key={idx}
                            className="text-xs bg-red-50 dark:bg-red-900 text-red-700 dark:text-red-300 px-2 py-1 rounded"
                          >
                            ⚠️ {alert}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </motion.div>
        </div>

        {/* Details Tab Section */}
        {analysis && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Detailed Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="detection" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="detection">Detection</TabsTrigger>
                    <TabsTrigger value="timing">Timing Logic</TabsTrigger>
                    <TabsTrigger value="history">Frame History</TabsTrigger>
                  </TabsList>

                  <TabsContent value="detection" className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded">
                        <p className="text-xs text-slate-500 font-semibold">Vehicles</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
                          {analysis.vehicle_count}
                        </p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded">
                        <p className="text-xs text-slate-500 font-semibold">Smoothed</p>
                        <p className="text-2xl font-bold text-blue-600 mt-2">
                          {analysis.smoothed_vehicle_count?.toFixed(1) || '—'}
                        </p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded">
                        <p className="text-xs text-slate-500 font-semibold">Density</p>
                        <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
                          {analysis.traffic_density.charAt(0).toUpperCase() +
                            analysis.traffic_density.slice(1)}
                        </p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded">
                        <p className="text-xs text-slate-500 font-semibold">Signal (s)</p>
                        <p className="text-2xl font-bold text-green-600 mt-2">
                          {analysis.green_signal_time}
                        </p>
                      </div>
                    </div>

                    {analysis.detected_plates.length > 0 && (
                      <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900 rounded">
                        <p className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
                          Detected Plates
                        </p>
                        <div className="space-y-1">
                          {analysis.detected_plates.map((plate, idx) => (
                            <p
                              key={idx}
                              className="text-xs font-mono text-blue-700 dark:text-blue-300"
                            >
                              {plate}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="timing" className="space-y-3 mt-4">
                    <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded space-y-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Signal Formula
                        </p>
                        <p className="text-sm font-mono text-slate-900 dark:text-white mt-1">
                          duration = max(20s, min(120s, base + count × 1.5))
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Smoothing Method
                        </p>
                        <p className="text-sm font-mono text-slate-900 dark:text-white mt-1">
                          Moving average (last 5 frames)
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Current Calculation
                        </p>
                        <p className="text-sm font-mono text-slate-900 dark:text-white mt-1">
                          20 + {analysis.smoothed_vehicle_count?.toFixed(1) || 0} × 1.5 ={' '}
                          {analysis.green_signal_time}s
                        </p>
                      </div>
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                          Automatic Scanning
                        </p>
                        <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1">
                          <li>✓ Every frame automatically processed at {frameRate} FPS</li>
                          <li>✓ Vehicle detection runs continuously via YOLO</li>
                          <li>✓ License plate detection on every 10th frame</li>
                          <li>✓ Signal duration updates in real-time</li>
                          <li>✓ No manual interaction required</li>
                        </ul>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="history" className="space-y-2 mt-4">
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      Last {frameHistory.length} frames: {frameHistory.join(', ')}
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default AutomatedTrafficControl;
