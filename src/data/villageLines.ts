import { ACHADO_ON } from '../config/achado';

export const VILLAGE_LINES = {
  sabio: [
    { id: 's1', text: 'Antes de minerar, o livro do dia.' },
    { id: 's2', text: 'As missões de casa pagam o ouro da vila.' },
    { id: 's3', text: 'O Baú do Dia tem três cadeados. Cada um quebra quando a parte dele fica pronta.' },
  ],
  comerciante: [
    { id: 'c1', text: 'Gold bem gasto vira coisa boa. Gold jogado some.' },
    { id: 'c2', text: 'Olha o preço duas vezes. Eu olho três.' },
    { id: 'c3', text: 'Se faltar gold, espera. A pressa cobra juros.' },
  ],
  ferreiro: [
    { id: 'f1', text: 'Três de um, um de outro. Sem conversa.' },
    { id: 'f2', text: 'Picareta boa, missão mais rica.' },
    { id: 'f3', text: 'Sem ferro não sobe de nível. Simples.' },
  ],
  olheiro: [
    { id: 'o1', text: 'Eu olho o campo. Você olha as missões.' },
    { id: 'o2', text: 'Quem observa bem escolhe o time certo.' },
    { id: 'o3', text: 'A Torre mostra o que você já ganhou.' },
  ],
};

const BUILD_LINES: Record<string, [string, string, string]> = {
  fornalha: [
    'Fornalha acesa. O ferro começa aqui.',
    'Agora funde. Três de um, um de outro.',
    'Queima madeira, sai redstone. Cuida do fogo.',
  ],
  bau: [
    ACHADO_ON ? 'Museu de pé. O que você descobrir mora aqui.' : 'Armazém de pé. Guarda o que for seu.',
    'Baú do Dia rende mais material.',
    'Esmeralda mais cedo. Não espalha as coisas.',
  ],
  cerca: [
    'Cerca simples na entrada. Um dia ruim não apaga as tochas.',
    'Rachadura some sozinha. Ainda vale consertar.',
    'Penalidade curta. Planejou, protegeu.',
  ],
  torre: [
    'Torre no morro. Sobe quando quiser ver o que já ganhou.',
    'Recordes ficam lá em cima. Não perde.',
    'Mapa e histórias. Olha com calma.',
  ],
  mesa: [
    'Mesa do Sábio. Amanhã a história é a que você pediu.',
    'Estante de erros. Errou, aprende.',
    'Uma dica grátis no Recado. Não desperdice.',
  ],
  campinho: [
    'Campinho aberto. Bola e missão no fim de semana.',
    'Sábado e domingo pagam mais material.',
    'Torneio no mês. Recorde na Torre.',
  ],
  arena: [
    'Coliseu no gramado. O tabuleiro espera o pai.',
    'Melhor de 3. Recorde na Torre.',
    'A Placa avisa quando for a sua vez.',
  ],
  cofre: [
    'Cofre no chão. Cada aplicar é um montinho. 10 gold esperando viram +1 na semana.',
    'O mesmo 10 gold agora rende +2 na semana.',
    'O mesmo 10 rende +3. Faixa da temporada e o Extrato do mês.',
  ],
  agenda: [
    'Sino no lugar. Hoje e amanhã ficam na Placa.',
    'Agenda não tem segundo nível. Usa o que tem.',
    'Agenda não tem segundo nível. Usa o que tem.',
  ],
  mercado: [
    'Barraca montada. Agora a gente faz negócio.',
    'Mercado é um. Não tem melhorar por agora.',
    'Mercado é um. Não tem melhorar por agora.',
  ],
};

export function buildLine(id: string, level: number): string {
  const set = BUILD_LINES[id];
  const i = Math.max(0, Math.min(2, (level || 1) - 1));
  return set ? set[i] : (level <= 1 ? 'Tá de pé. Agora trabalha.' : 'Ficou mais forte. Bom material.');
}

export function repairLine(): string {
  return 'Levantei. Não deixa cair de novo.';
}

/** Banco de 90 falas do Sábio para a manhã seguinte ao check-in: acolhem o "Amanhã eu..." e terminam com pergunta ou convite. */
export const SAGE_REPLIES: string[] = [
  'Li o que você escreveu. Ficou guardado aqui. Qual parte vem primeiro hoje?',
  'Seu recado de ontem já está na mesa. Hoje testa isso.',
  'Palavras curtas, plano claro. Por onde você começa?',
  'Você fechou o dia com uma ideia. Ela ainda faz sentido de manhã?',
  'Gostei de ler o que você anotou. Dá pra tentar hoje mesmo?',
  'Nada de julgar o turno de ontem. O que dá pra fazer melhor até o almoço?',
  'Anotado. Agora a Vila espera. Qual missão você pega antes?',
  'Escrever já é metade do caminho. A outra metade é o quê?',
  'O que você escreveu não some. Quer que eu lembre à noite?',
  'Um recado pequeno vale mais que um plano enorme. Qual é o passo menor?',
  'Você pensou em amanhã. Amanhã chegou. E agora?',
  'Se ontem foi difícil, o recado mostra que você notou. Testa de outro jeito hoje.',
  'Recado guardado na estante. Quer reler antes de minerar?',
  'Não precisa de palavra bonita, só de palavra sua. O que você faria diferente?',
  'Vi seu plano. Se der certo, me conta à noite.',
  'Vi seu plano. Se não der certo, me conta também.',
  'O turno de ontem passou. Sobrou uma ideia. Ela cabe em hoje?',
  'Você deixou um rastro pro Heitor de hoje seguir. Vai seguir?',
  'Quem escreve à noite acorda com um mapa. Onde fica o X?',
  'Ontem você parou pra pensar. Isso conta. Qual tocha você acende primeiro?',
  'Seu recado tem cara de coisa possível. Tenta antes do almoço.',
  'Leve, curto, seu. Precisa de ajuda pra começar?',
  'Guardei o que você disse. Se mudar de ideia, também vale. Qual é a ideia de hoje?',
  'Uma frase ontem, um passo hoje. Que passo?',
  'Dia bom ou dia ruim, o recado ficou. Isso é constância. Repete hoje?',
  'Você já sabe o que quer testar. Falta só o primeiro minuto. Quando é?',
  'Não tem resposta errada nesse caderno. Tem a próxima tentativa. Qual é?',
  'Amanhã virou hoje. O que você escreveu ainda combina com o dia?',
  'Li duas vezes. Faz sentido. Quer dividir em dois pedaços?',
  'A Vila lembra do que você escreve. Você também lembra? Diz em voz alta.',
  'Seu recado pode virar hábito. Testa por três dias e me conta.',
  'Você notou uma coisa ontem. Notar é o começo. O que vem depois?',
  'Recado curto é picareta afiada. Onde vai cavar primeiro?',
  'Se ontem faltou algo, hoje tem chão novo. Qual missão abre o dia?',
  'Vi o plano. Ele depende de mais alguém? Combina com essa pessoa cedo.',
  'Você escreveu sem enrolar. Faz assim de novo hoje à noite?',
  'Ideia anotada não pesa. Ideia esquecida pesa. Leva ela no bolso hoje.',
  'O que você quer testar pode dar errado. Tudo bem. Tenta mesmo assim?',
  'Gosto de recado que fala de uma coisa só. Essa coisa cabe antes da escola?',
  'Guardei. Quando terminar, acende a tocha e volta aqui.',
  'Você reparou no seu próprio dia. Pouca gente faz isso. Repara de novo hoje?',
  'Está escrito, está combinado com você mesmo. Que horas começa?',
  'Ontem à noite você sabia o que fazer. De manhã ainda sabe?',
  'Um passo pequeno todo dia enche o baú. Qual é o passo de hoje?',
  'Se o recado fala de tela ou de sono, começa cedo. Não deixa pra noite.',
  'Ler o que você escreveu me deu uma ideia. Quer ouvir depois do turno?',
  'Recado anotado. Se for difícil, corta pela metade. Que metade fica?',
  ACHADO_ON ? 'O achado de ontem já está na estante. O plano abriu. Qual dos dois você olha primeiro?' : 'A prova de ontem fechou. O plano abriu. Qual dos dois você olha primeiro?',
  'Escreveu, dormiu, acordou. Agora faz. Precisa de lembrete no meio do dia?',
  'Não precisa acertar de primeira. Precisa tentar hoje. Vai?',
  'Sua ideia de ontem está aqui, inteira. Qual palavra dela é a mais importante?',
  'Turno novo. Leva o recado ou deixa aqui comigo? Escolhe.',
  'O Ferreiro diria: faz. Eu digo: faz devagar. Por onde?',
  'Você escreveu pra si mesmo. Confia no que escreveu. Testa antes do jantar.',
  'Cada recado é um tijolo. Hoje coloca mais um?',
  'Se der pra fazer em cinco minutos, faz agora. Dá?',
  'Anotei sem mudar nada. É seu. Quer trocar uma palavra antes de começar?',
  'Ontem você olhou pra trás. Hoje olha pra frente. O que aparece primeiro?',
  'O que você escreveu serve de mapa. Segue até a primeira tocha e me conta.',
  'Uma coisa por vez. A primeira coisa é qual?',
  'Vi que tem alguém no seu recado. Fala com essa pessoa hoje?',
  'Recado feito é promessa pequena. Pequena cabe no dia. Cumpre até quando?',
  'Deixei seu recado na estante, ao lado dos erros. Os dois ensinam. Qual você usa hoje?',
  'Se o dia apertar, guarda uma parte do plano pra amanhã. Que parte?',
  'Já leu o próprio recado hoje? Faz isso antes da primeira missão.',
  'Você foi honesto no que escreveu. Isso já ajuda. Qual é o primeiro teste?',
  'Ideia boa não precisa de plateia. Testa quieto e me conta à noite.',
  'Pensou em amanhã com calma. Faz o mesmo com a primeira hora de hoje?',
  'O recado de ontem é sua bússola. O norte é o quê?',
  'Sem cobrança do que ficou pra trás. Só o de hoje. Qual é o de hoje?',
  'Recado guardado e tocha nova. Acende com o quê?',
  'Quer saber se a ideia funciona? Só tem um jeito. Quando?',
  'Escreveu e fechou o dia. Hoje abre com essa mesma ideia ou com outra?',
  'Você viu uma pedra no caminho ontem. Hoje contorna ou quebra?',
  'A Vila não pede perfeição. Pede a próxima tentativa. Qual é?',
  'Seu plano de ontem ainda vale. Se precisar, encurta. Qual versão fica?',
  'Uma frase sua vale mais que dez minhas. Repete ela pra você agora?',
  'Guardei o que você quer mudar. Começa pelo mais fácil ou pelo mais chato?',
  'Repetir o de ontem está bom. Mudar um detalhe é melhor. Qual detalhe?',
  'Escrever à noite treina a cabeça. Fazer de manhã treina o resto. Vai?',
  'O recado está claro. Se travar no meio, volta aqui. Combinado?',
  'Ontem terminou com uma ideia sua. Bom fim. E o bom começo?',
  'O que você escreveu dá pra testar em casa ou na escola. Onde primeiro?',
  'Sem pressa. Sem pular. Qual é o primeiro bloco?',
  'Seu recado é curto e direto. A Vila gosta assim. Termina antes do sol se pôr?',
  'Vi o que você quer tentar. Se precisar de lembrete, fala com a Placa.',
  'Vale relembrar à tarde. Escolhe um horário e me diz qual.',
  'A parte de pensar você já fez. A parte de fazer é menor. Começa quando?',
  'Recado bom cabe numa mão. O seu cabe. Qual dedo é o primeiro passo?',
  'Amanhã testa isso. E se for hoje, melhor ainda. Qual escolhe?',
];

