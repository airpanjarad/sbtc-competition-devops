# 03 — ส่วนที่ 3 IoT: MQTT, Node-RED, ESP32, Dashboard (มี IoT 10 คะแนน)

> ✅ **ปีนี้แข่ง IoT** · ผู้รับผิดชอบ: **B** (Mosquitto, ESP32, Node-RED flow + Dashboard, API `/api/sensors`) + **C** (Web Dashboard 5 แบบ) · A เพิ่ม `nodered.team01.lab` ใน Caddy และเปิด ACL ให้ ESP32 (guest) → srv2:1883

ภาพรวม:
```
ESP32 + BME280 ──pub──► team01/sensor/bme280 ──► Mosquitto (srv2:1883) ──► Node-RED ──► MariaDB (sensor_logs)
      ▲                                                                 │                     │
      └──sub── team01/cmd/led ◄── Node-RED Dashboard (ปุ่ม) ◄─────────────┘                     ▼
             team01/status/led ──► Node-RED Dashboard (แจ้งเตือน)          Backend API ──► Web Dashboard 5 แบบ
```
Topic ที่ใช้:
| Topic | ทิศทาง | ข้อมูล |
|---|---|---|
| `team01/sensor/bme280` | ESP32 → Server | `{"device":"esp32-01","temp":29.5,"hum":61.2,"pres":1008.4,"alt":40.6}` |
| `team01/cmd/led` | Server → ESP32 | `ON` / `OFF` |
| `team01/status/led` | ESP32 → Server | `ON` / `OFF` (ยืนยันว่าทำแล้ว) |

---

## 1. ข้อ 3.1 ติดตั้ง MQTT Server + ตั้งค่า ACL/Auth (1 คะแนน)

### 1.1 โครงสร้างไฟล์บน srv2
```bash
srv2$ sudo mkdir -p /opt/iot/mosquitto/config /opt/iot/nodered-data
srv2$ sudo chown -R devops:devops /opt/iot
srv2$ sudo chown 1000:1000 /opt/iot/nodered-data      # Node-RED ใน container รันด้วย uid 1000
srv2$ cd /opt/iot
```

### 1.2 `mosquitto/config/mosquitto.conf`
```conf
# mosquitto ไม่รองรับ comment ท้ายบรรทัด ต้องเขียน comment ขึ้นบรรทัดใหม่เสมอ
# พอร์ต MQTT
listener 1883
# ห้ามเชื่อมต่อโดยไม่มี user (Auth)
allow_anonymous false
# ไฟล์ user/รหัสผ่าน
password_file /mosquitto/config/passwd
# สิทธิ์ของแต่ละ user ต่อ topic (ACL)
acl_file /mosquitto/config/acl
persistence true
persistence_location /mosquitto/data/
log_dest stdout
```

### 1.3 `mosquitto/config/acl` — ใครอ่าน/เขียน topic ไหนได้
```conf
# ESP32: ส่งค่าเซนเซอร์และสถานะ, รับคำสั่ง
user esp32
topic write team01/sensor/#
topic write team01/status/#
topic read  team01/cmd/#

# Node-RED: ทำได้ทุกอย่างใต้ team01/
user nodered
topic readwrite team01/#

# tester (MQTT Explorer): อ่านอย่างเดียว
user tester
topic read team01/#
```

### 1.4 สร้างไฟล์รหัสผ่าน (เข้ารหัสด้วย mosquitto_passwd)
```bash
srv2$ docker run --rm -v /opt/iot/mosquitto/config:/mosquitto/config eclipse-mosquitto:2 sh -c '
  touch /mosquitto/config/passwd &&
  mosquitto_passwd -b /mosquitto/config/passwd esp32   "Esp32@2569" &&
  mosquitto_passwd -b /mosquitto/config/passwd nodered "Nodered@2569" &&
  mosquitto_passwd -b /mosquitto/config/passwd tester  "Tester@2569"'
srv2$ sudo chmod 0700 mosquitto/config/passwd mosquitto/config/acl   # mosquitto 2.x เตือนถ้าไฟล์อ่านได้ทุกคน
srv2$ sudo cat mosquitto/config/passwd     # เห็นรหัสแบบ hash ($7$...) ไม่ใช่ข้อความจริง
```

### 1.5 `docker-compose.yml` (Mosquitto + Node-RED)
```yaml
services:
  mosquitto:
    image: eclipse-mosquitto:2
    container_name: mosquitto
    restart: unless-stopped
    ports: ["1883:1883"]
    volumes:
      - ./mosquitto/config:/mosquitto/config
      - mosq_data:/mosquitto/data
  nodered:
    image: nodered/node-red:latest
    container_name: nodered
    restart: unless-stopped
    ports: ["1880:1880"]
    environment:
      TZ: Asia/Bangkok
    volumes:
      - ./nodered-data:/data
    depends_on: [mosquitto]
volumes:
  mosq_data:
networks:
  default:
    name: appnet          # network เดียวกับ stack แอป → Node-RED เรียก DB ด้วยชื่อ "db" ได้
    external: true        # สร้างไว้แล้วใน 02 §8.4 (docker network create appnet)
```
```bash
srv2$ docker compose up -d
srv2$ docker compose logs mosquitto     # ต้องเห็น "Opening ipv4 listen socket on port 1883"
```

**ทดสอบ Auth/ACL (ให้กรรมการดู)**
```bash
# ไม่มี user → ถูกปฏิเสธ
srv2$ docker exec mosquitto mosquitto_pub -h localhost -t team01/test -m hi
#   Connection error: Connection Refused: not authorised.

# tester อ่านได้ (เปิดหน้าต่างนี้ค้างไว้)
srv2$ docker exec mosquitto mosquitto_sub -h localhost -u tester -P 'Tester@2569' -t 'team01/#' -v

# อีกหน้าต่าง: nodered เขียนได้ → หน้าต่างแรกได้รับข้อความ
srv2$ docker exec mosquitto mosquitto_pub -h localhost -u nodered -P 'Nodered@2569' -t team01/test -m hello

# tester เขียน → ACL ไม่อนุญาต ข้อความถูกทิ้ง (หน้าต่างแรกไม่ได้รับ)
srv2$ docker exec mosquitto mosquitto_pub -h localhost -u tester -P 'Tester@2569' -t team01/test -m should-not-arrive
```

---

## 2. ข้อ 3.2 ทดสอบ MQTT Client: Pub/Sub ตาม Topic (1 คะแนน)

### 2.1 MQTT Explorer (เครื่อง dev)
New Connection → Host `10.10.10.12` · Port `1883` · Username `tester` · Password `Tester@2569` → Connect → เห็นต้นไม้ `team01/...` และค่าที่ไหลเข้ามา

### 2.2 Node-RED MQTT In/Out
1. เปิด `http://10.10.10.12:1880` (หรือ `https://nodered.team01.lab`)
2. ลาก **mqtt in** → ดับเบิลคลิก → Server: ✏️ Add new mqtt-broker
   - แท็บ Connection: Server `mosquitto` · Port `1883`
   - แท็บ Security: Username `nodered` · Password `Nodered@2569` → Add
   - Topic `team01/#` · Output **auto-detect** → ต่อเข้า **debug**
3. ลาก **inject** (payload string `ON`) → **mqtt out** (Topic `team01/cmd/led`, Server เดิม)
4. กด **Deploy** → กดปุ่ม inject → แท็บ Debug (ไอคอนแมลง) เห็นข้อความ `team01/cmd/led : "ON"`

### 2.3 เปิด Login ของ Node-RED (ความปลอดภัย)
```bash
srv2$ docker exec -it nodered node-red admin hash-pw      # พิมพ์รหัส → ได้ hash $2b$08$...
srv2$ sudo nano /opt/iot/nodered-data/settings.js
```
หา `adminAuth` แล้วเอา comment ออก ใส่ hash ที่ได้:
```js
adminAuth: {
    type: "credentials",
    users: [{ username: "admin", password: "$2b$08$...ที่ได้จากคำสั่ง...", permissions: "*" }]
},
```
```bash
srv2$ docker restart nodered
```

### 2.4 ติดตั้ง Node เพิ่ม (ทำช่วงมีอินเทอร์เน็ต)
Menu (☰) → **Manage palette** → แท็บ **Install** → ค้นหาแล้วกด Install:
- `node-red-node-mysql` (บันทึกลง MariaDB)
- `@flowfuse/node-red-dashboard` (Dashboard 2.0)

หรือใช้คำสั่ง:
```bash
srv2$ docker exec -w /data nodered npm install node-red-node-mysql @flowfuse/node-red-dashboard
srv2$ docker restart nodered
```

---

## 3. ข้อ 3.3 Hardware Integration: ESP32 + BME280 (1 คะแนน)

**เกณฑ์**: Hardware **Pub** ค่าไปยัง Topic ที่กำหนด **และ Sub** เพื่อตอบสนองคำสั่งจาก Server

### 3.1 ต่อสาย (I2C)
| BME280 | ESP32 |
|---|---|
| VCC / VIN | 3V3 |
| GND | GND |
| SDA | GPIO 21 |
| SCL | GPIO 22 |

LED ใช้ LED บนบอร์ด (GPIO 2) หรือ LED ภายนอก + ตัวต้านทาน 220Ω ที่ GPIO 2

### 3.2 Arduino IDE
- Board Manager: ติดตั้ง **esp32 by Espressif** → เลือก Board **ESP32 Dev Module** · Port COMx
- Library Manager: **PubSubClient** (Nick O'Leary), **Adafruit BME280 Library**, **Adafruit Unified Sensor**

### 3.3 โค้ด ESP32
```cpp
#include <WiFi.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BME280.h>

// ---------- ค่าที่ต้องแก้ ----------
const char* WIFI_SSID  = "TEAM01-GUEST";
const char* WIFI_PASS  = "guest@2569";
const char* MQTT_HOST  = "10.10.10.12";      // srv2
const uint16_t MQTT_PORT = 1883;
const char* MQTT_USER  = "esp32";
const char* MQTT_PASS  = "Esp32@2569";
const char* DEVICE_ID  = "esp32-01";

const char* TOPIC_SENSOR = "team01/sensor/bme280";
const char* TOPIC_CMD    = "team01/cmd/led";
const char* TOPIC_STATUS = "team01/status/led";

#define LED_PIN 2
#define SEALEVEL_HPA 1013.25                  // ใช้คำนวณความสูง
#define PUBLISH_MS 5000                       // ส่งค่าทุก 5 วินาที

WiFiClient wifiClient;
PubSubClient mqtt(wifiClient);
Adafruit_BME280 bme;
unsigned long lastPublish = 0;

void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("WiFi connecting");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.printf("\nWiFi OK, IP = %s\n", WiFi.localIP().toString().c_str());
}

// ถูกเรียกเมื่อมีข้อความเข้ามาใน topic ที่ subscribe ไว้
void onMessage(char* topic, byte* payload, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  msg.trim();
  msg.toUpperCase();
  Serial.printf("CMD [%s] %s\n", topic, msg.c_str());

  if (String(topic) == TOPIC_CMD) {
    bool on = (msg == "ON" || msg == "1");
    digitalWrite(LED_PIN, on ? HIGH : LOW);
    mqtt.publish(TOPIC_STATUS, on ? "ON" : "OFF", true);   // ตอบกลับสถานะ (retained)
  }
}

void connectMQTT() {
  while (!mqtt.connected()) {
    Serial.print("MQTT connecting...");
    if (mqtt.connect(DEVICE_ID, MQTT_USER, MQTT_PASS)) {
      Serial.println("OK");
      mqtt.subscribe(TOPIC_CMD);                             // Sub รับคำสั่ง
    } else {
      Serial.printf("failed rc=%d, retry in 3s\n", mqtt.state());   // rc=5 = user/pass หรือ ACL ผิด
      delay(3000);
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  Wire.begin(21, 22);
  if (!bme.begin(0x76) && !bme.begin(0x77)) {               // BME280 มี 2 address
    Serial.println("BME280 not found! check wiring");
  }
  connectWiFi();
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(onMessage);
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWiFi();
  if (!mqtt.connected()) connectMQTT();
  mqtt.loop();                                               // ต้องเรียกบ่อย ๆ เพื่อรับข้อความ

  if (millis() - lastPublish >= PUBLISH_MS) {
    lastPublish = millis();
    float t = bme.readTemperature();
    float h = bme.readHumidity();
    float p = bme.readPressure() / 100.0F;                   // Pa → hPa
    float a = bme.readAltitude(SEALEVEL_HPA);

    char json[160];
    snprintf(json, sizeof(json),
             "{\"device\":\"%s\",\"temp\":%.2f,\"hum\":%.2f,\"pres\":%.2f,\"alt\":%.2f}",
             DEVICE_ID, t, h, p, a);
    mqtt.publish(TOPIC_SENSOR, json);                        // Pub ค่าเซนเซอร์
    Serial.println(json);
  }
}
```
> **ใช้ BMP280** (ไม่มีความชื้น): เปลี่ยนเป็น `#include <Adafruit_BMP280.h>` · `Adafruit_BMP280 bme;` · ให้ `h = 0` หรือตัดฟิลด์ `hum` ออก

**ทดสอบ**: Upload → เปิด Serial Monitor (115200) → เห็น JSON ทุก 5 วินาที · MQTT Explorer เห็นค่าใน `team01/sensor/bme280` · กด inject `ON` ใน Node-RED → LED ติด และ `team01/status/led = ON`

> ESP32 อยู่ Wi-Fi guest (VLAN 30) → ACL ต้องอนุญาต guest → 10.10.10.12:1883 (ทำไว้แล้วใน 01 §6.2 / 01b §7.2)

---

## 4. ข้อ 3.4 Software Interaction & Database Logging (1 คะแนน)

### 4.1 ตารางเก็บข้อมูล (อยู่ใน `db/schema.sql` ของแอป — ดู [04 §3](04-software-design.md#3-ข้อ-42-database-design--class-diagram-5-คะแนน))
```sql
CREATE TABLE sensor_logs (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  device_id    VARCHAR(50)   NOT NULL,
  temperature  DECIMAL(5,2)  NOT NULL,
  humidity     DECIMAL(5,2)  NULL,
  pressure     DECIMAL(7,2)  NOT NULL,
  altitude     DECIMAL(7,2)  NULL,
  recorded_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sensor_logs_recorded_at (recorded_at)
);
```

### 4.2 Flow ใน Node-RED: MQTT → MariaDB
> **ทางลัดสำหรับซ้อม**: flow สำเร็จรูปของ §4 + §5.1 อยู่ที่ [`examples/repair-system/iot/nodered/flows.json`](../examples/repair-system/iot/nodered/flows.json) (deploy เข้า Node-RED 4 + Dashboard 2.0 ผ่านแล้ว) → ☰ → **Import** → เลือกไฟล์ → **Deploy** · ใช้ดูว่าต่อ node อย่างไร แล้ว **ซ้อมลากเองให้ได้** เพราะวันแข่งเอาไฟล์เข้าไปไม่ได้
```
[mqtt in: team01/sensor/bme280 (parsed JSON)] → [function: to SQL] → [mysql: repair_db] → [debug]
```
1. **mqtt in**: Topic `team01/sensor/bme280` · Output **a parsed JSON object**
2. **function** ชื่อ `to SQL`:
```js
// แปลง JSON จาก ESP32 เป็นคำสั่ง INSERT แบบใช้ ? (กัน SQL Injection)
const d = msg.payload;
if (typeof d !== "object" || d.temp === undefined) {
    node.warn("payload ไม่ถูกต้อง");
    return null;                         // ไม่ส่งต่อ
}
msg.topic = "INSERT INTO sensor_logs (device_id, temperature, humidity, pressure, altitude) VALUES (?, ?, ?, ?, ?)";
msg.payload = [d.device, d.temp, d.hum ?? null, d.pres, d.alt ?? null];
return msg;
```
3. **mysql**: Database ✏️ Add new → Host `db` · Port `3306` · User `app` · Password (ตาม `/opt/app/.env`) · Database `repair_db` · Timezone `+07:00`
4. Deploy → ตรวจในฐานข้อมูล:
```bash
srv2$ docker exec -it app-db-1 mariadb -uapp -p repair_db -e "SELECT * FROM sensor_logs ORDER BY id DESC LIMIT 5;"
# ชื่อ container ดูด้วย docker ps (ปกติเป็น app-db-1 เพราะ compose อยู่ในโฟลเดอร์ /opt/app)
```

---

## 5. ข้อ 3.5 การแสดงผลบน Dashboard (6 คะแนน)

### 5.1 Node-RED Dashboard แบบ Real-time + แจ้งเตือนเมื่อ Hardware ตอบสนอง (1)
ใช้ Node กลุ่ม **dashboard 2** (ติดตั้งแล้วใน §2.4) ครั้งแรกต้องสร้าง config: ui-base → ui-page `IoT` → ui-group `BME280`
```
[mqtt in: sensor (JSON)] ─┬─► [change: payload = payload.temp] ─► [ui-gauge: อุณหภูมิ 0–50 °C]
                          ├─► [change: payload = payload.temp] ─► [ui-chart: line "Temperature"]
                          ├─► [change: payload = payload.hum ] ─► [ui-gauge: ความชื้น 0–100 %]
                          └─► [switch: payload.temp > 35] ─► [ui-notification: "⚠️ อุณหภูมิสูงเกิน 35°C"]

[ui-switch: LED (on=ON, off=OFF)] ─► [mqtt out: team01/cmd/led]

[mqtt in: team01/status/led] ─► [template/change: "ESP32 ตอบสนองแล้ว: LED = {{payload}}"] ─► [ui-notification]
                             └─► [ui-text: สถานะ LED]
```
- **change node** ตั้งค่า: Set `msg.payload` to `msg.payload.temp` (ประเภท msg.)
- **ui-notification**: Position top right · Timeout 3 s
- เปิด `http://10.10.10.12:1880/dashboard` → กดสวิตช์ LED → ไฟที่ ESP32 ติด + มีแจ้งเตือน "ESP32 ตอบสนองแล้ว" → **ตรงเกณฑ์ "แจ้งเตือน/แสดงผลเมื่อ Hardware ตอบสนอง"**

### 5.2 Web Application Dashboard ไม่น้อยกว่า 5 รูปแบบ (5 คะแนน — รูปแบบละ 1 หน้าเว็บ)
| หน้า | รูปแบบ | ข้อมูล |
|---|---|---|
| `/iot/cards` | **Stat Cards** (ค่าล่าสุด รีเฟรชทุก 5 วินาที) | `GET /api/sensors/latest` |
| `/iot/line` | **Line Chart** อุณหภูมิ/ความชื้นตามเวลา | `GET /api/sensors/history?limit=50` |
| `/iot/bar` | **Bar Chart** ค่าเฉลี่ยรายชั่วโมง | `GET /api/sensors/hourly?hours=24` |
| `/iot/gauge` | **Gauge** (doughnut ครึ่งวง) | `GET /api/sensors/latest` |
| `/iot/table` | **Data Table** + แบ่งหน้า | `GET /api/sensors?page=1&limit=10` |
| (เสริม) `/iot/summary` | **Pie/Polar** สรุป min/avg/max | `GET /api/sensors/summary` |

#### 5.2.1 Backend: `backend/src/routes/sensor.routes.js`
(ใช้ `pool`, `success`, `asyncHandler` จาก [05-backend.md](05-backend.md))
```js
const router = require('express').Router();
const pool = require('../db');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/response');

// GET /api/sensors/latest — ค่าล่าสุด 1 รายการ
router.get('/latest', asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM sensor_logs ORDER BY recorded_at DESC, id DESC LIMIT 1');
  success(res, rows[0] || null);
}));

// GET /api/sensors/history?limit=50 — ย้อนหลัง N รายการ (เรียงเก่า→ใหม่ สำหรับกราฟ)
router.get('/history', asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 500);
  const [rows] = await pool.query('SELECT * FROM sensor_logs ORDER BY recorded_at DESC, id DESC LIMIT ?', [limit]);
  success(res, rows.reverse());
}));

// GET /api/sensors/hourly?hours=24 — ค่าเฉลี่ยรายชั่วโมง
router.get('/hourly', asyncHandler(async (req, res) => {
  const hours = Math.min(parseInt(req.query.hours, 10) || 24, 168);
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(recorded_at, '%Y-%m-%d %H:00') AS hour,
            ROUND(AVG(temperature), 2) AS avg_temp,
            ROUND(AVG(humidity), 2)    AS avg_hum,
            COUNT(*)                   AS samples
       FROM sensor_logs
      WHERE recorded_at >= NOW() - INTERVAL ? HOUR
      GROUP BY hour
      ORDER BY hour`, [hours]);
  success(res, rows);
}));

// GET /api/sensors/summary — min/avg/max
router.get('/summary', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT MIN(temperature) AS min_temp, ROUND(AVG(temperature),2) AS avg_temp, MAX(temperature) AS max_temp,
            MIN(humidity) AS min_hum, ROUND(AVG(humidity),2) AS avg_hum, MAX(humidity) AS max_hum,
            COUNT(*) AS total
       FROM sensor_logs`);
  success(res, rows[0]);
}));

// GET /api/sensors?page=1&limit=10 — ตารางแบ่งหน้า
router.get('/', asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);
  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM sensor_logs');
  const [items] = await pool.query(
    'SELECT * FROM sensor_logs ORDER BY recorded_at DESC, id DESC LIMIT ? OFFSET ?', [limit, (page - 1) * limit]);
  success(res, { items, total, page, limit });
}));

module.exports = router;
```
ผูกใน `app.js`: `app.use('/api/sensors', authenticate, sensorRoutes);`

#### 5.2.2 Frontend: component กราฟใช้ซ้ำ `frontend/components/ChartBox.vue`
```vue
<script setup>
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)

const props = defineProps({
  type: { type: String, required: true },        // 'line' | 'bar' | 'doughnut' | 'pie' | 'polarArea'
  data: { type: Object, required: true },
  options: { type: Object, default: () => ({}) },
  height: { type: Number, default: 320 }
})
const canvas = ref(null)
let chart = null

onMounted(() => {
  chart = new Chart(canvas.value, {
    type: props.type,
    data: props.data,
    options: { responsive: true, maintainAspectRatio: false, ...props.options }
  })
})
// ข้อมูลเปลี่ยน → อัปเดตกราฟ
watch(() => props.data, (d) => { if (chart) { chart.data = d; chart.update() } }, { deep: true })
onBeforeUnmount(() => chart?.destroy())
</script>

<template>
  <div :style="{ position: 'relative', height: height + 'px' }"><canvas ref="canvas" /></div>
</template>
```

#### 5.2.3 ตัวอย่างหน้า Line Chart `frontend/pages/iot/line.vue`
```vue
<script setup>
const { $api } = useNuxtApp()
const chartData = ref({ labels: [], datasets: [] })
let timer

async function load() {
  const { data } = await $api.get('/api/sensors/history', { params: { limit: 50 } })
  const rows = data.data
  chartData.value = {
    labels: rows.map(r => new Date(r.recorded_at).toLocaleTimeString('th-TH')),
    datasets: [
      { label: 'อุณหภูมิ (°C)', data: rows.map(r => r.temperature), borderColor: '#e53935', tension: 0.3 },
      { label: 'ความชื้น (%)',  data: rows.map(r => r.humidity),    borderColor: '#1e88e5', tension: 0.3 }
    ]
  }
}
onMounted(() => { load(); timer = setInterval(load, 5000) })   // real-time ด้วยการดึงทุก 5 วินาที
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <v-card title="กราฟเส้น: อุณหภูมิและความชื้น">
    <v-card-text><ChartBox type="line" :data="chartData" /></v-card-text>
  </v-card>
</template>
```
หน้าอื่นทำแบบเดียวกัน เปลี่ยนแค่ endpoint และ `type`:
- **bar.vue**: `type="bar"` · labels = `r.hour` · data = `r.avg_temp`, `r.avg_hum`
- **gauge.vue**: `type="doughnut"` · `data: { labels:['อุณหภูมิ','เหลือ'], datasets:[{ data:[t, 50 - t], backgroundColor:['#e53935','#eeeeee'] }] }` · `options: { rotation: -90, circumference: 180, cutout: '70%', plugins: { legend: { display: false } } }` + แสดงตัวเลขกลางด้วย `<div class="text-h3">`
- **cards.vue**: ไม่ใช้กราฟ — `v-row` + `v-col` 4 ใบ (`v-card` อุณหภูมิ/ความชื้น/ความกดอากาศ/ความสูง) + `setInterval` ทุก 5 วินาที
- **table.vue**: `v-data-table-server` (ดูตัวอย่างการแบ่งหน้าใน [06 §6](06-frontend.md)) เรียก `/api/sensors?page=&limit=`

> `DECIMAL` ใน MariaDB จะได้เป็น string ถ้าไม่ตั้งค่า → ใน `db.js` ตั้ง `decimalNumbers: true` แล้ว (05 §2) กราฟจึงได้ตัวเลขจริง

---

## ✅ Checklist ส่วนที่ 3
- [ ] anonymous ถูกปฏิเสธ · user/ACL ทำงานตามสาธิต §1.5
- [ ] MQTT Explorer และ Node-RED pub/sub ได้ตาม topic
- [ ] ESP32 ส่งค่าทุก 5 วินาที + สั่ง LED ON/OFF ได้ + ตอบสถานะกลับ
- [ ] `SELECT * FROM sensor_logs` มีข้อมูลเพิ่มขึ้นเรื่อย ๆ
- [ ] Node-RED Dashboard: gauge, chart, สวิตช์ LED, แจ้งเตือนเมื่อ ESP32 ตอบสนอง
- [ ] Web Dashboard 5 หน้า: cards, line, bar, gauge, table
