import api from './api';

const inventoryService = {
  getInventory: (params) => api.get('/inventory', { params }),
  stockIn: (data) => api.post('/inventory/stock-in', data),
  adjustStock: (data) => api.post('/inventory/adjust', data),
  getMovements: (params) => api.get('/inventory/movements', { params }),
};

export default inventoryService;
