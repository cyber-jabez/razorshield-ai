from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any
from app.db.database import get_db
from app.agents.investigator import investigation_agent
from app.models.models import Investigation

router = APIRouter(prefix="/investigations", tags=["AI Investigator"])

@router.post("/{transaction_id}", response_model=Dict[str, Any])
def run_investigation(transaction_id: str, db: Session = Depends(get_db)):
    result = investigation_agent.investigate_transaction(db, transaction_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result

@router.get("/{transaction_id}", response_model=Dict[str, Any])
def get_investigation(transaction_id: str, db: Session = Depends(get_db)):
    inv = db.query(Investigation).filter(Investigation.transaction_id == transaction_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail=f"No investigation record for {transaction_id}")
    
    return {
        "transaction_id": inv.transaction_id,
        "status": inv.status,
        "summary": inv.summary,
        "decision": inv.decision,
        "confidence": inv.confidence,
        "evidence": inv.evidence_data or [],
        "tool_trace": inv.tool_trace or [],
        "created_at": inv.created_at.isoformat()
    }
