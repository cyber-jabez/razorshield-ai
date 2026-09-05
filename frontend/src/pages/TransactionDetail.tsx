import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  ShieldAlert, 
  ShieldCheck, 
  Bot, 
  Clock, 
  MapPin, 
  Smartphone, 
  User, 
  CreditCard,
  AlertTriangle,
  CheckCircle,
  XCircle,
  HelpCircle,
  ArrowRight,
  Sparkles,
  Lock
} from 'lucide-react';
import { transactionService, actionService, investigationService } from '../services/api';
import { TransactionDetail } from '../types';

const TransactionDetailView: React.FC = () => {
  const { transactionId } = useParams<{ transactionId: string }>();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<TransactionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('High risk pattern confirmed by merchant');

  useEffect(() => {
    if (transactionId) {
      loadDetail();
    }
  }, [transactionId]);

  const loadDetail = async () => {
    try {
      setLoading(true);
      const data = await transactionService.getTransactionDetail(transactionId!);
      setDetail(data);
    } catch (err) {
      console.error('Error fetching transaction detail', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (actionType: string, reason: string) => {
    try {
      setActionLoading(true);
      await actionService.executeAction(transactionId!, actionType, reason);
      setShowBlockModal(false);
      await loadDetail();
    } catch (err) {
      console.error('Action execution failed', err);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-2 border-sky-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-600 font-medium">Transaction not found.</p>
        <button
          onClick={() => navigate('/transactions')}
          className="mt-4 px-4 py-2 bg-sky-600 text-white rounded-lg text-xs font-semibold"
        >
          Back to Transactions
        </button>
      </div>
    );
  }

  const { transaction: txn, risk_assessment: ra, investigation: inv, actions } = detail;

  const getRiskColor = (level?: string) => {
    switch (level) {
      case 'CRITICAL': return 'text-rose-600 bg-rose-50 border-rose-200';
      case 'HIGH': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'MEDIUM': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default: return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={() => navigate('/transactions')}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Transactions</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleAction('APPROVE', 'Merchant verified transaction authenticity')}
            disabled={actionLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Approve</span>
          </button>
          <button
            onClick={() => handleAction('REQUEST_VERIFICATION', 'Step-up OTP 2FA challenge initiated')}
            disabled={actionLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Request Verification</span>
          </button>
          <button
            onClick={() => setShowBlockModal(true)}
            disabled={actionLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 text-white hover:bg-rose-700 rounded-lg text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Block Transaction</span>
          </button>
        </div>
      </div>

      {/* Main Metadata Banner */}
      <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-xl font-bold font-mono text-slate-900">{txn.transaction_id}</h1>
              <span className={`px-2.5 py-0.5 rounded text-xs font-bold border ${getRiskColor(ra?.risk_level)}`}>
                {ra?.risk_level || 'EVALUATED'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                {txn.status}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Evaluated on {new Date(txn.timestamp).toLocaleString()} • Model: {ra?.model_version || 'v1.2.0-prod'}
            </p>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight">₹{txn.amount.toLocaleString()}</span>
            <span className="text-xs font-bold text-slate-400">{txn.currency}</span>
          </div>
        </div>

        {/* Key Attributes Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 text-xs">
          <div className="flex items-center gap-3 p-3 bg-slate-50/70 rounded-lg border border-slate-100">
            <User className="w-4 h-4 text-slate-400" />
            <div>
              <div className="text-slate-400 font-medium">Customer ID</div>
              <div className="font-mono font-bold text-slate-800">{txn.customer_id}</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50/70 rounded-lg border border-slate-100">
            <Smartphone className="w-4 h-4 text-slate-400" />
            <div>
              <div className="text-slate-400 font-medium">Device Identifier</div>
              <div className="font-mono font-bold text-slate-800">{txn.device_id}</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50/70 rounded-lg border border-slate-100">
            <MapPin className="w-4 h-4 text-slate-400" />
            <div>
              <div className="text-slate-400 font-medium">Geolocation</div>
              <div className="font-bold text-slate-800">{txn.location}</div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50/70 rounded-lg border border-slate-100">
            <CreditCard className="w-4 h-4 text-slate-400" />
            <div>
              <div className="text-slate-400 font-medium">Payment Method</div>
              <div className="font-bold text-slate-800">{txn.payment_method}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Risk Engine Assessment & Structured Signals */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Score Card */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs flex flex-col items-center justify-center text-center">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Calculated Risk Score</div>
          <div className="relative flex items-center justify-center my-3">
            <div className={`text-5xl font-black tracking-tight ${
              (ra?.risk_score || 0) >= 90 ? 'text-rose-600' :
              (ra?.risk_score || 0) >= 70 ? 'text-amber-500' :
              (ra?.risk_score || 0) >= 30 ? 'text-yellow-500' : 'text-emerald-500'
            }`}>
              {ra?.risk_score || 0}
            </div>
            <span className="text-sm font-bold text-slate-400 ml-1">/100</span>
          </div>
          <div className="text-xs font-semibold text-slate-600 mt-1">
            Recommendation: <span className="text-slate-900 font-bold">{ra?.recommendation || 'APPROVE'}</span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
            Policy Bands: 0-29 Low • 30-69 Med • 70-89 High • 90-100 Crit
          </div>
        </div>

        {/* Signals List */}
        <div className="md:col-span-2 bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Detected Structured Risk Signals</h2>
            <span className="text-xs text-slate-400">{ra?.signals.length || 0} Signals Triggered</span>
          </div>

          {ra?.signals && ra.signals.length > 0 ? (
            <div className="space-y-3">
              {ra.signals.map((sig, idx) => (
                <div key={idx} className="p-3.5 bg-slate-50 rounded-lg border border-slate-200/70 text-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <AlertTriangle className={`w-3.5 h-3.5 ${
                        sig.severity === 'CRITICAL' || sig.severity === 'HIGH' ? 'text-rose-500' : 'text-amber-500'
                      }`} />
                      {sig.signal_name}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      sig.severity === 'CRITICAL' || sig.severity === 'HIGH' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {sig.severity} (+{sig.contribution} pts)
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed font-sans">{sig.evidence}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 rounded-lg">
              No anomalous behavioral signals detected for this transaction.
            </div>
          )}
        </div>
      </div>

      {/* AI Investigation Section */}
      <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-200">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">AI Investigator Agent</h2>
              <p className="text-xs text-slate-500">Autonomous tool execution & evidence synthesis</p>
            </div>
          </div>

          <button
            onClick={() => navigate(`/investigator?txn=${txn.transaction_id}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Open Dedicated Agent View</span>
          </button>
        </div>

        {inv ? (
          <div className="space-y-4 pt-2">
            <div className="p-4 bg-sky-50/50 rounded-lg border border-sky-100 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">Investigation Summary & Findings</span>
                <span className="text-sky-700 font-semibold">Confidence: {(inv.confidence * 100).toFixed(0)}%</span>
              </div>
              <p className="text-slate-700 leading-relaxed">{inv.summary}</p>
            </div>

            {inv.evidence && inv.evidence.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Verified Agent Evidence</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {inv.evidence.map((ev, i) => (
                    <div key={i} className="p-2.5 bg-slate-50 rounded border border-slate-200/80 text-slate-700">
                      <span className="font-bold text-slate-900">{ev.type}:</span> {ev.finding}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="p-6 text-center bg-slate-50 rounded-lg text-xs text-slate-500 space-y-3">
            <p>No agent investigation has been initiated for this transaction yet.</p>
            <button
              onClick={() => navigate(`/investigator?txn=${txn.transaction_id}`)}
              className="px-3.5 py-1.5 bg-sky-600 text-white font-semibold rounded-lg text-xs hover:bg-sky-700 transition-colors"
            >
              Start Autonomous Agent Investigation
            </button>
          </div>
        )}
      </div>

      {/* Action Audit Trail */}
      <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-4">Audit Trail & Action Log</h2>
        {actions.length > 0 ? (
          <div className="space-y-2">
            {actions.map((act) => (
              <div key={act.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900">{act.action}</span>
                  <span className="text-slate-400 mx-2">•</span>
                  <span className="text-slate-600 font-mono">Actor: {act.actor}</span>
                  <p className="text-slate-500 mt-0.5">{act.reason}</p>
                </div>
                <div className="text-slate-400 text-[11px]">
                  {new Date(act.created_at).toLocaleTimeString()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-slate-400">No manual actions recorded.</div>
        )}
      </div>

      {/* Explicit Confirmation Modal for BLOCK */}
      {showBlockModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center border border-rose-100">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Confirm Destructive Action</h3>
                <p className="text-xs text-slate-500">Block Transaction {txn.transaction_id}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Blocking this transaction will immediately cancel merchant fulfillment and decline the authorization.
              Please provide a justified rationale for audit compliance:
            </p>

            <textarea
              rows={3}
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
            />

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowBlockModal(false)}
                className="px-3 py-1.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => handleAction('BLOCK', blockReason)}
                disabled={actionLoading}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50"
              >
                {actionLoading ? 'Processing...' : 'Confirm Block'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionDetailView;
