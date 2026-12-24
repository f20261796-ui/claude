# Buddy

Listens in the background and helps with anything when you tap your earphones. Tap and ask, or just tap and it works from what it heard. It stays silent otherwise.

Needs Node 20 or later and Chrome on a laptop.

```bash
cd study-buddy
npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start
```

Open http://localhost:4321 and press **Start listening**.

Set the computer's sound output to your earphones and its microphone to the **laptop's own mic**. Many Bluetooth earphones switch to call mode when their mic is on, and their taps may then not reach the page.

- **Tap (play/pause), Space or the button**: get help. Tap again to send straight away, or tap while it talks to interrupt.
- Taps go to whatever last played audio, so music in another app can take them over.
- Each answer is one paid Claude API request. Set `STUDY_BUDDY_MODEL` to use a different model.
- While listening is on, Chrome sends all audio to Google to turn it into text. The page keeps the last 10 minutes of text in memory and sends it to Claude only when you tap. Stopping erases it.
- It works only while the page is open. Tell people around you, or stop it, and don't use it in exams.
