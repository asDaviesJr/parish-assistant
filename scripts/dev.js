// Small local server that behaves like the Vercel setup, including its security headers.
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import chat from "../api/chat.js";
const { headers } = JSON.parse(readFileSync("vercel.json"));
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const port = Number(process.env.PORT || 4310);
createServer(async (req, res) => {
  for (const h of headers[0].headers) res.setHeader(h.key, h.value);
  const path = normalize(decodeURIComponent(new URL(req.url, "http://localhost").pathname));
  if (path === "/api/chat") {
    let raw = ""; for await (const c of req) raw += c;
    try { req.body = JSON.parse(raw || "{}"); } catch { req.body = {}; }
    res.status = (n) => { res.statusCode = n; return res; };
    res.json = (o) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
    return chat(req, res);
  }
  if (path === "/") return res.writeHead(302, { location: "/en" }).end();
  const file = [path, `${path}.html`, `${path}/index.html`].map((p) => join("public", p)).find((p) => existsSync(p) && statSync(p).isFile());
  if (!file) return res.writeHead(404).end("Not found");
  res.setHeader("content-type", types[extname(file)] ?? "application/octet-stream"); res.end(readFileSync(file));
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}`));
