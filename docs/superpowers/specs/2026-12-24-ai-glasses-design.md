# AI glasses: design

**Why:** glasses you can ask about what you see and hear the answer, with the phone left in a pocket.
**Hardware:** Seeed XIAO ESP32S3 Sense, clipped onto ordinary glasses in a 3D-printed case. The phone is an iPhone, used only as a Wi-Fi hotspot.

## Steps
1. **Desk (this step):** press the board's BOOT button; it takes one photo, sends it to our server, and prints Claude's description over USB.
2. Voice question from the board's microphone, spoken answer through a small speaker. Needs separate speech services.
3. Battery, switch, button, capture light, our own printed case.
4. Actions (reminders, email), each confirmed out loud first.

## Approaches
- iPhone web page does the talking: free, but the phone must stay unlocked with the page open.
- **Speaker in the glasses (chosen):** phone stays in the pocket; costs more parts and a speech service.
- Native iPhone app: needs a Mac and much more work.

## Step 1 rules
- A photo is taken only on a button press, and the board's light is on while it is captured and sent.
- The server keeps no photos and writes none to its logs.
- The Claude key stays on the server. The board holds only a password for our server.
- HTTPS certificates are checked. Plain `http://` is only for testing on your own Wi-Fi.
- Secrets live in git-ignored files.
- Every failure prints a plain sentence saying what to fix.

**Not in step 1:** voice, battery, case, memory of earlier photos, actions.
