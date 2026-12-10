// Peças de tela do Túnel: caminhos dos desenhos e nomes curtos. Arte montada por
// design/tunel-2026-12/montar-hud.cjs (hud/) e montar-fx.cjs (fx/).
import type { TunnelQuestion } from '../../../../data/tunnel/types';
import type { PerkId } from '../../../../services/village/tunnel';

export const KIT = '/assets/ui/hud/';
export const THUD = '/assets/village/tunnel/hud/';

export const SUBJECT_ICON: Record<TunnelQuestion['subject'], string> = {
  matematica: `${KIT}subj-matematica.png`,
  logica: `${KIT}subj-tema.png`,
  ingles: `${KIT}subj-ingles.png`,
  portugues: `${KIT}subj-historia.png`,
  mundo: `${KIT}subj-geografia.png`,
};
export const SUBJECT_NAME: Record<TunnelQuestion['subject'], string> = { matematica: 'Matemática', logica: 'Lógica', ingles: 'Inglês', portugues: 'Português', mundo: 'Ciências, geografia e história' };

/** Sem ícone próprio: usa a picareta dele. */
export const PERK: Record<PerkId, { name: string; what: string; icon: string | null }> = {
  coracao: { name: 'Coração', what: 'Mais um coração', icon: `${KIT}seal-heart.png` },
  escudo: { name: 'Escudo', what: 'Segura o próximo erro', icon: '/assets/village/tunnel/escudo.png' },
  martelo: { name: 'Golpe duplo', what: 'Seus próximos 3 golpes valem por dois', icon: null },
  lanterna: { name: 'Tocha', what: 'Apaga uma opção errada em 4 perguntas', icon: '/assets/english/ui/torch.webp' },
  dobro: { name: 'Estrela', what: 'Pontos em dobro no próximo nível', icon: `${KIT}seal-star.png` },
};

export const RARE_ICON = { esmeralda: '/assets/english/ui/emerald.webp', diamante: '/assets/english/ui/diamond.webp' } as const;

/** Onde entra a resposta: na lacuna, no "?" da conta ou da sequência, ou no fim (depois do = numa conta). */
export function fillParts(prompt: string): [string, string] {
  const m = /___|(^|[\s,(])\?(?=\s|$)/.exec(prompt);
  return m ? [prompt.slice(0, m.index) + (m[1] ?? ''), prompt.slice(m.index + m[0].length)] : [/[a-z]/i.test(prompt) ? `${prompt} ` : `${prompt} = `, ''];
}
