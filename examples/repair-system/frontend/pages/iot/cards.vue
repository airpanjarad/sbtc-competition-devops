<script setup>
// รูปแบบที่ 1: Stat Cards ค่าล่าสุด (รีเฟรชทุก 5 วินาที)
const { $api } = useNuxtApp()
const latest = ref(null)
const errorText = ref('')
let timer

const cards = computed(() => [
  { title: 'อุณหภูมิ', value: latest.value?.temperature, unit: '°C', icon: 'mdi-thermometer', color: 'red' },
  { title: 'ความชื้น', value: latest.value?.humidity, unit: '%', icon: 'mdi-water-percent', color: 'blue' },
  { title: 'ความกดอากาศ', value: latest.value?.pressure, unit: 'hPa', icon: 'mdi-gauge', color: 'purple' },
  { title: 'ความสูง', value: latest.value?.altitude, unit: 'm', icon: 'mdi-image-filter-hdr', color: 'green' }
])

async function load() {
  try {
    latest.value = (await $api.get('/api/sensors/latest')).data.data
    errorText.value = ''
  } catch (err) {
    errorText.value = toErrorMessage(err)
  }
}
onMounted(() => { load(); timer = setInterval(load, 5000) })
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <IotNav />
  <v-alert v-if="errorText" type="error" class="mb-4">{{ errorText }}</v-alert>
  <v-row>
    <v-col v-for="c in cards" :key="c.title" cols="12" sm="6" md="3">
      <v-card :color="c.color" variant="tonal">
        <v-card-text class="text-center">
          <v-icon size="48">{{ c.icon }}</v-icon>
          <div class="text-body-1">{{ c.title }}</div>
          <div class="text-h4">{{ c.value ?? '-' }} <small class="text-body-1">{{ c.unit }}</small></div>
        </v-card-text>
      </v-card>
    </v-col>
  </v-row>
  <div v-if="latest" class="text-caption mt-2">อัปเดตล่าสุด {{ new Date(latest.recorded_at).toLocaleString('th-TH') }} · {{ latest.device_id }}</div>
</template>
