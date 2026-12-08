# 02 — ส่วนที่ 2 ตั้งค่าเครือข่ายตามผัง: Server & DevOps (ไม่มี IoT 24 / มี IoT 20)

ผู้รับผิดชอบหลัก: **A (Infra)** · B ช่วยเรื่อง Dockerfile/compose ของแอป

ภาพรวมเครื่อง:
| เครื่อง | IP | บริการ |
|---|---|---|
| Proxmox (pve) | 10.10.10.10 | Web GUI :8006 |
| srv1 (GitLab VM) | 10.10.10.11 | Technitium DNS, Caddy, GitLab, Registry + UI, GitLab Runner |
| srv2 (Production VM) | 10.10.10.12 | MariaDB, Backend :7000, Frontend :3000 (+ Mosquitto, Node-RED) |

> สัญลักษณ์ในคู่มือ: `pve#` = shell ของ Proxmox (root) · `srv1$` / `srv2$` = shell ของ VM (user devops)

---

## 1. ข้อ 2.1 Virtualization: Proxmox (3 คะแนน)

**เกณฑ์**: ติดตั้งได้และมี GUI (1) · สร้าง VM ตามแผนผัง (1) · IP ของ Virtualization ตามที่กรรมการกำหนด (1)

### 1.1 ติดตั้ง Proxmox VE
1. เขียน ISO ลง USB ด้วย Rufus/balenaEtcher (เตรียมก่อนวันแข่ง หรือถามกรรมการว่าจัดให้อย่างไร) → บูตเครื่องแม่ข่ายจาก USB
2. เลือก **Install Proxmox VE (Graphical)** → Accept EULA → เลือก Disk
3. Country/Timezone: Thailand / Asia/Bangkok
4. ตั้งรหัส root + email
5. **Management Network** (ข้อนี้ได้คะแนน):
   - Management Interface: การ์ดแลนที่ต่อกับ Gi1/0/1
   - Hostname (FQDN): `pve.team01.lab`
   - IP (CIDR): `10.10.10.10/24` · Gateway: `10.10.10.1` · DNS: `192.168.100.1`
6. Install → รีบูต → ถอด USB

### 1.2 เข้า GUI
จากเครื่อง dev เปิด `https://10.10.10.10:8006` → ยอมรับ certificate → user `root`, Realm `Linux PAM`

### 1.3 (ถ้าต้องแก้ IP ภายหลัง) แก้ IP ของ Proxmox
```bash
pve# nano /etc/network/interfaces
```
```
auto vmbr0
iface vmbr0 inet static
        address 10.10.10.10/24
        gateway 10.10.10.1
        bridge-ports enp1s0       # ชื่อการ์ดจริงดูด้วย ip -br link
        bridge-stp off
        bridge-fd 0
```
```bash
pve# nano /etc/hosts          # แก้บรรทัด IP ให้เป็น: 10.10.10.10 pve.team01.lab pve
pve# ifreload -a              # โหลดค่าเครือข่ายใหม่โดยไม่ต้องรีบูต
pve# ip -br addr show vmbr0   # ตรวจ IP
```
> `vmbr0` คือ Linux Bridge — เหมือนสวิตช์เสมือน ที่ VM ทุกตัวต่ออยู่ VM จึงได้อยู่ VLAN 10 เดียวกับ Proxmox

### 1.4 ตั้ง Repository ให้ apt ใช้ได้ (ไม่มี subscription)
GUI: เลือก Node `pve` → **Updates → Repositories** → เลือก `enterprise` ทุกรายการ → **Disable** → **Add** → เลือก **No-Subscription** → Add
```bash
pve# apt update      # ต้องไม่มี error 401
```

### 1.5 อัปโหลด ISO Ubuntu
GUI: `local (pve)` → **ISO Images** → **Upload** (เลือกไฟล์จากเครื่อง) หรือ **Download from URL**
```bash
# หรือดาวน์โหลดตรงบน Proxmox (ช่วงมีเน็ต)
pve# cd /var/lib/vz/template/iso
pve# wget https://releases.ubuntu.com/24.04/ubuntu-24.04.3-live-server-amd64.iso
pve# ls /var/lib/vz/template/iso       # จดชื่อไฟล์จริงไว้ใช้ในคำสั่งถัดไป
```

### 1.6 สร้าง VM ตามแผนผัง (ข้อนี้ได้คะแนน)
ทำผ่าน GUI (**Create VM**) หรือใช้คำสั่ง `qm` ซึ่งเร็วกว่าและผิดน้อยกว่า:
```bash
pve# qm create 101 --name srv1-gitlab --ostype l26 --cpu host --cores 4 --memory 9216 \
     --scsihw virtio-scsi-pci --scsi0 local-lvm:80 \
     --net0 virtio,bridge=vmbr0 \
     --ide2 local:iso/ubuntu-24.04.3-live-server-amd64.iso,media=cdrom \
     --boot 'order=scsi0;ide2' --agent enabled=1 \
     --onboot 1 --startup order=1,up=120

pve# qm create 102 --name srv2-prod --ostype l26 --cpu host --cores 2 --memory 4096 \
     --scsihw virtio-scsi-pci --scsi0 local-lvm:40 \
     --net0 virtio,bridge=vmbr0 \
     --ide2 local:iso/ubuntu-24.04.3-live-server-amd64.iso,media=cdrom \
     --boot 'order=scsi0;ide2' --agent enabled=1 \
     --onboot 1 --startup order=2,up=30

pve# qm start 101 && qm start 102
pve# qm list                      # ต้องเห็นทั้ง 2 VM สถานะ running
```
| พารามิเตอร์ | ความหมาย |
|---|---|
| `101`, `102` | VM ID |
| `--cpu host` | ส่งต่อความสามารถ CPU จริงให้ VM (เร็วกว่า) |
| `--scsi0 local-lvm:80` | สร้างดิสก์ 80 GB บน storage `local-lvm` |
| `--net0 virtio,bridge=vmbr0` | การ์ดแลนแบบ virtio ต่อเข้า bridge vmbr0 |
| `--boot 'order=scsi0;ide2'` | บูตดิสก์ก่อน ถ้าดิสก์ว่างจะบูต ISO |
| `--agent enabled=1` | ให้ Proxmox คุยกับ qemu-guest-agent ใน VM ได้ |
| **`--onboot 1`** | **เปิด VM อัตโนมัติเมื่อ Proxmox บูต** (ใช้กับข้อ 2.2) |
| `--startup order=1,up=120` | srv1 เปิดก่อน แล้วรอ 120 วินาทีค่อยเปิดตัวถัดไป |

---

## 2. ข้อ 2.2 ติดตั้ง Ubuntu Server บน VM (3 คะแนน + DNS 2 คะแนน)

**เกณฑ์**: ติดตั้ง/บูตได้ **และเปิดอัตโนมัติเมื่อ Virtualization ดับแล้วเปิดใหม่** (1) · IP static ตามผัง (1) · hostname + domain name ตามกำหนด (1)

### 2.1 ติดตั้ง Ubuntu (ทำทั้ง srv1 และ srv2)
GUI → เลือก VM → **Console** แล้วทำตามตัวติดตั้ง:
1. Language: English → Keyboard: English (US)
2. Type: **Ubuntu Server** (ไม่ใช่ minimized)
3. **Network**: เลือก `ens18` → Edit IPv4 → **Manual**
   - Subnet `10.10.10.0/24` · Address `10.10.10.11` (srv2 = `.12`) · Gateway `10.10.10.1`
   - Name servers `192.168.100.1` (ช่วงแรก — เปลี่ยนเป็น 10.10.10.11 เมื่อ DNS ทีมพร้อม) · Search domains `team01.lab`
4. Proxy: ว่าง · Mirror: ค่าเริ่มต้น (หรือ mirror ที่กรรมการให้)
5. Storage: Use entire disk (ปิด LVM ก็ได้เพื่อให้ได้พื้นที่เต็ม)
6. Profile: Your name `DevOps` · Server name **`srv1`** · Username **`devops`** · Password
7. **Install OpenSSH server: ✅** (ไม่ต้อง import key)
8. Featured snaps: ไม่เลือกอะไร (**ห้ามเลือก docker snap** — เราจะลง Docker แบบ official)
9. รอติดตั้งเสร็จ → **Reboot Now** → ถอด ISO:
```bash
pve# qm set 101 --ide2 none,media=cdrom
```

### 2.2 qemu-guest-agent (ให้ Proxmox สั่ง shutdown/เห็น IP ได้)
```bash
srv1$ sudo apt update && sudo apt install -y qemu-guest-agent
srv1$ sudo systemctl enable --now qemu-guest-agent
```

### 2.3 ตรวจ/แก้ IP แบบ Static ด้วย Netplan (ข้อนี้ได้คะแนน)
```bash
srv1$ ip -br addr                  # ดูชื่อการ์ด (ens18) และ IP ปัจจุบัน
srv1$ ls /etc/netplan/             # ดูชื่อไฟล์ เช่น 50-cloud-init.yaml
srv1$ sudo nano /etc/netplan/50-cloud-init.yaml
```
```yaml
network:
  version: 2
  ethernets:
    ens18:
      dhcp4: false                 # ปิด DHCP ใช้ IP คงที่
      addresses:
        - 10.10.10.11/24           # srv2 = 10.10.10.12/24
      routes:
        - to: default
          via: 10.10.10.1          # Gateway = SVI VLAN 10
      nameservers:
        addresses: [192.168.100.1] # เปลี่ยนเป็น [10.10.10.11] หลังทำ §3
        search: [team01.lab]
```
```bash
# กัน cloud-init เขียนทับค่าเครือข่ายตอนบูต
srv1$ echo "network: {config: disabled}" | sudo tee /etc/cloud/cloud.cfg.d/99-disable-network-config.cfg
srv1$ sudo chmod 600 /etc/netplan/*.yaml   # netplan เตือนถ้าไฟล์อ่านได้ทุกคน
srv1$ sudo netplan try                     # ทดลองใช้ ถ้าหลุดจะย้อนกลับเองใน 120 วินาที (กด Enter ยืนยัน)
srv1$ ip route                             # ต้องเห็น default via 10.10.10.1
srv1$ ping -c 3 10.10.10.1
```

### 2.4 ตั้ง Hostname และ Domain name (ข้อนี้ได้คะแนน)
```bash
srv1$ sudo hostnamectl set-hostname srv1
srv1$ sudo nano /etc/hosts
```
```
127.0.0.1   localhost
127.0.1.1   srv1.team01.lab srv1      # FQDN มาก่อน ชื่อสั้นตามหลัง
10.10.10.11 srv1.team01.lab srv1
```
```bash
srv1$ hostname        # srv1
srv1$ hostname -f     # srv1.team01.lab   ← กรรมการดูอันนี้
srv1$ hostname -d     # team01.lab
srv1$ hostnamectl
```

### 2.5 ทดสอบ "เปิดอัตโนมัติเมื่อ Virtualization ดับแล้วเปิดใหม่" (ข้อนี้ได้คะแนน)
ตรวจว่าตั้งแล้ว: GUI → VM → **Options → Start at boot = Yes** (หรือ `qm config 101 | grep onboot` → `onboot: 1`)
```bash
pve# reboot           # จำลองเครื่องดับ/เปิดใหม่
# หลังบูต
pve# qm list          # VM 101, 102 ต้อง running เองโดยไม่ต้องกด Start
```
> ทุก container ต้องมี `restart: unless-stopped` ใน compose ด้วย ไม่งั้น VM ขึ้นแต่บริการไม่ขึ้น

---

## 3. ข้อ 2.2 (ต่อ) DNS Server: Technitium บน Docker (2 คะแนน)

**เกณฑ์**: มี DNS Server ในเครือข่ายตัวเอง **บน Docker หรือ Linux Server** ตามชื่อที่กรรมการกำหนด ลูกข่ายใช้งานได้ (1) — **ตั้งบน Router/Switch/hosts ไม่ได้คะแนน** · จำกัดการเข้าถึง DNS ด้วย IP ที่กำหนด (ACL) (1)

> ต้องลง Docker ก่อน (ทำ [§5](#5-ข้อ-24-ติดตั้ง-docker-1-คะแนน) แล้วกลับมา)

### 3.1 ปลดพอร์ต 53 ที่ Ubuntu ใช้อยู่
Ubuntu มี `systemd-resolved` ฟังพอร์ต 53 ที่ 127.0.0.53 อยู่แล้ว ต้องปิดส่วนนี้ก่อน ไม่งั้น container ชนพอร์ต
```bash
srv1$ sudo sed -i 's/^#\?DNSStubListener=.*/DNSStubListener=no/' /etc/systemd/resolved.conf
srv1$ sudo ln -sf /run/systemd/resolve/resolv.conf /etc/resolv.conf   # ให้ resolv.conf ชี้ DNS จริง ไม่ใช่ 127.0.0.53
srv1$ sudo systemctl restart systemd-resolved
srv1$ sudo ss -lunp | grep ':53 '     # ต้องไม่มีอะไรฟังพอร์ต 53 แล้ว
```

### 3.2 สร้าง Docker network กลาง และรัน Technitium
ทุกบริการบน srv1 จะอยู่ใน network ชื่อ `proxy` เพื่อให้ Caddy เรียกหาได้ด้วยชื่อ container
```bash
srv1$ docker network create proxy
srv1$ sudo mkdir -p /opt/stack/dns && sudo chown -R devops:devops /opt/stack && cd /opt/stack/dns
srv1$ nano docker-compose.yml
```
```yaml
services:
  dns:
    image: technitium/dns-server:latest
    container_name: dns
    hostname: dns
    restart: unless-stopped
    ports:
      - "53:53/udp"          # DNS query
      - "53:53/tcp"
      - "5380:5380/tcp"      # Web console
    environment:
      - DNS_SERVER_DOMAIN=dns.team01.lab
      - DNS_SERVER_ADMIN_PASSWORD=Admin@1234
      - DNS_SERVER_FORWARDERS=192.168.100.1   # ชื่อที่ไม่รู้จักให้ถาม DNS กรรมการต่อ
    volumes:
      - dns_data:/etc/dns
    networks: [proxy]

volumes:
  dns_data:

networks:
  proxy:
    external: true          # ใช้ network ที่สร้างไว้แล้ว
```
```bash
srv1$ docker compose up -d       # สร้างและรันแบบ background
srv1$ docker compose ps          # สถานะต้องเป็น Up
srv1$ docker compose logs -f     # ดู log (Ctrl+C ออก)
```

### 3.3 สร้าง Zone และ Record
เปิด `http://10.10.10.11:5380` → login `admin` / `Admin@1234`
1. **Zones → Add Zone** → Zone: `team01.lab` · Type: **Primary Zone** → Add
2. **Add Record** (Type A) ทีละรายการ:

| Name | IP | ใช้กับ |
|---|---|---|
| `pve` | 10.10.10.10 | Proxmox |
| `srv1` | 10.10.10.11 | |
| `srv2` | 10.10.10.12 | |
| `dns` | 10.10.10.11 | หน้าเว็บ DNS (ผ่าน Caddy) |
| `gitlab` | 10.10.10.11 | GitLab |
| `registry` | 10.10.10.11 | Docker Registry |
| `regui` | 10.10.10.11 | Registry UI |
| `app` | 10.10.10.11 | Frontend (Caddy ส่งต่อไป srv2) |
| `api` | 10.10.10.11 | Backend (Caddy ส่งต่อไป srv2) |
| `nodered` | 10.10.10.11 | Node-RED (ถ้ามี IoT) |

> ทางลัด: ใช้ HTTP API ของ Technitium ด้วย curl (ช่วยตอนซ้อม/ทำซ้ำ)
> ```bash
> T=$(curl -s "http://localhost:5380/api/user/login?user=admin&pass=Admin@1234" | sed -E 's/.*"token":"([^"]+)".*/\1/')
> curl -s "http://localhost:5380/api/zones/create?token=$T&zone=team01.lab&type=Primary"
> for n in dns gitlab registry regui app api nodered srv1; do
>   curl -s "http://localhost:5380/api/zones/records/add?token=$T&domain=$n.team01.lab&type=A&ipAddress=10.10.10.11"; echo
> done
> curl -s "http://localhost:5380/api/zones/records/add?token=$T&domain=srv2.team01.lab&type=A&ipAddress=10.10.10.12"
> curl -s "http://localhost:5380/api/zones/records/add?token=$T&domain=pve.team01.lab&type=A&ipAddress=10.10.10.10"
> ```

### 3.4 ให้ลูกข่ายใช้ DNS ของทีม
```routeros
# MikroTik: แจก DNS ใหม่ให้ทุก VLAN
/ip dhcp-server network set [find] dns-server=10.10.10.11
```
srv1/srv2: แก้ netplan `nameservers: addresses: [10.10.10.11]` → `sudo netplan apply`

**ทดสอบ (กรรมการจะทำแบบนี้)**
```bat
:: เครื่อง Windows
ipconfig /renew
ipconfig /all | findstr "DNS"         :: ต้องเห็น 10.10.10.11
nslookup gitlab.team01.lab            :: Server: 10.10.10.11  Address: 10.10.10.11
nslookup www.google.com               :: ได้คำตอบ (ผ่าน forwarder)
```
```bash
srv2$ dig @10.10.10.11 app.team01.lab +short     # 10.10.10.11  (ถ้าไม่มี dig: sudo apt install -y dnsutils)
```

### 3.5 ACL ของ DNS — ให้ใช้ได้เฉพาะ IP ที่กำหนด (ข้อนี้ได้คะแนน)
ทำ **2 ชั้น** เพื่อให้กรรมการเห็นชัด:

**ชั้นที่ 1 — ใน Technitium** (เมนูอาจต่างเล็กน้อยตามเวอร์ชัน)
1. **Settings → Recursion** → เลือก **Use Specified Network ACL** → ใส่เครือข่ายที่อนุญาต ทีละบรรทัด:
   ```
   10.10.10.0/24
   10.10.20.0/24
   10.10.30.0/24
   ```
   → **Save Settings** (เครือข่ายอื่นจะถามชื่อภายนอกไม่ได้)
2. **Zones → team01.lab → Options (Zone Options) → Query Access** → เลือก **Use Specified Network ACL** ใส่ 3 เครือข่ายเดียวกัน → Save

**ชั้นที่ 2 — Firewall ของ Host (DOCKER-USER chain)**
> ⚠️ **UFW กัน Docker ไม่ได้**: พอร์ตที่ Docker publish (`ports:`) จะข้าม UFW ไปเลย เพราะ Docker เขียน iptables เอง ต้องกรองที่ chain `DOCKER-USER` ซึ่ง Docker เตรียมไว้ให้ผู้ใช้
```bash
# ลำดับสำคัญ: ใส่ DROP ก่อน แล้วใส่ RETURN (อนุญาต) แทรกไว้บนสุด
srv1$ sudo iptables -I DOCKER-USER -p udp --dport 53 -j DROP
srv1$ sudo iptables -I DOCKER-USER -p tcp --dport 53 -j DROP
srv1$ sudo iptables -I DOCKER-USER -p udp --dport 53 -s 10.10.0.0/16 -j RETURN
srv1$ sudo iptables -I DOCKER-USER -p tcp --dport 53 -s 10.10.0.0/16 -j RETURN
srv1$ sudo iptables -L DOCKER-USER -n --line-numbers     # RETURN ต้องอยู่เหนือ DROP

# บันทึกให้อยู่หลังรีบูต
srv1$ sudo apt install -y iptables-persistent     # ตอบ Yes ตอนถามว่าจะ save ไหม
srv1$ sudo netfilter-persistent save
```
**สาธิต**: ลบ `10.10.30.0/24` ออกจาก ACL ใน Technitium ชั่วคราว → เครื่อง guest `nslookup gitlab.team01.lab` จะได้ **Query refused** → ใส่กลับคืน

---

## 4. ข้อ 2.3 SSH / Remote (5 คะแนน)

**เกณฑ์**: เปิด SSH (1) · เพิ่ม user ตามกำหนดอย่างน้อย 2 user (1) · remote จากเครื่องอื่นด้วย user และ port ที่กำหนด (1) · ตั้ง firewall (UFW) เปิดพอร์ตตามกำหนด (1) · user ใช้ `sudo -i` ได้โดยไม่ใส่รหัสผ่าน (1, ไม่มีในแบบ IoT)

> ทำทั้ง srv1 และ srv2

### 4.1 เปิดบริการ SSH
```bash
srv1$ sudo apt install -y openssh-server      # ถ้าตอนติดตั้งไม่ได้เลือก
srv1$ sudo systemctl enable --now ssh
srv1$ systemctl status ssh --no-pager
```

### 4.2 เพิ่ม User (ชื่อตามที่กรรมการกำหนด)
```bash
srv1$ sudo adduser judge                 # ถามรหัสผ่านและข้อมูล (กด Enter ข้ามได้)
srv1$ sudo adduser devops2               # user ที่ 2 (ถ้า devops มีอยู่แล้วก็นับได้)
srv1$ sudo usermod -aG sudo judge        # เพิ่มเข้า group sudo
srv1$ sudo usermod -aG sudo devops2
srv1$ getent group sudo                  # ตรวจสมาชิก
srv1$ id judge
```

### 4.3 เปลี่ยนพอร์ต SSH ตามที่กำหนด (ตัวอย่าง 2200)
> ⚠️ **ทำ UFW (§4.4) ให้เปิดพอร์ตใหม่ก่อน** แล้วอย่าปิด session เดิมจนกว่าจะ login พอร์ตใหม่ได้
```bash
srv1$ sudo sed -i 's/^#\?Port .*/Port 2200/' /etc/ssh/sshd_config
srv1$ sudo sed -i 's/^#\?PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
srv1$ sudo sshd -t                                  # ตรวจ syntax ต้องไม่มีข้อความ error
srv1$ sudo sshd -T | grep -E '^(port|passwordauthentication|permitrootlogin)'   # ดูค่าจริงที่ใช้
```
**Ubuntu 24.04 ใช้ socket activation** — sshd ถูกเปิดผ่าน `ssh.socket` ต้องสั่งแบบนี้พอร์ตใหม่จึงมีผล:
```bash
srv1$ sudo systemctl daemon-reload
srv1$ sudo systemctl restart ssh.socket
srv1$ sudo ss -tlnp | grep 2200       # ต้องเห็น LISTEN :2200
```
> ถ้า `passwordauthentication no` ให้ดูไฟล์ใน `/etc/ssh/sshd_config.d/` (เช่น `50-cloud-init.conf`) แล้วแก้เป็น `yes`

ทดสอบจากเครื่องอื่นใน Network (ข้อนี้ได้คะแนน):
```bat
ssh -p 2200 judge@10.10.10.11
ssh -p 2200 devops2@srv1.team01.lab
```

### 4.4 Firewall (UFW)
```bash
srv1$ sudo ufw default deny incoming     # ขาเข้า: ปิดทั้งหมดเป็นค่าเริ่มต้น
srv1$ sudo ufw default allow outgoing    # ขาออก: เปิด
srv1$ sudo ufw allow 2200/tcp comment 'SSH'
srv1$ sudo ufw allow 80,443/tcp comment 'Caddy HTTP/HTTPS'
srv1$ sudo ufw allow 53 comment 'DNS'
srv1$ sudo ufw allow 2222/tcp comment 'GitLab SSH'
srv1$ sudo ufw enable                    # ตอบ y
srv1$ sudo ufw status verbose            # กรรมการดูอันนี้
srv1$ sudo ufw status numbered           # ลบกฎด้วย: sudo ufw delete <เลข>
```
srv2:
```bash
srv2$ sudo ufw default deny incoming && sudo ufw default allow outgoing
srv2$ sudo ufw allow 2200/tcp && sudo ufw allow 3000/tcp && sudo ufw allow 7000/tcp
srv2$ sudo ufw allow 1883/tcp && sudo ufw allow 1880/tcp     # ถ้ามี IoT
srv2$ sudo ufw enable && sudo ufw status verbose
```
> อธิบายกรรมการได้: UFW คุมบริการที่รันบน Host โดยตรง (เช่น SSH) ส่วนพอร์ตของ Docker ต้องคุมที่ `DOCKER-USER` (§3.5) และ ACL บนสวิตช์ (01 §6)

### 4.5 sudo โดยไม่ต้องใส่รหัสผ่าน
```bash
srv1$ echo 'judge ALL=(ALL:ALL) NOPASSWD: ALL'   | sudo tee /etc/sudoers.d/90-judge
srv1$ echo 'devops2 ALL=(ALL:ALL) NOPASSWD: ALL' | sudo tee /etc/sudoers.d/91-devops2
srv1$ echo 'devops ALL=(ALL:ALL) NOPASSWD: ALL'  | sudo tee /etc/sudoers.d/92-devops
srv1$ sudo chmod 440 /etc/sudoers.d/9*
srv1$ sudo visudo -c          # ต้องขึ้น parsed OK ทุกไฟล์ (ถ้าไฟล์ sudoers เสีย จะใช้ sudo ไม่ได้อีกเลย)
```
ทดสอบ:
```bash
ssh -p 2200 judge@10.10.10.11
judge@srv1$ sudo -i           # ต้องเป็น root@srv1 ทันทีโดยไม่ถามรหัสผ่าน
root@srv1# whoami             # root
```

---

## 5. ข้อ 2.4 ติดตั้ง Docker (1 คะแนน)

**เกณฑ์**: ติดตั้งและใช้งานได้ เช่น `docker ps`, `run`, `exec` — ทำทั้ง srv1 และ srv2

```bash
srv1$ curl -fsSL https://get.docker.com -o get-docker.sh   # สคริปต์ติดตั้ง official
srv1$ sudo sh get-docker.sh                                  # ติดตั้ง docker-ce, cli, containerd, compose plugin
srv1$ sudo usermod -aG docker devops                         # ให้ devops ใช้ docker ได้โดยไม่ต้อง sudo
srv1$ newgrp docker                                          # ให้สิทธิ์ group มีผลทันที (หรือ logout/login)
srv1$ docker version && docker compose version
srv1$ sudo systemctl is-enabled docker                       # enabled = เปิดเองตอนบูต
```

### 5.1 ดึง image จาก Registry ของกรรมการ (ตามที่กรรมการชี้แจงวันแรก)
**กรณี Registry กรรมการใช้ HTTPS ด้วย CA ของกรรมการ** — นำไฟล์ CA มาวาง:
```bash
srv1$ sudo mkdir -p /etc/docker/certs.d/registry.vecskill.ovec
srv1$ sudo cp ca.crt /etc/docker/certs.d/registry.vecskill.ovec/ca.crt
```
**กรณีเป็น mirror ของ Docker Hub** — ให้ `docker pull node:20-alpine` ไปดึงจากกรรมการอัตโนมัติ:
```bash
srv1$ sudo nano /etc/docker/daemon.json
```
```json
{
  "registry-mirrors": ["https://registry.vecskill.ovec"],
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
```
```bash
srv1$ sudo systemctl restart docker
srv1$ docker info | grep -A1 "Registry Mirrors"
```
**กรณีต้องระบุชื่อเต็ม** — pull แล้ว tag กลับเป็นชื่อสั้น:
```bash
srv1$ docker pull registry.vecskill.ovec/library/node:20-alpine
srv1$ docker tag  registry.vecskill.ovec/library/node:20-alpine node:20-alpine
```

### 5.2 สาธิตคำสั่งพื้นฐาน (ข้อนี้ได้คะแนน)
```bash
srv1$ docker run --rm hello-world                  # run: สร้าง container จาก image แล้วรัน (--rm ลบทิ้งเมื่อจบ)
srv1$ docker run -d --name web -p 8080:80 nginx:alpine   # -d background, -p host:container
srv1$ docker ps                                    # ดู container ที่กำลังรัน
srv1$ docker exec -it web sh -c "nginx -v; hostname"     # exec: รันคำสั่งใน container ที่รันอยู่
srv1$ curl -I http://localhost:8080                # HTTP/1.1 200 OK
srv1$ docker logs web                              # ดู log
srv1$ docker rm -f web                             # หยุดและลบ
srv1$ docker images                                # ดู image ในเครื่อง
```

### 5.3 ดึง image ที่ต้องใช้ทั้งหมดไว้ก่อน (ช่วงมีเน็ต)
```bash
srv1$ for i in technitium/dns-server:latest caddy:2 gitlab/gitlab-ce:latest registry:2 \
        joxit/docker-registry-ui:latest node:20-alpine mariadb:11; do docker pull $i; done
srv2$ for i in mariadb:11 eclipse-mosquitto:2 nodered/node-red:latest; do docker pull $i; done
```

---

## 6. ข้อ 2.4 ติดตั้ง GitLab ใน Container (2 คะแนน)

**เกณฑ์**: ติดตั้ง GitLab ใน container/VM และเข้าเว็บได้ (1) · สร้าง User ใน GitLab และเข้าหน้า UI ได้ (1)

> GitLab บูตนาน 5–10 นาที → **สั่ง `up -d` ทันทีแล้วไปทำ §7 Caddy ระหว่างรอ**

### 6.1 Compose ของ GitLab
```bash
srv1$ mkdir -p /opt/stack/gitlab && cd /opt/stack/gitlab
srv1$ nano docker-compose.yml
```
```yaml
services:
  gitlab:
    image: gitlab/gitlab-ce:latest
    container_name: gitlab
    hostname: gitlab.team01.lab
    restart: unless-stopped
    shm_size: "256m"
    ports:
      - "2222:22"                     # git ผ่าน SSH (ส่วน HTTP ให้ Caddy เข้ามาทาง network proxy)
    environment:
      GITLAB_OMNIBUS_CONFIG: |
        external_url 'https://gitlab.team01.lab'   # URL ที่ผู้ใช้เห็น (HTTPS จาก Caddy)
        nginx['listen_port'] = 80                  # nginx ใน GitLab ฟัง HTTP ธรรมดา
        nginx['listen_https'] = false              # ไม่ทำ HTTPS เอง (Caddy ทำให้)
        letsencrypt['enable'] = false
        gitlab_rails['gitlab_shell_ssh_port'] = 2222
        gitlab_rails['initial_root_password'] = 'Team01@GitLab#2569'
        gitlab_rails['registry_enabled'] = false   # ใช้ Registry แยก (§9)
        puma['worker_processes'] = 2               # ลด RAM
        sidekiq['concurrency'] = 10
        prometheus_monitoring['enable'] = false
    volumes:
      - gitlab_config:/etc/gitlab
      - gitlab_logs:/var/log/gitlab
      - gitlab_data:/var/opt/gitlab
    networks: [proxy]

volumes:
  gitlab_config:
  gitlab_logs:
  gitlab_data:

networks:
  proxy:
    external: true
```
```bash
srv1$ docker compose up -d
srv1$ docker compose logs -f gitlab          # รอจนเห็น log หยุดไหลเร็ว ๆ
srv1$ docker ps                              # STATUS ต้องเป็น (healthy) — ช่วงแรกเป็น (health: starting)
srv1$ docker exec gitlab gitlab-ctl status   # ทุกบริการ run:
```
> ถ้ารหัสผ่าน root ไม่ทำงาน (รหัสไม่ผ่านเงื่อนไข GitLab จะสุ่มให้): `docker exec gitlab grep 'Password:' /etc/gitlab/initial_root_password` (ไฟล์ถูกลบอัตโนมัติหลัง 24 ชม.)

### 6.2 เข้าเว็บ (หลังทำ §7 แล้ว)
เปิด `https://gitlab.team01.lab` → login `root` / `Team01@GitLab#2569`

### 6.3 สร้าง User, Group, Project
1. **Admin (มุมซ้ายล่าง) → Users → New user**
   - Name `Backend Dev` · Username `backend` · Email `backend@team01.lab` → Create
   - กด **Edit** → ตั้ง Password → Save (ทำซ้ำสำหรับ `frontend`, `devops`)
2. **Admin → Settings → General → Sign-up restrictions** → ปิด Sign-up enabled (ความปลอดภัย)
3. สร้าง Group `team01` → New project → **Create blank project** `repair-system` (Visibility: Internal)
4. Project → **Manage → Members** → เพิ่ม `devops` = Maintainer, `backend` / `frontend` = Developer
5. logout แล้ว login ด้วย `backend` → ต้องเข้า UI ได้ (ข้อนี้ได้คะแนน)

---

## 7. ข้อ 2.5 Reverse Proxy HTTPS ด้วย Caddy + Domain (2 คะแนน)

**เกณฑ์**: ใช้ docker-compose.yaml สำหรับ reverse proxy เพื่อให้บริการ HTTPS (Caddy/NPM) (1, ไม่มีในแบบ IoT) · ใช้ reverse proxy กับ host/domain ของระบบ **registry, gitlab, frontend, backend** เช่น `https://gitlab.mydomain.lab` (1)

**หลักการ**: Caddy รับทุก request ที่พอร์ต 80/443 ดูชื่อโดเมน แล้วส่งต่อไปยัง service ที่ถูกต้อง พร้อมออก certificate ให้เองจาก **CA ภายในของ Caddy** (`local_certs`) เพราะโดเมน `.lab` ใช้ Let's Encrypt ไม่ได้

### 7.1 Caddyfile + compose
```bash
srv1$ mkdir -p /opt/stack/proxy && cd /opt/stack/proxy
srv1$ nano Caddyfile
```
```caddyfile
{
	local_certs            # ออก cert ทุกโดเมนจาก CA ภายในของ Caddy
}

gitlab.team01.lab {
	reverse_proxy gitlab:80              # ชื่อ container ใน network proxy
}
registry.team01.lab {
	reverse_proxy registry:5000
}
regui.team01.lab {
	reverse_proxy registry-ui:80
}
dns.team01.lab {
	reverse_proxy dns:5380
}
app.team01.lab {
	reverse_proxy 10.10.10.12:3000       # Frontend บน srv2
}
api.team01.lab {
	reverse_proxy 10.10.10.12:7000       # Backend บน srv2
}
nodered.team01.lab {
	reverse_proxy 10.10.10.12:1880       # Node-RED บน srv2 (ถ้ามี IoT)
}
```
```yaml
# /opt/stack/proxy/docker-compose.yml
services:
  caddy:
    image: caddy:2
    container_name: caddy
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data          # เก็บ CA และ certificate (ห้ามหาย ไม่งั้นต้องแจก CA ใหม่)
      - caddy_config:/config
    networks: [proxy]

volumes:
  caddy_data:
  caddy_config:

networks:
  proxy:
    external: true
```
```bash
srv1$ docker compose up -d
srv1$ docker compose logs caddy | grep -i -E "error|certificate"
# แก้ Caddyfile แล้วโหลดใหม่โดยไม่ต้อง restart:
srv1$ docker exec caddy caddy reload --config /etc/caddy/Caddyfile
```

### 7.2 แจก Root CA ของ Caddy ให้ทุกเครื่องเชื่อถือ
```bash
srv1$ cd /opt/stack/proxy
srv1$ docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt ./caddy-root.crt
```
**Linux (srv1, srv2) — ให้ระบบ, git, gitlab-runner เชื่อถือ**
```bash
srv1$ sudo cp caddy-root.crt /usr/local/share/ca-certificates/caddy-root.crt
srv1$ sudo update-ca-certificates                 # 1 added
# Docker ต้องเชื่อถือ registry ของเราแยกต่างหาก
srv1$ sudo mkdir -p /etc/docker/certs.d/registry.team01.lab
srv1$ sudo cp caddy-root.crt /etc/docker/certs.d/registry.team01.lab/ca.crt
# ส่งไฟล์ให้ srv2 แล้วทำ 4 บรรทัดเดียวกันบน srv2
srv1$ scp -P 2200 caddy-root.crt devops@10.10.10.12:~
```
**Windows (เครื่อง dev ทุกเครื่อง)** — copy ไฟล์มา (`scp -P 2200 devops@10.10.10.11:/opt/stack/proxy/caddy-root.crt .`) แล้ว **Run as Administrator**:
```bat
certutil -addstore -f Root caddy-root.crt
```
ปิดเปิดเบราว์เซอร์ใหม่ (Firefox ต้อง import เองใน Settings → Certificates)

**ทดสอบ (ข้อนี้ได้คะแนน)**
```bash
srv2$ curl -I https://gitlab.team01.lab        # HTTP/2 302 (ไม่มี error certificate)
srv2$ curl https://registry.team01.lab/v2/     # {}
```
เปิดเบราว์เซอร์: `https://gitlab.team01.lab`, `https://regui.team01.lab`, `https://app.team01.lab`, `https://api.team01.lab/api/health` → **รูปกุญแจ ไม่มีคำเตือน**

---

## 8. ข้อ 2.5 Dockerfile + docker-compose หลาย service (2 คะแนน)

**เกณฑ์**: สร้างและใช้ Dockerfile สำหรับแอป Node/เว็บที่พัฒนา (1) · ใช้ docker-compose.yaml สำหรับบริการมากกว่า 1 (เช่น app + db) ใน 1 compose (1) · (+ ข้อ 4.6 "มี Dockerfile สำหรับ Backend" อีก 1)

โครงสร้าง repo (รายละเอียดโค้ดใน [05](05-backend.md), [06](06-frontend.md)):
```
repair-system/
├── .gitlab-ci.yml
├── backend/   (Dockerfile, package.json, src/, test/)
├── frontend/  (Dockerfile, package.json, nuxt.config.ts, pages/ ...)
├── db/schema.sql
├── deploy/docker-compose.prod.yml
├── docker-compose.yml          # สำหรับรันบนเครื่อง dev
└── README.md                   # API Design (04 §5)
```

### 8.1 `backend/Dockerfile` — multi-stage มี 2 target: `test` และ `prod`
```dockerfile
# ---------- base: ติดตั้งร่วม ----------
FROM node:20-alpine AS base
WORKDIR /app
COPY package*.json ./

# ---------- test: มี devDependencies (jest, supertest) ใช้ใน stage test ของ pipeline ----------
FROM base AS test
RUN npm ci
COPY . .
CMD ["npm", "test"]

# ---------- prod: เฉพาะ dependencies ที่ใช้จริง ----------
FROM base AS prod
ENV NODE_ENV=production
RUN npm ci --omit=dev
COPY . .
RUN mkdir -p uploads && chown -R node:node /app
# ไม่รันด้วย root (Dockerfile ใส่ comment ท้ายบรรทัดคำสั่งไม่ได้ ต้องขึ้นบรรทัดใหม่)
USER node
EXPOSE 7000
CMD ["node", "src/server.js"]
```
`backend/.dockerignore` (ไม่ให้ไฟล์เหล่านี้เข้าไปใน image):
```
node_modules
uploads
.env
coverage
```
> **ทำไม `COPY package*.json` ก่อน `COPY . .`**: Docker cache เป็นชั้น ๆ — ถ้า package.json ไม่เปลี่ยน ชั้น `npm ci` จะใช้ cache เดิม build เร็วขึ้นมาก และ **ทำงานได้แม้ไม่มีอินเทอร์เน็ต** (ดู §10.7)

### 8.2 `frontend/Dockerfile` (Nuxt)
```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# build แล้วได้โฟลเดอร์ .output
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build /app/.output ./.output
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
```
`frontend/.dockerignore`: `node_modules`, `.nuxt`, `.output`, `test-results`, `playwright-report`

ทดสอบ build บนเครื่อง:
```bash
docker build --target prod -t backend:dev ./backend
docker build -t frontend:dev ./frontend
docker images | grep -E "backend|frontend"
```

### 8.3 `docker-compose.yml` สำหรับเครื่อง dev (db + phpMyAdmin + backend + frontend)
```yaml
services:
  db:
    image: mariadb:11
    restart: unless-stopped
    environment:
      MARIADB_ROOT_PASSWORD: rootpass
      MARIADB_DATABASE: repair_db
      MARIADB_USER: app
      MARIADB_PASSWORD: apppass
    ports: ["3306:3306"]                     # ให้ HeidiSQL ต่อได้
    volumes:
      - db_data:/var/lib/mysql
      - ./db/schema.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro   # รันครั้งแรกตอน volume ว่าง
  phpmyadmin:
    image: phpmyadmin
    environment: { PMA_HOST: db }
    ports: ["8080:80"]
    depends_on: [db]
  backend:
    build: { context: ./backend, target: prod }
    environment:
      DB_HOST: db
      DB_USER: app
      DB_PASSWORD: apppass
      DB_NAME: repair_db
      JWT_SECRET: dev-secret-change-me
      CORS_ORIGIN: http://localhost:3000
    ports: ["7000:7000"]
    depends_on: [db]
  frontend:
    build: ./frontend
    environment:
      NUXT_PUBLIC_API_BASE: http://localhost:7000
    ports: ["3000:3000"]
    depends_on: [backend]
volumes:
  db_data:
```
```bash
docker compose up -d --build        # build แล้วรันทุก service
docker compose ps
docker compose logs -f backend
docker compose down                 # หยุด (ใส่ -v ถ้าจะลบข้อมูล DB เพื่อให้ schema.sql รันใหม่)
```

### 8.4 `deploy/docker-compose.prod.yml` — สำหรับ srv2 (ใช้ image จาก Registry)
```yaml
services:
  db:
    image: mariadb:11
    restart: unless-stopped
    environment:
      MARIADB_ROOT_PASSWORD: ${DB_ROOT_PASSWORD}
      MARIADB_DATABASE: ${DB_NAME}
      MARIADB_USER: ${DB_USER}
      MARIADB_PASSWORD: ${DB_PASSWORD}
    volumes:
      - db_data:/var/lib/mysql
      - ./schema.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro
    healthcheck:
      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
      interval: 10s
      timeout: 5s
      retries: 12
  backend:
    image: registry.team01.lab/team01/backend:${TAG:-latest}
    restart: unless-stopped
    env_file: .env
    environment:
      DB_HOST: db
    ports: ["7000:7000"]
    volumes:
      - uploads:/app/uploads                 # ไฟล์ที่อัปโหลดไม่หายเมื่อ deploy ใหม่
    depends_on:
      db: { condition: service_healthy }     # รอ DB พร้อมก่อน
  frontend:
    image: registry.team01.lab/team01/frontend:${TAG:-latest}
    restart: unless-stopped
    environment:
      NUXT_PUBLIC_API_BASE: https://api.team01.lab
    ports: ["3000:3000"]
    depends_on: [backend]
volumes:
  db_data:
  uploads:
networks:
  default:
    name: appnet                             # network กลางที่ stack IoT (03) ใช้ร่วม เพื่อให้ Node-RED เรียก db ได้
    external: true                           # สร้างเองครั้งเดียว (ด้านล่าง) ทั้ง 2 stack จะได้ไม่แย่งกันเป็นเจ้าของ
```
เตรียม srv2 (ครั้งเดียว):
```bash
srv2$ docker network create appnet
srv2$ sudo mkdir -p /opt/app && sudo chown devops:devops /opt/app
srv2$ nano /opt/app/.env
```
```env
DB_ROOT_PASSWORD=Root@Prod2569
DB_NAME=repair_db
DB_USER=app
DB_PASSWORD=App@Prod2569
JWT_SECRET=ใส่ข้อความสุ่มยาว-อย่างน้อย-32-ตัวอักษร
JWT_EXPIRES_IN=8h
CORS_ORIGIN=https://app.team01.lab
PORT=7000
```
```bash
srv2$ chmod 600 /opt/app/.env
```

---

## 9. Docker Registry + UI (รองรับข้อ 2.6–2.7 และงานข้อ 3.2.10)

```bash
srv1$ mkdir -p /opt/stack/registry && cd /opt/stack/registry
srv1$ nano docker-compose.yml
```
```yaml
services:
  registry:
    image: registry:2
    container_name: registry
    restart: unless-stopped
    environment:
      REGISTRY_STORAGE_DELETE_ENABLED: "true"    # ให้ลบ image ได้
    volumes:
      - registry_data:/var/lib/registry
    networks: [proxy]
  registry-ui:
    image: joxit/docker-registry-ui:latest
    container_name: registry-ui
    restart: unless-stopped
    environment:
      SINGLE_REGISTRY: "true"
      REGISTRY_TITLE: "Team01 Registry"
      NGINX_PROXY_PASS_URL: http://registry:5000  # UI เรียก registry ผ่าน nginx ภายใน ไม่ติด CORS
      DELETE_IMAGES: "true"
      SHOW_CONTENT_DIGEST: "true"
    networks: [proxy]
volumes:
  registry_data:
networks:
  proxy:
    external: true
```
```bash
srv1$ docker compose up -d
# ทดสอบ push/pull ผ่านโดเมน HTTPS
srv1$ docker tag hello-world registry.team01.lab/test/hello:1
srv1$ docker push registry.team01.lab/test/hello:1
srv1$ curl https://registry.team01.lab/v2/_catalog          # {"repositories":["test/hello"]}
srv2$ docker pull registry.team01.lab/test/hello:1          # srv2 ต้อง pull ได้ (ทำ §7.2 แล้ว)
```
เปิด `https://regui.team01.lab` → เห็น repository `test/hello`

> (ตัวเลือก) ใส่รหัสผ่าน registry: สร้าง htpasswd ด้วย `docker run --rm --entrypoint htpasswd httpd:2 -Bbn ciuser 'Ci@2569' > htpasswd` แล้วเพิ่ม env `REGISTRY_AUTH=htpasswd`, `REGISTRY_AUTH_HTPASSWD_REALM=Registry`, `REGISTRY_AUTH_HTPASSWD_PATH=/auth/htpasswd` + mount ไฟล์ไว้ที่ `/auth` จากนั้นทุกเครื่องต้อง `docker login registry.team01.lab` ก่อน push/pull

---

## 10. ข้อ 2.6-2.7 GitLab CI ครบ 4 Stage (4 คะแนน)

**เกณฑ์**
- 2.6 สร้าง `.gitlab-ci.yml` มี stage ครบ **Build, Test, Push ขึ้น Registry ของตนเอง, Deploy ไป Server ของตนเอง** (1)
- 2.7 Push code แล้วเกิด Trigger จริง (0.5) · **4 stage ทำงานได้จริงทุกขั้นตอน (2 — ได้ไม่ครบ = 0, ไม่หารเฉลี่ย)** · build และสร้าง image ได้ (0.5)
- 4.6 เขียน pipeline 4 stage ทำงานได้ทุก stage (1) · ทำงานอัตโนมัติเมื่อ Push (1)

> ⚠️ ตัวอย่างบนเว็บ vecskill ใช้ 3 stage (`test` → `build and push` → `deploy`) — **ต้องแยก build กับ push เป็นคนละ stage** ตามที่เกณฑ์เขียน

**การออกแบบ**: ใช้ GitLab Runner แบบ **shell executor** ติดตั้งบน srv1 โดยตรง
- image ที่ build ใน stage `build` อยู่ใน Docker ของ srv1 → stage `test` และ `push` ใช้ต่อได้ทันที
- มีคำสั่ง `ssh`/`scp` ในเครื่องอยู่แล้ว → stage `deploy` ไม่ต้องดึง image เพิ่ม (เหมาะกับสนามที่ไม่มีเน็ต)

```
push code ──► [build] build image backend/frontend
              [test]  สร้าง MariaDB ชั่วคราว → รัน unit + integration test ใน image test
              [push]  docker push → registry.team01.lab           (เฉพาะ branch main)
              [deploy] scp compose → ssh srv2 → docker compose pull && up -d   (เฉพาะ main)
```

### 10.1 ติดตั้ง GitLab Runner บน srv1 (ช่วงมีเน็ต)
```bash
srv1$ curl -L "https://packages.gitlab.com/install/repositories/runner/gitlab-runner/script.deb.sh" | sudo bash
srv1$ sudo apt install -y gitlab-runner
srv1$ sudo usermod -aG docker gitlab-runner          # ให้ job สั่ง docker ได้
srv1$ sudo rm -f /home/gitlab-runner/.bash_logout    # ไฟล์นี้ทำให้ job ล้มที่ "Preparing environment" บน Ubuntu
srv1$ gitlab-runner --version
```

### 10.2 สร้าง Runner ใน GitLab แล้ว Register
GitLab → Project `repair-system` → **Settings → CI/CD → Runners → New project runner**
- Tags: `shell` · ✅ Run untagged jobs (ไม่บังคับ) → **Create runner** → คัดลอก token `glrt-...`

```bash
srv1$ sudo gitlab-runner register --non-interactive \
        --url https://gitlab.team01.lab \
        --token glrt-xxxxxxxxxxxxxxxxxxxx \
        --executor shell \
        --description srv1-shell
srv1$ sudo gitlab-runner verify          # Verifying runner... is alive
srv1$ sudo gitlab-runner list
srv1$ sudo systemctl restart gitlab-runner
```
> ต้องทำ §7.2 (update-ca-certificates) ก่อน ไม่งั้นขึ้น `x509: certificate signed by unknown authority`

หน้า Runners ใน GitLab ต้องเห็นจุดสีเขียว (online)

### 10.3 ให้ Runner SSH ไป Production โดยไม่ใช้รหัสผ่าน
```bash
srv2$ sudo usermod -aG docker devops                     # devops บน srv2 ต้องใช้ docker ได้

srv1$ sudo -u gitlab-runner ssh-keygen -t ed25519 -N "" -f /home/gitlab-runner/.ssh/id_ed25519
srv1$ sudo -u gitlab-runner ssh-copy-id -i /home/gitlab-runner/.ssh/id_ed25519.pub -p 2200 devops@10.10.10.12
#      (ใส่รหัสผ่าน devops ของ srv2 ครั้งเดียว)
srv1$ sudo -u gitlab-runner ssh -p 2200 -o StrictHostKeyChecking=accept-new devops@10.10.10.12 "hostname && docker ps"
#      ต้องได้ srv2 และรายการ container โดยไม่ถามรหัส
```

### 10.4 `.gitlab-ci.yml`
```yaml
# ===== 4 stages ตามเกณฑ์: build -> test -> push -> deploy =====
stages:
  - build
  - test
  - push
  - deploy

variables:
  REGISTRY: registry.team01.lab
  BACKEND_IMAGE: $REGISTRY/team01/backend
  FRONTEND_IMAGE: $REGISTRY/team01/frontend
  TAG: $CI_COMMIT_SHORT_SHA          # tag image ด้วย commit (ย้อนเวอร์ชันได้)
  DEPLOY_HOST: 10.10.10.12
  DEPLOY_PORT: "2200"
  DEPLOY_USER: devops
  DEPLOY_DIR: /opt/app

default:
  tags: [shell]                       # ส่งงานไปที่ runner tag shell

# ---------- 1) BUILD: สร้าง Docker image ----------
build:
  stage: build
  script:
    - docker build --target test -t backend-test:$TAG ./backend
    - docker build --target prod -t $BACKEND_IMAGE:$TAG ./backend
    - docker build -t $FRONTEND_IMAGE:$TAG ./frontend
    - docker images | grep -E "backend|frontend"

# ---------- 2) TEST: unit + integration test กับ DB จริงชั่วคราว ----------
test:
  stage: test
  variables:
    NET: ci-net-$CI_PIPELINE_ID
    DB: ci-db-$CI_PIPELINE_ID
  script:
    - docker network create $NET
    - >
      docker run -d --name $DB --network $NET
      -e MARIADB_ROOT_PASSWORD=test -e MARIADB_DATABASE=repair_test
      -v "$CI_PROJECT_DIR/db/schema.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro"
      mariadb:11
    - |
      for i in $(seq 1 40); do
        docker run --rm --network $NET mariadb:11 mariadb-admin ping -h $DB -uroot -ptest --silent && break
        echo "waiting for database... ($i)"; sleep 3
      done
    - >
      docker run --rm --network $NET
      -e DB_HOST=$DB -e DB_USER=root -e DB_PASSWORD=test -e DB_NAME=repair_test
      -e JWT_SECRET=ci-secret
      backend-test:$TAG npm test
  after_script:                       # ลบของชั่วคราวเสมอ แม้ test ล้ม
    - docker rm -f ci-db-$CI_PIPELINE_ID || true
    - docker network rm ci-net-$CI_PIPELINE_ID || true

# ---------- 3) PUSH: ส่ง image ขึ้น Registry ของทีม ----------
push:
  stage: push
  script:
    - docker push $BACKEND_IMAGE:$TAG
    - docker push $FRONTEND_IMAGE:$TAG
    - docker tag $BACKEND_IMAGE:$TAG $BACKEND_IMAGE:latest
    - docker tag $FRONTEND_IMAGE:$TAG $FRONTEND_IMAGE:latest
    - docker push $BACKEND_IMAGE:latest
    - docker push $FRONTEND_IMAGE:latest
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH    # เฉพาะ main

# ---------- 4) DEPLOY: ขึ้น Production (srv2) ----------
deploy:
  stage: deploy
  environment:
    name: production
    url: https://app.team01.lab
  script:
    - scp -P $DEPLOY_PORT deploy/docker-compose.prod.yml $DEPLOY_USER@$DEPLOY_HOST:$DEPLOY_DIR/docker-compose.yml
    - scp -P $DEPLOY_PORT db/schema.sql $DEPLOY_USER@$DEPLOY_HOST:$DEPLOY_DIR/schema.sql
    - ssh -p $DEPLOY_PORT $DEPLOY_USER@$DEPLOY_HOST "cd $DEPLOY_DIR && TAG=$TAG docker compose pull && TAG=$TAG docker compose up -d && docker compose ps"
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
```
| คำสั่ง/คีย์ | อธิบาย |
|---|---|
| `stages` | ลำดับขั้น stage ถัดไปเริ่มเมื่อ stage ก่อนหน้าผ่านหมด |
| `$CI_COMMIT_SHORT_SHA`, `$CI_PIPELINE_ID`, `$CI_PROJECT_DIR` | ตัวแปรที่ GitLab ให้มาอัตโนมัติ |
| `--target test/prod` | เลือก stage ใน Dockerfile multi-stage |
| `mariadb-admin ping` | วนรอจน DB รับการเชื่อมต่อได้ ก่อนรัน test |
| `after_script` | รันเสมอแม้ script ล้ม — ใช้เก็บกวาด |
| `rules: if ... DEFAULT_BRANCH` | push/deploy เฉพาะ main; branch อื่นแค่ build + test |
| `environment` | GitLab บันทึกประวัติ deploy (Operate → Environments) ย้อนกลับได้ |

ตรวจ syntax ก่อน push: GitLab → **Build → Pipeline editor** (ขึ้น "Pipeline syntax is correct")

### 10.5 Push แล้วดูผล (ข้อ "Trigger ได้จริง")
```bash
git add .gitlab-ci.yml
git commit -m "ci: add 4-stage pipeline"
git push origin main
```
GitLab → **Build → Pipelines** → ต้องเห็น 4 วงกลม **build → test → push → deploy เขียวทั้งหมด** (กดเข้าแต่ละ job ให้กรรมการดู log)

ตรวจผลบน Production:
```bash
srv2$ cd /opt/app && docker compose ps          # db (healthy), backend, frontend: Up
srv2$ curl -s localhost:7000/api/health          # {"status":"success",...}
```
เปิด `https://app.team01.lab` → หน้า Login · `https://regui.team01.lab` → เห็น `team01/backend`, `team01/frontend` พร้อม tag commit

### 10.6 ปัญหาที่พบบ่อย
| อาการ | สาเหตุ / วิธีแก้ |
|---|---|
| Job ค้าง `pending` | runner offline หรือ tag ไม่ตรง → `sudo gitlab-runner verify`, ตรวจ `tags: [shell]` |
| `ERROR: Job failed: prepare environment: exit status 1` | ลบ `/home/gitlab-runner/.bash_logout` |
| `permission denied ... docker.sock` | `sudo usermod -aG docker gitlab-runner` แล้ว `sudo systemctl restart gitlab-runner` |
| `x509: certificate signed by unknown authority` | ยังไม่ได้ทำ §7.2 บนเครื่องนั้น (ทั้ง system CA และ `/etc/docker/certs.d/`) |
| `npm ci` ใน build ล้มเพราะไม่มีเน็ต | ดู §10.7 |
| deploy: `Host key verification failed` | ยังไม่ได้ ssh ครั้งแรกด้วย user gitlab-runner (§10.3) |
| deploy: `pull access denied` บน srv2 | srv2 ยังไม่เชื่อถือ CA / resolve `registry.team01.lab` ไม่ได้ (ตรวจ DNS ของ srv2) |
| test: `ECONNREFUSED` | DB ยังไม่พร้อม — เพิ่มรอบรอ หรือดู `docker logs ci-db-...` |

### 10.7 Pipeline กับช่วงที่ไม่มีอินเทอร์เน็ต (สำคัญ)
`npm ci` ใน Dockerfile ต้องโหลดแพ็กเกจ — หลังหมดเวลาเน็ตจะ build ไม่ได้ ถ้า:
1. **กรรมการมี npm mirror** (เช่น Verdaccio) → ใส่ไฟล์ `.npmrc` ใน `backend/` และ `frontend/`: `registry=https://npm.vecskill.ovec/`
2. **ไม่มี mirror** → ใช้ Docker layer cache: **ให้ pipeline build สำเร็จ 1 ครั้งระหว่างที่ยังมีเน็ต** หลังจากนั้นถ้า `package.json`/`package-lock.json` ไม่เปลี่ยน ชั้น `npm ci` จะใช้ cache บน srv1 ได้โดยไม่ต้องต่อเน็ต
   - ⇒ **ล็อกรายการแพ็กเกจให้เสร็จใน 2 ชั่วโมงแรก** ห้ามเพิ่มแพ็กเกจทีหลัง (ถ้าจำเป็นใช้สิทธิ์ขอเน็ต 20 นาที)

---

## ✅ Checklist ส่วนที่ 2
- [ ] `https://10.10.10.10:8006` เข้าได้ · `qm list` มี srv1, srv2
- [ ] รีบูต Proxmox แล้ว VM ขึ้นเอง
- [ ] `hostname -f` = srv1.team01.lab / srv2.team01.lab · `ip -br a` IP ตรงผัง
- [ ] `nslookup gitlab.team01.lab` จาก Windows ตอบจาก 10.10.10.11 · ACL ของ DNS ทดสอบแล้ว
- [ ] `ssh -p 2200 judge@...` ได้ · `sudo -i` ไม่ถามรหัส · `ufw status verbose`
- [ ] `docker ps / run / exec` สาธิตได้
- [ ] `https://gitlab.team01.lab` login ด้วย user ที่สร้างได้
- [ ] HTTPS ครบ: gitlab, registry, regui, app, api (ไม่มีคำเตือน)
- [ ] Dockerfile backend/frontend · compose หลาย service (dev + prod)
- [ ] Pipeline 4 stage เขียวทั้งหมดบน main · push แล้ว trigger เอง
