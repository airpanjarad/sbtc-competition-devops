# เฉลย Lab B — Database + Backend + IoT

> ⚠️ เปิดดูหลังทำและตรวจตาม "ตรวจผ่านเมื่อ" แล้วเท่านั้น · โจทย์: [lab-B-backend-iot.md](lab-B-backend-iot.md)
> โค้ดเฉลยทุกไฟล์ **ทดสอบแล้ว**: unit test 10/10 ผ่าน · ทดสอบ route ด้วยฐานข้อมูลจำลองครบทุกเส้นทางหลัก (สิทธิ์ 401/403, validate 400, อุปกรณ์ไม่ว่าง 409, อนุมัติ/คืน, ชื่อไฟล์ไทย) · integration test ต้องรันกับ MariaDB จริงตอนฝึก
> ไฟล์ที่ **ไม่เปลี่ยน** จากต้นแบบ (ใช้ตามเดิม): `src/server.js`, `src/db.js`, `src/utils/{response,AppError,asyncHandler,password}.js`, `src/middlewares/{auth,validate,upload,error}.js`, `src/routes/auth.routes.js` → ดู [examples/repair-system/backend](../../examples/repair-system/backend/)

---

## เฉลย B1 — ฐานข้อมูล
### `db/schema.sql`
```sql
SET NAMES utf8mb4;

-- ผู้ใช้: admin (ผู้ดูแล) / staff (ระดับ 1 อนุมัติ-รับคืน) / borrower (ระดับ 2 ผู้ยืม)
CREATE TABLE users (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username       VARCHAR(50)  NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  full_name      VARCHAR(100) NOT NULL,
  role           ENUM('admin','staff','borrower') NOT NULL DEFAULT 'borrower',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- หมวดอุปกรณ์
CREATE TABLE categories (
  id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name  VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- อุปกรณ์ที่ให้ยืม
CREATE TABLE equipment (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code         VARCHAR(30)  NOT NULL UNIQUE,
  name         VARCHAR(150) NOT NULL,
  category_id  INT UNSIGNED NOT NULL,
  status       ENUM('available','borrowed','maintenance') NOT NULL DEFAULT 'available',
  image_name   VARCHAR(255) NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_equipment_category FOREIGN KEY (category_id) REFERENCES categories(id),
  INDEX idx_equipment_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- คำขอยืม (ตารางหลัก)
CREATE TABLE loans (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  equipment_id  INT UNSIGNED NOT NULL,
  borrower_id   INT UNSIGNED NOT NULL,
  approver_id   INT UNSIGNED NULL,
  purpose       VARCHAR(255) NOT NULL,
  borrow_date   DATE NOT NULL,
  due_date      DATE NOT NULL,
  status        ENUM('pending','approved','rejected','returned') NOT NULL DEFAULT 'pending',
  returned_at   DATETIME NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_loans_equipment FOREIGN KEY (equipment_id) REFERENCES equipment(id),
  CONSTRAINT fk_loans_borrower  FOREIGN KEY (borrower_id)  REFERENCES users(id),
  CONSTRAINT fk_loans_approver  FOREIGN KEY (approver_id)  REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_loans_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ไฟล์แนบของคำขอ (เช่น บันทึกขอยืม, สำเนาบัตร)
CREATE TABLE loan_attachments (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  loan_id        INT UNSIGNED NOT NULL,
  original_name  VARCHAR(255) NOT NULL,
  stored_name    VARCHAR(255) NOT NULL,
  mime_type      VARCHAR(100) NOT NULL,
  size_bytes     INT UNSIGNED NOT NULL,
  uploaded_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_loan_attachments_loan FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- IoT: ค่าจาก ESP32 (Node-RED เป็นคนเขียน)
CREATE TABLE env_logs (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  device_id    VARCHAR(50)  NOT NULL,
  temperature  DECIMAL(5,2) NOT NULL,
  humidity     DECIMAL(5,2) NULL,
  pressure     DECIMAL(7,2) NOT NULL,
  rssi         SMALLINT     NULL,
  recorded_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_env_logs_recorded_at (recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ข้อมูลตัวอย่าง: รหัสผ่านทุกบัญชี = 12345678
INSERT INTO users (username, password_hash, full_name, role) VALUES
 ('admin',     'scrypt$bbffa1cfabfed1b4aa8c2707f195ef10$d7501fbbc4024feabe19395b9afbf8a37dd69f5b86c126bef9a1afe1b2f1f920b627ce5d12b59d6ad474c36877011684cb6e83ebfe20d685fdcd5e4ae8e71cc6', 'ผู้ดูแลระบบ', 'admin'),
 ('staff1',    'scrypt$bbffa1cfabfed1b4aa8c2707f195ef10$d7501fbbc4024feabe19395b9afbf8a37dd69f5b86c126bef9a1afe1b2f1f920b627ce5d12b59d6ad474c36877011684cb6e83ebfe20d685fdcd5e4ae8e71cc6', 'เจ้าหน้าที่ วิภา', 'staff'),
 ('borrower1', 'scrypt$bbffa1cfabfed1b4aa8c2707f195ef10$d7501fbbc4024feabe19395b9afbf8a37dd69f5b86c126bef9a1afe1b2f1f920b627ce5d12b59d6ad474c36877011684cb6e83ebfe20d685fdcd5e4ae8e71cc6', 'นักศึกษา ก้องภพ', 'borrower');

INSERT INTO categories (name) VALUES ('โน้ตบุ๊ก'), ('อุปกรณ์เครือข่าย'), ('อุปกรณ์ IoT'), ('โปรเจกเตอร์');

INSERT INTO equipment (code, name, category_id, status) VALUES
 ('NB-001', 'Notebook Lenovo ThinkPad', 1, 'available'),
 ('NW-001', 'MikroTik hAP ac2', 2, 'available'),
 ('IOT-001', 'ESP32 + BME280 Kit', 3, 'available'),
 ('PJ-001', 'Projector Epson', 4, 'maintenance');
```

### ER Diagram (วางใน Draw.io → Arrange → Insert → Advanced → Mermaid)
```mermaid
erDiagram
  users ||--o{ loans : "ยืม (borrower_id)"
  users |o--o{ loans : "อนุมัติ (approver_id)"
  categories ||--o{ equipment : "จัดหมวด"
  equipment ||--o{ loans : "ถูกยืม"
  loans ||--o{ loan_attachments : "มีไฟล์แนบ"
  users {
    int id PK
    varchar username UK
    varchar password_hash
    varchar full_name
    enum role
  }
  categories {
    int id PK
    varchar name UK
  }
  equipment {
    int id PK
    varchar code UK
    varchar name
    int category_id FK
    enum status
    varchar image_name
  }
  loans {
    int id PK
    int equipment_id FK
    int borrower_id FK
    int approver_id FK
    varchar purpose
    date borrow_date
    date due_date
    enum status
    datetime returned_at
  }
  loan_attachments {
    int id PK
    int loan_id FK
    varchar original_name
    varchar stored_name
  }
```

### Class Diagram
```mermaid
classDiagram
  class User {
    +int id
    +string username
    -string passwordHash
    +string fullName
    +Role role
    +login(username, password) string
  }
  class Equipment {
    +int id
    +string code
    +string name
    +int categoryId
    +EquipmentStatus status
    +string imageName
    +isAvailable() bool
  }
  class Loan {
    +int id
    +int equipmentId
    +int borrowerId
    +int approverId
    +string purpose
    +date borrowDate
    +date dueDate
    +LoanStatus status
    +datetime returnedAt
    +request()
    +approve(staffId)
    +reject(staffId)
    +markReturned()
    +cancel()
  }
  class LoanAttachment {
    +int id
    +int loanId
    +string originalName
    +string storedName
    +replace(file)
  }
  class Category {
    +int id
    +string name
  }
  User "1" --> "0..*" Loan : ขอยืม
  User "0..1" --> "0..*" Loan : อนุมัติ
  Equipment "1" --> "0..*" Loan : ถูกยืม
  Category "1" --> "0..*" Equipment : จัดหมวด
  Loan "1" *-- "0..*" LoanAttachment
```

### เหตุผล data type (ตัวอย่างที่ควรตอบได้)
| ฟิลด์ | ชนิด | เหตุผล |
|---|---|---|
| `borrow_date`, `due_date` | `DATE` | เก็บแค่วัน ไม่ต้องมีเวลา คำนวณช่วงวันง่าย |
| `returned_at` | `DATETIME NULL` | ต้องรู้เวลาคืนจริง · ยังไม่คืน = NULL |
| `status` (loans) | `ENUM('pending','approved','rejected','returned')` | จำกัดค่าที่เป็นไปได้ กันพิมพ์ผิด |
| `code` | `VARCHAR(30) UNIQUE` | รหัสครุภัณฑ์ห้ามซ้ำ |
| `approver_id` | `INT UNSIGNED NULL` + `ON DELETE SET NULL` | ยังไม่อนุมัติ = NULL · ลบเจ้าหน้าที่แล้วประวัติยังอยู่ |
| `temperature` | `DECIMAL(5,2)` | ทศนิยมแน่นอน 2 ตำแหน่ง |
| `rssi` | `SMALLINT` | ค่าลบ (-30 ถึง -100) จึงไม่ใช้ UNSIGNED |

**จุดที่พลาดบ่อย**: ลืม `SET NAMES utf8mb4` (ภาษาไทยเป็น ???) · ใส่ `ON DELETE CASCADE` ที่ `loans.equipment_id` (ลบอุปกรณ์แล้วประวัติยืมหายหมด — ควรห้ามลบแทน) · ใช้ `VARCHAR` เก็บวันที่

---

## เฉลย B2 — API Design (ส่วนตาราง endpoint)
| Method | Endpoint | สิทธิ์ | ข้อมูลที่ส่ง | คำอธิบาย |
|---|---|---|---|---|
| POST | `/api/auth/login` | public | body: `username`, `password` | เข้าสู่ระบบ |
| GET | `/api/auth/me` | ทุก role | – | ผู้ใช้ปัจจุบัน |
| GET/POST/PUT/DELETE | `/api/users`, `/api/users/:id` | admin | query `search`, `role`, `page`, `limit` / body | จัดการผู้ใช้ |
| GET | `/api/categories` | ทุก role | – | หมวดอุปกรณ์ |
| GET | `/api/equipment` | ทุก role | query: `search`, `category_id`, `status`, `page`, `limit` | ค้นหาอุปกรณ์ |
| GET | `/api/equipment/:id` | ทุก role | path: `id` | รายละเอียด |
| POST | `/api/equipment` | admin | multipart: `code`, `name`, `category_id`, `status?`, `image?` | เพิ่มอุปกรณ์ |
| PUT | `/api/equipment/:id` | admin | path + multipart (`image?` แทนรูปเดิม) | แก้ไขอุปกรณ์ |
| DELETE | `/api/equipment/:id` | admin | path: `id` | ลบ (409 ถ้ามีประวัติยืม) |
| GET | `/api/loans` | ทุก role* | query: `search`, `status`, `page`, `limit` | *borrower เห็นของตัวเอง |
| GET | `/api/loans/:id` | ทุก role* | path: `id` | รายละเอียด + ไฟล์แนบ |
| POST | `/api/loans` | borrower | multipart: `equipment_id`, `purpose`, `borrow_date`, `due_date`, `file?` | ขอยืม |
| PUT | `/api/loans/:id` | เจ้าของ (pending), admin | path + multipart (`file?` แทนไฟล์เดิม) | แก้ไขคำขอ |
| PATCH | `/api/loans/:id/approve` | staff, admin | path: `id` | อนุมัติ (409 ถ้าอุปกรณ์ไม่ว่าง) |
| PATCH | `/api/loans/:id/reject` | staff, admin | path: `id` | ปฏิเสธ |
| PATCH | `/api/loans/:id/return` | staff, admin | path: `id` | รับคืน |
| DELETE | `/api/loans/:id` | เจ้าของ (pending), admin | path: `id` | ยกเลิกคำขอ |
| POST | `/api/loans/:id/attachments` | เจ้าของ (pending), admin | multipart: `file` | แนบไฟล์เพิ่ม |
| GET | `/api/dashboard/stats` | admin, staff | – | สถิติ |
| GET | `/api/env/latest`, `/history`, `/hourly`, `/summary`, `/` | ทุก role | query: `limit`, `hours`, `page` | ข้อมูล ESP32 |

ตัวอย่าง 409 (อนุมัติตอนอุปกรณ์ถูกยืมแล้ว):
```json
{ "status": "error", "message": "อุปกรณ์ถูกยืมหรือซ่อมอยู่ อนุมัติไม่ได้" }
```
ตัวอย่าง 400 (ขอยืมวันที่ผิด):
```json
{ "status": "error", "message": "ข้อมูลไม่ถูกต้อง",
  "errors": [ { "field": "due_date", "message": "วันคืนต้องไม่ก่อนวันยืม" } ] }
```
ส่วนรูปแบบ response, ตาราง status code, 401/403/404 และหัวข้อความปลอดภัย ใช้รูปแบบเดียวกับ [04 §5](../04-software-design.md#5-ข้อ-44-ออกแบบ-restful-api-readmemd-5-คะแนน)

---

## เฉลย B3 — โครง Backend
ใช้ไฟล์ต้นแบบได้เลย (server.js, db.js, utils/*, middlewares/*) — ต่างแค่ `app.js` ที่ mount route ของระบบนี้:
```js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');

const { success } = require('./utils/response');
const { authenticate, authorize } = require('./middlewares/auth');
const { UPLOAD_DIR } = require('./middlewares/upload');
const { notFound, errorHandler } = require('./middlewares/error');

const app = express();
app.use(cors({ origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',') }));
app.use(express.json());
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOAD_DIR));

/** GET /api/health — ตรวจสถานะ (public) */
app.get('/api/health', (req, res) => success(res, { uptime: process.uptime() }, 'OK'));

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', authenticate, authorize('admin'), require('./routes/user.routes'));
app.use('/api/categories', authenticate, require('./routes/category.routes'));
app.use('/api/equipment', authenticate, require('./routes/equipment.routes'));
app.use('/api/loans', authenticate, require('./routes/loan.routes'));
app.use('/api/dashboard', authenticate, authorize('admin', 'staff'), require('./routes/dashboard.routes'));
app.use('/api/env', authenticate, require('./routes/env.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
```
**จุดที่พลาดบ่อย**: `app.listen` อยู่ใน app.js → supertest เปิดพอร์ตซ้ำ · error handler มี 3 พารามิเตอร์ (Express ไม่นับเป็น error handler ต้องมี 4) · วาง `notFound` ไว้ก่อน route

---

## เฉลย B4 — Login + สิทธิ์
- `auth.routes.js`, `middlewares/auth.js`, `utils/password.js` ใช้ของต้นแบบได้ทันที
- `user.routes.js` เปลี่ยนแค่บรรทัด role:
```js
const ROLES = ['admin', 'staff', 'borrower'];
```
**จุดที่พลาดบ่อย**: คืน `password_hash` ไปกับข้อมูลผู้ใช้ · ใส่รหัสผ่านไว้ใน payload ของ JWT · บอกว่า "ไม่พบผู้ใช้" แยกกับ "รหัสผิด" (ช่วยให้ผู้ไม่หวังดีเดา username)

---

## เฉลย B5 — `src/routes/equipment.routes.js` และ `category.routes.js`
```js
// อุปกรณ์: ทุก role ดู/ค้นหาได้ · admin เพิ่ม/แก้/ลบ พร้อมรูปภาพ
const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { body, param, query } = require('express-validator');

const pool = require('../db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { success, paginate } = require('../utils/response');
const { authorize } = require('../middlewares/auth');
const { upload, UPLOAD_DIR } = require('../middlewares/upload');
const validate = require('../middlewares/validate');

const STATUSES = ['available', 'borrowed', 'maintenance'];
const idParam = param('id').isInt({ min: 1 }).withMessage('id ต้องเป็นตัวเลข');
const rules = [
  body('code').trim().matches(/^[A-Z0-9-]{3,30}$/).withMessage('รหัสใช้ A-Z, 0-9, - ความยาว 3-30 ตัว'),
  body('name').trim().isLength({ min: 2, max: 150 }).withMessage('ชื่ออุปกรณ์ต้องมี 2-150 ตัวอักษร'),
  body('category_id').isInt({ min: 1 }).withMessage('กรุณาเลือกหมวดหมู่'),
  body('status').optional().isIn(STATUSES).withMessage('สถานะไม่ถูกต้อง')
];
const imageUrl = (name) => (name ? `/uploads/${name}` : null);

/**
 * GET /api/equipment — รายการอุปกรณ์
 * query: search? (รหัส/ชื่อ), category_id?, status?, page?, limit?
 * 200: { items, total, page, limit }
 */
router.get(
  '/',
  query('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage('สถานะไม่ถูกต้อง'),
  validate,
  asyncHandler(async (req, res) => {
    const { page, limit, offset } = paginate(req.query);
    const where = [];
    const params = [];
    if (req.query.search) {
      where.push('(e.code LIKE ? OR e.name LIKE ?)');
      params.push(`%${req.query.search}%`, `%${req.query.search}%`);
    }
    if (req.query.category_id) { where.push('e.category_id = ?'); params.push(req.query.category_id); }
    if (req.query.status) { where.push('e.status = ?'); params.push(req.query.status); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM equipment e ${whereSql}`, params);
    const [rows] = await pool.query(
      `SELECT e.id, e.code, e.name, e.status, e.category_id, c.name AS category_name, e.image_name
         FROM equipment e JOIN categories c ON c.id = e.category_id
         ${whereSql} ORDER BY e.code LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const items = rows.map((r) => ({ ...r, image_url: imageUrl(r.image_name) }));
    success(res, { items, total, page, limit }, 'ดึงข้อมูลสำเร็จ');
  })
);

/** GET /api/equipment/:id — อุปกรณ์ 1 รายการ · 404 ถ้าไม่พบ */
router.get('/:id', idParam, validate, asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM equipment WHERE id = ?', [req.params.id]);
  if (!rows[0]) throw new AppError(404, 'ไม่พบอุปกรณ์');
  success(res, { ...rows[0], image_url: imageUrl(rows[0].image_name) }, 'ดึงข้อมูลสำเร็จ');
}));

/**
 * POST /api/equipment — เพิ่มอุปกรณ์ (admin)
 * multipart: code, name, category_id, status?, image? (jpg/png ≤ 5MB)
 * 201 · 400 · 409 รหัสซ้ำ
 */
router.post('/', authorize('admin'), upload.single('image'), rules, validate, asyncHandler(async (req, res) => {
  const { code, name, category_id: categoryId, status = 'available' } = req.body;
  const [result] = await pool.query(
    'INSERT INTO equipment (code, name, category_id, status, image_name) VALUES (?, ?, ?, ?, ?)',
    [code, name, categoryId, status, req.file ? req.file.filename : null]
  );
  success(res, { id: result.insertId }, 'บันทึกข้อมูลสำเร็จ', 201);
}));

/**
 * PUT /api/equipment/:id — แก้ไขอุปกรณ์ (admin) · ส่งรูปใหม่ = แทนที่รูปเดิม
 * path: id · multipart: code, name, category_id, status?, image?
 */
router.put('/:id', authorize('admin'), upload.single('image'), idParam, rules, validate, asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT image_name FROM equipment WHERE id = ?', [req.params.id]);
  if (!rows[0]) throw new AppError(404, 'ไม่พบอุปกรณ์');
  const { code, name, category_id: categoryId, status = 'available' } = req.body;
  const imageName = req.file ? req.file.filename : rows[0].image_name;
  await pool.query(
    'UPDATE equipment SET code = ?, name = ?, category_id = ?, status = ?, image_name = ? WHERE id = ?',
    [code, name, categoryId, status, imageName, req.params.id]
  );
  if (req.file && rows[0].image_name) fs.unlink(path.join(UPLOAD_DIR, rows[0].image_name), () => {});
  success(res, null, 'แก้ไขข้อมูลสำเร็จ');
}));

/** DELETE /api/equipment/:id — ลบอุปกรณ์ (admin) · 409 ถ้ามีประวัติการยืม */
router.delete('/:id', authorize('admin'), idParam, validate, asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT image_name FROM equipment WHERE id = ?', [req.params.id]);
  if (!rows[0]) throw new AppError(404, 'ไม่พบอุปกรณ์');
  try {
    await pool.query('DELETE FROM equipment WHERE id = ?', [req.params.id]);
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') throw new AppError(409, 'ลบไม่ได้ เพราะมีประวัติการยืมอุปกรณ์นี้');
    throw err;
  }
  if (rows[0].image_name) fs.unlink(path.join(UPLOAD_DIR, rows[0].image_name), () => {});
  success(res, null, 'ลบข้อมูลสำเร็จ');
}));

module.exports = router;
```
```js
const router = require('express').Router();
const { body } = require('express-validator');
const pool = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');
const { authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');

/** GET /api/categories — หมวดอุปกรณ์ทั้งหมด (ทุก role) */
router.get('/', asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT id, name FROM categories ORDER BY name');
  success(res, rows, 'ดึงข้อมูลสำเร็จ');
}));

/** POST /api/categories — เพิ่มหมวด (admin) · body: { name } */
router.post('/', authorize('admin'),
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('ชื่อหมวดต้องมี 2-100 ตัวอักษร'),
  validate,
  asyncHandler(async (req, res) => {
    const [result] = await pool.query('INSERT INTO categories (name) VALUES (?)', [req.body.name]);
    success(res, { id: result.insertId }, 'บันทึกข้อมูลสำเร็จ', 201);
  }));

module.exports = router;
```
**จุดที่พลาดบ่อย**: วาง `upload.single('image')` ไว้หลัง validator (validator ไม่เห็น `req.body` จาก multipart) · แก้รูปแล้วไม่ลบไฟล์เก่า · ลืม `authorize('admin')`

---

## เฉลย B6 — `src/utils/date.js`, `src/routes/loan.routes.js`, `dashboard.routes.js`
```js
// ตรวจช่วงวันที่ยืม-คืน: รูปแบบ YYYY-MM-DD, คืนไม่ก่อนวันยืม, ยืมได้ไม่เกิน maxDays วัน
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? null : d;
}

function loanRangeError(borrowDate, dueDate, maxDays = 30) {
  const start = parseDate(borrowDate);
  const end = parseDate(dueDate);
  if (!start || !end) return 'วันที่ต้องอยู่ในรูปแบบ YYYY-MM-DD';
  if (end < start) return 'วันคืนต้องไม่ก่อนวันยืม';
  if ((end - start) / MS_PER_DAY > maxDays) return `ยืมได้ไม่เกิน ${maxDays} วัน`;
  return null;
}

module.exports = { parseDate, loanRangeError };
```
```js
// การยืม-คืน: borrower ขอยืม (แนบไฟล์ได้) → staff/admin อนุมัติหรือปฏิเสธ → staff/admin รับคืน
// สิทธิ์การเห็น: borrower = คำขอของตัวเอง · staff, admin = ทั้งหมด
const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const { body, param, query } = require('express-validator');

const pool = require('../db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { success, paginate } = require('../utils/response');
const { loanRangeError } = require('../utils/date');
const { authorize } = require('../middlewares/auth');
const { upload, originalName, UPLOAD_DIR } = require('../middlewares/upload');
const validate = require('../middlewares/validate');

const STATUSES = ['pending', 'approved', 'rejected', 'returned'];
const idParam = param('id').isInt({ min: 1 }).withMessage('id ต้องเป็นตัวเลข');
const loanRules = [
  body('equipment_id').isInt({ min: 1 }).withMessage('กรุณาเลือกอุปกรณ์'),
  body('purpose').trim().isLength({ min: 10, max: 255 }).withMessage('วัตถุประสงค์ต้องมี 10-255 ตัวอักษร'),
  body('due_date').custom((due, { req }) => {
    const error = loanRangeError(req.body.borrow_date, due);
    if (error) throw new Error(error);
    return true;
  })
];

// ดึงคำขอ + ตรวจสิทธิ์การเห็น
async function findLoanFor(user, id) {
  const [rows] = await pool.query('SELECT * FROM loans WHERE id = ?', [id]);
  const loan = rows[0];
  if (!loan) throw new AppError(404, 'ไม่พบคำขอยืม');
  if (user.role === 'borrower' && loan.borrower_id !== user.id) throw new AppError(403, 'ไม่มีสิทธิ์เข้าถึงคำขอนี้');
  return loan;
}

// แก้/ลบได้: เจ้าของตอน pending หรือ admin
function assertCanModify(user, loan) {
  if (user.role === 'admin') return;
  if (user.role !== 'borrower' || loan.borrower_id !== user.id) throw new AppError(403, 'ไม่มีสิทธิ์แก้ไขคำขอนี้');
  if (loan.status !== 'pending') throw new AppError(400, 'แก้ไขไม่ได้ เพราะคำขอถูกดำเนินการแล้ว');
}

async function saveAttachment(loanId, file) {
  await pool.query(
    'INSERT INTO loan_attachments (loan_id, original_name, stored_name, mime_type, size_bytes) VALUES (?, ?, ?, ?, ?)',
    [loanId, originalName(file), file.filename, file.mimetype, file.size]
  );
}

async function removeAttachments(loanId) {
  const [files] = await pool.query('SELECT stored_name FROM loan_attachments WHERE loan_id = ?', [loanId]);
  files.forEach((f) => fs.unlink(path.join(UPLOAD_DIR, f.stored_name), () => {}));
  await pool.query('DELETE FROM loan_attachments WHERE loan_id = ?', [loanId]);
}

/**
 * GET /api/loans — รายการคำขอตามสิทธิ์
 * query: search? (ชื่ออุปกรณ์/วัตถุประสงค์), status?, page?, limit?
 * 200: { items, total, page, limit }
 */
router.get(
  '/',
  query('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage('สถานะไม่ถูกต้อง'),
  validate,
  asyncHandler(async (req, res) => {
    const { page, limit, offset } = paginate(req.query);
    const where = [];
    const params = [];
    if (req.user.role === 'borrower') { where.push('l.borrower_id = ?'); params.push(req.user.id); }
    if (req.query.search) {
      where.push('(e.name LIKE ? OR l.purpose LIKE ?)');
      params.push(`%${req.query.search}%`, `%${req.query.search}%`);
    }
    if (req.query.status) { where.push('l.status = ?'); params.push(req.query.status); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const from = 'FROM loans l JOIN equipment e ON e.id = l.equipment_id JOIN users b ON b.id = l.borrower_id LEFT JOIN users a ON a.id = l.approver_id';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total ${from} ${whereSql}`, params);
    const [items] = await pool.query(
      `SELECT l.id, l.status, l.purpose, l.borrow_date, l.due_date, l.returned_at, l.created_at,
              l.equipment_id, e.code AS equipment_code, e.name AS equipment_name,
              l.borrower_id, b.full_name AS borrower_name, a.full_name AS approver_name,
              (SELECT COUNT(*) FROM loan_attachments t WHERE t.loan_id = l.id) AS attachment_count
         ${from} ${whereSql} ORDER BY l.id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    success(res, { items, total, page, limit }, 'ดึงข้อมูลสำเร็จ');
  })
);

/** GET /api/loans/:id — รายละเอียด + ไฟล์แนบ · 403 ไม่ใช่ของตัวเอง · 404 ไม่พบ */
router.get('/:id', idParam, validate, asyncHandler(async (req, res) => {
  const loan = await findLoanFor(req.user, req.params.id);
  const [attachments] = await pool.query(
    "SELECT id, original_name, mime_type, size_bytes, CONCAT('/uploads/', stored_name) AS url FROM loan_attachments WHERE loan_id = ?",
    [loan.id]
  );
  success(res, { ...loan, attachments }, 'ดึงข้อมูลสำเร็จ');
}));

/**
 * POST /api/loans — ขอยืม (borrower)
 * multipart: equipment_id, purpose, borrow_date (YYYY-MM-DD), due_date, file? (jpg/png/pdf ≤ 5MB)
 * 201 · 400 ข้อมูลผิด · 409 อุปกรณ์ไม่ว่าง
 */
router.post('/', authorize('borrower'), upload.single('file'), loanRules, validate, asyncHandler(async (req, res) => {
  const { equipment_id: equipmentId, purpose, borrow_date: borrowDate, due_date: dueDate } = req.body;
  const [eq] = await pool.query('SELECT status FROM equipment WHERE id = ?', [equipmentId]);
  if (!eq[0]) throw new AppError(404, 'ไม่พบอุปกรณ์');
  if (eq[0].status !== 'available') throw new AppError(409, 'อุปกรณ์นี้ไม่ว่างให้ยืม');
  const [result] = await pool.query(
    'INSERT INTO loans (equipment_id, borrower_id, purpose, borrow_date, due_date) VALUES (?, ?, ?, ?, ?)',
    [equipmentId, req.user.id, purpose, borrowDate, dueDate]
  );
  if (req.file) await saveAttachment(result.insertId, req.file);
  success(res, { id: result.insertId }, 'บันทึกข้อมูลสำเร็จ', 201);
}));

/**
 * PUT /api/loans/:id — แก้ไขคำขอ (เจ้าของตอน pending / admin) · ส่ง file = แทนที่ไฟล์แนบเดิม
 * path: id · multipart: equipment_id, purpose, borrow_date, due_date, file?
 */
router.put('/:id', upload.single('file'), idParam, loanRules, validate, asyncHandler(async (req, res) => {
  const loan = await findLoanFor(req.user, req.params.id);
  assertCanModify(req.user, loan);
  const { equipment_id: equipmentId, purpose, borrow_date: borrowDate, due_date: dueDate } = req.body;
  await pool.query(
    'UPDATE loans SET equipment_id = ?, purpose = ?, borrow_date = ?, due_date = ? WHERE id = ?',
    [equipmentId, purpose, borrowDate, dueDate, loan.id]
  );
  if (req.file) {
    await removeAttachments(loan.id);
    await saveAttachment(loan.id, req.file);
  }
  success(res, null, 'แก้ไขข้อมูลสำเร็จ');
}));

/**
 * PATCH /api/loans/:id/approve — อนุมัติ (staff, admin) · เฉพาะ pending · อุปกรณ์ต้องว่าง
 * 200 · 400 สถานะไม่ใช่ pending · 409 อุปกรณ์ถูกยืมไปแล้ว
 */
router.patch('/:id/approve', authorize('staff', 'admin'), idParam, validate, asyncHandler(async (req, res) => {
  const loan = await findLoanFor(req.user, req.params.id);
  if (loan.status !== 'pending') throw new AppError(400, 'อนุมัติได้เฉพาะคำขอที่รอดำเนินการ');
  // เปลี่ยนสถานะอุปกรณ์แบบมีเงื่อนไข: ถ้ามีคนอนุมัติตัดหน้าไปแล้ว affectedRows จะเป็น 0
  const [eq] = await pool.query("UPDATE equipment SET status = 'borrowed' WHERE id = ? AND status = 'available'", [loan.equipment_id]);
  if (eq.affectedRows === 0) throw new AppError(409, 'อุปกรณ์ถูกยืมหรือซ่อมอยู่ อนุมัติไม่ได้');
  await pool.query("UPDATE loans SET status = 'approved', approver_id = ? WHERE id = ?", [req.user.id, loan.id]);
  success(res, null, 'อนุมัติสำเร็จ');
}));

/** PATCH /api/loans/:id/reject — ปฏิเสธ (staff, admin) · เฉพาะ pending */
router.patch('/:id/reject', authorize('staff', 'admin'), idParam, validate, asyncHandler(async (req, res) => {
  const loan = await findLoanFor(req.user, req.params.id);
  if (loan.status !== 'pending') throw new AppError(400, 'ปฏิเสธได้เฉพาะคำขอที่รอดำเนินการ');
  await pool.query("UPDATE loans SET status = 'rejected', approver_id = ? WHERE id = ?", [req.user.id, loan.id]);
  success(res, null, 'ปฏิเสธคำขอแล้ว');
}));

/** PATCH /api/loans/:id/return — รับคืน (staff, admin) · เฉพาะ approved → อุปกรณ์กลับเป็น available */
router.patch('/:id/return', authorize('staff', 'admin'), idParam, validate, asyncHandler(async (req, res) => {
  const loan = await findLoanFor(req.user, req.params.id);
  if (loan.status !== 'approved') throw new AppError(400, 'รับคืนได้เฉพาะรายการที่อนุมัติแล้ว');
  await pool.query("UPDATE loans SET status = 'returned', returned_at = NOW() WHERE id = ?", [loan.id]);
  await pool.query("UPDATE equipment SET status = 'available' WHERE id = ?", [loan.equipment_id]);
  success(res, null, 'รับคืนสำเร็จ');
}));

/** DELETE /api/loans/:id — ยกเลิก/ลบคำขอ (เจ้าของตอน pending / admin) */
router.delete('/:id', idParam, validate, asyncHandler(async (req, res) => {
  const loan = await findLoanFor(req.user, req.params.id);
  assertCanModify(req.user, loan);
  await removeAttachments(loan.id);
  await pool.query('DELETE FROM loans WHERE id = ?', [loan.id]);
  success(res, null, 'ลบข้อมูลสำเร็จ');
}));

/** POST /api/loans/:id/attachments — แนบไฟล์เพิ่ม (เจ้าของตอน pending / admin) · multipart: file */
router.post('/:id/attachments', upload.single('file'), idParam, validate, asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(400, 'กรุณาเลือกไฟล์');
  const loan = await findLoanFor(req.user, req.params.id);
  assertCanModify(req.user, loan);
  await saveAttachment(loan.id, req.file);
  success(res, null, 'อัปโหลดไฟล์สำเร็จ', 201);
}));

module.exports = router;
```
```js
// สถิติสำหรับ Dashboard (admin, staff)
const router = require('express').Router();
const pool = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');

/** GET /api/dashboard/stats — { loans: {pending, approved, rejected, returned}, equipment: {...}, overdue, topEquipment } */
router.get('/stats', asyncHandler(async (req, res) => {
  const [loanRows] = await pool.query('SELECT status, COUNT(*) AS count FROM loans GROUP BY status');
  const loans = { pending: 0, approved: 0, rejected: 0, returned: 0 };
  loanRows.forEach((r) => { loans[r.status] = r.count; });

  const [eqRows] = await pool.query('SELECT status, COUNT(*) AS count FROM equipment GROUP BY status');
  const equipment = { available: 0, borrowed: 0, maintenance: 0 };
  eqRows.forEach((r) => { equipment[r.status] = r.count; });

  const [[{ overdue }]] = await pool.query(
    "SELECT COUNT(*) AS overdue FROM loans WHERE status = 'approved' AND due_date < CURDATE()"
  );
  const [topEquipment] = await pool.query(
    `SELECT e.name, COUNT(l.id) AS count FROM equipment e JOIN loans l ON l.equipment_id = e.id
      GROUP BY e.id, e.name ORDER BY count DESC LIMIT 5`
  );
  success(res, { loans, equipment, overdue, topEquipment }, 'ดึงข้อมูลสำเร็จ');
}));

module.exports = router;
```
**ทำไมอนุมัติใช้ `UPDATE ... WHERE status = 'available'`** (ตอบกรรมการได้): ถ้ามี 2 คำขอยืมอุปกรณ์ชิ้นเดียวกัน แล้วเจ้าหน้าที่ 2 คนกดอนุมัติพร้อมกัน คำสั่งนี้ทำงานแบบ atomic — คนแรกเปลี่ยนสถานะสำเร็จ (affectedRows = 1) คนที่สองได้ affectedRows = 0 จึงตอบ 409 ไม่มีทางยืมซ้อนกัน

**จุดที่พลาดบ่อย**
- ไม่กรอง `borrower_id` ใน `GET /` → ผู้ยืมเห็นคำขอของทุกคน (ผิดเรื่องสิทธิ์)
- เช็กสถานะอุปกรณ์ด้วย SELECT แล้วค่อย UPDATE แยกกัน → มีช่องให้อนุมัติซ้อน
- รับคืนแล้วลืมเปลี่ยนอุปกรณ์กลับเป็น `available`
- ใช้ `new Date('2026-02-30')` ตรวจวันที่ → JavaScript ปัดเป็นวันที่ 2 มี.ค. ให้เอง (ต้องเทียบกลับว่า `toISOString()` ตรงกับค่าที่ส่งมา)

---

## เฉลย B7 — Test + Dockerfile
`test/unit/date.test.js`
```js
// Unit Test: ฟังก์ชันตรวจช่วงวันยืม-คืน
const { loanRangeError } = require('../../src/utils/date');

describe('loanRangeError', () => {
  test('UT-101: ช่วงวันที่ถูกต้องคืนค่า null', () => {
    expect(loanRangeError('2026-12-10', '2026-12-15')).toBeNull();
  });
  test('UT-102: วันคืนก่อนวันยืมต้องผิด', () => {
    expect(loanRangeError('2026-12-10', '2026-12-09')).toBe('วันคืนต้องไม่ก่อนวันยืม');
  });
  test('UT-103: ยืมเกิน 30 วันต้องผิด', () => {
    expect(loanRangeError('2026-12-01', '2027-01-15')).toBe('ยืมได้ไม่เกิน 30 วัน');
  });
  test('UT-104: รูปแบบวันที่ผิด/วันที่ไม่มีจริงต้องผิด', () => {
    expect(loanRangeError('10/12/2026', '2026-12-15')).toMatch('YYYY-MM-DD');
    expect(loanRangeError('2026-02-30', '2026-03-01')).toMatch('YYYY-MM-DD');
  });
});
```
`test/integration/loan.test.js`
```js
// Integration Test: ขั้นตอนยืม → อนุมัติ → คืน กับฐานข้อมูลจริง (ข้อมูลตัวอย่างจาก db/schema.sql)
const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/db');

const login = async (username) =>
  (await request(app).post('/api/auth/login').send({ username, password: '12345678' })).body.data.token;
const auth = (token) => ({ Authorization: `Bearer ${token}` });

afterAll(() => pool.end());

test('IT-101: ไม่ส่ง token ได้ 401', async () => {
  expect((await request(app).get('/api/loans')).status).toBe(401);
});

test('IT-102: วันคืนก่อนวันยืมได้ 400', async () => {
  const token = await login('borrower1');
  const res = await request(app).post('/api/loans').set(auth(token))
    .field('equipment_id', '1').field('purpose', 'ใช้สอนวิชาเครือข่าย')
    .field('borrow_date', '2026-12-10').field('due_date', '2026-12-01');
  expect(res.status).toBe(400);
});

test('IT-103: ยืม → อนุมัติ → คืน อุปกรณ์เปลี่ยนสถานะถูกต้อง', async () => {
  const borrower = await login('borrower1');
  const staff = await login('staff1');

  const created = await request(app).post('/api/loans').set(auth(borrower))
    .field('equipment_id', '1').field('purpose', 'ใช้สอนวิชาเครือข่ายคอมพิวเตอร์')
    .field('borrow_date', '2026-12-10').field('due_date', '2026-12-12')
    .attach('file', Buffer.from('%PDF-1.4'), { filename: 'บันทึกขอยืม.pdf', contentType: 'application/pdf' });
  expect(created.status).toBe(201);
  const id = created.body.data.id;

  expect((await request(app).patch(`/api/loans/${id}/approve`).set(auth(borrower))).status).toBe(403);
  expect((await request(app).patch(`/api/loans/${id}/approve`).set(auth(staff))).status).toBe(200);
  const eq1 = await request(app).get('/api/equipment/1').set(auth(staff));
  expect(eq1.body.data.status).toBe('borrowed');

  expect((await request(app).patch(`/api/loans/${id}/return`).set(auth(staff))).status).toBe(200);
  const eq2 = await request(app).get('/api/equipment/1').set(auth(staff));
  expect(eq2.body.data.status).toBe('available');
});
```
Dockerfile ใช้ของต้นแบบ ([02 §8.1](../02-server-devops.md#81-backenddockerfile--multi-stage-มี-2-target-test-และ-prod)) ได้ทันที
```bash
docker run -d --name t-db -e MARIADB_ROOT_PASSWORD=test -e MARIADB_DATABASE=loan_test \
  -v $PWD/db/schema.sql:/docker-entrypoint-initdb.d/01.sql:ro -p 3306:3306 mariadb:11
DB_HOST=127.0.0.1 DB_USER=root DB_PASSWORD=test DB_NAME=loan_test JWT_SECRET=t npm test
```
**จุดที่พลาดบ่อย**: integration test รันซ้ำแล้วล้มเพราะอุปกรณ์ค้างสถานะ borrowed (test IT-103 คืนของให้เสมอ จึงรันซ้ำได้) · ลืม `pool.end()` → Jest ไม่จบ

---

## เฉลย B8 — Mosquitto
`mosquitto/config/mosquitto.conf` (ใช้แบบเดียวกับ [03 §1.2](../03-iot.md#12-mosquittoconfigmosquittoconf)) · `mosquitto/config/acl`:
```conf
user esp32-07
topic write team07/env/#
topic write team07/state/#
topic read  team07/cmd/#

user nodered
topic readwrite team07/#

user viewer
topic read team07/#
```
```bash
docker run --rm -v /opt/iot/mosquitto/config:/mosquitto/config eclipse-mosquitto:2 sh -c '
  touch /mosquitto/config/passwd &&
  mosquitto_passwd -b /mosquitto/config/passwd esp32-07 "Esp07@2569" &&
  mosquitto_passwd -b /mosquitto/config/passwd nodered  "Nr07@2569" &&
  mosquitto_passwd -b /mosquitto/config/passwd viewer   "View07@2569"'
sudo chmod 0700 /opt/iot/mosquitto/config/passwd /opt/iot/mosquitto/config/acl
cd /opt/iot && docker compose up -d
docker exec mosquitto mosquitto_sub -h localhost -u viewer -P 'View07@2569' -t 'team07/#' -v
```
**จุดที่พลาดบ่อย**: เขียน comment ท้ายบรรทัดใน mosquitto.conf (ไม่รองรับ) · ชื่อ user ใน acl ไม่ตรงกับ passwd (`esp32-07` vs `esp32_07`) · ACL guest ฝั่ง Router ไม่เปิด 1883 ให้ ESP32

---

## เฉลย B9 — ESP32 (ต่างจากคู่มือที่ GPIO 26, ส่งทุก 3 วินาที, มี rssi, topic ใหม่)
```cpp
#include <WiFi.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BME280.h>

const char* WIFI_SSID = "TEAM07-GUEST";
const char* WIFI_PASS = "guest@2569";
const char* MQTT_HOST = "172.16.110.12";
const uint16_t MQTT_PORT = 1883;
const char* MQTT_USER = "esp32-07";
const char* MQTT_PASS = "Esp07@2569";
const char* DEVICE_ID = "esp32-07";

const char* TOPIC_ENV   = "team07/env/bme280";
const char* TOPIC_CMD   = "team07/cmd/fan";
const char* TOPIC_STATE = "team07/state/fan";

#define FAN_PIN 26            // ใช้ LED แทนพัดลม
#define PUBLISH_MS 3000

WiFiClient wifiClient;
PubSubClient mqtt(wifiClient);
Adafruit_BME280 bme;
unsigned long lastPublish = 0;

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) { delay(500); Serial.print("."); }
  Serial.printf("\nWiFi OK %s\n", WiFi.localIP().toString().c_str());
}

void onMessage(char* topic, byte* payload, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  msg.trim();
  msg.toUpperCase();
  if (String(topic) == TOPIC_CMD) {
    bool on = (msg == "ON");
    digitalWrite(FAN_PIN, on ? HIGH : LOW);
    mqtt.publish(TOPIC_STATE, on ? "ON" : "OFF", true);   // retained
  }
}

void connectMQTT() {
  while (!mqtt.connected()) {
    if (mqtt.connect(DEVICE_ID, MQTT_USER, MQTT_PASS)) {
      mqtt.subscribe(TOPIC_CMD);
    } else {
      Serial.printf("MQTT failed rc=%d\n", mqtt.state());
      delay(3000);
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(FAN_PIN, OUTPUT);
  Wire.begin(21, 22);
  if (!bme.begin(0x76) && !bme.begin(0x77)) Serial.println("BME280 not found!");
  connectWiFi();
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(onMessage);
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWiFi();
  if (!mqtt.connected()) connectMQTT();
  mqtt.loop();
  if (millis() - lastPublish >= PUBLISH_MS) {
    lastPublish = millis();
    char json[160];
    snprintf(json, sizeof(json),
             "{\"device\":\"%s\",\"temp\":%.2f,\"hum\":%.2f,\"pres\":%.2f,\"rssi\":%d}",
             DEVICE_ID, bme.readTemperature(), bme.readHumidity(),
             bme.readPressure() / 100.0F, WiFi.RSSI());
    mqtt.publish(TOPIC_ENV, json);
    Serial.println(json);
  }
}
```
**จุดที่พลาดบ่อย**: ใช้ `delay(3000)` ใน `loop()` แทนการเช็ก `millis()` → `mqtt.loop()` ถูกเรียกช้า รับคำสั่งช้า/หลุด · `rssi` ใช้ `%.2f` (เป็น int ต้องใช้ `%d`) · ต่อ GPIO 26 ผิดขา

---

## เฉลย B10 — Node-RED
**Flow 1: บันทึกลง DB**
`[mqtt in: team07/env/bme280 (parsed JSON), user nodered]` → `[function: to SQL]` → `[mysql: loan_db]` → `[debug]`
```js
// function: to SQL
const d = msg.payload;
if (typeof d !== "object" || d.temp === undefined) return null;
msg.topic = "INSERT INTO env_logs (device_id, temperature, humidity, pressure, rssi) VALUES (?, ?, ?, ?, ?)";
msg.payload = [d.device, d.temp, d.hum ?? null, d.pres, d.rssi ?? null];
return msg;
```
**Flow 2: Dashboard** (ui-page path `/env`, group "สภาพแวดล้อม")
`[mqtt in env]` → `[change: payload = payload.temp, topic = "อุณหภูมิ"]` → `[ui-gauge 0–50 °C]` + `[ui-chart line]`
`[mqtt in env]` → `[change: payload = payload.hum]` → `[ui-gauge 0–100 %]`
`[mqtt in env]` → `[change: payload = payload.rssi]` → `[ui-text label "RSSI (dBm)"]`

**Flow 3: พัดลม + แจ้งเตือนเมื่อ ESP32 ตอบสนอง**
`[ui-switch พัดลม (on=ON, off=OFF, decouple)]` → `[mqtt out: team07/cmd/fan]`
`[mqtt in: team07/state/fan]` → `[change: payload = "✅ พัดลม: " & payload (JSONata)]` → `[ui-notification]` (และส่งเข้า ui-switch ให้สถานะตรง)

**Flow 4: เปิดพัดลมอัตโนมัติเมื่อร้อน (ส่งครั้งเดียวตอนเปลี่ยนสถานะ)**
`[mqtt in env]` → `[function: hot?]` → `[filter (rbe): block unless value changes]` → `[switch: payload == true]` → `[change: payload = "ON"]` → `[mqtt out: team07/cmd/fan]`
                                                                                                            └→ `[change: payload = "🔥 อุณหภูมิสูง เปิดพัดลมอัตโนมัติ"]` → `[ui-notification]`
```js
// function: hot?
msg.payload = msg.payload.temp > 33;   // true = ร้อน, false = ปกติ
return msg;
```
> node **filter** (ชื่อเดิม rbe) โหมด "block unless value changes" ปล่อยข้อความผ่านเฉพาะตอนค่าเปลี่ยน false → true จึงไม่ส่งคำสั่งซ้ำทุก 3 วินาที

**จุดที่พลาดบ่อย**: mysql config node ใช้ id/ชื่อที่ซ้ำกับ host · ลืมติดตั้ง `node-red-node-mysql` / `@flowfuse/node-red-dashboard` ในช่วงมีเน็ต · ส่งคำสั่ง ON ทุกครั้งที่มีค่าเข้ามา (ไม่มี filter)

---

## เฉลย B11 — `src/routes/env.routes.js`
```js
// ข้อมูลสภาพแวดล้อมจาก ESP32 — ตาราง env_logs เขียนโดย Node-RED · mount ที่ /api/env
const router = require('express').Router();
const pool = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { success, paginate } = require('../utils/response');

/** GET /api/env/latest — ค่าล่าสุด 1 รายการ */
router.get('/latest', asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM env_logs ORDER BY recorded_at DESC, id DESC LIMIT 1');
  success(res, rows[0] || null, 'ดึงข้อมูลสำเร็จ');
}));

/** GET /api/env/history?limit=50 — ย้อนหลัง N รายการ เรียงเก่า→ใหม่ (สำหรับกราฟเส้น) */
router.get('/history', asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 500);
  const [rows] = await pool.query('SELECT * FROM env_logs ORDER BY recorded_at DESC, id DESC LIMIT ?', [limit]);
  success(res, rows.reverse(), 'ดึงข้อมูลสำเร็จ');
}));

/** GET /api/env/hourly?hours=24 — ค่าเฉลี่ยรายชั่วโมง (สำหรับกราฟแท่ง) */
router.get('/hourly', asyncHandler(async (req, res) => {
  const hours = Math.min(parseInt(req.query.hours, 10) || 24, 168);
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(recorded_at, '%Y-%m-%d %H:00') AS hour,
            ROUND(AVG(temperature), 2) AS avg_temp,
            ROUND(AVG(humidity), 2) AS avg_hum,
            COUNT(*) AS samples
       FROM env_logs
      WHERE recorded_at >= NOW() - INTERVAL ? HOUR
      GROUP BY hour
      ORDER BY hour`,
    [hours]
  );
  success(res, rows, 'ดึงข้อมูลสำเร็จ');
}));

/** GET /api/env/summary — ค่าต่ำสุด/เฉลี่ย/สูงสุด */
router.get('/summary', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT MIN(temperature) AS min_temp, ROUND(AVG(temperature), 2) AS avg_temp, MAX(temperature) AS max_temp,
            MIN(humidity) AS min_hum, ROUND(AVG(humidity), 2) AS avg_hum, MAX(humidity) AS max_hum,
            COUNT(*) AS total
       FROM env_logs`
  );
  success(res, rows[0], 'ดึงข้อมูลสำเร็จ');
}));

/** GET /api/env?page=1&limit=10 — ตารางแบ่งหน้า */
router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, offset } = paginate(req.query);
  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM env_logs');
  const [items] = await pool.query(
    'SELECT * FROM env_logs ORDER BY recorded_at DESC, id DESC LIMIT ? OFFSET ?',
    [limit, offset]
  );
  success(res, { items, total, page, limit }, 'ดึงข้อมูลสำเร็จ');
}));

module.exports = router;
```
`decimalNumbers: true` ใน `db.js` ทำให้ `temperature` เป็น number · ส่งตัวอย่างนี้ให้ C:
```json
GET /api/env/latest → { "status": "success", "message": "ดึงข้อมูลสำเร็จ",
  "data": { "id": 120, "device_id": "esp32-07", "temperature": 29.84, "humidity": 61.2, "pressure": 1008.4, "rssi": -58, "recorded_at": "2026-12-09T03:15:00.000Z" } }
```
