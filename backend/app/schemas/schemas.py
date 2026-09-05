from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
from datetime import datetime

# --- Transactions ---
class TransactionBase(BaseModel):
    amount: float = Field(..., gt=0, description="Transaction amount in INR")
    currency: str = Field(default="INR")
    customer_id: str = Field(..., min_length=1)
    device_id: str = Field(..., min_length=1)
    location: str = Field(default="Mumbai")
    payment_method: str = Field(default="CARD")
    failed_attempts: Optional[int] = Field(default=0, ge=0)

class TransactionCreate(TransactionBase):
    pass

class TransactionResponse(TransactionBase):
    id: int
    transaction_id: str
    timestamp: datetime
    status: str
    is_fraud: int
    created_at: datetime

    class Config:
        from_attributes = True

# --- Risk & Signals ---
class RiskSignalSchema(BaseModel):
    signal_name: str
    severity: str # LOW, MEDIUM, HIGH, CRITICAL
    evidence: str
    contribution: float

    class Config:
        from_attributes = True

class RiskAssessmentResponse(BaseModel):
    transaction_id: str
    risk_score: float # 0 to 100
    risk_level: str # LOW, MEDIUM, HIGH, CRITICAL
    model_version: str
    recommendation: str # APPROVE, REVIEW, REQUEST_VERIFICATION, BLOCK
    signals: List[RiskSignalSchema]
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class TransactionDetailResponse(BaseModel):
    transaction: TransactionResponse
    risk_assessment: Optional[RiskAssessmentResponse] = None
    investigation: Optional[Dict[str, Any]] = None
    actions: List[Dict[str, Any]] = []

# --- AI Investigation ---
class ToolTraceItem(BaseModel):
    tool_name: str
    inputs: Dict[str, Any]
    output: Any
    timestamp: str

class InvestigationResponse(BaseModel):
    transaction_id: str
    status: str
    risk_level: str
    confidence: float
    decision: str
    summary: str
    evidence: List[Dict[str, Any]]
    tool_trace: List[ToolTraceItem]
    created_at: datetime

    class Config:
        from_attributes = True

# --- Actions ---
class ActionCreate(BaseModel):
    action: str = Field(..., description="APPROVE, REQUEST_VERIFICATION, FLAG, BLOCK")
    actor: str = Field(default="MERCHANT_ANALYST")
    reason: str = Field(..., min_length=3)

class ActionResponse(BaseModel):
    id: int
    transaction_id: str
    action: str
    actor: str
    reason: str
    created_at: datetime

    class Config:
        from_attributes = True

# --- Feedback ---
class FeedbackCreate(BaseModel):
    transaction_id: str
    predicted_label: int
    actual_label: int
    notes: Optional[str] = None

class FeedbackResponse(BaseModel):
    id: int
    transaction_id: str
    predicted_label: int
    actual_label: int
    notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

# --- Analytics & Model Schemas ---
class AnalyticsOverview(BaseModel):
    total_transactions: int
    high_risk_transactions: int
    fraud_detected: int
    fraud_rate: float
    average_risk_score: float
    total_volume_inr: float
    total_blocked_volume_inr: float

class RiskDistributionItem(BaseModel):
    bracket: str
    count: int
    percentage: float

class FraudTrendItem(BaseModel):
    date: str
    total_txns: int
    fraud_txns: int
    fraud_rate: float

class ModelMetricsResponse(BaseModel):
    model_version: str
    model_type: str
    training_date: str
    dataset_version: str
    held_out_test_samples: int
    evaluation_label: str = "Evaluated on held-out test set"
    metrics: Dict[str, Any]
    feature_importance: List[Dict[str, Any]]
    model_comparison: Dict[str, Any]


# --- Enterprise Policy & Developer Schemas ---
class PolicyRuleCreate(BaseModel):
    name: str = Field(..., min_length=2)
    description: Optional[str] = None
    rule_type: str = Field(..., description="THRESHOLD, VELOCITY, AMOUNT_MULTIPLIER, GEO_FENCE")
    condition: str = Field(..., description="GREATER_THAN, EQUALS, IN")
    threshold_value: float
    action: str = Field(..., description="APPROVE, REVIEW, REQUEST_VERIFICATION, BLOCK")
    is_active: int = 1
    priority: int = 10

class PolicyRuleResponse(PolicyRuleCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class ApiKeyCreate(BaseModel):
    name: str
    environment: str = "production"

class ApiKeyResponse(BaseModel):
    id: int
    name: str
    key_prefix: str
    environment: str
    raw_key: Optional[str] = None # only provided once upon generation
    last_used: Optional[datetime]
    is_active: int
    created_at: datetime

    class Config:
        from_attributes = True

class WebhookCreate(BaseModel):
    url: str
    description: Optional[str] = None
    events: str = "risk.critical,transaction.blocked,investigation.completed"

class WebhookResponse(BaseModel):
    id: int
    url: str
    secret: str
    description: Optional[str]
    events: str
    is_active: int
    created_at: datetime

    class Config:
        from_attributes = True

class BlacklistCreate(BaseModel):
    entry_type: str = Field(..., description="DEVICE, CUSTOMER, LOCATION, IP")
    value: str
    reason: str
    list_type: str = "BLACKLIST" # BLACKLIST, WHITELIST

class BlacklistResponse(BlacklistCreate):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

