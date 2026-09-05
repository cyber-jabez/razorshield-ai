from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db
from app.models.models import BlacklistEntry
from app.schemas.schemas import BlacklistCreate, BlacklistResponse

router = APIRouter(prefix="/security-lists", tags=["Blacklist & Whitelist Engine"])

@router.get("", response_model=List[BlacklistResponse])
def list_security_entries(db: Session = Depends(get_db)):
    return db.query(BlacklistEntry).order_by(BlacklistEntry.created_at.desc()).all()

@router.post("", response_model=BlacklistResponse)
def add_security_entry(payload: BlacklistCreate, db: Session = Depends(get_db)):
    existing = db.query(BlacklistEntry).filter(
        BlacklistEntry.entry_type == payload.entry_type.upper(),
        BlacklistEntry.value == payload.value
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Entry for {payload.value} already exists in {existing.list_type}")

    entry = BlacklistEntry(
        entry_type=payload.entry_type.upper(),
        value=payload.value,
        reason=payload.reason,
        list_type=payload.list_type.upper()
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry

@router.delete("/{entry_id}")
def delete_security_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.query(BlacklistEntry).filter(BlacklistEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    db.delete(entry)
    db.commit()
    return {"message": "Security entry removed successfully"}
