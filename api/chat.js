import { readFileSync } from "node:fs";
import { createAssistant } from "../lib/assistant.js";

const content = JSON.parse(readFileSync(new URL("../content/approved.json", import.meta.url)));
const answer = createAssistant(content);
const seen = new Map(); // Best effort: each server instance counts on its own.

function tooMany(ip, now = Date.now()) {
  if (seen.size > 5000) seen.clear();
  const recent = (seen.get(ip) ?? []).filter((t) => now - t < 60_000);
  seen.set(ip, [...recent, now]);
  return recent.length >= 15;
}

// Messages are not logged or stored.
export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
  const ip = String(req.headers["x-forwarded-for"] ?? "local").split(",")[0];
  if (tooMany(ip)) return res.status(429).json({ error: "Too many questions. Please wait a minute." });
  const { message, lang } = req.body ?? {};
  if (typeof message !== "string" || !message.trim() || message.length > 500) return res.status(400).json({ error: "Send a question of 1 to 500 characters." });
  res.status(200).json(await answer(message.trim(), lang === "es" ? "es" : "en"));
}
