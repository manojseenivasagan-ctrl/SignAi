import { apiRequest } from './apiClient';

export const authService = {
  signup(payload) {
    return apiRequest('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload) {
    return apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  me(config = {}) {
    return apiRequest('/api/auth/me', { method: 'GET' }, config);
  },

  session() {
    return apiRequest('/api/auth/session', { method: 'GET' }, { skipAuthRefresh: true });
  },

  refresh() {
    return apiRequest('/api/auth/refresh', { method: 'POST' }, { skipAuthRefresh: true });
  },

  logout() {
    return apiRequest('/api/auth/logout', { method: 'POST' }, { skipAuthRefresh: true });
  },

  logoutAll() {
    return apiRequest('/api/auth/logout-all', { method: 'POST' });
  },

  verifyEmail(token) {
    return apiRequest('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  forgotPassword(email) {
    return apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  resetPassword(payload) {
    return apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
