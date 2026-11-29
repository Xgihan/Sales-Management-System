import api from './api';

const dashboardService = {
  getSummary: (params) => api.get('/dashboard/summary', { params }),
  getSalesChart: (params) => api.get('/dashboard/sales-chart', { params }),
  getTopProducts: (params) => api.get('/dashboard/top-products', { params }),
};

export default dashboardService;
