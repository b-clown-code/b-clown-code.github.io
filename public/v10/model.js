// V10 browser & Node inference wrapper around rdna4's js/runtime.mjs.
// Prompt template (A_angle) and decoding (sample_rp: T=0.7, top-p=0.9, rep_penalty=1.15, no-repeat-4-gram)
// are owned by js/runtime.mjs and js/template.mjs — never re-implemented here.
import { load as rtLoad, MAX_CTX } from './js/runtime.mjs';

export const ORT_VERSION = '1.31.1';
export const ORT_CDN_BASE = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;
export const DEFAULT_VARIANT = 'q4_b16_asym';
export const SUPPORTED_VARIANTS = ['q4_b16_asym', 'q8'];
export const SUPPORTED_LANGS = new Set(['lat', 'grc']);
export const CACHE_NAME = 'ancientgpt-v10-v1';

const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';

function resolveBase(base) {
  if (!base) return './models/';
  const isBareRepo = !/^(\.{0,2}\/|https?:|file:|blob:)/.test(base) && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/.test(base);
  const normalized = isBareRepo ? `https://huggingface.co/${base.replace(/\/?$/, '')}/resolve/main/` : base.replace(/\/?$/, '/');
  if (isBrowser() && globalThis.location) return new URL(normalized, globalThis.location.href).href;
  return normalized;
}

function resolveUrl(pathOrUrl) {
  if (isBrowser() && globalThis.location) return new URL(pathOrUrl, globalThis.location.href).href;
  return pathOrUrl;
}

async function hasWebGPU() {
  try {
    if (!globalThis.navigator?.gpu) return null;
    return (await navigator.gpu.requestAdapter()) || (await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })) || null;
  } catch {
    return null;
  }
}

async function importBrowserOrt(ortBase, kind) {
  const file = kind === 'wasm' ? 'ort.wasm.min.mjs' : 'ort.webgpu.min.mjs';
  const candidates = [];
  if (ortBase) candidates.push(resolveBase(ortBase));
  if (!ortBase || !/^https?:\/\/cdn\.jsdelivr\.net\//.test(ortBase)) candidates.push(ORT_CDN_BASE);
  let lastErr = null;
  for (const base of candidates) {
    try {
      const mod = await import(/* @vite-ignore */ base + file);
      mod.env.wasm.wasmPaths = base;
      return mod;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error(`Failed to import ${file}`);
}

async function fetchWithProgressAndCache(url, onBytes) {
  let cache = null;
  let cacheWritable = false;
  if (typeof caches !== 'undefined') {
    try {
      cache = await caches.open(CACHE_NAME);
      const hit = await cache.match(url);
      if (hit) {
        const blob = await hit.blob();
        onBytes(blob.size, blob.size, true);
        return { blob, bytes: blob.size, cached: true, cacheWritable: true };
      }
      cacheWritable = true;
    } catch {
      cache = null;
      cacheWritable = false;
    }
  }

  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status} fetching ${url}`);
  const total = Number(resp.headers.get('Content-Length')) || 0;

  let blob;
  if (resp.body && typeof resp.body.getReader === 'function') {
    const reader = resp.body.getReader();
    const chunks = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      onBytes(loaded, total || loaded, false);
    }
    blob = new Blob(chunks, { type: 'application/octet-stream' });
  } else {
    blob = await resp.blob();
    onBytes(blob.size, total || blob.size, false);
  }

  if (cache && cacheWritable) {
    try {
      await cache.put(url, new Response(blob, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(blob.size) } }));
    } catch {
      cacheWritable = false;
    }
  }
  return { blob, bytes: blob.size, cached: false, cacheWritable };
}

function randomSeed() {
  if (globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] || 1;
  }
  return (Math.floor(Math.random() * 0xfffffffe) + 1) >>> 0;
}

/**
 * Load V10 ONNX model + tokenizer + Engram config via js/runtime.mjs.
 * Browser: tries WebGPU first (when device === 'webgpu' and adapter is present) and falls back to 1-thread WASM in a worker.
 * Node: pass opts.ort (onnxruntime-node) and filesystem paths.
 */
export async function loadModel(opts = {}, onProgress) {
  const variant = opts.variant || opts.dtype || DEFAULT_VARIANT;
  if (!SUPPORTED_VARIANTS.includes(variant)) {
    throw new Error(`Unsupported V10 variant "${variant}" (expected ${SUPPORTED_VARIANTS.join(' or ')})`);
  }

  const base = resolveBase(opts.modelBase || './models/');
  const onnxFile = `model_${variant}.onnx`;
  const dataFile = `model_${variant}.onnx.data`;
  const modelUrl = `${base}${variant}/${onnxFile}`;
  const dataUrl = `${base}${variant}/${dataFile}`;
  const tokenizerUrl = resolveUrl(opts.tokenizerUrl || opts.tokenizer || './tokenizer/tokenizer.json');
  const engramUrl = resolveUrl(opts.engramUrl || opts.engram || './engram.json');

  // Node / pre-injected ORT path (no Blob URLs, no browser Cache API).
  if (opts.ort) {
    const rt = await rtLoad(modelUrl, {
      ort: opts.ort,
      tokenizer: tokenizerUrl,
      engram: engramUrl,
      executionProviders: opts.executionProviders || ['cpu'],
      threads: opts.threads,
      sessionOptions: opts.sessionOptions,
      onProgress,
    });
    const chat = rt.session({ system: opts.system ?? null });
    return {
      rt,
      chat,
      device: (opts.executionProviders && opts.executionProviders[0]) || 'cpu',
      variant,
      dtype: variant,
      adapterInfo: null,
      cacheStatus: 'n/a',
      maxContext: MAX_CTX,
      newChat() { chat.reset(); },
    };
  }

  // Browser path: fetch/cache .onnx + external .onnx.data once with byte progress.
  const sizes = { [onnxFile]: { loaded: 0, total: 0 }, [dataFile]: { loaded: 0, total: 0 } };
  const reportDownload = (file, loaded, total) => {
    sizes[file] = { loaded, total };
    const sumLoaded = sizes[onnxFile].loaded + sizes[dataFile].loaded;
    const sumTotal = sizes[onnxFile].total + sizes[dataFile].total;
    onProgress?.({
      stage: 'download',
      file,
      loaded: sumLoaded,
      total: sumTotal,
      pct: sumTotal ? (100 * sumLoaded) / sumTotal : 0,
    });
  };

  const onnxRes = await fetchWithProgressAndCache(modelUrl, (l, t) => reportDownload(onnxFile, l, t));
  const dataRes = await fetchWithProgressAndCache(dataUrl, (l, t) => reportDownload(dataFile, l, t));
  const cacheStatus = (onnxRes.cached && dataRes.cached)
    ? 'cached'
    : (onnxRes.cacheWritable && dataRes.cacheWritable) ? 'downloaded' : 'no-cache';

  const onnxBlobUrl = URL.createObjectURL(onnxRes.blob);
  const dataBlobUrl = URL.createObjectURL(dataRes.blob);

  try {
    const requested = opts.device || 'webgpu';
    const adapter = requested === 'webgpu' ? await hasWebGPU() : null;
    const adapterInfo = adapter?.info
      ? { vendor: adapter.info.vendor || '', architecture: adapter.info.architecture || '', device: adapter.info.device || '', description: adapter.info.description || '' }
      : null;

    const loadWithBackend = async (dev) => {
      const ort = await importBrowserOrt(opts.ortBase, dev);
      if (dev === 'wasm') {
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.proxy = opts.proxy !== false;
      } else {
        ort.env.wasm.proxy = false;
      }
      onProgress?.({ stage: 'session', file: onnxFile, loaded: onnxRes.bytes + dataRes.bytes, total: onnxRes.bytes + dataRes.bytes, pct: 100 });
      return rtLoad(onnxBlobUrl, {
        ort,
        tokenizer: tokenizerUrl,
        engram: engramUrl,
        executionProviders: [dev],
        sessionOptions: {
          ...(opts.sessionOptions || {}),
          externalData: [{ path: dataFile, data: dataBlobUrl }],
        },
        onProgress,
      });
    };

    let rt;
    let actualDevice = requested === 'webgpu' && adapter ? 'webgpu' : 'wasm';
    let fallbackReason = null;

    if (actualDevice === 'webgpu') {
      try {
        rt = await loadWithBackend('webgpu');
      } catch (e) {
        fallbackReason = String(e?.message || e);
        console.warn('WebGPU session load failed, falling back to WASM:', e);
        actualDevice = 'wasm';
        rt = await loadWithBackend('wasm');
      }
    } else {
      if (requested === 'webgpu' && !adapter) fallbackReason = 'No WebGPU adapter available';
      rt = await loadWithBackend('wasm');
    }

    const chat = rt.session({ system: opts.system ?? null });
    return {
      rt,
      chat,
      device: actualDevice,
      variant,
      dtype: variant,
      adapterInfo,
      fallbackReason,
      cacheStatus,
      modelBytes: onnxRes.bytes + dataRes.bytes,
      maxContext: MAX_CTX,
      newChat() { chat.reset(); },
    };
  } finally {
    URL.revokeObjectURL(onnxBlobUrl);
    URL.revokeObjectURL(dataBlobUrl);
  }
}

/**
 * Generate a reply using runtime.mjs (A_angle template + sample_rp decoding).
 * Uses multi-turn rt.session() by default; pass singleTurn: true to call rt.generate().
 */
export async function generate(handle, lang, questionText, opts = {}, onTokenCb) {
  if (!SUPPORTED_LANGS.has(lang)) throw new Error(`Unsupported language "${lang}" (expected 'lat' or 'grc')`);
  const onToken = opts.onToken || onTokenCb;
  let soFar = '';
  const stream = onToken
    ? ({ id, text, index }) => {
        soFar += text;
        onToken(soFar, text, id, index);
      }
    : undefined;

  const genOpts = {
    mode: opts.mode || 'sample_rp',
    maxNewTokens: opts.maxNew ?? opts.maxNewTokens ?? 256,
    seed: opts.seed ?? randomSeed(),
    raw: opts.raw ?? false,
  };

  let res;
  if (opts.singleTurn) {
    res = await handle.rt.generate(questionText, genOpts, stream);
  } else {
    try {
      res = await handle.chat.generate(questionText, genOpts, stream);
    } catch (e) {
      if (e?.name !== 'ContextLimitError') {
        // Recover from mid-turn failure if chat pushed a user turn without accept().
        const turns = handle.chat.turns;
        if (turns.length && turns[turns.length - 1].role === 'user') handle.chat.reset();
      }
      throw e;
    }
  }

  const stopReason = res.stoppedOnEos
    ? 'eos'
    : res.stopped
      ? 'stopped'
      : res.truncatedByContext
        ? 'context_limit'
        : 'max_new';

  return {
    text: res.text,
    stopReason,
    tokenIds: res.ids,
    promptTokens: res.promptTokens,
    historyTokens: res.historyTokens ?? null,
    stoppedOnEos: res.stoppedOnEos,
    stopped: res.stopped,
    truncatedByContext: res.truncatedByContext,
    timings: res.timings,
  };
}

export function resetChat(handle) {
  handle?.chat?.reset();
}

export function stop(handle) {
  handle?.rt?.stop();
}

export async function clearCachedModels() {
  if (typeof caches === 'undefined') return 0;
  const names = await caches.keys();
  let deleted = 0;
  for (const k of names) {
    if (k === CACHE_NAME || /ancientgpt|onnx/i.test(k)) {
      await caches.delete(k);
      deleted++;
    }
  }
  return deleted;
}
