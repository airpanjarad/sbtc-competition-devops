// เก็บสถานะการเข้าสู่ระบบ (token + ข้อมูลผู้ใช้) ด้วย Pinia และ localStorage
import { defineStore } from 'pinia'
import { jwtDecode } from 'jwt-decode'

const STORAGE_KEY = 'auth'

export const useAuthStore = defineStore('auth', {
  state: () => ({ token: null, user: null }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    role: (state) => state.user?.role
  },

  actions: {
    async login(username, password) {
      const { $api } = useNuxtApp()
      const { data } = await $api.post('/api/auth/login', { username, password })
      this.token = data.data.token
      this.user = data.data.user
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: this.token, user: this.user }))
    },

    logout() {
      this.token = null
      this.user = null
      localStorage.removeItem(STORAGE_KEY)
    },

    // โหลดค่าจาก localStorage ตอนเปิดหน้าเว็บใหม่ — ถ้า token หมดอายุให้ทิ้ง
    restore() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
        if (!saved?.token) return
        const { exp } = jwtDecode(saved.token)
        if (exp * 1000 <= Date.now()) return this.logout()
        this.token = saved.token
        this.user = saved.user
      } catch {
        this.logout()
      }
    },

    // หน้าแรกของแต่ละ role
    homePath() {
      return { admin: '/dashboard', technician: '/requests', user: '/requests' }[this.role] || '/login'
    }
  }
})
