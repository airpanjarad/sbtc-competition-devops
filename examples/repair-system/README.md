# Repair System API

Base URL: `https://api.team01.lab` · ข้อมูลรับส่งเป็น JSON (ยกเว้นอัปโหลดไฟล์ใช้ `multipart/form-data`)

## Authentication
- Login ที่ `POST /api/auth/login` จะได้ **JWT** (ลงนามด้วย HS256 + secret ฝั่ง server, หมดอายุ 8 ชม.)
- ทุก endpoint ยกเว้น login และ health ต้องส่ง header: `Authorization: Bearer <token>`
- สิทธิ์ตาม role: `admin` · `technician` · `user` (ตรวจด้วย middleware `authorize(...roles)`)

## รูปแบบ Response
สำเร็จ:
```json
{ "status": "success", "message": "ดึงข้อมูลสำเร็จ", "data": { } }
```
ผิดพลาด:
```json
{ "status": "error", "message": "ข้อมูลไม่ถูกต้อง", "errors": [ { "field": "title", "message": "กรุณากรอกหัวข้อ" } ] }
```

## HTTP Status Code ที่ใช้
| Code | ความหมาย | ตัวอย่างกรณี |
|---|---|---|
| 200 | OK | ดึง/แก้ไขสำเร็จ |
| 201 | Created | สร้างข้อมูลสำเร็จ |
| 400 | Bad Request | ข้อมูลไม่ครบ / รูปแบบผิด / ไฟล์ผิดประเภท |
| 401 | Unauthorized | ไม่ส่ง token / token หมดอายุ / login ผิด |
| 403 | Forbidden | มี token แต่ role ไม่มีสิทธิ์ |
| 404 | Not Found | ไม่พบข้อมูลตาม id |
| 409 | Conflict | username ซ้ำ |
| 413 | Payload Too Large | ไฟล์ใหญ่เกิน 5 MB |
| 500 | Internal Server Error | ข้อผิดพลาดฝั่ง server |

## Endpoints
| Method | Endpoint | สิทธิ์ | ข้อมูลที่ส่ง | คำอธิบาย |
|---|---|---|---|---|
| GET | `/api/health` | public | – | ตรวจสถานะ |
| POST | `/api/auth/login` | public | body: `username`, `password` | เข้าสู่ระบบ ได้ token |
| GET | `/api/auth/me` | ทุก role | – | ข้อมูลผู้ใช้ปัจจุบัน |
| GET | `/api/users` | admin | query: `search`, `role`, `page`, `limit` | รายการผู้ใช้ |
| GET | `/api/users/:id` | admin | path: `id` | ผู้ใช้ 1 คน |
| POST | `/api/users` | admin | body: `username`, `password`, `full_name`, `role` | เพิ่มผู้ใช้ |
| PUT | `/api/users/:id` | admin | path: `id` · body: `full_name`, `role`, `password?` | แก้ไขผู้ใช้ |
| DELETE | `/api/users/:id` | admin | path: `id` | ลบผู้ใช้ |
| GET | `/api/categories` | ทุก role | – | รายการหมวด |
| POST | `/api/categories` | admin | body: `name` | เพิ่มหมวด |
| PUT | `/api/categories/:id` | admin | path: `id` · body: `name` | แก้ไขหมวด |
| DELETE | `/api/categories/:id` | admin | path: `id` | ลบหมวด (409 ถ้ามีคำขอใช้อยู่) |
| GET | `/api/requests` | ทุก role* | query: `search`, `status`, `category_id`, `page`, `limit` | รายการคำขอ (*admin เห็นทั้งหมด, technician เห็นงานตัวเอง, user เห็นคำขอตัวเอง) |
| GET | `/api/requests/:id` | ทุก role* | path: `id` | รายละเอียด + ไฟล์แนบ |
| POST | `/api/requests` | user, admin | multipart: `title`, `description`, `category_id`, `file?` | แจ้งซ่อม + แนบไฟล์ |
| PUT | `/api/requests/:id` | เจ้าของ (pending), admin | path: `id` · multipart: `title`, `description`, `category_id`, `file?` (ส่งไฟล์ = แทนที่ไฟล์แนบเดิม) | แก้ไขคำขอ |
| PATCH | `/api/requests/:id/status` | technician (ของตัวเอง), admin | body: `status` | เปลี่ยนสถานะ |
| PATCH | `/api/requests/:id/assign` | admin | body: `technician_id` | มอบหมายช่าง |
| DELETE | `/api/requests/:id` | เจ้าของ (pending), admin | path: `id` | ลบคำขอ |
| POST | `/api/requests/:id/attachments` | เจ้าของ, ช่างที่รับงาน, admin | multipart: `file` | อัปโหลดไฟล์แนบเพิ่ม |
| PUT | `/api/attachments/:id` | เจ้าของ, admin | multipart: `file` | เปลี่ยนไฟล์แนบ |
| DELETE | `/api/attachments/:id` | เจ้าของ, admin | path: `id` | ลบไฟล์แนบ |
| GET | `/api/dashboard/stats` | admin | – | สถิติสำหรับ Dashboard |

## ตัวอย่าง
### POST /api/auth/login
Request
```json
{ "username": "admin", "password": "12345678" }
```
200 OK
```json
{ "status": "success", "message": "เข้าสู่ระบบสำเร็จ",
  "data": { "token": "eyJhbGciOiJIUzI1NiIs...", "user": { "id": 1, "username": "admin", "full_name": "ผู้ดูแลระบบ", "role": "admin" } } }
```
401 Unauthorized
```json
{ "status": "error", "message": "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" }
```

### GET /api/requests?status=pending&page=1&limit=10
200 OK
```json
{ "status": "success", "message": "ดึงข้อมูลสำเร็จ",
  "data": { "items": [ { "id": 1, "title": "หลอดไฟห้อง 301 ดับ", "status": "pending", "category_name": "ไฟฟ้า" } ],
            "total": 1, "page": 1, "limit": 10 } }
```

### GET /api/requests/999
404 Not Found
```json
{ "status": "error", "message": "ไม่พบคำขอแจ้งซ่อม" }
```

### POST /api/requests (multipart/form-data)
```
title=หลอดไฟห้อง 301 ดับ
category_id=1
description=ดับ 2 หลอด
file=@photo.jpg
```
201 Created
```json
{ "status": "success", "message": "บันทึกข้อมูลสำเร็จ", "data": { "id": 4 } }
```
400 Bad Request
```json
{ "status": "error", "message": "ข้อมูลไม่ถูกต้อง",
  "errors": [ { "field": "title", "message": "หัวข้อต้องมี 5-150 ตัวอักษร" } ] }
```

### ไม่ส่ง token
401 Unauthorized
```json
{ "status": "error", "message": "กรุณาเข้าสู่ระบบ" }
```
### role ไม่มีสิทธิ์ (เช่น user เรียก GET /api/users)
403 Forbidden
```json
{ "status": "error", "message": "ไม่มีสิทธิ์เข้าถึง" }
```

## ความปลอดภัย
- รหัสผ่านเก็บเป็น hash (scrypt + salt) ไม่เก็บข้อความจริง
- JWT ลงนามด้วย `JWT_SECRET` จาก environment variable (ไม่อยู่ใน Git), กำหนดวันหมดอายุ
- ตรวจสิทธิ์ทุก request ด้วย middleware `authenticate` และ `authorize(role)` + ตรวจความเป็นเจ้าของข้อมูล
- ตรวจข้อมูลขาเข้าด้วย `express-validator` · SQL ใช้ placeholder `?` กัน SQL Injection
- อัปโหลดไฟล์: จำกัดชนิด (jpg, png, pdf) และขนาด (5 MB), ตั้งชื่อไฟล์ใหม่แบบสุ่ม
- CORS อนุญาตเฉพาะ `https://app.team01.lab` · ใช้งานผ่าน HTTPS (Caddy)
