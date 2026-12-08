# 08 — ส่วนที่ 5 การนำเสนอ (10 คะแนน)

| เกณฑ์ | คะแนน |
|---|---|
| ตอบคำถามกรรมการจากชุดคำถาม Backend / Frontend / แนวทางแก้ปัญหา (5 นาที) | 3 |
| นำเสนอวิธีการทำงานร่วมกัน กระจายงานเหมาะสม | 3 |
| บุคลิกภาพ | 3 |
| นำเสนอภายในเวลาที่กำหนด | 1 |

วันที่ 3: นำเสนอไม่เกิน **30 นาที** + ตอบคำถาม **ไม่เกิน 3 ข้อ ใน 10 นาที** (ชุดคำถามเตรียมไว้แล้ว)

---

## 1. โครงการนำเสนอ 30 นาที (เผื่อเวลา จบที่ 25–27 นาที)

| นาที | หัวข้อ | ผู้พูด | สิ่งที่แสดง |
|---|---|---|---|
| 0–2 | แนะนำทีม + บทบาท + ภาพรวมระบบ | A | สไลด์ 1–2: ชื่อ, หน้าที่, Architecture diagram |
| 2–5 | การวางแผนและแบ่งงาน (Kanban/Planka) | A | บอร์ดงาน, timeline 7 ชม., branch strategy |
| 5–10 | Network: VLAN, DHCP+Snooping, NAT, ACL, STP | A | WinBox/CLI จริง + ทดสอบ ping ที่ถูกบล็อก |
| 10–14 | Server & DevOps: Proxmox, DNS, Caddy HTTPS, GitLab, Registry | A | เปิดหน้าเว็บผ่านโดเมนจริง |
| 14–17 | ออกแบบ: Flowchart, Use Case, ER/Class, UI Mockup, API README | B, C | ไฟล์ Draw.io |
| 17–21 | สาธิตระบบจริง (สคริปต์ 07 §4) + Backend/Frontend ที่เด่น | B, C | Production `https://app.team01.lab` |
| 21–24 | **IoT**: ESP32 → MQTT (Auth/ACL) → Node-RED → DB · กดสวิตช์ LED บน Node-RED Dashboard → ไฟติด + แจ้งเตือน · Web Dashboard 5 แบบ | B, C | ESP32 จริง, `https://nodered.team01.lab/dashboard`, `/iot/cards` |
| 24–26 | CI/CD สด: แก้โค้ด → push → 4 stage → deploy · Test (Unit/Integration/E2E) | A, C | GitLab Pipelines, `npx playwright test --headed` |
| 26–27 | สรุป ปัญหาที่เจอและวิธีแก้ ขอบคุณ | ทุกคน | |

> **ทุกคนต้องได้พูด** (เกณฑ์ "การทำงานร่วมกัน") · ซ้อมจับเวลาจริงอย่างน้อย 3 รอบ · ตั้ง timer ให้คนหนึ่งดูเวลา

**สไลด์ไม่เกิน 10 หน้า** — ส่วนใหญ่สาธิตของจริง:
1. ทีม + บทบาท 2. Architecture 3. แผนงาน/Kanban 4. ผังเครือข่าย + IP Plan 5. Pipeline diagram 6. ER/Class 7. สรุปผลทดสอบ 8. ปัญหาที่เจอ & วิธีแก้ 9. ขอบคุณ

## 2. นำเสนอ "การทำงานร่วมกัน" (3 คะแนน) — ต้องเห็นหลักฐาน
- **แผนงาน**: บอร์ด Kanban (Planka/Kanboard ใน Intranet ตามข้อ 3.2.1) มีการ์ดงานพร้อมชื่อผู้รับผิดชอบ คอลัมน์ To do → Doing → Done
- **ตารางแบ่งงาน** (00 §5) และ **Checkpoint ตามเวลา** (00 §7) — เล่าว่าทำตามแผนอย่างไร ติดตรงไหน ช่วยกันอย่างไร
- **Git**: Repository graph, Merge Requests ที่ B/C เปิด → A รีวิว + merge, commit แยกตามคน (`git shortlog -sn`)
- **การสื่อสาร**: ตกลง API contract (README) ก่อนเริ่มเขียน → B กับ C ทำงานขนานกันได้โดยไม่รอกัน

## 3. บุคลิกภาพ (3 คะแนน)
- แต่งกายเรียบร้อยตามระเบียบ · ยืนตรง หันหน้าหากรรมการ ไม่หันหลังให้กรรมการตอนชี้จอ
- ไหว้/ทักทายเมื่อเริ่ม ขอบคุณเมื่อจบ · พูดชัด ช้า ใช้ศัพท์เทคนิคถูกต้อง
- ส่งต่อผู้พูดอย่างราบรื่น ("ต่อไป [ชื่อ] จะนำเสนอส่วน Backend ครับ")
- เมื่อสาธิตพัง: ไม่ตื่น อธิบายสาเหตุ ใช้แผนสำรอง (screenshot/วิดีโอที่อัดไว้ตอนซ้อม — ถ้ากติกาสนามอนุญาต)
- ตอบไม่ได้: "ขออนุญาตอธิบายเท่าที่ทราบครับ..." ดีกว่าเงียบหรือเดา

## 4. คลังคำถามที่น่าจะเจอ + แนวคำตอบ

### Backend
| คำถาม | แนวคำตอบ |
|---|---|
| JWT ทำงานอย่างไร ปลอดภัยอย่างไร | 3 ส่วน header.payload.signature · server ลงนามด้วย secret · แก้ payload แล้ว signature ไม่ตรง verify ไม่ผ่าน · มีวันหมดอายุ · ไม่เก็บข้อมูลลับใน payload · ส่งผ่าน HTTPS |
| 401 กับ 403 ต่างกันอย่างไร | 401 ไม่ได้ยืนยันตัวตน (ไม่มี/token เสีย) · 403 รู้ตัวตนแต่ไม่มีสิทธิ์ |
| PUT กับ PATCH ต่างกันอย่างไร | PUT แทนที่ทั้งรายการ · PATCH แก้บางฟิลด์ (เราใช้ PATCH เปลี่ยนสถานะ) |
| ป้องกัน SQL Injection อย่างไร | ใช้ placeholder `?` ของ mysql2 ไม่ต่อ string + ตรวจข้อมูลด้วย express-validator |
| เก็บรหัสผ่านอย่างไร | hash ด้วย scrypt + salt สุ่ม ไม่เก็บข้อความจริง เทียบด้วย timingSafeEqual |
| ป้องกันอัปโหลดไฟล์อันตรายอย่างไร | จำกัด mimetype (jpg/png/pdf) + ขนาด 5 MB + ตั้งชื่อไฟล์ใหม่ UUID + ไม่รันไฟล์ |
| ถ้าผู้ใช้เดา id ของคนอื่นใน URL | backend ตรวจความเป็นเจ้าของ (`findRequestFor`) ตอบ 403 |
| ทำไมแยก app.js กับ server.js | ให้ supertest import app ไปทดสอบได้โดยไม่ต้องเปิดพอร์ต |
| async/await กับ error handling | ห่อด้วย asyncHandler ส่ง error ไป middleware กลาง ตอบ JSON รูปแบบเดียว |

### Frontend
| คำถาม | แนวคำตอบ |
|---|---|
| เก็บ token ที่ไหน ทำไม | localStorage + Pinia (SPA) · ทางเลือกที่ปลอดภัยกว่าคือ httpOnly cookie (กัน XSS อ่าน token) |
| แยกหน้าตามสิทธิ์อย่างไร | route middleware ตรวจ `meta.roles` + ซ่อนเมนู/ปุ่มตาม role + backend ตรวจซ้ำ |
| ทำ Responsive อย่างไร | Vuetify grid (v-row/v-col breakpoints), useDisplay(), navigation drawer แบบ temporary บนมือถือ |
| Validate ฝั่ง frontend แล้วทำไมต้องทำ backend อีก | frontend เพื่อ UX (รู้เร็ว) แต่ถูกข้ามได้ (ยิง API ตรง) backend คือด่านจริง |
| แบ่งหน้าแบบ server-side ดีอย่างไร | ไม่โหลดข้อมูลทั้งหมดมา เร็วและประหยัดเมื่อข้อมูลเยอะ ส่ง page/limit ไป API |
| จัดการ token หมดอายุ | axios interceptor จับ 401 → logout → พาไปหน้า login พร้อมแจ้งเตือน |

### IoT
| คำถาม | แนวคำตอบ |
|---|---|
| MQTT ทำงานอย่างไร | แบบ publish/subscribe ผ่าน Broker (Mosquitto) — ผู้ส่งกับผู้รับไม่ต้องรู้จักกัน คุยผ่าน topic |
| QoS 0/1/2 ต่างกันอย่างไร | 0 ส่งครั้งเดียวไม่ยืนยัน · 1 อย่างน้อยหนึ่งครั้ง (อาจซ้ำ) · 2 ครั้งเดียวแน่นอน (ช้าสุด) |
| ป้องกัน MQTT อย่างไร | `allow_anonymous false` + password_file (hash) + acl_file จำกัด topic ต่อ user + ACL เครือข่ายเปิดเฉพาะ 1883 จาก guest |
| retained message คืออะไร | broker เก็บข้อความล่าสุดของ topic ไว้ ผู้ subscribe ใหม่ได้ทันที (ใช้กับสถานะ LED) |
| ถ้า ESP32 หลุด Wi-Fi/Broker | ใน `loop()` ตรวจและ reconnect อัตโนมัติ (`connectWiFi`, `connectMQTT`) · `rc=5` คือ user/pass/ACL ผิด |
| ข้อมูลจาก ESP32 ไปถึงหน้าเว็บได้อย่างไร | ESP32 pub JSON → Node-RED sub → function สร้าง INSERT แบบ `?` → MariaDB → Backend `/api/sensors/*` → Nuxt ดึงทุก 5 วินาทีแสดงด้วย Chart.js |

### DevOps / Network / แนวทางแก้ปัญหา
| คำถาม | แนวคำตอบ |
|---|---|
| อธิบาย pipeline 4 stage | build image → test (DB ชั่วคราว + unit/integration) → push ขึ้น registry ของทีม → deploy ด้วย ssh + docker compose pull/up บน srv2 · push/deploy เฉพาะ main |
| ถ้า deploy แล้วพังทำอย่างไร | rollback: เลือก pipeline/tag เก่า → Retry job deploy หรือ `TAG=<sha เก่า> docker compose up -d` (image เก่ายังอยู่ใน registry) |
| ทำไมใช้ reverse proxy | รวมทุกบริการไว้หลัง 443 ด้วยโดเมน, จัดการ HTTPS ที่เดียว, ซ่อนพอร์ตภายใน |
| Docker image กับ container ต่างกัน | image = แม่แบบ (อ่านอย่างเดียว) · container = ตัวที่รันจาก image |
| Standard vs Extended ACL วางตรงไหน | Standard ดู source อย่างเดียว วางใกล้ปลายทาง · Extended ดู src/dst/port วางใกล้ต้นทาง |
| DHCP Snooping กันอะไร | Rogue DHCP server — ยอมรับ DHCP Offer เฉพาะพอร์ต trusted |
| ทำไม UFW กันพอร์ต Docker ไม่ได้ | Docker เขียน iptables เอง ข้าม UFW → ใช้ chain DOCKER-USER หรือ ACL บนเครือข่าย |
| เว็บเข้าไม่ได้ ไล่ปัญหาอย่างไร | ไล่จากล่างขึ้นบน: ping IP → nslookup โดเมน → `docker ps` container ขึ้นไหม → `docker logs` → `curl localhost:port` บนเครื่อง → Caddy log → ACL/firewall |
| Pipeline ค้าง pending | runner offline หรือ tag ไม่ตรง → `gitlab-runner verify`, ตรวจ tags |

## 5. แผนสำรองวันนำเสนอ
- เปิดทุกหน้าที่จะโชว์ไว้ในแท็บล่วงหน้า + login ค้างไว้ทั้ง 3 role (ใช้ browser profile/โหมด incognito แยก)
- ตรวจก่อนขึ้นนำเสนอ: VM ขึ้นครบ, pipeline ล่าสุดเขียว, DNS ตอบ, เวลาเครื่องตรง
- เตรียมคำสั่งตรวจสอบไว้ในไฟล์ข้อความ (copy วางได้ทันที): `show vlan brief`, `docker ps`, `curl -I https://...`
