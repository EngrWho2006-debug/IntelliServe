"""Idempotent database seed script for IntelliServe AI.

Usage (from `backend/`):
    python -m app.seed
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.auth import hash_password
from app.database import Base, SessionLocal, engine
from app.models import CustomerQuery, Document, Feedback, Transaction, User


def _days_ago(days: int, hours: int = 0) -> datetime:
    return datetime.now(timezone.utc) - timedelta(days=days, hours=hours)


def seed_users(db: Session) -> int:
    admin_email = "admin@intelliserve.ai"
    if db.query(User).filter(User.email == admin_email).first():
        return 0

    admin = User(
        full_name="IntelliServe Admin",
        email=admin_email,
        hashed_password=hash_password("Admin@123"),
        role="admin",
        created_at=_days_ago(30),
    )
    db.add(admin)
    return 1


def seed_queries(db: Session) -> int:
    if db.query(CustomerQuery).count() > 0:
        return 0

    records = [
        ("I was charged twice on invoice INV-1042 this month.", "Billing", 0.94, "Please share your billing email and we will refund the duplicate charge immediately.", "resolved", 12),
        ("How can I upgrade our plan from Starter to Enterprise?", "Billing", 0.91, "You can upgrade directly under Settings > Billing, or our team can issue a custom quote.", "resolved", 11),
        ("API webhook returns 502 error since yesterday evening.", "Technical", 0.93, "Our engineering team is investigating the 502 error; please share your request ID.", "open", 1),
        ("Dashboard analytics chart takes over 20 seconds to load.", "Technical", 0.88, "Thank you for reporting slow performance. Could you share your browser version and date range?", "in_progress", 2),
        ("I need a refund for my cancelled annual subscription.", "Refund", 0.95, "We have located your cancellation request and started reviewing refund eligibility.", "open", 1),
        ("Can I get my money back for an accidental add-on purchase?", "Refund", 0.92, "Accidental purchases within 14 days qualify for a full refund. Confirm your order ID.", "resolved", 9),
        ("Locked out of my account after switching phones for 2FA.", "Account", 0.94, "Please verify your identity so we can reset your two-factor authentication device.", "open", 2),
        ("Password reset link keeps expiring before I click it.", "Account", 0.89, "We generated a fresh reset link and extended validity for your email address.", "resolved", 8),
        ("Where do I download past VAT receipts for accounting?", "Billing", 0.90, "All VAT receipts are downloadable as PDFs under Billing History > Invoices.", "resolved", 7),
        ("Does IntelliServe support single sign-on with Okta?", "General", 0.84, "Yes, SAML 2.0 SSO with Okta is included on our Enterprise tier.", "resolved", 6),
        ("Our CSV export is missing the sentiment confidence column.", "Technical", 0.91, "Thanks for catching that! We queued a hotfix and sent a temporary full export.", "in_progress", 3),
        ("Please reimburse invoice INV-1088 due to service outage.", "Refund", 0.90, "We are applying the SLA credit to INV-1088 and will email your updated statement.", "open", 2),
        ("How do I add five new support agents to my workspace?", "Account", 0.87, "Navigate to Team > Invite Members and assign the Agent role to each teammate.", "resolved", 5),
        ("Can we customize the escalation threshold for the chatbot?", "General", 0.82, "Yes, escalation confidence thresholds are configurable in AI Settings > Chat.", "open", 1),
        ("Automatic payment failed even though my card is valid.", "Billing", 0.93, "Your bank may have flagged the recurring charge. Please re-authorize the card under Billing.", "open", 0),
    ]

    for text, category, confidence, suggested, status, days in records:
        db.add(
            CustomerQuery(
                query_text=text,
                category=category,
                confidence=confidence,
                suggested_response=suggested,
                status=status,
                created_at=_days_ago(days),
            )
        )
    return len(records)


def seed_feedback(db: Session) -> int:
    if db.query(Feedback).count() > 0:
        return 0

    records = [
        ("Aarav Mehta", "Support resolved my billing issue in under ten minutes. Fantastic experience!", "positive", 0.96, 14),
        ("Sophia Chen", "The new analytics dashboard is clean, fast, and super helpful for weekly reviews.", "positive", 0.93, 13),
        ("Liam O'Connor", "Very disappointed with the outage yesterday—our team was completely blocked.", "negative", 0.92, 12),
        ("Priya Sharma", "Interface looks nice, though finding invoice exports took a minute.", "neutral", 0.74, 11),
        ("Noah Williams", "Love how accurate the query classifier has been for our support queue.", "positive", 0.94, 10),
        ("Emma Johansson", "Refund processing has been painfully slow and communication is poor.", "negative", 0.91, 9),
        ("Lucas Silva", "Onboarding was smooth and our agents picked it up right away.", "positive", 0.90, 8),
        ("Maya Patel", "It works as expected for basic ticket tracking.", "neutral", 0.76, 8),
        ("Ethan Brooks", "Fraud alerts caught a compromised account before we lost money. Amazing!", "positive", 0.95, 7),
        ("Olivia Martinez", "Still waiting three days for a response on my API error ticket.", "negative", 0.89, 6),
        ("Daniel Kim", "Document upload extracted every invoice number correctly on the first try.", "positive", 0.92, 6),
        ("Hannah Wright", "Pricing page is okay, would like clearer enterprise tier details.", "neutral", 0.75, 5),
        ("Rohan Verma", "The chatbot keeps repeating itself instead of escalating billing disputes.", "negative", 0.88, 4),
        ("Chloe Dupont", "Quick turnaround from customer success! Really appreciate the help.", "positive", 0.91, 4),
        ("Mateo Gomez", "Charts are useful once loaded, just average speed on large datasets.", "neutral", 0.73, 3),
        ("Zara Ali", "Worst password reset experience I have had in a while.", "negative", 0.90, 3),
        ("Benjamin Taylor", "Great reliability and thoughtful UX updates every release.", "positive", 0.94, 2),
        ("Isabella Rossi", "Neutral overall—solid tool, hoping for Slack alerts soon.", "neutral", 0.78, 2),
        ("Karan Kapoor", "Duplicate billing charge was unacceptable and took too long to notice.", "negative", 0.93, 1),
        ("Grace Liu", "IntelliServe AI cut our average ticket triage time in half!", "positive", 0.97, 0),
    ]

    for name, text, sentiment, confidence, days in records:
        db.add(
            Feedback(
                customer_name=name,
                feedback_text=text,
                sentiment=sentiment,
                confidence=confidence,
                created_at=_days_ago(days),
            )
        )
    return len(records)


def seed_transactions(db: Session) -> int:
    if db.query(Transaction).count() > 0:
        return 0

    records = [
        # 3 suspicious transactions
        ("TXN-9001", 8450.00, 4, True, 0.94, "suspicious", "High transaction amount ($8,450.00); Very new account (4 days old); Unusual geolocation change detected", 1),
        ("TXN-9002", 6200.50, 9, True, 0.89, "suspicious", "High transaction amount ($6,200.50); Very new account (9 days old); Unusual geolocation change detected", 2),
        ("TXN-9003", 9999.00, 12, False, 0.78, "suspicious", "High transaction amount ($9,999.00); Very new account (12 days old)", 3),
        # 2 flagged transactions
        ("TXN-9004", 2750.00, 40, True, 0.58, "flagged", "Elevated transaction amount ($2,750.00); Relatively new account (40 days old); Unusual geolocation change detected", 4),
        ("TXN-9005", 3100.00, 52, False, 0.46, "flagged", "Elevated transaction amount ($3,100.00); Relatively new account (52 days old)", 5),
        # 10 approved transactions
        ("TXN-9006", 149.00, 420, False, 0.08, "approved", "Transaction matches normal historical behavior.", 6),
        ("TXN-9007", 299.00, 310, False, 0.09, "approved", "Transaction matches normal historical behavior.", 7),
        ("TXN-9008", 89.50, 195, False, 0.07, "approved", "Transaction matches normal historical behavior.", 8),
        ("TXN-9009", 499.00, 540, False, 0.10, "approved", "Transaction matches normal historical behavior.", 9),
        ("TXN-9010", 1250.00, 620, False, 0.14, "approved", "Transaction matches normal historical behavior.", 10),
        ("TXN-9011", 75.00, 260, False, 0.06, "approved", "Transaction matches normal historical behavior.", 11),
        ("TXN-9012", 420.00, 380, False, 0.11, "approved", "Transaction matches normal historical behavior.", 12),
        ("TXN-9013", 199.00, 150, False, 0.12, "approved", "Transaction matches normal historical behavior.", 13),
        ("TXN-9014", 650.00, 490, False, 0.13, "approved", "Transaction matches normal historical behavior.", 14),
        ("TXN-9015", 890.00, 710, False, 0.15, "approved", "Transaction matches normal historical behavior.", 15),
    ]

    for txn_id, amount, age, loc_change, risk, status, reason, days in records:
        db.add(
            Transaction(
                transaction_id=txn_id,
                amount=amount,
                account_age_days=age,
                location_change=loc_change,
                risk_score=risk,
                status=status,
                reason=reason,
                created_at=_days_ago(days),
            )
        )
    return len(records)


def seed_documents(db: Session) -> int:
    if db.query(Document).count() > 0:
        return 0

    records = [
        ("invoice_INV-1042_acme.pdf", "invoice", "Acme Corp monthly SaaS subscription invoice INV-1042. Total due: $1,250.00.", "INV-1042", 1250.00, "processed", 10),
        ("invoice_INV-1088_cloudhost.pdf", "invoice", "CloudHost infrastructure usage statement INV-1088. Total amount: $3,420.75.", "INV-1088", 3420.75, "processed", 8),
        ("receipt_RCPT-2026-019.png", "receipt", "Office supplies payment receipt RCPT-2026-019. Paid in full: $284.50.", "RCPT-2026-019", 284.50, "processed", 6),
        ("enterprise_agreement_northstar.pdf", "contract", "Master Services Agreement signed with NorthStar Logistics for 24-month term.", None, None, "processed", 5),
        ("q4_support_metrics_report.csv", "report", "Aggregated Q4 ticket volume, SLA compliance rate (96.2%), and CSAT trends.", None, None, "processed", 3),
        ("invoice_INV-1105_pending_scan.pdf", "invoice", "Scanned vendor invoice queued for OCR verification.", "INV-1105", 890.00, "pending", 1),
    ]

    for filename, doc_type, text, inv_no, amount, status, days in records:
        db.add(
            Document(
                filename=filename,
                document_type=doc_type,
                extracted_text=text,
                invoice_number=inv_no,
                amount=amount,
                processing_status=status,
                created_at=_days_ago(days),
            )
        )
    return len(records)


def seed_database() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        counts = {
            "users": seed_users(db),
            "customer_queries": seed_queries(db),
            "feedback": seed_feedback(db),
            "transactions": seed_transactions(db),
            "documents": seed_documents(db),
        }
        db.commit()
        print("Seed completed successfully:")
        for table, added in counts.items():
            print(f"  - {table}: +{added} inserted")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
