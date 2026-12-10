import { useCallback, useEffect, useRef, useState } from 'react';

interface Rec {
  lang: string; interimResults: boolean; continuous: boolean;
  start(): void; stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null; onerror: (() => void) | null;
}
const ctor = (): (new () => Rec) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

/** Ele fala, o bilhete escreve. Só aparece onde o aparelho sabe ouvir. */
export function useDictation(onText: (t: string) => void): { can: boolean; on: boolean; toggle: () => void; stop: () => void } {
  const rec = useRef<Rec | null>(null);
  const cb = useRef(onText);
  cb.current = onText;
  const [on, setOn] = useState(false);
  const stop = useCallback(() => { rec.current?.stop(); rec.current = null; setOn(false); }, []);
  useEffect(() => stop, [stop]);
  const toggle = useCallback(() => {
    const C = ctor();
    if (rec.current || !C) return stop();
    const r = new C();
    r.lang = 'pt-BR'; r.interimResults = false; r.continuous = true;
    r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i]!.isFinal) cb.current(e.results[i]![0]!.transcript.trim()); };
    r.onend = r.onerror = () => { rec.current = null; setOn(false); };
    rec.current = r;
    try { r.start(); setOn(true); } catch { stop(); }
  }, [stop]);
  return { can: typeof window !== 'undefined' && Boolean(ctor()), on, toggle, stop };
}
