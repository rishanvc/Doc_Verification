import axios from 'axios'
import { tokenStorage } from '../utils/tokenStorage'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const api = axios.create({ baseURL: API_URL })

// 1) Attach the access token to every request
api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 2) When the access token expires (401), get a new one with the refresh token
//    and retry the original request once. Parallel requests share one refresh call.
let refreshPromise = null

async function refreshAccessToken() {
  const refresh = tokenStorage.getRefresh()
  if (!refresh) throw new Error('No refresh token')
  const { data } = await axios.post(`${API_URL}/auth/token/refresh/`, { refresh })
  tokenStorage.set(data) // { access, refresh } (refresh rotates)
  return data.access
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const isAuthCall = original?.url?.includes('/auth/token/refresh/') || original?.url?.includes('/login/')

    if (error.response?.status === 401 && !original._retry && !isAuthCall && tokenStorage.getRefresh()) {
      original._retry = true
      try {
        refreshPromise = refreshPromise || refreshAccessToken().finally(() => (refreshPromise = null))
        const access = await refreshPromise
        original.headers.Authorization = `Bearer ${access}`
        return api(original)
      } catch {
        tokenStorage.clear()
        window.dispatchEvent(new Event('auth:logout')) // AuthContext listens and resets the user
      }
    }
    return Promise.reject(error)
  },
)

export default api
