<script setup>
// หน้า / → ส่งไปหน้าแรกตาม role
import { useAuthStore } from '~/stores/auth'
await navigateTo(useAuthStore().homePath(), { replace: true })
</script>

<template>
  <div />
</template>
