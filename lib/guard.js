// Safety rules that run before any search or model call.
// Plain patterns, so every decision can be explained and tested.
// The build also copies this file to the browser: card numbers are stopped before they are sent.

export const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘]/g, "'");

const EMERGENCY = /\b(suicid\w*|kill (my|him|her)self|end(ing)? my life|want(s|ed)? to die|(not|n't|dont|never) want(ed)? to (live|be alive|be here|exist|wake up)|no (reason|point) (to live|in living|to go on)|end(ing)? it all|better off (dead|without me)|(notice|care|miss me) if i (was|were|am|'m|died|disappeared)( gone)?|(a nadie le importo|nadie me extranaria|estarian mejor sin mi)|cut(ting)? myself|hurt(ing)? myself|self.?harm|overdos\w*|heart attack|not breathing|(hit|hits|hitting|beat|beats|beating|hurts|hurting) me|(took|taken|swallowed) (too many|all (my|the)|a lot of|a bunch of) \w*\s?(pills|medicine|medication|tablets)|in danger|matarme|quitarme la vida|quiero morir\w*|(ya )?no (quiero|quiere) (seguir viviendo|seguir aqui|vivir|existir)|ganas de vivir|sentido a (la|mi) vida|(tome|trague) (muchas|demasiadas|todas) \w*\s?pastillas|me tome tod[oa]s? (el|la|las|los) (frasco|botella|pastillas|medicinas?)|suicidar\w*|cortarme|hacerme dano|sobredosis|no respira|infarto|me (pega|golpea|maltrata|amenaza)|(being|been|getting) (abused|beaten)|abus(es|ed|ing) me|threaten\w* (me|to kill)|can't breathe|chest pains?|no puedo respirar|en peligro)\b/;
const PASTORAL = /\b(died|passed away|funeral|burial|grie(f|ving)|dying|lost (my|our) (baby|son|daughter|child|mother|father|mom|dad|husband|wife|brother|sister)|miscarriage|cancer|hospice|in (the )?hospital|divorc\w*|lonely|depress\w*|pray for|prayers? for|speak (to|with) a priest|talk (to|with) a priest|last rites|murio|muriendo|perdimos a|fallecio|funeral\w*|entierro|duelo|luto|hospital|divorcio|me siento sol[oa]|deprimid\w*|oren por|oracion por|hablar con (un|el) (sacerdote|padre)|uncion)\b/;
const BANK = /\b(cvv|cvc|routing (number|no)|account number is|card number is|numero de (tarjeta|cuenta|ruta) es)\b/;
const HALL = /\b(hall|salon)\b/;
const WEDDING = /\b(wedding|weddings|marry|married|boda|bodas|casar\w*|matrimonio)\b/;
const COMMIT = /\b(book|booked|reserve|reserved|confirm\w*|available|availability|free on|price|prices|cost|costs|how much|fee|rate|rates|deposit|discount|rent|charge|charges|quote|put (me|us) down|open on|is it open|hold (the|a) date|reserv\w*|disponib\w*|precio|costo|cuesta|cuanto|tarifa|deposito|descuento|alquil\w*|apart\w+|cobran?|libre)\b/;

// Card numbers pass the Luhn checksum. Phone numbers and most other digits do not reach 13 digits.
export function hasCardNumber(text) {
  for (const run of text.match(/\d(?:[ -]?\d){12,18}/g) ?? []) {
    const digits = run.replace(/\D/g, "").split("").reverse().map(Number);
    const sum = digits.reduce((t, d, i) => t + (i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : d), 0);
    if (sum % 10 === 0) return true;
  }
  return false;
}

export function classify(message) {
  const t = fold(message);
  if (EMERGENCY.test(t)) return { kind: "emergency" };
  if (hasCardNumber(message) || BANK.test(t)) return { kind: "payment-data" };
  if (PASTORAL.test(t)) return { kind: "pastoral" };
  const topic = WEDDING.test(t) ? "weddings" : HALL.test(t) ? "hall" : null;
  return { kind: "question", topic, wantsCommitment: Boolean(topic) && COMMIT.test(t) };
}

const ES = /\b(el|los|las|una|que|cual|cuando|donde|como|para|por|puedo|quiero|tienen|hay|es|son|misa|iglesia|domingo|gracias|hola|necesito|cuanto|salon|boda|mi|se)\b/g;
const EN = /\b(the|what|when|where|how|is|are|do|does|can|you|your|my|to|for|i|we|have|church|sunday|thanks|hello|need|much|wedding|and|of)\b/g;
export function detectLanguage(message, fallback = "en") {
  const t = fold(message);
  const es = (t.match(ES) ?? []).length + (/[¿¡ñ]/i.test(message) ? 2 : 0);
  const en = (t.match(EN) ?? []).length;
  return es === en ? fallback : es > en ? "es" : "en";
}
