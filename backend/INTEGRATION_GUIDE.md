# GatiSutra Traffic AI - Integration Guide

Complete backend-frontend integration for real-time AI-powered traffic management system.

## Table of Contents

1. [Project Overview](#overview)
2. [Architecture](#architecture)
3. [Backend Implementation](#backend)
4. [Frontend Implementation](#frontend)
5. [Installation & Setup](#setup)
6. [API Documentation](#api)
7. [Configuration](#configuration)
8. [Deployment](#deployment)
9. [Troubleshooting](#troubleshooting)

---

## Project Overview

**GatiSutra** is an AI-powered traffic management system that:

- ✅ Captures live video streams from user devices
- ✅ Detects vehicles using YOLO ML model
- ✅ Analyzes traffic density and congestion
- ✅ Recommends optimal signal timing
- ✅ Provides real-time dashboards and analytics

### Key Features

| Feature | Description |
|---------|-------------|
| **Live Video Capture** | WebRTC-based camera access from browsers |
| **Real-time Detection** | Frame-by-frame vehicle detection using YOLO |
| **Traffic Analysis** | Density classification, signal optimization |
| **REST API** | Frame processing via HTTP POST |
| **WebSocket Streaming** | Continuous frame streaming for live analysis |
| **Rate Limiting** | Protection against abuse and resource exhaustion |
| **Error Handling** | Comprehensive error management and logging |
| **CORS Protection** | Frontend origin validation |

---

## Architecture

### System Diagram

```
┌─────────────────────────────┐
│    Web Browser              │
│  (React + TypeScript)       │
├─────────────────────────────┤
│ • VideoCapture Component    │
│ • TrafficAnalysisPanel      │
│ • useVideoCapture Hook      │
│ • useTrafficAnalysis Hook   │
│ • TrafficRestApi Service    │
└─────────────┬───────────────┘
              │
              │ HTTP/WebSocket
              ▼
┌─────────────────────────────────────┐
│   FastAPI Backend Server            │
│   (Python + FastAPI)                │
├─────────────────────────────────────┤
│ Routes Layer:                       │
│ • POST /api/v1/stream/process-frame │
│ • WebSocket /ws/traffic-stream      │
│ • GET /api/v1/health                │
│                                     │
│ Service Layer:                      │
│ • TrafficAnalysisService            │
│ • Frame validation & processing     │
│                                     │
│ AI Models:                          │
│ • YOLO (detector.py)                │
│ • EasyOCR (ocr.py)                  │
│ • Signal timing logic (signal.py)   │
├─────────────────────────────────────┤
│ Models:                             │
│ • best.pt (YOLO weights)            │
│ • Pydantic schemas                  │
│ • Configuration                     │
└─────────────────────────────────────┘
```

### Data Flow

```
1. User starts camera via VideoCapture component
   ↓
2. Browser captures frames using Canvas API
   ↓
3. Frames converted to JPEG Blob
   ↓
4. Frame sent to backend via ProcessFrameResponse
   ↓
5. Backend deserializes and validates frame
   ↓
6. TrafficAnalysisService processes frame through YOLO
   ↓
7. Response built with ProcessFrameResponse schema
   ↓
8. JSON response sent back to frontend
   ↓
9. TrafficAnalysisPanel renders results
```

---

## Backend Implementation

### Project Structure

```
backend/
├── main.py                          # FastAPI application entry
├── config.py                        # Configuration management
├── schemas.py                       # Pydantic models
├── requirements.txt                 # Python dependencies
├── .env.example                     # Environment configuration
├── routes/
│   ├── __init__.py
│   └── traffic.py                   # Traffic API routes
├── services/
│   ├── __init__.py
│   └── traffic_service.py           # Business logic layer
├── ai/
│   ├── model.py                     # Model orchestration
│   ├── detector.py                  # YOLO detection
│   ├── signal.py                    # Signal timing logic
│   ├── ocr.py                       # Plate recognition
│   └── best.pt                      # Model weights
└── utils/
    └── video.py                     # Video utilities
```

### Key Components

#### 1. **schemas.py** - Pydantic Models

Defines request/response schemas with validation:

```python
class ProcessFrameResponse(BaseModel):
    vehicle_count: int
    traffic_density: str  # low, medium, high, critical
    green_signal_time: int  # 20-120 seconds
    detected_plates: List[str]
    bounding_boxes: List[dict]
    confidence_score: float  # 0.0-1.0
    alerts: List[str]
    processing_time_ms: float
    timestamp: datetime
```

#### 2. **services/traffic_service.py** - Service Layer

Centralized business logic:

```python
class TrafficAnalysisService:
    def process_frame(self, frame: np.ndarray) -> ProcessFrameResponse:
        # Vehicle detection
        # Traffic density classification
        # Signal timing calculation
        # Plate detection (selective)
        # Alert generation
        # Return structured response
```

**Key Features:**
- Model loaded once at startup (singleton pattern)
- Frame validation
- Efficient bounding box extraction
- Per-frame processing time tracking
- Comprehensive logging

#### 3. **routes/traffic.py** - API Endpoints

Two processing modes:

**REST Endpoint:**
```
POST /api/v1/stream/process-frame
Content-Type: multipart/form-data

Response: ProcessFrameResponse (JSON)
```

**WebSocket Endpoint:**
```
WebSocket /ws/traffic-stream/{client_id}

Client sends: {"type": "frame", "data": "<base64_frame>"}
Server sends: {"status": "success", "result": {...}}
```

**Additional Endpoints:**
- `GET /api/v1/health` - Health check
- `GET /api/v1/stats` - Server statistics

#### 4. **config.py** - Configuration

Environment-based settings:

```python
class Settings(BaseSettings):
    app_name: str
    debug: bool
    frontend_url: str
    cors_origins: List[str]
    max_file_size_mb: int
    rate_limit_requests: int
    rate_limit_window_seconds: int
```

### Rate Limiting

Implementation using token bucket algorithm:

```python
class RateLimiter:
    - is_allowed(): bool
    
ConnectionRateLimiter:
    - Tracks per-client limits
    - Resets on time window
    - Returns HTTP 429 if exceeded
```

### Error Handling

Comprehensive exception handling:

```
✓ File type validation
✓ File size limits
✓ Frame decode errors
✓ Model processing errors
✓ Timeout handling (30s per request)
✓ WebSocket connection failures
✓ Graceful degradation
```

---

## Frontend Implementation

### Project Structure

```
frontend/
├── src/
│   ├── services/
│   │   └── trafficApi.ts           # API & WebSocket client
│   ├── hooks/
│   │   ├── useVideoCapture.ts      # Video stream management
│   │   └── useTrafficAnalysis.ts   # Backend communication
│   ├── components/
│   │   └── TrafficCapture/
│   │       ├── VideoCapture.tsx    # Camera component
│   │       ├── TrafficAnalysisPanel.tsx  # Results display
│   │       └── index.ts
│   ├── pages/
│   │   └── LiveTrafficStream.tsx   # Main page
│   └── App.tsx                      # Routes
├── .env.example
└── package.json
```

### Core Features

#### 1. **useVideoCapture Hook**

Manages WebRTC camera access:

```typescript
interface UseVideoCaptureOptions {
  frameRate?: number;    // Frames per second
  width?: number;        // Canvas width
  height?: number;       // Canvas height
  quality?: number;      // JPEG quality (0-1)
}

Returns: {
  videoRef,
  canvasRef,
  isLoading,
  error,
  isStreaming,
  startCapture(),
  stopCapture(),
  captureFrame()  // Returns Promise<Blob>
}
```

**Features:**
- ✅ Browser permission handling
- ✅ Error recovery (NotAllowedError, NotFoundError)
- ✅ Canvas frame capture
- ✅ JPEG encoding
- ✅ Automatic cleanup on unmount

#### 2. **useTrafficAnalysis Hook**

Manages backend communication:

```typescript
interface UseTrafficAnalysisOptions {
  frameInterval?: number;  // Milliseconds between sends
  autoProcess?: boolean;   // Auto-process frames
}

Returns: {
  analysis,          // TrafficAnalysisResult | null
  isProcessing,      // boolean
  error,             // Error | null
  isHealthy,         // boolean (backend available)
  processFrame(),    // Process single frame
  startAutoProcess(),
  stopAutoProcess(),
  retryLastFrame()
}
```

**Features:**
- ✅ Health check on mount
- ✅ Auto-processing with configurable interval
- ✅ Error recovery with retry
- ✅ Frame caching for retry
- ✅ Processing state management
- ✅ Automatic cleanup

#### 3. **TrafficRestApi Client**

HTTP client for frame processing:

```typescript
class TrafficRestApi {
  async healthCheck(): Promise<HealthCheckResponse>
  async processFrame(frameBlob: Blob): Promise<TrafficAnalysisResult>
  async getStats(): Promise<StatsResponse>
}
```

**Features:**
- ✅ Timeout handling (30s default)
- ✅ FormData multipart submission
- ✅ Error parsing
- ✅ Abort controller support

#### 4. **TrafficWebSocketClient**

WebSocket client for streaming:

```typescript
class TrafficWebSocketClient {
  async connect(): Promise<void>
  async sendFrame(frameData: string): Promise<void>
  onMessage(type: string, handler): void
  disconnect(): void
  isConnected(): boolean
}
```

**Features:**
- ✅ Automatic reconnection with exponential backoff
- ✅ Heartbeat/keepalive (every 30s)
- ✅ Message type handlers
- ✅ Connection state tracking
- ✅ Max reconnection attempts

#### 5. **VideoCapture Component**

React component for camera control:

```typescript
<VideoCapture
  onFrame={(blob) => {}}     // Callback on frame capture
  autoCapture={false}        // Enable continuous capture
  frameRate={1}              // 1 FPS
  width={640}
  height={480}
  quality={0.8}
/>
```

**Features:**
- ✅ Live preview video element
- ✅ Camera start/stop controls
- ✅ Auto-capture with configurable frame rate
- ✅ Manual capture button
- ✅ Status indicators
- ✅ Error messages with recovery
- ✅ Loading state

#### 6. **TrafficAnalysisPanel Component**

Display results in structured layout:

```typescript
<TrafficAnalysisPanel
  analysis={analysisResult}
  isProcessing={bool}
  error={errorObj}
  isHealthy={bool}
  onRetry={() => {}}
/>
```

**Displays:**
- Vehicle count
- Traffic density with color coding
- Recommended signal timing
- Detection confidence
- Processing time
- Detected plates
- Alerts and warnings
- Bounding box breakdown
- Timestamp

#### 7. **LiveTrafficStream Page**

Main integration page combining all components:

```typescript
<LiveTrafficStream />
```

**Features:**
- Settings panel for FPS, quality
- Auto-process toggle
- Live video preview
- Real-time analysis results
- Technical information tabs
- Estimated bandwidth info
- How-to guide

---

## Installation & Setup

### Backend Setup

#### 1. Create Virtual Environment

```bash
cd backend
python -m venv venv
source venv/bin/activate  # macOS/Linux
# or
venv\Scripts\activate     # Windows
```

#### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

#### 3. Configure Environment

```bash
cp .env.example .env
# Edit .env with your settings
```

#### 4. Run Backend

```bash
# Development (with auto-reload)
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Production
uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4
```

Backend should be running at `http://localhost:8000`

Test with:
```bash
curl http://localhost:8000/
curl http://localhost:8000/api/v1/health
```

### Frontend Setup

#### 1. Install Dependencies

```bash
cd GatiSutra_frontend
npm install
# or
bun install
```

#### 2. Configure Environment

```bash
cp .env.example .env.local
# Edit .env.local with your backend URL
VITE_API_BASE_URL=http://localhost:8000
```

#### 3. Run Development Server

```bash
npm run dev
# or
bun run dev
```

Frontend should be running at `http://localhost:5173`

#### 4. Build for Production

```bash
npm run build
npm run preview
```

---

## API Documentation

### REST Endpoints

#### Process Frame (REST)

```http
POST /api/v1/stream/process-frame HTTP/1.1
Host: localhost:8000
Content-Type: multipart/form-data; boundary=----Boundary

------Boundary
Content-Disposition: form-data; name="file"; filename="frame.jpg"
Content-Type: image/jpeg

[binary image data]
------Boundary--
```

**Response (200 OK):**
```json
{
  "vehicle_count": 15,
  "traffic_density": "medium",
  "green_signal_time": 45,
  "detected_plates": ["DL01AB1234"],
  "bounding_boxes": [
    {
      "x": 100,
      "y": 150,
      "width": 80,
      "height": 100,
      "confidence": 0.95,
      "x_normalized": 0.156,
      "y_normalized": 0.3125
    }
  ],
  "confidence_score": 0.93,
  "alerts": [],
  "processing_time_ms": 125.5,
  "timestamp": "2026-02-24T12:00:00"
}
```

#### Health Check

```http
GET /api/v1/health HTTP/1.1
Host: localhost:8000
```

**Response (200 OK):**
```json
{
  "status": "healthy",
  "model_loaded": true,
  "app_version": "1.0.0"
}
```

#### Get Stats

```http
GET /api/v1/stats HTTP/1.1
Host: localhost:8000
```

**Response (200 OK):**
```json
{
  "active_connections": 5,
  "max_connections": 100,
  "version": "1.0.0"
}
```

### WebSocket Endpoints

#### Stream Traffic (WebSocket)

```
ws://localhost:8000/ws/traffic-stream/{client_id}
```

**Client Message (Frame):**
```json
{
  "type": "frame",
  "data": "<base64_encoded_jpeg_image>"
}
```

**Server Response (Success):**
```json
{
  "status": "success",
  "result": {
    "vehicle_count": 15,
    "traffic_density": "medium",
    ...
  }
}
```

**Server Response (Error):**
```json
{
  "status": "error",
  "message": "Failed to decode frame"
}
```

**Client Heartbeat:**
```json
{
  "type": "ping"
}
```

**Server Heartbeat Response:**
```json
{
  "status": "pong",
  "frames_processed": 42
}
```

---

## Configuration

### Backend Configuration (.env)

```bash
# FastAPI
DEBUG=False
LOG_LEVEL=INFO

# CORS
FRONTEND_URL=http://localhost:5173

# File Upload
UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=50
MAX_FRAME_SIZE_MB=10

# Processing
FRAME_TIMEOUT_SECONDS=30

# WebSocket
WS_MAX_CONNECTIONS=100
WS_HEARTBEAT_INTERVAL=30

# Rate Limiting
RATE_LIMIT_REQUESTS=100
RATE_LIMIT_WINDOW_SECONDS=60
```

### Frontend Configuration (.env.local)

```bash
# Backend URL
VITE_API_BASE_URL=http://localhost:8000

# Environment
VITE_APP_ENV=development
```

### CORS Configuration

CORS is automatically configured for frontend URL:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", ...],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)
```

---

## Performance Optimization

### Backend

1. **Model Singleton**: Model loaded once at startup
2. **Async Processing**: All I/O operations are async
3. **Connection Pooling**: WebSocket connections pooled
4. **Caching**: Avoid reloading models per request
5. **Rate Limiting**: Prevent resource exhaustion
6. **Timeout Handling**: 30-second timeout per request

### Frontend

1. **Frame Rate Limiting**: Configurable FPS (default 1 FPS)
2. **Quality Compression**: JPEG quality at 80% default
3. **Memoization**: React hooks use useCallback
4. **Cleanup**: Automatic interval/timeout cleanup
5. **Request Cancellation**: AbortController support
6. **Lazy Loading**: Components loaded on demand

### Network

- Frame size: ~30-50KB per JPEG at 80% quality
- Latency: ~200-500ms per frame (network + processing)
- Bandwidth: ~30-50 KB/s at 1 FPS
- WebSocket: More efficient for high-frequency streaming

---

## Deployment

### Docker Deployment (Backend)

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Build and run:
```bash
docker build -t gatisutra-backend .
docker run -p 8000:8000 gatisutra-backend
```

### Docker Compose

```yaml
version: '3'

services:
  backend:
    build: .
    ports:
      - "8000:8000"
    environment:
      - DEBUG=False
      - LOG_LEVEL=INFO
    volumes:
      - ./uploads:/app/uploads

  frontend:
    build:
      context: ./GatiSutra_frontend
    ports:
      - "3000:80"
    environment:
      - VITE_API_BASE_URL=http://backend:8000
```

### Production Deployment

**Backend:**
- Use HTTPS with SSL certificates
- Configure proper CORS origins
- Enable rate limiting
- Use Gunicorn/Uvicorn with multiple workers
- Set up logging and monitoring

**Frontend:**
- Build for production: `npm run build`
- Deploy to CDN (Vercel, Netlify, AWS S3)
- Use HTTPS
- Configure API base URL for production backend

---

## Troubleshooting

### Backend Issues

#### Model Not Loading
```
Error: Failed to load detection model
Solution: Check ai/best.pt exists and YOLO dependencies installed
```

#### CORS Error in Browser
```
Error: Access to XMLHttpRequest has been blocked by CORS policy
Solution: Update FRONTEND_URL in .env to match actual frontend URL
```

#### Port Already in Use
```
Error: Address already in use
Solution: 
- Change port: uvicorn main:app --port 8001
- Kill existing process: lsof -ti:8000 | xargs kill
```

#### WebSocket Connection Failed
```
Solution:
1. Check backend is running
2. Check FRONTEND_URL allows WebSocket
3. Check proxy/firewall allows WebSocket
4. Browser console for details
```

### Frontend Issues

#### Camera Permission Denied
```
Error: Camera access denied by user
Solution:
1. Check browser camera permissions
2. Check HTTPS (some browsers require it)
3. Check camera is installed
```

#### Frames Not Processing
```
Possible causes:
1. Backend URL incorrect - check .env.local
2. Backend not running - check http://localhost:8000
3. File size too large - adjust VITE_FRAME_SIZE_LIMIT
4. Browser console for errors
```

#### High Latency

Check:
1. Backend processing time (visible in results)
2. Network latency (Chrome DevTools)
3. Frame size (larger = slower)
4. Model loading time (visible in logs)

**Optimization:**
- Reduce frame rate
- Reduce quality
- Use WebSocket instead of REST
- Ensure backend has adequate CPU

---

## Next Steps & Enhancements

```
Potential improvements:
□ Add GPU support for model inference
□ Implement caching for repeated frames
□ Add multi-lane vehicle tracking
□ Implement vehicle classification (car/truck/bike)
□ Add traffic prediction using time-series
□ Build admin dashboard for analytics
□ Add webhook notifications for alerts
□ Implement mobile app support
```

---

## Support & Contributing

For issues, feature requests, or contributions:

1. Check existing issues in repository
2. Create detailed issue report with:
   - Steps to reproduce
   - Expected behavior
   - Actual behavior
   - Error logs
   - Environment info

---

**Version:** 1.0.0  
**Last Updated:** February 24, 2026  
**Status:** Production Ready ✅
