// ========================================
// Dilema do Sábio (pai, 12/12/2026): o banco fixo, escrito à mão. Entra no quadro da Mina no lugar da Carta.
// Uma situação da Vila sem resposta certa; ele põe a pedra num prato, diz o motivo, e o Sábio pergunta
// "e se...?" puxando para o OUTRO lado (`ese.a` vai para quem escolheu `a`). Só português.
// Cada dilema tem cinco desenhos de fumaça em public/assets/village/dilema/fumaca/, feitos por
// design/dilema-2026-12/fumaca.cjs: <id>-conta, <id>-a, <id>-b, <id>-ese-a, <id>-ese-b.
// Expansão: novos dilemas entram no fim da lista (o sorteio evita os dos últimos dias). Módulo puro.
// ========================================

export type DilemaLadoId = 'a' | 'b';

export type DilemaTema = 'honestidade' | 'verdade' | 'promessa' | 'natureza' | 'justica' | 'amizade' | 'regras' | 'merito' | 'gratidao';

export interface Dilema {
  id: string;
  /** No cartão do quadro. */
  titulo: string;
  tema: DilemaTema;
  /** O Sábio conta, em uma ou duas frases curtas. A fumaça mostra o resto. */
  conta: string;
  /** Uma ou duas palavras, embaixo de cada prato da balança. */
  lados: Record<DilemaLadoId, string>;
  /** O "e se...?" que testa quem escolheu aquele lado. */
  ese: Record<DilemaLadoId, string>;
  /** Motivos que fazem sentido de cada lado. Não é gabarito: guia a IA e mostra ao pai o que se espera. */
  pistas: Record<DilemaLadoId, string[]>;
}

export const DILEMAS: readonly Dilema[] = [
  {
    id: 'troco',
    titulo: 'O troco a mais',
    tema: 'honestidade',
    conta: 'O Comerciante te deu uma moeda a mais no troco.',
    lados: { a: 'devolver', b: 'ficar' },
    ese: { a: 'E se ele fosse muito rico e ninguém visse?', b: 'E se essa moeda fosse o jantar dele hoje?' },
    pistas: {
      a: ['a moeda é dele', 'ele pode precisar', 'ser honesto mesmo quando ninguém vê', 'eu ia querer que fizessem isso comigo'],
      b: ['o erro foi dele', 'uma moeda não faz falta para quem tem muitas', 'ele não ia nem perceber'],
    },
  },
  {
    id: 'gema',
    titulo: 'A gema do vizinho',
    tema: 'honestidade',
    conta: 'Você achou uma gema brilhante na mina do vizinho. Ele nem sabe que ela existe.',
    lados: { a: 'contar', b: 'guardar' },
    ese: { a: 'E se ele nunca fosse achar a gema sozinho?', b: 'E se fosse na sua mina e ele guardasse?' },
    pistas: {
      a: ['a mina é dele', 'o que está na terra dele é dele', 'ele confia em mim'],
      b: ['quem achou fui eu', 'ele nunca ia achar', 'deu trabalho para achar'],
    },
  },
  {
    id: 'bolo',
    titulo: 'O bolo da vovó',
    tema: 'verdade',
    conta: 'A vovó do Olheiro fez um bolo que ficou ruim. Ela pergunta se você gostou.',
    lados: { a: 'verdade', b: 'gostei' },
    ese: { a: 'E se ela ficasse triste o dia inteiro?', b: 'E se ela levasse o mesmo bolo para a festa da Vila?' },
    pistas: {
      a: ['assim ela pode melhorar', 'mentir não é certo', 'dá para falar a verdade com carinho'],
      b: ['para não deixar ela triste', 'ela fez com carinho', 'o que importa é a intenção'],
    },
  },
  {
    id: 'promessa',
    titulo: 'A promessa ao Ferreiro',
    tema: 'promessa',
    conta: 'Você prometeu ajudar o Ferreiro hoje. Mas seus amigos chamaram você para o Túnel.',
    lados: { a: 'ajudar', b: 'Túnel' },
    ese: { a: 'E se o Túnel só abrisse hoje?', b: 'E se o Ferreiro estivesse contando com você?' },
    pistas: {
      a: ['promessa é promessa', 'ele está contando comigo', 'o Túnel fica para outro dia'],
      b: ['dá para ajudar outro dia', 'eu posso avisar ele', 'brincar com os amigos também é importante'],
    },
  },
  {
    id: 'lobinho',
    titulo: 'O lobinho das galinhas',
    tema: 'natureza',
    conta: 'Um lobinho está comendo as galinhas da Vila. Ele ainda é filhote.',
    lados: { a: 'levar longe', b: 'deixar' },
    ese: { a: 'E se lá longe ele não soubesse caçar sozinho?', b: 'E se fossem as suas galinhas?' },
    pistas: {
      a: ['as galinhas são da Vila', 'longe ele não faz mal a ninguém', 'dá para levar sem machucar'],
      b: ['ele é só um filhote', 'ele come porque tem fome', 'dá para cercar o galinheiro'],
    },
  },
  {
    id: 'fila',
    titulo: 'A fila do Mercado',
    tema: 'justica',
    conta: 'Você está na fila do Mercado. Seu amigo chega e pede para entrar na sua frente.',
    lados: { a: 'deixar', b: 'não deixar' },
    ese: { a: 'E se você fosse a pessoa lá do fim da fila?', b: 'E se ele estivesse com pressa porque a mãe está doente?' },
    pistas: {
      a: ['ele é meu amigo', 'é só uma pessoa a mais', 'ele pode estar com pressa'],
      b: ['quem está atrás esperou também', 'não é justo com os outros', 'a fila é igual para todos'],
    },
  },
  {
    id: 'segredo',
    titulo: 'O segredo da lanterna',
    tema: 'amizade',
    conta: 'Seu amigo quebrou a lanterna do Comerciante e contou só para você. Agora acham que foi outro menino.',
    lados: { a: 'contar', b: 'guardar' },
    ese: { a: 'E se seu amigo nunca mais confiasse em você?', b: 'E se o outro menino ficasse de castigo?' },
    pistas: {
      a: ['o outro menino não fez nada', 'não é justo alguém pagar pelo erro de outro', 'posso pedir para o amigo contar'],
      b: ['segredo de amigo se guarda', 'ele confiou em mim', 'posso convencer ele a contar sozinho'],
    },
  },
  {
    id: 'grama',
    titulo: 'A placa da praça',
    tema: 'regras',
    conta: 'A placa da praça diz: não pise na grama. Um gatinho está preso bem no meio dela.',
    lados: { a: 'pisar', b: 'não pisar' },
    ese: { a: 'E se fosse só para pegar a sua bola?', b: 'E se ninguém mais pudesse ajudar o gatinho?' },
    pistas: {
      a: ['o gatinho é mais importante que a grama', 'a regra existe para cuidar, não para atrapalhar', 'é rapidinho e com cuidado'],
      b: ['regra é para todos', 'posso chamar quem cuida da praça', 'se todo mundo pisar a grama morre'],
    },
  },
  {
    id: 'corrida',
    titulo: 'A corrida de vagonetas',
    tema: 'merito',
    conta: 'Você ganhou a corrida de vagonetas porque o carrinho do outro quebrou.',
    lados: { a: 'a taça é minha', b: 'dividir' },
    ese: { a: 'E se ele tivesse treinado o mês inteiro?', b: 'E se você tivesse treinado mais que ele?' },
    pistas: {
      a: ['eu cheguei primeiro', 'cuidar do carrinho faz parte da corrida', 'regra é regra'],
      b: ['ele estava ganhando', 'não ganhei de verdade', 'podemos correr de novo'],
    },
  },
  {
    id: 'arvore',
    titulo: 'A árvore velha',
    tema: 'natureza',
    conta: 'A Vila precisa de madeira para a escola. A única árvore perto é a mais velha, onde os pássaros moram.',
    lados: { a: 'cortar', b: 'não cortar' },
    ese: { a: 'E se fosse a última árvore da floresta?', b: 'E se as crianças ficassem sem escola no inverno?' },
    pistas: {
      a: ['a escola ajuda muitas crianças', 'dá para plantar outras', 'os pássaros acham outra árvore'],
      b: ['é a casa dos pássaros', 'árvore velha demora muito para crescer de novo', 'dá para buscar madeira mais longe'],
    },
  },
  {
    id: 'presente',
    titulo: 'O presente repetido',
    tema: 'gratidao',
    conta: 'Você ganhou de presente uma picareta igualzinha à que já tem.',
    lados: { a: 'contar', b: 'só agradecer' },
    ese: { a: 'E se quem deu tivesse juntado moedas o mês inteiro?', b: 'E se ainda desse para trocar por outra coisa?' },
    pistas: {
      a: ['assim dá para trocar', 'falar a verdade com jeito', 'a pessoa ia querer saber'],
      b: ['o que vale é o carinho', 'não quero deixar a pessoa triste', 'posso usar uma de reserva'],
    },
  },
  {
    id: 'baudividido',
    titulo: 'O baú achado juntos',
    tema: 'merito',
    conta: 'Você e um amigo acharam um baú. Mas foi você quem cavou quase tudo.',
    lados: { a: 'metade', b: 'mais pra mim' },
    ese: { a: 'E se ele só tivesse ficado olhando?', b: 'E se foi ele quem achou o mapa?' },
    pistas: {
      a: ['achamos juntos', 'amizade vale mais que ouro', 'cada um ajudou de um jeito'],
      b: ['eu trabalhei mais', 'quem cavou mais merece mais', 'ele pode ficar com uma parte menor'],
    },
  },
];

export const dilemaById = (id: string): Dilema | undefined => DILEMAS.find((d) => d.id === id);

/** O desenho de fumaça de um momento do dilema. */
export type FumacaId = 'conta' | DilemaLadoId | `ese-${DilemaLadoId}`;
export const fumacaSrc = (id: string, f: FumacaId): string => `/assets/village/dilema/fumaca/${id}-${f}.webp`;

/** O outro lado. */
export const outro = (l: DilemaLadoId): DilemaLadoId => (l === 'a' ? 'b' : 'a');
