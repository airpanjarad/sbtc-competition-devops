// จัดการผู้ใช้ — ทุก route ในไฟล์นี้ถูกป้องกันด้วย authenticate + authorize('admin') ใน app.js
const router = require('express').Router();
const { body, param, query } = require('express-validator');

const pool = require('../db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { success, paginate } = require('../utils/response');
const { hashPassword } = require('../utils/password');
const validate = require('../middlewares/validate');

const ROLES = ['admin', 'technician', 'user'];
const idParam = param('id').isInt({ min: 1 }).withMessage('id ต้องเป็นตัวเลข');

/**
 * GET /api/users — รายการผู้ใช้ (ค้นหา + กรอง + แบ่งหน้า)
 * query: search?, role?, page?, limit?
 * 200: { items, total, page, limit }
 */
router.get(
  '/',
  query('role').optional({ values: 'falsy' }).isIn(ROLES).withMessage('role ไม่ถูกต้อง'),
  validate,
  asyncHandler(async (req, res) => {
    const { page, limit, offset } = paginate(req.query);
    const where = [];
    const params = [];
    if (req.query.search) {
      where.push('(username LIKE ? OR full_name LIKE ?)');
      params.push(`%${req.query.search}%`, `%${req.query.search}%`);
    }
    if (req.query.role) {
      where.push('role = ?');
      params.push(req.query.role);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM users ${whereSql}`, params);
    const [items] = await pool.query(
      `SELECT id, username, full_name, role, created_at FROM users ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    success(res, { items, total, page, limit }, 'ดึงข้อมูลสำเร็จ');
  })
);

/**
 * GET /api/users/:id — ผู้ใช้ 1 คน
 * path: id · 200: user · 404: ไม่พบ
 */
router.get('/:id', idParam, validate, asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT id, username, full_name, role, created_at FROM users WHERE id = ?', [req.params.id]);
  if (!rows[0]) throw new AppError(404, 'ไม่พบผู้ใช้');
  success(res, rows[0], 'ดึงข้อมูลสำเร็จ');
}));

/**
 * POST /api/users — เพิ่มผู้ใช้
 * body: { username, password, full_name, role }
 * 201: { id } · 400: ข้อมูลไม่ถูกต้อง · 409: username ซ้ำ
 */
router.post(
  '/',
  body('username').trim().matches(/^[a-zA-Z0-9_]{3,50}$/).withMessage('username ใช้ a-z, 0-9, _ ความยาว 3-50 ตัว'),
  body('password').isLength({ min: 8 }).withMessage('รหัสผ่านอย่างน้อย 8 ตัวอักษร'),
  body('full_name').trim().notEmpty().withMessage('กรุณากรอกชื่อ-สกุล'),
  body('role').isIn(ROLES).withMessage('role ต้องเป็น admin, technician หรือ user'),
  validate,
  asyncHandler(async (req, res) => {
    const { username, password, full_name: fullName, role } = req.body;
    const [result] = await pool.query(
      'INSERT INTO users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)',
      [username, hashPassword(password), fullName, role]
    );
    success(res, { id: result.insertId }, 'บันทึกข้อมูลสำเร็จ', 201);
  })
);

/**
 * PUT /api/users/:id — แก้ไขผู้ใช้ (ไม่ส่ง password = ไม่เปลี่ยนรหัส)
 * path: id · body: { full_name, role, password? }
 * 200 · 400 · 404
 */
router.put(
  '/:id',
  idParam,
  body('full_name').trim().notEmpty().withMessage('กรุณากรอกชื่อ-สกุล'),
  body('role').isIn(ROLES).withMessage('role ไม่ถูกต้อง'),
  body('password').optional({ values: 'falsy' }).isLength({ min: 8 }).withMessage('รหัสผ่านอย่างน้อย 8 ตัวอักษร'),
  validate,
  asyncHandler(async (req, res) => {
    const { full_name: fullName, role, password } = req.body;
    const fields = ['full_name = ?', 'role = ?'];
    const params = [fullName, role];
    if (password) {
      fields.push('password_hash = ?');
      params.push(hashPassword(password));
    }
    const [result] = await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, [...params, req.params.id]);
    if (result.affectedRows === 0) throw new AppError(404, 'ไม่พบผู้ใช้');
    success(res, null, 'แก้ไขข้อมูลสำเร็จ');
  })
);

/**
 * DELETE /api/users/:id — ลบผู้ใช้ (ห้ามลบตัวเอง)
 * path: id · 200 · 400 · 404
 */
router.delete('/:id', idParam, validate, asyncHandler(async (req, res) => {
  if (Number(req.params.id) === req.user.id) throw new AppError(400, 'ไม่สามารถลบบัญชีของตัวเองได้');
  const [result] = await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
  if (result.affectedRows === 0) throw new AppError(404, 'ไม่พบผู้ใช้');
  success(res, null, 'ลบข้อมูลสำเร็จ');
}));

module.exports = router;
