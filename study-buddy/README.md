# Study Buddy

Listens while you study out loud and speaks up in your earphones when it can help: when you ask something, get something wrong, get stuck, or go quiet for four minutes.

Needs Node 20 or later and Chrome on a laptop.

```bash
cd study-buddy
npm install
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start
```

Open http://localhost:4321, choose your earphones as the computer's microphone and speaker, and press **Start listening**.

- Each pause in your speech makes one paid Claude API request. Set `STUDY_BUDDY_MODEL` to use a different model.
- Chrome sends the audio to Google to turn it into text. The text goes to Claude. The app itself saves only your topic and notes, in the browser.
- It keeps listening only while the page is open. Pause it around other people, and don't use it in exams.
