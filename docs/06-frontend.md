# 06 — ข้อ 4.6 Frontend ด้วย Nuxt + Vuetify (13–14 คะแนน)

ผู้รับผิดชอบ: **C (Frontend)**
โค้ดตัวอย่างที่ **build ผ่าน และ E2E ผ่านบน Chromium จริง** อยู่ที่ [`examples/repair-system/frontend/`](../examples/repair-system/frontend/)
(ใช้ Nuxt 4 แต่จัดโฟลเดอร์แบบ Nuxt 3 คือ `pages/`, `components/` อยู่ที่ root จึงใช้กับ template ของกรรมการได้ทั้ง 2 เวอร์ชัน)

| เกณฑ์ 4.6 ฝั่ง Frontend (ข้อละ 1) | ไฟล์ / หัวข้อ |
|---|---|
| Layout ใช้งานง่าย มี Responsive | `layouts/default.vue` (§3) |
| หน้าจอ Login ด้วย JWT ใช้งานได้จริง | `pages/login.vue`, `stores/auth.js` (§4) |
| แยก Login ตามกลุ่มผู้ใช้ด้วย JWT | `middleware/auth.global.js` + `definePageMeta({ roles })` (§4) |
| เพิ่มข้อมูลได้ครบตามแบบฟอร์ม | `components/RequestForm.vue` (§5) |
| แนบไฟล์พร้อมเพิ่มข้อมูล | `RequestForm.vue` → `FormData` (§5) |
| แก้ไขและปรับปรุงข้อมูล | `pages/requests/[id].vue` → ปุ่มแก้ไข (§5) |
| แก้ไขไฟล์แนบ | `[id].vue` → เปลี่ยน/ลบ/เพิ่มไฟล์ (§5) |
| แจ้งเตือนก่อนลบ | `components/ConfirmDialog.vue` (§6) |
| (แบบมี IoT) แสดงข้อมูลตามสิทธิ์ของผู้ใช้แต่ละระดับ | เมนู/คอลัมน์/ปุ่มตาม role (§3, §6) |
| ค้นหา/Filter ตามสิทธิ์ | `pages/requests/index.vue` (§6) |
| แบ่งหน้าตามสิทธิ์ | `v-data-table-server` (§6) |
| Validate ฝั่ง Frontend ก่อนส่ง | `:rules` ในฟอร์ม (§7) |
| Error Handling ฝั่ง Frontend (ข้อความเข้าใจง่าย) | `toErrorMessage()` กรณีเครือข่าย/ไฟล์ใหญ่ (§7) |
| แปลงรหัส Error จาก Backend เป็นข้อความ | `utils/errorMessage.js` (§7) |

---

## 1. สร้างโปรเจกต์ (ช่วงมีเน็ต)
ถ้ากรรมการให้ template → ใช้ของกรรมการแล้วติดตั้งส่วนที่ขาด ถ้าไม่มี:
```bash
npx nuxi@latest init frontend      # เลือก npm, ไม่ต้อง init git (repo หลักมีแล้ว)
cd frontend
npm i vuetify @mdi/font pinia @pinia/nuxt axios jwt-decode chart.js
npm i -D vite-plugin-vuetify @playwright/test
npx playwright install chromium    # browser สำหรับ E2E (โหลด ~100 MB)
```
โครงสร้าง:
```
frontend/
├── nuxt.config.ts          ssr:false, vuetify, pinia, runtimeConfig.apiBase
├── app.vue                 <v-app> + layout + snackbar
├── plugins/
│   ├── api.js              axios + แนบ token + จัดการ 401
│   └── vuetify.js          ตั้งค่า Vuetify
├── stores/
│   ├── auth.js             token, user, login(), logout(), restore()
│   └── notify.js           snackbar แจ้งผล
├── middleware/auth.global.js   กันหน้าตาม login/role
├── utils/errorMessage.js   แปลง error → ข้อความไทย
├── layouts/default.vue     App bar + เมนูตาม role (Responsive)
├── layouts/blank.vue       สำหรับหน้า login
├── components/             RequestForm, ConfirmDialog, StatusChip, ChartBox, AppSnackbar
├── pages/
│   ├── login.vue
│   ├── dashboard.vue       (admin)
│   ├── requests/index.vue  รายการ + ค้นหา + กรอง + แบ่งหน้า + ลบ
│   ├── requests/new.vue    ฟอร์มเพิ่ม
│   ├── requests/[id].vue   รายละเอียด + แก้ไข + จัดการไฟล์แนบ
│   ├── users/index.vue     จัดการผู้ใช้ (admin)
│   └── iot/*.vue           Dashboard 5 แบบ (ถ้ามี IoT)
├── e2e/                    Playwright (07)
└── Dockerfile
```

## 2. ตั้งค่าหลัก

**`nuxt.config.ts`**
```ts
import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify'
export default defineNuxtConfig({
  ssr: false,                 // SPA: token อยู่ใน localStorage (มีแค่ฝั่ง browser)
  srcDir: '.',                // (Nuxt 4) ใช้โฟลเดอร์ที่ root แบบ Nuxt 3 — Nuxt 3 ไม่ต้องใส่ 2 บรรทัดนี้
  dir: { app: 'app' },
  build: { transpile: ['vuetify'] },
  modules: [
    '@pinia/nuxt',
    (_options, nuxt) => {
      nuxt.hooks.hook('vite:extendConfig', (config) => {
        config.plugins ||= []
        config.plugins.push(vuetify({ autoImport: true }))   // import component Vuetify อัตโนมัติ
      })
    }
  ],
  vite: { vue: { template: { transformAssetUrls } } },
  runtimeConfig: { public: { apiBase: 'http://localhost:7000' } }   // รันจริงตั้ง env NUXT_PUBLIC_API_BASE
})
```
> `runtimeConfig.public.apiBase` override ได้ตอนรันด้วย env `NUXT_PUBLIC_API_BASE=https://api.team01.lab` → **image เดียวใช้ได้ทุกเครื่อง ไม่ต้อง build ใหม่**

**`plugins/api.js`** — axios กลาง ทุกหน้าเรียกผ่าน `$api`
```js
export default defineNuxtPlugin(() => {
  const api = axios.create({ baseURL: useRuntimeConfig().public.apiBase, timeout: 15000 })
  api.interceptors.request.use((req) => {                    // ก่อนส่ง: แนบ token
    const auth = useAuthStore()
    if (auth.token) req.headers.Authorization = `Bearer ${auth.token}`
    return req
  })
  api.interceptors.response.use((res) => res, (error) => {  // หลังได้คำตอบ: 401 → ออกจากระบบ
    if (error.response?.status === 401 && !error.config?.url?.includes('/api/auth/login')) {
      useAuthStore().logout()
      useNotifyStore().error('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่')
      navigateTo('/login')
    }
    return Promise.reject(error)
  })
  return { provide: { api } }
})
```

## 3. Layout + Responsive + เมนูตามสิทธิ์ — `layouts/default.vue`
```vue
<script setup>
import { useDisplay } from 'vuetify'
const auth = useAuthStore()
const { mobile } = useDisplay()          // true เมื่อจอเล็ก
const drawer = ref(!mobile.value)
const menus = computed(() => [
  { title: 'Dashboard', icon: 'mdi-view-dashboard', to: '/dashboard', roles: ['admin'] },
  { title: 'คำขอแจ้งซ่อม', icon: 'mdi-wrench', to: '/requests', roles: ['admin', 'technician', 'user'] },
  { title: 'จัดการผู้ใช้', icon: 'mdi-account-group', to: '/users', roles: ['admin'] }
].filter((m) => m.roles.includes(auth.role)))          // ← แสดงเมนูตามสิทธิ์
</script>
<template>
  <v-navigation-drawer v-model="drawer" :temporary="mobile">  <!-- มือถือ: เมนูลอยทับ -->
    <v-list nav><v-list-item v-for="m in menus" :key="m.to" :to="m.to" :prepend-icon="m.icon" :title="m.title" /></v-list>
  </v-navigation-drawer>
  <v-app-bar color="primary">
    <v-app-bar-nav-icon @click="drawer = !drawer" />
    <v-app-bar-title>ระบบแจ้งซ่อม</v-app-bar-title>
    <span class="d-none d-sm-inline">{{ auth.user?.full_name }}</span>   <!-- ซ่อนชื่อบนมือถือ -->
    <v-btn icon="mdi-logout" @click="auth.logout(); navigateTo('/login')" />
  </v-app-bar>
  <v-main><v-container fluid><slot /></v-container></v-main>
</template>
```
Responsive มาจาก: grid `v-row`/`v-col cols="12" md="3"` (มือถือเต็มแถว, จอใหญ่ 4 คอลัมน์), `useDisplay()`, คลาส `d-none d-sm-inline` · สาธิตกรรมการ: กด F12 → Toggle device toolbar (Ctrl+Shift+M) → เลือก iPhone

## 4. Login ด้วย JWT + แยกสิทธิ์ตามระดับ

**`stores/auth.js`** (Pinia)
```js
export const useAuthStore = defineStore('auth', {
  state: () => ({ token: null, user: null }),
  getters: { isLoggedIn: (s) => !!s.token, role: (s) => s.user?.role },
  actions: {
    async login(username, password) {
      const { $api } = useNuxtApp()
      const { data } = await $api.post('/api/auth/login', { username, password })
      this.token = data.data.token
      this.user = data.data.user
      localStorage.setItem('auth', JSON.stringify({ token: this.token, user: this.user }))
    },
    logout() { this.token = null; this.user = null; localStorage.removeItem('auth') },
    restore() {                                   // เปิดเว็บใหม่ → โหลด token เดิม ถ้าหมดอายุทิ้ง
      const saved = JSON.parse(localStorage.getItem('auth') || 'null')
      if (!saved?.token) return
      if (jwtDecode(saved.token).exp * 1000 <= Date.now()) return this.logout()
      Object.assign(this, saved)
    },
    homePath() { return { admin: '/dashboard', technician: '/requests', user: '/requests' }[this.role] || '/login' }
  }
})
```
**`middleware/auth.global.js`** — ทำงานทุกครั้งก่อนเปลี่ยนหน้า
```js
export default defineNuxtRouteMiddleware((to) => {
  const auth = useAuthStore()
  if (!auth.token) auth.restore()
  if (to.path === '/login') return auth.isLoggedIn ? navigateTo(auth.homePath()) : undefined
  if (!auth.isLoggedIn) return navigateTo('/login')                       // ยังไม่ login
  if (to.meta.roles && !to.meta.roles.includes(auth.role)) return navigateTo(auth.homePath())  // role ไม่ถึง
})
```
กำหนดสิทธิ์ที่หน้าแต่ละหน้า:
```js
// pages/dashboard.vue, pages/users/index.vue
definePageMeta({ roles: ['admin'] })
// pages/requests/new.vue
definePageMeta({ roles: ['admin', 'user'] })
```
**สาธิตกรรมการ**: login `user1` แล้วพิมพ์ URL `/users` → ถูกเด้งกลับ `/requests` · แม้จะเลี่ยงหน้าเว็บไปยิง API ตรง ๆ backend ก็ตอบ 403 (ป้องกัน 2 ชั้น)

**หน้า Login** (`pages/login.vue`) — สาระสำคัญ:
```js
async function submit() {
  const { valid } = await form.value.validate()     // ตรวจฝั่ง frontend ก่อน
  if (!valid) return
  try {
    await auth.login(username.value.trim(), password.value)
    await navigateTo(auth.homePath())               // ไปหน้าแรกตาม role
  } catch (err) {
    errorText.value = toErrorMessage(err)           // แสดงข้อความผิดพลาด
  }
}
```

## 5. เพิ่ม / แก้ไข / แนบไฟล์ / แก้ไขไฟล์แนบ

**`components/RequestForm.vue`** ใช้ร่วมกันทั้งเพิ่มและแก้ไข — ส่งแบบ `multipart/form-data` ผ่าน `FormData`
```js
const fd = new FormData()
fd.append('title', title.value.trim())
fd.append('category_id', categoryId.value)
fd.append('description', description.value || '')
const f = Array.isArray(file.value) ? file.value[0] : file.value     // v-file-input อาจคืนเป็น array
if (f) fd.append('file', f)
if (props.request) await $api.put(`/api/requests/${props.request.id}`, fd)   // แก้ไข
else await $api.post('/api/requests', fd)                                     // เพิ่ม
notify.success('บันทึกข้อมูลสำเร็จ')
```
```vue
<v-file-input v-model="file" label="ไฟล์แนบ (jpg, png, pdf ไม่เกิน 5 MB)"
  accept=".jpg,.jpeg,.png,.pdf" show-size :rules="rules.file" />
```
> ไม่ต้องตั้ง header `Content-Type` เอง — axios ตั้ง `multipart/form-data; boundary=...` ให้เมื่อส่ง FormData

**แก้ไขไฟล์แนบรายไฟล์** (`pages/requests/[id].vue`): แต่ละไฟล์มีปุ่ม
| ปุ่ม | เรียก API |
|---|---|
| 📥 เปิดไฟล์ | `GET {apiBase}/uploads/<stored_name>` |
| 🔁 เปลี่ยนไฟล์ | `PUT /api/attachments/:id` (FormData `file`) |
| 🗑 ลบไฟล์ (มีกล่องยืนยัน) | `DELETE /api/attachments/:id` |
| ➕ เพิ่มไฟล์ | `POST /api/requests/:id/attachments` |

## 6. รายการ: ค้นหา + Filter + แบ่งหน้า + ลบพร้อมยืนยัน — `pages/requests/index.vue`
```vue
<v-text-field v-model="search" label="ค้นหาหัวข้อ/รายละเอียด" prepend-inner-icon="mdi-magnify" clearable />
<v-select v-model="status" :items="STATUS_OPTIONS" label="สถานะ" clearable />

<v-data-table-server
  :headers="headers" :items="items" :items-length="total" :loading="loading"
  :page="page" :items-per-page="itemsPerPage" :items-per-page-options="[5, 10, 25, 50]"
  no-data-text="ไม่พบข้อมูล" @update:options="onOptions">
  <template #[`item.actions`]="{ item }">
    <v-btn v-if="canModify(item)" icon="mdi-delete" color="error" @click="askDelete(item)" />
  </template>
</v-data-table-server>

<ConfirmDialog v-model="showDelete" :message="`ต้องการลบคำขอ ${deleteTarget?.title} ใช่หรือไม่?`" @confirm="confirmDelete" />
```
```js
async function loadItems() {
  const { data } = await $api.get('/api/requests', {
    params: { page: page.value, limit: itemsPerPage.value, search: search.value || undefined, status: status.value || undefined }
  })
  items.value = data.data.items
  total.value = data.data.total            // v-data-table-server ใช้คำนวณจำนวนหน้า
}
// พิมพ์ค้นหา → รอ 400ms ค่อยยิง (debounce) · เปลี่ยน filter → กลับหน้า 1
watch(search, () => { clearTimeout(timer); timer = setTimeout(() => { page.value = 1; loadItems() }, 400) })
```
**"ตามสิทธิ์ผู้ใช้แต่ละระดับ"** — แสดงให้กรรมการเห็นว่าแต่ละ role เห็นไม่เหมือนกัน:
| | admin | technician | user |
|---|---|---|---|
| ข้อมูลในตาราง (backend กรอง) | ทั้งหมด | งานที่ได้รับมอบหมาย | คำขอของตัวเอง |
| คอลัมน์ผู้แจ้ง / ช่าง | ✅ / ✅ (เลือกมอบหมายได้) | ✅ / ❌ | ❌ / ❌ |
| เปลี่ยนสถานะ | ✅ | ✅ | ❌ (เห็นเป็นป้ายสี) |
| ปุ่มลบ | ✅ | ❌ | ✅ เฉพาะ pending |
| ปุ่มแจ้งซ่อมใหม่ | ✅ | ❌ | ✅ |

## 7. Validate + Error Handling + แปลงรหัส Error

**Validate ฝั่ง Frontend** — Vuetify `:rules` คืน `true` หรือข้อความ error · `form.validate()` ก่อนส่ง
```js
const rules = {
  title: [
    (v) => !!v?.trim() || 'กรุณากรอกหัวข้อ',
    (v) => (v?.trim().length >= 5 && v.trim().length <= 150) || 'หัวข้อต้องมี 5-150 ตัวอักษร'
  ],
  category: [(v) => !!v || 'กรุณาเลือกหมวดหมู่'],
  file: [(v) => {
    const f = Array.isArray(v) ? v[0] : v
    if (!f) return true
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(f.type)) return 'อนุญาตเฉพาะไฟล์ jpg, png, pdf'
    if (f.size > 5 * 1024 * 1024) return 'ไฟล์ต้องไม่เกิน 5 MB'
    return true
  }]
}
const { valid } = await form.value.validate()
if (!valid) return            // ไม่ส่งไป backend เลย
```
> กฎฝั่ง frontend ต้อง **ตรงกับ** backend (5–150 ตัวอักษร, 5 MB) — frontend ช่วยให้ผู้ใช้รู้เร็ว ส่วน backend คือด่านจริง

**แปลง Error → ข้อความ — `utils/errorMessage.js`** (Nuxt import ให้อัตโนมัติ เรียก `toErrorMessage(err)` ได้ทุกหน้า)
```js
const STATUS_MESSAGES = {
  400: 'ข้อมูลไม่ถูกต้อง', 401: 'กรุณาเข้าสู่ระบบใหม่', 403: 'คุณไม่มีสิทธิ์ทำรายการนี้',
  404: 'ไม่พบข้อมูลที่ต้องการ', 409: 'ข้อมูลซ้ำกับที่มีอยู่แล้ว', 413: 'ไฟล์มีขนาดใหญ่เกินไป',
  500: 'ระบบขัดข้อง กรุณาลองใหม่ภายหลัง'
}
export function toErrorMessage(error) {
  if (!error?.response) return 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบเครือข่าย'   // Error ฝั่ง frontend/เครือข่าย
  const { status, data } = error.response
  const title = STATUS_MESSAGES[status] || `เกิดข้อผิดพลาด (รหัส ${status})`            // แปลงรหัสจาก backend
  const detail = data?.errors?.length ? data.errors.map((e) => e.message).join(', ') : data?.message
  return detail && detail !== title ? `${title}: ${detail}` : title
}
```
ตัวอย่างข้อความที่ผู้ใช้เห็น:
| สถานการณ์ | ข้อความ |
|---|---|
| ปิด backend แล้วกด login | ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบเครือข่าย |
| รหัสผิด (401) | กรุณาเข้าสู่ระบบใหม่: ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง |
| เพิ่ม username ซ้ำ (409) | ข้อมูลซ้ำกับที่มีอยู่แล้ว: ข้อมูลซ้ำกับที่มีอยู่ในระบบ |
| user เปิด `/requests/2` ที่ไม่ใช่ของตัวเอง (403) | คุณไม่มีสิทธิ์ทำรายการนี้: ไม่มีสิทธิ์เข้าถึงคำขอนี้ |
| token หมดอายุ | (เด้งไปหน้า login) เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่ |

**Snackbar แจ้งผล** — `stores/notify.js` + `components/AppSnackbar.vue` วางไว้ใน `app.vue` ครั้งเดียว · เรียก `notify.success('บันทึกข้อมูลสำเร็จ')` / `notify.error(...)` จากหน้าไหนก็ได้

## 8. รันและทดสอบ
```bash
npm run dev                                 # http://localhost:3000 (ต้องรัน backend ที่ 7000 ด้วย)
NUXT_PUBLIC_API_BASE=http://localhost:7000 npm run dev
npm run build && node .output/server/index.mjs   # ทดสอบแบบ production
```
> ⚠️ macOS: พอร์ต 7000 ถูก AirPlay Receiver ใช้อยู่ ถ้าซ้อมบน Mac ให้ปิดใน System Settings → AirDrop & Handoff หรือเปลี่ยนพอร์ต backend (บน Windows/Linux ไม่มีปัญหา)

บัญชีทดสอบ (จาก `schema.sql`): `admin` / `tech1` / `user1` รหัส `12345678`

---

## ✅ Checklist ข้อ 4.6 (Frontend)
- [ ] ย่อจอ/เปิดโหมดมือถือแล้วใช้งานได้ เมนูยุบเป็น ☰
- [ ] login 3 role แล้วไปหน้าแรกต่างกัน · พิมพ์ URL หน้าที่ไม่มีสิทธิ์แล้วถูกเด้งกลับ
- [ ] เพิ่มคำขอพร้อมแนบไฟล์ → ขึ้น "บันทึกข้อมูลสำเร็จ" · เห็นไอคอน 📎 ในตาราง
- [ ] แก้ไขคำขอ · เปลี่ยน/ลบ/เพิ่มไฟล์แนบ
- [ ] ลบมีกล่องยืนยัน
- [ ] ค้นหา + กรองสถานะ/หมวด + แบ่งหน้า (เปลี่ยนจำนวนต่อหน้าได้)
- [ ] ปล่อยช่องว่าง/ใส่ไฟล์ .exe → ขึ้นข้อความใต้ช่องโดยไม่ยิง API
- [ ] ปิด backend → ข้อความ "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้"
