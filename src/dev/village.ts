// Com o teste ligado, o que já foi visto e assinado no Laboratório vem do banco de mentira; o resto da Vila é a de verdade.
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useVillage as real } from '../contexts/VillageContext';
import { bank, onBank } from './bank';
import { labOn, onLab } from './mode';

export function useVillage(): ReturnType<typeof real> {
  const v = real();
  const { childUid } = useAuth();
  const [claimed, setClaimed] = useState<string | null>(null);
  useEffect(() => {
    const f = (): void => setClaimed(labOn() ? JSON.stringify(bank()[`village/${childUid}`]?.claimed ?? {}) : null);
    f();
    const a = onBank(f);
    const b = onLab(f);
    return () => { a(); b(); };
  }, [childUid]);
  return useMemo(() => (claimed === null ? v : { ...v, village: { ...v.village, claimed: JSON.parse(claimed) as Record<string, string> } }), [v, claimed]);
}
