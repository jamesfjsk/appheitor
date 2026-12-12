import { useCallback, useEffect, useRef } from 'react';
import { audioUrlFor, playText, stopAudio } from '../../../services/englishTts';
import { PT_SABIO } from '../../../services/quiz/provaSpeak';
import { spoken } from '../../../services/village/tunnelVoice';

/** Como se lê em voz alta: número por extenso e os nomes estrangeiros do jeito que se fala. */
export const aloud = (t: string): string => spoken(t.replace(/T\. rex/g, 'Tê réx').replace(/Huygens/g, 'Ráiguens'));

export interface SageVoice {
  /** Fala a linha; verdadeiro se tocou até o fim. Uma fala por vez: a nova cala a anterior. */
  speak: (line: string, who?: 'sabio' | 'en') => Promise<boolean>;
  hush: () => void;
}

/** A voz do Sábio. `onTalk`: falando, boca fechada ou calado (null). */
export function useSageVoice(on: boolean, onTalk: (talking: boolean | null) => void): SageVoice {
  const turn = useRef(0);
  const sound = useRef(on);
  sound.current = on;
  const talk = useRef(onTalk);
  talk.current = onTalk;
  const alive = useRef(true);
  const hush = useCallback((): void => {
    turn.current++;
    stopAudio();
    talk.current(null);
  }, []);
  const speak = useCallback(async (line: string, who: 'sabio' | 'en' = 'sabio'): Promise<boolean> => {
    const mine = ++turn.current;
    stopAudio();
    talk.current(null);
    if (!line || !sound.current) return false;
    const opts = who === 'sabio' ? PT_SABIO : undefined;
    const voice = who === 'sabio' ? aloud(line) : line;
    const url = await Promise.race([audioUrlFor(voice, opts), new Promise<null>((ok) => window.setTimeout(() => ok(null), 3000))]).catch(() => null);
    if (!url || mine !== turn.current || !sound.current || !alive.current) return false;
    talk.current(who === 'sabio');
    const ok = await playText(voice, opts);
    if (mine === turn.current) talk.current(null);
    return ok;
  }, []);
  useEffect(() => { if (!on) hush(); }, [on, hush]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stopAudio();
    };
  }, []);
  return { speak, hush };
}
