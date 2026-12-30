import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  MessageSquareText,
  Tags,
  HeartPulse,
  ShieldAlert,
  FileText,
  LogOut,
  Menu,
  X,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  {
    to: '/',
    label: 'Overview',
    description: 'KPIs, charts & business insights',
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: '/chat',
    label: 'Support Chatbot',
    description: 'AI assistant with escalation detection',
    icon: MessageSquareText,
  },
  {
    to: '/queries',
    label: 'Query Classifier',
    description: 'Categorize tickets & draft replies',
    icon: Tags,
  },
  {
    to: '/sentiment',
    label: 'Sentiment Analysis',
    description: 'Monitor customer feedback polarity',
    icon: HeartPulse,
  },
  {
    to: '/fraud',
    label: 'Fraud Detection',
    description: 'Score transactions for risk',
    icon: ShieldAlert,
  },
  {
    to: '/documents',
    label: 'Document Intelligence',
    description: 'Upload & extract invoice fields',
    icon: FileText,
  },
];

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('') || 'U';
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [health, setHealth] = useState({ status: 'checking', database: 'unknown' });

  const checkHealth = useCallback(async () => {
    try {
      const { data } = await apiClient.get('/api/health', { timeout: 5000 });
      setHealth({
        status: data?.status === 'ok' ? 'ok' : 'degraded',
        database: data?.database || 'unknown',
      });
    } catch {
      setHealth({ status: 'offline', database: 'disconnected' });
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const timer = setInterval(checkHealth, 30000);
    return () => clearInterval(timer);
  }, [checkHealth]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || NAV_ITEMS[0];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const healthMeta = {
    ok: {
      dot: 'bg-emerald-400',
      ping: 'bg-emerald-400/60',
      ring: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
      label: 'API Online',
    },
    degraded: {
      dot: 'bg-amber-400',
      ping: 'bg-amber-400/60',
      ring: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
      label: 'API Degraded',
    },
    offline: {
      dot: 'bg-rose-400',
      ping: '',
      ring: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
      label: 'API Offline',
    },
    checking: {
      dot: 'bg-slate-400',
      ping: '',
      ring: 'border-slate-700 bg-slate-800/80 text-slate-300',
      label: 'Checking API...',
    },
  }[health.status];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900/95">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-glow">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-white">IntelliServe AI</p>
            <p className="text-[11px] font-medium text-slate-400">Service & BI Suite</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'border border-indigo-500/30 bg-indigo-600/15 text-indigo-300 shadow-sm'
                  : 'border border-transparent text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-4 w-4 shrink-0 transition ${
                    isActive
                      ? 'text-indigo-400'
                      : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom User Card */}
      <div className="border-t border-slate-800/80 p-3">
        <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-xs font-semibold text-indigo-300">
            {getInitials(user?.full_name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-200">
              {user?.full_name || 'User'}
            </p>
            <p className="truncate text-[11px] text-slate-400 capitalize">
              {user?.role || 'analyst'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-800/80 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 w-64 max-w-[85vw] border-r border-slate-800">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-slate-950/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-white sm:text-lg">
                {currentNav.label}
              </h1>
              <p className="hidden truncate text-xs text-slate-400 sm:block">
                {currentNav.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Backend Health Indicator */}
            <button
              type="button"
              onClick={checkHealth}
              title={`Database: ${health.database} — click to refresh`}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition hover:opacity-90 ${healthMeta.ring}`}
            >
              <span className="relative flex h-2 w-2">
                {healthMeta.ping && (
                  <span
                    className={`absolute inline-flex h-full w-full animate-ping rounded-full ${healthMeta.ping}`}
                  />
                )}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${healthMeta.dot}`} />
              </span>
              <span className="hidden sm:inline">{healthMeta.label}</span>
              <RefreshCw className="h-3 w-3 opacity-70" />
            </button>

            {/* User Pill */}
            <div className="hidden items-center gap-2 rounded-full border border-slate-800 bg-slate-900/90 py-1 pl-1.5 pr-3 md:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/20 text-[10px] font-bold text-indigo-300">
                {getInitials(user?.full_name)}
              </span>
              <span className="max-w-[140px] truncate text-xs font-medium text-slate-200">
                {user?.email}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
