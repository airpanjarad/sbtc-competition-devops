<script setup>
// รูปแบบที่ 2: Line Chart อุณหภูมิ/ความชื้นตามเวลา
const { $api } = useNuxtApp()
const chartData = ref({ labels: [], datasets: [] })
let timer

async function load() {
  const rows = (await $api.get('/api/sensors/history', { params: { limit: 50 } })).data.data
  chartData.value = {
    labels: rows.map((r) => new Date(r.recorded_at).toLocaleTimeString('th-TH')),
    datasets: [
      { label: 'อุณหภูมิ (°C)', data: rows.map((r) => r.temperature), borderColor: '#e53935', tension: 0.3 },
      { label: 'ความชื้น (%)', data: rows.map((r) => r.humidity), borderColor: '#1e88e5', tension: 0.3 }
    ]
  }
}
onMounted(() => { load(); timer = setInterval(load, 5000) })
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <IotNav />
  <v-card title="กราฟเส้น: อุณหภูมิและความชื้น (50 ค่าล่าสุด)">
    <v-card-text><ChartBox type="line" :data="chartData" /></v-card-text>
  </v-card>
</template>
