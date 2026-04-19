import { defineStore } from 'pinia'
import { ref } from 'vue'
import { notificationsApi } from '@/api'

export const useNotifStore = defineStore('notif', () => {
  const items = ref([])
  const unreadCount = ref(0)
  const meta = ref({})

  const fetchUnreadCount = async () => {
    try {
      const res = await notificationsApi.unreadCount()
      unreadCount.value = res.data.data.count
    } catch {}
  }

  const fetchAll = async (params = {}) => {
    const res = await notificationsApi.list(params)
    items.value = res.data.data
    meta.value = res.data.meta
    await fetchUnreadCount()
  }

  const markRead = async (id) => {
    await notificationsApi.markRead(id)
    const item = items.value.find((n) => n.id === id)
    if (item) item.is_read = true
    if (unreadCount.value > 0) unreadCount.value--
  }

  const markAllRead = async () => {
    await notificationsApi.markAllRead()
    items.value.forEach((n) => (n.is_read = true))
    unreadCount.value = 0
  }

  return { items, unreadCount, meta, fetchAll, fetchUnreadCount, markRead, markAllRead }
})
