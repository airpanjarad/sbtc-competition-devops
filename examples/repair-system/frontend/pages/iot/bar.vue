<script setup>
// รูปแบบที่ 3: Bar Chart ค่าเฉลี่ยรายชั่วโมง
const { $api } = useNuxtApp()
const chartData = ref({ labels: [], datasets: [] })

onMounted(async () => {
  const rows = (await $api.get('/api/sensors/hourly', { params: { hours: 24 } })).data.data
  chartData.value = {
    labels: rows.map((r) => r.hour.slice(11)),
    datasets: [
      { label: 'อุณหภูมิเฉลี่ย (°C)', data: rows.map((r) => r.avg_temp), backgroundColor: '#ef5350' },
      { label: 'ความชื้นเฉลี่ย (%)', data: rows.map((r) => r.avg_hum), backgroundColor: '#42a5f5' }
    ]
  }
})
</script>

<template>
  <IotNav />
  <v-card title="กราฟแท่ง: ค่าเฉลี่ยรายชั่วโมง (24 ชม.)">
    <v-card-text><ChartBox type="bar" :data="chartData" /></v-card-text>
  </v-card>
</template>
