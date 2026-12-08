require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');

const { success } = require('./utils/response');
const { authenticate, authorize } = require('./middlewares/auth');
const { UPLOAD_DIR } = require('./middlewares/upload');
const { notFound, errorHandler } = require('./middlewares/error');

const app = express();

// อนุญาตเฉพาะ origin ของ frontend (คั่นหลายค่าด้วย ,)
app.use(cors({ origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',') }));
app.use(express.json());

// ไฟล์แนบ: ชื่อไฟล์เป็น UUID สุ่ม เดาไม่ได้ จึงเปิดให้ <img>/<a> เรียกได้โดยตรง
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOAD_DIR));

/**
 * GET /api/health — ตรวจสถานะระบบ (public)
 * 200: { status: "success", data: { uptime } }
 */
app.get('/api/health', (req, res) => success(res, { uptime: process.uptime() }, 'OK'));

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', authenticate, authorize('admin'), require('./routes/user.routes'));
app.use('/api/categories', authenticate, require('./routes/category.routes'));
app.use('/api/requests', authenticate, require('./routes/request.routes'));
app.use('/api/attachments', authenticate, require('./routes/attachment.routes'));
app.use('/api/dashboard', authenticate, authorize('admin'), require('./routes/dashboard.routes'));
app.use('/api/sensors', authenticate, require('./routes/sensor.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
