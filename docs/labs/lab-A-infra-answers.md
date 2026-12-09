# เฉลย Lab A — Network + Server + CI/CD

> ⚠️ เปิดดูหลังทำและตรวจตาม "ตรวจผ่านเมื่อ" แล้วเท่านั้น · โจทย์: [lab-A-infra.md](lab-A-infra.md)
> เฉลยเขียนเป็นคำสั่ง Terminal (พิมพ์ใน WinBox → New Terminal) เพราะตรวจง่าย · เมนู WinBox ของแต่ละคำสั่งดูใน [01b](../01b-network-mikrotik-winbox.md) หัวข้อเดียวกัน
> วิธีเทียบเร็ว: ใน Terminal พิมพ์ `/export compact` แล้วเทียบกับเฉลย

---

## เฉลย A1 — Router พื้นฐาน + NAT
```routeros
/system reset-configuration no-defaults=yes skip-backup=yes
# --- เครื่องรีบูต ต่อใหม่ด้วย MAC ---
/system identity set name=R-TEAM07
/user set admin password="Admin@1234"
/ip address add address=192.168.200.107/24 interface=ether1 comment=WAN
/ip route add dst-address=0.0.0.0/0 gateway=192.168.200.1 comment=DEFAULT
/ip dns set servers=192.168.200.1
/interface list add name=WAN
/interface list add name=LAN
/interface list member add list=WAN interface=ether1
/ip firewall nat add chain=srcnat src-address=172.16.0.0/16 out-interface-list=WAN action=masquerade comment="NAT ALL VLAN"
```
WinBox: System → Reset Configuration · System → Identity · IP → Addresses · IP → Routes · IP → DNS · Interfaces → Interface List → Lists · IP → Firewall → NAT

**จุดที่พลาดบ่อย**
- ลืม default route → ping `192.168.200.1` ได้ (อยู่วงเดียวกัน) แต่ออกเน็ตไม่ได้
- NAT ใส่ `src-address=172.16.110.0/24` → ได้แค่ VLAN เดียว (เกณฑ์ต้องการ **ทุก VLAN**) · ใช้ `/16` ครอบคลุมทั้งหมด
- ใส่ out-interface เป็น ether2 (ผิดขา)

---

## เฉลย A2 — VLAN บน Router และ Switch
**Router**
```routeros
/interface vlan add name=vlan110-server vlan-id=110 interface=ether2
/interface vlan add name=vlan120-dev    vlan-id=120 interface=ether2
/interface vlan add name=vlan130-guest  vlan-id=130 interface=ether2
/interface list member add list=LAN interface=vlan110-server
/interface list member add list=LAN interface=vlan120-dev
/interface list member add list=LAN interface=vlan130-guest
```
**Switch** (ต่อโน้ตบุ๊กที่ ether8 ด้วย MAC)
```routeros
/system reset-configuration no-defaults=yes skip-backup=yes
# --- รีบูต ต่อใหม่ ---
/system identity set name=SW-TEAM07
/user set admin password="Admin@1234"
/interface bridge add name=bridge1 protocol-mode=rstp priority=0x1000 vlan-filtering=no
/interface bridge port add bridge=bridge1 interface=ether1 frame-types=admit-only-vlan-tagged comment=TRUNK-ROUTER
/interface bridge port add bridge=bridge1 interface=ether2 pvid=110 frame-types=admit-only-untagged-and-priority-tagged comment=PROXMOX
/interface bridge port add bridge=bridge1 interface=ether3 pvid=120 frame-types=admit-only-untagged-and-priority-tagged comment=DEV
/interface bridge port add bridge=bridge1 interface=ether4 pvid=120 frame-types=admit-only-untagged-and-priority-tagged comment=DEV
/interface bridge port add bridge=bridge1 interface=ether5 pvid=130 frame-types=admit-only-untagged-and-priority-tagged comment=AP-GUEST
/interface bridge vlan add bridge=bridge1 vlan-ids=110 tagged=bridge1,ether1 untagged=ether2
/interface bridge vlan add bridge=bridge1 vlan-ids=120 tagged=ether1 untagged=ether3,ether4
/interface bridge vlan add bridge=bridge1 vlan-ids=130 tagged=ether1 untagged=ether5
/interface vlan add name=mgmt-vlan110 vlan-id=110 interface=bridge1
/ip address add address=172.16.110.2/24 interface=mgmt-vlan110
/ip route add dst-address=0.0.0.0/0 gateway=172.16.110.1
/interface bridge set bridge1 vlan-filtering=yes
/interface disable ether6,ether7
```
**จุดที่พลาดบ่อย**
- เปิด `vlan-filtering=yes` ก่อนตั้งตาราง VLAN เสร็จ → หลุด (จึงต้องต่อที่ ether8 ซึ่งไม่อยู่ใน bridge)
- ลืมใส่ `bridge1` ใน tagged ของ VLAN 110 → mgmt IP ของ Switch ping ไม่ได้
- ใส่ ether1 เป็น untagged → Router ได้ทราฟฟิกไม่มี tag ไม่เข้า VLAN interface ไหนเลย

---

## เฉลย A3 — Inter-VLAN + DHCP + Snooping
**Router**
```routeros
/ip address add address=172.16.110.1/24 interface=vlan110-server
/ip address add address=172.16.120.1/24 interface=vlan120-dev
/ip address add address=172.16.130.1/24 interface=vlan130-guest

/ip pool add name=pool-server ranges=172.16.110.50-172.16.110.150
/ip pool add name=pool-dev    ranges=172.16.120.50-172.16.120.150
/ip pool add name=pool-guest  ranges=172.16.130.50-172.16.130.150
/ip dhcp-server add name=dhcp-server interface=vlan110-server address-pool=pool-server lease-time=8h disabled=no
/ip dhcp-server add name=dhcp-dev    interface=vlan120-dev    address-pool=pool-dev    lease-time=8h disabled=no
/ip dhcp-server add name=dhcp-guest  interface=vlan130-guest  address-pool=pool-guest  lease-time=1h disabled=no
/ip dhcp-server network add address=172.16.110.0/24 gateway=172.16.110.1 dns-server=192.168.200.1 domain=team07.lab
/ip dhcp-server network add address=172.16.120.0/24 gateway=172.16.120.1 dns-server=192.168.200.1 domain=team07.lab
/ip dhcp-server network add address=172.16.130.0/24 gateway=172.16.130.1 dns-server=192.168.200.1 domain=team07.lab

# จอง IP เครื่อง Admin (ดู MAC จาก /ip dhcp-server lease print)
/ip dhcp-server lease add server=dhcp-dev address=172.16.120.20 mac-address=AA:BB:CC:DD:EE:FF comment=ADMIN-PC
```
**Switch**
```routeros
/interface bridge set bridge1 dhcp-snooping=yes
/interface bridge port set [find interface=ether1] trusted=yes
```
**จุดที่พลาดบ่อย**
- สร้าง DHCP server แล้วลืม `disabled=no` (ใน WinBox รายการเป็นสีเทา)
- ใช้ปุ่ม DHCP Setup แล้ว range ไม่ใช่ `.50–.150` ตามโจทย์ → ต้องแก้ใน IP → Pool
- เปิด snooping แต่ไม่ trust ether1 → ทุกเครื่องไม่ได้ IP เลย
- จองแล้ว IP ไม่เปลี่ยน → ต้อง `ipconfig /release` + `/renew` ที่เครื่อง Admin

---

## เฉลย A4 — ACL (Firewall) + Management + RSTP
**Router — ลำดับกฎสำคัญ (บนลงล่าง)** · เปิด **Safe Mode** ก่อนพิมพ์
```routeros
/ip firewall address-list
add list=MGMT address=172.16.110.0/24
add list=MGMT address=172.16.120.20

/ip firewall filter
# ---------- FORWARD ----------
add chain=forward action=accept connection-state=established,related,untracked comment="FW: established"
add chain=forward action=drop connection-state=invalid comment="FW: invalid"
# P1 Standard: guest -X-> dev
add chain=forward action=drop src-address=172.16.130.0/24 out-interface=vlan120-dev comment="P1 STD-ACL: guest -X-> dev"
# P2 Extended: guest -> server เฉพาะ service
add chain=forward action=accept src-address=172.16.130.0/24 dst-address=172.16.110.11 protocol=udp dst-port=53 comment="P2 guest DNS"
add chain=forward action=accept src-address=172.16.130.0/24 dst-address=172.16.110.11 protocol=tcp dst-port=53,443 comment="P2 guest DNS/HTTPS"
add chain=forward action=accept src-address=172.16.130.0/24 dst-address=172.16.110.12 protocol=tcp dst-port=1883 comment="P2 guest MQTT"
add chain=forward action=drop src-address=172.16.130.0/24 dst-address=172.16.110.0/24 comment="P2 guest -X-> server"
# P4 ส่วนที่ผ่าน forward: Admin จัดการ Switch (172.16.110.2 อยู่ในวง server จึงต้องมาก่อน P3)
add chain=forward action=accept src-address-list=MGMT dst-address=172.16.110.2 protocol=tcp dst-port=8291,22,80 comment="P4 mgmt switch"
# P3 ป้องกัน Server
add chain=forward action=accept src-address=172.16.120.0/24 dst-address=172.16.110.0/24 protocol=tcp dst-port=80,443,2299,2223,8006,1883 comment="P3 dev allowed tcp"
add chain=forward action=accept src-address=172.16.120.0/24 dst-address=172.16.110.11 protocol=udp dst-port=53 comment="P3 dev DNS"
add chain=forward action=accept src-address=172.16.120.0/24 dst-address=172.16.110.0/24 protocol=icmp comment="P3 dev ping"
add chain=forward action=drop src-address=172.16.120.0/24 dst-address=172.16.110.0/24 comment="P3 dev -X-> server"
# ---------- INPUT (ตัว Router) ----------
add chain=input action=accept connection-state=established,related,untracked comment="IN: established"
add chain=input action=drop connection-state=invalid comment="IN: invalid"
add chain=input action=accept protocol=icmp comment="IN: ping"
add chain=input action=accept protocol=udp dst-port=67 in-interface-list=LAN comment="IN: DHCP"
add chain=input action=accept protocol=tcp dst-port=8291,22,80 src-address-list=MGMT comment="IN: MGMT"
add chain=input action=drop comment="IN: drop all"

# P4 จำกัดที่ตัวบริการ (Router)
/ip service set winbox address=172.16.110.0/24,172.16.120.20/32
/ip service set ssh    address=172.16.110.0/24,172.16.120.20/32
/ip service set www    address=172.16.110.0/24,172.16.120.20/32
/ip service disable telnet,ftp,api,api-ssl
```
**Switch**
```routeros
# P4
/ip service set winbox address=172.16.110.0/24,172.16.120.20/32
/ip service set ssh    address=172.16.110.0/24,172.16.120.20/32
/ip service set www    address=172.16.110.0/24,172.16.120.20/32
/ip service disable telnet,ftp,api,api-ssl
# P5 (protocol-mode/priority ตั้งไว้แล้วใน A2) → เพิ่ม edge + BPDU Guard ที่พอร์ตปลายทาง
/interface bridge port set [find interface~"ether[2-5]"] edge=yes bpdu-guard=yes
/interface bridge monitor bridge1 once
```
**จุดที่พลาดบ่อย**
- ไม่มีกฎ `established,related` บนสุด → ทราฟฟิกขากลับโดน drop (เช่น server ตอบ dev ไม่ได้)
- กฎ `IN: drop all` อยู่ก่อน `IN: DHCP` → ไม่มีใครได้ IP
- ลืมว่า **IP ของ Switch (172.16.110.2) อยู่ในวง server** → กฎ P3 drop การ WinBox ไป Switch → ต้องมีกฎ P4 forward ก่อน P3
- ปิด `www` ทั้งที่ทีมใช้ WebFig → เข้าเว็บไม่ได้
- ใส่ `out-interface=vlan120-dev` ผิดเป็น `in-interface` (P1 ต้องดูขาออกไป dev)

---

## เฉลย A5 — Proxmox + VM + Ubuntu
**ตอนติดตั้ง Proxmox**: Management Network → Hostname `pve.team07.lab` · IP `172.16.110.10/24` · Gateway `172.16.110.1` · DNS `192.168.200.1`
GUI: Node → Updates → Repositories → Disable enterprise ทุกรายการ → Add → No-Subscription
```bash
pve# ls /var/lib/vz/template/iso        # ดูชื่อ ISO
pve# qm create 201 --name srv-git --ostype l26 --cpu host --cores 4 --memory 9216 \
     --scsihw virtio-scsi-pci --scsi0 local-lvm:80 --net0 virtio,bridge=vmbr0 \
     --ide2 local:iso/ubuntu-24.04.3-live-server-amd64.iso,media=cdrom \
     --boot 'order=scsi0;ide2' --agent enabled=1 --onboot 1 --startup order=1,up=120
pve# qm create 202 --name srv-prod --ostype l26 --cpu host --cores 2 --memory 4096 \
     --scsihw virtio-scsi-pci --scsi0 local-lvm:40 --net0 virtio,bridge=vmbr0 \
     --ide2 local:iso/ubuntu-24.04.3-live-server-amd64.iso,media=cdrom \
     --boot 'order=scsi0;ide2' --agent enabled=1 --onboot 1 --startup order=2,up=30
pve# qm start 201 && qm start 202
```
หลังติดตั้ง Ubuntu (ตัวอย่าง srv-git — srv-prod เปลี่ยนเป็น `.12` / `srv-prod`):
```bash
pve# qm set 201 --ide2 none,media=cdrom
srv-git$ sudo apt update && sudo apt install -y qemu-guest-agent && sudo systemctl enable --now qemu-guest-agent
srv-git$ sudo nano /etc/netplan/50-cloud-init.yaml
```
```yaml
network:
  version: 2
  ethernets:
    ens18:
      dhcp4: false
      addresses: [172.16.110.11/24]
      routes:
        - to: default
          via: 172.16.110.1
      nameservers:
        addresses: [192.168.200.1]     # เปลี่ยนเป็น 172.16.110.11 หลัง A7
        search: [team07.lab]
```
```bash
srv-git$ echo "network: {config: disabled}" | sudo tee /etc/cloud/cloud.cfg.d/99-disable-network-config.cfg
srv-git$ sudo chmod 600 /etc/netplan/*.yaml && sudo netplan apply
srv-git$ sudo hostnamectl set-hostname srv-git
srv-git$ sudo sed -i 's/^127.0.1.1.*/127.0.1.1 srv-git.team07.lab srv-git/' /etc/hosts
srv-git$ hostname -f          # srv-git.team07.lab
```
**จุดที่พลาดบ่อย**
- ลืม `--onboot 1` หรือไม่ได้ทดสอบรีบูต Proxmox จริง
- ชื่อไฟล์ ISO ใน `--ide2` ไม่ตรงกับไฟล์จริง → สร้าง VM ไม่ผ่าน
- ลืมปิด cloud-init network → รีบูตแล้ว IP กลับเป็น DHCP

---

## เฉลย A6 — SSH, User, UFW, sudo (ทำทั้ง 2 VM)
```bash
sudo adduser judge01 && sudo adduser judge02
sudo usermod -aG sudo judge01 && sudo usermod -aG sudo judge02
for u in judge01 judge02 devops; do echo "$u ALL=(ALL:ALL) NOPASSWD: ALL" | sudo tee /etc/sudoers.d/90-$u; done
sudo chmod 440 /etc/sudoers.d/90-* && sudo visudo -c

# UFW ก่อนเปลี่ยนพอร์ต (กันตัวเองหลุด)
sudo ufw default deny incoming && sudo ufw default allow outgoing
sudo ufw allow 2299/tcp
sudo ufw allow 80,443/tcp && sudo ufw allow 53 && sudo ufw allow 2223/tcp          # srv-git
# sudo ufw allow 3000/tcp && sudo ufw allow 7000/tcp && sudo ufw allow 1883/tcp && sudo ufw allow 1880/tcp   # srv-prod
sudo ufw enable

# SSH พอร์ต 2299 + ห้าม root
sudo sed -i 's/^#\?Port .*/Port 2299/; s/^#\?PermitRootLogin .*/PermitRootLogin no/' /etc/ssh/sshd_config
sudo sshd -t
sudo systemctl daemon-reload && sudo systemctl restart ssh.socket
sudo ss -tlnp | grep 2299
sudo ufw status verbose
```
**จุดที่พลาดบ่อย**
- เปลี่ยนพอร์ตแล้ว `systemctl restart ssh` อย่างเดียว → Ubuntu 24.04 ยังฟัง 22 (ต้อง `daemon-reload` + `restart ssh.socket`)
- เปิด UFW ก่อน allow พอร์ต SSH → หลุดทันที (ต้องเข้า Console ใน Proxmox แก้)
- พิมพ์ sudoers ผิด → `visudo -c` ไม่ผ่าน = sudo ใช้ไม่ได้ทั้งเครื่อง

---

## เฉลย A7 — Docker + DNS Server + ACL ของ DNS
```bash
# ทั้ง 2 VM
curl -fsSL https://get.docker.com -o get-docker.sh && sudo sh get-docker.sh
sudo usermod -aG docker devops && newgrp docker
docker run --rm hello-world && docker run -d --name t -p 8080:80 nginx:alpine && docker ps && docker exec t nginx -v && docker rm -f t

# srv-git: ปลดพอร์ต 53 + network กลาง
sudo sed -i 's/^#\?DNSStubListener=.*/DNSStubListener=no/' /etc/systemd/resolved.conf
sudo ln -sf /run/systemd/resolve/resolv.conf /etc/resolv.conf && sudo systemctl restart systemd-resolved
docker network create proxy
sudo mkdir -p /opt/stack/dns && sudo chown -R devops:devops /opt/stack && cd /opt/stack/dns
```
`/opt/stack/dns/docker-compose.yml`
```yaml
services:
  dns:
    image: technitium/dns-server:latest
    container_name: dns
    hostname: dns
    restart: unless-stopped
    ports: ["53:53/udp", "53:53/tcp", "5380:5380/tcp"]
    environment:
      - DNS_SERVER_DOMAIN=dns.team07.lab
      - DNS_SERVER_ADMIN_PASSWORD=Admin@1234
      - DNS_SERVER_FORWARDERS=192.168.200.1
    volumes: [dns_data:/etc/dns]
    networks: [proxy]
volumes:
  dns_data:
networks:
  proxy:
    external: true
```
```bash
docker compose up -d
# สร้าง zone + record ด้วย API (หรือทำใน Web UI http://172.16.110.11:5380)
T=$(curl -s "http://localhost:5380/api/user/login?user=admin&pass=Admin@1234" | sed -E 's/.*"token":"([^"]+)".*/\1/')
curl -s "http://localhost:5380/api/zones/create?token=$T&zone=team07.lab&type=Primary"
add() { curl -s "http://localhost:5380/api/zones/records/add?token=$T&domain=$1.team07.lab&type=A&ipAddress=$2"; echo; }
add pve 172.16.110.10
add srv-git 172.16.110.11
add srv-prod 172.16.110.12
for n in git reg regui dns web api flow; do add $n 172.16.110.11; done   # ทุกโดเมนบริการชี้ไป Caddy บน srv-git

# ACL ชั้น host (Docker ข้าม UFW → ใช้ DOCKER-USER)
sudo iptables -I DOCKER-USER -p udp --dport 53 -j DROP
sudo iptables -I DOCKER-USER -p tcp --dport 53 -j DROP
sudo iptables -I DOCKER-USER -p udp --dport 53 -s 172.16.0.0/16 -j RETURN
sudo iptables -I DOCKER-USER -p tcp --dport 53 -s 172.16.0.0/16 -j RETURN
sudo apt install -y iptables-persistent && sudo netfilter-persistent save
```
ACL ชั้น Technitium: Settings → Recursion → **Use Specified Network ACL** → `172.16.110.0/24`, `172.16.120.0/24`, `172.16.130.0/24` · Zones → team07.lab → Options → Query Access → เครือข่ายเดียวกัน
```routeros
# Router: แจก DNS ใหม่
/ip dhcp-server network set [find] dns-server=172.16.110.11
```
VM ทั้งสอง: netplan `nameservers: addresses: [172.16.110.11]` → `sudo netplan apply`

**จุดที่พลาดบ่อย**
- `web`/`api`/`flow` ชี้ไป `172.16.110.12` (srv-prod) โดยตรง → HTTPS ไม่ทำงาน เพราะ Caddy อยู่ที่ srv-git (`.11`) แล้วค่อยส่งต่อไป srv-prod
- ลืมปิด DNSStubListener → container ขึ้นไม่ได้ (port 53 already in use)
- ใช้ UFW กั้นพอร์ต 53 แล้วคิดว่าได้ผล — Docker ข้าม UFW

---

## เฉลย A8 — Caddy HTTPS + GitLab + Registry
`/opt/stack/gitlab/docker-compose.yml`
```yaml
services:
  gitlab:
    image: gitlab/gitlab-ce:latest
    container_name: gitlab
    hostname: git.team07.lab
    restart: unless-stopped
    shm_size: "256m"
    ports: ["2223:22"]
    environment:
      GITLAB_OMNIBUS_CONFIG: |
        external_url 'https://git.team07.lab'
        nginx['listen_port'] = 80
        nginx['listen_https'] = false
        letsencrypt['enable'] = false
        gitlab_rails['gitlab_shell_ssh_port'] = 2223
        gitlab_rails['initial_root_password'] = 'Team07@GitLab#2569'
        gitlab_rails['registry_enabled'] = false
        puma['worker_processes'] = 2
        sidekiq['concurrency'] = 10
        prometheus_monitoring['enable'] = false
    volumes: [gitlab_config:/etc/gitlab, gitlab_logs:/var/log/gitlab, gitlab_data:/var/opt/gitlab]
    networks: [proxy]
volumes: { gitlab_config: {}, gitlab_logs: {}, gitlab_data: {} }
networks:
  proxy:
    external: true
```
`/opt/stack/registry/docker-compose.yml` — เหมือน [02 §9](../02-server-devops.md#9-docker-registry--ui-รองรับข้อ-2627-และงานข้อ-3210) แต่ `REGISTRY_TITLE: "Team07 Registry"`

`/opt/stack/proxy/Caddyfile`
```caddyfile
{
	local_certs
}
git.team07.lab {
	reverse_proxy gitlab:80
}
reg.team07.lab {
	reverse_proxy registry:5000
}
regui.team07.lab {
	reverse_proxy registry-ui:80
}
dns.team07.lab {
	reverse_proxy dns:5380
}
web.team07.lab {
	reverse_proxy 172.16.110.12:3000
}
api.team07.lab {
	reverse_proxy 172.16.110.12:7000
}
flow.team07.lab {
	reverse_proxy 172.16.110.12:1880
}
```
`/opt/stack/proxy/docker-compose.yml` เหมือน [02 §7.1](../02-server-devops.md#7-ข้อ-25-reverse-proxy-https-ด้วย-caddy--domain-2-คะแนน)
```bash
cd /opt/stack/gitlab && docker compose up -d        # สั่งก่อน เพราะบูตนาน
cd /opt/stack/registry && docker compose up -d
cd /opt/stack/proxy && docker compose up -d
# แจก CA
docker compose cp caddy:/data/caddy/pki/authorities/local/root.crt ./caddy-root.crt
sudo cp caddy-root.crt /usr/local/share/ca-certificates/ && sudo update-ca-certificates
sudo mkdir -p /etc/docker/certs.d/reg.team07.lab && sudo cp caddy-root.crt /etc/docker/certs.d/reg.team07.lab/ca.crt
scp -P 2299 caddy-root.crt devops@172.16.110.12:~      # แล้วทำ 3 บรรทัดบนเดียวกันบน srv-prod
# ทดสอบ registry
docker tag hello-world reg.team07.lab/test/hello:1 && docker push reg.team07.lab/test/hello:1
```
Windows (Run as Admin): `certutil -addstore -f Root caddy-root.crt`
GitLab: Admin → Users → New user (`be07`, `fe07`, `ops07`) → Edit → ตั้ง password · Admin → Settings → General → Sign-up restrictions → ปิด · New group `team07` → New project `loan-system` → Manage → Members

**จุดที่พลาดบ่อย**
- `external_url` เป็น `http://` → ลิงก์ clone/redirect ผิด · ต้องเป็น `https://git.team07.lab`
- ลืมใส่ CA ใน `/etc/docker/certs.d/reg.team07.lab/` → `x509: certificate signed by unknown authority` ตอน push/pull
- container ของ GitLab/registry ไม่ได้อยู่ใน network `proxy` → Caddy ตอบ 502

---

## เฉลย A9 — GitLab Runner + Pipeline 4 Stage
```bash
# srv-git
curl -L "https://packages.gitlab.com/install/repositories/runner/gitlab-runner/script.deb.sh" | sudo bash
sudo apt install -y gitlab-runner
sudo usermod -aG docker gitlab-runner && sudo rm -f /home/gitlab-runner/.bash_logout
# GitLab → loan-system → Settings → CI/CD → Runners → New project runner → Tags: shell → Create → คัดลอก glrt-...
sudo gitlab-runner register --non-interactive --url https://git.team07.lab --token glrt-xxxx --executor shell --description srv-git-shell
sudo gitlab-runner verify && sudo systemctl restart gitlab-runner

# SSH key ไป srv-prod
sudo -u gitlab-runner ssh-keygen -t ed25519 -N "" -f /home/gitlab-runner/.ssh/id_ed25519
sudo -u gitlab-runner ssh-copy-id -i /home/gitlab-runner/.ssh/id_ed25519.pub -p 2299 devops@172.16.110.12
sudo -u gitlab-runner ssh -p 2299 -o StrictHostKeyChecking=accept-new devops@172.16.110.12 "hostname && docker ps"

# srv-prod: เตรียมที่ deploy
sudo mkdir -p /srv/app && sudo chown devops:devops /srv/app
docker network create appnet
nano /srv/app/.env      # DB_ROOT_PASSWORD, DB_NAME=repair_db, DB_USER, DB_PASSWORD, JWT_SECRET, CORS_ORIGIN=https://web.team07.lab, PORT=7000
chmod 600 /srv/app/.env
```
ปรับโค้ดตัวอย่างให้ตรงค่า team07 (ทำในเครื่อง dev แล้ว push):
```bash
cp -r examples/repair-system ~/loan-system && cd ~/loan-system
sed -i 's#registry.team01.lab#reg.team07.lab#g; s#https://api.team01.lab#https://api.team07.lab#g' deploy/docker-compose.prod.yml
git init -b main && git remote add origin https://git.team07.lab/team07/loan-system.git
```
`.gitlab-ci.yml` — ใช้ไฟล์จาก [02 §10.4](../02-server-devops.md#104-gitlab-ciyml) แล้วแก้เฉพาะ `variables`:
```yaml
variables:
  REGISTRY: reg.team07.lab
  BACKEND_IMAGE: $REGISTRY/team07/backend
  FRONTEND_IMAGE: $REGISTRY/team07/frontend
  TAG: $CI_COMMIT_SHORT_SHA
  DEPLOY_HOST: 172.16.110.12
  DEPLOY_PORT: "2299"
  DEPLOY_USER: devops
  DEPLOY_DIR: /srv/app
```
```bash
git add . && git commit -m "ci: 4-stage pipeline for team07" && git push -u origin main
git switch -c feature/x && git commit --allow-empty -m "test" && git push -u origin feature/x   # ต้องรันแค่ build + test
```
**จุดที่พลาดบ่อย**
- ไม่ลบ `.bash_logout` → job ล้มที่ Preparing environment
- เปลี่ยน registry ใน `.gitlab-ci.yml` แต่ลืมแก้ `deploy/docker-compose.prod.yml` → srv-prod ไป pull จากชื่อเดิม (`pull access denied`)
- ลืม `docker network create appnet` บน srv-prod → `network appnet declared as external, but could not be found`
- `CORS_ORIGIN` ใน `.env` ไม่ตรงกับ `https://web.team07.lab` → หน้าเว็บขึ้น "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้"
- stage build ล้มเพราะไม่มีเน็ตตอน `npm ci` → ให้ pipeline build สำเร็จ 1 ครั้งในช่วงที่ยังมีเน็ต ([02 §10.7](../02-server-devops.md#107-pipeline-กับช่วงที่ไม่มีอินเทอร์เน็ต-สำคัญ))

---

## เฉลย A10 — เทคนิคทำให้ทันเวลา
- เริ่มลง Proxmox **ทันที** หลังทำ A1 เสร็จ (ระหว่างติดตั้งไปตั้ง VLAN/DHCP คู่ขนาน)
- สั่ง `docker compose up -d` ของ GitLab ก่อนอย่างอื่น (บูต 5–10 นาที) แล้วไปทำ Registry/Caddy ระหว่างรอ
- เก็บคำสั่งที่พิมพ์บ่อยไว้ในไฟล์ข้อความบนเครื่อง (สร้างใหม่ในวันแข่ง) เช่นชุด firewall filter แล้ว copy วางทีละกลุ่ม
- ทุกครั้งที่เสร็จ 1 ข้อ ให้ทดสอบตาม "ตรวจผ่านเมื่อ" ทันที — แก้ทีหลังเสียเวลากว่า
