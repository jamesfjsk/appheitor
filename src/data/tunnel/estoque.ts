// Perguntas do Túnel escritas pela fábrica (scripts/tunel/fabrica.mts) que ainda esperam o pai na prancha.
// O jogo NÃO importa este arquivo: só os testes e os scripts. Aprovada, a pergunta muda para aprovadas.json
// (scripts/tunel/aprova.mts). Módulo puro.
import ingles from './estoque-ingles.json';
import portugues from './estoque-portugues.json';
import mundo from './estoque-mundo.json';
import type { PerguntaGerada } from './aprovadas';

export { seedDaFabrica, type PerguntaGerada } from './aprovadas';

export const TUNNEL_GERADAS: PerguntaGerada[] = [...ingles, ...portugues, ...mundo] as PerguntaGerada[];
