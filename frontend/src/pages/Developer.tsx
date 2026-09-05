import React, { useState, useEffect } from 'react';
import { 
  Code2, 
  Key, 
  Webhook, 
  Copy, 
  Check, 
  Trash2, 
  Plus, 
  Terminal, 
  ShieldCheck,
  ExternalLink
} from 'lucide-react';
import { developerService } from '../services/api';

interface ApiKeyItem {
  id: number;
  name: string;
  key_prefix: string;
  environment: string;
  raw_key?: string;
  last_used?: string;
  is_active: number;
  created_at: string;
}

interface WebhookItem {
  id: number;
  url: string;
  secret: string;
  description?: string;
  events: string;
  is_active: number;
  created_at: string;
}

const Developer: React.FC = () => {
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookItem[]>([]);
  const [loading, setLoading] = useState(true);

  // New key modal
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [keyEnv, setKeyEnv] = useState('production');
  const [generatedRawKey, setGeneratedRawKey] = useState<string | null>(null);

  // New webhook modal
  const [showWebhookModal, setShowWebhookModal] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookDesc, setWebhookDesc] = useState('');

  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    loadDevData();
  }, []);

  const loadDevData = async () => {
    try {
      setLoading(true);
      const [k, w] = await Promise.all([
        developerService.getApiKeys(),
        developerService.getWebhooks()
      ]);
      setKeys(k);
      setWebhooks(w);
    } catch (e) {
      console.error('Failed to load developer data', e);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await developerService.generateApiKey({ name: keyName, environment: keyEnv });
      setGeneratedRawKey(res.raw_key || null);
      setKeyName('');
      await loadDevData();
    } catch (e) {
      console.error('Failed to generate key', e);
    }
  };

  const handleRevokeKey = async (id: number) => {
    try {
      await developerService.revokeApiKey(id);
      await loadDevData();
    } catch (e) {
      console.error('Revoke error', e);
    }
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await developerService.registerWebhook({ url: webhookUrl, description: webhookDesc });
      setShowWebhookModal(false);
      setWebhookUrl('');
      setWebhookDesc('');
      await loadDevData();
    } catch (e) {
      console.error('Failed to register webhook', e);
    }
  };

  const handleDeleteWebhook = async (id: number) => {
    try {
      await developerService.deleteWebhook(id);
      await loadDevData();
    } catch (e) {
      console.error('Delete webhook error', e);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">API Keys & Developer Webhooks</h1>
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 text-white">Integration Hub</span>
        </div>
        <p className="text-sm text-slate-500 mt-1">
          Manage production API credentials and webhook destinations for async transaction risk dispatch.
        </p>
      </div>

      {/* Production API Keys Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">API Credentials</h2>
            <p className="text-xs text-slate-500">Authenticate merchant payment checkouts and risk analysis endpoints</p>
          </div>

          <button
            onClick={() => {
              setGeneratedRawKey(null);
              setShowKeyModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Generate New Key</span>
          </button>
        </div>

        {keys.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            <Key className="w-7 h-7 text-slate-300 mx-auto mb-2 stroke-[1.5]" />
            <p>No active API credentials generated yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-6">Credential Name</th>
                  <th className="py-3 px-4">Key Prefix</th>
                  <th className="py-3 px-4">Environment</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-6 text-right">Revoke</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {keys.map((k) => (
                  <tr key={k.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6 font-semibold text-slate-900">
                      {k.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                      {k.key_prefix}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 uppercase">
                        {k.environment}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                      {new Date(k.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => handleRevokeKey(k.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        title="Revoke API Key"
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

      {/* Webhooks Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Webhook Endpoints</h2>
            <p className="text-xs text-slate-500">Receive instant signed HTTP POST payloads when critical fraud is detected</p>
          </div>

          <button
            onClick={() => setShowWebhookModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Endpoint</span>
          </button>
        </div>

        {webhooks.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            <Webhook className="w-7 h-7 text-slate-300 mx-auto mb-2 stroke-[1.5]" />
            <p>No webhook destinations registered yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-6">Endpoint URL</th>
                  <th className="py-3 px-4">Signing Secret</th>
                  <th className="py-3 px-4">Subscribed Events</th>
                  <th className="py-3 px-6 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {webhooks.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6 font-mono text-slate-900 font-semibold">
                      {w.url}
                      {w.description && <div className="text-[11px] text-slate-400 font-normal">{w.description}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">
                      {w.secret.slice(0, 10)}...
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                      {w.events}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => handleDeleteWebhook(w.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        title="Delete Webhook"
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

      {/* Integration Code Snippet */}
      <div className="bg-slate-900 text-slate-100 p-6 rounded-xl shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-sky-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Gateway Ingestion SDK Integration (cURL / Python)
            </h3>
          </div>
          <a
            href="http://localhost:8000/docs"
            target="_blank"
            rel="noreferrer"
            className="text-sky-400 hover:text-sky-300 text-xs flex items-center gap-1"
          >
            <span>OpenAPI Spec</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <pre className="font-mono text-xs text-slate-300 bg-slate-950 p-4 rounded-lg overflow-x-auto border border-slate-800">
{`curl -X POST http://localhost:8000/api/transactions/simulate \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer rz_live_your_api_key_here" \\
  -d '{
    "customer_id": "CUST_8291",
    "amount": 48750.0,
    "device_id": "DEV_204",
    "location": "Chennai",
    "payment_method": "CARD",
    "failed_attempts": 5
  }'`}
        </pre>
      </div>

      {/* Modal for Key Generation */}
      {showKeyModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {generatedRawKey ? 'API Key Generated' : 'Generate Merchant API Key'}
              </h3>
              <button onClick={() => setShowKeyModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            {generatedRawKey ? (
              <div className="space-y-4 text-xs">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 leading-relaxed">
                  Please copy this key now. For security reasons, you will not be able to see the full secret key again.
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Secret Key</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={generatedRawKey}
                      className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-lg font-mono text-slate-900 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => copyToClipboard(generatedRawKey)}
                      className="px-3 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 transition-colors flex items-center gap-1"
                    >
                      {copiedKey ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 text-right">
                  <button
                    onClick={() => setShowKeyModal(false)}
                    className="px-4 py-1.5 bg-slate-900 text-white rounded-lg font-semibold"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleGenerateKey} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Key Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Production Webhook Backend"
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Environment</label>
                  <select
                    value={keyEnv}
                    onChange={(e) => setKeyEnv(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="production">Production (rz_live_...)</option>
                    <option value="sandbox">Sandbox / Staging (rz_test_...)</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowKeyModal(false)}
                    className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-sky-600 text-white font-semibold rounded-lg hover:bg-sky-700 shadow-xs"
                  >
                    Create Secret Key
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal for Webhook */}
      {showWebhookModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Register Webhook Endpoint</h3>
              <button onClick={() => setShowWebhookModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreateWebhook} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Destination URL</label>
                <input
                  type="url"
                  placeholder="https://api.yourdomain.com/webhooks/razorshield"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Primary ERP fraud notification listener"
                  value={webhookDesc}
                  onChange={(e) => setWebhookDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowWebhookModal(false)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-sky-600 text-white font-semibold rounded-lg hover:bg-sky-700 shadow-xs"
                >
                  Register Webhook
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Developer;
