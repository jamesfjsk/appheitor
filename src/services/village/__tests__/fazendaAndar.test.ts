import { expect, run, test } from '../../english/__tests__/harness';
import { CRATE, GATE, HOME, PLOTS, WALK, plotStand, route } from '../../../components/hero/fazenda/farmLayout';
import { buildWalkMap, clearLine, findPath, keepReachable, slide, walkable } from '../../../components/hero/fazenda/farmWalk';

// Andar livre na Fazenda (17/12/2026): o herói contorna parede e chega a todo canteiro.

test('caminho contorna a parede do meio', () => {
  const m = buildWalkMap(200, 100, [{ x0: 0, y0: 0, x1: 200, y1: 100 }], [{ x0: 90, y0: 0, x1: 110, y1: 70 }], 0);
  const a = { x: 20, y: 20 }, b = { x: 180, y: 20 };
  expect(clearLine(m, a, b)).toBe(false);
  const p = findPath(m, a, b);
  expect(p.length > 1).toBe(true);
  expect(p[p.length - 1]).toEqual(b);
  let at = a;
  for (const q of p) { expect(clearLine(m, at, q)).toBe(true); at = q; }
});

test('bolsão sem saída vira parede', () => {
  const m = buildWalkMap(200, 100, [{ x0: 0, y0: 0, x1: 200, y1: 100 }], [{ x0: 90, y0: 0, x1: 110, y1: 100 }], 0);
  const k = keepReachable(m, { x: 20, y: 20 });
  expect(walkable(k, { x: 20, y: 20 })).toBe(true);
  expect(walkable(k, { x: 180, y: 20 })).toBe(false);
  // tocar do outro lado leva até o ponto mais perto que dá para chegar
  const p = findPath(k, { x: 20, y: 20 }, { x: 180, y: 20 });
  expect(p.length > 0).toBe(true);
  expect(p[p.length - 1]!.x < 90).toBe(true);
});

test('teclado escorrega pela parede', () => {
  const m = buildWalkMap(200, 100, [{ x0: 0, y0: 0, x1: 200, y1: 100 }], [{ x0: 100, y0: 0, x1: 200, y1: 40 }], 0);
  // indo na diagonal contra a quina: entra na parede; escorrega para a direita, por baixo dela
  const p = slide(m, { x: 96, y: 52 }, 8, -16);
  expect(p).toEqual({ x: 104, y: 52 });
  // parede reta em cima: só anda de lado
  expect(slide(m, { x: 150, y: 52 }, 0, -16)).toEqual({ x: 150, y: 52 });
  expect(slide(m, { x: 92, y: 60 }, 0, 0)).toEqual({ x: 92, y: 60 });
});

test('na fazenda: casa, portão e os 24 canteiros têm caminho', () => {
  expect(walkable(WALK, HOME)).toBe(true);
  expect(PLOTS.length).toBe(24);
  for (let i = 0; i < PLOTS.length; i++) {
    const p = route(HOME, plotStand(i));
    expect(p.length > 0).toBe(true);
    const end = p[p.length - 1]!;
    expect(Math.hypot(end.x - plotStand(i).x, end.y - plotStand(i).y) < 10).toBe(true);
  }
  const g = route(HOME, GATE);
  expect(Math.hypot(g[g.length - 1]!.x - GATE.x, g[g.length - 1]!.y - GATE.y) < 10).toBe(true);
  // o caixote é parede: tocar nele leva para perto dele
  const c = route(HOME, CRATE);
  expect(c.length > 0).toBe(true);
});

test('os 4 primeiros canteiros ficam colados no caminho do portão', () => {
  for (let i = 0; i < 4; i++) expect(Math.abs(PLOTS[i]!.x + PLOTS[i]!.w / 2 - GATE.x) < 150).toBe(true);
});

void run();
