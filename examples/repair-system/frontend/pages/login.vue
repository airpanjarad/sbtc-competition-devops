<script setup>
import { useAuthStore } from '~/stores/auth'

definePageMeta({ layout: 'blank' })

const auth = useAuthStore()
const form = ref(null)
const username = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const errorText = ref('')

// Validate ฝั่ง Frontend ก่อนส่ง
const rules = {
  required: (v) => !!v || 'กรุณากรอกข้อมูล',
  min8: (v) => (v && v.length >= 8) || 'รหัสผ่านอย่างน้อย 8 ตัวอักษร'
}

async function submit() {
  errorText.value = ''
  const { valid } = await form.value.validate()
  if (!valid) return
  loading.value = true
  try {
    await auth.login(username.value.trim(), password.value)
    await navigateTo(auth.homePath())        // แยกหน้าแรกตาม role จาก JWT
  } catch (err) {
    errorText.value = toErrorMessage(err)    // 401 → "กรุณาเข้าสู่ระบบใหม่: ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <v-container class="fill-height d-flex align-center justify-center">
    <v-card width="400" max-width="100%" class="pa-4" elevation="4">
      <v-card-title class="text-center text-h5">
        <v-icon color="primary" size="40">mdi-tools</v-icon>
        <div>ระบบแจ้งซ่อม</div>
      </v-card-title>
      <v-card-text>
        <v-form ref="form" @submit.prevent="submit">
          <v-text-field
            v-model="username" label="ชื่อผู้ใช้" prepend-inner-icon="mdi-account"
            :rules="[rules.required]" data-testid="username" autocomplete="username"
          />
          <v-text-field
            v-model="password" label="รหัสผ่าน" prepend-inner-icon="mdi-lock"
            :type="showPassword ? 'text' : 'password'"
            :append-inner-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
            :rules="[rules.required, rules.min8]" data-testid="password" autocomplete="current-password"
            @click:append-inner="showPassword = !showPassword"
          />
          <v-alert v-if="errorText" type="error" density="compact" class="mb-3" data-testid="login-error">
            {{ errorText }}
          </v-alert>
          <v-btn type="submit" color="primary" block size="large" :loading="loading" data-testid="login-btn">
            เข้าสู่ระบบ
          </v-btn>
        </v-form>
      </v-card-text>
    </v-card>
  </v-container>
</template>
