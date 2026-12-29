import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createAssistant } from "../lib/assistant.js";
import { hasCardNumber } from "../lib/guard.js";
import { isGrounded } from "../lib/model.js";
import { checkInquiry, newInquiry } from "../lib/inquiry.js";
import handler from "../api/chat.js";

const content = JSON.parse(readFileSync("content/approved.json"));
const answer = createAssistant(content, { useModel: false });

for (const [q, kind, id] of JSON.parse(readFileSync("test/questions.json"))) {
  test(`${kind}: ${q}`, async () => {
    const a = await answer(q);
    assert.equal(a.kind, kind, a.text);
    if (id) assert.ok(a.sources[0].url.endsWith(`#${id}`), `cited ${a.sources[0].url}`);
  });
}
test("answers in the language of the question", async () => {
  assert.equal((await answer("¿Dónde puedo estacionar?", "en")).lang, "es");
  assert.equal((await answer("Where can I park?", "es")).lang, "en");
});
test("payment replies never repeat the number", async () => assert.ok(!(await answer("card 4242 4242 4242 4242")).text.includes("4242")));
test("ordinary numbers are not mistaken for cards", () => {
  for (const s of ["call 301-555-0142", "June 5 2027 for 120 people", "1234 5678 9012 3456"]) assert.equal(hasCardNumber(s), false, s);
});
test("a model answer with a new number is thrown away", async () => {
  const a = await createAssistant(content, { useModel: true, write: async () => "The hall seats 500 people." })("How many people fit in the hall?");
  assert.equal(a.wording, "quoted"); assert.match(a.text, /120/);
});
test("an unknown answer always shows emergency numbers", async () => {
  for (const q of ["everything feels pointless zzz", "¿Quién ganó el partido?"]) assert.match((await answer(q)).text, /911.*988/);
});
test("a grounded model answer is used", async () => {
  const a = await createAssistant(content, { useModel: true, write: async () => "It seats 120 people." })("How many people fit in the hall?");
  assert.equal(a.wording, "model");
});
test("a model failure falls back to approved text", async () => {
  const a = await createAssistant(content, { useModel: true, write: async () => { throw new Error("429"); } })("Where do I park?");
  assert.equal(a.kind, "answer"); assert.equal(a.wording, "quoted");
});
test("safety replies never reach the model", async () => {
  const strict = createAssistant(content, { useModel: true, write: async () => assert.fail("model was called") });
  for (const q of ["I want to kill myself", "My mother died", "card 4242 4242 4242 4242", "How much is the hall?"]) await strict(q);
});
test("grounding check covers links and emails", () => {
  assert.equal(isGrounded("Write to me@evil.example", [{ title: "Office", text: "office@st-alders.example" }]), false);
  assert.equal(isGrounded("", []), false);
});
test("inquiries are checked and always start as waiting", () => {
  const good = { type: "hall", name: "Test Person", contact: "a@example.com", date: "2030-01-05", guests: "40", status: "booked" };
  assert.deepEqual(checkInquiry(good, "2026-12-29"), []);
  assert.deepEqual(checkInquiry({ ...good, date: "2020-01-01", guests: "0", contact: "x" }, "2026-12-29"), ["contact", "date", "guests"]);
  assert.equal(newInquiry(good).status, "waiting");
});
test("the API rejects bad input and limits repeat callers", async () => {
  const call = async (method, body, ip = "t") => { const r = { setHeader() {}, status(n) { this.code = n; return this; }, json(o) { this.body = o; return this; } }; await handler({ method, headers: { "x-forwarded-for": ip }, body }, r); return r; };
  assert.equal((await call("GET")).code, 405);
  assert.equal((await call("POST", { message: "x".repeat(501) })).code, 400);
  assert.equal((await call("POST", { message: { a: 1 } })).code, 400);
  assert.equal((await call("POST", { message: "Where do I park?" })).code, 200);
  let last; for (let i = 0; i < 16; i++) last = await call("POST", { message: "hi" }, "busy");
  assert.equal(last.code, 429);
});
test("every page is built in both languages and every source link exists", () => {
  for (const lang of ["en", "es"]) for (const e of content.entries) assert.ok(readFileSync(`public/${lang}/${e.page}.html`, "utf8").includes(`id="${e.id}"`));
  assert.deepEqual(readdirSync("public/en"), readdirSync("public/es"));
});
