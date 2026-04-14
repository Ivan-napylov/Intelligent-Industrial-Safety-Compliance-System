import api from './axios';
export const getReports = () => api.get('/reports/');
export const generateReport = (data) => api.post('/reports/generate/', data);
export const downloadReport = (id) => api.get(`/reports/${id}/download/`, { responseType: 'blob' });
