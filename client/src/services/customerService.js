import api from './api';

const customerService = {
  getCustomers: (params) => api.get('/customers', { params }),
  getCustomer: (id) => api.get(`/customers/${id}`),
  createCustomer: (data) => api.post('/customers', data),
  updateCustomer: (id, data) => api.put(`/customers/${id}`, data),
  getPurchases: (id, params) => api.get(`/customers/${id}/purchases`, { params }),
};

export default customerService;
