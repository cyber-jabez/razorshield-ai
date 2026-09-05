import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  LayoutDashboard, 
  ReceiptText, 
  Bot, 
  Cpu, 
  BarChart3, 
  PlaySquare, 
  Sliders,
  Code2,
  Ban,
  LogOut,
  Activity,
  ExternalLink
} from 'lucide-react';

const Layout: React.FC = () => {
  const navigate = useNavigate();

  const navItems = [
    { to: '/overview', label: 'Risk Overview', icon: LayoutDashboard },
    { to: '/transactions', label: 'Transactions', icon: ReceiptText },
    { to: '/investigator', label: 'AI Investigator', icon: Bot },
    { to: '/policies', label: 'Risk Rules & Policies', icon: Sliders },
    { to: '/security-lists', label: 'Blacklist / Whitelist', icon: Ban },
    { to: '/developer', label: 'API Keys & Webhooks', icon: Code2 },
    { to: '/simulator', label: 'Gateway Sandbox', icon: PlaySquare },
    { to: '/model-performance', label: 'Model Governance', icon: Cpu },
    { to: '/analytics', label: 'Fraud Analytics', icon: BarChart3 },
  ];

  return (
    <div className="flex h-screen bg-[#f8fafc] overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between shadow-sm z-20">
        <div>
          {/* Logo & Brand */}
          <div className="p-6 border-b border-slate-100 flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-sky-600 flex items-center justify-center text-white shadow-sm">
              <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                RazorShield <span className="text-[10px] uppercase font-semibold tracking-wider bg-slate-900 text-white px-1.5 py-0.5 rounded">PRO</span>
              </div>
              <p className="text-xs text-sky-600 font-medium">Track 02: AI Risk Manager</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            <div className="px-3 py-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Control Center
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-sky-50 text-sky-700 border border-sky-200/60 shadow-xs'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Footer Production SLA Status */}
        <div className="p-4 border-t border-slate-100">
          <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/80 mb-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800 mb-1">
              <Activity className="w-3.5 h-3.5 text-emerald-500" />
              Engine Status: Active
            </div>
            <p className="text-[11px] text-slate-500 leading-tight">
              SLA 99.99% • Real-time Decisioning: &lt;45ms • Ingestion Pipeline Online.
            </p>
          </div>

          <button
            onClick={() => navigate('/login')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
              Live ML Model: XGBoost v1.2.0-prod
            </span>
            <span className="text-xs text-slate-400">|</span>
            <span className="text-xs text-slate-500">Autonomous Agent: Ready</span>
          </div>

          <div className="flex items-center space-x-4">
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-slate-600 hover:text-sky-600 flex items-center gap-1 border border-slate-200 px-2.5 py-1.5 rounded-md hover:bg-slate-50 transition-colors"
            >
              <span>API OpenAPI Docs</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-7 h-7 rounded-full bg-sky-700 text-white font-semibold text-xs flex items-center justify-center">
                RZ
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-slate-800">Merchant Risk Admin</div>
                <div className="text-[10px] text-slate-400">ID: MERCH_IND_901</div>
              </div>
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
