from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any
from app.db.database import get_db
from app.models.models import Action, Feedback, Transaction
from app.schemas.schemas import ActionCreate, ActionResponse, FeedbackCreate, FeedbackResponse

router = APIRouter(tags=["Actions & Feedback"])

@router.post("/actions/{transaction_id}", response_model=ActionResponse)
def execute_bounded_action(transaction_id: str, payload: ActionCreate, db: Session = Depends(get_db)):
    allowed_actions = ["APPROVE", "REQUEST_VERIFICATION", "FLAG", "BLOCK"]
    if payload.action.upper() not in allowed_actions:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid action '{payload.action}'. Allowed: {allowed_actions}"
        )

    txn = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()
    if not txn:
        raise HTTPException(status_code=404, detail=f"Transaction {transaction_id} not found")

    action_record = Action(
        transaction_id=transaction_id,
        action=payload.action.upper(),
        actor=payload.actor,
        reason=payload.reason
    )
    db.add(action_record)

    # Update transaction state
    status_map = {
        "APPROVE": "APPROVED",
        "FLAG": "REVIEW",
        "REQUEST_VERIFICATION": "VERIFICATION_REQUESTED",
        "BLOCK": "BLOCKED"
    }
    txn.status = status_map.get(payload.action.upper(), txn.status)
    db.commit()
    db.refresh(action_record)
    return action_record

@router.post("/feedback", response_model=FeedbackResponse)
def submit_feedback(payload: FeedbackCreate, db: Session = Depends(get_db)):
    existing = db.query(Feedback).filter(Feedback.transaction_id == payload.transaction_id).first()
    if existing:
        existing.predicted_label = payload.predicted_label
        existing.actual_label = payload.actual_label
        existing.notes = payload.notes
        db.commit()
        db.refresh(existing)
        return existing
    
    feedback = Feedback(
        transaction_id=payload.transaction_id,
        predicted_label=payload.predicted_label,
        actual_label=payload.actual_label,
        notes=payload.notes
    )
    db.add(feedback)
    db.commit()
    db.refresh(feedback)
    return feedback
