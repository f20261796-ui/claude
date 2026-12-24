// Runs the server on your own computer for desk testing.
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { Readable } from "node:stream";
import { lookFromEnv } from "./lib/look.mjs";

const port = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/api/look") {
    res.writeHead(404, { "content-type": "text/plain" }).end("The glasses server is running.");
    return;
  }
  try {
    const request = new Request("http://localhost/api/look", {
      method: "POST", headers: req.headers, body: Readable.toWeb(req), duplex: "half",
    });
    const reply = await lookFromEnv(request);
    const text = await reply.text();
    console.log(`${reply.status} ${text}`);
    res.writeHead(reply.status, Object.fromEntries(reply.headers)).end(text);
  } catch (error) {
    console.error(error.message);
    if (!res.headersSent) res.writeHead(500).end("The server hit a problem.");
  }
}).listen(port, () => {
  console.log("Server running. Put one of these in SERVER_URL on the board:");
  for (const net of Object.values(networkInterfaces()).flat()) {
    if (net.family === "IPv4" && !net.internal) console.log(`  http://${net.address}:${port}/api/look`);
  }
});
