<template>
  <div>
    <!-- Page title -->
    <div class="page-title">
      <h2>Dashboard</h2>
      <p>Welcome back, {{ auth.user?.full_name || auth.user?.email }} 👋</p>
    </div>

    <!-- Stats row -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Wallet Balance</div>
        <div class="stat-value text-green">
          <span v-if="walletLoading" class="skeleton" style="width:120px;height:36px;display:block" />
          <span v-else>${{ formatAmount(wallet.wallet?.balance) }}</span>
        </div>
        <div class="stat-change">{{ wallet.wallet?.currency || 'USD' }} • Available</div>
        <div class="stat-icon" style="background:var(--green-dim);color:var(--green)">💰</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">Pending Orders</div>
        <div class="stat-value">{{ pendingOrders }}</div>
        <div class="stat-change">Active service orders</div>
        <div class="stat-icon" style="background:var(--yellow-dim);color:var(--yellow)">📦</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">Unread Notifications</div>
        <div class="stat-value text-accent">{{ notif.unreadCount }}</div>
        <div class="stat-change">Requires attention</div>
        <div class="stat-icon" style="background:var(--accent-dim);color:var(--accent-light)">🔔</div>
      </div>

      <div class="stat-card">
        <div class="stat-label">Subscription</div>
        <div class="stat-value" style="font-size:1.2rem">{{ planName }}</div>
        <div class="stat-change" v-if="sub">Expires {{ formatDate(sub?.expires_at) }}</div>
        <div class="stat-change" v-else>No active plan</div>
        <div class="stat-icon" style="background:var(--blue-dim);color:var(--blue)">⭐</div>
      </div>
    </div>

    <!-- Quick Actions + Recent Transactions -->
    <div class="dashboard-grid">
      <!-- Quick actions -->
      <div class="card">
        <div class="card-header">
          <h3>Quick Actions</h3>
        </div>
        <div class="quick-actions">
          <router-link to="/wallet" class="quick-action">
            <span class="qa-icon" style="background:var(--green-dim);color:var(--green)">⬆</span>
            <span>Deposit</span>
          </router-link>
          <router-link to="/transfer" class="quick-action">
            <span class="qa-icon" style="background:var(--accent-dim);color:var(--accent-light)">⇄</span>
            <span>Transfer</span>
          </router-link>
          <router-link to="/services" class="quick-action">
            <span class="qa-icon" style="background:var(--yellow-dim);color:var(--yellow)">◎</span>
            <span>Services</span>
          </router-link>
          <router-link to="/subscriptions" class="quick-action">
            <span class="qa-icon" style="background:var(--blue-dim);color:var(--blue)">⭐</span>
            <span>Subscribe</span>
          </router-link>
        </div>
      </div>

      <!-- Recent transactions -->
      <div class="card">
        <div class="card-header">
          <h3>Recent Transactions</h3>
          <router-link to="/wallet" class="btn btn-ghost btn-sm">View All</router-link>
        </div>
        <div v-if="txLoading" class="text-center" style="padding:24px">
          <span class="spinner" />
        </div>
        <div v-else-if="!recentTx.length" class="empty-state" style="padding:30px">
          <div class="empty-icon">📭</div>
          <p>No transactions yet</p>
        </div>
        <div v-else class="tx-list">
          <div v-for="tx in recentTx" :key="tx.id" class="tx-item">
            <div class="tx-icon" :class="txIconClass(tx)">{{ txIcon(tx) }}</div>
            <div class="tx-info">
              <div class="tx-type">{{ txLabel(tx) }}</div>
              <div class="tx-date">{{ formatDate(tx.created_at) }}</div>
            </div>
            <div class="tx-amount" :class="tx.from_wallet_id ? 'amount-negative' : 'amount-positive'">
              {{ tx.from_wallet_id ? '-' : '+' }}${{ formatAmount(tx.amount) }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useWalletStore } from '@/stores/wallet'
import { useNotifStore } from '@/stores/notifications'
import { ordersApi, subscriptionsApi } from '@/api'

const auth = useAuthStore()
const wallet = useWalletStore()
const notif = useNotifStore()

const walletLoading = ref(true)
const txLoading = ref(true)
const recentTx = ref([])
const pendingOrders = ref(0)
const sub = ref(null)

const planName = computed(() => sub.value?.subscription_plans?.name || 'Free')

const formatAmount = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })
const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '--'

const txIcon = (tx) => ({ deposit: '⬇', transfer: '⇄', payment: '◎', commission: '%', subscription: '⭐', refund: '↩' }[tx.type] || '•')
const txIconClass = (tx) => ({ deposit: 'tx-icon-green', transfer: 'tx-icon-accent', payment: 'tx-icon-yellow', commission: 'tx-icon-muted', subscription: 'tx-icon-blue', refund: 'tx-icon-green' }[tx.type] || '')
const txLabel = (tx) => ({ deposit: 'Deposit', transfer: 'Transfer', payment: 'Service Payment', commission: 'Commission', subscription: 'Subscription', refund: 'Refund' }[tx.type] || tx.type)

onMounted(async () => {
  await Promise.allSettled([
    wallet.fetchWallet().finally(() => walletLoading.value = false),
    wallet.fetchTransactions({ limit: 5 }).then(() => { recentTx.value = wallet.transactions }).finally(() => txLoading.value = false),
    ordersApi.list({ status: 'pending', limit: 1 }).then(r => pendingOrders.value = r.data.meta?.total || 0).catch(() => {}),
    subscriptionsApi.me().then(r => sub.value = r.data.data).catch(() => {}),
    notif.fetchUnreadCount(),
  ])
})
</script>

<style scoped>
.stats-grid {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px;
}
.dashboard-grid {
  display: grid; grid-template-columns: 1fr 2fr; gap: 20px;
}
.quick-actions {
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px;
}
.quick-action {
  display: flex; flex-direction: column; align-items: center; gap: 10px;
  padding: 20px 12px; border-radius: var(--radius); text-decoration: none;
  color: var(--text-secondary); font-size: 0.8rem; font-weight: 600;
  background: var(--bg-elevated); border: 1px solid var(--border);
  transition: all var(--fast) var(--ease); text-align: center;
}
.quick-action:hover { border-color: var(--accent); color: var(--text-primary); transform: translateY(-2px); }
.qa-icon { width: 44px; height: 44px; border-radius: var(--radius); display: flex; align-items: center; justify-content: center; font-size: 1.2rem; }

.tx-list { display: flex; flex-direction: column; gap: 2px; }
.tx-item {
  display: flex; align-items: center; gap: 12px; padding: 10px 12px;
  border-radius: var(--radius); transition: background var(--fast) var(--ease);
}
.tx-item:hover { background: var(--bg-hover); }
.tx-icon {
  width: 36px; height: 36px; border-radius: var(--radius); flex-shrink: 0;
  display: flex; align-items: center; justify-content: center; font-size: 1rem;
}
.tx-icon-green { background: var(--green-dim); color: var(--green); }
.tx-icon-accent { background: var(--accent-dim); color: var(--accent-light); }
.tx-icon-yellow { background: var(--yellow-dim); color: var(--yellow); }
.tx-icon-blue   { background: var(--blue-dim); color: var(--blue); }
.tx-icon-muted  { background: var(--bg-elevated); color: var(--text-muted); }
.tx-info { flex: 1; min-width: 0; }
.tx-type { font-size: 0.875rem; font-weight: 600; }
.tx-date { font-size: 0.75rem; color: var(--text-muted); }
.tx-amount { font-size: 0.9rem; font-weight: 700; flex-shrink: 0; }

@media (max-width: 1100px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 768px) {
  .stats-grid { grid-template-columns: 1fr 1fr; }
  .dashboard-grid { grid-template-columns: 1fr; }
}
@media (max-width: 480px) { .stats-grid { grid-template-columns: 1fr; } }
</style>
