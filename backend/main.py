"""
GatiSutra Traffic AI Backend
FastAPI application with YOLO vehicle detection and real-time processing
"""

import logging
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.config import settings
from backend.routes import traffic_router
from backend.services import get_traffic_service

# Configure logging
logging.basicConfig(
    level=settings.log_level,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create uploads directory
os.makedirs(settings.upload_dir, exist_ok=True)

# Initialize FastAPI app
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="AI-powered traffic management system with real-time detection"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=settings.cors_allow_credentials,
    allow_methods=settings.cors_allow_methods,
    allow_headers=settings.cors_allow_headers,
)

# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )

# Startup event - initialize services
@app.on_event("startup")
async def startup_event():
    logger.info(f"Starting {settings.app_name} v{settings.app_version}")
    service = get_traffic_service()
    if service.model_loaded:
        logger.info("✓ Traffic detection model ready")
    else:
        logger.warning("✗ Traffic detection model failed to load")

# Shutdown event
@app.on_event("shutdown")
async def shutdown_event():
    logger.info(f"Shutting down {settings.app_name}")

# Root endpoint
@app.get("/")
async def root():
    """Root endpoint with server status"""
    service = get_traffic_service()
    return {
        "name": settings.app_name,
        "version": settings.app_version,
        "status": "online",
        "model_status": "ready" if service.model_loaded else "failed"
    }

# Include routers
app.include_router(traffic_router)

# Legacy endpoints for backward compatibility
@app.post("/upload")
async def upload_video(file: "UploadFile"):
    """Legacy endpoint - redirects to new API"""
    from fastapi import UploadFile, status
    from backend.utils.video import read_video_frames
    from backend.ai.model import process_frame
    
    file_path = f"{settings.upload_dir}/{file.filename}"
    
    try:
        with open(file_path, "wb") as f:
            f.write(await file.read())
        return {"video_path": file_path, "status": "uploaded"}
    except Exception as e:
        logger.error(f"Upload failed: {e}")
        return {"error": str(e)}, 500

@app.websocket("/ws/process")
async def process_video(websocket: "WebSocket"):
    """Legacy WebSocket endpoint - use /ws/traffic-stream instead"""
    from backend.utils.video import read_video_frames
    from backend.ai.model import process_frame
    from fastapi import WebSocket
    
    await websocket.accept()
    
    try:
        video_path = await websocket.receive_text()
        
        for frame in read_video_frames(video_path):
            ai_result = process_frame(frame)
            await websocket.send_json(ai_result)
    
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
    finally:
        await websocket.close()


if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.debug,
        log_level=settings.log_level.lower()
    )
