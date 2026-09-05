import hashlib
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, Header, status
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any
from app.db.database import get_db
from app.models.models import ApiKey
from app.schemas.schemas import TransactionResponse, TransactionCreate, TransactionDetailResponse
from app.services.transaction_service import transaction_service

router = APIRouter(prefix="/transactions", tags=["Transactions"])

def verify_merchant_api_key(
    x_api_key: Optional[str] = Header(None, alias="X-API-Key"),
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> ApiKey:
    """
    Authenticate live transaction requests against registered merchant API keys.
    Accepts X-API-Key or Authorization: Bearer <key>.
    """
    raw_key = None
    if x_api_key:
        raw_key = x_api_key.strip()
    elif authorization and authorization.lower().startswith("bearer "):
        raw_key = authorization[7:].strip()

    if not raw_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing API Key. Provide valid merchant key in 'X-API-Key' or 'Authorization: Bearer <key>' header."
        )

    hashed_key = hashlib.sha256(raw_key.encode()).hexdigest()
    api_key_record = db.query(ApiKey).filter(
        ApiKey.hashed_key == hashed_key,
        ApiKey.is_active == 1
    ).first()

    if not api_key_record:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid or revoked Merchant API Key."
        )

    # Update last_used timestamp
    api_key_record.last_used = datetime.utcnow()
    db.commit()
    return api_key_record

@router.get("", response_model=Dict[str, Any])
def list_transactions(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    risk_level: Optional[str] = None,
    status: Optional[str] = None,
    payment_method: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    return transaction_service.list_transactions(
        db, skip=skip, limit=limit, risk_level=risk_level, status=status, payment_method=payment_method, search=search
    )

@router.get("/{transaction_id}", response_model=TransactionDetailResponse)
def get_transaction(transaction_id: str, db: Session = Depends(get_db)):
    detail = transaction_service.get_transaction_detail(db, transaction_id)
    if not detail:
        raise HTTPException(status_code=404, detail=f"Transaction {transaction_id} not found")
    return detail

@router.post("/ingest", response_model=Dict[str, Any])
def ingest_live_transaction(
    payload: TransactionCreate,
    api_key: ApiKey = Depends(verify_merchant_api_key),
    db: Session = Depends(get_db)
):
    """
    Live Merchant Checkout Ingestion Gateway.
    Secured by active Merchant API Key. Runs complete ML risk assessment,
    checks active merchant policy rules, records system actions, and persists the transaction.
    """
    return transaction_service.simulate_transaction(db, payload.model_dump())

@router.post("/simulate", response_model=Dict[str, Any])
def simulate_transaction(payload: TransactionCreate, db: Session = Depends(get_db)):
    """
    Gateway testing endpoint for merchant integration and sandbox verification.
    """
    return transaction_service.simulate_transaction(db, payload.model_dump())

