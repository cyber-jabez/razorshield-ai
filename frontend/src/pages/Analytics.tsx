import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  PieChart, 
  MapPin, 
  CreditCard, 
  TrendingUp, 
  ShieldCheck, 
  Activity 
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
  PieChart as RechartsPie, 
  Pie, 
  Cell 
} from 'recharts';
import { analyticsService } from '../services/api';
import { AnalyticsOverview, FraudTrendItem, RiskDistributionItem } from '../types';

const Analytics: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [fraudTrend, setFraudTrend] = useState<FraudTrendItem[]>([]);
  const [riskDist, setRiskDist] = useState<RiskDistributionItem[]>([]);
  const [breakdowns, setBreakdowns] = useState<{ by_payment_method: any[]; by_location: any[] } | null>(null);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const [ov, tr, rd, bd] = await Promise.all([
        analyticsService.getOverview(),
        analyticsService.getFraudTrend(30),
        analyticsService.getRiskDistribution(),
        analyticsService.getBreakdowns()
      ]);
      setOverview(ov);
      setFraudTrend(tr);
      setRiskDist(rd);
      setBreakdowns(bd);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-2 border-sky-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const COLORS = ['#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc', '#bae6fd'];

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Fraud Analytics & Segmentation</h1>
        <p className="text-sm text-slate-500 mt-1">
          Deep-dive transaction risk breakdown by payment instrument, amount brackets, and geographic distribution
        </p>
      </div>

      {/* 30-Day Fraud Trend */}
      <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Fraud Rate & Volume Trend (Last 30 Days)</h2>
            <p className="text-xs text-slate-500">Correlation between daily throughput and intercepted anomalous transactions</p>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={fraudTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorFraud" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
              />
              <Area type="monotone" dataKey="total_txns" name="Total Volume" stroke="#0284c7" strokeWidth={2} fillOpacity={0.05} />
              <Area type="monotone" dataKey="fraud_txns" name="Fraud Intercepted" stroke="#ef4444" strokeWidth={2} fill="url(#colorFraud)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Payment Methods */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-sky-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Distribution by Payment Method</h2>
              <p className="text-xs text-slate-500">Transaction counts across payment instruments</p>
            </div>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdowns?.by_payment_method || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="method" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                />
                <Bar dataKey="count" name="Transactions" fill="#0284c7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Geographies */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Activity by Geolocation</h2>
              <p className="text-xs text-slate-500">Primary merchant origin regions</p>
            </div>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdowns?.by_location || []} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis dataKey="location" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#334155' }} width={80} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                />
                <Bar dataKey="count" name="Transactions" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
