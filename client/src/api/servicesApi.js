import apiClient from './client';

export function getServices(params = {}) {
  return apiClient.get('/services', { params });
}

export function getServiceById(id) {
  return apiClient.get(`/services/${id}`);
}

export function createService(payload) {
  return apiClient.post('/services', payload);
}

export function updateService(id, payload) {
  return apiClient.put(`/services/${id}`, payload);
}

export function deleteService(id) {
  return apiClient.delete(`/services/${id}`);
}

export function pingService(id) {
  return apiClient.post(`/services/${id}/ping`);
}

export function pingAllServices() {
  return apiClient.post('/services/ping-all');
}
