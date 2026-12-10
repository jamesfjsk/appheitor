# Padrão de jogo (visual, HUD, animação e ensino)

Regra do pai, 10/12/2026. Vale para **tudo** que for criado ou refeito daqui para a frente. O modelo é **O Túnel** (`docs/JOGO_TUNEL.md`), junto com o boneco de 4 direções e a abertura nova. Completa a `.cursor/rules/lei-excelencia-aaa.mdc`; onde as duas divergirem em visual, HUD ou animação, vale esta.

> "É esse tipo de padrão de jogo de verdade, sem ser serviço preguiçoso, que eu quero, mesmo que demore ou gaste mais. Não é para ser feito pensando no mais rápido ou mais barato, e sim no melhor."

O destino é um sistema educativo em formato de jogo que dê para vender. Este é o **piso atual**, não o teto: de tempos em tempos o pai sobe o padrão, e esta página muda junto.

## A pergunta antes de desenhar qualquer tela

**Um jogo de verdade faria isso assim?** Se a resposta é "abriria uma caixa com texto", pense de novo.

## 1. Cena primeiro

- A criança está **dentro de um lugar**, não numa página. O cenário ocupa a tela, e o que ela toca faz parte dele: pedra, baú, placa, terra.
- **Nada de molde padrão.** Retângulo com diálogo, cartão sobre cartão e fileira de abas não são solução. O quadro `mc-modal` fica para lista e configuração, nunca para o momento do jogo.
- Informação aparece **no mundo**: em cima do bicho, na pedra, na mão do personagem. O texto que sobra é curto, com contorno, solto na cena.
- Nada interrompe a ação sem motivo. Se precisa parar, a cena escurece e o próprio mundo conta o que houve.

## 2. Movimento de verdade

- Movimento novo é **quadro desenhado novo**. Nunca esticar, espremer ou girar arte para fingir.
- Todo golpe tem quatro tempos: preparo, impacto (com congelada curta), reação de quem levou e volta.
- Ação especial tem movimento **e** efeito próprios. Se parece a ação comum com outra cor, não está pronta.
- **Todo momento importante tem cena própria**: entrar, vencer, vencer o chefe, ganhar prêmio, passar de fase e perder. Trocar de tela em corte seco não vale.
- Perder é leve: a criança é resgatada, não "morre".
- "Reduzir movimento" do sistema continua respeitado.

## 3. HUD

- Só o que muda a decisão da criança agora. O estado aparece em ícone, barra ou selo, não em frase.
- Nada na tela pode se confundir com a resposta (exemplo real: número na frente de opção numérica).
- Alvos de 44 px ou mais; tudo cabe sem cortar nem sobrepor em 1280x800, 1024x600, 844x390, 390x844 e 360x640.
- Mudança de valor é vista acontecendo: o número sobe, a moeda voa, o coração quebra.

## 4. Ensinar mostrando

- O erro ensina **com objetos e movimento**, não com parágrafo. "6 x 8 + 4" são 6 fileiras de 8 gemas e mais 4 que chegam.
- No texto (português, inglês), a própria frase se conserta: a palavra errada cai, a certa encaixa.
- Primeiro mostra por que a escolha dela não serve, depois o caminho certo. Uma ideia por vez.
- A criança **faz** algo no fim da explicação; não só lê e fecha.
- O conteúdo segue a "lei do professor" e o nível de cada criança.

## 5. Arte e som

- **A mesma coisa tem sempre o mesmo desenho**, em qualquer tela: gold, estrela, cadeado, troféu. Os oficiais estão em `docs/DICIONARIO_VISUAL.md`; confira antes de criar um ícone.
- Arte gerada por IA a partir de uma referência do próprio jogo, com a mesma paleta, contorno e tamanho de pixel. Receitas em `docs/ARTE_PIPELINE.md`.
- Rosto, corpo e cabelos aprovados são **travados** (`src/config/dollLock.json`). O herói da cena é sempre o da criança, com as roupas e a picareta dela.
- Cada ação tem som próprio, e o som combina com o peso dela.

## 6. Como trabalhar

- **Escolha o melhor, não o mais rápido nem o mais barato.** Refazer faz parte. Gastar geração de imagem em algo melhor está autorizado dentro do que foi pedido.
- Ao terminar, jogue de verdade, olhe os quadros das animações um a um e nas cinco telas da seção 3.
- Procure por conta própria o que ainda está fraco na tela que mexeu e conserte ou aponte.
- Publicar, apagar dados e mudar o banco continuam dependendo do OK do pai, a cada vez.

## Lista de conferência

1. Tirando todo o texto, ainda dá para entender o que aconteceu?
2. Existe alguma caixa que podia ser um objeto do mundo?
3. Cada momento importante tem sua cena?
4. O erro ensina mostrando?
5. Alguma arte foi esticada ou reaproveitada para fingir movimento?
6. Posta ao lado do Túnel, a tela parece do mesmo jogo?

Se uma resposta for ruim, não está pronto.
