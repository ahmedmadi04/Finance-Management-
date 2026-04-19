<template>
  <div>
    <div class="page-title">
      <h2>Transfer Funds</h2>
      <p>Send money to any user with automatic commission calculation</p>
    </div>

    <div class="transfer-layout">
      <!-- Transfer form -->
      <div class="card">
        <h3 style="margin-bottom:24px">Send Money</h3>

        <div v-if="error" class="alert alert-error mb-4">⚠ {{ error }}</div>
        <div v-if="success" class="alert alert-success mb-4">✓ {{ success }}</div>

        <form @submit.prevent="handleTransfer">
          <div class="form-group">
            <label class="form-label">Recipient Email</label>
            <input v-model="form.recipient_email" type="email" class="form-input" placeholder="recipient@example.com" required />
          </div>

          <div class="form-group mt-4">
            <label class="form-label">Amount (USD)</label>
            <div class="amount-input-wrap">
              <span class="amount-prefix">$</span>
              <input v-model.number="form.amount" type="number" class="form-input amount-input" min="0.01" step="0.01" placeholder="0.00" @input="calcPreview" />
            </div>
          </div>

          <div class="form-group mt-4">
            <label class="form-label">Note (optional)</label>
            <input v-model="form.note" type="text" class="form-input" placeholder="What's this for?" maxlength="255" />
          </div>

          <!-- Preview -->
          <div v-if="preview.show" class="preview-box mt-4">
            <div class="preview-row">
              <span>Amount sent</span>
              <span class="font-bold">${{ preview.gross }}</span>
            </div>
            <div class="preview-row">
              <span>Platform fee (2.5%)</span>
              <span class="text-yellow">-${{ preview.commission }}</span>
            </div>
            <div class="divider" style="margin:8px 0" />
            <div class="preview-row">
              <span>Recipient gets</span>
              <span class="font-bold text-green">${{ preview.net }}</span>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-full btn-lg mt-6" :disabled="loading || !form.amount || !form.recipient_email">
            <span v-if="loading" class="spinner" />
            <span v-else>Send ${{ form.amount || '0.00' }}</span>
          </button>
        </form>
      </div>

      <!-- Info panel -->
      <div>
        <div class="card">
          <h3 style="margin-bottom:16px">Your Wallet</h3>
          <div class="wallet-summary">
            <div class="ws-label">Available Balance</div>
            <div class="ws-amount text-green">${{ formatAmount(wallet.wallet?.balance) }}</div>
          </div>
        </div>

        <div class="card" style="margin-top:16px">
          <h3 style="margin-bottom:16px">How it works</h3>
          <div class="info-steps">
            <div class="info-step"><span class="step-num">1</span><span>Enter recipient email & amount</span></div>
            <div class="info-step"><span class="step-num">2</span><span>Platform deducts 2.5% fee</span></div>
            <div class="info-step"><span class="step-num">3</span><span>Recipient receives net amount</span></div>
            <div class="info-step"><span class="step-num">4</span><span>Transaction is logged for audit</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { transactionsApi } from '@/api'
import { useWalletStore } from '@/stores/wallet'

const wallet = useWalletStore()
const loading = ref(false)
const error = ref(''); const success = ref('')
const form = ref({ recipient_email: '', amount: '', note: '' })
const preview = ref({ show: false, gross: '0.00', commission: '0.00', net: '0.00' })

const RATE = 0.025
const fmt = (n) => Number(n).toFixed(2)
const formatAmount = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })

const calcPreview = () => {
  const amt = parseFloat(form.value.amount) || 0
  if (amt > 0) {
    const commission = amt * RATE
    preview.value = { show: true, gross: fmt(amt), commission: fmt(commission), net: fmt(amt - commission) }
  } else {
    preview.value.show = false
  }
}

const handleTransfer = async () => {
  loading.value = true; error.value = ''; success.value = ''
  try {
    const res = await transactionsApi.transfer({
      recipient_email: form.value.recipient_email,
      amount: form.value.amount,
      note: form.value.note || undefined
    })
    success.value = `Transfer of $${form.value.amount} sent successfully!`
    form.value = { recipient_email: '', amount: '', note: '' }
    preview.value.show = false
    await wallet.fetchWallet()
  } catch (e) {
    error.value = e.response?.data?.message || 'Transfer failed'
  } finally {
    loading.value = false
  }
}

onMounted(() => wallet.fetchWallet())
</script>

<style scoped>
.transfer-layout { display: grid; grid-template-columns: 1.4fr 1fr; gap: 20px; }
.amount-input-wrap { position: relative; }
.amount-prefix { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-weight: 600; }
.amount-input { padding-left: 28px; }

.preview-box {
  background: var(--bg-elevated); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 16px; display: flex; flex-direction: column; gap: 8px;
}
.preview-row { display: flex; justify-content: space-between; font-size: 0.875rem; }

.wallet-summary { text-align: center; padding: 12px; }
.ws-label { font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; }
.ws-amount { font-size: 2rem; font-weight: 800; margin-top: 6px; }

.info-steps { display: flex; flex-direction: column; gap: 12px; }
.info-step { display: flex; align-items: center; gap: 12px; font-size: 0.875rem; color: var(--text-secondary); }
.step-num {
  width: 24px; height: 24px; border-radius: 50%; background: var(--accent-dim);
  color: var(--accent-light); font-size: 0.75rem; font-weight: 700;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}

@media (max-width: 768px) { .transfer-layout { grid-template-columns: 1fr; } }
</style>
