import vuetify, { transformAssetUrls } from 'vite-plugin-vuetify'

export default defineNuxtConfig({
  // SPA: token อยู่ใน localStorage ซึ่งมีแค่ฝั่ง browser → ปิด SSR ตัดปัญหา window is not defined
  ssr: false,
  // ใช้โครงสร้างโฟลเดอร์ที่ root (pages/, components/ ...) แบบ Nuxt 3 — ไม่ต้องมีโฟลเดอร์ app/
  srcDir: '.',
  dir: { app: 'app' },
  devtools: { enabled: false },
  compatibilityDate: '2025-07-15',
  app: {
    head: { title: 'ระบบแจ้งซ่อม' }
  },
  build: { transpile: ['vuetify'] },
  modules: [
    '@pinia/nuxt',
    (_options, nuxt) => {
      nuxt.hooks.hook('vite:extendConfig', (config) => {
        config.plugins ||= []
        config.plugins.push(vuetify({ autoImport: true }))
      })
    }
  ],
  vite: {
    vue: { template: { transformAssetUrls } }
  },
  // ค่า default — ตอนรันจริง override ด้วย env NUXT_PUBLIC_API_BASE
  runtimeConfig: {
    public: { apiBase: 'http://localhost:7000' }
  }
})
