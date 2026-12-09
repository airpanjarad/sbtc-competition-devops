# Lab A — Network + Server + CI/CD (คน A)

> ใช้ค่าจาก [ตารางค่า Lab](README.md#ค่าที่ใช้ใน-lab-ทุกไฟล์-ค่าที่กรรมการกำหนด-สมมติ) · เฉลย: [lab-A-infra-answers.md](lab-A-infra-answers.md) (เปิดหลังตรวจผ่านแล้วเท่านั้น)
> อุปกรณ์: MikroTik hAP (Router) + MikroTik CRS (Switch) ตั้งค่าด้วย WinBox · เครื่องแม่ข่าย Proxmox · โน้ตบุ๊ก 1–2 เครื่อง

| Lab | หัวข้อ | เวลา | เกณฑ์ที่ฝึก (แบบมี IoT) |
|---|---|---|---|
| A1 | Router พื้นฐาน + NAT | 20 นาที | 1.4 |
| A2 | VLAN บน Router และ Switch | 30 นาที | 1.1 |
| A3 | Inter-VLAN + DHCP + Snooping | 25 นาที | 1.2, 1.3 |
| A4 | ACL (Firewall) + Management + RSTP | 30 นาที | 1.5 |
| A5 | Proxmox + VM + Ubuntu | 60 นาที | 2.1, 2.2 |
| A6 | SSH, User, UFW, sudo | 20 นาที | 2.3 |
| A7 | Docker + DNS Server + ACL ของ DNS | 30 นาที | 2.4 (+ DNS ที่ระบบต้องใช้) |
| A8 | Caddy HTTPS + GitLab + Registry | 60 นาที | 2.4, 2.5 |
| A9 | GitLab Runner + Pipeline 4 Stage | 45 นาที | 2.6, 2.7, 4.6 |
| A10 | ทำ A1–A9 ต่อเนื่อง (จำลองวันแข่ง) | 4 ชม. | ทั้งหมดของ A |

---

## A1 — Router พื้นฐาน + NAT (20 นาที)
**สถานการณ์**: เพิ่งได้ Router มาจากกล่อง ต้องให้ทีมออกไปหาเครื่องกรรมการได้เร็วที่สุด

**โจทย์**
1. ล้างค่า Router ให้ไม่มี default configuration
2. ตั้งชื่อ Router เป็น `R-TEAM07` และตั้งรหัสผ่าน admin
3. ตั้ง IP ขา WAN (`ether1`) และ default route ตามตารางค่า Lab · DNS ของ Router = `192.168.200.1`
4. สร้าง Interface List ชื่อ `WAN` (มี ether1) และ `LAN` (ยังว่างไว้)
5. สร้าง NAT ให้ **ทุกเครือข่าย 172.16.x.x** ออก WAN ได้ (เขียนกฎเดียว)

**ตรวจผ่านเมื่อ**
- [ ] `/system identity print` = `R-TEAM07`
- [ ] Tools → Ping จาก Router ไป `192.168.200.1` ได้
- [ ] `/ip firewall nat print` มีกฎ masquerade 1 กฎที่ครอบคลุม 172.16.0.0/16

คำใบ้: [01b §1–2, §6](../01b-network-mikrotik-winbox.md#6-ข้อ-14-nat-1-คะแนน)

---

## A2 — VLAN บน Router และ Switch (30 นาที)
**โจทย์**
1. Router: สร้าง VLAN interface 3 ตัวบน `ether2` ชื่อ `vlan110-server`, `vlan120-dev`, `vlan130-guest` และใส่ทั้ง 3 ตัวเข้า Interface List `LAN`
2. Switch (CRS): ล้างค่า ตั้งชื่อ `SW-TEAM07` แล้วสร้าง bridge `bridge1` ที่ทำ VLAN filtering โดย
   | พอร์ต Switch | ต่อกับ | VLAN |
   |---|---|---|
   | ether1 | Router ether2 | trunk (tagged 110, 120, 130) |
   | ether2 | Proxmox | 110 (untagged) |
   | ether3, ether4 | PC dev | 120 (untagged) |
   | ether5 | Access Point | 130 (untagged) |
   | ether6, ether7 | – | ปิด |
   | ether8 | โน้ตบุ๊กตั้งค่า | ไม่อยู่ใน bridge |
3. Switch มี IP จัดการ `172.16.110.2/24` (ใน VLAN 110) และ default gateway `172.16.110.1`
4. **ห้ามมี VLAN อื่นนอกจาก 110/120/130 และห้ามมีพอร์ตที่ใช้งานอยู่ใน VLAN 1**

**ตรวจผ่านเมื่อ**
- [ ] Router: `/interface vlan print` มี 3 ตัว VLAN ID ถูกต้อง
- [ ] Switch: `/interface bridge vlan print` มี 110/120/130 tagged/untagged ตรงตาราง
- [ ] Switch: `/interface bridge port print` ไม่มีพอร์ตใดที่ pvid=1
- [ ] `/interface bridge print detail` → `vlan-filtering=yes`

คำใบ้: [01b §3](../01b-network-mikrotik-winbox.md#3-ข้อ-11-vlan-configuration-1-คะแนน)

---

## A3 — Inter-VLAN + DHCP + Snooping (25 นาที)
**โจทย์**
1. ใส่ Gateway `.1` ให้ทั้ง 3 VLAN บน Router
2. สร้าง DHCP Server **บน Router ตัวเดียว** แจกทั้ง 3 VLAN (range `.50–.150`, gateway `.1`, domain `team07.lab`, DNS ชั่วคราว `192.168.200.1`)
3. จอง IP `172.16.120.20` ให้เครื่อง Admin (เครื่องที่ต่อ ether3)
4. Switch: เปิด DHCP Snooping ให้ **ยอมรับ DHCP Server เฉพาะพอร์ต ether1**

**ตรวจผ่านเมื่อ**
- [ ] PC ใน VLAN 120 ได้ IP `172.16.120.x` และ ping `172.16.110.10` (ข้าม VLAN) ได้
- [ ] เครื่อง Admin ได้ `172.16.120.20` ทุกครั้งที่ `ipconfig /renew`
- [ ] `/ip dhcp-server lease print` เห็นเครื่องจาก 110 และ 120 (และ 130 ถ้ามีเครื่อง)
- [ ] Switch: `/interface bridge port print where trusted=yes` มีแค่ ether1
- [ ] (สาธิต) เสียบ Router บ้านที่เปิด DHCP ที่ ether4 → PC ยังได้ IP จาก R-TEAM07

คำใบ้: [01b §4–5](../01b-network-mikrotik-winbox.md#5-ข้อ-13-dhcp--snooping-3-คะแนน)

---

## A4 — ACL (Firewall) + Management + RSTP (30 นาที)
**นโยบายที่กรรมการกำหนด**
| # | นโยบาย | ประเภทที่เกณฑ์เรียก |
|---|---|---|
| P1 | เครื่อง GUEST เข้าเครือข่าย DEV ไม่ได้ (กรองด้วย source อย่างเดียว) | Standard ACL |
| P2 | GUEST เข้า SERVER ได้เฉพาะ DNS (tcp/udp 53) ไปที่ `.11`, HTTPS (443) ไปที่ `.11` และ MQTT (1883) ไปที่ `.12` | Extended ACL |
| P3 | DEV เข้า SERVER ได้เฉพาะ tcp 80, 443, **2299**, **2223**, 8006, 1883 · udp 53 ไป `.11` · ping | ACL ป้องกัน Server |
| P4 | WinBox / SSH / Web ของ Router และ Switch เข้าได้จาก `172.16.110.0/24` และ `172.16.120.20` เท่านั้น · ปิด telnet, ftp, api, api-ssl | ACL Management |
| P5 | Switch ใช้ RSTP เป็น root bridge · พอร์ตปลายทางเป็น edge + BPDU Guard | กัน Loop |

**โจทย์**: ทำให้ได้ตาม P1–P5 โดย **ไม่ตัดการตอบกลับของ connection ที่ถูกต้อง** และ **DHCP ยังทำงาน**

**ตรวจผ่านเมื่อ**
| จาก | ทดสอบ | ต้องได้ |
|---|---|---|
| GUEST | `ping` เครื่อง DEV | ❌ |
| GUEST | `nslookup git.team07.lab 172.16.110.11` · `curl -k https://web.team07.lab` | ✅ (เมื่อทำ A7–A8 แล้ว) |
| GUEST | `ssh -p 2299 devops@172.16.110.11` | ❌ |
| DEV | `ssh -p 2299 devops@172.16.110.11` · `https://172.16.110.10:8006` | ✅ |
| DEV | `Test-NetConnection 172.16.110.12 -Port 3306` | ❌ False |
| DEV (ไม่ใช่ Admin) | WinBox ไป `172.16.120.1` | ❌ |
| Admin `.20` | WinBox ไป `172.16.120.1` | ✅ |
| ทุก VLAN | ได้ IP จาก DHCP · ping `192.168.200.1` | ✅ |
- [ ] Switch: `/interface bridge monitor bridge1` → `root-bridge: yes`

คำใบ้: [01b §7–8](../01b-network-mikrotik-winbox.md#7-ข้อ-15-acl-ด้วย-firewall-filter-ไม่มี-iot-4-ข้อ--มี-iot-3-ข้อ)

---

## A5 — Proxmox + VM + Ubuntu (60 นาที)
**โจทย์**
1. ติดตั้ง Proxmox ที่ IP `172.16.110.10/24` hostname `pve.team07.lab` และเข้า Web GUI จากเครื่อง DEV ได้
2. ปิด enterprise repository / เปิด no-subscription แล้ว `apt update` ไม่มี error
3. สร้าง VM ตามผัง: **VMID 201** `srv-git` (4 core, 9 GB RAM, 80 GB) และ **VMID 202** `srv-prod` (2 core, 4 GB, 40 GB) — **ทั้งคู่ต้องเปิดเองเมื่อ Proxmox บูต** และ srv-git เปิดก่อน
4. ติดตั้ง Ubuntu Server 24.04 ทั้ง 2 VM: IP static ตามตาราง · hostname `srv-git` / `srv-prod` · domain `team07.lab` · ติดตั้ง qemu-guest-agent

**ตรวจผ่านเมื่อ**
- [ ] `qm config 201 | grep -E "onboot|startup"` → `onboot: 1`, `startup: order=1...`
- [ ] รีบูต Proxmox แล้ว `qm list` → 201, 202 running เอง
- [ ] ใน VM: `hostname -f` = `srv-git.team07.lab` · `ip route` default via `172.16.110.1`
- [ ] `cat /etc/cloud/cloud.cfg.d/99-disable-network-config.cfg` มีอยู่ (กัน cloud-init เขียนทับ)

คำใบ้: [02 §1–2](../02-server-devops.md#1-ข้อ-21-virtualization-proxmox-3-คะแนน)

---

## A6 — SSH, User, UFW, sudo (20 นาที) — ทำทั้ง 2 VM
**โจทย์**
1. SSH ฟังที่พอร์ต **2299** เท่านั้น · ห้าม root login
2. เพิ่ม user `judge01`, `judge02` อยู่กลุ่ม sudo · ทั้งคู่ใช้ `sudo -i` ได้โดยไม่ถามรหัสผ่าน
3. UFW: ปฏิเสธขาเข้าเป็นค่าเริ่มต้น · srv-git เปิด 2299, 80, 443, 53, 2223 · srv-prod เปิด 2299, 3000, 7000, 1883, 1880

**ตรวจผ่านเมื่อ**
- [ ] จาก PC DEV: `ssh -p 2299 judge01@172.16.110.11` เข้าได้ · `ssh 172.16.110.11` (พอร์ต 22) เข้าไม่ได้
- [ ] `sudo -i` ของ judge01 ไม่ถามรหัส
- [ ] `sudo ufw status verbose` ตรงโจทย์
- [ ] `sudo visudo -c` → parsed OK

คำใบ้: [02 §4](../02-server-devops.md#4-ข้อ-23-ssh--remote-5-คะแนน)

---

## A7 — Docker + DNS Server + ACL ของ DNS (30 นาที)
**โจทย์**
1. ติดตั้ง Docker บนทั้ง 2 VM ให้ user `devops` ใช้ได้โดยไม่ต้อง sudo · สาธิต `run`, `ps`, `exec`
2. บน srv-git รัน **Technitium DNS ใน Docker** (สร้าง network `proxy` ไว้ใช้ร่วม) · zone `team07.lab` มี A record: `pve`, `srv-git`, `srv-prod`, `git`, `reg`, `regui`, `dns`, `web`, `api`, `flow` (ชี้ไปที่ไหนให้ถูกต้องตามบทบาทของแต่ละเครื่อง — Caddy อยู่บน srv-git)
3. แจก DNS `172.16.110.11` ให้ทุก VLAN ผ่าน DHCP · VM ทั้งสองใช้ DNS นี้
4. จำกัดให้ถาม DNS ได้เฉพาะ `172.16.0.0/16` (ทั้งใน Technitium และที่ host)

**ตรวจผ่านเมื่อ**
- [ ] PC (Windows) `nslookup git.team07.lab` → Server `172.16.110.11` · ได้คำตอบ
- [ ] `nslookup www.google.com` ยังได้ (forwarder)
- [ ] `sudo iptables -L DOCKER-USER -n` มีกฎ RETURN 172.16.0.0/16 อยู่เหนือ DROP พอร์ต 53
- [ ] (สาธิต) เอา `172.16.130.0/24` ออกจาก ACL ของ Technitium → เครื่อง GUEST ถามแล้วได้ REFUSED

คำใบ้: [02 §3, §5](../02-server-devops.md#3-ข้อ-22-ต่อ-dns-server-technitium-บน-docker-2-คะแนน)

---

## A8 — Caddy HTTPS + GitLab + Registry (60 นาที)
**โจทย์**
1. GitLab CE ใน Docker บน srv-git · URL `https://git.team07.lab` · git ผ่าน SSH พอร์ต **2223** · ปิด registry ในตัว GitLab
2. Docker Registry + UI บน srv-git → `https://reg.team07.lab`, `https://regui.team07.lab`
3. Caddy เป็น reverse proxy (compose) ออก HTTPS ด้วย CA ภายใน สำหรับ `git`, `reg`, `regui`, `dns`, `web` (→ srv-prod:3000), `api` (→ srv-prod:7000), `flow` (→ srv-prod:1880)
4. ทุกเครื่อง (srv-git, srv-prod, PC Windows) เชื่อถือ CA ของ Caddy · Docker ทั้ง 2 VM push/pull `reg.team07.lab` ได้
5. GitLab: สร้าง user `be07`, `fe07`, `ops07` · group `team07` · project `loan-system` (ops07 = Maintainer, ที่เหลือ = Developer) · ปิด sign-up

**ตรวจผ่านเมื่อ**
- [ ] เบราว์เซอร์บน PC เปิด `https://git.team07.lab` แล้ว **ไม่มีคำเตือน certificate**
- [ ] `srv-prod$ curl https://reg.team07.lab/v2/` → `{}`
- [ ] `srv-prod$ docker pull reg.team07.lab/test/hello:1` (หลัง push จาก srv-git) สำเร็จ
- [ ] login GitLab ด้วย `be07` ได้

คำใบ้: [02 §6–7, §9](../02-server-devops.md#7-ข้อ-25-reverse-proxy-https-ด้วย-caddy--domain-2-คะแนน)

---

## A9 — GitLab Runner + Pipeline 4 Stage (45 นาที)
**โจทย์**
1. ติดตั้ง GitLab Runner บน srv-git แบบ **shell executor** tag `shell` แล้ว register เข้าโปรเจกต์ `loan-system`
2. ให้ runner SSH ไป `devops@srv-prod` พอร์ต **2299** ได้โดยไม่ใช้รหัสผ่าน
3. ใช้โค้ดจาก `examples/repair-system` (หรือโค้ดของ B/C) push ขึ้น `loan-system` แล้วเขียน `.gitlab-ci.yml` ที่มี stage **build → test → push → deploy**
   - image ชื่อ `reg.team07.lab/team07/backend` และ `.../frontend` tag ด้วย commit SHA + `latest`
   - test ใช้ MariaDB ชั่วคราว · push/deploy เฉพาะ branch `main`
   - deploy ไปที่ `/srv/app` บน srv-prod ด้วย docker compose · frontend ใช้ API `https://api.team07.lab`
4. push แล้ว pipeline วิ่งเองและผ่านทั้ง 4 stage

**ตรวจผ่านเมื่อ**
- [ ] GitLab → Build → Pipelines เห็น 4 stage เขียว
- [ ] `https://regui.team07.lab` เห็น image tag ตรงกับ commit
- [ ] `srv-prod$ cd /srv/app && docker compose ps` → db healthy, backend, frontend Up
- [ ] เปิด `https://web.team07.lab` เห็นหน้า login และ login ได้
- [ ] push branch อื่น (`feature/x`) → pipeline รันแค่ build + test

คำใบ้: [02 §8, §10](../02-server-devops.md#10-ข้อ-26-27-gitlab-ci-ครบ-4-stage-4-คะแนน)

---

## A10 — จำลองวันแข่ง (4 ชั่วโมง)
ล้างทุกอย่าง (Router, Switch, Proxmox VM) แล้วทำ A1–A9 ต่อเนื่อง **โดยไม่เปิดคู่มือ** · checkpoint ที่ต้องถึง:
| เวลาที่ผ่านไป | ต้องเสร็จ |
|---|---|
| 0:30 | A1 (ออกเน็ตได้) + เริ่มลง Proxmox คู่ขนาน |
| 1:30 | A2–A4 ครบ · VM ทั้งสองบูตได้ |
| 2:30 | A6–A7 · GitLab container กำลังบูต |
| 3:15 | A8 HTTPS ครบทุกโดเมน |
| 4:00 | A9 pipeline เขียว 4 stage |

---

## บันทึกการฝึก
| วันที่ | Lab | เวลาที่ใช้ | ผ่าน/ไม่ผ่าน | ติดตรงไหน |
|---|---|---|---|---|
| | | | | |
| | | | | |
| | | | | |
