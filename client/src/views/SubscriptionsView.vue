<template>
  <div>
    <div class="page-title"><h2>Subscriptions</h2><p>Choose a plan to unlock higher limits and lower fees</p></div>

    <!-- Current subscription -->
    <div v-if="mySub" class="current-sub-card">
      <div class="cs-left">
        <div class="cs-label">Active Plan</div>
        <h3>{{ mySub.subscription_plans?.name }}</h3>
        <p class="text-secondary">Expires {{ formatDate(mySub.expires_at) }}</p>
      </div>
      <span class="badge badge-success">● Active</span>
    </div>

    <!-- Plans -->
    <div class="plans-grid">
      <div v-if="plansLoading" class="skeleton" v-for="i in 3" :key="i" style="height:280px;border-radius:var(--radius-lg)" />
      <div v-else v-for="plan in plans" :key="plan.id" class="plan-card" :class="{ current: mySub?.plan_id === plan.id, popular: plan.name === 'Pro' }">
        <div v-if="plan.name === 'Pro'" class="plan-badge">Most Popular</div>
        <div class="plan-name">{{ plan.name }}</div>
        <div class="plan-price">
          <span class="plan-amount">${{ plan.price > 0 ? Number(plan.price).toFixed(2) : '0' }}</span>
          <span class="plan-period">/month</span>
        </div>
        <div class="plan-features">
          <div class="plan-feat">
            <span class="feat-check">✓</span>
            <span>{{ plan.privileges?.max_transfers_per_day === -1 ? 'Unlimited' : plan.privileges?.max_transfers_per_day }} transfers/day</span>
          </div>
          <div class="plan-feat">
            <span class="feat-check">✓</span>
            <span>{{ plan.privileges?.commission_discount > 0 ? `${(plan.privileges.commission_discount * 100)}% fee discount` : 'Standard fees' }}</span>
          </div>
          <div class="plan-feat">
            <span class="feat-check">✓</span>
            <span>{{ plan.duration_days }}-day billing cycle</span>
          </div>
        </div>
        <button
          class="btn btn-full mt-4"
          :class="mySub?.plan_id === plan.id ? 'btn-ghost' : 'btn-primary'"
          :disabled="mySub?.plan_id === plan.id || subscribing === plan.id"
          @click="handleSubscribe(plan)"
        >
          <span v-if="subscribing === plan.id" class="spinner" />
          <span v-else-if="mySub?.plan_id === plan.id">Current Plan</span>
          <span v-else>{{ plan.price === '0.00' || plan.price === 0 ? 'Subscribe Free' : `Subscribe — $${Number(plan.price).toFixed(2)}/mo` }}</span>
        </button>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error" class="alert alert-error mt-4">⚠ {{ error }}</div>
    <div v-if="successMsg" class="alert alert-success mt-4">✓ {{ successMsg }}</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { subscriptionsApi } from '@/api'
import { useWalletStore } from '@/stores/wallet'

const wallet = useWalletStore()
const plans = ref([]); const mySub = ref(null)
const plansLoading = ref(true); const subscribing = ref(null)
const error = ref(''); const successMsg = ref('')

const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month:'long', day:'numeric', year:'numeric' }) : '--'

const load = async () => {
  await Promise.allSettled([
    subscriptionsApi.plans().then(r => plans.value = r.data.data),
    subscriptionsApi.me().then(r => mySub.value = r.data.data).catch(() => {}),
  ])
  plansLoading.value = false
}

const handleSubscribe = async (plan) => {
  subscribing.value = plan.id; error.value = ''; successMsg.value = ''
  try {
    await subscriptionsApi.subscribe(plan.id)
    successMsg.value = `Subscribed to ${plan.name} successfully!`
    mySub.value = null; await load()
    await wallet.fetchWallet()
  } catch (e) { error.value = e.response?.data?.message || 'Subscription failed' }
  finally { subscribing.value = null }
}

onMounted(load)
</script>

<style scoped>
.current-sub-card {
  background: linear-gradient(135deg,var(--green-dim),rgba(34,211,165,0.04));
  border: 1px solid rgba(34,211,165,0.3); border-radius: var(--radius-lg);
  padding: 20px 24px; display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 24px;
}
.cs-label { font-size: 0.72rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 4px; }
.cs-left h3 { margin-bottom: 2px; }

.plans-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.plan-card {
  background: var(--bg-surface); border: 1px solid var(--border);
  border-radius: var(--radius-xl); padding: 28px; position: relative; overflow: hidden;
  transition: all var(--base) var(--ease);
}
.plan-card.popular {
  border-color: var(--accent); background: linear-gradient(135deg,var(--bg-surface) 0%,rgba(124,92,252,0.06) 100%);
}
.plan-card.current { border-color: var(--green); }
.plan-badge {
  position: absolute; top: 16px; right: 16px;
  background: var(--accent); color: #fff; font-size: 0.68rem; font-weight: 700;
  padding: 3px 8px; border-radius: 99px; text-transform: uppercase; letter-spacing: 0.04em;
}
.plan-name { font-size: 0.8rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 12px; }
.plan-price { margin-bottom: 20px; }
.plan-amount { font-size: 2.4rem; font-weight: 800; letter-spacing: -0.04em; }
.plan-period { font-size: 0.875rem; color: var(--text-muted); }
.plan-features { display: flex; flex-direction: column; gap: 10px; }
.plan-feat { display: flex; align-items: center; gap: 10px; font-size: 0.875rem; color: var(--text-secondary); }
.feat-check { color: var(--green); font-weight: 700; }

@media (max-width: 768px) { .plans-grid { grid-template-columns: 1fr; } }
</style>
