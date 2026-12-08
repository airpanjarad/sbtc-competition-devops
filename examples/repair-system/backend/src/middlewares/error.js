const fs = require('fs');
const multer = require('multer');
const AppError = require('../utils/AppError');
const { MAX_SIZE_MB } = require('./upload');

// ไม่พบเส้นทาง → 404
function notFound(req, res, next) {
  next(new AppError(404, `ไม่พบเส้นทาง ${req.method} ${req.originalUrl}`));
}

// ตัวจัดการ error กลาง (Express รู้ว่าเป็น error handler เพราะมี 4 พารามิเตอร์)
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let { message } = err;

  if (err instanceof multer.MulterError) {
    statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? `ไฟล์ใหญ่เกิน ${MAX_SIZE_MB} MB` : 'อัปโหลดไฟล์ไม่สำเร็จ';
  } else if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message = 'ข้อมูลซ้ำกับที่มีอยู่ในระบบ';
  } else if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    statusCode = 400;
    message = 'ข้อมูลอ้างอิงไม่ถูกต้อง';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'รูปแบบ JSON ไม่ถูกต้อง';
  }

  if (statusCode >= 500) {
    console.error(err);
    message = 'เกิดข้อผิดพลาดภายในระบบ';
  }

  // request ล้มเหลวแต่ไฟล์ถูกบันทึกไปแล้ว → ลบทิ้ง ไม่ให้มีไฟล์ขยะ
  if (req.file) fs.unlink(req.file.path, () => {});

  res.status(statusCode).json({
    status: 'error',
    message,
    ...(err.errors && { errors: err.errors })
  });
}

module.exports = { notFound, errorHandler };
