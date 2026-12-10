// Monta o kit do HUD (estilo A) a partir das peças da IA (pasta raw, fundo magenta).
// Regra única: 1 pixel de arte = 2 px de tela. Cada peça é reduzida para o tamanho em que aparece no jogo.
// Uso: node scripts/hud-kit/build.cjs <pasta raw> <pasta saída>
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { load, keyMagenta, bbox, components } = require('./lib.cjs');

/** largura em pixels de arte (tela = x2) */
const PIECES = {
  bar: { src: "bar", w: 200 },
  plaque: { src: "plaque", w: 48 },
  medallion: { src: "medallion", w: 52 },
  shield: { src: "shield", w: 22 },
  xpframe: { src: "xpframe", w: 112 },
  tile: { src: "tile", w: 44 },
  tileon: { src: "tileon", w: 47 },
  card: { src: "card", w: 64 },
  // leva 2: janelas e botões
  window: { src: "window", w: 112 },
  title: { src: "title", w: 130 },
  "btn-green": { src: "btngreen", w: 84 },
  "btn-wood": { src: "btnwood", w: 84 },
  "btn-gold": { src: "btngold", w: 84 },
  "btn-red": { src: "btnred", w: 84 },
  "btn-off": { src: "btnoff", w: 84 },
  inset: { src: "inset", w: 64 },
  slot: { src: "slot", w: 28 },
  close: { src: "close", w: 23 },
  // leva 4: Prova do dia
  answer: { src: "answer", w: 120 },
  "answer-ok": { src: "answerok", w: 120 },
  "answer-bad": { src: "answerbad", w: 120 },
  disco: { src: "coin", w: 20 },
  page: { src: "page", w: 64 },
  rod: { src: "rod", w: 160 },
  // retrato do Sábio no medalhão (rosto pede mais pixels: 1 pixel de arte = 1 px de tela)
  "sabio-face": { src: "sabioface", w: 64 },
  // leva 5: quadro do Recado
  chalkboard: { src: "chalkboard", w: 120 },
};
const SHEETS = {
  icons: { each: 32, names: ['dock-casa', 'dock-mina', 'dock-mercado', 'dock-mochila', 'dock-vila'] },
  seals: { each: 16, names: ['seal-lock', 'seal-done', 'seal-wait', 'seal-star', 'seal-must', 'seal-challenge', 'seal-open', 'seal-heart'] },
  tabicons: { each: 24, names: ['tab-forjar', 'tab-obras', 'tab-semana', 'tab-mes', 'tab-treinos', 'tab-createai', 'tab-recordes', 'tab-ferramentas', 'tab-conquistas', 'tab-trofeus'] },
  pips: { each: 12, names: ['pip-empty', 'pip-now', 'pip-right', 'pip-wrong'] },
  subjects: { each: 24, names: ['subj-matematica', 'subj-ciencias', 'subj-ingles', 'subj-historia', 'subj-geografia', 'subj-futebol', 'subj-tema', 'subj-arte'] },
  smallicons: { each: 23, names: ['btn-som', 'btn-mudo', 'btn-tela', 'btn-sair', 'btn-conversa', 'btn-placa', 'btn-play'] },
};

async function finish(rgba, w, h, outW, file, colors = 40) {
  const outH = Math.max(1, Math.round((h * outW) / w));
  // redução com média ponderada, depois alfa duro e paleta travada (sem dithering)
  const small = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .resize(outW, outH, { kernel: 'lanczos3' }).raw().toBuffer();
  for (let i = 3; i < small.length; i += 4) small[i] = small[i] >= 140 ? 255 : 0;
  await sharp(small, { raw: { width: outW, height: outH, channels: 4 } })
    .png({ palette: true, colors, dither: 0, compressionLevel: 9 }).toFile(file);
  return { w: outW, h: outH };
}

function crop(img, b) {
  const out = Buffer.alloc(b.w * b.h * 4);
  for (let y = 0; y < b.h; y++) img.data.copy(out, y * b.w * 4, ((b.y + y) * img.w + b.x) * 4, ((b.y + y) * img.w + b.x + b.w) * 4);
  return out;
}

/** Ícones da folha que vieram encostados viram uma peça só: corta na coluna mais vazia do meio. */
function splitWide(img, parts, want) {
  const out = [...parts];
  while (out.length < want) {
    const med = [...out].map((p) => p.w).sort((a, b) => a - b)[Math.floor(out.length / 2)];
    const k = out.findIndex((p) => p.w > med * 1.6);
    if (k < 0) break;
    const p = out[k];
    let best = -1, bestN = Infinity;
    for (let x = Math.floor(p.w * 0.3); x < Math.ceil(p.w * 0.7); x++) {
      let n = 0;
      for (let y = 0; y < p.h; y++) if (img.data[((p.y + y) * img.w + p.x + x) * 4 + 3] > 0) n++;
      if (n < bestN) { bestN = n; best = x; }
    }
    const a = { x: p.x, y: p.y, w: best, h: p.h }, b = { x: p.x + best, y: p.y, w: p.w - best, h: p.h };
    out.splice(k, 1, a, b);
  }
  return out.map((p) => bbox(img, p.x, p.y, p.x + p.w, p.y + p.h));
}

(async () => {
  const [RAW, OUT] = process.argv.slice(2);
  fs.mkdirSync(OUT, { recursive: true });
  const manifest = {};
  for (const [id, cfg] of Object.entries(PIECES)) {
    const img = keyMagenta(await load(path.join(RAW, `${cfg.src}.png`)));
    const b = bbox(img);
    manifest[id] = await finish(crop(img, b), b.w, b.h, cfg.w, path.join(OUT, `${id}.png`));
  }
  for (const [id, cfg] of Object.entries(SHEETS)) {
    const img = keyMagenta(await load(path.join(RAW, `${id}.png`)));
    const parts = splitWide(img, components(img, 2000), cfg.names.length);
    if (parts.length !== cfg.names.length) console.warn(id, 'esperava', cfg.names.length, 'achou', parts.length, parts.map((p) => p.w + 'x' + p.h).join(' '));
    // mesma escala para todos os ícones da folha: pela maior dimensão do maior ícone
    const maxDim = Math.max(...parts.map((p) => Math.max(p.w, p.h)));
    for (let k = 0; k < Math.min(parts.length, cfg.names.length); k++) {
      const p = parts[k];
      const outW = Math.max(4, Math.round((p.w * cfg.each) / maxDim));
      manifest[cfg.names[k]] = await finish(crop(img, p), p.w, p.h, outW, path.join(OUT, `${cfg.names[k]}.png`));
    }
  }
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
  console.log(JSON.stringify(manifest));
})();
