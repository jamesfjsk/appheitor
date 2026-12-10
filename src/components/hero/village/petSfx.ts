import { sfxTone, withSfx } from '../../../services/village/uiSfx';

/** Vozes dos pets, feitas na hora: corda vocal (dente de serra) passando por uma "boca" que abre e fecha. */
let ctx: AudioContext | null = null;
const audio = (): AudioContext | null => {
  try { ctx ??= new AudioContext(); } catch { /* sem áudio */ }
  return ctx;
};

type Curve = Array<[number, number]>;

function voice(c: AudioContext, t: number, dur: number, peak: number, pitch: Curve, mouth: Curve, opts: { q?: number; rasp?: number; raspHz?: number } = {}) {
  const osc = c.createOscillator();
  osc.type = 'sawtooth';
  pitch.forEach(([k, f], i) => (i ? osc.frequency.exponentialRampToValueAtTime(f, t + dur * k) : osc.frequency.setValueAtTime(f, t)));
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.03, dur * 0.2));
  gain.gain.setValueAtTime(peak, t + dur * 0.55);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const formant = c.createBiquadFilter();
  formant.type = 'bandpass';
  formant.Q.value = opts.q ?? 1.4;
  mouth.forEach(([k, f], i) => (i ? formant.frequency.exponentialRampToValueAtTime(f, t + dur * k) : formant.frequency.setValueAtTime(f, t)));
  const soft = c.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 4200;
  if (opts.rasp) {
    const mod = c.createOscillator();
    const depth = c.createGain();
    mod.frequency.value = opts.raspHz ?? 70;
    depth.gain.value = opts.rasp;
    mod.connect(depth).connect(osc.frequency);
    mod.start(t);
    mod.stop(t + dur);
  }
  osc.connect(formant).connect(soft).connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Guizos: três toques agudos, cada um com o brilho do metal. */
const bells = (c: AudioContext, t: number) => [0, 0.11, 0.22, 0.4].forEach((d, i) => [1, 1.51, 2.74].forEach((k, j) => sfxTone(c, (i % 2 ? 2350 : 2093) * k, t + d, 0.16 - j * 0.04, 0.045 / (j + 1), { lp: 9000, atk: 0.002 })));

const VOICE: Record<string, (c: AudioContext, t: number) => void> = {
  // dois latidos de filhote
  pet_wolf: (c, t) => [0, 0.2].forEach((d, i) => voice(c, t + d, 0.13, 0.3, [[0, 340], [0.3, 620 + i * 60], [1, 260]], [[0, 700], [0.35, 1500], [1, 600]], { rasp: 60, raspHz: 48 })),
  // miau: a boca abre no "a" e fecha no "u"
  pet_cat: (c, t) => voice(c, t, 0.52, 0.2, [[0, 560], [0.25, 860], [0.6, 780], [1, 470]], [[0, 900], [0.3, 2300], [0.6, 1800], [1, 700]], { q: 2.2, rasp: 12, raspHz: 7 }),
  // guizos do cachecol e um resfolego de filhote
  pet_reindeer: (c, t) => { bells(c, t); voice(c, t + 0.06, 0.24, 0.12, [[0, 300], [0.35, 420], [1, 250]], [[0, 600], [0.4, 1100], [1, 500]], { rasp: 26, raspHz: 30 }); },
  // dois pios roucos
  pet_parrot: (c, t) => { voice(c, t, 0.16, 0.17, [[0, 900], [0.4, 1700], [1, 1100]], [[0, 1600], [0.5, 3000], [1, 1800]], { rasp: 210, raspHz: 88 }); voice(c, t + 0.2, 0.22, 0.17, [[0, 1200], [0.3, 2000], [1, 900]], [[0, 1900], [0.4, 3200], [1, 1500]], { rasp: 240, raspHz: 74 }); },
};

export function petVoice(on: boolean, id: string): void {
  const say = VOICE[id];
  if (say) withSfx(audio(), on, say);
}
