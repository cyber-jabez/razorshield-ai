import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  PlaySquare, 
  Sparkles, 
  RotateCcw, 
  ShieldAlert, 
  ShieldCheck, 
  ArrowRight,
  AlertTriangle,
  Zap,
  Key,
  Info
} from 'lucide-react';
import { transactionService } from '../services/api';

const Simulator: React.FC = () => {
  const navigate = useNavigate();

  // Mode: Live Ingestion Gateway vs Sandbox Testing
  const [useApiKey, setUseApiKey] = useState(false);
  const [apiKey, setApiKey] = useState('rz_live_8f0a2100e47192837461928374619283');

  // Form inputs
  const [customerId, setCustomerId] = useState('CUST_8291');
  const [amount, setAmount] = useState<number>(48750);
  const [currency, setCurrency] = useState('INR');
  const [deviceId, setDeviceId] = useState('DEV_204');
  const [location, setLocation] = useState('Chennai');
  const [paymentMethod, setPaymentMethod] = useState('CARD');
  const [failedAttempts, setFailedAttempts] = useState<number>(5);

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    transaction_id: string;
    risk_score: number;
    risk_level: string;
    signals: any[];
    recommendation: string;
  } | null>(null);

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const payload = {
        customer_id: customerId,
        amount: Number(amount),
        currency,
        device_id: deviceId,
        location,
        payment_method: paymentMethod,
        failed_attempts: Number(failedAttempts),
      };

      const res = useApiKey 
        ? await transactionService.ingestTransaction(payload, apiKey)
        : await transactionService.simulateTransaction(payload);

      setResult(res);
    } catch (err: any) {
      console.error('Ingestion error', err);
      alert(err.response?.data?.detail || 'Transaction processing failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const loadShowcaseScenario = () => {
    setCustomerId('CUST_8291');
    setAmount(48750);
    setDeviceId('DEV_204');
    setLocation('Chennai');
    setPaymentMethod('CARD');
    setFailedAttempts(5);
    setResult(null);
  };

  const loadNormalScenario = () => {
    setCustomerId('CUST_8291');
    setAmount(2400);
    setDeviceId('DEV_1001');
    setLocation('Bengaluru');
    setPaymentMethod('CARD');
    setFailedAttempts(0);
    setResult(null);
  };

  const loadHighValueLegitScenario = () => {
    setCustomerId('CUST_8291');
    setAmount(32000);
    setDeviceId('DEV_1001'); // familiar primary device
    setLocation('Bengaluru');
    setPaymentMethod('CARD');
    setFailedAttempts(0);
    setResult(null);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Gateway Ingestion Console</h1>
          <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200">
            Track 02: AI Risk Manager
          </span>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 text-white">Merchant Sandbox</span>
        </div>
        <p className="text-sm text-slate-500 mt-1">
          Ingest live transaction payloads, validate feature transformations, and inspect autonomous policy decisioning for <strong>Account Takeover (ATO) & Payment Abuse</strong> in real time.
        </p>
      </div>

      {/* Preset Scenario Selector Banner */}
      <div className="bg-sky-50/70 border border-sky-100 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-sky-900">
          <Zap className="w-4 h-4 text-sky-600 shrink-0" />
          <span className="font-semibold">ATO Loss Class Profiles:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadShowcaseScenario}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-xs transition-colors"
          >
            🚨 ATO Attack (CUST_8291 • ₹48,750 • 5 Fails • New Device)
          </button>
          <button
            type="button"
            onClick={loadNormalScenario}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg transition-colors"
          >
            ✅ Baseline Verified Customer (₹2,400)
          </button>
          <button
            type="button"
            onClick={loadHighValueLegitScenario}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg transition-colors"
          >
            ⚖️ High-Ticket Legitimate Purchase (₹32,000)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Simulator Form */}
        <div className="md:col-span-7 bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Transaction Parameters</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUseApiKey(!useApiKey)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold border transition-colors ${
                  useApiKey
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                <span>{useApiKey ? 'Auth: X-API-Key Active' : 'Sandbox (No Auth)'}</span>
              </button>
            </div>
          </div>

          {useApiKey && (
            <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1.5">
              <label className="block font-semibold text-slate-700 uppercase tracking-wider text-[10px]">
                Merchant Live API Key (Authorization: Bearer)
              </label>
              <input
                type="text"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="rz_live_..."
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded font-mono text-slate-800 text-xs focus:ring-2 focus:ring-sky-500"
              />
              <p className="text-[10px] text-slate-500">
                Routed to <code className="text-sky-700 font-bold">POST /api/transactions/ingest</code> with SHA-256 verification.
              </p>
            </div>
          )}

          <form onSubmit={handleSimulate} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Customer ID
                </label>
                <input
                  type="text"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Amount (INR)
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Device Identifier
                </label>
                <input
                  type="text"
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Location (City)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="CARD">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="NETBANKING">Netbanking</option>
                  <option value="WALLET">Wallet</option>
                  <option value="EMI">EMI</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Failed Attempts (Last 10m)
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={failedAttempts}
                  onChange={(e) => setFailedAttempts(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
              >
                <PlaySquare className="w-4 h-4" />
                <span>{loading ? 'Evaluating Model...' : 'Analyze Transaction'}</span>
              </button>

              <button
                type="button"
                onClick={loadShowcaseScenario}
                className="p-2.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600"
                title="Reset to Showcase Demo"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

        {/* Live Simulation Result Display */}
        <div className="md:col-span-5 flex flex-col">
          {result ? (
            <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs flex-1 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Evaluation Output</span>
                  <span className="font-mono text-xs font-bold text-slate-900">{result.transaction_id}</span>
                </div>

                {/* Score & Risk Level */}
                <div className="text-center py-4 bg-slate-50/80 rounded-xl border border-slate-100">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Risk Score</div>
                  <div className={`text-4xl font-black my-1 ${
                    result.risk_score >= 90 ? 'text-rose-600' :
                    result.risk_score >= 70 ? 'text-amber-500' :
                    result.risk_score >= 30 ? 'text-yellow-500' : 'text-emerald-500'
                  }`}>
                    {result.risk_score} <span className="text-sm font-bold text-slate-400">/ 100</span>
                  </div>
                  <div className="text-xs font-bold text-slate-800">
                    Level: <span className="uppercase text-slate-900">{result.risk_level}</span> • Rec: <span className="uppercase text-slate-900">{result.recommendation}</span>
                  </div>
                </div>

                {/* Signals Preview */}
                <div className="mt-4 space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Detected Signals ({result.signals.length})</span>
                  {result.signals.length > 0 ? (
                    result.signals.map((s, idx) => (
                      <div key={idx} className="p-2 bg-slate-50 rounded border border-slate-100 text-xs">
                        <div className="font-bold text-slate-800 flex items-center justify-between">
                          <span>{s.signal_name}</span>
                          <span className="text-[10px] text-rose-600 font-bold">+{s.contribution} pts</span>
                        </div>
                        <p className="text-slate-600 text-[11px] mt-0.5">{s.evidence}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-slate-400 p-2 bg-slate-50 rounded text-center">
                      No high-risk signals detected. Safe to approve.
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <button
                  onClick={() => navigate(`/investigator?txn=${result.transaction_id}`)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Investigate with AI Agent</span>
                </button>
                <button
                  onClick={() => navigate(`/transactions/${result.transaction_id}`)}
                  className="w-full text-center py-1.5 text-xs text-slate-600 hover:text-slate-900 font-medium"
                >
                  View in Transaction Detail View
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white p-8 rounded-xl border border-slate-200/80 shadow-xs flex-1 flex flex-col items-center justify-center text-center text-slate-400 text-xs space-y-3">
              <PlaySquare className="w-10 h-10 text-slate-300 stroke-[1.5]" />
              <div>
                <p className="font-semibold text-slate-700">Awaiting Transaction Input</p>
                <p className="text-slate-400 mt-1 max-w-xs">
                  Fill in the parameters or pick a preset scenario, then click Analyze Transaction.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Simulator;
