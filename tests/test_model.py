"""Tes model yang dipakai website. Jalankan: python -m pytest"""
from pathlib import Path

import pytest
from PIL import Image, ImageOps
from ultralytics import YOLO

ROOT = Path(__file__).parent.parent
IMAGES = sorted((ROOT / "tests" / "images").iterdir())


@pytest.mark.parametrize("file", ["models/best.pt", "frontend/public/model.onnx"])
def test_prediksi_gambar_sampah(file):
    model = YOLO(ROOT / file, task="classify")
    benar = 0
    for path in IMAGES:
        # Sama seperti di website: gambar jadi 256x256 dengan bingkai abu-abu
        image = ImageOps.pad(Image.open(path).convert("RGB"), (256, 256), color=(114, 114, 114))
        result = model.predict(image, imgsz=256, device="cpu", verbose=False)[0]
        assert len(result.names) == 10
        assert float(result.probs.data.sum()) == pytest.approx(1, abs=0.01)
        benar += result.names[result.probs.top1] == path.stem
    # trash.jpg (bungkus kopi di atas kertas) masih salah ditebak sebagai paper
    assert benar >= 9
