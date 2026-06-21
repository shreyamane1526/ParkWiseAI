import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('parkwise_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('parkwise_token');
      localStorage.removeItem('parkwise_user');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

// ─── Auth ──────────────────────────────────────────────────────
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then(r => r.data),
  signup: (email: string, password: string, name: string, role?: string) =>
    api.post('/auth/signup', { email, password, name, role }).then(r => r.data),
  profile: () => api.get('/auth/profile').then(r => r.data),
  refresh: () => api.post('/auth/refresh').then(r => r.data),
};

// ─── Data ──────────────────────────────────────────────────────
export const dataAPI = {
  overview: () => api.get('/overview').then(r => r.data),
  hotspots: () => api.get('/hotspots').then(r => r.data),
  hotspotById: (id: number) => api.get(`/hotspots/${id}`).then(r => r.data),
  temporal: (junction?: string) => api.get('/temporal', { params: { junction } }).then(r => r.data),
  zones: () => api.get('/zones').then(r => r.data),
  zoneById: (id: number) => api.get(`/zones/${id}`).then(r => r.data),
  emergingHotspots: () => api.get('/emerging-hotspots').then(r => r.data),
  spillover: () => api.get('/spillover').then(r => r.data),
  forecasts: () => api.get('/forecasts').then(r => r.data),
  timeslots: (junction?: string) => api.get('/forecasts/timeslots', { params: junction ? { junction } : {} }).then(r => r.data),
  priorities: () => api.get('/priorities').then(r => r.data),
  routes: () => api.get('/routes').then(r => r.data),
  routesOptimize: () => api.get('/routes/optimize').then(r => r.data),
  alerts: () => api.get('/alerts').then(r => r.data),
  explanations: (zoneId?: number) =>
    api.get('/explanations', { params: zoneId ? { zoneId } : {} }).then(r => r.data),
  simulate: (params: any) => api.post('/simulator', params).then(r => r.data),
  reports: () => api.get('/reports').then(r => r.data),
  reportStats: () => api.get('/reports/stats').then(r => r.data),
  resetDemoData: () => api.post('/demo/reset').then(r => r.data),
  mapData: (layers?: Record<string, boolean>) =>
    api.get('/map/data', { params: layers ? { layers: Object.keys(layers).join(',') } : {} }).then(r => r.data),
  mapHotspots: () => api.get('/map/hotspots').then(r => r.data),
  mapSpillover: () => api.get('/map/spillover').then(r => r.data),
  mapRoutes: () => api.get('/map/routes').then(r => r.data),
  mapForecasts: () => api.get('/map/forecasts').then(r => r.data),
  mapPoliceStations: () => api.get('/map/police-stations').then(r => r.data),
  mapMetroStations: () => api.get('/map/metro-stations').then(r => r.data),
  mapJunctions: () => api.get('/map/junctions').then(r => r.data),
  mapClusters: () => api.get('/map/clusters').then(r => r.data),
  mapFutureRisk: () => api.get('/map/future-risk').then(r => r.data),
  temporalDailySnapshot: (date: string) => api.get('/temporal/daily-snapshot', { params: { date } }).then(r => r.data),
  temporalJunctions: () => api.get('/temporal/junctions').then(r => r.data),
  temporalJunctionHistory: (name: string) => api.get('/temporal/junctions/' + encodeURIComponent(name)).then(r => r.data),
  // Emergency Response Impact
  emergency: () => api.get('/emergency').then(r => r.data),
  emergencyStats: () => api.get('/emergency/stats').then(r => r.data),
  // Future Risk Predictions
  futureRisk: () => api.get('/future-risk').then(r => r.data),
  futureRiskStats: () => api.get('/future-risk/stats').then(r => r.data),
  parkingModelInfo: () => api.get('/parking/model-info').then(r => r.data),
  parkingPredict: (data: any) => api.post('/parking/predict', data).then(r => r.data),
  parkingPriorities: () => api.get('/parking/enforcement-priorities').then(r => r.data),
  parkingAnalytics: () => api.get('/parking/analytics').then(r => r.data),
};

export default api;
