import easyocr

reader = easyocr.Reader(['en'], gpu=False)

def read_plate(frame):
    """
    Extract number plate text from a frame
    """
    results = reader.readtext(frame)

    if not results:
        return None

    return " ".join([r[1] for r in results])
