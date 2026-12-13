<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

// Handle employee login
const handleLogin = async () => {
  errorMessage.value = ''

  if (!username.value.trim() || !password.value) {
    errorMessage.value = 'Please enter your username and password.'
    return
  }

  loading.value = true

  try {
    await authStore.login({
      username: username.value.trim(),
      password: password.value
    })

    // Redirect to the originally requested page
const requestedPath = route.query.redirect

const redirectPath =
  typeof requestedPath === 'string' &&
  requestedPath.startsWith('/') &&
  !requestedPath.startsWith('//')
    ? requestedPath
    : '/front-office'

await router.push(redirectPath)

  } catch (error) {
    if (error.response?.status === 401) {
      errorMessage.value = 'Invalid username or password.'
    } else {
      errorMessage.value =
        'Login failed. Please check your connection and try again.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">

    <div class="login-card">

      <div class="login-header">
        <h1>Hotel App</h1>
        <p>Front Office Management System</p>
      </div>

      <div class="login-form-section">
        <h2>Employee Login</h2>
        <p class="login-description">
          Sign in to access the hotel management system.
        </p>

        <form @submit.prevent="handleLogin">

          <div class="form-group">
            <label for="username">Username</label>

            <input
              id="username"
              v-model="username"
              type="text"
              placeholder="Enter your username"
              autocomplete="username"
              :disabled="loading"
            />
          </div>

          <div class="form-group">
            <label for="password">Password</label>

            <input
              id="password"
              v-model="password"
              type="password"
              placeholder="Enter your password"
              autocomplete="current-password"
              :disabled="loading"
            />
          </div>

          <div v-if="errorMessage" class="login-error">
            {{ errorMessage }}
          </div>

          <button
            type="submit"
            class="login-button"
            :disabled="loading"
          >
            {{ loading ? 'Signing in...' : 'Sign In' }}
          </button>

        </form>
      </div>

      <div class="login-footer">
        <p>Hotel Management System</p>
      </div>

    </div>

  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 24px;
  background: #f1f5f9;
}

.login-card {
  width: 100%;
  max-width: 430px;
  background: #ffffff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.10);
}

.login-header {
  background: #172554;
  color: #ffffff;
  text-align: center;
  padding: 32px 24px;
}

.login-header h1 {
  margin: 0 0 8px;
  font-size: 27px;
}

.login-header p {
  margin: 0;
  color: #cbd5e1;
  font-size: 14px;
}

.login-form-section {
  padding: 32px;
}

.login-form-section h2 {
  margin: 0 0 8px;
  color: #0f172a;
  font-size: 22px;
}

.login-description {
  margin: 0 0 26px;
  color: #64748b;
  font-size: 14px;
  line-height: 1.5;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: #334155;
  font-size: 14px;
  font-weight: 600;
}

.form-group input {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  outline: none;
  font-size: 14px;
}

.form-group input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.form-group input:disabled {
  background: #f1f5f9;
}

.login-button {
  width: 100%;
  padding: 13px;
  margin-top: 5px;
  border: none;
  border-radius: 7px;
  background: #2563eb;
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}

.login-button:hover:not(:disabled) {
  background: #1d4ed8;
}

.login-button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.login-error {
  margin-bottom: 16px;
  padding: 11px 12px;
  border-radius: 6px;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 13px;
}

.login-footer {
  padding: 16px;
  text-align: center;
  border-top: 1px solid #e2e8f0;
}

.login-footer p {
  margin: 0;
  color: #94a3b8;
  font-size: 12px;
}

@media (max-width: 480px) {
  .login-form-section {
    padding: 24px;
  }
}
</style>