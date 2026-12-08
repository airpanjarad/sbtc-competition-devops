# IoT stack (srv2)

| ไฟล์ | ใช้ทำอะไร | คู่มือ |
|---|---|---|
| `docker-compose.yml` | Mosquitto + Node-RED (เชื่อม network `appnet` ของแอป) | [03 §1.5](../../../docs/03-iot.md) |
| `mosquitto/config/mosquitto.conf`, `acl` | ปิด anonymous + ACL ต่อ topic | [03 §1](../../../docs/03-iot.md) |
| `nodered/flows.json` | Flow สำเร็จรูป: MQTT → MariaDB + Dashboard 2.0 (gauge, chart, แจ้งเตือน, สวิตช์ LED) | [03 §4–5](../../../docs/03-iot.md) |
| `esp32/esp32_bme280_mqtt/esp32_bme280_mqtt.ino` | โค้ด ESP32 + BME280 (pub ค่า / sub คำสั่ง LED) | [03 §3](../../../docs/03-iot.md) |

```bash
# บน srv2 (ต้องมี network appnet แล้ว: docker network create appnet)
cd /opt/iot
docker run --rm -v $PWD/mosquitto/config:/mosquitto/config eclipse-mosquitto:2 sh -c '
  touch /mosquitto/config/passwd &&
  mosquitto_passwd -b /mosquitto/config/passwd esp32 "Esp32@2569" &&
  mosquitto_passwd -b /mosquitto/config/passwd nodered "Nodered@2569" &&
  mosquitto_passwd -b /mosquitto/config/passwd tester "Tester@2569"'
sudo chmod 0700 mosquitto/config/passwd mosquitto/config/acl
sudo mkdir -p nodered-data && sudo chown 1000:1000 nodered-data
docker compose up -d
docker exec -w /data nodered npm install node-red-node-mysql @flowfuse/node-red-dashboard && docker restart nodered
```
Import flow: Node-RED → ☰ → **Import** → select a file to import → `flows.json` → Import → **Deploy**
แล้วเปิด `http://10.10.10.12:1880/dashboard`

> ถ้าหลัง import ต่อ MQTT/DB ไม่ติด ให้ดับเบิลคลิก config node `Mosquitto (team01)` และ `repair_db` แล้วใส่ user/password ใหม่ (รหัสฐานข้อมูลต้องตรงกับ `/opt/app/.env`)

ทดสอบแล้ว: deploy flow เข้า Node-RED 4 + Dashboard 2.0 v1.39 สำเร็จ (ไม่มี node ไหนขึ้น unknown) · โค้ด ESP32 ยังไม่ได้ compile/ทดสอบกับบอร์ดจริง
