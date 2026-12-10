# Pets

Refeito em 10/12/2026. Os bichos têm vida própria e brincam com o herói. Nada é esticado nem girado: todo movimento é quadro desenhado.

## Os quatro

| | Lobo | Gato | Papagaio | Rena (só vende no Natal) |
|---|---|---|---|---|
| Id | `pet_wolf` | `pet_cat` | `pet_parrot` | `pet_reindeer` |
| Anda | galopa | trota de rabo em pé | levanta voo, voa e pousa | trota |
| Sozinho, parado | gira atrás do rabo, uiva, cava | se lava, caça a borboleta, se espreguiça | dança, arruma as penas, canta | salta, dá voltas, brinca na neve (só com neve na Vila) |
| Com o herói | carinho, busca o graveto | carinho, novelo, passa entre as pernas | pousa no braço, pousa na cabeça | carinho, come a cenoura da mão |
| Ícone | `lobo.png` | `gato.png` (também é o Gato da Vila no xadrez) | `papagaio.png` | `rena.png` |
| Folha | `lobo-folha.png` | `gato-folha.png` | `papagaio-folha.png` | `rena-folha.png` |

As imagens ficam em `public/assets/village/pets/`. O ícone é o mesmo bicho da folha, de frente.

## Comportamento

- **Andando:** segue o rastro do herói, um pouco atrás, e vira para onde ele mesmo anda.
- **Parado:** chega ao lado do herói. Alterna uma brincadeira sozinho e uma com o herói, sem repetir a mesma em seguida.
- **Sono:** dorme de noite ou depois de muito tempo parado. Acorda quando o herói sai ou quando é tocado.
- **Toque no pet:** com os dois parados, o herói ajoelha e faz carinho (no papagaio, oferece o braço). Com o herói andando, só aparecem os corações.
- **Mandar andar acaba com a cena na hora.** A brincadeira nunca segura a criança.
- **Não começa cena** durante conversa, com a Vila travada ou com "reduzir movimento".
- Graveto e novelo só aparecem quando há chão livre, sem casa nem água.

## Onde está no código

| Arquivo | O que faz |
|---|---|
| `src/services/village/petLife.ts` | andar, descansar, brincar sozinho e dormir |
| `src/services/village/petDuo.ts` | cenas com o herói: cada uma é uma lista de passos |
| `src/services/village/petClock.ts` | tempo de cada animação |
| `src/components/hero/village/petDraw.ts` | desenho do pet, corações, notas, graveto e novelo |
| `src/components/hero/village/dollDuo.ts` | gestos do herói com a roupa de cada criança |
| `src/components/hero/village/petSfx.ts` | latido, miado e canto |
| `src/config/petMotion.ts`, `src/config/dollDuo.ts` | gerados; não editar à mão |

Testes: `petLife.test.ts` e `petDuo.test.ts`.

## Refazer ou criar

Os scripts ficam em `design/pets-2026-12/v2/` (fora do git).

- **Animação nova de um pet:** descrever em `acoes.cjs`, `node anim.cjs <nome>`, incluir a linha em `montar.cjs` e rodar `node montar.cjs go`.
- **Gesto novo do herói:** descrever em `duo/poses.cjs`, `node duo/heroi.cjs`, `node duo/vestir.cjs`, descompactar em `duo/export/` e rodar `node duo/montar-duo.cjs export`.
- **Roupa nova (blusa, calça ou sapato):** também precisa da folha dos gestos em `public/assets/char/doll/duo/`. O teste `petDuo.test.ts` falha se faltar.
