import sys
import uuid
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.config import BACKEND_DIR, settings

REPO_ROOT = BACKEND_DIR.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ai_modules.document_processing.extractor import process_document
from ai_modules.fraud_detection.predictor import detect_fraud as predict_fraud
from ai_modules.query_classifier.predictor import classify_query as predict_query_category
from ai_modules.sentiment_analysis.predictor import analyze_sentiment as predict_sentiment
from app.database import get_db
from app.models import ChatMessage, CustomerQuery, Document, Feedback, Transaction
from app.schemas import (
    ChatMessageResponse,
    ChatRequest,
    ChatResponse,
    CustomerQueryResponse,
    DocumentResponse,
    FeedbackResponse,
    FraudDetectionRequest,
    QueryClassifyRequest,
    SentimentRequest,
    TransactionResponse,
)

router = APIRouter(prefix="/api", tags=["AI Services"])

ALLOWED_UPLOAD_EXTENSIONS = {
    ".pdf",
    ".txt",
    ".csv",
    ".png",
    ".jpg",
    ".jpeg",
    ".docx",
}
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB


# ---------------------------------------------------------------------------
# Stubbed RAG Chatbot Predictor (replace once Member 4's module is ready)
# See ai_modules/README.md for the exact contract expected from Member 4.
# ---------------------------------------------------------------------------
def _mock_generate_chat_response(session_id: str, message: str) -> dict:
    text = message.lower()

    if any(k in text for k in ("human", "agent", "representative", "manager", "escalate", "lawyer")):
        return {
            "reply": (
                f"I have flagged session {session_id} for a human support specialist. "
                "A team member will join shortly with your full conversation context."
            ),
            "intent": "escalation",
            "escalated": True,
        }
    if any(k in text for k in ("invoice", "bill", "charge", "payment", "refund")):
        return {
            "reply": (
                "I can assist with billing and refunds. Please share your invoice "
                "number or transaction ID so I can pull up the exact details."
            ),
            "intent": "billing",
            "escalated": False,
        }
    if any(k in text for k in ("order", "shipping", "delivery", "track")):
        return {
            "reply": (
                "I'd be happy to check your order status. Please provide your order "
                "number and I'll fetch the latest tracking update."
            ),
            "intent": "order_status",
            "escalated": False,
        }
    if any(k in text for k in ("error", "bug", "crash", "login", "password", "not working")):
        return {
            "reply": (
                "Let's troubleshoot that together. Could you confirm which screen "
                "or endpoint showed the issue and whether clearing your session helped?"
            ),
            "intent": "technical_support",
            "escalated": False,
        }
    return {
        "reply": (
            "Hello from IntelliServe AI! I can help with billing questions, order "
            "tracking, technical troubleshooting, or escalate you to a live agent."
        ),
        "intent": "general_inquiry",
        "escalated": False,
    }


# ---------------------------------------------------------------------------
# AI Action Endpoints (POST)
# ---------------------------------------------------------------------------
@router.post(
    "/chat",
    response_model=ChatResponse,
    summary="Send a message to the stubbed RAG customer support chatbot",
)
def chat(payload: ChatRequest, db: Session = Depends(get_db)) -> ChatResponse:
    session_id = (payload.session_id or f"session-{uuid.uuid4().hex[:10]}").strip()
    prediction = _mock_generate_chat_response(session_id, payload.message)

    user_msg = ChatMessage(
        session_id=session_id,
        sender="user",
        message=payload.message.strip(),
        intent=prediction["intent"],
        escalated=False,
    )
    bot_msg = ChatMessage(
        session_id=session_id,
        sender="assistant",
        message=prediction["reply"],
        intent=prediction["intent"],
        escalated=prediction["escalated"],
    )
    db.add(user_msg)
    db.add(bot_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(bot_msg)

    return ChatResponse(
        session_id=session_id,
        reply=prediction["reply"],
        intent=prediction["intent"],
        escalated=prediction["escalated"],
        user_message=ChatMessageResponse.model_validate(user_msg),
        assistant_message=ChatMessageResponse.model_validate(bot_msg),
    )


@router.post(
    "/classify-query",
    response_model=CustomerQueryResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Classify a customer support query and save it to the database",
)
def classify_query(
    payload: QueryClassifyRequest,
    db: Session = Depends(get_db),
) -> CustomerQueryResponse:
    result = predict_query_category(payload.query_text)

    record = CustomerQuery(
        query_text=payload.query_text.strip(),
        category=result["category"],
        confidence=result["confidence"],
        suggested_response=result["suggested_response"],
        status="open",
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return CustomerQueryResponse.model_validate(record)


@router.post(
    "/sentiment",
    response_model=FeedbackResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Analyze sentiment of customer feedback and save it to the database",
)
def analyze_sentiment(
    payload: SentimentRequest,
    db: Session = Depends(get_db),
) -> FeedbackResponse:
    result = predict_sentiment(payload.feedback_text)

    record = Feedback(
        customer_name=payload.customer_name.strip(),
        feedback_text=payload.feedback_text.strip(),
        sentiment=result["sentiment"],
        confidence=result["confidence"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return FeedbackResponse.model_validate(record)


@router.post(
    "/fraud-detection",
    response_model=TransactionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Score a transaction for fraud risk and persist it",
)
def detect_fraud(
    payload: FraudDetectionRequest,
    db: Session = Depends(get_db),
) -> TransactionResponse:
    txn_id = payload.transaction_id.strip()
    existing = db.query(Transaction).filter(Transaction.transaction_id == txn_id).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Transaction '{txn_id}' already exists.",
        )

    result = predict_fraud(
        transaction_id=txn_id,
        amount=payload.amount,
        account_age_days=payload.account_age_days,
        location_change=payload.location_change,
    )

    record = Transaction(
        transaction_id=txn_id,
        amount=payload.amount,
        account_age_days=payload.account_age_days,
        location_change=payload.location_change,
        risk_score=result["risk_score"],
        status=result["status"],
        reason=result["reason"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return TransactionResponse.model_validate(record)


@router.post(
    "/documents/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a document, run document extraction, and save metadata to DB",
)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> DocumentResponse:
    original_filename = Path(file.filename or "document.txt").name
    suffix = Path(original_filename).suffix.lower()

    if suffix and suffix not in ALLOWED_UPLOAD_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Unsupported file type '{suffix}'. "
                f"Allowed: {', '.join(sorted(ALLOWED_UPLOAD_EXTENSIONS))}"
            ),
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds maximum allowed size of 10 MB.",
        )

    upload_dir = BACKEND_DIR / settings.UPLOAD_DIR
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}_{original_filename}"
    dest_path = upload_dir / safe_name
    dest_path.write_bytes(raw_bytes)

    result = process_document(str(dest_path), original_filename)

    record = Document(
        filename=original_filename,
        document_type=result["document_type"],
        extracted_text=result["extracted_text"],
        invoice_number=result["invoice_number"],
        amount=result["amount"],
        processing_status=result["processing_status"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return DocumentResponse.model_validate(record)


# ---------------------------------------------------------------------------
# Read Endpoints (GET) for Dashboard Tables
# ---------------------------------------------------------------------------
@router.get("/queries", response_model=List[CustomerQueryResponse], tags=["Data"])
def list_queries(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> List[CustomerQueryResponse]:
    rows = (
        db.query(CustomerQuery)
        .order_by(CustomerQuery.created_at.desc(), CustomerQuery.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [CustomerQueryResponse.model_validate(r) for r in rows]


@router.get("/feedback", response_model=List[FeedbackResponse], tags=["Data"])
def list_feedback(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> List[FeedbackResponse]:
    rows = (
        db.query(Feedback)
        .order_by(Feedback.created_at.desc(), Feedback.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [FeedbackResponse.model_validate(r) for r in rows]


@router.get("/transactions", response_model=List[TransactionResponse], tags=["Data"])
def list_transactions(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> List[TransactionResponse]:
    rows = (
        db.query(Transaction)
        .order_by(Transaction.created_at.desc(), Transaction.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [TransactionResponse.model_validate(r) for r in rows]


@router.get("/documents", response_model=List[DocumentResponse], tags=["Data"])
def list_documents(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> List[DocumentResponse]:
    rows = (
        db.query(Document)
        .order_by(Document.created_at.desc(), Document.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [DocumentResponse.model_validate(r) for r in rows]


@router.get(
    "/chat/{session_id}",
    response_model=List[ChatMessageResponse],
    tags=["Data"],
)
def get_chat_history(
    session_id: str,
    db: Session = Depends(get_db),
) -> List[ChatMessageResponse]:
    rows = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc(), ChatMessage.id.asc())
        .all()
    )
    return [ChatMessageResponse.model_validate(r) for r in rows]
