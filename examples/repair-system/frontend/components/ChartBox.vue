<script setup>
// กราฟ Chart.js ใช้ซ้ำได้ทุกหน้า: <ChartBox type="line" :data="chartData" />
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)

const props = defineProps({
  type: { type: String, required: true },
  data: { type: Object, required: true },
  options: { type: Object, default: () => ({}) },
  height: { type: Number, default: 320 }
})
const canvas = ref(null)
let chart = null

onMounted(() => {
  chart = new Chart(canvas.value, {
    type: props.type,
    data: props.data,
    options: { responsive: true, maintainAspectRatio: false, ...props.options }
  })
})
watch(() => props.data, (d) => {
  if (!chart) return
  chart.data = d
  chart.update()
}, { deep: true })
onBeforeUnmount(() => chart?.destroy())
</script>

<template>
  <div :style="{ position: 'relative', height: `${height}px` }">
    <canvas ref="canvas" />
  </div>
</template>
