// One question in, one answer out: fixed safety rules, then the model, then keyword search if there is no model.
import { classify, detectLanguage } from "./guard.js";
import { buildIndex, search } from "./search.js";
import { check, modelReady, understand } from "./model.js";

const MIN_SCORE = 2.2;      // below this, the best match is too weak to answer from
const MIN_COVERAGE = 0.34;  // at least a third of the question's words must appear in the content

export function createAssistant(content, { useModel = modelReady(), read = understand } = {}) {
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

    const cite = (id) => link(lang, index[lang].docs.find((d) => d.id === id));
    const askOffice = (id) => reply("inquiry", `${say[lang].commit} ${index[lang].docs.find((d) => d.id === id).text}`, { inquiry: id === "weddings" ? "weddings" : "hall", sources: [cite(id)] });
    const answerFrom = (ids, text, wording) => {
      const page = entries.find((e) => e.id === ids[0]).page;
      return reply("answer", text, { wording, sources: ids.map(cite), ...(["hall", "weddings"].includes(page) && ids[0] !== "baptisms" ? { inquiry: page } : {}) });
    };
    if (wantsCommitment) return askOffice(topic === "hall" ? "hall-request" : "weddings");

    if (useModel) {
      try {
        const found = check(await read({ question: message, entries, lang }), entries, lang);
        // The model may choose a safety reply, but it never writes one.
        if (found?.kind === "inquiry") return askOffice(found.used[0].id);
        if (found?.kind === "answer") return answerFrom(found.used.map((e) => e.id), found.text ?? found.used[0][lang][1], found.text ? "model" : "quoted");
        if (found) return reply(found.kind, say[lang][found.kind]);
      } catch { /* The model is down or over its daily limit: use keyword search below. */ }
    }

    const hits = search(index[lang], message);
    const best = topic ? hits.find((h) => h.page === topic) ?? hits[0] : hits[0];
    if (!best || best.score < MIN_SCORE || best.coverage < MIN_COVERAGE) return reply("unknown", say[lang].unknown);
    return answerFrom([best.id], best.text, "quoted");
  };
}
