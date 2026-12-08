/** Nom court affiché sous un repère : sans parenthèse, coupé à un mot vers 26 caractères. */
export function shortLabel(name: string): string {
  const base = name.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (base.length <= 26) return base;
  const cut = base.slice(0, 26);
  const at = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf(','));
  return `${(at > 12 ? cut.slice(0, at) : cut).replace(/[ ,;:-]+$/, '')}…`;
}
