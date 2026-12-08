# 01b — ส่วนที่ 1 Network แบบ MikroTik ทั้งหมด (ทำผ่าน WinBox)

ใช้ไฟล์นี้เมื่อ **Router และ Switch เป็น MikroTik** (เช่น Router hAP + Switch CRS3xx ที่รัน RouterOS v7)
ถ้า Switch เป็น Cisco ให้ใช้ [01-network.md](01-network.md) และดูเมนู WinBox ของฝั่ง Router จากไฟล์นี้ได้

> ✅ **ทีมนี้ใช้ไฟล์นี้** และแข่ง **แบบมี IoT** → ส่วนที่ 1 = **10 คะแนน**: VLAN 1 · IP ครบ 3 VLAN 1 · Routing 1 · DHCP + Snooping 3 · NAT 1 · ACL 3 ข้อ (7.1–7.3) — ข้อ 7.4 กับ 8 ไม่มีคะแนนในแบบ IoT แต่ทำไว้ด้วย
> ESP32 ต่อ Wi-Fi ของ VLAN guest → กฎข้อ 7.2 เปิด guest → `10.10.10.12:1883` (MQTT) ไว้แล้ว

ทุกขั้นตอนเขียนไว้ 2 แบบที่ได้ผลเหมือนกัน:
- **🖱 WinBox**: เมนู → หน้าต่าง → ปุ่ม/ช่องที่ต้องกรอก
- **⌨ Terminal**: คำสั่งที่พิมพ์ใน WinBox → **New Terminal** (เร็วกว่า เหมาะกับการซ้อมให้จำได้)

> เมนูอ้างอิง WinBox 3.x/4.x บน RouterOS v7 — ชื่อเมนูหลักเหมือนกัน แต่ตำแหน่งปุ่มอาจต่างเล็กน้อย
> ปุ่มที่ใช้บ่อย: **➕ (Add New)** = เพิ่มรายการ · **✔ / ✖** = เปิด/ปิดรายการ · **Apply** = บันทึกแต่ยังไม่ปิดหน้าต่าง · **OK** = บันทึกและปิดหน้าต่าง

---

## 0. ผังและแนวคิด (Router-on-a-Stick)

```
 [กรรมการ 192.168.100.0/24]
          │ ether1 (WAN) 192.168.100.101
   ┌──────┴──────┐
   │ R-TEAM01    │  Router hAP: Inter-VLAN, DHCP, NAT, Firewall (ACL)
   │ (hAP)       │  vlan10-server 10.10.10.1 / vlan20-dev 10.10.20.1 / vlan30-guest 10.10.30.1
   └──────┬──────┘
          │ ether2 = TRUNK (tagged 10,20,30)
          │ ether1 ของ Switch (trusted สำหรับ DHCP Snooping)
   ┌──────┴──────────────────────────────────────┐
   │ SW-TEAM01 (CRS)  bridge1 + VLAN filtering  │  mgmt: 10.10.10.2 (VLAN 10)
   └─┬────────┬────────┬────────┬────────┬───────┘
  ether2    ether3-5  ether6   ether7    ether8
  VLAN10    VLAN20    VLAN30   ปิดไว้   พอร์ตตั้งค่า (ไม่อยู่ใน bridge)
  Proxmox   PC Dev    AP/ESP32
```

| VLAN | ชื่อ interface บน Router | Gateway | DHCP Pool |
|---|---|---|---|
| 10 SERVER | `vlan10-server` | 10.10.10.1/24 | 10.10.10.100–199 |
| 20 DEV | `vlan20-dev` | 10.10.20.1/24 | 10.10.20.100–199 |
| 30 GUEST | `vlan30-guest` | 10.10.30.1/24 | 10.10.30.100–199 |

> Gateway ของทุก VLAN ยังเป็น `.1` เหมือนไฟล์ 01 → **ผัง IP ในไฟล์อื่น (02–08) ใช้ได้เลยโดยไม่ต้องแก้**
> ต่างจากไฟล์ 01 ตรงที่ไม่มี 10.10.10.254 (Router ถือ `.1` เอง)

**ACL ของ MikroTik อยู่ที่ไหน**: RouterOS ไม่มีคำสั่ง "access-list" แบบ Cisco แต่ใช้ **IP → Firewall → Filter Rules** แทน และเทียบกันได้ดังนี้ (ใช้อธิบายกรรมการ)
| เกณฑ์ | ทำใน MikroTik ด้วย |
|---|---|
| Standard ACL (กรองด้วย source อย่างเดียว) | Filter rule ที่ใช้แค่ `src-address` + `out-interface` |
| Extended ACL (source + destination + protocol + port) | Filter rule ที่มี `src/dst-address` + `protocol` + `dst-port` |
| ACL ป้องกัน Server | chain `forward` ที่ปลายทางเป็น VLAN server |
| ACL Management | chain `input` + **IP → Services → Available From** |

---

## 1. เริ่มต้น: เชื่อมต่อและล้างค่า (ทำทั้ง Router และ Switch)

### 1.1 เชื่อมต่อด้วย WinBox
1. ต่อสายแลนจากโน้ตบุ๊กเข้าพอร์ตใดก็ได้ของอุปกรณ์ (Switch: ใช้ **ether8**)
2. เปิด WinBox → แท็บ **Neighbors** → กด **Refresh** → คลิกที่ **MAC Address** ของอุปกรณ์ (ไม่ใช่ IP)
3. Login: `admin` · Password: ว่าง หรือดูที่สติกเกอร์ใต้เครื่อง → **Connect**

### 1.2 ล้างค่าแบบไม่มี Default Config
- 🖱 **System → Reset Configuration** → ✅ **No Default Configuration** → ✅ **Do Not Backup** → **Reset Configuration**
- ⌨ `/system reset-configuration no-defaults=yes skip-backup=yes`

เครื่องรีบูตแล้วจะไม่มี IP → กลับไปต่อด้วย **MAC Address** ตามข้อ 1.1

### 1.3 ตั้งชื่อและรหัสผ่าน
| | Router | Switch |
|---|---|---|
| 🖱 **System → Identity** → ช่อง Identity | `R-TEAM01` | `SW-TEAM01` |
| 🖱 **System → Users** → ดับเบิลคลิก `admin` → **Password...** | ตั้งรหัส | ตั้งรหัส |

⌨
```routeros
/system identity set name=R-TEAM01
/user set admin password="Admin@1234"
```

### 1.4 ใช้ Safe Mode กันตัวเองหลุด
กดปุ่ม **Safe Mode** มุมซ้ายบนของ WinBox ก่อนแก้ firewall/VLAN — ถ้าการเชื่อมต่อหลุด ค่าที่แก้ไปจะ **ย้อนกลับเอง** กดอีกครั้งเพื่อยืนยันเมื่อทดสอบแล้วว่าใช้ได้ (Terminal: กด `Ctrl+X`)

---

## 2. Router: WAN, Interface List และออกเน็ต

### 2.1 Interface List (ใช้ในกฎ firewall)
- 🖱 **Interfaces → แท็บ Interface List** → ปุ่ม **Lists** → ➕ Name `WAN` → OK, ➕ Name `LAN` → OK
- กลับมาที่แท็บ Interface List → ➕ List `WAN` Interface `ether1` → OK

⌨
```routeros
/interface list add name=WAN
/interface list add name=LAN
/interface list member add list=WAN interface=ether1
```

### 2.2 IP ขา WAN + Default Route + DNS
- 🖱 **IP → Addresses** → ➕ Address `192.168.100.101/24` · Interface `ether1` → OK
- 🖱 **IP → Routes** → ➕ Dst. Address `0.0.0.0/0` · Gateway `192.168.100.1` → OK
- 🖱 **IP → DNS** → Servers `192.168.100.1` → OK
- (ถ้ากรรมการแจก DHCP) 🖱 **IP → DHCP Client** → ➕ Interface `ether1` → OK

⌨
```routeros
/ip address add address=192.168.100.101/24 interface=ether1 comment=WAN
/ip route add dst-address=0.0.0.0/0 gateway=192.168.100.1
/ip dns set servers=192.168.100.1
```
ทดสอบ: 🖱 **Tools → Ping** → Ping To `192.168.100.1` → **Start** · ⌨ `/ping 192.168.100.1 count=3`

---

## 3. ข้อ 1.1 VLAN Configuration (1 คะแนน)

### 3.1 Router: สร้าง VLAN interface บน ether2 (trunk)
🖱 **Interfaces → แท็บ VLAN** → ➕ ทีละตัว:
| Name | VLAN ID | Interface |
|---|---|---|
| `vlan10-server` | 10 | ether2 |
| `vlan20-dev` | 20 | ether2 |
| `vlan30-guest` | 30 | ether2 |

จากนั้น 🖱 **Interfaces → Interface List** → ➕ List `LAN` Interface `vlan10-server` (ทำซ้ำกับ vlan20-dev, vlan30-guest)

⌨
```routeros
/interface vlan add name=vlan10-server vlan-id=10 interface=ether2
/interface vlan add name=vlan20-dev    vlan-id=20 interface=ether2
/interface vlan add name=vlan30-guest  vlan-id=30 interface=ether2
/interface list member add list=LAN interface=vlan10-server
/interface list member add list=LAN interface=vlan20-dev
/interface list member add list=LAN interface=vlan30-guest
```

### 3.2 Switch: Bridge + VLAN Filtering
> ตั้งค่าโดยต่อโน้ตบุ๊กที่ **ether8** (พอร์ตนี้ไม่ใส่ใน bridge) จะไม่หลุดตอนเปิด VLAN filtering

**ขั้นที่ 1 สร้าง Bridge (ยังไม่เปิด VLAN Filtering)**
- 🖱 **Bridge → แท็บ Bridge** → ➕ Name `bridge1`
  - แท็บ **STP**: Protocol Mode **RSTP** · Priority `1000` (hex = 4096 → เป็น root)
  - แท็บ **General**: ✅ **DHCP Snooping** (ส่วน Add DHCP Option 82 ไม่ต้องติ๊ก)
  - แท็บ **VLAN**: VLAN Filtering ⬜ **ยังไม่ติ๊ก**
  - OK

**ขั้นที่ 2 ใส่พอร์ตเข้า Bridge**: 🖱 **Bridge → แท็บ Ports** → ➕ ทีละพอร์ต
| Interface | แท็บ General | แท็บ VLAN | แท็บ STP |
|---|---|---|---|
| ether1 (ไป Router) | Bridge `bridge1` · ✅ **Trusted** | Frame Types: **admit only VLAN tagged** | – |
| ether2 (Proxmox) | Bridge `bridge1` | **PVID `10`** · Frame Types: admit only untagged and priority tagged | ✅ Edge `yes` · ✅ **BPDU Guard** |
| ether3, ether4, ether5 (Dev) | Bridge `bridge1` | **PVID `20`** · admit only untagged... | Edge `yes` · ✅ BPDU Guard |
| ether6 (AP) | Bridge `bridge1` | **PVID `30`** · admit only untagged... | Edge `yes` · ✅ BPDU Guard |

**ขั้นที่ 3 กำหนดตาราง VLAN**: 🖱 **Bridge → แท็บ VLANs** → ➕
| VLAN IDs | Tagged | Untagged |
|---|---|---|
| `10` | `bridge1`, `ether1` | `ether2` |
| `20` | `ether1` | `ether3`, `ether4`, `ether5` |
| `30` | `ether1` | `ether6` |
> `bridge1` ต้องอยู่ใน Tagged ของ VLAN 10 เพราะ IP จัดการของ Switch อยู่ใน VLAN 10

**ขั้นที่ 4 IP จัดการของ Switch**
- 🖱 **Interfaces → แท็บ VLAN** → ➕ Name `mgmt-vlan10` · VLAN ID `10` · Interface `bridge1`
- 🖱 **IP → Addresses** → ➕ `10.10.10.2/24` Interface `mgmt-vlan10`
- 🖱 **IP → Routes** → ➕ Dst `0.0.0.0/0` Gateway `10.10.10.1`

**ขั้นที่ 5 เปิด VLAN Filtering + ปิดพอร์ตที่ไม่ใช้**
- 🖱 **Bridge → bridge1 → แท็บ VLAN** → ✅ **VLAN Filtering** → OK
- 🖱 **Interfaces** → เลือก ether7 → กด ✖ (Disable)

⌨ (Switch ทั้งหมด)
```routeros
/interface bridge add name=bridge1 protocol-mode=rstp priority=0x1000 dhcp-snooping=yes vlan-filtering=no
/interface bridge port add bridge=bridge1 interface=ether1 trusted=yes frame-types=admit-only-vlan-tagged comment=UPLINK-ROUTER
/interface bridge port add bridge=bridge1 interface=ether2 pvid=10 frame-types=admit-only-untagged-and-priority-tagged edge=yes bpdu-guard=yes comment=PROXMOX
/interface bridge port add bridge=bridge1 interface=ether3 pvid=20 frame-types=admit-only-untagged-and-priority-tagged edge=yes bpdu-guard=yes comment=DEV
/interface bridge port add bridge=bridge1 interface=ether4 pvid=20 frame-types=admit-only-untagged-and-priority-tagged edge=yes bpdu-guard=yes comment=DEV
/interface bridge port add bridge=bridge1 interface=ether5 pvid=20 frame-types=admit-only-untagged-and-priority-tagged edge=yes bpdu-guard=yes comment=DEV
/interface bridge port add bridge=bridge1 interface=ether6 pvid=30 frame-types=admit-only-untagged-and-priority-tagged edge=yes bpdu-guard=yes comment=AP-GUEST
/interface bridge vlan add bridge=bridge1 vlan-ids=10 tagged=bridge1,ether1 untagged=ether2
/interface bridge vlan add bridge=bridge1 vlan-ids=20 tagged=ether1 untagged=ether3,ether4,ether5
/interface bridge vlan add bridge=bridge1 vlan-ids=30 tagged=ether1 untagged=ether6
/interface vlan add name=mgmt-vlan10 vlan-id=10 interface=bridge1
/ip address add address=10.10.10.2/24 interface=mgmt-vlan10
/ip route add dst-address=0.0.0.0/0 gateway=10.10.10.1
/interface bridge set bridge1 vlan-filtering=yes
/interface disable ether7
```

**ตรวจสอบ (ให้กรรมการดู)**
- 🖱 **Bridge → แท็บ VLANs** (ต้องเห็น 10, 20, 30 พร้อม Current Tagged/Untagged) · Router: **Interfaces → แท็บ VLAN**
- ⌨ `/interface bridge vlan print` · `/interface bridge port print` · Router: `/interface vlan print`
- ไม่มีพอร์ตใดใช้ VLAN 1 (PVID 1) → ผ่านเงื่อนไข "ไม่ใช่ Default VLAN"

---

## 4. ข้อ 1.2 Inter-VLAN Routing (3 คะแนน)

ใส่ IP ให้ VLAN interface บน Router → Router รู้จักทั้ง 3 เครือข่ายในตารางเส้นทาง (connected route) และส่งต่อข้าม VLAN ให้เอง

- 🖱 **IP → Addresses** → ➕
  | Address | Interface |
  |---|---|
  | `10.10.10.1/24` | vlan10-server |
  | `10.10.20.1/24` | vlan20-dev |
  | `10.10.30.1/24` | vlan30-guest |

⌨
```routeros
/ip address add address=10.10.10.1/24 interface=vlan10-server
/ip address add address=10.10.20.1/24 interface=vlan20-dev
/ip address add address=10.10.30.1/24 interface=vlan30-guest
```
**ตรวจสอบ**
- 🖱 **IP → Routes** → ต้องเห็น 3 เส้นที่มีแฟล็ก **DAC** (Dynamic, Active, Connected) + เส้น 0.0.0.0/0
- ⌨ `/ip route print` · `/ip address print`
- จากเครื่อง dev: `ping 10.10.10.10` (Proxmox) · `ping 10.10.30.1` · `tracert 10.10.10.11`

---

## 5. ข้อ 1.3 DHCP + Snooping (3 คะแนน)

Router เป็น DHCP Server ตัวเดียว แจกตรงบน VLAN interface ทั้ง 3 ตัว (ไม่ต้องทำ relay)

### 5.1 แบบเร็ว: DHCP Setup Wizard
🖱 **IP → DHCP Server → แท็บ DHCP** → ปุ่ม **DHCP Setup** → DHCP Server Interface `vlan10-server` → Next ไปเรื่อย ๆ (ตรวจ Address Space `10.10.10.0/24`, Gateway `10.10.10.1`, Pool `10.10.10.100-10.10.10.199`, DNS `192.168.100.1`) → ทำซ้ำกับ `vlan20-dev`, `vlan30-guest`

### 5.2 แบบกำหนดเอง (แนะนำให้จำแบบนี้)
- 🖱 **IP → Pool** → ➕ Name `pool-server` Addresses `10.10.10.100-10.10.10.199` (ทำ `pool-dev`, `pool-guest` ด้วย)
- 🖱 **IP → DHCP Server → แท็บ DHCP** → ➕ Name `dhcp-server` · Interface `vlan10-server` · Lease Time `08:00:00` · Address Pool `pool-server` → OK (ทำของ dev, guest ด้วย)
- 🖱 **IP → DHCP Server → แท็บ Networks** → ➕ Address `10.10.10.0/24` · Gateway `10.10.10.1` · DNS Servers `192.168.100.1` · Domain `team01.lab` (ทำของ dev, guest ด้วย)

⌨
```routeros
/ip pool add name=pool-server ranges=10.10.10.100-10.10.10.199
/ip pool add name=pool-dev    ranges=10.10.20.100-10.10.20.199
/ip pool add name=pool-guest  ranges=10.10.30.100-10.10.30.199
/ip dhcp-server add name=dhcp-server interface=vlan10-server address-pool=pool-server lease-time=8h disabled=no
/ip dhcp-server add name=dhcp-dev    interface=vlan20-dev    address-pool=pool-dev    lease-time=8h disabled=no
/ip dhcp-server add name=dhcp-guest  interface=vlan30-guest  address-pool=pool-guest  lease-time=1h disabled=no
/ip dhcp-server network add address=10.10.10.0/24 gateway=10.10.10.1 dns-server=192.168.100.1 domain=team01.lab
/ip dhcp-server network add address=10.10.20.0/24 gateway=10.10.20.1 dns-server=192.168.100.1 domain=team01.lab
/ip dhcp-server network add address=10.10.30.0/24 gateway=10.10.30.1 dns-server=192.168.100.1 domain=team01.lab
```
> เมื่อ DNS ของทีม (Technitium) พร้อม: 🖱 **IP → DHCP Server → Networks** → แก้ DNS Servers ทุกรายการเป็น `10.10.10.11` · ⌨ `/ip dhcp-server network set [find] dns-server=10.10.10.11`

**จอง IP ให้เครื่อง Admin** (ใช้กับ ACL Management ข้อ 7.4): 🖱 **IP → DHCP Server → แท็บ Leases** → คลิกขวาที่เครื่อง Admin → **Make Static** → ดับเบิลคลิก → แก้ Address เป็น `10.10.20.100`

**ตรวจสอบ**: 🖱 **IP → DHCP Server → แท็บ Leases** (เห็นเครื่องจากทั้ง 3 VLAN) · ⌨ `/ip dhcp-server lease print`
ที่ Windows: `ipconfig /release` → `ipconfig /renew` → `ipconfig /all`

### 5.3 DHCP Snooping บน Switch (ยอมรับ DHCP Server เฉพาะพอร์ตที่กำหนด)
ตั้งไว้แล้วในข้อ 3.2:
- Bridge `bridge1` → แท็บ General → ✅ **DHCP Snooping**
- Bridge Port `ether1` (ไป Router) → ✅ **Trusted** → พอร์ตอื่นเป็น untrusted ทั้งหมด

ผล: DHCP Offer/Ack ที่มาจากพอร์ต untrusted (เช่น มีคนเอา Router บ้านมาเสียบพอร์ต dev) จะ **ถูกทิ้ง** ลูกข่ายได้ IP จาก R-TEAM01 เท่านั้น
- ตรวจ: 🖱 **Bridge → Ports** (คอลัมน์ Trusted) · ⌨ `/interface bridge port print detail where trusted=yes` · `/interface bridge print detail` (ดู `dhcp-snooping=yes`)

---

## 6. ข้อ 1.4 NAT (1 คะแนน)

- 🖱 **IP → Firewall → แท็บ NAT** → ➕
  - แท็บ **General**: Chain `srcnat` · Src. Address `10.10.0.0/16` · Out. Interface List `WAN`
  - แท็บ **Action**: Action `masquerade`
  - OK

⌨
```routeros
/ip firewall nat add chain=srcnat src-address=10.10.0.0/16 out-interface-list=WAN action=masquerade comment="NAT ALL VLAN"
```
ตรวจ: 🖱 **IP → Firewall → NAT** (คอลัมน์ Packets/Bytes ต้องเพิ่มขึ้น) · ทดสอบจากเครื่องในทุก VLAN `ping 192.168.100.1`

---

## 7. ข้อ 1.5 ACL ด้วย Firewall Filter (ไม่มี IoT 4 ข้อ / มี IoT 3 ข้อ)

> กฎ firewall อ่าน **จากบนลงล่าง** เจอข้อแรกที่ตรงแล้วหยุด — ลากกฎเปลี่ยนลำดับได้ในหน้าต่าง Filter Rules
> เปิด **Safe Mode** ก่อนทำส่วนนี้เสมอ

### 7.0 กฎพื้นฐาน (ต้องมีก่อน ไม่งั้นการตอบกลับจะโดนบล็อก)
🖱 **IP → Firewall → แท็บ Filter Rules** → ➕
| # | แท็บ General | แท็บ Action | Comment |
|---|---|---|---|
| 1 | Chain `forward` · Connection State: ✅ established ✅ related ✅ untracked | `accept` | FW: established |
| 2 | Chain `forward` · Connection State: ✅ invalid | `drop` | FW: invalid |

⌨
```routeros
/ip firewall filter
add chain=forward action=accept connection-state=established,related,untracked comment="FW: established"
add chain=forward action=drop connection-state=invalid comment="FW: invalid"
```

### 7.1 Standard ACL — ควบคุมการสื่อสารภายในเครือข่าย (1)
ห้าม guest เข้า VLAN dev (กรองด้วย **source อย่างเดียว** + ขาออกไป vlan20 — เทียบเท่า standard ACL ของ Cisco ที่ผูกขาออกที่ VLAN 20)
- 🖱 ➕ General: Chain `forward` · Src. Address `10.10.30.0/24` · Out. Interface `vlan20-dev` → Action `drop` → Comment `STD-ACL: guest -X-> dev`

⌨
```routeros
/ip firewall filter add chain=forward src-address=10.10.30.0/24 out-interface=vlan20-dev action=drop comment="STD-ACL: guest -X-> dev"
```

### 7.2 Extended ACL — อนุญาตเฉพาะ Service ที่กำหนด (1)
guest เข้า server ได้เฉพาะ DNS (53), HTTPS (443) และ MQTT (1883) นอกนั้นห้าม (ออกเน็ตได้ตามปกติ)
| แท็บ General | Action | Comment |
|---|---|---|
| forward · Src `10.10.30.0/24` · Dst `10.10.10.11` · Protocol `udp` · Dst. Port `53` | accept | EXT-ACL: guest DNS |
| forward · Src `10.10.30.0/24` · Dst `10.10.10.11` · Protocol `tcp` · Dst. Port `53,443` | accept | EXT-ACL: guest DNS/HTTPS |
| forward · Src `10.10.30.0/24` · Dst `10.10.10.12` · Protocol `tcp` · Dst. Port `1883` | accept | EXT-ACL: guest MQTT |
| forward · Src `10.10.30.0/24` · Dst `10.10.10.0/24` | drop | EXT-ACL: guest -X-> server |

⌨
```routeros
/ip firewall filter
add chain=forward src-address=10.10.30.0/24 dst-address=10.10.10.11 protocol=udp dst-port=53 action=accept comment="EXT-ACL: guest DNS"
add chain=forward src-address=10.10.30.0/24 dst-address=10.10.10.11 protocol=tcp dst-port=53,443 action=accept comment="EXT-ACL: guest DNS/HTTPS"
add chain=forward src-address=10.10.30.0/24 dst-address=10.10.10.12 protocol=tcp dst-port=1883 action=accept comment="EXT-ACL: guest MQTT"
add chain=forward src-address=10.10.30.0/24 dst-address=10.10.10.0/24 action=drop comment="EXT-ACL: guest -X-> server"
```

### 7.3 ACL ป้องกันการเข้าถึง Server (1)
dev เข้า server ได้เฉพาะพอร์ตที่ใช้ทำงาน
| แท็บ General | Action | Comment |
|---|---|---|
| forward · Src `10.10.20.0/24` · Dst `10.10.10.0/24` · Protocol `tcp` · Dst. Port `80,443,2200,2222,8006,1883` | accept | SRV-ACL: dev allowed tcp |
| forward · Src `10.10.20.0/24` · Dst `10.10.10.11` · Protocol `udp` · Dst. Port `53` | accept | SRV-ACL: dev DNS |
| forward · Src `10.10.20.0/24` · Dst `10.10.10.0/24` · Protocol `icmp` | accept | SRV-ACL: dev ping |
| forward · Src `10.10.20.0/24` · Dst `10.10.10.0/24` | drop | SRV-ACL: drop rest |

⌨
```routeros
/ip firewall filter
add chain=forward src-address=10.10.20.0/24 dst-address=10.10.10.0/24 protocol=tcp dst-port=80,443,2200,2222,8006,1883 action=accept comment="SRV-ACL: dev allowed tcp"
add chain=forward src-address=10.10.20.0/24 dst-address=10.10.10.11 protocol=udp dst-port=53 action=accept comment="SRV-ACL: dev DNS"
add chain=forward src-address=10.10.20.0/24 dst-address=10.10.10.0/24 protocol=icmp action=accept comment="SRV-ACL: dev ping"
add chain=forward src-address=10.10.20.0/24 dst-address=10.10.10.0/24 action=drop comment="SRV-ACL: drop rest"
```
> `8006` = Proxmox GUI · `2200` = SSH ของ VM · `2222` = git SSH ของ GitLab · ปรับรายการตามพอร์ตที่กรรมการกำหนด

### 7.4 ACL สำหรับ Management (1, เฉพาะแบบไม่มี IoT)
ให้เข้าจัดการ Router/Switch ได้เฉพาะเครือข่าย server และเครื่อง Admin (10.10.20.100)

**ขั้นที่ 1 Address List**: 🖱 **IP → Firewall → แท็บ Address Lists** → ➕ Name `MGMT` Address `10.10.10.0/24` · ➕ Name `MGMT` Address `10.10.20.100`

**ขั้นที่ 2 จำกัดที่ตัวบริการ**: 🖱 **IP → Services** → ดับเบิลคลิก `winbox` → **Available From** `10.10.10.0/24`, `10.10.20.100` → OK (ทำกับ `ssh` ด้วย) → เลือก `telnet`, `ftp`, `www`, `api`, `api-ssl` → กด ✖ ปิด

**ขั้นที่ 3 กฎ chain input (ทราฟฟิกที่วิ่งเข้าหาตัว Router เอง)**
| # | แท็บ General | Action | Comment |
|---|---|---|---|
| 1 | input · Connection State: established, related, untracked | accept | IN: established |
| 2 | input · Connection State: invalid | drop | IN: invalid |
| 3 | input · Protocol `icmp` | accept | IN: ping |
| 4 | input · Protocol `udp` · Dst. Port `67` · In. Interface List `LAN` | accept | IN: DHCP (ห้ามลืม ไม่งั้นแจก IP ไม่ได้) |
| 5 | input · Protocol `tcp` · Dst. Port `8291,22` · แท็บ Advanced: Src. Address List `MGMT` | accept | IN: MGMT only |
| 6 | input | drop | IN: drop all |

⌨
```routeros
/ip firewall address-list
add list=MGMT address=10.10.10.0/24
add list=MGMT address=10.10.20.100
/ip service set winbox address=10.10.10.0/24,10.10.20.100/32
/ip service set ssh    address=10.10.10.0/24,10.10.20.100/32
/ip service disable telnet,ftp,www,api,api-ssl
/ip firewall filter
add chain=input action=accept connection-state=established,related,untracked comment="IN: established"
add chain=input action=drop connection-state=invalid comment="IN: invalid"
add chain=input action=accept protocol=icmp comment="IN: ping"
add chain=input action=accept protocol=udp dst-port=67 in-interface-list=LAN comment="IN: DHCP"
add chain=input action=accept protocol=tcp dst-port=8291,22 src-address-list=MGMT comment="IN: MGMT only"
add chain=input action=drop comment="IN: drop all"
```
Switch (CRS): 🖱 **IP → Services** → `winbox`, `ssh` → Available From `10.10.10.0/24`, `10.10.20.100` เช่นเดียวกัน

> ⚠️ กฎ `IN: drop all` ต้องอยู่ **ล่างสุดของ chain input** และต้องเพิ่มกฎ MGMT ก่อน ไม่งั้น WinBox หลุดทันที (ใช้ Safe Mode)

### 7.5 ลำดับกฎที่ถูกต้องทั้งหมด (ตรวจใน IP → Firewall → Filter Rules)
```
chain=forward : established → invalid → STD-ACL → EXT-ACL ×4 → SRV-ACL ×4   (ที่เหลือผ่านหมด = default accept)
chain=input   : established → invalid → ping → DHCP → MGMT → drop all
```
⌨ `/ip firewall filter print` · ดูตัวนับว่ากฎทำงาน: `/ip firewall filter print stats`

**ทดสอบ**
| จากเครื่อง | คำสั่ง | ผลที่ต้องได้ |
|---|---|---|
| guest | `ping 10.10.20.10x` | ❌ timeout (STD-ACL) |
| guest | `nslookup gitlab.team01.lab 10.10.10.11` · `curl -k https://app.team01.lab` | ✅ |
| guest | `ssh -p 2200 devops@10.10.10.11` | ❌ (EXT-ACL) |
| dev | `ssh -p 2200 devops@10.10.10.11` · เปิด `https://10.10.10.10:8006` | ✅ |
| dev | PowerShell `Test-NetConnection 10.10.10.12 -Port 3306` | ❌ False (SRV-ACL) |
| dev (ไม่ใช่ Admin) | WinBox ไป 10.10.20.1 | ❌ |
| Admin 10.10.20.100 | WinBox ไป 10.10.20.1 | ✅ |

---

## 8. การป้องกัน Loop บน Switch (1, เฉพาะแบบไม่มี IoT)

ตั้งไว้แล้วในข้อ 3.2:
- Bridge `bridge1` → แท็บ **STP**: Protocol Mode **RSTP** · Priority `1000` (hex)
- พอร์ตปลายทาง (ether2–ether6) → แท็บ **STP**: **Edge = yes** + ✅ **BPDU Guard**

**ตรวจสอบ**: 🖱 **Bridge → แท็บ Ports** (คอลัมน์ Role/Root Path Cost) · ⌨ `/interface bridge monitor bridge1` (ต้องเห็น `root-bridge: yes`) · `/interface bridge port monitor [find]`

**สาธิต**: เปิด ether7 ชั่วคราวและใส่เข้า bridge (PVID 20, BPDU Guard) แล้วเอาสายเส้นเดียวเสียบ ether5 กับ ether7 → พอร์ตถูกปิดทันที (Log: *bpdu guard*) — ดู 🖱 **Log** · กู้คืนด้วยการ Disable/Enable พอร์ต

---

## 9. (ตัวเลือก) ใช้ Wi-Fi ของ hAP เป็น AP ของ VLAN guest
ถ้าไม่มี AP แยก: สร้าง bridge ฝั่ง guest บน Router แล้วย้าย IP ไปไว้ที่ bridge
1. 🖱 **Bridge** → ➕ Name `br-guest` · **Bridge → Ports** → ➕ `vlan30-guest` → bridge `br-guest` · ➕ `wlan1` (หรือ `wifi1`) → bridge `br-guest`
2. 🖱 **IP → Addresses** → แก้ `10.10.30.1/24` ให้ Interface = `br-guest`
3. 🖱 **IP → DHCP Server** → แก้ `dhcp-guest` ให้ Interface = `br-guest` · และใน **Interface List** เพิ่ม `br-guest` เข้า `LAN`
4. 🖱 **Wireless** (hAP ac²) หรือ **WiFi** (hAP ax²) → ตั้ง SSID `TEAM01-GUEST` + Security WPA2 → Enable
5. แก้กฎที่อ้าง `vlan30-guest`/`10.10.30.0/24` ให้ยังตรง (กฎที่ใช้ src-address ไม่ต้องแก้)

---

## 10. บันทึกและสำรองค่า
- RouterOS บันทึกทุกการเปลี่ยนแปลงอัตโนมัติ (ไม่ต้อง save)
- สำรอง: 🖱 **Files** → **Backup** (ไฟล์ .backup) หรือ ⌨ `/export file=r-team01` (ไฟล์ .rsc อ่านได้ เอาไว้ให้กรรมการดู)
- ดูค่าทั้งหมดในรูปคำสั่ง: ⌨ `/export compact`

---

## ✅ Checklist ส่วนที่ 1 (MikroTik)
- [ ] Router: Interfaces → VLAN มี 10/20/30 · Switch: Bridge → VLANs มี 10/20/30 · ไม่มีพอร์ตใช้ PVID 1
- [ ] IP → Addresses มี 10.10.10.1 / 10.10.20.1 / 10.10.30.1 · ping ข้าม VLAN ได้ครบ
- [ ] IP → DHCP Server → Leases มีเครื่องจาก server และ dev (และ guest)
- [ ] Bridge: DHCP Snooping ✅ · ether1 Trusted ✅ (พอร์ตเดียว)
- [ ] IP → Firewall → NAT masquerade · ทุก VLAN ping 192.168.100.1 ได้
- [ ] Filter Rules: STD-ACL, EXT-ACL, SRV-ACL, MGMT ทดสอบตามตารางข้อ 7.5 แล้ว
- [ ] Bridge: RSTP + Edge + BPDU Guard · `/interface bridge monitor bridge1` เป็น root
- [ ] `/export file=...` สำรองแล้ว
