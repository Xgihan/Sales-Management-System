import api from './api';

const settingsService = {
  getSettings: () => api.get('/settings'),
  updateSettings: (data) => {
    if (data instanceof FormData) {
      return api.put('/settings', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.put('/settings', data);
  },
};

export default settingsService;
