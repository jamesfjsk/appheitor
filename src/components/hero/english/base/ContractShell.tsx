// ========================================
// A Base: casca de um contrato. O tempo fica gravado, sem número na tela. Dona da instrução em PT por tipo,
// do "Aceitar contrato", da transação completeContract, do XP/gold e do resultado.
// O contrato recebido já é uma cópia: o snapshot do plano é ignorado até terminar.
// ========================================

import React, { useEffect, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useData } from '../../../../contexts/DataContext';
import { useSound } from '../../../../contexts/SoundContext';
import { FirestoreService } from '../../../../services/firestoreService';
import { canBuild, completeContract } from '../../../../services/englishBaseService';
import { stopAudio } from '../../../../services/englishTts';
import type { BaseDoc, BuildingId, Contract, ContractOutcome, ContractType } from '../../../../types/english';
import { BUILDINGS, CONTRACT_ICONS, CONTRACT_LABELS, MATERIAL_ICONS, MATERIAL_LABELS } from '../../../../config/englishBase';
import type { MineSfx } from '../mine/sfx';
import ContractResult, { type CompleteReward } from './ContractResult';
import MerchantContract from './MerchantContract';
import LetterContract from './LetterContract';
import NoteContract from './NoteContract';
import ForgeContract from './ForgeContract';
import ForgeDone, { DONE_MS } from './ForgeDone';
import ForgeRoom from './ForgeRoom';
import SealScene from './SealScene';
import { medalsOf, type Medal, type MedalChange } from '../../../../services/english/review';

/** Props comuns das telas de contrato (seção 5), com o contrato já estreitado pelo tipo */
export type ContractScreenProps<T extends ContractType> = {
  contract: Extract<Contract, { type: T }>;
  level: number;
  base: BaseDoc;
  sfx: MineSfx;
  onFinish: (outcome: ContractOutcome) => void;
  onQuit: () => void;
  /** Quem joga e o dia do plano (o Recado conta as voltas do papel por criança e por dia). */
  uid?: string;
  date?: string;
};

interface Props {
  uid: string;
  date: string;
  contract: Contract;
  level: number;
  base: BaseDoc;
  sfx: MineSfx;
  /** Resultado visto: volta ao quadro */
  onDone: () => void;
  /** Ainda dá gold hoje (mostrado na entrada da Ferraria) */
  willPay?: boolean;
  /** Desistiu antes de entregar */
  onQuit: () => void;
  /** "Construir / Melhorar X na Vila" no resultado */
  onBuildNow: (id: BuildingId) => void;
}

type Phase = 'intro' | 'play' | 'saving' | 'seal' | 'result' | 'failed';

/** Instrução fixa em PT por tipo (aparece nas 3 primeiras vezes; depois atrás do "?") */
const INSTRUCTIONS: Record<ContractType, string> = {
  merchant:
    'O comerciante fala em inglês o que quer em cada lugar da sala. Clique em Ouvir para cada pedido (pode repetir). Depois clique num item da bandeja, clique no lugar certo e escolha a posição e a quantidade. Quando a sala estiver pronta, clique em Entregar.',
  letter:
    'Leia o texto em inglês. Toque na palavra sublinhada: ela mostra o que quer dizer, e a voz fala. Responda às perguntas. Numa delas você clica na frase que prova.',
  note:
    'Leia o pedido em português e escreva o recado em inglês com as 3 informações. As palavras do banco ajudam. O ferreiro lê o recado e dá a nota em ferro: 3 é recado perfeito.',
  forge:
    '',
  dilema: '',
};

const INSTRUCTION_TIMES = 3;
const instrKey = (type: ContractType) => `englishBase.instr.${type}`;

const readInstrCount = (type: ContractType): number => {
  try {
    const n = Number(localStorage.getItem(instrKey(type)) ?? '0');
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
};

const bumpInstrCount = (type: ContractType): void => {
  try {
    localStorage.setItem(instrKey(type), String(readInstrCount(type) + 1));
  } catch {
    // sem localStorage (modo privado): a instrução só aparece mais vezes
  }
};

/** O quadro libera o primeiro contrato antes de o plano fechar: se a entrega chega cedo, espera o plano ficar 'ready' */
const GENERATING_RETRIES = 12;
const GENERATING_WAIT_MS = 5_000;
const isStillGenerating = (e: unknown): boolean => e instanceof Error && /sendo gerado/.test(e.message);

/** A prancha depois de pendurar: a medalha no lugar e a próxima na bigorna. */
const hung = (medals: Medal[], unit: string): Medal[] => {
  const was = medals.find((m) => m.unit === unit)?.state;
  const next = was === 'now' ? medals.find((m) => m.state === 'todo')?.unit : undefined;
  return medals.map((m) => (m.unit === unit ? { ...m, state: 'won' as const } : m.unit === next ? { ...m, state: 'now' as const, days: 0 } : m));
};

/** Primeira construção (na ordem da grade) que já dá para erguer */
const firstBuildable = (base: BaseDoc): BuildingId | null => {
  for (const b of BUILDINGS) {
    if (canBuild(base, b.id).ok) return b.id;
  }
  return null;
};

const ContractShell: React.FC<Props> = ({ uid, date, contract, level, base, sfx, willPay = false, onDone, onQuit, onBuildNow }) => {
  const { adjustUserXP, adjustUserGold } = useData();
  const { playClick, playTaskComplete } = useSound();
  const [phase, setPhase] = useState<Phase>('intro');
  const [showInstr, setShowInstr] = useState(() => readInstrCount(contract.type) < INSTRUCTION_TIMES);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [result, setResult] = useState<{ outcome: ContractOutcome; reward: CompleteReward } | null>(null);
  /** Selos que ainda vão ter a cena, e a prancha como ela estava antes da entrega. */
  const [seals, setSeals] = useState<string[]>([]);
  const [wasMedals, setWasMedals] = useState<Medal[]>([]);
  const [failMsg, setFailMsg] = useState('');
  /** O que a criança fez, enquanto o pagamento não chega (fim da Ferraria). */
  const [handed, setHanded] = useState<ContractOutcome | null>(null);
  const startedAtRef = useRef(0);
  const finishingRef = useRef(false);
  const spendLot = firstBuildable(base);

  // Áudio pendente não pode vazar para o quadro
  useEffect(() => () => stopAudio(), []);

  const accept = () => {
    playClick();
    bumpInstrCount(contract.type);
    startedAtRef.current = Date.now();
    setShowInstr(false);
    setPhase('play');
  };

  const finish = async (outcome: ContractOutcome) => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    stopAudio();
    const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    setPhase('saving');
    setHanded(outcome);
    const handedAt = Date.now();
    const medalsBefore = medalsOf(base);
    let reward: CompleteReward;
    try {
      for (let attempt = 0; ; attempt++) {
        try {
          reward = await completeContract(uid, date, contract.id, contract.version, outcome, durationSec);
          break;
        } catch (e) {
          if (!isStillGenerating(e) || attempt >= GENERATING_RETRIES) throw e;
          await new Promise((r) => window.setTimeout(r, GENERATING_WAIT_MS));
        }
      }
    } catch (e) {
      console.error('ContractShell: erro ao concluir contrato', e);
      setFailMsg('Não deu para entregar este contrato. Ele pode ter sido trocado no painel ou já estar entregue.');
      setPhase('failed');
      return;
    }
    // a fila de barras termina de aparecer antes da cena do selo
    if (contract.type === 'forge' && reward.seals?.length) await new Promise((r) => window.setTimeout(r, Math.max(0, DONE_MS - (Date.now() - handedAt))));
    if (reward.materialEarned > 0) sfx.checkpoint();
    if (reward.unlockedBuildings.length > 0) sfx.unlock();
    playTaskComplete();
    setResult({ outcome, reward });
    setWasMedals(medalsBefore.map((m) => {
      const change = (reward as { medals?: MedalChange[] }).medals?.find((c) => c.unit === m.unit);
      return change ? { ...m, state: change.to } : m;
    }));
    setSeals(reward.seals ?? []);
    setPhase(reward.seals?.length ? 'seal' : 'result');

    // XP/gold do perfil: falha aqui não desfaz o contrato (já gravado)
    try {
      if (reward.xp > 0) await adjustUserXP(reward.xp);
      if (reward.gold > 0) {
        await adjustUserGold(reward.gold);
        await FirestoreService.createGoldTransaction(uid, reward.gold, 'earned', 'english_game', `Mina: ${CONTRACT_LABELS[contract.type]} (${contract.title})`, {
          relatedId: contract.id,
          relatedTitle: contract.title,
          metadata: { date, contractId: contract.id, type: contract.type, material: reward.materialEarned, score: outcome.score, max: outcome.max, durationSec },
        });
      }
    } catch (e) {
      console.error('ContractShell: erro ao aplicar XP/gold', e);
      toast.error('O contrato foi salvo, mas o XP/gold não entrou. Avise o papai.');
    }
  };

  const screenProps = { level, base, sfx, onFinish: finish, onQuit, uid, date };
  const canToggleInstr = phase === 'play';

  return (
    <div data-testid="contract-shell">
      {/* Barra do contrato: tipo, título, ajuda e sair. O tempo fica só em durationSec. */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <img
          src={CONTRACT_ICONS[contract.type]}
          alt=""
          className={`mc-pixel shrink-0 ${contract.type === 'merchant' || contract.type === 'forge' ? 'w-12 h-12' : 'w-9 h-9'}`}
          draggable={false}
        />
        <div className="min-w-0 flex-1">
          <p className="mc-font text-[9px] mc-muted uppercase">{CONTRACT_LABELS[contract.type]}</p>
          <p className="text-sm font-bold text-white truncate">{contract.title}</p>
        </div>
        {canToggleInstr && (
          <button onClick={() => setShowInstr((v) => !v)} aria-label="Instruções" className="mc-btn mc-btn-dark w-9 h-9 p-0">
            <HelpCircle className="w-5 h-5" />
          </button>
        )}
        {(phase === 'intro' || phase === 'play') && !confirmQuit && (
          <button onClick={() => (phase === 'intro' ? onQuit() : setConfirmQuit(true))} className="mc-btn mc-btn-stone px-3 py-1.5 text-sm font-bold">Sair</button>
        )}
      </div>

      {confirmQuit && (
        <div className="mc-card p-3 mb-3 flex items-center gap-2 flex-wrap">
          <span className="text-sm text-white flex-1">Sair sem entregar? O contrato continua aberto no quadro.</span>
          <button onClick={() => { stopAudio(); onQuit(); }} className="mc-btn mc-btn-red px-3 py-1.5 text-sm font-bold">Sair</button>
          <button onClick={() => setConfirmQuit(false)} className="mc-btn mc-btn-green px-3 py-1.5 text-sm font-bold">Continuar</button>
        </div>
      )}

      {showInstr && contract.type !== 'forge' && (phase === 'intro' || phase === 'play') && (
        <div className="mc-paper rounded p-3 mb-3 text-gray-900 text-sm leading-snug" data-testid="contract-instructions">
          {INSTRUCTIONS[contract.type]}
        </div>
      )}

      {phase === 'intro' && contract.type === 'forge' && (
        <ForgeRoom medals={medalsOf(base, date)} material={contract.material} gold={willPay} onStart={accept} onQuit={onQuit} />
      )}

      {phase === 'intro' && contract.type !== 'forge' && (
        <div className="text-center py-4">
          <img src={CONTRACT_ICONS[contract.type]} alt="" className="w-24 h-24 mx-auto mc-pixel" draggable={false} />
          <p className="mc-title text-xs sm:text-sm mt-3">{contract.title}</p>
          <p className="text-sm text-white/85 mt-2">Tema: {contract.theme}</p>
          <p className="flex items-center justify-center gap-2 mt-3 text-sm text-white/85">
            <img src={MATERIAL_ICONS[contract.material]} alt="" className="w-6 h-6 mc-pixel" draggable={false} />
            Paga até 3 de {MATERIAL_LABELS[contract.material]}
          </p>
          <button onClick={accept} className="mc-btn mc-btn-green mt-6 px-8 py-3 text-base font-bold uppercase" data-testid="accept-contract">
            Aceitar contrato
          </button>
        </div>
      )}

      {phase === 'play' && contract.type === 'merchant' && <MerchantContract contract={contract} {...screenProps} />}
      {phase === 'play' && contract.type === 'letter' && <LetterContract contract={contract} {...screenProps} />}
      {phase === 'play' && contract.type === 'note' && <NoteContract contract={contract} {...screenProps} />}
      {phase === 'play' && contract.type === 'forge' && <ForgeContract contract={contract} {...screenProps} />}

      {/* a Ferraria termina na forja, do mesmo jeito que começou */}
      {contract.type === 'forge' && handed && (phase === 'saving' || phase === 'result' || phase === 'failed') && (
        <ForgeDone
          contract={contract}
          outcome={handed}
          reward={phase === 'result' ? result?.reward ?? null : null}
          failed={phase === 'failed' ? failMsg : undefined}
          buildable={spendLot}
          builtLevel={spendLot ? (base.buildings[spendLot] ?? 0) : 0}
          onNext={onDone}
          onBuild={onBuildNow}
        />
      )}

      {contract.type !== 'forge' && phase === 'saving' && <p className="mc-font text-xs text-center mc-muted py-10">Entregando o contrato...</p>}

      {contract.type !== 'forge' && phase === 'failed' && (
        <div className="text-center py-6">
          <p className="text-sm mc-bad">{failMsg}</p>
          <button onClick={onDone} className="mc-btn mc-btn-stone mt-5 px-6 py-3 font-bold">Voltar ao quadro</button>
        </div>
      )}

      {phase === 'seal' && seals[0] && (
        <SealScene
          key={seals[0]}
          unit={seals[0]}
          before={wasMedals}
          after={hung(wasMedals, seals[0])}
          onDone={() => {
            setWasMedals((m) => hung(m, seals[0]!));
            setSeals((s) => s.slice(1));
            if (seals.length < 2) setPhase('result');
          }}
        />
      )}

      {contract.type !== 'forge' && phase === 'result' && result && (
        <ContractResult
          contract={contract}
          outcome={result.outcome}
          reward={result.reward}
          buildable={spendLot}
          builtLevel={spendLot ? (base.buildings[spendLot] ?? 0) : 0}
          onNext={onDone}
          onBuild={onBuildNow}
        />
      )}
    </div>
  );
};

export default ContractShell;
