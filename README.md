# AI Modules Integration Contract (Members 3 & 4)

This directory holds the real ML/NLP/RAG implementations that will replace the stubbed predictors currently inside `backend/app/routers/ai_routes.py`.

Each module exposes a clean Python function signature so the FastAPI backend can swap in real models with minimal changes.

## Module Structure & Expected Signatures

### 1. `query_classifier/`
Classify an incoming customer support query into a category and suggest a reply.

```python
# ai_modules/query_classifier/predictor.py
def classify_query(query_text: str) -> dict:
    """
    Returns:
        {
            "category": str,            # e.g., "Billing", "Technical", "Account", "Refund", "General"
            "confidence": float,        # 0.0 to 1.0
            "suggested_response": str,  # draft response for the support agent
        }
    """
```

### 2. `sentiment_analysis/`
Predict sentiment polarity and confidence score for customer feedback.

```python
# ai_modules/sentiment_analysis/predictor.py
def analyze_sentiment(feedback_text: str) -> dict:
    """
    Returns:
        {
            "sentiment": str,    # "positive" | "neutral" | "negative"
            "confidence": float, # 0.0 to 1.0
        }
    """
```

### 3. `fraud_detection/`
Score a financial transaction for fraud risk.

```python
# ai_modules/fraud_detection/predictor.py
def detect_fraud(
    transaction_id: str,
    amount: float,
    account_age_days: int,
    location_change: bool,
) -> dict:
    """
    Returns:
        {
            "risk_score": float,  # 0.0 (safe) to 1.0 (high risk)
            "status": str,        # "approved" | "flagged" | "suspicious"
            "reason": str,        # human-readable explanation of the score
        }
    """
```

### 4. `document_processing/`
Extract text and structured fields (e.g., invoice number, total amount) from an uploaded document.

```python
# ai_modules/document_processing/extractor.py
def process_document(file_path: str, filename: str) -> dict:
    """
    Returns:
        {
            "document_type": str,          # e.g., "invoice", "receipt", "contract", "report"
            "extracted_text": str,         # OCR / parsed text content
            "invoice_number": str | None,  # extracted invoice ID if present
            "amount": float | None,        # extracted total amount if present
            "processing_status": str,      # "processed" | "failed" | "pending"
        }
    """
```

### 5. RAG Chatbot (Member 4)
Used by `POST /api/chat`.

```python
def generate_chat_response(session_id: str, message: str) -> dict:
    """
    Returns:
        {
            "reply": str,      # assistant message
            "intent": str,     # e.g., "billing", "order_status", "technical_support", "escalation"
            "escalated": bool, # True if handoff to human agent is recommended
        }
    """
```

## Notes
- Trained model binaries (`*.pkl`, `*.joblib`, `*.pt`, etc.) are git-ignored at the repository root.
- Keep heavy model loading cached at module level (singleton/lazy init) rather than reloading per request.
