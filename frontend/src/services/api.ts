import axios from 'axios';
import {
  Transaction,
  TransactionDetail,
  RiskAssessment,
  InvestigationResult,
  ActionRecord,
  AnalyticsOverview,
  RiskDistributionItem,
  FraudTrendItem,
  ModelMetricsData
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const transactionService = {
  getTransactions: async (params?: {
    skip?: number;
    limit?: number;
    risk_level?: string;
    status?: string;
    payment_method?: string;
    search?: string;
  }): Promise<{ total: number; items: Transaction[]; skip: number; limit: number }> => {
    const res = await api.get('/transactions', { params });
    return res.data;
  },

  getTransactionDetail: async (transactionId: string): Promise<TransactionDetail> => {
    const res = await api.get(`/transactions/${transactionId}`);
    return res.data;
  },

  simulateTransaction: async (data: {
    amount: number;
    currency?: string;
    customer_id: string;
    device_id: string;
    location: string;
    payment_method: string;
    failed_attempts?: number;
    transaction_id?: string;
  }): Promise<{
    transaction_id: string;
    risk_score: number;
    risk_level: string;
    signals: any[];
    recommendation: string;
  }> => {
    const res = await api.post('/transactions/simulate', data);
    return res.data;
  },

  ingestTransaction: async (data: {
    amount: number;
    currency?: string;
    customer_id: string;
    device_id: string;
    location: string;
    payment_method: string;
    failed_attempts?: number;
    transaction_id?: string;
  }, apiKey?: string): Promise<{
    transaction_id: string;
    risk_score: number;
    risk_level: string;
    signals: any[];
    recommendation: string;
  }> => {
    const headers: Record<string, string> = {};
    if (apiKey) {
      headers['X-API-Key'] = apiKey;
    }
    const res = await api.post('/transactions/ingest', data, { headers });
    return res.data;
  },
};

export const riskService = {
  analyzeTransaction: async (data: any): Promise<RiskAssessment> => {
    const res = await api.post('/risk/analyze', data);
    return res.data;
  },

  getRiskAssessment: async (transactionId: string): Promise<RiskAssessment> => {
    const res = await api.get(`/risk/${transactionId}`);
    return res.data;
  },
};

export const investigationService = {
  investigate: async (transactionId: string): Promise<InvestigationResult> => {
    const res = await api.post(`/investigations/${transactionId}`);
    return res.data;
  },

  getInvestigation: async (transactionId: string): Promise<InvestigationResult> => {
    const res = await api.get(`/investigations/${transactionId}`);
    return res.data;
  },
};

export const actionService = {
  executeAction: async (transactionId: string, action: string, reason: string, actor = 'MERCHANT_ANALYST'): Promise<ActionRecord> => {
    const res = await api.post(`/actions/${transactionId}`, { action, reason, actor });
    return res.data;
  },

  submitFeedback: async (transactionId: string, predictedLabel: number, actualLabel: number, notes?: string) => {
    const res = await api.post('/feedback', {
      transaction_id: transactionId,
      predicted_label: predictedLabel,
      actual_label: actualLabel,
      notes,
    });
    return res.data;
  }
};

export const analyticsService = {
  getOverview: async (): Promise<AnalyticsOverview> => {
    const res = await api.get('/analytics/overview');
    return res.data;
  },

  getRiskDistribution: async (): Promise<RiskDistributionItem[]> => {
    const res = await api.get('/analytics/risk-distribution');
    return res.data;
  },

  getFraudTrend: async (days = 14): Promise<FraudTrendItem[]> => {
    const res = await api.get('/analytics/fraud-trend', { params: { days } });
    return res.data;
  },

  getBreakdowns: async (): Promise<{ by_payment_method: any[]; by_location: any[] }> => {
    const res = await api.get('/analytics/breakdowns');
    return res.data;
  }
};

export const modelService = {
  getMetrics: async (): Promise<ModelMetricsData> => {
    const res = await api.get('/model/metrics');
    return res.data;
  },

  getComparison: async () => {
    const res = await api.get('/model/comparison');
    return res.data;
  },

  getFeatureImportance: async () => {
    const res = await api.get('/model/feature-importance');
    return res.data;
  },
};

export const policyService = {
  getPolicies: async () => {
    const res = await api.get('/policies');
    return res.data;
  },
  createPolicy: async (data: any) => {
    const res = await api.post('/policies', data);
    return res.data;
  },
  togglePolicy: async (id: number) => {
    const res = await api.put(`/policies/${id}/toggle`);
    return res.data;
  },
  deletePolicy: async (id: number) => {
    const res = await api.delete(`/policies/${id}`);
    return res.data;
  }
};

export const developerService = {
  getApiKeys: async () => {
    const res = await api.get('/developer/keys');
    return res.data;
  },
  generateApiKey: async (data: { name: string; environment?: string }) => {
    const res = await api.post('/developer/keys', data);
    return res.data;
  },
  revokeApiKey: async (id: number) => {
    const res = await api.delete(`/developer/keys/${id}`);
    return res.data;
  },
  getWebhooks: async () => {
    const res = await api.get('/developer/webhooks');
    return res.data;
  },
  registerWebhook: async (data: { url: string; description?: string; events?: string }) => {
    const res = await api.post('/developer/webhooks', data);
    return res.data;
  },
  deleteWebhook: async (id: number) => {
    const res = await api.delete(`/developer/webhooks/${id}`);
    return res.data;
  }
};

export const securityListService = {
  getEntries: async () => {
    const res = await api.get('/security-lists');
    return res.data;
  },
  addEntry: async (data: { entry_type: string; value: string; reason: string; list_type?: string }) => {
    const res = await api.post('/security-lists', data);
    return res.data;
  },
  deleteEntry: async (id: number) => {
    const res = await api.delete(`/security-lists/${id}`);
    return res.data;
  }
};

export default api;

