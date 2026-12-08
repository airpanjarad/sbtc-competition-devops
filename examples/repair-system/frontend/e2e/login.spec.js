import { test, expect } from '@playwright/test'

// E2E-001: ผู้ใช้เข้าสู่ระบบสำเร็จ → เห็นหน้า Dashboard
test('E2E-001: ผู้ใช้เข้าสู่ระบบสำเร็จ', async ({ page }) => {
  await page.goto('/login')                                        // 1. เปิดหน้า Login
  await page.getByTestId('username').locator('input').fill('admin') // 2. กรอก username/password
  await page.getByTestId('password').locator('input').fill('12345678')
  await page.getByTestId('login-btn').click()                      // 3. กดปุ่ม Login
  await expect(page).toHaveURL(/\/dashboard/)                      // 4. ระบบพาไปหน้า Dashboard
  await expect(page.getByTestId('page-title')).toHaveText('Dashboard')
})

// E2E-003: รหัสผ่านผิด → แสดงข้อความผิดพลาด และยังอยู่หน้า Login
test('E2E-003: รหัสผ่านผิดแสดงข้อความแจ้งเตือน', async ({ page }) => {
  await page.goto('/login')
  await page.getByTestId('username').locator('input').fill('admin')
  await page.getByTestId('password').locator('input').fill('wrongpass')
  await page.getByTestId('login-btn').click()
  await expect(page.getByTestId('login-error')).toContainText('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')
  await expect(page).toHaveURL(/\/login/)
})
