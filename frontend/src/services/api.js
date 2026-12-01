import axios from 'axios'

/**
 * Django REST Framework base URL.
 * Set VITE_API_BASE_URL in frontend/.env when the backend runs elsewhere.
 *
 * Security strategy:
 * - The short-lived JWT access token is kept in memory only (never localStorage).
 * - The long-lived refresh token is stored by Django in an httpOnly cookie.
 * - Axios sends cookies with every request and transparently refreshes on 401.
 */
const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
const AUTH_FAILURE_EVENT = 'servana:auth-failure'

let accessToken = null
let refreshPromise = null

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// List screens need the full market view; the API still paginates and caps the
// requested size server-side.
api.interceptors.request.use((config) => {
  if (config.method === 'get' && config.url && !config.url.includes('page_size=')) {
    config.params = { ...(config.params || {}), page_size: 100 }
  }
  return config
})

export function setAccessToken(token) {
  accessToken = token || null
}

export function getAccessToken() {
  return accessToken
}

export function clearAccessToken() {
  accessToken = null
}

export function onAuthFailure(handler) {
  window.addEventListener(AUTH_FAILURE_EVENT, handler)
  return () => window.removeEventListener(AUTH_FAILURE_EVENT, handler)
}

export function notifyAuthFailure() {
  window.dispatchEvent(new CustomEvent(AUTH_FAILURE_EVENT))
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise

  refreshPromise = api
    .post('/accounts/token/refresh/', {}, { _retry: true })
    .then((response) => {
      const token = response.data?.access
      setAccessToken(token)
      return token
    })
    .catch((error) => {
      clearAccessToken()
      notifyAuthFailure()
      throw error
    })
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}

api.interceptors.request.use(
  (config) => {
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      delete config.headers['Content-Type']
    }
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const status = error.response?.status
    const url = originalRequest?.url || ''

    const shouldRefresh =
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !url.includes('/accounts/token/refresh/') &&
      !url.includes('/accounts/login/') &&
      !url.includes('/accounts/register/')

    if (shouldRefresh) {
      originalRequest._retry = true
      try {
        await refreshAccessToken()
        return api(originalRequest)
      } catch (refreshError) {
        return Promise.reject(refreshError)
      }
    }

    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (!data) return error?.message || fallback
  if (typeof data === 'string') return data

  const firstKey = Object.keys(data)[0]
  if (!firstKey) return fallback
  const value = data[firstKey]

  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value[0] || fallback
  if (value && typeof value === 'object') {
    const nestedKey = Object.keys(value)[0]
    const nested = nestedKey ? value[nestedKey] : null
    if (typeof nested === 'string') return nested
    if (Array.isArray(nested)) return nested[0] || fallback
  }

  return fallback
}

export function getApiFieldErrors(error) {
  const data = error?.response?.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}

  const result = {}
  Object.entries(data).forEach(([key, value]) => {
    if (key === 'detail' || key === 'non_field_errors') return

    if (typeof value === 'string') {
      result[key] = value
    } else if (Array.isArray(value)) {
      result[key] = value[0]
    } else if (value && typeof value === 'object') {
      const nestedKey = Object.keys(value)[0]
      const nested = nestedKey ? value[nestedKey] : null
      if (typeof nested === 'string') result[key] = nested
      else if (Array.isArray(nested)) result[key] = nested[0]
    }
  })

  return result
}

function storeAuthResponse(data) {
  setAccessToken(data?.access)
  return data
}

/** DRF paginated list endpoints return { count, next, previous, results }. */
function unwrap(data) {
  return data?.results ?? data ?? []
}

export const authService = {
  login: async (payload) => {
    const { data } = await api.post('/accounts/login/', payload)
    return storeAuthResponse(data)
  },
  registerEmployer: async (payload) => {
    const { data } = await api.post('/accounts/register/employer/', payload)
    return storeAuthResponse(data)
  },
  registerWorker: async (payload) => {
    const { data } = await api.post('/accounts/register/employee/', payload)
    return storeAuthResponse(data)
  },
  logout: async () => {
    try {
      await api.post('/accounts/logout/', {})
    } finally {
      clearAccessToken()
    }
  },
  getProfile: async () => {
    const { data } = await api.get('/accounts/profile/')
    return data
  },
  updateProfile: async (payload) => {
    const { data } = await api.put('/accounts/profile/update/', payload)
    return data
  },
  refresh: refreshAccessToken,
  bootstrap: async () => {
    if (accessToken) return true
    try {
      await refreshAccessToken()
      return true
    } catch {
      return false
    }
  },
  isAuthenticated: () => Boolean(accessToken),
}

export const workerService = {
  list: async (params) => {
    const { data } = await api.get('/accounts/workers/', { params })
    return unwrap(data)
  },
  listPage: async (params) => {
    const { data } = await api.get('/accounts/workers/', { params })
    return data
  },
  detail: async (id) => {
    const { data } = await api.get(`/accounts/workers/${id}/`)
    return data
  },
}

export const categoryService = {
  list: async () => {
    const { data } = await api.get('/services/categories/')
    return unwrap(data)
  },
}

export const dashboardService = {
  employer: async () => {
    const { data } = await api.get('/accounts/employer-dashboard/')
    return data
  },
  employee: async () => {
    const { data } = await api.get('/accounts/employee-dashboard/')
    return data
  },
}

export const jobsService = {
  list: async (params) => {
    const { data } = await api.get('/jobs/jobs/', { params })
    return unwrap(data)
  },
  /** Keeps DRF's count/next/previous so screens can paginate. */
  listPage: async (params) => {
    const { data } = await api.get('/jobs/jobs/', { params })
    return data
  },
  detail: async (id) => {
    const { data } = await api.get(`/jobs/jobs/${id}/`)
    return data
  },
  create: async (payload) => {
    const { data } = await api.post('/jobs/jobs/', payload)
    return data
  },
  update: async (id, payload) => {
    const { data } = await api.patch(`/jobs/jobs/${id}/`, payload)
    return data
  },
  remove: async (id) => {
    await api.delete(`/jobs/jobs/${id}/`)
  },
  setStatus: async (id, status) => {
    const { data } = await api.patch(`/jobs/jobs/${id}/`, { status })
    return data
  },
  applications: async (params) => {
    const { data } = await api.get('/jobs/applications/', { params })
    return unwrap(data)
  },
  apply: async (payload) => {
    // FormData is passed through untouched; the request interceptor removes
    // Content-Type so axios can set the multipart boundary itself.
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData
    const { data } = await api.post('/jobs/applications/', payload, isFormData ? { headers: {} } : undefined)
    return data
  },
  updateApplication: async (id, payload) => {
    const { data } = await api.patch(`/jobs/applications/${id}/`, payload)
    return data
  },
  withdrawApplication: async (id) => {
    await api.delete(`/jobs/applications/${id}/`)
  },
}

export const hiringService = {
  list: async (params) => {
    const { data } = await api.get('/jobs/hiring-requests/', { params })
    return unwrap(data)
  },
  send: async (payload) => {
    const { data } = await api.post('/jobs/hiring-requests/', payload)
    return data
  },
  respond: async (id, payload) => {
    const { data } = await api.patch(`/jobs/hiring-requests/${id}/`, payload)
    return data
  },
  withdraw: async (id) => {
    await api.delete(`/jobs/hiring-requests/${id}/`)
  },
  cancel: async (id) => {
    const { data } = await api.patch(`/jobs/hiring-requests/${id}/`, { status: 'CANCELLED' })
    return data
  },
}

export const savedJobsService = {
  list: async () => {
    const { data } = await api.get('/jobs/saved-jobs/')
    return unwrap(data)
  },
  add: async (job) => {
    const { data } = await api.post('/jobs/saved-jobs/', { job_id: job })
    return data
  },
  remove: async (id) => {
    await api.delete(`/jobs/saved-jobs/${id}/`)
  },
}

export const notificationService = {
  list: async () => {
    const { data } = await api.get('/jobs/notifications/')
    return unwrap(data)
  },
  unreadCount: async () => {
    const { data } = await api.get('/jobs/notifications/unread-count/')
    return data?.unread_count || 0
  },
  markRead: async (id) => {
    const { data } = await api.patch(`/jobs/notifications/${id}/`, { is_read: true })
    return data
  },
  markAllRead: async () => {
    const { data } = await api.post('/jobs/notifications/read-all/', {})
    return data
  },
}

export const serviceService = {
  categories: async () => {
    const { data } = await api.get('/services/categories/')
    return unwrap(data)
  },
  list: async (params) => {
    const { data } = await api.get('/services/listings/', { params })
    return unwrap(data)
  },
  listPage: async (params) => {
    const { data } = await api.get('/services/listings/', { params })
    return data
  },
  detail: async (id) => {
    const { data } = await api.get(`/services/listings/${id}/`)
    return data
  },
  create: async (payload) => {
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData
    const { data } = await api.post(
      '/services/listings/',
      payload,
      isFormData ? { headers: {} } : undefined,
    )
    return data
  },
  update: async (id, payload) => {
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData
    const { data } = await api.patch(
      `/services/listings/${id}/`,
      payload,
      isFormData ? { headers: {} } : undefined,
    )
    return data
  },
  remove: async (id) => {
    await api.delete(`/services/listings/${id}/`)
  },
}

export const bookingService = {
  list: async (params) => {
    const { data } = await api.get('/bookings/', { params })
    return unwrap(data)
  },
  detail: async (id) => {
    const { data } = await api.get(`/bookings/${id}/`)
    return data
  },
  create: async (payload) => {
    const { data } = await api.post('/bookings/', payload)
    return data
  },
  update: async (id, payload) => {
    const { data } = await api.patch(`/bookings/${id}/`, payload)
    return data
  },
  setStatus: async (id, status) => {
    const { data } = await api.post(`/bookings/${id}/status/`, { status })
    return data
  },
  cancel: async (id) => {
    const { data } = await api.post(`/bookings/${id}/cancel/`, {})
    return data
  },
  requestService: async (payload) => {
    const { data } = await api.post('/bookings/service-requests/', payload)
    return data
  },
  reviews: async (params) => {
    const { data } = await api.get('/bookings/reviews/', { params })
    return unwrap(data)
  },
  createReview: async (payload) => {
    const { data } = await api.post('/bookings/reviews/', payload)
    return data
  },
  updateReview: async (id, payload) => {
    const { data } = await api.patch(`/bookings/reviews/${id}/`, payload)
    return data
  },
  removeReview: async (id) => {
    await api.delete(`/bookings/reviews/${id}/`)
  },
}

export const rentalService = {
  list: async (params) => {
    const { data } = await api.get('/rentals/', { params })
    return unwrap(data)
  },
  detail: async (id) => {
    const { data } = await api.get(`/rentals/${id}/`)
    return data
  },
  create: async (payload) => {
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData
    const { data } = await api.post('/rentals/', payload, isFormData ? { headers: {} } : undefined)
    return data
  },
  update: async (id, payload) => {
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData
    const { data } = await api.patch(`/rentals/${id}/`, payload, isFormData ? { headers: {} } : undefined)
    return data
  },
  remove: async (id) => {
    await api.delete(`/rentals/${id}/`)
  },
  requests: async (params) => {
    const { data } = await api.get('/rentals/requests/', { params })
    return unwrap(data)
  },
  createRequest: async (payload) => {
    const { data } = await api.post('/rentals/requests/', payload)
    return data
  },
  updateRequest: async (id, payload) => {
    const { data } = await api.patch(`/rentals/requests/${id}/`, payload)
    return data
  },
  removeRequest: async (id) => {
    await api.delete(`/rentals/requests/${id}/`)
  },
}

export const paymentService = {
  list: async (params) => {
    const { data } = await api.get('/payments/', { params })
    return unwrap(data)
  },
  history: async (params) => {
    const { data } = await api.get('/payments/history/', { params })
    return unwrap(data)
  },
  detail: async (id) => {
    const { data } = await api.get(`/payments/${id}/`)
    return data
  },
  gatewayStatus: async () => {
    const { data } = await api.get('/payments/gateway-status/')
    return data
  },
  createOrder: async (bookingId) => {
    const { data } = await api.post('/payments/orders/', { booking: bookingId })
    return data
  },
  verify: async (payload) => {
    const { data } = await api.post('/payments/verify/', payload)
    return data
  },
  setStatus: async (id, status) => {
    const { data } = await api.post(`/payments/${id}/status/`, { status })
    return data
  },
}

export const messagingService = {
  conversations: async () => {
    const { data } = await api.get('/accounts/conversations/')
    return unwrap(data)
  },
  startConversation: async (userId) => {
    const { data } = await api.post('/accounts/conversations/', { user_id: userId })
    return data
  },
  messages: async (conversationId) => {
    const { data } = await api.get(`/accounts/conversations/${conversationId}/messages/`)
    return unwrap(data)
  },
  send: async (conversationId, body) => {
    const { data } = await api.post(`/accounts/conversations/${conversationId}/messages/`, { body })
    return data
  },
  markRead: async (id) => {
    const { data } = await api.patch(`/accounts/messages/${id}/`, { is_read: true })
    return data
  },
  unreadCount: async () => {
    const { data } = await api.get('/accounts/messages/unread-count/')
    return data?.unread_count || 0
  },
}

export default api
