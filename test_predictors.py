"""Smoke tests: python -m ai_modules.test_predictors"""
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from ai_modules.document_processing.extractor import process_document
from ai_modules.fraud_detection.predictor import detect_fraud
from ai_modules.query_classifier.predictor import classify_query
from ai_modules.sentiment_analysis.predictor import analyze_sentiment

for t in ["Fantastic support, thank you!", "Worst service ever, very disappointed", "I have a meeting on Monday"]:
    print(t, "->", analyze_sentiment(t))
for t in ["I want a refund", "app is crashing", "reset my password"]:
    print(t, "->", classify_query(t)["category"])
for args in [("T1", 120, 700, False), ("T2", 9000, 3, True)]:
    print(detect_fraud(*args))

body = "INVOICE\nInvoice Number: INV-2045\nBill To: Acme\nSubtotal: 1,000.00\nTotal Due: 1,180.00"
with tempfile.TemporaryDirectory() as tmp:
    img = Image.new("RGB", (900, 400), "white")
    ImageDraw.Draw(img).multiline_text((30, 30), body, fill="black", font=ImageFont.load_default(size=36), spacing=16)
    for name in ("scan.png", "scan.pdf"):  # image and image-only PDF both need OCR
        img.save(Path(tmp) / name)
        out = process_document(str(Path(tmp) / name), name)
        print(name, {k: v for k, v in out.items() if k != "extracted_text"})
        assert out["invoice_number"] == "INV-2045" and out["amount"] == 1180.0
print("OK")
