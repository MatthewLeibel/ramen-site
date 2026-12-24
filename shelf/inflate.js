// Unpacks DEFLATE (what ZIP and gzip files are packed with) by hand, for browsers without DecompressionStream. Loaded only there.
// A piece at a time: a big export is never held unpacked as a whole.

const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], FAST = 9, BACK = 32768, PIECE = 1 << 20, WRONG = "not packed as expected";

/** The lengths of the codes -> a table for short codes, and the counts that long ones are read with */
function codes(lengths) {
  const count = new Uint16Array(16), next = new Uint16Array(16), start = new Uint16Array(16), sym = new Uint16Array(lengths.length), quick = new Uint16Array(1 << FAST); for (const l of lengths) count[l]++; count[0] = 0;
  for (let l = 1, code = 0; l < 16; l++) { code = (code + count[l - 1]) << 1; start[l] = code; next[l] = next[l - 1] + count[l - 1]; }
  const at = Uint16Array.from(next), code = Uint16Array.from(start);
  lengths.forEach((l, s) => { if (!l) return; sym[at[l]++] = s; let c = code[l]++, r = 0; if (l > FAST) return; for (let i = 0; i < l; i++) { r = (r << 1) | (c & 1); c >>= 1; } for (; r < 1 << FAST; r += 1 << l) quick[r] = (s << 4) | l; });
  return { count, sym, quick };
}
let plain = null;
/** What was packed, piece by piece: every call gives the next bytes (about a megabyte), null at the end */
export function pieces(src) {
  const out = new Uint8Array(BACK + PIECE + 65536 + 258); let at = 0, hold = 0, bit = 0, n = 0, from = 0, lit = null, dist = null, last = 0, over = false;
  const bits = (k) => { while (bit < k) { hold |= (src[at++] || 0) << bit; bit += 8; } const v = hold & ((1 << k) - 1); hold >>>= k; bit -= k; return v; };
  const one = (t) => {
    while (bit < 15 && at < src.length) { hold |= src[at++] << bit; bit += 8; }
    const q = t.quick[hold & ((1 << FAST) - 1)]; if (q) { if ((q & 15) > bit) throw new Error(WRONG); hold >>>= q & 15; bit -= q & 15; return q >> 4; }
    let code = 0, first = 0, index = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.count[l]; if (code - c < first) return t.sym[index + code - first]; index += c; first = (first + c) << 1; code <<= 1; } throw new Error(WRONG);
  };
  const block = () => {
    last = bits(1); const kind = bits(2);
    if (kind === 0) { at -= bit >> 3; hold = 0; bit = 0; const k = src[at] | (src[at + 1] << 8); at += 4; if (at + k > src.length) throw new Error(WRONG); out.set(src.subarray(at, at + k), n); n += k; at += k; return; }
    if (kind === 3 || at > src.length + 4) throw new Error(WRONG);
    if (kind === 1) { plain = plain || { lit: codes([...Array(144).fill(8), ...Array(112).fill(9), ...Array(24).fill(7), ...Array(8).fill(8)]), dist: codes(Array(30).fill(5)) }; ({ lit, dist } = plain); return; }
    const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, small = Array(19).fill(0); for (let i = 0; i < c; i++) small[ORDER[i]] = bits(3);
    const t = codes(small), all = []; while (all.length < a + b) { const s = one(t); if (s < 16) all.push(s); else { const v = s === 16 ? all[all.length - 1] : 0, k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); for (let i = 0; i < k; i++) all.push(v); } }
    lit = codes(all.slice(0, a)); dist = codes(all.slice(a, a + b));
  };
  return () => {
    if (over) return null;
    if (n > BACK) { out.copyWithin(0, n - BACK, n); n = from = BACK; }
    while (n < BACK + PIECE) {
      if (!lit) { if (last) { over = true; break; } block(); continue; }
      const s = one(lit); if (s < 256) { out[n++] = s; continue; } if (s === 256) { lit = null; continue; } if (s > 285) throw new Error(WRONG);
      const k = LEN[s - 257] + bits(LX[s - 257]), d = one(dist), back = DIST[d] + bits(DX[d]); if (!(back <= n)) throw new Error(WRONG); for (let i = 0; i < k; i++, n++) out[n] = out[n - back];
    }
    const got = out.slice(from, n); from = n; return got;
  };
}
/** All of it at once */
export function inflate(src) {
  const next = pieces(src), got = []; let size = 0; for (let p; (p = next());) { got.push(p); size += p.length; }
  if (got.length === 1) return got[0]; const all = new Uint8Array(size); let at = 0; for (const p of got) { all.set(p, at); at += p.length; } return all;
}
/** A gzip file: its header, then the same */
export function gunzip(raw) {
  const f = raw[3]; let at = 10; if (f & 4) at += 2 + raw[at] + (raw[at + 1] << 8); if (f & 8) { while (raw[at++]); } if (f & 16) { while (raw[at++]); } if (f & 2) at += 2; return inflate(raw.subarray(at));
}
