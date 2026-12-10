// Abertura do jogo (index.html + styles/boot.css). A cena anda sozinha em CSS; aqui só se decide quando
// ela aparece e quando chega ao fim.

/** Na primeira entrada, a abertura dura pelo menos isto (senão só pisca na tela). */
const MIN_MS = 1900;
/** Tempo da chegada (mn-boot-fecha: 260 ms de espera + 500 ms). */
const LEAVE_MS = 780;

type BootWindow = Window & { __mmBootT0?: number };

let wait = 0;
let opened = false;

function overlay(): HTMLElement | null {
  return document.getElementById('mm-boot-root');
}

function cancel() {
  if (wait) window.clearTimeout(wait);
  wait = 0;
}

/** Na primeira entrada conta desde a abertura da página; depois, desde que a cena voltou. */
function shownAt(): number {
  return (window as BootWindow).__mmBootT0 ?? 0;
}

export function showBoot(message?: string) {
  const root = overlay();
  if (!root) return;
  cancel();
  if (root.classList.contains('is-off')) (window as BootWindow).__mmBootT0 = performance.now();
  root.classList.remove('is-off', 'is-chegou');
  root.setAttribute('aria-busy', 'true');
  root.setAttribute('aria-label', message || 'Carregando...');
}

function off(root: HTMLElement) {
  wait = 0;
  opened = true;
  root.classList.remove('is-chegou');
  root.classList.add('is-off');
  root.setAttribute('aria-busy', 'false');
}

/** Tira a abertura. `now` pula a duração mínima e a chegada (modo obras). */
export function dismissBoot(now = false) {
  try {
    if (new URLSearchParams(window.location.search).get('boot') === '1') return;
  } catch {
    /* ignore */
  }
  const root = overlay();
  if (!root || root.classList.contains('is-off')) return;
  if (now) {
    cancel();
    off(root);
    return;
  }
  if (wait) return;
  const left = opened ? 0 : MIN_MS - (performance.now() - shownAt());
  wait = window.setTimeout(() => {
    root.classList.add('is-chegou');
    wait = window.setTimeout(() => off(root), LEAVE_MS);
  }, Math.max(0, left));
}
