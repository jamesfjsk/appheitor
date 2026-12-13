// Bancada da conta de teste. some no build de produção (import.meta.env.DEV).
// Não consulta o e-mail do Heitor: só liga se o login for o da conta de teste.

const KEY = 'mm-test-free';
const EVENT = 'mm-test-bench';
export const TEST_QUIZ_EVENT = 'mm-test-quiz';

function devBuild(): boolean {
  return Boolean(import.meta.env.DEV);
}

export function testAccountEmail(email: string | null | undefined, dev: boolean, expected: string): boolean {
  if (!dev) return false;
  const want = expected.trim().toLowerCase();
  if (!want || !email) return false;
  return email.trim().toLowerCase() === want;
}

export function isTestAccount(email: string | null | undefined): boolean {
  const expected = typeof __TEST_CHILD_EMAIL__ === 'string' ? __TEST_CHILD_EMAIL__ : '';
  return testAccountEmail(email, devBuild(), expected);
}

export function benchFree(email: string | null | undefined): boolean {
  if (!isTestAccount(email) || typeof sessionStorage === 'undefined') return false;
  return sessionStorage.getItem(KEY) === '1';
}

export function setBenchFree(email: string | null | undefined, on: boolean): void {
  if (!isTestAccount(email) || typeof sessionStorage === 'undefined') return;
  sessionStorage.setItem(KEY, on ? '1' : '0');
  window.dispatchEvent(new Event(EVENT));
}

const BAU_KEY = 'mm-test-bau';

/**
 * Baú do Dia de mentira na conta de teste: quantos cadeados aparecem cheios (0 a 3), ou null.
 * Só muda a tela; abrir nesse modo não grava nada.
 */
export function testBauLocks(email: string | null | undefined): number | null {
  if (!isTestAccount(email) || typeof sessionStorage === 'undefined') return null;
  const raw = sessionStorage.getItem(BAU_KEY);
  if (raw === null || raw === '') return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 3 ? n : null;
}

export function setTestBauLocks(email: string | null | undefined, n: number | null): void {
  if (!isTestAccount(email) || typeof sessionStorage === 'undefined') return;
  if (n === null) sessionStorage.removeItem(BAU_KEY);
  else sessionStorage.setItem(BAU_KEY, String(n));
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeBench(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

/** Hora de Brasília na URL (`?h=`), o mesmo relógio que o modo desenvolvimento já usa. */
export function testHour(): number | null {
  if (!devBuild() || typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('h');
  if (raw === null || raw === '') return null;
  const hour = Number(raw);
  return Number.isFinite(hour) && hour >= 0 && hour < 24 ? hour : null;
}

export function setTestHour(hour: number | null): void {
  if (!devBuild() || typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (hour === null) url.searchParams.delete('h');
  else url.searchParams.set('h', String(Math.trunc(hour)));
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  window.dispatchEvent(new Event('clock-override'));
}
