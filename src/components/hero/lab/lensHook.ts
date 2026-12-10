/** Onde a lupa fica pendurada: o centro dela, na beira esquerda da tela. */
export function lensHook(): { x: number; y: number } {
  const r = document.querySelector('[data-testid="lupa"]')?.getBoundingClientRect();
  return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 28, y: innerHeight * 0.52 + 38 };
}
