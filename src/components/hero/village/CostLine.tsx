import React from 'react';
import type { Material } from '../../../types/english';
import type { VillageRare } from '../../../types/village';
import { MATERIAL_ICONS, MATERIAL_LABELS } from '../../../config/englishBase';
import { DIAMANTE } from '../../../config/arte';

/** Preço em materiais e raros com ícone e quantidade; o que falta fica vermelho com "tem X". */

const MATS: Material[] = ['madeira', 'pedra', 'ferro', 'redstone'];
const RARE_ICON: Record<keyof VillageRare, string> = {
  esmeralda: '/assets/english/ui/emerald.webp',
  diamante: DIAMANTE,
};
const RARE_LABEL: Record<keyof VillageRare, string> = { esmeralda: 'esmeralda', diamante: 'diamante' };

const CostLine: React.FC<{
  cost?: Partial<Record<Material, number>>;
  rare?: Partial<VillageRare>;
  have?: { materials: Partial<Record<Material, number>>; rare: Partial<VillageRare> };
  compact?: boolean;
}> = ({ cost, rare, have, compact }) => {
  const parts: Array<{ key: string; icon: string; label: string; need: number; got?: number }> = [];
  for (const m of MATS) {
    const need = Number(cost?.[m]) || 0;
    if (need > 0) parts.push({ key: m, icon: MATERIAL_ICONS[m], label: MATERIAL_LABELS[m].toLowerCase(), need, got: have ? Number(have.materials[m]) || 0 : undefined });
  }
  for (const r of ['esmeralda', 'diamante'] as const) {
    const need = Number(rare?.[r]) || 0;
    if (need > 0) parts.push({ key: r, icon: RARE_ICON[r], label: RARE_LABEL[r], need, got: have ? Number(have.rare[r]) || 0 : undefined });
  }
  if (!parts.length) return null;
  return (
    <span className={`mn-cost ${compact ? 'is-compact' : ''}`}>
      {parts.map((p) => {
        const short = typeof p.got === 'number' && p.got < p.need;
        return (
          <span key={p.key} className={`mn-cost-part ${short ? 'is-short' : ''}`} title={`${p.need} ${p.label}${short ? ` · você tem ${p.got}` : ''}`}>
            <img src={p.icon} alt="" className="mc-pixel" draggable={false} />
            <span className="mn-cost-n">{p.need}</span>
            {!compact && <span className="mn-cost-l">{p.label}</span>}
            {!compact && short ? <span className="mn-cost-have">(tem {p.got})</span> : null}
          </span>
        );
      })}
    </span>
  );
};

export default CostLine;
