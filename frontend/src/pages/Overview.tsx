import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldAlert, 
  Activity, 
  CheckCircle, 
  AlertOctagon, 
  ArrowUpRight, 
  TrendingUp, 
  ShieldCheck,
  Search,
  ExternalLink
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Cell 
} from 'recharts';
import { analyticsService, transactionService } from '../services/api';
import { AnalyticsOverview, FraudTrendItem, RiskDistributionItem, Transaction } from '../types';

const Overview: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [riskDist, setRiskDist] = useState<RiskDistributionItem[]>([]);
  const [fraudTrend, setFraudTrend] = useState<FraudTrendItem[]>([]);
  const [recentEvents, setRecentEvents] = useState<Transaction[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [overviewData, distData, trendData, txnsData] = await Promise.all([
        analyticsService.getOverview(),
        analyticsService.getRiskDistribution(),
        analyticsService.getFraudTrend(14),
        transactionService.getTransactions({ limit: 8, risk_level: undefined })
      ]);
      setOverview(overviewData);
      setRiskDist(distData);
      setFraudTrend(trendData);
      setRecentEvents(txnsData.items);
    } catch (err) {
      console.error('Failed to load overview data', err);
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadge = (score?: number, level?: string) => {
    if (level === 'CRITICAL' || (score && score >= 90)) {
      return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">CRITICAL ({score || 90}+)</span>;
    }
    if (level === 'HIGH' || (score && score >= 70)) {
      return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">HIGH ({score || 75})</span>;
    }
    if (level === 'MEDIUM' || (score && score >= 30)) {
      return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-yellow-50 text-yellow-700 border border-yellow-200">MEDIUM ({score || 45})</span>;
    }
    return <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">LOW ({score || 12})</span>;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'BLOCKED':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">BLOCKED</span>;
      case 'APPROVED':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">APPROVED</span>;
      case 'VERIFICATION_REQUESTED':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">VERIFY 2FA</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">REVIEW</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-sky-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-slate-500 font-medium">Loading Risk Overview...</p>
        </div>
      </div>
    );
  }

  const distColors: Record<string, string> = {
    'LOW (0-29)': '#10b981',
    'MEDIUM (30-69)': '#f59e0b',
    'HIGH (70-89)': '#f97316',
    'CRITICAL (90-100)': '#ef4444'
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Risk Overview</h1>
          <p className="text-sm text-slate-500 mt-1">Real-time transaction risk monitoring & ML evaluation</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/simulator')}
            className="flex items-center gap-2 px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
          >
            <span>Gateway Sandbox Console</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Transactions Analyzed</span>
            <Activity className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {overview?.total_transactions.toLocaleString() || '0'}
          </div>
          <div className="text-xs text-slate-400 mt-2 flex items-center gap-1">
            <span>Total Volume:</span>
            <span className="font-semibold text-slate-700">₹{overview?.total_volume_inr.toLocaleString()}</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">High-Risk Transactions</span>
            <ShieldAlert className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600">
            {overview?.high_risk_transactions.toLocaleString() || '0'}
          </div>
          <div className="text-xs text-slate-400 mt-2 flex items-center gap-1">
            <span>Avg Risk Score:</span>
            <span className="font-semibold text-slate-700">{overview?.average_risk_score} / 100</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Fraud Detected</span>
            <AlertOctagon className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-rose-600">
            {overview?.fraud_detected.toLocaleString() || '0'}
          </div>
          <div className="text-xs text-slate-400 mt-2 flex items-center gap-1">
            <span>Blocked Loss Avoided:</span>
            <span className="font-semibold text-rose-700">₹{overview?.total_blocked_volume_inr.toLocaleString()}</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Fraud Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {overview?.fraud_rate}%
          </div>
          <div className="text-xs text-emerald-600 mt-2 font-medium flex items-center gap-1">
            <span>Policy: Dynamic Bounded Actions</span>
          </div>
        </div>
      </div>

      {/* Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transaction Risk Activity Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Transaction Risk Activity</h2>
              <p className="text-xs text-slate-500">14-day trend of transaction volume & fraud detections</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={fraudTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="total_txns" name="Total Volume" stroke="#0284c7" strokeWidth={2} fillOpacity={1} fill="url(#colorTotal)" />
                <Area type="monotone" dataKey="fraud_txns" name="Fraud Detected" stroke="#ef4444" strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Distribution Chart */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="mb-6">
            <h2 className="text-sm font-bold text-slate-900">Risk Distribution</h2>
            <p className="text-xs text-slate-500">Breakdown across active merchant policy bands</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskDist} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis dataKey="bracket" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#334155' }} width={80} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="count" name="Transactions" radius={[0, 4, 4, 0]}>
                  {riskDist.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={distColors[entry.bracket] || '#0284c7'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Risk Events Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Recent Risk Events</h2>
            <p className="text-xs text-slate-500">Live feed of transactions evaluated by ML risk engine</p>
          </div>
          <button
            onClick={() => navigate('/transactions')}
            className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
          >
            <span>View All Transactions</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <th className="py-3 px-6">Transaction ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Risk Evaluation</th>
                <th className="py-3 px-4">Decision</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentEvents.map((txn) => (
                <tr 
                  key={txn.transaction_id}
                  className="hover:bg-slate-50/60 transition-colors cursor-pointer"
                  onClick={() => navigate(`/transactions/${txn.transaction_id}`)}
                >
                  <td className="py-3.5 px-6 font-mono font-semibold text-slate-900">
                    {txn.transaction_id}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">
                    {txn.customer_id}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    ₹{txn.amount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 font-medium">
                    {txn.payment_method}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">
                    {txn.location}
                  </td>
                  <td className="py-3.5 px-4">
                    {getRiskBadge(txn.risk_score, txn.risk_level)}
                  </td>
                  <td className="py-3.5 px-4">
                    {getStatusBadge(txn.status)}
                  </td>
                  <td className="py-3.5 px-6 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/transactions/${txn.transaction_id}`);
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded transition-colors"
                    >
                      Investigate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Overview;
