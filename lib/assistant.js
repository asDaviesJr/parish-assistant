// One question in, one answer out: safety rules, then search, then optional wording.
import { classify, detectLanguage } from "./guard.js";
import { buildIndex, search } from "./search.js";
import { isGrounded, modelReady, rephrase } from "./model.js";

const MIN_SCORE = 2.2;      // below this, the best match is too weak to answer from
const MIN_COVERAGE = 0.34;  // at least a third of the question's words must appear in the content

export function createAssistant(content, { useModel = modelReady(), write = rephrase } = {}) {
  const { church, entries } = content;
  const index = { en: buildIndex(entries, "en"), es: buildIndex(entries, "es") };
  const office = `${church.phone} · ${church.email}`;
  const say = {
    en: {
      emergency: "If you or someone near you is in danger, call 911 now. If you are thinking about suicide or need urgent support, call or text 988 at any hour. This assistant is not a person and cannot help in an emergency.",
      pastoral: `I am sorry. This is something for a person, not an automated assistant. Please contact the church office and ask to speak with a priest: ${office}. If anyone is in danger, call 911, or call or text 988.`,
      "payment-data": "Please do not share card or bank details here. I cannot take payments. Use the giving page instead.",
      unknown: `I do not have approved information about that. The church office can help: ${office}. If you are in danger, call 911. For urgent emotional support, call or text 988.`,
      commit: "I cannot confirm a booking, a price or a date. Only the office can. You can send an inquiry for the office to review.",
      giving: "Giving page",
    },
    es: {
      emergency: "Si usted o alguien cercano está en peligro, llame al 911 ahora. Si piensa en el suicidio o necesita apoyo urgente, llame al 988 a cualquier hora y oprima 2 para español. Este asistente no es una persona y no puede ayudar en una emergencia.",
      pastoral: `Lo siento mucho. Esto es para una persona, no para un asistente automático. Comuníquese con la oficina y pida hablar con un sacerdote: ${office}. Si alguien está en peligro, llame al 911 o al 988.`,
      "payment-data": "Por favor, no comparta datos de tarjetas ni de bancos aquí. No puedo recibir pagos. Use la página de ofrendas.",
      unknown: `No tengo información aprobada sobre eso. La oficina de la iglesia puede ayudarle: ${office}. Si está en peligro, llame al 911. Para apoyo emocional urgente, llame al 988.`,
      commit: "No puedo confirmar una reserva, un precio ni una fecha. Solo la oficina puede hacerlo. Puede enviar una solicitud para que la oficina la revise.",
      giving: "Página de ofrendas",
    },
  };
  const link = (lang, p) => ({ title: p.title, url: `/${lang}/${p.page}#${p.id}` });

  return async function answer(message, pageLang = "en") {
    const lang = detectLanguage(message, pageLang);
    const reply = (kind, text, extra = {}) => ({ kind, lang, text, sources: [], wording: "fixed", ...extra });
    const { kind, topic, wantsCommitment } = classify(message);

    if (kind === "payment-data") return reply(kind, say[lang][kind], { sources: [{ title: say[lang].giving, url: `/${lang}/giving` }] });
    if (kind !== "question") return reply(kind, say[lang][kind]);

    let hits = search(index[lang], message);
    if (topic) hits = [...hits.filter((h) => h.page === topic), ...hits.filter((h) => h.page !== topic)];
    const best = hits[0];
    const inquiry = topic ? { inquiry: topic } : {};
    if (wantsCommitment) {
      const source = index[lang].docs.find((d) => d.id === (topic === "hall" ? "hall-request" : "weddings"));
      return reply("inquiry", `${say[lang].commit} ${source.text}`, { ...inquiry, sources: [link(lang, source)] });
    }
    if (!best || best.score < MIN_SCORE || best.coverage < MIN_COVERAGE) return reply("unknown", say[lang].unknown);

    let text = best.text, wording = "quoted";
    if (useModel) {
      try {
        const draft = await write({ question: message, passages: hits, lang });
        if (draft === "UNKNOWN") return reply("unknown", say[lang].unknown);
        if (isGrounded(draft, hits)) { text = draft; wording = "model"; }
      } catch { /* The model is down or over its daily limit: keep the approved text. */ }
    }
    return reply("answer", text, { ...inquiry, wording, sources: (wording === "model" ? hits : [best]).map((h) => link(lang, h)) });
  };
}
