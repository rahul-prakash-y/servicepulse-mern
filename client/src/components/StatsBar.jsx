import { AlertTriangle, CheckCircle2, Server, ShieldAlert } from 'lucide-react';

export default function StatsBar({ summary = {}, openIncidentsCount = 0 }) {
  const total = summary.total ?? 0;
  const healthy = summary.healthy ?? 0;
  const degraded = summary.degraded ?? 0;
  const down = summary.down ?? 0;
  const degradedOrDown = degraded + down;

  const cards = [
    {
      label: 'Total Services',
      value: total,
      subtext: `${summary.unknown ?? 0} unknown`,
      icon: Server,
      iconClasses: 'bg-blue-50 text-[#1A73E8]',
      valueClasses: 'text-slate-900',
    },
    {
      label: 'Healthy',
      value: healthy,
      subtext: total > 0 ? `${Math.round((healthy / total) * 100)}% operational` : 'No services yet',
      icon: CheckCircle2,
      iconClasses: 'bg-emerald-50 text-[#16A34A]',
      valueClasses: 'text-[#16A34A]',
    },
    {
      label: 'Degraded / Down',
      value: degradedOrDown,
      subtext: `${degraded} degraded · ${down} down`,
      icon: AlertTriangle,
      iconClasses: degradedOrDown > 0 ? 'bg-amber-50 text-[#D97706]' : 'bg-slate-100 text-[#64748B]',
      valueClasses: down > 0 ? 'text-[#DC2626]' : degraded > 0 ? 'text-[#D97706]' : 'text-slate-900',
    },
    {
      label: 'Open Incidents',
      value: openIncidentsCount,
      subtext: openIncidentsCount > 0 ? 'Active triage required' : 'All incidents resolved',
      icon: ShieldAlert,
      iconClasses: openIncidentsCount > 0 ? 'bg-red-50 text-[#DC2626]' : 'bg-slate-100 text-[#64748B]',
      valueClasses: openIncidentsCount > 0 ? 'text-[#DC2626]' : 'text-slate-900',
    },
  ];

  return (
    <section aria-label="Service summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ label, value, subtext, icon: Icon, iconClasses, valueClasses }) => (
        <div
          key={label}
          className="flex items-start justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
            <p className={`mt-1.5 font-[family-name:var(--font-heading)] text-2xl font-bold ${valueClasses}`}>
              {value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{subtext}</p>
          </div>
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${iconClasses}`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      ))}
    </section>
  );
}
