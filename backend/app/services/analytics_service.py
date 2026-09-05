from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Dict, Any, List
from datetime import datetime, timedelta
from app.models.models import Transaction, RiskAssessment

class AnalyticsService:
    def get_overview(self, db: Session) -> Dict[str, Any]:
        total_txns = db.query(Transaction).count()
        if total_txns == 0:
            return {
                "total_transactions": 0,
                "high_risk_transactions": 0,
                "fraud_detected": 0,
                "fraud_rate": 0.0,
                "average_risk_score": 0.0,
                "total_volume_inr": 0.0,
                "total_blocked_volume_inr": 0.0
            }

        high_risk_txns = db.query(RiskAssessment).filter(
            RiskAssessment.risk_level.in_(["HIGH", "CRITICAL"])
        ).count()

        fraud_detected = db.query(Transaction).filter(
            (Transaction.status == "BLOCKED") | (Transaction.is_fraud == 1)
        ).count()

        fraud_rate = round((fraud_detected / total_txns) * 100, 2)
        
        avg_score = db.query(func.avg(RiskAssessment.risk_score)).scalar() or 18.5
        total_vol = db.query(func.sum(Transaction.amount)).scalar() or 0.0
        blocked_vol = db.query(func.sum(Transaction.amount)).filter(
            Transaction.status == "BLOCKED"
        ).scalar() or 0.0

        return {
            "total_transactions": total_txns,
            "high_risk_transactions": high_risk_txns,
            "fraud_detected": fraud_detected,
            "fraud_rate": fraud_rate,
            "average_risk_score": round(float(avg_score), 1),
            "total_volume_inr": round(float(total_vol), 2),
            "total_blocked_volume_inr": round(float(blocked_vol), 2)
        }

    def get_risk_distribution(self, db: Session) -> List[Dict[str, Any]]:
        total = db.query(RiskAssessment).count()
        if total == 0:
            return [
                {"bracket": "LOW (0-29)", "count": 0, "percentage": 0.0},
                {"bracket": "MEDIUM (30-69)", "count": 0, "percentage": 0.0},
                {"bracket": "HIGH (70-89)", "count": 0, "percentage": 0.0},
                {"bracket": "CRITICAL (90-100)", "count": 0, "percentage": 0.0}
            ]

        low = db.query(RiskAssessment).filter(RiskAssessment.risk_level == "LOW").count()
        medium = db.query(RiskAssessment).filter(RiskAssessment.risk_level == "MEDIUM").count()
        high = db.query(RiskAssessment).filter(RiskAssessment.risk_level == "HIGH").count()
        critical = db.query(RiskAssessment).filter(RiskAssessment.risk_level == "CRITICAL").count()

        return [
            {"bracket": "LOW (0-29)", "count": low, "percentage": round((low / total) * 100, 1)},
            {"bracket": "MEDIUM (30-69)", "count": medium, "percentage": round((medium / total) * 100, 1)},
            {"bracket": "HIGH (70-89)", "count": high, "percentage": round((high / total) * 100, 1)},
            {"bracket": "CRITICAL (90-100)", "count": critical, "percentage": round((critical / total) * 100, 1)}
        ]

    def get_fraud_trend(self, db: Session, days: int = 14) -> List[Dict[str, Any]]:
        # Group by day
        records = []
        now = datetime.utcnow().date()
        for i in range(days - 1, -1, -1):
            day = now - timedelta(days=i)
            next_day = day + timedelta(days=1)
            
            total = db.query(Transaction).filter(
                Transaction.timestamp >= datetime.combine(day, datetime.min.time()),
                Transaction.timestamp < datetime.combine(next_day, datetime.min.time())
            ).count()

            fraud = db.query(Transaction).filter(
                Transaction.timestamp >= datetime.combine(day, datetime.min.time()),
                Transaction.timestamp < datetime.combine(next_day, datetime.min.time()),
                (Transaction.status == "BLOCKED") | (Transaction.is_fraud == 1)
            ).count()

            rate = round((fraud / total * 100), 2) if total > 0 else 0.0
            records.append({
                "date": day.strftime("%b %d"),
                "total_txns": total,
                "fraud_txns": fraud,
                "fraud_rate": rate
            })
        return records

    def get_breakdowns(self, db: Session) -> Dict[str, Any]:
        # By payment method
        methods = db.query(Transaction.payment_method, func.count(Transaction.id)).group_by(Transaction.payment_method).all()
        by_method = [{"method": m[0], "count": m[1]} for m in methods]

        # By location
        locs = db.query(Transaction.location, func.count(Transaction.id)).group_by(Transaction.location).order_by(func.count(Transaction.id).desc()).limit(7).all()
        by_location = [{"location": l[0], "count": l[1]} for l in locs]

        return {
            "by_payment_method": by_method,
            "by_location": by_location
        }

analytics_service = AnalyticsService()
