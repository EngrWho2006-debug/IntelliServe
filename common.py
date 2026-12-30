"""Shared paths, data download, model load/save and evaluation helpers."""
import json
import urllib.request
from functools import lru_cache
from pathlib import Path

import joblib
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

ROOT = Path(__file__).parent
DATA, MODELS, REPORTS = ROOT / "data", ROOT / "models", ROOT / "reports"


def download(url: str, name: str) -> Path:
    DATA.mkdir(exist_ok=True)
    path = DATA / name
    if not path.exists():
        urllib.request.urlretrieve(url, path)
    return path


def save(model, name: str) -> None:
    MODELS.mkdir(exist_ok=True)
    joblib.dump(model, MODELS / f"{name}.pkl")


@lru_cache(maxsize=None)
def load(name: str):
    path = MODELS / f"{name}.pkl"
    if not path.exists():
        raise FileNotFoundError(f"{path} missing. Run: python -m ai_modules.train_all")
    return joblib.load(path)


def evaluate(name: str, y_true, y_pred, note: str = "") -> str:
    REPORTS.mkdir(exist_ok=True)
    labels = sorted(set(y_true))
    text = (
        f"## {name}\n\n{note}\n\nAccuracy: {accuracy_score(y_true, y_pred):.4f}\n\n"
        f"```\n{classification_report(y_true, y_pred, digits=3, zero_division=0)}\n"
        f"Confusion matrix (rows=true, cols=predicted), labels={json.dumps([str(l) for l in labels])}\n"
        f"{confusion_matrix(y_true, y_pred, labels=labels)}\n```\n"
    )
    (REPORTS / f"{name}.md").write_text(text, encoding="utf-8")
    print(text)
    return text
