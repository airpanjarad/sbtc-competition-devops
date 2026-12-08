<script setup>
// รูปแบบที่ 5: ตารางข้อมูลแบ่งหน้า (server-side pagination)
const { $api } = useNuxtApp()
const items = ref([])
const total = ref(0)
const loading = ref(false)
const headers = [
  { title: 'เวลา', key: 'recorded_at', sortable: false },
  { title: 'อุปกรณ์', key: 'device_id', sortable: false },
  { title: 'อุณหภูมิ (°C)', key: 'temperature', sortable: false },
  { title: 'ความชื้น (%)', key: 'humidity', sortable: false },
  { title: 'ความกดอากาศ (hPa)', key: 'pressure', sortable: false }
]

async function load({ page, itemsPerPage }) {
  loading.value = true
  try {
    const { data } = await $api.get('/api/sensors', { params: { page, limit: itemsPerPage } })
    items.value = data.data.items
    total.value = data.data.total
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <IotNav />
  <v-card title="ตารางข้อมูลเซนเซอร์">
    <v-data-table-server
      :headers="headers" :items="items" :items-length="total" :loading="loading"
      :items-per-page="10" no-data-text="ไม่มีข้อมูล" items-per-page-text="แสดงต่อหน้า"
      @update:options="load"
    >
      <template #[`item.recorded_at`]="{ item }">{{ new Date(item.recorded_at).toLocaleString('th-TH') }}</template>
    </v-data-table-server>
  </v-card>
</template>
