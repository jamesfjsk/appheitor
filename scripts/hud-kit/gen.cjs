// Gera as peças do kit A (HUD) com gpt-image-2, usando a imagem aprovada pelo pai (estilo A, 08/12/2026) como referência.
// Uso: node scripts/hud-kit/gen.cjs .env design/hud-2026-12/raw/ref-estilo-a.png design/hud-2026-12/raw [peça,peça]
// O modelo não faz fundo transparente: pede magenta chapado, e build.cjs recorta.
const fs = require('fs'); const path = require('path');
const env = fs.readFileSync(process.argv[2], 'utf8');
// OPENAI_API_KEY (só scripts); a VITE_ antiga ainda serve até ser apagada do .env (auditoria, seção 8).
const key = (env.match(/^OPENAI_API_KEY=(\S+)/m) || env.match(/^VITE_OPENAI_API_KEY=(\S+)/m) || [])[1];
const REF = process.argv[3]; const OUT = process.argv[4]; const only = (process.argv[5] || '').split(',').filter(Boolean);
const STYLE = `The reference image is the approved game HUD style: cozy warm oak wood with iron rivets and brass corners, cream parchment, leafy green and gold accents, crisp premium pixel art with a clear dark outline and consistent chunky pixel size. Produce ONE isolated UI asset in EXACTLY this style and palette, seen perfectly flat and front-on (no perspective, no tilt, no shadow outside the shape), centered, filling most of the canvas, on a perfectly flat, solid pure magenta background (#FF00FF) with no gradient, no texture and no shadow; the magenta must not appear inside the asset. No text, no letters, no numbers, no watermark.`;
const JOBS = {
  bar: ['1536x1024', 'A long horizontal wooden HUD bar frame: dark oak planks inside, a thick carved oak border with small iron rivets, brass corner caps on the four corners, a few small green leaves only on the corners. Perfectly symmetric left/right and top/bottom so it can be 9-sliced and stretched. Aspect about 6:1.'],
  plaque: ['1536x1024', 'A small rectangular counter plaque: dark wood inside, rounded brass rim, tiny rivets left and right. Perfectly symmetric, can be 9-sliced. Aspect about 3:1. Empty inside.'],
  medallion: ['1024x1024', 'A round portrait medallion frame: thick polished brass ring with a dark wood inner ring and small green leaves on the lower left and right. The center is EMPTY (a circular hole filled with the same flat pure magenta #FF00FF) so a portrait can show through.'],
  shield: ['1024x1024', 'A small hexagonal level badge shield: dark wood center, thick brass rim, empty center (no number). Perfectly symmetric.'],
  xpframe: ['1536x1024', 'A horizontal progress bar frame: brass rim with a dark recessed inside channel (empty, dark brown), the right end shaped like a small arrow tip, left end flat. Aspect about 8:1. The inner channel is empty.'],
  roundbtn: ['1024x1024', 'A round game button: wooden face with a thick brass rim and a subtle top highlight, empty face (no icon). Perfectly circular and symmetric.'],
  tile: ['1024x1024', 'A square dock button tile: cream parchment face with soft texture, framed by a carved oak border with brass corner studs. Empty face (no icon). Perfectly symmetric, can be 9-sliced.'],
  tileon: ['1024x1024', 'A square dock button tile in its ACTIVE state: cream parchment face, oak border with brass corner studs, plus a thick glowing golden outer frame. Empty face (no icon). Perfectly symmetric.'],
  card: ['1024x1024', 'A rectangular parchment card panel: cream parchment face with soft stains, a thin carved oak frame with small brass corner pieces and a few green leaves on the top-right corner. Empty face. Can be 9-sliced. Aspect about 4:3.'],
  icons: ['1536x1024', 'A sprite sheet of 5 large game icons in one row, evenly spaced, each the same size, no frames behind them: 1) a small cottage with red roof, 2) an iron pickaxe resting on grey stones, 3) a market stall with red and white striped awning and fruit crates, 4) a brown leather backpack, 5) a folded treasure map with a red X.'],
  smallicons: ['1536x1024', 'A sprite sheet of 7 small UI glyph icons in one row, evenly spaced, same size, cream/brass colored with dark outline, no frames: 1) speaker with sound waves, 2) speaker muted with an X, 3) fullscreen four corner arrows, 4) an open door with an arrow (exit), 5) a speech bubble with heart, 6) a pinned notice letter, 7) a golden play triangle.'],

  // ---- leva 2 (janelas e botões), referência: ref-loja-a.png ----
  window: ['1024x1024', 'A large game WINDOW panel frame: thick carved oak border with brass corner caps and iron rivets along the edges, a few green leaves only on the top-left and top-right corners, the inside filled with dark warm oak planks (horizontal). Perfectly symmetric so it can be 9-sliced. Aspect about 4:3.'],
  title: ['1536x1024', 'A horizontal TITLE plaque banner for a window: cream parchment plate with a thin brass rim and small round rivets on the left and right ends, two small green leaf sprigs on both sides. Empty (no text). Aspect about 4:1. Symmetric.'],
  btngreen: ['1536x1024', 'A rectangular game BUTTON: bright grass-green face with a lighter top highlight row and darker bottom row, thick dark outline, thin brass rim, slightly rounded corners. Empty (no text, no icon). Aspect about 3:1. Symmetric, can be 9-sliced.'],
  btnwood: ['1536x1024', 'A rectangular game BUTTON: warm light-oak wooden face with wood grain, lighter top highlight row and darker bottom row, thick dark outline, thin brass rim, slightly rounded corners. Empty (no text). Aspect about 3:1. Symmetric, can be 9-sliced.'],
  btngold: ['1536x1024', 'A rectangular game BUTTON: shiny gold face with a bright top highlight row and darker amber bottom row, thick dark outline, slightly rounded corners, small sparkle on the top-left. Empty (no text). Aspect about 3:1. Symmetric, can be 9-sliced.'],
  btnred: ['1536x1024', 'A rectangular game BUTTON: brick-red face with a lighter top highlight row and darker bottom row, thick dark outline, thin brass rim, slightly rounded corners. Empty (no text). Aspect about 3:1. Symmetric, can be 9-sliced.'],
  btnoff: ['1536x1024', 'A rectangular game BUTTON in DISABLED state: dull grey-brown worn wood face, flat (no highlight), thick dark outline, slightly rounded corners, looks inactive. Empty (no text). Aspect about 3:1. Symmetric, can be 9-sliced.'],
  inset: ['1024x1024', 'A rectangular RECESSED panel: dark walnut wood inside, sunken look (darker top inner edge, lighter bottom inner edge), framed by a thin brass rim with tiny rivets on the four corners. Empty. Perfectly symmetric, can be 9-sliced. Aspect about 4:3.'],
  slot: ['1024x1024', 'A small square INVENTORY SLOT: very dark sunken wood square with a thin brass rim, small brass studs only in the four corners and a darker inner shadow on the top and left. NO leaves, no plants, nothing on the sides. Empty. Perfectly symmetric, can be 9-sliced.'],
  close: ['1024x1024', 'A round CLOSE button: wooden face with thick brass rim and a bold dark X mark in the center. Perfectly circular and symmetric.'],
  seals: ['1536x1024', 'A sprite sheet of 8 small game badge icons in one row, evenly spaced, same size, no frames behind them: 1) a brass padlock seal (locked), 2) a round green wax seal with a white check mark (done), 3) a small brass hourglass (waiting), 4) a gold star (XP), 5) a round red wax seal with a white exclamation mark (mandatory), 6) a small golden ribbon banner with a star (challenge), 7) a silver lock-open padlock (unlocked), 8) a small red heart.'],
  // ---- leva 3: ícones das áreas (no lugar das abas de texto) ----
  tabicons: ['1536x1024', 'A sprite sheet of 10 game icons in ONE row, evenly spaced, same size, each a clear object with dark outline, no frames behind them: 1) an iron anvil with a hammer on top, 2) a hammer crossed with a wooden plank and nails (construction), 3) a small calendar page showing a row of 7 squares (week), 4) a calendar page with a grid of many squares and a red ring (month), 5) a small green circuit board with chips and pins, 6) a friendly round robot head with light-blue eyes, 7) a gold medal with a red ribbon, 8) a crossed wrench and screwdriver, 9) a knight shield badge with a gold star, 10) a golden trophy cup on a small wooden base.'],

  // ---- leva 4: Prova do dia (pergaminho do Sábio) ----
  answer: ['1536x1024', 'A wide horizontal ANSWER button plank for a quiz: cream parchment face with soft texture, framed by a thin carved oak border with small brass corner studs. Empty face (no text). Perfectly symmetric so it can be 9-sliced and stretched wide. Aspect about 6:1.'],
  answerok: ['1536x1024', 'The same wide ANSWER button plank in a CORRECT state: pale mint-green parchment face, thin carved oak border with brass corner studs, plus a bright glowing grass-green outer frame. Empty face (no text). Perfectly symmetric, can be 9-sliced. Aspect about 6:1.'],
  answerbad: ['1536x1024', 'The same wide ANSWER button plank in a WRONG state: pale rose-red parchment face, thin carved oak border with brass corner studs, plus a brick-red outer frame. Empty face (no text). Perfectly symmetric, can be 9-sliced. Aspect about 6:1.'],
  coin: ['1024x1024', 'A round polished BRASS COIN token seen flat front-on, with a raised rim and an empty smooth center (no symbol, no letter). Perfectly circular.'],
  pips: ['1536x1024', 'A sprite sheet of 4 SEPARATE small round progress gems in ONE row, with wide magenta gaps between them, NO board, NO plank, NO shared background, NO leaves; each gem sits alone in its own tiny round brass socket: 1) an empty dark socket (no gem), 2) a glowing golden-yellow gem, 3) a bright green emerald gem, 4) a red ruby gem.'],
  page: ['1024x1024', 'A plain rectangular sheet of cream PARCHMENT paper seen flat front-on: warm cream color, soft subtle stains and fibers, slightly darker aged edges, NO frame, NO border object, no rolled ends. Can be 9-sliced. Aspect about 4:3.'],
  rod: ['1536x1024', 'A horizontal wooden SCROLL ROD seen flat front-on: a long smooth dark oak dowel with ornate brass end caps (round knobs) on both ends and thin brass rings near each end. Perfectly symmetric left/right, very wide and thin. Aspect about 12:1.'],
  subjects: ['1536x1024', 'A sprite sheet of 8 school-subject game icons in ONE row, evenly spaced, same size, each a clear object with dark outline, no frames behind them: 1) a wooden abacus with colored beads (math), 2) a glass flask with bubbling green liquid (science), 3) a speech bubble decorated with the red white and blue British flag pattern (English), 4) a rolled ancient scroll with a feather quill (history), 5) a small world globe on a brass stand (geography), 6) a classic black and white soccer ball (football), 7) an open book with a glowing light bulb above it (idea of the day), 8) a painter palette with a brush (art).'],
  // ---- leva 5: Recado / Comerciante ----
  chalkboard: ['1536x1024', 'A wall CHALKBOARD panel seen flat front-on: a dark green slate surface with faint chalk smudges, framed by a thick carved oak frame with small brass corner caps and iron rivets. Empty slate (no writing, no chalk tray, no text). Perfectly symmetric so it can be 9-sliced and stretched. Aspect about 16:9.'],
  // retrato do Sábio para o medalhão (referência: o próprio sprite do jogo, ref-sabio.png)
  sabioface: ['1024x1024', 'A head-and-shoulders PORTRAIT of THIS SAME old wizard character from the reference (same white hair and long white beard, same purple robe with gold trim, same kind face), facing the viewer, slightly smiling, kind eyes, big readable face that fills most of a circle. Bust only (head, beard and shoulders), centered, no staff, no body below the chest, no frame, no circle background. Crisp premium pixel art with dark outline.'],
};
async function gen(id) {
  const [size, desc] = JOBS[id];
  const fd = new FormData();
  fd.append('model', 'gpt-image-2');
  fd.append('image[]', new Blob([fs.readFileSync(REF)], { type: 'image/png' }), 'ref.png');
  fd.append('prompt', `${STYLE}\n${desc}`);
  fd.append('size', size); fd.append('quality', 'high'); fd.append('n', '1');
  const r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: fd });
  const j = await r.json().catch(() => ({}));
  if (r.ok && j.data?.[0]?.b64_json) { fs.writeFileSync(path.join(OUT, `${id}.png`), Buffer.from(j.data[0].b64_json, 'base64')); console.log(id, 'ok'); }
  else console.log(id, r.status, JSON.stringify(j.error || j).slice(0, 300));
}
(async () => { await Promise.all(Object.keys(JOBS).filter((k) => !only.length || only.includes(k)).map(gen)); })();
