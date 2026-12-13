
<script setup>
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const navigation = [
  { name: 'Front Office', path: '/front-office' },
  { name: 'Guests', path: '/guests' },
  { name: 'Reservations', path: '/reservations' },
  { name: 'Rooms', path: '/rooms' }
]

// Handle employee logout
const handleLogout = async () => {
  try {
    await authStore.logout()
  } catch (error) {
    console.error('Logout request failed:', error)
  } finally {
    await router.replace({ name: 'Login' })
  }
}
</script>

<template>
  <div class="app-layout">
    <aside class="sidebar">
      <div class="brand">
        <h2>Hotel App</h2>
        <p>Front Office System</p>
      </div>

      <nav>
        <RouterLink
          v-for="item in navigation"
          :key="item.path"
          :to="item.path"
          class="nav-link"
          :class="{ active: route.path === item.path }"
        >
          {{ item.name }}
        </RouterLink>
      </nav>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <h3>{{ navigation.find(item => item.path === route.path)?.name }}</h3>

        <div class="topbar-actions">
          <span>Welcome, {{ authStore.username }}</span>

          <button
            class="logout-button"
            @click="handleLogout"
          >
            Logout
          </button>
        </div>
      </header>

      <main class="page-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.topbar-actions {
  display: flex;
  align-items: center;
  gap: 18px;
}

.logout-button {
  padding: 9px 16px;
  border: none;
  border-radius: 6px;
  background: #dc2626;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.logout-button:hover {
  background: #b91c1c;
}

@media (max-width: 480px) {
  .topbar-actions {
    gap: 10px;
  }

  .logout-button {
    padding: 8px 11px;
  }
}
</style>
