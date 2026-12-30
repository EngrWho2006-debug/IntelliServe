"""Anomaly detection on SYNTHETIC data matching the backend's three inputs."""
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.metrics import f1_score

from ai_modules.common import evaluate, save


def make_data(n_normal, n_fraud, rng):
    normal = np.column_stack([
        rng.lognormal(5.3, 0.9, n_normal),
        rng.integers(30, 2000, n_normal),
        rng.random(n_normal) < 0.05])
    fraud = np.column_stack([
        rng.lognormal(8.0, 0.8, n_fraud),
        rng.integers(0, 90, n_fraud),
        rng.random(n_fraud) < 0.7])
    x = np.vstack([normal, fraud]).astype(float)
    return x, np.r_[np.zeros(n_normal), np.ones(n_fraud)]


def features(x):
    x = np.array(x, dtype=float)
    x[:, 0] = np.log1p(x[:, 0])
    x[:, 1] = np.log1p(x[:, 1])
    return x


def main():
    rng = np.random.default_rng(42)
    train, _ = make_data(10000, 0, rng)
    model = IsolationForest(n_estimators=200, random_state=42).fit(features(train))
    x_val, y_val = make_data(4000, 200, rng)
    s_val = -model.score_samples(features(x_val))
    threshold = max(np.quantile(s_val, np.linspace(0.8, 0.995, 80)),
                    key=lambda t: f1_score(y_val, s_val >= t))
    x_te, y_te = make_data(4000, 200, rng)
    pred = -model.score_samples(features(x_te)) >= threshold
    names = np.array(["normal", "suspicious"])
    evaluate("fraud_detection", names[y_te.astype(int)], names[pred.astype(int)],
             "Isolation Forest trained on synthetic normal transactions only; threshold picked on a "
             "validation set. SYNTHETIC data: these numbers do not show real-world fraud performance.")
    save({"model": model, "threshold": float(threshold),
          "low": float(np.quantile(s_val, 0.01)), "high": float(s_val.max())}, "fraud")


if __name__ == "__main__":
    main()
