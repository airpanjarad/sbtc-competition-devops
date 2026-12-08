<script setup>
// จัดการผู้ใช้ (admin): ค้นหา + กรอง role + แบ่งหน้า + เพิ่ม/แก้ไขใน dialog + ลบพร้อมยืนยัน
import { useNotifyStore } from '~/stores/notify'

definePageMeta({ roles: ['admin'] })

const { $api } = useNuxtApp()
const notify = useNotifyStore()

const ROLES = [
  { title: 'ผู้ดูแลระบบ', value: 'admin' },
  { title: 'ช่าง (ระดับ 1)', value: 'technician' },
  { title: 'ผู้แจ้งซ่อม (ระดับ 2)', value: 'user' }
]
const headers = [
  { title: 'Username', key: 'username', sortable: false },
  { title: 'ชื่อ-สกุล', key: 'full_name', sortable: false },
  { title: 'ระดับ', key: 'role', sortable: false },
  { title: 'จัดการ', key: 'actions', sortable: false, align: 'end' }
]

const items = ref([])
const total = ref(0)
const loading = ref(false)
const page = ref(1)
const itemsPerPage = ref(10)
const search = ref('')
const role = ref(null)

async function loadItems() {
  loading.value = true
  try {
    const { data } = await $api.get('/api/users', {
      params: { page: page.value, limit: itemsPerPage.value, search: search.value || undefined, role: role.value || undefined }
    })
    items.value = data.data.items
    total.value = data.data.total
  } catch (err) {
    notify.error(toErrorMessage(err))
  } finally {
    loading.value = false
  }
}
let timer
watch(search, () => { clearTimeout(timer); timer = setTimeout(() => { page.value = 1; loadItems() }, 400) })
watch(role, () => { page.value = 1; loadItems() })
function onOptions(o) { page.value = o.page; itemsPerPage.value = o.itemsPerPage; loadItems() }

// ---------- ฟอร์มเพิ่ม/แก้ไข ----------
const dialog = ref(false)
const formRef = ref(null)
const editingId = ref(null)
const form = reactive({ username: '', full_name: '', role: 'user', password: '' })
const saving = ref(false)
const rules = {
  required: (v) => !!v || 'กรุณากรอกข้อมูล',
  username: (v) => /^[a-zA-Z0-9_]{3,50}$/.test(v || '') || 'ใช้ a-z, 0-9, _ ความยาว 3-50 ตัว',
  password: (v) => (editingId.value && !v) || (v && v.length >= 8) || 'รหัสผ่านอย่างน้อย 8 ตัวอักษร'
}

function openForm(user = null) {
  editingId.value = user?.id || null
  Object.assign(form, { username: user?.username || '', full_name: user?.full_name || '', role: user?.role || 'user', password: '' })
  dialog.value = true
}

async function save() {
  const { valid } = await formRef.value.validate()
  if (!valid) return
  saving.value = true
  try {
    if (editingId.value) {
      await $api.put(`/api/users/${editingId.value}`, { full_name: form.full_name, role: form.role, password: form.password || undefined })
    } else {
      await $api.post('/api/users', form)
    }
    notify.success('บันทึกข้อมูลสำเร็จ')
    dialog.value = false
    loadItems()
  } catch (err) {
    notify.error(toErrorMessage(err))      // เช่น 409 → "ข้อมูลซ้ำกับที่มีอยู่แล้ว"
  } finally {
    saving.value = false
  }
}

// ---------- ลบ ----------
const deleteTarget = ref(null)
const showDelete = ref(false)
async function confirmDelete() {
  try {
    await $api.delete(`/api/users/${deleteTarget.value.id}`)
    notify.success('ลบข้อมูลสำเร็จ')
    showDelete.value = false
    loadItems()
  } catch (err) {
    notify.error(toErrorMessage(err))
  }
}
</script>

<template>
  <div class="d-flex align-center mb-4">
    <h1 class="text-h5" data-testid="page-title">จัดการผู้ใช้</h1>
    <v-spacer />
    <v-btn color="primary" prepend-icon="mdi-account-plus" @click="openForm()">เพิ่มผู้ใช้</v-btn>
  </div>

  <v-card>
    <v-card-text>
      <v-row dense>
        <v-col cols="12" md="8">
          <v-text-field v-model="search" label="ค้นหา username / ชื่อ" prepend-inner-icon="mdi-magnify" clearable hide-details />
        </v-col>
        <v-col cols="12" md="4">
          <v-select v-model="role" :items="ROLES" label="ระดับ" clearable hide-details />
        </v-col>
      </v-row>
    </v-card-text>
    <v-data-table-server
      :headers="headers" :items="items" :items-length="total" :loading="loading"
      :page="page" :items-per-page="itemsPerPage" no-data-text="ไม่พบข้อมูล" items-per-page-text="แสดงต่อหน้า"
      @update:options="onOptions"
    >
      <template #[`item.role`]="{ item }">{{ ROLES.find((r) => r.value === item.role)?.title }}</template>
      <template #[`item.actions`]="{ item }">
        <v-btn icon="mdi-pencil" size="small" variant="text" @click="openForm(item)" />
        <v-btn icon="mdi-delete" size="small" variant="text" color="error" @click="deleteTarget = item; showDelete = true" />
      </template>
    </v-data-table-server>
  </v-card>

  <v-dialog v-model="dialog" max-width="480">
    <v-card :title="editingId ? 'แก้ไขผู้ใช้' : 'เพิ่มผู้ใช้'">
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="save">
          <v-text-field v-model="form.username" label="Username *" :rules="[rules.username]" :disabled="!!editingId" />
          <v-text-field v-model="form.full_name" label="ชื่อ-สกุล *" :rules="[rules.required]" />
          <v-select v-model="form.role" :items="ROLES" label="ระดับ *" />
          <v-text-field
            v-model="form.password" type="password" :rules="[rules.password]"
            :label="editingId ? 'รหัสผ่านใหม่ (เว้นว่าง = ไม่เปลี่ยน)' : 'รหัสผ่าน *'"
          />
          <div class="d-flex">
            <v-spacer />
            <v-btn variant="text" @click="dialog = false">ยกเลิก</v-btn>
            <v-btn type="submit" color="primary" :loading="saving">บันทึก</v-btn>
          </div>
        </v-form>
      </v-card-text>
    </v-card>
  </v-dialog>

  <ConfirmDialog v-model="showDelete" :message="`ต้องการลบผู้ใช้ ${deleteTarget?.username} ใช่หรือไม่?`" @confirm="confirmDelete" />
</template>
