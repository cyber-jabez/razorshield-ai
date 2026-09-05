from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db.database import get_db
from app.models.models import PolicyRule
from app.schemas.schemas import PolicyRuleCreate, PolicyRuleResponse

router = APIRouter(prefix="/policies", tags=["Merchant Risk Policies"])

@router.get("", response_model=List[PolicyRuleResponse])
def list_policy_rules(db: Session = Depends(get_db)):
    return db.query(PolicyRule).order_by(PolicyRule.priority.desc()).all()

@router.post("", response_model=PolicyRuleResponse)
def create_policy_rule(payload: PolicyRuleCreate, db: Session = Depends(get_db)):
    rule = PolicyRule(
        name=payload.name,
        description=payload.description,
        rule_type=payload.rule_type,
        condition=payload.condition,
        threshold_value=payload.threshold_value,
        action=payload.action,
        is_active=payload.is_active,
        priority=payload.priority
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return rule

@router.put("/{rule_id}/toggle", response_model=PolicyRuleResponse)
def toggle_policy_rule(rule_id: int, db: Session = Depends(get_db)):
    rule = db.query(PolicyRule).filter(PolicyRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Policy rule not found")
    rule.is_active = 0 if rule.is_active == 1 else 1
    db.commit()
    db.refresh(rule)
    return rule

@router.delete("/{rule_id}")
def delete_policy_rule(rule_id: int, db: Session = Depends(get_db)):
    rule = db.query(PolicyRule).filter(PolicyRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Policy rule not found")
    db.delete(rule)
    db.commit()
    return {"message": "Policy rule deleted successfully"}
