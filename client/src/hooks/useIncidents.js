import { useCallback, useEffect, useRef, useState } from 'react';
import * as incidentsApi from '../api/incidentsApi';

function buildCleanParams(filters) {
  const params = {};
  if (filters.status) params.status = filters.status;
  if (filters.severity) params.severity = filters.severity;
  if (filters.serviceId) params.serviceId = filters.serviceId;
  return params;
}

export default function useIncidents(initialFilters = {}) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    status: initialFilters.status || '',
    severity: initialFilters.severity || '',
    serviceId: initialFilters.serviceId || '',
  });

  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const refreshIncidents = useCallback(async (overrideFilters) => {
    const activeFilters = overrideFilters ?? filtersRef.current;
    setLoading(true);
    setError(null);
    try {
      const data = await incidentsApi.getIncidents(buildCleanParams(activeFilters));
      setIncidents(Array.isArray(data) ? data : []);
      return data;
    } catch (err) {
      setError(err.message || 'Failed to load incidents.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshIncidents(filters);
  }, [filters, refreshIncidents]);

  const createIncident = useCallback(
    async (payload) => {
      const created = await incidentsApi.createIncident(payload);
      await refreshIncidents();
      return created;
    },
    [refreshIncidents]
  );

  const addIncidentUpdate = useCallback(
    async (id, payload) => {
      const updated = await incidentsApi.addIncidentUpdate(id, payload);
      await refreshIncidents();
      return updated;
    },
    [refreshIncidents]
  );

  const resolveIncident = useCallback(
    async (id, payload) => {
      const resolved = await incidentsApi.resolveIncident(id, payload);
      await refreshIncidents();
      return resolved;
    },
    [refreshIncidents]
  );

  return {
    incidents,
    loading,
    error,
    filters,
    setFilters,
    refreshIncidents,
    createIncident,
    addIncidentUpdate,
    resolveIncident,
  };
}
