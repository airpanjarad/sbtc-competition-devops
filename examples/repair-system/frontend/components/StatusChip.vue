<script setup>
defineProps({ status: { type: String, required: true } })
const MAP = {
  pending: { text: 'รอดำเนินการ', color: 'grey' },
  in_progress: { text: 'กำลังซ่อม', color: 'warning' },
  done: { text: 'เสร็จแล้ว', color: 'success' }
}
</script>

<template>
  <v-chip :color="MAP[status]?.color" size="small" variant="flat">{{ MAP[status]?.text || status }}</v-chip>
</template>
