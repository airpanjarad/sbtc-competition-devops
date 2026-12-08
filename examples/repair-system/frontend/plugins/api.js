// axios instance กลาง: ใส่ token ให้อัตโนมัติ + จัดการ 401 ที่เดียว
// เรียกใช้ในหน้าใดก็ได้: const { $api } = useNuxtApp()
import axios from 'axios'
import { useAuthStore } from '~/stores/auth'
import { useNotifyStore } from '~/stores/notify'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const api = axios.create({ baseURL: config.public.apiBase, timeout: 15000 })

  // ก่อนส่งทุก request: แนบ Authorization header
  api.interceptors.request.use((req) => {
    const auth = useAuthStore()
    if (auth.token) req.headers.Authorization = `Bearer ${auth.token}`
    return req
  })

  // หลังได้ response: ถ้า 401 (token หมดอายุ/ไม่ถูกต้อง) → ออกจากระบบแล้วพาไปหน้า login
  api.interceptors.response.use(
    (res) => res,
    (error) => {
      const isLogin = error.config?.url?.includes('/api/auth/login')
      if (error.response?.status === 401 && !isLogin) {
        useAuthStore().logout()
        useNotifyStore().error('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่')
        navigateTo('/login')
      }
      return Promise.reject(error)
    }
  )

  return { provide: { api } }
})
