import api from './api'

export const documentService = {
  types: () => api.get('/documents/types/').then((r) => r.data),
  summary: () => api.get('/documents/summary/').then((r) => r.data),
  list: (params) => api.get('/documents/list/', { params }).then((r) => r.data),
  get: (id) => api.get(`/documents/${id}/`).then((r) => r.data),
  remove: (id) => api.delete(`/documents/${id}/`),

  upload: (formData, onProgress) =>
    api
      .post('/documents/upload/', formData, {
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded * 100) / e.total) : 0),
      })
      .then((r) => r.data),

  reupload: (id, formData, onProgress) =>
    api
      .post(`/documents/${id}/reupload/`, formData, {
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded * 100) / e.total) : 0),
      })
      .then((r) => r.data),

  // Files are protected, so we download them with the auth header as a Blob
  fileBlob: (id) => api.get(`/documents/${id}/file/`, { responseType: 'blob' }).then((r) => r.data),
}

export const activityService = {
  mine: (params) => api.get('/activity/', { params }).then((r) => r.data),
}
