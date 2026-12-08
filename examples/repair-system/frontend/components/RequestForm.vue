<script setup>
// ฟอร์มแจ้งซ่อม ใช้ทั้ง "เพิ่ม" และ "แก้ไข"
// ส่งเป็น multipart/form-data เพื่อแนบไฟล์ไปพร้อมข้อมูล
import { useNotifyStore } from '~/stores/notify'

const props = defineProps({
  request: { type: Object, default: null }   // null = เพิ่มใหม่
})
const emit = defineEmits(['saved'])

const { $api } = useNuxtApp()
const notify = useNotifyStore()

const MAX_MB = 5
const ACCEPT = ['image/jpeg', 'image/png', 'application/pdf']

const form = ref(null)
const title = ref(props.request?.title || '')
const description = ref(props.request?.description || '')
const categoryId = ref(props.request?.category_id || null)
const file = ref(null)
const categories = ref([])
const saving = ref(false)
const errorText = ref('')

// กฎตรวจข้อมูลฝั่ง Frontend (ตรงกับ backend: หัวข้อ 5-150, เลือกหมวด, ไฟล์ jpg/png/pdf ≤ 5MB)
const rules = {
  title: [
    (v) => !!v?.trim() || 'กรุณากรอกหัวข้อ',
    (v) => (v?.trim().length >= 5 && v.trim().length <= 150) || 'หัวข้อต้องมี 5-150 ตัวอักษร'
  ],
  category: [(v) => !!v || 'กรุณาเลือกหมวดหมู่'],
  description: [(v) => !v || v.length <= 2000 || 'รายละเอียดยาวเกิน 2000 ตัวอักษร'],
  file: [
    (v) => {
      const f = Array.isArray(v) ? v[0] : v
      if (!f) return true
      if (!ACCEPT.includes(f.type)) return 'อนุญาตเฉพาะไฟล์ jpg, png, pdf'
      if (f.size > MAX_MB * 1024 * 1024) return `ไฟล์ต้องไม่เกิน ${MAX_MB} MB`
      return true
    }
  ]
}

async function submit() {
  errorText.value = ''
  const { valid } = await form.value.validate()
  if (!valid) return                                  // ไม่ผ่าน → ไม่ส่งไป backend

  const fd = new FormData()
  fd.append('title', title.value.trim())
  fd.append('category_id', categoryId.value)
  fd.append('description', description.value || '')
  const f = Array.isArray(file.value) ? file.value[0] : file.value
  if (f) fd.append('file', f)

  saving.value = true
  try {
    if (props.request) {
      await $api.put(`/api/requests/${props.request.id}`, fd)
    } else {
      await $api.post('/api/requests', fd)
    }
    notify.success('บันทึกข้อมูลสำเร็จ')
    emit('saved')
  } catch (err) {
    errorText.value = toErrorMessage(err)            // แสดงข้อความจาก backend (400/403/413...)
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    categories.value = (await $api.get('/api/categories')).data.data
  } catch (err) {
    errorText.value = toErrorMessage(err)
  }
})
</script>

<template>
  <v-form ref="form" @submit.prevent="submit">
    <v-text-field v-model="title" label="หัวข้อ *" :rules="rules.title" counter="150" data-testid="title" />
    <v-select
      v-model="categoryId" :items="categories" item-title="name" item-value="id"
      label="หมวดหมู่ *" :rules="rules.category" data-testid="category"
    />
    <v-textarea v-model="description" label="รายละเอียด" :rules="rules.description" rows="3" auto-grow data-testid="description" />
    <v-file-input
      v-model="file"
      :label="request ? 'เปลี่ยนไฟล์แนบ (แทนที่ไฟล์เดิม)' : 'ไฟล์แนบ (jpg, png, pdf ไม่เกิน 5 MB)'"
      accept=".jpg,.jpeg,.png,.pdf" prepend-icon="mdi-paperclip" show-size
      :rules="rules.file" data-testid="file"
    />
    <v-alert v-if="errorText" type="error" density="compact" class="mb-3" data-testid="form-error">{{ errorText }}</v-alert>
    <div class="d-flex ga-2">
      <v-spacer />
      <v-btn variant="text" to="/requests">ยกเลิก</v-btn>
      <v-btn type="submit" color="primary" :loading="saving" data-testid="save-btn">บันทึก</v-btn>
    </div>
  </v-form>
</template>
