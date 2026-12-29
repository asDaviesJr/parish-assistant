// Turns content/approved.json into plain HTML pages in English and Spanish.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
const { church, pages, entries } = JSON.parse(readFileSync("content/approved.json"));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const T = {
  en: { skip: "Skip to content", notice: "This is a portfolio demo. St. Alder's is a made-up parish, and nothing you type reaches a real church.", other: "Español", hero: "There is a place for you here.", lede: "A neighborhood parish in Fernbrook that worships in English and Spanish.", next: "Next service", plan: "Plan a visit", ask: "Ask a question", doors: "Find your way in", spoken: "Quiet, spoken, in English", sung: "Choir and organ, in English", spanish: "Guitar and percussion, in Spanish", title: "Ask St. Alder's", intro: "An automated assistant. It answers only from this website. In an emergency, call 911.", close: "Close", label: "Your question", send: "Send", tries: ["When is the Spanish service?", "Can I rent the hall?", "How do I give?"], hello: "Hello. Ask me about services, giving, the hall or weddings.", inquiry: "Send an inquiry", iq: "Tell the office what you have in mind. A person will review it. This form does not book anything.", type: "What is it for?", hall: "Hall rental", wed: "Wedding", name: "Your name", contact: "Email or phone", date: "Date you have in mind", guests: "Number of guests", note: "Anything else? (optional)", fake: "This is a demo, so please use made-up details.", give: "Online giving (demo, takes no payment)", visit: "Call or write" },
  es: { skip: "Ir al contenido", notice: "Esta es una demostración de portafolio. St. Alder's es una parroquia inventada, y nada de lo que escriba llega a una iglesia real.", other: "English", hero: "Aquí hay un lugar para usted.", lede: "Una parroquia de barrio en Fernbrook que celebra en inglés y en español.", next: "Próximo servicio", plan: "Planee su visita", ask: "Haga una pregunta", doors: "Por dónde empezar", spoken: "Tranquilo, sin música, en inglés", sung: "Coro y órgano, en inglés", spanish: "Guitarra y percusión, en español", title: "Pregunte a St. Alder's", intro: "Un asistente automático. Responde solo con este sitio. En una emergencia, llame al 911.", close: "Cerrar", label: "Su pregunta", send: "Enviar", tries: ["¿A qué hora es la misa en español?", "¿Puedo alquilar el salón?", "¿Cómo puedo dar una ofrenda?"], hello: "Hola. Pregúnteme sobre servicios, ofrendas, el salón o bodas.", inquiry: "Enviar una solicitud", iq: "Cuéntele a la oficina lo que tiene en mente. Una persona lo revisará. Este formulario no reserva nada.", type: "¿Para qué es?", hall: "Alquiler del salón", wed: "Boda", name: "Su nombre", contact: "Correo o teléfono", date: "Fecha que tiene en mente", guests: "Número de invitados", note: "¿Algo más? (opcional)", fake: "Esta es una demostración, así que use datos inventados.", give: "Ofrenda en línea (demostración, no recibe pagos)", visit: "Llame o escriba" },
};

// An arched window drawn from a small grid of coloured panes.
function windowArt() {
  const colors = ["#f4c033", "#2f7a5c", "#cfe3ea", "#7b2d52", "#5fa88a", "#e88c5a", "#3f7f9c"];
  let panes = "";
  for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) {
    const x = c * 70, y = r * 70, fill = (n) => colors[(r * 3 + c * 5 + n + ((r * c) % 4)) % colors.length], flip = (r + c) % 2;
    panes += `<path fill="${fill(0)}" d="M${x} ${y}h70${flip ? "v70" : "l-70 70"}z"/><path fill="${fill(3)}" d="${flip ? `M${x} ${y}v70h70z` : `M${x + 70} ${y}v70h-70z`}"/>`;
  }
  const arch = "M10 620V220C10 95 105 12 210 12S410 95 410 220V620Z";
  return `<svg viewBox="0 0 420 620" aria-hidden="true"><defs><clipPath id="a"><path d="${arch}"/></clipPath></defs><g clip-path="url(#a)" stroke="#11352f" stroke-width="5">${panes}<circle cx="210" cy="210" r="92" fill="#f4c033" stroke-width="9"/><path d="M210 118V302M118 210H302" stroke-width="9"/><path d="M210 302V620" stroke-width="9"/></g><path d="${arch}" fill="none" stroke="#e4efeb" stroke-width="7"/></svg>`;
}

function layout({ lang, title, slug, body }) {
  const x = T[lang], alt = lang === "en" ? "es" : "en", path = slug ? `/${slug}` : "";
  const nav = Object.entries(pages).map(([id, p]) => `<a href="/${lang}/${id}"${id === slug ? ' aria-current="page"' : ""}>${esc(p[lang][0])}</a>`).join("");
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | ${esc(church.name)} (demo)</title><meta name="description" content="${esc(x.lede)}"><meta name="robots" content="noindex"><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/style.css"><link rel="alternate" hreflang="${alt}" href="/${alt}${path}"></head><body>
<a class="skip" href="#main">${x.skip}</a><div class="notice"><p class="wrap">${x.notice}</p></div>
<header class="top"><div class="wrap"><a class="brand" href="/${lang}">St. Alder's</a><nav aria-label="Main">${nav}<a href="/${alt}${path}" lang="${alt}">${x.other}</a></nav></div></header>
<main id="main">${body}</main>
<footer><div class="wrap"><p><strong>${esc(church.name)}</strong><br>${esc(church.address)}</p><p><strong>${x.visit}</strong><br>${church.phone}<br>${church.email}</p></div></footer>
<button class="btn ask" type="button">${x.ask}</button>
<dialog class="chat" aria-labelledby="chat-title"><header><div><h2 id="chat-title">${x.title}</h2><p>${x.intro}</p></div><button type="button">${x.close}</button></header><div class="log" role="log" aria-live="polite" tabindex="0" aria-label="${x.title}"><div><p>${x.hello}</p></div></div><div class="tries">${x.tries.map((q) => `<button type="button">${q}</button>`).join("")}</div><form><input id="q" maxlength="500" autocomplete="off" aria-label="${x.label}" placeholder="${x.label}"><button class="btn">${x.send}</button></form></dialog>
<script type="module" src="/js/app.js"></script></body></html>`;
}

rmSync("public", { recursive: true, force: true });
for (const d of ["public/js", "public/fonts", "public/en", "public/es"]) mkdirSync(d, { recursive: true });
for (const lang of ["en", "es"]) {
  const x = T[lang];
  const put = (slug, title, body) => writeFileSync(`public/${lang}${slug ? `/${slug}` : "/index"}.html`, layout({ lang, slug, title, body }));
  put("", x.hero, `<div class="hero"><div class="wrap"><div class="copy"><h1>${x.hero}</h1><p class="lede">${x.lede}</p><p class="next">${x.next}<strong data-next>8:30 AM</strong></p><div class="btns"><a class="btn" href="/${lang}/visit">${x.plan}</a></div></div>${windowArt()}</div></div>
<div class="times"><ol class="wrap"><li><b>8:30 AM</b>${x.spoken}</li><li><b>10:30 AM</b>${x.sung}</li><li><b>12:30 PM</b>${x.spanish}</li></ol></div>
<div class="wrap doors"><h2>${x.doors}</h2><ul>${Object.entries(pages).map(([id, p]) => `<li><a href="/${lang}/${id}"><strong>${esc(p[lang][0])}</strong><span>${esc(p[lang][2])}</span></a></li>`).join("")}</ul></div>`);
  for (const [id, p] of Object.entries(pages)) {
    const action = id === "giving" ? `<p><strong>${x.give}</strong></p>` : ["hall", "weddings"].includes(id) ? `<p><a class="btn" href="/${lang}/inquiry?type=${id}">${x.inquiry}</a></p>` : "";
    put(id, p[lang][0], `<div class="head"><div class="wrap"><h1>${esc(p[lang][1])}</h1><p>${esc(p[lang][2])}</p></div></div><div class="wrap entries">${entries.filter((e) => e.page === id).map((e) => `<section id="${e.id}"><h2>${esc(e[lang][0])}</h2><p>${esc(e[lang][1])}</p></section>`).join("")}${action}</div>`);
  }
  const field = (name, label, attrs) => `<label>${label}<input name="${name}" data-label="${label}" ${attrs}></label>`;
  put("inquiry", x.inquiry, `<div class="wrap panel"><h1>${x.inquiry}</h1><p>${x.iq} ${x.fake}</p><form id="inquiry" novalidate><label>${x.type}<select name="type" data-label="${x.type}"><option value="hall">${x.hall}</option><option value="weddings">${x.wed}</option></select></label>${field("name", x.name, 'maxlength="80"')}${field("contact", x.contact, 'maxlength="80"')}${field("date", x.date, 'type="date"')}${field("guests", x.guests, 'type="number" min="1" max="1000"')}<label>${x.note}<textarea name="note" rows="3" maxlength="500"></textarea></label><p class="error" id="problem" role="alert"></p><p><button class="btn">${x.send}</button></p></form></div>`);
}
const row = (...v) => `<tr>${v.map((c) => `<td>${c}</td>`).join("")}</tr>`;
writeFileSync("public/office.html", layout({ lang: "en", slug: "", title: "Sample office inbox", body: `<div class="wrap panel wide"><h1>Sample office inbox</h1><p>This is what church staff would review. The two people below are invented. Inquiries you send in this tab appear here too.</p><div class="tablewrap"><table><thead><tr><th>Type</th><th>Name</th><th>Contact</th><th>Date asked for</th><th>Guests</th><th>Status</th></tr></thead><tbody id="inbox">${row("Hall", "Example Person A", "a@example.com", "2027-05-15", 80, "Waiting for review")}${row("Wedding", "Example Person B", "b@example.com", "2027-10-09", 110, "Waiting for review")}</tbody></table></div></div>` }));
cpSync("web/style.css", "public/style.css"); cpSync("web/app.js", "public/js/app.js");
for (const f of ["guard", "inquiry"]) cpSync(`lib/${f}.js`, `public/js/${f}.js`);
cpSync("node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2", "public/fonts/bricolage.woff2");
cpSync("node_modules/@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2", "public/fonts/source.woff2");
writeFileSync("public/icon.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#11352f" d="M4 32V14a12 12 0 0 1 24 0v18z"/><circle cx="16" cy="14" r="6" fill="#f4c033"/></svg>`);
