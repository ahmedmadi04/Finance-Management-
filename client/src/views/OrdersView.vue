<template>
  <div>
    <div class="page-title"><h2>My Orders</h2><p>Track your service orders</p></div>

    <div class="card">
      <div class="card-header">
        <h3>Orders</h3>
        <select v-model="statusFilter" class="form-input form-select" style="width:auto;padding:8px 34px 8px 12px;font-size:0.8rem" @change="load">
          <option value="">All</option>
          <option v-for="s in statuses" :key="s" :value="s">{{ capitalize(s) }}</option>
        </select>
      </div>

      <div v-if="loading" class="text-center" style="padding:40px"><span class="spinner" /></div>
      <div v-else-if="!orders.length" class="empty-state"><div class="empty-icon">📦</div><p>No orders yet. Pay for a service to create one!</p></div>
      <div v-else class="table-wrap">
        <table>
          <thead><tr><th>Service</th><th>Amount</th><th>Status</th><th>Date</th><th v-if="auth.isProvider">Actions</th></tr></thead>
          <tbody>
            <tr v-for="o in orders" :key="o.id">
              <td>
                <div class="font-bold">{{ o.services?.title || 'Service' }}</div>
                <div class="text-muted" style="font-size:0.75rem">{{ o.note }}</div>
              </td>
              <td class="font-bold">${{ fmt(o.amount) }}</td>
              <td><span class="badge" :class="statusBadge(o.status)">{{ o.status }}</span></td>
              <td class="text-muted text-sm">{{ formatDate(o.created_at) }}</td>
              <td v-if="auth.isProvider">
                <select v-if="o.services?.provider_id === auth.user?.id || auth.isAdmin"
                  class="form-input form-select" style="padding:5px 28px 5px 8px;font-size:0.78rem;width:auto"
                  :value="o.status" @change="updateStatus(o.id, $event.target.value)">
                  <option v-for="s in statuses" :key="s" :value="s">{{ capitalize(s) }}</option>
                </select>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ordersApi } from '@/api'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const orders = ref([]); const loading = ref(true); const statusFilter = ref('')
const statuses = ['pending','in_progress','completed','cancelled','refunded']

const fmt = (n) => Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2})
const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '--'
const capitalize = (s) => s.replace(/_/g,' ').replace(/\b\w/g, c=>c.toUpperCase())
const statusBadge = (s) => ({ pending:'badge-warning', in_progress:'badge-info', completed:'badge-success', cancelled:'badge-danger', refunded:'badge-accent' }[s]||'')

const load = async () => {
  loading.value = true
  const params = { limit: 50 }
  if (statusFilter.value) params.status = statusFilter.value
  const res = await ordersApi.list(params).finally(() => loading.value = false)
  orders.value = res.data.data
}

const updateStatus = async (id, status) => {
  try { await ordersApi.updateStatus(id, status); load() }
  catch (e) { alert(e.response?.data?.message || 'Update failed') }
}

onMounted(load)
</script>
