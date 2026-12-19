import api from './api'

export const authService = {
  register: (data) => api.post('/auth/register/', data).then((r) => r.data),
  verifyEmail: (email, otp) => api.post('/auth/verify-email/', { email, otp }).then((r) => r.data),
  resendOtp: (email) => api.post('/auth/resend-otp/', { email }).then((r) => r.data),
  login: (email, password) => api.post('/auth/login/', { email, password }).then((r) => r.data),
  adminLogin: (email, password) => api.post('/auth/admin/login/', { email, password }).then((r) => r.data),
  logout: (refresh) => api.post('/auth/logout/', { refresh }),
  me: () => api.get('/auth/me/').then((r) => r.data),
  updateProfile: (formData) => api.patch('/auth/me/', formData).then((r) => r.data),
  changePassword: (data) => api.post('/auth/change-password/', data).then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password/', { email }).then((r) => r.data),
  resetPassword: (data) => api.post('/auth/reset-password/', data).then((r) => r.data),
}
