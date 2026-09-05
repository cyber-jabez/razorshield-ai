from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Dict, Any, List
from app.db.database import get_db
from app.schemas.schemas import AnalyticsOverview, RiskDistributionItem, FraudTrendItem
from app.services.analytics_service import analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/overview", response_model=AnalyticsOverview)
def get_analytics_overview(db: Session = Depends(get_db)):
    return analytics_service.get_overview(db)

@router.get("/risk-distribution", response_model=List[RiskDistributionItem])
def get_risk_distribution(db: Session = Depends(get_db)):
    return analytics_service.get_risk_distribution(db)

@router.get("/fraud-trend", response_model=List[FraudTrendItem])
def get_fraud_trend(days: int = Query(14, ge=7, le=60), db: Session = Depends(get_db)):
    return analytics_service.get_fraud_trend(db, days=days)

@router.get("/breakdowns", response_model=Dict[str, Any])
def get_breakdowns(db: Session = Depends(get_db)):
    return analytics_service.get_breakdowns(db)
