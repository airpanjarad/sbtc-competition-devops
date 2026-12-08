<script setup>
definePageMeta({ roles: ['admin', 'user'] })
</script>

<template>
  <h1 class="text-h5 mb-4" data-testid="page-title">แจ้งซ่อมใหม่</h1>
  <v-card max-width="760">
    <v-card-text>
      <RequestForm @saved="navigateTo('/requests')" />
    </v-card-text>
  </v-card>
</template>
