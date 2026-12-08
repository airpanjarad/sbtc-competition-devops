// ทำงานก่อนเปลี่ยนหน้าทุกครั้ง (.global = ใช้กับทุกหน้า)
// - ยังไม่ login → ไปหน้า login
// - login แล้วแต่ role ไม่อยู่ใน meta.roles ของหน้า → กลับหน้าแรกของตัวเอง
import { useAuthStore } from '~/stores/auth'

export default defineNuxtRouteMiddleware((to) => {
  const auth = useAuthStore()
  if (!auth.token) auth.restore()

  if (to.path === '/login') {
    return auth.isLoggedIn ? navigateTo(auth.homePath()) : undefined
  }
  if (!auth.isLoggedIn) return navigateTo('/login')

  const roles = to.meta.roles
  if (roles && !roles.includes(auth.role)) return navigateTo(auth.homePath())
})
