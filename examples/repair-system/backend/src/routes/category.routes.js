const router = require('express').Router();
const { body, param } = require('express-validator');

const pool = require('../db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');
const { authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');

const nameRule = body('name').trim().isLength({ min: 2, max: 100 }).withMessage('ชื่อหมวดต้องมี 2-100 ตัวอักษร');
const idParam = param('id').isInt({ min: 1 }).withMessage('id ต้องเป็นตัวเลข');

/** GET /api/categories — รายการหมวดทั้งหมด (ทุก role) · 200: [{ id, name }] */
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT id, name FROM categories ORDER BY name');
  success(res, rows, 'ดึงข้อมูลสำเร็จ');
}));

/** POST /api/categories — เพิ่มหมวด (admin) · body: { name } · 201 · 409 ชื่อซ้ำ */
router.post('/', authorize('admin'), nameRule, validate, asyncHandler(async (req, res) => {
  const [result] = await pool.query('INSERT INTO categories (name) VALUES (?)', [req.body.name]);
  success(res, { id: result.insertId }, 'บันทึกข้อมูลสำเร็จ', 201);
}));

/** PUT /api/categories/:id — แก้ไขหมวด (admin) · path: id · body: { name } · 200 · 404 */
router.put('/:id', authorize('admin'), idParam, nameRule, validate, asyncHandler(async (req, res) => {
  const [result] = await pool.query('UPDATE categories SET name = ? WHERE id = ?', [req.body.name, req.params.id]);
  if (result.affectedRows === 0) throw new AppError(404, 'ไม่พบหมวดหมู่');
  success(res, null, 'แก้ไขข้อมูลสำเร็จ');
}));

/** DELETE /api/categories/:id — ลบหมวด (admin) · path: id · 200 · 404 · 409 ถ้ามีคำขอใช้อยู่ */
router.delete('/:id', authorize('admin'), idParam, validate, asyncHandler(async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) throw new AppError(404, 'ไม่พบหมวดหมู่');
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') throw new AppError(409, 'ลบไม่ได้ เพราะมีคำขอใช้หมวดนี้อยู่');
    throw err;
  }
  success(res, null, 'ลบข้อมูลสำเร็จ');
}));

module.exports = router;
