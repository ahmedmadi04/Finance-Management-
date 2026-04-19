import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(JSON.parse(localStorage.getItem('fp_user') || 'null'))
  const accessToken = ref(localStorage.getItem('fp_token') || null)
  const loading = ref(false)
  const error = ref(null)

  const isLoggedIn = computed(() => !!accessToken.value && !!user.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isProvider = computed(() => user.value?.role === 'service_provider' || user.value?.role === 'admin')

  const persist = () => {
    localStorage.setItem('fp_token', accessToken.value || '')
    localStorage.setItem('fp_user', JSON.stringify(user.value))
  }

  const register = async (data) => {
    loading.value = true; error.value = null
    try {
      const res = await authApi.register(data)
      accessToken.value = res.data.data.accessToken
      user.value = res.data.data.user
      persist()
      return res.data
    } catch (e) {
      error.value = e.response?.data?.message || 'Registration failed'
      throw e
    } finally {
      loading.value = false
    }
  }

  const login = async (data) => {
    loading.value = true; error.value = null
    try {
      const res = await authApi.login(data)
      accessToken.value = res.data.data.accessToken
      user.value = res.data.data.user
      persist()
      return res.data
    } catch (e) {
      error.value = e.response?.data?.message || 'Login failed'
      throw e
    } finally {
      loading.value = false
    }
  }

  const refreshTokens = async () => {
    const res = await authApi.refresh()
    accessToken.value = res.data.data.accessToken
    persist()
  }

  const logout = async () => {
    try { await authApi.logout() } catch {}
    accessToken.value = null
    user.value = null
    localStorage.removeItem('fp_token')
    localStorage.removeItem('fp_user')
  }

  const updateUser = (data) => {
    user.value = { ...user.value, ...data }
    persist()
  }

  return { user, accessToken, loading, error, isLoggedIn, isAdmin, isProvider, register, login, refreshTokens, logout, updateUser }
})
