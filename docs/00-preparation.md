# 00 — การเตรียม Hardware, Software และแผนการแข่ง

## 1. Hardware ที่ทีมต้องนำมาเอง (ข้อ 3.4.1)

| # | อุปกรณ์ | สเปค / รุ่นที่แนะนำ | ใช้ทำอะไร |
|---|---|---|---|
| 1 | **Router** | MikroTik hAP ax² / hAP ac² (RouterOS v7) ตั้งค่าด้วย **WinBox** | ต่อกับเครือข่ายกรรมการ (WAN), **Inter-VLAN Routing**, **NAT**, **DHCP Server ตัวเดียว**, **Firewall (ACL)** |
| 2 | **Switch (MikroTik)** | MikroTik CRS3xx ที่รัน RouterOS v7 (เช่น CRS326-24G-2S+, CRS310) — รุ่นอื่นที่รัน RouterOS ก็ใช้ bridge VLAN filtering ได้เช่นกัน | VLAN (bridge VLAN filtering), **DHCP Snooping**, RSTP + BPDU Guard · คู่มือ: [01b](01b-network-mikrotik-winbox.md) (ถ้าเปลี่ยนเป็น Cisco ดู [01](01-network.md)) |
| 3 | **Access Point** | MikroTik cAP / TP-Link EAP (โหมด AP) — หรือใช้ Wi-Fi ในตัว hAP ([01b §9](01b-network-mikrotik-winbox.md#9-ตัวเลือก-ใช้-wi-fi-ของ-hap-เป็น-ap-ของ-vlan-guest)) | Wi-Fi ของ VLAN guest ให้ **ESP32** ต่อ |
| 4 | **เครื่องแม่ข่าย (VM Host)** | CPU 8 core+, **RAM ≥ 16 GB (แนะนำ 32 GB)**, SSD 500 GB, การ์ดแลน RJ-45 | ลง **Proxmox** แล้วสร้าง **GitLab VM (srv1)** และ **Production VM (srv2)** |
| 5 | **โน้ตบุ๊ก/PC 1 เครื่อง + จอเสริม 1 จอ + Driver** | ส่งก่อน 12:00 วันแรก | เครื่องพัฒนาเครื่องที่ 3 (กรรมการให้มาอีก 2 เครื่อง) |
| 6 | **ชุด IoT** (ปีนี้แข่ง) | ESP32 DevKit + **BME280** (หรือ BMP280) + LED + ตัวต้านทาน 220Ω + สาย jumper + **สาย USB ที่ส่งข้อมูลได้ (ไม่ใช่สายชาร์จอย่างเดียว)** + บอร์ดสำรอง 1 ชุด | ส่วนที่ 3 (10 คะแนน) |
| 7 | สายแลน | Cat5e/Cat6 อย่างน้อย 8 เส้น (สำรองด้วย) | |
| 8 | (ไม่ต้องใช้สาย Console) | WinBox ต่อ MikroTik ด้วย **MAC Address** ได้แม้ยังไม่มี IP | – |

> **ทำไม RAM ต้อง 16 GB ขึ้นไป**: GitLab ใช้ RAM ประมาณ 4–6 GB คนเดียว + Docker service อื่นบน srv1 + Production VM อีก 3–4 GB + Proxmox เอง 1–2 GB

### การแบ่ง RAM/Disk ใน Proxmox (เครื่อง 16 GB)
| VM | vCPU | RAM | Disk | บริการ |
|---|---|---|---|---|
| srv1 (gitlab) | 4 | 9 GB | 80 GB | DNS, Caddy, GitLab, Registry, GitLab Runner |
| srv2 (prod) | 2 | 4 GB | 40 GB | MariaDB, Backend, Frontend (+ MQTT, Node-RED ถ้ามี IoT) |

## 2. สิ่งที่กรรมการเตรียมให้ (ข้อ 3.4.2) — ไม่ต้องนำมาเอง
- เครื่อง PC Windows ทีมละ 2 เครื่อง ที่ลง VSCode, Docker Desktop, Node.js ≥ 18, Draw.io (offline), HeidiSQL, DBeaver ไว้แล้ว
- Registry Server ของกรรมการ (มี image: node, mysql/mariadb/postgres/mongo, nginx/httpd, caddy/NPM, technitium, mosquitto/emqx, node-red, gitlab, gitlab-runner, grafana/prometheus, curl/busybox, registry, joxit/docker-registry-ui)
- Template Node.js (express, cors, dotenv, jsonwebtoken, express-validator, multer, express-fileupload)
- Template Vue (vuetify, @mdi/font, axios, jwt-decode, nuxt, pinia, vue-router)
- แพ็กเกจทดสอบ: Vitest / Supertest / Jest / Playwright / Cypress

## 3. Software ที่ต้องซ้อมให้คล่อง (ติดตั้งในเครื่องซ้อมที่บ้าน/วิทยาลัย)

| กลุ่ม | โปรแกรม | ใช้ทำอะไร |
|---|---|---|
| Network | **WinBox** (MikroTik), **PuTTY / MobaXterm / Tera Term** (Console + SSH) | ตั้ง Router/Switch |
| Virtualization | **Proxmox VE 8.x ISO**, **Ubuntu Server 24.04 LTS ISO** | ลง host และ VM |
| Remote | **OpenSSH** (มีใน Windows 10/11), MobaXterm | SSH เข้า VM |
| Dev | VSCode + Extensions: ESLint, Prettier, DotENV, Thunder Client, Vue - Official, GitLens, Docker, YAML | เขียนโค้ด |
| Runtime | **Node.js 20 LTS**, Git, Docker Desktop | |
| DB | HeidiSQL / DBeaver | ดูข้อมูลใน MariaDB |
| Design | **Draw.io Desktop** | Flowchart, Use Case, ER/Class, UI Mockup |
| IoT | **Arduino IDE 2** + ESP32 board package + Library: `PubSubClient`, `Adafruit BME280`, `Adafruit Unified Sensor`, `ArduinoJson` | เขียนโค้ด ESP32 |
| Test | MQTT Explorer | ทดสอบ pub/sub |

### Docker image ที่ใช้ในคู่มือนี้ (ซ้อม pull ให้ครบ)
```
technitium/dns-server    caddy:2              gitlab/gitlab-ce
registry:2               joxit/docker-registry-ui
node:20-alpine           mariadb:11           phpmyadmin
eclipse-mosquitto:2      nodered/node-red     mcr.microsoft.com/playwright (ถ้ารัน E2E ใน container)
```

## 4. ผัง IP และชื่อ (ค่าตัวอย่าง — วันจริงใช้ของกรรมการ)

```
                [ เครือข่ายกรรมการ 192.168.100.0/24 ]  GW/DNS 192.168.100.1
                       │  Registry กรรมการ: registry.vecskill.ovec
                ether1 │ 192.168.100.101 (WAN)
                ┌──────┴───────────┐
                │ R-TEAM01 (hAP)   │  Inter-VLAN + NAT + DHCP Server + Firewall(ACL)
                │ vlan10 10.10.10.1│  vlan20 10.10.20.1  vlan30 10.10.30.1
                └──────┬───────────┘
                ether2 │ TRUNK (tagged VLAN 10,20,30)
                ether1 │ (trusted สำหรับ DHCP Snooping)
       ┌───────────────┴────────────────────────────────┐
       │ SW-TEAM01 (CRS)  bridge1 + VLAN filtering      │  mgmt 10.10.10.2
       └──┬──────────┬──────────┬──────────┬──────────┬─┘
     ether2│  ether3-5 │    ether6 │   ether7 │   ether8
     VLAN10│    VLAN20 │    VLAN30 │   (ปิด)  │   พอร์ตตั้งค่า (นอก bridge)
  ┌────────┴──┐  PC Dev x3    AP (Wi-Fi guest) ── ESP32
  │ Proxmox    │  (DHCP)
  │ 10.10.10.10│
  │  ├ srv1 10.10.10.11  (GitLab, DNS, Caddy, Registry, Runner)
  │  └ srv2 10.10.10.12  (Production: DB, Backend, Frontend, Mosquitto, Node-RED)
  └────────────┘
```

| VLAN | ชื่อ | Network | Gateway (Router) | DHCP Range |
|---|---|---|---|---|
| 10 | SERVER | 10.10.10.0/24 | 10.10.10.1 | 10.10.10.100–199 (เครื่อง server ใช้ static) |
| 20 | DEV | 10.10.20.0/24 | 10.10.20.1 | 10.10.20.100–199 |
| 30 | GUEST | 10.10.30.0/24 | 10.10.30.1 | 10.10.30.100–199 |

| ชื่อ | ค่า |
|---|---|
| Domain ของทีม | `team01.lab` |
| DNS Server | 10.10.10.11 (Technitium บน srv1) |
| Subdomain (ชี้ไป Caddy บน srv1 = 10.10.10.11) | `gitlab`, `registry`, `regui`, `dns`, `app` (frontend), `api` (backend), `nodered` |
| User Linux | `devops`, `judge` (ตามที่กรรมการกำหนด) |
| SSH Port | `2200` (ตามที่กรรมการกำหนด) |
| GitLab SSH Port | `2222` |

> **ทำไมไม่มี VLAN อื่น**: เกณฑ์ข้อ 1.1 ให้มี VLAN server, dev, guest **เท่านั้น** — สาย Router–Switch จึงเป็น trunk ที่วิ่งแค่ 3 VLAN นี้ และ IP จัดการของ Switch อยู่ใน VLAN server

## 5. แบ่งหน้าที่ 3 คน (ใช้ตอบข้อ "นำเสนอการทำงานร่วมกัน" ได้ด้วย)

ปีนี้แข่ง IoT → แบ่งงานส่วนที่ 3 ให้ B (ฝั่งข้อมูล/ฮาร์ดแวร์) และ C (Web Dashboard) เพราะ A งานโครงสร้างพื้นฐานเต็มมือแล้ว

| คน | บทบาท | งานหลัก (เรียงตามลำดับที่ทำ) | คะแนนที่รับผิดชอบ (โดยประมาณ) |
|---|---|---|---|
| **A — Infra/DevOps** | Network + Server + CI/CD | MikroTik (01b) → Proxmox → srv1/srv2 → Docker → DNS → GitLab → Caddy (รวม `nodered.team01.lab`) → Registry → Runner → `.gitlab-ci.yml` → merge ขึ้น `main` | ส่วน 1 (10) + ส่วน 2 (20) |
| **B — Backend + IoT** | DB + API + ฮาร์ดแวร์ | ER/Class Diagram → `schema.sql` (รวม `sensor_logs`) → API Design README → Express API + `/api/sensors` → Unit/Integration test → Mosquitto (Auth/ACL) → ESP32 → Node-RED flow ลง DB + Node-RED Dashboard | 4.2, 4.4, 4.5 (20) + ส่วน 3 ข้อ 3.1–3.5 แรก (5) |
| **C — Frontend + Design** | UI + Dashboard | Flowchart/Use Case → UI Mockup → Nuxt (Login, CRUD, ไฟล์แนบ, ค้นหา, แบ่งหน้า) → **Web Dashboard 5 แบบ** → E2E Playwright | 4.1, 4.3, 4.6 (≈25) + Web Dashboard (5) |

> ตกลง **API contract** (README 04 §5) และ **MQTT topic/payload** (03) กันใน 15 นาทีแรก → B กับ C ทำงานขนานกันได้โดยไม่ต้องรอ

## 6. แผน 2 ชั่วโมงแรกที่มีอินเทอร์เน็ต

> หลักคิด: **ช่วงที่มีเน็ตให้ "ดาวน์โหลด" ทุกอย่าง ส่วนการ "ตั้งค่า" ทำทีหลังได้**

| เวลา | A (Infra) | B (Backend) | C (Frontend) |
|---|---|---|---|
| 09:00–09:30 | ตั้ง MikroTik WAN + NAT ให้ทีมออกเน็ตได้ก่อน (§01-5) แล้วต่อ Switch แบบง่าย | สร้างโปรเจกต์ backend + `npm install` ครบทุกแพ็กเกจ | สร้างโปรเจกต์ Nuxt + `npm install` ครบ + `npx playwright install chromium` |
| 09:30–10:30 | ลง Proxmox → สร้าง srv1/srv2 → ลง Ubuntu → `apt update && apt upgrade` → ลง Docker → `docker pull` image ทั้งหมด → ติดตั้ง `gitlab-runner` (apt) | `docker pull node:20-alpine mariadb:11` บนเครื่อง dev · Arduino IDE: board **esp32** + Library `PubSubClient`, `Adafruit BME280`, `Adafruit Unified Sensor` (ถ้ากรรมการยังไม่ลงให้) | `npm i chart.js` (มีในรายการแล้ว) · ช่วย A ตรวจการโหลด image |
| 10:30–11:00 | ตรวจว่าโหลดครบ: `docker images` · **ถ้า GitLab + Runner พร้อม ให้ push โครงโปรเจกต์ (package.json ครบแล้ว) แล้วให้ stage build รัน 1 ครั้ง** | push `backend/package.json` + `package-lock.json` ขึ้น GitLab · **บน srv2: รัน Node-RED แล้วติดตั้ง palette `node-red-node-mysql`, `@flowfuse/node-red-dashboard`** (03 §2.4) | push `frontend/package.json` + `package-lock.json` |

> ⚠️ **สำคัญ**: `npm ci` ใน Dockerfile ต้องใช้เน็ต — ถ้า pipeline ได้ build สำเร็จ 1 ครั้งในช่วงที่ยังมีเน็ต Docker จะ cache ชั้น `npm ci` ไว้บน srv1 ครั้งต่อไป build ได้โดยไม่ต้องต่อเน็ต (ตราบใดที่ไม่เปลี่ยน package.json) — รายละเอียด [02 §10.7](02-server-devops.md#107-pipeline-กับช่วงที่ไม่มีอินเทอร์เน็ต-สำคัญ) · ถ้าทำไม่ทัน ใช้สิทธิ์ขอเน็ต 20 นาทีตอนรัน pipeline ครั้งแรก

**รายการ npm ที่ต้องลงในช่วงนี้**
```bash
# backend
npm i express cors dotenv jsonwebtoken express-validator multer mysql2
npm i -D jest supertest

# frontend (ถ้า template ไม่มี)
npm i vuetify vite-plugin-vuetify @mdi/font pinia @pinia/nuxt axios jwt-decode chart.js
npm i -D @playwright/test
npx playwright install chromium
```

## 7. แผนเวลา 7 ชั่วโมง (09:00–16:00)

| เวลา | เป้าหมายที่ต้องเสร็จ (Checkpoint) |
|---|---|
| 10:30 | ออกเน็ตได้ทุก VLAN, VM 2 เครื่องบูตได้, image/package/palette โหลดครบ |
| 12:00 | ส่วนที่ 1 ครบ (รวม ACL), GitLab เข้าเว็บได้, DB + API login ใช้ได้, Flowchart + UI Mockup เสร็จ · **IoT: Mosquitto Auth/ACL + ESP32 ส่งค่าเข้า topic ได้** |
| 13:30 | Caddy HTTPS ทุกโดเมน, Registry, Runner register แล้ว, CRUD + upload ครบ · **IoT: Node-RED บันทึกลง `sensor_logs` + Node-RED Dashboard + สั่ง LED ได้** |
| 15:00 | Pipeline 4 stage ผ่านเขียวทั้งหมด, Frontend ครบทุกข้อ, test ผ่าน · **Web Dashboard 5 หน้าแสดงข้อมูลจริง** |
| 15:30 | E2E ผ่าน, README/API Design ครบ, **หยุดเพิ่มฟีเจอร์** |
| 15:30–16:00 | ไล่ Checklist ทุกข้อ (README §ตารางจับคู่) ทดสอบซ้ำ ไม่แก้อะไรที่เสี่ยงพัง |

## 8. แผนการซ้อม (แนะนำ 4–6 สัปดาห์)
1. **สัปดาห์ 1–2**: แต่ละคนซ้อมส่วนของตัวเองตามคู่มือ จนทำได้โดยไม่เปิดคู่มือ
2. **สัปดาห์ 3**: ซ้อมรวมทีมครั้งแรก จับเวลา 7 ชม. จดว่าติดตรงไหน
3. **สัปดาห์ 4–5**: ซ้อมรวม 2–3 รอบ เปลี่ยนโจทย์ระบบ (เช่น ระบบยืมคืน, ระบบประเมิน) เพื่อฝึกปรับ
4. **สัปดาห์ 6**: ซ้อมนำเสนอ 30 นาที + ตอบคำถาม
5. ทุกครั้งที่ซ้อม ให้ **ล้างเครื่องใหม่หมด** (MikroTik ทั้ง Router และ Switch: WinBox → **System → Reset Configuration** → ✅ No Default Configuration · ESP32: Arduino IDE → Tools → **Erase All Flash Before Sketch Upload: Enabled**) เพื่อให้เหมือนวันจริง
