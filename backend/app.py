from __future__ import annotations

import os
from io import BytesIO
from typing import Any

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

from backend.predictor import CATEGORIES, ModelNotTrainedError, WastePredictor

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/bmp",
}

_default_predictor = WastePredictor()


def get_predictor() -> WastePredictor:
    return _default_predictor


def _cors_origins() -> list[str]:
    raw = os.environ.get(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8443,http://127.0.0.1:8443",
    )
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


app = FastAPI(
    title="PILAH Waste Classification API",
    description="Inference API untuk klasifikasi 10 kategori sampah berbasis YOLO11.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health(predictor: WastePredictor = Depends(get_predictor)) -> dict[str, Any]:
    loc = predictor.location
    return {
        "status": "ok",
        "model_available": loc.path is not None,
        "model_version": loc.version,
        "is_finetuned": loc.is_finetuned,
        "categories": list(CATEGORIES),
    }


@app.post("/predict")
async def predict(
    file: UploadFile = File(...),
    predictor: WastePredictor = Depends(get_predictor),
) -> dict[str, Any]:
    if file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Format file tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.",
        )

    payload = await file.read()
    if not payload:
        raise HTTPException(status_code=400, detail="File gambar kosong.")

    if len(payload) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Ukuran gambar melebihi batas maksimal 10 MB.",
        )

    try:
        with Image.open(BytesIO(payload)) as img:
            img.load()
            image = img.copy()
    except (UnidentifiedImageError, OSError) as exc:
        raise HTTPException(
            status_code=400,
            detail="File tidak dapat dibaca sebagai gambar yang valid.",
        ) from exc

    try:
        return predictor.predict_image(image)
    except ModelNotTrainedError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
