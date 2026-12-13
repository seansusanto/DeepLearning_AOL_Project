from io import BytesIO
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageOps
from ultralytics import YOLO

MODEL_PATH = Path(__file__).parent.parent / "models" / "best.pt"
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

model = YOLO(MODEL_PATH)

app = FastAPI(title="PILAH API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/predict")
def predict(file: UploadFile = File(...)):
    data = file.file.read()
    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(413, "Ukuran gambar melebihi batas maksimal 10 MB.")

    try:
        image = Image.open(BytesIO(data))
        # Foto dari HP sering tersimpan miring, jadi diputar sesuai data EXIF
        image = ImageOps.exif_transpose(image).convert("RGB")
        # Dataset training memakai bingkai abu-abu agar gambar persegi, jadi disamakan
        image = ImageOps.pad(image, (256, 256), color=(114, 114, 114))
    except Exception:
        raise HTTPException(400, "File tidak dapat dibaca sebagai gambar.")

    result = model.predict(image, imgsz=256, verbose=False)[0]
    scores = {result.names[i]: float(p) for i, p in enumerate(result.probs.data)}
    return {"scores": scores, "inference_ms": round(result.speed["inference"], 1)}
