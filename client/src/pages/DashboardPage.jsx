import { Activity, Loader2, Plus, Search, Server } from 'lucide-react';
import ServiceCard from '../components/ServiceCard';
import StatsBar from '../components/StatsBar';

const ENVIRONMENT_PILLS = [
  { value: '', label: 'All' },
  { value: 'production', label: 'Production' },
  { value: 'staging', label: 'Staging' },
  { value: 'development', label: 'Development' },
];

const STATUS_OPTIONS = ['', 'Healthy', 'Degraded', 'Down', 'Unknown'];

export default function DashboardPage({
  services,
  summary,
  loading,
  error,
  filters,
  onFiltersChange,
  pingingIds,
  isPingingAll,
  openIncidentsCount,
  onPingAll,
  onPingService,
  onViewHistory,
  onReportIncident,
  onEditService,
  onDeleteService,
  onRegisterService,
}) {
  const handleEnvironmentChange = (env) => {
    onFiltersChange((prev) => ({ ...prev, environment: env }));
  };

  const handleStatusChange = (event) => {
    onFiltersChange((prev) => ({ ...prev, status: event.target.value }));
  };

  const handleSearchChange = (event) => {
    onFiltersChange((prev) => ({ ...prev, search: event.target.value }));
  };

  return (
    <div className="space-y-6">
      <StatsBar summary={summary} openIncidentsCount={openIncidentsCount} />

      <section className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by environment">
          {ENVIRONMENT_PILLS.map(({ value, label }) => {
            const active = filters.environment === value;
            return (
              <button
                key={label}
                type="button"
                onClick={() => handleEnvironmentChange(value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#1A73E8] text-white'
                    : 'bg-[#F8FAFC] text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56 sm:flex-initial">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={filters.search}
              onChange={handleSearchChange}
              placeholder="Search name or owner..."
              aria-label="Search services"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
            />
          </div>

          <select
            value={filters.status}
            onChange={handleStatusChange}
            aria-label="Filter by status"
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.filter(Boolean).map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onPingAll}
            disabled={isPingingAll || services.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            {isPingingAll ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#1A73E8]" />
            ) : (
              <Activity className="h-4 w-4 text-[#1A73E8]" />
            )}
            <span>{isPingingAll ? 'Pinging All...' : 'Ping All'}</span>
          </button>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]"
        >
          {error}
        </div>
      )}

      {loading && services.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading services">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-52 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5"
            >
              <div className="h-5 w-1/2 rounded bg-slate-200" />
              <div className="mt-2 h-3.5 w-3/4 rounded bg-slate-100" />
              <div className="mt-6 h-14 rounded-lg bg-slate-100" />
            </div>
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-white px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#1A73E8]">
            <Server className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">No services found</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            {filters.environment || filters.status || filters.search
              ? 'No services match your current filters. Try clearing filters or registering a new service.'
              : 'Get started by registering your first microservice endpoint for live health monitoring.'}
          </p>
          <button
            type="button"
            onClick={onRegisterService}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#1A73E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1557B0]"
          >
            <Plus className="h-4 w-4" />
            <span>Register Service</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map((service) => (
            <ServiceCard
              key={service._id}
              service={service}
              isPinging={isPingingAll || pingingIds.includes(service._id)}
              onPing={onPingService}
              onViewHistory={onViewHistory}
              onReportIncident={onReportIncident}
              onEdit={onEditService}
              onDelete={onDeleteService}
            />
          ))}
        </div>
      )}
    </div>
  );
}
