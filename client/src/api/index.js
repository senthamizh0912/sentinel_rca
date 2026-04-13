import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Apps
export const getApps = () => api.get('/apps').then(r => r.data);
export const createApp = (data) => api.post('/apps', data).then(r => r.data);
export const deleteApp = (id) => api.delete(`/apps/${id}`).then(r => r.data);

// Status & Logs
export const getStatus = (appId) => api.get(`/status/${appId}`).then(r => r.data);
export const getLogs = (appId, params = {}) =>
  api.get(`/logs/${appId}`, { params }).then(r => r.data);

// RCA
export const getRCAHistory = (appId, limit = 20) =>
  api.get(`/rca/${appId}`, { params: { limit } }).then(r => r.data);
export const triggerAnalysis = (appId) =>
  api.post('/analyze', { app_id: appId }).then(r => r.data);

// Alerts
export const getAlerts = (params = {}) => api.get('/alerts', { params }).then(r => r.data);
export const resolveAlert = (id) => api.patch(`/alerts/${id}/resolve`).then(r => r.data);
