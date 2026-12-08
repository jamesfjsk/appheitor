// Kit do HUD (estilo A, 08/12/2026): utilitários para transformar a saída da IA em pixel art de verdade.
// 1) tira o fundo magenta (chroma), 2) acha o tamanho do pixel da arte, 3) reduz para 1 pixel de arte = 1 px,
// 4) recorta e separa folhas de ícones em peças. Sem desenho à mão (decisão do pai, 15/09).
const sharp = require('sharp');

async function load(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

/** Magenta (#FF00FF) e as franjas dele viram transparentes. */
function keyMagenta(img) {
  const { data } = img;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const mag = Math.min(r, b) - g; // quanto o pixel puxa para magenta
    if (mag > 90 && r > 150 && b > 150) data[i + 3] = 0;
    else if (mag > 60 && r > 120 && b > 120) data[i + 3] = 0; // franja
  }
  return img;
}

function bbox(img, x0 = 0, y0 = 0, x1 = img.w, y1 = img.h) {
  let minX = x1, minY = y1, maxX = -1, maxY = -1;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (img.data[(y * img.w + x) * 4 + 3] > 0) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  return maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

const diff = (d, i, j) => Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]) + Math.abs(d[i + 3] - d[j + 3]);

/** Tamanho do pixel da arte: o período em que as mudanças de cor se alinham melhor. */
function pixelSize(img, box) {
  const changesX = [], changesY = [];
  const { data, w } = img;
  for (let y = box.y; y < box.y + box.h; y += 2) for (let x = box.x + 1; x < box.x + box.w; x++) {
    const i = (y * w + x) * 4; if (diff(data, i, i - 4) > 60) changesX.push(x - box.x);
  }
  for (let x = box.x; x < box.x + box.w; x += 2) for (let y = box.y + 1; y < box.y + box.h; y++) {
    const i = (y * w + x) * 4; if (diff(data, i, i - w * 4) > 60) changesY.push(y - box.y);
  }
  const best = (arr) => {
    let top = { p: 1, phase: 0, score: 0 };
    for (let p = 3; p <= 24; p++) {
      const hist = new Array(p).fill(0);
      for (const c of arr) hist[c % p] += 1;
      for (let ph = 0; ph < p; ph++) {
        const hit = hist[ph] + 0.5 * (hist[(ph + 1) % p] + hist[(ph + p - 1) % p]);
        const score = (hit / arr.length) * p; // concentração acima do acaso
        if (score > top.score * 1.04) top = { p, phase: ph, score };
      }
    }
    return top;
  };
  return { x: best(changesX), y: best(changesY) };
}

/** Reduz para a grade: cada célula vira a cor mais comum dela (sem misturar cores). */
function snap(img, box, p, phX, phY) {
  const ox = box.x + (phX % p), oy = box.y + (phY % p);
  const startX = ox - Math.ceil((ox - box.x) / p) * p, startY = oy - Math.ceil((oy - box.y) / p) * p;
  const cols = Math.ceil((box.x + box.w - startX) / p), rows = Math.ceil((box.y + box.h - startY) / p);
  const out = Buffer.alloc(cols * rows * 4);
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const counts = new Map(); let opaque = 0, total = 0;
    // amostra o miolo da célula (evita as bordas borradas)
    const m = Math.max(0, Math.floor(p * 0.25));
    for (let y = startY + cy * p + m; y < startY + (cy + 1) * p - m; y++) for (let x = startX + cx * p + m; x < startX + (cx + 1) * p - m; x++) {
      if (x < 0 || y < 0 || x >= img.w || y >= img.h) continue;
      const i = (y * img.w + x) * 4; total++;
      if (img.data[i + 3] === 0) continue; opaque++;
      const k = ((img.data[i] >> 3) << 10) | ((img.data[i + 1] >> 3) << 5) | (img.data[i + 2] >> 3);
      const e = counts.get(k) || { n: 0, r: 0, g: 0, b: 0 }; e.n++; e.r += img.data[i]; e.g += img.data[i + 1]; e.b += img.data[i + 2]; counts.set(k, e);
    }
    const o = (cy * cols + cx) * 4;
    if (!total || opaque * 2 < total) { out[o + 3] = 0; continue; }
    let top = null; for (const e of counts.values()) if (!top || e.n > top.n) top = e;
    out[o] = Math.round(top.r / top.n); out[o + 1] = Math.round(top.g / top.n); out[o + 2] = Math.round(top.b / top.n); out[o + 3] = 255;
  }
  return { data: out, w: cols, h: rows };
}

/** Componentes conexos por alfa (para folhas de ícones), já ordenados da esquerda para a direita. */
function components(img, minArea = 400) {
  const seen = new Uint8Array(img.w * img.h); const boxes = [];
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const id = y * img.w + x; if (seen[id] || img.data[id * 4 + 3] === 0) continue;
    let minX = x, maxX = x, minY = y, maxY = y, area = 0; const st = [id]; seen[id] = 1;
    while (st.length) { const c = st.pop(); area++; const cx = c % img.w, cy = (c - cx) / img.w;
      if (cx < minX) minX = cx; if (cx > maxX) maxX = cx; if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= img.w || ny >= img.h) continue; const n = ny * img.w + nx; if (!seen[n] && img.data[n * 4 + 3] > 0) { seen[n] = 1; st.push(n); } } }
    if (area >= minArea) boxes.push({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, area });
  }
  // junta pedaços próximos do mesmo ícone (folhinhas soltas)
  boxes.sort((a, b) => a.x - b.x);
  const merged = [];
  for (const b of boxes) { const last = merged[merged.length - 1];
    if (last && b.x <= last.x + last.w + 6) { const x1 = Math.max(last.x + last.w, b.x + b.w), y1 = Math.max(last.y + last.h, b.y + b.h); last.x = Math.min(last.x, b.x); last.y = Math.min(last.y, b.y); last.w = x1 - last.x; last.h = y1 - last.y; }
    else merged.push({ ...b }); }
  return merged;
}

async function save(img, file) {
  await sharp(img.data, { raw: { width: img.w, height: img.h, channels: 4 } }).png({ compressionLevel: 9, palette: false }).toFile(file);
}

module.exports = { load, keyMagenta, bbox, pixelSize, snap, components, save };
