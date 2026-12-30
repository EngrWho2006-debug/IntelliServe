# IntelliServe AI: Member 3 (AI/ML)

Contract (function names and outputs): see README.md in this folder.

## Setup (run from the repository root, Python 3.10+)
    pip install -r ai_modules/requirements.txt
    python -m ai_modules.train_all        # downloads data, trains, saves .pkl, writes reports
    python -m ai_modules.test_predictors

OCR also needs the Tesseract program installed (Windows: UB Mannheim installer, then add it to PATH).

## Modules
| Module | Algorithm | Dataset |
|---|---|---|
| sentiment_analysis | TF-IDF + Logistic Regression | Twitter US Airline Sentiment (Kaggle, CrowdFlower; CC BY-NC-SA 4.0, fetched from a GitHub mirror) |
| query_classifier | Word + character TF-IDF + Logistic Regression | Bitext customer support (CDLA-Sharing-1.0) + synthetic Technical examples |
| fraud_detection | Isolation Forest (anomaly detection) | Synthetic |
| document_processing | pdfplumber, Tesseract OCR, regex, TF-IDF + Logistic Regression | Synthetic templates |

## Performance and testing
Full precision, recall, F1 and confusion matrices are in `reports/`.

## Limitations
- Sentiment is trained on airline tweets; neutral is the weakest class.
- The query classifier's test score is optimistic (template data). Use the hand-written result.
- Fraud and document classifier results come from synthetic data and do not show real-world performance.
- Categories are returned as "Technical" and "General" (Technical Support, General Inquiry), as the backend expects.
- Scanned pages are OCR'd in English; PDFs are limited to 20 pages; legacy .doc is not supported.

## Backend integration (for Member 2)
Run with the repository root on PYTHONPATH and import:

    from ai_modules.sentiment_analysis.predictor import analyze_sentiment
    from ai_modules.query_classifier.predictor import classify_query
    from ai_modules.fraud_detection.predictor import detect_fraud
    from ai_modules.document_processing.extractor import process_document

Replace the matching `_mock_*` calls in `backend/app/routers/ai_routes.py`
(`process_document` takes only file_path and filename).
