import test from "node:test";
import assert from "node:assert/strict";
import Anthropic from "@anthropic-ai/sdk";
import { handleLook, MAX_PHOTO_BYTES } from "../lib/look.mjs";

const password = "correct-horse-battery";
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const message = (text, stop_reason = "end_turn") => ({ stop_reason, content: [{ type: "thinking", thinking: "" }, { type: "text", text }] });

function fakeClient(reply) {
  const calls = [];
  return {
    calls,
    beta: { messages: { create: async (params) => { calls.push(params); if (reply instanceof Error) throw reply; return reply; } } },
  };
}
const request = (body = jpeg, auth = `Bearer ${password}`) =>
  new Request("http://x/api/look", { method: "POST", body, headers: auth ? { authorization: auth } : {} });

test("sends the photo to Claude and returns the description", async () => {
  const client = fakeClient(message("A red mug on a desk."));
  const res = await handleLook(request(), { client, password });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "A red mug on a desk.");
  const image = client.calls[0].messages[0].content[0];
  assert.equal(image.source.media_type, "image/jpeg");
  assert.equal(image.source.data, jpeg.toString("base64"));
});

test("a wrong or missing password never reaches Claude", async () => {
  const client = fakeClient(message("no"));
  for (const auth of [null, "Bearer nope", password, "Bearer "]) {
    assert.equal((await handleLook(request(jpeg, auth), { client, password })).status, 401);
  }
  assert.equal(client.calls.length, 0);
});

test("a server with no password, or a short one, refuses everyone", async () => {
  const client = fakeClient(message("no"));
  for (const p of [undefined, "", "short"]) {
    assert.equal((await handleLook(request(jpeg, `Bearer ${p ?? ""}`), { client, password: p })).status, 500);
  }
  assert.equal(client.calls.length, 0);
});

test("rejects empty, non-JPEG and oversized photos", async () => {
  const client = fakeClient(message("no"));
  const big = Buffer.alloc(MAX_PHOTO_BYTES + 1); jpeg.copy(big);
  assert.equal((await handleLook(request(Buffer.alloc(0)), { client, password })).status, 400);
  assert.equal((await handleLook(request(Buffer.from("hello")), { client, password })).status, 400);
  assert.equal((await handleLook(request(big), { client, password })).status, 413);
  assert.equal(client.calls.length, 0);
});

test("a refusal or an empty answer is not reported as success", async () => {
  for (const reply of [message("", "refusal"), message(""), message("half a sen", "max_tokens")]) {
    assert.equal((await handleLook(request(), { client: fakeClient(reply), password })).status, 502);
  }
});

test("Claude errors become plain sentences without private details", async (t) => {
  t.mock.method(console, "error", () => {});
  const auth = new Anthropic.AuthenticationError(401, undefined, "secret detail", new Headers());
  const res = await handleLook(request(), { client: fakeClient(auth), password });
  assert.equal(res.status, 502);
  const text = await res.text();
  assert.match(text, /ANTHROPIC_API_KEY/);
  assert.doesNotMatch(text, /secret detail/);
  const limited = new Anthropic.RateLimitError(429, undefined, "x", new Headers());
  assert.equal((await handleLook(request(), { client: fakeClient(limited), password })).status, 503);
});

test("a missing or blank API key gets a clear message", async (t) => {
  const { lookFromEnv } = await import("../lib/look.mjs");
  t.mock.method(console, "error", () => {});
  const saved = { ...process.env };
  t.after(() => { process.env = saved; });
  process.env.GLASSES_PASSWORD = password;
  process.env.ANTHROPIC_CONFIG_DIR = "/nonexistent";
  process.env.ANTHROPIC_BASE_URL = "http://127.0.0.1:9";
  for (const key of [undefined, ""]) {
    delete process.env.ANTHROPIC_AUTH_TOKEN;
    if (key === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = key;
    const res = await lookFromEnv(request());
    assert.equal(res.status, 500);
    assert.match(await res.text(), /ANTHROPIC_API_KEY/);
  }
});
