import api from './api'
import { useAuthStore } from '../stores/auth'

let refreshPromise = null

export default function setupInterceptors(pinia) {

  const authStore = useAuthStore(pinia)

  // Attach the access token to outgoing API requests
  api.interceptors.request.use((config) => {

    if (authStore.accessToken) {
      config.headers.Authorization =
        `Bearer ${authStore.accessToken}`
    }

    return config
  })

  // Handle expired access tokens
  api.interceptors.response.use(
    (response) => response,

    async (error) => {

      const originalRequest = error.config

      if (
        error.response?.status !== 401 ||
        !originalRequest ||
        originalRequest._retry ||
        originalRequest.url?.includes('/auth/')
      ) {
        return Promise.reject(error)
      }

      originalRequest._retry = true

      try {

        // Share one refresh request between simultaneous failed requests
        if (!refreshPromise) {
          refreshPromise = authStore.refresh().finally(() => {
            refreshPromise = null
          })
        }

        const refreshed = await refreshPromise

        if (!refreshed) {
          return Promise.reject(error)
        }

        // Retry the original request with the new access token
        originalRequest.headers.Authorization =
          `Bearer ${authStore.accessToken}`

        return api(originalRequest)

      } catch (refreshError) {

        authStore.clearAuth()

        return Promise.reject(refreshError)
      }
    }
  )
}