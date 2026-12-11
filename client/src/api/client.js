import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function toApiError(apiError, fallbackMessage, status) {
  const message = apiError?.message || fallbackMessage || 'An unexpected error occurred.';
  const err = new Error(message);
  if (apiError?.code) err.code = apiError.code;
  if (apiError?.details !== undefined) err.details = apiError.details;
  if (status) err.status = status;
  return err;
}

const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.response.use(
  (response) => {
    const payload = response.data;
    if (payload && typeof payload === 'object' && 'success' in payload) {
      if (payload.success) {
        return payload.data;
      }
      return Promise.reject(toApiError(payload.error, 'Request failed.', response.status));
    }
    return payload;
  },
  (error) => {
    const apiError = error.response?.data?.error;
    return Promise.reject(toApiError(apiError, error.message, error.response?.status));
  }
);

export default apiClient;
