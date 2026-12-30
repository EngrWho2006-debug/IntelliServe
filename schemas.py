from datetime import datetime
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------
class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    database: str


# ---------------------------------------------------------------------------
# Authentication & Users
# ---------------------------------------------------------------------------
class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    role: Optional[Literal["admin", "analyst", "agent", "user"]] = "analyst"


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserResponse


# ---------------------------------------------------------------------------
# Customer Query Classifier
# ---------------------------------------------------------------------------
class QueryClassifyRequest(BaseModel):
    query_text: str = Field(..., min_length=3, max_length=5000)


class CustomerQueryResponse(BaseModel):
    id: int
    query_text: str
    category: str
    confidence: float
    suggested_response: str
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Sentiment Analysis / Feedback
# ---------------------------------------------------------------------------
class SentimentRequest(BaseModel):
    customer_name: str = Field(default="Anonymous", min_length=1, max_length=120)
    feedback_text: str = Field(..., min_length=3, max_length=5000)


class FeedbackResponse(BaseModel):
    id: int
    customer_name: str
    feedback_text: str
    sentiment: str
    confidence: float
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Fraud Detection / Transactions
# ---------------------------------------------------------------------------
class FraudDetectionRequest(BaseModel):
    transaction_id: str = Field(..., min_length=2, max_length=100)
    amount: float = Field(..., gt=0)
    account_age_days: int = Field(..., ge=0)
    location_change: bool = False


class TransactionResponse(BaseModel):
    id: int
    transaction_id: str
    amount: float
    account_age_days: int
    location_change: bool
    risk_score: float
    status: str
    reason: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# Document Processing
# ---------------------------------------------------------------------------
class DocumentResponse(BaseModel):
    id: int
    filename: str
    document_type: str
    extracted_text: str
    invoice_number: Optional[str] = None
    amount: Optional[float] = None
    processing_status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# RAG Chatbot
# ---------------------------------------------------------------------------
class ChatRequest(BaseModel):
    session_id: Optional[str] = Field(default=None, max_length=100)
    message: str = Field(..., min_length=1, max_length=4000)


class ChatMessageResponse(BaseModel):
    id: int
    session_id: str
    sender: str
    message: str
    intent: Optional[str] = None
    escalated: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ChatResponse(BaseModel):
    session_id: str
    reply: str
    intent: str
    escalated: bool
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


# ---------------------------------------------------------------------------
# Analytics & Insights
# ---------------------------------------------------------------------------
class SentimentBreakdown(BaseModel):
    positive: int
    neutral: int
    negative: int
    total: int


class TransactionSummary(BaseModel):
    total: int
    approved: int
    flagged: int
    suspicious: int
    total_volume: float


class AnalyticsOverviewResponse(BaseModel):
    total_queries: int
    queries_by_category: Dict[str, int]
    queries_by_status: Dict[str, int]
    sentiment_breakdown: SentimentBreakdown
    total_feedback: int
    suspicious_transactions_count: int
    transaction_summary: TransactionSummary
    processed_documents_count: int
    total_documents: int
    total_chat_messages: int
    escalated_chats_count: int


class InsightItem(BaseModel):
    id: str
    category: str
    severity: Literal["info", "warning", "critical", "positive"]
    title: str
    description: str
    recommendation: str
    metric_value: Optional[str] = None


class InsightsResponse(BaseModel):
    generated_at: datetime
    total_insights: int
    insights: List[InsightItem]
