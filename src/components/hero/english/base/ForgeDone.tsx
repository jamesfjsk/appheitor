// Fim da Ferraria, ainda na forja: as barras do dia na bigorna, uma a uma, e o pagamento do Ferreiro.
// Aparece já durante a entrega (reward nulo); quando o pagamento chega, ele cai na brasa.
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ESTRELA, GOLD } from '../../../../config/arte';
import { BUILDING_BY_ID, MATERIAL_ICONS, MATERIAL_LABELS } from '../../../../config/englishBase';
import { lingote } from '../../../../config/forja';
import { useSound } from '../../../../contexts/SoundContext';
import type { BuildingId, Contract, ContractOutcome } from '../../../../types/english';
import type { CompleteReward } from './ContractResult';
import { BarBox, useSmith } from './ForgeBar';
import ForgeStage, { stillMotion, useBench } from './ForgeStage';
import { MedalPic } from './Medals';
import { sealSfx } from './sealSfx';
import '../../../../styles/forja.css';

/** Tempo de a fila de barras aparecer inteira antes da cena do selo. */
export const DONE_MS = 2100;
const EACH_MS = 190;

interface Props {
  contract: Extract<Contract, { type: 'forge' }>;
  outcome: ContractOutcome;
  reward: CompleteReward | null;
  failed?: string;
  buildable: BuildingId | null;
  builtLevel: number;
  onNext: () => void;
  onBuild: (id: BuildingId) => void;
}

const ForgeDone: React.FC<Props> = ({ contract, outcome, reward, failed, buildable, builtLevel, onNext, onBuild }) => {
  const { isSoundEnabled: snd } = useSound();
  const bench = useBench();
  const paid = reward !== null;
  const per = (outcome.details?.perItem as number[] | undefined) ?? [];
  const items = contract.content.items;
  const total = items.length;
  // depois da cena do selo a fila já está pronta
  const [shown, setShown] = useState(() => (paid || stillMotion() ? total : 0));
  useEffect(() => {
    if (shown >= total) return undefined;
    const t = window.setTimeout(() => { setShown((n) => n + 1); if (per[shown]) sealSfx(snd, 'fila', shown); }, shown ? EACH_MS : 350);
    return () => window.clearTimeout(t);
  }, [shown, total, per, snd]);
  const smith = useSmith(bench, bench.hot.x, -1, shown >= total);

  const perfect = outcome.score >= outcome.max;
  const count = reward ? Math.max(0, Math.min(3, reward.materialEarned)) : 0;
  return createPortal(
    <div className={`sl-cena is-jogo is-${bench.kind}`} style={{ '--brasa': `${384 * Math.max(2, Math.ceil(innerWidth / 384))}px` } as React.CSSProperties} data-testid={paid ? 'contract-result' : 'forge-saving'}>
      <ForgeStage stage={bench} pose={smith.pose} metal={0} at={smith.at} flip={smith.flip} />
      <i className="fg-brasa" style={{ top: bench.coals.top, height: bench.coals.height }} aria-hidden><i /></i>
      <div className="fg-fala is-fim" aria-live="polite"><span>{failed ?? (shown < total ? 'Vamos ver as barras...' : perfect ? 'Todas as barras prontas!' : `${outcome.score} de ${outcome.max} barras prontas.`)}</span></div>
      <BarBox bench={bench} done className="is-fila">
        {items.map((it, i) => (
          <span key={i} className={`fg-vez${i < shown ? ' is-on' : ''}`}>
            {it.old ? <MedalPic unit={it.old.unit} state={per[i] ? 'won' : 'dull'} /> : <img src={lingote(i < shown ? (per[i] ? 'pronto' : 'trincado') : 'vazio')} alt={per[i] ? 'pronta' : 'rachada'} draggable={false} />}
          </span>
        ))}
      </BarBox>
      <div className="fg-baixo is-fim" style={{ top: bench.coals.top, height: bench.coals.height }}>
        {reward && (
          <>
            <div className="fg-pago">
              {count > 0 && <b style={{ '--i': 0 } as React.CSSProperties}><img src={MATERIAL_ICONS[reward.material]} alt={MATERIAL_LABELS[reward.material]} draggable={false} />+{count}</b>}
              <b style={{ '--i': 1 } as React.CSSProperties}><img src={ESTRELA} alt="XP" draggable={false} />+{reward.xp}</b>
              {reward.rewarded && reward.gold > 0 && <b style={{ '--i': 2 } as React.CSSProperties}><img src={GOLD} alt="gold" draggable={false} />+{reward.gold}</b>}
            </div>
            {reward.unlockedBuildings.length > 0 && <p className="fg-lote">Novo lote na Vila: {reward.unlockedBuildings.map((id) => BUILDING_BY_ID[id].label).join(', ')}</p>}
            <div className="fg-saidas">
              {buildable && <button type="button" className="mc-btn mc-btn-gold" onClick={() => onBuild(buildable)} data-testid="result-build"><img src={BUILDING_BY_ID[buildable].icon} alt="" draggable={false} />{`${builtLevel > 0 ? 'Melhorar' : 'Construir'} ${BUILDING_BY_ID[buildable].label}`}</button>}
              <button type="button" className="mc-btn mc-btn-green" onClick={onNext} data-testid="result-next">Voltar à Mina</button>
            </div>
          </>
        )}
        {failed && <div className="fg-saidas"><button type="button" className="mc-btn mc-btn-green" onClick={onNext}>Voltar à Mina</button></div>}
      </div>
    </div>,
    document.body,
  );
};

export default ForgeDone;
