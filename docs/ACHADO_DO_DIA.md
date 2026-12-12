# Achado do Dia (a nova prova do dia)

Plano aprovado pelo pai em 11/12/2026. **Estado: ensaio local.** A prova atual continua no ar até o pai liberar a troca.

Como jogar no computador (só em desenvolvimento, não grava e não paga nada):
`http://localhost:5173/flash?achado=<id>`. `&semente=7` repete o mesmo dia.

Os 20 achados, na ordem em que chegam (lote 1 e lote 2, ambos de 11/12/2026):

| Sítio | Observatório |
|---|---|
| `trex` T. rex | `saturno` Saturno |
| `formigueiro` Formigueiro | `lua` Mar da Tranquilidade |
| `marajo` Vaso marajoara | `etna` Etna |
| `preguica` Preguiça-gigante | `estacao` Estação Espacial |
| `cerrado` Árvore do Cerrado | `nebulosa` Nebulosa de Órion |
| `escaravelho` Escaravelho do Egito | `eclipse` Eclipse do Sol |
| `mosaico` Mosaico romano | `marte` Marte |
| `espada` Espada do cavaleiro | `halley` Cometa Halley |
| `amonite` Amonite | `jupiter` Júpiter |
| `astrolabio` Astrolábio (naufrágio de 1500) | `cruzeiro` Cruzeiro do Sul |

Com 20, são 20 dias sem repetir. Depois volta o mais antigo, com outra versão das perguntas pelo nível dele.

Com o museu na Vila: `http://localhost:5173/flash?museu=1`. As peças ficam só neste navegador; `?museu=zera` esvazia o museu e deixa jogar o dia de novo.

## A ideia

Todo dia o Sábio e a criança abrem **uma coisa de verdade**: um fóssil, um planeta, uma invenção. A peça do dia é a embalagem. Dentro dela o dia continua cobrindo a lição, matemática, ciências, inglês, história ou geografia e a escrita.

1. **Mistério.** Aparece um pedacinho. Ela dá um palpite, que não vale nota e fica pendurado na parede.
2. **Escavação.** São 8 perguntas. Cada acerto abre mais um pedaço, e o fato contado fala do que acabou de aparecer.
3. **Erro.** A cena escurece e os objetos mostram por que a escolha não serve. Depois vem o caminho, **sem o resultado**, e ela tenta de novo. No segundo erro a lição mostra até o fim. A peça sempre sai inteira.
4. **Museu.** A peça desce no pedestal e ela escreve a placa com as próprias palavras.
5. **Prêmio.** Cada descoberta solta da peça o que vale, e os contadores sobem. Acerto de primeira: o mesmo gold e XP por acerto da prova de hoje. Errou e consertou: metade do XP, sem gold (`payOf` em `session.ts`; confirmado pelo pai em 11/12/2026).

A criança não vê nota nem nível. O progresso é a própria peça aparecendo.

## Regras do conteúdo

- O nome da peça só aparece no fim; durante o dia é "ele".
- Cada erro tem a sua explicação (`trap`) e um desenho. Pergunta que só se explica com texto não entra na **sonda** (um degrau acima do nível). Na **volta** (regra que ela errou antes) pode entrar, com a frase no meio da cena.
- A lição do **primeiro erro** nunca mostra a resposta: o desenho dela vai na sombra com um "?" (`teach.hide`, por padrão o da resposta) e `teach.hint` aponta a pista. No segundo erro aparece tudo. Na de ordenar, ele vê a ordem DELE com o tempo de cada um.
- A lição pode ser uma cena com objetos (`teach`), um desenho do Túnel (`viz`) ou vários desenhos em sequência (`desenho`, um quadro por frase). No primeiro erro o número da resposta sai coberto com "?" (`veil` em `LessonArt`).
- A placa nunca prende o dia: depois de dois pedidos do Sábio, o texto dele é aceito.
- Fato só entra conferido. A fonte do número fica no comentário do arquivo do achado.
- Perguntas com `d` (dificuldade) diferente são **versões da mesma pergunta**: o jogo escolhe a mais perto do nível dela naquela matéria.
- A sonda evita a matéria que a volta já trouxe naquele dia.
- Vale a primeira tentativa, sempre.
- A pergunta da placa varia: opinião, "e se…", discordar, explicar para alguém e uma opinião antiga de volta.

## Como criar um achado

1. Arte: a peça inteira, o troféu para o museu, 3 etiquetas do palpite e os objetos das lições. Receita em `docs/ARTE_PIPELINE.md`; cortes em `design/prova-2026-12/exporta.cjs` e, para os 8 de 11/12, `gerar8.cjs`, `gerar9.cjs` e `exporta3.cjs`. Na peça do sítio, as vigas dos cantos do quadro vão por cima da arte, senão somem quando a terra cai. Objeto que se repete entre achados usa o mesmo arquivo de `obj/`.
2. Conteúdo: copie `src/data/achados/trex.ts`. São 8 passos, sendo um `'volta'` e um `'sonda'`.
3. No sítio, `spots` diz onde a terra abre (x, y e raio em pixels da peça). São 9: a dica, sete pedaços e o último, que abre tudo. A dica intriga sem entregar: nada da etiqueta certa nela. Cada pedaço abre o que o fato daquele passo conta.
4. Registre em `src/data/achados/index.ts` e rode `node scripts/run-english-tests.mjs quiz`. O teste confere desenhos, habilidades, explicações e 200 dias sorteados para quatro níveis de criança.

## Visitas: o mesmo achado com outro ângulo (12/12/2026)

Combinado com o pai em 12/12/2026: a arte de um achado é feita uma vez, e ele volta com outro ângulo, não com as mesmas perguntas.

- Vistos os 20, volta o que faz mais tempo (cerca de 3 semanas depois). A visita de hoje é a próxima depois das que ele terminou (`visitCount` e `visitOf` em `src/services/achado/museum.ts`); depois da última, o ciclo recomeça.
- Cada visita fica em `visits` do achado (`Visit` em `types.ts`): nome do ângulo, mistério, resposta (`reveal`), 8 passos com um `'volta'` e um `'sonda'`, placa e, se preciso, outras aberturas (`spots`). Nome, lugar e arte são os da 1ª visita.
- Na volta ele já sabe o que é: o mistério vira **a pergunta do dia** sobre a peça ("Ele voltou! Hoje a pergunta é…"), e a resposta aparece no fim junto do nome.
- Os fatos seguem as aberturas da peça, como na 1ª visita, mas contam outra coisa. Uma pergunta pode usar o que ele aprendeu antes ("Lembra da primeira vez…").
- O dia grava `visit` e `angle`: ao voltar no mesmo dia vale a mesma visita, e o pai vê o ângulo no painel e no resumo.
- Objetos novos das visitas: `design/prova-2026-12/gerar12.cjs` e `exporta5.cjs`. Antes de gerar, confira se o objeto já existe em `obj/` (um desenho por coisa).
- O teste confere cada visita como um dia inteiro e não deixa uma visita repetir pergunta, mistério ou placa de outra.
- Ensaio de uma visita: `?achado=trex&visita=2`.
- Prontas (12/12): as 2ª e 3ª visitas dos 20 achados, 40 ao todo. Cada achado tem um comentário com as fontes dos fatos novos logo acima de `visits`.
- Objetos novos das visitas: `estrela-azul` (cores das estrelas) e `polvo` (mosaico).
- Pergunta de conta comprida: com a tela deitada, o contador desce (`.ac-lado.is-rodas` em `achado.css`) para o texto, mesmo com 4 linhas, nunca encostar nele. Conferido com todas as 180 perguntas de rodas nas 5 telas.

## Onde está cada coisa

| O quê | Arquivo |
|---|---|
| Conteúdo | `src/data/achados/` |
| Montar o dia, corrigir, registrar a resposta | `src/services/achado/session.ts` |
| Medidas de cada cenário | `src/config/achadoArt.ts` |
| Cena (canvas) | `src/components/hero/achado/findScene.ts` |
| Fluxo, perguntas e placa | `src/components/hero/achado/FindGame.tsx` |
| Lição do erro | `src/components/hero/achado/FindLesson.tsx` |
| Prêmio do fim | `src/components/hero/achado/FindPrize.tsx` |
| Sons | `src/components/hero/achado/achadoSfx.ts` |
| Saguão, sala das peças e caminho entre as telas | `MuseumHall.tsx`, `hallScene.ts`, `MuseumRoom.tsx`, `Museum.tsx` |
| Relógio, câmera e personagens das cenas | `src/components/hero/achado/stage.ts` |
| Qual achado chega hoje, salas e portas abertas | `src/services/achado/museum.ts` |
| Interruptor, nomes e tamanho da fachada | `src/config/achado.ts` |
| Ensaio (só em desenvolvimento) | `src/components/hero/achado/FindPreview.tsx` |

## Registro (pronto no ensaio em 12/12/2026)

Pedido do pai em 12/12/2026: antes de publicar, tudo o que acontece fica gravado e dá para revisar por semana.

- **Onde:** `dailyQuizzes/{uid}_{data}`, o mesmo documento da prova, com `kind: 'achado'`. Por isso o fechamento do dia, a sequência, o melhor da semana e o resumo das 20h continuam vendo o dia feito. Campos da prova que continuam: `completed`, `score` (certas de primeira), `totalQuestions`, `xpEarned`, `goldEarned`, `reflection` (a placa), `resumes`. Formato e leitura em `src/services/achado/record.ts`.
- **O que o dia guarda:** o achado e o nome, a versão do conteúdo (`rev`, muda quando o texto do achado é corrigido), o plano (a versão de cada pergunta e a ordem das placas; as do Túnel vão inteiras, porque o Túnel sorteia de novo), o palpite, cada resposta vencida e o erro na pergunta em que ele parou.
- **Voltar de onde parou:** recarregou, volta na mesma pergunta, com as mesmas placas e a peça aberta até ali (`FindScene.restore`). O Sábio diz que guardou tudo. Se ele já tinha errado a pergunta em que parou, ela continua valendo como erro. Com as oito feitas, volta para o nome e a placa.
- **Pagar:** `FirestoreService.payQuizRewards`, a mesma chave da prova (`quiz:{data}`): nunca paga duas vezes no mesmo dia. Paga primeiro e só então fecha o dia; se falhar, a placa volta para ele pregar de novo, sem a IA ler outra vez. Depois do dia feito, `afterDayDone` (o mesmo da prova): desafio, esmeralda dos 8 de 8, sequência, amizade do Sábio.
- **Registro único:** cada resposta vai para `answerLog` com `game: 'achado'` e `ref` = `achado#passo:origem@versão`, e atualiza o nível dele por matéria.
- **Painel do pai** (`AchadoDayCard.tsx`): a peça, o palpite, cada pergunta com o que ele fez e o erro em que caiu, a placa, as recarregadas e o aviso quando o texto foi corrigido depois. Dia de Achado nunca oferece "gerar prova".
- **Telegram:** "resumo" mostra o Achado do dia; "semana" manda os últimos 7 dias comparados com os 7 antes (dias feitos, certas de primeira por matéria e nível, o que melhorou e o que continua difícil, respostas com pressa, as placas e ajustes). Texto em `functions/src/weekText.ts`; o mapa de habilidades do servidor é gerado por `node scripts/skill-map.mjs` e o teste avisa quando se separa do jogo.
- **Ensaio e banco:** `?museu=1` guarda neste navegador, no mesmo formato, e não paga. `?museu=banco` usa o banco de verdade: só na conta de teste e com o OK do pai. Conferir com `design/prova-2026-12/retoma.cjs <tela>` (`OBS=1` para o observatório). No banco, `design/prova-2026-12/banco.cjs` (para na hora se a conta não for a de teste; usa `?d=` para simular um dia sem prova feita). Rodado em 12/12/2026 com OK do pai: troca da prova pré-gerada, volta na mesma pergunta com o erro valendo, pagamento uma vez só, sequência, registro das 8 respostas e o cartão do painel, tudo certo.
- **Tempo do dia:** cada gravação leva os segundos jogados até ali, e a volta continua a contar a partir deles.
- **Proteções (revisão de 12/12/2026):** dia terminado não muda mais (uma aba antiga não joga de novo nem regrava); as respostas vão para o aparelho antes de fechar o dia; se a aba fechar entre gravar o dia e soltar a sequência na Vila, a marca `afterDone` faz isso na próxima abertura; o palpite fica gravado até o fim; a pergunta trocada por correção é regravada no plano; sem conseguir ler as peças, o museu tenta de novo e não mexe no portão. "Saiu e voltou" conta também quando ele fecha e abre o achado no mesmo dia.
- **Dia da troca:** se ele já fez a prova antiga hoje, o dia está feito e a caixa só chega amanhã. Prova gerada com antecedência e não feita é trocada inteira pelo Achado.

## O que vem depois

Combinado com o pai: 10 temas, ele joga duas semanas, e só então o resto.

1. ~~Mais 8 achados para o sítio e o observatório~~: prontos no ensaio em 11/12/2026, jogados nas cinco telas.
   ~~Lote 2, mais 10~~: prontos no ensaio em 11/12/2026. Arte em `design/prova-2026-12/gerar11.cjs` e `exporta4.cjs`.
2. ~~Gravar e retomar de onde parou, pagamento e registro de respostas~~: prontos no ensaio em 12/12/2026 (seção Registro). Testados no banco, na conta de teste, com o OK do pai, em 12/12/2026.
3. Dia em que o Sábio erra, Conselho da Vila no sábado e surpresas.
4. Painel do pai: nível, regras que voltam, aviso de resposta com pressa e de texto curto.
5. Os outros lugares: ruínas, oficina de invenções, laboratório de misturas e fogueira do Sábio. O mesmo tema volta com outro ângulo, e a peça do museu ganha mais uma parte.

## Museu na Vila (aprovado pelo pai em 11/12/2026, publicado em 12/12/2026)

O Museu ocupa o lugar do Armazém. Tudo depende de `ACHADO_ON` (`src/config/achado.ts`), ligado para todos desde 12/12/2026 com o OK do pai. No computador de quem desenvolve, o Museu roda em ensaio (nada grava nem paga); `?museu=banco` usa o banco (só na conta de teste) e `?prova` mostra a prova antiga para comparar.

- **Na Vila:** a caixa do dia espera na porta, com a fachada colorida enquanto o resto está trancado. Tocar no prédio, na Mina trancada ou no Sábio abre o saguão.
- **Saguão:** ele corta a corda com a picareta, a tampa abre e a luz voa até a porta do lugar do dia. Só abre porta de lugar que já tem peça; as outras tremem.
- **Sala:** as peças do lugar nos nichos, 8 por página (hoje são 10 em cada lugar). A tocada desce no pedestal com a placa que ele escreveu.
- **Sorteio:** primeiro os achados que ele nunca viu, sem repetir o lugar de ontem. Vistos todos, volta o mais antigo. O mesmo dia dá sempre o mesmo achado.
- O `id` continua `bau`: níveis, custos e o que ele libera (Torre, Biblioteca, Cofre, Baú do Dia) não mudam. O achado abre mesmo sem construir e em ruínas.
- Fachadas em `public/assets/village/buildings/museu-*.png` e `natal/`; cortes em `design/prova-2026-12/exporta2.cjs`, `vaos.cjs` e `caixinha.cjs`.
- **Teclado:** a cena é dona das teclas enquanto está aberta (`useSceneKeys.ts`); Esc sai.
- **Meia-noite:** o achado vale para o dia em que a caixa foi aberta.
- **Dia desligado pelo pai** (`quizEnabled` falso): não chega caixa, e o museu continua aberto para rever as peças.
- `design/prova-2026-12/prova-revisao.cjs <tela>` refaz no navegador as falhas que a revisão de 11/12/2026 achou.
- **A troca (12/12/2026, OK do pai):** primeiro subiu o Achado inteiro desligado, com a trava de `ensureDailyQuiz` (uma versão antiga aberta em outro aparelho nunca gera prova por cima de um dia de Achado); depois o deploy das functions (resumo do Achado e "semana"); por fim `ACHADO_ON` ligado. Com ele ligado, o `HeroPanel` mostra o Museu no lugar da `DailyQuiz`. Publicado só o Achado: o Baú do Dia de 3 cadeados, o Recado, o Dilema e os contratos da Mina continuavam esperando o pai jogar.
