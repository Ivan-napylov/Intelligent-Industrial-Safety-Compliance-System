import api from './axios';
export const getMe = () => api.get('/auth/me/');
export const register = (data) => api.post('/auth/register/', data);
export const login = (data) => api.post('/auth/login/', data);
export const logout = (refresh) => api.post('/auth/logout/', { refresh });
