# เฉลย Lab C — Design + Frontend + Dashboard

> ⚠️ เปิดดูหลังทำและตรวจตาม "ตรวจผ่านเมื่อ" แล้วเท่านั้น · โจทย์: [lab-C-frontend.md](lab-C-frontend.md)
> โค้ดเฉลยทุกไฟล์ **ทดสอบแล้ว**: `nuxt build` ผ่าน · E2E Playwright 3/3 ผ่านบน Chromium (ต่อกับ API จำลอง)
> ไฟล์ที่ **ไม่เปลี่ยน** จากต้นแบบ: `nuxt.config.ts`, `app.vue`, `plugins/{api,vuetify}.js`, `stores/notify.js`, `middleware/auth.global.js`, `utils/errorMessage.js`, `components/{AppSnackbar,ConfirmDialog,ChartBox}.vue`, `pages/{login,index}.vue`, `layouts/blank.vue` → ดู [examples/repair-system/frontend](../../examples/repair-system/frontend/)

---

## เฉลย C1 — Flowchart + Use Case
### Login Flow
```mermaid
flowchart TD
  A([เริ่ม]) --> B[/กรอก username และ password/]
  B --> C{กรอกครบและรหัส 8 ตัวขึ้นไป}
  C -- ไม่ --> C1[/แสดงข้อความใต้ช่อง/] --> B
  C -- ใช่ --> D[POST /api/auth/login]
  D --> E{ถูกต้อง}
  E -- ไม่ --> E1[/แสดง ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง/] --> B
  E -- ใช่ --> F[เก็บ JWT และข้อมูลผู้ใช้]
  F --> G{role}
  G -- admin --> H[หน้า Dashboard]
  G -- staff --> I[หน้าคิวคำขอยืม]
  G -- borrower --> J[หน้ารายการอุปกรณ์]
  H --> Z([จบ])
  I --> Z
  J --> Z
```
### ผังงานผู้ใช้ระดับ 1 — เจ้าหน้าที่
```mermaid
flowchart TD
  A([เริ่ม]) --> B[Login role staff]
  B --> C[/แสดงคำขอที่รออนุมัติ/]
  C --> D{เลือกคำขอ}
  D -- อนุมัติ --> E{อุปกรณ์ว่างหรือไม่}
  E -- ไม่ว่าง --> E1[/แจ้ง อนุมัติไม่ได้ อุปกรณ์ถูกยืมอยู่/] --> C
  E -- ว่าง --> F[เปลี่ยนคำขอเป็นอนุมัติ และอุปกรณ์เป็นถูกยืม] --> C
  D -- ปฏิเสธ --> G{ยืนยันการปฏิเสธ}
  G -- ยืนยัน --> H[เปลี่ยนคำขอเป็นไม่อนุมัติ] --> C
  G -- ยกเลิก --> C
  D -- รับคืน --> I[บันทึกเวลาคืน และอุปกรณ์กลับเป็นว่าง] --> C
  C --> Z{ออกจากระบบ}
  Z -- ใช่ --> X([จบ])
```
### ผังงานผู้ใช้ระดับ 2 — ผู้ยืม
```mermaid
flowchart TD
  A([เริ่ม]) --> B[Login role borrower]
  B --> C[/ค้นหาอุปกรณ์ที่ว่าง/]
  C --> D[กดขอยืม]
  D --> E[/กรอกวันยืม วันคืน วัตถุประสงค์ แนบไฟล์/]
  E --> F{ข้อมูลถูกต้อง}
  F -- ไม่ --> F1[/แสดงข้อความแจ้งเตือน/] --> E
  F -- ใช่ --> G[ส่งคำขอ] --> H[/บันทึกข้อมูลสำเร็จ/]
  H --> I[/คำขอยืมของฉัน/]
  I --> J{สถานะรออนุมัติ}
  J -- ใช่ --> K{แก้ไขหรือยกเลิก}
  K -- แก้ไข --> E
  K -- ยกเลิก --> L[ลบคำขอ] --> I
  J -- ไม่ --> M([จบ])
```
ผังผู้ดูแล: เหมือน [04 §2.2](../04-software-design.md#22-ผังงานผู้ดูแลระบบ-admin) แต่เปลี่ยน "คำขอแจ้งซ่อม/หมวดหมู่" เป็น "จัดการอุปกรณ์ (เพิ่ม/แก้/ลบ + รูป)"

### Use Case
```
            ┌──────────────── ระบบยืม-คืนอุปกรณ์ ────────────────┐
 (Admin) ───┼── (จัดการผู้ใช้)   (จัดการอุปกรณ์) ┄<<extend>>┄ (อัปโหลดรูป)
     │      │── (ดู Dashboard)                                  │
 (Staff) ───┼── (ดู Dashboard)   (อนุมัติ/ปฏิเสธคำขอ)   (รับคืนอุปกรณ์)
(Borrower)──┼── (ค้นหาอุปกรณ์)   (ขอยืม) ┄<<extend>>┄ (แนบไฟล์)   │
            │── (แก้ไข/ยกเลิกคำขอของตัวเอง)                     │
            │   ทุก use case ┄<<include>>┄► (เข้าสู่ระบบ)         │
            └────────────────────────────────────────────────────┘
```
**จุดที่พลาดบ่อย**: จุดตัดสินใจมีทางออกทางเดียว · ใช้สี่เหลี่ยมธรรมดาแทนการรับข้อมูล · Use Case ลืมเส้นแบ่งขอบเขตระบบ / ใช้ include กับ extend สลับกัน

---

## เฉลย C2 — UI Mockup (โครงที่ควรมี)
```
Login                           Dashboard (admin, staff)
┌──────────────────────┐        │ [รออนุมัติ 3] [กำลังยืม 5] [เกินกำหนด 1] [ว่าง 12] │
│ 🧰 ระบบยืม-คืนอุปกรณ์  │        │ ┌─ แท่ง: อุปกรณ์ยอดนิยม ─┐ ┌─ โดนัท: สถานะ ─┐        │
│ ชื่อผู้ใช้ [________]  │
│ รหัสผ่าน [________]👁 │        จัดการอุปกรณ์ (admin)               [+ เพิ่มอุปกรณ์]
│ [   เข้าสู่ระบบ   ]    │        │ 🔍[ค้นหา] สถานะ[▼] หมวด[▼]                          │
└──────────────────────┘        │ รูป │ รหัส │ ชื่อ │ หมวด │ สถานะ │ ✏️ 🗑 │ « 1 2 »    │

คิวคำขอ (staff)                              ขอยืม (borrower)
│ สถานะ[รออนุมัติ▼] 🔍[ค้นหา]               │ อุปกรณ์*  [NB-001 — Notebook ▼]
│ # │ อุปกรณ์ │ ผู้ยืม │ วันยืม–คืน │ [อนุมัติ][ปฏิเสธ] │ วันยืม* [__] วันคืน* [__]
│ 7 │ NB-001  │ ก้องภพ │ 10–12 ธ.ค. │ [รับคืน]          │ วัตถุประสงค์* [_______] (10-255)
                                             │ 📎 ไฟล์บันทึกขอยืม   [ยกเลิก][ส่งคำขอ]
```

---

## เฉลย C3 — ตั้งโปรเจกต์
ใช้ไฟล์ต้นแบบทั้งชุด (nuxt.config.ts, plugins/api.js, utils/errorMessage.js, stores/notify.js, AppSnackbar) — อธิบายไว้ใน [06 §2, §7](../06-frontend.md#2-ตั้งค่าหลัก)
ถ้า B ยังไม่เสร็จ ให้ทำ **API จำลอง** ด้วย Express ไฟล์เดียวเพื่อพัฒนาต่อได้ (ตัวอย่างที่ใช้ทดสอบเฉลยนี้):
```js
// mock-api.cjs — รัน: node mock-api.cjs แล้วตั้ง NUXT_PUBLIC_API_BASE=http://localhost:7100
const express = require('express'); const cors = require('cors'); const jwt = require('jsonwebtoken'); const multer = require('multer')
const app = express(); app.use(cors()); app.use(express.json())
const ok = (r, data, message = 'ok', s = 200) => r.status(s).json({ status: 'success', message, data })
const users = { staff1: { id: 2, full_name: 'เจ้าหน้าที่', role: 'staff' }, borrower1: { id: 3, full_name: 'ผู้ยืม', role: 'borrower' } }
app.post('/api/auth/login', (q, r) => {
  const u = users[q.body.username]
  if (!u || q.body.password !== '12345678') return r.status(401).json({ status: 'error', message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' })
  ok(r, { token: jwt.sign(u, 'x', { expiresIn: '1h' }), user: u })
})
app.get('/api/equipment', (q, r) => ok(r, { items: [{ id: 1, code: 'NB-001', name: 'Notebook', status: 'available', category_name: 'โน้ตบุ๊ก' }], total: 1, page: 1, limit: 10 }))
app.get('/api/loans', (q, r) => ok(r, { items: [], total: 0, page: 1, limit: 10 }))
app.post('/api/loans', multer().single('file'), (q, r) => ok(r, { id: 2 }, 'บันทึกข้อมูลสำเร็จ', 201))
app.listen(7100)
```
> ⚠️ บน macOS พอร์ต 7000 ชน AirPlay — ใช้ 7100 ตอนซ้อมบน Mac

---

## เฉลย C4 — Login + สิทธิ์
`stores/auth.js` เปลี่ยนเฉพาะหน้าแรกของแต่ละ role:
```js
homePath() {
  return { admin: '/dashboard', staff: '/loans', borrower: '/equipment' }[this.role] || '/login'
}
```
`layouts/default.vue` (ส่วนที่เปลี่ยน — ชื่อ role และเมนู):
```js
const ROLE_LABELS = { admin: 'ผู้ดูแลระบบ', staff: 'เจ้าหน้าที่', borrower: 'ผู้ยืม' }

// เมนูตามสิทธิ์ของแต่ละระดับ
const menus = computed(() => {
  const all = [
    { title: 'Dashboard', icon: 'mdi-view-dashboard', to: '/dashboard', roles: ['admin', 'staff'] },
    { title: 'อุปกรณ์', icon: 'mdi-laptop', to: '/equipment', roles: ['admin', 'staff', 'borrower'] },
    { title: 'คำขอยืม', icon: 'mdi-clipboard-text-clock', to: '/loans', roles: ['admin', 'staff', 'borrower'] },
    { title: 'ขอยืมอุปกรณ์', icon: 'mdi-plus-circle', to: '/loans/new', roles: ['borrower'] },
    { title: 'IoT Dashboard', icon: 'mdi-thermometer', to: '/iot/cards', roles: ['admin', 'staff', 'borrower'] }
  ]
  return all.filter((m) => m.roles.includes(auth.role))
})
```
สิทธิ์ของแต่ละหน้า (`definePageMeta`): `dashboard.vue` → `roles: ['admin', 'staff']` · `loans/new.vue` → `roles: ['borrower']` · หน้าอื่นทุก role ที่ login
**จุดที่พลาดบ่อย**: ซ่อนแค่เมนูแต่ไม่ใส่ `meta.roles` → พิมพ์ URL ตรงก็เข้าได้ · ลืมว่า backend ต้องตรวจสิทธิ์ซ้ำ (หน้าเว็บกันได้แค่ UX)

---

## เฉลย C5 — หน้าอุปกรณ์
`components/LoanStatusChip.vue` (ป้ายสถานะใช้ร่วมกันทั้งอุปกรณ์และคำขอ)
```vue
<script setup>
defineProps({ status: { type: String, required: true } })
const MAP = {
  pending: { text: 'รออนุมัติ', color: 'grey' },
  approved: { text: 'อนุมัติแล้ว (กำลังยืม)', color: 'info' },
  rejected: { text: 'ไม่อนุมัติ', color: 'error' },
  returned: { text: 'คืนแล้ว', color: 'success' },
  available: { text: 'ว่าง', color: 'success' },
  borrowed: { text: 'ถูกยืม', color: 'warning' },
  maintenance: { text: 'ซ่อมบำรุง', color: 'grey' }
}
</script>

<template>
  <v-chip :color="MAP[status]?.color" size="small" variant="flat">{{ MAP[status]?.text || status }}</v-chip>
</template>
```
`components/EquipmentForm.vue`
```vue
<script setup>
// ฟอร์มเพิ่ม/แก้ไขอุปกรณ์ (admin) พร้อมรูปภาพ — ใช้ใน dialog ของหน้าอุปกรณ์
import { useNotifyStore } from '~/stores/notify'

const props = defineProps({
  item: { type: Object, default: null },        // null = เพิ่มใหม่
  categories: { type: Array, default: () => [] }
})
const emit = defineEmits(['saved', 'cancel'])
const { $api } = useNuxtApp()
const notify = useNotifyStore()

const STATUSES = [
  { title: 'ว่าง', value: 'available' },
  { title: 'ถูกยืม', value: 'borrowed' },
  { title: 'ซ่อมบำรุง', value: 'maintenance' }
]
const formRef = ref(null)
const form = reactive({
  code: props.item?.code || '',
  name: props.item?.name || '',
  category_id: props.item?.category_id || null,
  status: props.item?.status || 'available'
})
const image = ref(null)
const saving = ref(false)
const errorText = ref('')

const rules = {
  code: [(v) => /^[A-Z0-9-]{3,30}$/.test(v || '') || 'รหัสใช้ A-Z, 0-9, - ความยาว 3-30 ตัว'],
  name: [(v) => (v?.trim().length >= 2 && v.trim().length <= 150) || 'ชื่ออุปกรณ์ต้องมี 2-150 ตัวอักษร'],
  category: [(v) => !!v || 'กรุณาเลือกหมวดหมู่'],
  image: [(v) => {
    const f = Array.isArray(v) ? v[0] : v
    if (!f) return true
    if (!['image/jpeg', 'image/png'].includes(f.type)) return 'รูปต้องเป็น jpg หรือ png'
    return f.size <= 5 * 1024 * 1024 || 'รูปต้องไม่เกิน 5 MB'
  }]
}

async function save() {
  errorText.value = ''
  const { valid } = await formRef.value.validate()
  if (!valid) return
  const fd = new FormData()
  Object.entries(form).forEach(([k, v]) => fd.append(k, v))
  const f = Array.isArray(image.value) ? image.value[0] : image.value
  if (f) fd.append('image', f)
  saving.value = true
  try {
    if (props.item) await $api.put(`/api/equipment/${props.item.id}`, fd)
    else await $api.post('/api/equipment', fd)
    notify.success('บันทึกข้อมูลสำเร็จ')
    emit('saved')
  } catch (err) {
    errorText.value = toErrorMessage(err)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <v-form ref="formRef" @submit.prevent="save">
    <v-text-field v-model="form.code" label="รหัสอุปกรณ์ *" :rules="rules.code" hint="เช่น NB-007" @update:model-value="(v) => (form.code = v.toUpperCase())" />
    <v-text-field v-model="form.name" label="ชื่ออุปกรณ์ *" :rules="rules.name" />
    <v-select v-model="form.category_id" :items="categories" item-title="name" item-value="id" label="หมวดหมู่ *" :rules="rules.category" />
    <v-select v-model="form.status" :items="STATUSES" label="สถานะ" />
    <v-file-input v-model="image" :label="item ? 'เปลี่ยนรูป (แทนรูปเดิม)' : 'รูปภาพ (jpg/png ไม่เกิน 5 MB)'" accept=".jpg,.jpeg,.png" prepend-icon="mdi-camera" :rules="rules.image" />
    <v-alert v-if="errorText" type="error" density="compact" class="mb-3">{{ errorText }}</v-alert>
    <div class="d-flex">
      <v-spacer />
      <v-btn variant="text" @click="emit('cancel')">ยกเลิก</v-btn>
      <v-btn type="submit" color="primary" :loading="saving">บันทึก</v-btn>
    </div>
  </v-form>
</template>
```
`pages/equipment/index.vue`
```vue
<script setup>
// อุปกรณ์: ทุก role ค้นหา/กรอง/แบ่งหน้า · borrower กด "ขอยืม" · admin เพิ่ม/แก้/ลบ (มีรูป + ยืนยันก่อนลบ)
import { useAuthStore } from '~/stores/auth'
import { useNotifyStore } from '~/stores/notify'

const { $api } = useNuxtApp()
const config = useRuntimeConfig()
const auth = useAuthStore()
const notify = useNotifyStore()

const items = ref([])
const total = ref(0)
const loading = ref(false)
const page = ref(1)
const itemsPerPage = ref(10)
const search = ref('')
const status = ref(auth.role === 'borrower' ? 'available' : null)
const categoryId = ref(null)
const categories = ref([])

const STATUS_OPTIONS = [
  { title: 'ว่าง', value: 'available' },
  { title: 'ถูกยืม', value: 'borrowed' },
  { title: 'ซ่อมบำรุง', value: 'maintenance' }
]
const headers = [
  { title: 'รูป', key: 'image_url', sortable: false, width: 80 },
  { title: 'รหัส', key: 'code', sortable: false },
  { title: 'ชื่ออุปกรณ์', key: 'name', sortable: false },
  { title: 'หมวด', key: 'category_name', sortable: false },
  { title: 'สถานะ', key: 'status', sortable: false },
  { title: '', key: 'actions', sortable: false, align: 'end' }
]

async function loadItems() {
  loading.value = true
  try {
    const { data } = await $api.get('/api/equipment', {
      params: { page: page.value, limit: itemsPerPage.value, search: search.value || undefined, status: status.value || undefined, category_id: categoryId.value || undefined }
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
watch([status, categoryId], () => { page.value = 1; loadItems() })
function onOptions(o) { page.value = o.page; itemsPerPage.value = o.itemsPerPage; loadItems() }

// admin: dialog เพิ่ม/แก้ไข
const dialog = ref(false)
const editing = ref(null)
function openForm(item = null) { editing.value = item; dialog.value = true }
function onSaved() { dialog.value = false; loadItems() }

// admin: ลบ (ยืนยันก่อน)
const deleteTarget = ref(null)
const showDelete = ref(false)
async function confirmDelete() {
  try {
    await $api.delete(`/api/equipment/${deleteTarget.value.id}`)
    notify.success('ลบข้อมูลสำเร็จ')
    showDelete.value = false
    loadItems()
  } catch (err) {
    notify.error(toErrorMessage(err))     // 409 → "ข้อมูลซ้ำกับที่มีอยู่แล้ว: ลบไม่ได้ เพราะมีประวัติการยืม..."
  }
}

onMounted(async () => {
  try { categories.value = (await $api.get('/api/categories')).data.data } catch (err) { notify.error(toErrorMessage(err)) }
})
</script>

<template>
  <div class="d-flex align-center mb-4">
    <h1 class="text-h5" data-testid="page-title">อุปกรณ์</h1>
    <v-spacer />
    <v-btn v-if="auth.role === 'admin'" color="primary" prepend-icon="mdi-plus" @click="openForm()">เพิ่มอุปกรณ์</v-btn>
  </div>

  <v-card>
    <v-card-text>
      <v-row dense>
        <v-col cols="12" md="5"><v-text-field v-model="search" label="ค้นหารหัส/ชื่อ" prepend-inner-icon="mdi-magnify" clearable hide-details /></v-col>
        <v-col cols="6" md="3"><v-select v-model="status" :items="STATUS_OPTIONS" label="สถานะ" clearable hide-details /></v-col>
        <v-col cols="6" md="4"><v-select v-model="categoryId" :items="categories" item-title="name" item-value="id" label="หมวดหมู่" clearable hide-details /></v-col>
      </v-row>
    </v-card-text>
    <v-data-table-server
      :headers="headers" :items="items" :items-length="total" :loading="loading"
      :page="page" :items-per-page="itemsPerPage" no-data-text="ไม่พบอุปกรณ์" items-per-page-text="แสดงต่อหน้า"
      @update:options="onOptions"
    >
      <template #[`item.image_url`]="{ item }">
        <v-avatar rounded size="48" color="grey-lighten-3">
          <v-img v-if="item.image_url" :src="`${config.public.apiBase}${item.image_url}`" cover />
          <v-icon v-else>mdi-image-off</v-icon>
        </v-avatar>
      </template>
      <template #[`item.status`]="{ item }"><LoanStatusChip :status="item.status" /></template>
      <template #[`item.actions`]="{ item }">
        <v-btn
          v-if="auth.role === 'borrower'" size="small" color="primary" variant="tonal" :disabled="item.status !== 'available'"
          :to="`/loans/new?equipment=${item.id}`" data-testid="borrow-btn"
        >ขอยืม</v-btn>
        <template v-if="auth.role === 'admin'">
          <v-btn icon="mdi-pencil" size="small" variant="text" @click="openForm(item)" />
          <v-btn icon="mdi-delete" size="small" variant="text" color="error" @click="deleteTarget = item; showDelete = true" />
        </template>
      </template>
    </v-data-table-server>
  </v-card>

  <v-dialog v-model="dialog" max-width="520">
    <v-card :title="editing ? 'แก้ไขอุปกรณ์' : 'เพิ่มอุปกรณ์'">
      <v-card-text>
        <EquipmentForm :key="editing?.id || 'new'" :item="editing" :categories="categories" @saved="onSaved" @cancel="dialog = false" />
      </v-card-text>
    </v-card>
  </v-dialog>
  <ConfirmDialog v-model="showDelete" :message="`ต้องการลบอุปกรณ์ ${deleteTarget?.code} ${deleteTarget?.name} ใช่หรือไม่?`" @confirm="confirmDelete" />
</template>
```
**จุดที่พลาดบ่อย**: ใส่ `:key` ให้ EquipmentForm ไม่ได้ → เปิด dialog แก้ไขรายการที่ 2 แล้วฟอร์มยังเป็นค่ารายการแรก · แสดงรูปด้วย path `/uploads/...` ตรง ๆ (ต้องต่อ `apiBase` ข้างหน้า เพราะไฟล์อยู่ฝั่ง backend)

---

## เฉลย C6 — ฟอร์มขอยืม
`components/LoanForm.vue`
```vue
<script setup>
// ฟอร์มขอยืม/แก้ไขคำขอ (borrower) — multipart พร้อมไฟล์แนบ + validate ก่อนส่ง
import { useNotifyStore } from '~/stores/notify'

const props = defineProps({
  loan: { type: Object, default: null },             // null = ขอยืมใหม่
  equipmentId: { type: [Number, String], default: null }
})
const emit = defineEmits(['saved'])
const { $api } = useNuxtApp()
const notify = useNotifyStore()

const today = new Date().toISOString().slice(0, 10)
const toDate = (v) => (v ? String(v).slice(0, 10) : '')
const formRef = ref(null)
const equipmentIdModel = ref(props.loan?.equipment_id || (props.equipmentId ? Number(props.equipmentId) : null))
const purpose = ref(props.loan?.purpose || '')
const borrowDate = ref(toDate(props.loan?.borrow_date) || today)
const dueDate = ref(toDate(props.loan?.due_date) || '')
const file = ref(null)
const equipment = ref([])
const saving = ref(false)
const errorText = ref('')

const daysBetween = (a, b) => (new Date(b) - new Date(a)) / 86400000
const rules = {
  equipment: [(v) => !!v || 'กรุณาเลือกอุปกรณ์'],
  purpose: [(v) => (v?.trim().length >= 10 && v.trim().length <= 255) || 'วัตถุประสงค์ต้องมี 10-255 ตัวอักษร'],
  borrow: [(v) => !!v || 'กรุณาเลือกวันยืม'],
  due: [
    (v) => !!v || 'กรุณาเลือกวันคืน',
    (v) => daysBetween(borrowDate.value, v) >= 0 || 'วันคืนต้องไม่ก่อนวันยืม',
    (v) => daysBetween(borrowDate.value, v) <= 30 || 'ยืมได้ไม่เกิน 30 วัน'
  ],
  file: [(v) => {
    const f = Array.isArray(v) ? v[0] : v
    if (!f) return true
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(f.type)) return 'อนุญาตเฉพาะไฟล์ jpg, png, pdf'
    return f.size <= 5 * 1024 * 1024 || 'ไฟล์ต้องไม่เกิน 5 MB'
  }]
}
// เปลี่ยนวันยืมแล้วให้ตรวจวันคืนใหม่
watch(borrowDate, () => formRef.value?.validate())

async function submit() {
  errorText.value = ''
  const { valid } = await formRef.value.validate()
  if (!valid) return
  const fd = new FormData()
  fd.append('equipment_id', equipmentIdModel.value)
  fd.append('purpose', purpose.value.trim())
  fd.append('borrow_date', borrowDate.value)
  fd.append('due_date', dueDate.value)
  const f = Array.isArray(file.value) ? file.value[0] : file.value
  if (f) fd.append('file', f)
  saving.value = true
  try {
    if (props.loan) await $api.put(`/api/loans/${props.loan.id}`, fd)
    else await $api.post('/api/loans', fd)
    notify.success('บันทึกข้อมูลสำเร็จ')
    emit('saved')
  } catch (err) {
    errorText.value = toErrorMessage(err)     // 409 → อุปกรณ์ไม่ว่าง
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    // แสดงเฉพาะอุปกรณ์ที่ว่าง (+ ตัวที่เลือกอยู่เดิมตอนแก้ไข)
    const { data } = await $api.get('/api/equipment', { params: { status: 'available', limit: 100 } })
    equipment.value = data.data.items.map((e) => ({ title: `${e.code} — ${e.name}`, value: e.id }))
    if (props.loan && !equipment.value.some((e) => e.value === props.loan.equipment_id)) {
      equipment.value.unshift({ title: `อุปกรณ์เดิม #${props.loan.equipment_id}`, value: props.loan.equipment_id })
    }
  } catch (err) {
    errorText.value = toErrorMessage(err)
  }
})
</script>

<template>
  <v-form ref="formRef" @submit.prevent="submit">
    <v-select v-model="equipmentIdModel" :items="equipment" label="อุปกรณ์ *" :rules="rules.equipment" data-testid="equipment" />
    <v-row dense>
      <v-col cols="12" sm="6"><v-text-field v-model="borrowDate" type="date" label="วันยืม *" :rules="rules.borrow" data-testid="borrow-date" /></v-col>
      <v-col cols="12" sm="6"><v-text-field v-model="dueDate" type="date" label="วันคืน *" :rules="rules.due" data-testid="due-date" /></v-col>
    </v-row>
    <v-textarea v-model="purpose" label="วัตถุประสงค์ *" :rules="rules.purpose" counter="255" rows="2" auto-grow data-testid="purpose" />
    <v-file-input
      v-model="file" :label="loan ? 'เปลี่ยนไฟล์แนบ (แทนไฟล์เดิม)' : 'ไฟล์บันทึกขอยืม (jpg, png, pdf ไม่เกิน 5 MB)'"
      accept=".jpg,.jpeg,.png,.pdf" prepend-icon="mdi-paperclip" show-size :rules="rules.file" data-testid="file"
    />
    <v-alert v-if="errorText" type="error" density="compact" class="mb-3" data-testid="form-error">{{ errorText }}</v-alert>
    <div class="d-flex">
      <v-spacer />
      <v-btn variant="text" to="/loans">ยกเลิก</v-btn>
      <v-btn type="submit" color="primary" :loading="saving" data-testid="save-btn">ส่งคำขอ</v-btn>
    </div>
  </v-form>
</template>
```
`pages/loans/new.vue`
```vue
<script setup>
definePageMeta({ roles: ['borrower'] })
const route = useRoute()
</script>

<template>
  <h1 class="text-h5 mb-4" data-testid="page-title">ขอยืมอุปกรณ์</h1>
  <v-card max-width="720">
    <v-card-text>
      <LoanForm :equipment-id="route.query.equipment" @saved="navigateTo('/loans')" />
    </v-card-text>
  </v-card>
</template>
```
**จุดที่พลาดบ่อย**: เปลี่ยนวันยืมแล้วไม่ตรวจวันคืนใหม่ (`watch(borrowDate, ...)`) · ส่งวันที่แบบ `toLocaleDateString` (ได้ `9/12/2569`) แทน `YYYY-MM-DD` · ตอนแก้ไข อุปกรณ์เดิมสถานะไม่ใช่ "ว่าง" แล้วหายจาก dropdown (เฉลยเติมกลับเข้าไป)

---

## เฉลย C7 — หน้าคำขอยืม + Dashboard
`pages/loans/index.vue`
```vue
<script setup>
// คำขอยืม: borrower เห็นของตัวเอง (ยกเลิก/แก้ไขตอนรออนุมัติ) · staff/admin เห็นทั้งหมด (อนุมัติ/ปฏิเสธ/รับคืน)
import { useAuthStore } from '~/stores/auth'
import { useNotifyStore } from '~/stores/notify'

const { $api } = useNuxtApp()
const auth = useAuthStore()
const notify = useNotifyStore()
const isStaff = computed(() => ['staff', 'admin'].includes(auth.role))

const items = ref([])
const total = ref(0)
const loading = ref(false)
const page = ref(1)
const itemsPerPage = ref(10)
const search = ref('')
const status = ref(isStaff.value ? 'pending' : null)    // เจ้าหน้าที่เปิดมาเห็นคิวรออนุมัติก่อน

const STATUS_OPTIONS = [
  { title: 'รออนุมัติ', value: 'pending' },
  { title: 'อนุมัติแล้ว', value: 'approved' },
  { title: 'ไม่อนุมัติ', value: 'rejected' },
  { title: 'คืนแล้ว', value: 'returned' }
]
const headers = computed(() => [
  { title: '#', key: 'id', sortable: false, width: 60 },
  { title: 'อุปกรณ์', key: 'equipment_name', sortable: false },
  ...(isStaff.value ? [{ title: 'ผู้ยืม', key: 'borrower_name', sortable: false }] : []),
  { title: 'วันยืม - คืน', key: 'dates', sortable: false },
  { title: 'สถานะ', key: 'status', sortable: false },
  { title: 'จัดการ', key: 'actions', sortable: false, align: 'end' }
])
const fmt = (d) => (d ? new Date(d).toLocaleDateString('th-TH') : '-')

async function loadItems() {
  loading.value = true
  try {
    const { data } = await $api.get('/api/loans', {
      params: { page: page.value, limit: itemsPerPage.value, search: search.value || undefined, status: status.value || undefined }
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
watch(status, () => { page.value = 1; loadItems() })
function onOptions(o) { page.value = o.page; itemsPerPage.value = o.itemsPerPage; loadItems() }

async function act(item, action, okText) {
  try {
    await $api.patch(`/api/loans/${item.id}/${action}`)
    notify.success(okText)
    loadItems()
  } catch (err) {
    notify.error(toErrorMessage(err))       // 409 อุปกรณ์ไม่ว่าง / 400 สถานะไม่ถูก
  }
}

// ยืนยันก่อน "ปฏิเสธ" และ "ยกเลิกคำขอ"
const confirm = reactive({ show: false, item: null, mode: '' })
function ask(item, mode) { Object.assign(confirm, { show: true, item, mode }) }
async function onConfirm() {
  const { item, mode } = confirm
  confirm.show = false
  if (mode === 'reject') return act(item, 'reject', 'ปฏิเสธคำขอแล้ว')
  try {
    await $api.delete(`/api/loans/${item.id}`)
    notify.success('ยกเลิกคำขอสำเร็จ')
    loadItems()
  } catch (err) {
    notify.error(toErrorMessage(err))
  }
}
</script>

<template>
  <div class="d-flex align-center mb-4">
    <h1 class="text-h5" data-testid="page-title">{{ isStaff ? 'คำขอยืม (เจ้าหน้าที่)' : 'คำขอยืมของฉัน' }}</h1>
    <v-spacer />
    <v-btn v-if="auth.role === 'borrower'" color="primary" prepend-icon="mdi-plus" to="/loans/new" data-testid="new-loan">ขอยืมอุปกรณ์</v-btn>
  </div>
  <v-card>
    <v-card-text>
      <v-row dense>
        <v-col cols="12" md="8"><v-text-field v-model="search" label="ค้นหาอุปกรณ์/วัตถุประสงค์" prepend-inner-icon="mdi-magnify" clearable hide-details /></v-col>
        <v-col cols="12" md="4"><v-select v-model="status" :items="STATUS_OPTIONS" label="สถานะ" clearable hide-details data-testid="status-filter" /></v-col>
      </v-row>
    </v-card-text>
    <v-data-table-server
      :headers="headers" :items="items" :items-length="total" :loading="loading"
      :page="page" :items-per-page="itemsPerPage" no-data-text="ไม่พบคำขอ" items-per-page-text="แสดงต่อหน้า"
      @update:options="onOptions"
    >
      <template #[`item.equipment_name`]="{ item }">
        <NuxtLink :to="`/loans/${item.id}`">{{ item.equipment_code }} {{ item.equipment_name }}</NuxtLink>
        <v-icon v-if="item.attachment_count" size="small" class="ml-1">mdi-paperclip</v-icon>
      </template>
      <template #[`item.dates`]="{ item }">{{ fmt(item.borrow_date) }} – {{ fmt(item.due_date) }}</template>
      <template #[`item.status`]="{ item }"><LoanStatusChip :status="item.status" /></template>
      <template #[`item.actions`]="{ item }">
        <template v-if="isStaff">
          <v-btn v-if="item.status === 'pending'" size="small" color="success" variant="tonal" class="mr-1" data-testid="approve-btn" @click="act(item, 'approve', 'อนุมัติสำเร็จ')">อนุมัติ</v-btn>
          <v-btn v-if="item.status === 'pending'" size="small" color="error" variant="tonal" @click="ask(item, 'reject')">ปฏิเสธ</v-btn>
          <v-btn v-if="item.status === 'approved'" size="small" color="info" variant="tonal" @click="act(item, 'return', 'รับคืนสำเร็จ')">รับคืน</v-btn>
        </template>
        <template v-else-if="item.status === 'pending'">
          <v-btn icon="mdi-pencil" size="small" variant="text" :to="`/loans/${item.id}`" title="แก้ไข" />
          <v-btn icon="mdi-close-circle" size="small" variant="text" color="error" title="ยกเลิกคำขอ" @click="ask(item, 'cancel')" />
        </template>
      </template>
    </v-data-table-server>
  </v-card>
  <ConfirmDialog
    v-model="confirm.show"
    :title="confirm.mode === 'reject' ? 'ยืนยันการปฏิเสธ' : 'ยืนยันการยกเลิกคำขอ'"
    :message="`${confirm.mode === 'reject' ? 'ปฏิเสธ' : 'ยกเลิก'}คำขอยืม ${confirm.item?.equipment_name} ใช่หรือไม่?`"
    @confirm="onConfirm"
  />
</template>
```
`pages/loans/[id].vue`
```vue
<script setup>
// รายละเอียดคำขอ + แก้ไข (เจ้าของตอนรออนุมัติ) + ไฟล์แนบ (เปิด/เพิ่ม)
import { useAuthStore } from '~/stores/auth'
import { useNotifyStore } from '~/stores/notify'

const route = useRoute()
const { $api } = useNuxtApp()
const config = useRuntimeConfig()
const auth = useAuthStore()
const notify = useNotifyStore()

const loan = ref(null)
const errorText = ref('')
const editing = ref(false)
const canModify = computed(() => loan.value && loan.value.status === 'pending' && (auth.role === 'admin' || loan.value.borrower_id === auth.user?.id))

async function load() {
  try {
    loan.value = (await $api.get(`/api/loans/${route.params.id}`)).data.data
  } catch (err) {
    errorText.value = toErrorMessage(err)
  }
}

const picker = ref(null)
async function onPicked(e) {
  const f = e.target.files[0]
  if (!f) return
  if (f.size > 5 * 1024 * 1024) return notify.error('ไฟล์ต้องไม่เกิน 5 MB')
  const fd = new FormData()
  fd.append('file', f)
  try {
    await $api.post(`/api/loans/${loan.value.id}/attachments`, fd)
    notify.success('อัปโหลดไฟล์สำเร็จ')
    load()
  } catch (err) {
    notify.error(toErrorMessage(err))
  }
}
function onSaved() { editing.value = false; load() }
onMounted(load)
</script>

<template>
  <v-btn variant="text" prepend-icon="mdi-arrow-left" to="/loans" class="mb-2">กลับ</v-btn>
  <v-alert v-if="errorText" type="error">{{ errorText }}</v-alert>
  <v-card v-if="loan" max-width="820">
    <v-card-title class="d-flex flex-wrap align-center ga-2">
      คำขอยืม #{{ loan.id }} <LoanStatusChip :status="loan.status" />
      <v-spacer />
      <v-btn v-if="canModify && !editing" prepend-icon="mdi-pencil" variant="tonal" @click="editing = true">แก้ไข</v-btn>
    </v-card-title>
    <v-card-text v-if="editing"><LoanForm :loan="loan" @saved="onSaved" /></v-card-text>
    <v-card-text v-else>
      <div><b>วัตถุประสงค์:</b> {{ loan.purpose }}</div>
      <div><b>วันยืม – วันคืน:</b> {{ new Date(loan.borrow_date).toLocaleDateString('th-TH') }} – {{ new Date(loan.due_date).toLocaleDateString('th-TH') }}</div>
      <div v-if="loan.returned_at"><b>คืนเมื่อ:</b> {{ new Date(loan.returned_at).toLocaleString('th-TH') }}</div>
    </v-card-text>
    <v-divider />
    <v-card-title class="text-subtitle-1 d-flex align-center">
      ไฟล์แนบ <v-spacer />
      <v-btn v-if="canModify" size="small" prepend-icon="mdi-upload" variant="tonal" @click="picker.click()">เพิ่มไฟล์</v-btn>
    </v-card-title>
    <v-list density="compact">
      <v-list-item v-if="!loan.attachments.length" title="ไม่มีไฟล์แนบ" />
      <v-list-item v-for="a in loan.attachments" :key="a.id" :title="a.original_name" :subtitle="`${(a.size_bytes / 1024).toFixed(1)} KB`" prepend-icon="mdi-file">
        <template #append><v-btn icon="mdi-download" size="small" variant="text" :href="`${config.public.apiBase}${a.url}`" target="_blank" /></template>
      </v-list-item>
    </v-list>
  </v-card>
  <input ref="picker" type="file" accept=".jpg,.jpeg,.png,.pdf" hidden @change="onPicked">
</template>
```
`pages/dashboard.vue`
```vue
<script setup>
// Dashboard (admin, staff): การ์ดสถิติ + กราฟแท่งอุปกรณ์ยอดนิยม + โดนัทสถานะอุปกรณ์
definePageMeta({ roles: ['admin', 'staff'] })

const { $api } = useNuxtApp()
const stats = ref(null)
const errorText = ref('')

const cards = computed(() => {
  const s = stats.value
  if (!s) return []
  return [
    { title: 'รออนุมัติ', value: s.loans.pending, icon: 'mdi-timer-sand', color: 'grey' },
    { title: 'กำลังยืม', value: s.loans.approved, icon: 'mdi-hand-extended', color: 'info' },
    { title: 'เกินกำหนดคืน', value: s.overdue, icon: 'mdi-alert', color: 'error' },
    { title: 'อุปกรณ์ว่าง', value: s.equipment.available, icon: 'mdi-check-circle', color: 'success' }
  ]
})
const topChart = computed(() => ({
  labels: stats.value?.topEquipment.map((e) => e.name) || [],
  datasets: [{ label: 'จำนวนครั้งที่ถูกยืม', data: stats.value?.topEquipment.map((e) => e.count) || [], backgroundColor: '#1976d2' }]
}))
const statusChart = computed(() => ({
  labels: ['ว่าง', 'ถูกยืม', 'ซ่อมบำรุง'],
  datasets: [{
    data: stats.value ? [stats.value.equipment.available, stats.value.equipment.borrowed, stats.value.equipment.maintenance] : [],
    backgroundColor: ['#43a047', '#fb8c00', '#9e9e9e']
  }]
}))

onMounted(async () => {
  try {
    stats.value = (await $api.get('/api/dashboard/stats')).data.data
  } catch (err) {
    errorText.value = toErrorMessage(err)
  }
})
</script>

<template>
  <h1 class="text-h5 mb-4" data-testid="page-title">Dashboard</h1>
  <v-alert v-if="errorText" type="error" class="mb-4">{{ errorText }}</v-alert>
  <v-row>
    <v-col v-for="c in cards" :key="c.title" cols="12" sm="6" md="3">
      <v-card :color="c.color" variant="tonal">
        <v-card-text class="d-flex align-center">
          <v-icon size="40" class="mr-3">{{ c.icon }}</v-icon>
          <div><div class="text-body-2">{{ c.title }}</div><div class="text-h4">{{ c.value }}</div></div>
        </v-card-text>
      </v-card>
    </v-col>
  </v-row>
  <v-row v-if="stats">
    <v-col cols="12" md="7"><v-card title="อุปกรณ์ที่ถูกยืมบ่อย"><v-card-text><ChartBox type="bar" :data="topChart" /></v-card-text></v-card></v-col>
    <v-col cols="12" md="5"><v-card title="สถานะอุปกรณ์"><v-card-text><ChartBox type="doughnut" :data="statusChart" /></v-card-text></v-card></v-col>
  </v-row>
</template>
```
**จุดที่พลาดบ่อย**: แสดงปุ่มอนุมัติทุกแถวโดยไม่ดูสถานะ · ปฏิเสธ/ยกเลิกไม่มีกล่องยืนยัน (เกณฑ์ "แจ้งเตือนการลบข้อมูล") · lifecycle ของปุ่มไม่ตรงกับ backend → กดแล้วได้ 400

---

## เฉลย C8 — Web Dashboard 5 รูปแบบ
หน้า cards/line/bar/gauge ใช้ไฟล์ต้นแบบ ([examples/.../pages/iot](../../examples/repair-system/frontend/pages/iot/)) เปลี่ยน `/api/sensors` เป็น `/api/env` และการ์ดใบที่ 4 เป็น RSSI:
```js
{ title: 'สัญญาณ Wi-Fi', value: latest.value?.rssi, unit: 'dBm', icon: 'mdi-wifi', color: 'green' }
```
`components/IotNav.vue`
```vue
<template>
  <!-- Dashboard 5 รูปแบบตามที่กรรมการกำหนด (รูปแบบละ 1 หน้า) -->
  <v-tabs color="primary" class="mb-4" show-arrows>
    <v-tab to="/iot/cards" prepend-icon="mdi-card-text">Stat Cards</v-tab>
    <v-tab to="/iot/line" prepend-icon="mdi-chart-line">Line</v-tab>
    <v-tab to="/iot/bar" prepend-icon="mdi-chart-bar">Bar</v-tab>
    <v-tab to="/iot/gauge" prepend-icon="mdi-gauge">Gauge</v-tab>
    <v-tab to="/iot/pie" prepend-icon="mdi-chart-pie">Pie</v-tab>
  </v-tabs>
</template>
```
`pages/iot/pie.vue` — รูปแบบใหม่ที่กรรมการสั่ง
```vue
<script setup>
// รูปแบบที่ 5 (ตามที่กรรมการกำหนด): Pie สัดส่วนช่วงอุณหภูมิจาก 200 ค่าล่าสุด
const { $api } = useNuxtApp()
const RANGES = [
  { label: '< 25 °C', test: (t) => t < 25, color: '#42a5f5' },
  { label: '25–30 °C', test: (t) => t >= 25 && t < 30, color: '#66bb6a' },
  { label: '30–33 °C', test: (t) => t >= 30 && t <= 33, color: '#ffa726' },
  { label: '> 33 °C', test: (t) => t > 33, color: '#ef5350' }
]
const chartData = ref({ labels: [], datasets: [] })
const totalCount = ref(0)

onMounted(async () => {
  const rows = (await $api.get('/api/env/history', { params: { limit: 200 } })).data.data
  totalCount.value = rows.length
  chartData.value = {
    labels: RANGES.map((r) => r.label),
    datasets: [{
      data: RANGES.map((r) => rows.filter((row) => r.test(Number(row.temperature))).length),
      backgroundColor: RANGES.map((r) => r.color)
    }]
  }
})
</script>

<template>
  <IotNav />
  <v-card :title="`สัดส่วนช่วงอุณหภูมิ (${totalCount} ค่าล่าสุด)`">
    <v-card-text><ChartBox type="pie" :data="chartData" /></v-card-text>
  </v-card>
</template>
```
**ฝึกเพิ่ม (radar min/avg/max)**: เรียก `/api/env/summary` แล้ว
```js
chartData.value = {
  labels: ['อุณหภูมิ', 'ความชื้น'],
  datasets: [
    { label: 'ต่ำสุด', data: [s.min_temp, s.min_hum] },
    { label: 'เฉลี่ย', data: [s.avg_temp, s.avg_hum] },
    { label: 'สูงสุด', data: [s.max_temp, s.max_hum] }
  ]
}
// <ChartBox type="radar" :data="chartData" />
```
**จุดที่พลาดบ่อย**: ไม่ `clearInterval` ตอนออกจากหน้า → ยิง API ซ้อนกันเรื่อย ๆ · ค่าจาก API เป็น string (ฝั่ง B ลืม `decimalNumbers`) → ใช้ `Number()` กันไว้ · ทำหลายกราฟในหน้าเดียว (เกณฑ์ให้ "รูปแบบละ 1 หน้าเว็บ")

---

## เฉลย C9 — E2E
`e2e/loan.spec.js`
```js
import { test, expect } from '@playwright/test'

async function login(page, username) {
  await page.goto('/login')
  await page.getByTestId('username').locator('input').fill(username)
  await page.getByTestId('password').locator('input').fill('12345678')
  await page.getByTestId('login-btn').click()
}

// E2E-001: เจ้าหน้าที่เข้าสู่ระบบ → ไปหน้าคิวคำขอยืม
test('E2E-001: เจ้าหน้าที่เข้าสู่ระบบสำเร็จและเห็นคิวคำขอ', async ({ page }) => {
  await login(page, 'staff1')
  await expect(page).toHaveURL(/\/loans/)
  await expect(page.getByTestId('page-title')).toHaveText('คำขอยืม (เจ้าหน้าที่)')
})

// E2E-002: ผู้ยืมส่งคำขอยืมพร้อมไฟล์แนบ → "บันทึกข้อมูลสำเร็จ"
test('E2E-002: ผู้ยืมส่งคำขอยืมสำเร็จ', async ({ page }) => {
  await login(page, 'borrower1')
  await expect(page).toHaveURL(/\/equipment/)
  await page.getByTestId('borrow-btn').first().click()                 // กด "ขอยืม" ที่อุปกรณ์ที่ว่าง
  await expect(page.getByTestId('page-title')).toHaveText('ขอยืมอุปกรณ์')
  await page.getByTestId('due-date').locator('input').fill(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10))
  await page.getByTestId('purpose').locator('textarea').first().fill('ใช้ประกอบการเรียนวิชาเครือข่าย')
  await page.getByTestId('file').locator('input[type=file]').setInputFiles({ name: 'บันทึกขอยืม.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') })
  await page.getByTestId('save-btn').click()
  await expect(page.getByTestId('snackbar')).toContainText('บันทึกข้อมูลสำเร็จ')
  await expect(page).toHaveURL(/\/loans$/)
})

// E2E-003: วันคืนก่อนวันยืม → frontend แจ้งเตือน ไม่ส่งคำขอ
test('E2E-003: วันคืนก่อนวันยืมแสดงข้อความแจ้งเตือน', async ({ page }) => {
  await login(page, 'borrower1')
  await expect(page).toHaveURL(/\/equipment/)          // รอ login เสร็จก่อนเปลี่ยนหน้า
  await page.goto('/loans/new')
  await page.getByTestId('equipment').click()
  await page.getByRole('option').first().click()
  await page.getByTestId('due-date').locator('input').fill('2020-01-01')
  await page.getByTestId('purpose').locator('textarea').first().fill('ใช้ประกอบการเรียนวิชาเครือข่าย')
  await page.getByTestId('save-btn').click()
  await expect(page.getByText('วันคืนต้องไม่ก่อนวันยืม')).toBeVisible()
  await expect(page).toHaveURL(/\/loans\/new/)
})
```
**จุดที่พลาดบ่อย**: `page.goto()` ทันทีหลังกด login (ยังไม่ทันเก็บ token → ถูกเด้งกลับ login) ต้องรอ `toHaveURL` ก่อน · ใช้ `getByTestId('title').fill()` ตรง ๆ กับ Vuetify (ต้อง `.locator('input')`) · ลืม `npx playwright install chromium` ตอนมีเน็ต
