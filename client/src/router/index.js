import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  // Auth
  { path: '/login',    name: 'Login',    component: () => import('@/views/auth/LoginView.vue'),    meta: { guest: true } },
  { path: '/register', name: 'Register', component: () => import('@/views/auth/RegisterView.vue'), meta: { guest: true } },

  // App shell (authenticated)
  {
    path: '/',
    component: () => import('@/layouts/AppLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '',          name: 'Dashboard',     component: () => import('@/views/DashboardView.vue') },
      { path: 'wallet',    name: 'Wallet',        component: () => import('@/views/WalletView.vue') },
      { path: 'transfer',  name: 'Transfer',      component: () => import('@/views/TransferView.vue') },
      { path: 'services',  name: 'Services',      component: () => import('@/views/ServicesView.vue') },
      { path: 'orders',    name: 'Orders',        component: () => import('@/views/OrdersView.vue') },
      { path: 'notifications', name: 'Notifications', component: () => import('@/views/NotificationsView.vue') },
      { path: 'subscriptions', name: 'Subscriptions', component: () => import('@/views/SubscriptionsView.vue') },
      { path: 'profile',   name: 'Profile',       component: () => import('@/views/ProfileView.vue') },
      { path: 'admin',     name: 'Admin',         component: () => import('@/views/AdminView.vue'), meta: { adminOnly: true } },
    ]
  },

  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.isLoggedIn) return next('/login')
  if (to.meta.guest && auth.isLoggedIn) return next('/')
  if (to.meta.adminOnly && !auth.isAdmin) return next('/')
  next()
})

export default router
