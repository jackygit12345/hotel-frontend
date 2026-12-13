import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import pinia from './stores'
import setupInterceptors from './services/setupInterceptors'
import './style.css'

const app = createApp(App)

app.use(pinia)

// Configure Axios authentication interceptors
setupInterceptors(pinia)

app.use(router)

app.mount('#app')