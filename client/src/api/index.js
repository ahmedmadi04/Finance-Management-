import api from './axios'

export const authApi = {
  register: (data)  => api.post('/auth/register', data),
  login:    (data)  => api.post('/auth/login', data),
  refresh:  ()      => api.post('/auth/refresh'),
  logout:   ()      => api.post('/auth/logout'),
}

export const usersApi = {
  me:         ()     => api.get('/users/me'),
  updateMe:   (data) => api.patch('/users/me', data),
  list:       (p)    => api.get('/users', { params: p }),
  assignRole: (id, role) => api.patch(`/users/${id}/role`, { role }),
  toggle:     (id, is_active) => api.patch(`/users/${id}/toggle`, { is_active }),
}

export const walletsApi = {
  me:           ()     => api.get('/wallets/me'),
  deposit:      (data) => api.post('/wallets/deposit', data),
  transactions: (p)    => api.get('/wallets/transactions', { params: p }),
}

export const transactionsApi = {
  transfer: (data) => api.post('/transactions/transfer', data),
  pay:      (data) => api.post('/transactions/pay', data),
  getOne:   (id)   => api.get(`/transactions/${id}`),
}

export const servicesApi = {
  list:   (p)    => api.get('/services', { params: p }),
  getOne: (id)   => api.get(`/services/${id}`),
  create: (data) => api.post('/services', data),
  update: (id, data) => api.patch(`/services/${id}`, data),
  remove: (id)   => api.delete(`/services/${id}`),
}

export const ordersApi = {
  list:         (p)    => api.get('/orders', { params: p }),
  getOne:       (id)   => api.get(`/orders/${id}`),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }),
}

export const notificationsApi = {
  list:        (p)  => api.get('/notifications', { params: p }),
  unreadCount: ()   => api.get('/notifications/unread-count'),
  markRead:    (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: ()   => api.patch('/notifications/read-all'),
}

export const subscriptionsApi = {
  plans:   ()    => api.get('/subscriptions/plans'),
  me:      ()    => api.get('/subscriptions/me'),
  subscribe: (plan_id) => api.post('/subscriptions/subscribe', { plan_id }),
}
