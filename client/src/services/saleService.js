import api from './api';

const saleService = {
  getSales: (params) => api.get('/sales', { params }),
  getSale: (id) => api.get(`/sales/${id}`),
  createSale: (data) => api.post('/sales', data),
  cancelSale: (id, data) => api.post(`/sales/${id}/cancel`, data),
  processRefund: (id, data) => api.post(`/sales/${id}/refunds`, data),
  getInvoice: (id) => api.get(`/sales/${id}/invoice`),
};

export default saleService;
