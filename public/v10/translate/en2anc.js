// English -> Latin / Ancient Greek question composer. Dictionary-driven, no translation model, no dependencies.
// compose(english, lang, lex) -> {text, tokens:[{src,out,lemma,note}], notes:[...]}
import { loadLexicon, vize, display } from "./lexcore.js";
export { loadLexicon };

// ---------------------------------------------------------------- English helpers
const IRR = Object.fromEntries(Object.entries({
  went: "go", gone: "go", saw: "see", seen: "see", knew: "know", known: "know", said: "say", told: "tell", came: "come", gave: "give", given: "give",
  took: "take", taken: "take", made: "make", ate: "eat", eaten: "eat", sent: "send", left: "leave", felt: "feel", thought: "think", bought: "buy",
  sold: "sell", found: "find", fought: "fight", won: "win", lost: "lose", held: "hold", kept: "keep", brought: "bring", taught: "teach", caught: "catch",
  wrote: "write", written: "write", ran: "run", grew: "grow", grown: "grow", fell: "fall", fallen: "fall", was: "be", were: "be", is: "be", am: "be",
  are: "be", been: "be", being: "be", has: "have", had: "have", does: "do", did: "do", done: "do", got: "get", stood: "stand", sat: "sit", heard: "hear",
  slept: "sleep", drank: "drink", drunk: "drink", began: "begin", begun: "begin", chose: "choose", chosen: "choose", spoke: "speak", spoken: "speak",
  led: "lead", met: "meet", paid: "pay", built: "build", died: "die", buried: "bury", betrayed: "betray", besieged: "besiege", fled: "flee", rose: "rise",
  flew: "fly", swam: "swim", bore: "bear", born: "bear", lay: "lie", broke: "break", broken: "break", forgave: "forgive", forgiven: "forgive", hid: "hide",
}).map(([k, v]) => [k, v]));
const PAST_FORMS = new Set(["went", "saw", "knew", "said", "told", "came", "gave", "took", "made", "ate", "sent", "left", "felt", "thought", "bought", "sold", "found",
  "fought", "won", "lost", "held", "kept", "brought", "taught", "caught", "wrote", "ran", "grew", "fell", "was", "were", "had", "did", "got", "stood", "sat", "heard", "slept",
  "drank", "began", "chose", "spoke", "led", "met", "paid", "built", "fled", "rose", "forgave", "hid", "broke", "died"]);
const IRR_PL = { children: "child", men: "man", women: "woman", feet: "foot", teeth: "tooth", oxen: "ox", mice: "mouse", lives: "life", wives: "wife", leaves: "leaf", wolves: "wolf", knives: "knife", cattle: "cow" };
const BE = new Set(["am", "is", "are", "was", "were", "be", "been", "being"]);
const DOAUX = new Set(["do", "does", "did"]);
const MODAL = { can: "can", could: "can", may: "can", might: "can", should: "should", must: "should", ought: "should", cannot: "can" };
const FUTAUX = new Set(["will", "shall", "would"]);
const DETS = new Set(["the", "a", "an", "some", "any", "no", "each", "every", "all", "both", "another"]);
const DEMS = { this: "this", that: "that", these: "this", those: "that" };
const WH1 = new Set(["who", "whom", "whose", "what", "which", "why", "how", "where", "when", "whence", "whether"]);
const WH2 = ["how many", "how much", "how long", "how often", "in what way", "what kind"];
const NEGW = new Set(["not", "n't"]);
const DROPW = new Set(["please", "just", "really", "actually", "do", "so", "then", "well", "ok", "okay", "tell", "me"]);

function enBases(w) {
  const out = [{ b: w, f: {} }];
  if (IRR_PL[w]) out.unshift({ b: IRR_PL[w], f: { pl: 1 } });
  if (IRR[w]) out.unshift({ b: IRR[w], f: PAST_FORMS.has(w) ? { past: 1 } : { pp: 1 } });
  const add = (b, f) => { if (b.length > 1) out.push({ b, f }); };
  if (/ies$/.test(w)) add(w.slice(0, -3) + "y", { s: 1 });
  if (/(ches|shes|sses|xes|zes|oes)$/.test(w)) add(w.slice(0, -2), { s: 1 });
  if (/s$/.test(w) && !/ss$/.test(w)) add(w.slice(0, -1), { s: 1 });
  if (/ing$/.test(w)) { add(w.slice(0, -3), { ing: 1 }); add(w.slice(0, -3) + "e", { ing: 1 }); if (/(.)\1ing$/.test(w)) add(w.slice(0, -4), { ing: 1 }); }
  if (/ied$/.test(w)) add(w.slice(0, -3) + "y", { past: 1 });
  if (/ed$/.test(w)) { add(w.slice(0, -2), { past: 1 }); add(w.slice(0, -1), { past: 1 }); if (/(.)\1ed$/.test(w)) add(w.slice(0, -3), { past: 1 }); }
  if (/(er|est)$/.test(w)) { add(w.replace(/(er|est)$/, ""), { cmp: 1 }); add(w.replace(/(er|est)$/, "") + "e", { cmp: 1 }); }
  if (/ier$|iest$/.test(w)) add(w.replace(/ier$|iest$/, "y"), { cmp: 1 });
  if (/ly$/.test(w)) add(w.slice(0, -2), { adv: 1 });
  return out;
}

// ---------------------------------------------------------------- token resolution (async: fetch candidate lemmas)
async function candsFor(word, lex) {
  const W = lex.ov.words;
  const bases = enBases(word);
  const ovC = (v) => [v, ...(v.alts || [])].map((e) => ({ l: e.l, p: e.p, rec: e, ov: true }));
  for (const { b, f } of bases) if (W[b]) return { base: b, feat: f, cands: ovC(W[b]) };   // curated entries win over the generic reverse index
  for (const { b, f } of bases) {
    const sh = await lex.en(b);
    if (!sh) continue;
    const out = [];
    for (const [l, p] of sh.slice(0, 4)) { const rec = await lex.lemma(l); if (rec) out.push({ l, p, rec }); }
    if (out.length) return { base: b, feat: f, cands: out };
  }
  return { base: word, feat: {}, cands: [] };
}

function tokenize(s) {
  s = s.replace(/[’‘]/g, "'")
    .replace(/\bcan't\b/gi, "can not").replace(/\bcannot\b/gi, "can not").replace(/\bwon't\b/gi, "will not").replace(/n't\b/gi, " not")
    .replace(/'re\b/gi, " are").replace(/'m\b/gi, " am").replace(/'ll\b/gi, " will").replace(/'ve\b/gi, " have").replace(/\blet's\b/gi, "let us")
    .replace(/\b(what|who|where|how|why|when|that|there|here|it|he|she)'s\b/gi, "$1 is").replace(/'d\b/gi, " would");
  const m = s.match(/[A-Za-z]+(?:'s)?|\d+|[?.!,;:]/g) || [];
  return m.map((w, i) => ({ w, lw: w.toLowerCase(), cap: /^[A-Z]/.test(w) && i > 0, first: i === 0 }));
}

// ---------------------------------------------------------------- classification
function classify(t, T, i, cfg, lex) {
  const lw = t.lw;
  if (/^[?.!,;:]$/.test(lw)) return (t.cls = "punct");
  if (/^\d+$/.test(lw) || cfg.nums[lw] !== undefined) return (t.cls = "num");
  if (lw.endsWith("'s") && lw.length > 2) { t.poss = true; t.lw = lw.slice(0, -2); t.w = t.w.slice(0, -2); }
  if (cfg.names[t.lw]) return (t.cls = "name");
  if (lw === "when" && i > 0 && T[i - 1].cls !== "punct" && T[i - 1].cls !== "conj") return (t.cls = "conj");
  if (lw === "of") return (t.cls = "prep");
  if (WH1.has(lw)) return (t.cls = "wh");
  if (BE.has(lw)) return (t.cls = "be");
  if (DOAUX.has(lw)) { t.aux = true; return (t.cls = "do"); }
  if (MODAL[lw]) return (t.cls = "modal");
  if (FUTAUX.has(lw)) return (t.cls = "fut");
  if (NEGW.has(lw) || lw === "never" && false) return (t.cls = "neg");
  if (DEMS[lw]) return (t.cls = "dem");
  if (DETS.has(lw)) return (t.cls = "det");
  if (cfg.poss && cfg.poss[lw] !== undefined || ["my", "your", "our", "his", "their", "its"].includes(lw)) return (t.cls = "poss");
  if (cfg.pron[lw]) return (t.cls = "pron");
  if (lw === "to") return (t.cls = "to");
  if (cfg.conj[lw] !== undefined && !["that", "so", "than"].includes(lw)) return (t.cls = "conj");
  if (lw === "that") return (t.cls = "dem");
  if (cfg.preps[lw] && !(lw === "like" && false)) return (t.cls = "prep");
  return (t.cls = "open");
}

const hasPos = (t, p) => (t.cands || []).some((c) => c.p === p);
const pick = (t, prefs) => { for (const p of prefs) { const c = (t.cands || []).find((x) => x.p === p); if (c) return c; } return null; };
const isVerbTok = (t) => t && (["be", "do", "modal", "fut"].includes(t.cls) || (t.cls === "open" && hasPos(t, "V")));
const nounish = (t) => t && ["name", "pron", "num", "dem", "poss", "det"].includes(t.cls) || (t && t.cls === "open" && (hasPos(t, "N") || hasPos(t, "ADJ")));

// ---------------------------------------------------------------- parsing
function parseNPItem(T, i, cfg) {
  const it = { mods: [], head: null, def: false, plural: false, gen: null, dem: null, poss: null, nums: [], kind: "noun", src: [] };
  let j = i;
  const run = [];
  for (; j < T.length; j++) {
    const t = T[j];
    if (t.cls === "punct") break;
    if (["det", "dem", "poss", "num", "name", "pron"].includes(t.cls)) { run.push(t); if (t.cls === "name" || t.cls === "pron") { j++; break; } continue; }
    if (t.cls === "open" && (hasPos(t, "N") || hasPos(t, "ADJ") || !t.cands.length)) {
      const prevHead = run.some((r) => r.cls === "open" && hasPos(r, "N") && !hasPos(r, "ADJ"));
      if (prevHead && hasPos(t, "V") && !t.feat.pl) break;     // noun followed by verb-capable word: verb starts
      if (!t.cands.length && !t.cap && run.length && prevHead) break;
      run.push(t);
      const nx = T[j + 1];
      const nxIsMod = nx && ((nx.cls === "open" && (hasPos(nx, "N") || hasPos(nx, "ADJ")) && !(hasPos(nx, "V") && !hasPos(nx, "ADJ") && hasPos(t, "N") && !hasPos(t, "ADJ"))) || nx.cls === "num");
      if (!nxIsMod && (hasPos(t, "N") || !t.cands.length)) { j++; break; }
      continue;
    }
    break;
  }
  if (!run.length) return null;
  // choose head: last open token with N, else name/pron, else last token
  let hi = -1;
  for (let k = run.length - 1; k >= 0; k--) { const t = run[k]; if (t.cls === "name" || t.cls === "pron" || (t.cls === "open" && (hasPos(t, "N") || !t.cands.length))) { hi = k; break; } }
  if (hi < 0) hi = run.length - 1;
  const head = run[hi];
  for (let k = 0; k < run.length; k++) {
    const t = run[k];
    if (k === hi) continue;
    if (t.cls === "det") { if (t.lw === "the") it.def = true; if (t.lw === "no") it.neg = true; if (["all", "every", "each", "both"].includes(t.lw)) it.quant = t.lw; }
    else if (t.cls === "dem") { it.dem = t; if (t.lw === "these" || t.lw === "those") it.plural = true; it.def = true; }
    else if (t.cls === "poss") it.poss = t;
    else if (t.cls === "num") it.nums.push(t);
    else if (t.cls === "open" || t.cls === "name") it.mods.push(t);
    it.src.push(t.w);
  }
  it.head = head; it.src.push(head.w);
  it.kind = head.cls === "name" ? "name" : head.cls === "pron" ? "pron" : head.cls === "open" && !hasPos(head, "N") && hasPos(head, "ADJ") ? "adj" : head.cls === "num" ? "num" : "noun";
  if (head.feat && (head.feat.pl || (head.feat.s && hasPos(head, "N")))) it.plural = true;
  if (head.cls === "name" && cfg.names[head.lw].n === "pl") it.plural = true;
  if (head.cls === "pron" && cfg.pron[head.lw].n === "pl") it.plural = true;
  if (it.nums.some((n) => !["one", "1"].includes(n.lw))) it.plural = true;
  if (head.poss) it.possessorOf = true;
  return { it, next: j };
}

function parseNP(T, i, cfg) {
  const first = parseNPItem(T, i, cfg);
  if (!first) return null;
  const np = { items: [first.it], conj: null };
  let j = first.next;
  const grab = () => {   // 'of X' / possessive
    const last = np.items[np.items.length - 1];
    if (T[j] && T[j].lw === "of" && T[j].cls === "prep") { const g = parseNP(T, j + 1, cfg); if (g) { last.gen = g.np; j = g.next; } }
  };
  grab();
  while (T[j] && T[j].cls === "conj" && ["and", "or"].includes(T[j].lw) && T[j + 1] && nounish(T[j + 1])) {
    const nxt = parseNPItem(T, j + 1, cfg);
    if (!nxt) break;
    np.conj = T[j].lw; np.items.push(nxt.it); j = nxt.next; grab();
  }
  if (np.items.length > 1) np.plural = true;
  // possessive 's on a noun: "god's temple" -> temple of god: swap
  return { np, next: j };
}

function parseClause(T, cfg) {
  const cl = { wh: null, tense: "pres", neg: false, subj: null, verb: null, vtok: null, modal: null, objs: [], pps: [], advs: [], pred: null, inf: null, yn: false, cop: false, whSubj: false, quant: null, unknown: [] };
  let i = 0;
  const skip = () => { while (T[i] && T[i].cls === "punct") i++; };
  skip();
  // wh phrase
  if (T[i] && T[i].cls === "wh") {
    let key = T[i].lw;
    const two = T[i + 1] ? key + " " + T[i + 1].lw : "";
    if (WH2.includes(two)) { key = two; i += 2; } else i++;
    cl.wh = { key, tok: T[i - 1] };
    if (["how many", "how much", "which", "what", "whose"].includes(key) && T[i] && nounish(T[i]) && !isVerbTok(T[i]) && T[i].cls !== "pron" && T[i].cls !== "det") {
      const r = parseNP(T, i, cfg);
      if (r) { cl.whNP = r.np; i = r.next; }
    }
  }
  const pre = [];
  const auxOk = (t) => t && ["be", "do", "modal", "fut"].includes(t.cls);
  if (auxOk(T[i]) && !(T[i].cls === "do" && !T.slice(i + 1).some((t) => isVerbTok(t) && t.cls === "open"))) {
    // inversion: yes/no question or wh + aux
    while (auxOk(T[i]) && pre.length < 2) { pre.push(T[i]); i++; if (!(T[i] && T[i].cls === "neg")) { /* keep going only for 2 aux */ } if (pre.length === 1 && !(["fut", "modal"].includes(pre[0].cls) && false)) break; }
    if (!cl.wh) cl.yn = true;
  } else if (T[i] && T[i].cls === "do") { /* main verb 'do' */ }
  // wh as subject?
  const whWord = cl.wh && cl.wh.key;
  const nextT = T[i];
  const whIsSubjCand = ["who", "what", "which", "whose", "whom"].includes(whWord) && !cl.whNP;
  if (whIsSubjCand && (!pre.length || (pre.length && pre[0].cls === "be" && true))) {
    if (!pre.length && nextT && (isVerbTok(nextT) || nextT.cls === "neg" || nextT.cls === "fut" || nextT.cls === "modal")) cl.whSubj = true;
    if (pre.length && pre[0].cls === "be") cl.whSubj = true;
  }
  // 'what/which + noun' as determiner: parse noun as subject/object later
  let tokAux = pre.slice();
  // subject NP
  let np = null;
  if (!cl.whSubj) { if (T[i] && T[i].cls !== "neg") { const r = parseNP(T, i, cfg); if (r && !(r.np.items[0].kind === "adj" && !pre.length && cl.wh === null && false)) { np = r.np; i = r.next; } } }
  cl.subj = np;
  // verb group
  const tail = [];
  while (T[i] && (["be", "do", "modal", "fut", "neg"].includes(T[i].cls) || (T[i].cls === "open" && !hasPos(T[i], "V") && hasPos(T[i], "ADV") && !hasPos(T[i], "N")))) { tail.push(T[i]); i++; }
  const aux = pre.concat(tail.filter((t) => ["be", "do", "modal", "fut"].includes(t.cls)));
  for (const t of tail) { if (t.cls === "neg") cl.neg = true; else if (t.cls === "open") cl.advs.push(t); }
  if (aux.some((a) => a.cls === "fut" && a.lw !== "would")) cl.tense = "fut";
  const hasModal = aux.find((a) => a.cls === "modal");
  const beTok = aux.find((a) => a.cls === "be");
  if (aux.some((a) => ["was", "were", "did", "had"].includes(a.lw))) cl.tense = "past";
  // main verb
  if (T[i] && T[i].cls === "open" && hasPos(T[i], "V") && !(beTok && !hasModal && !T[i].feat.ing && !T[i].feat.pp && !T[i].feat.past && hasPos(T[i], "ADJ") && !hasPos(T[i], "N") && false)) {
    const t = T[i];
    const adjLike = beTok && !t.feat.ing && !t.feat.past && !t.feat.pp && hasPos(t, "ADJ") && !hasPos(t, "N");
    if (!adjLike) {
      cl.vtok = t; i++;
      if (!beTok && (t.feat.past || t.feat.pp && PAST_FORMS.has(t.lw))) cl.tense = "past";
      if (hasModal) cl.modal = hasModal;
    }
  }
  if (!cl.vtok) {
    // copula / main-verb be/have/do
    const b = aux.find((a) => a.cls === "be") || (aux.length ? aux[aux.length - 1] : null);
    if (hasModal && !beTok) { cl.vtok = null; }
    if (beTok) { cl.cop = true; cl.vtok = beTok; }
    else if (hasModal) { cl.modal = hasModal; const d = tail.find((t) => t.cls === "do"); if (d) { cl.vtok = d; } }
    else if (b && b.cls === "do") { cl.vtok = b; b.cands = b.cands || []; }
    else if (T[i] && T[i].cls === "do") { cl.vtok = T[i]; i++; }
  }
  // 'have' etc. handled as open verbs. Complements
  while (i < T.length) {
    const t = T[i];
    if (!t) break;
    if (t.cls === "punct") { i++; continue; }
    if (t.cls === "neg") { cl.neg = true; i++; continue; }
    if (t.cls === "prep" && !(t.lw === "like" && false)) {
      const r = parseNP(T, i + 1, cfg);
      if (r) { cl.pps.push({ prep: t, np: r.np }); i = r.next; continue; }
      i++; continue;
    }
    if (t.cls === "to" && T[i + 1] && (isVerbTok(T[i + 1]))) { cl.inf = T[i + 1]; i += 2; continue; }
    if (t.cls === "to") { i++; const r = parseNP(T, i, cfg); if (r) { cl.pps.push({ prep: { lw: "to", w: "to", cls: "prep" }, np: r.np }); i = r.next; } continue; }
    if (t.cls === "open" && !hasPos(t, "N") && !hasPos(t, "ADJ") && (hasPos(t, "ADV") || !t.cands.length && !t.cap)) { (t.cands.length ? cl.advs : cl.unknown).push(t); i++; continue; }
    if (t.cls === "open" && hasPos(t, "V") && !hasPos(t, "N") && !hasPos(t, "ADJ") && !cl.vtok && !cl.modal) { cl.vtok = t; i++; continue; }
    if (t.cls === "open" && hasPos(t, "V") && cl.modal && !cl.vtok) { cl.vtok = t; i++; continue; }
    if (nounish(t)) {
      const r = parseNP(T, i, cfg);
      if (r) { if (cl.cop && !cl.pred) cl.pred = r.np; else cl.objs.push(r.np); i = r.next; continue; }
    }
    if (t.cls === "wh" || t.cls === "conj") break;
    if (t.cls === "open" && hasPos(t, "V")) { cl.advs.push(t); i++; continue; }
    cl.unknown.push(t); i++;
  }
  cl.rest = i;
  if (cl.whNP) { if (!cl.subj && (cl.vtok || cl.modal)) { cl.subj = cl.whNP; cl.whNPRole = "nom"; cl.whSubj = false; } else cl.whNPRole = "acc"; }
  if (cl.whSubj && cl.cop && !cl.pred && cl.objs.length) cl.pred = cl.objs.shift();
  // wh as complement of copula: "what is X" -> wh subject, X pred (done above). "where is X": wh adverb, subj X
  return cl;
}

// ---------------------------------------------------------------- rendering
const CASES = ["nom", "acc", "gen", "dat", "abl"];
function Fmt(lang, lex) {
  const cfg = lex.ov.cfg, W = lex.ov.words;
  const pieces = [];
  const emit = (out, src, lemma, note) => { if (out) pieces.push({ src: src || "", out, lemma: lemma || "", note: note || "" }); };
  const lemOf = (c) => display(lang, c.l);
  const form = (rec, keys, lemma) => { for (const k of keys) { const v = rec.f && rec.f[k]; if (v) return { v, miss: k !== keys[0] }; } return { v: lemma, miss: true }; };
  const gEn = (rec) => rec.g || (rec.p === "N" ? "m" : "m");

  function nounForm(cand, c, num) {
    const rec = cand.rec;
    if (!rec) return { v: display(lang, cand.l), note: "no forms" };
    const f = form(rec, [`${c}.${num}`, `nom.${num}`.replace("nom", c === "dat" || c === "abl" ? "acc" : "nom"), `${c}.${num === "pl" ? "sg" : "pl"}`, `nom.${num}`, "nom.sg"], display(lang, cand.l));
    return { v: f.v, note: f.miss ? `fallback form (${c}.${num} unavailable)` : "" };
  }
  function adjForm(cand, c, num, g) {
    const rec = cand.rec;
    const lemma = display(lang, cand.l);
    if (!rec || !rec.f || !Object.keys(rec.f).length) return { v: lemma, note: "no forms" };
    const f = form(rec, [`${c}.${num}.${g}`, `nom.${num}.${g}`, `${c}.${num}.m`, `nom.${num}.m`, `nom.sg.${g}`, `nom.sg.m`, `${c}.${num}`], lemma);
    return { v: f.v, note: f.miss ? "fallback form" : "" };
  }
  function translit(w) {
    if (lang === "lat") return w;
    const m = { ph: "φ", th: "θ", ch: "χ", ps: "ψ", ou: "ου", ai: "αι", ei: "ει", oi: "οι", a: "α", b: "β", c: "κ", d: "δ", e: "ε", f: "φ", g: "γ", h: "", i: "ι", j: "ι", k: "κ", l: "λ", m: "μ", n: "ν", o: "ο", p: "π", q: "κ", r: "ρ", s: "σ", t: "τ", u: "υ", v: "β", w: "ου", x: "ξ", y: "υ", z: "ζ" };
    let s = w.toLowerCase(), o = "";
    for (let i = 0; i < s.length;) { const d = s.slice(i, i + 2); if (m[d]) { o += m[d]; i += 2; } else { o += m[s[i]] ?? s[i]; i++; } }
    o = o.replace(/σ$/, "ς");
    return o.charAt(0).toUpperCase() + o.slice(1);
  }

  function renderItem(it, c, role) {
    const h = it.head;
    const num = it.plural ? "pl" : "sg";
    let g = "m";
    const out = [];
    if (it.kind === "name") {
      const n = cfg.names[h.lw];
      emit(n[c] || n.nom, h.w, h.w, "");
      return { g: n.g || "m", num: n.n || "sg", p: 3 };
    }
    if (it.kind === "pron") {
      const p = cfg.pron[h.lw];
      if (!(role === "subj" && c === "nom")) emit(p[c] || p.nom, h.w, h.lw, "");
      return { g: p.g || "m", num: p.n, p: p.p, dropped: role === "subj" };
    }
    if (it.kind === "num") { emit(cfg.nums[h.lw] ?? h.lw, h.w, "", ""); return { g, num: "pl", p: 3 }; }
    // noun / adj-as-pronoun
    const cand = pick(h, ["N", "ADJ"]) || (h.cands[0]);
    let nounG = "m", out2 = null;
    const pre = [], post = [];
    if (!cand) {
      // unknown word: proper-name style
      const nm = h.cap ? translit(h.w) : null;
      if (nm) { emit(nm, h.w, "", "unknown capitalised word kept as name"); return { g: "m", num, p: 3 }; }
      emit("", h.w, "", "unknown word skipped"); return { g, num, p: 3, skipped: true };
    }
    const rec = cand.rec || {};
    nounG = cand.rec && (cand.rec.g) || "m";
    if (it.kind === "adj") nounG = "m";
    // possessive 's  (god's temple) handled by caller via gen
    // determiners / dem
    const arts = lang === "grc" && cfg.art ? cfg.art[`${c}.${num}.${nounG}`] : null;
    if (it.dem) {
      const dc = W[DEMS[it.dem.lw]];
      if (dc) { const f = adjForm({ l: dc.l, rec: dc }, c, num, nounG); emit(f.v, it.dem.w, dc.l, f.note); }
      if (lang === "grc" && arts) emit(arts, it.dem.w, "ὁ", "");
    } else if (it.def && lang === "grc" && arts) emit(arts, "the", "ὁ", "");
    if (it.quant && it.quant !== "the" && ["all", "every", "each", "both"].includes(it.quant)) {
      const q = W[it.quant === "both" ? "all" : it.quant];
      if (q) { const f = adjForm({ l: q.l, rec: q }, c, num, nounG); emit(f.v, it.quant, q.l, f.note); }
    }
    for (const n of it.nums) {
      let v = cfg.nums[n.lw] ?? n.lw;
      emit(v, n.w, "", /^\d+$/.test(n.lw) && cfg.nums[n.lw] === undefined ? "number kept as digits" : "");
    }
    // adjective / noun-modifier tokens
    const gens = [];
    for (const m of it.mods) {
      if (m.cls === "name") { emit(translit(m.w), m.w, "", ""); continue; }
      const aC = pick(m, ["ADJ"]);
      if (aC) { const f = adjForm(aC, c, num, nounG); emit(f.v, m.w, lemOf(aC), f.note); }
      else {
        const nC = pick(m, ["N"]);
        if (nC) gens.push({ m, nC });
        else emit("", m.w, "", "unknown word skipped");
      }
    }
    // head
    const hf = it.kind === "adj" ? adjForm(cand, c, num, nounG) : nounForm(cand, c, num);
    if (cand.p === "ADJ" && it.kind !== "adj") { const f = adjForm(cand, c, num, nounG); emit(f.v, h.w, lemOf(cand), f.note); }
    else emit(hf.v, h.w, lemOf(cand), hf.note);
    for (const { m, nC } of gens) { const f = nounForm(nC, "gen", "sg"); emit(f.v, m.w, lemOf(nC), "noun modifier as genitive"); }
    // possessive
    if (it.poss) {
      const pl = it.poss.lw;
      if (cfg.poss && cfg.poss[pl]) emit(cfg.poss[pl], it.poss.w, pl, "genitive pronoun");
      else if (W[pl]) { const f = adjForm({ l: W[pl].l, rec: W[pl] }, c, num, nounG); emit(f.v, it.poss.w, W[pl].l, f.note); }
    }
    if (it.gen) renderNP(it.gen, "gen", "gen");
    if (it.head.poss) { /* possessive 's handled in parse swap */ }
    return { g: nounG, num, p: 3, cand };
  }

  function renderNP(np, c, role) {
    const info = [];
    np.items.forEach((it, k) => {
      if (k > 0 && np.conj) emit(cfg.conj[np.conj], np.conj, "", "");
      info.push(renderItem(it, c, role));
    });
    return info;
  }

  function verbForm(vc, tense, p, n, wantInf) {
    const rec = vc.rec;
    const lemma = display(lang, vc.l);
    if (!rec || !rec.f) return { v: lemma, note: "uninflected" };
    if (wantInf) { const f = rec.f.inf || rec.f.pres?.[""] ; return { v: rec.f.inf || lemma, note: rec.f.inf ? "" : "uninflected" }; }
    const T = tense === "past" ? (lang === "lat" ? "perf" : "aor") : tense;
    const k = `${p}${n === "pl" ? "p" : "s"}`;
    const order = [`${T}.${k}`, tense === "past" && lang === "grc" ? `impf.${k}` : null, `${T}.3${n === "pl" ? "p" : "s"}`, `pres.${k}`, `pres.3${n === "pl" ? "p" : "s"}`, "pres.3s"].filter(Boolean);
    for (const o of order) if (rec.f[o]) return { v: rec.f[o], note: o !== order[0] ? `fallback ${o}` : "" };
    return { v: rec.f.inf || lemma, note: "uninflected" };
  }

  return { pieces, emit, renderNP, renderItem, verbForm, lemOf, translit, nounForm, adjForm };
}

// Greek running text writes a final acute as grave when another word follows (τὸν, καὶ, ἀγαθὸς). Corpus does this; interrogatives and enclitic verbs keep acute.
const KEEP_ACUTE = new Set(["τίς", "τί", "τίνα", "τίνος", "τίνι", "τίνες", "τίνας", "ἐστίν", "ἐστί", "εἰσίν", "εἰσί", "εἰμί", "ἐσμέν", "ἐστέ", "φησίν", "πότε", "πόθεν"]);
function graveAccents(text) {
  const words = text.split(" ");
  return words.map((w, i) => {
    if (i === words.length - 1 || KEEP_ACUTE.has(w.toLowerCase().replace(/[;?]$/, "")) ) return w;
    const d = w.normalize("NFD");
    const chars = [...d];
    let last = -1;   // index of the base letter of the last vowel
    for (let k = 0; k < chars.length; k++) if (/[αεηιουω]/i.test(chars[k])) last = k;
    if (last < 0) return w;
    let m = last + 1;
    while (m < chars.length && /[\u0300-\u036f]/.test(chars[m])) m++;
    const marks = chars.slice(last + 1, m);
    if (!marks.includes("\u0301")) return w;
    chars.splice(last + 1, m - last - 1, ...marks.map((x) => (x === "\u0301" ? "\u0300" : x)));
    return chars.join("").normalize("NFC");
  }).join(" ");
}

function ensureQuestionPunct(lang, s) { return s.replace(/[.?!;]*$/, "") + (lang === "lat" ? "?" : ";"); }

// ---------------------------------------------------------------- clause assembly
function assemble(cl, lang, lex, F) {
  const cfg = lex.ov.cfg, W = lex.ov.words;
  const { emit } = F;
  const parts = { wh: [], subj: [], advs: [], pps: [], objs: [], verb: [], pred: [] };
  if (cl.whNP && cl.whNPRole === "nom") cl.subj = null;
  const run = (key, fn) => { const before = F.pieces.length; fn(); parts[key] = F.pieces.splice(before); };
  const wh = cl.wh && cfg.wh[cl.wh.key];
  // subject info (number/person)
  let subjInfo = null;
  let sp = 3, sn = "sg", sg = "m";
  const whAdv = wh && wh.adv;
  if (cl.subj) {
    run("subj", () => { const info = F.renderNP(cl.subj, "nom", "subj"); subjInfo = info[0]; });
    if (cl.subj.items.length > 1) sn = "pl"; else if (subjInfo) { sn = subjInfo.num; }
    if (subjInfo) { sp = cl.subj.items.length > 1 ? 3 : subjInfo.p; sg = subjInfo.g; }
  } else if (!cl.whSubj && !cl.wh) { sp = cl.inherit ? cl.inherit.sp : 2; sn = cl.inherit ? cl.inherit.sn : "sg"; }
  if (cl.whNP && cl.whNPRole === "nom") { sn = cl.whNP.items.length > 1 || cl.whNP.items[0].plural ? "pl" : "sg"; sp = 3; }
  else if (!cl.subj && cl.wh && !cl.whSubj) sp = 2;
  if (cl.wh) run("wh", () => {
    if (cl.whNP) {
      const c = cl.whNPRole === "nom" ? "nom" : "acc";
      const before = F.pieces.length;
      const info = F.renderNP(cl.whNP, c, "whnp");
      const np = F.pieces.splice(before);
      if (cl.whNPRole === "nom" && !cl.subj) { /* subject number from whNP */ }
      const i0 = info[0] || { g: "m", num: "sg" };
      const adjf = wh && wh.adjf;
      if (whAdv) emit(whAdv, cl.wh.tok.w, "", "");
      else if (adjf) { const k = `${c}.${i0.num}.${i0.g}`; emit(adjf[k] || adjf[`${c}.${i0.num}.m`] || Object.values(adjf)[0], cl.wh.tok.w, "", ""); }
      else if (wh) emit(wh[c] || wh.nom, cl.wh.tok.w, "", "");
      F.pieces.push(...np);
      return;
    }
    if (whAdv) emit(whAdv, cl.wh.tok.w, "", "");
    else if (wh) {
      const c = cl.whSubj ? "nom" : "acc";
      emit(wh[c] || wh.nom, cl.wh.tok.w, "", "");
    }
  });
  // predicate / copula person from complement when wh is subject: "who are you"
  let predInfo = null;
  if (cl.pred) run("pred", () => { predInfo = F.renderNP(cl.pred, "nom", "pred")[0]; });
  if (cl.whSubj && cl.cop && predInfo) { sp = predInfo.p || 3; sn = predInfo.num || "sg"; }
  if (cl.whSubj && cl.cop && cl.pred && cl.pred.items.length > 1) { sn = "pl"; sp = 3; }
  // objects
  run("objs", () => { for (const o of cl.objs) F.renderNP(o, cl.cop ? "nom" : "acc", "obj"); });
  // PPs
  run("pps", () => {
    for (const pp of cl.pps) {
      const pr = cfg.preps[pp.prep.lw];
      if (!pr) continue;
      if (pp.prep.lw === "of") { F.renderNP(pp.np, "gen", "gen"); continue; }
      emit(pr.f, pp.prep.w, "", "");
      F.renderNP(pp.np, pr.c, "pp");
    }
  });
  // adverbs
  run("advs", () => {
    for (const a of cl.advs) { const c = pick(a, ["ADV"]) || a.cands[0]; if (c) emit(F.lemOf(c), a.w, c.l, ""); }
  });
  cl.out = { sp, sn };
  // verb
  run("verb", () => {
    if (cfg.neg && cl.neg) emit(cfg.neg, "not", "", "");
    const vc = cl.vtok && ["open", "do"].includes(cl.vtok.cls) ? pick(cl.vtok, ["V"]) : null;
    let tense = cl.tense;
    if (cl.cop) {
      const b = W.be; const f = F.verbForm({ l: b.l, rec: b }, tense, sp, sn);
      emit(f.v, cl.vtok.w, b.l, f.note);
    } else if (cl.modal) {
      const key = cl.modal.lw === "can" || cl.modal.lw === "could" || cl.modal.lw === "may" || cl.modal.lw === "might" || cl.modal.lw === "cannot" ? "can" : "should";
      const m = W[key]; const f = F.verbForm({ l: m.l, rec: m }, tense, sp, sn);
      emit(f.v, cl.modal.w, m.l, f.note);
      if (vc) { const g = F.verbForm(vc, tense, sp, sn, true); emit(g.v, cl.vtok.w, F.lemOf(vc), g.note); }
    } else if (vc) {
      const f = F.verbForm(vc, tense, sp, sn);
      emit(f.v, cl.vtok.w, F.lemOf(vc), f.note);
      if (cl.inf) { const ic = pick(cl.inf, ["V"]); if (ic) { const g = F.verbForm(ic, tense, sp, sn, true); emit(g.v, cl.inf.w, F.lemOf(ic), g.note); } }
    } else if (cl.vtok && cl.vtok.cls === "do") {
      const d = W.do || W.make; if (d) { const f = F.verbForm({ l: d.l, rec: d }, tense, sp, sn); emit(f.v, cl.vtok.w, d.l, f.note); }
    } else if (cl.inf) {
      const ic = pick(cl.inf, ["V"]); if (ic) { const f = F.verbForm(ic, tense, sp, sn); emit(f.v, cl.inf.w, F.lemOf(ic), f.note); }
    }
  });
  const hasVerb = parts.verb.length > 0;
  // linearise
  let order;
  if (lang === "lat") {
    if (cl.yn) order = ["verb", "subj", "advs", "pps", "objs", "pred"];
    else if (cl.cop || (cl.wh && cl.whSubj && cl.cop)) order = ["wh", "verb", "subj", "pred", "advs", "pps", "objs"];
    else order = ["wh", "subj", "advs", "pps", "objs", "pred", "verb"];
    if (cl.cop && !cl.yn && !cl.wh) order = ["subj", "pred", "pps", "advs", "objs", "verb"];
    if (cl.cop && cl.wh && !cl.whSubj) order = ["wh", "subj", "pred", "pps", "advs", "objs", "verb"];
    if (cl.cop && cl.wh && cl.whSubj) order = ["wh", "verb", "pred", "subj", "pps", "advs", "objs"];
    if (cl.cop && cl.yn) order = ["verb", "subj", "pred", "pps", "advs", "objs"];
  } else {
    if (cl.yn) order = ["subj", "verb", "advs", "objs", "pred", "pps"];
    else if (cl.cop) order = ["wh", "subj", "pred", "verb", "advs", "objs", "pps"];
    else order = ["wh", "subj", "advs", "verb", "objs", "pred", "pps"];
    if (cl.cop && cl.wh && cl.whSubj) order = ["wh", "verb", "pred", "advs", "pps", "objs"];
    if (cl.cop && cl.wh && !cl.whSubj) order = ["wh", "verb", "subj", "pred", "advs", "pps", "objs"];
  }
  const out = [];
  for (const k of order) out.push(...parts[k]);
  if (cl.yn) {
    if (lang === "lat" && cfg.yn.enc && out.length) {
      const v = parts.verb.filter((p) => p.lemma || true);
      const idx = out.findIndex((p) => p === (parts.verb[parts.verb.length - 1] || parts.verb[0]));
      const first = out[0];
      if (first) { first.out = first.out + cfg.yn.enc; first.note = (first.note ? first.note + "; " : "") + "-ne (yes/no question)"; }
    } else if (cfg.yn.pre) out.unshift({ src: "", out: cfg.yn.pre, lemma: "", note: "yes/no question particle" });
  }
  return out;
}

// ---------------------------------------------------------------- pre-rewrites
function rewrite(s) {
  let t = s.trim().replace(/\s+/g, " ");
  t = t.replace(/^(please|well|ok|okay|hey|so),?\s+/i, "");
  t = t.replace(/^(can|could|would) you (please )?(tell|explain to) (me|us)( about| of)?\s+/i, "tell me about ");
  t = t.replace(/^(i (want|would like|wish) to know|do you know|i wonder|i('d| would) like to know)\s+(if |whether )?/i, (m, a, b, c, d, e, f) => (f ? "whether " : ""));
  t = t.replace(/^(tell|teach|show) (me|us) (what|who|why|how|where|when|whether|which)\b/i, "$3");
  t = t.replace(/^(explain|describe) (to (me|us) )?(what|who|why|how|where|when)\b/i, "$4");
  t = t.replace(/^(explain|describe|define)\s+(the |a |an )?/i, "what is ");
  t = t.replace(/^(tell|talk|speak) (me |us )?(about|of)\s+/i, "what do you say about ");
  t = t.replace(/^tell (me|us)\s+(about\s+)?/i, "what do you say about ");
  t = t.replace(/^what (can|could|do) you (tell me|say|know)( about)?\s+/i, "what do you say about ");
  t = t.replace(/^what do you think (about|of)\s+/i, "what do you say about ");
  t = t.replace(/^what('s| is) your name\b/i, "what is your name");
  return t;
}

// ---------------------------------------------------------------- main
export async function compose(english, lang, lex) {
  const cfg = lex.ov.cfg;
  const notes = [];
  const allPieces = [];
  let raw = String(english || "").trim();
  if (!raw) return { text: "", tokens: [], notes: ["empty input"] };
  const low = raw.toLowerCase();
  const STATIC = {
    lat: [[/^(hello|hi|hey|greetings|good (morning|day|evening))\b/, "Salve!"], [/^how are you\b/, "Quomodo vales?"], [/^(thank you|thanks)\b/, "Gratias tibi ago."], [/^(goodbye|bye|farewell)\b/, "Vale!"]],
    grc: [[/^(hello|hi|hey|greetings|good (morning|day|evening))\b/, "Χαῖρε."], [/^how are you\b/, "Πῶς ἔχεις;"], [/^(thank you|thanks)\b/, "Χάριν σοι οἶδα."], [/^(goodbye|bye|farewell)\b/, "Χαῖρε."]],
  };
  for (const [re, ans] of STATIC[lang]) if (re.test(low) && low.split(/\s+/).length <= 4) return { text: ans, tokens: [{ src: raw, out: ans, lemma: "", note: "fixed phrase" }], notes: ["fixed greeting phrase"] };
  // sentences
  const sentences = raw.split(/(?<=[.?!;])\s+/).filter((x) => x.trim());
  const outTexts = [];
  for (const sent of sentences) {
    const s = rewrite(sent.replace(/[.?!;]+$/, ""));
    const T = tokenize(s);
    // resolve
    for (let i = 0; i < T.length; i++) {
      const t = T[i];
      classify(t, T, i, cfg, lex);
      if (t.cls === "open") {
        const r = await candsFor(t.lw.replace(/'s$/, ""), lex);
        t.cands = r.cands; t.feat = r.feat; t.base = r.base;
        if (!t.cands.length) t.feat = {};
      } else {
        t.cands = []; t.feat = {};
        if (t.cls === "do" && lex.ov.words["do"]) t.cands = [{ l: lex.ov.words["do"].l, p: "V", rec: lex.ov.words["do"], ov: true }];
        if (t.cls === "be") t.feat = { past: /^(was|were)$/.test(t.lw) ? 1 : 0 };
      }
      if (t.cls === "open" && !t.cands.length && !t.cap && DROPW.has(t.lw)) t.cls = "drop";
      if (t.cls === "wh" || t.cls === "dem" || t.cls === "det") { /* ok */ }
    }
    // 'this/that' as demonstrative only before nouns; 'that' + clause -> conj
    for (let i = 0; i < T.length; i++) if (T[i].lw === "that" && T[i].cls === "dem" && T[i + 1] && (T[i + 1].cls === "pron" || T[i + 1].cls === "det") && i > 0 && T[i - 1].cls === "open") T[i].cls = "conj";
    // a leading proper-noun-looking unknown (capitalised mid-sentence) is a name
    const toks = T.filter((t) => t.cls !== "drop");
    // split into clauses at clause-introducing conjunctions / commas (needs a verb on both sides)
    const clauses = [];
    let cur = [], pending = null;
    if (toks.length && toks[0].cls === "conj" && cfg.subconj.includes(toks[0].lw)) { pending = toks.shift(); }
    const strictV = (t) => ["be", "do", "modal", "fut"].includes(t.cls) || (t.cls === "open" && hasPos(t, "V") && !hasPos(t, "N") && !hasPos(t, "ADJ"));
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      const isConj = t.cls === "conj" && (cfg.subconj.includes(t.lw) || ["and", "or", "but", "so"].includes(t.lw));
      const isComma = t.cls === "punct" && t.lw === ",";
      if ((isConj || isComma) && cur.some(isVerbTok)) {
        let j = i + 1, cj = isConj ? t : null;
        if (isComma && toks[j] && toks[j].cls === "conj") { cj = toks[j]; j++; }
        let e = j;   // end of the candidate next clause: next comma
        while (e < toks.length && !(toks[e].cls === "punct" && toks[e].lw === ",")) e++;
        const rest = toks.slice(j, e);
        const sub = cj && cfg.subconj.includes(cj.lw);
        if (rest.length && rest.some(sub ? isVerbTok : strictV)) { clauses.push({ toks: cur, conj: pending }); pending = cj; cur = []; i = j - 1; continue; }
      }
      cur.push(t);
    }
    clauses.push({ toks: cur, conj: pending });
    const F = Fmt(lang, lex);
    let first = true, outPieces = [];
    let inherit = null;
    for (const c of clauses) {
      const cl = parseClause(c.toks, cfg);
      cl.inherit = inherit;
      if (!cl.wh && first && cl.yn === false && c.toks[0] && c.toks[0].cls === "be") cl.yn = true;
      const ps = assemble(cl, lang, lex, F);
      if (cl.out && (cl.subj || cl.whNP || cl.wh)) inherit = cl.out;
      if (c.conj) outPieces.push({ src: c.conj.w, out: cfg.conj[c.conj.lw] || "", lemma: "", note: "conjunction" });
      outPieces.push(...ps);
      for (const u of cl.unknown) outPieces.push({ src: u.w, out: "", lemma: "", note: "unknown word skipped" });
      first = false;
    }
    outPieces = outPieces.filter((p) => p.out || p.note);
    allPieces.push(...outPieces);
    const txt = outPieces.map((p) => p.out).filter(Boolean).join(" ");
    outTexts.push(txt);
  }
  let text = outTexts.filter(Boolean).join(" ");
  if (lang === "lat") { for (const p of allPieces) if (p.out && !/[A-Z]{2}/.test(p.out)) p.out = vize(p.out.toLowerCase() === p.out ? p.out : p.out.charAt(0) + vize(p.out.slice(1))); text = allPieces.map((p) => p.out).filter(Boolean).join(" "); }
  text = text.replace(/\s+/g, " ").trim();
  if (!text.replace(/[\s?;.!,·]/g, "")) {
    // nothing composable (e.g. "Hello, how are you today?"): fall back to a fixed phrase so the model never gets a bare "?"
    for (const [re, ans] of STATIC[lang]) if (re.test(low)) return { text: ans, tokens: [{ src: raw, out: ans, lemma: "", note: "fixed phrase (fallback)" }], notes: ["fixed phrase fallback"] };
    const ans = lang === "lat" ? "Quid dicis?" : "Τί λέγεις;";
    return { text: ans, tokens: [{ src: raw, out: ans, lemma: "", note: "fallback: nothing composable" }], notes: ["could not compose; sent a generic 'what do you say?'"] };
  }
  if (lang === "grc") text = graveAccents(text);
  if (text) text = text.charAt(0).toUpperCase() + text.slice(1);
  text = ensureQuestionPunct(lang, text);
  const skipped = allPieces.filter((p) => /skipped/.test(p.note)).map((p) => p.src);
  if (skipped.length) notes.push("skipped unknown words: " + skipped.join(", "));
  return { text, tokens: allPieces, notes };
}
