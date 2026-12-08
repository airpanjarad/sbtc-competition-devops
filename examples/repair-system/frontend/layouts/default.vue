<script setup>
// Layout หลัก: App Bar + เมนูด้านซ้ายตาม role (มือถือยุบเป็นปุ่ม ☰ อัตโนมัติ = Responsive)
import { useDisplay } from 'vuetify'
import { useAuthStore } from '~/stores/auth'

const auth = useAuthStore()
const { mobile } = useDisplay()
const drawer = ref(!mobile.value)

const ROLE_LABELS = { admin: 'ผู้ดูแลระบบ', technician: 'ช่าง', user: 'ผู้แจ้งซ่อม' }

const menus = computed(() => {
  const all = [
    { title: 'Dashboard', icon: 'mdi-view-dashboard', to: '/dashboard', roles: ['admin'] },
    { title: 'คำขอแจ้งซ่อม', icon: 'mdi-wrench', to: '/requests', roles: ['admin', 'technician', 'user'] },
    { title: 'แจ้งซ่อมใหม่', icon: 'mdi-plus-circle', to: '/requests/new', roles: ['admin', 'user'] },
    { title: 'จัดการผู้ใช้', icon: 'mdi-account-group', to: '/users', roles: ['admin'] },
    { title: 'IoT Dashboard', icon: 'mdi-thermometer', to: '/iot/cards', roles: ['admin', 'technician', 'user'] }
  ]
  return all.filter((m) => m.roles.includes(auth.role))
})

function logout() {
  auth.logout()
  navigateTo('/login')
}
</script>

<template>
  <v-navigation-drawer v-model="drawer" :temporary="mobile">
    <v-list nav density="comfortable">
      <v-list-item v-for="m in menus" :key="m.to" :to="m.to" :prepend-icon="m.icon" :title="m.title" />
    </v-list>
  </v-navigation-drawer>

  <v-app-bar color="primary" density="comfortable">
    <v-app-bar-nav-icon @click="drawer = !drawer" />
    <v-app-bar-title>ระบบแจ้งซ่อม</v-app-bar-title>
    <span class="text-body-2 mr-2 d-none d-sm-inline">
      {{ auth.user?.full_name }} ({{ ROLE_LABELS[auth.role] }})
    </span>
    <v-btn icon="mdi-logout" title="ออกจากระบบ" data-testid="logout" @click="logout" />
  </v-app-bar>

  <v-main>
    <v-container fluid class="pa-4">
      <slot />
    </v-container>
  </v-main>
</template>
