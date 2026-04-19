<template>
  <div>
    <div class="page-title">
      <h2>My Wallet</h2>
      <p>Manage your balance and transaction history</p>
    </div>

    <!-- Wallet card -->
    <div class="wallet-hero">
      <div class="wallet-hero-left">
        <div class="wh-label">Available Balance</div>
        <div class="wh-amount">
          <span v-if="store.loading" class="skeleton" style="width:160px;height:48px;display:block" />
          <span v-else>${{ formatAmount(store.wallet?.balance) }}</span>
        </div>
        <div class="wh-currency">{{ store.wallet?.currency || 'USD' }}</div>
      </div>
      <button class="btn btn-primary btn-lg" @click="showDeposit = true">⬆ Deposit Funds</button>
    </div>

    <!-- Transactions -->
    <div class="card" style="margin-top:24px">
      <div class="card-header">
        <h3>Transaction History</h3>
        <div class="flex gap-2">
          <select v-model="filters.type" class="form-input form-select" style="width:auto;padding:8px 34px 8px 12px;font-size:0.8rem" @change="loadTx">
            <option value="">All Types</option>
            <option value="deposit">Deposit</option>
            <option value="transfer">Transfer</option>
            <option value="payment">Payment</option>
            <option value="commission">Commission</option>
            <option value="subscription">Subscription</option>
          </select>
          <select v-model="filters.status" class="form-input form-select" style="width:auto;padding:8px 34px 8px 12px;font-size:0.8rem" @change="loadTx">
            <option value="">All Status</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      <div v-if="txLoading" class="text-center" style="padding:40px"><span class="spinner" /></div>
      <div v-else-if="!store.transactions.length" class="empty-state">
        <div class="empty-icon">📭</div>
        <p>No transactions yet. Deposit funds to get started!</p>
      </div>
      <div v-else class="table-wrap">
        <table>
          <thead><tr>
            <th>Type</th><th>Amount</th><th>Commission</th><th>Status</th><th>Date</th>
          </tr></thead>
          <tbody>
            <tr v-for="tx in store.transactions" :key="tx.id">
              <td>
                <div class="flex items-center gap-2">
                  <span class="tx-badge" :class="`type-${tx.type}`">{{ tx.type }}</span>
                </div>
              </td>
              <td class="font-bold" :class="tx.from_wallet_id ? 'text-red' : 'text-green'">
                {{ tx.from_wallet_id ? '-' : '+' }}${{ formatAmount(tx.amount) }}
              </td>
              <td class="text-muted">${{ formatAmount(tx.commission) }}</td>
              <td><span class="badge" :class="statusBadge(tx.status)">{{ tx.status }}</span></td>
              <td class="text-muted">{{ formatDate(tx.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="store.txMeta.totalPages > 1" class="pagination">
        <button class="btn btn-ghost btn-sm" :disabled="page === 1" @click="changePage(page - 1)">← Prev</button>
        <span class="page-info">{{ page }} / {{ store.txMeta.totalPages }}</span>
        <button class="btn btn-ghost btn-sm" :disabled="page === store.txMeta.totalPages" @click="changePage(page + 1)">Next →</button>
      </div>
    </div>

    <!-- Deposit Modal -->
    <div v-if="showDeposit" class="modal-overlay" @click.self="showDeposit = false">
      <div class="modal">
        <div class="modal-header">
          <h3>Deposit Funds</h3>
          <button class="modal-close" @click="showDeposit = false">✕</button>
        </div>
        <div v-if="depositError" class="alert alert-error mb-4">⚠ {{ depositError }}</div>
        <div v-if="depositSuccess" class="alert alert-success mb-4">✓ {{ depositSuccess }}</div>
        <form @submit.prevent="handleDeposit">
          <div class="form-group">
            <label class="form-label">Amount (USD)</label>
            <input v-model.number="deposit.amount" type="number" class="form-input" min="1" step="0.01" placeholder="Enter amount" required />
          </div>
          <div class="form-group mt-4">
            <label class="form-label">Payment Method</label>
            <select v-model="deposit.paymentType" class="form-input form-select">
              <option value="card">Credit/Debit Card</option>
              <option value="bank_transfer">Bank Transfer</option>
            </select>
          </div>
          <p class="form-hint mt-2">🔒 This is a simulated payment. No real charge will occur.</p>
          <div class="flex gap-2 mt-6">
            <button type="button" class="btn btn-ghost btn-full" @click="showDeposit = false">Cancel</button>
            <button type="submit" class="btn btn-primary btn-full" :disabled="depositing">
              <span v-if="depositing" class="spinner" />
              <span v-else>Deposit ${{ deposit.amount || 0 }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useWalletStore } from '@/stores/wallet'

const store = useWalletStore()
const txLoading = ref(true)
const showDeposit = ref(false)
const depositing = ref(false)
const depositError = ref(''); const depositSuccess = ref('')
const page = ref(1)
const filters = ref({ type: '', status: '' })
const deposit = ref({ amount: 100, paymentType: 'card' })

const formatAmount = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
const formatDate = (d) => d ? new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '--'

const statusBadge = (s) => ({ completed: 'badge-success', failed: 'badge-danger', pending: 'badge-warning', refunded: 'badge-info' }[s] || 'badge-accent')

const loadTx = async () => {
  txLoading.value = true
  const params = { page: page.value, limit: 15 }
  if (filters.value.type) params.type = filters.value.type
  if (filters.value.status) params.status = filters.value.status
  await store.fetchTransactions(params).finally(() => txLoading.value = false)
}

const changePage = (p) => { page.value = p; loadTx() }

const handleDeposit = async () => {
  depositing.value = true; depositError.value = ''; depositSuccess.value = ''
  try {
    // Generate random idempotency key
    const key = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now()
    await store.deposit({
      amount: deposit.value.amount,
      idempotency_key: key,
      payment_method: { type: deposit.value.paymentType }
    })
    depositSuccess.value = `$${deposit.value.amount} deposited successfully!`
    await loadTx()
    deposit.value.amount = 100
    setTimeout(() => { showDeposit.value = false; depositSuccess.value = '' }, 2000)
  } catch (e) {
    depositError.value = e.response?.data?.message || 'Deposit failed'
  } finally {
    depositing.value = false
  }
}

onMounted(() => loadTx())
</script>

<style scoped>
.wallet-hero {
  background: linear-gradient(135deg, #1a1d2a 0%, #1e2234 50%, #1a1f30 100%);
  border: 1px solid var(--border); border-radius: var(--radius-xl);
  padding: 36px; display: flex; align-items: center; justify-content: space-between;
  position: relative; overflow: hidden;
}
.wallet-hero::after {
  content: ''; position: absolute; right: -60px; top: -60px;
  width: 200px; height: 200px; border-radius: 50%;
  background: radial-gradient(circle, rgba(124,92,252,0.2) 0%, transparent 70%);
}
.wh-label { font-size: 0.8rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 10px; }
.wh-amount { font-size: 3rem; font-weight: 800; letter-spacing: -0.04em; color: var(--green); }
.wh-currency { font-size: 0.875rem; color: var(--text-muted); margin-top: 6px; }

.tx-badge {
  padding: 3px 8px; border-radius: 99px; font-size: 0.72rem; font-weight: 600;
  background: var(--bg-elevated); color: var(--text-secondary); text-transform: capitalize;
}
.type-deposit { background: var(--green-dim); color: var(--green); }
.type-transfer { background: var(--accent-dim); color: var(--accent-light); }
.type-payment { background: var(--yellow-dim); color: var(--yellow); }
.type-commission { background: var(--bg-elevated); color: var(--text-muted); }
.type-subscription { background: var(--blue-dim); color: var(--blue); }

.pagination { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 16px; }
.page-info { font-size: 0.8rem; color: var(--text-muted); }

@media (max-width: 600px) {
  .wallet-hero { flex-direction: column; gap: 20px; align-items: flex-start; }
  .wh-amount { font-size: 2.2rem; }
}
</style>
