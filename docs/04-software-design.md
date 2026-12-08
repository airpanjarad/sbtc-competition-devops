# 04 — ส่วนที่ 4.1–4.4 ออกแบบซอฟต์แวร์ (20 คะแนน)

ผู้รับผิดชอบ: **C** (Flowchart, Use Case, UI Mockup) · **B** (Database, Class Diagram, API Design)
เครื่องมือ: **Draw.io Desktop (offline)** · ส่งเป็นไฟล์ `.drawio` + export `.png` ไว้ในโฟลเดอร์ `docs/design/` ของ repo

> ระบบตัวอย่างที่ใช้ซ้อม: **ระบบแจ้งซ่อม** — วันแข่งให้เปลี่ยนชื่อ/ฟิลด์ตามโจทย์ แต่ **โครงสร้าง 3 ระดับผู้ใช้** ใช้ได้เหมือนเดิม

## 1. วิเคราะห์ Requirement ก่อนวาด (ทำ 15 นาทีแรก ทั้งทีม)

| ระดับ | ชื่อในระบบ (role) | ทำอะไรได้ |
|---|---|---|
| ผู้ดูแลระบบ | `admin` | จัดการผู้ใช้ (CRUD), จัดการหมวดหมู่, ดูคำขอทั้งหมด, มอบหมายช่าง, ดู Dashboard |
| ผู้ใช้งานระดับ 1 | `technician` (ช่าง) | ดูงานที่ได้รับมอบหมาย, เปลี่ยนสถานะงาน, แนบรูปหลังซ่อม |
| ผู้ใช้งานระดับ 2 | `user` (ผู้แจ้ง) | แจ้งซ่อมพร้อมแนบไฟล์, ดู/แก้/ลบคำขอของตัวเอง (เมื่อยังรอดำเนินการ), ค้นหา/กรอง |

สถานะคำขอ: `pending` (รอดำเนินการ) → `in_progress` (กำลังซ่อม) → `done` (เสร็จแล้ว)

---

## 2. ข้อ 4.1 Flowchart + Use Case (5 คะแนน)

**เกณฑ์**: Login Flow (1) · ผังงานผู้ดูแล (1) · ผังงานผู้ใช้ระดับ 1 (1) · ผังงานผู้ใช้ระดับ 2 (1) · ภาพรวมระบบ Use Case Diagram (1)

### 2.0 เทคนิคประหยัดเวลา: วาดด้วย Mermaid ใน Draw.io
Draw.io → เมนู **Arrange → Insert → Advanced → Mermaid...** (หรือปุ่ม ➕ บนแถบเครื่องมือ → Advanced → Mermaid) → วางโค้ดด้านล่าง → **Insert** → ได้แผนภาพที่แก้ไขต่อได้

สัญลักษณ์ Flowchart (อธิบายกรรมการได้):
| สัญลักษณ์ | Mermaid | ความหมาย |
|---|---|---|
| วงรี | `([ ])` | เริ่ม / จบ |
| สี่เหลี่ยม | `[ ]` | การประมวลผล |
| สี่เหลี่ยมด้านขนาน | `[/ /]` | รับข้อมูล / แสดงผล |
| สี่เหลี่ยมขนมเปียกปูน | `{ }` | การตัดสินใจ |

### 2.1 Login Flow
```mermaid
flowchart TD
  A([เริ่ม]) --> B[/กรอก username และ password/]
  B --> C{กรอกครบหรือไม่}
  C -- ไม่ครบ --> C1[/แสดง: กรุณากรอกข้อมูลให้ครบ/] --> B
  C -- ครบ --> D[ส่ง POST /api/auth/login]
  D --> E{ผู้ใช้มีอยู่และรหัสผ่านถูกต้อง}
  E -- ไม่ใช่ --> E1[/แสดง: ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง/] --> B
  E -- ใช่ --> F[สร้าง JWT เก็บ id และ role ลงนามด้วย secret]
  F --> G[Frontend เก็บ token]
  G --> H{role}
  H -- admin --> I[ไปหน้า Dashboard ผู้ดูแล]
  H -- technician --> J[ไปหน้า งานซ่อมของฉัน]
  H -- user --> K[ไปหน้า คำขอแจ้งซ่อมของฉัน]
  I --> Z([จบ])
  J --> Z
  K --> Z
```

### 2.2 ผังงานผู้ดูแลระบบ (admin)
```mermaid
flowchart TD
  A([เริ่ม]) --> B[Login ด้วย role admin]
  B --> C[/หน้า Dashboard: สถิติคำขอ/]
  C --> D{เลือกเมนู}
  D -- จัดการผู้ใช้ --> E[/แสดงรายการผู้ใช้ ค้นหา แบ่งหน้า/]
  E --> E1{เพิ่ม แก้ไข หรือลบ}
  E1 -- เพิ่ม/แก้ไข --> E2[/กรอกฟอร์มผู้ใช้/] --> E3{ข้อมูลถูกต้อง} 
  E3 -- ไม่ --> E2
  E3 -- ใช่ --> E4[บันทึกลงฐานข้อมูล] --> E
  E1 -- ลบ --> E5{ยืนยันการลบ}
  E5 -- ยืนยัน --> E6[ลบผู้ใช้] --> E
  E5 -- ยกเลิก --> E
  D -- คำขอแจ้งซ่อม --> F[/แสดงคำขอทั้งหมด กรองตามสถานะ/]
  F --> F1[เลือกคำขอ] --> F2[/เลือกช่างที่จะมอบหมาย/] --> F3[บันทึกการมอบหมาย] --> F
  D -- หมวดหมู่ --> G[เพิ่ม แก้ไข ลบ หมวดหมู่] --> D
  D -- ออกจากระบบ --> Z([จบ])
```

### 2.3 ผังงานผู้ใช้งานระดับ 1 (technician)
```mermaid
flowchart TD
  A([เริ่ม]) --> B[Login ด้วย role technician]
  B --> C[/แสดงงานที่ได้รับมอบหมาย ค้นหา กรอง แบ่งหน้า/]
  C --> D[เลือกงาน] --> E[/แสดงรายละเอียดและไฟล์แนบ/]
  E --> F{ต้องการเปลี่ยนสถานะ}
  F -- ไม่ --> C
  F -- ใช่ --> G[/เลือกสถานะ in_progress หรือ done/]
  G --> H{แนบรูปหลังซ่อม}
  H -- ใช่ --> I[อัปโหลดไฟล์] --> J
  H -- ไม่ --> J[บันทึกสถานะ]
  J --> K[/แสดง: บันทึกข้อมูลสำเร็จ/] --> C
  C --> L{ออกจากระบบ}
  L -- ใช่ --> Z([จบ])
```

### 2.4 ผังงานผู้ใช้งานระดับ 2 (user)
```mermaid
flowchart TD
  A([เริ่ม]) --> B[Login ด้วย role user]
  B --> C[/แสดงคำขอของฉัน ค้นหา กรอง แบ่งหน้า/]
  C --> D{เลือกการทำงาน}
  D -- แจ้งซ่อมใหม่ --> E[/กรอกหัวข้อ รายละเอียด หมวด แนบไฟล์/]
  E --> F{ตรวจสอบข้อมูลผ่าน}
  F -- ไม่ผ่าน --> F1[/แสดงข้อความแจ้งเตือนใต้ช่อง/] --> E
  F -- ผ่าน --> G[ส่ง POST /api/requests แบบ multipart] --> H[/แสดง: บันทึกข้อมูลสำเร็จ/] --> C
  D -- แก้ไข --> I{สถานะเป็น pending}
  I -- ไม่ --> I1[/แสดง: แก้ไขไม่ได้ เพราะดำเนินการแล้ว/] --> C
  I -- ใช่ --> J[/แก้ไขข้อมูลหรือเปลี่ยนไฟล์แนบ/] --> K[บันทึก] --> C
  D -- ลบ --> L{ยืนยันการลบ}
  L -- ยืนยัน --> M[ลบคำขอและไฟล์แนบ] --> C
  L -- ยกเลิก --> C
  D -- ออกจากระบบ --> Z([จบ])
```

### 2.5 Use Case Diagram (ภาพรวมระบบ)
Mermaid ไม่มี Use Case → วาดใน Draw.io: แถบซ้าย **More Shapes → ✅ UML** → ใช้ **Actor** (คน), **Ellipse** (use case), **Rectangle** (ขอบเขตระบบ), เส้น **Association** และเส้นประ `<<include>>` / `<<extend>>`

```
           ┌──────────────────── ระบบแจ้งซ่อม ─────────────────────┐
           │                                                      │
  (Admin)──┼── (จัดการผู้ใช้)          (จัดการหมวดหมู่)               │
     │     │── (ดู Dashboard)          (มอบหมายช่าง)                 │
     │     │── (ดูคำขอทั้งหมด)                                        │
     │     │                                                      │
 (Technician)── (ดูงานที่ได้รับมอบหมาย)  (เปลี่ยนสถานะงาน)              │
           │                                  ┆<<extend>>           │
           │                             (แนบรูปหลังซ่อม)            │
   (User)──┼── (แจ้งซ่อม) ┄┄<<extend>>┄┄ (แนบไฟล์)                    │
           │── (แก้ไข/ลบคำขอของตัวเอง)  (ค้นหา/กรองคำขอ)               │
           │                                                      │
           │   ทุก use case ┄┄<<include>>┄┄► (เข้าสู่ระบบ)             │
           └──────────────────────────────────────────────────────┘
```
- **include** = ต้องทำเสมอ (ทุกอย่างต้อง Login ก่อน)
- **extend** = ทำหรือไม่ก็ได้ (แนบไฟล์ตอนแจ้งซ่อม)

---

## 3. ข้อ 4.2 Database Design + Class Diagram (5 คะแนน)

**เกณฑ์**: ≥ 3 ตาราง (1) · ความสัมพันธ์เหมาะสม (1) · Data Type เหมาะสม (1) · Class Diagram ถูกต้องสมบูรณ์ (1) · ตั้งชื่อตาราง/ฟิลด์ตามมาตรฐาน (1)

### 3.1 `db/schema.sql`
```sql
SET NAMES utf8mb4;

-- ผู้ใช้ทุกระดับ แยกด้วย role
CREATE TABLE users (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username       VARCHAR(50)  NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  full_name      VARCHAR(100) NOT NULL,
  role           ENUM('admin','technician','user') NOT NULL DEFAULT 'user',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- หมวดหมู่งานซ่อม
CREATE TABLE categories (
  id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name  VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- คำขอแจ้งซ่อม (ตารางหลัก)
CREATE TABLE repair_requests (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title          VARCHAR(150) NOT NULL,
  description    TEXT NULL,
  status         ENUM('pending','in_progress','done') NOT NULL DEFAULT 'pending',
  category_id    INT UNSIGNED NOT NULL,
  requester_id   INT UNSIGNED NOT NULL,
  technician_id  INT UNSIGNED NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_requests_category   FOREIGN KEY (category_id)   REFERENCES categories(id),
  CONSTRAINT fk_requests_requester  FOREIGN KEY (requester_id)  REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_requests_technician FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_requests_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ไฟล์แนบของคำขอ (1 คำขอมีได้หลายไฟล์)
CREATE TABLE attachments (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  request_id     INT UNSIGNED NOT NULL,
  original_name  VARCHAR(255) NOT NULL,
  stored_name    VARCHAR(255) NOT NULL,
  mime_type      VARCHAR(100) NOT NULL,
  size_bytes     INT UNSIGNED NOT NULL,
  uploaded_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_attachments_request FOREIGN KEY (request_id) REFERENCES repair_requests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- (เฉพาะแข่ง IoT) ข้อมูลเซนเซอร์ — ดู 03 §4
CREATE TABLE sensor_logs (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  device_id    VARCHAR(50)   NOT NULL,
  temperature  DECIMAL(5,2)  NOT NULL,
  humidity     DECIMAL(5,2)  NULL,
  pressure     DECIMAL(7,2)  NOT NULL,
  altitude     DECIMAL(7,2)  NULL,
  recorded_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sensor_logs_recorded_at (recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ข้อมูลตัวอย่าง: รหัสผ่านทุกบัญชี = 12345678 (hash แบบ scrypt ที่ backend ใช้ — ดู 05 §2.3)
INSERT INTO users (username, password_hash, full_name, role) VALUES
 ('admin', 'scrypt$bbffa1cfabfed1b4aa8c2707f195ef10$d7501fbbc4024feabe19395b9afbf8a37dd69f5b86c126bef9a1afe1b2f1f920b627ce5d12b59d6ad474c36877011684cb6e83ebfe20d685fdcd5e4ae8e71cc6', 'ผู้ดูแลระบบ', 'admin'),
 ('tech1', 'scrypt$bbffa1cfabfed1b4aa8c2707f195ef10$d7501fbbc4024feabe19395b9afbf8a37dd69f5b86c126bef9a1afe1b2f1f920b627ce5d12b59d6ad474c36877011684cb6e83ebfe20d685fdcd5e4ae8e71cc6', 'ช่างสมชาย', 'technician'),
 ('user1', 'scrypt$bbffa1cfabfed1b4aa8c2707f195ef10$d7501fbbc4024feabe19395b9afbf8a37dd69f5b86c126bef9a1afe1b2f1f920b627ce5d12b59d6ad474c36877011684cb6e83ebfe20d685fdcd5e4ae8e71cc6', 'สมหญิง ใจดี', 'user');

INSERT INTO categories (name) VALUES ('ไฟฟ้า'), ('ประปา'), ('คอมพิวเตอร์'), ('อาคารสถานที่');

INSERT INTO repair_requests (title, description, status, category_id, requester_id, technician_id) VALUES
 ('หลอดไฟห้อง 301 ดับ', 'ดับ 2 หลอด', 'pending', 1, 3, NULL),
 ('ก๊อกน้ำห้องน้ำชาย รั่ว', 'น้ำหยดตลอดเวลา', 'in_progress', 2, 3, 2),
 ('คอมพิวเตอร์ห้อง Lab 2 เปิดไม่ติด', 'เครื่องที่ 5', 'done', 3, 3, 2);
```
> สร้าง hash ใหม่เองได้ด้วย `node -e "const c=require('crypto');const s=c.randomBytes(16).toString('hex');console.log('scrypt\$'+s+'\$'+c.scryptSync('รหัสใหม่',s,64).toString('hex'))"`

### 3.2 เหตุผลการเลือก Data Type (ใช้ตอบกรรมการ)
| ฟิลด์ | ชนิด | เหตุผล |
|---|---|---|
| `id` | `INT UNSIGNED AUTO_INCREMENT` | ไม่ติดลบ, รันเลขอัตโนมัติ (`BIGINT` สำหรับ sensor_logs เพราะข้อมูลเยอะมาก) |
| `username` | `VARCHAR(50) UNIQUE` | ความยาวไม่คงที่, ห้ามซ้ำ |
| `password_hash` | `VARCHAR(255)` | เก็บ hash ไม่เก็บรหัสจริง เผื่อความยาวของอัลกอริทึม |
| `role`, `status` | `ENUM` | ค่าถูกจำกัดไว้ชัดเจน ป้องกันค่าผิด |
| `description` | `TEXT` | ข้อความยาวไม่จำกัด |
| `temperature` | `DECIMAL(5,2)` | ทศนิยมแน่นอน 2 ตำแหน่ง (FLOAT มีปัดเศษ) |
| `size_bytes` | `INT UNSIGNED` | ขนาดไฟล์สูงสุด ~4 GB |
| `created_at` | `DATETIME DEFAULT CURRENT_TIMESTAMP` | ใส่เวลาให้อัตโนมัติ |

### 3.3 มาตรฐานการตั้งชื่อ (Naming Convention)
| สิ่งที่ตั้งชื่อ | รูปแบบ | ตัวอย่าง |
|---|---|---|
| ตาราง | snake_case, **พหูพจน์** | `users`, `repair_requests` |
| คอลัมน์ | snake_case | `full_name`, `created_at` |
| Primary key | `id` | |
| Foreign key | `<ชื่อตารางเอกพจน์>_id` | `category_id`, `request_id` |
| Constraint/Index | `fk_<ตาราง>_<ความหมาย>`, `idx_<ตาราง>_<คอลัมน์>` | `fk_requests_category` |
| ตัวแปร/ฟังก์ชัน JS | camelCase | `requesterId`, `findById()` |
| Class | PascalCase | `RepairRequest` |
| API Endpoint | kebab-case, คำนามพหูพจน์ | `/api/repair-requests` → ในคู่มือย่อเป็น `/api/requests` |

### 3.4 ER Diagram
```mermaid
erDiagram
  users ||--o{ repair_requests : "แจ้ง (requester_id)"
  users |o--o{ repair_requests : "รับงาน (technician_id)"
  categories ||--o{ repair_requests : "จัดหมวด"
  repair_requests ||--o{ attachments : "มีไฟล์แนบ"
  users {
    int id PK
    varchar username UK
    varchar password_hash
    varchar full_name
    enum role
    datetime created_at
  }
  categories {
    int id PK
    varchar name UK
  }
  repair_requests {
    int id PK
    varchar title
    text description
    enum status
    int category_id FK
    int requester_id FK
    int technician_id FK
    datetime created_at
  }
  attachments {
    int id PK
    int request_id FK
    varchar original_name
    varchar stored_name
    varchar mime_type
    int size_bytes
  }
```
> ทางลัด: เอา `schema.sql` ไป import ใน **drawDB / ChartDB** (กรรมการเตรียมไว้) → ได้ ER อัตโนมัติ

### 3.5 Class Diagram
```mermaid
classDiagram
  class Role {
    <<enumeration>>
    admin
    technician
    user
  }
  class Status {
    <<enumeration>>
    pending
    in_progress
    done
  }
  class User {
    +int id
    +string username
    -string passwordHash
    +string fullName
    +Role role
    +datetime createdAt
    +login(username, password) string
    +verifyPassword(password) bool
  }
  class Category {
    +int id
    +string name
  }
  class RepairRequest {
    +int id
    +string title
    +string description
    +Status status
    +int categoryId
    +int requesterId
    +int technicianId
    +datetime createdAt
    +create()
    +update()
    +assign(technicianId)
    +changeStatus(status)
    +delete()
  }
  class Attachment {
    +int id
    +int requestId
    +string originalName
    +string storedName
    +string mimeType
    +int sizeBytes
    +upload(file)
    +replace(file)
    +remove()
  }
  User "1" --> "0..*" RepairRequest : แจ้งซ่อม
  User "0..1" --> "0..*" RepairRequest : รับผิดชอบ
  Category "1" --> "0..*" RepairRequest : จัดหมวด
  RepairRequest "1" *-- "0..*" Attachment : composition
  User ..> Role
  RepairRequest ..> Status
```
อธิบาย: `+` public · `-` private · `*--` **composition** (ลบคำขอ → ไฟล์แนบหายด้วย ตรงกับ `ON DELETE CASCADE`) · `"1" --> "0..*"` multiplicity

---

## 4. ข้อ 4.3 ออกแบบหน้าจอ Draw.io (5 คะแนน)

**เกณฑ์**: Template Layout หน้าผู้ดูแล (1) · ผู้ใช้ระดับ 1 (1) · ผู้ใช้ระดับ 2 (1) · Dashboard/Overview (1) · Login (1)

Draw.io → แถบซ้าย **More Shapes → ✅ Mockups** (หน้าเว็บ) และ **✅ Android / iOS** (ถ้าระดับชาติต้องทำ Mobile) → ใช้ Browser Window, Button, Text Input, Table, Combo box, Icon

หลักการ Layout เดียวกันทุกหน้า (ให้ดูเป็นระบบเดียวกัน = "Template"):
```
┌────────────────────────────────────────────────────────────────┐
│ ☰  ระบบแจ้งซ่อม                         👤 ชื่อผู้ใช้ (role) [ออก] │  ← App Bar
├──────────────┬─────────────────────────────────────────────────┤
│ เมนูตาม role  │  หัวข้อหน้า                         [+ ปุ่มหลัก]  │
│ • Dashboard  │  ┌───────────────────────────────────────────┐  │
│ • ...        │  │ เนื้อหา                                    │  │
│              │  └───────────────────────────────────────────┘  │
└──────────────┴─────────────────────────────────────────────────┘
  (มือถือ: เมนูซ้ายยุบเป็นปุ่ม ☰)
```

### 4.1 หน้า Login
```
┌──────────────────────────────┐
│        🔧 ระบบแจ้งซ่อม          │
│  ชื่อผู้ใช้  [______________]   │
│  รหัสผ่าน  [______________] 👁 │
│  ⚠ ข้อความผิดพลาด (สีแดง)        │
│        [   เข้าสู่ระบบ   ]       │
└──────────────────────────────┘
```

### 4.2 หน้า Dashboard / Overview
```
│ Dashboard                                                    │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐              │
│ │ทั้งหมด 25│ │รอ 8      │ │กำลังซ่อม 5│ │เสร็จ 12  │  ← Stat Cards │
│ └─────────┘ └─────────┘ └─────────┘ └─────────┘              │
│ ┌──── กราฟแท่ง: จำนวนตามหมวด ────┐ ┌── คำขอล่าสุด 5 รายการ ──┐    │
│ └─────────────────────────────┘ └──────────────────────┘    │
```

### 4.3 หน้าผู้ดูแลระบบ (จัดการผู้ใช้ / คำขอทั้งหมด)
```
│ จัดการผู้ใช้                                  [+ เพิ่มผู้ใช้]   │
│ 🔍[ค้นหาชื่อ...]  ระดับ:[ทั้งหมด ▼]                          │
│ ┌────┬──────────┬────────────┬──────────┬─────────────┐    │
│ │ #  │ username │ ชื่อ-สกุล    │ ระดับ     │ จัดการ        │    │
│ │ 1  │ admin    │ ผู้ดูแลระบบ   │ admin    │ ✏️ 🗑          │    │
│ └────┴──────────┴────────────┴──────────┴─────────────┘    │
│                    « 1 2 3 »  แสดง [10 ▼] รายการ              │
│ ── Dialog ยืนยันการลบ: "ต้องการลบผู้ใช้ admin ใช่หรือไม่?" [ยกเลิก][ลบ] ── │
```

### 4.4 หน้าผู้ใช้งานระดับ 1 (ช่าง — งานที่ได้รับมอบหมาย)
```
│ งานซ่อมของฉัน         สถานะ:[ทั้งหมด ▼] 🔍[ค้นหา...]          │
│ ┌─────────────────────────────┬──────────┬───────────────┐  │
│ │ หัวข้อ                        │ สถานะ     │ เปลี่ยนสถานะ    │  │
│ │ ก๊อกน้ำห้องน้ำชาย รั่ว          │ 🟡 กำลังซ่อม│ [เสร็จแล้ว ▼]   │  │
│ └─────────────────────────────┴──────────┴───────────────┘  │
```

### 4.5 หน้าผู้ใช้งานระดับ 2 (ผู้แจ้ง — ฟอร์มแจ้งซ่อม + รายการของฉัน)
```
│ แจ้งซ่อมใหม่                                                │
│ หัวข้อ*     [_______________________]  (อย่างน้อย 5 ตัวอักษร)  │
│ หมวดหมู่*   [เลือกหมวด ▼]                                    │
│ รายละเอียด  [_______________________]                       │
│ ไฟล์แนบ     [📎 เลือกไฟล์] (jpg, png, pdf ไม่เกิน 5 MB)        │
│                                  [ยกเลิก] [บันทึก]           │
```

---

## 5. ข้อ 4.4 ออกแบบ RESTful API (README.md) (5 คะแนน)

**เกณฑ์**: ใช้ GET/POST/PUT/PATCH/DELETE เหมาะสม (1) · ชื่อ endpoint สื่อความหมายและสอดคล้อง (1) · ตัวอย่าง Response Body ตรงกับ HTTP Status (1) · ออกแบบรองรับ Error เช่น 401, 404 (1) · มีแนวทางความปลอดภัย JWT/สิทธิ์ (1)

คัดลอกโครงด้านล่างไปเป็น `README.md` ที่ root ของ repo แล้วแก้ตามโจทย์

````markdown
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
````

---

## ✅ Checklist ส่วนที่ 4.1–4.4
- [ ] Flowchart 4 แผ่น + Use Case 1 แผ่น (export png)
- [ ] `schema.sql` ≥ 3 ตาราง มี FK · ER Diagram · Class Diagram · ตารางเหตุผล data type
- [ ] UI Mockup 5 หน้า (Login, Dashboard, Admin, ระดับ 1, ระดับ 2)
- [ ] `README.md` API Design มี endpoint ทุก method, ตัวอย่าง response, 401/403/404, ส่วนความปลอดภัย
