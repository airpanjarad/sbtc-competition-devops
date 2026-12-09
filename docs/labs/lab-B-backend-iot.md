# Lab B — Database + Backend + IoT (คน B)

> ใช้ค่าจาก [ตารางค่า Lab](README.md#ค่าที่ใช้ใน-lab-ทุกไฟล์-ค่าที่กรรมการกำหนด-สมมติ) · เฉลย: [lab-B-backend-iot-answers.md](lab-B-backend-iot-answers.md) (เปิดหลังตรวจผ่านแล้วเท่านั้น)
> เครื่องมือ: Node.js 20, Docker (MariaDB), VSCode + Thunder Client, Draw.io, Arduino IDE, ESP32 + BME280
> ต้นแบบที่ดัดแปลงได้: [examples/repair-system/backend](../../examples/repair-system/backend/) (แต่ **ห้ามเปิดดูระหว่างทำ Lab** — ใช้หลังตรวจ)

## โจทย์ระบบ: ระบบยืม-คืนอุปกรณ์ (Equipment Loan)
> วิทยาลัยต้องการระบบให้นักศึกษายืมอุปกรณ์ (โน้ตบุ๊ก, อุปกรณ์เครือข่าย, ชุด IoT, โปรเจกเตอร์)
> - **ผู้ดูแลระบบ (admin)**: จัดการผู้ใช้ จัดการอุปกรณ์ (รหัส, ชื่อ, หมวด, สถานะ, รูปภาพ) ดูสถิติ
> - **เจ้าหน้าที่ (staff — ผู้ใช้ระดับ 1)**: ดูคำขอทั้งหมด **อนุมัติ / ปฏิเสธ** คำขอ และ **รับคืน** อุปกรณ์ ดูสถิติ
> - **ผู้ยืม (borrower — ผู้ใช้ระดับ 2)**: ค้นหาอุปกรณ์ที่ว่าง **ขอยืม** (ระบุวัตถุประสงค์ วันยืม วันคืน แนบไฟล์บันทึกขอยืม) ดู/แก้/ยกเลิกคำขอของตัวเองได้เมื่อยังรออนุมัติ
>
> กติกา: ยืมได้ไม่เกิน 30 วัน · วันคืนต้องไม่ก่อนวันยืม · อนุมัติได้เฉพาะอุปกรณ์ที่สถานะ "ว่าง" · เมื่ออนุมัติ อุปกรณ์เป็น "ถูกยืม" · เมื่อรับคืน อุปกรณ์กลับเป็น "ว่าง"

| Lab | หัวข้อ | เวลา | เกณฑ์ที่ฝึก |
|---|---|---|---|
| B1 | ออกแบบฐานข้อมูล + ER + Class Diagram | 40 นาที | 4.2 |
| B2 | ออกแบบ RESTful API (README) | 30 นาที | 4.4 |
| B3 | โครง Backend: response มาตรฐาน + error handling | 40 นาที | 4.5 |
| B4 | Login ด้วย JWT + ตรวจสิทธิ์ตาม role | 30 นาที | 4.5 |
| B5 | API อุปกรณ์: CRUD + ค้นหา/แบ่งหน้า + อัปโหลดรูป | 45 นาที | 4.5 |
| B6 | API การยืม-คืน: สิทธิ์ตาม role + ขั้นตอนอนุมัติ | 60 นาที | 4.5 |
| B7 | Unit + Integration Test + Dockerfile | 30 นาที | 4.6 |
| B8 | MQTT Broker + Auth/ACL | 25 นาที | 3.1, 3.2 |
| B9 | ESP32 + BME280: Pub ค่า / Sub คำสั่ง | 40 นาที | 3.3 |
| B10 | Node-RED: บันทึกลง DB + Dashboard + แจ้งเตือน | 40 นาที | 3.4, 3.5 |
| B11 | API ข้อมูลสภาพแวดล้อมสำหรับ Web Dashboard | 20 นาที | 3.5 (ส่งข้อมูลให้ C) |

---

## B1 — ออกแบบฐานข้อมูล + ER + Class Diagram (40 นาที)
**โจทย์**
1. ออกแบบตารางจากโจทย์ระบบด้านบน (อย่างน้อย 3 ตาราง มีความสัมพันธ์) + ตารางเก็บค่าจาก ESP32
2. เขียน `db/schema.sql` ที่รันได้จริง: เลือก data type เหมาะสม · ใส่ PK/FK/UNIQUE/INDEX · ข้อมูลตัวอย่าง (ผู้ใช้ 3 role รหัส `12345678`, หมวด 4, อุปกรณ์ 4)
3. วาด ER Diagram และ Class Diagram ใน Draw.io (ใช้ Mermaid ได้)
4. เขียนตาราง "เหตุผลการเลือก data type" อย่างน้อย 6 ฟิลด์

**ตรวจผ่านเมื่อ**
- [ ] `docker run -d --name t-db -e MARIADB_ROOT_PASSWORD=x -e MARIADB_DATABASE=loan_db -v $PWD/db/schema.sql:/docker-entrypoint-initdb.d/01.sql:ro -p 3306:3306 mariadb:11` แล้ว `docker logs t-db` ไม่มี ERROR
- [ ] `SELECT * FROM equipment;` เห็นภาษาไทยถูกต้อง (ไม่เป็น ???)
- [ ] ลบอุปกรณ์ที่มีประวัติการยืม → ฐานข้อมูลไม่ยอม (FK)
- [ ] ชื่อตาราง/ฟิลด์เป็น snake_case พหูพจน์ตามมาตรฐาน · Class Diagram มี multiplicity

คำใบ้: [04 §3](../04-software-design.md#3-ข้อ-42-database-design--class-diagram-5-คะแนน)

---

## B2 — ออกแบบ RESTful API (30 นาที)
**โจทย์**: เขียน `README.md` ส่วน API Design ของระบบยืม-คืน ให้มี
1. ตาราง endpoint ครบทุกงานในโจทย์ (method, path, role, ข้อมูลที่ส่ง query/path/body)
2. รูปแบบ response มาตรฐาน + ตาราง HTTP status ที่ใช้ (200, 201, 400, 401, 403, 404, 409, 413, 500)
3. ตัวอย่าง request/response อย่างน้อย: login สำเร็จ/ผิด, ขอยืม 201/400, อนุมัติตอนอุปกรณ์ไม่ว่าง 409, ไม่มี token 401, role ไม่ถึง 403
4. หัวข้อความปลอดภัย

**ตรวจผ่านเมื่อ**
- [ ] มีครบ GET / POST / PUT / PATCH / DELETE และใช้ถูกความหมาย (PATCH สำหรับอนุมัติ/ปฏิเสธ/รับคืน)
- [ ] endpoint เป็นคำนามพหูพจน์ สอดคล้องกันทั้งระบบ
- [ ] มีตัวอย่าง 401, 403, 404, 409 พร้อม body

คำใบ้: [04 §5](../04-software-design.md#5-ข้อ-44-ออกแบบ-restful-api-readmemd-5-คะแนน)

---

## B3 — โครง Backend (40 นาที)
**โจทย์**: สร้างโปรเจกต์ `backend/` ที่มี
1. โครงสร้างแยก `routes/`, `middlewares/`, `utils/`, `app.js` (export app), `server.js` (listen พอร์ต 7000)
2. connection pool ของ MariaDB อ่านค่าจาก `.env` (ภาษาไทยไม่เพี้ยน, DECIMAL เป็นตัวเลข)
3. response สำเร็จรูปแบบ `{ status, message, data }` · error รูปแบบ `{ status: "error", message, errors? }`
4. error handler กลาง: 404 เส้นทางไม่มี · JSON เสีย = 400 · ข้อมูลซ้ำ = 409 · อื่น ๆ = 500 โดยไม่ส่งรายละเอียดภายในให้ผู้ใช้
5. `GET /api/health`

**ตรวจผ่านเมื่อ**
- [ ] `curl localhost:7000/api/health` → `{"status":"success","message":"OK",...}`
- [ ] `curl localhost:7000/api/xxx` → 404 JSON ภาษาไทย
- [ ] `curl -X POST localhost:7000/api/auth/login -H "Content-Type: application/json" -d '{bad'` → 400 "รูปแบบ JSON ไม่ถูกต้อง"

คำใบ้: [05 §1–3](../05-backend.md#3-response-มาตรฐาน--exception-handling)

---

## B4 — Login ด้วย JWT + ตรวจสิทธิ์ (30 นาที)
**โจทย์**
1. `POST /api/auth/login` ตรวจ username/password (hash ด้วย scrypt) คืน token ที่ลงนาม หมดอายุ 8 ชม. + ข้อมูลผู้ใช้ (ไม่มี password_hash)
2. middleware `authenticate` (401) และ `authorize(...roles)` (403)
3. `GET /api/auth/me`
4. `/api/users` (CRUD ผู้ใช้) เข้าได้เฉพาะ admin · role ที่ยอมรับ = `admin`, `staff`, `borrower`

**ตรวจผ่านเมื่อ**
| คำสั่ง | ต้องได้ |
|---|---|
| login `borrower1` / `12345678` | 200 + token |
| login รหัสผิด | 401 "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" |
| login ไม่ส่ง password | 400 + `errors[]` |
| `GET /api/users` ด้วย token ของ borrower1 | 403 |
| `GET /api/auth/me` ไม่มี token / token แก้ไข 1 ตัวอักษร | 401 |

คำใบ้: [05 §4](../05-backend.md#4-login-ด้วย-jwt--ตรวจสิทธิ์)

---

## B5 — API อุปกรณ์ (45 นาที)
**โจทย์**: `/api/equipment`
1. `GET /` ทุก role · query `search` (รหัส/ชื่อ), `category_id`, `status`, `page`, `limit` · คืน `{ items, total, page, limit }` พร้อม `image_url`
2. `GET /:id` · `POST /` (admin, multipart: code, name, category_id, status?, image?) · `PUT /:id` (admin, ส่งรูปใหม่ = แทนรูปเดิมและลบไฟล์เก่า) · `DELETE /:id` (admin)
3. validate: code = `A-Z 0-9 -` 3–30 ตัว · name 2–150 · status ∈ available/borrowed/maintenance
4. ลบอุปกรณ์ที่มีประวัติการยืม → 409 พร้อมข้อความที่เข้าใจได้ · รหัสซ้ำ → 409
5. `GET /api/categories` (ทุก role)

**ตรวจผ่านเมื่อ**
- [ ] `GET /api/equipment?status=available&search=NB&page=1&limit=5` ได้เฉพาะรายการที่ตรง
- [ ] admin เพิ่มอุปกรณ์พร้อมรูป → เปิด `http://localhost:7000/uploads/<ไฟล์>` เห็นรูป
- [ ] borrower เรียก `POST /api/equipment` → 403 · code = `nb 1` → 400

---

## B6 — API การยืม-คืน (60 นาที) ⭐ ข้อหลัก
**โจทย์**: `/api/loans`
| งาน | Endpoint | ใครทำได้ | เงื่อนไข |
|---|---|---|---|
| รายการ | `GET /` | ทุก role | borrower เห็นเฉพาะของตัวเอง · query `search`, `status`, `page`, `limit` |
| รายละเอียด | `GET /:id` | ทุก role | borrower ดูของคนอื่น = 403 · พร้อมไฟล์แนบ |
| ขอยืม | `POST /` (multipart + file?) | borrower | purpose 10–255 · วันที่ถูกต้องตามกติกา · อุปกรณ์ไม่ว่าง = 409 |
| แก้ไข | `PUT /:id` (file? = แทนไฟล์เดิม) | เจ้าของ (pending), admin | ไม่ใช่ pending = 400 |
| อนุมัติ | `PATCH /:id/approve` | staff, admin | เฉพาะ pending · อุปกรณ์ต้องว่าง (กันอนุมัติซ้อน 2 คำขอ) → อุปกรณ์เป็น borrowed |
| ปฏิเสธ | `PATCH /:id/reject` | staff, admin | เฉพาะ pending |
| รับคืน | `PATCH /:id/return` | staff, admin | เฉพาะ approved → บันทึกเวลาคืน · อุปกรณ์เป็น available |
| ยกเลิก | `DELETE /:id` | เจ้าของ (pending), admin | ลบไฟล์แนบด้วย |
| แนบเพิ่ม | `POST /:id/attachments` | เจ้าของ (pending), admin | |

และ `GET /api/dashboard/stats` (admin, staff): จำนวนคำขอแต่ละสถานะ · อุปกรณ์แต่ละสถานะ · จำนวนที่เกินกำหนดคืน · อุปกรณ์ที่ถูกยืมบ่อย 5 อันดับ

**ตรวจผ่านเมื่อ** (ทำตามลำดับด้วย Thunder Client/curl)
1. [ ] borrower1 ขอยืม NB-001 พร้อมไฟล์ชื่อภาษาไทย → 201 · ชื่อไฟล์ใน DB เป็นภาษาไทยถูกต้อง
2. [ ] borrower1 ขอยืมโดยวันคืนก่อนวันยืม → 400 · ยืม 45 วัน → 400
3. [ ] borrower1 สั่ง approve เอง → 403
4. [ ] staff1 approve → 200 · `GET /api/equipment/1` สถานะ `borrowed`
5. [ ] ขอยืม NB-001 อีกคำขอแล้ว staff approve → 409
6. [ ] staff1 return → อุปกรณ์กลับเป็น `available` · `returned_at` มีค่า
7. [ ] borrower1 แก้คำขอที่ returned แล้ว → 400

---

## B7 — Test + Dockerfile (30 นาที)
**โจทย์**
1. Unit test (Jest) ของฟังก์ชันตรวจช่วงวันยืม-คืน อย่างน้อย 3 case (ปกติ, คืนก่อนยืม, เกิน 30 วัน)
2. Integration test (Supertest + DB จริง) อย่างน้อย: ไม่มี token = 401 · วันที่ผิด = 400 · ยืม → อนุมัติ → คืน แล้วสถานะอุปกรณ์ถูกต้อง
3. Dockerfile แบบ multi-stage มี target `test` และ `prod` (prod ไม่มี devDependencies, ไม่รันด้วย root)

**ตรวจผ่านเมื่อ**
- [ ] `npx jest test/unit` ผ่านโดยไม่ต้องมี DB
- [ ] `npm test` ผ่านเมื่อมี MariaDB ที่โหลด schema แล้ว
- [ ] `docker build --target prod -t loan-api .` สำเร็จ · `docker run --rm loan-api id` → uid ไม่ใช่ 0

---

## B8 — MQTT Broker + Auth/ACL (25 นาที) — บน srv-prod
**โจทย์**: Mosquitto ใน Docker
| User | สิทธิ์ |
|---|---|
| `esp32-07` | เขียน `team07/env/#`, `team07/state/#` · อ่าน `team07/cmd/#` |
| `nodered` | อ่าน/เขียน `team07/#` |
| `viewer` | อ่าน `team07/#` อย่างเดียว |
- ห้ามเชื่อมต่อแบบไม่มี user · รหัสผ่านเก็บแบบ hash

**ตรวจผ่านเมื่อ**
- [ ] `mosquitto_pub` ไม่ใส่ user → `not authorised`
- [ ] viewer sub `team07/#` ได้ · viewer pub แล้วข้อความไม่ไปถึง
- [ ] MQTT Explorer จากเครื่อง DEV ด้วย viewer เห็น topic

คำใบ้: [03 §1–2](../03-iot.md#1-ข้อ-31-ติดตั้ง-mqtt-server--ตั้งค่า-aclauth-1-คะแนน)

---

## B9 — ESP32 + BME280 (40 นาที)
**โจทย์** (ต่างจากคู่มือ — ฝึกปรับโค้ด)
1. ต่อ Wi-Fi `TEAM07-GUEST` แล้วเชื่อม MQTT ด้วย user `esp32-07`
2. **Pub ทุก 3 วินาที** ไป `team07/env/bme280` เป็น JSON: `{"device":"esp32-07","temp":..,"hum":..,"pres":..,"rssi":..}` (`rssi` = ความแรงสัญญาณ Wi-Fi)
3. **Sub** `team07/cmd/fan` รับ `ON`/`OFF` → เปิดปิด "พัดลม" (ใช้ LED ที่ **GPIO 26** แทน) แล้ว pub สถานะไป `team07/state/fan` แบบ retained
4. หลุด Wi-Fi/MQTT ต้องต่อใหม่เองโดยไม่ค้าง

**ตรวจผ่านเมื่อ**
- [ ] Serial Monitor เห็น JSON ทุก 3 วินาที · MQTT Explorer เห็นค่าใน `team07/env/bme280`
- [ ] pub `ON` ไป `team07/cmd/fan` (ด้วย user nodered) → LED GPIO 26 ติด · `team07/state/fan` = `ON`
- [ ] ปิด/เปิด Mosquitto container → ESP32 ต่อกลับเองภายใน 10 วินาที

---

## B10 — Node-RED: DB + Dashboard + แจ้งเตือน (40 นาที)
**โจทย์**
1. Sub `team07/env/bme280` → บันทึกลงตาราง `env_logs` (ใช้ `?` กัน SQL Injection)
2. Dashboard 2.0 หน้า `/dashboard/env`: gauge อุณหภูมิ, gauge ความชื้น, กราฟเส้นอุณหภูมิ, ข้อความ RSSI
3. สวิตช์ "พัดลม" สั่ง `team07/cmd/fan` · เมื่อ ESP32 ตอบกลับที่ `team07/state/fan` → แจ้งเตือน "✅ พัดลม: ON/OFF"
4. **อัตโนมัติ**: อุณหภูมิ > 33°C → ส่ง `ON` ไป `team07/cmd/fan` เอง + แจ้งเตือน "🔥 อุณหภูมิสูง เปิดพัดลมอัตโนมัติ" (ไม่ส่งซ้ำทุก 3 วินาที — ส่งเฉพาะตอนเปลี่ยนจากปกติเป็นร้อน)

**ตรวจผ่านเมื่อ**
- [ ] `SELECT COUNT(*) FROM env_logs` เพิ่มขึ้นเรื่อย ๆ
- [ ] กดสวิตช์ → LED ติด + แจ้งเตือนขึ้น
- [ ] เป่าลมร้อน/จับเซนเซอร์ให้เกิน 33°C → พัดลมเปิดเอง + แจ้งเตือน 1 ครั้ง

คำใบ้: [03 §4–5](../03-iot.md#4-ข้อ-34-software-interaction--database-logging-1-คะแนน)

---

## B11 — API สำหรับ Web Dashboard (20 นาที)
**โจทย์**: `/api/env` (ทุก role ที่ login): `GET /latest`, `GET /history?limit=`, `GET /hourly?hours=`, `GET /summary`, `GET /?page=&limit=` จากตาราง `env_logs` · ตัวเลขต้องเป็น number ไม่ใช่ string

**ตรวจผ่านเมื่อ**
- [ ] `GET /api/env/latest` ได้ `temperature` เป็นตัวเลข (ไม่มีเครื่องหมายคำพูด)
- [ ] `GET /api/env/hourly?hours=24` ได้ค่าเฉลี่ยรายชั่วโมง
- [ ] ส่ง URL + ตัวอย่าง response ให้ C ใช้ทำ Dashboard ได้

---

## บันทึกการฝึก
| วันที่ | Lab | เวลาที่ใช้ | ผ่าน/ไม่ผ่าน | ติดตรงไหน |
|---|---|---|---|---|
| | | | | |
| | | | | |
