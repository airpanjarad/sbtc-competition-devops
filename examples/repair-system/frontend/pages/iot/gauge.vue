<script setup>
// รูปแบบที่ 4: Gauge (doughnut ครึ่งวง) อุณหภูมิ 0-50°C และความชื้น 0-100%
const { $api } = useNuxtApp()
const latest = ref(null)
let timer

const gaugeOptions = { rotation: -90, circumference: 180, cutout: '70%', plugins: { legend: { display: false }, tooltip: { enabled: false } } }
function gauge(value, max, color) {
  const v = Math.min(Math.max(Number(value) || 0, 0), max)
  return { labels: ['ค่า', 'เหลือ'], datasets: [{ data: [v, max - v], backgroundColor: [color, '#eeeeee'], borderWidth: 0 }] }
}
const tempData = computed(() => gauge(latest.value?.temperature, 50, '#e53935'))
const humData = computed(() => gauge(latest.value?.humidity, 100, '#1e88e5'))

async function load() {
  latest.value = (await $api.get('/api/sensors/latest')).data.data
}
onMounted(() => { load(); timer = setInterval(load, 5000) })
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <IotNav />
  <v-row>
    <v-col cols="12" md="6">
      <v-card title="อุณหภูมิ" class="text-center">
        <ChartBox type="doughnut" :data="tempData" :options="gaugeOptions" :height="220" />
        <div class="text-h3 mb-4">{{ latest?.temperature ?? '-' }} °C</div>
      </v-card>
    </v-col>
    <v-col cols="12" md="6">
      <v-card title="ความชื้น" class="text-center">
        <ChartBox type="doughnut" :data="humData" :options="gaugeOptions" :height="220" />
        <div class="text-h3 mb-4">{{ latest?.humidity ?? '-' }} %</div>
      </v-card>
    </v-col>
  </v-row>
</template>
