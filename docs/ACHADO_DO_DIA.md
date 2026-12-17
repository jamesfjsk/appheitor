# Achado do Dia (a nova prova do dia)

Plano aprovado pelo pai em 11/12/2026. **Estado: ensaio local.** A prova atual continua no ar até o pai liberar a troca.

Como jogar no computador (só em desenvolvimento, não grava e não paga nada):
`http://localhost:5173/flash?achado=<id>`. `&semente=7` repete o mesmo dia.

Os 20 primeiros achados, na ordem em que chegam (lote 1 e lote 2, ambos de 11/12/2026). Os dos 4 lugares novos estão na seção própria, mais abaixo:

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
- **Ordem (16/12/2026):** quando todas as marcas são datas ("em 1500", "há uns 2 mil anos", "hoje"), a data vai na placa, embaixo do desenho, e a criança ordena lendo o tempo. Antes ela só via a data depois de errar, e o dia quase nunca tinha contado aquelas datas: era chute (o Heitor errou 3 de 4). Quando a ordem é uma história ("depois", "no começo") ou um lugar na fila ("o 3º planeta"), a marca fica escondida, e qualquer número nela tem de ter aparecido antes no dia (regra em `confere.ts` e no teste). Na tela baixa, deitada ou em pé, o painel da ordem fica maior e a letra menor, para frase nenhuma vazar da placa.
- **A palavra da placa se conserta (16/12/2026, prévia aprovada pelo pai):** quando o Sábio aceita a placa, a mesma leitura devolve até 2 palavras escritas errado (`fix`: como ele escreveu, a certa e 2 da família). Elas brilham na placa enquanto o Sábio fala; depois a palavra sobe grande, as letras erradas caem, o Sábio fala a palavra e ele toca a letra certa entre 3 (a dele nunca volta como opção). Errou: a placa cai e a cena mostra como ficaria ("com ss fica deissaria"). Acertou: encaixa e aparece a família (deixa, deixar, deixaria). Fica de fora: acento, maiúscula, "pra/tá", nome, junto/separado, troca de mais de 3 letras. O museu guarda a placa consertada; `reflectionOrig` guarda como ele escreveu e `spelling`, o que fez em cada palavra. Cada palavra conta para o nível em `por_escreve` (registro `achado#placa:escrita`), fora do placar e do ouro do dia. Código: `services/achado/spelling.ts`, `PlaqueSpell.tsx`; testes em `placaEscrita.test.ts`.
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
5. Os outros lugares: ruínas, oficina de invenções, laboratório de misturas e fogueira do Sábio. ~~Cenas e um achado de exemplo em cada~~: prontos no ensaio em 14/12/2026 (seção abaixo). Falta: mais achados por lugar e decidir quando entram no sorteio.

## Os 4 lugares novos (conceitos aprovados pelo pai em 14/12/2026)

Cada lugar abre a peça de um jeito próprio. O resto do dia (palpite, 8 perguntas, lição, placa, prêmio) é igual ao do sítio.

| Lugar | `place` | Como a peça aparece | Achado de exemplo |
|---|---|---|---|
| Ruínas | `ruinas` | Um painel de 12 ladrilhos de pedra; a picareta quebra o ladrilho e o mosaico aparece | `farol` Farol de Alexandria |
| Oficina de invenções | `invencoes` | As partes descem da viga numa corda; o herói guia com a mão e prega com a picareta | `14bis` 14-bis |
| Laboratório de misturas | `misturas` | Um tanque cheio de névoa; o herói gira a válvula, a névoa sai pela chaminé e a peça aparece | `geodo` Geodo de ametista |
| Fogueira do Sábio | `fogueira` | A sombra no pano; o herói joga um punhado no fogo, as faíscas voam e pintam o pano | `troia` Cavalo de Troia |

- **Onde a peça abre:** nas ruínas, `spots` em pixels do painel de ladrilhos (ladrilho inteiro que contém o ponto, ou cujo meio está no raio); no laboratório e na fogueira, `spots` em pixels da peça, como no sítio. São 9 nos três.
- **Oficina:** em vez de `spots`, `boxes` (retângulos na imagem da peça) na ordem em que as partes descem. São 9, como os pontos: a dica, sete partes e a última. Um quadradinho que cai em mais de uma caixa fica com a menor; o que não cai em nenhuma vai para a mais perto (nunca desce lasca solta).
- **Lição de caixas** (`show.k === 'caixas'`): `thing` diz o objeto desenhado dentro das caixas (padrão `dente`). As frases da lição seguem o objeto (`BOXED` em `session.ts`); objeto novo nas caixas precisa de uma linha lá.
- **Fogueira:** `shadowTo` corta a sombra da dica numa altura da peça, para ela não entregar a etiqueta certa (no Troia, as rodas ficam de fora).
- **Revisão por agente em 14/12/2026:** consertados a volta da névoa e do pano depois de recarregar, a grade da névoa presa à peça (girar a tela não a tira do lugar), a chaminé fora da tela, a corda saindo da viga para cima, o brilho da dica, sons próprios de pedra, registro e arremesso, a planta de avião na prancheta (agora engrenagens, `gerar17.cjs`), o herói em cima do Sábio na hélice, as alturas do farol que se contradiziam e textos ("at the top", "Imagine…" no Troia).
- **Ordem com 4 itens:** os três exemplos usam 4; a tela aguenta (conferido nas 5 telas).
- **Medidas** em `achadoArt.ts`: `tiles` e `cover` (ruínas), `beam` (altura da viga de onde a corda desce), `wheel` e `vent` (válvula e chaminé do laboratório), `fire` (base das chamas) e `pan` (enquadramento na largura; a fogueira em pé usa 0,38 para o fogo não sair da tela).
- **No laboratório**, a válvula do desenho ficava na altura da cabeça do herói; foi apagada do fundo (`gerar16.cjs`, e `junta-p.cjs` no em pé, com uma luva de latão na emenda do cano) e o jogo desenha a válvula mais baixa, onde a mão alcança. Os quadros da válvula saem do desenho antigo (`misturas-l-v2.png`).
- **Arte:** conceitos em `design/prova-2026-12/gerar13.cjs`, cenas vazias em `gerar14.cjs`, peças, objetos, etiquetas e fogo em `gerar15.cjs`, cortes em `exporta6.cjs`.
- **Ordem de chegada:** os lugares se revezam no sorteio (decisão do pai em 14/12/2026), então os 4 entram logo. Por enquanto há um achado por lugar; os próximos saem da fábrica (seção abaixo).
- **Conferido no ensaio em 14/12/2026:** os 4 jogados inteiros errando tudo (lição de cada pergunta), a primeira pergunta nas 5 telas, "reduzir movimento", voltar de onde parou depois de recarregar, as 4 portas novas do saguão e as salas com o troféu. Roteiros: `joga.cjs <id> <tela> erra` (`PORTA=5181 CERTA=0`), `retoma4.cjs <id>` e `museu4.cjs <tela>`.

## Fábrica de achados (pedido do pai em 14/12/2026)

O pai pediu uns 10 achados por lugar, com a IA escrevendo para o conteúdo não ficar repetido e durar bastante. Mesmo esquema das fábricas do Túnel e do Recado: **um escreve, a regra confere, dois de outras empresas leem**, e só o que o pai aprova entra no jogo.

- **Quem faz o quê:** o Opus 5.5 escreve (em fluxo, pensando o quanto precisar). A regra é `src/services/achado/confere.ts`: as mesmas conferências do teste, mais algumas só para o texto novo (dica do primeiro erro obrigatória, só desenhos que existem, pergunta que não se repete em achado nenhum). O GPT-5.6 Sol e o Sonnet 5.5 leem fatos, contas, respostas únicas, dicas, português, inglês e nível. O que falha volta ao escritor com a lista de problemas (e a lista das rodadas anteriores, para ele não desfazer conserto); até 6 rodadas.
- **Três pedidos** (`scripts/achado/fabrica.mts`):
  - `--pauta <lugar> --n 12`: temas para achados novos, em `src/data/achados/pauta.json`. O pai escolhe os temas.
  - `--novo <pauta-NNN>`: o primeiro dia de um achado novo, com o pedido de arte (peça, troféu e até 8 desenhos novos). As aberturas (`spots`, `boxes`, `shadowTo`) são medidas na imagem depois.
  - `--visita <achado> --n 1`: outro dia com um achado que já existe (outro ângulo). Usa a arte que já existe.
- **Onde fica:** tudo o que passou vai para `src/data/achados/estoque.json` com `aprovado: false`, junto das fontes de cada fato e do custo. O jogo não importa o estoque. `scripts/achado/aprova.mts <id>...` passa para `aprovados.json`, que o `index.ts` junta aos escritos à mão. Um achado novo só passa com a arte e as aberturas prontas; `--volta <id>` tira do jogo. Depois de aprovar, os testes do Achado conferem tudo de novo.
- **Custo** (14/12/2026): a pauta sai por uns US$ 0,15 por lugar; um dia inteiro sai por uns US$ 2 e leva uns 9 minutos, quase tudo em rodadas de conserto. O teto de US$ 50/mês é do jogo rodando; a fábrica roda no computador, com o OK do pai para cada lote.
- **Escrito à mão também passa pelos leitores** (decisão do pai em 14/12/2026, o meio-termo): eu escrevo e `--confere <achado> --dia <n>` passa a regra e os dois leitores, uns US$ 0,20 por dia. **Leitura única, só 4 tipos de erro** (pedido do pai em 16/12/2026, porque a maioria dos apontamentos era implicância): fato, número ou data errados; resposta errada, ou opção errada que também vale; conta que não fecha; coisa perigosa ou assustadora para a criança. Estilo, palavra "mais precisa", dica que ajuda demais e nível ficam de fora. Conserto o que for real e pronto, sem rodada de releitura (o mesmo texto não é lido duas vezes: `scripts/achado/leituras.json`). Na fábrica é igual: os leitores leem uma vez, o escritor conserta uma vez, e o apontado fica na prancha para conferir.
- **Visita nova só no fim da lista.** Os dias jogados guardam a visita pela posição: pôr uma no meio, ou tirar uma, faz os dias antigos apontarem para a errada. O teste "visita nova só entra no fim" guarda a ordem; `aprova.mts --volta` não tira visita.
- **Publicado em 14/12/2026 (OK do pai):** os 4 lugares novos, o sorteio que reveza os lugares e a 2ª visita de farol (da fábrica), 14-bis, geodo e Troia (à mão). Antes, os primeiros dias dos 4 passaram pelos leitores e foram consertados (voo "primeiro" que não foi o primeiro, lenda contada como fato, dicas que davam a resposta).
- **O que os leitores pegam:** fato discutido dito como certo (quem construiu o farol), regra de português errada (crase), conta com duas leituras, opção errada que também valia. Eles foram avisados de que o último passo não tem fato, que a dica pode apontar o caminho e que palavra simples e verdadeira vale mais que precisão de adulto.

## Museu na Vila (aprovado pelo pai em 11/12/2026, publicado em 12/12/2026)

O Museu ocupa o lugar do Armazém. Tudo depende de `ACHADO_ON` (`src/config/achado.ts`), ligado para todos desde 12/12/2026 com o OK do pai. No computador de quem desenvolve, o Museu roda em ensaio (nada grava nem paga); `?museu=banco` usa o banco (só na conta de teste) e `?prova` mostra a prova antiga para comparar.

- **Na Vila:** a caixa do dia espera na porta, com a fachada colorida enquanto o resto está trancado. Tocar no prédio, na Mina trancada ou no Sábio abre o saguão.
- **Saguão:** ele corta a corda com a picareta, a tampa abre e a luz voa até a porta do lugar do dia. Só abre porta de lugar que já tem peça; as outras tremem.
- **Sala:** as peças do lugar nos nichos, 8 por página (hoje são 10 em cada lugar). A tocada desce no pedestal com a placa que ele escreveu.
- **Sorteio:** primeiro os achados que ele nunca viu, do lugar que faz mais tempo que não aparece (os lugares se revezam; decisão do pai em 14/12/2026, para os lugares novos entrarem logo). Vistos todos, volta o mais antigo. O mesmo dia dá sempre o mesmo achado.
- O `id` continua `bau`: níveis, custos e o que ele libera (Torre, Biblioteca, Cofre, Baú do Dia) não mudam. O achado abre mesmo sem construir e em ruínas.
- Fachadas em `public/assets/village/buildings/museu-*.png` e `natal/`; cortes em `design/prova-2026-12/exporta2.cjs`, `vaos.cjs` e `caixinha.cjs`.
- **Teclado:** a cena é dona das teclas enquanto está aberta (`useSceneKeys.ts`); Esc sai.
- **Meia-noite:** o achado vale para o dia em que a caixa foi aberta.
- **Dia desligado pelo pai** (`quizEnabled` falso): não chega caixa, e o museu continua aberto para rever as peças.
- `design/prova-2026-12/prova-revisao.cjs <tela>` refaz no navegador as falhas que a revisão de 11/12/2026 achou.
- **A troca (12/12/2026, OK do pai):** primeiro subiu o Achado inteiro desligado, com a trava de `ensureDailyQuiz` (uma versão antiga aberta em outro aparelho nunca gera prova por cima de um dia de Achado); depois o deploy das functions (resumo do Achado e "semana"); por fim `ACHADO_ON` ligado. Com ele ligado, o `HeroPanel` mostra o Museu no lugar da `DailyQuiz`. Publicado só o Achado: o Baú do Dia de 3 cadeados, o Recado, o Dilema e os contratos da Mina continuavam esperando o pai jogar.
