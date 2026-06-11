from backend.ai.detector import detect_vehicles
from backend.ai.signal import signal_time
from backend.ai.ocr import read_plate

def process_frame(frame, frame_id=0):
    vehicle_count, boxes = detect_vehicles(frame)

    signal_duration = signal_time(vehicle_count)

    plate = None
    if frame_id % 10 == 0:  
        plate = read_plate(frame)

    return {
        "vehicle_count": vehicle_count,
        "green_signal_time": signal_duration,
        "detected_plate": plate
    }
