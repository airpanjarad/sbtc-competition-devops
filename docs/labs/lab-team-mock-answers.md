# เฉลย + ใบให้คะแนน — Mock Competition (ระบบลงทะเบียนอบรม)

> สำหรับครูผู้ควบคุม · โจทย์: [lab-team-mock.md](lab-team-mock.md) · ใช้เกณฑ์ **แบบมี IoT (100 คะแนน)**
> ส่วนที่ 1–2 ใช้คำสั่งเดียวกับเฉลย Lab A เปลี่ยนค่าเป็น team15 · ส่วน 3–4 ดัดแปลงจากเฉลย Lab B/C (หลักสูตร ≈ อุปกรณ์, ใบสมัคร ≈ คำขอยืม)

## ใบให้คะแนน (ครูกรอก)

### ส่วนที่ 1 Network (10)
| ข้อ | รายการ | เต็ม | วิธีตรวจ | ได้ |
|---|---|---|---|---|
| 1.1 | VLAN 15/25/35 เท่านั้น ไม่ใช้ VLAN 1 (VLAN ละ 0.33) | 1 | Switch `/interface bridge vlan print` · `/interface bridge port print` ไม่มี pvid=1 | |
| 1.2 | IP ครบ 3 VLAN (ไม่ครบ = 0) | 1 | Router `/ip address print` | |
| 1.2 | Routing ข้าม VLAN ครบ (ไม่ครบ = 0) | 1 | PC dev ping 192.168.15.20 และ 192.168.35.1 | |
| 1.3 | DHCP 1 VLAN | 1 | PC dev `ipconfig /all` ได้ 192.168.25.1xx | |
| 1.3 | DHCP 2 VLAN (dev + server) | 1 | เสียบเครื่องที่พอร์ต VLAN 15 ได้ 192.168.15.1xx | |
| 1.3 | Snooping: DHCP Server เฉพาะพอร์ตที่กำหนด | 1 | `/interface bridge port print where trusted=yes` มีแค่ uplink | |
| 1.4 | NAT ทุก VLAN | 1 | ทุก VLAN ping 10.99.0.1 | |
| 1.5 | Standard: guest เข้า dev ไม่ได้ | 1 | guest ping เครื่อง dev → timeout | |
| 1.5 | Extended: guest เข้า server เฉพาะ DNS/HTTPS/MQTT | 1 | guest `nslookup` ได้ · `ssh -p 2015` ไม่ได้ | |
| 1.5 | ป้องกัน server (dev เฉพาะพอร์ตที่กำหนด) | 1 | dev `Test-NetConnection 192.168.15.22 -Port 3306` → False | |

### ส่วนที่ 2 Server/DevOps (20)
| ข้อ | รายการ | เต็ม | วิธีตรวจ | ได้ |
|---|---|---|---|---|
| 2.1 | Proxmox GUI ใช้ได้ | 1 | `https://192.168.15.20:8006` | |
| 2.1 | VM ตามผัง | 1 | `qm list` มี gitlab-srv, prod-srv | |
| 2.1 | IP Proxmox ตามกำหนด | 1 | 192.168.15.20 | |
| 2.2 | Linux บูตได้ + เปิดเองหลัง Proxmox รีบูต | 1 | ครูสั่ง `reboot` Proxmox แล้วดู `qm list` | |
| 2.2 | IP static ตามผัง | 1 | `ip -br a` ใน VM | |
| 2.2 | hostname + domain | 1 | `hostname -f` = gitlab-srv.team15.lab | |
| 2.3 | เปิด SSH | 1 | `systemctl status ssh` | |
| 2.3 | user examiner1, examiner2 | 1 | `getent group sudo` | |
| 2.3 | remote ด้วย user + พอร์ต 2015 | 1 | `ssh -p 2015 examiner1@192.168.15.21` | |
| 2.3 | UFW ตามกำหนด | 1 | `sudo ufw status verbose` | |
| 2.4 | Docker ใช้ได้ (ps/run/exec) | 1 | ให้ทีมสาธิต | |
| 2.4 | GitLab เข้าเว็บได้ | 1 | `https://gitlab.team15.lab` | |
| 2.4 | สร้าง user GitLab + เข้า UI | 1 | login ด้วย user ของทีม | |
| 2.5 | Dockerfile แอป | 1 | ดูไฟล์ + `docker images` | |
| 2.5 | reverse proxy กับ domain (registry, gitlab, frontend, backend) | 1 | เปิด 4 โดเมนแบบ HTTPS ไม่มีคำเตือน | |
| 2.5 | compose หลาย service | 1 | `deploy/docker-compose.prod.yml` มี db + backend + frontend | |
| 2.6 | `.gitlab-ci.yml` 4 stage เขียนถูก | 1 | ดูไฟล์ | |
| 2.7 | push แล้ว trigger | 0.5 | ครูให้ทีม push commit ใหม่ต่อหน้า | |
| 2.7 | 4 stage ทำงานจริงทั้งหมด (ไม่ครบ = 0) | 2 | Pipelines เขียว 4 วง | |
| 2.7 | build image ได้ | 0.5 | job build ผ่าน · registry มี tag | |

### ส่วนที่ 3 IoT (10)
| ข้อ | รายการ | เต็ม | วิธีตรวจ | ได้ |
|---|---|---|---|---|
| 3.1 | MQTT + ACL/Auth | 1 | `mosquitto_pub` ไม่มี user → not authorised | |
| 3.2 | Pub/Sub ตาม topic | 1 | MQTT Explorer เห็น `team15/room/env` | |
| 3.3 | ESP32 pub ค่า + sub คำสั่งแอร์ | 1 | กดสวิตช์ → LED ติด | |
| 3.4 | Node-RED บันทึกลง DB | 1 | `SELECT COUNT(*) FROM room_env_logs` เพิ่มขึ้น | |
| 3.5 | Node-RED Dashboard + แจ้งเตือนเมื่อ ESP32 ตอบสนอง | 1 | กดสวิตช์ → แจ้งเตือนขึ้น | |
| 3.5 | Web Dashboard 5 หน้าตามที่กำหนด (หน้าละ 1) | 5 | เปิดทีละหน้า ตรงตามสเปก 1–5 (เกจมีแถบสีตามช่วง, ตารางค้นหาตามวันที่ได้) | |

### ส่วนที่ 4 Software (50)
| ข้อ | รายการ | เต็ม | ได้ |
|---|---|---|---|
| 4.1 | Login Flow / admin / วิทยากร / ผู้เข้าอบรม / Use Case (ข้อละ 1) | 5 | |
| 4.2 | ≥3 ตาราง / relation / data type / Class Diagram / การตั้งชื่อ (ข้อละ 1) | 5 | |
| 4.3 | Mockup admin / ระดับ 1 / ระดับ 2 / Dashboard / Login (ข้อละ 1) | 5 | |
| 4.4 | REST method / ชื่อ endpoint / ตัวอย่าง response+status / 401,404 / ความปลอดภัย (ข้อละ 1) | 5 | |
| 4.5 | GET query/path · POST body · upload · JWT login · exception · response มาตรฐาน · comment API ครบ method · ระบุ query/path/body · โครงสร้างดี · ตรวจสิทธิ์ (ข้อละ 1) | 10 | |
| 4.6 | Responsive · Login JWT · แยก login ตามระดับ · เพิ่มข้อมูล · แนบไฟล์ · แก้ไข · แก้ไฟล์แนบ · ยืนยันก่อนลบ · ข้อมูลตามสิทธิ์ · ค้นหา/Filter · แบ่งหน้า · validate · error frontend · แปลง error backend (ข้อละ 1) | 14 | |
| 4.6 | Dockerfile backend · unit+integration test · E2E · branch strategy (ข้อละ 1) | 4 | |
| 4.6 | ความสมบูรณ์ทั้งระบบ | 2 | |

### ส่วนที่ 5 นำเสนอ (10) — ตอบคำถาม 3 · การทำงานร่วมกัน 3 · บุคลิกภาพ 3 · ตรงเวลา 1
**รวม ____ / 100** · ≥ 80 ทอง · 70–79 เงิน · 60–69 ทองแดง

---

## แนวเฉลยส่วนที่ 1 (Router — คำสั่งสำคัญ, ค่า team15)
```routeros
/system identity set name=R-TEAM15
/ip address add address=10.99.0.115/24 interface=ether1
/ip route add dst-address=0.0.0.0/0 gateway=10.99.0.1
/interface list add name=WAN
/interface list add name=LAN
/interface list member add list=WAN interface=ether1
/interface vlan add name=vlan15-server vlan-id=15 interface=ether2
/interface vlan add name=vlan25-dev    vlan-id=25 interface=ether2
/interface vlan add name=vlan35-guest  vlan-id=35 interface=ether2
/interface list member add list=LAN interface=vlan15-server
/interface list member add list=LAN interface=vlan25-dev
/interface list member add list=LAN interface=vlan35-guest
/ip address add address=192.168.15.1/24 interface=vlan15-server
/ip address add address=192.168.25.1/24 interface=vlan25-dev
/ip address add address=192.168.35.1/24 interface=vlan35-guest
/ip pool add name=pool-server ranges=192.168.15.100-192.168.15.200
/ip pool add name=pool-dev    ranges=192.168.25.100-192.168.25.200
/ip pool add name=pool-guest  ranges=192.168.35.100-192.168.35.200
/ip dhcp-server add name=dhcp-server interface=vlan15-server address-pool=pool-server disabled=no
/ip dhcp-server add name=dhcp-dev    interface=vlan25-dev    address-pool=pool-dev    disabled=no
/ip dhcp-server add name=dhcp-guest  interface=vlan35-guest  address-pool=pool-guest  disabled=no
/ip dhcp-server network add address=192.168.15.0/24 gateway=192.168.15.1 dns-server=192.168.15.21 domain=team15.lab
/ip dhcp-server network add address=192.168.25.0/24 gateway=192.168.25.1 dns-server=192.168.15.21 domain=team15.lab
/ip dhcp-server network add address=192.168.35.0/24 gateway=192.168.35.1 dns-server=192.168.15.21 domain=team15.lab
/ip firewall nat add chain=srcnat src-address=192.168.0.0/16 out-interface-list=WAN action=masquerade
/ip firewall address-list add list=MGMT address=192.168.15.0/24
/ip firewall address-list add list=MGMT address=192.168.25.10
/ip firewall filter
add chain=forward action=accept connection-state=established,related,untracked
add chain=forward action=drop connection-state=invalid
add chain=forward action=drop src-address=192.168.35.0/24 out-interface=vlan25-dev comment="STD: guest -X-> dev"
add chain=forward action=accept src-address=192.168.35.0/24 dst-address=192.168.15.21 protocol=udp dst-port=53
add chain=forward action=accept src-address=192.168.35.0/24 dst-address=192.168.15.21 protocol=tcp dst-port=53,443
add chain=forward action=accept src-address=192.168.35.0/24 dst-address=192.168.15.22 protocol=tcp dst-port=1883
add chain=forward action=drop src-address=192.168.35.0/24 dst-address=192.168.15.0/24 comment="EXT: guest -X-> server"
add chain=forward action=accept src-address-list=MGMT dst-address=192.168.15.2 protocol=tcp dst-port=8291,22,80
add chain=forward action=accept src-address=192.168.25.0/24 dst-address=192.168.15.0/24 protocol=tcp dst-port=80,443,2015,2222,8006,1883
add chain=forward action=accept src-address=192.168.25.0/24 dst-address=192.168.15.21 protocol=udp dst-port=53
add chain=forward action=accept src-address=192.168.25.0/24 dst-address=192.168.15.0/24 protocol=icmp
add chain=forward action=drop src-address=192.168.25.0/24 dst-address=192.168.15.0/24 comment="SRV: dev -X-> server"
add chain=input action=accept connection-state=established,related,untracked
add chain=input action=drop connection-state=invalid
add chain=input action=accept protocol=icmp
add chain=input action=accept protocol=udp dst-port=67 in-interface-list=LAN
add chain=input action=accept protocol=tcp dst-port=8291,22,80 src-address-list=MGMT
add chain=input action=drop
```
> ⚠️ ข้อสังเกตสำหรับครู: ถ้าทีมตั้ง DNS ใน DHCP เป็น `192.168.15.21` ก่อน DNS server พร้อม เครื่องลูกข่ายจะ resolve ชื่อไม่ได้ช่วงแรก — ทีมที่ดีจะใช้ `10.99.0.1` ไปก่อนแล้วค่อยเปลี่ยน
> NAT ใช้ `192.168.0.0/16` ได้เพราะทุก VLAN อยู่ใน 192.168.x.x (หรือใส่ 3 กฎแยกก็ถูก)

Switch: เหมือนเฉลย A2 แต่ VLAN 15/25/35, mgmt `192.168.15.2`, gateway `192.168.15.1`
ส่วนที่ 2: เหมือนเฉลย A5–A9 เปลี่ยนค่า (IP, hostname, พอร์ต 2015, user examiner1/2, `external_url 'https://gitlab.team15.lab'`, registry `registry.team15.lab`, `DEPLOY_HOST: 192.168.15.22`, `DEPLOY_PORT: "2015"`)

---

## แนวเฉลยส่วนที่ 4 — ฐานข้อมูล
```sql
SET NAMES utf8mb4;
CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role ENUM('admin','instructor','trainee') NOT NULL DEFAULT 'trainee',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE courses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  description TEXT NULL,
  course_date DATE NOT NULL,
  seats SMALLINT UNSIGNED NOT NULL,
  room VARCHAR(50) NOT NULL,
  instructor_id INT UNSIGNED NOT NULL,
  poster_name VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_courses_instructor FOREIGN KEY (instructor_id) REFERENCES users(id),
  INDEX idx_courses_date (course_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE registrations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  course_id INT UNSIGNED NOT NULL,
  trainee_id INT UNSIGNED NOT NULL,
  reason VARCHAR(255) NOT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  attendance ENUM('unknown','present','absent') NOT NULL DEFAULT 'unknown',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_registrations_course  FOREIGN KEY (course_id)  REFERENCES courses(id),
  CONSTRAINT fk_registrations_trainee FOREIGN KEY (trainee_id) REFERENCES users(id),
  CONSTRAINT uq_registrations_course_trainee UNIQUE (course_id, trainee_id)    -- สมัครซ้ำไม่ได้
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE registration_files (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  registration_id INT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes INT UNSIGNED NOT NULL,
  uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_registration_files_registration FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE room_env_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  device_id VARCHAR(50) NOT NULL,
  temperature DECIMAL(5,2) NOT NULL,
  humidity DECIMAL(5,2) NULL,
  pressure DECIMAL(7,2) NOT NULL,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_room_env_logs_recorded_at (recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```
จุดที่ครูควรดู: มี `UNIQUE (course_id, trainee_id)` (กติกาสมัครซ้ำ) · `seats` เป็น `SMALLINT UNSIGNED` · `course_date` เป็น `DATE`

## แนวเฉลยส่วนที่ 4 — API (ดัดแปลงจากเฉลย Lab B6)
| Method | Endpoint | สิทธิ์ | หมายเหตุ |
|---|---|---|---|
| GET | `/api/courses?search=&open=1&page=&limit=` | ทุก role | instructor เห็นเฉพาะ `instructor_id = ตัวเอง` · `open=1` = `course_date > CURDATE()` |
| POST / PUT / DELETE | `/api/courses`, `/api/courses/:id` | admin | multipart + `poster` |
| GET | `/api/registrations?status=&course_id=&page=` | ทุก role | trainee = ของตัวเอง · instructor = ของหลักสูตรที่ตัวเองสอน |
| POST | `/api/registrations` | trainee | multipart: `course_id`, `reason`, `file?` · ซ้ำ → 409 (ER_DUP_ENTRY) · เลยกำหนด → 400 |
| PUT / DELETE | `/api/registrations/:id` | เจ้าของ (pending), admin | |
| PATCH | `/api/registrations/:id/approve` | instructor (ของตัวเอง), admin | ที่นั่งเต็ม → 409 |
| PATCH | `/api/registrations/:id/reject` | instructor, admin | |
| PATCH | `/api/registrations/:id/attendance` | instructor, admin | body `{ attendance: "present" \| "absent" }` · เฉพาะ approved และ `course_date <= CURDATE()` |
| GET | `/api/dashboard/stats` | admin, instructor | |
| GET | `/api/room-env/latest`, `/history?minutes=60`, `/hourly`, `/?from=&to=&page=` | ทุก role | สำหรับ Web Dashboard 5 หน้า |

ตรวจที่นั่งก่อนอนุมัติ (แนวคิดเดียวกับเฉลย B6):
```js
const [[course]] = await pool.query('SELECT seats, instructor_id FROM courses WHERE id = ?', [reg.course_id]);
if (req.user.role === 'instructor' && course.instructor_id !== req.user.id) throw new AppError(403, 'ไม่ใช่หลักสูตรของคุณ');
const [[{ approved }]] = await pool.query(
  "SELECT COUNT(*) AS approved FROM registrations WHERE course_id = ? AND status = 'approved'", [reg.course_id]);
if (approved >= course.seats) throw new AppError(409, 'ที่นั่งเต็มแล้ว');
await pool.query("UPDATE registrations SET status = 'approved' WHERE id = ? AND status = 'pending'", [reg.id]);
```
ตารางประวัติค้นหาตามช่วงวันที่ (Web Dashboard หน้า 5):
```js
// GET /api/room-env?from=2026-12-01&to=2026-12-09&page=1&limit=10
const where = []; const params = [];
if (req.query.from) { where.push('recorded_at >= ?'); params.push(`${req.query.from} 00:00:00`); }
if (req.query.to)   { where.push('recorded_at <= ?'); params.push(`${req.query.to} 23:59:59`); }
```
Web Dashboard หน้า 4 (เกจแถบสี) ใช้ doughnut ครึ่งวงแบบเฉลย C8 โดยเลือกสีตามค่า:
```js
const color = t <= 27 ? '#43a047' : t <= 30 ? '#fdd835' : '#e53935'
```

## สิ่งที่ครูควรสังเกตระหว่าง Mock (ใช้ให้ feedback)
| สัญญาณ | แปลว่า |
|---|---|
| 11:00 แล้วยังไม่ได้ `docker pull`/`npm install` ครบ | วางแผนช่วงมีเน็ตไม่ดี → ฝึกแผน 2 ชม. แรก |
| B กับ C ทะเลาะเรื่องชื่อฟิลด์/รูปแบบ response | ไม่ได้ตกลง API contract ตอนเริ่ม |
| Pipeline พังที่ stage build หลัง 11:00 | ไม่ได้ build ครั้งแรกตอนมีเน็ต (ดู [02 §10.7](../02-server-devops.md#107-pipeline-กับช่วงที่ไม่มีอินเทอร์เน็ต-สำคัญ)) |
| 15:45 ยังแก้โค้ดใหญ่ | ไม่หยุดเพิ่มฟีเจอร์ตาม checkpoint 15:30 |
| ทุกอย่างทำงานบน localhost แต่ไม่ทำงานบน `https://app.team15.lab` | ไม่ได้ทดสอบบน production / CORS / API base ผิด |
