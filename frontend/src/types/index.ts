export interface Transaction {
  id: number;
  transaction_id: string;
  customer_id: string;
  amount: number;
  currency: string;
  payment_method: string;
  device_id: string;
  location: string;
  timestamp: string;
  status: 'PENDING' | 'APPROVED' | 'BLOCKED' | 'REVIEW' | 'VERIFICATION_REQUESTED';
  is_fraud: number;
  created_at: string;
  risk_score?: number;
  risk_level?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  recommendation?: 'APPROVE' | 'REVIEW' | 'REQUEST_VERIFICATION' | 'BLOCK';
}

export interface RiskSignal {
  signal_name: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  evidence: string;
  contribution: number;
}

export interface RiskAssessment {
  transaction_id: string;
  risk_score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  model_version: string;
  recommendation: 'APPROVE' | 'REVIEW' | 'REQUEST_VERIFICATION' | 'BLOCK';
  signals: RiskSignal[];
  created_at?: string;
}

export interface ToolTraceItem {
  tool_name: string;
  inputs: Record<string, any>;
  output: any;
  timestamp: string;
}

export interface InvestigationEvidence {
  type: string;
  finding: string;
}

export interface InvestigationResult {
  transaction_id: string;
  status: string;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  confidence: number;
  decision: 'APPROVE' | 'REVIEW' | 'REQUEST_VERIFICATION' | 'BLOCK';
  summary: string;
  evidence: InvestigationEvidence[];
  tool_trace: ToolTraceItem[];
  created_at: string;
}

export interface ActionRecord {
  id: number;
  transaction_id: string;
  action: string;
  actor: string;
  reason: string;
  created_at: string;
}

export interface TransactionDetail {
  transaction: Transaction;
  risk_assessment: RiskAssessment | null;
  investigation: InvestigationResult | null;
  actions: ActionRecord[];
}

export interface AnalyticsOverview {
  total_transactions: number;
  high_risk_transactions: number;
  fraud_detected: number;
  fraud_rate: number;
  average_risk_score: number;
  total_volume_inr: number;
  total_blocked_volume_inr: number;
}

export interface RiskDistributionItem {
  bracket: string;
  count: number;
  percentage: number;
}

export interface FraudTrendItem {
  date: string;
  total_txns: number;
  fraud_txns: number;
  fraud_rate: number;
}

export interface FeatureImportanceItem {
  feature: string;
  importance: number;
}

export interface ModelMetricsData {
  model_version: string;
  model_type: string;
  training_date: string;
  dataset_version: string;
  held_out_test_samples: number;
  evaluation_label: string;
  metrics: {
    precision: number;
    recall: number;
    f1: number;
    roc_auc: number;
    false_positive_rate: number;
    false_negative_rate: number;
    confusion_matrix: {
      true_negatives: number;
      false_positives: number;
      false_negatives: number;
      true_positives: number;
    };
  };
  feature_importance: FeatureImportanceItem[];
  model_comparison: Record<string, any>;
}
