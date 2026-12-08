# 01 — ส่วนที่ 1 Network (ไม่มี IoT 13 คะแนน / มี IoT 10 คะแนน)

> 📌 ไฟล์นี้ใช้กับ **MikroTik Router + Cisco L3 Switch** — ถ้าทีมใช้ **MikroTik ทั้ง Router และ Switch** ให้ไปที่ [01b-network-mikrotik-winbox.md](01b-network-mikrotik-winbox.md) ซึ่งบอกเมนู WinBox ทุกขั้นตอน (ส่วนเมนู WinBox ของคำสั่งฝั่ง MikroTik ในไฟล์นี้ก็ดูจาก 01b ได้)

ผู้รับผิดชอบ: **A (Infra)** · ผัง IP ดู [00-preparation.md §4](00-preparation.md#4-ผัง-ip-และชื่อ-ค่าตัวอย่าง--วันจริงใช้ของกรรมการ)

ลำดับที่ทำจริง: **MikroTik (ออกเน็ตก่อน) → Switch VLAN → Inter-VLAN → DHCP → Snooping → ACL → STP → บันทึก config**

---

## 1. เตรียมอุปกรณ์ (ทำก่อน ไม่มีคะแนนแต่จำเป็น)

### 1.1 MikroTik — ล้างค่าและตั้งพื้นฐาน
เปิด **WinBox** → แท็บ Neighbors → เชื่อมต่อด้วย **MAC Address** (ใช้ได้แม้ยังไม่มี IP) → เปิด **New Terminal**

```routeros
# ล้างค่าทั้งหมดแบบไม่มี default config (เครื่องจะรีบูต แล้วต่อด้วย MAC ใหม่)
/system reset-configuration no-defaults=yes skip-backup=yes

# หลังรีบูต
/system identity set name=R-TEAM01            # ตั้งชื่อ Router
/user set admin password="Admin@1234"          # ตั้งรหัสผ่าน admin (ค่าเริ่มต้นว่าง/สุ่ม)
/ip address add address=192.168.100.101/24 interface=ether1 comment=WAN       # IP ฝั่งกรรมการ
/ip address add address=10.10.10.254/24   interface=ether2 comment=LAN-VLAN10 # IP ฝั่ง Switch (อยู่ใน VLAN server)
/ip route add dst-address=0.0.0.0/0 gateway=192.168.100.1 comment=DEFAULT     # ออกเน็ตผ่านกรรมการ
/ip dns set servers=192.168.100.1                                             # DNS ของตัว Router เอง
```
> ถ้ากรรมการแจก IP ฝั่ง WAN ด้วย DHCP ให้ใช้ `/ip dhcp-client add interface=ether1 disabled=no` แทน 2 บรรทัด (address + route)

ตรวจสอบ:
```routeros
/ip address print        # ต้องเห็น IP ทั้ง 2 ขา
/ping 192.168.100.1 count=3
/ping 8.8.8.8 count=3     # ถ้ากรรมการเปิดเน็ต
```

### 1.2 Cisco Switch — ล้างค่าและตั้งพื้นฐาน
ต่อสาย Console → PuTTY (Serial, COM?, 9600)

```cisco
enable
write erase                      ! ลบ startup-config
delete flash:vlan.dat            ! ลบฐานข้อมูล VLAN เดิม (กด Enter ยืนยัน)
reload                           ! รีบูต (ตอบ no ถ้าถามว่าจะ save ไหม)
```
หลังบูต (ตอบ `no` ที่ initial configuration dialog):
```cisco
enable
configure terminal
hostname SW-TEAM01                       ! ชื่อสวิตช์
no ip domain-lookup                      ! พิมพ์คำสั่งผิดจะไม่ค้างหา DNS
ip domain-name team01.lab                ! จำเป็นต่อการสร้าง RSA key สำหรับ SSH
enable secret Cisco@1234                 ! รหัสเข้าโหมด privileged
username admin privilege 15 secret Admin@1234   ! user สำหรับ SSH
service password-encryption
line console 0
 logging synchronous                     ! ข้อความ log ไม่แทรกกลางคำสั่งที่พิมพ์
 exit
```

---

## 2. ข้อ 1.1 VLAN Configuration (1 คะแนน)

**เกณฑ์**: มี VLAN **server, dev, guest เท่านั้น** และ **ไม่ใช้ Default VLAN (VLAN 1)** — VLAN ละ 0.33

```cisco
vlan 10
 name SERVER
vlan 20
 name DEV
vlan 30
 name GUEST
 exit

! พอร์ตต่อ Proxmox → VLAN server
interface GigabitEthernet1/0/1
 description PROXMOX
 switchport mode access              ! พอร์ตแบบ access (1 พอร์ต = 1 VLAN)
 switchport access vlan 10

! พอร์ตต่อเครื่องนักพัฒนา → VLAN dev
interface range GigabitEthernet1/0/2 - 4
 description DEV-PC
 switchport mode access
 switchport access vlan 20

! พอร์ตต่อ Access Point → VLAN guest
interface GigabitEthernet1/0/5
 description AP-GUEST
 switchport mode access
 switchport access vlan 30

! พอร์ตที่ไม่ใช้ → ย้ายออกจาก VLAN 1 แล้วปิด
interface range GigabitEthernet1/0/6 - 7
 description UNUSED
 switchport mode access
 switchport access vlan 30
 shutdown

! พอร์ต Uplink ไป MikroTik → VLAN server
interface GigabitEthernet1/0/8
 description UPLINK-MIKROTIK
 switchport mode access
 switchport access vlan 10
 exit

! ปิด SVI ของ VLAN 1 ไม่ให้ใช้งาน
interface vlan 1
 shutdown
 exit
```

**ตรวจสอบ (กรรมการจะดูคำสั่งนี้)**
```cisco
show vlan brief          ! ต้องเห็น 10 SERVER, 20 DEV, 30 GUEST และไม่มีพอร์ตที่ใช้งานค้างใน VLAN 1
show interfaces status   ! ดูว่าพอร์ตไหนอยู่ VLAN อะไร up/down
```
> ชื่อพอร์ตต่างกันตามรุ่น (Gi1/0/1, Gi0/1, GE1) — ใช้ `show interfaces status` ดูชื่อจริงก่อน

---

## 3. ข้อ 1.2 Inter-VLAN Routing (3 คะแนน)

**เกณฑ์**: มี IP ครบทั้ง 3 VLAN (2 คะแนน — **ไม่ครบได้ 0**) + Routing ระหว่าง VLAN ได้ครบทั้งสาม (1 คะแนน — ไม่ครบได้ 0)

**หลักการ**: สร้าง **SVI (Switch Virtual Interface)** = interface เสมือนของแต่ละ VLAN ใส่ IP ให้เป็น Gateway แล้วเปิด `ip routing` ให้สวิตช์ส่งต่อแพ็กเก็ตข้าม VLAN

```cisco
ip routing                                   ! เปิดความสามารถ Layer 3

interface vlan 10
 description GW-SERVER
 ip address 10.10.10.1 255.255.255.0
 no shutdown
interface vlan 20
 description GW-DEV
 ip address 10.10.20.1 255.255.255.0
 no shutdown
interface vlan 30
 description GW-GUEST
 ip address 10.10.30.1 255.255.255.0
 no shutdown
 exit

! เส้นทางออกนอกเครือข่าย → ส่งให้ MikroTik
ip route 0.0.0.0 0.0.0.0 10.10.10.254
```

ฝั่ง **MikroTik** ต้องรู้เส้นทางกลับไปหา VLAN 20/30 (เพราะ MikroTik รู้จักแค่ 10.10.10.0/24):
```routeros
/ip route add dst-address=10.10.20.0/24 gateway=10.10.10.1 comment=TO-DEV
/ip route add dst-address=10.10.30.0/24 gateway=10.10.10.1 comment=TO-GUEST
```

> **Catalyst 2960 (LAN Base)** ต้องเปิดโหมด routing ก่อน: `sdm prefer lanbase-routing` → `end` → `write` → `reload` แล้วจึงใช้ `ip routing` ได้

**ตรวจสอบ**
```cisco
show ip interface brief   ! Vlan10/20/30 ต้องเป็น up/up และมี IP (SVI จะ up เมื่อมีพอร์ตใน VLAN นั้น up อย่างน้อย 1 พอร์ต)
show ip route             ! ต้องเห็น C 10.10.10.0, 10.10.20.0, 10.10.30.0 และ S* 0.0.0.0/0
```
จากเครื่อง PC ใน VLAN dev:
```bat
ping 10.10.20.1      :: gateway ตัวเอง
ping 10.10.10.10     :: ข้าม VLAN ไป Proxmox
ping 10.10.30.1      :: gateway ของ guest
tracert 10.10.10.11  :: ดูว่าผ่าน 10.10.20.1
```
> **ping เครื่อง Windows ไม่ตอบ?** Windows Firewall บล็อก ICMP — เปิดด้วย (Run as Admin):
> `netsh advfirewall firewall add rule name="Allow ICMPv4" protocol=icmpv4:8,any dir=in action=allow`

---

## 4. ข้อ 1.3 DHCP + DHCP Snooping (3 คะแนน)

**เกณฑ์**: DHCP ด้วย **Server เครื่องเดียว** แจก 1 VLAN (1) / 2 VLAN dev+server (1) / Switch ยอมรับ DHCP Server เฉพาะพอร์ตที่กำหนด (1)

**หลักการ**: MikroTik เป็น DHCP Server ตัวเดียว
- VLAN 10: MikroTik อยู่ใน VLAN เดียวกัน → รับ broadcast ได้ตรง ๆ
- VLAN 20/30: broadcast ข้าม VLAN ไม่ได้ → Switch ทำ **DHCP Relay** (`ip helper-address`) แปลงเป็น unicast ส่งให้ MikroTik โดยใส่ IP ของ SVI (giaddr) ไว้ MikroTik จะเลือก pool ตาม giaddr

### 4.1 MikroTik — DHCP Server 3 เครือข่าย
```routeros
# Pool ของแต่ละ VLAN
/ip pool add name=pool-server ranges=10.10.10.100-10.10.10.199
/ip pool add name=pool-dev    ranges=10.10.20.100-10.10.20.199
/ip pool add name=pool-guest  ranges=10.10.30.100-10.10.30.199

# DHCP Server: VLAN10 รับตรง, VLAN20/30 รับผ่าน relay (relay= คือ IP SVI ที่ส่งมา)
/ip dhcp-server add name=dhcp-server interface=ether2 address-pool=pool-server lease-time=8h disabled=no
/ip dhcp-server add name=dhcp-dev   interface=ether2 relay=10.10.20.1 address-pool=pool-dev   lease-time=8h disabled=no
/ip dhcp-server add name=dhcp-guest interface=ether2 relay=10.10.30.1 address-pool=pool-guest lease-time=1h disabled=no

# ค่าที่แจกให้ลูกข่าย (gateway, DNS, domain)
/ip dhcp-server network add address=10.10.10.0/24 gateway=10.10.10.1 dns-server=192.168.100.1 domain=team01.lab
/ip dhcp-server network add address=10.10.20.0/24 gateway=10.10.20.1 dns-server=192.168.100.1 domain=team01.lab
/ip dhcp-server network add address=10.10.30.0/24 gateway=10.10.30.1 dns-server=192.168.100.1 domain=team01.lab
```
> ตอนแรกแจก DNS เป็นของกรรมการ (192.168.100.1) ไปก่อน — **เมื่อ Technitium บน srv1 ใช้ได้แล้ว** ([02 §3](02-server-devops.md#3-ข้อ-22-ต่อ-dns-server-technitium-บน-docker-2-คะแนน)) ให้เปลี่ยนเป็น DNS ของทีม:
> ```routeros
> /ip dhcp-server network set [find] dns-server=10.10.10.11
> ```

(ตัวเลือก) จอง IP ให้เครื่อง Admin เพื่อใช้กับ ACL Management (§6.4):
```routeros
/ip dhcp-server lease add server=dhcp-dev address=10.10.20.100 mac-address=AA:BB:CC:DD:EE:FF comment=ADMIN-PC
```

### 4.2 Switch — DHCP Relay
```cisco
interface vlan 20
 ip helper-address 10.10.10.254     ! ส่งต่อ DHCP ไปหา MikroTik
interface vlan 30
 ip helper-address 10.10.10.254
 exit
```

### 4.3 Switch — DHCP Snooping (ยอมรับ DHCP Server เฉพาะพอร์ตที่กำหนด)
**หลักการ**: เมื่อเปิด snooping ทุกพอร์ตจะเป็น **untrusted** — ถ้ามี DHCP Offer/Ack (ข้อความจากฝั่ง server) เข้ามาทางพอร์ต untrusted จะถูกทิ้ง กันคนเอา Router บ้านมาเสียบแล้วแจก IP มั่ว (Rogue DHCP) เราจึง **trust เฉพาะพอร์ตที่ต่อไป MikroTik**

```cisco
ip dhcp snooping vlan 10,20,30           ! เปิด snooping ใน VLAN ที่ต้องการ
no ip dhcp snooping information option   ! ไม่แทรก Option 82 (ถ้าเปิดไว้ MikroTik/relay มักทิ้งแพ็กเก็ต ทำให้ไม่ได้ IP)
ip dhcp snooping                         ! เปิดใช้งาน global

interface GigabitEthernet1/0/8
 ip dhcp snooping trust                  ! พอร์ตเดียวที่ยอมให้ DHCP Server ตอบได้
 exit
```

**ตรวจสอบ**
```cisco
show ip dhcp snooping            ! ต้องเห็น VLAN 10,20,30 และ Gi1/0/8 = trusted yes
show ip dhcp snooping binding    ! ตาราง MAC–IP–พอร์ต ของเครื่องที่ได้ IP
```
```routeros
/ip dhcp-server lease print      # เห็นเครื่องได้ IP จากทั้ง 3 pool
```
ที่เครื่อง Windows:
```bat
ipconfig /release
ipconfig /renew
ipconfig /all        :: ดู IP, Gateway, DNS Servers, DHCP Server = 10.10.10.254
```
**วิธีสาธิต snooping ให้กรรมการดู**: เอา Router บ้าน/โน้ตบุ๊กที่เปิด DHCP Server ไปเสียบพอร์ต dev → เครื่องอื่นยังได้ IP จาก MikroTik เท่านั้น และ `show ip dhcp snooping statistics` จะเห็นแพ็กเก็ตที่ถูกทิ้ง

---

## 5. ข้อ 1.4 NAT (1 คะแนน)

**เกณฑ์**: NAT ได้**ทุก VLAN** เพื่อติดต่อเครือข่ายภายนอก/เครื่องกรรมการ

**หลักการ**: เครื่องใน 10.10.x.x เป็น private IP — MikroTik แปลง source IP เป็น IP ขา WAN (masquerade) ก่อนส่งออก
```routeros
/ip firewall nat add chain=srcnat src-address=10.10.0.0/16 out-interface=ether1 action=masquerade comment="NAT ALL VLAN"
```
> `10.10.0.0/16` ครอบคลุม 10.10.10/20/30 ในบรรทัดเดียว — เพิ่ม VLAN ทีหลังก็ไม่ต้องแก้

**ตรวจสอบ** — ต้องทดสอบจาก **ทุก VLAN**
```bat
ping 192.168.100.1                      :: เครื่องกรรมการ
curl -k https://registry.vecskill.ovec/v2/_catalog   :: Registry กรรมการ (ชื่อตามที่กรรมการให้)
```
```routeros
/ip firewall nat print stats     # ตัวนับ packets/bytes ต้องขึ้น
/ip firewall connection print where src-address~"10.10.30"   # เห็น connection จาก guest
```

---

## 6. ข้อ 1.5 ACL (ไม่มี IoT 4 ข้อ / มี IoT 3 ข้อ)

**หลักคิดการวาง ACL** (ใช้ตอบกรรมการได้)
- **Standard ACL** ดูแค่ source IP → วางใกล้ **ปลายทาง**
- **Extended ACL** ดู source, destination, protocol, port → วางใกล้ **ต้นทาง**
- ACL มี `deny any` ซ่อนท้ายเสมอ → ต้องมี `permit` ที่ต้องการท้ายรายการ
- อ่านจากบนลงล่าง เจอข้อแรกที่ตรงแล้วหยุด

นโยบายของทีม:
| จาก \ ไป | SERVER | DEV | GUEST | Internet |
|---|---|---|---|---|
| **DEV** | เฉพาะพอร์ตที่กำหนด (§6.3) | ✅ | ✅ | ✅ |
| **GUEST** | เฉพาะ DNS, HTTPS, MQTT (§6.2) | ❌ (§6.1) | ✅ | ✅ |
| **SERVER** | ✅ | ✅ | ✅ | ✅ |

### 6.1 Standard ACL — ควบคุมการสื่อสารภายในเครือข่าย (1)
ห้าม guest เข้า VLAN dev
```cisco
access-list 10 remark BLOCK-GUEST-TO-DEV
access-list 10 deny   10.10.30.0 0.0.0.255     ! wildcard 0.0.0.255 = ทั้ง /24
access-list 10 permit any

interface vlan 20
 ip access-group 10 out       ! out = แพ็กเก็ตที่ถูก route "ออก" ไปยัง VLAN 20 (ใกล้ปลายทาง)
 exit
```
ทดสอบ: จากเครื่อง guest `ping 10.10.20.10x` → **Request timed out** · จากเครื่อง server ping เครื่อง dev → ได้

### 6.2 Extended ACL — อนุญาตเฉพาะ Service ที่กำหนด (1)
guest เข้าหา server ได้เฉพาะ DNS (53), HTTPS (443) และ MQTT (1883 สำหรับ ESP32) — นอกนั้นห้าม แต่ยังออกเน็ตได้
```cisco
ip access-list extended GUEST-IN
 remark --- guest -> server: allow only DNS / HTTPS / MQTT ---
 permit udp 10.10.30.0 0.0.0.255 host 10.10.10.11 eq domain
 permit tcp 10.10.30.0 0.0.0.255 host 10.10.10.11 eq domain
 permit tcp 10.10.30.0 0.0.0.255 host 10.10.10.11 eq 443
 permit tcp 10.10.30.0 0.0.0.255 host 10.10.10.12 eq 1883
 deny   ip  10.10.30.0 0.0.0.255 10.10.10.0 0.0.0.255 log
 permit ip any any
 exit

interface vlan 30
 ip access-group GUEST-IN in    ! in = แพ็กเก็ตที่ "เข้ามา" จาก VLAN 30 (ใกล้ต้นทาง)
 exit
```
ทดสอบจาก guest:
```bat
nslookup gitlab.team01.lab 10.10.10.11      :: ได้ (DNS)
curl -k https://app.team01.lab              :: ได้ (443)
ssh -p 2200 devops@10.10.10.11              :: ไม่ได้ (timeout)
ping 10.10.10.11                            :: ไม่ได้
```

### 6.3 ACL ป้องกันการเข้าถึง Server (1)
dev เข้าหา server ได้เฉพาะพอร์ตที่จำเป็นต่อการทำงาน — นอกนั้นห้าม
```cisco
ip access-list extended DEV-TO-SERVER
 remark --- dev -> server: allow only required services ---
 permit icmp 10.10.20.0 0.0.0.255 10.10.10.0 0.0.0.255
 permit udp  10.10.20.0 0.0.0.255 host 10.10.10.11 eq domain
 permit tcp  10.10.20.0 0.0.0.255 host 10.10.10.11 eq domain
 permit tcp  10.10.20.0 0.0.0.255 10.10.10.0 0.0.0.255 eq 2200      ! SSH (พอร์ตที่กรรมการกำหนด)
 permit tcp  10.10.20.0 0.0.0.255 10.10.10.0 0.0.0.255 eq www       ! 80
 permit tcp  10.10.20.0 0.0.0.255 10.10.10.0 0.0.0.255 eq 443       ! HTTPS ผ่าน Caddy
 permit tcp  10.10.20.0 0.0.0.255 host 10.10.10.11 eq 2222          ! git ผ่าน SSH ของ GitLab
 permit tcp  10.10.20.0 0.0.0.255 host 10.10.10.10 eq 8006          ! Proxmox Web GUI
 permit tcp  10.10.20.0 0.0.0.255 host 10.10.10.12 eq 1883          ! MQTT Explorer (ถ้ามี IoT)
 permit tcp  10.10.20.0 0.0.0.255 host 10.10.10.254 eq 8291         ! WinBox ไป MikroTik
 deny   ip   10.10.20.0 0.0.0.255 10.10.10.0 0.0.0.255 log
 permit ip any any
 exit

interface vlan 20
 ip access-group DEV-TO-SERVER in
 exit
```
ทดสอบจาก dev: `https://gitlab.team01.lab` ได้ · `ssh -p 2200 devops@10.10.10.11` ได้ · `Test-NetConnection 10.10.10.12 -Port 3306` (PowerShell) → **TcpTestSucceeded: False**

> ⚠️ เมื่อใส่ ACL นี้แล้ว การ SSH เข้า **สวิตช์** จาก dev ให้ใช้ IP `10.10.20.1` (SVI ของ dev) แทน 10.10.10.1 เพราะ 10.10.10.0/24 พอร์ต 22 ถูกปิด

### 6.4 ACL สำหรับ Management (1, เฉพาะแบบไม่มี IoT)
**หลักการ**: ให้จัดการ (SSH) สวิตช์/เราเตอร์ได้เฉพาะจากเครือข่าย server และเครื่อง Admin — ใช้ standard ACL ผูกกับ `line vty` ด้วย `access-class`

> เกณฑ์ข้อ 1.1 บังคับให้มีแค่ 3 VLAN จึงไม่สร้าง Management VLAN แยก แต่ใช้ VLAN server เป็นเครือข่ายจัดการ — **ถ้ากรรมการกำหนด Management VLAN แยก ให้ทำตามกรรมการ**

**Switch**
```cisco
crypto key generate rsa modulus 2048    ! สร้างคีย์สำหรับ SSH (ต้องมี hostname + ip domain-name แล้ว)
ip ssh version 2

ip access-list standard MGMT-ONLY
 permit 10.10.10.0 0.0.0.255            ! เครือข่าย server
 permit host 10.10.20.100               ! เครื่อง Admin (จอง IP ไว้ใน §4.1)
 deny   any log
 exit

line vty 0 15
 access-class MGMT-ONLY in              ! ใครจะ SSH เข้าสวิตช์ต้องผ่าน ACL นี้
 transport input ssh                    ! ปิด telnet
 login local                            ! ใช้ username/secret ที่สร้างไว้
 exec-timeout 10 0
 exit
```
**MikroTik**
```routeros
/ip service set winbox address=10.10.10.0/24,10.10.20.100/32
/ip service set ssh    address=10.10.10.0/24,10.10.20.100/32
/ip service disable telnet,ftp,www,api,api-ssl
/ip service print
```
ทดสอบ: จากเครื่อง Admin `ssh admin@10.10.20.1` → ได้ · จากเครื่อง guest `ssh admin@10.10.30.1` → **Connection refused**

**ตรวจสอบ ACL ทั้งหมด**
```cisco
show access-lists               ! ดูทุก ACL พร้อมจำนวน matches
show ip interface vlan 20       ! ดู Outgoing/Inbound access list ที่ผูกอยู่
show running-config | section line vty
```

---

## 7. การป้องกัน Loop บน Switch (1, เฉพาะแบบไม่มี IoT)

**หลักการ**: ใช้ **Rapid PVST+** (STP แบบเร็ว) ตัดเส้นทางวนซ้ำ + **PortFast** ให้พอร์ตปลายทางขึ้นทันที + **BPDU Guard** ถ้ามีคนเอาสวิตช์/สายวนมาเสียบพอร์ตปลายทาง พอร์ตจะถูกปิด (err-disabled)

```cisco
spanning-tree mode rapid-pvst
spanning-tree vlan 10,20,30 priority 4096     ! ให้สวิตช์นี้เป็น Root Bridge

interface range GigabitEthernet1/0/1 - 7
 spanning-tree portfast                       ! พอร์ตต่อเครื่องปลายทาง ขึ้นทันทีไม่ต้องรอ 30 วินาที
 spanning-tree bpduguard enable               ! รับ BPDU เมื่อไหร่ ปิดพอร์ตทันที
 exit

errdisable recovery cause bpduguard           ! เปิดพอร์ตคืนอัตโนมัติ
errdisable recovery interval 60               ! หลัง 60 วินาที
```
**ตรวจสอบ / สาธิต**
```cisco
show spanning-tree summary                    ! Mode: rapid-pvst, Portfast BPDU Guard
show spanning-tree vlan 20                    ! This bridge is the root
show interfaces status err-disabled           ! หลังทดสอบเสียบสายวน
```
สาธิต: เอาสายแลนเส้นเดียวเสียบพอร์ต 6 กับ 7 (เปิด `no shutdown` ชั่วคราว) → พอร์ตจะเป็น err-disabled ทันที เครือข่ายไม่ล่ม

---

## 8. บันทึกค่า (สำคัญมาก — ไฟดับ/รีบูตแล้วค่าไม่หาย)
```cisco
end
copy running-config startup-config     ! หรือ write memory
```
MikroTik บันทึกอัตโนมัติ — สำรองไว้ด้วย `/export file=team01-backup`

---

## 9. หมายเหตุสำหรับ Cisco C1300 / CBS350 (คำสั่งต่างจาก Catalyst)

> รุ่นนี้ใช้ CLI คล้าย IOS แต่ไม่เหมือนทั้งหมด — **ซ้อมกับเครื่องจริงและใช้ `?` ตรวจคำสั่งเสมอ** หรือใช้ Web GUI ช่วย

| เรื่อง | Catalyst (IOS) | C1300 / CBS350 (โดยประมาณ) |
|---|---|---|
| สร้าง VLAN | `vlan 10` → `name SERVER` | `vlan database` → `vlan 10,20,30` แล้วตั้งชื่อที่ `interface vlan 10` → `name SERVER` |
| DHCP Relay | `ip helper-address` ใน SVI | `ip dhcp relay enable` + `ip dhcp relay address 10.10.10.254` และ `ip dhcp relay enable` ใน `interface vlan 20/30` |
| ACL | standard / extended + `ip access-group ... in/out` | มี `ip access-list extended` เป็นหลัก ผูกด้วย `service-acl input NAME` (ขาเข้าเท่านั้น) → ทำ "Standard ACL" โดยเขียน extended ที่กรองเฉพาะ source แล้วอธิบายกรรมการ |
| Management ACL | `access-class` ใน `line vty` | `management access-list NAME` → `management access-class NAME` |
| Web GUI | – | Access Control → IPv4-based ACL / Security → Mgmt Access Method |

---

## ✅ Checklist ส่วนที่ 1
- [ ] `show vlan brief` มี 10/20/30 ชื่อ SERVER/DEV/GUEST
- [ ] `show ip interface brief` Vlan10/20/30 up/up มี IP
- [ ] ping ข้าม VLAN ได้ทั้ง 3 คู่
- [ ] เครื่อง dev และ server ได้ IP จาก DHCP (MikroTik) — guest ด้วย
- [ ] `show ip dhcp snooping` trust เฉพาะ Gi1/0/8
- [ ] ออกไปหาเครื่องกรรมการได้จากทุก VLAN (NAT)
- [ ] ACL 10 / GUEST-IN / DEV-TO-SERVER / MGMT-ONLY ทดสอบได้ตามที่เขียน
- [ ] `show spanning-tree summary` เป็น rapid-pvst + bpduguard
- [ ] `write memory` แล้ว
