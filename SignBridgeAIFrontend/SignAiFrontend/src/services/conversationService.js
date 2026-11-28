import { apiRequest } from './apiClient';

export const conversationService = {
  list() {
    return apiRequest('/api/conversations', { method: 'GET' });
  },

  create(payload) {
    return apiRequest('/api/conversations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getById(id) {
    return apiRequest(`/api/conversations/${id}`, { method: 'GET' });
  },

  remove(id) {
    return apiRequest(`/api/conversations/${id}`, { method: 'DELETE' });
  },

  clearAll() {
    return apiRequest('/api/conversations', { method: 'DELETE' });
  },
};
