
import { defineStore } from 'pinia'
import api from '../services/api'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    accessToken: null,
    username: null,
    role: null,
    initialized: false
  }),

  getters: {
    isAuthenticated: (state) => !!state.accessToken
  },

  actions: {
    // Save authentication details returned by the backend
    setAuth(response) {
      this.accessToken = response.accessToken
      this.username = response.username
      this.role = response.role
    },

    // Employee login
    async login(credentials) {
      const response = await api.post('/auth/login', credentials)

      this.setAuth(response.data)

      return response.data
    },

    // Obtain a new access token using the HttpOnly cookie
    async refresh() {
      try {
        const response = await api.post('/auth/refresh')

        this.setAuth(response.data)

        return true
      } catch (error) {
        this.clearAuth()
        return false
      }
    },

    // Restore authentication when the application starts
    async initialize() {
      if (this.initialized) {
        return
      }

      await this.refresh()

      this.initialized = true
    },

    // Employee logout
    async logout() {
      try {
        await api.post('/auth/logout')
      } finally {
        this.clearAuth()
      }
    },

    // Clear authentication information from memory
    clearAuth() {
      this.accessToken = null
      this.username = null
      this.role = null
    }
  }
})
