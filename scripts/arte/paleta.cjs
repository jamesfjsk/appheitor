// Tira a paleta do jogo da arte JÁ APROVADA (não inventa cor). Uso: node scripts/arte/paleta.cjs [n=96]
// Só roda de novo com o OK do pai: mudar a paleta muda a cara do jogo inteiro.
const fs = require('fs'); const path = require('path');
const L = require('./lib.cjs');
const N = Number(process.argv[2] || 96);
const A = path.join(L.ROOT, 'public/assets');
const list = (d, re) => fs.readdirSync(path.join(A, d)).filter((f) => re.test(f)).map((f) => path.join(A, d, f));
// cada família pesa igual, senão o fundo (820 mil pixels) engole o boneco
const FAM = {
  construcoes: list('village/buildings', /\.png$/), boneco: list('char/doll', /\.png$/), npcs: list('char/npc', /\.png$/),
  hud: list('ui/hud', /\.png$/), tunel: list('village/tunnel/zonas', /\.webp$/), itens: list('village/items', /\.png$/),
  fundo: [path.join(A, 'village/scene/backdrop-day.png')],
};
// materiais que não podem sumir na média: rampa de 5 tons tirada direto de um trecho aprovado do fundo [x, y, w, h]
const MATERIAIS = { vermelho: 'ui/hud/btn-red.png', terra: [60, 180, 80, 260], pedraCaminho: [470, 505, 380, 40], grama: [520, 570, 400, 60] };
(async () => {
  const ramps = [];
  for (const m of Object.values(MATERIAIS)) {
    const { data } = await L.load(typeof m === 'string' ? path.join(A, m) : await L.sharp(FAM.fundo[0]).extract({ left: m[0], top: m[1], width: m[2], height: m[3] }).png().toBuffer());
    const px = []; for (let i = 0; i < data.length; i += 4) { const c = [data[i], data[i + 1], data[i + 2]]; if (data[i + 3] > 127) px.push({ c, lab: L.oklab(...c) }); }
    px.sort((a, b) => a.lab[0] - b.lab[0]);
    for (const q of [0.1, 0.3, 0.5, 0.7, 0.9]) { const cut = px.slice(Math.floor((q - 0.05) * px.length), Math.floor((q + 0.05) * px.length)); const mid = (k) => cut.map((z) => z.c[k]).sort((a, b) => a - b)[cut.length >> 1]; ramps.push(L.rgb2hex([mid(0), mid(1), mid(2)])); }
  }
  const bins = new Map();
  for (const files of Object.values(FAM)) {
    const m = new Map(); let total = 0;
    for (const f of files) { const { data } = await L.load(f); for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 200) continue; const k = ((data[i] >> 2) << 12) | ((data[i + 1] >> 2) << 6) | (data[i + 2] >> 2); m.set(k, (m.get(k) || 0) + 1); total++; } }
    for (const [k, n] of m) bins.set(k, (bins.get(k) || 0) + n / total);
  }
  const pts = [...bins].map(([k, w]) => { const c = [((k >> 12) & 63) * 4 + 2, ((k >> 6) & 63) * 4 + 2, (k & 63) * 4 + 2]; return { c, w: Math.sqrt(w), lab: L.oklab(...c) }; });
  const dist = (a, b) => (a[0] - b[0]) ** 2 + 4 * ((a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2); // mesmo peso de tom do lib.cjs
  // sementes espalhadas e sem sorteio: o resultado é sempre o mesmo
  const cen = [pts.reduce((a, b) => (b.w > a.w ? b : a)).lab]; const far = pts.map(() => Infinity);
  while (cen.length < N - ramps.length) { let bi = 0, bv = -1; pts.forEach((p, i) => { far[i] = Math.min(far[i], dist(p.lab, cen[cen.length - 1])); const v = far[i] * p.w; if (v > bv) { bv = v; bi = i; } }); cen.push(pts[bi].lab); }
  let groups;
  for (let it = 0; it < 30; it++) {
    groups = cen.map(() => ({ w: 0, s: [0, 0, 0], pts: [] }));
    for (const p of pts) { let b = 0, bd = Infinity; cen.forEach((c, i) => { const d = dist(p.lab, c); if (d < bd) { bd = d; b = i; } }); const g = groups[b]; g.w += p.w; p.lab.forEach((v, i) => { g.s[i] += v * p.w; }); g.pts.push(p); }
    groups.forEach((g, i) => { if (g.w) cen[i] = g.s.map((v) => v / g.w); });
  }
  // a cor final é uma cor que existe na arte aprovada, não a média
  const colors = [...new Set([...ramps, ...groups.map((g, i) => (g.pts.length ? L.rgb2hex(g.pts.reduce((a, b) => (dist(b.lab, cen[i]) < dist(a.lab, cen[i]) ? b : a)).c) : null)).filter(Boolean)])];
  const hue = (h) => { const [l, a, b] = L.oklab(...L.hex2rgb(h)); const c = Math.hypot(a, b); return [c < 0.025 ? -1 : Math.floor(((Math.atan2(b, a) + Math.PI) / (2 * Math.PI)) * 10), l]; };
  colors.sort((x, y) => { const a = hue(x), b = hue(y); return a[0] - b[0] || a[1] - b[1]; });
  const file = path.join(__dirname, 'padrao.json'); const p = JSON.parse(fs.readFileSync(file, 'utf8')); p.paleta = colors; fs.writeFileSync(file, JSON.stringify(p, null, 2) + '\n');
  const S = 48, cols = 16, rows = Math.ceil(colors.length / cols);
  await L.sharp({ create: { width: cols * S, height: rows * S, channels: 3, background: '#000' } }).composite(colors.map((c, i) => ({ input: { create: { width: S, height: S, channels: 3, background: c } }, left: (i % cols) * S, top: Math.floor(i / cols) * S }))).png().toFile(path.join(L.ROOT, 'docs/arte/paleta.png'));
  console.log(colors.length, 'cores');
})();
