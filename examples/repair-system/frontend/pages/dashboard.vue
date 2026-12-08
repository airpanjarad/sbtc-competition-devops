<script setup>
// หน้าหลักของผู้ดูแล: การ์ดสถิติ + กราฟตามหมวด + รายการล่าสุด
definePageMeta({ roles: ['admin'] })

const { $api } = useNuxtApp()
const stats = ref(null)
const errorText = ref('')

const cards = computed(() => {
  const s = stats.value
  if (!s) return []
  return [
    { title: 'ทั้งหมด', value: s.total, icon: 'mdi-clipboard-list', color: 'primary' },
    { title: 'รอดำเนินการ', value: s.byStatus.pending, icon: 'mdi-timer-sand', color: 'grey' },
    { title: 'กำลังซ่อม', value: s.byStatus.in_progress, icon: 'mdi-progress-wrench', color: 'warning' },
    { title: 'เสร็จแล้ว', value: s.byStatus.done, icon: 'mdi-check-circle', color: 'success' }
  ]
})

const chartData = computed(() => ({
  labels: stats.value?.byCategory.map((c) => c.name) || [],
  datasets: [{ label: 'จำนวนคำขอ', data: stats.value?.byCategory.map((c) => c.count) || [], backgroundColor: '#1976d2' }]
}))

onMounted(async () => {
  try {
    const { data } = await $api.get('/api/dashboard/stats')
    stats.value = data.data
  } catch (err) {
    errorText.value = toErrorMessage(err)
  }
})
</script>

<template>
  <h1 class="text-h5 mb-4" data-testid="page-title">Dashboard</h1>
  <v-alert v-if="errorText" type="error" class="mb-4">{{ errorText }}</v-alert>

  <v-row>
    <v-col v-for="c in cards" :key="c.title" cols="12" sm="6" md="3">
      <v-card :color="c.color" variant="tonal">
        <v-card-text class="d-flex align-center">
          <v-icon size="40" class="mr-3">{{ c.icon }}</v-icon>
          <div>
            <div class="text-body-2">{{ c.title }}</div>
            <div class="text-h4">{{ c.value }}</div>
          </div>
        </v-card-text>
      </v-card>
    </v-col>
  </v-row>

  <v-row v-if="stats">
    <v-col cols="12" md="7">
      <v-card title="จำนวนคำขอตามหมวดหมู่">
        <v-card-text><ChartBox type="bar" :data="chartData" /></v-card-text>
      </v-card>
    </v-col>
    <v-col cols="12" md="5">
      <v-card title="คำขอล่าสุด">
        <v-list density="compact">
          <v-list-item v-for="r in stats.latest" :key="r.id" :to="`/requests/${r.id}`" :title="r.title">
            <template #append><StatusChip :status="r.status" /></template>
          </v-list-item>
        </v-list>
      </v-card>
    </v-col>
  </v-row>
</template>
