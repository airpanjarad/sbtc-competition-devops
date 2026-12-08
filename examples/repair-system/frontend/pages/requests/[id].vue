<script setup>
// รายละเอียดคำขอ + แก้ไข + จัดการไฟล์แนบรายไฟล์ (เปลี่ยน/ลบ/เพิ่ม)
import { useAuthStore } from '~/stores/auth'
import { useNotifyStore } from '~/stores/notify'

const route = useRoute()
const { $api } = useNuxtApp()
const config = useRuntimeConfig()
const auth = useAuthStore()
const notify = useNotifyStore()

const request = ref(null)
const errorText = ref('')
const editing = ref(false)

const canModify = computed(() =>
  request.value && (auth.role === 'admin' || (auth.role === 'user' && request.value.status === 'pending')))
const canAddFile = computed(() => request.value && auth.role !== 'user' ? true : canModify.value)

async function load() {
  try {
    const { data } = await $api.get(`/api/requests/${route.params.id}`)
    request.value = data.data
  } catch (err) {
    errorText.value = toErrorMessage(err)            // 403 / 404 → ข้อความภาษาไทย
  }
}

function fileUrl(a) {
  return `${config.public.apiBase}${a.url}`
}

// เลือกไฟล์ผ่าน input ที่ซ่อนไว้ แล้วส่งไป API ตาม action
const picker = ref(null)
let pickAction = null
function pickFile(action) {
  pickAction = action
  picker.value.value = ''
  picker.value.click()
}
async function onPicked(e) {
  const f = e.target.files[0]
  if (!f) return
  if (f.size > 5 * 1024 * 1024) return notify.error('ไฟล์ต้องไม่เกิน 5 MB')
  const fd = new FormData()
  fd.append('file', f)
  try {
    if (pickAction.type === 'replace') await $api.put(`/api/attachments/${pickAction.id}`, fd)
    else await $api.post(`/api/requests/${request.value.id}/attachments`, fd)
    notify.success(pickAction.type === 'replace' ? 'เปลี่ยนไฟล์แนบสำเร็จ' : 'อัปโหลดไฟล์สำเร็จ')
    load()
  } catch (err) {
    notify.error(toErrorMessage(err))
  }
}

const deleteFile = ref(null)
const showDelete = ref(false)
async function confirmDeleteFile() {
  try {
    await $api.delete(`/api/attachments/${deleteFile.value.id}`)
    notify.success('ลบไฟล์แนบสำเร็จ')
    showDelete.value = false
    load()
  } catch (err) {
    notify.error(toErrorMessage(err))
  }
}

function onSaved() {
  editing.value = false
  load()
}

onMounted(load)
</script>

<template>
  <v-btn variant="text" prepend-icon="mdi-arrow-left" to="/requests" class="mb-2">กลับ</v-btn>
  <v-alert v-if="errorText" type="error">{{ errorText }}</v-alert>

  <v-card v-if="request" max-width="860">
    <v-card-title class="d-flex flex-wrap align-center ga-2">
      <span>#{{ request.id }} {{ request.title }}</span>
      <StatusChip :status="request.status" />
      <v-spacer />
      <v-btn v-if="canModify && !editing" prepend-icon="mdi-pencil" variant="tonal" data-testid="edit-btn" @click="editing = true">แก้ไข</v-btn>
    </v-card-title>

    <v-card-text v-if="editing">
      <RequestForm :request="request" @saved="onSaved" />
    </v-card-text>

    <v-card-text v-else>
      <p class="mb-4" style="white-space: pre-line">{{ request.description || '-' }}</p>
      <div class="text-caption">แจ้งเมื่อ {{ new Date(request.created_at).toLocaleString('th-TH') }}</div>
    </v-card-text>

    <v-divider />
    <v-card-title class="text-subtitle-1 d-flex align-center">
      ไฟล์แนบ
      <v-spacer />
      <v-btn v-if="canAddFile" size="small" prepend-icon="mdi-upload" variant="tonal" @click="pickFile({ type: 'add' })">เพิ่มไฟล์</v-btn>
    </v-card-title>
    <v-list density="compact">
      <v-list-item v-if="!request.attachments.length" title="ไม่มีไฟล์แนบ" />
      <v-list-item
        v-for="a in request.attachments" :key="a.id"
        :title="a.original_name" :subtitle="`${(a.size_bytes / 1024).toFixed(1)} KB`"
        prepend-icon="mdi-file"
      >
        <template #append>
          <v-btn icon="mdi-download" size="small" variant="text" :href="fileUrl(a)" target="_blank" title="เปิดไฟล์" />
          <template v-if="canModify">
            <v-btn icon="mdi-file-replace" size="small" variant="text" title="เปลี่ยนไฟล์" @click="pickFile({ type: 'replace', id: a.id })" />
            <v-btn icon="mdi-delete" size="small" variant="text" color="error" title="ลบไฟล์" @click="deleteFile = a; showDelete = true" />
          </template>
        </template>
      </v-list-item>
    </v-list>
  </v-card>

  <input ref="picker" type="file" accept=".jpg,.jpeg,.png,.pdf" hidden @change="onPicked">
  <ConfirmDialog v-model="showDelete" :message="`ต้องการลบไฟล์ ${deleteFile?.original_name} ใช่หรือไม่?`" @confirm="confirmDeleteFile" />
</template>
