# O Laboratório

Fonte de verdade desde 10/12/2026. É a casa de dois trabalhos: **Engenheiro da Vila** (micro:bit e CreateAI, `docs/CONTRATOS_E_CARREIRAS.md` §11) e **Inspetor da Vila** (quem faz o jogo melhorar). Segue `docs/PADRAO_DE_JOGO.md`.

O Inspetor é pessoal, de pai para filho: só existe para a criança que o pai contratar. Sem contrato, o Laboratório fica só com o Engenheiro.

## A sala

Uma sala de verdade: o herói anda (toque ou setas) até a estação e a câmera chega perto. Cada estação mostra de longe o que tem: as fotos no mural, o próximo treino na planta, as medalhas no armário, o envelope em cima do cofre. Um objeto quica sobre a estação que espera por ele.

| Estação | O que é | Arquivo (`src/components/hero/lab/`) |
|---|---|---|
| Mural | os casos do Inspetor, cada um uma foto pregada, e a ronda da semana | `CaseWall.tsx`, `CaseBuilder.tsx` |
| Bancada | os 14 treinos num mapa desenhado na planta | `Bench.tsx`, `StepReader.tsx` |
| Máquina | as 4 lições de inteligência artificial | `Machine.tsx` |
| Armário | títulos, projetos que funcionaram e o cofre do salário | `Cabinet.tsx`, `Payday.tsx` |

Na Vila, **um objeto só** quica sobre o prédio, o mais importante agora (`labCall` em `cases.ts`): contrato, envelope, ideia que entrou no jogo, título novo, pergunta do pai.

## Inspetor da Vila

### O ciclo

1. O pai contrata (painel, aba Inspetor). Um contrato quica sobre o Laboratório.
2. A criança assina e ganha a **lupa**. Uma lupa de luz mostra o gesto até o primeiro caso.
3. A lupa fica na beira de qualquer tela. Ela leva até o problema e solta: a tela vira foto e o caso abre ali mesmo. Ao terminar, volta para onde estava.
4. Ela escolhe o tipo (quebrou, dá para burlar, repete demais, confunde, tive uma ideia) e responde às pistas, escrevendo ou falando. Só a primeira é obrigatória; cada pista boa acende uma estrela.
5. O pai pergunta, aprova com duas notas (tamanho do problema e força da explicação) ou guarda com o motivo.
6. O gold junta num envelope que abre no cofre, no sábado.
7. Quando a melhoria entra no jogo, o pai marca, e a criança vê a cena "Está no jogo!".

O pai também pode abrir um caso para ela investigar.

### Pagamento e títulos (`src/config/inspetor.ts`)

Confirmado pelo pai em 10/12/2026: 5 gold por semana para começar, 2 casos aprovados para receber, +1 pela ronda, extras por caso com teto, o nome Inspetor da Vila, os títulos e os salários de 8, 12 e 16.

| Título | Salário por semana | Aprovados | Bem explicados | No jogo |
|---|---|---|---|---|
| Observador | 5 | 0 | 0 | 0 |
| Inspetor | 8 | 4 | 1 | 0 |
| Inspetor-chefe | 12 | 10 | 4 | 1 |
| Mestre dos Sistemas | 16 | 24 | 10 | 5 |

- O salário só entra na semana com **2 casos aprovados** (`SALARY_CASES`), uma vez por semana. Dois selos na porta do cofre mostram quantos faltam.
- A semana vai de sábado a sexta e paga no sábado seguinte. Vale o dia em que a criança **enviou** o caso, não o dia em que o pai aprovou: a demora do pai não tira salário. Se o envelope daquela semana já foi aberto, o gold entra no próximo.
- Extra por caso: tamanho 1, 2 ou 3, mais explicação 1, 3 ou 5. A explicação vale mais.
- Contar um atalho soma 2: contar vale mais do que usar. Entrar no jogo soma 5.
- O extra dos casos tem teto de 20 por envelope (`BONUS_CAP`). Salário e ronda ficam fora do teto. O título nunca desce.
- A ronda da semana soma **1 gold** (`ROUND_GOLD`), uma vez por semana, quando o pai aprova.
- Ao abrir um caso aprovado, a criança vê a conta: uma linha para cada parte (problema, explicação, atalho, ronda, entrou no jogo) e a soma. Se o teto segurou, aparece "Limite da semana".

### Ronda da semana

Doze inspeções dirigidas, uma por semana, sem repetir até passar por todas. Cada uma treina um jeito de olhar: empatia, limites, economia, probabilidade, tempo, linguagem, exceção, comparação.

É uma busca. A criança pega o bilhete no mural, ele fica pendurado na lupa, e a missão aparece enquanto ela procura pelo jogo. Ao soltar a lupa, o caso já abre nas **perguntas daquela missão** (`clues` de cada `RoundDef`). Se achou outra coisa no caminho, "É outro problema" leva aos cinco tipos: vira um caso comum, e a ronda continua aberta para outra hora.

### O que fica guardado

`cases/{id}`: tipo, pistas, com que frequência, lugar, ponto na tela, foto, versão do jogo, erros do sistema, conversa, notas e o que mudou. É dado estruturado: serve de lista de conserto (botão "Copiar a lista de conserto") e mostra como a criança observa, explica e propõe.

`careers/{uid}.inspetor`: contrato, título e envelopes (`round`: gold da ronda; `weeks`: semanas com salário já pago); só o pai escreve. No caso que o pai abriu, `sentOn` guarda o dia em que a criança respondeu. `village.claimed['inspetor:*']`: o que ela já assinou, viu e abriu. O pagamento é `goldTransactions/salario_{uid}_{sábado}`, que impede pagar duas vezes.

## Bancada e máquina

Cada treino: objetivo, **previsão** (o que você acha que vai acontecer?), montagem passo a passo, conferência em luzes, **melhoria** e entrega ao pai. As camadas de previsão e melhoria estão em `src/config/engenheiroCamadas.ts`. O treino seguinte abre quando ela **entrega** o anterior, sem esperar a aprovação (`labTrail.ts`).

## Testar os dois lados: painel Teste

No desenvolvimento, com a conta de teste, o painel **Teste** tem a parte **Laboratório**. "Testar o Inspetor" contrata e liga um banco de mentira, só para o Laboratório e só neste navegador. O código do jogo e do painel do pai é o de verdade.

- **Painel do pai** abre por cima do jogo. **+3 casos** e **Pai aprova tudo** adiantam o trabalho. **Chegou sábado** passa uma semana inteira e libera o envelope. **Recomeçar** zera. **Desligar** volta ao banco da conta de teste.
- O salário aberto no cofre entra no gold da conta de teste.
- Enquanto está ligado, as Encomendas também vêm do banco de mentira.

Código em `src/dev/` e `scripts/lab-teste.ts` (troca os imports no servidor de desenvolvimento; o build não leva nada). Ele não confere as regras do Firestore: antes de publicar, `firestore.rules` precisa subir com `cases` e `answerLog`.

## Arte

Peças em `public/assets/village/lab/`, geradas a partir de peças do próprio jogo (`docs/ARTE_PIPELINE.md`). Ícones repetidos vêm de `src/config/arte.ts`. O cofre e o envelope são folhas de quadros desenhados (`Sheet.tsx`).

## Testes

`cases.test.ts`, `labTrail.test.ts`, `arteUnica.test.ts`.
