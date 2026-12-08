import { test, expect } from '@playwright/test'

// E2E-002: ผู้ใช้ส่งข้อมูลสำเร็จ → แสดง "บันทึกข้อมูลสำเร็จ"
test('E2E-002: ผู้ใช้ส่งข้อมูลสำเร็จ', async ({ page }) => {
  // 1. Login เข้าระบบ (ผู้แจ้งซ่อม)
  await page.goto('/login')
  await page.getByTestId('username').locator('input').fill('user1')
  await page.getByTestId('password').locator('input').fill('12345678')
  await page.getByTestId('login-btn').click()
  await expect(page).toHaveURL(/\/requests/)

  // 2. เปิดหน้าเพิ่มข้อมูล
  await page.getByTestId('new-request').click()
  await expect(page.getByTestId('page-title')).toHaveText('แจ้งซ่อมใหม่')

  // 3. กรอกข้อมูลในฟอร์ม (+ แนบไฟล์)
  const title = `E2E ทดสอบแจ้งซ่อม ${Date.now()}`
  await page.getByTestId('title').locator('input').fill(title)
  await page.getByTestId('category').click()
  await page.getByRole('option').first().click()
  await page.getByTestId('description').locator('textarea').first().fill('สร้างจาก Playwright')
  await page.getByTestId('file').locator('input[type=file]').setInputFiles({
    name: 'evidence.png',
    mimeType: 'image/png',
    buffer: Buffer.from('89504e470d0a1a0a', 'hex')
  })

  // 4. กดปุ่มบันทึก
  await page.getByTestId('save-btn').click()

  // 5. ระบบแสดงข้อความสำเร็จ และเห็นรายการใหม่
  await expect(page.getByTestId('snackbar')).toContainText('บันทึกข้อมูลสำเร็จ')
  await expect(page).toHaveURL(/\/requests$/)
  await expect(page.getByText(title)).toBeVisible()
})
