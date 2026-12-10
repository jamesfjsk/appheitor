// Porteiro da arte: reprova o que foge do padrão ANTES de alguém olhar. Regras em docs/PADRAO_DE_ARTE.md.
// node scripts/arte/porteiro.cjs <classe> <arquivo.png> [mais arquivos]
// node scripts/arte/porteiro.cjs <classe> <novo.png> --base <aprovado.png> --zonas "x,y,w,h;x,y,w,h"   (nada muda fora das zonas)
const L = require('./lib.cjs');

/** "x,y,w,h;x,y,w,h" -> função que diz se o pixel pode mudar. */
function zonas(txt) {
  const z = txt.split(';').map((s) => s.split(',').map(Number));
  if (z.some((r) => r.length !== 4 || r.some(Number.isNaN))) throw new Error('zonas: use "x,y,w,h;x,y,w,h"');
  return (x, y) => z.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
}

/** Cores que só existem na peça trocada (na maior parte dentro da zona): é o material antigo. Cresce só por pixel encostado, então o olho da mesma cor não entra. */
function materialDaPeca(base, livre) {
  const n = new Map();
  for (let y = 0; y < base.h; y++) for (let x = 0; x < base.w; x++) { const i = (y * base.w + x) * 4; if (base.data[i + 3] < 128) continue; const k = (base.data[i] << 16) | (base.data[i + 1] << 8) | base.data[i + 2]; const e = n.get(k) || [0, 0]; e[livre(x, y) ? 0 : 1]++; n.set(k, e); }
  return new Set([...n].filter(([, [d, f]]) => d >= 4 && d / (d + f) >= 0.5).map(([k]) => k));
}
/** Estica a zona até o fim da peça antiga, para não sobrar pedaço dela (caso real: pontas do chapéu de palha, 10/12/2026). */
function crescer(base, livre) {
  const mat = materialDaPeca(base, livre); const { w, h, data } = base; const z = new Uint8Array(w * h); const fila = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (livre(x, y)) { z[y * w + x] = 1; fila.push([x, y]); }
  while (fila.length) { const [x, y] = fila.pop(); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h || z[Y * w + X]) continue; const i = (Y * w + X) * 4; if (data[i + 3] > 127 && mat.has((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])) { z[Y * w + X] = 1; fila.push([X, Y]); } } }
  return (x, y) => z[y * w + x] === 1;
}

/** Quantos pixels mudaram fora da zona permitida, sobre o total do desenho fora dela. */
function mudouFora(novo, base, livre) {
  let n = 0, tot = 0;
  for (let y = 0; y < base.h; y++) for (let x = 0; x < base.w; x++) {
    if (livre(x, y)) continue; const i = (y * base.w + x) * 4; const a = base.data[i + 3] > 127, b = novo.data[i + 3] > 127;
    if (!a && !b) continue; tot++;
    if (a !== b || Math.abs(novo.data[i] - base.data[i]) + Math.abs(novo.data[i + 1] - base.data[i + 1]) + Math.abs(novo.data[i + 2] - base.data[i + 2]) > 24) n++;
  }
  return { n, pct: tot ? n / tot : 0 };
}

function conferir(img, classe, { base, livre } = {}) {
  const C = L.PADRAO.classes[classe]; if (!C) throw new Error(`classe desconhecida: ${classe} (${Object.keys(L.PADRAO.classes).join(', ')})`);
  const { data, w, h } = img; const erros = [];
  if (C.tamanhos && !C.tamanhos.some(([a, b]) => a === w && b === h)) erros.push(`tamanho ${w}x${h} (aceita ${C.tamanhos.map((t) => t.join('x')).join(', ')})`);
  const pal = new Set(L.PADRAO.paleta.map((c) => parseInt(c.slice(1), 16)));
  if (base) for (let i = 0; i < base.data.length; i += 4) if (base.data[i + 3] > 127) pal.add((base.data[i] << 16) | (base.data[i + 1] << 8) | base.data[i + 2]); // a base aprovada pode usar as cores dela
  const cores = new Set(); let semi = 0, vazio = 0, fora = 0, cheio = 0, ruido = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, a = data[i + 3]; if (a === 0) { vazio++; continue; } if (a < 255) semi++; cheio++;
    const k = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]; cores.add(k); if (!pal.has(k)) fora++;
    let viz = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = (Y * w + X) * 4; if (data[j + 3] && ((data[j] << 16) | (data[j + 1] << 8) | data[j + 2]) === k) { viz = 1; break; } }
    if (!viz) ruido++;
  }
  if (semi) erros.push(`${semi} pixels meio transparentes (borda borrada)`);
  if (fora) erros.push(`${fora} pixels fora da paleta do jogo`);
  if (cores.size > C.maxCores && !base) erros.push(`${cores.size} cores (máximo ${C.maxCores})`);
  const lim = C.ruidoMax ?? L.PADRAO.limites.ruidoMax;
  if (ruido / Math.max(1, cheio) > lim && !base) erros.push(`ruído ${(100 * ruido / cheio).toFixed(0)}% de pixels sozinhos (máximo ${lim * 100}%)`);
  if (C.fundo === 'transparente' && !vazio) erros.push('fundo não está transparente');
  if (C.fundo === 'cheio' && vazio) erros.push('cenário com buraco transparente');
  if (C.fundo === 'transparente') { let b = 0; for (let x = 0; x < w; x++) b += (data[x * 4 + 3] > 0) + (data[((h - 1) * w + x) * 4 + 3] > 0); for (let y = 0; y < h; y++) b += (data[y * w * 4 + 3] > 0) + (data[(y * w + w - 1) * 4 + 3] > 0); if (b && classe !== 'hud') erros.push('desenho encosta na borda (cortado?)'); }
  if (base) {
    if (base.w !== w || base.h !== h) erros.push('tamanho diferente da base aprovada');
    else { const m = mudouFora(img, base, livre || (() => false)); if (m.n) erros.push(`${m.n} pixels (${(100 * m.pct).toFixed(1)}%) mudaram fora da zona permitida`); }
  }
  return { ok: !erros.length, erros, cores: cores.size, ruido: ruido / Math.max(1, cheio) };
}
module.exports = { conferir, zonas, crescer, mudouFora };

if (require.main === module) (async () => {
  const a = process.argv.slice(2); const opt = (n) => { const i = a.indexOf('--' + n); return i < 0 ? null : a.splice(i, 2)[1]; };
  const baseF = opt('base'), z = opt('zonas'); const [classe, ...files] = a;
  if (!classe || !files.length) { console.error('uso: porteiro.cjs <classe> <arquivo.png> [--base aprovado.png --zonas "x,y,w,h"]'); process.exit(2); }
  const base = baseF ? await L.load(baseF) : undefined; let ruim = 0;
  for (const f of files) { const r = conferir(await L.load(f), classe, { base, livre: z ? crescer(base, zonas(z)) : undefined }); if (!r.ok) ruim++; console.log(r.ok ? 'PASSOU ' : 'REPROVADO', f, `(${r.cores} cores)`, r.erros.map((e) => `\n   - ${e}`).join('')); }
  process.exit(ruim ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
