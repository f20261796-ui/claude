// AI glasses, step 1: press BOOT, take one photo, print what Claude sees.
// Board: XIAO_ESP32S3 (Sense version). Tools > PSRAM must be "OPI PSRAM".
#include <HTTPClient.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include "esp_camera.h"

#if __has_include("config.h")
#include "config.h"
#else
#error "Copy config.example.h, name the copy config.h, and fill it in."
#endif

extern const uint8_t caBundleStart[] asm("_binary_x509_crt_bundle_start");
extern const uint8_t caBundleEnd[] asm("_binary_x509_crt_bundle_end");

const int BUTTON = 0;            // the board's own BOOT button
const int LIGHT = LED_BUILTIN;   // on when LOW
const uint32_t WIFI_WAIT_MS = 20000;
const uint16_t REPLY_WAIT_MS = 60000;

bool cameraReady = false;

void setLight(bool on) { digitalWrite(LIGHT, on ? LOW : HIGH); }

bool startCamera() {
  camera_config_t c = {};
  c.ledc_channel = LEDC_CHANNEL_0;
  c.ledc_timer = LEDC_TIMER_0;
  c.pin_pwdn = -1;
  c.pin_reset = -1;
  c.pin_xclk = 10;
  c.pin_sccb_sda = 40;
  c.pin_sccb_scl = 39;
  c.pin_d7 = 48;
  c.pin_d6 = 11;
  c.pin_d5 = 12;
  c.pin_d4 = 14;
  c.pin_d3 = 16;
  c.pin_d2 = 18;
  c.pin_d1 = 17;
  c.pin_d0 = 15;
  c.pin_vsync = 38;
  c.pin_href = 47;
  c.pin_pclk = 13;
  c.xclk_freq_hz = 20000000;
  c.pixel_format = PIXFORMAT_JPEG;
  c.frame_size = FRAMESIZE_UXGA;
  c.jpeg_quality = 12;
  c.fb_count = 1;
  c.fb_location = CAMERA_FB_IN_PSRAM;
  c.grab_mode = CAMERA_GRAB_WHEN_EMPTY;
  if (esp_camera_init(&c) != ESP_OK) return false;

  // Boards ship with different cameras; this one is mounted upside down.
  sensor_t *sensor = esp_camera_sensor_get();
  if (sensor->id.PID == OV3660_PID) sensor->set_vflip(sensor, 1);
  return true;
}

bool connectWifi() {
  if (WiFi.status() == WL_CONNECTED) return true;
  Serial.printf("Connecting to \"%s\"", WIFI_NAME);
  WiFi.disconnect();
  WiFi.begin(WIFI_NAME, WIFI_PASSWORD);
  uint32_t start = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - start < WIFI_WAIT_MS) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("No Wi-Fi. Check the name and password in config.h. On iPhone, open the Personal Hotspot screen and turn on Maximize Compatibility.");
    return false;
  }
  Serial.println("Connected.");
  return true;
}

camera_fb_t *takePhoto() {
  // Throw away the old picture still in memory, plus two more while the camera adjusts to the light.
  for (int i = 0; i < 3; i++) {
    camera_fb_t *old = esp_camera_fb_get();
    if (old) esp_camera_fb_return(old);
  }
  return esp_camera_fb_get();
}

void sendPhoto(camera_fb_t *photo) {
  WiFiClient plain;
  WiFiClientSecure secure;
  secure.setCACertBundle(caBundleStart, caBundleEnd - caBundleStart);

  HTTPClient http;
  String url = SERVER_URL;
  bool ok = url.startsWith("https://") ? http.begin(secure, url) : http.begin(plain, url);
  if (!ok) {
    Serial.println("SERVER_URL in config.h is not a valid address.");
    return;
  }
  http.setTimeout(REPLY_WAIT_MS);
  http.addHeader("Content-Type", "image/jpeg");
  http.addHeader("Authorization", String("Bearer ") + SERVER_PASSWORD);

  int status = http.POST(photo->buf, photo->len);
  if (status == 200) {
    Serial.println("\nClaude: " + http.getString() + "\n");
  } else if (status > 0) {
    Serial.printf("Server said (%d): %s\n", status, http.getString().c_str());
  } else {
    Serial.printf("Could not reach the server: %s. Check SERVER_URL and that the server is running.\n",
                  http.errorToString(status).c_str());
  }
  http.end();
}

void look() {
  if (!connectWifi()) return;
  setLight(true);
  Serial.println("Looking...");
  camera_fb_t *photo = takePhoto();
  if (photo) {
    sendPhoto(photo);
    esp_camera_fb_return(photo);
  } else {
    Serial.println("The camera did not return a photo. Unplug the board and press the camera connector down firmly.");
  }
  setLight(false);
}

void setup() {
  Serial.begin(115200);
  delay(2000);  // give the computer time to open the USB connection
  pinMode(BUTTON, INPUT_PULLUP);
  pinMode(LIGHT, OUTPUT);
  setLight(false);

  if (!psramFound()) {
    Serial.println("Extra memory is off. Set Tools > PSRAM to \"OPI PSRAM\" and upload again.");
    return;
  }
  cameraReady = startCamera();
  if (!cameraReady) {
    Serial.println("Camera not found. Unplug the board, press the camera connector down firmly, and plug it back in.");
    return;
  }
  WiFi.mode(WIFI_STA);
  connectWifi();
  Serial.println("Ready. Press the BOOT button to look.");
}

void loop() {
  if (cameraReady && digitalRead(BUTTON) == LOW) {
    delay(30);  // ignore button flicker
    if (digitalRead(BUTTON) == LOW) {
      look();
      while (digitalRead(BUTTON) == LOW) delay(10);
      Serial.println("Ready. Press the BOOT button to look.");
    }
  }
  delay(10);
}
