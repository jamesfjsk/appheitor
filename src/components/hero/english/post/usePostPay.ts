// Entrega do Recado: grava a primeira leitura assim que ela chega e devolve o pagamento.
// XP e gold entram em segundo plano: a cena só espera o contrato ser gravado.
import { useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { CONTRACT_LABELS } from '../../../../config/englishBase';
import { useData } from '../../../../contexts/DataContext';
import { completeContract } from '../../../../services/englishBaseService';
import { FirestoreService } from '../../../../services/firestoreService';
import type { Contract, ContractOutcome } from '../../../../types/english';
import type { CompleteReward } from '../base/ContractResult';

const RETRIES = 12;
const WAIT_MS = 5_000;
const stillGenerating = (e: unknown): boolean => e instanceof Error && /sendo gerado/.test(e.message);

/** got: pago agora. gone: o contrato já estava fechado ou mudou (tentar de novo não adianta). net: falhou, dá para tentar de novo. */
export type PayResult = { got: CompleteReward } | { fail: 'gone' | 'net' };

/** Nunca paga duas vezes: a transação recusa contrato fechado, e uma chamada em curso é devolvida a quem pedir de novo. */
export function usePostPay(uid: string, date: string, contract: Contract): (out: ContractOutcome, durationSec: number) => Promise<PayResult> {
  const { adjustUserXP, adjustUserGold } = useData();
  const running = useRef<Promise<PayResult> | null>(null);
  return useCallback((out, durationSec) => {
    if (running.current) return running.current;
    const job = (async (): Promise<PayResult> => {
      let got: CompleteReward;
      try {
        for (let attempt = 0; ; attempt++) {
          try { got = await completeContract(uid, date, contract.id, contract.version, out, durationSec); break; } catch (e) {
            if (!stillGenerating(e) || attempt >= RETRIES) throw e;
            await new Promise((r) => window.setTimeout(r, WAIT_MS));
          }
        }
      } catch (e) {
        console.error('Recado: erro ao concluir', e);
        running.current = null;
        return { fail: e instanceof Error && /já foi concluído|foi atualizado|não encontrado/.test(e.message) ? 'gone' : 'net' };
      }
      void (async () => {
        try {
          if (got.xp > 0) await adjustUserXP(got.xp, { silent: true });
          if (got.gold > 0) {
            await adjustUserGold(got.gold, { silent: true });
            await FirestoreService.createGoldTransaction(uid, got.gold, 'earned', 'english_game', `Mina: ${CONTRACT_LABELS[contract.type]} (${contract.title})`, {
              relatedId: contract.id,
              relatedTitle: contract.title,
              metadata: { date, contractId: contract.id, type: contract.type, material: got.materialEarned, score: out.score, max: out.max, durationSec },
            });
          }
        } catch (e) {
          console.error('Recado: XP/gold', e);
          toast.error('O contrato foi salvo, mas o XP/gold não entrou. Avise o papai.');
        }
      })();
      return { got };
    })();
    running.current = job;
    return job;
  }, [uid, date, contract, adjustUserXP, adjustUserGold]);
}
