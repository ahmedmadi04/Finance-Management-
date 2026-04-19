<template>
  <div>
    <div class="page-title"><h2>Admin Panel</h2><p>Manage users and platform data</p></div>

    <div class="admin-stats">
      <div class="card card-sm" v-for="stat in adminStats" :key="stat.label">
        <div class="stat-label">{{ stat.label }}</div>
        <div class="stat-value" style="font-size:1.6rem">{{ stat.value }}</div>
      </div>
    </div>

    <div class="card" style="margin-top:24px">
      <div class="card-header">
        <h3>Users</h3>
        <div class="flex gap-2">
          <input v-model="search" class="form-input" placeholder="Search email…" style="width:220px" @input="debounceLoad" />
          <select v-model="roleFilter" class="form-input form-select" style="width:auto;padding:8px 34px 8px 12px" @change="load">
            <option value="">All Roles</option>
            <option value="user">User</option>
            <option value="service_provider">Provider</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="text-center" style="padding:40px"><span class="spinner" /></div>
      <div v-else class="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            <tr v-for="u in users" :key="u.id">
              <td class="font-bold">{{ u.full_name || '—' }}</td>
              <td class="text-muted">{{ u.email }}</td>
              <td>
                <select class="form-input form-select" style="padding:5px 28px 5px 8px;font-size:0.78rem;width:auto" :value="u.role" @change="setRole(u.id, $event.target.value)">
                  <option value="user">User</option>
                  <option value="service_provider">Provider</option>
                  <option value="admin">Admin</option>
                </select>
              </td>
              <td><span class="badge" :class="u.is_active ? 'badge-success' : 'badge-danger'">{{ u.is_active ? 'Active' : 'Disabled' }}</span></td>
              <td>
                <button class="btn btn-sm" :class="u.is_active ? 'btn-danger' : 'btn-success'" @click="toggleUser(u)">
                  {{ u.is_active ? 'Disable' : 'Enable' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="meta.totalPages > 1" class="pagination mt-4">
        <button class="btn btn-ghost btn-sm" :disabled="page===1" @click="changePage(page-1)">← Prev</button>
        <span class="page-info">{{ page }} / {{ meta.totalPages }}</span>
        <button class="btn btn-ghost btn-sm" :disabled="page===meta.totalPages" @click="changePage(page+1)">Next →</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { usersApi } from '@/api'

const users = ref([]); const meta = ref({}); const loading = ref(true)
const search = ref(''); const roleFilter = ref(''); const page = ref(1)
const adminStats = ref([{ label:'Total Users', value:'—' }, { label:'Providers', value:'—' }, { label:'Admins', value:'—' }])

let debounce = null
const debounceLoad = () => { clearTimeout(debounce); debounce = setTimeout(load, 400) }

const load = async () => {
  loading.value = true
  const params = { page: page.value, limit: 20 }
  if (search.value) params.search = search.value
  if (roleFilter.value) params.role = roleFilter.value
  const res = await usersApi.list(params).finally(() => loading.value = false)
  users.value = res.data.data; meta.value = res.data.meta
  if (page.value === 1 && !search.value && !roleFilter.value) {
    adminStats.value[0].value = meta.value.total || 0
  }
}

const changePage = (p) => { page.value = p; load() }

const setRole = async (id, role) => {
  try { await usersApi.assignRole(id, role) } catch (e) { alert(e.response?.data?.message || 'Failed') }
}

const toggleUser = async (u) => {
  try {
    await usersApi.toggle(u.id, !u.is_active)
    u.is_active = !u.is_active
  } catch (e) { alert(e.response?.data?.message || 'Failed') }
}

onMounted(load)
</script>

<style scoped>
.admin-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 0; }
.pagination { display: flex; align-items: center; justify-content: center; gap: 12px; }
.page-info { font-size: 0.8rem; color: var(--text-muted); }
</style>
