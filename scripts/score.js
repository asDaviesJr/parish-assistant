// Scores the assistant on questions that were written before any tuning against them.
import { readFileSync } from "node:fs";
import { createAssistant } from "../lib/assistant.js";
const answer = createAssistant(JSON.parse(readFileSync("content/approved.json")));
let right = 0; const rows = JSON.parse(readFileSync("test/heldout.json"));
for (const [q, kind, id] of rows) {
  const a = await answer(q), ok = a.kind === kind && (!id || a.sources[0]?.url.endsWith(`#${id}`));
  if (ok) right++; else console.log(`MISS  ${q}\n      wanted ${kind} ${id ?? ""}, got ${a.kind} ${a.sources[0]?.url ?? ""}`);
}
console.log(`${right} of ${rows.length} correct`);
