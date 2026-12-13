"""Menguji models/best.pt pada data test yang tidak dipakai saat training."""
from pathlib import Path

import matplotlib.pyplot as plt
from sklearn.metrics import ConfusionMatrixDisplay, classification_report
from ultralytics import YOLO

model = YOLO("models/best.pt")
classes = list(model.names.values())

actual, predicted = [], []
for class_name in classes:
    for result in model.predict(f"dataset/test/{class_name}", imgsz=256, stream=True, verbose=False):
        actual.append(class_name)
        predicted.append(result.names[result.probs.top1])

report = classification_report(actual, predicted, digits=3)
print(report)

Path("results").mkdir(exist_ok=True)
Path("results/classification_report.txt").write_text(report)

fig, ax = plt.subplots(figsize=(9, 8))
ConfusionMatrixDisplay.from_predictions(actual, predicted, labels=classes, cmap="Greens", xticks_rotation=45, ax=ax)
fig.tight_layout()
fig.savefig("results/confusion_matrix.png", dpi=150)
