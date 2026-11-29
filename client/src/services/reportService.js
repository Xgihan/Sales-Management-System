import api from './api';

const reportService = {
  getSalesReport: (params) => api.get('/reports/sales', { params }),
  getInventoryReport: () => api.get('/reports/inventory'),
  getProfitReport: (params) => api.get('/reports/profit', { params }),
};

export default reportService;
