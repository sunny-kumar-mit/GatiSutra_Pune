import cv2

def read_video_frames(video_path):
    cap = cv2.VideoCapture(video_path)

    if not cap.isOpened():
        raise Exception("Could not open video")

    while True:
        ret, frame = cap.read()
        if not ret:
            break
        yield frame

    cap.release()
