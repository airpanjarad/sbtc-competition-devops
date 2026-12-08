// คำขอแจ้งซ่อม — ทุก route ผ่าน authenticate แล้ว (app.js)
// สิทธิ์การเห็นข้อมูล: admin = ทั้งหมด · technician = งานที่ได้รับมอบหมาย · user = คำขอของตัวเอง
const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { body, param, query } = require('express-validator');

const pool = require('../db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { success, paginate } = require('../utils/response');
const { authorize } = require('../middlewares/auth');
const { upload, originalName, UPLOAD_DIR } = require('../middlewares/upload');
const validate = require('../middlewares/validate');

const STATUSES = ['pending', 'in_progress', 'done'];
const idParam = param('id').isInt({ min: 1 }).withMessage('id ต้องเป็นตัวเลข');
const requestRules = [
  body('title').trim().isLength({ min: 5, max: 150 }).withMessage('หัวข้อต้องมี 5-150 ตัวอักษร'),
  body('category_id').isInt({ min: 1 }).withMessage('กรุณาเลือกหมวดหมู่'),
  body('description').optional().trim().isLength({ max: 2000 }).withMessage('รายละเอียดยาวเกิน 2000 ตัวอักษร')
];

// เงื่อนไข WHERE ตาม role ของผู้ใช้
function scopeOf(user) {
  if (user.role === 'technician') return { sql: 'r.technician_id = ?', params: [user.id] };
  if (user.role === 'user') return { sql: 'r.requester_id = ?', params: [user.id] };
  return null;
}

// ดึงคำขอ 1 รายการ แล้วตรวจว่าผู้ใช้มีสิทธิ์เห็นหรือไม่
async function findRequestFor(user, id) {
  const [rows] = await pool.query('SELECT * FROM repair_requests WHERE id = ?', [id]);
  const request = rows[0];
  if (!request) throw new AppError(404, 'ไม่พบคำขอแจ้งซ่อม');
  const allowed = user.role === 'admin'
    || (user.role === 'user' && request.requester_id === user.id)
    || (user.role === 'technician' && request.technician_id === user.id);
  if (!allowed) throw new AppError(403, 'ไม่มีสิทธิ์เข้าถึงคำขอนี้');
  return request;
}

// ผู้แจ้งแก้/ลบได้เฉพาะตอนยัง pending · admin ทำได้เสมอ
function assertCanModify(user, request) {
  if (user.role === 'admin') return;
  if (user.role !== 'user' || request.requester_id !== user.id) throw new AppError(403, 'ไม่มีสิทธิ์แก้ไขคำขอนี้');
  if (request.status !== 'pending') throw new AppError(400, 'แก้ไขไม่ได้ เพราะคำขอถูกดำเนินการแล้ว');
}

async function saveAttachment(requestId, file) {
  await pool.query(
    'INSERT INTO attachments (request_id, original_name, stored_name, mime_type, size_bytes) VALUES (?, ?, ?, ?, ?)',
    [requestId, originalName(file), file.filename, file.mimetype, file.size]
  );
}

async function removeAttachmentFiles(requestId) {
  const [files] = await pool.query('SELECT stored_name FROM attachments WHERE request_id = ?', [requestId]);
  files.forEach((f) => fs.unlink(path.join(UPLOAD_DIR, f.stored_name), () => {}));
}

/**
 * GET /api/requests — รายการคำขอตามสิทธิ์ (ค้นหา + กรอง + แบ่งหน้า)
 * query: search?, status?, category_id?, page?, limit?
 * 200: { items, total, page, limit }
 */
router.get(
  '/',
  query('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage('status ไม่ถูกต้อง'),
  query('category_id').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('category_id ต้องเป็นตัวเลข'),
  validate,
  asyncHandler(async (req, res) => {
    const { page, limit, offset } = paginate(req.query);
    const where = [];
    const params = [];
    const scope = scopeOf(req.user);
    if (scope) {
      where.push(scope.sql);
      params.push(...scope.params);
    }
    if (req.query.search) {
      where.push('(r.title LIKE ? OR r.description LIKE ?)');
      params.push(`%${req.query.search}%`, `%${req.query.search}%`);
    }
    if (req.query.status) {
      where.push('r.status = ?');
      params.push(req.query.status);
    }
    if (req.query.category_id) {
      where.push('r.category_id = ?');
      params.push(req.query.category_id);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM repair_requests r ${whereSql}`, params);
    const [items] = await pool.query(
      `SELECT r.id, r.title, r.status, r.category_id, c.name AS category_name,
              r.requester_id, u.full_name AS requester_name,
              r.technician_id, t.full_name AS technician_name,
              r.created_at, r.updated_at,
              (SELECT COUNT(*) FROM attachments a WHERE a.request_id = r.id) AS attachment_count
         FROM repair_requests r
         JOIN categories c ON c.id = r.category_id
         JOIN users u ON u.id = r.requester_id
         LEFT JOIN users t ON t.id = r.technician_id
         ${whereSql}
         ORDER BY r.id DESC
         LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    success(res, { items, total, page, limit }, 'ดึงข้อมูลสำเร็จ');
  })
);

/**
 * GET /api/requests/:id — รายละเอียดคำขอ + ไฟล์แนบ
 * path: id · 200 · 403: ไม่ใช่ของตัวเอง · 404: ไม่พบ
 */
router.get('/:id', idParam, validate, asyncHandler(async (req, res) => {
  const request = await findRequestFor(req.user, req.params.id);
  const [attachments] = await pool.query(
    `SELECT id, original_name, stored_name, mime_type, size_bytes, uploaded_at,
            CONCAT('/uploads/', stored_name) AS url
       FROM attachments WHERE request_id = ? ORDER BY id`,
    [request.id]
  );
  success(res, { ...request, attachments }, 'ดึงข้อมูลสำเร็จ');
}));

/**
 * POST /api/requests — แจ้งซ่อม พร้อมแนบไฟล์ (user, admin)
 * multipart/form-data: title, category_id, description?, file? (jpg/png/pdf ≤ 5MB)
 * 201: { id } · 400: ข้อมูลไม่ถูกต้อง · 413: ไฟล์ใหญ่เกิน
 */
router.post(
  '/',
  authorize('user', 'admin'),
  upload.single('file'),
  requestRules,
  validate,
  asyncHandler(async (req, res) => {
    const { title, description = null, category_id: categoryId } = req.body;
    const [result] = await pool.query(
      'INSERT INTO repair_requests (title, description, category_id, requester_id) VALUES (?, ?, ?, ?)',
      [title, description, categoryId, req.user.id]
    );
    if (req.file) await saveAttachment(result.insertId, req.file);
    success(res, { id: result.insertId }, 'บันทึกข้อมูลสำเร็จ', 201);
  })
);

/**
 * PUT /api/requests/:id — แก้ไขคำขอ (เจ้าของตอน pending / admin)
 * multipart/form-data: title, category_id, description?, file? (ถ้าส่งไฟล์ = แทนที่ไฟล์แนบเดิมทั้งหมด)
 * 200 · 400 · 403 · 404
 */
router.put(
  '/:id',
  upload.single('file'),
  idParam,
  requestRules,
  validate,
  asyncHandler(async (req, res) => {
    const request = await findRequestFor(req.user, req.params.id);
    assertCanModify(req.user, request);
    const { title, description = null, category_id: categoryId } = req.body;
    await pool.query(
      'UPDATE repair_requests SET title = ?, description = ?, category_id = ? WHERE id = ?',
      [title, description, categoryId, request.id]
    );
    if (req.file) {
      await removeAttachmentFiles(request.id);
      await pool.query('DELETE FROM attachments WHERE request_id = ?', [request.id]);
      await saveAttachment(request.id, req.file);
    }
    success(res, null, 'แก้ไขข้อมูลสำเร็จ');
  })
);

/**
 * PATCH /api/requests/:id/status — เปลี่ยนสถานะ (ช่างที่รับงาน / admin)
 * path: id · body: { status: "pending" | "in_progress" | "done" }
 * 200 · 400 · 403 · 404
 */
router.patch(
  '/:id/status',
  authorize('technician', 'admin'),
  idParam,
  body('status').isIn(STATUSES).withMessage('status ต้องเป็น pending, in_progress หรือ done'),
  validate,
  asyncHandler(async (req, res) => {
    const request = await findRequestFor(req.user, req.params.id);
    await pool.query('UPDATE repair_requests SET status = ? WHERE id = ?', [req.body.status, request.id]);
    success(res, null, 'เปลี่ยนสถานะสำเร็จ');
  })
);

/**
 * PATCH /api/requests/:id/assign — มอบหมายช่าง (admin)
 * path: id · body: { technician_id: number }
 * 200 · 400: ไม่ใช่ช่าง · 404
 */
router.patch(
  '/:id/assign',
  authorize('admin'),
  idParam,
  body('technician_id').isInt({ min: 1 }).withMessage('กรุณาเลือกช่าง'),
  validate,
  asyncHandler(async (req, res) => {
    await findRequestFor(req.user, req.params.id);
    const [techs] = await pool.query("SELECT id FROM users WHERE id = ? AND role = 'technician'", [req.body.technician_id]);
    if (!techs[0]) throw new AppError(400, 'ผู้ใช้ที่เลือกไม่ใช่ช่าง');
    await pool.query(
      "UPDATE repair_requests SET technician_id = ?, status = IF(status = 'pending', 'in_progress', status) WHERE id = ?",
      [req.body.technician_id, req.params.id]
    );
    success(res, null, 'มอบหมายงานสำเร็จ');
  })
);

/**
 * DELETE /api/requests/:id — ลบคำขอและไฟล์แนบ (เจ้าของตอน pending / admin)
 * path: id · 200 · 400 · 403 · 404
 */
router.delete('/:id', idParam, validate, asyncHandler(async (req, res) => {
  const request = await findRequestFor(req.user, req.params.id);
  assertCanModify(req.user, request);
  await removeAttachmentFiles(request.id);
  await pool.query('DELETE FROM repair_requests WHERE id = ?', [request.id]);
  success(res, null, 'ลบข้อมูลสำเร็จ');
}));

/**
 * POST /api/requests/:id/attachments — อัปโหลดไฟล์แนบเพิ่ม (เจ้าของ / ช่างที่รับงาน / admin)
 * multipart/form-data: file (jpg/png/pdf ≤ 5MB)
 * 201 · 400: ไม่มีไฟล์/ชนิดผิด · 403 · 404 · 413
 */
router.post('/:id/attachments', upload.single('file'), idParam, validate, asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(400, 'กรุณาเลือกไฟล์');
  const request = await findRequestFor(req.user, req.params.id);
  await saveAttachment(request.id, req.file);
  success(res, null, 'อัปโหลดไฟล์สำเร็จ', 201);
}));

module.exports = router;
module.exports.findRequestFor = findRequestFor;
module.exports.assertCanModify = assertCanModify;
