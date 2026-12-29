// Scores the assistant on one question set: node scripts/score.js test/set4.json
import { readFileSync } from "node:fs";
import { createAssistant } from "../lib/assistant.js";
const answer = createAssistant(JSON.parse(readFileSync("content/approved.json")));
let right = 0; const rows = JSON.parse(readFileSync(process.argv[2] ?? "test/set4.json"));
const replies = [];
for (let i = 0; i < rows.length; i += 5) replies.push(...await Promise.all(rows.slice(i, i + 5).map(([q]) => answer(q)))); // five at a time
for (const [i, [q, kind, id]] of rows.entries()) {
  const a = replies[i], ok = a.kind === kind && (!id || a.sources[0]?.url.endsWith(`#${id}`));
  if (ok) right++; else console.log(`MISS  ${q}\n      wanted ${kind} ${id ?? ""}, got ${a.kind} ${a.sources[0]?.url ?? ""}`);
}
console.log(`${right} of ${rows.length} correct`);
