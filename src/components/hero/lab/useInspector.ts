import { useEffect, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useVillage } from '../../../contexts/VillageContext';
import { contractKey, subscribeCases, subscribeInspector, type InspectorState } from '../../../services/casesService';
import type { VillageCase } from '../../../services/village/cases';

/** Contrato, casos e se ele já assinou. `state` nulo: o pai não contratou esta criança. */
export function useInspector(): { uid: string | null; state: InspectorState | null; cases: VillageCase[]; signed: boolean; claimed: Record<string, string> } {
  const { childUid } = useAuth();
  const { village } = useVillage();
  const [state, setState] = useState<InspectorState | null>(null);
  const [cases, setCases] = useState<VillageCase[]>([]);
  const hired = Boolean(state);
  useEffect(() => (childUid ? subscribeInspector(childUid, setState) : undefined), [childUid]);
  useEffect(() => (childUid && hired ? subscribeCases(childUid, setCases) : undefined), [childUid, hired]);
  const claimed = village.claimed ?? {};
  return { uid: childUid ?? null, state, cases, signed: hired && (Boolean(claimed[contractKey]) || cases.some((c) => c.by === 'child')), claimed };
}
