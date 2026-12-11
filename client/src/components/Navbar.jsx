import { Activity, AlertTriangle, Plus, Server } from 'lucide-react';

const TABS = [
  { id: 'services', label: 'Services Dashboard', icon: Server },
  { id: 'incidents', label: 'Incidents', icon: AlertTriangle },
];

export default function Navbar({
  activeTab = 'services',
  onTabChange,
  onRegisterService,
  openIncidentsCount = 0,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1A73E8] text-white shadow-xs">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <span className="font-[family-name:var(--font-heading)] text-lg font-semibold tracking-tight text-slate-900">
              ServicePulse
            </span>
            <p className="text-xs text-slate-500">Microservice Health &amp; Incident Tracker</p>
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange?.(id)}
                className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white text-[#1A73E8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                {id === 'incidents' && openIncidentsCount > 0 && (
                  <span className="rounded-full bg-red-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#DC2626]">
                    {openIncidentsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onRegisterService}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A73E8] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1557B0] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/40"
        >
          <Plus className="h-4 w-4" />
          <span>Register Service</span>
        </button>
      </div>
    </header>
  );
}
