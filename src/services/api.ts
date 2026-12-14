import axios from 'axios';
import { Capacitor } from '@capacitor/core';

const DEFAULT_PROD_API_URL = 'https://hosttechbackend.vercel.app/api';
const DEPRECATED_BACKEND_HOST = 'pgappbackend.vercel.app';

const resolveConfiguredUrl = (url?: string): string => {
  const trimmed = (url || '').trim();
  if (!trimmed || trimmed.includes(DEPRECATED_BACKEND_HOST)) {
    return '';
  }
  return trimmed;
};

// On native mobile devices (Android / iOS), localhost refers to the phone itself,
// so requests to localhost:5000 will net::ERR_CONNECTION_TIMED_OUT.
// We also ignore any stale pgappbackend.vercel.app env override in production web builds.
const getBaseUrl = () => {
  const prodUrl = resolveConfiguredUrl(import.meta.env.VITE_API_PROD_URL) || DEFAULT_PROD_API_URL;
  if (Capacitor.isNativePlatform()) {
    return prodUrl;
  }

  const configuredWebUrl = resolveConfiguredUrl(import.meta.env.VITE_API_URL);
  if (configuredWebUrl) {
    return configuredWebUrl;
  }

  if (import.meta.env.PROD) {
    return prodUrl;
  }

  return 'http://localhost:5000/api';
};

export const API_BASE_URL = getBaseUrl();
export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

console.info('[HostTech API] Initialized', {
  baseURL: API_BASE_URL,
  platform: Capacitor.getPlatform(),
  isNative: Capacitor.isNativePlatform(),
});

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('pg_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.info('[API Request]', (config.method || 'GET').toUpperCase(), `${API_BASE_URL}${config.url || ''}`);
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const serverError = error?.response?.data?.error;
    console.error('[API Error]', {
      url: `${API_BASE_URL}${error?.config?.url || ''}`,
      status: status || 'NO_RESPONSE',
      code: error?.code || null,
      message: serverError || error?.message || 'Unknown network error',
    });

    if (status === 401) {
      // Clear token if invalid or expired
      localStorage.removeItem('pg_auth_token');
      localStorage.removeItem('pg_user_data');
    }
    return Promise.reject(error);
  }
);

export default apiClient;
