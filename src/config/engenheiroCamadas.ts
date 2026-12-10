// As duas camadas que faltavam nos treinos (docs/LABORATORIO.md): antes de montar, ele prevê; depois de funcionar, melhora.
// A primeira opção é a certa; a tela embaralha. Não mexe no texto dos treinos, que vem do documento.

export interface Layer {
  guess: { q: string; opts: [string, string, string]; why: string };
  better: string[];
}

export const LAYERS: Record<number, Layer> = {
  1: {
    guess: { q: 'Você tira o cabo e liga de novo. O programa...', opts: ['Continua na placa', 'Some', 'Só volta com o computador'], why: 'A placa guarda o último programa na memória, mesmo sem energia.' },
    better: ['Desenhe uma carinha sua, LED por LED.', 'Mostre duas carinhas, uma depois da outra.'],
  },
  2: {
    guess: { q: 'O nome terminou de passar. E agora?', opts: ['Começa de novo', 'Para no fim', 'A placa desliga'], why: 'O bloco está dentro do "sempre", que nunca termina.' },
    better: ['Faça o nome passar só quando apertar o botão A.', 'Coloque um desenho entre um nome e outro.'],
  },
  3: {
    guess: { q: 'Sem a última pausa, o coração...', opts: ['Parece ficar sempre aceso', 'Fica sempre apagado', 'Pisca mais devagar'], why: 'A tela limpa e acende tão rápido que o olho não vê o escuro.' },
    better: ['Imite um coração de verdade: tum-tum, pausa.', 'Alterne um coração grande e um pequeno.'],
  },
  4: {
    guess: { q: 'A contagem está em 9. Você aperta A. A tela mostra...', opts: ['10, passando', '0', '9 de novo'], why: 'Com dois algarismos, o número passa pela tela, como um texto.' },
    better: ['Faça A+B juntos tirarem 1 da contagem.', 'Toque um som quando chegar a 10.', 'Vire um placar, com uma variável para cada time.'],
  },
  5: {
    guess: { q: 'Saiu 6 três vezes seguidas. Na próxima, o 6...', opts: ['Tem a mesma chance de sempre', 'Fica mais difícil', 'Fica mais fácil'], why: 'O dado não tem memória. Cada jogada começa do zero.' },
    better: ['Anote 30 jogadas. Qual número saiu mais?', 'Faça uma moeda: cara ou coroa.', 'Some dois dados de uma vez.'],
  },
  6: {
    guess: { q: 'Se trocar o 30 por 200, a lua aparece...', opts: ['Até com a luz acesa', 'Só no escuro total', 'Nunca'], why: 'O nível de luz vai de 0 a 255. Quase todo quarto fica abaixo de 200.' },
    better: ['Mostre o nível de luz e descubra o número do seu quarto.', 'Faça um sol aparecer quando estiver claro.'],
  },
  7: {
    guess: { q: 'Com o LED virado ao contrário, ele...', opts: ['Não acende', 'Acende mais fraco', 'Acende igual'], why: 'No LED a corrente só passa em um sentido: entra pela perna comprida.' },
    better: ['Pisque S.O.S.: três curtos, três longos, três curtos.', 'Ligue com o botão A e desligue com o B.'],
  },
  8: {
    guess: { q: 'Numa nota mais aguda, o buzzer vibra...', opts: ['Mais rápido', 'Mais devagar', 'Igual'], why: 'Som é vibração. Quanto mais rápida, mais agudo.' },
    better: ['Invente uma melodia de 5 notas.', 'Faça o som mudar quando inclinar a placa.'],
  },
  9: {
    guess: { q: 'O pino está puxado para cima. Com o botão solto, ele lê...', opts: ['1', '0', 'Nada'], why: 'Puxado para cima quer dizer 1 em repouso. O botão liga no GND e derruba para 0.' },
    better: ['Conte quantas visitas tocaram.', 'Toque outro som se o botão ficar apertado.'],
  },
  10: {
    guess: { q: 'Neste circuito, ao tampar o sensor, o número...', opts: ['Cai', 'Sobe', 'Fica igual'], why: 'No escuro o LDR deixa passar menos energia, e chega menos no P2.' },
    better: ['Meça em 3 lugares da casa e faça uma lista.', 'Mostre a luz como uma barra nos LEDs.'],
  },
  11: {
    guess: { q: 'Quem é a entrada e quem é a saída?', opts: ['Sensor entra, LED sai', 'LED entra, sensor sai', 'Os dois são saída'], why: 'Entrada traz informação para a placa. Saída faz algo no mundo.' },
    better: ['Deixe uma folga entre acender e apagar, para não piscar.', 'Faça o LED acender aos poucos.'],
  },
  12: {
    guess: { q: 'Você troca o fio e o pino juntos, e funciona. Você descobriu...', opts: ['Que funciona, mas não o erro', 'Que o erro era o fio', 'Que o erro era o pino'], why: 'Mudando duas coisas juntas, não dá para saber qual consertou.' },
    better: ['Monte um erro para o seu pai achar.', 'Escreva os 5 testes que você faria primeiro.'],
  },
  13: {
    guess: { q: 'Antes de mexer no que funciona, o melhor é...', opts: ['Guardar uma cópia', 'Apagar tudo', 'Mudar várias coisas juntas'], why: 'Com a cópia, dá para voltar se algo quebrar.' },
    better: ['Mostre para alguém e veja onde a pessoa trava.', 'Tire um bloco. Ainda funciona?'],
  },
  14: {
    guess: { q: 'Fechada, a luz é 5. Aberta, 125. O limite mais seguro é...', opts: ['Perto de 65', '6', '124'], why: 'No meio sobra folga dos dois lados, e o alarme não se engana.' },
    better: ['Pare o alarme com uma senha de botões.', 'Conte quantas vezes a gaveta abriu.'],
  },
};
