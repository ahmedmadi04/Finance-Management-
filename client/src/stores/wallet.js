import { defineStore } from 'pinia'
import { ref } from 'vue'
import { walletsApi } from '@/api'

export const useWalletStore = defineStore('wallet', () => {
  const wallet = ref(null)
  const transactions = ref([])
  const txMeta = ref({})
  const loading = ref(false)

  const fetchWallet = async () => {
    loading.value = true
    try {
      const res = await walletsApi.me()
      wallet.value = res.data.data
    } finally {
      loading.value = false
    }
  }

  const fetchTransactions = async (params = {}) => {
    const res = await walletsApi.transactions(params)
    transactions.value = res.data.data
    txMeta.value = res.data.meta
  }

  const deposit = async (data) => {
    const res = await walletsApi.deposit(data)
    await fetchWallet()
    return res.data
  }

  return { wallet, transactions, txMeta, loading, fetchWallet, fetchTransactions, deposit }
})
