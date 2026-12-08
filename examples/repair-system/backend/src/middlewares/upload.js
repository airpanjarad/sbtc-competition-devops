// ตั้งค่า multer สำหรับอัปโหลดไฟล์ (multipart/form-data)
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const AppError = require('../utils/AppError');

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads');
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_SIZE_MB = 5;

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // ตั้งชื่อใหม่แบบสุ่ม กันชื่อซ้ำและกันการเดาชื่อไฟล์
  filename: (req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase())
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => (
    ALLOWED_TYPES.includes(file.mimetype)
      ? cb(null, true)
      : cb(new AppError(400, 'อนุญาตเฉพาะไฟล์ jpg, png, pdf'))
  )
});

// multer อ่านชื่อไฟล์เป็น latin1 → แปลงกลับเป็น utf8 เพื่อให้ชื่อภาษาไทยถูกต้อง
function originalName(file) {
  return Buffer.from(file.originalname, 'latin1').toString('utf8');
}

module.exports = { upload, originalName, UPLOAD_DIR, MAX_SIZE_MB };
