const { load, keyMagenta, bbox, pixelSize } = require('./lib.cjs');
(async () => { for (const f of process.argv.slice(2)) { const img = keyMagenta(await load(f)); const b = bbox(img); const p = pixelSize(img, b); console.log(f.split(/[\/]/).pop(), JSON.stringify(b), 'px', p.x.p, p.x.score.toFixed(2), '|', p.y.p, p.y.score.toFixed(2)); } })();
