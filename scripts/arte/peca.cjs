// Muda UMA parte de uma arte aprovada sem tocar no resto. Regras em docs/PADRAO_DE_ARTE.md.
// node scripts/arte/peca.cjs --classe personagem --base a.png --zonas "x,y,w,h;..." --pedido "red wool hat" --saida pasta/nome [--n 4]
// Sai: nome-1.png..nome-n.png (só os que passam no porteiro) e nome-prancha.png (base + candidatos) para o pai escolher.
const fs = require('fs'); const path = require('path');
const L = require('./lib.cjs'); const { conferir, zonas, crescer, mudouFora } = require('./porteiro.cjs'); const { keyMagenta } = require('../hud-kit/lib.cjs');
const LADO = 1024;

/** Base ampliada em pixels inteiros sobre magenta, e a máscara (transparente = pode mudar). */
async function preparar(base, livre) {
  const k = Math.floor(LADO / Math.max(base.w, base.h)); const ox = Math.floor((LADO - base.w * k) / 2), oy = Math.floor((LADO - base.h * k) / 2);
  const ref = Buffer.alloc(LADO * LADO * 4), mask = Buffer.alloc(LADO * LADO * 4, 255);
  for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) {
    const o = (y * LADO + x) * 4, bx = Math.floor((x - ox) / k), by = Math.floor((y - oy) / k); const dentro = bx >= 0 && by >= 0 && bx < base.w && by < base.h; const i = dentro ? (by * base.w + bx) * 4 : -1;
    if (i >= 0 && base.data[i + 3] > 127) base.data.copy(ref, o, i, i + 3); else { ref[o] = 255; ref[o + 1] = 0; ref[o + 2] = 255; } ref[o + 3] = 255;
    if (dentro && livre(bx, by)) mask[o + 3] = 0;
  }
  const img = (d) => ({ data: d, w: LADO, h: LADO });
  return { ref: await L.toPng(img(ref)), mask: await L.toPng(img(mask)), k, ox, oy };
}
/** Volta ao tamanho do jogo, na grade da base. */
async function reduzir(png, base, { k, ox, oy }) {
  const cut = await L.sharp(png).resize(LADO, LADO, { fit: 'fill', kernel: 'nearest' }).extract({ left: ox, top: oy, width: base.w * k, height: base.h * k }).png().toBuffer();
  return L.shrink(keyMagenta(await L.load(cut)), base.w, base.h);
}
/** Fora da zona, o pixel aprovado volta sempre. Dentro, cor da paleta do jogo ou da própria base. */
function juntar(novo, base, livre) {
  const cores = new Set(L.PADRAO.paleta); for (let i = 0; i < base.data.length; i += 4) if (base.data[i + 3] > 127) cores.add(L.rgb2hex([base.data[i], base.data[i + 1], base.data[i + 2]]));
  const q = L.toPalette(novo, [...cores]); const out = Buffer.from(base.data);
  for (let y = 0; y < base.h; y++) for (let x = 0; x < base.w; x++) if (livre(x, y)) q.data.copy(out, (y * base.w + x) * 4, (y * base.w + x) * 4, (y * base.w + x) * 4 + 4);
  return { data: out, w: base.w, h: base.h };
}
const pedir = (pedido) => `Edit this pixel art game sprite. ONLY change this: ${pedido}. Everything else stays pixel-identical: same face, same eyes, same skin, same hair, same body, same clothes, same pose, same size and same position on the canvas. ${L.PADRAO.estilo} The background stays a perfectly flat solid pure magenta (#FF00FF) and magenta never appears inside the art.`;

async function prancha(itens, file, z = 6) {
  const w = itens[0].img.w * z, h = itens[0].img.h * z; const c = [];
  for (let i = 0; i < itens.length; i++) c.push({ input: await L.sharp(await L.toPng(itens[i].img)).resize(w, h, { kernel: 'nearest' }).png().toBuffer(), left: i * (w + 12), top: 0 });
  await L.sharp({ create: { width: itens.length * (w + 12) - 12, height: h, channels: 3, background: '#2f5d3a' } }).composite(c).png().toFile(file);
}
module.exports = { preparar, reduzir, juntar, pedir, prancha };

if (require.main === module) (async () => {
  const a = process.argv.slice(2); const opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
  const classe = opt('classe'), baseF = opt('base'), z = opt('zonas'), pedido = opt('pedido'), saida = opt('saida'), n = Number(opt('n', 4));
  if (!classe || !baseF || !z || !pedido || !saida) { console.error('faltou: --classe --base --zonas --pedido --saida'); process.exit(2); }
  const base = await L.load(baseF); const livre = crescer(base, zonas(z)); const p = await preparar(base, livre); fs.mkdirSync(path.dirname(saida), { recursive: true });
  const bons = [];
  await Promise.all(Array.from({ length: n }, async (_, i) => {
    try {
      const { png } = await L.openaiEdit({ prompt: pedir(pedido), refs: [p.ref], mask: p.mask });
      const cru = await reduzir(png, base, p); const img = juntar(cru, base, livre); const r = conferir(img, classe, { base, livre });
      console.log(`${i + 1}: a IA tinha mudado ${(100 * mudouFora(cru, base, livre).pct).toFixed(0)}% fora da zona; depois da trava:`, r.ok ? 'PASSOU' : 'REPROVADO ' + r.erros.join('; '));
      if (r.ok) { await L.save(img, `${saida}-${i + 1}.png`); bons.push({ i, img }); }
    } catch (e) { console.log(`${i + 1}:`, e.message); }
  }));
  bons.sort((x, y) => x.i - y.i); if (bons.length) await prancha([{ img: base }, ...bons], `${saida}-prancha.png`);
  process.exit(bons.length ? 0 : 1);
})().catch((e) => { console.error(e.message); process.exit(2); });
