// ========================================
// Dilema do Sábio: a leitura pela IA. Nunca trava o jogo: sem IA ou com resposta quebrada, vale a leitura em
// código (localDilemaJudgement, em dilema.ts).
// ========================================

import type { DilemaAnswer, DilemaContent, DilemaJudgement } from '../../types/english';
import { clipSage } from '../quiz/sageSay';
import { callOpenAI, isAIConfigured } from '../aiQuiz';
import { localDilemaJudgement } from './dilema';

const SYSTEM = `Você é o Sábio da Vila, um velho mestre gentil. Um menino de 10 anos acabou de pensar num dilema sem resposta certa.
Ele escolheu um lado e disse o motivo. Você perguntou "e se...?" e ele respondeu de novo, mantendo ou mudando de lado.
Ele escreve com erros de ortografia e sem pontuação: leia pelo som, isso nunca conta contra ele.

Julgue SÓ o pensamento, nunca o lado. Os dois lados são aceitáveis.
- motivo1 = true quando a primeira frase dá um porquê para o lado escolhido (pode ser simples). false se for "sei lá", "porque sim", "porque eu quero", ou não tiver nada a ver com a situação.
- motivo2 = true quando a segunda frase responde ao "e se" de verdade: diz por que mantém ou por que mudou, olhando a situação nova. false se só repetir a primeira frase sem olhar o "e se", ou se for vazia.

fala: o que você diz a ele no fim, no máximo 150 caracteres, em português simples, uma ou duas frases.
- Retome uma ideia dele, com as palavras dele.
- Se couber, mostre num pedaço de frase o que o outro lado pensaria, sem dizer que ele errou.
- Proibido: dizer qual lado é o certo, lição de moral, "muito bem", "incrível", "boa ideia", elogio à pessoa, nota, ouro, o nome dele.
Exemplo: ele devolveu a moeda "porque é dele" e depois "mesmo rico é dele". Fala: "É dele, rico ou pobre: para você, o dono não muda com o tamanho do bolso."

Responda SOMENTE JSON: {"motivo1": true ou false, "motivo2": true ou false, "fala": "..."}`;

const TIMEOUT_MS = 18_000;

/** A leitura do Sábio no fim do dilema. Nunca rejeita: sem IA ou com resposta quebrada, vale a leitura local. */
export async function judgeDilema(c: DilemaContent, a: DilemaAnswer, opts: { forceOffline?: boolean } = {}): Promise<DilemaJudgement> {
  const local = localDilemaJudgement(c, a);
  if (opts.forceOffline || !isAIConfigured()) return local;
  const user = [
    `Situação: ${c.conta}`,
    `Lados: "${c.lados.a}" ou "${c.lados.b}".`,
    `Ele escolheu: ${c.lados[a.lado1]}. Motivo: ${a.motivo1.trim()}`,
    `Você perguntou: ${c.ese[a.lado1]}`,
    `Depois ele ficou com: ${c.lados[a.lado2]}${a.lado1 === a.lado2 ? ' (manteve)' : ' (mudou de lado)'}. Motivo: ${a.motivo2.trim()}`,
    `Motivos que fazem sentido (não é gabarito): ${c.lados.a}: ${c.pistas.a.join('; ')}. ${c.lados.b}: ${c.pistas.b.join('; ')}.`,
  ].join('\n');
  let timer: ReturnType<typeof setTimeout> | undefined;
  // a chamada não larga sozinha: passado o tempo, vale a leitura local e a resposta tardia é ignorada
  const late = new Promise<'tarde'>((ok) => { timer = setTimeout(() => ok('tarde'), TIMEOUT_MS); });
  try {
    const raw = await Promise.race([callOpenAI(SYSTEM, user, 220, { timeoutMs: TIMEOUT_MS, temperature: 0.3 }), late]);
    if (raw === 'tarde') {
      console.warn('judgeDilema: a IA demorou, vale a leitura local');
      return local;
    }
    const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null;
    if (!r || typeof r.motivo1 !== 'boolean' || typeof r.motivo2 !== 'boolean') return local;
    const fala = typeof r.fala === 'string' && r.fala.trim() ? clipSage(r.fala, 160) : local.fala;
    return { motivo1: r.motivo1, motivo2: r.motivo2, fala, ia: true };
  } catch (e) {
    console.warn('judgeDilema: IA falhou, vale a leitura local', e);
    return local;
  } finally {
    clearTimeout(timer);
  }
}
