<template>
  <div class="shell">
    <!-- Sidebar -->
    <aside class="sidebar" :class="{ open: sidebarOpen }">
      <div class="sidebar-logo">
        <span class="logo-icon">⬡</span>
        <span class="logo-text">FinPlatform</span>
      </div>

      <nav class="sidebar-nav">
        <router-link to="/" class="nav-item" exact-active-class="active" @click="closeSidebar">
          <span class="nav-icon">◈</span> Dashboard
        </router-link>
        <router-link to="/wallet" class="nav-item" active-class="active" @click="closeSidebar">
          <span class="nav-icon">◉</span> Wallet
        </router-link>
        <router-link to="/transfer" class="nav-item" active-class="active" @click="closeSidebar">
          <span class="nav-icon">⇄</span> Transfer
        </router-link>
        <router-link to="/services" class="nav-item" active-class="active" @click="closeSidebar">
          <span class="nav-icon">◎</span> Services
        </router-link>
        <router-link to="/orders" class="nav-item" active-class="active" @click="closeSidebar">
          <span class="nav-icon">≡</span> Orders
        </router-link>
        <router-link to="/subscriptions" class="nav-item" active-class="active" @click="closeSidebar">
          <span class="nav-icon">◈</span> Subscriptions
        </router-link>
        <router-link to="/notifications" class="nav-item" active-class="active" @click="closeSidebar">
          <span class="nav-icon">🔔</span>
          Notifications
          <span v-if="notifCount > 0" class="nav-badge">{{ notifCount }}</span>
        </router-link>

        <div class="nav-section-label">Account</div>
        <router-link to="/profile" class="nav-item" active-class="active" @click="closeSidebar">
          <span class="nav-icon">◯</span> Profile
        </router-link>
        <router-link v-if="auth.isAdmin" to="/admin" class="nav-item" active-class="active" @click="closeSidebar">
          <span class="nav-icon">⚙</span> Admin
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <div class="user-info">
          <div class="user-avatar">{{ userInitial }}</div>
          <div class="user-details">
            <div class="user-name truncate">{{ auth.user?.full_name || auth.user?.email }}</div>
            <div class="user-role">{{ auth.user?.role }}</div>
          </div>
        </div>
        <button class="btn btn-ghost btn-sm" @click="handleLogout">Logout</button>
      </div>
    </aside>

    <!-- Overlay for mobile -->
    <div class="sidebar-overlay" v-if="sidebarOpen" @click="closeSidebar" />

    <!-- Main -->
    <div class="main-wrap">
      <header class="topbar">
        <button class="hamburger" @click="sidebarOpen = !sidebarOpen">
          <span /><span /><span />
        </button>
        <div class="topbar-right">
          <div class="wallet-chip" v-if="wallet.wallet">
            <span class="wallet-chip-label">Balance</span>
            <span class="wallet-chip-amount">${{ formatAmount(wallet.wallet.balance) }}</span>
          </div>
          <router-link to="/notifications" class="notif-btn">
            🔔
            <span v-if="notifCount > 0" class="notif-dot" />
          </router-link>
        </div>
      </header>

      <main class="page-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useWalletStore } from '@/stores/wallet'
import { useNotifStore } from '@/stores/notifications'

const auth = useAuthStore()
const wallet = useWalletStore()
const notif = useNotifStore()
const router = useRouter()
const sidebarOpen = ref(false)

const userInitial = computed(() => {
  const name = auth.user?.full_name || auth.user?.email || '?'
  return name[0].toUpperCase()
})

const notifCount = computed(() => notif.unreadCount)

const formatAmount = (n) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })

const closeSidebar = () => { sidebarOpen.value = false }

const handleLogout = async () => {
  await auth.logout()
  router.push('/login')
}

onMounted(async () => {
  await Promise.allSettled([wallet.fetchWallet(), notif.fetchUnreadCount()])
})
</script>

<style scoped>
.shell {
  display: flex; min-height: 100vh; position: relative;
}

/* ── Sidebar ──────────────────────────────────────────── */
.sidebar {
  width: var(--sidebar-w); background: var(--bg-surface);
  border-right: 1px solid var(--border); display: flex; flex-direction: column;
  position: fixed; left: 0; top: 0; bottom: 0; z-index: 200;
  transition: transform var(--base) var(--ease);
}
.sidebar-logo {
  display: flex; align-items: center; gap: 10px; padding: 20px 20px 16px;
  border-bottom: 1px solid var(--border);
}
.logo-icon { font-size: 1.6rem; color: var(--accent-light); }
.logo-text  { font-size: 1.1rem; font-weight: 800; letter-spacing: -0.02em; }

.sidebar-nav {
  flex: 1; padding: 16px 12px; display: flex; flex-direction: column; gap: 2px;
  overflow-y: auto;
}
.nav-section-label {
  font-size: 0.68rem; font-weight: 600; color: var(--text-muted);
  text-transform: uppercase; letter-spacing: 0.08em;
  padding: 12px 10px 4px;
}
.nav-item {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px;
  border-radius: var(--radius); color: var(--text-secondary);
  text-decoration: none; font-size: 0.875rem; font-weight: 500;
  transition: all var(--fast) var(--ease); position: relative;
}
.nav-item:hover { background: var(--bg-hover); color: var(--text-primary); }
.nav-item.active { background: var(--accent-dim); color: var(--accent-light); font-weight: 600; }
.nav-icon { font-size: 1rem; width: 18px; text-align: center; flex-shrink: 0; }
.nav-badge {
  margin-left: auto; background: var(--accent); color: #fff;
  border-radius: 99px; font-size: 0.7rem; font-weight: 700; padding: 1px 6px;
}

.sidebar-footer {
  padding: 16px; border-top: 1px solid var(--border);
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
}
.user-info { display: flex; align-items: center; gap: 10px; min-width: 0; }
.user-avatar {
  width: 34px; height: 34px; border-radius: 50%; background: var(--accent-dim);
  color: var(--accent-light); display: flex; align-items: center; justify-content: center;
  font-size: 0.875rem; font-weight: 700; flex-shrink: 0;
}
.user-details { min-width: 0; }
.user-name { font-size: 0.8rem; font-weight: 600; }
.user-role { font-size: 0.7rem; color: var(--text-muted); text-transform: capitalize; }

/* ── Main wrap ────────────────────────────────────────── */
.main-wrap {
  flex: 1; margin-left: var(--sidebar-w); display: flex; flex-direction: column; min-height: 100vh;
}

/* ── Topbar ───────────────────────────────────────────── */
.topbar {
  height: var(--header-h); background: var(--bg-surface); border-bottom: 1px solid var(--border);
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 24px; position: sticky; top: 0; z-index: 100;
}
.hamburger {
  display: none; flex-direction: column; gap: 4px; background: none; border: none;
  cursor: pointer; padding: 6px;
}
.hamburger span { display: block; width: 20px; height: 2px; background: var(--text-secondary); border-radius: 2px; }
.topbar-right { display: flex; align-items: center; gap: 16px; }
.wallet-chip {
  display: flex; align-items: center; gap: 8px; background: var(--bg-elevated);
  border: 1px solid var(--border); border-radius: 99px; padding: 6px 14px;
}
.wallet-chip-label { font-size: 0.72rem; color: var(--text-muted); font-weight: 500; }
.wallet-chip-amount { font-size: 0.9rem; font-weight: 700; color: var(--green); }
.notif-btn {
  position: relative; font-size: 1.1rem; color: var(--text-secondary);
  text-decoration: none; padding: 6px; border-radius: var(--radius);
  display: flex; align-items: center; justify-content: center;
}
.notif-btn:hover { background: var(--bg-hover); }
.notif-dot {
  position: absolute; top: 4px; right: 4px;
  width: 8px; height: 8px; background: var(--red); border-radius: 50%;
  border: 2px solid var(--bg-surface);
}

/* ── Page content ─────────────────────────────────────── */
.page-content { flex: 1; padding: 28px 28px; overflow-y: auto; }

/* ── Route transition ──────────────────────────────────── */
.fade-enter-active, .fade-leave-active { transition: opacity var(--fast) var(--ease); }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* ── Sidebar overlay ──────────────────────────────────── */
.sidebar-overlay {
  display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5);
  z-index: 199; backdrop-filter: blur(2px);
}

/* ── Mobile ───────────────────────────────────────────── */
@media (max-width: 768px) {
  .main-wrap { margin-left: 0; }
  .sidebar { transform: translateX(-100%); }
  .sidebar.open { transform: translateX(0); }
  .sidebar-overlay { display: block; }
  .hamburger { display: flex; }
}
</style>
