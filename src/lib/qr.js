/* Pure JS Offline QR Code Data-URL Encoder (ECC M, byte mode, v1-v8) */
function rsEncode(data, ecLen) {
  const exp = new Array(512), log = new Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const mul = (a, b) => (a === 0 || b === 0) ? 0 : exp[log[a] + log[b]];
  let gen = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) { next[j] ^= mul(gen[j], exp[i]); next[j + 1] ^= gen[j]; }
    gen = next;
  }
  const res = new Array(ecLen).fill(0);
  data.forEach(d => {
    const factor = d ^ res[0]; res.shift(); res.push(0);
    for (let i = 0; i < ecLen; i++) res[i] ^= mul(gen[gen.length - 2 - i], factor);
  });
  return res;
}

export function generateQrDataUrl(text, px = 210) {
  if (typeof document === 'undefined') return '';
  const RS = {
    1: [26, 10, 1, 16, 0, 0], 2: [44, 16, 1, 28, 0, 0], 3: [70, 26, 1, 44, 0, 0],
    4: [100, 18, 2, 32, 0, 0], 5: [134, 24, 2, 43, 0, 0], 6: [172, 16, 4, 27, 0, 0],
    7: [196, 18, 4, 31, 0, 0], 8: [242, 22, 2, 38, 2, 39]
  };
  const ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42] };
  const bytes = Array.from(new TextEncoder().encode(text));
  let v = 0;
  for (let i = 1; i <= 8; i++) {
    const t = RS[i];
    if (4 + 8 + bytes.length * 8 <= (t[2] * t[3] + t[4] * t[5]) * 8) { v = i; break; }
  }
  if (!v) return '';

  const [, ecLen, g1n, g1l, g2n, g2l] = RS[v];
  const dataCw = g1n * g1l + g2n * g2l;
  const bits = [];
  const push = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  push(4, 4); push(bytes.length, 8); bytes.forEach(b => push(b, 8));
  const cap = dataCw * 8;
  for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  for (let p = 0; bits.length < cap; p++) push(p % 2 ? 0x11 : 0xEC, 8);

  const cw = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    cw.push(b);
  }
  const blocks = [];
  let pos = 0;
  for (let i = 0; i < g1n; i++) { blocks.push(cw.slice(pos, pos + g1l)); pos += g1l; }
  for (let i = 0; i < g2n; i++) { blocks.push(cw.slice(pos, pos + g2l)); pos += g2l; }
  const ecc = blocks.map(b => rsEncode(b, ecLen));
  const final = [];
  const maxLen = Math.max(...blocks.map(b => b.length));
  for (let i = 0; i < maxLen; i++) blocks.forEach(b => { if (i < b.length) final.push(b[i]); });
  for (let i = 0; i < ecLen; i++) ecc.forEach(b => final.push(b[i]));

  const size = 17 + 4 * v;
  const m = Array.from({ length: size }, () => new Array(size).fill(null));
  const fn = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (r, c, val) => { if (r >= 0 && r < size && c >= 0 && c < size) { m[r][c] = val; fn[r][c] = true; } };
  const finder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const rr = r0 + r, cc = c0 + c;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      const inner = (r >= 0 && r <= 6 && (c === 0 || c === 6)) || (c >= 0 && c <= 6 && (r === 0 || r === 6)) || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
      set(rr, cc, inner ? 1 : 0);
    }
  };
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
  for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0 ? 1 : 0); set(i, 6, i % 2 === 0 ? 1 : 0); }
  const al = ALIGN[v];
  for (let i = 0; i < al.length; i++) for (let j = 0; j < al.length; j++) {
    const r = al[i], c = al[j];
    if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)) continue;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) === 1 ? 0 : 1);
  }
  for (let i = 0; i < 9; i++) { if (m[8][i] === null) set(8, i, 0); if (m[i][8] === null) set(i, 8, 0); }
  for (let i = 0; i < 8; i++) { set(8, size - 1 - i, 0); set(size - 1 - i, 8, 0); }
  set(size - 8, 8, 1);

  if (v >= 7) {
    let rem = v;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1F25);
    const vb = (v << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = (vb >> i) & 1;
      set(size - 11 + (i % 3), Math.floor(i / 3), bit);
      set(Math.floor(i / 3), size - 11 + (i % 3), bit);
    }
  }
  let bitIdx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const r = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (fn[r][c]) continue;
        let val = bitIdx < final.length * 8 ? (final[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1 : 0;
        bitIdx++;
        if ((r + c) % 2 === 0) val ^= 1;
        m[r][c] = val;
      }
    }
  }
  let rem = 0;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
  const fbits = rem ^ 0x5412;
  const fb = i => (fbits >> (14 - i)) & 1;
  for (let i = 0; i <= 5; i++) m[8][i] = fb(i);
  m[8][7] = fb(6); m[8][8] = fb(7); m[7][8] = fb(8);
  for (let i = 9; i < 15; i++) m[14 - i][8] = fb(i);
  for (let i = 0; i < 8; i++) m[size - 1 - i][8] = fb(i);
  for (let i = 8; i < 15; i++) m[8][size - 15 + i] = fb(i);
  m[size - 8][8] = 1;

  const quiet = 4, n = size + quiet * 2;
  const scale = Math.max(4, Math.round(px * 2 / n));
  const canvas = document.createElement('canvas');
  canvas.width = n * scale; canvas.height = n * scale;
  const g = canvas.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#2B150E';
  for (let r = 0; r < size; r++) for (let col = 0; col < size; col++) {
    if (m[r][col]) g.fillRect((col + quiet) * scale, (r + quiet) * scale, scale, scale);
  }
  return canvas.toDataURL('image/png');
}
