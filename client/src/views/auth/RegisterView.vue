<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-brand">
        <span class="auth-logo">⬡</span>
        <h1>FinPlatform</h1>
        <p>Create your account</p>
      </div>

      <form @submit.prevent="handleSubmit" class="auth-form">
        <h2>Get started</h2>
        <p class="auth-sub">Set up your wallet in seconds</p>

        <div v-if="error" class="alert alert-error mt-4">⚠ {{ error }}</div>
        <div v-if="success" class="alert alert-success mt-4">✓ {{ success }}</div>

        <div class="form-group mt-4">
          <label class="form-label">Full Name</label>
          <input v-model="form.full_name" type="text" class="form-input" placeholder="Jane Smith" required />
        </div>

        <div class="form-group mt-2">
          <label class="form-label">Email address</label>
          <input v-model="form.email" type="email" class="form-input" placeholder="you@example.com" required autocomplete="email" />
        </div>

        <div class="form-group mt-2">
          <label class="form-label">Password</label>
          <div class="input-wrap">
            <input v-model="form.password" :type="showPass ? 'text' : 'password'" class="form-input" placeholder="Min. 8 chars, 1 uppercase, 1 number" required autocomplete="new-password" />
            <button type="button" class="input-toggle" @click="showPass = !showPass">{{ showPass ? '🙈' : '👁' }}</button>
          </div>
          <span class="form-hint">Must be at least 8 characters with one uppercase letter and one number</span>
        </div>

        <button type="submit" class="btn btn-primary btn-full btn-lg mt-6" :disabled="auth.loading">
          <span v-if="auth.loading" class="spinner" />
          <span v-else>Create Account & Wallet</span>
        </button>

        <p class="auth-switch">
          Already have an account? <router-link to="/login">Sign in →</router-link>
        </p>
      </form>
    </div>
    <div class="auth-bg">
      <div class="orb orb-1" />
      <div class="orb orb-2" />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const error = ref(''); const success = ref(''); const showPass = ref(false)
const form = ref({ full_name: '', email: '', password: '' })

const handleSubmit = async () => {
  error.value = ''; success.value = ''
  try {
    await auth.register(form.value)
    router.push('/')
  } catch (e) {
    const data = e.response?.data
    if (data?.errors?.length) {
      error.value = data.errors.map(e => e.message).join(' • ')
    } else {
      error.value = data?.message || 'Registration failed'
    }
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh; display: flex; align-items: center; justify-content: center;
  position: relative; overflow: hidden; padding: 20px;
}
.auth-card {
  background: var(--bg-surface); border: 1px solid var(--border);
  border-radius: var(--radius-xl); padding: 40px; width: 100%; max-width: 420px;
  position: relative; z-index: 1; box-shadow: 0 24px 80px rgba(0,0,0,0.5);
}
.auth-brand { text-align: center; margin-bottom: 32px; }
.auth-logo { font-size: 2.5rem; color: var(--accent-light); display: block; margin-bottom: 8px; }
.auth-brand h1 { font-size: 1.5rem; font-weight: 800; }
.auth-brand p { color: var(--text-secondary); font-size: 0.875rem; margin-top: 4px; }
.auth-form h2 { font-size: 1.3rem; font-weight: 700; }
.auth-sub { color: var(--text-secondary); font-size: 0.875rem; margin-top: 4px; }
.input-wrap { position: relative; }
.input-wrap .form-input { padding-right: 44px; }
.input-toggle { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; font-size: 1rem; color: var(--text-muted); }
.auth-switch { text-align: center; margin-top: 20px; font-size: 0.875rem; color: var(--text-secondary); }
.auth-switch a { color: var(--accent-light); text-decoration: none; font-weight: 600; }
.auth-bg { position: absolute; inset: 0; pointer-events: none; }
.orb { position: absolute; border-radius: 50%; filter: blur(80px); opacity: 0.15; }
.orb-1 { width: 400px; height: 400px; background: var(--green); bottom: -200px; right: -100px; }
.orb-2 { width: 300px; height: 300px; background: var(--accent); top: -100px; left: -80px; }
</style>
