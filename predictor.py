import numpy as np

from ai_modules.common import load
from ai_modules.fraud_detection.train import features


def detect_fraud(transaction_id: str, amount: float, account_age_days: int, location_change: bool) -> dict:
    m = load("fraud")
    raw = -m["model"].score_samples(features([[amount, account_age_days, location_change]]))[0]
    # Map so that the learned threshold equals 0.70 ("suspicious"). Not a probability.
    risk = float(np.interp(raw, [m["low"], m["threshold"], m["high"]], [0.0, 0.70, 1.0]))
    status = "suspicious" if risk >= 0.70 else "flagged" if risk >= 0.45 else "approved"
    reasons = []
    if amount >= 2000:
        reasons.append(f"high amount ({amount:,.2f})")
    if account_age_days < 60:
        reasons.append(f"new account ({account_age_days} days)")
    if location_change:
        reasons.append("location change")
    reason = "; ".join(reasons) or ("unusual pattern" if status != "approved" else "normal pattern")
    return {"risk_score": round(risk, 3), "status": status, "reason": f"[{transaction_id}] {reason}"}
