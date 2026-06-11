/**
 * TypeScript Frontend Types & Interfaces Reference
 * Complete type definitions for traffic analysis
 */

/// <reference lib="dom" />
/// <reference lib="dom.iterable" />

// ============================================================================
// API Response Types
// ============================================================================

export interface BoundingBox {
  /** X coordinate in pixels */
  x: number;
  /** Y coordinate in pixels */
  y: number;
  /** Width in pixels */
  width: number;
  /** Height in pixels */
  height: number;
  /** Detection confidence 0.0-1.0 */
  confidence: number;
  /** X coordinate normalized to 0-1 (optional) */
  x_normalized?: number;
  /** Y coordinate normalized to 0-1 (optional) */
  y_normalized?: number;
}

export interface TrafficAnalysisResult {
  /** Total vehicles detected in frame */
  vehicle_count: number;
  /** Traffic density classification */
  traffic_density: 'low' | 'medium' | 'high' | 'critical';
  /** Recommended green signal duration in seconds */
  green_signal_time: number;
  /** License plates detected */
  detected_plates: string[];
  /** Vehicle bounding boxes */
  bounding_boxes: BoundingBox[];
  /** Average detection confidence */
  confidence_score: number;
  /** Alerts generated */
  alerts: string[];
  /** Model inference time in milliseconds */
  processing_time_ms: number;
  /** Server-side timestamp */
  timestamp: string;
}

export interface HealthCheckResponse {
  status: 'healthy' | 'degraded';
  model_loaded: boolean;
  app_version: string;
}

export interface ErrorResponse {
  detail: string;
  status_code?: number;
}

// ============================================================================
// Hook Options & Returns
// ============================================================================

export interface UseVideoCaptureOptions {
  frameRate?: number;
  width?: number;
  height?: number;
  quality?: number;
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

export interface UseTrafficAnalysisOptions {
  frameInterval?: number;
  autoProcess?: boolean;
}

export interface UseTrafficAnalysisReturn {
  analysis: TrafficAnalysisResult | null;
  isProcessing: boolean;
  error: Error | null;
  isHealthy: boolean;
  processFrame: (frameBlob: Blob) => Promise<TrafficAnalysisResult | null>;
  startAutoProcess: (frameGenerator: () => Promise<Blob | null>) => void;
  stopAutoProcess: () => void;
  retryLastFrame: () => Promise<void>;
}

// ============================================================================
// Component Props
// ============================================================================

export interface VideoCaptureProps {
  onFrame?: (blob: Blob) => void;
  autoCapture?: boolean;
  frameRate?: number;
  width?: number;
  height?: number;
  quality?: number;
  className?: string;
}

export interface TrafficAnalysisPanelProps {
  analysis: TrafficAnalysisResult | null;
  isProcessing: boolean;
  error: Error | null;
  isHealthy: boolean;
  onRetry?: () => void;
  className?: string;
}

// ============================================================================
// Constants
// ============================================================================

export const TRAFFIC_COLORS = {
  low: 'bg-green-500',
  medium: 'bg-yellow-500',
  high: 'bg-orange-500',
  critical: 'bg-red-500',
} as const;

export const TRAFFIC_BADGE_VARIANTS = {
  low: 'secondary' as const,
  medium: 'default' as const,
  high: 'default' as const,
  critical: 'destructive' as const,
} as const;

export const DEFAULT_VIDEO_SETTINGS = {
  frameRate: 1,
  width: 640,
  height: 480,
  quality: 0.8,
  frameInterval: 1000, // ms
} as const;

export const API_TIMEOUTS = {
  frameProcessing: 30000, // 30s
  healthCheck: 5000, // 5s
  stats: 5000, // 5s
} as const;

export const WEBSOCKET_SETTINGS = {
  maxReconnectAttempts: 5,
  reconnectDelay: 2000, // ms
  heartbeatInterval: 30000, // 30s
} as const;

// ============================================================================
// Enums
// ============================================================================

export enum TrafficDensity {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
  Critical = 'critical',
}

export enum AlertType {
  CriticalCongestion = 'CRITICAL_CONGESTION',
  HighTraffic = 'HIGH_TRAFFIC',
  LowConfidence = 'LOW_CONFIDENCE_DETECTION',
  Accident = 'ACCIDENT_DETECTED',
  EmergencyVehicle = 'EMERGENCY_VEHICLE',
}

export enum WebSocketMessageType {
  Frame = 'frame',
  Ping = 'ping',
  Pong = 'pong',
  Close = 'close',
}

// ============================================================================
// Utility Types
// ============================================================================

export type TrafficDensityType = TrafficAnalysisResult['traffic_density'];

export type ProcessingMode = 'rest' | 'websocket';

export interface WebSocketMessage {
  type: WebSocketMessageType;
  data?: string; // Base64 frame data
}

export interface WebSocketResponse {
  status: 'success' | 'error' | 'pong';
  result?: TrafficAnalysisResult;
  message?: string;
  frames_processed?: number;
}

// ============================================================================
// State Management Types (for Context/Redux if needed)
// ============================================================================

export interface VideoStreamState {
  isCapturing: boolean;
  frameRate: number;
  quality: number;
  error: Error | null;
}

export interface AnalysisState {
  currentAnalysis: TrafficAnalysisResult | null;
  analysisHistory: TrafficAnalysisResult[];
  isProcessing: boolean;
  error: Error | null;
  backendHealth: HealthCheckResponse | null;
}

export interface AppState extends VideoStreamState, AnalysisState {
  processingMode: ProcessingMode;
}
