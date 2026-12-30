import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  SmilePlus,
  ShieldAlert,
  FileCheck2,
  Sparkles,
  RefreshCw,
  ArrowUpRight,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import apiClient, { getApiErrorMessage } from '../api/client';
import { PageLoader } from '../components/Spinner';
import ErrorAlert from '../components/ErrorAlert';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

const SENTIMENT_COLORS = {
  Positive: '#34d399',
  Neutral: '#fbbf24',
  Negative: '#fb7185',
};

const BAR_COLORS = ['#6366f1', '#8b5cf6', '#38bdf8', '#f472b6', '#34d399'];

const SEVERITY_ICON = {
  critical: { icon: AlertCircle, color: 'text-rose-400', bg: 'bg-rose-500/10 border-rose-500/25' },
  warning: { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/25' },
  positive: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/25' },
  info: { icon: Info, color: 'text-sky-400', bg: 'bg-sky-500/10 border-sky-500/25' },
};

function CustomTooltip({ active, payload, label, prefix = '', suffix = '' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900/95 px-3 py-2 text-xs shadow-xl">
      {label && <p className="mb-1 font-semibold text-slate-200">{label}</p>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 text-slate-300">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color || entry.payload?.fill || '#6366f1' }}
          />
          <span className="capitalize">{entry.name}:</span>
          <span className="font-semibold tabular-nums text-white">
            {prefix}
            {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
            {suffix}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function OverviewPage() {
  const [overview, setOverview] = useState(null);
  const [insights, setInsights] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const [ovRes, insRes, txRes] = await Promise.all([
        apiClient.get('/api/analytics/overview'),
        apiClient.get('/api/insights'),
        apiClient.get('/api/transactions?limit=15'),
      ]);
      setOverview(ovRes.data);
      setInsights(insRes.data?.insights || []);
      setTransactions(txRes.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard analytics.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const positivePct = useMemo(() => {
    const total = overview?.sentiment_breakdown?.total || 0;
    if (!total) return 0;
    return Math.round(((overview.sentiment_breakdown.positive || 0) / total) * 100);
  }, [overview]);

  const queryCategoryData = useMemo(() => {
    if (!overview?.queries_by_category) return [];
    return Object.entries(overview.queries_by_category)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }, [overview]);

  const sentimentData = useMemo(() => {
    const sb = overview?.sentiment_breakdown;
    if (!sb || !sb.total) return [];
    return [
      { name: 'Positive', value: sb.positive, fill: SENTIMENT_COLORS.Positive },
      { name: 'Neutral', value: sb.neutral, fill: SENTIMENT_COLORS.Neutral },
      { name: 'Negative', value: sb.negative, fill: SENTIMENT_COLORS.Negative },
    ];
  }, [overview]);

  const transactionTrendData = useMemo(() => {
    if (!transactions.length) return [];
    return [...transactions]
      .reverse()
      .map((t) => ({
        id: t.transaction_id,
        amount: t.amount,
        risk: Math.round((t.risk_score || 0) * 100),
      }));
  }, [transactions]);

  if (loading) {
    return <PageLoader label="Loading dashboard metrics and AI insights..." />;
  }

  const kpis = [
    {
      label: 'Total Queries',
      value: overview?.total_queries ?? 0,
      sub: `${overview?.queries_by_status?.open ?? 0} currently open`,
      icon: MessageSquare,
      accent: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/25',
      to: '/queries',
    },
    {
      label: 'Positive Sentiment',
      value: `${positivePct}%`,
      sub: `${overview?.sentiment_breakdown?.positive ?? 0} of ${overview?.total_feedback ?? 0} reviews`,
      icon: SmilePlus,
      accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/25',
      to: '/sentiment',
    },
    {
      label: 'Suspicious Transactions',
      value: overview?.suspicious_transactions_count ?? 0,
      sub: `${overview?.transaction_summary?.flagged ?? 0} flagged · $${(
        overview?.transaction_summary?.total_volume ?? 0
      ).toLocaleString()} vol.`,
      icon: ShieldAlert,
      accent: 'text-rose-400 bg-rose-500/15 border-rose-500/25',
      to: '/fraud',
    },
    {
      label: 'Processed Documents',
      value: overview?.processed_documents_count ?? 0,
      sub: `of ${overview?.total_documents ?? 0} total uploaded`,
      icon: FileCheck2,
      accent: 'text-sky-400 bg-sky-500/15 border-sky-500/25',
      to: '/documents',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">Executive Overview</h2>
          <p className="text-sm text-slate-400">
            Real-time metrics across customer support, sentiment, fraud risk, and documents.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing}
          className="btn-secondary"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      <ErrorAlert message={error} onDismiss={() => setError('')} />

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, accent, to }) => (
          <Link
            key={label}
            to={to}
            className="card group relative overflow-hidden p-5 transition hover:border-indigo-500/40 hover:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${accent}`}>
                <Icon className="h-5 w-5" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-600 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-400" />
            </div>
            <p className="mt-4 text-xs font-medium uppercase tracking-wider text-slate-400">
              {label}
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight text-white">
              {value}
            </p>
            <p className="mt-1.5 text-xs text-slate-400">{sub}</p>
          </Link>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Query Categories Bar Chart */}
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Queries by Category</h3>
              <p className="text-xs text-slate-400">Distribution of classified support tickets</p>
            </div>
            <span className="rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-300">
              {overview?.total_queries ?? 0} total
            </span>
          </div>

          {queryCategoryData.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={queryCategoryData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="category"
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    axisLine={{ stroke: '#334155' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
                  <Bar dataKey="count" name="Queries" radius={[8, 8, 0, 0]} maxBarSize={56}>
                    {queryCategoryData.map((entry, idx) => (
                      <Cell key={entry.category} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={MessageSquare}
              title="No query data yet"
              description="Classify a customer query to populate category analytics."
            />
          )}
        </div>

        {/* Sentiment Pie / Donut Chart */}
        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">Sentiment Breakdown</h3>
            <p className="text-xs text-slate-400">Customer feedback polarity share</p>
          </div>

          {sentimentData.length ? (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sentimentData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={4}
                      strokeWidth={0}
                    >
                      {sentimentData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {sentimentData.map((item) => (
                  <div
                    key={item.name}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 px-2.5 py-2 text-center"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: item.fill }}
                      />
                      <span className="text-[11px] text-slate-400">{item.name}</span>
                    </div>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-white">{item.value}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              icon={SmilePlus}
              title="No feedback yet"
              description="Submit customer feedback to view sentiment distribution."
            />
          )}
        </div>
      </div>

      {/* Bottom Grid: Area Chart + Business Insights */}
      <div className="grid gap-6 xl:grid-cols-5">
        {/* Transaction Risk Area Chart */}
        <div className="card p-5 xl:col-span-3">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">Transaction Risk Trend</h3>
              <p className="text-xs text-slate-400">
                Recent transaction risk scores (0–100%) from fraud detection
              </p>
            </div>
            <Link
              to="/fraud"
              className="text-xs font-medium text-indigo-400 transition hover:text-indigo-300"
            >
              Inspect all →
            </Link>
          </div>

          {transactionTrendData.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={transactionTrendData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fb7185" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#fb7185" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="id"
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    axisLine={{ stroke: '#334155' }}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                  />
                  <Tooltip content={<CustomTooltip suffix="%" />} />
                  <Area
                    type="monotone"
                    dataKey="risk"
                    name="Risk Score"
                    stroke="#fb7185"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#riskGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={ShieldAlert}
              title="No transactions recorded"
              description="Run a transaction risk check to visualize fraud risk trends."
            />
          )}
        </div>

        {/* AI Business Insights Panel */}
        <div className="card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/15 text-indigo-400">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">AI Business Insights</h3>
                <p className="text-xs text-slate-400">Live recommendations from DB metrics</p>
              </div>
            </div>
            <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-300">
              {insights.length}
            </span>
          </div>

          {insights.length ? (
            <div className="max-h-[300px] space-y-3 overflow-y-auto pr-1">
              {insights.map((item) => {
                const meta = SEVERITY_ICON[item.severity] || SEVERITY_ICON.info;
                const SevIcon = meta.icon;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 transition ${meta.bg}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <SevIcon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.color}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[11px] font-medium text-slate-400">
                            {item.category}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {item.metric_value && (
                              <span className="text-[11px] font-semibold tabular-nums text-white">
                                {item.metric_value}
                              </span>
                            )}
                            <StatusBadge value={item.severity} />
                          </div>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-100">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {item.description}
                        </p>
                        <p className="mt-2 border-t border-slate-700/40 pt-2 text-[11px] text-slate-300">
                          <span className="font-semibold text-white">Action: </span>
                          {item.recommendation}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={Sparkles}
              title="No insights available"
              description="Insights are generated automatically once platform data exists."
            />
          )}
        </div>
      </div>
    </div>
  );
}
