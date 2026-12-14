import { expect, run, test } from './harness';
import type { NoteInfo, NoteJudgement } from '../../../types/english';
import { falaVolta, marcaVolta, recadoNaoVale, voltasHoje } from '../recadoVale';

const j = (o: Partial<NoteJudgement>): NoteJudgement => ({ isEnglish: true, errors: [], missing: [], corrected: '', note: '', score: 0, ...o });
const pedidas: NoteInfo[] = [
  { pt: 'olhar o relógio', en: ['check clock'] },
  { pt: 'dar comida ao gato', en: ['feed cat'] },
  { pt: 'não alcanço os copos', en: ['reach cups'] },
];
const tres = ['olhar o relógio', 'dar comida ao gato', 'não alcanço os copos'];

test('o recado vale: a IA decide, nota baixa por esforço conta, rabisco e fuga do assunto não', () => {
  const rabisco = 'kgbjynopimhnjouimg ntbfhjk nlk';
  // rabisco ou português: a IA diz que não é inglês
  expect(recadoNaoVale(j({ isEnglish: false, missing: tres }), rabisco, pedidas)).toBe(true);
  expect(recadoNaoVale(j({ isEnglish: false, missing: tres }), 'eu posso olhar o relógio', pedidas)).toBe(true);
  // inglês, mas nada do que foi pedido
  expect(recadoNaoVale(j({ missing: tres }), 'I like dogs. My dog is big.', pedidas)).toBe(true);
  // tentou e errou: com uma coisa pedida no papel, vale (é paga e consertada)
  expect(recadoNaoVale(j({ missing: tres.slice(1) }), 'I can checks the clock.', pedidas)).toBe(false);
  expect(recadoNaoVale(j({ score: 3 }), 'I can check the clock. I can feed the cat. But I cant reach the cups.', pedidas)).toBe(false);
  // a IA tropeçou no formato e disse que faltou tudo, mas as palavras pedidas estão lá: vale
  expect(recadoNaoVale(j({ missing: tres }), 'I can check the clock and feed the cat.', pedidas)).toBe(false);
  expect(recadoNaoVale(j({ isEnglish: false, missing: tres }), 'I can check the clock.', pedidas)).toBe(false);
  // sem a IA não dá para saber: vale, como sempre valeu
  expect(recadoNaoVale(j({ isEnglish: false, offline: true }), rabisco, pedidas)).toBe(false);
  expect(recadoNaoVale(j({ missing: tres, offline: true }), rabisco, pedidas)).toBe(false);
  // a fala: rabisco pede inglês; inglês fora do assunto pede o recado
  expect(falaVolta(j({ isEnglish: false }))).toContain('em inglês');
  expect(falaVolta(j({ missing: tres }))).toContain('não fala do que foi pedido');
});

test('as voltas do dia contam por criança, dia e contrato', () => {
  const mem = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };
  expect(voltasHoje('u', '2026-12-14', 'c1')).toBe(0);
  expect(marcaVolta('u', '2026-12-14', 'c1')).toBe(1);
  expect(marcaVolta('u', '2026-12-14', 'c1')).toBe(2);
  expect(voltasHoje('u', '2026-12-15', 'c1')).toBe(0);
  expect(voltasHoje('u', '2026-12-14', 'c2')).toBe(0);
  expect(voltasHoje('v', '2026-12-14', 'c1')).toBe(0);
  delete (globalThis as { localStorage?: unknown }).localStorage;
  // sem armazenamento, não quebra e a conta continua na memória da página
  expect(voltasHoje('u', '2026-12-14', 'c1')).toBe(2);
  expect(marcaVolta('u', '2026-12-14', 'c1')).toBe(3);
  expect(voltasHoje('w', '2026-12-14', 'c1')).toBe(0);
});

void run();
