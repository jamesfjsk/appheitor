import React from 'react';
import { useSound } from '../../../contexts/SoundContext';

/** Som e saída, nos cantos de toda cena do Achado. */
const Corners: React.FC<{ onExit: () => void; exitLabel?: string }> = ({ onExit, exitLabel = 'Sair' }) => {
  const { isSoundEnabled, toggleSound } = useSound();
  return (
    <>
      <button type="button" className="ac-canto is-som" aria-label={isSoundEnabled ? 'Desligar o som' : 'Ligar o som'} aria-pressed={isSoundEnabled} onClick={(e) => { e.stopPropagation(); toggleSound(); }}>
        <img src={`/assets/ui/hud/${isSoundEnabled ? 'btn-som' : 'btn-mudo'}.png`} alt="" draggable={false} />
      </button>
      <button type="button" className="ac-canto is-sair" aria-label={exitLabel} onClick={(e) => { e.stopPropagation(); onExit(); }} data-testid="achado-sair">
        <img src="/assets/ui/hud/btn-sair.png" alt="" draggable={false} />
      </button>
    </>
  );
};

export default Corners;
