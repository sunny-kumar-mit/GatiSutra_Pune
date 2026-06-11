/**
 * Traffic API Service
 * Handles communication with backend for frame processing
 * Supports both REST and WebSocket endpoints
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const API_VERSION = 'v1';

/**
 * API Response types from backend
 */
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
  x_normalized?: number;
  y_normalized?: number;
}

export interface TrafficAnalysisResult {
  vehicle_count: number;
  smoothed_vehicle_count?: number;
  traffic_density: 'low' | 'medium' | 'high' | 'critical';
  green_signal_time: number;
  detected_plates: string[];
  bounding_boxes: BoundingBox[];
  confidence_score: number;
  alerts: string[];
  processing_time_ms: number;
  timestamp: string;
}

export interface HealthCheckResponse {
  status: string;
  model_loaded: boolean;
  app_version: string;
}

/**
 * REST API Client
 */
export class TrafficRestApi {
  private baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || `${API_BASE_URL}/api/${API_VERSION}`;
  }

  /**
   * Check backend health status
   */
  async healthCheck(): Promise<HealthCheckResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      if (!response.ok) {
        throw new Error(`Health check failed: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Health check failed:', error);
      throw error;
    }
  }

  /**
   * Process a single video frame
   * @param frameBlob JPEG or PNG image blob
   * @param timeoutMs Request timeout in milliseconds
   */
  async processFrame(
    frameBlob: Blob,
    timeoutMs: number = 30000
  ): Promise<TrafficAnalysisResult> {
    const formData = new FormData();
    formData.append('file', frameBlob, 'frame.jpg');

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}/stream/process-frame`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.detail || `Frame processing failed: ${response.statusText}`
        );
      }

      return await response.json();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Get server statistics
   */
  async getStats(): Promise<{ active_connections: number; max_connections: number; version: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/stats`);
      if (!response.ok) {
        throw new Error(`Failed to fetch stats: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      throw error;
    }
  }
}

/**
 * WebSocket client for real-time traffic streaming
 */
export class TrafficWebSocketClient {
  private ws: WebSocket | null = null;
  private baseUrl: string;
  private clientId: string;
  private messageHandlers: Map<
    string,
    (data: any) => void
  > = new Map();
  private isConnecting = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000;
  private heartbeatInterval: NodeJS.Timeout | null = null;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || API_BASE_URL;
    this.clientId = this.generateClientId();
  }

  /**
   * Connect to WebSocket server
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.isConnecting) {
        reject(new Error('Already connecting'));
        return;
      }

      this.isConnecting = true;

      try {
        const wsUrl = `${this.baseUrl.replace(/^http/, 'ws')}/api/${API_VERSION}/ws/traffic-stream/${this.clientId}`;
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log(`WebSocket connected: ${this.clientId}`);
          this.isConnecting = false;
          this.reconnectAttempts = 0;
          this.startHeartbeat();
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            this.handleMessage(data);
          } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
          }
        };

        this.ws.onerror = (event) => {
          console.error('WebSocket error:', event);
          this.isConnecting = false;
          reject(new Error('WebSocket connection failed'));
        };

        this.ws.onclose = () => {
          console.log('WebSocket disconnected');
          this.isConnecting = false;
          this.stopHeartbeat();
          this.attemptReconnect();
        };
      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  /**
   * Send a frame for processing
   */
  async sendFrame(frameData: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('WebSocket not connected'));
        return;
      }

      try {
        this.ws.send(
          JSON.stringify({
            type: 'frame',
            data: frameData,
          })
        );
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Register a message handler for a specific message type
   */
  onMessage(type: string, handler: (data: any) => void): void {
    this.messageHandlers.set(type, handler);
  }

  /**
   * Disconnect from WebSocket
   */
  disconnect(): void {
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  /**
   * Private methods
   */

  private generateClientId(): string {
    return `client-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private handleMessage(data: any): void {
    const { status } = data;

    // Call status-specific handler
    const handler = this.messageHandlers.get(status);
    if (handler) {
      handler(data);
    }

    // Call generic message handler if registered
    const genericHandler = this.messageHandlers.get('message');
    if (genericHandler) {
      genericHandler(data);
    }
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected()) {
        try {
          this.ws?.send(
            JSON.stringify({
              type: 'ping',
            })
          );
        } catch (error) {
          console.error('Heartbeat failed:', error);
        }
      }
    }, 30000); // Send heartbeat every 30 seconds
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      console.log(
        `Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts}) in ${delay}ms`
      );

      setTimeout(() => {
        this.connect().catch((error) => {
          console.error('Reconnection failed:', error);
        });
      }, delay);
    } else {
      console.error('Max reconnection attempts reached');
      this.messageHandlers.get('error')?.({
        message: 'Connection lost. Max reconnection attempts exceeded.',
      });
    }
  }
}

/**
 * Create REST API client instance
 */
export const trafficApi = new TrafficRestApi();

/**
 * Create WebSocket client instance
 */
export const trafficWs = new TrafficWebSocketClient();
