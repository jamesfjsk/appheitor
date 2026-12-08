// Ícones das picaretas com UMA silhueta só (08/12/2026).
// Antes cada ícone veio de um prompt diferente do PixelLab e saíram cinco desenhos (a de ferro parecia martelo).
// Agora todas derivam de items/diamond-pickaxe.png: o cabo fica, a cabeça e o pomo trocam de rampa de material.
// As rampas são as mesmas dos overlays da mão (scripts/paint-pickaxe-overlays.py).
// Uso: node scripts/build-pickaxe-icons.cjs [pasta-de-prévia]
const path = require('path');
const sharp = require('sharp');

const ITEMS = path.resolve(__dirname, '../public/assets/village/items');
const SRC = path.join(ITEMS, 'diamond-pickaxe.png');

// d = sombra (borda de baixo), m = corpo, l = luz, s = brilho
const RAMPS = {
  madeira: { file: 'pickaxe-madeira.png', d: [86, 56, 30], m: [132, 90, 50], l: [176, 128, 76], s: [212, 172, 116] },
  pedra: { file: 'pickaxe-pedra.png', d: [50, 50, 54], m: [82, 84, 90], l: [118, 120, 128], s: [164, 166, 176] },
  ferro: { file: 'pickaxe-ferro.png', d: [92, 94, 96], m: [165, 171, 173], l: [210, 214, 216], s: [252, 252, 252] },
  ouro: { file: 'pickaxe-ouro.png', d: [150, 98, 8], m: [214, 160, 18], l: [254, 217, 93], s: [255, 247, 214] },
};

const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const isOutline = (r, g, b) => r + g + b < 90;
const isHead = (r, g, b) => b > r + 25 && g > r + 25; // cabeça e pomo do diamante são ciano

(async () => {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const at = (x, y) => (y * W + x) * 4;
  const opaque = (x, y) => x >= 0 && y >= 0 && x < W && y < H && data[at(x, y) + 3] >= 128;
  const outlineAt = (x, y) => opaque(x, y) && isOutline(data[at(x, y)], data[at(x, y) + 1], data[at(x, y) + 2]);
  const outs = [];
  for (const [name, ramp] of Object.entries(RAMPS)) {
    const out = Buffer.from(data);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = at(x, y);
        if (data[i + 3] < 128) continue;
        const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
        if (isOutline(r, g, b) || !isHead(r, g, b)) continue;
        const L = lum(r, g, b);
        let tone = L < 110 ? ramp.m : L <= 215 ? ramp.l : ramp.s;
        if (L < 110 && outlineAt(x, y + 1)) tone = ramp.d; // borda de baixo escurece: volume
        out[i] = tone[0];
        out[i + 1] = tone[1];
        out[i + 2] = tone[2];
        out[i + 3] = 255;
      }
    }
    const file = path.join(ITEMS, ramp.file);
    await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toFile(file);
    outs.push(file);
    console.log(name, '→', path.relative(process.cwd(), file));
  }
  const preview = process.argv[2];
  if (preview) {
    const files = [...outs, SRC];
    const scale = 4;
    const composites = await Promise.all(files.map(async (f, k) => ({
      input: await sharp(f).resize(W * scale, H * scale, { kernel: 'nearest' }).png().toBuffer(),
      left: k * (W * scale + 8),
      top: 0,
    })));
    await sharp({ create: { width: files.length * (W * scale + 8), height: H * scale, channels: 4, background: '#241e1a' } })
      .composite(composites).png().toFile(preview);
    console.log('prévia →', preview);
  }
})().catch((e) => { console.error(e); process.exit(1); });
