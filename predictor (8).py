from ai_modules.common import load


def analyze_sentiment(feedback_text: str) -> dict:
    model = load("sentiment")
    probs = model.predict_proba([feedback_text])[0]
    i = probs.argmax()
    return {"sentiment": str(model.classes_[i]), "confidence": round(float(probs[i]), 3)}
