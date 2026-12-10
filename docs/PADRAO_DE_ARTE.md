# Padrão de arte

> **Situação (10/12/2026):** o pai **aceitou a troca do gerador de imagens**. O resto desta página ainda é PROPOSTA, e nenhuma imagem dos testes entra no jogo sem o OK dele. A demo "Vila viva" foi **reprovada**: era só objeto se mexendo.

A IA sempre devolve algo um pouco diferente do que já existe. Pedir "igual" no texto não segura. Por isso a consistência é garantida por ferramenta, e o pai só escolhe entre peças que já passaram na conferência.

## 1. As seis regras

1. **Nada nasce do zero.** Toda imagem nova leva como referência uma arte já aprovada da mesma família.
2. **Mudar é diferente de refazer.** Para trocar uma parte (chapéu, roupa, placa), usa-se `peca.cjs` com a zona permitida. Fora dela, voltam os pixels aprovados.
3. **Uma paleta só.** São 96 cores tiradas da arte aprovada (`docs/arte/paleta.png`). Só muda com o OK do pai.
4. **Pixel inteiro.** Redução escolhe a cor que domina, nunca a média. No jogo, a peça aparece em escala inteira (1x, 2x), nunca 1,16x.
5. **O porteiro vem antes do olho.** Peça reprovada em `porteiro.cjs` não vai para o pai nem para `public/`.
6. **O pai aprova a prancha**, com a peça ao lado das vizinhas e dentro da cena. Aprovada, é travada (como em `src/config/dollLock.json`).

## 2. A vida vem do que a criança faz

O modelo é O Túnel e o Laboratório. Enfeite balançando sozinho não deixa a tela viva: foi isso que o pai reprovou na "Vila viva". Vida é a criança agir e o mundo responder.

- **O gasto de arte vai primeiro para a resposta ao toque:** lacre que racha, baú que abre, máquina que liga, inimigo que leva o golpe.
- **Todo objeto que muda de estado tem quadros desenhados entre um estado e outro.** Trocar uma imagem pela outra com tremida não conta.
- **Receita (testada no envelope do salário):**
  1. partir da peça aprovada;
  2. pedir ao 2.6 a **mesma** peça no estado final, com fundo transparente;
  3. gerar os quadros do meio com `/animate-pixminimax`, dando o primeiro e o último quadro;
  4. deixar folga na tela de desenho (no teste, o lacre caindo foi cortado embaixo);
  5. olhar quadro a quadro e refazer o trecho que pular.
- Se o começo e o fim foram desenhados separados, a peça muda de formato no meio. O passo 2 existe para evitar isso.
- "Reduzir movimento" do sistema continua respeitado.

## 3. Qual ferramenta para quê

| Trabalho | Ferramenta |
|---|---|
| Cenário, interface, folha de objetos, troca de parte | `gpt-image-2.6-sunburst` |
| Animação e personagem em 8 direções | PixelLab v2 (`/animate-pixminimax`, `/create-character-v3`) |
| Peça pequena avulsa (32 a 128 px) | PixelLab v2, por `scripts/pixellab-gen.cjs` |

O modelo fica em um lugar só: `scripts/arte/padrao.json`. Script novo não chama API direto; usa `scripts/arte/lib.cjs`.

## 4. Comandos

```
# trocar uma parte sem mexer no resto (gera 4, confere e monta a prancha)
node scripts/arte/peca.cjs --classe personagem --base aprovado.png --zonas "x,y,w,h;x,y,w,h" --pedido "red wool hat" --saida design/pasta/nome

# conferir qualquer peça
node scripts/arte/porteiro.cjs construcao arquivo.png
node scripts/arte/porteiro.cjs personagem novo.png --base aprovado.png --zonas "x,y,w,h"
```

Classes: `personagem`, `construcao`, `item`, `hud`, `cenario`.

O porteiro confere tamanho, paleta, número de cores, borda borrada, ruído, corte na borda e, com `--base`, se algo mudou fora da zona. **Ele não julga beleza nem se o desenho faz sentido.** Isso continua sendo olho.

## 5. O que os testes mostraram (10/12/2026)

| Medida | Antes | Agora |
|---|---|---|
| Trocar o chapéu do Comerciante: pixels alterados fora do chapéu, em 3 tentativas | 36% a 81% (gpt-image-2, pedido solto) | 11% a 12% com 2.6 e máscara; **0%** com a trava |
| Redesenhar o fundo da Vila: quanto a cena saiu do lugar | 7,0 px (gpt-image-2) | 0,7 px na melhor do 2.6 |
| Sala do Laboratório, mesmo pedido e mesma referência | 77 s, US$ 0,165 (gpt-image-2 high) | 48 s, US$ 0,041 (2.6 high) ou 94 s, US$ 0,165 (2.6 max) |
| Folha de 8 objetos do Laboratório | 66 s, US$ 0,165 | 37 s, US$ 0,041 (2.6 high) |
| Custo de saída de um fundo 2560x1280 | cerca de US$ 0,18 | cerca de US$ 0,05 |

- O 2.6 **Flare** errou um lote (pintou de terra o que era pedra). Para arte final, usar o **Sunburst**.
- O 2.6 **high** serve para sala e folha de objetos. O **max** traz um pouco mais de detalhe em cena grande, custando 4 vezes mais.
- O fundo transparente tem uma névoa quase invisível em volta das peças: descartar o que tiver opacidade abaixo de 128. Com ele, some o recorte de magenta, que comia roxo e brilho.
- O 2.6 é mais colorido e dourado que o gpt-image-2. Não misturar os dois na mesma tela sem comparar lado a lado.
- Com fundo transparente, pedir `background: 'transparent'`. Os scripts que recortam magenta pedem `opaque`.
- Zona mal recortada deixa sobra da peça antiga. `peca.cjs` estica a zona até o fim do material antigo, mas a prancha precisa ser olhada.

## 6. O que ainda não cumpre o padrão

- O fundo atual da Vila e parte das construções são reprovados pelo porteiro. São anteriores à regra: seguem no jogo até serem refeitos, um a um, com OK.
- As construções têm pixel mais fino que o chão novo e são pequenas perto do herói.
