# Nível por criança

Plano de 10/12/2026. Pedido do pai: em pouco tempo de jogo ter o perfil completo do nível de cada criança, testar esse nível sempre, manter o desafio na medida e usar a IA para o conteúdo não acabar nem se repetir. Completa `docs/AVALIACAO_MENSAL.md` (a Expedição) e `docs/APRENDER_A_APRENDER.md` (escada de ajuda e Estante única). **No código, ainda sem publicar:** só o registro único de respostas (`src/services/answers/`, coleção `answerLog`), ligado ao Túnel e à prova. O cálculo do nível ainda não existe.

## 1. O que existe hoje

| Jogo | O que guarda de cada resposta | Serve para o nível? |
|---|---|---|
| Prova do dia | pergunta, escolhida, certa, tempo, 2ª tentativa | em parte: 11 habilidades largas (toda a matemática é `MAT.OP2`), sem dificuldade e sem a ordem em que as opções apareceram |
| Túnel | só certas e total por regra; a memória do que errou fica no navegador | não: perde a pergunta, o tempo e a armadilha, e some ao trocar de aparelho |
| Mina (4 contratos) | nota e detalhes por contrato, sem habilidade comum | em parte: o Recado etiqueta o erro; a Forja diz a regra; ninguém junta |
| Redstone | etapas vencidas, tempo sempre 0 | não |
| Xadrez | nível do robô e resultado | só para o próprio xadrez |
| Livros | respostas no relatório do livro | não entra no perfil |

- O perfil (`learning/{uid}.profile`) lê só a prova. Ele escolhe o **tema** do dia; a **dificuldade** é o mesmo texto fixo de 5º ano para qualquer criança.
- O nível de inglês tem teto manual no painel.
- Nada confere se a resposta foi pensada. Acerto rápido demais, ou sempre na mesma posição, conta como saber.

## 2. Registro único de resposta

Todo jogo grava a mesma linha, uma por pergunta, em lote no fim da partida:

`{ jogo, habilidade, dificuldade 1..5, pergunta, opções na ordem mostrada, posição da certa, escolhida, certa de primeira, ajuda usada, armadilha, tempo, vale, motivo, data }`

**`vale`** separa saber de clicar. Não conta para o nível:
- resposta mais rápida do que dá para ler o enunciado (7 palavras por segundo);
- sequência longa na mesma posição;
- acerto com ajuda, que conta como ajuda.

Metade ou mais das respostas do dia sem valer acende um aviso no painel do pai. A criança não leva bronca.

## 3. Mapa de habilidades

Um mapa só para todos os jogos, a partir das 57 regras do Túnel, que já têm dificuldade de 1 a 5 e armadilha explicada. Cada habilidade tem matéria, pré-requisito e faixa de ano (BNCC). A prova e a Mina passam a usar esses códigos.

## 4. Como o nível é calculado

- Por matéria e por habilidade: um nível de 1 a 5 **e o quanto temos certeza**.
- O chute é descontado (com 3 opções, 1 em 3 acerta sem saber).
- Sem prática a certeza cai, e a habilidade volta a ser testada.
- Simulação (4.000 crianças fictícias, modelo ideal): com perguntas que se ajustam, **12 respostas por matéria** põem 91% a no máximo um degrau do nível verdadeiro; 16 respostas, 95%. Com perguntas sorteadas, como hoje, são precisas 24 para chegar a 92%. Cinco matérias pedem cerca de 60 respostas: duas ou três descidas no Túnel. Com crianças de verdade pode levar mais.

## 5. Na medida, todo dia

- Alvo: 70% a 80% de acerto. Acima disso sobe, abaixo desce e volta ao pré-requisito.
- A mistura de cada partida: cerca de 70% no nível dela, 15% de erros antigos em outra pergunta, 15% de sonda (um degrau acima ou algo que não aparece há semanas). A sonda é o teste constante, sem cara de teste.
- Na primeira vez, a descida de boas-vindas no Túnel faz o nivelamento jogando.
- Dominar é acertar sem ajuda em dois dias diferentes, em perguntas diferentes.

## 6. Conteúdo que não acaba

- Matemática e lógica: moldes em código, infinitos e sempre certos.
- Inglês, português e mundo: a IA escreve por **habilidade e dificuldade**, antes de precisar. Cada pergunta passa pelo validador e por um segundo leitor, e só então entra no estoque.
- Estoque baixo numa habilidade dispara a próxima leva. Nada é gerado com a criança esperando.
- A dificuldade verdadeira é corrigida pelas respostas. Pergunta que quase todos erram, ou que ninguém erra, sai para revisão.
- A mesma pergunta não volta para a mesma criança; a habilidade volta.

## 7. O que cada um vê

- **A criança:** nenhum nível, nota ou porcentagem. Ela sente que o desafio está na medida.
- **O pai:** por matéria, onde está, se subiu no mês, o que travou com um exemplo real e uma coisa para fazer em casa. Com poucos dados, o painel diz isso.

## 8. Ordem

1. Registro único com a trava, primeiro no Túnel e na prova. Sem ele, o resto é palpite.
2. Mapa de habilidades e cálculo do nível.
3. Túnel e prova escolhendo pelo nível; descida de boas-vindas.
4. Estoque da IA por habilidade e dificuldade.
5. Painel do pai.
6. Cada jogo reformulado (padrão do Túnel) já nasce ligado nisso.
