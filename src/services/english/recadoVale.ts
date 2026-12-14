/**
 * O recado vale? Quem decide é a IA que leu (regra do pai, 14/12/2026):
 * nota baixa por esforço de verdade conta; rabisco, português ou fuga do assunto não conta.
 * O papel volta para ele escrever de novo, e o contrato não fecha.
 * Cada volta custa uma leitura da IA: na terceira do dia, o recado fica para amanhã.
 */
import type { NoteInfo, NoteJudgement } from '../../types/english';
import { missingInfos } from './notePrecheck';

export const VOLTAS_MAX = 3;

/**
 * Não vale quando a IA leu e disse que não é inglês, ou que nada do que foi pedido está no papel.
 * A conferência local tem de concordar (nenhuma palavra-chave pedida no texto): um tropeço no formato
 * da resposta da IA nunca devolve um recado de verdade.
 */
export function recadoNaoVale(j: NoteJudgement, text: string, pedidas: NoteInfo[]): boolean {
  // sem a IA não dá para saber: vale, como sempre valeu
  if (j.offline || !pedidas.length) return false;
  if (missingInfos(text, pedidas).length < pedidas.length) return false;
  return !j.isEnglish || j.missing.length >= pedidas.length;
}

const chave = (uid: string, date: string, contrato: string): string => `recado-volta:${uid}:${date}:${contrato}`;
/** Sem armazenamento no navegador, a conta fica na memória da página. */
const memoria = new Map<string, number>();

/** Quantas vezes o papel já voltou hoje neste contrato. */
export function voltasHoje(uid: string, date: string, contrato: string): number {
  try {
    return Math.max(memoria.get(chave(uid, date, contrato)) ?? 0, Number(localStorage.getItem(chave(uid, date, contrato))) || 0);
  } catch {
    return memoria.get(chave(uid, date, contrato)) ?? 0;
  }
}

/** Conta mais uma volta e diz quantas já foram. */
export function marcaVolta(uid: string, date: string, contrato: string): number {
  const n = voltasHoje(uid, date, contrato) + 1;
  memoria.set(chave(uid, date, contrato), n);
  try {
    localStorage.setItem(chave(uid, date, contrato), String(n));
  } catch {
    /* sem armazenamento: fica a conta da memória */
  }
  return n;
}

/** O que se diz quando o papel volta: rabisco ou português pede inglês; inglês fora do assunto pede o recado pedido. */
export const falaVolta = (j: NoteJudgement): string =>
  j.isEnglish ? 'Este papel não fala do que foi pedido. Escreva o recado que pediram.' : 'Ninguém entendeu este papel. Escreva o recado em inglês.';
/** No posto, quem cansa é o falcão. */
export const FALA_CANSOU = 'O falcão voou três vezes e cansou. Ele descansa hoje; amanhã tem recado novo.';
/** Nas telas sem falcão. */
export const FALA_CANSOU_PAPEL = 'O papel voltou três vezes. Hoje o recado descansa; amanhã tem recado novo.';
