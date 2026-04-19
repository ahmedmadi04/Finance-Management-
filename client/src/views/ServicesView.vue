<template>
  <div>
    <div class="page-title flex justify-between items-center" style="margin-bottom:20px">
      <div>
        <h2>Services</h2>
        <p>Browse and pay for available services</p>
      </div>
      <button v-if="auth.isProvider" class="btn btn-primary" @click="showCreate = true">+ New Service</button>
    </div>

    <!-- Filters -->
    <div class="filters-bar">
      <input v-model="search" class="form-input" placeholder="Search services…" style="max-width:280px" @input="debouncedLoad" />
      <input v-model="category" class="form-input" placeholder="Category…" style="max-width:180px" @input="debouncedLoad" />
    </div>

    <!-- Services grid -->
    <div v-if="loading" class="services-grid">
      <div v-for="i in 6" :key="i" class="skeleton" style="height:200px;border-radius:var(--radius-lg)" />
    </div>
    <div v-else-if="!services.length" class="empty-state"><div class="empty-icon">◎</div><p>No services found</p></div>
    <div v-else class="services-grid">
      <div v-for="svc in services" :key="svc.id" class="service-card">
        <div class="svc-category pill">{{ svc.category || 'General' }}</div>
        <h3 class="svc-title">{{ svc.title }}</h3>
        <p class="svc-desc text-secondary">{{ svc.description || 'No description provided.' }}</p>
        <div class="svc-footer">
          <div class="svc-price">${{ formatAmount(svc.price) }}</div>
          <div class="svc-actions">
            <button class="btn btn-success btn-sm" @click="openPay(svc)">Pay & Order</button>
            <template v-if="auth.isProvider && svc.provider_id === auth.user?.id">
              <button class="btn btn-ghost btn-sm" @click="openEdit(svc)">Edit</button>
              <button class="btn btn-danger btn-sm" @click="confirmDelete(svc)">Del</button>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="meta.totalPages > 1" class="pagination mt-6">
      <button class="btn btn-ghost btn-sm" :disabled="page===1" @click="changePage(page-1)">← Prev</button>
      <span class="page-info">{{ page }} / {{ meta.totalPages }}</span>
      <button class="btn btn-ghost btn-sm" :disabled="page===meta.totalPages" @click="changePage(page+1)">Next →</button>
    </div>

    <!-- Pay Modal -->
    <div v-if="payService" class="modal-overlay" @click.self="payService=null">
      <div class="modal">
        <div class="modal-header">
          <h3>Confirm Payment</h3>
          <button class="modal-close" @click="payService=null">✕</button>
        </div>
        <div v-if="payError" class="alert alert-error mb-4">⚠ {{ payError }}</div>
        <div v-if="paySuccess" class="alert alert-success mb-4">✓ {{ paySuccess }}</div>
        <div class="pay-detail">
          <div class="pay-row"><span>Service</span><strong>{{ payService.title }}</strong></div>
          <div class="pay-row"><span>Price</span><strong class="text-green">${{ formatAmount(payService.price) }}</strong></div>
          <div class="pay-row"><span>Fee (2.5%)</span><span class="text-yellow">-${{ fmt(payService.price * 0.025) }}</span></div>
          <div class="pay-row"><span>Your balance</span><span>${{ formatAmount(wallet.wallet?.balance) }}</span></div>
        </div>
        <form @submit.prevent="handlePay">
          <label class="form-label mt-4">Note (optional)</label>
          <input v-model="payNote" class="form-input mt-2" placeholder="Message to provider…" />
          <div class="flex gap-2 mt-6">
            <button type="button" class="btn btn-ghost btn-full" @click="payService=null">Cancel</button>
            <button type="submit" class="btn btn-primary btn-full" :disabled="paying">
              <span v-if="paying" class="spinner" />
              <span v-else>Pay ${{ formatAmount(payService.price) }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Create/Edit Service Modal -->
    <div v-if="showCreate || editService" class="modal-overlay" @click.self="closeServiceModal">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ editService ? 'Edit Service' : 'Create Service' }}</h3>
          <button class="modal-close" @click="closeServiceModal">✕</button>
        </div>
        <div v-if="svcError" class="alert alert-error mb-4">⚠ {{ svcError }}</div>
        <form @submit.prevent="handleSaveService">
          <div class="form-group"><label class="form-label">Title</label><input v-model="svcForm.title" class="form-input" required /></div>
          <div class="form-group mt-2"><label class="form-label">Description</label><textarea v-model="svcForm.description" class="form-input" rows="3" /></div>
          <div class="form-group mt-2"><label class="form-label">Price (USD)</label><input v-model.number="svcForm.price" type="number" class="form-input" min="0.01" step="0.01" required /></div>
          <div class="form-group mt-2"><label class="form-label">Category</label><input v-model="svcForm.category" class="form-input" placeholder="e.g. Design, Marketing…" /></div>
          <div class="flex gap-2 mt-6">
            <button type="button" class="btn btn-ghost btn-full" @click="closeServiceModal">Cancel</button>
            <button type="submit" class="btn btn-primary btn-full" :disabled="svcSaving">
              <span v-if="svcSaving" class="spinner" />
              <span v-else>{{ editService ? 'Update' : 'Create' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { servicesApi, transactionsApi } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useWalletStore } from '@/stores/wallet'

const auth = useAuthStore()
const wallet = useWalletStore()
const services = ref([]); const loading = ref(true); const meta = ref({})
const page = ref(1); const search = ref(''); const category = ref('')
const payService = ref(null); const payNote = ref(''); const paying = ref(false)
const payError = ref(''); const paySuccess = ref('')
const showCreate = ref(false); const editService = ref(null)
const svcForm = ref({ title:'', description:'', price:'', category:'' })
const svcError = ref(''); const svcSaving = ref(false)

let debounceTimer = null
const debouncedLoad = () => { clearTimeout(debounceTimer); debounceTimer = setTimeout(load, 400) }
const formatAmount = (n) => Number(n||0).toLocaleString('en-US',{minimumFractionDigits:2})
const fmt = (n) => Number(n||0).toFixed(2)

const load = async () => {
  loading.value = true
  const params = { page: page.value, limit: 12 }
  if (search.value) params.search = search.value
  if (category.value) params.category = category.value
  const res = await servicesApi.list(params).finally(() => loading.value = false)
  services.value = res.data.data; meta.value = res.data.meta
}

const changePage = (p) => { page.value = p; load() }

const openPay = (svc) => { payService.value = svc; payNote.value = ''; payError.value = ''; paySuccess.value = '' }
const handlePay = async () => {
  paying.value = true; payError.value = ''; paySuccess.value = ''
  try {
    await transactionsApi.pay({ service_id: payService.value.id, note: payNote.value || undefined })
    paySuccess.value = 'Payment successful! Order created.'
    await wallet.fetchWallet()
    setTimeout(() => { payService.value = null }, 2000)
  } catch (e) { payError.value = e.response?.data?.message || 'Payment failed' }
  finally { paying.value = false }
}

const openEdit = (svc) => { editService.value = svc; svcForm.value = { title: svc.title, description: svc.description||'', price: svc.price, category: svc.category||'' }; svcError.value = '' }
const closeServiceModal = () => { showCreate.value = false; editService.value = null; svcError.value = ''; svcForm.value = { title:'', description:'', price:'', category:'' } }

const handleSaveService = async () => {
  svcSaving.value = true; svcError.value = ''
  try {
    if (editService.value) {
      await servicesApi.update(editService.value.id, svcForm.value)
    } else {
      await servicesApi.create(svcForm.value)
    }
    closeServiceModal(); await load()
  } catch (e) { svcError.value = e.response?.data?.message || 'Failed to save' }
  finally { svcSaving.value = false }
}

const confirmDelete = async (svc) => {
  if (!confirm(`Delete "${svc.title}"?`)) return
  await servicesApi.remove(svc.id); load()
}

onMounted(() => { load(); wallet.fetchWallet() })
</script>

<style scoped>
.filters-bar { display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
.services-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
.service-card {
  background: var(--bg-surface); border: 1px solid var(--border);
  border-radius: var(--radius-lg); padding: 20px; display: flex; flex-direction: column; gap: 10px;
  transition: all var(--fast) var(--ease);
}
.service-card:hover { border-color: var(--accent); transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,0.2); }
.svc-title { font-size: 1rem; font-weight: 700; }
.svc-desc { font-size: 0.8rem; line-height: 1.5; flex: 1; }
.svc-footer { display: flex; align-items: center; justify-content: space-between; margin-top: auto; }
.svc-price { font-size: 1.3rem; font-weight: 800; color: var(--green); }
.svc-actions { display: flex; gap: 6px; }
.pay-detail { background: var(--bg-elevated); border-radius: var(--radius); padding: 16px; display: flex; flex-direction: column; gap: 10px; }
.pay-row { display: flex; justify-content: space-between; font-size: 0.875rem; }
.pagination { display: flex; align-items: center; justify-content: center; gap: 12px; }
.page-info { font-size: 0.8rem; color: var(--text-muted); }
</style>
