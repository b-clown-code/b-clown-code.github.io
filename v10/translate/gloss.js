// Latin / Ancient Greek -> English-ish gist, dictionary + morphology only. No dependencies.
// gloss(text, lang, lex) -> {gist, words:[{form,lemma,pos,tag,senses,known}], flags:[...]}
import { latkey, gkey, nfcLower, display, strip } from "./lexcore.js";

const FL0 = {
  secundum: "according to", sine: "without", unum: "one", unus: "one", una: "one", uno: "one", unius: "of one", aliquid: "something", aliquis: "someone", christus: "Christ", christi: "Christ", christo: "Christ", christum: "Christ",
  ii: "they", iis: "to them", eo: "by it", quibus: "to whom", quos: "whom", quas: "whom", quorum: "of whom", quarum: "of whom", quo_: "", ualde_: "", ibi_: "", quasi_: "",
  illo: "that", illis: "those", hoc: "this", hac_: "", ullus: "any", ulla: "any", ullum: "any", ullo: "any", ullius: "any", ulli: "any", sane: "certainly", fere: "almost", nempe: "surely",
  experti: "having tried", expertus: "having tried", expertum: "having tried", sit: "may be", sint: "may be", sim: "may be", sis: "may be", essem: "would be", esset: "would be", essent: "would be",
  aere: "air", aer: "air", aeris: "of air", aerem: "air", mari: "sea", mare: "sea", maris: "of sea", maria: "seas", quidam: "a certain", quaedam: "a certain", quoddam: "a certain", sed_: "",
  tantum: "only", etiam: "also", rursus: "again", denique: "finally", quoque: "also", praeterea: "besides", scilicet: "of course", utique: "certainly", nimirum: "doubtless", ergo: "therefore",  // Latin function words, keyed by latkey (u/i-normalised)
  et: "and", sed: "but", non: "not", ne: "not", nec: "nor", neque: "nor", aut: "or", uel: "or", atque: "and", ac: "and", quod: "that", quia: "because",
  quoniam: "since", ut: "so that", cum: "with/when", si: "if", nisi: "unless", quam: "than", autem: "however", enim: "for", igitur: "therefore", ergo: "therefore",
  tamen: "yet", etiam: "also", quoque: "also", tum: "then", tunc: "then", nunc: "now", iam: "already", semper: "always", saepe: "often", numquam: "never",
  ubi: "where", unde: "from where", cur: "why", quomodo: "how", quando: "when", quot: "how many", quantum: "how much", quis: "who", quid: "what", quem: "whom",
  cuius: "whose", cui: "to whom", qui: "who", quae: "which", quo: "by which", qua: "by which", ego: "I", me: "me", mihi: "to me", mei: "of me", tu: "you", te: "you",
  tibi: "to you", tui: "of you", nos: "we", uos: "you (pl.)", nobis: "to us", uobis: "to you (pl.)", nostri: "of us", is: "he", ea: "she", id: "it", eum: "him", eam: "her",
  eius: "his/her", eos: "them", eas: "them", ea_: "them", eorum: "their", earum: "their", ei: "to him", eis: "to them", hic: "this", haec: "this", hoc: "this", hunc: "this",
  hanc: "this", huius: "of this", huic: "to this", his: "these", hi: "these", hae: "these", hac: "this", has: "these", hos: "these", hoc_: "this", ille_: "that", hisce: "these", horum: "of these", ille: "that", illa: "that", illud: "that", illum: "that",
  illam: "that", illius: "of that", illi: "that", illos: "those", illas: "those", illorum: "of those", ipse: "himself", ipsa: "herself", ipsum: "itself", ipsi: "themselves",
  idem: "the same", eadem: "the same", se: "oneself", sibi: "to oneself", sui: "of oneself", suus: "his own", sua: "his own", suum: "his own", suos: "their own", suas: "their own",
  meus: "my", mea: "my", meum: "my", meos: "my", tuus: "your", tua: "your", tuum: "your", noster: "our", nostra: "our", nostrum: "our", nostros: "our", uester: "your (pl.)",
  in: "in", ad: "to", ex: "from", e: "from", de: "about", ab: "from", a: "from", pro: "for", per: "through", ante: "before", post: "after", contra: "against", inter: "between",
  sub: "under", super: "above", sine: "without", apud: "among", propter: "because of", ob: "on account of", trans: "across", circum: "around", praeter: "beyond", usque: "until",
  omnis: "every", omnes: "all", omnia: "all", omnium: "of all", omnibus: "to all", nihil: "nothing", nemo: "nobody", nullus: "no", nulla: "no", nullum: "no", nonne: "surely",
  num: "whether", an: "or", utrum: "whether", quamquam: "although", quamuis: "although", dum: "while", donec: "until", antequam: "before", postquam: "after", itaque: "and so",
  ita: "thus", sic: "thus", tam: "so", ibi: "there", hic_: "here", hinc: "from here", ibidem: "there", ubique: "everywhere", forte: "perhaps", fortasse: "perhaps", saltem: "at least",
  uero: "indeed", nam: "for", namque: "for", sicut: "just as", uelut: "as", quasi: "as if", quidem: "indeed", modo: "only", solum: "only", tantum: "only", magis: "more", minus: "less",
  maxime: "most", ualde: "very", bene: "well", male: "badly", mox: "soon", heri: "yesterday", cras: "tomorrow", hodie: "today", multum: "much", satis: "enough",
};
const FG0 = {
εστι: "is", εστιν: "is", εισι: "are", εισιν: "are", ησαν: "were",
  ειναι: "to be", εσται: "will be", ειη: "may be", ειεν: "may be", η_: "", εαυτου: "of himself", εαυτον: "himself", αλλοσ: "other", αλλα_: "", αλλη: "other", αλλον: "other", αλλων: "of others", αλλουσ: "others",
  πωσ: "somehow", ουτωσι: "thus", ουτω: "thus", ανευ: "without",
  σπουδαιοσ: "serious", σπουδαιον: "serious", σπουδαια: "serious", φημι: "say", φησι: "says", φησιν: "says", εφη: "said", ελεγε: "said", ελεγεν: "said", δοκει: "seems", δει: "it is necessary", χρη: "it is necessary",  // Greek function words keyed by accent-stripped, final-sigma-folded form
  και: "and", δε: "and/but", γαρ: "for", ουκ: "not", ουχ: "not", ου: "not", μη: "not", αλλα: "but", ουδε: "nor", μηδε: "nor", οτι: "that/because", εν: "in", εις: "into", ες: "into",
  εκ: "from", εξ: "from", προς: "to", περι: "about", δια: "through", επι: "on", μετα: "with/after", κατα: "down/against", απο: "from", υπο: "by/under", υπερ: "for/over",
  συν: "with", παρα: "beside/from", αντι: "instead of", προ: "before", ινα: "so that", ει: "if", εαν: "if", ως: "as/that", ωστε: "so that", οτε: "when", οταν: "whenever",
  επει: "since", εωσ: "until", ουν: "therefore", μεν: "indeed", αν: "(would)", γε: "indeed", τε: "and", τισ: "who", τι: "what", ποσ: "how", πω: "how", που: "where", ποτε: "when",
  ποθεν: "from where", αρα: "(question)", εγω: "I", εμε: "me", εμοι: "to me", εμου: "of me", μου: "my", με: "me", μοι: "to me", συ: "you", σε: "you", σοι: "to you", σου: "your",
  ημεισ: "we", ημασ: "us", ημιν: "to us", ημων: "of us", υμεισ: "you (pl.)", υμασ: "you (pl.)", υμιν: "to you (pl.)", υμων: "of you (pl.)", αυτοσ: "he/self", αυτου: "of him",
  αυτω: "to him", αυτον: "him", αυτη: "she", αυτησ: "of her", αυτην: "her", αυτο: "it", αυτοι: "they", αυτων: "of them", αυτουσ: "them", αυτοισ: "to them", ουτοσ: "this", ουτοι: "these",
  τουτο: "this", ταυτα: "these", τουτου: "of this", τουτον: "this", αυτη_: "this", εκεινοσ: "that", εκεινο: "that", εκεινη: "that", οσ: "who/which", ο: "the", η: "the", το: "the",
  του: "of the", την: "the", τον: "the", τησ: "of the", τω: "to the", τη: "to the", τοισ: "to the", ταισ: "to the", τα: "the", τασ: "the", τουσ: "the", των: "of the", οι: "the", αι: "the",
  ουδεισ: "nobody", ουδεν: "nothing", μηδεισ: "nobody", μηδεν: "nothing", ουδεποτε: "never", ποτε_: "ever", παντεσ: "all", παντα: "all", πασ: "every", πασα: "every", παν: "every",
  νυν: "now", τοτε: "then", ετι: "still", παλιν: "again", αει: "always", μαλλον: "more", μαλιστα: "most", ευ: "well", εκει: "there", ενθαδε: "here", ωσπερ: "just as", ουτωσ: "thus",
  μονον: "only", καιπερ: "although", επειδη: "since", ηδη: "already", ταχα: "perhaps", ισωσ: "perhaps", πολλακισ: "often", οπωσ: "how/so that", δη: "indeed", δηθεν: "indeed",
};
const FL = Object.fromEntries(Object.entries(FL0).filter(([k]) => !k.endsWith("_")));
const FG = Object.fromEntries(Object.entries(FG0).filter(([k]) => !k.endsWith("_")).map(([k, v]) => [gkey(k), v]));
const FGX = { "ὧν": "of whom", "ᾧ": "to whom", "ὅν": "whom", "ἅ": "which", "οἷς": "to whom", "ὅ": "which", "ὅς": "who", "ἥν": "which", "οὗ": "of which", "ἕν": "one", "ἄλλα": "other things", "τις": "someone", "τι": "something", "δεῖ": "it is necessary", "χρή": "it is necessary", "ὅπερ": "which", "ὅσα": "as many as", "μέντοι": "however", "κἄν": "even if", "ἤτοι": "either", "ἄρα": "then", "καθάπερ": "just as", "διό": "therefore", "τούτων": "of these", "τούτοις": "to these", "τούτῳ": "to this", "τούτου": "of this", "πάντων": "of all", "πᾶσιν": "to all", "ἡμᾶς": "us", "ᾖ": "may be", "εἴη": "may be", "ἄν": "(would)", "ἔστι": "is", "ἐστίν": "is", "ἐστί": "is", "ὦ": "O", "ἤ": "or", "ἦν": "was", "ὤν": "being", "ὄν": "being" };
const GRC_OR = "ἤ";  // accented eta with acute means 'or' (vs article ἡ); handled below

const NEG_L = new Set(["non", "ne", "nec", "neque", "nihil", "nemo", "numquam", "nullus", "nulla", "nullum", "haud", "nusquam", "neu", "neve", "nonne"]);
const NEG_G = new Set(["ουκ", "ουχ", "ου", "μη", "ουδε", "μηδε", "ουδεισ", "ουδεν", "μηδεισ", "μηδεν", "ουδεποτε", "ουκετι", "μηκετι", "ουδαμωσ", "μηδαμωσ"]);
const NUM_L = new Set(["unus", "duo", "tres", "quattuor", "quinque", "sex", "septem", "octo", "novem", "decem", "viginti", "triginta", "centum", "mille", "ducenti", "primus", "secundus", "tertius"]);
const NUM_G = new Set(["εισ", "δυο", "τρεισ", "τεσσαρεσ", "τεττρεσ", "πεντε", "εξ", "επτα", "οκτω", "εννεα", "δεκα", "εικοσι", "τριακοντα", "εκατον", "χιλιοι", "πρωτοσ", "δευτεροσ", "τριτοσ"]);

// ---- English morphology (for verb / noun glosses)
const IRR_PAST = { drive: "drove", throw: "threw", ride: "rode", show: "showed", bear: "bore", swear: "swore", steal: "stole", weep: "wept", seek: "sought", hide: "hid", forget: "forgot", forgive: "forgave", break: "broke", understand: "understood", be: "was", have: "had", go: "went", do: "did", say: "said", see: "saw", come: "came", give: "gave", take: "took", make: "made", know: "knew", send: "sent", find: "found", think: "thought",
  buy: "bought", sell: "sold", eat: "ate", speak: "spoke", lead: "led", leave: "left", hold: "held", bring: "brought", begin: "began", fight: "fought", write: "wrote", tell: "told", run: "ran", stand: "stood",
  sit: "sat", hear: "heard", get: "got", put: "put", let: "let", set: "set", win: "won", lose: "lost", keep: "kept", feel: "felt", grow: "grew", fall: "fell", drink: "drank", sleep: "slept", choose: "chose",
  teach: "taught", catch: "caught", build: "built", die: "died", lie: "lay", rise: "rose", flee: "fled", pay: "paid", meet: "met", read: "read", cut: "cut" };
const IRR_PL = { man: "men", woman: "women", child: "children", foot: "feet", tooth: "teeth", ox: "oxen", mouse: "mice", life: "lives", wife: "wives", leaf: "leaves", people: "people", sheep: "sheep", fish: "fish" };
const vowel = (c) => "aeiou".includes(c);
function third(v) {
  const w = v.split(" ");
  const h = w[0];
  const r = h === "have" ? "has" : h === "be" ? "is" : h === "do" ? "does" : h === "go" ? "goes" : /(s|x|z|ch|sh)$/.test(h) ? h + "es" : /[^aeiou]y$/.test(h) ? h.slice(0, -1) + "ies" : h + "s";
  return [r, ...w.slice(1)].join(" ");
}
function past(v) {
  const w = v.split(" "), h = w[0];
  let r = IRR_PAST[h];
  if (!r) r = /e$/.test(h) ? h + "d" : /[^aeiou]y$/.test(h) ? h.slice(0, -1) + "ied" : /[^aeiou][aeiou][bdgklmnprt]$/.test(h) && h.length <= 4 ? h + h.slice(-1) + "ed" : h + "ed";
  return [r, ...w.slice(1)].join(" ");
}
function ing(v) { const w = v.split(" "), h = w[0]; return [h === "be" ? "being" : /ie$/.test(h) ? h.slice(0, -2) + "ying" : /[^e]e$/.test(h) ? h.slice(0, -1) + "ing" : /[^aeiou][aeiou][bdgklmnprt]$/.test(h) && h.length <= 4 ? h + h.slice(-1) + "ing" : h + "ing", ...w.slice(1)].join(" "); }
const NOPL = new Set(["another", "such", "as", "this", "that", "all", "other", "many", "same", "such", "each", "every", "one", "two", "three", "much", "more", "great", "good", "bad", "alone", "whole", "first", "last", "any", "some"]);
const IRR_PP = { see: "seen", do: "done", give: "given", take: "taken", make: "made", know: "known", write: "written", eat: "eaten", speak: "spoken", choose: "chosen", begin: "begun", fall: "fallen", go: "gone", bring: "brought", say: "said", tell: "told", find: "found", send: "sent", leave: "left", hold: "held", think: "thought", buy: "bought", sell: "sold", lead: "led", win: "won", fight: "fought", teach: "taught", drink: "drunk", forgive: "forgiven", break: "broken", bear: "born", understand: "understood" };
const ppart = (v) => { const w = v.split(" "); return [IRR_PP[w[0]] || past(w[0]), ...w.slice(1)].join(" "); };
function plural(n) {
  if (NOPL.has(n) || NOPL.has(n.split(" ").pop()) || /^(thises|another)$/.test(n.split(" ").pop())) return n;
  if (IRR_PL[n]) return IRR_PL[n];
  const w = n.split(" "); const h = w[w.length - 1];
  const p = IRR_PL[h] || (/(s|x|z|ch|sh)$/.test(h) ? h + "es" : /[^aeiou]y$/.test(h) ? h.slice(0, -1) + "ies" : h + "s");
  return [...w.slice(0, -1), p].join(" ");
}
const BE = { pres: { "1sg": "am", "2sg": "are", "3sg": "is", "1pl": "are", "2pl": "are", "3pl": "are" }, past: { "1sg": "was", "2sg": "were", "3sg": "was", "1pl": "were", "2pl": "were", "3pl": "were" } };
const PRON = { "1sg": "I", "2sg": "you", "3sg": "he/it", "1pl": "we", "2pl": "you", "3pl": "they" };

// ---- tag parsing: 'pres.ind.act.3.sg' / 'nom.sg.m' / 'part.pres.act.nom.sg.m'
const CASES = ["nom", "gen", "dat", "acc", "abl", "voc", "loc"];
function parseTag(tag) {
  const out = { case: null, num: null, g: null, tense: null, mood: null, voice: null, person: null, part: false, raw: tag || "" };
  const first = (tag || "").split("|")[0];
  for (const t0 of first.split(".")) {
    const t = ["nom", "gen", "dat", "acc", "abl", "voc", "loc"].find((c) => t0.split("/").includes(c)) || (["masc", "fem", "neut", "m", "f", "n"].find((c) => t0.split("/").includes(c)) || t0.split("/")[0]);
    if (t === "part") out.part = true;
    else if (CASES.includes(t)) out.case = out.case || t;
    else if (t === "sg" || t === "pl") out.num = t;
    else if (["m", "f", "n", "masc", "fem", "neut"].includes(t)) out.g = t[0];
    else if (["pres", "impf", "imperf", "fut", "perf", "plup", "aor", "futperf", "futp"].includes(t)) out.tense = t;
    else if (["ind", "subj", "sub", "imp", "imperat", "inf", "opt", "ppl"].includes(t)) out.mood = t;
    else if (["act", "pas", "pass", "mp", "mid"].includes(t)) out.voice = t;
    else if (["1", "2", "3"].includes(t)) out.person = t;
  }
  return out;
}

const MODALS = { should: "had to", must: "had to", can: "could", "be able": "was able", ought: "ought to", may: "might" };
function verbEnglish(base, tg, hasSubj, lemmaKey, neg) {
  const pn = tg.person && tg.num ? tg.person + tg.num : "3sg";
  const pro = hasSubj ? "" : (PRON[pn] || "") + " ";
  const isBe = lemmaKey === "sum" || lemmaKey === "εἰμί";
  if (isBe) base = "be";
  const modal = MODALS[base.split(" ")[0] === "be" ? base : base] ? base : null;
  if (neg && (tg.mood === "subj" || tg.mood === "sub" || tg.mood === "imp" || tg.mood === "imperat")) return (tg.person === "2" || !tg.person ? "" : pro) + (tg.person === "2" || !tg.person ? "do not " : "let not ") + base;
  if (tg.mood === "inf") return "to " + base;
  if (modal && !tg.part) {
    const t0 = tg.tense || "pres";
    if (["impf", "imperf", "perf", "aor", "plup"].includes(t0)) return pro + MODALS[modal];
    if (t0 === "fut") return pro + "will " + base;
    return pro + base;
  }
  if (tg.part) {
    if (tg.voice && /^(pas|pass)/.test(tg.voice)) return ppart(base);
    if (tg.tense === "perf" || tg.tense === "aor") return past(base);
    return ing(base);
  }
  const tense = tg.tense || "pres";
  const pastish = ["impf", "imperf", "perf", "aor", "plup"].includes(tense);
  const passive = tg.voice && /^(pas|pass)/.test(tg.voice);
  let core;
  if (tg.mood === "subj" || tg.mood === "sub" || tg.mood === "opt") core = (pastish ? "would " : "may ") + base;
  else if (isBe) core = tense === "fut" ? "will be" : pastish ? BE.past[pn] : BE.pres[pn];
  else if (tg.mood === "imp" || tg.mood === "imperat") core = base + "!";
  else if (tense === "fut") core = "will " + base;
  else if (tense === "plup") core = "had " + ppart(base);
  else if (pastish) core = past(base);
  else core = pn === "3sg" ? third(base) : base;
  if (passive && !isBe) {
    const be = tense === "fut" ? "will be" : pastish ? BE.past[pn] : BE.pres[pn];
    core = `${be} ${ppart(base)}`;
  }
  return (tg.mood === "imp" || tg.mood === "imperat" ? "" : pro) + core;
}

// ---- proper names
const G2L = { α: "a", β: "b", γ: "g", δ: "d", ε: "e", ζ: "z", η: "e", θ: "th", ι: "i", κ: "k", λ: "l", μ: "m", ν: "n", ξ: "x", ο: "o", π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "u", φ: "ph", χ: "ch", ψ: "ps", ω: "o" };
function translitGrc(w) {
  const d = w.normalize("NFD").toLowerCase();
  let rough = /^[\u03b1-\u03c9][\u0300-\u0313\u0315-\u036f]*\u0314/.test(d) || /^ρ/.test(d);
  const b = [...d.replace(/[\u0300-\u036f]/g, "")].map((c) => G2L[c] ?? c);
  let o = b.join("").replace(/ng(?=[kxc])/g, "n").replace(/gg/g, "ng").replace(/ou/g, "ou").replace(/aui/g, "aui");
  o = o.replace(/([aeo])u/g, (m, v) => (v === "e" ? "eu" : v + "u"));
  if (rough) o = /^r/.test(o) ? "rh" + o.slice(1) : "h" + o;
  return o.charAt(0).toUpperCase() + o.slice(1);
}
function nameMap(lex, lang) {
  if (lex._names) return lex._names;
  const m = new Map(), kf = lang === "lat" ? latkey : gkey;
  for (const [en, p] of Object.entries((lex.ov.cfg && lex.ov.cfg.names) || {})) for (const c of ["nom", "acc", "gen", "dat", "abl"]) if (p[c]) { const k = kf(p[c]); if (!m.has(k)) m.set(k, en.charAt(0).toUpperCase() + en.slice(1)); }
  return (lex._names = m);
}
function nameGloss(tok, lang, lex, sentStart) {
  if (!/^[A-ZΑ-Ω\u1f08-\u1f0f\u1f18-\u1f1d\u1f28-\u1f2f\u1f38-\u1f3f\u1f48-\u1f4d\u1f68-\u1f6f\u1f59\u1f5b\u1f5d\u1f5f\u1fb8-\u1fbc\u1fc8-\u1fcc\u1fd8\u1fd9\u1fe8-\u1fec]/.test(tok.normalize("NFC")) && !/^[A-Z]/.test(tok)) return null;
  const nm = nameMap(lex, lang), kf = lang === "lat" ? latkey : gkey;
  const k = kf(tok);
  if (nm.has(k)) return nm.get(k);
  if (lang === "grc") { const v = k.replace(/ες$|εσ$/, "ησ"); if (nm.has(v)) return nm.get(v); if (nm.has(k.replace(/ε$/, "οσ"))) return nm.get(k.replace(/ε$/, "οσ")); }
  return null;
}

// ---- analysis
function elide(w) { return w.replace(/['’ʼ᾽]$/, ""); }
const ELIS = { "ἆρ": "ἆρα", "ἀρ": "ἆρα", "ὅτ": "ὅτε", "ὧδ": "ὧδε", "τοῦτ": "τοῦτο", "ταῦτ": "ταῦτα", "μηδ_": "", "δ": "δέ", "ἀλλ": "ἀλλά", "τ": "τε", "ἐπ": "ἐπί", "ἀπ": "ἀπό", "ὑπ": "ὑπό", "κατ": "κατά", "μετ": "μετά", "ἀφ": "ἀπό", "ἐφ": "ἐπί", "μεθ": "μετά", "καθ": "κατά", "ὑφ": "ὑπό", "παρ": "παρά", "ἀντ": "ἀντί", "οὐδ": "οὐδέ", "μηδ": "μηδέ", "ἔτ": "ἔτι", "γ": "γε" };

// ---- Tier 1 sense cleanups & high-frequency missing forms
const LAT_SENSE_FIX = {
  sum: ["be", "exist"],
  facio: ["make", "do", "perform"],
  creo: ["create", "make", "bring into being"],
  contineo: ["contain", "hold together", "maintain"],
  perago: ["complete", "carry out", "finish"],
  permitto: ["permit", "allow", "entrust"],
  propono: ["propose", "set forth", "intend"],
  ago: ["do", "act", "conduct", "drive"],
  credo: ["believe", "trust", "entrust"],
  salus: ["salvation", "safety", "health"],
  salvo: ["save", "preserve"],
  liber: ["book", "free"],
  prius: ["earlier", "former", "before"],
  neque: ["nor", "and not"],
  nam: ["for", "indeed"],
  qu: ["who", "which", "that"],
  i: ["he/she/it", "this/that", "they/them"],
  ips: ["self", "himself/herself/itself"],
  ist: ["that", "this"],
};
const GRC_SENSE_FIX = {
  "ὁ": ["the"],
  "εἰμί": ["be", "exist"],
  "αὐτός": ["self", "same", "he/she/it"],
};
const LAT_FALLBACK = {
  fio: ["fio", "V", "pres.ind.act.1.sg", ["become", "be made", "happen"]],
  fis: ["fio", "V", "pres.ind.act.2.sg", ["become", "be made", "happen"]],
  fit: ["fio", "V", "pres.ind.act.3.sg", ["become", "be made", "happen"]],
  fimus: ["fio", "V", "pres.ind.act.1.pl", ["become", "be made", "happen"]],
  fitis: ["fio", "V", "pres.ind.act.2.pl", ["become", "be made", "happen"]],
  fiunt: ["fio", "V", "pres.ind.act.3.pl", ["become", "be made", "happen"]],
  fiebam: ["fio", "V", "impf.ind.act.1.sg", ["become", "be made", "happen"]],
  fiebat: ["fio", "V", "impf.ind.act.3.sg", ["become", "be made", "happen"]],
  fiebant: ["fio", "V", "impf.ind.act.3.pl", ["become", "be made", "happen"]],
  fiam: ["fio", "V", "pres.subj.act.1.sg", ["become", "be made", "happen"]],
  fias: ["fio", "V", "pres.subj.act.2.sg", ["become", "be made", "happen"]],
  fiat: ["fio", "V", "pres.subj.act.3.sg", ["become", "be made", "happen"]],
  fiant: ["fio", "V", "pres.subj.act.3.pl", ["become", "be made", "happen"]],
  fierem: ["fio", "V", "impf.subj.act.1.sg", ["become", "be made", "happen"]],
  fieres: ["fio", "V", "impf.subj.act.2.sg", ["become", "be made", "happen"]],
  fieret: ["fio", "V", "impf.subj.act.3.sg", ["become", "be made", "happen"]],
  fieremus: ["fio", "V", "impf.subj.act.1.pl", ["become", "be made", "happen"]],
  fieretis: ["fio", "V", "impf.subj.act.2.pl", ["become", "be made", "happen"]],
  fierent: ["fio", "V", "impf.subj.act.3.pl", ["become", "be made", "happen"]],
  fieri: ["fio", "V", "pres.inf.act", ["become", "be made", "happen"]],
  fiet: ["fio", "V", "fut.ind.act.3.sg", ["become", "be made", "happen"]],
  fient: ["fio", "V", "fut.ind.act.3.pl", ["become", "be made", "happen"]],
  firmamentum: ["firmamentum", "N", "nom/acc.sg.n", ["firmament", "sky", "support"]],
  firmamenti: ["firmamentum", "N", "gen.sg.n", ["firmament", "sky", "support"]],
  firmamento: ["firmamentum", "N", "dat/abl.sg.n", ["firmament", "sky", "support"]],
  saluator: ["salvator", "N", "nom.sg.m", ["savior", "deliverer"]],
  saluatoris: ["salvator", "N", "gen.sg.m", ["savior", "deliverer"]],
  saluatori: ["salvator", "N", "dat.sg.m", ["savior", "deliverer"]],
  saluatorem: ["salvator", "N", "acc.sg.m", ["savior", "deliverer"]],
  saluatore: ["salvator", "N", "abl.sg.m", ["savior", "deliverer"]],
  saluatores: ["salvator", "N", "nom/acc.pl.m", ["savior", "deliverer"]],
  perditio: ["perditio", "N", "nom.sg.f", ["ruin", "destruction", "perdition"]],
  perditionis: ["perditio", "N", "gen.sg.f", ["ruin", "destruction", "perdition"]],
  perditioni: ["perditio", "N", "dat.sg.f", ["ruin", "destruction", "perdition"]],
  perditionem: ["perditio", "N", "acc.sg.f", ["ruin", "destruction", "perdition"]],
  perditione: ["perditio", "N", "abl.sg.f", ["ruin", "destruction", "perdition"]],
  sermo: ["sermo", "N", "nom.sg.m", ["speech", "word", "discourse"]],
  sermonis: ["sermo", "N", "gen.sg.m", ["speech", "word", "discourse"]],
  sermoni: ["sermo", "N", "dat.sg.m", ["speech", "word", "discourse"]],
  sermonem: ["sermo", "N", "acc.sg.m", ["speech", "word", "discourse"]],
  sermone: ["sermo", "N", "abl.sg.m", ["speech", "word", "discourse"]],
  sermones: ["sermo", "N", "nom/acc.pl.m", ["speech", "word", "discourse"]],
  adprobaui: ["approbo", "V", "perf.ind.act.1.sg", ["approve", "confirm"]],
  approbaui: ["approbo", "V", "perf.ind.act.1.sg", ["approve", "confirm"]],
  adprobauit: ["approbo", "V", "perf.ind.act.3.sg", ["approve", "confirm"]],
  approbauit: ["approbo", "V", "perf.ind.act.3.sg", ["approve", "confirm"]],
  conpelleretur: ["compello", "V", "impf.subj.pass.3.sg", ["compel", "force", "drive"]],
  compelleretur: ["compello", "V", "impf.subj.pass.3.sg", ["compel", "force", "drive"]],
  creatura: ["creatura", "N", "nom/abl.sg.f", ["creature", "creation"]],
  creaturae: ["creatura", "N", "gen/dat.sg.f", ["creature", "creation"]],
  creaturam: ["creatura", "N", "acc.sg.f", ["creature", "creation"]],
  creaturas: ["creatura", "N", "acc.pl.f", ["creature", "creation"]],
  peccatum: ["peccatum", "N", "nom/acc.sg.n", ["sin", "fault"]],
  peccati: ["peccatum", "N", "gen.sg.n", ["sin", "fault"]],
  peccato: ["peccatum", "N", "dat/abl.sg.n", ["sin", "fault"]],
  peccata: ["peccatum", "N", "nom/acc.pl.n", ["sin", "fault"]],
  ecclesia: ["ecclesia", "N", "nom/abl.sg.f", ["church", "assembly"]],
  ecclesiae: ["ecclesia", "N", "gen/dat.sg.f", ["church", "assembly"]],
  ecclesiam: ["ecclesia", "N", "acc.sg.f", ["church", "assembly"]],
};

async function analyse(word, lang, lex) {
  if (/^\d+$/.test(word)) return { form: word, lemma: word, pos: "NUM", tag: "", senses: [word], known: true, num: true };
  let entries = null, enc = null, surf = word;
  if (lang === "lat") {
    const k = latkey(word);
    entries = await lex.form(k);
    if (!entries) for (const e of ["que", "ne", "ve"]) if (k.length > e.length + 1 && k.endsWith(e)) { const b = await lex.form(k.slice(0, -e.length)); if (b) { entries = b; enc = e; break; } }
  } else {
    const ex = nfcLower(elide(word));
    const el = /['’ʼ᾽]$/.test(word) ? ELIS[ex] : null;
    const w2 = el || ex;
    const all = await lex.form(gkey(w2));
    if (all) { const hit = all.filter((e) => e[0] === w2); entries = hit.length ? hit : all; }
  }
  if (!entries) { const o = lex.ovForm(lang === "lat" ? latkey(word) : gkey(nfcLower(elide(word)))); if (o) entries = o; }
  if (!entries && lang === "lat") {
    const fb = LAT_FALLBACK[latkey(word)];
    if (fb) return { form: word, canon: word, lemma: fb[0], lkey: fb[0], pos: fb[1], tag: fb[2], senses: fb[3], known: true, enc: null, alt: [] };
  }
  if (!entries) return { form: word, lemma: "", pos: "?", tag: "", senses: [], known: false };
  const be = entries.find((x) => /^(sum|εἰμί)$/.test(x[1]) && x[2] === "V");
  const e = be || entries[0];
  const rec = await lex.lemma(e[1]);
  const cand = entries.slice(0, 3).map((x) => ({ lemma: x[1], pos: x[2], tag: x[3] }));
  const dispLemma = display(lang, e[1]);
  const lkey = e[1].replace(/#.*$/, "");
  const senseFix = lang === "lat" ? (LAT_SENSE_FIX[dispLemma] || LAT_SENSE_FIX[lkey]) : (GRC_SENSE_FIX[dispLemma] || GRC_SENSE_FIX[lkey]);
  const rawSenses = senseFix || lex.ovSenses(e[1]) || (rec && rec.s) || [];
  return { form: word, canon: lang === "grc" ? (/['’ʼ᾽]$/.test(word) ? (ELIS[nfcLower(elide(word))] || word) : word) : word, lemma: dispLemma, lkey, pos: e[2], tag: e[3], senses: rawSenses, known: true, enc, alt: cand.slice(1) };
}

const stripGk = (w) => gkey(w);
function funcEnglish(w, lang) {
  if (lang === "lat") { const k = latkey(w.form); return FL[k]; }
  const ex = nfcLower(w.canon || w.form);
  if (FGX[ex]) return FGX[ex];
  return FG[gkey(w.canon || w.form)];
}

const FLOVER = new Set(["σου", "μου", "με", "μοι", "σοι", "σε", "εμου", "εμοι", "εμε", "ουκ", "ου", "μη", "ο", "η", "ει","sine", "secundum", "eo", "unum", "unus", "una", "uno", "ii", "iis", "quibus", "quos", "quas", "quorum", "δεῖ", "χρή", "ἔστι", "ἐστίν", "ἐστί", "ᾖ", "εἴη", "ἥν", "ὅ", "ὅς","fere", "ne", "nec", "neque", "quo", "ei", "eo", "ea", "ex", "e", "a", "ab", "cum", "tum", "dum", "ut", "nam", "est_", "ubi", "qui", "quae", "quid", "si", "an", "sed", "et", "ita", "de", "in", "ad", "per", "pro", "sub", "ob"]);
const BLACKS = new Set(["sum", "ibo", "bing", "otheruise", "demonst", "nar", "ner", "pers", "reflex"]);
function toEnglish(w, lang, ctx) {
  // numbers
  if (w.num) return w.form;
  if (!w.known) return `⟨${w.form}⟩`;
  const lkey = w.lkey;
  const tg = parseTag(w.tag);
  const isFuncPos = ["PREP", "CONJ", "PART", "ART", "INTERJ"].includes(w.pos) || (w.pos === "PRON");
  let f = funcEnglish(w, lang);
  const verbBe = (lkey === "sum" || lkey === "εἰμί" || lkey === "eimi") && w.pos === "V";
  if (f !== undefined && w.pos === "V" && !verbBe && (FLOVER.has(lang === "lat" ? latkey(w.form) : gkey(w.form)) || FLOVER.has(nfcLower(w.form)))) return f;
  if (f !== undefined && !(w.pos === "V" && !verbBe) && !(["N", "ADJ"].includes(w.pos) && !["PRON", "ART"].includes(w.pos) && ctx.prefLexical)) {
    if (w.pos !== "V") return f;
  }
  const sense = ((w.senses || []).find((x) => !BLACKS.has(x)) || w.lemma);
  if (w.pos === "V" || verbBe) {
    if (!tg.mood && !tg.tense && !tg.part) return sense;
    const tg2 = ctx.neg ? parseTag((w.tag || "").split("|").find((a) => /sub|imp/.test(a)) || w.tag) : tg;
    return verbEnglish(sense, tg2, ctx.hasSubj, lkey, ctx.neg);
  }
  if (["N", "ADJ"].includes(w.pos)) {
    let s = sense;
    if (w.pos === "N" && tg.num === "pl" && /^[a-z ]+$/.test(s)) s = plural(s);
    if (w.pos === "N" || w.pos === "ADJ") {
      const cs = new Set((w.tag || "").split("|").flatMap((a) => a.split(".").flatMap((t) => t.split("/"))).filter((t) => CASES.includes(t)));
      if (!ctx.afterPrep && !cs.has("nom") && !cs.has("acc")) {
        if (cs.has("gen")) return "of " + s;
        if (cs.has("dat")) return "to " + s;
        if (cs.has("abl")) return "by/with " + s;
      }
    }
    return s;
  }
  if (f !== undefined) return f;
  return sense;
}

function reorder(items, lang) {
  // 1. adjective before agreeing noun (Latin/Greek often postposed)
  for (let i = 1; i < items.length; i++) {
    const a = items[i], b = items[i - 1];
    if (a.w.pos === "ADJ" && b.w.pos === "N" && a.tg.case && a.tg.case === b.tg.case && a.tg.num === b.tg.num && a.tg.case !== "gen" && !a.fn && !b.fn) { items[i - 1] = a; items[i] = b; }
  }
  // 2. genitive before noun: move after it ("regis filius" -> "son of king")
  for (let i = 0; i < items.length - 1; i++) {
    const a = items[i], b = items[i + 1];
    if (a.w.pos === "N" && a.tg.case === "gen" && b.w.pos === "N" && b.tg.case && b.tg.case !== "gen" && (i === 0 || items[i - 1].w.pos !== "N")) { items[i] = b; items[i + 1] = a; i++; }
  }
  // 3. verb placement per segment
  const isFinite = (it) => it.w.pos === "V" && it.tg.person && it.tg.mood !== "inf" && !it.tg.part;
  const segs = [];
  let cur = [];
  for (const it of items) { cur.push(it); if (it.punct) { segs.push(cur); cur = []; } }
  if (cur.length) segs.push(cur);
  const out = [];
  for (const seg of segs) {
    const vi = seg.findIndex(isFinite);
    if (vi >= 0) {
      const v = seg[vi];
      const noms = seg.map((it, i) => (it.tg.case === "nom" && ["N", "PRON", "ADJ"].includes(it.w.pos) && i !== vi ? i : -1)).filter((i) => i >= 0);
      seg.splice(vi, 1);
      let at;
      const isBeV = v.w.lkey === "sum" || v.w.lkey === "εἰμί";
      if (noms.length) {
        // end of the first contiguous nominative group (indices shift by one if verb preceded them)
        const adj = noms.map((i) => (i > vi ? i - 1 : i));
        let end = adj[0];
        while (adj.includes(end + 1) || (seg[end + 1] && seg[end + 1].tg.case === "nom" && seg[end + 1].w.pos !== "V")) end++;
        at = end + 1;
        v.eng = v.eng.replace(/^(I|you|he\/it|we|they) /, "");
      } else {
        at = 0;
        while (seg[at] && (seg[at].fn || ["CONJ", "ADV", "PART", "PREP"].includes(seg[at].w.pos) || ["wh", "neg"].includes(seg[at].kind))) { if (seg[at].w.pos === "PREP") break; at++; }
        void isBeV;
      }
      seg.splice(at, 0, v);
    }
    out.push(...seg);
  }
  return out;
}

export async function gloss(text, lang, lex) {
  const re = lang === "lat" ? /[A-Za-zÀ-ɏ]+|\d+|[^\sA-Za-z\d]/g : /[Ͱ-Ͽἀ-῿]+['’ʼ᾽]?|[A-Za-z]+|\d+|[^\sͰ-Ͽἀ-῿A-Za-z\d]/g;
  const toks = (text.match(re) || []);
  const words = [], items = [];
  let unknown = 0, nwords = 0;
  let prevPrep = false;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (/^[^\wͰ-Ͽἀ-῿]$/.test(t) && !/^\d+$/.test(t)) {
      const m = { "·": ",", "·": ",", "՞": "?", ";": lang === "grc" ? "?" : ";", "?": "?", ".": ".", ",": ",", "!": "!", ":": ":" };
      items.push({ w: { pos: "P" }, tg: {}, eng: m[t] ?? t, punct: /[.?;!:]/.test(m[t] ?? t), fn: true });
      continue;
    }
    nwords++;
    const sentStart = !items.length || items[items.length - 1].punct;
    const nmG = nameGloss(t, lang, lex, sentStart);
    let w = await analyse(t, lang, lex);
    if (nmG || (!w.known && /^[A-Z\u0391-\u03a9\u1f08-\u1fff]/.test(t.normalize("NFC")) && lang === "grc" && !sentStart) || (!w.known && /^[A-Z]/.test(t) && lang === "lat")) {
      const nm = nmG || (lang === "grc" ? translitGrc(t) : t);
      w = { form: t, lemma: nm, pos: "NAME", tag: "", senses: [nm], known: true, isName: true };
    }
    if (!w.known) unknown++;
    const tg = parseTag(w.tag);
    const hasSubj = false;
    // detect subject presence within the same segment for pronoun prefix: any nominative noun/pron nearby
    let j = i - 1, subj = false;
    // (approximation: looks at already-analysed words in this segment)
    for (let k = items.length - 1; k >= 0 && !items[k].punct; k--) if (items[k].tg.case === "nom" && ["N", "PRON", "ADJ"].includes(items[k].w.pos)) { subj = true; break; }
    let after = false;
    for (let k = i + 1; k < toks.length && k < i + 6 && !/^[.?;!]$/.test(toks[k]); k++) { /* look-ahead for nominative would need analyses; skipped */ }
    const prevI = items[items.length - 1];
    const afterNe = lang === "lat" && prevI && prevI.w.form && latkey(prevI.w.form) === "ne" && w.pos === "V" && /sub|imp/.test(w.tag || "");
    if (afterNe) prevI.eng = "";
    const eng = w.isName ? w.lemma : toEnglish(w, lang, { hasSubj: subj, afterPrep: prevPrep, neg: afterNe });
    const fn = funcEnglish(w, lang) !== undefined && w.pos !== "V";
    const kind = /^(who|what|whom|whose|where|when|why|how|which)/.test(eng) ? "wh" : /^(not|nor|never|nobody|nothing)$/.test(eng) ? "neg" : "";
    items.push({ w, tg, eng, fn, kind, enc: w.enc });
    prevPrep = w.pos === "PREP";
    words.push({ form: w.form, lemma: w.lemma, pos: w.pos, tag: w.tag, senses: w.senses, known: w.known });
    if (w.enc === "ne") items[items.length - 1].q = true;
  }
  // verbs whose subject (nominative) comes later in the segment: drop the pronoun prefix once reordering knows better (done in reorder)
  const ordered = reorder(items, lang);
  let gist = ordered.map((it) => it.eng).filter((x) => x !== "").join(" ").replace(/\s+([.,?!:;])/g, "$1").replace(/\bto to\b/g, "to").replace(/\s+/g, " ").trim();
  const ends = (items.length && items[items.length - 1].eng) || "";
  if (items.some((it) => it.q) || items.some((it) => it.eng === "(question)")) gist = gist.replace(/\(question\)\s*/, "") + (/[?]$/.test(gist) ? "" : "?");
  gist = gist.replace(/\(question\)\s*/g, "");
  if (gist) gist = gist.charAt(0).toUpperCase() + gist.slice(1);
  // flags
  const flags = [];
  const forms = words.map((w) => (lang === "lat" ? latkey(w.form) : gkey(w.form)));
  if (nwords && unknown / nwords > 0.3) flags.push(`high-unknown-ratio:${(unknown / nwords).toFixed(2)}`);
  else if (unknown) flags.push(`unknown-words:${unknown}/${nwords}`);
  if (forms.some((f) => (lang === "lat" ? NEG_L : NEG_G).has(f))) flags.push("negation");
  if (toks.some((t) => /^\d+$/.test(t)) || words.some((w) => (lang === "lat" ? NUM_L.has(w.lemma) : NUM_G.has(gkey(w.lemma))))) flags.push("numbers");
  if (/[?;]/.test(text) || items.some((it) => it.q)) flags.push("question");
  return { gist, words, flags, unknownRatio: nwords ? unknown / nwords : 0 };
}
