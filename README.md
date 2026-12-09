<div align="center">

# 🏆 SBTC Competition DevOps

### คู่มือ + Lab ฝึกซ้อม การแข่งขันทักษะวิชาชีพ รายการที่ 58
**ทักษะเทคโนโลยีสารสนเทศด้านโปรแกรมและเครือข่ายด้วยกระบวนการ DevOps (ระดับ ปวส.)**
ปีการศึกษา 2569–2572 · อ้างอิงเกณฑ์ฉบับปรับปรุง 25 กันยายน 2569

![Rubric](https://img.shields.io/badge/เกณฑ์-แบบมี_IoT_100_คะแนน-1565c0)
![Network](https://img.shields.io/badge/Network-MikroTik_WinBox-293239)
![Backend](https://img.shields.io/badge/Backend-Node.js_·_Express_·_MariaDB-339933)
![Frontend](https://img.shields.io/badge/Frontend-Nuxt_·_Vuetify-00DC82)
![CI/CD](https://img.shields.io/badge/CI/CD-GitLab_4_stage-FC6D26)
![IoT](https://img.shields.io/badge/IoT-ESP32_·_MQTT_·_Node--RED-8F0000)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

**[📘 คู่มือ](docs/README.md)** · **[🧪 Lab + เฉลย](docs/labs/README.md)** · **[📄 PDF](docs/pdf/)** · **[💻 โค้ดตัวอย่าง](examples/repair-system/)**

</div>

---

## 🎯 Repo นี้คืออะไร

ชุดเตรียมทีม 3 คนให้ทำคะแนน **ครบทุกข้อในตารางคะแนน 100 คะแนน** ภายในเวลาแข่ง 7 ชั่วโมง ประกอบด้วย 3 ส่วน:

| | ส่วน | ใช้ทำอะไร |
|---|---|---|
| 📘 | **[คู่มือทีละข้อคะแนน](docs/README.md)** | ทุกข้อในเกณฑ์ → ขั้นตอนทำ + คำสั่ง + อธิบายว่าแต่ละคำสั่งทำอะไร + วิธีตรวจว่าได้คะแนน |
| 🧪 | **[Lab ฝึกซ้อมแยกตามคน + เฉลย](docs/labs/README.md)** | โจทย์ที่ใช้ค่าและระบบต่างจากคู่มือ เพื่อฝึกให้ปรับใช้ได้จริง พร้อมจำลองการแข่ง 7 ชม. และใบให้คะแนน |
| 💻 | **[โค้ดตัวอย่างที่ทดสอบแล้ว](examples/repair-system/)** | ระบบแจ้งซ่อมครบวงจร: Backend, Frontend, IoT, Docker Compose, GitLab CI 4 stage |

> ⚠️ **ห้ามนำอุปกรณ์บันทึกข้อมูลเข้าห้องแข่ง** และเครื่องจะถูกล้างก่อนแข่ง — ทุกอย่างใน repo นี้จึงเป็น **สิ่งที่ต้องซ้อมจนทำเองได้** ไม่ใช่ไฟล์ที่จะ copy เข้าไป

---

## 📊 คะแนนกระจายอยู่ที่ไหน (เกณฑ์แบบมี IoT)

```
Network        ██████████                                          10
Server/DevOps  ████████████████████                                20
IoT            ██████████                                          10
Software       ██████████████████████████████████████████████████  50
นำเสนอ          ██████████                                          10
```

| ส่วน | คะแนน | คู่มือ | Lab |
|---|---|---|---|
| 1. Network — VLAN, Inter-VLAN, DHCP + Snooping, NAT, ACL | 10 | [01b MikroTik (WinBox)](docs/01b-network-mikrotik-winbox.md) · [01 สำรองแบบ Cisco](docs/01-network.md) | [A1–A4](docs/labs/lab-A-infra.md) |
| 2. Server/DevOps — Proxmox, Ubuntu, SSH, Docker, GitLab, HTTPS, CI/CD | 20 | [02](docs/02-server-devops.md) | [A5–A9](docs/labs/lab-A-infra.md) |
| 3. IoT — MQTT, ESP32, Node-RED, Web Dashboard 5 แบบ | 10 | [03](docs/03-iot.md) | [B8–B11](docs/labs/lab-B-backend-iot.md) · [C8](docs/labs/lab-C-frontend.md) |
| 4. Software — ออกแบบ, Backend API, Frontend, Test, Git | 50 | [04](docs/04-software-design.md) · [05](docs/05-backend.md) · [06](docs/06-frontend.md) · [07](docs/07-testing-git.md) | [B1–B7](docs/labs/lab-B-backend-iot.md) · [C1–C9](docs/labs/lab-C-frontend.md) |
| 5. การนำเสนอ | 10 | [08](docs/08-presentation.md) | [Mock](docs/labs/lab-team-mock.md) |

ตารางจับคู่ทุกข้อคะแนนแบบละเอียด → [docs/README.md](docs/README.md#ตารางจับคู่-ข้อคะแนน--หัวข้อในคู่มือ--แบบมี-iot--100-คะแนน)

---

## 👥 แบ่งหน้าที่ในทีม

| คน | บทบาท | งานหลัก | เริ่มอ่าน |
|---|---|---|---|
| 🅰️ **A** | Infra / DevOps | MikroTik → Proxmox → Linux → DNS → GitLab → HTTPS → Registry → Pipeline | [00](docs/00-preparation.md) → [01b](docs/01b-network-mikrotik-winbox.md) → [02](docs/02-server-devops.md) → [Lab A](docs/labs/lab-A-infra.md) |
| 🅱️ **B** | Backend + IoT | ฐานข้อมูล → API Design → Express + JWT + Upload → Test → MQTT → ESP32 → Node-RED | [04](docs/04-software-design.md) → [05](docs/05-backend.md) → [03](docs/03-iot.md) → [Lab B](docs/labs/lab-B-backend-iot.md) |
| ©️ **C** | Frontend + Design | Flowchart/UI Mockup → Nuxt → Login ตามสิทธิ์ → CRUD + ไฟล์แนบ → Dashboard → E2E | [04](docs/04-software-design.md) → [06](docs/06-frontend.md) → [07](docs/07-testing-git.md) → [Lab C](docs/labs/lab-C-frontend.md) |

---

## 🗺️ เส้นทางการเตรียมตัว (6 สัปดาห์)

```
สัปดาห์ 1–3   อ่านคู่มือส่วนของตัวเอง + ทำ Lab ทีละข้อ (จับเวลา, ตรวจตาม "ตรวจผ่านเมื่อ", ค่อยเปิดเฉลย)
สัปดาห์ 4     ทำ Lab ของตัวเองต่อเนื่องจับเวลา + Mock ครั้งที่ 1 ทั้งทีม
สัปดาห์ 5     ฝึกจุดที่ช้า + Mock ครั้งที่ 2 + ซ้อมนำเสนอ
สัปดาห์ 6     Mock ครั้งที่ 3 (ครูเปลี่ยนโจทย์) + ซ้อมตอบคำถาม
```
แผนละเอียด → [docs/labs/README.md](docs/labs/README.md#แผนฝึก-6-สัปดาห์-แนะนำ) · แผนวันแข่ง 7 ชั่วโมง + แผน 2 ชั่วโมงแรกที่มีอินเทอร์เน็ต → [docs/00-preparation.md](docs/00-preparation.md)

---

## 📂 โครงสร้าง Repo

```
sbtc-competition-devops/
├── docs/                         📘 คู่มือ (เริ่มที่ docs/README.md)
│   ├── 00-preparation.md            เตรียม Hardware/Software · ผัง IP · แบ่งงาน · แผนเวลา
│   ├── 01b-network-mikrotik-winbox.md   Network ด้วย MikroTik ผ่าน WinBox (ใช้จริง)
│   ├── 01-network.md                Network แบบ MikroTik + Cisco (สำรอง) · มี WinBox/WebFig ทุกขั้น
│   ├── 02-server-devops.md          Proxmox · Ubuntu · DNS · SSH · Docker · GitLab · Caddy · CI/CD
│   ├── 03-iot.md                    MQTT · ESP32 · Node-RED · Web Dashboard
│   ├── 04-software-design.md        Flowchart · Use Case · ER/Class · UI Mockup · API Design
│   ├── 05-backend.md · 06-frontend.md · 07-testing-git.md · 08-presentation.md
│   ├── labs/                     🧪 Lab แยกตามคน (A/B/C) + Mock ทั้งทีม พร้อมเฉลย
│   └── pdf/                      📄 PDF ของทุกไฟล์ด้านบน (รวม labs/)
├── examples/repair-system/       💻 โปรเจกต์ตัวอย่างครบ repo
│   ├── backend/                     Express · JWT · Upload · Jest
│   ├── frontend/                    Nuxt · Vuetify · Pinia · Playwright
│   ├── iot/                         Mosquitto · Node-RED flow · ESP32 sketch
│   ├── db/schema.sql · docker-compose.yml · deploy/ · .gitlab-ci.yml · README.md (API Design)
└── scripts/pdf/                  🛠️ สคริปต์สร้าง PDF จาก docs/
```

---

## 🚀 ลองรันโค้ดตัวอย่าง

ต้องมี Docker และ Node.js 20+
```bash
git clone https://github.com/airpanjarad/sbtc-competition-devops.git
cd sbtc-competition-devops/examples/repair-system
docker compose up -d --build        # MariaDB + phpMyAdmin + Backend + Frontend
```
| บริการ | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:7000/api/health |
| phpMyAdmin | http://localhost:8080 |

บัญชีทดสอบ (รหัส `12345678` ทุกบัญชี): `admin` (ผู้ดูแล) · `tech1` (ช่าง — ระดับ 1) · `user1` (ผู้แจ้ง — ระดับ 2)

---

## ✅ สิ่งที่ทดสอบแล้ว / ยังไม่ได้ทดสอบ

| ส่วน | สถานะ |
|---|---|
| Backend ตัวอย่าง + เฉลย Lab B | ✅ unit test ผ่าน · ✅ ทดสอบทุก route หลักด้วยฐานข้อมูลจำลอง · ⏳ integration test ต้องรันกับ MariaDB จริง |
| Frontend ตัวอย่าง + เฉลย Lab C | ✅ `nuxt build` ผ่าน · ✅ E2E Playwright ผ่านบน Chromium |
| Node-RED flow | ✅ deploy เข้า Node-RED 4 + Dashboard 2.0 สำเร็จ |
| `.gitlab-ci.yml`, docker-compose | ✅ YAML ถูกต้อง · ⏳ ยังไม่ได้รันบน GitLab Runner จริง |
| คำสั่ง MikroTik / Proxmox / Ubuntu · โค้ด ESP32 | ⏳ ยังไม่ได้รันกับอุปกรณ์จริง — ทดสอบตอนซ้อมครั้งแรก แล้วแก้คู่มือตามผลจริง |

---

## 🛠️ แก้คู่มือแล้วสร้าง PDF ใหม่

```bash
cd scripts/pdf
npm install && npx playwright install chromium    # ครั้งแรกครั้งเดียว
npm run build                                     # สร้าง docs/pdf/**/*.pdf ใหม่ทั้งหมด
```

---

<div align="center">

จัดทำโดย **Panjarad Taraka** · เผยแพร่ภายใต้ [MIT License](LICENSE)
แหล่งอ้างอิงเพิ่มเติม: [VECSkill DevOps Guide (วิทยาลัยพณิชยการบางนา)](https://vecskill.bncc.ac.th/)

</div>
