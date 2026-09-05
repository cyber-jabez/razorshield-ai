"""
Explicit, Bounded Agent Tools for the AI Investigation Agent.
Ensures the AI Agent NEVER has raw or unconstrained database access.
All operations are read-only except bounded, validated workflow actions.
"""

from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from app.models.models import Transaction, Customer, Device, RiskAssessment, RiskSignal, Action

def tool_get_transaction(db: Session, transaction_id: str) -> Dict[str, Any]:
    """Retrieve full transaction metadata and current lifecycle status."""
    txn = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()
    if not txn:
        return {"error": f"Transaction {transaction_id} not found."}
    
    return {
        "transaction_id": txn.transaction_id,
        "customer_id": txn.customer_id,
        "amount": txn.amount,
        "currency": txn.currency,
        "payment_method": txn.payment_method,
        "device_id": txn.device_id,
        "location": txn.location,
        "timestamp": txn.timestamp.isoformat(),
        "status": txn.status
    }

def tool_get_customer_history(db: Session, customer_id: str) -> Dict[str, Any]:
    """Retrieve verified customer profile, account age, and historical average spending."""
    cust = db.query(Customer).filter(Customer.customer_id == customer_id).first()
    if not cust:
        return {"customer_id": customer_id, "is_new_customer": True, "account_age_days": 0, "average_transaction_amount": 0.0}
    
    return {
        "customer_id": cust.customer_id,
        "account_age_days": cust.account_age_days,
        "average_transaction_amount": cust.average_transaction_amount,
        "transaction_count": cust.transaction_count,
        "fraud_history": cust.fraud_history,
        "base_location": cust.base_location
    }

def tool_get_recent_transactions(db: Session, customer_id: str, limit: int = 5) -> List[Dict[str, Any]]:
    """Retrieve customer's recent transaction records for velocity and behavioral checks."""
    txns = db.query(Transaction).filter(
        Transaction.customer_id == customer_id
    ).order_by(Transaction.timestamp.desc()).limit(limit).all()

    return [
        {
            "transaction_id": t.transaction_id,
            "amount": t.amount,
            "status": t.status,
            "timestamp": t.timestamp.isoformat(),
            "location": t.location,
            "device_id": t.device_id
        }
        for t in txns
    ]

def tool_get_device_history(db: Session, device_id: str) -> Dict[str, Any]:
    """Inspect device authentication history, first seen date, and associated accounts."""
    dev = db.query(Device).filter(Device.device_id == device_id).first()
    if not dev:
        return {"device_id": device_id, "is_new_device": True, "transaction_count": 0}
    
    return {
        "device_id": dev.device_id,
        "associated_customer_id": dev.customer_id,
        "first_seen": dev.first_seen.isoformat(),
        "last_seen": dev.last_seen.isoformat(),
        "location": dev.location,
        "transaction_count": dev.transaction_count
    }

def tool_calculate_velocity(db: Session, customer_id: str) -> Dict[str, Any]:
    """Calculate 1-hour and 24-hour transaction frequency velocities for the customer."""
    now = datetime.utcnow()
    last_1h = now - timedelta(hours=1)
    last_24h = now - timedelta(days=1)

    count_1h = db.query(Transaction).filter(
        Transaction.customer_id == customer_id,
        Transaction.timestamp >= last_1h
    ).count()

    count_24h = db.query(Transaction).filter(
        Transaction.customer_id == customer_id,
        Transaction.timestamp >= last_24h
    ).count()

    return {
        "customer_id": customer_id,
        "transactions_last_1h": count_1h,
        "transactions_last_24h": count_24h,
        "velocity_alert": "HIGH" if count_1h >= 3 or count_24h >= 8 else "NORMAL"
    }

def tool_get_risk_assessment(db: Session, transaction_id: str) -> Dict[str, Any]:
    """Retrieve the ML risk score and deterministic rule signals evaluated for this transaction."""
    assessment = db.query(RiskAssessment).filter(RiskAssessment.transaction_id == transaction_id).first()
    if not assessment:
        return {"error": "Risk assessment not yet generated for this transaction."}
    
    signals = [
        {
            "signal_name": s.signal_name,
            "severity": s.severity,
            "evidence": s.evidence,
            "contribution": s.contribution
        }
        for s in assessment.signals
    ]

    return {
        "risk_score": assessment.risk_score,
        "risk_level": assessment.risk_level,
        "model_version": assessment.model_version,
        "recommendation": assessment.recommendation,
        "signals": signals
    }

def tool_request_verification(db: Session, transaction_id: str, reason: str) -> Dict[str, Any]:
    """Bounded action: Submit a Step-Up 2FA / OTP Verification challenge."""
    action = Action(
        transaction_id=transaction_id,
        action="REQUEST_VERIFICATION",
        actor="AI_AGENT",
        reason=reason
    )
    db.add(action)
    
    txn = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()
    if txn:
        txn.status = "VERIFICATION_REQUESTED"
    db.commit()
    return {"status": "SUCCESS", "action": "REQUEST_VERIFICATION", "transaction_id": transaction_id}

def tool_flag_transaction(db: Session, transaction_id: str, reason: str) -> Dict[str, Any]:
    """Bounded action: Flag the transaction for manual Merchant Analyst review."""
    action = Action(
        transaction_id=transaction_id,
        action="FLAG",
        actor="AI_AGENT",
        reason=reason
    )
    db.add(action)
    
    txn = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()
    if txn:
        txn.status = "REVIEW"
    db.commit()
    return {"status": "SUCCESS", "action": "FLAG", "transaction_id": transaction_id}
