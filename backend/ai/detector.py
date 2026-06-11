from ultralytics import YOLO
import cv2
import os

# Load model ONCE – use __file__-relative path so it works from any cwd
_MODEL_PATH = os.path.join(os.path.dirname(__file__), "best.pt")
model = YOLO(_MODEL_PATH)

def detect_vehicles(frame):
    """
    frame: numpy array (BGR)
    returns: vehicle count + boxes
    """
    results = model.predict(
        source=frame,
        conf=0.5,
        imgsz=640,
        verbose=False
    )

    boxes = results[0].boxes
    vehicle_count = len(boxes)

    return vehicle_count, boxes
