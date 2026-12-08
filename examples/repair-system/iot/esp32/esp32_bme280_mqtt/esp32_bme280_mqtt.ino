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
