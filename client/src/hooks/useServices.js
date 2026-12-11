import { useCallback, useEffect, useRef, useState } from 'react';
import * as servicesApi from '../api/servicesApi';

const DEFAULT_SUMMARY = {
  total: 0,
  healthy: 0,
  degraded: 0,
  down: 0,
  unknown: 0,
};

function buildCleanParams(filters) {
  const params = {};
  if (filters.environment) params.environment = filters.environment;
  if (filters.status) params.status = filters.status;
  if (filters.search?.trim()) params.search = filters.search.trim();
  return params;
}

export default function useServices(initialFilters = {}) {
  const [services, setServices] = useState([]);
  const [summary, setSummary] = useState(DEFAULT_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    environment: initialFilters.environment || '',
    status: initialFilters.status || '',
    search: initialFilters.search || '',
  });
  const [pingingIds, setPingingIds] = useState([]);
  const [isPingingAll, setIsPingingAll] = useState(false);

  const filtersRef = useRef(filters);
  const requestSequence = useRef(0);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  const refreshServices = useCallback(async (overrideFilters) => {
    const requestId = ++requestSequence.current;
    const activeFilters = overrideFilters ?? filtersRef.current;
    setLoading(true);
    setError(null);
    try {
      const data = await servicesApi.getServices(buildCleanParams(activeFilters));
      if (requestId === requestSequence.current) {
        setServices(data?.services || []);
        setSummary(data?.summary || DEFAULT_SUMMARY);
      }
      return data;
    } catch (err) {
      if (requestId === requestSequence.current) {
        setError(err.message || 'Failed to load services.');
      }
      return null;
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(
      () => {
        refreshServices(filters);
      },
      filters.search ? 250 : 0
    );
    return () => clearTimeout(timer);
  }, [filters, refreshServices]);

  const createService = useCallback(
    async (payload) => {
      const created = await servicesApi.createService(payload);
      await refreshServices();
      return created;
    },
    [refreshServices]
  );

  const updateService = useCallback(
    async (id, payload) => {
      const updated = await servicesApi.updateService(id, payload);
      await refreshServices();
      return updated;
    },
    [refreshServices]
  );

  const deleteService = useCallback(
    async (id) => {
      const result = await servicesApi.deleteService(id);
      await refreshServices();
      return result;
    },
    [refreshServices]
  );

  const pingService = useCallback(
    async (id) => {
      setPingingIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      try {
        const result = await servicesApi.pingService(id);
        await refreshServices();
        return result;
      } finally {
        setPingingIds((prev) => prev.filter((item) => item !== id));
      }
    },
    [refreshServices]
  );

  const pingAllServices = useCallback(async () => {
    setIsPingingAll(true);
    try {
      const results = await servicesApi.pingAllServices();
      await refreshServices();
      return results;
    } finally {
      setIsPingingAll(false);
    }
  }, [refreshServices]);

  return {
    services,
    summary,
    loading,
    error,
    filters,
    setFilters,
    pingingIds,
    isPingingAll,
    refreshServices,
    createService,
    updateService,
    deleteService,
    pingService,
    pingAllServices,
  };
}
