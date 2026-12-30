from datetime import datetime, timezone
from typing import Dict, List

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ChatMessage, CustomerQuery, Document, Feedback, Transaction
from app.schemas import (
    AnalyticsOverviewResponse,
    InsightItem,
    InsightsResponse,
    SentimentBreakdown,
    TransactionSummary,
)

router = APIRouter(prefix="/api", tags=["Analytics & Insights"])


def _compute_overview(db: Session) -> AnalyticsOverviewResponse:
    total_queries = db.query(func.count(CustomerQuery.id)).scalar() or 0

    category_rows = (
        db.query(CustomerQuery.category, func.count(CustomerQuery.id))
        .group_by(CustomerQuery.category)
        .all()
    )
    queries_by_category: Dict[str, int] = {cat: int(cnt) for cat, cnt in category_rows}

    status_rows = (
        db.query(CustomerQuery.status, func.count(CustomerQuery.id))
        .group_by(CustomerQuery.status)
        .all()
    )
    queries_by_status: Dict[str, int] = {st: int(cnt) for st, cnt in status_rows}

    sentiment_rows = (
        db.query(Feedback.sentiment, func.count(Feedback.id))
        .group_by(Feedback.sentiment)
        .all()
    )
    sentiment_map = {s.lower(): int(cnt) for s, cnt in sentiment_rows}
    positive = sentiment_map.get("positive", 0)
    neutral = sentiment_map.get("neutral", 0)
    negative = sentiment_map.get("negative", 0)
    total_feedback = positive + neutral + negative

    txn_rows = (
        db.query(Transaction.status, func.count(Transaction.id))
        .group_by(Transaction.status)
        .all()
    )
    txn_map = {s.lower(): int(cnt) for s, cnt in txn_rows}
    total_txns = sum(txn_map.values())
    approved_txns = txn_map.get("approved", 0)
    flagged_txns = txn_map.get("flagged", 0)
    suspicious_txns = txn_map.get("suspicious", 0)
    total_volume = float(db.query(func.coalesce(func.sum(Transaction.amount), 0.0)).scalar() or 0.0)

    total_documents = db.query(func.count(Document.id)).scalar() or 0
    processed_documents = (
        db.query(func.count(Document.id))
        .filter(Document.processing_status == "processed")
        .scalar()
        or 0
    )

    total_chat_messages = db.query(func.count(ChatMessage.id)).scalar() or 0
    escalated_chats = (
        db.query(func.count(ChatMessage.id))
        .filter(ChatMessage.escalated.is_(True))
        .scalar()
        or 0
    )

    return AnalyticsOverviewResponse(
        total_queries=int(total_queries),
        queries_by_category=queries_by_category,
        queries_by_status=queries_by_status,
        sentiment_breakdown=SentimentBreakdown(
            positive=positive,
            neutral=neutral,
            negative=negative,
            total=total_feedback,
        ),
        total_feedback=total_feedback,
        suspicious_transactions_count=suspicious_txns,
        transaction_summary=TransactionSummary(
            total=total_txns,
            approved=approved_txns,
            flagged=flagged_txns,
            suspicious=suspicious_txns,
            total_volume=round(total_volume, 2),
        ),
        processed_documents_count=int(processed_documents),
        total_documents=int(total_documents),
        total_chat_messages=int(total_chat_messages),
        escalated_chats_count=int(escalated_chats),
    )


@router.get(
    "/analytics/overview",
    response_model=AnalyticsOverviewResponse,
    summary="Aggregated database metrics for the IntelliServe dashboard",
)
def get_analytics_overview(db: Session = Depends(get_db)) -> AnalyticsOverviewResponse:
    return _compute_overview(db)


@router.get(
    "/insights",
    response_model=InsightsResponse,
    summary="Rule-based business intelligence recommendations from live DB metrics",
)
def get_insights(db: Session = Depends(get_db)) -> InsightsResponse:
    overview = _compute_overview(db)
    insights: List[InsightItem] = []

    # 1. Fraud / Suspicious Transactions
    suspicious = overview.suspicious_transactions_count
    flagged = overview.transaction_summary.flagged
    if suspicious > 0:
        suspicious_volume = float(
            db.query(func.coalesce(func.sum(Transaction.amount), 0.0))
            .filter(Transaction.status == "suspicious")
            .scalar()
            or 0.0
        )
        insights.append(
            InsightItem(
                id="fraud-suspicious-alert",
                category="Fraud Risk",
                severity="critical",
                title=f"{suspicious} suspicious transaction(s) require immediate review",
                description=(
                    f"High-risk activity totals ${suspicious_volume:,.2f}"
                    + (f" with {flagged} additional flagged transaction(s)." if flagged else ".")
                ),
                recommendation=(
                    "Place temporary holds on suspicious transactions, verify customer "
                    "identity via 2FA, and review geolocation anomalies."
                ),
                metric_value=f"${suspicious_volume:,.2f}",
            )
        )
    elif overview.transaction_summary.total > 0:
        insights.append(
            InsightItem(
                id="fraud-clear",
                category="Fraud Risk",
                severity="positive",
                title="No suspicious transactions detected",
                description=(
                    f"All {overview.transaction_summary.total} tracked transactions are "
                    "outside the high-risk threshold."
                ),
                recommendation="Maintain current fraud rules and review flagged items periodically.",
                metric_value="0 alerts",
            )
        )

    # 2. Sentiment Health
    total_fb = overview.sentiment_breakdown.total
    if total_fb > 0:
        neg_ratio = overview.sentiment_breakdown.negative / total_fb
        pos_ratio = overview.sentiment_breakdown.positive / total_fb

        if neg_ratio >= 0.30:
            insights.append(
                InsightItem(
                    id="sentiment-negative-spike",
                    category="Customer Experience",
                    severity="warning",
                    title="Elevated negative customer sentiment",
                    description=(
                        f"{overview.sentiment_breakdown.negative} of {total_fb} feedback "
                        f"entries ({neg_ratio * 100:.1f}%) are negative."
                    ),
                    recommendation=(
                        "Audit recent negative feedback themes and prioritize follow-up "
                        "outreach to reduce churn risk."
                    ),
                    metric_value=f"{neg_ratio * 100:.1f}% negative",
                )
            )
        elif pos_ratio >= 0.55:
            insights.append(
                InsightItem(
                    id="sentiment-strong-csat",
                    category="Customer Experience",
                    severity="positive",
                    title="Strong positive customer sentiment",
                    description=(
                        f"{overview.sentiment_breakdown.positive} of {total_fb} feedback "
                        f"entries ({pos_ratio * 100:.1f}%) express satisfaction."
                    ),
                    recommendation=(
                        "Convert satisfied customers into case studies, referrals, "
                        "or public testimonials."
                    ),
                    metric_value=f"{pos_ratio * 100:.1f}% positive",
                )
            )

    # 3. Top Query Category Automation Opportunity
    if overview.queries_by_category:
        top_cat, top_count = max(
            overview.queries_by_category.items(), key=lambda item: item[1]
        )
        share = (top_count / overview.total_queries * 100) if overview.total_queries else 0.0
        insights.append(
            InsightItem(
                id="queries-top-category",
                category="Support Operations",
                severity="info",
                title=f"'{top_cat}' is the highest-volume support category",
                description=(
                    f"{top_count} of {overview.total_queries} queries ({share:.1f}%) "
                    f"fall under {top_cat}."
                ),
                recommendation=(
                    f"Expand self-service help articles and RAG chatbot coverage "
                    f"for {top_cat} inquiries to deflect repetitive tickets."
                ),
                metric_value=f"{top_count} queries",
            )
        )

    # 4. Open Query Backlog
    open_queries = overview.queries_by_status.get("open", 0)
    if open_queries >= 5:
        insights.append(
            InsightItem(
                id="queries-open-backlog",
                category="Support Operations",
                severity="warning",
                title=f"{open_queries} customer queries are still open",
                description=(
                    "A growing backlog of unresolved tickets can lower CSAT and "
                    "increase escalation rates."
                ),
                recommendation=(
                    "Route open high-confidence queries using suggested responses "
                    "to accelerate first-response times."
                ),
                metric_value=f"{open_queries} open",
            )
        )

    # 5. Document Processing Status
    pending_docs = overview.total_documents - overview.processed_documents_count
    if pending_docs > 0:
        insights.append(
            InsightItem(
                id="documents-pending-review",
                category="Document Operations",
                severity="warning",
                title=f"{pending_docs} uploaded document(s) pending processing",
                description=(
                    f"{overview.processed_documents_count} of {overview.total_documents} "
                    "documents are fully processed."
                ),
                recommendation=(
                    "Inspect unprocessed or failed uploads and re-run OCR extraction "
                    "to keep financial reporting accurate."
                ),
                metric_value=f"{pending_docs} pending",
            )
        )
    elif overview.total_documents > 0:
        insights.append(
            InsightItem(
                id="documents-all-processed",
                category="Document Operations",
                severity="positive",
                title="All uploaded documents are processed",
                description=(
                    f"100% ({overview.processed_documents_count}/{overview.total_documents}) "
                    "of stored documents have completed extraction."
                ),
                recommendation="Ready for downstream invoice reconciliation and analytics exports.",
                metric_value="100%",
            )
        )

    # 6. Chat Escalations
    if overview.escalated_chats_count > 0:
        insights.append(
            InsightItem(
                id="chat-escalations",
                category="Chatbot Performance",
                severity="info",
                title=f"{overview.escalated_chats_count} chat escalation(s) recorded",
                description=(
                    "Escalated chats indicate topics where customers requested human support."
                ),
                recommendation=(
                    "Feed escalated transcripts into Member 4's RAG knowledge base "
                    "evaluation set to improve containment rate."
                ),
                metric_value=f"{overview.escalated_chats_count} escalated",
            )
        )

    if not insights:
        insights.append(
            InsightItem(
                id="getting-started",
                category="System",
                severity="info",
                title="Start collecting data to unlock business insights",
                description="No analytics records are available in the database yet.",
                recommendation="Run `python -m app.seed` or send sample requests to the API endpoints.",
                metric_value="0 records",
            )
        )

    return InsightsResponse(
        generated_at=datetime.now(timezone.utc),
        total_insights=len(insights),
        insights=insights,
    )
