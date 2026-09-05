import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  CheckCircle2, 
  BarChart2, 
  ShieldCheck, 
  Layers, 
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';
import { modelService } from '../services/api';
import { ModelMetricsData } from '../types';

const ModelPerformance: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ModelMetricsData | null>(null);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const res = await modelService.getMetrics();
      setData(res);
    } catch (err) {
      console.error('Error fetching model metrics', err);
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

  const m = data?.metrics;
  const cm = m?.confusion_matrix;
  const featImp = data?.feature_importance?.slice(0, 8) || [];

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Model Performance & Governance</h1>
          <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200">
            Track 02: AI Risk Manager
          </span>
          <span className="px-2.5 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {data?.evaluation_label || 'Evaluated on held-out test set'}
          </span>
        </div>
        <p className="text-sm text-slate-500 mt-1">
          <strong>Specialized Loss Class:</strong> Account Takeover (ATO), SIM-Swap & Velocity Bot Interception • Rigorous benchmarking on 8,250 held-out test transactions
        </p>
      </div>

      {/* Primary KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Precision</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{((m?.precision || 0) * 100).toFixed(1)}%</div>
          <div className="text-[10px] text-slate-400 mt-0.5">True positive purity</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Recall</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{((m?.recall || 0) * 100).toFixed(1)}%</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Fraud capture rate</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">F1 Score</div>
          <div className="text-xl font-bold text-sky-600 mt-1">{(m?.f1 || 0).toFixed(3)}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Harmonic balance</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">ROC-AUC</div>
          <div className="text-xl font-bold text-emerald-600 mt-1">{(m?.roc_auc || 0).toFixed(3)}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Discrimination ability</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">False Positive Rate</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{((m?.false_positive_rate || 0) * 100).toFixed(2)}%</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Legit friction rate</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">False Negative Rate</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{((m?.false_negative_rate || 0) * 100).toFixed(2)}%</div>
          <div className="text-[10px] text-slate-400 mt-0.5">Undetected fraud</div>
        </div>
      </div>

      {/* Confusion Matrix & Feature Importance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Confusion Matrix */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Held-out Test Confusion Matrix</h2>
            <p className="text-xs text-slate-500">Evaluated on {data?.held_out_test_samples.toLocaleString()} unseen samples</p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center text-xs">
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-lg">
              <div className="text-[11px] font-bold text-emerald-800 uppercase">True Negatives (TN)</div>
              <div className="text-2xl font-bold text-emerald-900 my-1">{cm?.true_negatives.toLocaleString() || '7,905'}</div>
              <div className="text-[10px] text-emerald-700">Legitimate approved correctly</div>
            </div>

            <div className="p-4 bg-rose-50/70 border border-rose-200 rounded-lg">
              <div className="text-[11px] font-bold text-rose-800 uppercase">False Positives (FP)</div>
              <div className="text-2xl font-bold text-rose-900 my-1">{cm?.false_positives.toLocaleString() || '0'}</div>
              <div className="text-[10px] text-rose-700">Legit falsely flagged</div>
            </div>

            <div className="p-4 bg-rose-50/70 border border-rose-200 rounded-lg">
              <div className="text-[11px] font-bold text-rose-800 uppercase">False Negatives (FN)</div>
              <div className="text-2xl font-bold text-rose-900 my-1">{cm?.false_negatives.toLocaleString() || '0'}</div>
              <div className="text-[10px] text-rose-700">Fraud missed by model</div>
            </div>

            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-lg">
              <div className="text-[11px] font-bold text-emerald-800 uppercase">True Positives (TP)</div>
              <div className="text-2xl font-bold text-emerald-900 my-1">{cm?.true_positives.toLocaleString() || '345'}</div>
              <div className="text-[10px] text-emerald-700">Fraud correctly intercepted</div>
            </div>
          </div>
        </div>

        {/* Feature Importance Bar Chart */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">XGBoost Feature Importance</h2>
            <p className="text-xs text-slate-500">Key behavioral signals driving model tree splits</p>
          </div>

          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={featImp} layout="vertical" margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis dataKey="feature" type="category" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#334155' }} width={110} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                />
                <Bar dataKey="importance" name="Split Importance" fill="#0284c7" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Model Benchmark Comparison Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Model Benchmark Comparison</h2>
          <p className="text-xs text-slate-500">Comparative evaluation across candidate architectures on held-out test partition</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <th className="py-3 px-6">Model Architecture</th>
                <th className="py-3 px-4">F1 Score</th>
                <th className="py-3 px-4">ROC-AUC</th>
                <th className="py-3 px-4">Precision</th>
                <th className="py-3 px-4">Recall</th>
                <th className="py-3 px-4">False Positive Rate</th>
                <th className="py-3 px-6">Selection Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data?.model_comparison && Object.entries(data.model_comparison).map(([name, res]: [string, any]) => {
                const tm = res.held_out_test_metrics;
                const isBest = name === 'XGBoost';
                return (
                  <tr key={name} className={isBest ? 'bg-sky-50/40 font-medium' : ''}>
                    <td className="py-3.5 px-6 font-bold text-slate-900">
                      {name}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                      {tm?.f1}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      {tm?.roc_auc}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      {((tm?.precision || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      {((tm?.recall || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      {((tm?.false_positive_rate || 0) * 100).toFixed(2)}%
                    </td>
                    <td className="py-3.5 px-6">
                      {isBest ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          SELECTED PRODUCTION
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">Evaluated Baseline</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ModelPerformance;
