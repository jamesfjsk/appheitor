// Um quadro por chamada, com a referência do personagem (modelo em scripts/arte/padrao.json). Uso: node scripts/gpt-frames.cjs <personagem> [acao]
const fs = require('fs'); const path = require('path');
const APP = require('path').resolve(__dirname, '..');
const sharp = require('sharp');
const { openaiEdit } = require('./arte/lib.cjs');
const cfg = JSON.parse(fs.readFileSync(path.join(APP, 'docs/arte/quadros.json'), 'utf8'));
fs.mkdirSync(path.join(APP, 'docs/arte/quadros'), { recursive: true });
const [charName, onlyAction] = process.argv.slice(2);
const c = cfg[charName];
if (!c) { console.error('personagem desconhecido'); process.exit(1); }
(async () => {
  const ref = await sharp(path.join(APP, c.ref)).resize(512, 512, { kernel: 'nearest', fit: 'contain', background: { r: 255, g: 0, b: 255, alpha: 1 } }).png().toBuffer();
  for (const [action, poses] of Object.entries(c.actions)) {
    if (onlyAction && action !== onlyAction) continue;
    for (let i = 0; i < poses.length; i++) {
      const outFile = path.join(APP, 'docs/arte/quadros', `frame-${charName}-${action}-${i}.png`);
      if (fs.existsSync(outFile)) { console.log(charName, action, i, 'existe'); continue; }
      const prompt = `Pixel art of EXACTLY this same character (${c.desc}), ${poses[i]}. Single character, full body, centered, seen from the side, on a flat solid magenta (#FF00FF) background with generous empty margin all around (character about 60% of the image height). Clean 1px black outline, flat shading, same limited palette as the reference, no text, no ground shadow.`;
      // opaco: frames-to-sheet.cjs recorta pelo magenta
      try { fs.writeFileSync(outFile, (await openaiEdit({ prompt, refs: [ref], background: 'opaque' })).png); } catch (e) { console.log(charName, action, i, 'erro', e.message); continue; }
      console.log(charName, action, i, 'ok');
    }
  }
})().catch((e) => { console.error(e); process.exit(1); });
