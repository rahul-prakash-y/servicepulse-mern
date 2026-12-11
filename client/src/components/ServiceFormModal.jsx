import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';

const ENVIRONMENTS = ['production', 'staging', 'development'];

const INITIAL_FORM = {
  name: '',
  url: '',
  environment: 'production',
  owner: '',
  latencyThresholdMs: 800,
};

function validateForm(values) {
  if (!values.name.trim()) {
    return 'Service name is required.';
  }
  if (!values.url.trim()) {
    return 'Health-check URL is required.';
  }
  try {
    const parsed = new URL(values.url.trim());
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return 'URL must start with http:// or https://.';
    }
  } catch {
    return 'Please enter a valid HTTP or HTTPS URL.';
  }
  if (!values.owner.trim()) {
    return 'Owner or team name is required.';
  }
  const threshold = Number(values.latencyThresholdMs);
  if (!Number.isFinite(threshold) || threshold < 50 || threshold > 30000) {
    return 'Latency threshold must be a number between 50 and 30000 ms.';
  }
  return null;
}

export default function ServiceFormModal({ isOpen, initialService = null, onClose, onSubmit }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(initialService?._id);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialService) {
      setForm({
        name: initialService.name || '',
        url: initialService.url || '',
        environment: initialService.environment || 'production',
        owner: initialService.owner || '',
        latencyThresholdMs: initialService.latencyThresholdMs ?? 800,
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [isOpen, initialService]);

  if (!isOpen) return null;

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (error) setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationError = validateForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        name: form.name.trim(),
        url: form.url.trim(),
        environment: form.environment,
        owner: form.owner.trim(),
        latencyThresholdMs: Number(form.latencyThresholdMs),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to save service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-form-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <h2 id="service-form-title" className="text-lg font-semibold text-slate-900">
            {isEditing ? 'Edit Service' : 'Register Service'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="service-name" className="mb-1.5 block text-sm font-medium text-slate-700">
              Service Name
            </label>
            <input
              id="service-name"
              type="text"
              value={form.name}
              onChange={handleChange('name')}
              placeholder="e.g. Payments Gateway API"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
            />
          </div>

          <div>
            <label htmlFor="service-url" className="mb-1.5 block text-sm font-medium text-slate-700">
              Health-Check URL
            </label>
            <input
              id="service-url"
              type="url"
              value={form.url}
              onChange={handleChange('url')}
              placeholder="https://api.example.com/health"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="service-environment" className="mb-1.5 block text-sm font-medium text-slate-700">
                Environment
              </label>
              <select
                id="service-environment"
                value={form.environment}
                onChange={handleChange('environment')}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
              >
                {ENVIRONMENTS.map((env) => (
                  <option key={env} value={env}>
                    {env.charAt(0).toUpperCase() + env.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="service-threshold" className="mb-1.5 block text-sm font-medium text-slate-700">
                Latency Threshold (ms)
              </label>
              <input
                id="service-threshold"
                type="number"
                min={50}
                max={30000}
                value={form.latencyThresholdMs}
                onChange={handleChange('latencyThresholdMs')}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="service-owner" className="mb-1.5 block text-sm font-medium text-slate-700">
              Owner / Team
            </label>
            <input
              id="service-owner"
              type="text"
              value={form.owner}
              onChange={handleChange('owner')}
              placeholder="e.g. Platform Core"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1A73E8] focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1A73E8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1557B0] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isEditing ? 'Save Changes' : 'Register Service'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
