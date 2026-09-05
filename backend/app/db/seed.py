"""
Database Seeding Script for RazorShield AI
Populates the database with realistic synthetic customers, devices, transactions,
risk assessments, signals, and the canonical benchmark showcase scenario (CUST_8291).
"""

import sys
import os
import random
import secrets
from datetime import datetime, timedelta

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))
from app.db.database import SessionLocal, Base, engine
from app.models.models import (
    Customer, Device, Transaction, RiskAssessment, RiskSignal, Action, ModelMetric,
    PolicyRule, ApiKey, WebhookEndpoint, BlacklistEntry
)
from app.services.risk_service import risk_engine
from app.services.ml_service import ml_service

LOCATIONS = ["Mumbai", "Bengaluru", "Delhi", "Hyderabad", "Chennai", "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Kochi", "Dubai", "Singapore"]
PAYMENT_METHODS = ["CARD", "UPI", "NETBANKING", "WALLET", "EMI"]

def seed_database():
    print("Creating all database tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if already seeded
        if db.query(Customer).count() > 10:
            print("Database already populated. Skipping duplicate seeding.")
            return

        print("Seeding baseline customers...")
        customers = []
        for i in range(1, 120):
            cid = f"CUST_{i:04d}"
            avg = round(random.uniform(800.0, 15000.0), 2)
            cust = Customer(
                customer_id=cid,
                account_age_days=random.randint(40, 900),
                average_transaction_amount=avg,
                transaction_count=random.randint(10, 250),
                fraud_history=1 if random.random() < 0.03 else 0,
                base_location=random.choice(LOCATIONS[:6]),
                created_at=datetime.utcnow() - timedelta(days=random.randint(40, 900))
            )
            customers.append(cust)
            db.add(cust)

        # Showcase benchmark customer
        showcase_cust = Customer(
            customer_id="CUST_8291",
            account_age_days=420,
            average_transaction_amount=4800.0,
            transaction_count=48,
            fraud_history=0,
            base_location="Bengaluru",
            created_at=datetime.utcnow() - timedelta(days=420)
        )
        db.add(showcase_cust)
        customers.append(showcase_cust)
        db.flush()

        print("Seeding devices...")
        for cust in customers:
            dev = Device(
                device_id=f"DEV_{random.randint(100, 9999):04d}",
                customer_id=cust.customer_id,
                first_seen=datetime.utcnow() - timedelta(days=random.randint(30, 400)),
                last_seen=datetime.utcnow(),
                location=cust.base_location,
                transaction_count=cust.transaction_count
            )
            db.add(dev)
        db.flush()

        print("Seeding realistic transactions & risk assessments...")
        # Generate 450 rich transactions over the past 14 days
        now = datetime.utcnow()
        for i in range(1, 451):
            cust = random.choice(customers)
            txn_id = f"TXN_{20000 + i}"
            days_ago = random.uniform(0.05, 14.0)
            txn_time = now - timedelta(days=days_ago)

            is_fraud_scenario = random.random() < 0.08
            
            if not is_fraud_scenario:
                # Normal transaction
                amt = round(max(100.0, random.gauss(cust.average_transaction_amount, cust.average_transaction_amount * 0.25)), 2)
                loc = cust.base_location
                dev_id = f"DEV_{random.randint(100, 9999):04d}"
                failed = 0
                pay_method = random.choice(PAYMENT_METHODS)
            else:
                # Suspicious transaction
                amt = round(cust.average_transaction_amount * random.uniform(5.0, 12.0), 2)
                loc = random.choice(["Dubai", "Singapore", "London", "Chennai", "Kolkata"])
                dev_id = f"DEV_UNVERIFIED_{random.randint(9000, 99999)}"
                failed = random.randint(2, 5)
                pay_method = "CARD"

            eval_input = {
                "transaction_id": txn_id,
                "customer_id": cust.customer_id,
                "device_id": dev_id,
                "amount": amt,
                "location": loc,
                "payment_method": pay_method,
                "failed_attempts": failed,
                "timestamp": txn_time
            }

            assessment = risk_engine.evaluate_transaction(db, eval_input)

            status_map = {
                "APPROVE": "APPROVED",
                "REVIEW": "REVIEW",
                "REQUEST_VERIFICATION": "VERIFICATION_REQUESTED",
                "BLOCK": "BLOCKED"
            }
            status = status_map.get(assessment["recommendation"], "PENDING")

            txn = Transaction(
                transaction_id=txn_id,
                customer_id=cust.customer_id,
                amount=amt,
                currency="INR",
                payment_method=pay_method,
                device_id=dev_id,
                location=loc,
                timestamp=txn_time,
                status=status,
                is_fraud=1 if assessment["risk_score"] >= 80 else 0,
                created_at=txn_time
            )
            db.add(txn)
            db.flush()

            # Risk Assessment
            ra = RiskAssessment(
                transaction_id=txn_id,
                risk_score=assessment["risk_score"],
                risk_level=assessment["risk_level"],
                model_version=assessment["model_version"],
                recommendation=assessment["recommendation"],
                created_at=txn_time
            )
            db.add(ra)
            db.flush()

            for s in assessment["signals"]:
                sig = RiskSignal(
                    risk_assessment_id=ra.id,
                    signal_name=s["signal_name"],
                    severity=s["severity"],
                    evidence=s["evidence"],
                    contribution=s["contribution"]
                )
                db.add(sig)

        # Explicitly Seed the Showcase Scenario TXN_10482
        showcase_txn_id = "TXN_10482"
        showcase_time = now - timedelta(hours=2)
        showcase_input = {
            "transaction_id": showcase_txn_id,
            "customer_id": "CUST_8291",
            "device_id": "DEV_204",
            "amount": 48750.0,
            "location": "Chennai",
            "payment_method": "CARD",
            "failed_attempts": 5,
            "timestamp": showcase_time
        }
        showcase_eval = risk_engine.evaluate_transaction(db, showcase_input)

        showcase_txn = Transaction(
            transaction_id=showcase_txn_id,
            customer_id="CUST_8291",
            amount=48750.0,
            currency="INR",
            payment_method="CARD",
            device_id="DEV_204",
            location="Chennai",
            timestamp=showcase_time,
            status="BLOCKED",
            is_fraud=1,
            created_at=showcase_time
        )
        db.add(showcase_txn)
        db.flush()

        showcase_ra = RiskAssessment(
            transaction_id=showcase_txn_id,
            risk_score=showcase_eval["risk_score"],
            risk_level=showcase_eval["risk_level"],
            model_version=showcase_eval["model_version"],
            recommendation=showcase_eval["recommendation"],
            created_at=showcase_time
        )
        db.add(showcase_ra)
        db.flush()

        for s in showcase_eval["signals"]:
            sig = RiskSignal(
                risk_assessment_id=showcase_ra.id,
                signal_name=s["signal_name"],
                severity=s["severity"],
                evidence=s["evidence"],
                contribution=s["contribution"]
            )
            db.add(sig)

        # Seed model metadata metric table
        meta = ml_service.get_metadata()
        if meta and "best_model_metrics" in meta:
            b = meta["best_model_metrics"]
            m_record = ModelMetric(
                model_version=meta.get("model_version", "v1.2.0-prod"),
                precision=b.get("precision", 0.96),
                recall=b.get("recall", 0.94),
                f1_score=b.get("f1", 0.95),
                roc_auc=b.get("roc_auc", 0.98),
                false_positive_rate=b.get("false_positive_rate", 0.02),
                false_negative_rate=b.get("false_negative_rate", 0.06),
                evaluated_samples=meta.get("held_out_test_samples", 8250)
            )
            db.add(m_record)

        # Seed enterprise default policy rules
        if db.query(PolicyRule).count() == 0:
            p1 = PolicyRule(
                name="Force 2FA on High Ticket Spikes",
                description="Automatically demand step-up 2FA when amount is 4x greater than customer historical mean",
                rule_type="AMOUNT_MULTIPLIER",
                condition="GREATER_THAN",
                threshold_value=4.0,
                action="REQUEST_VERIFICATION",
                priority=90,
                is_active=1
            )
            p2 = PolicyRule(
                name="Instant Auto-Decline for Extreme Risk Score",
                description="Immediately block any incoming transaction evaluated at >= 90 risk score",
                rule_type="THRESHOLD",
                condition="GREATER_THAN",
                threshold_value=90.0,
                action="BLOCK",
                priority=100,
                is_active=1
            )
            p3 = PolicyRule(
                name="Flag Abnormal Card Testing Velocity",
                description="Route to analyst queue when customer performs >= 6 transactions in 24h",
                rule_type="VELOCITY",
                condition="GREATER_THAN",
                threshold_value=6.0,
                action="REVIEW",
                priority=80,
                is_active=1
            )
            db.add_all([p1, p2, p3])

        # Seed production API key & Webhook
        if db.query(ApiKey).count() == 0:
            ak = ApiKey(
                name="Primary Merchant Ingestion Gateway",
                key_prefix="rz_live_8f0a21...",
                hashed_key="3b3879157239ad6b7d90b38c3fdbc820e257507b980fd4e127991dcac40a9a4e",
                environment="production",
                is_active=1
            )
            db.add(ak)

        if db.query(WebhookEndpoint).count() == 0:
            wh = WebhookEndpoint(
                url="https://api.merchant-core.com/v1/fraud-alerts",
                secret=f"whsec_{secrets.token_hex(24)}",
                description="Merchant ERP critical fraud event listener",
                events="risk.critical,transaction.blocked,investigation.completed",
                is_active=1
            )
            db.add(wh)

        # Seed initial blacklist entries
        if db.query(BlacklistEntry).count() == 0:
            b1 = BlacklistEntry(
                entry_type="DEVICE",
                value="DEV_COMPROMISED_991",
                reason="Associated with distributed card testing botnet",
                list_type="BLACKLIST"
            )
            b2 = BlacklistEntry(
                entry_type="CUSTOMER",
                value="CUST_FLAGGED_004",
                reason="Multiple confirmed chargeback claims filed",
                list_type="BLACKLIST"
            )
            db.add_all([b1, b2])

        db.commit()
        print("Database seeded successfully with realistic transaction history, policy rules & showcase incident TXN_10482!")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
