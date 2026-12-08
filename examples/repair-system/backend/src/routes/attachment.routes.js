// จัดการไฟล์แนบรายไฟล์: เปลี่ยนไฟล์ / ลบไฟล์
const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { param } = require('express-validator');

const pool = require('../db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');
const { upload, originalName, UPLOAD_DIR } = require('../middlewares/upload');
const validate = require('../middlewares/validate');
const { findRequestFor, assertCanModify } = require('./request.routes');

const idParam = param('id').isInt({ min: 1 }).withMessage('id ต้องเป็นตัวเลข');

// หาไฟล์แนบ + ตรวจสิทธิ์ผ่านคำขอที่เป็นเจ้าของไฟล์
async function findAttachmentFor(user, id) {
  const [rows] = await pool.query('SELECT * FROM attachments WHERE id = ?', [id]);
  if (!rows[0]) throw new AppError(404, 'ไม่พบไฟล์แนบ');
  const request = await findRequestFor(user, rows[0].request_id);
  assertCanModify(user, request);
  return rows[0];
}

/**
 * PUT /api/attachments/:id — เปลี่ยนไฟล์แนบ (เจ้าของคำขอตอน pending / admin)
 * path: id · multipart/form-data: file
 * 200 · 400 · 403 · 404 · 413
 */
router.put('/:id', upload.single('file'), idParam, validate, asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(400, 'กรุณาเลือกไฟล์');
  const attachment = await findAttachmentFor(req.user, req.params.id);
  await pool.query(
    'UPDATE attachments SET original_name = ?, stored_name = ?, mime_type = ?, size_bytes = ?, uploaded_at = NOW() WHERE id = ?',
    [originalName(req.file), req.file.filename, req.file.mimetype, req.file.size, attachment.id]
  );
  fs.unlink(path.join(UPLOAD_DIR, attachment.stored_name), () => {});
  success(res, null, 'เปลี่ยนไฟล์แนบสำเร็จ');
}));

/**
 * DELETE /api/attachments/:id — ลบไฟล์แนบ (เจ้าของคำขอตอน pending / admin)
 * path: id · 200 · 403 · 404
 */
router.delete('/:id', idParam, validate, asyncHandler(async (req, res) => {
  const attachment = await findAttachmentFor(req.user, req.params.id);
  await pool.query('DELETE FROM attachments WHERE id = ?', [attachment.id]);
  fs.unlink(path.join(UPLOAD_DIR, attachment.stored_name), () => {});
  success(res, null, 'ลบไฟล์แนบสำเร็จ');
}));

module.exports = router;
