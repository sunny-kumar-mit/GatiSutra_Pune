def signal_time(vehicle_count: float) -> int:
    """
    Compute green signal duration from vehicle count (can be smoothed float).
    Uses a simple linear scaling with sensible bounds to avoid extreme jumps.
    """
    try:
        vc = float(vehicle_count)
    except Exception:
        vc = 0.0

    # Base minimum and maximum durations
    min_t = 20
    max_t = 120

    # Scale factor (seconds added per vehicle)
    scale = 1.5

    duration = int(max(min_t, min(max_t, round(min_t + vc * scale))))
    return duration
