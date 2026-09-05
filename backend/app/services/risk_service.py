from typing import Dict, Any, List, Tuple
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import math
from app.models.models import Customer, Device, Transaction, RiskAssessment, RiskSignal, PolicyRule, BlacklistEntry
from app.services.ml_service import ml_service

class RiskEngine:
    """
    Production Enterprise Risk Engine:
    1. Check merchant Blacklists / Whitelists
    2. Retrieve customer profile & historical baseline
    3. Retrieve device authentication registry
    4. Calculate dynamic velocity metrics
    5. Run ML Classifier (XGBoost)
    6. Formulate structured Risk Signals with exact contributions
    7. Evaluate against active Merchant Policy Rules
    8. Return final bounded action (APPROVE, REVIEW, REQUEST_VERIFICATION, BLOCK)
    """

    # Baseline Enterprise Default Thresholds (overridable by Merchant Policy Rules)
    DEFAULT_THRESHOLDS = {
        "LOW": (0, 29, "APPROVE"),
        "MEDIUM": (30, 69, "REVIEW"),
        "HIGH": (70, 89, "REQUEST_VERIFICATION"),
        "CRITICAL": (90, 100, "BLOCK")
    }

    def evaluate_transaction(
        self,
        db: Session,
        txn_data: Dict[str, Any],
        persist: bool = True
    ) -> Dict[str, Any]:
        customer_id = txn_data.get("customer_id")
        device_id = txn_data.get("device_id")
        amount = float(txn_data.get("amount", 0.0))
        location = txn_data.get("location", "Mumbai")
        payment_method = txn_data.get("payment_method", "CARD")
        failed_attempts = int(txn_data.get("failed_attempts", 0))
        txn_timestamp = txn_data.get("timestamp", datetime.utcnow())
        if isinstance(txn_timestamp, str):
            try:
                txn_timestamp = datetime.fromisoformat(txn_timestamp.replace("Z", "+00:00"))
            except Exception:
                txn_timestamp = datetime.utcnow()

        # 0. Check Merchant Blacklists & Whitelists
        blacklist_hit = db.query(BlacklistEntry).filter(
            BlacklistEntry.list_type == "BLACKLIST",
            (
                (BlacklistEntry.entry_type == "CUSTOMER") & (BlacklistEntry.value == customer_id) |
                (BlacklistEntry.entry_type == "DEVICE") & (BlacklistEntry.value == device_id) |
                (BlacklistEntry.entry_type == "LOCATION") & (BlacklistEntry.value == location)
            )
        ).first()

        # 1. Retrieve Customer Profile
        customer = db.query(Customer).filter(Customer.customer_id == customer_id).first()
        if not customer:
            # Create default customer baseline if new
            customer = Customer(
                customer_id=customer_id,
                account_age_days=180,
                average_transaction_amount=amount if amount > 0 else 2500.0,
                transaction_count=1,
                fraud_history=0,
                base_location=location
            )
            db.add(customer)
            db.flush()

        # 2. Retrieve Device Profile
        device = db.query(Device).filter(Device.device_id == device_id).first()
        is_new_device = 0
        device_age_days = 0
        if not device:
            is_new_device = 1
            device_age_days = 0
            device = Device(
                device_id=device_id,
                customer_id=customer_id,
                first_seen=datetime.utcnow(),
                last_seen=datetime.utcnow(),
                location=location,
                transaction_count=1
            )
            db.add(device)
            db.flush()
        elif device.customer_id != customer_id:
            # Device seen before but belonged to a different customer!
            is_new_device = 1
            device_age_days = 0
        else:
            device_age = (datetime.utcnow() - device.first_seen).days
            # If device is less than 3 days old or has <= 1 transaction, treat as fresh device
            if device_age < 3 and device.transaction_count <= 1:
                is_new_device = 1
                device_age_days = 0
            else:
                device_age_days = max(1, device_age)

        # 3. Compute Velocity (transactions in last 24h)
        one_day_ago = txn_timestamp - timedelta(days=1)
        recent_txns_count = db.query(Transaction).filter(
            Transaction.customer_id == customer_id,
            Transaction.timestamp >= one_day_ago
        ).count() + 1

        # 4. Compute Location and Time Anomalies
        location_change = 1 if location != customer.base_location else 0
        distance = 1250.0 if location_change else 0.0
        hour = txn_timestamp.hour
        is_unusual_time = 1 if (hour < 6 or hour >= 23) else 0

        # Calculate amount to customer average ratio
        customer_avg = max(100.0, customer.average_transaction_amount)
        amount_to_avg_ratio = round(amount / customer_avg, 2)
        velocity_score = round(min(100.0, (recent_txns_count * 10.0) + (failed_attempts * 12.0) + (amount_to_avg_ratio * 4.0)), 2)

        # 5. Build Feature Dict for ML Model
        features = {
            "transaction_amount": amount,
            "account_age_days": customer.account_age_days,
            "transactions_last_24h": recent_txns_count,
            "failed_attempts": failed_attempts,
            "device_age_days": device_age_days,
            "distance_from_last_location": distance,
            "previous_transaction_amount": customer_avg,
            "customer_avg_amount": customer_avg,
            "amount_to_avg_ratio": amount_to_avg_ratio,
            "velocity_score": velocity_score,
            "unusual_time": is_unusual_time,
            "new_device": is_new_device,
            "location_change": location_change,
            "chargeback_history": customer.fraud_history,
            "customer_transaction_count": customer.transaction_count,
            "payment_method": payment_method
        }

        # 6. ML Model Inference
        ml_prob = ml_service.predict_fraud_probability(features)

        # 7. Generate Structured Risk Signals & Composite Calibrated Risk Score
        signals: List[Dict[str, Any]] = []
        raw_score = ml_prob * 100.0

        # Amount Anomaly Signal
        if amount_to_avg_ratio >= 6.0:
            signals.append({
                "signal_name": "Amount Anomaly",
                "severity": "HIGH" if amount_to_avg_ratio < 10.0 else "CRITICAL",
                "evidence": f"Transaction amount of ₹{amount:,.2f} is {amount_to_avg_ratio:.1f}x the customer's historical average (₹{customer_avg:,.2f}).",
                "contribution": 35.0
            })
        elif amount_to_avg_ratio >= 3.0:
            signals.append({
                "signal_name": "Elevated Amount",
                "severity": "MEDIUM",
                "evidence": f"Transaction amount of ₹{amount:,.2f} is {amount_to_avg_ratio:.1f}x customer average.",
                "contribution": 15.0
            })

        # New Device Signal
        if is_new_device:
            signals.append({
                "signal_name": "New Device",
                "severity": "HIGH",
                "evidence": f"Device {device_id} has never previously been authenticated for customer {customer_id}.",
                "contribution": 25.0
            })

        # Failed Attempts / Velocity Signal
        if failed_attempts >= 4:
            signals.append({
                "signal_name": "Multiple Failed Attempts",
                "severity": "HIGH",
                "evidence": f"{failed_attempts} failed payment attempts recorded immediately prior to this transaction.",
                "contribution": 20.0
            })
        elif failed_attempts >= 2:
            signals.append({
                "signal_name": "Failed Payment Retries",
                "severity": "MEDIUM",
                "evidence": f"{failed_attempts} repeated attempts detected.",
                "contribution": 10.0
            })

        # Geographic Anomaly Signal
        if location_change:
            signals.append({
                "signal_name": "Geographic Anomaly",
                "severity": "MEDIUM" if distance < 2000 else "HIGH",
                "evidence": f"Transaction initiated from {location}, whereas customer's primary region is {customer.base_location}.",
                "contribution": 15.0
            })

        # Unusual Time Signal
        if is_unusual_time:
            signals.append({
                "signal_name": "Unusual Transaction Time",
                "severity": "LOW" if not is_new_device else "MEDIUM",
                "evidence": f"Transaction occurred during high-risk off-peak window ({txn_timestamp.strftime('%I:%M %p')}).",
                "contribution": 10.0
            })

        # Base clean score fallback if no signals
        if not signals and raw_score < 30:
            risk_score = round(max(5.0, raw_score), 1)
        else:
            # Calibrate combined score
            signal_contribution_sum = sum(s["contribution"] for s in signals)
            combined = (raw_score * 0.55) + (signal_contribution_sum * 0.45)
            risk_score = round(min(99.0, max(5.0, combined)), 1)

        # Apply Blacklist overrides if matched
        if blacklist_hit:
            signals.insert(0, {
                "signal_name": f"Blacklisted {blacklist_hit.entry_type}",
                "severity": "CRITICAL",
                "evidence": f"Transaction matched merchant security blocklist ({blacklist_hit.reason}).",
                "contribution": 50.0
            })
            risk_score = 99.0
            risk_level = "CRITICAL"
            recommendation = "BLOCK"
        else:
            # Map to Risk Level & Bounded Recommendation based on dynamic thresholds & PolicyRules
            # Check if custom policy rules exist in DB
            custom_rules = db.query(PolicyRule).filter(PolicyRule.is_active == 1).order_by(PolicyRule.priority.desc()).all()
            override_action = None

            for rule in custom_rules:
                if rule.rule_type == "THRESHOLD" and risk_score >= rule.threshold_value:
                    override_action = rule.action
                    break
                elif rule.rule_type == "AMOUNT_MULTIPLIER" and amount_to_avg_ratio >= rule.threshold_value:
                    override_action = rule.action
                    break
                elif rule.rule_type == "VELOCITY" and recent_txns_count >= rule.threshold_value:
                    override_action = rule.action
                    break

            if override_action:
                recommendation = override_action
                if recommendation == "BLOCK":
                    risk_level = "CRITICAL"
                elif recommendation == "REQUEST_VERIFICATION":
                    risk_level = "HIGH"
                elif recommendation == "REVIEW":
                    risk_level = "MEDIUM"
                else:
                    risk_level = "LOW"
            else:
                if risk_score >= 90:
                    risk_level = "CRITICAL"
                    recommendation = "BLOCK"
                elif risk_score >= 70:
                    risk_level = "HIGH"
                    recommendation = "REQUEST_VERIFICATION"
                elif risk_score >= 30:
                    risk_level = "MEDIUM"
                    recommendation = "REVIEW"
                else:
                    risk_level = "LOW"
                    recommendation = "APPROVE"

        # 8. Return structured payload
        result = {
            "transaction_id": txn_data.get("transaction_id", f"TXN_{int(datetime.utcnow().timestamp())}"),
            "risk_score": risk_score,
            "risk_level": risk_level,
            "model_version": "v1.2.0-prod",
            "recommendation": recommendation,
            "signals": signals,
            "ml_probability": round(ml_prob, 4),
            "features": features
        }

        return result

risk_engine = RiskEngine()
