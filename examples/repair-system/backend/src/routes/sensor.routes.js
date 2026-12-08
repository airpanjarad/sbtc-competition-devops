// ข้อมูลเซนเซอร์ IoT (ใช้เมื่อแข่ง IoT) — ตาราง sensor_logs ถูกเขียนโดย Node-RED
const router = require('express').Router();
const pool = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { success, paginate } = require('../utils/response');

/** GET /api/sensors/latest — ค่าล่าสุด 1 รายการ */
router.get('/latest', asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM sensor_logs ORDER BY recorded_at DESC, id DESC LIMIT 1');
  success(res, rows[0] || null, 'ดึงข้อมูลสำเร็จ');
}));

/** GET /api/sensors/history?limit=50 — ย้อนหลัง N รายการ เรียงเก่า→ใหม่ (สำหรับกราฟเส้น) */
router.get('/history', asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 500);
  const [rows] = await pool.query('SELECT * FROM sensor_logs ORDER BY recorded_at DESC, id DESC LIMIT ?', [limit]);
  success(res, rows.reverse(), 'ดึงข้อมูลสำเร็จ');
}));

/** GET /api/sensors/hourly?hours=24 — ค่าเฉลี่ยรายชั่วโมง (สำหรับกราฟแท่ง) */
router.get('/hourly', asyncHandler(async (req, res) => {
  const hours = Math.min(parseInt(req.query.hours, 10) || 24, 168);
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(recorded_at, '%Y-%m-%d %H:00') AS hour,
            ROUND(AVG(temperature), 2) AS avg_temp,
            ROUND(AVG(humidity), 2) AS avg_hum,
            COUNT(*) AS samples
       FROM sensor_logs
      WHERE recorded_at >= NOW() - INTERVAL ? HOUR
      GROUP BY hour
      ORDER BY hour`,
    [hours]
  );
  success(res, rows, 'ดึงข้อมูลสำเร็จ');
}));

/** GET /api/sensors/summary — ค่าต่ำสุด/เฉลี่ย/สูงสุด */
router.get('/summary', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT MIN(temperature) AS min_temp, ROUND(AVG(temperature), 2) AS avg_temp, MAX(temperature) AS max_temp,
            MIN(humidity) AS min_hum, ROUND(AVG(humidity), 2) AS avg_hum, MAX(humidity) AS max_hum,
            COUNT(*) AS total
       FROM sensor_logs`
  );
  success(res, rows[0], 'ดึงข้อมูลสำเร็จ');
}));

/** GET /api/sensors?page=1&limit=10 — ตารางแบ่งหน้า */
router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, offset } = paginate(req.query);
  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM sensor_logs');
  const [items] = await pool.query(
    'SELECT * FROM sensor_logs ORDER BY recorded_at DESC, id DESC LIMIT ? OFFSET ?',
    [limit, offset]
  );
  success(res, { items, total, page, limit }, 'ดึงข้อมูลสำเร็จ');
}));

module.exports = router;
