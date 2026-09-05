import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Bot, 
  Search, 
  CheckCircle2, 
  ArrowRight, 
  ShieldAlert, 
  ShieldCheck, 
  Terminal, 
  Sparkles,
  RefreshCw,
  HelpCircle,
  XCircle,
  FileCheck2,
  ChevronRight
} from 'lucide-react';
import { investigationService, transactionService } from '../services/api';
import { InvestigationResult, Transaction } from '../types';

const AIInvestigator: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialTxn = searchParams.get('txn') || 'TXN_10482';

  const [transactionId, setTransactionId] = useState(initialTxn);
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [investigation, setInvestigation] = useState<InvestigationResult | null>(null);
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([]);

  const workflowSteps = [
    { name: 'Retrieving transaction metadata', tool: 'get_transaction' },
    { name: 'Retrieving customer baseline history', tool: 'get_customer_history' },
    { name: 'Checking device authentication registry', tool: 'get_device_history' },
    { name: 'Analyzing multi-window transaction velocity', tool: 'calculate_velocity' },
    { name: 'Evaluating ML model risk & rule signals', tool: 'get_risk_assessment' },
    { name: 'Synthesizing evidence & bounded decision', tool: 'evidence_synthesis' },
  ];

  useEffect(() => {
    fetchRecentSuspicious();
    if (initialTxn) {
      handleInvestigate(initialTxn);
    }
  }, []);

  const fetchRecentSuspicious = async () => {
    try {
      const res = await transactionService.getTransactions({ limit: 5, risk_level: 'CRITICAL' });
      setRecentTxns(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  const handleInvestigate = async (targetId: string) => {
    try {
      setLoading(true);
      setInvestigation(null);
      setActiveStep(0);

      // Invoke server-side autonomous tool execution
      const res = await investigationService.investigate(targetId);
      
      // Reflect verified tool steps directly from the agent's server trace
      setActiveStep(res.tool_trace ? res.tool_trace.length : workflowSteps.length);
      setInvestigation(res);
    } catch (err) {
      console.error('Investigation failed', err);
    } finally {
      setLoading(false);
    }
  };

  const getDecisionBadge = (decision: string) => {
    switch (decision) {
      case 'BLOCK':
        return <span className="px-3 py-1 bg-rose-100 text-rose-800 font-bold rounded-lg border border-rose-200">BLOCK TRANSACTION</span>;
      case 'REQUEST_VERIFICATION':
        return <span className="px-3 py-1 bg-purple-100 text-purple-800 font-bold rounded-lg border border-purple-200">REQUEST 2FA OTP</span>;
      case 'REVIEW':
        return <span className="px-3 py-1 bg-amber-100 text-amber-800 font-bold rounded-lg border border-amber-200">MANUAL REVIEW</span>;
      default:
        return <span className="px-3 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-lg border border-emerald-200">APPROVE</span>;
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">AI Investigator Agent</h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-700">Autonomous Bounded Mode</span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Goal-directed autonomous agent executing strictly bounded security tools
          </p>
        </div>
      </div>

      {/* Target Transaction Input Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleInvestigate(transactionId);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Enter Transaction ID (e.g. TXN_10482)..."
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center gap-2 px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Investigating...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Launch Investigation</span>
              </>
            )}
          </button>
        </form>

        {/* Quick select high risk presets */}
        {recentTxns.length > 0 && (
          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
            <span className="text-slate-400 font-medium">Quick Pick Suspicious:</span>
            <div className="flex flex-wrap gap-1.5">
              {recentTxns.map((t) => (
                <button
                  key={t.transaction_id}
                  onClick={() => {
                    setTransactionId(t.transaction_id);
                    handleInvestigate(t.transaction_id);
                  }}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 font-mono rounded text-[11px] text-slate-700 transition-colors"
                >
                  {t.transaction_id} (₹{t.amount})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Autonomous Workflow Progress Steps */}
      <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
          Agent Execution Workflow
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {workflowSteps.map((step, idx) => {
            const isCompleted = activeStep > idx;
            const isCurrent = activeStep === idx;
            return (
              <div
                key={idx}
                className={`p-3 rounded-lg border text-xs transition-all ${
                  isCompleted
                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                    : isCurrent
                    ? 'bg-sky-50 border-sky-300 text-sky-900 shadow-xs'
                    : 'bg-slate-50/50 border-slate-200/60 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono text-[10px] font-bold opacity-75">
                    STEP 0{idx + 1} • {step.tool}
                  </span>
                  {isCompleted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : isCurrent ? (
                    <span className="w-2 h-2 rounded-full bg-sky-600 animate-ping"></span>
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                  )}
                </div>
                <div className="font-medium">{step.name}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Investigation Synthesis & Decision Output */}
      {investigation && (
        <div className="space-y-6 animate-fadeIn">
          {/* Final Verdict Banner */}
          <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                Investigation Result • {investigation.transaction_id}
              </div>
              <div className="flex items-center gap-3">
                {getDecisionBadge(investigation.decision)}
                <span className="text-xs font-semibold text-slate-600">
                  Agent Confidence: <strong className="text-slate-900">{(investigation.confidence * 100).toFixed(0)}%</strong>
                </span>
              </div>
            </div>

            <button
              onClick={() => navigate(`/transactions/${investigation.transaction_id}`)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition-colors"
            >
              <span>View Full Transaction Record</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Structured Evidence & Synthesis */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Executive Summary */}
            <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-slate-900">Executive Summary</h3>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-lg border border-slate-100">
                {investigation.summary}
              </p>
            </div>

            {/* Structured Evidence Items */}
            <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-900">Verified Evidence Artifacts</h3>
              </div>
              <div className="space-y-2">
                {investigation.evidence.map((ev, i) => (
                  <div key={i} className="p-2.5 bg-slate-50 rounded border border-slate-100 text-xs">
                    <span className="font-bold text-slate-900 uppercase font-mono text-[10px] bg-slate-200/70 px-1.5 py-0.5 rounded mr-1.5">
                      {ev.type}
                    </span>
                    <span className="text-slate-700">{ev.finding}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tool Execution Trace Logs */}
          <div className="bg-slate-900 text-slate-100 p-6 rounded-xl shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-sky-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Agent Tool Trace Logs (Zero Unrestricted DB Access)
                </h3>
              </div>
              <span className="text-[10px] text-slate-500 font-mono">{investigation.tool_trace.length} tool calls executed</span>
            </div>

            <div className="space-y-2 font-mono text-xs max-h-72 overflow-y-auto pr-2">
              {investigation.tool_trace.map((tr, i) => (
                <div key={i} className="p-2.5 bg-slate-800/80 rounded border border-slate-700/60">
                  <div className="flex items-center justify-between text-sky-400 font-bold mb-1">
                    <span>CALL: {tr.tool_name}()</span>
                    <span className="text-[10px] text-slate-500">{new Date(tr.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    Inputs: {JSON.stringify(tr.inputs)}
                  </div>
                  <div className="text-[11px] text-emerald-400 truncate mt-0.5">
                    Output: {JSON.stringify(tr.output)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIInvestigator;
