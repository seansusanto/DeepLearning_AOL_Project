from io import BytesIO
from pathlib import Path

from fastapi.testclient import TestClient
from PIL import Image

from backend.app import app, get_predictor
from backend.predictor import (
    CATEGORIES,
    ModelLocation,
    ModelNotTrainedError,
    resolve_model_location,
)


class StubPredictor:
    def __init__(self, *, trained: bool = True) -> None:
        self._trained = trained
        self.location = ModelLocation(
            path=Path("models/best.pt") if trained else Path("yolo11s-cls.pt"),
            version="stub-v1" if trained else "yolo11s-cls.pt",
            is_finetuned=trained,
        )

    def predict_image(self, image: Image.Image) -> dict:
        if not self._trained:
            raise ModelNotTrainedError("Model belum dilatih.")
        scores = {cat: (0.82 if cat == "plastic" else 0.02) for cat in CATEGORIES}
        ranked = sorted(
            ({"id": k, "score": v} for k, v in scores.items()),
            key=lambda item: item["score"],
            reverse=True,
        )
        return {
            "top_category": "plastic",
            "confidence": 0.82,
            "scores": scores,
            "ranked": ranked,
            "inference_ms": 12.3,
            "model_version": self.location.version,
            "is_finetuned": True,
        }


def _make_png_bytes() -> bytes:
    buf = BytesIO()
    Image.new("RGB", (64, 64), (120, 180, 90)).save(buf, format="PNG")
    return buf.getvalue()


def test_health_endpoint():
    app.dependency_overrides[get_predictor] = lambda: StubPredictor(trained=True)
    try:
        client = TestClient(app)
        response = client.get("/health")
        assert response.status_code == 200
        body = response.json()
        assert body["status"] == "ok"
        assert body["is_finetuned"] is True
        assert body["model_version"] == "stub-v1"
        assert len(body["categories"]) == 10
    finally:
        app.dependency_overrides.clear()


def test_predict_valid_image():
    app.dependency_overrides[get_predictor] = lambda: StubPredictor(trained=True)
    try:
        client = TestClient(app)
        response = client.post(
            "/predict",
            files={"file": ("bottle.png", _make_png_bytes(), "image/png")},
        )
        assert response.status_code == 200
        body = response.json()
        assert body["top_category"] == "plastic"
        assert body["confidence"] == 0.82
        assert set(body["scores"].keys()) == set(CATEGORIES)
        assert body["ranked"][0]["id"] == "plastic"
    finally:
        app.dependency_overrides.clear()


def test_predict_rejects_invalid_content_type():
    app.dependency_overrides[get_predictor] = lambda: StubPredictor(trained=True)
    try:
        client = TestClient(app)
        response = client.post(
            "/predict",
            files={"file": ("notes.txt", b"hello", "text/plain")},
        )
        assert response.status_code == 400
    finally:
        app.dependency_overrides.clear()


def test_predict_rejects_empty_and_corrupted_image():
    app.dependency_overrides[get_predictor] = lambda: StubPredictor(trained=True)
    try:
        client = TestClient(app)
        empty = client.post(
            "/predict",
            files={"file": ("empty.png", b"", "image/png")},
        )
        assert empty.status_code == 400

        corrupt = client.post(
            "/predict",
            files={"file": ("broken.png", b"not-a-real-image", "image/png")},
        )
        assert corrupt.status_code == 400
    finally:
        app.dependency_overrides.clear()


def test_predict_returns_503_when_model_not_trained():
    app.dependency_overrides[get_predictor] = lambda: StubPredictor(trained=False)
    try:
        client = TestClient(app)
        response = client.post(
            "/predict",
            files={"file": ("bottle.png", _make_png_bytes(), "image/png")},
        )
        assert response.status_code == 503
    finally:
        app.dependency_overrides.clear()


def test_resolve_model_location_prefers_models_best_over_base(tmp_path):
    (tmp_path / "yolo11s-cls.pt").write_bytes(b"base")
    loc_base = resolve_model_location(tmp_path)
    assert loc_base.is_finetuned is False
    assert loc_base.version == "yolo11s-cls.pt"

    (tmp_path / "models").mkdir()
    (tmp_path / "models" / "best.pt").write_bytes(b"finetuned")
    loc_best = resolve_model_location(tmp_path)
    assert loc_best.is_finetuned is True
    assert loc_best.version == "models/best.pt"
