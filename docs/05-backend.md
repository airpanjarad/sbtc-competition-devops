# 05 — ข้อ 4.5 Backend API ด้วย Node.js + Express (10 คะแนน)

ผู้รับผิดชอบ: **B (Backend)**
โค้ดตัวอย่างที่ **ทดสอบรันแล้ว** อยู่ที่ [`examples/repair-system/backend/`](../examples/repair-system/backend/) — ใช้ซ้อมพิมพ์ตามจนจำโครงได้

| เกณฑ์ 4.5 (ข้อละ 1 คะแนน) | ทำที่ไหน |
|---|---|
| GET พร้อมรับค่า Query / Path Parameter | `GET /api/requests?search=&status=&page=` · `GET /api/requests/:id` (§5) |
| POST รับข้อมูลจาก Body ถูกต้อง | `POST /api/auth/login`, `POST /api/users` (§4, §5) |
| API อัปโหลดไฟล์ | `POST /api/requests` (multipart), `POST /api/requests/:id/attachments`, `PUT /api/attachments/:id` (§6) |
| Login ด้วย JWT ที่ลงนาม (Signing) และใช้ตรวจสิทธิ์ | `jwt.sign()` ใน login + `jwt.verify()` ใน middleware (§4) |
| Exception Handling (ข้อมูลไม่ครบ, ไม่พบข้อมูล) | `express-validator` + `AppError` + `errorHandler` (§3) |
| Response เป็นระบบ `{status, message, data}` | `utils/response.js` (§3) |
| คำอธิบาย API ครบ GET/POST/PUT/PATCH/DELETE (**เขียน Comment**) | comment `/** ... */` เหนือทุก route + README (04 §5) |
| ระบุข้อมูลที่ส่ง query/path/body ชัดเจน | ใน comment ทุก route + ตาราง README |
| โครงสร้างดี ใช้ router + async/await | แยก routes / middlewares / utils (§1) |
| API ปลอดภัย ตรวจสิทธิ์ก่อนเข้าถึง | `authenticate`, `authorize(role)`, ตรวจเจ้าของข้อมูล (§4, §5) |

---

## 1. สร้างโปรเจกต์และโครงสร้างไฟล์

```bash
mkdir backend && cd backend
npm init -y                                         # สร้าง package.json
npm i express cors dotenv jsonwebtoken express-validator multer mysql2   # (ช่วงมีเน็ต!)
npm i -D jest supertest                              # สำหรับ test (07)
mkdir -p src/{routes,middlewares,utils} test/{unit,integration}
```
| แพ็กเกจ | ใช้ทำอะไร |
|---|---|
| `express` | web framework สร้าง API |
| `cors` | อนุญาตให้ frontend คนละโดเมนเรียก API ได้ |
| `dotenv` | อ่านค่าจากไฟล์ `.env` เข้า `process.env` |
| `jsonwebtoken` | สร้าง/ตรวจ JWT |
| `express-validator` | ตรวจข้อมูลที่ส่งเข้ามา |
| `multer` | รับไฟล์อัปโหลด (multipart/form-data) |
| `mysql2` | เชื่อม MariaDB/MySQL แบบ Promise (async/await) |
| `jest`, `supertest` | unit/integration test |

โครงสร้าง (แยกหน้าที่ชัดเจน = ได้คะแนน "โครงสร้างดี อ่านง่าย"):
```
backend/
├── package.json         scripts: start, dev, test
├── .env.example         ตัวอย่างค่า environment (ไฟล์ .env จริงห้าม commit)
├── Dockerfile           multi-stage: test / prod (02 §8.1)
├── src/
│   ├── server.js        เปิดพอร์ต (app.listen)
│   ├── app.js           ประกอบ middleware + routes (export ให้ test ใช้)
│   ├── db.js            connection pool
│   ├── utils/
│   │   ├── response.js      success(), paginate()
│   │   ├── AppError.js      error ที่มี HTTP status
│   │   ├── asyncHandler.js  ส่ง error ของ async ไปยัง errorHandler
│   │   └── password.js      hash/verify รหัสผ่าน (scrypt)
│   ├── middlewares/
│   │   ├── auth.js          authenticate (ตรวจ JWT), authorize (ตรวจ role)
│   │   ├── validate.js      รวมผล express-validator → 400
│   │   ├── upload.js        multer: ชนิดไฟล์, ขนาด, ชื่อไฟล์
│   │   └── error.js         notFound (404), errorHandler (แปลง error → JSON)
│   └── routes/
│       ├── auth.routes.js       /api/auth
│       ├── user.routes.js       /api/users        (admin)
│       ├── category.routes.js   /api/categories
│       ├── request.routes.js    /api/requests
│       ├── attachment.routes.js /api/attachments
│       ├── dashboard.routes.js  /api/dashboard    (admin)
│       └── sensor.routes.js     /api/sensors      (IoT)
└── test/
    ├── unit/password.test.js
    └── integration/api.test.js
```
`package.json` → scripts:
```json
"scripts": {
  "start": "node src/server.js",
  "dev": "node --watch src/server.js",
  "test": "jest --runInBand"
}
```

## 2. เชื่อมฐานข้อมูล — `src/db.js`
```js
const mysql = require('mysql2/promise');
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'app',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'repair_db',
  connectionLimit: 10,
  decimalNumbers: true,   // DECIMAL → number
  charset: 'utf8mb4'      // ภาษาไทย
});
module.exports = pool;
```
- **pool** = เปิด connection ค้างไว้หลายเส้นแล้วหมุนใช้ เร็วกว่าเปิดใหม่ทุก request
- เรียกใช้: `const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id])`
- **ใช้ `?` เสมอ ห้ามต่อ string** → กัน SQL Injection (ตอบกรรมการได้)

รัน DB บนเครื่อง dev ด้วย compose ใน [02 §8.3](02-server-devops.md#8-ข้อ-25-dockerfile--docker-compose-หลาย-service-2-คะแนน) แล้วสร้าง `.env` จาก `.env.example`:
```bash
cp .env.example .env
npm run dev          # API listening on port 7000
curl http://localhost:7000/api/health
```

### 2.3 รหัสผ่าน — `src/utils/password.js`
ใช้ `crypto.scryptSync` ที่มีใน Node อยู่แล้ว (ไม่ต้องลง bcrypt) เก็บในรูป `scrypt$<salt>$<hash>` — seed ใน `schema.sql` สร้างด้วยวิธีเดียวกัน (รหัส `12345678`)

## 3. Response มาตรฐาน + Exception Handling

**`src/utils/response.js`** — ทุก API ตอบรูปแบบเดียวกัน
```js
function success(res, data = null, message = 'ดำเนินการสำเร็จ', statusCode = 200) {
  return res.status(statusCode).json({ status: 'success', message, data });
}
```
**`src/utils/AppError.js`** + **`asyncHandler.js`** — โยน error พร้อม status ได้จากทุกที่
```js
class AppError extends Error {
  constructor(statusCode, message, errors) { super(message); this.statusCode = statusCode; this.errors = errors; }
}
// asyncHandler: ถ้า async function throw → ส่งต่อให้ errorHandler อัตโนมัติ
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
```
**`src/middlewares/validate.js`** — ตรวจข้อมูลไม่ครบ/ผิดรูปแบบ → 400
```js
const result = validationResult(req);
if (result.isEmpty()) return next();
next(new AppError(400, 'ข้อมูลไม่ถูกต้อง', result.array().map(e => ({ field: e.path, message: e.msg }))));
```
**`src/middlewares/error.js`** — แปลงทุก error เป็น JSON ที่เดียว
| กรณี | Status | ข้อความ |
|---|---|---|
| `AppError` ที่เราโยนเอง | ตามที่กำหนด (400/401/403/404) | ตามที่กำหนด |
| ไฟล์ใหญ่เกิน (`MulterError LIMIT_FILE_SIZE`) | 413 | ไฟล์ใหญ่เกิน 5 MB |
| ข้อมูลซ้ำ (`ER_DUP_ENTRY`) | 409 | ข้อมูลซ้ำกับที่มีอยู่ในระบบ |
| FK ไม่มีอยู่จริง (`ER_NO_REFERENCED_ROW_2`) | 400 | ข้อมูลอ้างอิงไม่ถูกต้อง |
| JSON เสีย | 400 | รูปแบบ JSON ไม่ถูกต้อง |
| อื่น ๆ | 500 | เกิดข้อผิดพลาดภายในระบบ (log รายละเอียดไว้ฝั่ง server ไม่ส่งให้ผู้ใช้) |

และถ้า request ล้มแต่ไฟล์ถูกอัปโหลดไปแล้ว → ลบไฟล์ทิ้ง (`fs.unlink(req.file.path)`)

## 4. Login ด้วย JWT + ตรวจสิทธิ์

**Login — `src/routes/auth.routes.js`**
```js
router.post('/login',
  body('username').trim().notEmpty().withMessage('กรุณากรอกชื่อผู้ใช้'),
  body('password').notEmpty().withMessage('กรุณากรอกรหัสผ่าน'),
  validate,
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [req.body.username]);
    const user = rows[0];
    if (!user || !verifyPassword(req.body.password, user.password_hash)) {
      throw new AppError(401, 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');   // ไม่บอกว่าผิดที่ user หรือ password
    }
    const profile = { id: user.id, username: user.username, full_name: user.full_name, role: user.role };
    const token = jwt.sign(profile, process.env.JWT_SECRET, { expiresIn: '8h' });   // ← Signing
    success(res, { token, user: profile }, 'เข้าสู่ระบบสำเร็จ');
  }));
```
**JWT คืออะไร (ตอบกรรมการ)**: ข้อความ 3 ส่วน `header.payload.signature` — payload เก็บ id/role, signature คือการลงนามด้วย `JWT_SECRET` ถ้ามีคนแก้ payload (เช่นเปลี่ยน role เป็น admin) ลายเซ็นจะไม่ตรง `jwt.verify` จะปฏิเสธ · ไม่ใส่ข้อมูลลับ (รหัสผ่าน) ใน payload เพราะใคร decode ก็อ่านได้

**Middleware — `src/middlewares/auth.js`**
```js
function authenticate(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) return next(new AppError(401, 'กรุณาเข้าสู่ระบบ'));
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);   // ตรวจลายเซ็น + วันหมดอายุ
    next();
  } catch (err) {
    next(new AppError(401, err.name === 'TokenExpiredError' ? 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' : 'Token ไม่ถูกต้อง'));
  }
}
const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(new AppError(403, 'ไม่มีสิทธิ์เข้าถึง'));
```
**ผูกใน `src/app.js`** — ป้องกันทั้งกลุ่ม route ในบรรทัดเดียว
```js
app.use('/api/auth', require('./routes/auth.routes'));                                   // public (login)
app.use('/api/users', authenticate, authorize('admin'), require('./routes/user.routes'));  // admin เท่านั้น
app.use('/api/requests', authenticate, require('./routes/request.routes'));              // login แล้วทุก role
app.use(notFound);
app.use(errorHandler);
```
**401 vs 403**: 401 = ยังไม่รู้ว่าเป็นใคร (ไม่มี/token เสีย) · 403 = รู้ว่าเป็นใครแต่ไม่มีสิทธิ์

## 5. CRUD + Query/Path Parameter + ข้อมูลตามสิทธิ์ — `src/routes/request.routes.js`

**GET พร้อม query (ค้นหา + กรอง + แบ่งหน้า) และกรองตาม role**
```js
/**
 * GET /api/requests — รายการคำขอตามสิทธิ์
 * query: search?, status?, category_id?, page?, limit?
 * 200: { items, total, page, limit }
 */
router.get('/', query('status').optional({ values: 'falsy' }).isIn(STATUSES), validate,
  asyncHandler(async (req, res) => {
    const { page, limit, offset } = paginate(req.query);
    const where = [], params = [];
    if (req.user.role === 'technician') { where.push('r.technician_id = ?'); params.push(req.user.id); }
    if (req.user.role === 'user')       { where.push('r.requester_id = ?');  params.push(req.user.id); }
    if (req.query.search) { where.push('(r.title LIKE ? OR r.description LIKE ?)'); params.push(`%${req.query.search}%`, `%${req.query.search}%`); }
    if (req.query.status) { where.push('r.status = ?'); params.push(req.query.status); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM repair_requests r ${whereSql}`, params);
    const [items] = await pool.query(`SELECT ... FROM repair_requests r ... ${whereSql} ORDER BY r.id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
    success(res, { items, total, page, limit }, 'ดึงข้อมูลสำเร็จ');
  }));
```
**GET ด้วย path parameter + ตรวจความเป็นเจ้าของ**
```js
async function findRequestFor(user, id) {
  const [rows] = await pool.query('SELECT * FROM repair_requests WHERE id = ?', [id]);
  if (!rows[0]) throw new AppError(404, 'ไม่พบคำขอแจ้งซ่อม');                 // ไม่พบข้อมูล
  const r = rows[0];
  const allowed = user.role === 'admin'
    || (user.role === 'user' && r.requester_id === user.id)
    || (user.role === 'technician' && r.technician_id === user.id);
  if (!allowed) throw new AppError(403, 'ไม่มีสิทธิ์เข้าถึงคำขอนี้');            // ป้องกันดูของคนอื่นด้วยการเดา id
  return r;
}
router.get('/:id', param('id').isInt({ min: 1 }), validate, asyncHandler(async (req, res) => {
  const request = await findRequestFor(req.user, req.params.id);
  ...
}));
```
| Method | Endpoint | ใช้เมื่อ |
|---|---|---|
| `GET` | `/api/requests`, `/api/requests/:id` | อ่าน |
| `POST` | `/api/requests` | สร้างใหม่ (ตอบ **201**) |
| `PUT` | `/api/requests/:id` | แก้ไขทั้งรายการ |
| `PATCH` | `/api/requests/:id/status`, `/:id/assign` | แก้ไขบางฟิลด์ |
| `DELETE` | `/api/requests/:id` | ลบ |

## 6. อัปโหลดไฟล์ — `src/middlewares/upload.js`
```js
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase())
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },                          // ≤ 5 MB
  fileFilter: (req, file, cb) => ['image/jpeg', 'image/png', 'application/pdf'].includes(file.mimetype)
    ? cb(null, true) : cb(new AppError(400, 'อนุญาตเฉพาะไฟล์ jpg, png, pdf'))
});
// multer อ่านชื่อไฟล์เป็น latin1 → แปลงให้ชื่อไทยถูกต้อง
const originalName = (file) => Buffer.from(file.originalname, 'latin1').toString('utf8');
```
ใช้ใน route (multer ต้องมาก่อน validator เพราะเป็นตัวแยก `req.body` ออกจาก multipart):
```js
router.post('/', authorize('user', 'admin'), upload.single('file'), requestRules, validate,
  asyncHandler(async (req, res) => {
    const [result] = await pool.query('INSERT INTO repair_requests (title, description, category_id, requester_id) VALUES (?, ?, ?, ?)',
      [req.body.title, req.body.description || null, req.body.category_id, req.user.id]);
    if (req.file) await saveAttachment(result.insertId, req.file);   // เก็บข้อมูลไฟล์ลงตาราง attachments
    success(res, { id: result.insertId }, 'บันทึกข้อมูลสำเร็จ', 201);
  }));
```
เปิดให้ดาวน์โหลด: `app.use('/uploads', express.static(UPLOAD_DIR))` → `https://api.team01.lab/uploads/<uuid>.jpg`

## 7. ทดสอบ API ด้วย curl / Thunder Client (ซ้อมให้กรรมการดูได้)
```bash
API=http://localhost:7000

# login → เก็บ token
TOKEN=$(curl -s -X POST $API/api/auth/login -H "Content-Type: application/json" \
  -d '{"username":"user1","password":"12345678"}' | sed -E 's/.*"token":"([^"]+)".*/\1/')
echo $TOKEN

# GET + query
curl -s "$API/api/requests?status=pending&page=1&limit=5" -H "Authorization: Bearer $TOKEN"

# POST multipart + ไฟล์
curl -s -X POST $API/api/requests -H "Authorization: Bearer $TOKEN" \
  -F "title=หลอดไฟห้อง 305 ดับ" -F "category_id=1" -F "file=@photo.jpg"

# PATCH (ต้อง login เป็น tech1 หรือ admin)
curl -s -X PATCH $API/api/requests/2/status -H "Authorization: Bearer $TOKEN_TECH" \
  -H "Content-Type: application/json" -d '{"status":"done"}'

# กรณี error
curl -s $API/api/requests                                   # 401 กรุณาเข้าสู่ระบบ
curl -s $API/api/users -H "Authorization: Bearer $TOKEN"    # 403 ไม่มีสิทธิ์เข้าถึง
curl -s $API/api/requests/9999 -H "Authorization: Bearer $TOKEN"   # 404
```
> Windows PowerShell: ใช้ `curl.exe` (ไม่ใช่ alias ของ Invoke-WebRequest) หรือใช้ **Thunder Client** ใน VSCode: New Request → Auth → Bearer → วาง token · Body → Form (เลือก Files สำหรับไฟล์)

## 8. (เสริม) Swagger UI
ถ้าเหลือเวลา: `npm i swagger-ui-express yamljs` แล้วเขียน `openapi.yaml` → `app.use('/docs', swaggerUi.serve, swaggerUi.setup(YAML.load('./openapi.yaml')))` — ช่วยข้อ "คำอธิบาย API" ให้เห็นภาพชัด แต่ **README + comment ก็ได้คะแนนแล้ว** อย่าเสียเวลาถ้าไม่พร้อม

---

## ✅ Checklist ข้อ 4.5
- [ ] GET มี query (`search`, `status`, `page`) และ path (`:id`)
- [ ] POST JSON body (login, users) + POST multipart (requests)
- [ ] อัปโหลดไฟล์ได้ จำกัดชนิด/ขนาด, ชื่อไฟล์ไทยถูกต้อง
- [ ] login ได้ JWT · เรียก API ไม่มี token = 401 · role ไม่ถึง = 403
- [ ] ข้อมูลไม่ครบ = 400 พร้อม `errors[]` · id ไม่มี = 404
- [ ] ทุก response มี `status`, `message`, `data`
- [ ] ทุก route มี comment บอก method, path, query/path/body, status code
- [ ] `npm test` ผ่าน (07)
