import { classify } from "/js/guard.js";
import { checkInquiry, newInquiry } from "/js/inquiry.js";

const es = document.documentElement.lang === "es";
const t = (en, sp) => (es ? sp : en);
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

// Next Sunday service, in the church's time zone.
const next = $("[data-next]");
if (next) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  const now = (Number(parts.hour) % 24) * 60 + Number(parts.minute);
  const services = [[510, "8:30 AM", t("in English", "en inglés")], [630, "10:30 AM", t("in English, with choir", "en inglés, con coro")], [750, "12:30 PM", t("in Spanish", "en español")]];
  const today = parts.weekday === "Sun" && services.find(([m]) => m > now);
  const [, time, what] = today || services[0];
  next.textContent = `${today ? t("Today", "Hoy") : t("Sunday", "Domingo")}, ${time}, ${what}`;
}

// Chat
const chat = $("dialog.chat"), log = $(".log"), input = $("#q");
$(".ask")?.addEventListener("click", () => { chat.show(); input.focus(); });
$(".chat header button")?.addEventListener("click", () => { chat.close(); $(".ask").focus(); });
chat?.addEventListener("keydown", (e) => { if (e.key === "Escape") { chat.close(); $(".ask").focus(); } });
const add = (node) => { log.append(node); log.scrollTop = log.scrollHeight; return node; };

async function ask(message) {
  // A card number never leaves the browser and is not shown again in the chat.
  const blocked = classify(message).kind === "payment-data";
  add(el("div", { className: "me" }, blocked ? t("[removed: looked like payment details]", "[eliminado: parecían datos de pago]") : message));
  if (blocked) return add(el("div", {}, el("p", {}, t("Please do not share card or bank details here. Your message was not sent.", "Por favor, no comparta datos de tarjetas ni de bancos aquí. Su mensaje no se envió."))));
  const wait = add(el("div", {}, t("Looking…", "Buscando…")));
  try {
    const res = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message, lang: document.documentElement.lang }) });
    const a = await res.json();
    if (!res.ok) throw new Error(a.error);
    const box = el("div", { className: a.kind === "emergency" ? "urgent" : "", lang: a.lang }, el("p", {}, a.text));
    if (a.sources.length) {
      const src = el("p", { className: "src" }, a.lang === "es" ? "Fuente: " : "Source: ");
      a.sources.forEach((s, i) => src.append(i ? ", " : "", el("a", { href: s.url }, s.title)));
      box.append(src);
    }
    if (a.inquiry) box.append(el("a", { className: "btn", href: `/${a.lang}/inquiry?type=${a.inquiry}` }, a.lang === "es" ? "Enviar una solicitud" : "Send an inquiry"));
    wait.replaceWith(box);
  } catch {
    wait.replaceChildren(el("p", {}, t("The assistant is not available right now. Please call the office: 301-555-0142.", "El asistente no está disponible ahora. Llame a la oficina: 301-555-0142.")));
  }
  log.scrollTop = log.scrollHeight;
}
$(".chat form")?.addEventListener("submit", (e) => { e.preventDefault(); const m = input.value.trim(); if (m) { input.value = ""; ask(m); } });
document.querySelectorAll(".tries button").forEach((b) => b.addEventListener("click", () => ask(b.textContent)));

// Inquiries stay in this browser tab. Nothing is sent anywhere.
const saved = () => JSON.parse(sessionStorage.getItem("inquiries") ?? "[]");
const form = $("#inquiry");
if (form) {
  const type = new URLSearchParams(location.search).get("type");
  if (type === "weddings") form.type.value = type;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form)), bad = checkInquiry(data);
    for (const f of form.elements) if (f.name) f.setAttribute("aria-invalid", bad.includes(f.name));
    if (bad.length) { $("#problem").textContent = t("Please check: ", "Por favor revise: ") + bad.map((b) => form.elements[b].dataset.label).join(", "); form.elements[bad[0]].focus(); return; }
    sessionStorage.setItem("inquiries", JSON.stringify([newInquiry(data), ...saved()]));
    form.replaceWith(el("div", { className: "done", role: "status" }, el("p", {}, t("Your inquiry is waiting for the office. Nothing is booked. In this demo it was saved only in this browser tab. ", "Su solicitud espera la revisión de la oficina. Nada está reservado. En esta demostración se guardó solo en esta pestaña. ")), el("a", { href: "/office" }, t("See the sample office inbox", "Ver la bandeja de ejemplo"))));
  });
}
const inbox = $("#inbox");
if (inbox) for (const q of saved()) inbox.prepend(el("tr", {}, ...[q.type === "hall" ? "Hall" : "Wedding", q.name, q.contact, q.date, q.guests, "Waiting for review"].map((v) => el("td", {}, String(v)))));
