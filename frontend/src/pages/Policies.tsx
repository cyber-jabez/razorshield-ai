import React, { useState, useEffect } from 'react';
import { 
  Sliders, 
  Plus, 
  Trash2, 
  ToggleLeft, 
  ToggleRight, 
  ShieldCheck, 
  AlertTriangle,
  Layers,
  Save,
  CheckCircle2
} from 'lucide-react';
import { policyService } from '../services/api';

interface PolicyRule {
  id: number;
  name: string;
  description: string;
  rule_type: string;
  condition: string;
  threshold_value: number;
  action: string;
  is_active: number;
  priority: number;
  created_at: string;
}

const Policies: React.FC = () => {
  const [policies, setPolicies] = useState<PolicyRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // New policy form
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [ruleType, setRuleType] = useState('THRESHOLD');
  const [condition, setCondition] = useState('GREATER_THAN');
  const [thresholdValue, setThresholdValue] = useState(85);
  const [action, setAction] = useState('BLOCK');
  const [priority, setPriority] = useState(10);

  useEffect(() => {
    loadPolicies();
  }, []);

  const loadPolicies = async () => {
    try {
      setLoading(true);
      const data = await policyService.getPolicies();
      setPolicies(data);
    } catch (e) {
      console.error('Failed to load policy rules', e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (id: number) => {
    try {
      await policyService.togglePolicy(id);
      await loadPolicies();
    } catch (e) {
      console.error('Toggle error', e);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await policyService.deletePolicy(id);
      await loadPolicies();
    } catch (e) {
      console.error('Delete error', e);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await policyService.createPolicy({
        name,
        description,
        rule_type: ruleType,
        condition,
        threshold_value: Number(thresholdValue),
        action,
        priority: Number(priority),
        is_active: 1
      });
      setShowAddModal(false);
      setName('');
      setDescription('');
      await loadPolicies();
    } catch (e) {
      console.error('Create rule error', e);
    }
  };

  const getActionBadge = (act: string) => {
    switch (act) {
      case 'BLOCK':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-rose-100 text-rose-800">BLOCK</span>;
      case 'REQUEST_VERIFICATION':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-purple-100 text-purple-800">REQUEST 2FA OTP</span>;
      case 'REVIEW':
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800">MANUAL REVIEW</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-800">APPROVE</span>;
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Risk Rules & Policies</h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 text-white">Merchant Config</span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Configure dynamic rules, risk score bounds, and automated gateway response policies.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Policy Rule</span>
        </button>
      </div>

      {/* Default Threshold Configuration Card */}
      <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-2">Global Threshold Bands</h2>
        <p className="text-xs text-slate-500 mb-6">Default gateway actions mapped to risk scores if no overriding rule matches</p>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-lg">
            <div className="flex items-center justify-between font-bold text-emerald-900 mb-1">
              <span>LOW RISK</span>
              <span>0 - 29</span>
            </div>
            <div className="text-[11px] text-emerald-700">Auto-Action: <strong>APPROVE</strong></div>
            <p className="text-[10px] text-emerald-600 mt-1">Frictionless customer checkout</p>
          </div>

          <div className="p-4 bg-yellow-50/70 border border-yellow-200 rounded-lg">
            <div className="flex items-center justify-between font-bold text-yellow-900 mb-1">
              <span>MEDIUM RISK</span>
              <span>30 - 69</span>
            </div>
            <div className="text-[11px] text-yellow-800">Auto-Action: <strong>REVIEW</strong></div>
            <p className="text-[10px] text-yellow-600 mt-1">Route to analyst inspection</p>
          </div>

          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-lg">
            <div className="flex items-center justify-between font-bold text-amber-900 mb-1">
              <span>HIGH RISK</span>
              <span>70 - 89</span>
            </div>
            <div className="text-[11px] text-amber-800">Auto-Action: <strong>REQUEST 2FA</strong></div>
            <p className="text-[10px] text-amber-600 mt-1">Step-up challenge to cardholder</p>
          </div>

          <div className="p-4 bg-rose-50/70 border border-rose-200 rounded-lg">
            <div className="flex items-center justify-between font-bold text-rose-900 mb-1">
              <span>CRITICAL RISK</span>
              <span>90 - 100</span>
            </div>
            <div className="text-[11px] text-rose-800">Auto-Action: <strong>BLOCK</strong></div>
            <p className="text-[10px] text-rose-600 mt-1">Immediate transaction decline</p>
          </div>
        </div>
      </div>

      {/* Active Merchant Policy Rules */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Custom Active Policy Rules</h2>
            <p className="text-xs text-slate-500">Evaluated in order of priority before transaction authorization</p>
          </div>
          <span className="text-xs font-semibold text-slate-500">{policies.length} Rules Configured</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-6 h-6 border-2 border-sky-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : policies.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <Sliders className="w-8 h-8 text-slate-300 mx-auto mb-2 stroke-[1.5]" />
            <p className="font-semibold text-slate-600">No custom rules added yet</p>
            <p className="mt-0.5">Click "New Policy Rule" above to define automated risk triggers.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-6">Rule Name</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-4">Threshold</th>
                  <th className="py-3 px-4">Enforced Action</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {policies.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6 font-semibold text-slate-900">
                      <div>{p.name}</div>
                      {p.description && <div className="text-[11px] text-slate-400 font-normal">{p.description}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 font-medium">
                      {p.rule_type} {p.condition}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                      {p.threshold_value}
                    </td>
                    <td className="py-3.5 px-4">
                      {getActionBadge(p.action)}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => handleToggle(p.id)}
                        className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
                      >
                        {p.is_active ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span>Enabled</span>
                          </>
                        ) : (
                          <>
                            <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                            <span className="text-slate-400">Disabled</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        title="Delete Rule"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal for New Policy Rule */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Create Merchant Policy Rule</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Rule Name</label>
                <input
                  type="text"
                  placeholder="e.g. Force 2FA on High Ticket Spikes"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Automatically request step-up verification when amount > 4x avg"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Rule Type</label>
                  <select
                    value={ruleType}
                    onChange={(e) => setRuleType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="THRESHOLD">Composite Risk Score</option>
                    <option value="AMOUNT_MULTIPLIER">Amount Multiplier (x Avg)</option>
                    <option value="VELOCITY">24h Transaction Count</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Threshold Value</label>
                  <input
                    type="number"
                    step="0.1"
                    value={thresholdValue}
                    onChange={(e) => setThresholdValue(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Triggered Action</label>
                  <select
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="BLOCK">BLOCK</option>
                    <option value="REQUEST_VERIFICATION">REQUEST VERIFICATION (2FA)</option>
                    <option value="REVIEW">REVIEW</option>
                    <option value="APPROVE">APPROVE</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Priority (1-100)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-sky-600 text-white font-semibold rounded-lg hover:bg-sky-700 shadow-xs"
                >
                  Save Policy Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Policies;
