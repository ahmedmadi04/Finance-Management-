<template>
  <div>
    <div class="page-title flex justify-between items-center" style="margin-bottom:20px">
      <div><h2>Notifications</h2><p>Stay updated on your account activity</p></div>
      <button v-if="notif.items.length" class="btn btn-ghost btn-sm" @click="notif.markAllRead()">Mark all read</button>
    </div>

    <div class="card">
      <div v-if="loading" class="text-center" style="padding:40px"><span class="spinner" /></div>
      <div v-else-if="!notif.items.length" class="empty-state">
        <div class="empty-icon">🔔</div>
        <p>No notifications yet</p>
      </div>
      <div v-else class="notif-list">
        <div v-for="n in notif.items" :key="n.id" class="notif-item" :class="{ unread: !n.is_read }" @click="handleRead(n)">
          <div class="notif-icon" :class="`type-${n.type}`">{{ typeIcon(n.type) }}</div>
          <div class="notif-body">
            <div class="notif-title">{{ n.title }}</div>
            <div class="notif-text text-secondary">{{ n.body }}</div>
            <div class="notif-time text-muted">{{ timeAgo(n.created_at) }}</div>
          </div>
          <div v-if="!n.is_read" class="unread-dot" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useNotifStore } from '@/stores/notifications'

const notif = useNotifStore()
const loading = ref(true)

const typeIcon = (t) => ({ transaction:'💰', order:'📦', subscription:'⭐', system:'🔔' }[t]||'🔔')

const timeAgo = (d) => {
  const diff = Date.now() - new Date(d)
  const m = Math.floor(diff/60000); const h = Math.floor(m/60); const days = Math.floor(h/24)
  if (days > 0) return `${days}d ago`
  if (h > 0) return `${h}h ago`
  if (m > 0) return `${m}m ago`
  return 'just now'
}

const handleRead = (n) => { if (!n.is_read) notif.markRead(n.id) }

onMounted(() => notif.fetchAll({ limit: 50 }).finally(() => loading.value = false))
</script>

<style scoped>
.notif-list { display: flex; flex-direction: column; }
.notif-item {
  display: flex; align-items: flex-start; gap: 14px; padding: 16px;
  border-bottom: 1px solid var(--border-subtle); cursor: pointer;
  transition: background var(--fast) var(--ease); position: relative;
}
.notif-item:last-child { border-bottom: none; }
.notif-item:hover { background: var(--bg-hover); }
.notif-item.unread { background: rgba(124,92,252,0.04); }
.notif-icon {
  width: 40px; height: 40px; border-radius: var(--radius); flex-shrink: 0;
  display: flex; align-items: center; justify-content: center; font-size: 1rem;
}
.type-transaction { background: var(--green-dim); }
.type-order { background: var(--yellow-dim); }
.type-subscription { background: var(--blue-dim); }
.type-system { background: var(--bg-elevated); }
.notif-body { flex: 1; min-width: 0; }
.notif-title { font-size: 0.875rem; font-weight: 600; margin-bottom: 3px; }
.notif-text { font-size: 0.8rem; line-height: 1.4; }
.notif-time { font-size: 0.72rem; margin-top: 4px; }
.unread-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); flex-shrink: 0; margin-top: 6px; }
</style>
