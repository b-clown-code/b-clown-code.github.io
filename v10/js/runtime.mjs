// V10 chat runtime (Node onnxruntime-node or browser onnxruntime-web; the ort module is injected).
//   const rt = await load(modelUrlOrPath, { ort, tokenizer, engram, onProgress, executionProviders, ... })
//   const r  = await rt.generate(userText, { mode: 'greedy'|'sample_rp', maxNewTokens, seed, raw }, onToken)
//   const s  = rt.session({ system })          // multi-turn: s.generate(userText, opts, onToken), s.reset(), s.historyIds
//   rt.stop()
// Module-level `load / generate / stop` operate on the most recently loaded runtime.
// Each generate() call is one fresh document (doc id 0): hasher, KV, conv state all reset at its start.
// sample_rp mirrors v10base.sft.generate(temperature 0.7, top_p 0.9, rep_penalty 1.15, no_repeat_ngram 4, stop_id 0).
import { Tokenizer } from './tokenizer.mjs';
import { ChatSession, EOS_ID } from './template.mjs';
import { engramIds } from './hash.mjs';

export const SAMPLE_RP = { temperature: 0.7, top_p: 0.9, rep_penalty: 1.15, no_repeat_ngram: 4 };
export const MAX_CTX = 2048;

// ---- decoding (pure functions, unit-tested against the Python implementation) ----
// logits: Float32Array|number[] (not modified). out: ids generated so far in this reply.
export function applyPenalties(logits, out, { rep_penalty = 1.0, no_repeat_ngram = 0 } = {}, stopId = EOS_ID) {
  const l = Float32Array.from(logits);
  if (rep_penalty !== 1.0 && out.length) {
    for (const id of new Set(out)) { const v = l[id]; l[id] = v > 0 ? v / rep_penalty : v * rep_penalty; }
  }
  const n = no_repeat_ngram;
  if (n && out.length >= n - 1) {
    const pre = n > 1 ? out.slice(out.length - (n - 1)) : [];
    for (let i = 0; i + n <= out.length; i++) {
      let eq = true;
      for (let j = 0; j < n - 1; j++) if (out[i + j] !== pre[j]) { eq = false; break; }
      if (eq && out[i + n - 1] !== stopId) l[out[i + n - 1]] = -Infinity;
    }
  }
  return l;
}

// probabilities after temperature softmax and top-p filtering (renormalised), Float64Array
export function samplingProbs(l, temperature, top_p) {
  const V = l.length, p = new Float64Array(V);
  let mx = -Infinity;
  for (let i = 0; i < V; i++) { const x = l[i] / temperature; if (x > mx) mx = x; }
  let s = 0;
  for (let i = 0; i < V; i++) { p[i] = Math.exp(l[i] / temperature - mx); s += p[i]; }
  for (let i = 0; i < V; i++) p[i] /= s;
  if (top_p < 1.0) {
    const order = Array.from({ length: V }, (_, i) => i).sort((a, b) => p[b] - p[a] || a - b);
    const keep = new Uint8Array(V);
    let cum = 0, ks = 0;
    for (const i of order) { if (cum < top_p) { keep[i] = 1; ks += p[i]; } cum += p[i]; }  // cumsum - p < top_p
    for (let i = 0; i < V; i++) p[i] = keep[i] ? p[i] / ks : 0;
  }
  return p;
}

export function argmax(l) { let b = 0; for (let v = 1; v < l.length; v++) if (l[v] > l[b]) b = v; return b; }

export function mulberry32(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function sampleFromProbs(p, rand) {
  const u = rand(); let c = 0, last = 0;
  for (let i = 0; i < p.length; i++) { if (p[i] > 0) { last = i; c += p[i]; if (u < c) return i; } }
  return last;
}

// one decoding step: returns next token id
export function nextToken(logits, out, mode, rand, params = SAMPLE_RP, stopId = EOS_ID) {
  if (mode === 'greedy') return argmax(logits);
  const l = applyPenalties(logits, out, params, stopId);
  return sampleFromProbs(samplingProbs(l, params.temperature, params.top_p), rand);
}

// ---- IO helpers ----
async function readJson(src) {
  if (typeof src === 'object' && src !== null) return src;
  if (/^https?:/.test(src) || typeof process === 'undefined' || !process.versions?.node) return (await fetch(src)).json();
  const fs = await import('node:fs/promises');
  return JSON.parse(await fs.readFile(src, 'utf8'));
}

export async function load(modelUrlOrPath, opts = {}) {
  const ort = opts.ort;
  if (!ort) throw new Error('load: pass the onnxruntime module as opts.ort (onnxruntime-node or onnxruntime-web)');
  if (!opts.tokenizer || !opts.engram) throw new Error('load: opts.tokenizer (tokenizer.json object/path/url) and opts.engram (config object/path/url) are required');
  const rt = new Runtime(ort);
  opts.onProgress?.({ stage: 'tokenizer', fraction: 0 });
  rt.tok = new Tokenizer(await readJson(opts.tokenizer));
  const eg = await readJson(opts.engram);
  rt.engram = eg.engram || eg;
  opts.onProgress?.({ stage: 'model', fraction: 0.1 });
  const sopts = { executionProviders: opts.executionProviders || ['cpu'], ...(opts.sessionOptions || {}) };
  if (opts.threads) { sopts.intraOpNumThreads = opts.threads; sopts.interOpNumThreads = 1; }
  rt.sess = await ort.InferenceSession.create(modelUrlOrPath, sopts);
  rt.nl = rt.sess.inputNames.filter((n) => n.startsWith('past_k_')).length;
  rt.EW = rt.engram.orders.length * rt.engram.heads;
  opts.onProgress?.({ stage: 'ready', fraction: 1 });
  current = rt;
  return rt;
}

class Runtime {
  constructor(ort) { this.ort = ort; this.stopFlag = false; this.W = 768; this.KV = 4; this.DIM = 64; }
  stop() { this.stopFlag = true; }

  // promptText = user message (wrapped by the A_angle template) unless options.raw (then used as the exact prompt text).
  // options: mode 'greedy'|'sample_rp' (default greedy), maxNewTokens (256), seed (default 1), raw
  // onToken({id, text, index}) is called per generated token (EOS not reported). Returns
  // { ids, text, stoppedOnEos, stopped (by stop()), truncatedByContext, promptTokens, timings }
  async generate(promptText, options = {}, onToken) {
    this.stopFlag = false;
    const ids = options.raw ? this.tok.encode(promptText) : new ChatSession(this.tok).prompt(promptText);
    return this.decode(ids, options, onToken);
  }

  // multi-turn chat with v10base.sft.ChatSession semantics: the reply ids + EOS join the history (also on maxNewTokens);
  // each turn re-feeds the whole history as one fresh document (doc id 0). If history + new user turn would reach the
  // 2048 context limit, generate() throws a ContextLimitError (history is left unchanged); nothing is silently cut.
  session({ system = null } = {}) {
    const rt = this;
    let chat = new ChatSession(rt.tok, { system });
    return {
      get historyIds() { return chat.historyIds.slice(); },
      get turns() { return chat.turns.map((t) => ({ ...t })); },
      reset() { chat = new ChatSession(rt.tok, { system }); },
      promptIds(userText) {   // ids the next generate(userText) would feed, without changing the history
        const c = new ChatSession(rt.tok, { system }); c.historyIds = chat.historyIds.slice(); c.turns = chat.turns.slice();
        return c.prompt(userText);
      },
      async generate(userText, options = {}, onToken) {
        const ids = this.promptIds(userText);
        if (ids.length >= MAX_CTX) {
          const e = new Error(`history + user turn is ${ids.length} tokens; context limit is ${MAX_CTX}. Call reset().`);
          e.name = 'ContextLimitError'; e.promptTokens = ids.length; throw e;
        }
        chat.prompt(userText);
        const r = await rt.decode(ids, options, onToken);
        const { stopped } = chat.accept(r.stoppedOnEos ? r.ids.concat([EOS_ID]) : r.ids);
        return { ...r, stoppedOnEos: stopped, historyTokens: chat.historyIds.length };
      },
    };
  }

  // decode from exact prompt ids (one fresh document)
  async decode(promptIds, options = {}, onToken) {
    const { ort } = this;
    const mode = options.mode || 'greedy', maxNew = options.maxNewTokens ?? 256;
    const rand = mulberry32(options.seed ?? 1);
    this.stopFlag = false;
    const ids = Array.from(promptIds);
    const promptTokens = ids.length;
    if (promptTokens >= MAX_CTX) throw new Error(`prompt is ${promptTokens} tokens; context limit is ${MAX_CTX}`);
    const out = [];
    let conv = new ort.Tensor('float32', new Float32Array(3 * this.W), [1, 3, this.W]);
    const past = [];
    for (let i = 0; i < this.nl; i++) past.push(this.empty(), this.empty());
    let fed = 0, stoppedOnEos = false, stopped = false, truncatedByContext = false, firstMs = null;
    const t0 = performance.now();
    let emittedText = '';
    for (let step = 0; step < maxNew; step++) {
      if (this.stopFlag) { stopped = true; break; }
      if (ids.length >= MAX_CTX) { truncatedByContext = true; break; }
      const T = ids.length - fed;
      const feed = {
        input_ids: new ort.Tensor('int64', BigInt64Array.from(ids.slice(fed), BigInt), [1, T]),
        engram_ids: new ort.Tensor('int32', engramIds(ids, this.engram, fed), [1, T, this.EW]),  // doc-start reset: fresh call, pad before 0
        position_offset: new ort.Tensor('int64', BigInt64Array.from([BigInt(fed)]), []),
        conv_state: conv,
      };
      for (let i = 0; i < this.nl; i++) { feed[`past_k_${i}`] = past[2 * i]; feed[`past_v_${i}`] = past[2 * i + 1]; }
      const r = await this.sess.run(feed);
      conv = r.conv_state_out;
      for (let i = 0; i < this.nl; i++) { past[2 * i] = r[`present_k_${i}`]; past[2 * i + 1] = r[`present_v_${i}`]; }
      fed = ids.length;
      const V = r.logits.dims[2], off = (r.logits.dims[1] - 1) * V;   // works for full-logits and last-only graphs
      const tok = nextToken(r.logits.data.subarray(off, off + V), out, mode, rand);
      if (firstMs === null) firstMs = performance.now() - t0;
      if (tok === EOS_ID) { stoppedOnEos = true; break; }
      out.push(tok); ids.push(tok);
      if (onToken) {
        const full = this.tok.decode(out, false);
        onToken({ id: tok, text: full.slice(emittedText.length), index: out.length - 1 });
        emittedText = full;
      }
    }
    const totalMs = performance.now() - t0;
    return { ids: out, text: this.tok.decode(out, false), stoppedOnEos, stopped, truncatedByContext, promptTokens,
      timings: { firstTokenMs: firstMs, totalMs, tokPerSec: out.length > 1 ? (out.length - 1) / ((totalMs - firstMs) / 1000) : null } };
  }

  empty() { return new this.ort.Tensor('float32', new Float32Array(0), [1, this.KV, 0, this.DIM]); }
}

let current = null;
export async function generate(promptText, options, onToken) { if (!current) throw new Error('load() first'); return current.generate(promptText, options, onToken); }
export function stop() { current?.stop(); }
