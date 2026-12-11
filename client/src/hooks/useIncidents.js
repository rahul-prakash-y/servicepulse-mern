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
  const [openIncidentsCount, setOpenIncidentsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    status: initialFilters.status || '',
    severity: initialFilters.severity || '',
    serviceId: initialFilters.serviceId || '',
  });

  const filtersRef = useRef(filters);
  const requestSequence = useRef(0);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  const refreshIncidents = useCallback(async (overrideFilters) => {
    const requestId = ++requestSequence.current;
    const activeFilters = overrideFilters ?? filtersRef.current;
    setLoading(true);
    setError(null);
    try {
      const data = await incidentsApi.getIncidents(buildCleanParams(activeFilters));
      if (requestId === requestSequence.current) {
        setIncidents(Array.isArray(data) ? data : []);
        if (!activeFilters.status && !activeFilters.severity && !activeFilters.serviceId) {
          setOpenIncidentsCount(
            Array.isArray(data)
              ? data.filter((incident) => incident.status !== 'Resolved').length
              : 0
          );
        }
      }
      return data;
    } catch (err) {
      if (requestId === requestSequence.current) {
        setError(err.message || 'Failed to load incidents.');
      }
      return null;
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => refreshIncidents(filters), 0);
    return () => clearTimeout(timer);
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
    openIncidentsCount,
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
