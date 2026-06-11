"""
API routes for traffic frame processing
Includes REST endpoint and WebSocket for streaming
"""

import logging
import cv2
import numpy as np
import json
import asyncio
import base64
from io import BytesIO
from typing import Optional

from fastapi import APIRouter, UploadFile, File, WebSocket, HTTPException, Request
from fastapi.responses import JSONResponse
import aiofiles

from backend.config import settings
from backend.schemas import ProcessFrameResponse
from backend.services import get_traffic_service

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1",
    tags=["traffic"],
)

# Track active WebSocket connections for rate limiting
active_connections: dict = {}


class RateLimiter:
    """Simple token bucket rate limiter"""
    
    def __init__(self, max_requests: int, window_seconds: int):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.requests = []
    
    def is_allowed(self) -> bool:
        """Check if request is allowed"""
        import time
        now = time.time()
        # Remove old requests outside window
        self.requests = [req_time for req_time in self.requests 
                        if now - req_time < self.window_seconds]
        
        if len(self.requests) < self.max_requests:
            self.requests.append(now)
            return True
        return False


class ConnectionRateLimiter:
    """Per-connection rate limiter"""
    limiters = {}
    
    @classmethod
    def get_limiter(cls, client_id: str) -> RateLimiter:
        if client_id not in cls.limiters:
            cls.limiters[client_id] = RateLimiter(
                settings.rate_limit_requests,
                settings.rate_limit_window_seconds
            )
        return cls.limiters[client_id]


def validate_image_file(file: UploadFile) -> bool:
    """Validate uploaded image file"""
    if not file.content_type in settings.allowed_image_types:
        return False
    return True


def frame_to_base64(frame: np.ndarray) -> str:
    """Convert numpy array frame to base64 string"""
    _, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
    return base64.b64encode(buffer).decode('utf-8')


def base64_to_frame(b64_string: str) -> Optional[np.ndarray]:
    """Convert base64 string to numpy array frame"""
    try:
        frame_data = base64.b64decode(b64_string)
        nparr = np.frombuffer(frame_data, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return frame
    except Exception as e:
        logger.error(f"Error decoding base64 frame: {e}")
        return None


@router.get("/health")
async def health_check():
    """Health check endpoint"""
    service = get_traffic_service()
    return {
        "status": "healthy",
        "model_loaded": service.model_loaded,
        "app_version": settings.app_version
    }


@router.post("/stream/process-frame")
async def process_frame_endpoint(
    file: UploadFile = File(...)
) -> ProcessFrameResponse:
    """
    Process a single video frame using the traffic AI model
    
    Args:
        file: Image file (JPEG, PNG, WebP)
        
    Returns:
        ProcessFrameResponse with vehicle count, density, signal time, etc.
        
    Raises:
        HTTPException: For invalid file or processing errors
    """
    
    # Validate file type
    if not validate_image_file(file):
        logger.warning(f"Invalid file type: {file.content_type}")
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed: {', '.join(settings.allowed_image_types)}"
        )
    
    # Check file size
    file_content = await file.read()
    file_size_mb = len(file_content) / (1024 * 1024)
    
    if file_size_mb > settings.max_frame_size_mb:
        raise HTTPException(
            status_code=413,
            detail=f"Frame size exceeds limit of {settings.max_frame_size_mb}MB"
        )
    
    try:
        # Convert file bytes to numpy array
        nparr = np.frombuffer(file_content, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if frame is None or frame.size == 0:
            raise ValueError("Failed to decode image")
        
        # Process frame
        service = get_traffic_service()
        result = service.process_frame(frame)
        
        logger.info(f"Frame processed successfully: {result.vehicle_count} vehicles")
        return result
        
    except ValueError as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        logger.error(f"Model error: {e}")
        raise HTTPException(status_code=503, detail="Model service unavailable")
    except Exception as e:
        logger.error(f"Unexpected error processing frame: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")
    finally:
        await file.close()


@router.websocket("/ws/traffic-stream/{client_id}")
async def websocket_stream(websocket: WebSocket, client_id: str):
    """
    WebSocket endpoint for real-time traffic frame processing
    
    Client sends base64-encoded frames, server responds with AI analysis
    
    Protocol:
        Client -> {"type": "frame", "data": "<base64_frame>"}
        Server <- {"status": "processing", ...}
        Server <- {"status": "complete", "result": {...}}
    
    Args:
        client_id: Unique client identifier for rate limiting and logging
    """
    
    await websocket.accept()
    active_connections[client_id] = websocket
    rate_limiter = ConnectionRateLimiter.get_limiter(client_id)
    service = get_traffic_service()
    frame_count = 0
    
    logger.info(f"WebSocket connected: {client_id}")
    
    try:
        while True:
            try:
                # Receive frame data with timeout
                data = await asyncio.wait_for(
                    websocket.receive_json(),
                    timeout=settings.frame_timeout_seconds
                )
                
                # Check rate limit
                if not rate_limiter.is_allowed():
                    await websocket.send_json({
                        "status": "error",
                        "message": "Rate limit exceeded"
                    })
                    continue
                
                frame_type = data.get("type")
                
                if frame_type == "frame":
                    frame_data = data.get("data")
                    
                    if not frame_data:
                        await websocket.send_json({
                            "status": "error",
                            "message": "No frame data provided"
                        })
                        continue
                    
                    # Decode frame
                    frame = base64_to_frame(frame_data)
                    if frame is None:
                        await websocket.send_json({
                            "status": "error",
                            "message": "Failed to decode frame"
                        })
                        continue
                    
                    # Process frame
                    try:
                        result = service.process_frame(frame, frame_id=frame_count, stream_id=client_id)
                        frame_count += 1
                        
                        # Send response
                        await websocket.send_json({
                            "status": "success",
                            "result": result.model_dump(mode='json')
                        })
                        
                    except Exception as e:
                        logger.error(f"Error processing frame in WebSocket: {e}")
                        await websocket.send_json({
                            "status": "error",
                            "message": f"Processing failed: {str(e)}"
                        })
                
                elif frame_type == "ping":
                    # Heartbeat for keeping connection alive
                    await websocket.send_json({
                        "status": "pong",
                        "frames_processed": frame_count
                    })
                
                elif frame_type == "close":
                    break
                
            except asyncio.TimeoutError:
                logger.warning(f"WebSocket timeout for client: {client_id}")
                break
            except json.JSONDecodeError as e:
                logger.error(f"Invalid JSON from client {client_id}: {e}")
                await websocket.send_json({
                    "status": "error",
                    "message": "Invalid JSON format"
                })
            
    except Exception as e:
        logger.error(f"WebSocket error for {client_id}: {e}", exc_info=True)
    
    finally:
        if client_id in active_connections:
            del active_connections[client_id]
        await websocket.close()
        logger.info(f"WebSocket disconnected: {client_id} (processed {frame_count} frames)")


@router.get("/stats")
async def get_stats():
    """Get server statistics"""
    return {
        "active_connections": len(active_connections),
        "max_connections": settings.ws_max_connections,
        "version": settings.app_version
    }
