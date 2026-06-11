/**
 * Signal Timer Component
 * Displays dynamic green signal duration based on vehicle count
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, TrendingUp, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

export interface SignalTimerProps {
  vehicleCount: number;
  smoothedCount?: number;
  signalDuration: number; // In seconds
  trafficDensity: 'low' | 'medium' | 'high' | 'critical';
  isActive?: boolean;
  className?: string;
}

/**
 * Animated signal timer showing green light duration
 */
export const SignalTimer: React.FC<SignalTimerProps> = ({
  vehicleCount,
  smoothedCount,
  signalDuration,
  trafficDensity,
  isActive = true,
  className = '',
}) => {
  const [timeLeft, setTimeLeft] = useState(signalDuration);

  useEffect(() => {
    setTimeLeft(signalDuration);
  }, [signalDuration]);

  useEffect(() => {
    if (!isActive) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive]);

  const progress = (timeLeft / signalDuration) * 100;

  const densityColors = {
    low: 'from-green-400 to-emerald-600',
    medium: 'from-yellow-400 to-orange-500',
    high: 'from-orange-500 to-red-500',
    critical: 'from-red-600 to-red-700',
  };

  const densityBgColors = {
    low: 'bg-green-50 dark:bg-green-950',
    medium: 'bg-yellow-50 dark:bg-yellow-950',
    high: 'bg-orange-50 dark:bg-orange-950',
    critical: 'bg-red-50 dark:bg-red-950',
  };

  const densityTextColors = {
    low: 'text-green-700 dark:text-green-300',
    medium: 'text-yellow-700 dark:text-yellow-300',
    high: 'text-orange-700 dark:text-orange-300',
    critical: 'text-red-700 dark:text-red-300',
  };

  const getDensityLabel = (density: string): string => {
    const labels: Record<string, string> = {
      low: 'Low Traffic',
      medium: 'Medium Traffic',
      high: 'High Traffic',
      critical: 'Critical Congestion',
    };
    return labels[density] || density;
  };

  return (
    <div className={className}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className={`border-2 ${densityBgColors[trafficDensity]}`}>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <div
                className={`w-3 h-3 rounded-full animate-pulse bg-gradient-to-r ${densityColors[trafficDensity]}`}
              />
              Traffic Signal
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Main Timer Display */}
            <motion.div
              className="text-center"
              animate={{ scale: isActive ? [1, 1.02, 1] : 1 }}
              transition={{ duration: 0.5, repeat: isActive ? Infinity : 0 }}
            >
              <div className="inline-flex items-center justify-center">
                <div
                  className={`relative w-32 h-32 rounded-full bg-gradient-to-br ${densityColors[trafficDensity]} flex items-center justify-center shadow-lg`}
                >
                  <div className="absolute inset-1 rounded-full bg-white dark:bg-slate-950 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-600">
                        {timeLeft}
                      </div>
                      <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        seconds
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <motion.p
                className={`mt-4 text-sm font-semibold ${densityTextColors[trafficDensity]}`}
                key={trafficDensity}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
              >
                🚦 {getDensityLabel(trafficDensity)}
              </motion.p>
            </motion.div>

            {/* Progress bar */}
            <div className="space-y-2">
              <Progress
                value={progress}
                className="h-2"
              />
              <p className="text-xs text-slate-500 text-right">
                {progress.toFixed(0)}% remaining
              </p>
            </div>

            {/* Vehicle Count */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-center">
                <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold">
                  Vehicle Count
                </p>
                <motion.p
                  className="text-2xl font-bold text-slate-900 dark:text-white mt-1"
                  key={vehicleCount}
                  initial={{ scale: 1.2 }}
                  animate={{ scale: 1 }}
                >
                  {vehicleCount}
                </motion.p>
              </div>

              {smoothedCount !== undefined && (
                <div className="text-center">
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold">
                    Smoothed Count
                  </p>
                  <motion.p
                    className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1"
                    key={smoothedCount}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                  >
                    {smoothedCount.toFixed(1)}
                  </motion.p>
                </div>
              )}
            </div>

            {/* Duration Info */}
            <div className="bg-slate-100 dark:bg-slate-900 p-3 rounded text-sm">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Signal Adjustment Logic
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Green signal dynamically adjusts from 20s (no traffic) to 120s (critical) based
                on smoothed vehicle count (~1.5s per vehicle).
              </p>
            </div>

            {/* Alerts */}
            {trafficDensity === 'critical' && (
              <motion.div
                className="bg-red-100 dark:bg-red-900 border border-red-300 dark:border-red-700 rounded p-3 flex items-start gap-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-red-700 dark:text-red-300">
                  <strong>Critical Traffic Detected.</strong> Consider activating traffic
                  management protocols.
                </div>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};
