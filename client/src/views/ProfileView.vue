<template>
  <div>
    <div class="page-title"><h2>My Profile</h2><p>Manage your account information</p></div>

    <div class="profile-layout">
      <!-- Profile form -->
      <div class="card">
        <h3 style="margin-bottom:24px">Account Details</h3>
        <div v-if="error" class="alert alert-error mb-4">⚠ {{ error }}</div>
        <div v-if="success" class="alert alert-success mb-4">✓ {{ success }}</div>

        <form @submit.prevent="handleUpdate">
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input v-model="form.full_name" type="text" class="form-input" required />
          </div>
          <div class="form-group mt-4">
            <label class="form-label">Email Address</label>
            <input :value="auth.user?.email" type="email" class="form-input" disabled />
            <span class="form-hint">Email cannot be changed</span>
          </div>
          <div class="form-group mt-4">
            <label class="form-label">Role</label>
            <div class="role-chip">
              <span class="role-icon">{{ roleIcon }}</span>
              {{ auth.user?.role }}
            </div>
          </div>
          <button type="submit" class="btn btn-primary mt-6" :disabled="saving">
            <span v-if="saving" class="spinner" />
            <span v-else>Save Changes</span>
          </button>
        </form>
      </div>

      <!-- Info panel -->
      <div class="profile-right">
        <div class="card avatar-card">
          <div class="avatar-circle">{{ userInitial }}</div>
          <div class="font-bold" style="font-size:1.1rem">{{ auth.user?.full_name || 'User' }}</div>
          <div class="text-muted">{{ auth.user?.email }}</div>
          <span class="badge mt-2" :class="auth.isAdmin ? 'badge-danger' : auth.isProvider ? 'badge-info' : 'badge-accent'">
            {{ auth.user?.role }}
          </span>
        </div>

        <div class="card" style="margin-top:16px">
          <h3 style="margin-bottom:16px">Account Info</h3>
          <div class="info-list">
            <div class="info-row">
              <span class="text-muted">Joined</span>
              <span>{{ formatDate(auth.user?.created_at) }}</span>
            </div>
            <div class="info-row">
              <span class="text-muted">Auth Provider</span>
              <span>{{ auth.user?.oauth_provider || 'Email/Password' }}</span>
            </div>
            <div class="info-row">
              <span class="text-muted">Status</span>
              <span class="badge badge-success">Active</span>
            </div>
          </div>
        </div>

        <button class="btn btn-danger btn-full mt-4" @click="handleLogout">Logout</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { usersApi } from '@/api'

const auth = useAuthStore()
const router = useRouter()
const saving = ref(false); const error = ref(''); const success = ref('')
const form = ref({ full_name: auth.user?.full_name || '' })

const userInitial = computed(() => (auth.user?.full_name || auth.user?.email || '?')[0].toUpperCase())
const roleIcon = computed(() => ({ admin:'⚙', service_provider:'◎', user:'◯' }[auth.user?.role] || '◯'))
const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' }) : '--'

const handleUpdate = async () => {
  saving.value = true; error.value = ''; success.value = ''
  try {
    const res = await usersApi.updateMe(form.value)
    auth.updateUser(res.data.data)
    success.value = 'Profile updated successfully!'
  } catch (e) { error.value = e.response?.data?.message || 'Update failed' }
  finally { saving.value = false }
}

const handleLogout = async () => { await auth.logout(); router.push('/login') }
</script>

<style scoped>
.profile-layout { display: grid; grid-template-columns: 1.5fr 1fr; gap: 20px; }
.avatar-card { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 32px; }
.avatar-circle {
  width: 72px; height: 72px; border-radius: 50%; background: var(--accent-dim);
  color: var(--accent-light); font-size: 2rem; font-weight: 800;
  display: flex; align-items: center; justify-content: center; border: 2px solid var(--accent);
}
.role-chip {
  display: inline-flex; align-items: center; gap: 8px; background: var(--bg-elevated);
  border: 1px solid var(--border); border-radius: var(--radius); padding: 8px 14px;
  font-size: 0.875rem; text-transform: capitalize; font-weight: 600;
}
.role-icon { font-size: 1rem; }
.info-list { display: flex; flex-direction: column; gap: 12px; }
.info-row { display: flex; justify-content: space-between; align-items: center; font-size: 0.875rem; }
@media (max-width: 768px) { .profile-layout { grid-template-columns: 1fr; } }
</style>
