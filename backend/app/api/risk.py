from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any
from app.db.database import get_db
from app.schemas.schemas import RiskAssessmentResponse, TransactionCreate
from app.services.risk_service import risk_engine
from app.models.models import RiskAssessment

router = APIRouter(prefix="/risk", tags=["Risk Engine"])

@router.post("/analyze", response_model=Dict[str, Any])
def analyze_risk(payload: TransactionCreate, db: Session = Depends(get_db)):
    result = risk_engine.evaluate_transaction(db, payload.model_dump(), persist=False)
    return result

@router.get("/{transaction_id}", response_model=Dict[str, Any])
def get_risk_assessment(transaction_id: str, db: Session = Depends(get_db)):
    assessment = db.query(RiskAssessment).filter(RiskAssessment.transaction_id == transaction_id).first()
    if not assessment:
        raise HTTPException(status_code=404, detail=f"No risk assessment found for transaction {transaction_id}")
    
    signals_data = [
        {
            "signal_name": s.signal_name,
            "severity": s.severity,
            "evidence": s.evidence,
            "contribution": s.contribution
        }
        for s in assessment.signals
    ]

    return {
        "transaction_id": assessment.transaction_id,
        "risk_score": assessment.risk_score,
        "risk_level": assessment.risk_level,
        "model_version": assessment.model_version,
        "recommendation": assessment.recommendation,
        "signals": signals_data,
        "created_at": assessment.created_at.isoformat()
    }
