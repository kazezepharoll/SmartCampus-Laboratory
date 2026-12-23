# Connecting a real board

A board (an ESP32, for example) sends its readings to `POST /api/ingest`. The reply tells it how the lights, air conditioning and door should be set.

1. Sign in as an administrator or resource manager.
2. Open **Live lab**, choose the room, then **Register a board**.
3. Tick the sensors the board has and copy the key. The app stores only a hash of the key, so it can't show it again.

The ticked sensors stop being simulated straight away. A board that is silent for two minutes shows as offline.

## Request

```bash
curl -X POST https://your-site/api/ingest \
  -H "Authorization: Bearer scl_your_key" \
  -H "Content-Type: application/json" \
  -d '{"readings": {"temperature": 24.6, "humidity": 51, "co2": 640}}'
```

Sensor names: `temperature` (°C), `humidity` (%), `co2` (ppm), `power` (W), `occupancy` (people). Values outside a sensor's possible range are ignored.

## Reply

```json
{
  "accepted": ["temperature", "humidity", "co2"],
  "commands": { "light": true, "ac": false, "acTarget": 24, "locked": true }
}
```

## Starter sketch (Arduino, ESP32 with a DHT22)

This sketch is a starting point and has not been run on a physical board yet.

```cpp
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

const char* WIFI_NAME = "...";
const char* WIFI_PASS = "...";
const char* URL = "https://your-site/api/ingest";
const char* KEY = "scl_...";
extern const char ROOT_CA[];   // your site's root certificate, in PEM form
const int LIGHT_RELAY = 26;

DHT dht(4, DHT22);

void setup() {
  pinMode(LIGHT_RELAY, OUTPUT);
  dht.begin();
  WiFi.begin(WIFI_NAME, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(300);
}

void loop() {
  JsonDocument out;
  float t = dht.readTemperature(), h = dht.readHumidity();
  if (!isnan(t)) out["readings"]["temperature"] = t;
  if (!isnan(h)) out["readings"]["humidity"] = h;
  String body;
  serializeJson(out, body);

  WiFiClientSecure tls;
  tls.setCACert(ROOT_CA);
  HTTPClient http;
  http.begin(tls, URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Bearer ") + KEY);
  if (http.POST(body) == 200) {
    JsonDocument in;
    deserializeJson(in, http.getString());
    digitalWrite(LIGHT_RELAY, in["commands"]["light"] ? HIGH : LOW);
  }
  http.end();
  delay(10000);
}
```

Before a door lock is connected, make sure people can always get out without power or network.
