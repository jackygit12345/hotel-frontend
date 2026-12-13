
import { createRouter, createWebHistory } from 'vue-router'
import FrontOfficeLayout from '../layouts/FrontOfficeLayout.vue'
import pinia from '../stores'
import { useAuthStore } from '../stores/auth'

const routes = [
  // Employee login page
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/auth/LoginView.vue')
  },

  // Protected hotel management pages
  {
    path: '/',
    component: FrontOfficeLayout,
    redirect: '/front-office',
    meta: {
      requiresAuth: true
    },
    children: [
      {
        path: 'front-office',
        name: 'FrontOffice',
        component: () => import('../views/frontoffice/FrontOfficeView.vue')
      },
      {
        path: 'guests',
        name: 'Guests',
        component: () => import('../views/guests/GuestsView.vue')
      },
      {
        path: 'reservations',
        name: 'Reservations',
        component: () => import('../views/reservations/ReservationsView.vue')
      },
      {
        path: 'rooms',
        name: 'Rooms',
        component: () => import('../views/rooms/RoomsView.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Authentication navigation guard
router.beforeEach(async (to) => {

  const authStore = useAuthStore(pinia)

  // Restore authentication when the application starts
  await authStore.initialize()

  // Check whether the requested page requires authentication
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return {
      name: 'Login',
      query: {
        redirect: to.fullPath
      }
    }
  }

  // Prevent authenticated employees from returning to login
  if (to.name === 'Login' && authStore.isAuthenticated) {
    return { name: 'FrontOffice' }
  }
})

export default router
