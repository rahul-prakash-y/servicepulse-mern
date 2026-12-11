import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import Navbar from './components/Navbar';
import ServiceFormModal from './components/ServiceFormModal';
import ServiceDetailModal from './components/ServiceDetailModal';
import IncidentModal from './components/IncidentModal';
import DashboardPage from './pages/DashboardPage';
import IncidentsPage from './pages/IncidentsPage';
import useServices from './hooks/useServices';
import useIncidents from './hooks/useIncidents';

export default function App() {
  const [activeTab, setActiveTab] = useState('services');
  const [toasts, setToasts] = useState([]);

  // Modal states
  const [serviceFormOpen, setServiceFormOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [detailServiceId, setDetailServiceId] = useState(null);
  const [incidentModalState, setIncidentModalState] = useState({
    isOpen: false,
    incident: null,
    defaultServiceId: '',
  });

  const {
    services,
    summary,
    loading: servicesLoading,
    error: servicesError,
    filters: serviceFilters,
    setFilters: setServiceFilters,
    pingingIds,
    isPingingAll,
    createService,
    updateService,
    deleteService,
    pingService,
    pingAllServices,
    refreshServices,
  } = useServices();

  const {
    incidents,
    loading: incidentsLoading,
    error: incidentsError,
    filters: incidentFilters,
    setFilters: setIncidentFilters,
    createIncident,
    addIncidentUpdate,
    resolveIncident,
    refreshIncidents,
  } = useIncidents();

  const [openIncidentsCount, setOpenIncidentsCount] = useState(0);

  useEffect(() => {
    if (!incidentFilters.status && !incidentFilters.severity && !incidentFilters.serviceId) {
      setOpenIncidentsCount(incidents.filter((item) => item.status !== 'Resolved').length);
    }
  }, [incidents, incidentFilters]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const handleOpenCreateService = () => {
    setEditingService(null);
    setServiceFormOpen(true);
  };

  const handleOpenEditService = (service) => {
    setEditingService(service);
    setServiceFormOpen(true);
  };

  const handleSaveService = async (payload) => {
    if (editingService?._id) {
      await updateService(editingService._id, payload);
      addToast(`Updated service "${payload.name}".`);
    } else {
      await createService(payload);
      addToast(`Registered service "${payload.name}".`);
    }
  };

  const handleDeleteService = async (serviceId) => {
    try {
      await deleteService(serviceId);
      await refreshIncidents();
      addToast('Service and linked history deleted.');
    } catch (err) {
      addToast(err.message || 'Failed to delete service.', 'error');
    }
  };

  const handlePingService = async (serviceOrId) => {
    const id = typeof serviceOrId === 'string' ? serviceOrId : serviceOrId._id;
    try {
      const result = await pingService(id);
      const status = result?.service?.status || result?.healthCheck?.status || 'Checked';
      const latency = result?.healthCheck?.responseTimeMs;
      addToast(
        latency !== undefined
          ? `Health check complete: ${status} (${latency} ms).`
          : `Health check complete: ${status}.`,
        status === 'Down' ? 'error' : 'success'
      );
      return result;
    } catch (err) {
      addToast(err.message || 'Health check failed.', 'error');
      throw err;
    }
  };

  const handlePingAll = async () => {
    try {
      const results = await pingAllServices();
      const count = Array.isArray(results) ? results.length : services.length;
      addToast(`Completed health checks for ${count} service${count === 1 ? '' : 's'}.`);
    } catch (err) {
      addToast(err.message || 'Failed to ping all services.', 'error');
    }
  };

  const handleOpenCreateIncident = (service = null) => {
    setIncidentModalState({
      isOpen: true,
      incident: null,
      defaultServiceId: service?._id || '',
    });
  };

  const handleOpenManageIncident = (incident) => {
    setIncidentModalState({
      isOpen: true,
      incident,
      defaultServiceId: '',
    });
  };

  const handleCreateIncident = async (payload) => {
    const created = await createIncident(payload);
    await refreshServices();
    addToast(`Incident "${created.title}" opened.`);
    return created;
  };

  const handleAddIncidentUpdate = async (id, payload) => {
    const updated = await addIncidentUpdate(id, payload);
    addToast('Investigation update posted.');
    return updated;
  };

  const handleResolveIncident = async (id, payload) => {
    const resolved = await resolveIncident(id, payload);
    addToast('Incident resolved.');
    return resolved;
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onRegisterService={handleOpenCreateService}
        openIncidentsCount={openIncidentsCount}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'services' ? (
          <DashboardPage
            services={services}
            summary={summary}
            loading={servicesLoading}
            error={servicesError}
            filters={serviceFilters}
            onFiltersChange={setServiceFilters}
            pingingIds={pingingIds}
            isPingingAll={isPingingAll}
            openIncidentsCount={openIncidentsCount}
            onPingAll={handlePingAll}
            onPingService={handlePingService}
            onViewHistory={(id) => setDetailServiceId(id)}
            onReportIncident={handleOpenCreateIncident}
            onEditService={handleOpenEditService}
            onDeleteService={handleDeleteService}
            onRegisterService={handleOpenCreateService}
          />
        ) : (
          <IncidentsPage
            incidents={incidents}
            loading={incidentsLoading}
            error={incidentsError}
            filters={incidentFilters}
            onFiltersChange={setIncidentFilters}
            onCreateIncident={() => handleOpenCreateIncident(null)}
            onManageIncident={handleOpenManageIncident}
          />
        )}
      </main>

      <ServiceFormModal
        isOpen={serviceFormOpen}
        initialService={editingService}
        onClose={() => {
          setServiceFormOpen(false);
          setEditingService(null);
        }}
        onSubmit={handleSaveService}
      />

      <ServiceDetailModal
        serviceId={detailServiceId}
        isOpen={Boolean(detailServiceId)}
        onClose={() => setDetailServiceId(null)}
        onPingService={handlePingService}
        onReportIncident={handleOpenCreateIncident}
      />

      <IncidentModal
        isOpen={incidentModalState.isOpen}
        incident={incidentModalState.incident}
        services={services}
        defaultServiceId={incidentModalState.defaultServiceId}
        onClose={() =>
          setIncidentModalState({
            isOpen: false,
            incident: null,
            defaultServiceId: '',
          })
        }
        onCreateIncident={handleCreateIncident}
        onAddUpdate={handleAddIncidentUpdate}
        onResolveIncident={handleResolveIncident}
      />

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
        >
          {toasts.map((toast) => {
            const isError = toast.type === 'error';
            return (
              <div
                key={toast.id}
                role="status"
                className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${
                  isError
                    ? 'border-red-200 bg-red-50 text-[#DC2626]'
                    : 'border-emerald-200 bg-white text-slate-900'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {isError ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  )}
                  <span className="font-medium">{toast.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="rounded p-0.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
