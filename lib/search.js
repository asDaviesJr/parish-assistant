// Keyword search (BM25) over the approved content. No database: there are only a few entries.
import { fold } from "./guard.js";

const STOP = new Set(("first step a an the is are was be do does did can could would i we you your my our me it of to in on at for and or with what when where how who which there have has any if " +
  "el la los las un una de del en y o a al que se es son hay por para con mi su sus lo como cual cuando donde quien puedo tienen tiene me nos si").split(" "));

export const tokens = (s) => fold(s).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w))
  .map((w) => (w.length > 4 ? w.replace(/(es|s)$/, "") : w));

export function buildIndex(entries, lang) {
  // The staff-written keywords and the title count more than the body text.
  const docs = entries.map((e) => {
    const [title, text] = e[lang];
    const keys = new Set(tokens(e.keys));
    return { id: e.id, page: e.page, title, text, words: [...tokens(title), ...tokens(title), ...keys, ...keys, ...tokens(text)] };
  });
  const avg = docs.reduce((n, d) => n + d.words.length, 0) / docs.length;
  const df = new Map();
  for (const d of docs) for (const w of new Set(d.words)) df.set(w, (df.get(w) ?? 0) + 1);
  return { docs, avg, df };
}

export function search({ docs, avg, df }, query, limit = 3) {
  const q = [...new Set(tokens(query))];
  const known = q.filter((w) => df.has(w)).length;
  return docs.map((d) => {
    let score = 0;
    for (const w of q) {
      const tf = d.words.filter((x) => x === w).length;
      if (!tf) continue;
      const idf = Math.log(1 + (docs.length - df.get(w) + 0.5) / (df.get(w) + 0.5));
      score += (idf * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * d.words.length) / avg));
    }
    return { ...d, score, coverage: q.length ? known / q.length : 0 };
  }).filter((d) => d.score > 0).sort((a, b) => b.score - a.score).slice(0, limit);
}
