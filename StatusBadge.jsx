const VARIANT_CLASSES = {
  positive: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  processed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  resolved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',

  neutral: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  flagged: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  in_progress: 'bg-amber-500/15 text-amber-300 border-amber-500/30',

  negative: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  suspicious: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  critical: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  failed: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  escalation: 'bg-rose-500/15 text-rose-300 border-rose-500/30',

  info: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  open: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  billing: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  technical: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  technical_support: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  refund: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  account: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  order_status: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  general: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  general_inquiry: 'bg-slate-500/15 text-slate-300 border-slate-500/30',

  invoice: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  receipt: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  contract: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  report: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
};

export default function StatusBadge({ value, label, className = '' }) {
  const key = String(value || '').toLowerCase().trim();
  const styles =
    VARIANT_CLASSES[key] || 'bg-slate-500/15 text-slate-300 border-slate-500/30';
  const display =
    label ||
    String(value || 'Unknown')
      .replaceAll('_', ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styles} ${className}`}
    >
      {display}
    </span>
  );
}
