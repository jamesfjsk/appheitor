// Base única da arte do jogo: modelos, chamadas às APIs e acabamento. Regras em docs/PADRAO_DE_ARTE.md.
// Nenhum script de arte novo chama a OpenAI ou a PixelLab por conta própria: passa por aqui.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '../..');
const PADRAO = JSON.parse(fs.readFileSync(path.join(__dirname, 'padrao.json'), 'utf8'));

// ---------- chaves e chamadas ----------
function env(name) {
  const line = fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/).find((l) => l.startsWith(name + '='));
  return line ? line.slice(name.length + 1).trim() : '';
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** gpt-image com referências. `mask`: PNG do tamanho da 1ª referência, transparente onde PODE mudar. */
async function openaiEdit({ prompt, refs, mask, size = '1024x1024', quality = PADRAO.modelos.qualidade, model = PADRAO.modelos.openai, background }) {
  const key = env('OPENAI_API_KEY') || env('VITE_OPENAI_API_KEY');
  let last = '';
  for (let t = 0; t < 3; t++) {
    const fd = new FormData();
    fd.append('model', model); fd.append('prompt', prompt); fd.append('size', size); fd.append('quality', quality); fd.append('n', '1');
    if (background) { fd.append('background', background); fd.append('output_format', 'png'); }
    refs.forEach((b, i) => fd.append('image[]', new Blob([b], { type: 'image/png' }), `ref${i}.png`));
    if (mask) fd.append('mask', new Blob([mask], { type: 'image/png' }), 'mask.png');
    try {
      const r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd });
      const j = await r.json();
      if (j.data?.[0]?.b64_json) return { png: Buffer.from(j.data[0].b64_json, 'base64'), usage: j.usage };
      last = `${r.status} ${JSON.stringify(j.error || j).slice(0, 300)}`;
      if (r.status === 400 || r.status === 401 || r.status === 403) break; // pedido errado não melhora repetindo
    } catch (e) { last = e.message; }
    await wait(4000 * (t + 1));
  }
  throw new Error(`${model}: ${last}`);
}

async function pixellab(method, route, body) {
  for (let t = 0; t < 20; t++) {
    const r = await fetch('https://api.pixellab.ai/v2' + route, { method, headers: { Authorization: 'Bearer ' + env('PIXELLAB_API_KEY'), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 429) { await wait(8000); continue; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`pixellab ${route}: ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
    return j;
  }
  throw new Error(`pixellab ${route}: fila cheia`);
}
async function pixellabJob(route, body) {
  const j = await pixellab('POST', route, body);
  const id = j.background_job_id; let res = j;
  if (id) for (let t = 0; t < 120; t++) {
    await wait(6000);
    const b = await pixellab('GET', '/background-jobs/' + id);
    if (b.status === 'completed') { res = b.last_response; break; }
    if (b.status === 'failed') throw new Error(`pixellab ${route}: ${JSON.stringify(b).slice(0, 300)}`);
    if (t === 119) throw new Error(`pixellab ${route}: tempo esgotado`);
  }
  return (res.images || [res.image]).map((q) => Buffer.from((q.base64 || q).replace(/^data:.*?,/, ''), 'base64'));
}
const b64 = (buf) => ({ type: 'base64', base64: buf.toString('base64') });

// ---------- imagem crua ----------
async function load(src) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
const toPng = (img) => sharp(img.data, { raw: { width: img.w, height: img.h, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
async function save(img, file) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, await toPng(img)); }

// ---------- cor (OKLab: distância parecida com a do olho) ----------
const lin = Array.from({ length: 256 }, (_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
function oklab(r, g, b) {
  const R = lin[r], G = lin[g], B = lin[b];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgb2hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/** O tom pesa mais que o brilho: água azul pode escurecer, mas não pode virar roxa. */
const TOM = 4;
function nearest(colors) {
  const pal = colors.map((h) => { const c = hex2rgb(h); return { c, lab: oklab(...c) }; });
  const cache = new Map();
  return (r, g, b) => {
    const k = (r << 16) | (g << 8) | b; let hit = cache.get(k);
    if (!hit) {
      const [L, A, B] = oklab(r, g, b); let best = Infinity;
      for (const p of pal) { const d = (L - p.lab[0]) ** 2 + TOM * ((A - p.lab[1]) ** 2 + (B - p.lab[2]) ** 2); if (d < best) { best = d; hit = { c: p.c, d: Math.sqrt(d) }; } }
      cache.set(k, hit);
    }
    return hit;
  };
}
/** Toda cor vira a mais próxima da paleta; transparência só cheia ou vazia. */
function toPalette(img, colors) {
  const near = nearest(colors); const d = Buffer.from(img.data);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) { d.fill(0, i, i + 4); continue; }
    const { c } = near(d[i], d[i + 1], d[i + 2]); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  return { ...img, data: d };
}

/** Reduz sem misturar cor: cada pixel final recebe a cor que DOMINA a célula dele (nunca a média, que é o que borra). */
function shrink(img, w, h) {
  const out = Buffer.alloc(w * h * 4); const sx = img.w / w, sy = img.h / h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = [];
    for (let yy = Math.floor(y * sy); yy < Math.max(Math.floor(y * sy) + 1, Math.floor((y + 1) * sy)); yy++)
      for (let xx = Math.floor(x * sx); xx < Math.max(Math.floor(x * sx) + 1, Math.floor((x + 1) * sx)); xx++) px.push((yy * img.w + xx) * 4);
    const solid = px.filter((i) => img.data[i + 3] >= 128);
    if (solid.length * 2 < px.length) continue;
    let best = solid[0], bd = Infinity; // medoide: o pixel real mais parecido com todos os outros da célula
    for (const i of solid) { let d = 0; for (const j of solid) d += Math.abs(img.data[i] - img.data[j]) + Math.abs(img.data[i + 1] - img.data[j + 1]) + Math.abs(img.data[i + 2] - img.data[j + 2]); if (d < bd) { bd = d; best = i; } }
    const o = (y * w + x) * 4; out[o] = img.data[best]; out[o + 1] = img.data[best + 1]; out[o + 2] = img.data[best + 2]; out[o + 3] = 255;
  }
  return { data: out, w, h };
}

/** Tira o ruído: pixel sozinho (sem nenhum vizinho igual) vira a cor que mais aparece em volta, se for parecida. */
function despeckle(img, maxDist = 0.09) {
  const { data, w, h } = img; const out = Buffer.from(data); const key = (i) => (data[i + 3] ? (data[i] << 16) | (data[i + 1] << 8) | data[i + 2] : -1);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = (y * w + x) * 4; const k = key(i); if (k < 0) continue;
    const n = new Map(); let same = false;
    for (let dy = -1; dy <= 1 && !same; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const j = i + (dy * w + dx) * 4; const q = key(j); if (q === k) { same = true; break; } if (q >= 0) { const e = n.get(q) || { c: 0, j }; e.c++; n.set(q, e); } }
    if (same || !n.size) continue;
    const top = [...n.values()].sort((a, b) => b.c - a.c)[0];
    const a = oklab(data[i], data[i + 1], data[i + 2]), b = oklab(data[top.j], data[top.j + 1], data[top.j + 2]);
    if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= maxDist) data.copy(out, i, top.j, top.j + 4);
  }
  return { ...img, data: out };
}

module.exports = { ROOT, PADRAO, env, openaiEdit, pixellab, pixellabJob, b64, load, save, toPng, oklab, hex2rgb, rgb2hex, nearest, toPalette, shrink, despeckle, sharp };
