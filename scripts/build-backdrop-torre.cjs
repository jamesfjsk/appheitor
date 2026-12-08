// Uso: node scripts/build-backdrop-torre.cjs public/assets/village/scene/backdrop-day.png public/assets/village/scene/backdrop-day-torre.png [mask.png]
// Apaga a torre de madeira pintada no fundo (x 1080-1148, y 44-142). O jogo usa esta versão quando a Torre de pedra existe:
// antes, as duas apareciam uma sobre a outra (print do pai, 08/12/2026).
const sharp = require("sharp");
const [, , src, out, maskOut] = process.argv;
const R = { x0: 1080, y0: 44, x1: 1148, y1: 142 };
function hsv(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const d = mx - mn; let h = 0; if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return { h, s: mx ? d / mx : 0, v: mx / 255 }; }
(async () => {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width; const px = (x, y) => (y * W + x) * 4;
  const mask = new Uint8Array(W * info.height);
  for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) {
    const i = px(x, y); const { h, s, v } = hsv(data[i], data[i + 1], data[i + 2]);
    const wood = h >= 8 && h <= 72 && s >= 0.28 && v <= 0.8 && v >= 0.12;
    const ink = v < 0.2 && s < 0.6;
    if (wood || ink) mask[y * W + x] = 1;
  }
  // fecha buracos: o vão entre as tábuas e o X do meio também é torre
  for (let pass = 0; pass < 2; pass++) {
    const m2 = mask.slice();
    for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) {
      if (mask[y * W + x]) continue;
      let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (mask[(y + dy) * W + x + dx]) n++;
      if (n >= 5) m2[y * W + x] = 1;
    }
    mask.set(m2);
  }
  // só o maior pedaço (as manchas marrons das pedras ficam)
  {
    const seen = new Uint8Array(mask.length); let best = null;
    for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) {
      const k0 = y * W + x; if (!mask[k0] || seen[k0]) continue;
      const comp = []; const st = [k0]; seen[k0] = 1;
      while (st.length) { const k = st.pop(); comp.push(k); const cx = k % W, cy = (k - cx) / W;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = cx + dx, ny = cy + dy; if (nx < R.x0 || nx > R.x1 || ny < R.y0 || ny > R.y1) continue; const kk = ny * W + nx; if (mask[kk] && !seen[kk]) { seen[kk] = 1; st.push(kk); } } }
      if (!best || comp.length > best.length) best = comp;
    }
    mask.fill(0); for (const k of best) mask[k] = 1;
  }
  // silhueta cheia acima do platô: o que se via pelo vão também era a torre
  for (let y = R.y0; y <= 128; y++) { let a = -1, b = -1; for (let x = R.x0; x <= R.x1; x++) if (mask[y * W + x]) { if (a < 0) a = x; b = x; } if (a >= 0) for (let x = a; x <= b; x++) mask[y * W + x] = 1; }
  // dilata 1px (contorno antialias)
  const m3 = mask.slice();
  for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) if (mask[y * W + x]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) m3[(y + dy) * W + x + dx] = 1;
  mask.set(m3);
  // mais 2px acima do platô: contorno cinza do telhado e lanternas
  for (let pass = 0; pass < 2; pass++) {
    const m4 = mask.slice();
    for (let y = R.y0; y <= 128; y++) for (let x = R.x0; x <= R.x1; x++) if (mask[y * W + x]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const ny = y + dy; if (ny <= 128) m4[ny * W + x + dx] = 1; }
    mask.set(m4);
  }
  if (maskOut) {
    const vis = Buffer.from(data);
    for (let y = 0; y < info.height; y++) for (let x = 0; x < W; x++) if (mask[y * W + x]) { const i = px(x, y); vis[i] = 255; vis[i + 1] = 0; vis[i + 2] = 255; }
    await sharp(vis, { raw: info }).extract({ left: 1060, top: 30, width: 110, height: 125 }).resize(440, 500, { kernel: 'nearest' }).png().toFile(maskOut);
  }
  // preenche linha a linha espelhando o cenário do lado mais perto (mantém a textura do pixel art)
  const orig = Buffer.from(data);
  for (let y = R.y0; y <= R.y1 + 1; y++) {
    let x = R.x0 - 1;
    while (x <= R.x1 + 1) {
      if (!mask[y * W + x]) { x++; continue; }
      let e = x; while (mask[y * W + e]) e++;
      const xl = x - 1, xr = e; // conhecidos
      const run = e - x;
      for (let q = x; q < e; q++) {
        const dl = q - xl, dr = xr - q;
        const srcX = dl <= dr ? xl - (dl - 1) : xr + (dr - 1);
        const si = (y * W + Math.max(0, Math.min(W - 1, srcX))) * 4; const di = (y * W + q) * 4;
        // perto do meio, mistura os dois lados para não marcar costura
        const t = run > 4 ? Math.max(0, 1 - Math.abs(dl - dr) / 3) : 0;
        const oi = (y * W + Math.max(0, Math.min(W - 1, dl <= dr ? xr + (dr - 1) : xl - (dl - 1)))) * 4;
        for (let c = 0; c < 3; c++) data[di + c] = Math.round(orig[si + c] * (1 - t * 0.5) + orig[oi + c] * (t * 0.5));
        data[di + 3] = 255;
      }
      x = e;
    }
  }
  await sharp(data, { raw: info }).png({ compressionLevel: 9, palette: false }).toFile(out);
  console.log('ok, masked', mask.reduce((a, b) => a + b, 0));
})();
