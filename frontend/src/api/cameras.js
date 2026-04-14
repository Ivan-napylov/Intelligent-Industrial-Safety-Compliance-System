import api from './axios';
export const getCameras = () => api.get('/cameras/');
export const getCamera = (id) => api.get(`/cameras/${id}/`);
export const createCamera = (data) => api.post('/cameras/', data);
export const updateCamera = (id, data) => api.patch(`/cameras/${id}/`, data);
export const deleteCamera = (id) => api.delete(`/cameras/${id}/`);
export const startDetection = (id) => api.post(`/cameras/${id}/start/`);
export const stopDetection = (id) => api.post(`/cameras/${id}/stop/`);
