import React, { useState, useEffect } from 'react';
import { 
  Ban, 
  CheckCircle, 
  Plus, 
  Trash2, 
  ShieldCheck, 
  Search,
  Filter,
  AlertCircle
} from 'lucide-react';
import { securityListService } from '../services/api';

interface SecurityEntry {
  id: number;
  entry_type: string;
  value: string;
  reason: string;
  list_type: string;
  created_at: string;
}

const SecurityLists: React.FC = () => {
  const [entries, setEntries] = useState<SecurityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form states
  const [entryType, setEntryType] = useState('DEVICE');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [listType, setListType] = useState('BLACKLIST');
  const [filterType, setFilterType] = useState('');

  useEffect(() => {
    loadEntries();
  }, []);

  const loadEntries = async () => {
    try {
      setLoading(true);
      const data = await securityListService.getEntries();
      setEntries(data);
    } catch (e) {
      console.error('Failed to load security lists', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await securityListService.addEntry({
        entry_type: entryType,
        value,
        reason,
        list_type: listType
      });
      setShowModal(false);
      setValue('');
      setReason('');
      await loadEntries();
    } catch (e) {
      console.error('Error adding security entry', e);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await securityListService.deleteEntry(id);
      await loadEntries();
    } catch (e) {
      console.error('Delete entry error', e);
    }
  };

  const filteredEntries = entries.filter(e => !filterType || e.list_type === filterType);

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Blacklist & Whitelist Engine</h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 text-white">Access Enforcement</span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Enforce immediate automatic authorization blocks or trusted allowances on devices, customers, and regions.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Entry</span>
        </button>
      </div>

      {/* Filter & Counter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterType('')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              !filterType ? 'bg-sky-50 text-sky-700 border border-sky-200' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Entries ({entries.length})
          </button>
          <button
            onClick={() => setFilterType('BLACKLIST')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              filterType === 'BLACKLIST' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Blacklist ({entries.filter(e => e.list_type === 'BLACKLIST').length})
          </button>
          <button
            onClick={() => setFilterType('WHITELIST')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              filterType === 'WHITELIST' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Trusted Whitelist ({entries.filter(e => e.list_type === 'WHITELIST').length})
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-6 h-6 border-2 border-sky-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <Ban className="w-8 h-8 text-slate-300 mx-auto mb-2 stroke-[1.5]" />
            <p className="font-semibold text-slate-600">No entries listed</p>
            <p className="mt-0.5">Click "Add Entry" to blacklist a stolen card, spoofed device ID, or botnet IP.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-6">List Type</th>
                  <th className="py-3 px-4">Entity Type</th>
                  <th className="py-3 px-4">Entity Value</th>
                  <th className="py-3 px-4">Enforcement Reason</th>
                  <th className="py-3 px-4">Date Added</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEntries.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-6">
                      {item.list_type === 'BLACKLIST' ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                          BLOCKLIST
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          WHITELIST
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                      {item.entry_type}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {item.value}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {item.reason}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        title="Remove Entry"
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

      {/* Modal for New Entry */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Add Blacklist / Whitelist Entry</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">List Target</label>
                  <select
                    value={listType}
                    onChange={(e) => setListType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="BLACKLIST">Blacklist (Auto Block)</option>
                    <option value="WHITELIST">Whitelist (Trusted)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Entity Type</label>
                  <select
                    value={entryType}
                    onChange={(e) => setEntryType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="DEVICE">Device ID</option>
                    <option value="CUSTOMER">Customer ID</option>
                    <option value="LOCATION">City / Location</option>
                    <option value="IP">IP Address</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Target Value</label>
                <input
                  type="text"
                  placeholder="e.g. DEV_MALICIOUS_991 or CUST_FRAUD_88"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">Reason / Case Ref</label>
                <input
                  type="text"
                  placeholder="e.g. Associated with credential stuffing attack cluster"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-sky-600 text-white font-semibold rounded-lg hover:bg-sky-700 shadow-xs"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SecurityLists;
