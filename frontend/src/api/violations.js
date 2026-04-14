import api from './axios';
export const getViolations = (params) => api.get('/violations/', { params });
export const getViolation = (id) => api.get(`/violations/${id}/`);
export const reviewViolation = (id) => api.patch(`/violations/${id}/review/`);
export const getViolationStats = (params) => api.get('/violations/stats/', { params });
