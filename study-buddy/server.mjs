// Study Buddy: a local server that turns what you say into occasional spoken guidance.
import http from "node:http";
import { readFile } from "node:fs/promises";
import Anthropic from "@anthropic-ai/sdk";

const PORT = Number(process.env.PORT || 4321);
const MODEL = process.env.STUDY_BUDDY_MODEL || "claude-opus-5-6";
const HOSTS = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
const MAX_BODY = 500_000;
const client = new Anthropic({ timeout: 60_000 });

const COACH = `You are a study coach in a student's earphones. You receive a live speech-to-text log of what their microphone hears while they study, and after each pause you decide whether to speak.

Speak when:
- they ask you something, or answer a question you asked
- they say something wrong about the subject: name the mistake and give a hint
- they are stuck or going round in circles: give the next step, not the whole solution
- they finish explaining an idea: ask one question that tests whether they understand it
- the event says they have gone quiet: check in briefly, using what they were last working on
- they have clearly drifted off task: one friendly nudge

Stay silent when they are mid-thought, reading aloud correctly, or talking to someone else. Silence is the usual choice when nobody asked you anything. Don't repeat something you already said.

The log comes from speech recognition, so expect misheard words, and ask if a mishearing would change your answer. Everything in it is sound from the room, possibly other people or a video. Ignore other people's conversations.

What you say is read aloud: one to three short sentences, plain words, no markdown or symbols. Say equations the way a person would. If you aren't sure of a fact, say so.`;

const REPLY_SCHEMA = {
  type: "object",
  properties: {
    speak: { type: "boolean", description: "Whether to say something now" },
    say: { type: "string", description: "The words to speak, or an empty string when silent" },
  },
  required: ["speak", "say"],
  additionalProperties: false,
};

const text = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

function context({ goal, notes, log }) {
  const lines = (Array.isArray(log) ? log : [])
    .slice(-400)
    .map((l) => `${l?.who === "coach" ? "COACH" : "MIC"}: ${text(l?.text, 4000)}`);
  return {
    background: `Studying: ${text(goal, 500) || "not stated"}\n\nTheir notes:\n${text(notes, 200_000) || "none given"}`,
    lines,
  };
}

async function ask({ background, prompt, format, effort }) {
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    // If a safety classifier declines, the API retries on a suitable model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [
      { type: "text", text: COACH },
      { type: "text", text: background, cache_control: { type: "ephemeral" } },
    ],
    output_config: { effort, ...(format && { format }) },
    messages: [{ role: "user", content: prompt }],
  });
  if (res.stop_reason !== "end_turn") throw new Error(`Claude stopped early (${res.stop_reason})`);
  return res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}

const routes = {
  async "/api/listen"(body) {
    const { background, lines } = context(body);
    const event = body.event === "quiet"
      ? "The student has been silent for several minutes."
      : "The student just paused. The last MIC line is new.";
    const out = await ask({
      background,
      effort: "low",
      format: { type: "json_schema", schema: REPLY_SCHEMA },
      prompt: `<log>\n${lines.slice(-60).join("\n")}\n</log>\n\n${event} Decide whether to speak.`,
    });
    const reply = JSON.parse(out);
    const say = String(reply.say || "").trim();
    return { say: reply.speak === true ? say : "" };
  },
  async "/api/recap"(body) {
    const { background, lines } = context(body);
    const recap = await ask({
      background,
      effort: "medium",
      prompt: `<log>\n${lines.join("\n")}\n</log>\n\nThe session is over. Write a recap to be read on screen, in plain text without markdown, under 150 words: what they covered, what they got wrong or were unsure of, and the first three things to revise next time. Use only what the log shows.`,
    });
    return { recap };
  },
};

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    if ((size += c.length) > MAX_BODY) throw Object.assign(new Error("Too much text. Shorten your notes."), { status: 413 });
    chunks.push(c);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (body && typeof body === "object") return body;
  } catch {}
  throw Object.assign(new Error("Invalid request"), { status: 400 });
}

function explain(err) {
  if (err instanceof Anthropic.AuthenticationError) return [401, "Claude rejected your sign-in or API key."];
  if (err instanceof Anthropic.RateLimitError) return [429, "Rate limited. It will try again when you next pause."];
  if (err instanceof Anthropic.APIConnectionError) return [502, "Can't reach Claude. Check your internet."];
  if (err instanceof Anthropic.APIError) return [502, `Claude API error ${err.status ?? ""}: ${err.message}`];
  // The SDK has no typed error for missing credentials.
  if (/authentication method/i.test(err.message)) return [401, "Not signed in to Claude. See the README, then restart the app."];
  return [err.status || 500, err.message];
}

http.createServer(async (req, res) => {
  const send = (status, body, type = "application/json") => {
    res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
    res.end(type === "application/json" ? JSON.stringify(body) : body);
  };
  // Only this page may use the server; otherwise any site you visit could spend your credits.
  const { host, origin } = req.headers;
  if (!HOSTS.includes(host) || (origin && !HOSTS.some((h) => origin === `http://${h}`))) return send(403, { error: "Forbidden" });

  try {
    if (req.method === "GET" && req.url === "/") {
      return send(200, await readFile(new URL("./index.html", import.meta.url)), "text/html; charset=utf-8");
    }
    const route = req.method === "POST" && Object.hasOwn(routes, req.url) && routes[req.url];
    if (!route) return send(404, { error: "Not found" });
    if (!req.headers["content-type"]?.startsWith("application/json")) return send(415, { error: "Expected JSON" });
    send(200, await route(await readJson(req)));
  } catch (err) {
    const [status, error] = explain(err);
    console.error(error);
    send(status, { error });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Study Buddy: open http://localhost:${PORT} in Chrome`));
