// Prancha do estoque do Achado: uma página para o pai ler cada dia que a fábrica escreveu e dizer quais entram.
// Gera um HTML local (não vai para lugar nenhum).
//
//   npx tsx scripts/achado/prancha.mts [saida.html]        (padrão: design/prova-2026-12/achado/prancha-fabrica.html)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Find, FindAsk, Visit } from '../../src/data/achados/types.ts';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SAIDA = resolve(process.argv[2] ?? join(RAIZ, 'design/prova-2026-12/achado/prancha-fabrica.html'));
type Gerado = { id: string; tipo: 'visita' | 'novo'; find: string; place: string; visit?: Visit; novo?: Find; arte?: { peca: string; trofeu: string; novos: Array<{ id: string; desc: string }> }; fontes: string[]; pendencias?: string[]; usd: number; aprovado: boolean };
type Tema = { id: string; place: string; nome: string; peca: string; materias: string; brasil: string; visitas: string[]; porque: string; usado?: string };
const estoque = JSON.parse(readFileSync(join(RAIZ, 'src/data/achados/estoque.json'), 'utf8')) as Gerado[];
const pauta = JSON.parse(readFileSync(join(RAIZ, 'src/data/achados/pauta.json'), 'utf8')) as Tema[];
const LUGAR: Record<string, string> = { sitio: 'Sítio', observatorio: 'Observatório', ruinas: 'Ruínas', invencoes: 'Oficina', misturas: 'Laboratório', fogueira: 'Fogueira' };

const h = (t: unknown): string => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const img = (id?: string): string => (id && !['=', '→', '≠', '+', 'heroi'].includes(id) ? `<img src="../../../public/assets/village/achado/obj/${h(id)}.png" title="${h(id)}" onerror="this.replaceWith(Object.assign(document.createElement('i'),{textContent:'[${h(id)}: desenho novo]'}))">` : id ? `<b>${h(id)}</b>` : '');

function pergunta(a: FindAsk): string {
  const topo = `<div class="q"><span class="tag">${h(a.k)} · ${h(a.skill)} · nível ${a.d}</span> ${img(a.art)} <b>${h(a.k === 'lacuna' ? `${a.text}` : a.ask)}</b>${a.k === 'lacuna' ? ` <i>(${h(a.pt)})</i>` : ''}</div>`;
  if (a.k === 'escolha' || a.k === 'lacuna') {
    const certa = a.k === 'escolha' ? a.right.text : a.right;
    const teach = a.k === 'escolha' ? `<div class="teach">Dica no 1º erro: ${h(a.teach.hint)}<br>Lição: ${h(a.teach.text)} ${a.teach.art.map(img).join(' ')}</div>` : `<div class="teach">Por quê: ${h(a.why)}</div>`;
    return `${topo}<ul><li class="ok">${a.k === 'escolha' ? img(a.right.art) : ''} ${h(certa)}</li>${a.wrong.map((w) => `<li class="no">${img(w.art)} ${h(w.text)} <span>→ ${h(w.trap)}</span></li>`).join('')}</ul>${teach}`;
  }
  if (a.k === 'rodas') return `${topo}<ul><li class="ok">${a.value}</li>${Object.entries(a.traps ?? {}).map(([n, t]) => `<li class="no">${n} <span>→ ${h(t)}</span></li>`).join('')}</ul><div class="teach">Desenho da lição: ${h(a.show.k)}${a.show.k === 'pulos' ? ` (${h(a.show.stops.join(' → '))}) ${h(a.show.lines.join(' '))}` : a.show.k === 'desenho' ? ` ${h(a.show.steps.map((s) => s.line).join(' / '))}` : ` (${a.show.total} em caixas de ${a.show.per})`}</div>`;
  return `${topo}<ol>${a.items.map((x) => `<li>${img(x.art)} ${h(x.text)} <i>(${h(x.when)})</i></li>`).join('')}</ol><div class="teach">${h(a.why)}</div>`;
}

function dia(g: Gerado): string {
  const d = (g.visit ?? g.novo)!;
  const nome = g.tipo === 'novo' ? `${g.novo!.name} (achado novo)` : `${g.find}: visita nova, "${g.visit!.angle}"`;
  const passos = d.beats.map((b, i) => `<div class="beat"><div class="n">${i + 1}</div><div>${typeof b.ask === 'string' ? `<i>${b.ask === 'volta' ? 'pergunta de volta (do Túnel, o que ele errou antes)' : 'pergunta sorteada do Túnel'}</i>` : b.ask.length > 1 ? `<details><summary>${b.ask.length} versões, pelo nível dele</summary>${b.ask.map(pergunta).join('')}</details>` : pergunta(b.ask[0]!)}<div class="fact">${b.fact ? `Fato: ${h(b.fact)}` : ''}</div></div></div>`).join('');
  const arte = g.arte ? `<div class="arte"><b>Arte a fazer:</b> peça: ${h(g.arte.peca)}<br>troféu: ${h(g.arte.trofeu)}${g.arte.novos.length ? `<br>desenhos novos: ${g.arte.novos.map((x) => `<b>${h(x.id)}</b> (${h(x.desc)})`).join('; ')}` : ''}</div>` : '';
  return `<section id="${g.id}"><h2>${h(g.id)} · ${h(LUGAR[g.place])} · ${h(nome)} <small>US$ ${g.usd.toFixed(2)}${g.aprovado ? ' · NO JOGO' : ''}</small></h2>
<div class="mys"><b>Mistério:</b> ${h(d.mystery.ask)}<ul>${d.mystery.options.map((o, i) => `<li class="${i === d.mystery.right ? 'ok' : ''}">${img(o.art)} ${h(o.text)}</li>`).join('')}</ul><i>${h(d.mystery.bet)}</i></div>
${passos}
<div class="mys"><b>No fim:</b> ${h(d.reveal)}<br><b>Placa:</b> ${h(d.plaque.ask)} ${d.plaque.sides ? `<i>(${h(d.plaque.sides.join(' / '))})</i>` : ''}<br><b>${h(d.plaque.title)}:</b> ${h(d.plaque.lesson)}</div>
${g.pendencias?.length ? `<div class="pend"><b>Os leitores apontaram (já consertado, confira):</b><ul>${g.pendencias.map((p) => `<li>${h(p)}</li>`).join('')}</ul></div>` : ''}
${arte}<details><summary>Fontes de cada fato (${g.fontes.length})</summary><ul>${g.fontes.map((f) => `<li>${h(f)}</li>`).join('')}</ul></details></section>`;
}

const temas = Object.entries(Object.groupBy(pauta, (t) => t.place)).map(([p, ts]) => `<h3>${h(LUGAR[p])}</h3><ol>${ts!.map((t) => `<li><b>${h(t.id)} ${h(t.nome)}</b>${t.usado ? ` <span class="tag">escrito: ${h(t.usado)}</span>` : ''}: ${h(t.porque)} <small>${h(t.materias)}${t.brasil ? ` · Brasil: ${h(t.brasil)}` : ''} · depois: ${h(t.visitas.join('; '))}</small></li>`).join('')}</ol>`).join('');
const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Fábrica do Achado: estoque</title><style>
body{font:15px/1.45 system-ui,sans-serif;max-width:980px;margin:24px auto;padding:0 16px;color:#222;background:#faf7f0}
section{background:#fff;border:1px solid #ddd;border-radius:8px;padding:12px 16px;margin:18px 0}
h2{font-size:18px;margin:4px 0 10px} small{color:#777;font-weight:normal}
img{height:28px;vertical-align:middle;image-rendering:pixelated} i{color:#666}
.beat{display:flex;gap:10px;border-top:1px solid #eee;padding:8px 0}.n{font-weight:bold;color:#a60;min-width:18px}
.q{margin:4px 0}.tag{font-size:11px;background:#eee;border-radius:4px;padding:1px 5px;color:#555}
ul,ol{margin:4px 0 4px 18px;padding:0} li.ok{color:#176b1d;font-weight:600} li.no span{color:#666;font-weight:normal}
.teach{font-size:13px;color:#335;background:#f3f5fb;padding:4px 8px;border-radius:4px;margin:4px 0}
.fact{font-size:13px;color:#7a5a00;margin-top:4px}.mys{background:#fff8e6;padding:6px 10px;border-radius:6px;margin:6px 0}
.pend{background:#fdecea;padding:6px 10px;border-radius:6px;margin:6px 0;font-size:13px}
.arte{background:#eef8f0;padding:6px 10px;border-radius:6px;margin:6px 0;font-size:13px} summary{cursor:pointer;color:#a60}
</style></head><body><h1>Fábrica do Achado: o que está esperando o pai</h1>
<p>Cada dia abaixo passou pela regra do jogo e por dois leitores (GPT-5.6 Sol e Sonnet 5.5). Nada disso está no jogo até o pai aprovar.</p>
${estoque.filter((g) => !g.aprovado).map(dia).join('')}
<h2>Pauta: temas para achados novos</h2>${temas}
${estoque.some((g) => g.aprovado) ? `<h2>Já no jogo</h2>${estoque.filter((g) => g.aprovado).map(dia).join('')}` : ''}
</body></html>`;
mkdirSync(dirname(SAIDA), { recursive: true });
writeFileSync(SAIDA, html);
console.log(`prancha: ${SAIDA} (${estoque.filter((g) => !g.aprovado).length} dia(s) esperando, ${pauta.length} tema(s))`);
