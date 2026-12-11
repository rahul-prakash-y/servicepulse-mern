import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, AlertCircle, Clock, ExternalLink, Loader2, ShieldAlert, X } from 'lucide-react';
import { getServiceById } from '../api/servicesApi';
import { ENVIRONMENT_STYLES, formatRelativeTime, formatTimestamp } from '../utils/formatters';
import StatusBadge from './StatusBadge';

export default function ServiceDetailModal({
  serviceId,
  isOpen,
  onClose,
  onPingService,
  onReportIncident,
}) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [error, setError] = useState(null);
  const requestSequence = useRef(0);

  const loadDetail = useCallback(async () => {
    if (!serviceId) return;
    const requestId = ++requestSequence.current;
    try {
      const data = await getServiceById(serviceId);
      if (requestId === requestSequence.current) {
        setDetail(data);
      }
    } catch (err) {
      if (requestId === requestSequence.current) {
        setError(err.message || 'Failed to load service details.');
      }
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
      }
    }
  }, [serviceId]);

  useEffect(() => {
    let timer;
    if (isOpen && serviceId) {
      timer = setTimeout(() => loadDetail(), 0);
    }
    return () => {
      clearTimeout(timer);
      requestSequence.current += 1;
    };
  }, [isOpen, serviceId, loadDetail]);

  if (!isOpen) return null;

  const service = detail?.service;
  const healthChecks = detail?.healthChecks || [];
  const incidents = detail?.incidents || [];

  const handleRunPing = async () => {
    if (!service?._id) return;
    setPinging(true);
    setError(null);
    try {
      await onPingService?.(service._id);
      await loadDetail();
    } catch (err) {
      setError(err.message || 'Health check failed.');
    } finally {
      setPinging(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-detail-title"
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[#E2E8F0] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="min-w-0">
            <h2 id="service-detail-title" className="truncate text-lg font-semibold text-slate-900">
              {service?.name || 'Service Details'}
            </h2>
            {service && (
              <p className="mt-0.5 truncate font-mono text-xs text-slate-500">{service.url}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && !service ? (
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : service ? (
            <>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={service.status} />
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                        ENVIRONMENT_STYLES[service.environment] || ENVIRONMENT_STYLES.development
                      }`}
                    >
                      {service.environment}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {onReportIncident && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onReportIncident(service);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        <ShieldAlert className="h-3.5 w-3.5 text-[#DC2626]" />
                        <span>Report Incident</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleRunPing}
                      disabled={pinging}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-60"
                    >
                      {pinging ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Activity className="h-3.5 w-3.5" />
                      )}
                      <span>{pinging ? 'Checking...' : 'Run Health Check Now'}</span>
                    </button>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <dt className="text-slate-500">Owner</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">{service.owner}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Threshold</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                      {service.latencyThresholdMs} ms
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Last Latency</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                      {service.lastLatencyMs !== null && service.lastLatencyMs !== undefined
                        ? `${service.lastLatencyMs} ms`
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Last Checked</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {formatRelativeTime(service.lastCheckedAt)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex items-center gap-1.5 border-t border-[#E2E8F0] pt-3 text-xs text-slate-500">
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  <a
                    href={service.url}
                    target="_blank"
                    rel="noreferrer"
                    className="truncate font-mono text-[#1A73E8] hover:underline"
                  >
                    {service.url}
                  </a>
                </div>
              </div>

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Recent Health Checks</h3>
                  <span className="text-xs text-slate-500">Latest {healthChecks.length} checks</span>
                </div>
                {healthChecks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E2E8F0] p-6 text-center text-sm text-slate-500">
                    No health checks recorded yet. Click &ldquo;Run Health Check Now&rdquo; to probe this service.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
                    {healthChecks.map((check) => (
                      <li key={check._id} className="space-y-1 px-4 py-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <StatusBadge status={check.status} />
                            <span className="font-mono text-xs font-semibold text-slate-700">
                              {check.statusCode ? `HTTP ${check.statusCode}` : 'NO_RESPONSE'}
                            </span>
                            <span className="font-mono text-xs text-slate-600">
                              {check.responseTimeMs} ms
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <Clock className="h-3.5 w-3.5" />
                            {formatTimestamp(check.checkedAt)}
                          </span>
                        </div>
                        {check.errorMessage && (
                          <p className="font-mono text-xs text-[#DC2626]">{check.errorMessage}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Linked Incidents</h3>
                  <span className="text-xs text-slate-500">{incidents.length} total</span>
                </div>
                {incidents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E2E8F0] p-5 text-center text-sm text-slate-500">
                    No incidents reported for this service.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {incidents.map((incident) => (
                      <li
                        key={incident._id}
                        className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium text-slate-900">{incident.title}</p>
                          <div className="flex items-center gap-1.5">
                            <StatusBadge status={incident.severity} />
                            <StatusBadge status={incident.status} />
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Opened {formatTimestamp(incident.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
