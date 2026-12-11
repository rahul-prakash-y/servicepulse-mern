import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Loader2, X } from 'lucide-react';
import { formatTimestamp } from '../utils/formatters';
import StatusBadge from './StatusBadge';

const SEVERITIES = ['SEV-1', 'SEV-2', 'SEV-3'];

export default function IncidentModal({
  isOpen,
  incident = null,
  services = [],
  defaultServiceId = '',
  onClose,
  onCreateIncident,
  onAddUpdate,
  onResolveIncident,
}) {
  // Create mode state
  const [serviceId, setServiceId] = useState('');
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState('SEV-2');
  const [note, setNote] = useState('');

  // Triage & Resolve mode state
  const [activeIncident, setActiveIncident] = useState(null);
  const [updateMessage, setUpdateMessage] = useState('');
  const [nextStatus, setNextStatus] = useState('Investigating');
  const [rootCauseSummary, setRootCauseSummary] = useState('');

  const [error, setError] = useState(null);
  const [submittingUpdate, setSubmittingUpdate] = useState(false);
  const [submittingResolve, setSubmittingResolve] = useState(false);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  const currentIncident = activeIncident || incident;
  const isTriageMode = Boolean(currentIncident?._id);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (incident) {
      setActiveIncident(incident);
      setNextStatus(incident.status === 'Open' ? 'Investigating' : incident.status);
      setUpdateMessage('');
      setRootCauseSummary(incident.rootCauseSummary || '');
    } else {
      setActiveIncident(null);
      setServiceId(defaultServiceId || services[0]?._id || '');
      setTitle('');
      setSeverity('SEV-2');
      setNote('');
    }
  }, [isOpen, incident, defaultServiceId, services]);

  if (!isOpen) return null;

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!serviceId) {
      setError('Please select an affected service.');
      return;
    }
    if (!title.trim()) {
      setError('Incident title is required.');
      return;
    }

    setSubmittingCreate(true);
    setError(null);
    try {
      await onCreateIncident({
        serviceId,
        title: title.trim(),
        severity,
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create incident.');
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handlePostUpdate = async (event) => {
    event.preventDefault();
    if (!updateMessage.trim()) {
      setError('Update message is required.');
      return;
    }

    setSubmittingUpdate(true);
    setError(null);
    try {
      const updated = await onAddUpdate(currentIncident._id, {
        message: updateMessage.trim(),
        status: nextStatus,
      });
      setActiveIncident((prev) => {
        const base = prev || currentIncident;
        return {
          ...base,
          ...updated,
          serviceId: base.serviceId,
        };
      });
      setUpdateMessage('');
    } catch (err) {
      setError(err.message || 'Failed to post update.');
    } finally {
      setSubmittingUpdate(false);
    }
  };

  const handleResolve = async (event) => {
    event.preventDefault();
    if (!rootCauseSummary.trim()) {
      setError('A non-empty root-cause summary is required to resolve an incident.');
      return;
    }

    setSubmittingResolve(true);
    setError(null);
    try {
      const resolved = await onResolveIncident(currentIncident._id, {
        rootCauseSummary: rootCauseSummary.trim(),
      });
      setActiveIncident((prev) => {
        const base = prev || currentIncident;
        return {
          ...base,
          ...resolved,
          serviceId: base.serviceId,
        };
      });
    } catch (err) {
      setError(err.message || 'Failed to resolve incident.');
    } finally {
      setSubmittingResolve(false);
    }
  };

  const isResolved = currentIncident?.status === 'Resolved';
  const linkedServiceName =
    currentIncident?.serviceId?.name ||
    services.find((svc) => svc._id === currentIncident?.serviceId)?.name ||
    'Unknown service';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="incident-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="min-w-0">
            <h2 id="incident-modal-title" className="truncate text-lg font-semibold text-slate-900">
              {isTriageMode ? currentIncident.title : 'Report New Incident'}
            </h2>
            {isTriageMode && (
              <p className="mt-0.5 text-xs text-slate-500">
                Service: <span className="font-semibold text-slate-700">{linkedServiceName}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!isTriageMode ? (
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label htmlFor="incident-service" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Affected Service
                </label>
                <select
                  id="incident-service"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                >
                  <option value="" disabled>
                    Select a service...
                  </option>
                  {services.map((svc) => (
                    <option key={svc._id} value={svc._id}>
                      {svc.name} ({svc.environment})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="incident-title" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Incident Title
                  </label>
                  <input
                    id="incident-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Elevated p95 latency on checkout endpoint"
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                  />
                </div>

                <div>
                  <label htmlFor="incident-severity" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Severity
                  </label>
                  <select
                    id="incident-severity"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                  >
                    {SEVERITIES.map((sev) => (
                      <option key={sev} value={sev}>
                        {sev}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="incident-note" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Initial Investigation Note
                </label>
                <textarea
                  id="incident-note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Describe symptoms, error codes, or initial observations..."
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submittingCreate}
                  className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCreate}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1557B0] disabled:opacity-60"
                >
                  {submittingCreate && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Create Incident</span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={currentIncident.severity} />
                <StatusBadge status={currentIncident.status} />
                <span className="text-xs text-slate-500">
                  Opened {formatTimestamp(currentIncident.createdAt)}
                </span>
              </div>

              <section>
                <h3 className="mb-2.5 text-sm font-semibold text-slate-900">Investigation Timeline</h3>
                <ol className="space-y-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  {(currentIncident.updates || []).map((entry, idx) => (
                    <li
                      key={entry._id || idx}
                      className="rounded-lg border border-[#E2E8F0] bg-white p-3 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge status={entry.statusSnapshot} />
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="h-3.5 w-3.5" />
                          {formatTimestamp(entry.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-slate-800">{entry.message}</p>
                    </li>
                  ))}
                </ol>
              </section>

              {isResolved ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#16A34A]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Resolved ({formatTimestamp(currentIncident.resolvedAt)})</span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-800">{currentIncident.rootCauseSummary}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4">
                  <form onSubmit={handlePostUpdate} className="space-y-3 rounded-xl border border-[#E2E8F0] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">Add Triage Update</h3>
                      <div className="flex items-center gap-2">
                        <label htmlFor="triage-status" className="text-xs font-medium text-slate-600">
                          Status:
                        </label>
                        <select
                          id="triage-status"
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value)}
                          className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-[#1A73E8] focus:outline-none"
                        >
                          <option value="Open">Open</option>
                          <option value="Investigating">Investigating</option>
                        </select>
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={updateMessage}
                      onChange={(e) => setUpdateMessage(e.target.value)}
                      placeholder="Post investigation findings or mitigation steps..."
                      className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingUpdate}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A73E8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1557B0] disabled:opacity-60"
                      >
                        {submittingUpdate && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>Post Update</span>
                      </button>
                    </div>
                  </form>

                  <form
                    onSubmit={handleResolve}
                    className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4"
                  >
                    <h3 className="text-sm font-semibold text-slate-900">Resolve Incident</h3>
                    <div>
                      <label htmlFor="root-cause-summary" className="mb-1 block text-xs font-medium text-slate-600">
                        Root-Cause Summary (required)
                      </label>
                      <textarea
                        id="root-cause-summary"
                        rows={2}
                        value={rootCauseSummary}
                        onChange={(e) => setRootCauseSummary(e.target.value)}
                        placeholder="Summarize the root cause and final resolution..."
                        className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#16A34A]/20"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingResolve}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {submittingResolve && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>Resolve Incident</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
