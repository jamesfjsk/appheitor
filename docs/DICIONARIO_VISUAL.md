# Dicionário visual

Regra do pai, 10/12/2026: **a mesma coisa tem sempre o mesmo desenho, em qualquer tela.** Cada desenho oficial tem um endereço só, em `src/config/arte.ts`. A tela importa o nome, nunca escreve o caminho da imagem. O teste `arteUnica.test.ts` falha se alguém usar outro.

## Antes de desenhar um ícone

1. Procure a coisa nesta página. Se ela existe, use a que existe.
2. Se não existe, crie uma, ponha em `arte.ts`, acrescente aqui e inclua no teste.
3. Coisas diferentes pedem desenhos diferentes. Espera (ampulheta) não é hora (relógio). O disco atrás das letras da Prova (`hud/disco.png`) não é dinheiro.

## Oficiais

| Coisa | Nome em `arte.ts` | Observação |
|---|---|---|
| Gold | `GOLD` | A moeda do Túnel. Vale também no painel do pai e no lugar do emoji de moeda. |
| Gold voando | `GOLD_GIRO` | A mesma moeda girando, 6 quadros desenhados de 40x40. |
| Cobre | `COBRE` | A moeda da Fazenda (pai, 16/12/2026). É o gold redesenhado em cobre, com uma semente gravada no meio, para não se confundir com ele. Só vale dentro da fazenda; 10 cobre viram 1 gold na troca. |
| XP, nota, meta | `ESTRELA` | |
| Diamante | `DIAMANTE` | O material raro. A esmeralda é outra coisa e fica com o desenho dela. |
| Ainda não abriu | `CADEADO` | |
| Conquista | `TROFEU` | |
| Hora e prazo | `RELOGIO` | |
| Esperando alguém | `AMPULHETA` | |
| Dias seguidos | `TOCHA` | Redesenhada em 10/12/2026. |
| Pronto, certo, aprovado | `FEITO` | |
| Coração | `CORACAO` | |
| Golpe forte | `RAIO` | |
| A Mina, o trabalho | `PICARETA` | As picaretas que ele usa, uma por material, são itens e ficam em `config/village.ts`. |
| Assunto de inglês dominado | `selo(unit)` em `config/selos.ts` | A medalha do Ferreiro, uma por assunto (20), sempre a mesma placa de seis lados. A prancha mostra 10 por vez; a seta que vira é a `btn-play.png`. |
| Barra da Ferraria | `lingote(estado)` em `config/forja.ts` | Vazia, quente, pronta, rachada e remendada. |

Arte do gold: `design/gold-2026-12/` (`gold.cjs` gera, `monta.cjs` recorta). Moedas dentro de outra arte, como o envelope do salário, são redesenhadas a partir dela.

Escolhidos pelo pai em 10/12/2026. Arquivos em `public/assets/ui/oficial/`.
