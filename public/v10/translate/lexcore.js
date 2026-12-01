// Shared lexicon loader + normalisation helpers (Latin u/v i/j, Greek accents/final sigma). No dependencies.
const cache = new Map();

export const strip = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
export const latkey = (w) => strip(w).toLowerCase().replace(/æ/g, "ae").replace(/œ/g, "oe").replace(/j/g, "i").replace(/v/g, "u").replace(/[^a-z]/g, "");
export const gkey = (w) => strip(w).toLowerCase().replace(/ς/g, "σ").replace(/[^α-ω]/g, "");
export const graveToAcute = (w) => w.normalize("NFD").replace(/̀/g, "́").normalize("NFC");
export const nfcLower = (w) => graveToAcute(w.normalize("NFC").toLowerCase());
export const isGreek = (s) => /[Ͱ-Ͽἀ-῿]/.test(s);

/** Display Latin in v/i-style: Whitaker stores u/i; restore consonantal v. Heuristic, deterministic. */
export function vize(w) {
  const V = "aeiouy";
  const out = [];
  for (let i = 0; i < w.length; i++) {
    const c = w[i];
    if (c !== "u") { out.push(c); continue; }
    const prev = i ? out[i - 1] : "", next = w[i + 1] || "";
    const pv = prev && V.includes(prev) ? true : false;
    const nv = next && V.includes(next);
    if (prev === "q" || (prev === "g" && nv && i > 1 && w[i - 2] === "n") || (prev === "s" && nv && i > 1 && "n".includes(w[i - 2] || ""))) { out.push("u"); continue; }
    if (next === "u") { out.push(!prev || "smtn".includes(w[i + 2] || "s") ? "v" : "u"); continue; }   // uu: seruus -> servus, diluuium -> diluvium
    if (!prev && nv) out.push("v");          // initial u before vowel
    else if (pv && nv) out.push("v");       // intervocalic
    else if ((prev === "l" || prev === "r") && nv) out.push("v");  // salvo, servus (heuristic)
    else out.push("u");
  }
  return out.join("");
}

function shardName(kind, key, man) {
  const k1 = key.slice(0, 1);
  return man.split.includes(k1) ? `${kind}_${key.slice(0, 2)}.json` : `${kind}_${k1}.json`;
}

async function getJSON(url) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  }
  return cache.get(url);
}

/** loadLexicon('lat'|'grc', baseUrl) -> lex object with lazy shard access. baseUrl points at the folder that holds lat/ and grc/. */
export async function loadLexicon(lang, baseUrl = "../lex/") {
  const root = baseUrl.replace(/\/?$/, "/") + lang + "/";
  const [index, ov] = await Promise.all([getJSON(root + "index.json"), getJSON(root + "ov.json")]);
  if (!index || !ov) throw new Error(`lexicon ${lang} not found under ${root}`);
  const keyfn = lang === "lat" ? latkey : gkey;
  const lex = {
    lang, root, index, ov, keyfn,
    async form(key) {                      // key = latkey/gkey normalised form -> entries [form, lemma, pos, tag] or null
      if (!key) return null;
      const sh = await getJSON(root + shardName("f", key, index.forms));
      return (sh && sh[key]) || null;
    },
    async lemma(lemma) {                   // lemma string -> {p, s, g?, f?} or null
      const k = keyfn(lemma);
      if (!k) return null;
      const sh = await getJSON(root + shardName("l", k, index.lemmas));
      return (sh && sh[lemma]) || null;
    },
    async en(word) {                       // english word -> [[lemma,pos],...] or null
      if (!word || !/^[a-z]/.test(word)) return null;
      const sh = await getJSON(root + shardName("e", word, index.en));
      return (sh && sh[word]) || null;
    },
  };
  // fallback form index built from the curated override entries (covers forms missing from the corpus-sampled shards)
  let ovMap = null;
  let ovSense = null;
  lex.ovSenses = function (lemmaKey) {      // curated senses for override lemmas
    if (!ovSense) { ovSense = new Map(); for (const e of Object.values(lex.ov.words)) for (const x of [e, ...(e.alts || [])]) if (x.s && x.s.length && !ovSense.has(x.l)) ovSense.set(x.l, x.s); }
    return ovSense.get(lemmaKey) || null;
  };
  lex.ovForm = function (key) {
    if (!ovMap) {
      ovMap = new Map();
      const add = (form, lemma, pos, tag) => { const k = keyfn(form); if (k && !ovMap.has(k)) ovMap.set(k, []); if (k) ovMap.get(k).push([form, lemma, pos, tag]); };
      const vt = (k) => { const m = /^(pres|perf|fut|impf|aor)\.(\d)([sp])$/.exec(k); return m ? `${m[1]}.ind.act.${m[2]}.${m[3] === "s" ? "sg" : "pl"}` : k === "inf" ? "pres.inf.act" : k === "ainf" ? "aor.inf.act" : k; };
      for (const e of Object.values(lex.ov.words)) for (const x of [e, ...(e.alts || [])]) for (const [k, v] of Object.entries(x.f || {})) add(v, x.l, x.p, x.p === "V" ? vt(k) : k);
      const c = lex.ov.cfg;
      for (const [en, p] of Object.entries(c.pron || {})) for (const cs of ["nom", "acc", "gen", "dat", "abl"]) if (p[cs]) add(p[cs], p.nom, "PRON", `${cs}.${p.n}`);
      for (const [en, p] of Object.entries(c.names || {})) for (const cs of ["nom", "acc", "gen", "dat", "abl"]) if (p[cs]) add(p[cs], p.nom, "N", `${cs}.${p.n || "sg"}.${p.g || "m"}`);
      for (const [en, p] of Object.entries(c.wh || {})) for (const cs of ["nom", "acc", "gen", "dat", "abl"]) if (p[cs]) add(p[cs], p.nom || p.adv || en, "PRON", cs);
      for (const [k, v] of Object.entries(c.art || {})) add(v, "ὁ", "ART", k);
    }
    return ovMap.get(key) || null;
  };
  return lex;
}

export const display = (lang, lemma) => (lang === "lat" ? vize(lemma.replace(/#.*$/, "")) : lemma.replace(/#.*$/, ""));
