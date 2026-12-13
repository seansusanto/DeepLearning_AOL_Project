"""Melatih YOLO11s-cls untuk 10 kategori sampah. Hasil: models/best.pt"""
import random
import shutil
from pathlib import Path

import kagglehub
import torch
from ultralytics import YOLO

DATASET = Path("dataset")
SEED = 42


def split_dataset():
    """Bagi dataset per kelas: 80% train, 10% val, 10% test."""
    source = Path(kagglehub.dataset_download("sumn2u/garbage-classification-v2")) / "standardized_256"
    random.seed(SEED)
    for class_dir in sorted(source.iterdir()):
        images = sorted(class_dir.iterdir())
        random.shuffle(images)
        n = len(images) // 10
        parts = {"test": images[:n], "val": images[n:2 * n], "train": images[2 * n:]}
        for split, files in parts.items():
            target = DATASET / split / class_dir.name
            target.mkdir(parents=True)
            for file in files:
                shutil.copy(file, target)
        print(class_dir.name, {split: len(files) for split, files in parts.items()})


if __name__ == "__main__":
    if not DATASET.exists():
        split_dataset()

    # batch, lr0, dropout = konfigurasi terbaik dari sweep di Klasifikasi_Sampah.ipynb
    model = YOLO("yolo11s-cls.pt")
    model.train(
        data=str(DATASET.resolve()),
        epochs=10,
        imgsz=256,
        batch=32,
        lr0=0.0005,
        dropout=0.0,
        optimizer="AdamW",
        seed=SEED,
        device=0 if torch.cuda.is_available() else "cpu",
    )

    Path("models").mkdir(exist_ok=True)
    shutil.copy(model.trainer.best, "models/best.pt")
    print("Model disimpan di models/best.pt")

    # Versi ONNX dipakai frontend untuk menjalankan model di browser
    onnx_path = YOLO("models/best.pt").export(format="onnx", imgsz=256)
    shutil.move(onnx_path, "frontend/public/model.onnx")
