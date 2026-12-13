"""Tes API memakai model asli. Jalankan: python -m pytest"""
from io import BytesIO
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from backend.app import app

client = TestClient(app)
IMAGES = Path(__file__).parent / "images"


def predict(data):
    return client.post("/predict", files={"file": ("gambar.jpg", data)})


def test_prediksi_gambar_sampah():
    benar = 0
    for path in IMAGES.iterdir():
        scores = predict(path.read_bytes()).json()["scores"]
        assert len(scores) == 10
        assert sum(scores.values()) == pytest.approx(1, abs=0.01)
        benar += max(scores, key=scores.get) == path.stem
    # trash.jpg (bungkus kopi di atas kertas) masih salah ditebak sebagai paper
    assert benar >= 9


def test_gambar_png_transparan():
    buffer = BytesIO()
    Image.new("RGBA", (300, 100)).save(buffer, "PNG")
    assert predict(buffer.getvalue()).status_code == 200


def test_file_bukan_gambar_ditolak():
    assert predict(b"bukan gambar").status_code == 400


def test_file_lebih_dari_10_mb_ditolak():
    assert predict(b"0" * (10 * 1024 * 1024 + 1)).status_code == 413
