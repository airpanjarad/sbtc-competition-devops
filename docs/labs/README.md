# Lab ฝึกซ้อม — แยกตามบทบาทในทีม (พร้อมเฉลย)

Lab ชุดนี้ใช้ **ค่าและโจทย์ต่างจากคู่มือหลัก** โดยตั้งใจ (ทีม `team07`, IP `172.16.x.x`, VLAN 110/120/130, ระบบ "ยืม-คืนอุปกรณ์") เพื่อฝึกให้ **ปรับใช้ได้** เมื่อกรรมการเปลี่ยนค่า ไม่ใช่ท่องจำค่าจากคู่มือ

## ไฟล์ Lab
| คน | บทบาท | โจทย์ | เฉลย | เวลารวม (โดยประมาณ) |
|---|---|---|---|---|
| **A** | Network + Server + CI/CD | [lab-A-infra.md](lab-A-infra.md) | [lab-A-infra-answers.md](lab-A-infra-answers.md) | ~6 ชม. (10 Lab) |
| **B** | Database + Backend + IoT | [lab-B-backend-iot.md](lab-B-backend-iot.md) | [lab-B-backend-iot-answers.md](lab-B-backend-iot-answers.md) | ~6.5 ชม. (11 Lab) |
| **C** | Design + Frontend + Dashboard | [lab-C-frontend.md](lab-C-frontend.md) | [lab-C-frontend-answers.md](lab-C-frontend-answers.md) | ~6 ชม. (9 Lab) |
| **ทีม** | จำลองการแข่งจริง 7 ชม. | [lab-team-mock.md](lab-team-mock.md) | [lab-team-mock-answers.md](lab-team-mock-answers.md) | 7 ชม. + นำเสนอ 30 นาที |

## กติกาการฝึก (ครูผู้ควบคุมช่วยคุม)
1. **ปิดคู่มือและเฉลย** ทำจากความจำ — ติดเกิน 10 นาทีค่อยเปิดดู "คำใบ้" (ชี้ไปหัวข้อในคู่มือ) แล้วจดไว้ว่าติดตรงไหน
2. **จับเวลา** ตามที่แต่ละ Lab กำหนด — ช้ากว่าเวลา 1.5 เท่า = ต้องฝึกซ้ำ
3. ทำเสร็จแล้ว **ตรวจตาม "ตรวจผ่านเมื่อ"** ทุกข้อ (มีคำสั่งตรวจให้) — ผ่านครบจึงนับว่าผ่าน Lab
4. **เปิดเฉลยหลังตรวจเสร็จ** เทียบวิธีทำ ดู "จุดที่พลาดบ่อย" ท้ายเฉลยแต่ละข้อ
5. **ล้างเครื่องทุกครั้งก่อนฝึกซ้ำ** (MikroTik: Reset Configuration · Proxmox: ลบ VM · โปรเจกต์โค้ด: เริ่มโฟลเดอร์ใหม่)
6. บันทึกเวลาที่ทำได้ในตาราง "บันทึกการฝึก" ท้ายไฟล์โจทย์ของตัวเอง → ดูพัฒนาการ

## แผนฝึก 6 สัปดาห์ (แนะนำ)
| สัปดาห์ | A | B | C | ทั้งทีม |
|---|---|---|---|---|
| 1 | A1–A4 (Network) | B1–B4 (DB, API Design, Skeleton, Auth) | C1–C4 (Design, Nuxt, Login) | – |
| 2 | A5–A7 (Proxmox, Linux, DNS) | B5–B7 (CRUD, Loan flow, Test) | C5–C7 (List, Form, Loan page) | – |
| 3 | A8–A9 (HTTPS, GitLab, CI) | B8–B11 (MQTT, ESP32, Node-RED, API) | C8–C9 (IoT Dashboard, E2E) | สรุปปัญหาที่เจอ |
| 4 | A10 (ทำ A1–A9 ต่อเนื่องจับเวลา) | ทำ B3–B7 ซ้ำจับเวลา | ทำ C3–C7 ซ้ำจับเวลา | **Mock ครั้งที่ 1** |
| 5 | ฝึกจุดที่ช้า | ฝึกจุดที่ช้า | ฝึกจุดที่ช้า | **Mock ครั้งที่ 2** + ซ้อมนำเสนอ |
| 6 | – | – | – | **Mock ครั้งที่ 3** (เปลี่ยนโจทย์) + ซ้อมตอบคำถาม |

## ค่าที่ใช้ใน Lab ทุกไฟล์ ("ค่าที่กรรมการกำหนด" สมมติ)
| รายการ | ค่า |
|---|---|
| ทีม / Domain | `team07` / `team07.lab` |
| เครือข่ายกรรมการ (WAN) | `192.168.200.0/24` · Gateway/DNS `192.168.200.1` · Router WAN `192.168.200.107` |
| VLAN | **110** SERVER `172.16.110.0/24` · **120** DEV `172.16.120.0/24` · **130** GUEST `172.16.130.0/24` (Gateway = `.1` ทุกวง) |
| DHCP Range | `.50 – .150` ทุกวง |
| Switch mgmt | `172.16.110.2` |
| เครื่อง Admin (จอง IP) | `172.16.120.20` |
| Proxmox | `172.16.110.10` |
| VM 1 (GitLab) | VMID 201 · hostname `srv-git` · `172.16.110.11` |
| VM 2 (Production) | VMID 202 · hostname `srv-prod` · `172.16.110.12` |
| SSH Port / User | `2299` / `judge01`, `judge02` (+ `devops` สำหรับทีม) |
| Subdomain | `git` (GitLab) · `reg` (Registry) · `regui` · `dns` · `web` (Frontend) · `api` (Backend) · `flow` (Node-RED) |
| GitLab SSH Port | `2223` |
| MQTT Topic prefix | `team07/` |
| ระบบที่พัฒนา | **ระบบยืม-คืนอุปกรณ์** — `admin` (ผู้ดูแล) · `staff` (ระดับ 1: อนุมัติ/รับคืน) · `borrower` (ระดับ 2: ขอยืม) |
