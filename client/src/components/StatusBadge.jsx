const BADGE_STYLES = {
  Healthy: {
    container: 'border-emerald-200 bg-emerald-50 text-[#16A34A]',
    dot: 'bg-[#16A34A]',
  },
  Degraded: {
    container: 'border-amber-200 bg-amber-50 text-[#D97706]',
    dot: 'bg-[#D97706]',
  },
  Down: {
    container: 'border-red-200 bg-red-50 text-[#DC2626]',
    dot: 'bg-[#DC2626]',
  },
  Unknown: {
    container: 'border-slate-200 bg-slate-100 text-[#64748B]',
    dot: 'bg-[#64748B]',
  },
  'SEV-1': {
    container: 'border-red-200 bg-red-50 text-[#DC2626] font-mono',
    dot: 'bg-[#DC2626]',
  },
  'SEV-2': {
    container: 'border-amber-200 bg-amber-50 text-[#D97706] font-mono',
    dot: 'bg-[#D97706]',
  },
  'SEV-3': {
    container: 'border-blue-200 bg-blue-50 text-[#1A73E8] font-mono',
    dot: 'bg-[#1A73E8]',
  },
  Open: {
    container: 'border-red-200 bg-red-50 text-[#DC2626]',
    dot: 'bg-[#DC2626]',
  },
  Investigating: {
    container: 'border-amber-200 bg-amber-50 text-[#D97706]',
    dot: 'bg-[#D97706]',
  },
  Resolved: {
    container: 'border-emerald-200 bg-emerald-50 text-[#16A34A]',
    dot: 'bg-[#16A34A]',
  },
};

export default function StatusBadge({ status, value, showDot = true, className = '' }) {
  const label = status ?? value ?? 'Unknown';
  const style = BADGE_STYLES[label] || BADGE_STYLES.Unknown;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.container} ${className}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}
