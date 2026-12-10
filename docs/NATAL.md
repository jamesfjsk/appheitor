# Natal na Vila

Feito em 10/12/2026. Liga em 1º de dezembro e desliga sozinho depois de 31 de dezembro, pela data de Brasília. Volta todo ano. Para mudar as datas: `NATAL_INICIO` e `NATAL_FIM` em `src/config/natal.ts`.

## O que muda na temporada

- **Vila:** primeira neve, pinheiros com luzes, construções enfeitadas, boneco de neve, trenó e presentes. De noite as luzes acendem.
- **Música:** versão natalina do nosso tema (`vila-natal.mp3`). Se a temporada virar com o jogo aberto, troca na volta seguinte.
- **Árvore das missões:** começa o dia apagada. Cada missão feita acende enfeites; a estrela só acende com o dia completo. Tocar na árvore pisca o próximo enfeite.
- **Mercado:** prateleira "Só até 31/12", aberta por padrão.

## Peças

Só vendem na temporada. O que foi comprado continua de quem comprou o ano todo.

| Peça | Id | Preço |
|---|---|---|
| Bota do Noel | `shoes_noel` | 14 madeira, 8 pedra |
| Suéter de Natal | `top_sueter` | 20 madeira, 10 pedra |
| Calça do Noel | `bottom_noel` | 25 pedra, 10 ferro |
| Casaco do Noel | `top_noel` | 35 pedra, 15 ferro |
| Capa de Natal | `cape_noel` | 40 madeira, 6 redstone |
| Rena (pet) | `pet_reindeer` | 50 madeira, 40 pedra, 2 esmeraldas |

Sem nível mínimo: a época é curta. Preços em `src/config/village.ts`.

## Onde está no código

| Arquivo | O que faz |
|---|---|
| `src/config/natal.ts` | datas, peças, enfeites e a conta da árvore |
| `src/components/hero/village/natalDraw.ts` | neve, luzes e árvore |
| `src/components/hero/village/VillageScene.tsx` | troca fundo e construções |
| `src/services/village/shop.ts` | recusa a compra fora da temporada |
| `public/assets/village/natal/` | artes; `*-luz.png` é o que brilha de noite |

Teste: `src/services/village/__tests__/natal.test.ts`.

## Refazer

Os scripts ficam em `design/natal-2026-12/` (fora do git). `exportar.cjs` recorta as artes e cria as máscaras de luz. `ver.cjs` e `estados.cjs` fotografam a Vila em cada hora, nível e data.

- **Construção nova ou nível novo:** precisa da versão de Natal e da máscara `-luz`, e entra em `PREDIOS` no `natal.ts`. Sem isso, em dezembro ela aparece sem neve.
- **Roupa nova:** depois de montar as folhas, rodar `pos-roupas.cjs` e `icones.cjs`.
