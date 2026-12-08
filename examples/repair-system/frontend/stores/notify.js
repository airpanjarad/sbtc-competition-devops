// แถบแจ้งเตือน (snackbar) ใช้ร่วมทั้งแอป: notify.success('...') / notify.error('...')
import { defineStore } from 'pinia'

export const useNotifyStore = defineStore('notify', {
  state: () => ({ show: false, text: '', color: 'success' }),
  actions: {
    success(text) { Object.assign(this, { show: true, text, color: 'success' }) },
    error(text) { Object.assign(this, { show: true, text, color: 'error' }) }
  }
})
