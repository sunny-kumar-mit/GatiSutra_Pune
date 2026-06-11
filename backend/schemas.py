"""
Pydantic schemas for request/response validation
"""

from pydantic import BaseModel, Field, validator
from typing import List, Optional
from datetime import datetime


class ProcessFrameResponse(BaseModel):
    """Response schema for frame processing"""
    
    vehicle_count: int = Field(ge=0, description="Number of vehicles detected")
    smoothed_vehicle_count: Optional[float] = Field(None, description="Smoothed vehicle count (moving average)")
    traffic_density: str = Field(description="Traffic density level: low, medium, high, critical")
    green_signal_time: int = Field(ge=20, le=120, description="Recommended green signal duration in seconds")
    detected_plates: List[str] = Field(default_factory=list, description="Detected number plates")
    bounding_boxes: List[dict] = Field(default_factory=list, description="Bounding boxes for detected vehicles")
    confidence_score: float = Field(ge=0.0, le=1.0, description="Model confidence score")
    alerts: List[str] = Field(default_factory=list, description="Any alerts detected")
    processing_time_ms: float = Field(description="Model inference time in milliseconds")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Server timestamp")
    
    class Config:
        schema_extra = {
            "example": {
                "vehicle_count": 15,
                "smoothed_vehicle_count": 13.4,
                "traffic_density": "medium",
                "green_signal_time": 45,
                "detected_plates": ["DL01AB1234", "DL02CD5678"],
                "bounding_boxes": [
                    {"x": 100, "y": 150, "width": 80, "height": 100, "confidence": 0.95},
                    {"x": 250, "y": 200, "width": 75, "height": 95, "confidence": 0.92}
                ],
                "confidence_score": 0.93,
                "alerts": [],
                "processing_time_ms": 125.5,
                "timestamp": "2026-02-24T12:00:00"
            }
        }


class StreamFrameRequest(BaseModel):
    """Request schema for frame in WebSocket streaming"""
    frame_data: str = Field(description="Base64 encoded frame image")
    stream_id: str = Field(description="Unique stream identifier")


class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    model_loaded: bool
    version: str = "1.0.0"
