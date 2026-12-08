// สถิติสำหรับหน้า Dashboard (admin)
const router = require('express').Router();
const pool = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');

/**
 * GET /api/dashboard/stats
 * 200: { total, byStatus: { pending, in_progress, done }, byCategory: [{ name, count }], latest: [...] }
 */
router.get('/stats', asyncHandler(async (req, res) => {
  const [statusRows] = await pool.query('SELECT status, COUNT(*) AS count FROM repair_requests GROUP BY status');
  const byStatus = { pending: 0, in_progress: 0, done: 0 };
  statusRows.forEach((row) => { byStatus[row.status] = row.count; });

  const [byCategory] = await pool.query(
    `SELECT c.name, COUNT(r.id) AS count
       FROM categories c LEFT JOIN repair_requests r ON r.category_id = c.id
      GROUP BY c.id, c.name ORDER BY c.name`
  );
  const [latest] = await pool.query(
    'SELECT id, title, status, created_at FROM repair_requests ORDER BY id DESC LIMIT 5'
  );
  const total = byStatus.pending + byStatus.in_progress + byStatus.done;
  success(res, { total, byStatus, byCategory, latest }, 'ดึงข้อมูลสำเร็จ');
}));

module.exports = router;
