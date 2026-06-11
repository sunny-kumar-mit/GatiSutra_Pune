"""
Service layer for AI model inference
Handles model loading, frame processing, and result compilation
"""

import cv2
import numpy as np
import logging
from typing import Tuple, List, Dict, Optional
from datetime import datetime
import time
from backend.ai.detector import detect_vehicles
from backend.ai.signal import signal_time
from collections import deque
from backend.ai.ocr import read_plate
from backend.schemas import ProcessFrameResponse

logger = logging.getLogger(__name__)


class TrafficAnalysisService:
    """
    Service for processing traffic frames and running inference
    Model is loaded once at service initialization
    """
    
    def __init__(self):
        self.model_loaded = False
        self._initialize_model()
        # Per-stream recent vehicle counts for smoothing
        self._recent_counts: dict[str, deque] = {}
    
    def _initialize_model(self):
        """Initialize the YOLO model (loaded once in detector module)"""
        try:
            # Model is globally loaded in detector.py
            from backend.ai.detector import model
            self.model = model
            self.model_loaded = True
            logger.info("Traffic detection model loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load detection model: {e}")
            self.model_loaded = False
    
    def _classify_traffic_density(self, vehicle_count: int, frame_height: int, frame_width: int) -> str:
        """
        Classify traffic density based on vehicle count and frame area
        """
        frame_area = frame_height * frame_width
        vehicles_per_area = vehicle_count / (frame_area / 100000)  # vehicles per 100k pixels
        
        if vehicles_per_area < 0.5:
            return "low"
        elif vehicles_per_area < 1.5:
            return "medium"
        elif vehicles_per_area < 3.0:
            return "high"
        else:
            return "critical"
    
    def _extract_bounding_boxes(self, boxes, frame_height: int, frame_width: int) -> List[Dict]:
        """
        Extract bounding box information from YOLO results
        Normalize coordinates to frame dimensions
        """
        bbox_list = []
        for box in boxes:
            try:
                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                conf = float(box.conf[0].cpu().numpy())
                
                bbox_list.append({
                    "x": int(x1),
                    "y": int(y1),
                    "width": int(x2 - x1),
                    "height": int(y2 - y1),
                    "confidence": float(round(float(conf), 3)),
                    "x_normalized": float(round(float(x1) / float(frame_width), 4)),
                    "y_normalized": float(round(float(y1) / float(frame_height), 4))
                })
            except Exception as e:
                logger.error(f"Error extracting bounding box: {e}")
        
        return bbox_list
    
    def _detect_alerts(self, vehicle_count: int, density: str, confidence: float) -> List[str]:
        """
        Generate alerts based on traffic conditions
        """
        alerts = []
        
        if density == "critical":
            alerts.append("CRITICAL_CONGESTION")
        elif density == "high":
            alerts.append("HIGH_TRAFFIC")
        
        if confidence < 0.7:
            alerts.append("LOW_CONFIDENCE_DETECTION")
        
        return alerts
    
    def process_frame(self, frame: np.ndarray, frame_id: int = 0, stream_id: Optional[str] = None) -> ProcessFrameResponse:
        """
        Process a single frame through the AI model
        
        Args:
            frame: numpy array (BGR format from OpenCV)
            frame_id: Optional frame identifier for selective processing
            
        Returns:
            ProcessFrameResponse with structured AI analysis
        """
        if not self.model_loaded:
            raise RuntimeError("Model not loaded. Cannot process frame.")
        
        if frame is None or frame.size == 0:
            raise ValueError("Invalid frame provided")
        
        start_time = time.time()
        
        try:
            frame_height, frame_width = frame.shape[:2]
            
            # Detect vehicles
            vehicle_count, boxes = detect_vehicles(frame)
            
            # Maintain per-stream sliding window for smoothing when stream_id provided
            if stream_id:
                dq = self._recent_counts.get(stream_id)
                if dq is None:
                    dq = deque(maxlen=5)
                    self._recent_counts[stream_id] = dq
                dq.append(int(vehicle_count))
                smoothed_count = float(sum(dq) / len(dq))
            else:
                smoothed_count = float(vehicle_count)

            # Classify traffic density
            traffic_density = self._classify_traffic_density(
                vehicle_count, frame_height, frame_width
            )
            
            # Get signal recommendation based on smoothed count
            signal_duration = signal_time(smoothed_count)
            
            # Extract bounding boxes (non-blocking)
            bounding_boxes = self._extract_bounding_boxes(boxes, frame_height, frame_width)
            
            # Plate detection (every 10th frame to reduce computation)
            plates = []
            if frame_id % 10 == 0 and vehicle_count > 0:
                try:
                    plate_text = read_plate(frame)
                    if plate_text:
                        plates = [plate_text]
                except Exception as e:
                    logger.warning(f"OCR processing failed: {e}")
            
            # Calculate confidence (weighted average of detections)
            confidence_score = float(boxes.conf.mean()) if len(boxes) > 0 else 0.0
            
            # Generate alerts
            alerts = self._detect_alerts(vehicle_count, traffic_density, confidence_score)
            
            processing_time = (time.time() - start_time) * 1000  # Convert to ms
            
            response = ProcessFrameResponse(
                vehicle_count=int(vehicle_count),
                smoothed_vehicle_count=float(round(smoothed_count, 2)),
                traffic_density=traffic_density,
                green_signal_time=int(signal_duration),
                detected_plates=plates,
                bounding_boxes=bounding_boxes,
                confidence_score=round(confidence_score, 4),
                alerts=alerts,
                processing_time_ms=round(processing_time, 2)
            )
            
            logger.info(
                f"Frame processed: vehicles={vehicle_count}, "
                f"density={traffic_density}, signal={signal_duration}s"
            )
            
            return response
            
        except Exception as e:
            logger.error(f"Error processing frame: {e}", exc_info=True)
            raise


# Global service instance (loaded once)
_traffic_service: Optional[TrafficAnalysisService] = None


def get_traffic_service() -> TrafficAnalysisService:
    """
    Get or create the traffic analysis service (singleton pattern)
    """
    global _traffic_service
    if _traffic_service is None:
        _traffic_service = TrafficAnalysisService()
    return _traffic_service
