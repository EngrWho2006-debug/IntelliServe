from ai_modules.common import load

REPLIES = {
    "Billing": "Please share your invoice number or billing email so we can check the charge.",
    "Refund": "Please share your order ID so we can check refund eligibility.",
    "Technical": "Sorry for the trouble. Please share the error message and the time it happened.",
    "Account": "We can help with your account. Please confirm your registered email.",
    "General": "Thanks for contacting us. A support specialist will follow up shortly.",
}


def classify_query(query_text: str) -> dict:
    model = load("query_classifier")
    probs = model.predict_proba([query_text])[0]
    i = probs.argmax()
    category = str(model.classes_[i])
    return {"category": category, "confidence": round(float(probs[i]), 3),
            "suggested_response": REPLIES[category]}
