// Teste do Laboratório ligado? Só na conta de teste, só no desenvolvimento (painel Teste).
import { auth } from '../config/firebase';
import { isTestAccount } from '../services/testBench';

const KEY = 'mm-test-lab';
const subs = new Set<() => void>();

export const labOn = (): boolean => isTestAccount(auth.currentUser?.email) && localStorage.getItem(KEY) === '1';
export function setLab(on: boolean): void { localStorage.setItem(KEY, on ? '1' : '0'); subs.forEach((f) => f()); }
export const onLab = (f: () => void): (() => void) => { subs.add(f); return () => { subs.delete(f); }; };
