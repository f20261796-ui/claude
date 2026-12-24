// Tests Claude with a photo from your computer, before the board arrives.
import { readFile } from "node:fs/promises";
import { lookFromEnv } from "./lib/look.mjs";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run try -- photo.jpg");
  process.exit(1);
}
const reply = await lookFromEnv(new Request("http://localhost/api/look", {
  method: "POST",
  headers: { authorization: `Bearer ${process.env.GLASSES_PASSWORD}` },
  body: await readFile(file),
}));
console.log(await reply.text());
if (!reply.ok) process.exitCode = 1;
