// Engram n-gram hasher, bit-exact vs v10base.model.Engram.indices (single document, doc id 0).
//   mix = XOR_j tok[t-j] * mult[h][j]   (out-of-document / before start -> pad)
//   mix ^= mix >> 15 ;  row = h*P + mix % P        (int64 in Python; products reach ~2^45, so BigInt here)
// cfg = {orders:[2,3], heads:4, buckets:[32771,65537], pad:32768, multipliers:{"2":[[..],..],"3":[[..],..]}}
// (same shape as `engram` in research/v10-sft-chat-v1/handoff/fixtures-run2.json).

export function makeHasher(cfg) {
  const orders = cfg.orders, H = cfg.heads, pad = BigInt(cfg.pad);
  const mult = orders.map((n) => cfg.multipliers[String(n)].map((row) => row.map((m) => BigInt(m))));
  const P = cfg.buckets.map((p) => BigInt(p));
  return { orders, H, pad, mult, P, width: orders.length * H };
}

// tokens: array/typed array of ints (the whole document so far). Returns Int32Array((tokens.length - start) * width),
// layout [t][order0 heads..., order1 heads...] = torch.cat(Engram.indices(...), -1), for positions start..len-1.
export function engramIds(tokens, cfg, start = 0) {
  const h = cfg._h || (cfg._h = makeHasher(cfg));
  const n = tokens.length;
  const out = new Int32Array((n - start) * h.width);
  const tok = (i) => (i < 0 ? h.pad : BigInt(tokens[i]));
  let o = 0;
  for (let t = start; t < n; t++) {
    for (let oi = 0; oi < h.orders.length; oi++) {
      const ord = h.orders[oi];
      const window = [];
      for (let j = 0; j < ord; j++) window.push(tok(t - j));
      for (let hd = 0; hd < h.H; hd++) {
        const m = h.mult[oi][hd];
        let mix = 0n;
        for (let j = 0; j < ord; j++) mix ^= window[j] * m[j];
        mix ^= mix >> 15n;
        out[o++] = Number(BigInt(hd) * h.P[oi] + (mix % h.P[oi]));
      }
    }
  }
  return out;
}
