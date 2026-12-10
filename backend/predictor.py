from __future__ import annotations

import json
import os
from dataclasses import dataclass
from pathlib import Path
from time import perf_counter
from typing import Any

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]

CATEGORIES: tuple[str, ...] = (
    "plastic",
    "glass",
    "paper",
    "metal",
    "battery",
    "biological",
    "cardboard",
    "clothes",
    "shoes",
    "trash",
)

# Normalize common dataset label aliases to the canonical 10 PILAH categories.
LABEL_ALIASES: dict[str, str] = {
    "organic": "biological",
    "white-glass": "glass",
    "green-glass": "glass",
    "brown-glass": "glass",
    "general": "trash",
}


class ModelNotTrainedError(RuntimeError):
    """Raised when only an untrained base checkpoint is available."""


@dataclass(frozen=True)
class ModelLocation:
    path: Path | None
    version: str
    is_finetuned: bool


def resolve_model_location(root: Path = ROOT) -> ModelLocation:
    """Locate the best available model checkpoint in priority order."""
    env_model = os.environ.get("MODEL_PATH")
    if env_model:
        candidate = Path(env_model).expanduser().resolve()
        if candidate.is_file():
            is_base = candidate.name in {"yolo11n-cls.pt", "yolo11s-cls.pt"}
            return ModelLocation(path=candidate, version=candidate.name, is_finetuned=not is_base)

    active_file = root / "artifacts" / "active.json"
    if active_file.is_file():
        try:
            version = json.loads(active_file.read_text(encoding="utf-8"))["version"]
            release_model = root / "artifacts" / "releases" / version / "model.pt"
            if release_model.is_file():
                return ModelLocation(path=release_model, version=version, is_finetuned=True)
        except (KeyError, ValueError, OSError):
            pass

    custom_best = root / "models" / "best.pt"
    if custom_best.is_file():
        return ModelLocation(path=custom_best, version="models/best.pt", is_finetuned=True)

    for base_name in ("yolo11s-cls.pt", "yolo11n-cls.pt"):
        base_path = root / base_name
        if base_path.is_file():
            return ModelLocation(path=base_path, version=base_name, is_finetuned=False)

    return ModelLocation(path=None, version="unavailable", is_finetuned=False)


def normalize_label(raw_label: str) -> str:
    cleaned = raw_label.strip().lower()
    return LABEL_ALIASES.get(cleaned, cleaned)


class WastePredictor:
    """Lazy-loading YOLO classification wrapper for waste images."""

    def __init__(self, root: Path = ROOT, imgsz: int = 256, device: str = "cpu") -> None:
        self.root = root
        self.imgsz = imgsz
        self.device = device
        self._model: Any = None
        self._location: ModelLocation = resolve_model_location(root)

    @property
    def location(self) -> ModelLocation:
        return self._location

    def _load_model(self) -> Any:
        if self._model is not None:
            return self._model

        self._location = resolve_model_location(self.root)
        if self._location.path is None:
            raise ModelNotTrainedError(
                "Model klasifikasi belum ditemukan. Jalankan training MLOps atau letakkan model terlatih di models/best.pt."
            )

        from ultralytics import YOLO

        self._model = YOLO(str(self._location.path))
        return self._model

    def predict_image(self, image: Image.Image) -> dict[str, Any]:
        model = self._load_model()
        prepared = ImageOps.exif_transpose(image).convert("RGB")

        started = perf_counter()
        results = model.predict(
            [prepared],
            imgsz=self.imgsz,
            device=self.device,
            verbose=False,
        )
        elapsed_ms = (perf_counter() - started) * 1000.0

        prediction = results[0]
        raw_names: dict[int, str] = prediction.names
        probs_tensor = prediction.probs.data.tolist()

        scores: dict[str, float] = {category: 0.0 for category in CATEGORIES}
        matched_categories = 0
        for idx, prob in enumerate(probs_tensor):
            canonical = normalize_label(str(raw_names.get(idx, "")))
            if canonical in scores:
                scores[canonical] += float(prob)
                matched_categories += 1

        if matched_categories < 2:
            raise ModelNotTrainedError(
                "Bobot model yang terpasang masih berupa base pretrained ImageNet, bukan model klasifikasi 10 kategori sampah. "
                "Jalankan `python -m mlops.pipeline train` atau simpan bobot hasil fine-tuning di `models/best.pt`."
            )

        total = sum(scores.values())
        if total > 0:
            scores = {key: value / total for key, value in scores.items()}

        ranked = sorted(
            ({"id": key, "score": value} for key, value in scores.items()),
            key=lambda item: item["score"],
            reverse=True,
        )
        top = ranked[0]

        return {
            "top_category": top["id"],
            "confidence": top["score"],
            "scores": scores,
            "ranked": ranked,
            "inference_ms": round(elapsed_ms, 2),
            "model_version": self._location.version,
            "is_finetuned": self._location.is_finetuned,
        }
