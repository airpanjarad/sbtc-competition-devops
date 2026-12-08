<script setup>
// รายการคำขอ: ค้นหา + กรอง + แบ่งหน้า (ฝั่ง server) — ข้อมูลที่เห็นขึ้นกับ role (backend กรองให้)
import { useAuthStore } from '~/stores/auth'
import { useNotifyStore } from '~/stores/notify'

const { $api } = useNuxtApp()
const auth = useAuthStore()
const notify = useNotifyStore()

const items = ref([])
const total = ref(0)
const loading = ref(false)
const page = ref(1)
const itemsPerPage = ref(10)
const search = ref('')
const status = ref(null)
const categoryId = ref(null)
const categories = ref([])
const technicians = ref([])

const STATUS_OPTIONS = [
  { title: 'รอดำเนินการ', value: 'pending' },
  { title: 'กำลังซ่อม', value: 'in_progress' },
  { title: 'เสร็จแล้ว', value: 'done' }
]

// คอลัมน์ตามสิทธิ์: ช่าง/admin เห็นชื่อผู้แจ้ง, admin เห็นคอลัมน์ช่าง
const headers = computed(() => [
  { title: '#', key: 'id', sortable: false, width: 60 },
  { title: 'หัวข้อ', key: 'title', sortable: false },
  { title: 'หมวด', key: 'category_name', sortable: false },
  ...(auth.role !== 'user' ? [{ title: 'ผู้แจ้ง', key: 'requester_name', sortable: false }] : []),
  ...(auth.role === 'admin' ? [{ title: 'ช่าง', key: 'technician_id', sortable: false, width: 200 }] : []),
  { title: 'สถานะ', key: 'status', sortable: false, width: 170 },
  { title: 'จัดการ', key: 'actions', sortable: false, align: 'end', width: 120 }
])

async function loadItems() {
  loading.value = true
  try {
    const { data } = await $api.get('/api/requests', {
      params: {
        page: page.value,
        limit: itemsPerPage.value,
        search: search.value || undefined,
        status: status.value || undefined,
        category_id: categoryId.value || undefined
      }
    })
    items.value = data.data.items
    total.value = data.data.total
  } catch (err) {
    notify.error(toErrorMessage(err))
  } finally {
    loading.value = false
  }
}

// พิมพ์ค้นหาแล้วรอ 400ms ค่อยยิง (debounce) · เปลี่ยนตัวกรอง → กลับไปหน้า 1
let timer
watch(search, () => {
  clearTimeout(timer)
  timer = setTimeout(() => { page.value = 1; loadItems() }, 400)
})
watch([status, categoryId], () => { page.value = 1; loadItems() })

function onOptions(opts) {
  page.value = opts.page
  itemsPerPage.value = opts.itemsPerPage
  loadItems()
}

// ช่าง/admin เปลี่ยนสถานะ
async function changeStatus(item, newStatus) {
  try {
    await $api.patch(`/api/requests/${item.id}/status`, { status: newStatus })
    notify.success('เปลี่ยนสถานะสำเร็จ')
    loadItems()
  } catch (err) {
    notify.error(toErrorMessage(err))
  }
}

// admin มอบหมายช่าง
async function assign(item, technicianId) {
  try {
    await $api.patch(`/api/requests/${item.id}/assign`, { technician_id: technicianId })
    notify.success('มอบหมายงานสำเร็จ')
    loadItems()
  } catch (err) {
    notify.error(toErrorMessage(err))
  }
}

// ลบ: เปิดกล่องยืนยันก่อน
const deleteTarget = ref(null)
const showDelete = ref(false)
const deleting = ref(false)
function askDelete(item) {
  deleteTarget.value = item
  showDelete.value = true
}
async function confirmDelete() {
  deleting.value = true
  try {
    await $api.delete(`/api/requests/${deleteTarget.value.id}`)
    notify.success('ลบข้อมูลสำเร็จ')
    showDelete.value = false
    loadItems()
  } catch (err) {
    notify.error(toErrorMessage(err))
  } finally {
    deleting.value = false
  }
}

const canModify = (item) => auth.role === 'admin' || (auth.role === 'user' && item.status === 'pending')

onMounted(async () => {
  try {
    categories.value = (await $api.get('/api/categories')).data.data
    if (auth.role === 'admin') {
      technicians.value = (await $api.get('/api/users', { params: { role: 'technician', limit: 100 } })).data.data.items
    }
  } catch (err) {
    notify.error(toErrorMessage(err))
  }
})
</script>

<template>
  <div class="d-flex flex-wrap align-center mb-4 ga-2">
    <h1 class="text-h5" data-testid="page-title">{{ auth.role === 'technician' ? 'งานซ่อมของฉัน' : 'คำขอแจ้งซ่อม' }}</h1>
    <v-spacer />
    <v-btn v-if="auth.role !== 'technician'" color="primary" prepend-icon="mdi-plus" to="/requests/new" data-testid="new-request">
      แจ้งซ่อมใหม่
    </v-btn>
  </div>

  <v-card>
    <v-card-text>
      <v-row dense>
        <v-col cols="12" md="5">
          <v-text-field v-model="search" label="ค้นหาหัวข้อ/รายละเอียด" prepend-inner-icon="mdi-magnify" clearable hide-details data-testid="search" />
        </v-col>
        <v-col cols="6" md="3">
          <v-select v-model="status" :items="STATUS_OPTIONS" label="สถานะ" clearable hide-details />
        </v-col>
        <v-col cols="6" md="4">
          <v-select v-model="categoryId" :items="categories" item-title="name" item-value="id" label="หมวดหมู่" clearable hide-details />
        </v-col>
      </v-row>
    </v-card-text>

    <v-data-table-server
      :headers="headers"
      :items="items"
      :items-length="total"
      :loading="loading"
      :page="page"
      :items-per-page="itemsPerPage"
      :items-per-page-options="[5, 10, 25, 50]"
      loading-text="กำลังโหลด..."
      no-data-text="ไม่พบข้อมูล"
      items-per-page-text="แสดงต่อหน้า"
      @update:options="onOptions"
    >
      <template #[`item.title`]="{ item }">
        <NuxtLink :to="`/requests/${item.id}`">{{ item.title }}</NuxtLink>
        <v-icon v-if="item.attachment_count" size="small" class="ml-1">mdi-paperclip</v-icon>
      </template>

      <template #[`item.technician_id`]="{ item }">
        <v-select
          :model-value="item.technician_id" :items="technicians" item-title="full_name" item-value="id"
          placeholder="เลือกช่าง" density="compact" hide-details variant="underlined"
          @update:model-value="(v) => assign(item, v)"
        />
      </template>

      <template #[`item.status`]="{ item }">
        <v-select
          v-if="auth.role !== 'user'"
          :model-value="item.status" :items="STATUS_OPTIONS" density="compact" hide-details variant="underlined"
          @update:model-value="(v) => changeStatus(item, v)"
        />
        <StatusChip v-else :status="item.status" />
      </template>

      <template #[`item.actions`]="{ item }">
        <v-btn icon="mdi-eye" size="small" variant="text" :to="`/requests/${item.id}`" title="ดูรายละเอียด" />
        <v-btn v-if="canModify(item)" icon="mdi-delete" size="small" variant="text" color="error" title="ลบ" data-testid="delete-btn" @click="askDelete(item)" />
      </template>
    </v-data-table-server>
  </v-card>

  <ConfirmDialog
    v-model="showDelete" :loading="deleting"
    :message="`ต้องการลบคำขอ &quot;${deleteTarget?.title}&quot; ใช่หรือไม่? ไฟล์แนบจะถูกลบด้วย`"
    @confirm="confirmDelete"
  />
</template>
