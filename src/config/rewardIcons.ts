export interface RewardIconDef {
  id: string;
  label: string;
  file: string;
}

const file = (id: string) => `/assets/village/rewards/${id}.png`;

export const REWARD_ICONS: RewardIconDef[] = [
  { id: 'amigo', label: 'Chamar amigo', file: file('amigo') },
  { id: 'bicicleta', label: 'Bicicleta', file: file('bicicleta') },
  { id: 'blocos', label: 'Blocos de montar', file: file('blocos') },
  { id: 'brinquedo', label: 'Brinquedo', file: file('brinquedo') },
  { id: 'carrinho', label: 'Carrinho', file: file('carrinho') },
  { id: 'chocolate', label: 'Chocolate', file: file('chocolate') },
  { id: 'chuteira', label: 'Chuteira', file: file('chuteira') },
  { id: 'dinheiro', label: 'Dinheiro', file: file('dinheiro') },
  { id: 'doce', label: 'Doce', file: file('doce') },
  { id: 'dormir-tarde', label: 'Dormir tarde', file: file('dormir-tarde') },
  { id: 'filme', label: 'Filme', file: file('filme') },
  { id: 'futebol', label: 'Futebol', file: file('futebol') },
  { id: 'hamburguer', label: 'Hambúrguer', file: file('hamburguer') },
  { id: 'jantar', label: 'Escolha do jantar', file: file('jantar') },
  { id: 'livro', label: 'Livro', file: file('livro') },
  { id: 'mochila', label: 'Mochila', file: file('mochila') },
  { id: 'passeio', label: 'Passeio', file: file('passeio') },
  { id: 'pelucia', label: 'Pelúcia', file: file('pelucia') },
  { id: 'pesca', label: 'Vara de pesca', file: file('pesca') },
  { id: 'pipoca', label: 'Pipoca', file: file('pipoca') },
  { id: 'piscina', label: 'Piscina', file: file('piscina') },
  { id: 'pizza', label: 'Pizza', file: file('pizza') },
  { id: 'presente', label: 'Presente', file: file('presente') },
  { id: 'refrigerante', label: 'Refrigerante', file: file('refrigerante') },
  { id: 'skate', label: 'Skate', file: file('skate') },
  { id: 'sorvete', label: 'Sorvete', file: file('sorvete') },
  { id: 'tablet', label: 'Tablet', file: file('tablet') },
  { id: 'tabuleiro', label: 'Tabuleiro', file: file('tabuleiro') },
  { id: 'tela', label: 'Tempo de tela', file: file('tela') },
  { id: 'videogame', label: 'Videogame', file: file('videogame') },
];

const ALIAS: Record<string, string> = {
  dormir: 'dormir-tarde',
};

export const REWARD_ICON_BY_ID: Record<string, RewardIconDef> = Object.fromEntries(
  REWARD_ICONS.map((i) => [i.id, i])
);

export function rewardIconSrc(emoji: string): string | null {
  if (!emoji?.startsWith('reward:')) return null;
  const raw = emoji.slice('reward:'.length);
  const id = ALIAS[raw] || raw;
  return REWARD_ICON_BY_ID[id]?.file ?? null;
}

// ---------- ícone certo para qualquer prêmio (revisão visual de 08/12/2026) ----------
// Metade dos prêmios do pai foi cadastrada com emoji ou com o 🎁 genérico, e a loja mostrava
// estrela ou baú para tudo. Agora: chave reward:* > emoji conhecido > palavra do título > categoria.

const EMOJI_TO_ICON: Record<string, string> = {
  '🎭': 'filme', '🎬': 'filme', '🍿': 'pipoca', '🍕': 'pizza', '🍔': 'hamburguer', '🥪': 'jantar',
  '🍦': 'sorvete', '🍫': 'chocolate', '🍬': 'doce', '🥤': 'refrigerante', '✈️': 'passeio', '🎢': 'passeio',
  '🎮': 'videogame', '🕹️': 'videogame', '🏊': 'piscina', '⚽': 'futebol', '🚲': 'bicicleta', '🛹': 'skate',
  '📚': 'livro', '📖': 'livro', '🧸': 'pelucia', '🎧': 'tablet', '📱': 'tablet', '📺': 'tela', '💵': 'dinheiro',
  '🎲': 'tabuleiro', '🧩': 'blocos', '🎉': 'presente', '🎁': 'presente', '🛏️': 'dormir-tarde', '🎒': 'mochila',
};

/** Palavra no título → ícone. A ordem importa: o mais específico primeiro. */
const TITLE_WORDS: Array<[RegExp, string]> = [
  [/pesca/, 'pesca'],
  [/kart|carrinho/, 'carrinho'],
  [/bicicleta|bike/, 'bicicleta'],
  [/skate/, 'skate'],
  [/piscina|natac|pe de pato/, 'piscina'],
  [/cinema|filme|document/, 'filme'],
  [/dormir|acordar tarde/, 'dormir-tarde'],
  [/jantar|lanche|comida/, 'jantar'],
  [/pizza/, 'pizza'],
  [/hamburg/, 'hamburguer'],
  [/sorvete/, 'sorvete'],
  [/chocolate/, 'chocolate'],
  [/pipoca/, 'pipoca'],
  [/doce|bala/, 'doce'],
  [/refri/, 'refrigerante'],
  [/viagem|passeio|parque|praia/, 'passeio'],
  [/amigo|colega/, 'amigo'],
  [/futebol|bola|chuteira/, 'futebol'],
  [/cubo|lego|montar|blocos/, 'blocos'],
  [/tabuleiro|xadrez/, 'tabuleiro'],
  [/livro|folhas|gibi|revista/, 'livro'],
  [/pelucia|urso/, 'pelucia'],
  [/mochila/, 'mochila'],
  [/fone|tablet|celular/, 'tablet'],
  [/dinheiro|real|reais/, 'dinheiro'],
  [/video|youtube|tela|desenho/, 'tela'],
  [/jog|game|rocket|spore|simulador|minecraft|computador/, 'videogame'],
  [/brincar/, 'amigo'],
  [/brinquedo/, 'brinquedo'],
  [/bone|camisa|roupa|presente|festa|aniversario/, 'presente'],
];

const CATEGORY_ICON: Record<string, string> = {
  treat: 'doce', toy: 'brinquedo', activity: 'passeio', privilege: 'presente', custom: 'presente',
};

const fold = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function rewardIconId(reward: { emoji?: string; title?: string; category?: string }): string {
  const emoji = reward.emoji || '';
  if (emoji.startsWith('reward:')) {
    const raw = emoji.slice('reward:'.length);
    const id = ALIAS[raw] || raw;
    if (REWARD_ICON_BY_ID[id]) return id;
  }
  const byEmoji = EMOJI_TO_ICON[emoji.replace(/\uFE0F/g, '')] ?? EMOJI_TO_ICON[emoji];
  // o 🎁 é o padrão do formulário: só vale se o título não disser nada melhor
  if (byEmoji && byEmoji !== 'presente') return byEmoji;
  const title = fold(reward.title || '');
  for (const [re, id] of TITLE_WORDS) if (re.test(title)) return id;
  if (byEmoji) return byEmoji;
  return CATEGORY_ICON[reward.category || ''] ?? 'presente';
}

export function rewardIconFor(reward: { emoji?: string; title?: string; category?: string }): string {
  return REWARD_ICON_BY_ID[rewardIconId(reward)]?.file ?? file('presente');
}
