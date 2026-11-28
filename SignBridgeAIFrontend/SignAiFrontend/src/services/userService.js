import { apiRequest } from './apiClient';

export const userService = {
  getProfile() {
    return apiRequest('/api/users/profile', { method: 'GET' });
  },

  updateProfile(payload) {
    return apiRequest('/api/users/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getPreferences() {
    return apiRequest('/api/users/preferences', { method: 'GET' });
  },

  updatePreferences(payload) {
    return apiRequest('/api/users/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};
