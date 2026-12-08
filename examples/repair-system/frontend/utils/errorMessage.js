// แปลง error จาก axios เป็นข้อความภาษาไทยที่ผู้ใช้เข้าใจ (Nuxt auto-import ไฟล์ใน utils/ ให้)
const STATUS_MESSAGES = {
  400: 'ข้อมูลไม่ถูกต้อง',
  401: 'กรุณาเข้าสู่ระบบใหม่',
  403: 'คุณไม่มีสิทธิ์ทำรายการนี้',
  404: 'ไม่พบข้อมูลที่ต้องการ',
  409: 'ข้อมูลซ้ำกับที่มีอยู่แล้ว',
  413: 'ไฟล์มีขนาดใหญ่เกินไป',
  500: 'ระบบขัดข้อง กรุณาลองใหม่ภายหลัง'
}

export function toErrorMessage(error) {
  // ไม่มี response = ติดต่อ server ไม่ได้ (server ล่ม, เน็ตหลุด, CORS)
  if (!error?.response) return 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบเครือข่าย'

  const { status, data } = error.response
  const title = STATUS_MESSAGES[status] || `เกิดข้อผิดพลาด (รหัส ${status})`
  // รายละเอียดจาก backend: errors[] จาก validator หรือ message
  const detail = data?.errors?.length
    ? data.errors.map((e) => e.message).join(', ')
    : data?.message
  return detail && detail !== title ? `${title}: ${detail}` : title
}
