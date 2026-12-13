import { ACHADO_ON } from '../../../config/achado';
import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { DEFAULT_CHARACTER } from '../../../config/village';
import { resolveLook } from '../../../config/doll';
import { useVillage } from '../../../contexts/VillageContext';
import { useSound } from '../../../contexts/SoundContext';
import type { VillageCharacter } from '../../../types/village';
import CharacterPreview from './CharacterPreview';
import LookPicker from './LookPicker';

const SAGE = '/assets/village/npc/sabio-iso.png';
const HOUSE = '/assets/village/buildings/casa-1.png';
const LIB = '/assets/village/buildings/mesa-1.png';
const MUSEUM = '/assets/village/buildings/museu-1.png';
const MINE = '/assets/village/buildings/fornalha-1.png';
const CHEST = '/assets/village/items/chest_daily.png';
const PLACA = '/assets/village/buildings/placa-vila.png';

const SAGE_STEPS = [
  { title: 'A Vila', text: 'A Vila abre tocando. Cada lugar faz uma coisa. Toque para descobrir.', icon: PLACA },
  { title: 'A Casa', text: 'A Casa guarda as missões: manhã, tarde e noite. Cada missão feita paga ouro e material.', icon: HOUSE },
  ACHADO_ON ? { title: 'O Museu', text: 'Todo dia chega um achado no Museu. Sem ele, a Mina, o Mercado e a Ferraria ficam com cadeado.', icon: MUSEUM } : { title: 'A Biblioteca', text: 'A Biblioteca tem a prova do dia. Sem ela, a Mina, o Mercado e a Ferraria ficam com cadeado.', icon: LIB },
  { title: 'A Mina', text: 'A Mina é onde você trabalha em inglês e ganha material para as obras.', icon: MINE },
  { title: 'O Baú do Dia', text: 'O Baú do Dia tem 3 cadeados: a Mina, os jogos e as missões. Quebre os três e ele abre. Antes de dormir, feche o dia na Casa.', icon: CHEST },
];

const Onboarding: React.FC = () => {
  const { completeOnboarding } = useVillage();
  const { playClick } = useSound();
  const [step, setStep] = useState(0);
  const [characterName, setCharacterName] = useState('Heitor');
  const [villageName, setVillageName] = useState('Vila do Heitor');
  const [character, setCharacter] = useState<VillageCharacter>(() => {
    const { sex, hairStyle, hairColor, skin, top, bottom, shoes } = resolveLook(null);
    return { ...DEFAULT_CHARACTER, sex, hairStyle, hairColor, skin, top, bottom, shoes };
  });
  const [busy, setBusy] = useState(false);
  const sage = step >= 1 ? SAGE_STEPS[step - 1] : null;
  const lastSage = step === SAGE_STEPS.length;

  const pick = (patch: Partial<VillageCharacter>) => {
    playClick();
    setCharacter((prev) => ({ ...prev, ...patch }));
  };

  const next = async () => {
    playClick();
    if (step < SAGE_STEPS.length) {
      setStep((n) => n + 1);
      return;
    }
    setBusy(true);
    try {
      await completeOnboarding({ characterName, villageName, character });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não deu para entrar na Vila');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mn-page min-h-screen flex items-center justify-center p-4 relative z-10">
      <div className="mc-modal mn-child-sheet rounded-lg max-w-2xl w-full text-white">
        <div className="mn-child-body p-6">
          {step === 0 ? (
            <>
              <h1 className="mc-title text-sm mb-3">Crie seu minerador</h1>
              <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start mb-4">
                <div className="shrink-0 text-center">
                  <div className="mc-slot w-36 h-36 p-2 flex items-center justify-center mx-auto">
                    <CharacterPreview character={character} size={132} />
                  </div>
                  <p className="mc-lbl mt-2">Assim vai ficar</p>
                </div>
                <div className="flex-1 w-full min-w-0">
                  <label className="mc-lbl block mb-1">Nome do personagem</label>
                  <input className="w-full h-11 px-3 mb-3 text-[#1f1a17] rounded-md" value={characterName} onChange={(e) => setCharacterName(e.target.value)} maxLength={20} />
                  <label className="mc-lbl block mb-1">Nome da vila</label>
                  <input className="w-full h-11 px-3 mb-4 text-[#1f1a17] rounded-md" value={villageName} onChange={(e) => setVillageName(e.target.value)} maxLength={30} />

                  <LookPicker character={character} onChange={pick} />
                </div>
              </div>
            </>
          ) : sage && (
            <>
              <h1 className="mc-title text-sm mb-3">O Sábio</h1>
              <div className="flex gap-4 items-start">
                <img src={SAGE} alt="" className="w-24 h-24 mc-pixel shrink-0" draggable={false} />
                <div className="mc-card p-3 flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <img src={sage.icon} alt="" className="w-8 h-8 mc-pixel" draggable={false} />
                    <p className="font-bold">{sage.title}</p>
                  </div>
                  <p className="text-base">{sage.text}</p>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="mn-child-foot">
          <button type="button" disabled={busy} onClick={() => void next()} className="mc-btn mc-btn-green w-full h-12 font-bold">
            {step === 0 ? 'Continuar' : lastSage ? (busy ? 'Entrando...' : 'Entrar na Vila') : 'Continuar'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
