// ========================================
// Troca de área por ícone (no lugar das abas de texto), estilo A.
// Regra do pai (08/12/2026): jogo de criança, sem fileiras de abas com texto.
// O nome aparece ao passar o mouse e para leitor de tela; o ativo brilha em dourado.
// ========================================

import type { ReactNode } from 'react';
import { useSound } from '../../contexts/SoundContext';

export interface IconTab<T extends string> {
  id: T;
  icon: string;
  /** figura viva no lugar do ícone (ex.: o rosto do próprio boneco) */
  figure?: ReactNode;
  label: string;
  /** número no canto (avisos) */
  count?: number;
  locked?: boolean;
  /** dica ao passar o mouse quando o nome sozinho não basta (ex.: por que está trancado) */
  hint?: string;
  /** barrinha de progresso embaixo do ícone (0 a 1), no lugar de "3/10" escrito */
  meter?: number;
}

interface Props<T extends string> {
  tabs: IconTab<T>[];
  value: T;
  onChange: (id: T) => void;
  size?: 'md' | 'sm';
  className?: string;
}

function IconTabs<T extends string>({ tabs, value, onChange, size = 'md', className = '' }: Props<T>) {
  const { playClick } = useSound();
  return (
    <div className={`hk-tabs ${size === 'sm' ? 'is-sm' : ''} ${className}`} role="tablist">
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            aria-label={t.count ? `${t.label}, ${t.count}` : t.label}
            aria-description={t.meter !== undefined ? `${Math.round(t.meter * 100)}%` : undefined}
            title={t.hint}
            data-testid={`tab-${t.id}`}
            className={`hk-tile ${on ? 'is-on' : ''} ${t.locked ? 'is-lock' : ''}`}
            onClick={() => { if (on) return; if (!t.locked) playClick(); onChange(t.id); }}
          >
            {t.figure ? <span className="hk-ico hk-figure" aria-hidden>{t.figure}</span> : <img src={t.icon} alt="" className="hk-ico" draggable={false} />}
            {t.count ? <span className="hk-badge" aria-hidden>{t.count > 9 ? '9+' : t.count}</span> : null}
            {t.meter !== undefined ? (
              <span className={`hk-meter ${t.meter >= 1 ? 'is-full' : ''}`} aria-hidden><i style={{ width: `${Math.round(Math.min(1, Math.max(0, t.meter)) * 100)}%` }} /></span>
            ) : null}
            <span className="hk-tip" aria-hidden>{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default IconTabs;
