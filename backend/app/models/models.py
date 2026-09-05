import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.db.database import Base

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(String(64), unique=True, index=True, nullable=False)
    account_age_days = Column(Integer, default=30)
    average_transaction_amount = Column(Float, default=1000.0)
    transaction_count = Column(Integer, default=1)
    fraud_history = Column(Integer, default=0)
    base_location = Column(String(64), default="Mumbai")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    transactions = relationship("Transaction", back_populates="customer")


class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(String(64), unique=True, index=True, nullable=False)
    customer_id = Column(String(64), index=True, nullable=False)
    first_seen = Column(DateTime, default=datetime.datetime.utcnow)
    last_seen = Column(DateTime, default=datetime.datetime.utcnow)
    location = Column(String(64), default="Mumbai")
    transaction_count = Column(Integer, default=1)


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(64), unique=True, index=True, nullable=False)
    customer_id = Column(String(64), ForeignKey("customers.customer_id"), index=True, nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="INR")
    payment_method = Column(String(32), default="CARD")
    device_id = Column(String(64), index=True, nullable=False)
    location = Column(String(64), default="Mumbai")
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    status = Column(String(32), default="PENDING") # PENDING, APPROVED, BLOCKED, REVIEW, VERIFICATION_REQUESTED
    is_fraud = Column(Integer, default=0) # Synthetic ground truth / verified
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    customer = relationship("Customer", back_populates="transactions")
    risk_assessment = relationship("RiskAssessment", back_populates="transaction", uselist=False)
    investigation = relationship("Investigation", back_populates="transaction", uselist=False)
    actions = relationship("Action", back_populates="transaction")
    feedback = relationship("Feedback", back_populates="transaction", uselist=False)


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(64), ForeignKey("transactions.transaction_id"), unique=True, index=True, nullable=False)
    risk_score = Column(Float, nullable=False) # 0 to 100
    risk_level = Column(String(32), nullable=False) # LOW, MEDIUM, HIGH, CRITICAL
    model_version = Column(String(64), default="v1.2.0-prod")
    recommendation = Column(String(64), nullable=False) # APPROVE, REVIEW, REQUEST_VERIFICATION, BLOCK
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    transaction = relationship("Transaction", back_populates="risk_assessment")
    signals = relationship("RiskSignal", back_populates="risk_assessment", cascade="all, delete-orphan")


class RiskSignal(Base):
    __tablename__ = "risk_signals"

    id = Column(Integer, primary_key=True, index=True)
    risk_assessment_id = Column(Integer, ForeignKey("risk_assessments.id"), index=True, nullable=False)
    signal_name = Column(String(128), nullable=False)
    severity = Column(String(32), nullable=False) # LOW, MEDIUM, HIGH, CRITICAL
    evidence = Column(Text, nullable=False)
    contribution = Column(Float, default=0.0) # Relative points contributed to risk score

    risk_assessment = relationship("RiskAssessment", back_populates="signals")


class Investigation(Base):
    __tablename__ = "investigations"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(64), ForeignKey("transactions.transaction_id"), unique=True, index=True, nullable=False)
    status = Column(String(32), default="COMPLETED") # RUNNING, COMPLETED, FAILED
    summary = Column(Text, nullable=False)
    decision = Column(String(64), nullable=False) # APPROVE, REVIEW, REQUEST_VERIFICATION, BLOCK
    confidence = Column(Float, nullable=False)
    evidence_data = Column(JSON, nullable=True) # Structured evidence list
    tool_trace = Column(JSON, nullable=True) # Ordered record of tools invoked
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    transaction = relationship("Transaction", back_populates="investigation")


class Action(Base):
    __tablename__ = "actions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(64), ForeignKey("transactions.transaction_id"), index=True, nullable=False)
    action = Column(String(64), nullable=False) # APPROVE, REQUEST_VERIFICATION, FLAG, BLOCK
    actor = Column(String(64), default="SYSTEM") # SYSTEM, AI_AGENT, MERCHANT_ANALYST
    reason = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    transaction = relationship("Transaction", back_populates="actions")


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(64), ForeignKey("transactions.transaction_id"), unique=True, index=True, nullable=False)
    predicted_label = Column(Integer, nullable=False)
    actual_label = Column(Integer, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    transaction = relationship("Transaction", back_populates="feedback")


class ModelMetric(Base):
    __tablename__ = "model_metrics"

    id = Column(Integer, primary_key=True, index=True)
    model_version = Column(String(64), nullable=False)
    precision = Column(Float, nullable=False)
    recall = Column(Float, nullable=False)
    f1_score = Column(Float, nullable=False)
    roc_auc = Column(Float, nullable=False)
    false_positive_rate = Column(Float, nullable=False)
    false_negative_rate = Column(Float, nullable=False)
    evaluated_samples = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class PolicyRule(Base):
    __tablename__ = "policy_rules"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    description = Column(String(256), nullable=True)
    rule_type = Column(String(64), nullable=False) # THRESHOLD, VELOCITY, AMOUNT_MULTIPLIER, GEO_FENCE
    condition = Column(String(64), nullable=False) # e.g. "GREATER_THAN", "EQUALS", "IN"
    threshold_value = Column(Float, nullable=False)
    action = Column(String(64), nullable=False) # APPROVE, REVIEW, REQUEST_VERIFICATION, BLOCK
    is_active = Column(Integer, default=1)
    priority = Column(Integer, default=10)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class ApiKey(Base):
    __tablename__ = "api_keys"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    key_prefix = Column(String(16), nullable=False) # e.g. "rz_live_..."
    hashed_key = Column(String(128), nullable=False)
    environment = Column(String(16), default="production") # production, sandbox
    last_used = Column(DateTime, nullable=True)
    is_active = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class WebhookEndpoint(Base):
    __tablename__ = "webhook_endpoints"

    id = Column(Integer, primary_key=True, index=True)
    url = Column(String(256), nullable=False)
    secret = Column(String(64), nullable=False)
    description = Column(String(256), nullable=True)
    events = Column(String(256), default="risk.critical,transaction.blocked,investigation.completed")
    is_active = Column(Integer, default=1)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class BlacklistEntry(Base):
    __tablename__ = "blacklist_entries"

    id = Column(Integer, primary_key=True, index=True)
    entry_type = Column(String(32), nullable=False) # DEVICE, CUSTOMER, LOCATION, IP
    value = Column(String(128), index=True, nullable=False)
    reason = Column(String(256), nullable=False)
    list_type = Column(String(16), default="BLACKLIST") # BLACKLIST, WHITELIST
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

