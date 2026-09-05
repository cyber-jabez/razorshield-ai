from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import secrets
import hashlib
from app.db.database import get_db
from app.models.models import ApiKey, WebhookEndpoint
from app.schemas.schemas import ApiKeyCreate, ApiKeyResponse, WebhookCreate, WebhookResponse

router = APIRouter(prefix="/developer", tags=["Developer & Integration"])

@router.get("/keys", response_model=List[ApiKeyResponse])
def list_api_keys(db: Session = Depends(get_db)):
    return db.query(ApiKey).order_by(ApiKey.created_at.desc()).all()

@router.post("/keys", response_model=ApiKeyResponse)
def generate_api_key(payload: ApiKeyCreate, db: Session = Depends(get_db)):
    # Generate realistic Razorpay-like API Key (e.g. rz_live_sec_...)
    prefix = "rz_live_" if payload.environment == "production" else "rz_test_"
    random_part = secrets.token_hex(20)
    raw_key = f"{prefix}{random_part}"
    hashed_key = hashlib.sha256(raw_key.encode()).hexdigest()

    key_record = ApiKey(
        name=payload.name,
        key_prefix=f"{prefix}{random_part[:6]}...",
        hashed_key=hashed_key,
        environment=payload.environment,
        is_active=1
    )
    db.add(key_record)
    db.commit()
    db.refresh(key_record)

    res = ApiKeyResponse.model_validate(key_record)
    res.raw_key = raw_key
    return res

@router.delete("/keys/{key_id}")
def revoke_api_key(key_id: int, db: Session = Depends(get_db)):
    key_record = db.query(ApiKey).filter(ApiKey.id == key_id).first()
    if not key_record:
        raise HTTPException(status_code=404, detail="API key not found")
    db.delete(key_record)
    db.commit()
    return {"message": "API Key revoked successfully"}

# --- Webhooks ---
@router.get("/webhooks", response_model=List[WebhookResponse])
def list_webhooks(db: Session = Depends(get_db)):
    return db.query(WebhookEndpoint).order_by(WebhookEndpoint.created_at.desc()).all()

@router.post("/webhooks", response_model=WebhookResponse)
def register_webhook(payload: WebhookCreate, db: Session = Depends(get_db)):
    secret = f"whsec_{secrets.token_hex(24)}"
    webhook = WebhookEndpoint(
        url=payload.url,
        secret=secret,
        description=payload.description,
        events=payload.events,
        is_active=1
    )
    db.add(webhook)
    db.commit()
    db.refresh(webhook)
    return webhook

@router.delete("/webhooks/{webhook_id}")
def delete_webhook(webhook_id: int, db: Session = Depends(get_db)):
    wh = db.query(WebhookEndpoint).filter(WebhookEndpoint.id == webhook_id).first()
    if not wh:
        raise HTTPException(status_code=404, detail="Webhook not found")
    db.delete(wh)
    db.commit()
    return {"message": "Webhook deleted successfully"}
