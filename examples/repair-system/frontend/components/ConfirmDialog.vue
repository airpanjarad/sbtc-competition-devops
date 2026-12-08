<script setup>
// กล่องยืนยันก่อนลบ: <ConfirmDialog v-model="show" :message="..." @confirm="doDelete" />
const show = defineModel({ type: Boolean, default: false })
defineProps({
  title: { type: String, default: 'ยืนยันการลบ' },
  message: { type: String, default: 'ต้องการลบข้อมูลนี้ใช่หรือไม่? การลบไม่สามารถย้อนกลับได้' },
  loading: { type: Boolean, default: false }
})
const emit = defineEmits(['confirm'])
</script>

<template>
  <v-dialog v-model="show" max-width="420">
    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon color="error" class="mr-2">mdi-alert</v-icon>{{ title }}
      </v-card-title>
      <v-card-text>{{ message }}</v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="show = false">ยกเลิก</v-btn>
        <v-btn color="error" variant="flat" :loading="loading" data-testid="confirm-delete" @click="emit('confirm')">ลบ</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
