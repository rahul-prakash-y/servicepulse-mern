import { AlertTriangle, CheckCircle2, MessageSquare, Plus } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { ENVIRONMENT_STYLES, formatTimestamp } from '../utils/formatters';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'Open', label: 'Open' },
  { value: 'Investigating', label: 'Investigating' },
  { value: 'Resolved', label: 'Resolved' },
];

const SEVERITY_OPTIONS = [
  { value: '', label: 'All Severities' },
  { value: 'SEV-1', label: 'SEV-1' },
  { value: 'SEV-2', label: 'SEV-2' },
  { value: 'SEV-3', label: 'SEV-3' },
];

export default function IncidentsPage({
  incidents,
  loading,
  error,
  filters,
  onFiltersChange,
  onCreateIncident,
  onManageIncident,
}) {
  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Incident Triage &amp; History</h1>
          <p className="text-sm text-slate-500">
            Track active outages, post chronological updates, and document root-cause resolutions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={filters.status}
            onChange={(e) => onFiltersChange((prev) => ({ ...prev, status: e.target.value }))}
            aria-label="Filter incidents by status"
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
          >
            {STATUS_OPTIONS.map(({ value, label }) => (
              <option key={label} value={value}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={filters.severity}
            onChange={(e) => onFiltersChange((prev) => ({ ...prev, severity: e.target.value }))}
            aria-label="Filter incidents by severity"
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
          >
            {SEVERITY_OPTIONS.map(({ value, label }) => (
              <option key={label} value={value}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onCreateIncident}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3.5 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#1557B0]"
          >
            <Plus className="h-4 w-4" />
            <span>Report Incident</span>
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

      {loading && incidents.length === 0 ? (
        <div className="space-y-3" aria-label="Loading incidents">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5"
            >
              <div className="h-5 w-1/3 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : incidents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-white px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-[#D97706]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">No incidents found</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            {filters.status || filters.severity
              ? 'No incidents match your selected filters.'
              : 'All monitored services are running cleanly with no logged incidents.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {incidents.map((incident) => {
            const serviceInfo = incident.serviceId && typeof incident.serviceId === 'object'
              ? incident.serviceId
              : null;
            const updateCount = incident.updates?.length ?? 0;

            return (
              <article
                key={incident._id}
                className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={incident.severity} />
                      <StatusBadge status={incident.status} />
                      {serviceInfo && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <span>{serviceInfo.name}</span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] capitalize ${
                              ENVIRONMENT_STYLES[serviceInfo.environment] ||
                              ENVIRONMENT_STYLES.development
                            }`}
                          >
                            {serviceInfo.environment}
                          </span>
                        </span>
                      )}
                    </div>

                    <h2 className="text-base font-semibold text-slate-900">{incident.title}</h2>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>
                          {updateCount} {updateCount === 1 ? 'update' : 'updates'}
                        </span>
                      </span>
                      <span>Opened {formatTimestamp(incident.createdAt)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onManageIncident(incident)}
                    className="shrink-0 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    {incident.status === 'Resolved' ? 'View Details' : 'Manage / Resolve'}
                  </button>
                </div>

                {incident.status === 'Resolved' && incident.rootCauseSummary && (
                  <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#16A34A]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Root Cause Summary</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-800">{incident.rootCauseSummary}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
