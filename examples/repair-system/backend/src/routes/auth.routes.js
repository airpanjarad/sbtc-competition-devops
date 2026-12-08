const router = require('express').Router();
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');

const pool = require('../db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');
const { verifyPassword } = require('../utils/password');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');

/**
 * POST /api/auth/login — เข้าสู่ระบบ (public)
 * body: { username: string, password: string }
 * 200: { token, user }  ·  400: กรอกไม่ครบ  ·  401: ชื่อผู้ใช้/รหัสผ่านผิด
 */
router.post(
  '/login',
  body('username').trim().notEmpty().withMessage('กรุณากรอกชื่อผู้ใช้'),
  body('password').notEmpty().withMessage('กรุณากรอกรหัสผ่าน'),
  validate,
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    const user = rows[0];
    if (!user || !verifyPassword(password, user.password_hash)) {
      throw new AppError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    }
    const profile = { id: user.id, username: user.username, full_name: user.full_name, role: user.role };
    // ลงนาม (sign) ด้วย JWT_SECRET → แก้ไข token แล้วลายเซ็นจะไม่ตรง ใช้ไม่ได้
    const token = jwt.sign(profile, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
    success(res, { token, user: profile }, 'เข้าสู่ระบบสำเร็จ');
  })
);

/**
 * GET /api/auth/me — ข้อมูลผู้ใช้ที่ login อยู่ (ทุก role)
 * header: Authorization: Bearer <token>
 * 200: user  ·  401: ไม่มี/หมดอายุ token
 */
router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT id, username, full_name, role FROM users WHERE id = ?', [req.user.id]);
  if (!rows[0]) throw new AppError(404, 'ไม่พบผู้ใช้');
  success(res, rows[0], 'ดึงข้อมูลสำเร็จ');
}));

module.exports = router;
