import { useState } from 'react';
import {
  Activity,
  Check,
  Clock,
  Edit2,
  History,
  Loader2,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { ENVIRONMENT_STYLES, formatRelativeTime } from '../utils/formatters';
import StatusBadge from './StatusBadge';

export default function ServiceCard({
  service,
  isPinging = false,
  onPing,
  onViewHistory,
  onReportIncident,
  onEdit,
  onDelete,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(service._id);
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <article className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xs transition-shadow hover:shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-slate-900">{service.name}</h3>
            <p className="mt-1 truncate font-mono text-xs text-slate-500" title={service.url}>
              {service.url}
            </p>
          </div>
          <StatusBadge status={service.status} className="shrink-0" />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
              ENVIRONMENT_STYLES[service.environment] || ENVIRONMENT_STYLES.development
            }`}
          >
            {service.environment}
          </span>
          <span className="text-xs text-slate-500">
            Owner: <span className="font-medium text-slate-700">{service.owner}</span>
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs">
          <div>
            <dt className="text-slate-500">Last Latency</dt>
            <dd className="mt-0.5 font-mono font-semibold text-slate-900">
              {service.lastLatencyMs !== null && service.lastLatencyMs !== undefined
                ? `${service.lastLatencyMs} ms`
                : '—'}
              <span className="ml-1 font-normal text-slate-400">
                / {service.latencyThresholdMs} ms
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Last Checked</dt>
            <dd className="mt-0.5 inline-flex items-center gap-1 font-medium text-slate-700">
              <Clock className="h-3 w-3 text-slate-400" />
              <span>{formatRelativeTime(service.lastCheckedAt)}</span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPing(service)}
            disabled={isPinging}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-60"
          >
            {isPinging ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Activity className="h-3.5 w-3.5" />
            )}
            <span>{isPinging ? 'Pinging...' : 'Ping'}</span>
          </button>

          <button
            type="button"
            onClick={() => onViewHistory(service._id)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <History className="h-3.5 w-3.5 text-slate-500" />
            <span>History</span>
          </button>

          <button
            type="button"
            onClick={() => onReportIncident(service)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            title="Report Incident"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-[#DC2626]" />
            <span>Incident</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          {confirmingDelete ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                aria-label={`Confirm delete ${service.name}`}
                className="inline-flex items-center gap-1 rounded-md bg-[#DC2626] px-2 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Check className="h-3 w-3" />
                )}
                <span>Delete</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
                aria-label="Cancel delete"
                className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-white p-1 text-slate-500 hover:bg-slate-50"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onEdit(service)}
                aria-label={`Edit ${service.name}`}
                title="Edit service"
                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                aria-label={`Delete ${service.name}`}
                title="Delete service"
                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-[#DC2626]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
