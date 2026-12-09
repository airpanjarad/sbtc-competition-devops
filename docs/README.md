# คู่มือซ้อมแข่งขัน รายการที่ 58 — DevOps (ปวส.) ให้ได้ครบ 100 คะแนน

> อ้างอิง: เกณฑ์การแข่งขันฉบับปรับปรุง 25 กันยายน 2569 (ปีการศึกษา 2569–2572)
> คู่มือนี้ใช้ **ค่าตัวอย่าง** (IP, ชื่อโดเมน, ชื่อ user, พอร์ต) — วันแข่งจริงให้แทนด้วยค่าที่ **กรรมการกำหนด** ทุกครั้ง

## 🎯 ทีมนี้ใช้อะไร (ยืนยันแล้ว)
- **Network: MikroTik ทั้ง Router และ Switch ตั้งค่าด้วย WinBox** → ใช้ [01b-network-mikrotik-winbox.md](01b-network-mikrotik-winbox.md)
- **ปีนี้แข่ง IoT** → ใช้ **เกณฑ์แบบมี IoT** (Network 10 · Server 20 · IoT 10 · Software 50 · นำเสนอ 10) ตามตารางด้านล่าง

## ⚠️ สิ่งที่ต้องรู้ก่อนอ่าน

1. **ห้ามนำอุปกรณ์บันทึกข้อมูลเข้าห้องแข่ง** (ข้อ 3.3.6) และเครื่องจะถูกล้างให้กลับสภาพเดิม → โค้ด/คอนฟิกในคู่มือนี้คือ **สิ่งที่ต้องซ้อมจนพิมพ์เองได้** ไม่ใช่ไฟล์ที่จะ copy เข้าไป
2. อินเทอร์เน็ตมีแค่ **2 ชั่วโมงแรก** (เพื่อติดตั้ง/ตั้งค่า) → ทุกอย่างที่ต้องดาวน์โหลด (apt, npm, image) ต้องทำให้เสร็จในช่วงนี้ ดู [00-preparation.md §6](00-preparation.md#6-แผน-2-ชั่วโมงแรกที่มีอินเทอร์เน็ต)
3. เกณฑ์มี 2 แบบ: **ไม่มี IoT** (13/24/0/53/10) และ **มี IoT** (10/20/10/50/10) — คู่มือครอบคลุมทั้งสองแบบ

## สารบัญ

| ไฟล์ | เนื้อหา | คะแนน (ไม่มี IoT / มี IoT) |
|---|---|---|
| [00-preparation.md](00-preparation.md) | เตรียม Hardware, Software, ผัง IP, แบ่งหน้าที่, แผนเวลา 7 ชม. | – |
| [01b-network-mikrotik-winbox.md](01b-network-mikrotik-winbox.md) | ✅ **ส่วนที่ 1 Network — MikroTik ผ่าน WinBox** (เมนูทุกขั้น + คำสั่ง Terminal): VLAN, Inter-VLAN, DHCP+Snooping, NAT, ACL (Firewall), RSTP | 13 / **10** |
| [01-network.md](01-network.md) | (สำรอง) Network แบบ MikroTik Router + Cisco L3 Switch — ใช้เมื่อเปลี่ยนอุปกรณ์เป็น Cisco | 13 / 10 |
| [02-server-devops.md](02-server-devops.md) | ส่วนที่ 2: Proxmox, Ubuntu, DNS, SSH, Docker, GitLab, Registry, Caddy, CI/CD | 24 / 20 |
| [03-iot.md](03-iot.md) | ✅ **ส่วนที่ 3 IoT**: MQTT (Auth/ACL), Node-RED, ESP32 + BME280, DB Logging, Dashboard | 0 / **10** |
| [04-software-design.md](04-software-design.md) | 4.1–4.4: Flowchart, Use Case, DB + Class Diagram, UI Mockup, API Design | 20 / 20 |
| [05-backend.md](05-backend.md) | 4.5: Backend Express API (JWT, Upload, Error handling) | 10 / 10 |
| [06-frontend.md](06-frontend.md) | 4.6: Frontend Nuxt + Vuetify | ส่วนหนึ่งของ 23 / 20 |
| [07-testing-git.md](07-testing-git.md) | 4.6 (ต่อ): Unit/Integration/E2E Test, Branch Strategy, ความสมบูรณ์ | ส่วนหนึ่งของ 23 / 20 |
| [08-presentation.md](08-presentation.md) | ส่วนที่ 5: การนำเสนอ + คำถามที่น่าจะเจอ | 10 / 10 |

### 🧪 Lab ฝึกซ้อมแยกตามคน พร้อมเฉลย: [labs/README.md](labs/README.md)
| คน | โจทย์ | เฉลย |
|---|---|---|
| A — Network + Server + CI/CD | [lab-A-infra.md](labs/lab-A-infra.md) | [เฉลย](labs/lab-A-infra-answers.md) |
| B — Database + Backend + IoT | [lab-B-backend-iot.md](labs/lab-B-backend-iot.md) | [เฉลย](labs/lab-B-backend-iot-answers.md) |
| C — Design + Frontend + Dashboard | [lab-C-frontend.md](labs/lab-C-frontend.md) | [เฉลย](labs/lab-C-frontend-answers.md) |
| ทั้งทีม — จำลองการแข่ง 7 ชม. | [lab-team-mock.md](labs/lab-team-mock.md) | [เฉลย + ใบให้คะแนน](labs/lab-team-mock-answers.md) |

### 📄 ฉบับ PDF (สำหรับพิมพ์/อ่านออฟไลน์): [`docs/pdf/`](pdf/)
ทุกไฟล์ด้านบนรวมทั้ง Lab มี PDF เนื้อหาเดียวกันครบ (README นี้ = `00-README.pdf` · Lab อยู่ใน `docs/pdf/labs/`) · แผนภาพ Mermaid วาดเป็นรูป · ป้าย <kbd>คลิก</kbd> = ทำใน WinBox · <kbd>คำสั่ง</kbd> = Terminal
แก้ไฟล์ .md แล้วสร้าง PDF ใหม่ด้วย:
```bash
cd scripts/pdf && npm install && npx playwright install chromium   # ครั้งแรกครั้งเดียว
npm run build                                                      # สร้าง docs/pdf/*.pdf ใหม่ทั้งหมด (ต้องต่อเน็ตเพื่อโหลดฟอนต์ Sarabun และ Mermaid)
```

### โค้ดตัวอย่างสำหรับซ้อม: [`examples/repair-system/`](../examples/repair-system/)
โปรเจกต์ "ระบบแจ้งซ่อม" ครบทั้ง repo ตามที่คู่มืออธิบาย — ใช้ซ้อมพิมพ์ตาม แล้วลองเปลี่ยนโจทย์
| โฟลเดอร์/ไฟล์ | สถานะการทดสอบ |
|---|---|
| `backend/` Express + JWT + Upload + Jest | unit test ผ่าน 6/6 · ทดสอบ route ทั้ง 7 กลุ่มด้วยฐานข้อมูลจำลองผ่านแล้ว · integration test 8 ข้อต้องรันกับ MariaDB จริง (ใน pipeline) |
| `frontend/` Nuxt + Vuetify + Pinia | `nuxt build` ผ่าน · E2E Playwright 3/3 ผ่านบน Chromium (ต่อกับ API จำลอง) |
| `db/schema.sql`, `docker-compose.yml`, `deploy/docker-compose.prod.yml`, `.gitlab-ci.yml` | YAML ถูกต้อง · ยังไม่ได้รันบน GitLab Runner/Docker จริง → ให้ทดสอบตอนซ้อมรวม |
| `iot/` Mosquitto + Node-RED flow + ESP32 sketch | flow deploy เข้า Node-RED 4 + Dashboard 2.0 ผ่าน · config Mosquitto ตรงกับคู่มือ · โค้ด ESP32 ยังไม่ได้ compile กับบอร์ดจริง |
| `README.md` | API Design ตามข้อ 4.4 |

```bash
cd examples/repair-system
docker compose up -d --build      # db + phpMyAdmin + backend + frontend
# เปิด http://localhost:3000  (admin / tech1 / user1 รหัส 12345678)
```

## ตารางจับคู่: ข้อคะแนน → หัวข้อในคู่มือ (✅ แบบมี IoT = 100 คะแนน)

### ส่วนที่ 1 Network (10) — MikroTik
| ข้อ | รายการ | คะแนน | อยู่ที่ |
|---|---|---|---|
| 1.1 | VLAN server, dev, guest เท่านั้น (ไม่ใช่ default) — VLAN ละ 0.33 | 1 | [01b §3](01b-network-mikrotik-winbox.md#3-ข้อ-11-vlan-configuration-1-คะแนน) |
| 1.2 | มี IP ทั้ง 3 VLAN (ไม่ครบ = 0) | 1 | [01b §4](01b-network-mikrotik-winbox.md#4-ข้อ-12-inter-vlan-routing-3-คะแนน) |
| 1.2 | Routing ระหว่าง VLAN ครบทั้งสาม (ไม่ครบ = 0) | 1 | [01b §4](01b-network-mikrotik-winbox.md#4-ข้อ-12-inter-vlan-routing-3-คะแนน) |
| 1.3 | DHCP 1 VLAN / 2 VLAN (dev + server) / Snooping เฉพาะพอร์ตที่กำหนด | 3 | [01b §5](01b-network-mikrotik-winbox.md#5-ข้อ-13-dhcp--snooping-3-คะแนน) |
| 1.4 | NAT ทุก VLAN | 1 | [01b §6](01b-network-mikrotik-winbox.md#6-ข้อ-14-nat-1-คะแนน) |
| 1.5 | ACL ควบคุมการสื่อสารภายใน (Standard) | 1 | [01b §7.1](01b-network-mikrotik-winbox.md#71-standard-acl--ควบคุมการสื่อสารภายในเครือข่าย-1) |
| 1.5 | ACL อนุญาตเฉพาะ Service ที่กำหนด (Extended) | 1 | [01b §7.2](01b-network-mikrotik-winbox.md#72-extended-acl--อนุญาตเฉพาะ-service-ที่กำหนด-1) |
| 1.5 | ACL ป้องกันการเข้าถึง Server | 1 | [01b §7.3](01b-network-mikrotik-winbox.md#73-acl-ป้องกันการเข้าถึง-server-1) |

> ACL Management ([01b §7.4](01b-network-mikrotik-winbox.md#74-acl-สำหรับ-management-1-เฉพาะแบบไม่มี-iot)) และ RSTP/BPDU Guard ([01b §8](01b-network-mikrotik-winbox.md#8-การป้องกัน-loop-บน-switch-1-เฉพาะแบบไม่มี-iot)) **ไม่มีคะแนนในแบบ IoT** แต่ทำไว้ด้วย (ใช้เวลาน้อย ช่วยความปลอดภัย และใช้ตอบคำถามได้)

### ส่วนที่ 2 Server/DevOps (20)
| ข้อ | รายการ | คะแนน | อยู่ที่ |
|---|---|---|---|
| 2.1 | Virtualization มี GUI / สร้าง VM ตามผัง / IP ตามกำหนด | 3 | [02 §1](02-server-devops.md#1-ข้อ-21-virtualization-proxmox-3-คะแนน) |
| 2.2 | ติดตั้ง Linux + เปิดอัตโนมัติ / IP / hostname + domain | 3 | [02 §2](02-server-devops.md#2-ข้อ-22-ติดตั้ง-ubuntu-server-บน-vm-3-คะแนน--dns-2-คะแนน) |
| 2.3 | เปิด SSH / เพิ่ม ≥2 user / remote ด้วย user+port ที่กำหนด / UFW | 4 | [02 §4](02-server-devops.md#4-ข้อ-23-ssh--remote-5-คะแนน) |
| 2.4 | Docker ใช้งานได้ / GitLab เข้าเว็บได้ / สร้าง user GitLab | 3 | [02 §5–6](02-server-devops.md#5-ข้อ-24-ติดตั้ง-docker-1-คะแนน) |
| 2.5 | Dockerfile แอป / reverse proxy กับ domain (registry, gitlab, frontend, backend) / compose หลาย service | 3 | [02 §7–8](02-server-devops.md#7-ข้อ-25-reverse-proxy-https-ด้วย-caddy--domain-2-คะแนน) |
| 2.6 | `.gitlab-ci.yml` ครบ 4 stage (ดูการเขียนคำสั่ง) | 1 | [02 §10](02-server-devops.md#10-ข้อ-26-27-gitlab-ci-ครบ-4-stage-4-คะแนน) |
| 2.7 | Trigger 0.5 / 4 stage ทำงานจริง 2 (ไม่ครบ = 0) / build image 0.5 | 3 | [02 §10](02-server-devops.md#10-ข้อ-26-27-gitlab-ci-ครบ-4-stage-4-คะแนน) |

> DNS ([02 §3](02-server-devops.md#3-ข้อ-22-ต่อ-dns-server-technitium-บน-docker-2-คะแนน)) และ sudo ไม่ใส่รหัส **ไม่มีคะแนนในแบบ IoT** — แต่ **DNS ต้องทำ** เพราะโดเมน `https://gitlab.team01.lab` ฯลฯ ในข้อ 2.5 ต้องพึ่ง DNS · sudo ใช้เวลา 1 นาที ทำไว้ด้วย

### ส่วนที่ 3 IoT (10)
| ข้อ | รายการ | คะแนน | อยู่ที่ |
|---|---|---|---|
| 3.1 | ติดตั้ง MQTT Server + ตั้ง ACL/Auth | 1 | [03 §1](03-iot.md#1-ข้อ-31-ติดตั้ง-mqtt-server--ตั้งค่า-aclauth-1-คะแนน) |
| 3.2 | MQTT Client Pub/Sub ตาม topic (MQTT Explorer / Node-RED) | 1 | [03 §2](03-iot.md#2-ข้อ-32-ทดสอบ-mqtt-client-pubsub-ตาม-topic-1-คะแนน) |
| 3.3 | ESP32 Pub ค่าเซนเซอร์ + Sub รับคำสั่งจาก Server | 1 | [03 §3](03-iot.md#3-ข้อ-33-hardware-integration-esp32--bme280-1-คะแนน) |
| 3.4 | Node-RED Sub แล้วบันทึกลงฐานข้อมูล | 1 | [03 §4](03-iot.md#4-ข้อ-34-software-interaction--database-logging-1-คะแนน) |
| 3.5 | Node-RED Dashboard real-time + แจ้งเตือนเมื่อ Hardware ตอบสนอง | 1 | [03 §5.1](03-iot.md#51-node-red-dashboard-แบบ-real-time--แจ้งเตือนเมื่อ-hardware-ตอบสนอง-1) |
| 3.5 | **Web Dashboard ≥ 5 รูปแบบ (รูปแบบละ 1 หน้า) ตามที่กรรมการกำหนด** | **5** | [03 §5.2](03-iot.md#52-web-application-dashboard-ไม่น้อยกว่า-5-รูปแบบ-5-คะแนน--รูปแบบละ-1-หน้าเว็บ) |

> ข้อ Web Dashboard คุ้มที่สุดของส่วนนี้ (5 คะแนน) — เกณฑ์เขียนว่า "ตามที่กรรมการกำหนด" วันแข่งอาจระบุรูปแบบเอง ให้ซ้อมทำกราฟหลายชนิดด้วย `ChartBox` (line, bar, doughnut/gauge, pie, polarArea, radar) จนสลับได้เร็ว

### ส่วนที่ 4 Software (50)
| ข้อ | รายการ | คะแนน | อยู่ที่ |
|---|---|---|---|
| 4.1 | Flowchart ×4 + Use Case | 5 | [04 §2](04-software-design.md#2-ข้อ-41-flowchart--use-case-5-คะแนน) |
| 4.2 | DB ≥3 ตาราง / Relation / Data type / Class Diagram / การตั้งชื่อ | 5 | [04 §3](04-software-design.md#3-ข้อ-42-database-design--class-diagram-5-คะแนน) |
| 4.3 | UI Layout ×5 | 5 | [04 §4](04-software-design.md#4-ข้อ-43-ออกแบบหน้าจอ-drawio-5-คะแนน) |
| 4.4 | API Design README ×5 | 5 | [04 §5](04-software-design.md#5-ข้อ-44-ออกแบบ-restful-api-readmemd-5-คะแนน) |
| 4.5 | Backend ×10 (**มีคำอธิบาย API = เขียน Comment**) | 10 | [05](05-backend.md) |
| 4.6 | Frontend ×14 (รวม "แสดงข้อมูลตามสิทธิ์ของผู้ใช้แต่ละระดับ") | 14 | [06](06-frontend.md) |
| 4.6 | Dockerfile Backend | 1 | [02 §8](02-server-devops.md#8-ข้อ-25-dockerfile--docker-compose-หลาย-service-2-คะแนน) |
| 4.6 | Unit + Integration test อย่างละ 1 case | 1 | [07 §1](07-testing-git.md#1-unit--integration-test-1-คะแนน) |
| 4.6 | E2E Test | 1 | [07 §2](07-testing-git.md#2-e2e-test-ด้วย-playwright-2-คะแนน-มี-iot--1) |
| 4.6 | Git Branch Strategy | 1 | [07 §3](07-testing-git.md#3-git-branch-strategy-1-คะแนน) |
| 4.6 | ความสมบูรณ์ทั้งระบบ | 2 | [07 §4](07-testing-git.md#4-ความสมบูรณ์ของระบบ-3-คะแนน-มี-iot--2) |

### ส่วนที่ 5 การนำเสนอ (10) → [08-presentation.md](08-presentation.md)

<details>
<summary>ตารางแบบไม่มี IoT (สำรอง — ถ้ากรรมการประกาศว่าไม่แข่ง IoT)</summary>


### ส่วนที่ 1 Network (13)
> ตารางด้านล่างชี้ไปไฟล์ 01 (Cisco) — ถ้าใช้ MikroTik ทั้งหมด หัวข้อเดียวกันอยู่ใน [01b](01b-network-mikrotik-winbox.md) ข้อ 3–8

| ข้อ | รายการ | คะแนน | อยู่ที่ |
|---|---|---|---|
| 1.1 | VLAN server, dev, guest (ไม่ใช่ default) | 1 | [01 §2](01-network.md#2-ข้อ-11-vlan-configuration-1-คะแนน) |
| 1.2 | IP ครบทั้ง 3 VLAN | 2 | [01 §3](01-network.md#3-ข้อ-12-inter-vlan-routing-3-คะแนน) |
| 1.2 | Routing ระหว่าง VLAN ครบ | 1 | [01 §3](01-network.md#3-ข้อ-12-inter-vlan-routing-3-คะแนน) |
| 1.3 | DHCP 1 VLAN / 2 VLAN / Snooping | 3 | [01 §4](01-network.md#4-ข้อ-13-dhcp--dhcp-snooping-3-คะแนน) |
| 1.4 | NAT ทุก VLAN | 1 | [01 §5](01-network.md#5-ข้อ-14-nat-1-คะแนน) |
| 1.5 | Standard ACL | 1 | [01 §6.1](01-network.md#61-standard-acl--ควบคุมการสื่อสารภายในเครือข่าย-1) |
| 1.5 | Extended ACL อนุญาตเฉพาะ Service | 1 | [01 §6.2](01-network.md#62-extended-acl--อนุญาตเฉพาะ-service-ที่กำหนด-1) |
| 1.5 | ACL ป้องกันการเข้าถึง Server | 1 | [01 §6.3](01-network.md#63-acl-ป้องกันการเข้าถึง-server-1) |
| 1.5 | ACL สำหรับ Management | 1 | [01 §6.4](01-network.md#64-acl-สำหรับ-management-1-เฉพาะแบบไม่มี-iot) |
| 1.5 | ป้องกัน Loop บน Switch | 1 | [01 §7](01-network.md#7-การป้องกัน-loop-บน-switch-1-เฉพาะแบบไม่มี-iot) |

### ส่วนที่ 2 Server/DevOps (24)
| ข้อ | รายการ | คะแนน | อยู่ที่ |
|---|---|---|---|
| 2.1 | Virtualization มี GUI / สร้าง VM ตามผัง / IP ตามกำหนด | 3 | [02 §1](02-server-devops.md#1-ข้อ-21-virtualization-proxmox-3-คะแนน) |
| 2.2 | ติดตั้ง Linux + เปิดอัตโนมัติ / IP / hostname+domain | 3 | [02 §2](02-server-devops.md#2-ข้อ-22-ติดตั้ง-ubuntu-server-บน-vm-3-คะแนน--dns-2-คะแนน) |
| 2.2 | DNS Server บน Docker / ACL ของ DNS | 2 | [02 §3](02-server-devops.md#3-ข้อ-22-ต่อ-dns-server-technitium-บน-docker-2-คะแนน) |
| 2.3 | SSH / เพิ่ม 2 user / remote ด้วย port กำหนด / UFW / sudo ไม่ใส่รหัส | 5 | [02 §4](02-server-devops.md#4-ข้อ-23-ssh--remote-5-คะแนน) |
| 2.4 | Docker / GitLab เข้าเว็บได้ / สร้าง user | 3 | [02 §5–6](02-server-devops.md#5-ข้อ-24-ติดตั้ง-docker-1-คะแนน) |
| 2.5 | Dockerfile / compose reverse proxy HTTPS / domain / compose หลาย service | 4 | [02 §7–8](02-server-devops.md#7-ข้อ-25-reverse-proxy-https-ด้วย-caddy--domain-2-คะแนน) |
| 2.6 | .gitlab-ci.yml ครบ 4 stage | 1 | [02 §10](02-server-devops.md#10-ข้อ-26-27-gitlab-ci-ครบ-4-stage-4-คะแนน) |
| 2.7 | Trigger / 4 stage ทำงานจริง / build image ได้ | 3 | [02 §10](02-server-devops.md#10-ข้อ-26-27-gitlab-ci-ครบ-4-stage-4-คะแนน) |

### ส่วนที่ 4 Software (53)
| ข้อ | รายการ | คะแนน | อยู่ที่ |
|---|---|---|---|
| 4.1 | Flowchart ×4 + Use Case | 5 | [04 §2](04-software-design.md#2-ข้อ-41-flowchart--use-case-5-คะแนน) |
| 4.2 | DB ≥3 ตาราง / Relation / Data type / Class Diagram / การตั้งชื่อ | 5 | [04 §3](04-software-design.md#3-ข้อ-42-database-design--class-diagram-5-คะแนน) |
| 4.3 | UI Layout ×5 | 5 | [04 §4](04-software-design.md#4-ข้อ-43-ออกแบบหน้าจอ-drawio-5-คะแนน) |
| 4.4 | API Design README ×5 | 5 | [04 §5](04-software-design.md#5-ข้อ-44-ออกแบบ-restful-api-readmemd-5-คะแนน) |
| 4.5 | Backend ×10 | 10 | [05](05-backend.md) |
| 4.6 | Frontend ×13 | 13 | [06](06-frontend.md) |
| 4.6 | Dockerfile Backend | 1 | [02 §8](02-server-devops.md#8-ข้อ-25-dockerfile--docker-compose-หลาย-service-2-คะแนน) |
| 4.6 | Pipeline 4 stage / Auto on push | 2 | [02 §10](02-server-devops.md#10-ข้อ-26-27-gitlab-ci-ครบ-4-stage-4-คะแนน) |
| 4.6 | Unit + Integration test | 1 | [07 §1](07-testing-git.md#1-unit--integration-test-1-คะแนน) |
| 4.6 | E2E Test | 2 | [07 §2](07-testing-git.md#2-e2e-test-ด้วย-playwright-2-คะแนน-มี-iot--1) |
| 4.6 | Git Branch Strategy | 1 | [07 §3](07-testing-git.md#3-git-branch-strategy-1-คะแนน) |
| 4.6 | ความสมบูรณ์ทั้งระบบ | 3 | [07 §4](07-testing-git.md#4-ความสมบูรณ์ของระบบ-3-คะแนน-มี-iot--2) |

### ส่วนที่ 5 การนำเสนอ (10) → [08-presentation.md](08-presentation.md)

</details>

## สมมติฐานที่คู่มือนี้ใช้ (เปลี่ยนได้)
| เรื่อง | ค่าที่ใช้ | เหตุผล |
|---|---|---|
| Router | MikroTik hAP (RouterOS v7) ตั้งค่าผ่าน WinBox | ✅ ยืนยันแล้ว |
| Switch | MikroTik CRS3xx (RouterOS v7) ตั้งค่าผ่าน WinBox — Router-on-a-Stick | ✅ ยืนยันแล้ว |
| IoT | ESP32 + BME280, Mosquitto, Node-RED, MariaDB | ✅ ปีนี้แข่ง IoT |
| Virtualization | Proxmox VE 8 | ฟรี มี GUI บนเว็บ ตั้ง VM ให้เปิดเองตอนบูตได้ |
| Linux | Ubuntu Server 24.04 LTS | |
| Frontend | Nuxt (3 หรือ 4) + Vuetify 3 + Pinia + Axios | ตรงกับ Template ที่กรรมการเตรียมให้ (ข้อ 3.4.2.7) |
| Backend | Node.js 20 + Express + mysql2 + MariaDB + Jest | ตรงกับ Template ข้อ 3.4.2.6 |
| ระบบตัวอย่าง | **ระบบแจ้งซ่อม** (admin / technician / user) | ใช้ฝึก — วันจริงเปลี่ยนตามโจทย์ แต่โครงสร้างเหมือนเดิม |
