/**
 * TrafficAnalysisPanel Component
 * Displays the results from AI traffic analysis
 */

import React from 'react';
import {
  AlertTriangle,
  TrendingUp,
  Clock,
  Eye,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { TrafficAnalysisResult } from '@/services/trafficApi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

export interface TrafficAnalysisPanelProps {
  analysis: TrafficAnalysisResult | null;
  isProcessing: boolean;
  error: Error | null;
  isHealthy: boolean;
  onRetry?: () => void;
  className?: string;
}

/**
 * Get color for traffic density
 */
function getDensityColor(
  density: 'low' | 'medium' | 'high' | 'critical'
): string {
  switch (density) {
    case 'low':
      return 'bg-green-500';
    case 'medium':
      return 'bg-yellow-500';
    case 'high':
      return 'bg-orange-500';
    case 'critical':
      return 'bg-red-500';
  }
}

/**
 * Get badge variant for traffic density
 */
function getDensityVariant(
  density: 'low' | 'medium' | 'high' | 'critical'
):
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline' {
  switch (density) {
    case 'low':
      return 'secondary';
    case 'medium':
      return 'default';
    case 'high':
      return 'default';
    case 'critical':
      return 'destructive';
  }
}

/**
 * Traffic Analysis Panel Component
 */
export const TrafficAnalysisPanel: React.FC<TrafficAnalysisPanelProps> = ({
  analysis,
  isProcessing,
  error,
  isHealthy,
  onRetry,
  className = '',
}) => {
  return (
    <div className={`w-full space-y-4 ${className}`}>
      {/* Health Status */}
      {!isHealthy && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Backend service is not ready. Please refresh or try again later.
          </AlertDescription>
        </Alert>
      )}

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="flex justify-between items-center">
              <span>{error.message}</span>
              {onRetry && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onRetry}
                  className="h-auto p-1 text-xs"
                >
                  <RefreshCw className="w-3 h-3 mr-1" />
                  Retry
                </Button>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {isProcessing && !analysis && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-center gap-3">
              <div className="w-4 h-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-500" />
              <p className="text-slate-600 dark:text-slate-400">
                Analyzing traffic...
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Analysis Results */}
      {analysis && (
        <>
          {/* Main Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {/* Vehicle Count */}
            <Card>
              <CardContent className="pt-4">
                <div className="text-2xl font-bold text-blue-600">
                  {analysis.vehicle_count}
                </div>
                <p className="text-xs text-slate-500 mt-1">Vehicles</p>
              </CardContent>
            </Card>

            {/* Traffic Density */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-3 h-3 rounded-full ${getDensityColor(
                      analysis.traffic_density
                    )}`}
                  />
                  <div className="text-sm font-semibold capitalize">
                    {analysis.traffic_density}
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-2">Density</p>
              </CardContent>
            </Card>

            {/* Signal Time */}
            <Card>
              <CardContent className="pt-4">
                <div className="text-2xl font-bold text-green-600">
                  {analysis.green_signal_time}
                </div>
                <p className="text-xs text-slate-500 mt-1">Signal Time (s)</p>
              </CardContent>
            </Card>

            {/* Confidence */}
            <Card>
              <CardContent className="pt-4">
                <div className="text-2xl font-bold text-purple-600">
                  {(analysis.confidence_score * 100).toFixed(0)}
                </div>
                <p className="text-xs text-slate-500 mt-1">Confidence %</p>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Processing Info */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Eye className="w-4 h-4" />
                  Detection Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 dark:text-slate-400">
                    Processing Time
                  </span>
                  <span className="font-semibold">
                    {analysis.processing_time_ms.toFixed(1)}ms
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 dark:text-slate-400">
                    Detection Confidence
                  </span>
                  <span className="font-semibold">
                    {(analysis.confidence_score * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 dark:text-slate-400">
                    Bounding Boxes
                  </span>
                  <span className="font-semibold">
                    {analysis.bounding_boxes.length}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t">
                  <span className="text-slate-600 dark:text-slate-400">
                    Timestamp
                  </span>
                  <span className="text-xs font-mono">
                    {new Date(analysis.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Alerts & Plates */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Alerts & Detections
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Alerts */}
                {analysis.alerts.length > 0 ? (
                  <div className="space-y-2">
                    {analysis.alerts.map((alert, idx) => (
                      <Badge
                        key={idx}
                        variant="destructive"
                        className="block text-xs py-1"
                      >
                        ⚠️ {alert}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No alerts</p>
                )}

                {/* Detected Plates */}
                {analysis.detected_plates.length > 0 && (
                  <div className="space-y-2 pt-2 border-t">
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Detected Plates:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {analysis.detected_plates.map((plate, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          🚗 {plate}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Signal Recommendation */}
          <Card className="border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-green-700 dark:text-green-400">
                <Clock className="w-4 h-4" />
                Signal Recommendation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-green-700 dark:text-green-300">
                    Recommended Green Signal Duration
                  </span>
                  <span className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {analysis.green_signal_time}s
                  </span>
                </div>
                <p className="text-xs text-green-600 dark:text-green-300">
                  Based on current vehicle count and traffic density analysis
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Bounding Boxes Preview */}
          {analysis.bounding_boxes.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Detection Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {analysis.bounding_boxes.slice(0, 10).map((box, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center text-xs p-2 bg-slate-50 dark:bg-slate-900 rounded"
                    >
                      <span className="text-slate-600 dark:text-slate-400">
                        Detection #{idx + 1}
                      </span>
                      <div className="flex gap-3">
                        <span className="font-mono text-slate-500">
                          {box.width}x{box.height}px
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {(box.confidence * 100).toFixed(0)}%
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {analysis.bounding_boxes.length > 10 && (
                    <p className="text-xs text-slate-500 p-2">
                      +{analysis.bounding_boxes.length - 10} more detections
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Empty State */}
      {!analysis && !isProcessing && !error && (
        <Card>
          <CardContent className="pt-6 text-center">
            <Eye className="w-8 h-8 mx-auto text-slate-300 mb-3" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Waiting for the live camera feed to start automatic vehicle detection
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
