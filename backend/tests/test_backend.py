import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from app.main import app
from app.db.database import Base, get_db
from app.models.models import Customer, Device, Transaction, RiskAssessment

TEST_DATABASE_URL = "sqlite:///./test_razorshield.db"
test_engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    # Seed customer for testing
    cust = Customer(
        customer_id="CUST_8291",
        account_age_days=420,
        average_transaction_amount=4800.0,
        transaction_count=48,
        fraud_history=0,
        base_location="Bengaluru"
    )
    db.add(cust)
    db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=test_engine)
    if os.path.exists("test_razorshield.db"):
        try:
            os.remove("test_razorshield.db")
        except Exception:
            pass

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "RazorShield AI"

def test_simulate_high_risk_showcase_transaction():
    payload = {
        "amount": 48750.0,
        "currency": "INR",
        "customer_id": "CUST_8291",
        "device_id": "DEV_NEW_999",
        "location": "Chennai",
        "payment_method": "CARD",
        "failed_attempts": 5
    }
    response = client.post("/api/transactions/simulate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "transaction_id" in data
    assert data["risk_score"] >= 85.0
    assert data["risk_level"] in ["HIGH", "CRITICAL"]
    assert data["recommendation"] in ["BLOCK", "REQUEST_VERIFICATION"]
    assert len(data["signals"]) >= 3

    # Now verify investigation for this generated transaction
    txn_id = data["transaction_id"]
    inv_res = client.post(f"/api/investigations/{txn_id}")
    assert inv_res.status_code == 200
    inv_data = inv_res.json()
    assert inv_data["status"] == "COMPLETED"
    assert "decision" in inv_data
    assert "evidence" in inv_data
    assert len(inv_data["tool_trace"]) == 6

    # Test bounded action on this transaction
    action_payload = {
        "action": "BLOCK",
        "actor": "MERCHANT_ANALYST",
        "reason": "Confirmed unauthorized card testing attack"
    }
    action_res = client.post(f"/api/actions/{txn_id}", json=action_payload)
    assert action_res.status_code == 200
    assert action_res.json()["action"] == "BLOCK"

def test_simulate_low_risk_normal_transaction():
    payload = {
        "amount": 2500.0,
        "currency": "INR",
        "customer_id": "CUST_8291",
        "device_id": "DEV_204",
        "location": "Bengaluru",
        "payment_method": "CARD",
        "failed_attempts": 0
    }
    response = client.post("/api/transactions/simulate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["risk_score"] < 40.0
    assert data["recommendation"] in ["APPROVE", "REVIEW"]

def test_invalid_action_rejected():
    payload = {
        "action": "INVALID_ACTION_TYPE",
        "actor": "TEST",
        "reason": "Invalid"
    }
    response = client.post("/api/actions/TXN_NON_EXISTENT", json=payload)
    assert response.status_code == 400

def test_model_metrics_and_comparison():
    response = client.get("/api/model/metrics")
    assert response.status_code == 200
    data = response.json()
    assert data["evaluation_label"] == "Evaluated on held-out test set"
    assert "metrics" in data
    assert "feature_importance" in data

def test_analytics_overview():
    response = client.get("/api/analytics/overview")
    assert response.status_code == 200
    data = response.json()
    assert "total_transactions" in data
    assert "fraud_rate" in data

def test_policy_rules_crud():
    payload = {
        "name": "Auto-Block Velocity Over 10",
        "description": "Decline rapid automated bot transactions",
        "rule_type": "VELOCITY",
        "condition": "GREATER_THAN",
        "threshold_value": 10.0,
        "action": "BLOCK",
        "priority": 20
    }
    create_res = client.post("/api/policies", json=payload)
    assert create_res.status_code == 200
    rule = create_res.json()
    assert rule["name"] == "Auto-Block Velocity Over 10"

    list_res = client.get("/api/policies")
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1

    toggle_res = client.put(f"/api/policies/{rule['id']}/toggle")
    assert toggle_res.status_code == 200
    assert toggle_res.json()["is_active"] == 0

def test_api_keys_management():
    payload = {
        "name": "Shopify Store Integration Key",
        "environment": "production"
    }
    create_res = client.post("/api/developer/keys", json=payload)
    assert create_res.status_code == 200
    key_data = create_res.json()
    assert key_data["raw_key"].startswith("rz_live_")

    keys_res = client.get("/api/developer/keys")
    assert keys_res.status_code == 200
    assert len(keys_res.json()) >= 1

def test_blacklist_enforcement():
    payload = {
        "entry_type": "DEVICE",
        "value": "DEV_COMPROMISED_001",
        "reason": "Card testing fraud cluster",
        "list_type": "BLACKLIST"
    }
    add_res = client.post("/api/security-lists", json=payload)
    assert add_res.status_code == 200
    assert add_res.json()["value"] == "DEV_COMPROMISED_001"

    # Simulate transaction with blacklisted device
    sim_payload = {
        "amount": 1200.0,
        "currency": "INR",
        "customer_id": "CUST_8291",
        "device_id": "DEV_COMPROMISED_001",
        "location": "Bengaluru",
        "payment_method": "CARD",
        "failed_attempts": 0
    }
    sim_res = client.post("/api/transactions/simulate", json=sim_payload)
    assert sim_res.status_code == 200
    assert sim_res.json()["recommendation"] == "BLOCK"
    assert sim_res.json()["risk_score"] >= 90

def test_live_merchant_ingest_with_api_key():
    # 1. Generate new API Key
    key_payload = {"name": "Integration Test Key", "environment": "production"}
    key_res = client.post("/api/developer/keys", json=key_payload)
    assert key_res.status_code == 200
    raw_key = key_res.json()["raw_key"]

    # 2. Ingest transaction without key -> 401 Unauthorized
    txn_payload = {
        "amount": 2500.0,
        "currency": "INR",
        "customer_id": "CUST_8291",
        "device_id": "DEV_204",
        "location": "Bengaluru",
        "payment_method": "UPI",
        "failed_attempts": 0
    }
    unauth_res = client.post("/api/transactions/ingest", json=txn_payload)
    assert unauth_res.status_code == 401

    # 3. Ingest transaction with valid X-API-Key -> 200 OK
    auth_res = client.post(
        "/api/transactions/ingest",
        json=txn_payload,
        headers={"X-API-Key": raw_key}
    )
    assert auth_res.status_code == 200
    assert "transaction_id" in auth_res.json()
    assert "risk_score" in auth_res.json()
    assert "recommendation" in auth_res.json()

def test_webhook_registration_and_dispatch():
    # 1. Register webhook endpoint
    wh_payload = {
        "url": "https://httpbin.org/post",
        "description": "Risk and Fraud Webhook Test",
        "events": "risk.critical,transaction.blocked"
    }
    wh_res = client.post("/api/developer/webhooks", json=wh_payload)
    assert wh_res.status_code == 200
    wh_data = wh_res.json()
    assert "secret" in wh_data
    assert wh_data["url"] == "https://httpbin.org/post"

    # 2. Trigger high-risk BLOCK transaction to test webhook dispatch pipeline
    sim_payload = {
        "amount": 950000.0,
        "currency": "INR",
        "customer_id": "CUST_8291",
        "device_id": "DEV_CRITICAL_999",
        "location": "Lagos",
        "payment_method": "CRYPTO",
        "failed_attempts": 6
    }
    sim_res = client.post("/api/transactions/simulate", json=sim_payload)
    assert sim_res.status_code == 200
    assert sim_res.json()["recommendation"] == "BLOCK"

    # 3. Run investigation to verify agent tool trace and summary
    txn_id = sim_res.json()["transaction_id"]
    inv_res = client.post(f"/api/investigations/{txn_id}")
    assert inv_res.status_code == 200
    inv_data = inv_res.json()
    assert inv_data["decision"] == "BLOCK"
    assert len(inv_data["evidence"]) >= 1
    assert len(inv_data["tool_trace"]) == 6
    assert isinstance(inv_data["summary"], str)
    assert len(inv_data["summary"]) > 20


