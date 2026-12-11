import apiClient from './client';

export function getIncidents(params = {}) {
  return apiClient.get('/incidents', { params });
}

export function createIncident(payload) {
  return apiClient.post('/incidents', payload);
}

export function addIncidentUpdate(id, payload) {
  return apiClient.post(`/incidents/${id}/updates`, payload);
}

export function resolveIncident(id, payload) {
  return apiClient.patch(`/incidents/${id}/resolve`, payload);
}
