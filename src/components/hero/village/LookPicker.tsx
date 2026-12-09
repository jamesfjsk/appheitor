import React from 'react';
import { DOLL_SEX, DOLL_SKINS, HAIR_COLORS, HAIR_STYLES, resolveLook, type DollSex } from '../../../config/doll';
import type { VillageCharacter } from '../../../types/village';
import CharacterPreview from './CharacterPreview';

/** Quem você é: sexo e cabelo em miniatura do próprio boneco; cor do cabelo e pele em quadradinho. Sem texto. */
const LookPicker: React.FC<{
  character: VillageCharacter;
  onChange: (patch: Partial<VillageCharacter>) => void;
}> = ({ character, onChange }) => {
  const look = resolveLook(character);
  // trocar de sexo leva o cabelo para o primeiro da lista nova, se o atual não existir nela
  const hairFor = (sex: DollSex) => (HAIR_STYLES[sex].some((h) => h.id === look.hairStyle) ? look.hairStyle : HAIR_STYLES[sex][0].id);
  return (
    <div className="mn-look-opts">
      <div className="mn-look-row" role="group" aria-label="Sou">
        {DOLL_SEX.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`mn-inv-slot mc-slot mn-look-thumb ${look.sex === s.id ? 'is-on' : ''}`}
            aria-label={s.label}
            aria-pressed={look.sex === s.id}
            onClick={() => onChange({ sex: s.id, hairStyle: hairFor(s.id) })}
          >
            <CharacterPreview character={{ ...character, sex: s.id, hairStyle: hairFor(s.id) }} size={60} portrait />
          </button>
        ))}
      </div>
      <div className="mn-look-row" role="group" aria-label="Cabelo">
        {HAIR_STYLES[look.sex].map((h) => (
          <button
            key={h.id}
            type="button"
            className={`mn-inv-slot mc-slot mn-look-thumb ${look.hairStyle === h.id ? 'is-on' : ''}`}
            aria-label={h.label}
            aria-pressed={look.hairStyle === h.id}
            onClick={() => onChange({ hairStyle: h.id })}
          >
            <CharacterPreview character={{ ...character, sex: look.sex, hairStyle: h.id }} size={60} portrait />
          </button>
        ))}
      </div>
      <div className="mn-look-row" role="group" aria-label="Cor do cabelo">
        {HAIR_COLORS.map((h) => (
          <button
            key={h.id}
            type="button"
            className={`mn-look-sw ${look.hairColor === h.id ? 'is-on' : ''}`}
            style={{ background: h.ramp[1] }}
            aria-label={`Cabelo ${h.label}`}
            aria-pressed={look.hairColor === h.id}
            onClick={() => onChange({ hairColor: h.id })}
          />
        ))}
      </div>
      <div className="mn-look-row" role="group" aria-label="Pele">
        {DOLL_SKINS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`mn-look-sw ${look.skin === s.id ? 'is-on' : ''}`}
            style={{ background: s.swatch }}
            aria-label={`Pele ${s.label}`}
            aria-pressed={look.skin === s.id}
            onClick={() => onChange({ skin: s.id })}
          />
        ))}
      </div>
    </div>
  );
};

export default LookPicker;
