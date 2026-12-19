import api from './api'

export const adminService = {
  dashboard: () => api.get('/admin/dashboard/').then((r) => r.data),

  documents: (params) => api.get('/admin/documents/', { params }).then((r) => r.data),
  document: (id) => api.get(`/admin/documents/${id}/`).then((r) => r.data),
  review: (id, data) => api.post(`/admin/documents/${id}/review/`, data).then((r) => r.data),
  saveNotes: (id, verification_notes) =>
    api.patch(`/admin/documents/${id}/notes/`, { verification_notes }).then((r) => r.data),
  rerunOcr: (id) => api.post(`/admin/documents/${id}/rerun-ocr/`).then((r) => r.data),

  users: (params) => api.get('/admin/users/', { params }).then((r) => r.data),
  setUserActive: (id, is_active) => api.patch(`/admin/users/${id}/status/`, { is_active }).then((r) => r.data),

  activityLogs: (params) => api.get('/admin/activity-logs/', { params }).then((r) => r.data),
  activityActions: () => api.get('/admin/activity-logs/actions/').then((r) => r.data),
}
