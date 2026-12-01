// Minimal byte-level BPE (GPT-2 style) matching the HF `tokenizers` model in ancient-v10-bpe-32768.json:
// no normalizer, ByteLevel pre-tokenizer (use_regex, add_prefix_space=false), BPE (no dropout/unk), one added special
// token "<|eos|>" (id 0) matched literally in input text, ByteLevel decoder.
// Browser-safe: no top-level node imports. Use `new Tokenizer(parsedJson)` in the browser; fromFile() is Node-only (>=22.3).

export const TOKENIZER_SHA256 = '6fc08c1e7be2a47209f539905d38611b626deeeeff783820ed628b8a403f3817';
const PAT = /'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;

function bytesToUnicode() {
  const bs = [];
  for (let i = 33; i <= 126; i++) bs.push(i);
  for (let i = 161; i <= 172; i++) bs.push(i);
  for (let i = 174; i <= 255; i++) bs.push(i);
  const cs = bs.slice();
  let n = 0;
  for (let b = 0; b < 256; b++) if (!bs.includes(b)) { bs.push(b); cs.push(256 + n++); }
  const map = new Array(256);
  bs.forEach((b, i) => { map[b] = String.fromCodePoint(cs[i]); });
  return map;
}

export class Tokenizer {
  // json: parsed tokenizer.json
  constructor(json) {
    this.vocab = new Map(Object.entries(json.model.vocab));
    this.idToTok = [];
    for (const [t, i] of this.vocab) this.idToTok[i] = t;
    this.rank = new Map(json.model.merges.map((m, i) => [Array.isArray(m) ? m.join(' ') : m, i]));
    this.added = (json.added_tokens || []).map((a) => ({ content: a.content, id: a.id }));
    for (const a of this.added) this.idToTok[a.id] = a.content;
    this.b2u = bytesToUnicode();
    this.u2b = new Map(this.b2u.map((u, b) => [u, b]));
    this.cache = new Map();
    this.enc = new TextEncoder();
    this.dec = new TextDecoder('utf-8', { fatal: false });
  }

  static fromFile(path, expectSha = TOKENIZER_SHA256) {
    const nodeFs = process.getBuiltinModule('node:fs'), nodeCrypto = process.getBuiltinModule('node:crypto');
    const buf = nodeFs.readFileSync(path);
    const sha = nodeCrypto.createHash('sha256').update(buf).digest('hex');
    if (expectSha && sha !== expectSha) throw new Error(`tokenizer sha mismatch ${sha}`);
    return new Tokenizer(JSON.parse(buf.toString('utf8')));
  }

  bpe(word) {
    const hit = this.cache.get(word);
    if (hit) return hit;
    let parts = Array.from(word);
    while (parts.length > 1) {
      let best = Infinity, bi = -1;
      for (let i = 0; i < parts.length - 1; i++) {
        const r = this.rank.get(parts[i] + ' ' + parts[i + 1]);
        if (r !== undefined && r < best) { best = r; bi = i; }
      }
      if (bi < 0) break;
      parts = [...parts.slice(0, bi), parts[bi] + parts[bi + 1], ...parts.slice(bi + 2)];
    }
    const ids = parts.map((p) => {
      const id = this.vocab.get(p);
      if (id === undefined) throw new Error('token not in vocab: ' + p);
      return id;
    });
    this.cache.set(word, ids);
    return ids;
  }

  encodePlain(text) {
    const out = [];
    for (const m of text.matchAll(PAT)) {
      const w = Array.from(this.enc.encode(m[0]), (b) => this.b2u[b]).join('');
      for (const id of this.bpe(w)) out.push(id);
    }
    return out;
  }

  encode(text) {
    // split on added special tokens first (as HF does)
    const out = [];
    let rest = text;
    for (;;) {
      let at = -1, hit = null;
      for (const a of this.added) {
        const i = rest.indexOf(a.content);
        if (i >= 0 && (at < 0 || i < at)) { at = i; hit = a; }
      }
      if (!hit) break;
      out.push(...this.encodePlain(rest.slice(0, at)), hit.id);
      rest = rest.slice(at + hit.content.length);
    }
    out.push(...this.encodePlain(rest));
    return out;
  }

  decode(ids, skipSpecial = false) {
    const bytes = [];
    let s = '';
    const flush = () => { if (bytes.length) { s += this.dec.decode(Uint8Array.from(bytes)); bytes.length = 0; } };
    for (const id of ids) {
      if (this.added.some((a) => a.id === id)) {
        flush();
        if (!skipSpecial) s += this.idToTok[id];
        continue;
      }
      for (const ch of this.idToTok[id]) bytes.push(this.u2b.get(ch));
    }
    flush();
    return s;
  }
}
