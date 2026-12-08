// E2E ด้วย Playwright: เปิด browser จริง คลิก/พิมพ์เหมือนผู้ใช้
// รันกับระบบที่ deploy แล้ว:  E2E_BASE_URL=https://app.team01.lab npx playwright test
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    ignoreHTTPSErrors: true,          // ใช้กับ cert ภายในของ Caddy
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
})
