import api from './api';

const categoryService = {
  getCategories: (params) => api.get('/categories', { params }),
  createCategory: (data) => api.post('/categories', data),
  updateCategory: (id, data) => api.put(`/categories/${id}`, data),
  toggleStatus: (id) => api.patch(`/categories/${id}/status`),
};

export default categoryService;
