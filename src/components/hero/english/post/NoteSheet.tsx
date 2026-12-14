// O papel em cima da mesa: primeiro ele escreve (ou monta), depois conserta encaixando a peça que falta.
import React, { forwardRef, useCallback, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { NoteScene } from '../../../../config/recados';
import { fillTemplate, splitTemplate } from '../../../../services/english/notePlay';
import { recadoMash } from '../../../../services/english/notePrecheck';
import type { Repair } from '../../../../services/english/noteRepair';
import { seedFromString, seededShuffle } from '../../../../services/english/shuffle';
import { stillMotion } from '../base/ForgeStage';
import { IdeaSeal } from './Painting';

/** A peça sai de onde foi tocada e voa até o lugar dela. */
function fly(el: HTMLElement | null, from: DOMRect | null): void {
  if (!el || !from || stillMotion()) return;
  const b = el.getBoundingClientRect();
  const dx = from.left + from.width / 2 - b.left - b.width / 2, dy = from.top + from.height / 2 - b.top - b.height / 2;
  el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 30}px)`, offset: 0.6 }, { transform: 'none' }], { duration: 260, easing: 'ease-in' });
}

/** O alto do papel: para quem é e os três selos. O selo acende quando aquela parte já está escrita; tocar diz a palavra. */
export const SheetTop: React.FC<{ scene: NoteScene; asked: boolean; onAsk: () => void; lit: boolean[]; focus: number | null; onTap: (i: number) => void }> = ({ scene, asked, onAsk, lit, focus, onTap }) => (
  <div className={`po-topo${scene.ask ? ' tem-pergunta' : ''}`}>
  {/* conversa: a pergunta que o falcão trouxe, com a letra de quem mandou; tocar lê de novo */}
  {scene.ask && asked && <button type="button" className="po-pergunta" onClick={onAsk} aria-label={`Ouvir a pergunta: ${scene.ask}`} data-testid="post-ask"><b>{scene.to}:</b> {scene.ask}</button>}
  <div className="po-alto">
    <span className="po-para">{scene.to},</span>
    <span className="po-selos">
      {scene.ideas.map((idea, i) => (
        <button key={i} type="button" className={`po-selo${lit[i] ? ' is-on' : ''}${focus === i ? ' is-vez' : ''}`} aria-label={`${idea.pt}${lit[i] ? ': já está no papel' : ''}. Ouvir a palavra`} onClick={() => onTap(i)} data-testid={`post-seal-${i}`}><IdeaSeal scene={scene} i={i} /></button>
      ))}
    </span>
  </div>
  </div>
);

interface WriteProps {
  scene: NoteScene;
  /** 0 monta com pedaços, 1 escreve com as palavras na mesa, 2 escreve livre. */
  rung: number;
  /** A coisa que ele está contando: a mesa traz as palavras dela. */
  focus: number | null;
  bank: string[];
  seed: string;
  onText: (text: string, whole: boolean) => void;
  onPiece: () => void;
  onSend: () => void;
}
export interface SheetHandle { focus: () => void }

export const WriteSheet = forwardRef<SheetHandle, WriteProps>(({ scene, rung, focus, bank, seed, onText, onPiece, onSend }, ref) => {
  const area = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState('');
  const [fills, setFills] = useState<(string | null)[]>([null, null, null]);
  const from = useRef<DOMRect | null>(null);
  const last = useRef<number | null>(null);
  const slots = useRef<(HTMLElement | null)[]>([]);
  useImperativeHandle(ref, () => ({ focus: () => area.current?.focus({ preventScroll: true }) }), []);

  const mold = useMemo(() => scene.say.map((line, i) => line.replace(scene.ideas[i]!.chunk, '___')).join(' '), [scene]);
  const pieces = useMemo(() => scene.ideas.map((i, n) => seededShuffle([i.chunk, ...i.decoys], seedFromString(`${seed}|pecas${n}`))), [scene, seed]);
  // só as palavras da coisa da vez, e as que sobram na cena
  const near = useRef(0);
  if (focus !== null) near.current = focus;
  const about = near.current;
  const words = useMemo(() => {
    const line = scene.say[about]!.toLowerCase().replace(/[.,!?]/g, '').split(' ');
    return seededShuffle(bank.filter((w) => line.includes(w.toLowerCase()) || scene.extra.includes(w)), seedFromString(`${seed}|banco${about}`));
  }, [bank, seed, scene, about]);

  // teclado batido: o falcão não leva e o papel avisa (13/12: "DDJDKDLDLDKDJD KDKD" fechou o contrato)
  const write = (v: string): void => { setText(v); onText(v, v.trim().split(/\s+/).filter(Boolean).length >= 2 && !recadoMash(v)); };
  // recadoMash já não conta o meio de uma palavra ("thr" de "three": menos de 4 letras); o aviso vale também
  // para quem toca no falcão sem ter apertado Enter
  const rabisco = recadoMash(text);
  const put = (next: (string | null)[]): void => {
    setFills(next);
    onText(fillTemplate(mold, next.map((n) => n ?? '')), next.every((n) => n !== null));
  };
  useLayoutEffect(() => { if (last.current !== null) { fly(slots.current[last.current] ?? null, from.current); last.current = null; } }, [fills]);

  const addWord = (w: string): void => {
    const el = area.current;
    const a = el?.selectionStart ?? text.length, b = el?.selectionEnd ?? a;
    const before = text.slice(0, a), after = text.slice(b);
    const ins = `${before && !/\s$/.test(before) ? ' ' : ''}${w}${after && !/^\s/.test(after) ? ' ' : ''}`;
    if ((before + ins + after).length > 240) return;
    onPiece();
    write(before + ins + after);
    // no celular o foco abriria o teclado em cima da mesa
    const keep = window.matchMedia('(pointer: fine)').matches || document.activeElement === el;
    requestAnimationFrame(() => { if (keep) el?.focus({ preventScroll: true }); el?.setSelectionRange(a + ins.length, a + ins.length); });
  };

  if (rung === 0) {
    const turn = fills.indexOf(null);
    return (
      <>
        <p className="po-texto is-molde" data-testid="post-mold">
          {splitTemplate(mold).map((bit, i) => {
            if (bit.kind === 'text') return <span key={i}>{bit.text}</span>;
            const n = fills[bit.index] ?? null;
            return n === null
              ? <i key={i} className={`po-vaga${turn === bit.index ? ' is-vez' : ''}`} data-testid={`post-gap-${bit.index}`} />
              : <button key={i} type="button" ref={(el) => { slots.current[bit.index] = el; }} className="po-posta" aria-label={`Tirar ${n}`} onClick={() => { onPiece(); put(fills.map((f, k) => (k === bit.index ? null : f))); }}>{n}</button>;
          })}
        </p>
        <div className="po-mesa">
          {turn >= 0 && pieces[turn]!.map((p, i) => (
            <button key={`${turn}${i}`} type="button" className="po-peca" data-testid={`post-piece-${i}`}
              onClick={(e) => { from.current = e.currentTarget.getBoundingClientRect(); last.current = turn; onPiece(); put(fills.map((f, k) => (k === turn ? p : f))); }}>{p}</button>
          ))}
        </div>
      </>
    );
  }
  return (
    <>
      <textarea
        ref={area} className="po-texto po-escreve" value={text} maxLength={240} spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off"
        aria-label="Escreva em inglês o que a luneta mostra" data-testid="post-text"
        onChange={(e) => write(e.target.value.replace(/\n/g, ' '))}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onSend(); } }}
      />
      {rabisco && <p className="po-rabisco" role="status" data-testid="post-mash">Isso não é inglês. Escreva o recado de verdade.</p>}
      {rung === 1 && <div className="po-mesa is-banco">{words.map((w) => <button key={w} type="button" className="po-peca" onClick={() => addWord(w)} data-testid={`bank-${w}`}>{w}</button>)}</div>}
    </>
  );
});
WriteSheet.displayName = 'WriteSheet';

interface RepairProps {
  repair: Repair;
  /** Conserto da vez; igual ao total quando tudo está no lugar. */
  at: number;
  /** A peça acabou de encaixar e a pintura ainda está mudando: a mesa espera. */
  busy?: boolean;
  /** Recebe em quantas tentativas ele achou a peça. */
  onRight: (tries: number) => void;
  onWrong: () => void;
}

export const RepairSheet: React.FC<RepairProps> = ({ repair, at, busy, onRight, onWrong }) => {
  const fix = repair.fixes[at];
  const [tried, setTried] = useState<{ at: number; out: string[] }>({ at, out: [] });
  const out = tried.at === at ? tried.out : [];
  const [bad, setBad] = useState(0);
  const from = useRef<DOMRect | null>(null);
  const done = useRef(-1);
  const slot = useCallback((el: HTMLElement | null) => { if (el && from.current) { fly(el, from.current); from.current = null; } }, []);

  const pick = (o: string, el: HTMLElement): void => {
    if (!fix || busy || done.current === at || out.includes(o)) return;
    if (o !== fix.piece) { setTried({ at, out: [...out, o] }); setBad((n) => n + 1); onWrong(); return; }
    done.current = at;
    from.current = fix.kind === 'sobra' ? null : el.getBoundingClientRect();
    onRight(out.length + 1);
  };

  return (
    <>
      <p className={`po-texto is-conserto${bad ? ` is-nao-${bad % 2}` : ''}`} data-testid="post-repair">
        {repair.segs.map((s, i) => {
          if (s.late !== undefined && s.late > at) return null;
          if (s.fix === undefined || s.fix > at) return <React.Fragment key={i}>{s.text} </React.Fragment>;
          const f = repair.fixes[s.fix]!;
          const inside = f.kind === 'final' || f.kind === 'letra';
          if (s.fix < at) return f.right ? <React.Fragment key={i}>{f.head}<b className="po-certa" ref={s.fix === at - 1 ? slot : undefined}>{inside ? f.piece : f.right}</b>{f.tail}{s.end} </React.Fragment> : s.end ? <React.Fragment key={i}>{s.end} </React.Fragment> : null;
          if (f.kind === 'sobra') return <React.Fragment key={i}>{s.text} </React.Fragment>;
          return (
            <React.Fragment key={i}>
              <span className="po-buraco">
                {f.head}<i className="po-vaga is-vez" data-testid="post-hole" style={{ minWidth: inside ? '1.2em' : `${Math.min(8, Math.max(2, ...f.options.map((o) => o.length * 0.5)))}em` }} />{f.tail}
                {!inside && f.wrong && <s className="po-cai" aria-hidden>{f.wrong}</s>}
              </span>{s.end}{' '}
            </React.Fragment>
          );
        })}
      </p>
      {fix && (
        <div className="po-mesa" key={at}>
          {fix.options.map((o) => <button key={o} type="button" className={`po-peca${out.includes(o) ? ' is-fora' : ''}`} disabled={out.includes(o)} onClick={(e) => pick(o, e.currentTarget)} data-testid={`fix-${o}`}>{o}</button>)}
        </div>
      )}
    </>
  );
};
