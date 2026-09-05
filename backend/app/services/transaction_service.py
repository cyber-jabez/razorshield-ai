from sqlalchemy.orm import Session
from typing import Dict, Any, List, Optional
from datetime import datetime
import uuid
import hmac
import hashlib
import json
import logging
import threading
import httpx
from app.models.models import Transaction, Customer, Device, RiskAssessment, RiskSignal, Action, Feedback, WebhookEndpoint
from app.services.risk_service import risk_engine

logger = logging.getLogger("razorshield-webhooks")

class TransactionService:
    def list_transactions(
        self,
        db: Session,
        skip: int = 0,
        limit: int = 50,
        risk_level: Optional[str] = None,
        status: Optional[str] = None,
        payment_method: Optional[str] = None,
        search: Optional[str] = None
    ) -> Dict[str, Any]:
        query = db.query(Transaction).outerjoin(RiskAssessment)

        if risk_level:
            query = query.filter(RiskAssessment.risk_level == risk_level.upper())
        if status:
            query = query.filter(Transaction.status == status.upper())
        if payment_method:
            query = query.filter(Transaction.payment_method == payment_method.upper())
        if search:
            s = f"%{search}%"
            query = query.filter(
                (Transaction.transaction_id.ilike(s)) |
                (Transaction.customer_id.ilike(s)) |
                (Transaction.location.ilike(s)) |
                (Transaction.device_id.ilike(s))
            )

        total = query.count()
        items = query.order_by(Transaction.timestamp.desc()).offset(skip).limit(limit).all()

        results = []
        for t in items:
            assessment = t.risk_assessment
            results.append({
                "id": t.id,
                "transaction_id": t.transaction_id,
                "customer_id": t.customer_id,
                "amount": t.amount,
                "currency": t.currency,
                "payment_method": t.payment_method,
                "device_id": t.device_id,
                "location": t.location,
                "timestamp": t.timestamp.isoformat(),
                "status": t.status,
                "is_fraud": t.is_fraud,
                "created_at": t.created_at.isoformat(),
                "risk_score": assessment.risk_score if assessment else 10.0,
                "risk_level": assessment.risk_level if assessment else "LOW",
                "recommendation": assessment.recommendation if assessment else "APPROVE"
            })

        return {"total": total, "items": results, "skip": skip, "limit": limit}

    def get_transaction_detail(self, db: Session, transaction_id: str) -> Optional[Dict[str, Any]]:
        txn = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()
        if not txn:
            return None

        assessment = txn.risk_assessment
        signals_data = []
        if assessment:
            signals_data = [
                {
                    "signal_name": s.signal_name,
                    "severity": s.severity,
                    "evidence": s.evidence,
                    "contribution": s.contribution
                }
                for s in assessment.signals
            ]

        investigation_data = None
        if txn.investigation:
            inv = txn.investigation
            investigation_data = {
                "id": inv.id,
                "status": inv.status,
                "summary": inv.summary,
                "decision": inv.decision,
                "confidence": inv.confidence,
                "evidence": inv.evidence_data or [],
                "tool_trace": inv.tool_trace or [],
                "created_at": inv.created_at.isoformat()
            }

        actions_data = [
            {
                "id": a.id,
                "action": a.action,
                "actor": a.actor,
                "reason": a.reason,
                "created_at": a.created_at.isoformat()
            }
            for a in txn.actions
        ]

        return {
            "transaction": {
                "id": txn.id,
                "transaction_id": txn.transaction_id,
                "customer_id": txn.customer_id,
                "amount": txn.amount,
                "currency": txn.currency,
                "payment_method": txn.payment_method,
                "device_id": txn.device_id,
                "location": txn.location,
                "timestamp": txn.timestamp.isoformat(),
                "status": txn.status,
                "is_fraud": txn.is_fraud,
                "created_at": txn.created_at.isoformat()
            },
            "risk_assessment": {
                "transaction_id": txn.transaction_id,
                "risk_score": assessment.risk_score if assessment else 10.0,
                "risk_level": assessment.risk_level if assessment else "LOW",
                "model_version": assessment.model_version if assessment else "v1.2.0-prod",
                "recommendation": assessment.recommendation if assessment else "APPROVE",
                "signals": signals_data
            } if assessment else None,
            "investigation": investigation_data,
            "actions": actions_data
        }

    def simulate_transaction(self, db: Session, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Simulate transaction creation, feature calculation, ML risk analysis,
        signal generation, and persistence.
        """
        txn_id = payload.get("transaction_id")
        if not txn_id:
            txn_id = f"TXN_{uuid.uuid4().hex[:8].upper()}"

        customer_id = payload.get("customer_id", "CUST_8291")
        device_id = payload.get("device_id", "DEV_204")
        amount = float(payload.get("amount", 1000.0))
        currency = payload.get("currency", "INR")
        location = payload.get("location", "Chennai")
        payment_method = payload.get("payment_method", "CARD")
        failed_attempts = int(payload.get("failed_attempts", 0))

        # 1. Run Risk Engine Analysis
        analysis_input = {
            "transaction_id": txn_id,
            "customer_id": customer_id,
            "device_id": device_id,
            "amount": amount,
            "location": location,
            "payment_method": payment_method,
            "failed_attempts": failed_attempts,
            "timestamp": datetime.utcnow()
        }
        assessment_res = risk_engine.evaluate_transaction(db, analysis_input)

        # 2. Persist Transaction
        status_map = {
            "APPROVE": "APPROVED",
            "REVIEW": "REVIEW",
            "REQUEST_VERIFICATION": "VERIFICATION_REQUESTED",
            "BLOCK": "BLOCKED"
        }
        status = status_map.get(assessment_res["recommendation"], "PENDING")

        # Check if transaction already exists; if so, update
        existing_txn = db.query(Transaction).filter(Transaction.transaction_id == txn_id).first()
        if existing_txn:
            existing_txn.customer_id = customer_id
            existing_txn.amount = amount
            existing_txn.currency = currency
            existing_txn.payment_method = payment_method
            existing_txn.device_id = device_id
            existing_txn.location = location
            existing_txn.status = status
            existing_txn.is_fraud = 1 if assessment_res["risk_score"] >= 80 else 0
            txn = existing_txn
        else:
            txn = Transaction(
                transaction_id=txn_id,
                customer_id=customer_id,
                amount=amount,
                currency=currency,
                payment_method=payment_method,
                device_id=device_id,
                location=location,
                timestamp=datetime.utcnow(),
                status=status,
                is_fraud=1 if assessment_res["risk_score"] >= 80 else 0
            )
            db.add(txn)
        
        db.flush()

        # 3. Persist Risk Assessment & Signals
        existing_ra = db.query(RiskAssessment).filter(RiskAssessment.transaction_id == txn_id).first()
        if existing_ra:
            existing_ra.risk_score = assessment_res["risk_score"]
            existing_ra.risk_level = assessment_res["risk_level"]
            existing_ra.model_version = assessment_res["model_version"]
            existing_ra.recommendation = assessment_res["recommendation"]
            db.query(RiskSignal).filter(RiskSignal.risk_assessment_id == existing_ra.id).delete()
            risk_record = existing_ra
        else:
            risk_record = RiskAssessment(
                transaction_id=txn_id,
                risk_score=assessment_res["risk_score"],
                risk_level=assessment_res["risk_level"],
                model_version=assessment_res["model_version"],
                recommendation=assessment_res["recommendation"],
                created_at=datetime.utcnow()
            )
            db.add(risk_record)
        
        db.flush()

        for s in assessment_res["signals"]:
            sig = RiskSignal(
                risk_assessment_id=risk_record.id,
                signal_name=s["signal_name"],
                severity=s["severity"],
                evidence=s["evidence"],
                contribution=s["contribution"]
            )
            db.add(sig)

        # 4. Log system action
        action = Action(
            transaction_id=txn_id,
            action=assessment_res["recommendation"],
            actor="SYSTEM_RISK_ENGINE",
            reason=f"Risk Score {assessment_res['risk_score']} evaluated as {assessment_res['risk_level']}"
        )
        db.add(action)

        db.commit()

        # 5. Dispatch Webhooks on BLOCK or CRITICAL risk events
        recommendation = assessment_res["recommendation"]
        risk_level = assessment_res["risk_level"]
        risk_score = assessment_res["risk_score"]

        if recommendation == "BLOCK" or risk_level == "CRITICAL":
            self._dispatch_fraud_webhooks(db, {
                "transaction_id": txn_id,
                "customer_id": customer_id,
                "amount": amount,
                "currency": currency,
                "recommendation": recommendation,
                "risk_score": risk_score,
                "risk_level": risk_level,
                "signals": assessment_res["signals"],
                "timestamp": datetime.utcnow().isoformat()
            })

        return {
            "transaction_id": txn_id,
            "risk_score": assessment_res["risk_score"],
            "risk_level": assessment_res["risk_level"],
            "signals": assessment_res["signals"],
            "recommendation": assessment_res["recommendation"]
        }

    def _dispatch_fraud_webhooks(self, db: Session, event_data: Dict[str, Any]) -> None:
        """
        Query active webhooks and send asynchronous HTTP POST notifications
        with HMAC-SHA256 signature header.
        """
        try:
            endpoints = db.query(WebhookEndpoint).filter(WebhookEndpoint.is_active == 1).all()
            if not endpoints:
                return

            event_type = "transaction.blocked" if event_data.get("recommendation") == "BLOCK" else "risk.critical"
            payload = {
                "event": event_type,
                "data": event_data,
                "timestamp": event_data.get("timestamp")
            }
            payload_bytes = json.dumps(payload, sort_keys=True).encode("utf-8")

            # Collect active webhook endpoint configs (url, secret, events)
            active_targets = []
            for ep in endpoints:
                subscribed_events = [e.strip() for e in (ep.events or "").split(",") if e.strip()]
                if not subscribed_events or event_type in subscribed_events or "*" in subscribed_events:
                    active_targets.append((ep.url, ep.secret))

            if not active_targets:
                return

            def _send_webhooks():
                for url, secret in active_targets:
                    try:
                        signature = hmac.new(secret.encode("utf-8"), payload_bytes, hashlib.sha256).hexdigest()
                        headers = {
                            "Content-Type": "application/json",
                            "User-Agent": "RazorShield-Webhook/1.0",
                            "X-RazorShield-Signature": f"sha256={signature}",
                            "X-RazorShield-Event": event_type
                        }
                        with httpx.Client(timeout=5.0) as client:
                            client.post(url, content=payload_bytes, headers=headers)
                        logger.info(f"Webhook dispatched to {url} for event {event_type}")
                    except Exception as e:
                        logger.warning(f"Failed to dispatch webhook to {url}: {e}")

            # Fire dispatch in background daemon thread to avoid blocking API response
            thread = threading.Thread(target=_send_webhooks, daemon=True)
            thread.start()

        except Exception as err:
            logger.error(f"Error querying webhooks for dispatch: {err}")

transaction_service = TransactionService()

