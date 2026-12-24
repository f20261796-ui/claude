# AI glasses, step 1

Press a button on the board. It takes a photo, sends it to Claude, and prints what Claude sees on your computer.

You need: a **XIAO ESP32S3 Sense**, a USB-C **data** cable, a computer, and Wi-Fi (2.4 GHz).
Parts A and B work today, before the board arrives.

## A. Get a Claude API key
1. Sign in at [platform.claude.com](https://platform.claude.com) and add a small amount of credit. This is separate from a Claude subscription. Set a monthly spend limit while you are there.
2. Create an API key and copy it. Treat it like a bank password: never put it in a chat, on the board, or on GitHub.

## B. Try it with any photo
1. Install [Node.js](https://nodejs.org), version 22 or newer.
2. Open a terminal in this project's `glasses/server` folder and run `npm install`.
3. Copy `.env.example`, name the copy `.env`, and fill in both lines. Make up a long password (12 characters or more) for `GLASSES_PASSWORD`.
4. Put a JPEG photo in the folder and run:

   ```
   npm run try -- photo.jpg
   ```

You should see a short description. iPhone photos are often HEIC, which will not work: export one as JPEG first.

## C. Put the code on the board
1. **Unplug the board.** Press the camera piece firmly onto the main board, and attach the small Wi-Fi antenna. Do not run it without the antenna.
2. Install the [Arduino IDE](https://www.arduino.cc/en/software).
3. In **File > Preferences**, paste this into "Additional boards manager URLs":

   ```
   https://espressif.github.io/arduino-esp32/package_esp32_index.json
   ```
4. In **Tools > Board > Boards Manager**, search `esp32` and install **esp32 by Espressif Systems**. The code was test-built on 4.0.0 and 3.3.13.
5. In `glasses/firmware/glasses`, copy `config.example.h`, name the copy `config.h`, and fill it in:
   - `WIFI_NAME` and `WIFI_PASSWORD`: your Wi-Fi. Use home Wi-Fi for this first test.
   - `SERVER_URL`: from step D1.
   - `SERVER_PASSWORD`: the same as `GLASSES_PASSWORD`.
6. Open `glasses.ino` and plug in the board. Then set:
   - **Tools > Board > esp32 > XIAO_ESP32S3**
   - **Tools > PSRAM > OPI PSRAM**
   - **Tools > Port**: the one that appears when you plug the board in
7. Click **Upload** (the arrow).

If upload fails, hold the tiny **BOOT** button while plugging in the board, then try again.

## D. First look
1. In `glasses/server`, run `npm start`. It prints an address such as `http://192.168.1.10:3000/api/look`. Put that in `config.h` as `SERVER_URL` and upload again. The computer and board must be on the same Wi-Fi. If your computer asks, allow Node on private networks.
2. In Arduino, open **Tools > Serial Monitor** and choose **115200 baud**. Press the board's reset button if nothing shows.
3. When it says `Ready`, point the camera at something and press **BOOT**. The light stays on while it takes and sends the photo.

## E. Use it away from home
Do this once D works.
1. On [Vercel](https://vercel.com), add a **new** project from this repository and set **Root Directory** to `glasses/server`. Keep it separate from the portfolio site.
2. Add `ANTHROPIC_API_KEY` and `GLASSES_PASSWORD` as environment variables, then deploy.
3. Set `SERVER_URL` in `config.h` to `https://YOUR-PROJECT.vercel.app/api/look`. Change the Wi-Fi details to your iPhone hotspot, then upload.
4. On the iPhone, turn on **Settings > Personal Hotspot > Allow Others to Join** and **Maximize Compatibility**. Keep that screen open while the board connects.

## Good to know
- Photos are not saved by this server. They are sent to Anthropic to be described.
- `http://` addresses are not encrypted, so use them only on Wi-Fi you trust. `https://` ones are encrypted and checked.
- Each press costs a little credit.
- The board gets warm. That is normal, but unplug it if it is too hot to touch.
- Ask before photographing people.
