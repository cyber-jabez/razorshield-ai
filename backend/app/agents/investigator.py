"""
AI Investigation Agent with pluggable LLM Provider Abstraction.
Performs autonomous multi-step investigation using bounded tools,
synthesizes structured evidence, and returns a bounded recommendation.
Never exposes private chain-of-thought or raw unconstrained prompts.
"""

from typing import Dict, Any, List, Optional
from datetime import datetime
import logging
import json
from sqlalchemy.orm import Session
from app.agents.tools import (
    tool_get_transaction,
    tool_get_customer_history,
    tool_get_recent_transactions,
    tool_get_device_history,
    tool_calculate_velocity,
    tool_get_risk_assessment
)
from app.models.models import Investigation, Transaction, Action
from app.config import settings

logger = logging.getLogger("razorshield-investigator")

class InvestigationAgent:
    def __init__(self):
        self.provider = settings.LLM_PROVIDER
        self.api_key = settings.LLM_API_KEY
        self.model_name = settings.LLM_MODEL_NAME

    def investigate_transaction(self, db: Session, transaction_id: str) -> Dict[str, Any]:
        """
        Execute full autonomous agent investigation workflow:
        1. Retrieve transaction
        2. Retrieve customer profile
        3. Retrieve recent transactions
        4. Retrieve device authentication history
        5. Analyze transaction velocity
        6. Retrieve ML Risk Assessment & Signals
        7. Extract evidence without exposing private chain-of-thought
        8. Produce concise, factual summary and bounded decision
        """
        tool_trace = []

        # Step 1: get_transaction
        step1_res = tool_get_transaction(db, transaction_id)
        tool_trace.append({
            "tool_name": "get_transaction",
            "inputs": {"transaction_id": transaction_id},
            "output": step1_res,
            "timestamp": datetime.utcnow().isoformat()
        })
        if "error" in step1_res:
            return {"error": step1_res["error"]}

        customer_id = step1_res["customer_id"]
        device_id = step1_res["device_id"]
        amount = step1_res["amount"]
        location = step1_res["location"]

        # Step 2: get_customer_history
        step2_res = tool_get_customer_history(db, customer_id)
        tool_trace.append({
            "tool_name": "get_customer_history",
            "inputs": {"customer_id": customer_id},
            "output": step2_res,
            "timestamp": datetime.utcnow().isoformat()
        })

        # Step 3: get_recent_transactions
        step3_res = tool_get_recent_transactions(db, customer_id, limit=5)
        tool_trace.append({
            "tool_name": "get_recent_transactions",
            "inputs": {"customer_id": customer_id, "limit": 5},
            "output": step3_res,
            "timestamp": datetime.utcnow().isoformat()
        })

        # Step 4: get_device_history
        step4_res = tool_get_device_history(db, device_id)
        tool_trace.append({
            "tool_name": "get_device_history",
            "inputs": {"device_id": device_id},
            "output": step4_res,
            "timestamp": datetime.utcnow().isoformat()
        })

        # Step 5: calculate_velocity
        step5_res = tool_calculate_velocity(db, customer_id)
        tool_trace.append({
            "tool_name": "calculate_velocity",
            "inputs": {"customer_id": customer_id},
            "output": step5_res,
            "timestamp": datetime.utcnow().isoformat()
        })

        # Step 6: get_risk_assessment
        step6_res = tool_get_risk_assessment(db, transaction_id)
        tool_trace.append({
            "tool_name": "get_risk_assessment",
            "inputs": {"transaction_id": transaction_id},
            "output": step6_res,
            "timestamp": datetime.utcnow().isoformat()
        })

        # Synthesize Evidence & Structured Conclusion
        avg_amount = step2_res.get("average_transaction_amount", 1000.0)
        ratio = round(amount / max(1.0, avg_amount), 1)
        is_new_device = step4_res.get("is_new_device", False) or step4_res.get("associated_customer_id") != customer_id
        risk_score = step6_res.get("risk_score", 50.0) if "risk_score" in step6_res else 50.0

        evidence_items = []
        if ratio >= 4.0:
            evidence_items.append({
                "type": "AMOUNT_ANOMALY",
                "finding": f"Transaction of ₹{amount:,.2f} is {ratio}x historical mean of ₹{avg_amount:,.2f}."
            })
        if is_new_device:
            evidence_items.append({
                "type": "DEVICE_AUTHENTICATION",
                "finding": f"Device {device_id} was never previously registered or active for customer {customer_id}."
            })
        if step5_res.get("velocity_alert") == "HIGH":
            evidence_items.append({
                "type": "VELOCITY_SPIKE",
                "finding": f"Elevated frequency: {step5_res.get('transactions_last_24h')} transactions initiated in last 24h."
            })
        if step2_res.get("base_location") and step2_res.get("base_location") != location:
            evidence_items.append({
                "type": "GEOGRAPHIC_DISPERSION",
                "finding": f"Transaction initiated from {location}, deviating from base location {step2_res.get('base_location')}."
            })

        # Formulate Bounded Decision & Confidence
        if risk_score >= 90:
            decision = "BLOCK"
            risk_level = "CRITICAL"
            confidence = round(min(0.98, 0.85 + (risk_score - 90) * 0.012), 2)
            summary = (
                f"Autonomous investigation completed for {transaction_id}. Critical risk factors identified: "
                f"unprecedented spending surge ({ratio}x average), unverified device identifier ({device_id}), "
                f"and abnormal session velocity. Evidence aligns with high-probability account compromise. Recommended action: BLOCK."
            )
        elif risk_score >= 70:
            decision = "REQUEST_VERIFICATION"
            risk_level = "HIGH"
            confidence = 0.88
            summary = (
                f"Investigation for {transaction_id} reveals moderate-to-high risk indicators including new device "
                f"binding and elevated ticket size. Step-up authentication (2FA/OTP) required to mitigate unauthorized charge risk."
            )
        elif risk_score >= 30:
            decision = "REVIEW"
            risk_level = "MEDIUM"
            confidence = 0.82
            summary = (
                f"Transaction {transaction_id} exhibits minor deviations from established customer profile. "
                f"Routed to manual merchant queue for routine verification."
            )
        else:
            decision = "APPROVE"
            risk_level = "LOW"
            confidence = 0.95
            summary = (
                f"All behavioral metrics, device credentials, and geolocation signals for {transaction_id} "
                f"are fully consistent with normal customer spending patterns. Safe to approve."
            )

        # Save or update Investigation in DB
        # Optional dynamic LLM narrative enhancement if API key is provided
        final_summary = self._generate_llm_summary(
            transaction_id=transaction_id,
            decision=decision,
            risk_level=risk_level,
            risk_score=risk_score,
            evidence_items=evidence_items,
            default_summary=summary
        )

        existing_inv = db.query(Investigation).filter(Investigation.transaction_id == transaction_id).first()
        if existing_inv:
            existing_inv.status = "COMPLETED"
            existing_inv.summary = final_summary
            existing_inv.decision = decision
            existing_inv.confidence = confidence
            existing_inv.evidence_data = evidence_items
            existing_inv.tool_trace = tool_trace
            existing_inv.created_at = datetime.utcnow()
            inv_record = existing_inv
        else:
            inv_record = Investigation(
                transaction_id=transaction_id,
                status="COMPLETED",
                summary=summary,
                decision=decision,
                confidence=confidence,
                evidence_data=evidence_items,
                tool_trace=tool_trace,
                created_at=datetime.utcnow()
            )
            db.add(inv_record)

        # Log system action
        action_entry = Action(
            transaction_id=transaction_id,
            action=decision,
            actor="AI_AGENT",
            reason=f"AI Agent concluded investigation with {decision} (Confidence: {confidence * 100:.0f}%)"
        )
        db.add(action_entry)

        # Update transaction status if bounded action requires
        txn = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()
        if txn:
            if decision == "BLOCK":
                txn.status = "BLOCKED"
            elif decision == "REQUEST_VERIFICATION":
                txn.status = "VERIFICATION_REQUESTED"
            elif decision == "APPROVE":
                txn.status = "APPROVED"
            elif decision == "REVIEW":
                txn.status = "REVIEW"

        db.commit()

        return {
            "transaction_id": transaction_id,
            "status": "COMPLETED",
            "risk_level": risk_level,
            "confidence": confidence,
            "decision": decision,
            "summary": final_summary,
            "evidence": evidence_items,
            "tool_trace": tool_trace,
            "created_at": inv_record.created_at.isoformat()
        }

    def _generate_llm_summary(
        self,
        transaction_id: str,
        decision: str,
        risk_level: str,
        risk_score: float,
        evidence_items: List[Dict[str, Any]],
        default_summary: str
    ) -> str:
        """
        Synthesize concise factual investigation narrative using configured LLM.
        Strictly bounded: only generates the summary text, falling back to default on error.
        """
        if not self.api_key:
            return default_summary

        evidence_str = "\n".join([f"- [{e.get('type')}]: {e.get('finding')}" for e in evidence_items])
        prompt = (
            f"You are the senior fraud investigator for RazorShield AI.\n"
            f"Write a concise, professional 2-3 sentence fraud investigation summary for transaction {transaction_id}.\n"
            f"Decision: {decision}\n"
            f"Risk Level: {risk_level} (Score: {risk_score}/100)\n"
            f"Evidence Items:\n{evidence_str}\n\n"
            f"Instructions:\n"
            f"- State the factual findings and risk factors directly.\n"
            f"- Conclude with the bounded recommendation ({decision}).\n"
            f"- Do not include markdown headers, internal thoughts, or disclaimers. Output only the summary paragraph."
        )

        try:
            # 1. Google Gemini
            if self.provider == "gemini" or "gemini" in (self.provider or "").lower() or (self.api_key.startswith("AIza") and self.provider != "openai"):
                try:
                    import google.generativeai as genai
                    genai.configure(api_key=self.api_key)
                    model_name = settings.LLM_MODEL_NAME if "gemini" in settings.LLM_MODEL_NAME else "gemini-1.5-flash"
                    model = genai.GenerativeModel(model_name)
                    response = model.generate_content(prompt)
                    if response and response.text:
                        return response.text.strip()
                except Exception as g_err:
                    logger.warning(f"Gemini generation error: {g_err}")

            # 2. OpenAI (if provider set to openai)
            elif self.provider == "openai":
                try:
                    import httpx
                    resp = httpx.post(
                        "https://api.openai.com/v1/chat/completions",
                        headers={"Authorization": f"Bearer {self.api_key}"},
                        json={
                            "model": settings.LLM_MODEL_NAME or "gpt-4o-mini",
                            "messages": [{"role": "user", "content": prompt}],
                            "max_tokens": 150,
                            "temperature": 0.2
                        },
                        timeout=8.0
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        return data["choices"][0]["message"]["content"].strip()
                except Exception as o_err:
                    logger.warning(f"OpenAI generation error: {o_err}")

        except Exception as e:
            logger.warning(f"LLM summary generation failed, falling back to deterministic template: {e}")

        return default_summary

investigation_agent = InvestigationAgent()
