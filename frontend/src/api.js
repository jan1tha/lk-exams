import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.reload();
    }
    return Promise.reject(err);
  }
);

export default api;

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
};

export const categoriesAPI = {
  list: () => api.get('/categories'),
  get: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
};

export const examsAPI = {
  list: (params) => api.get('/exams', { params }),
  get: (id) => api.get(`/exams/${id}`),
  create: (data) => api.post('/exams', data),
  update: (id, data) => api.put(`/exams/${id}`, data),
  delete: (id) => api.delete(`/exams/${id}`),
  getQuestions: (id) => api.get(`/exams/${id}/questions`),
  addQuestion: (id, data) => api.post(`/exams/${id}/questions`, data),
  removeQuestion: (examId, qid) => api.delete(`/exams/${examId}/questions/${qid}`),
};

export const questionsAPI = {
  list: (params) => api.get('/questions', { params }),
  get: (id) => api.get(`/questions/${id}`),
  create: (data) => api.post('/questions', data),
  update: (id, data) => api.put(`/questions/${id}`, data),
  delete: (id) => api.delete(`/questions/${id}`),
};

export const clustersAPI = {
  list: () => api.get('/clusters'),
  get: (id) => api.get(`/clusters/${id}`),
  create: (data) => api.post('/clusters', data),
  update: (id, data) => api.put(`/clusters/${id}`, data),
  delete: (id) => api.delete(`/clusters/${id}`),
};

export const studentsAPI = {
  list: (params) => api.get('/students', { params }),
  get: (id) => api.get(`/students/${id}`),
  create: (data) => api.post('/students', data),
  update: (id, data) => api.put(`/students/${id}`, data),
  delete: (id) => api.delete(`/students/${id}`),
};

export const attemptsAPI = {
  list: (params) => api.get('/attempts', { params }),
  get: (id) => api.get(`/attempts/${id}`),
  // start accepts an object { exam_id } or a raw examId string/number
  start: (data) => api.post('/attempts', typeof data === 'object' ? data : { exam_id: data }),
  // submit accepts (id, payload) where payload = { answers, time_taken_seconds? }
  submit: (id, payload) => api.put(`/attempts/${id}/submit`, payload),
};

export const resultsAPI = {
  list: (params) => api.get('/results', { params }),
  get: (id) => api.get(`/results/${id}`),
  stats: () => api.get('/results/stats'),
  leaderboard: () => api.get('/results/leaderboard'),
};
