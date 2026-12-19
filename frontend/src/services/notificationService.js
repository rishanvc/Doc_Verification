import api from './api'

export const notificationService = {
  list: (params) => api.get('/notifications/', { params }).then((r) => r.data),
  unreadCount: () => api.get('/notifications/unread-count/').then((r) => r.data.unread),
  markRead: (id) => api.post(`/notifications/${id}/read/`),
  markAllRead: () => api.post('/notifications/read-all/'),
  clearRead: () => api.delete('/notifications/clear/'),
}
