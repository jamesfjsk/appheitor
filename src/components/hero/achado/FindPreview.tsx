// Ensaio do Achado do Dia, só no computador de quem desenvolve: abre com ?achado=trex ou ?achado=saturno.
// `&visita=2` abre a 2ª visita (outro ângulo do mesmo achado).
// Lê o nível e os erros da criança da conta aberta e não grava nada.
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { FINDS, findById } from '../../../data/achados';
import { getLevels } from '../../../services/answers/answerLog';
import { emptyLevels, type Levels } from '../../../services/answers/answers';
import { visitOf } from '../../../services/achado/museum';
import { weakRules } from '../../../services/achado/rehearsal';
import FindGame from './FindGame';

const FindPreview: React.FC = () => {
  const { childUid } = useAuth();
  const params = new URLSearchParams(window.location.search);
  const base = findById(params.get('achado'));
  const find = base && visitOf(base, Math.max(0, Math.floor(Number(params.get('visita')) || 1) - 1));
  const [levels, setLevels] = useState<Levels | null>(null);
  const [open, setOpen] = useState(true);
  const [seed] = useState(() => Number(params.get('semente')) || Date.now());
  const [weak] = useState(() => weakRules(childUid));
  useEffect(() => {
    if (!childUid) return;
    void getLevels(childUid).then(setLevels).catch(() => setLevels(emptyLevels()));
  }, [childUid]);
  if (!find || !levels || !open) return null;
  return (
    <FindGame
      find={find} levels={levels} weak={weak} seed={seed} shelf={FINDS.filter((f) => f.id !== find.id).map((f) => f.id)}
      onFinish={(r) => console.info('Achado do Dia (ensaio, nada foi gravado)', r)} onClose={() => setOpen(false)}
    />
  );
};

export default FindPreview;
