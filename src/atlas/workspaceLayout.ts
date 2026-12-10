/** Disposition indépendante du corpus et de la caméra. Coordonnées normalisées. */
export const PANES = ['carte', 'fiche', 'outils', 'frise', 'images', 'archives'] as const;
export type PaneId = typeof PANES[number];
export const MODES = ['libre', 'lecture', 'cartographie', 'immersion', 'recherche', 'personnalise'] as const;
export type Mode = typeof MODES[number];
export type Edge = 'left' | 'right' | 'top' | 'bottom';
export type Tree = PaneId | { axis: 'x' | 'y'; ratio: number; a: Tree; b: Tree };
export interface Layout { version: 1; mode: Mode; tree: Tree; hidden: PaneId[]; collapsed: PaneId[] }
export interface Rect { x: number; y: number; w: number; h: number }
export interface Divider { path: string; axis: 'x' | 'y'; ratio: number; min: number; max: number; rect: Rect }
export const STORAGE_KEY = 'chronosentinel.workspace.v1';
export const labels: Record<PaneId, string> = { carte: 'Carte', fiche: 'Récit et lieu', outils: 'Navigation', frise: 'Frise', images: 'Images', archives: 'Archives et sources' };
export const modeLabels: Record<Mode, string> = { libre: 'Exploration libre', lecture: 'Lecture historique', cartographie: 'Exploration cartographique', immersion: 'Immersion', recherche: 'Recherche documentaire', personnalise: 'Personnalisé' };
const split = (axis: 'x' | 'y', ratio: number, a: Tree, b: Tree): Tree => ({ axis, ratio, a, b });
export const clampRatio = (n: number) => Math.min(.82, Math.max(.18, n));
export function preset(mode: Mode): Layout {
  const ratio = mode === 'lecture' ? .32 : mode === 'cartographie' ? .74 : mode === 'recherche' ? .38 : .55;
  const detail = split('y', .55, 'fiche', split('x', .5, 'images', 'archives'));
  const tree = split('y', .79, split('x', .23, 'outils', split('x', ratio, 'carte', detail)), 'frise');
  const hidden: PaneId[] = mode === 'immersion' ? ['carte', 'fiche', 'outils', 'frise', 'archives']
    : mode === 'recherche' ? ['outils', 'fiche', 'images']
    : ['outils', 'images', 'archives'];
  return { version: 1, mode, tree, hidden, collapsed: [] };
}
const isPane = (v: unknown): v is PaneId => typeof v === 'string' && (PANES as readonly string[]).includes(v);
function validTree(v: unknown, seen: Set<PaneId>, depth = 0): v is Tree {
  if (depth > PANES.length) return false;
  if (isPane(v)) {
    if (seen.has(v)) return false;
    seen.add(v); return true;
  }
  if (!v || typeof v !== 'object') return false;
  const n = v as Record<string, unknown>;
  return (n.axis === 'x' || n.axis === 'y') && typeof n.ratio === 'number' && Number.isFinite(n.ratio) &&
    n.ratio >= .18 && n.ratio <= .82 && validTree(n.a, seen, depth + 1) && validTree(n.b, seen, depth + 1);
}
function validList(v: unknown): v is PaneId[] { return Array.isArray(v) && v.every(isPane) && new Set(v).size === v.length; }
export function parseLayout(raw: string | null): Layout {
  try {
    const v = JSON.parse(raw ?? 'null');
    const seen = new Set<PaneId>();
    if (v?.version === 1 && MODES.includes(v.mode) && validList(v.hidden) && validList(v.collapsed) &&
        validTree(v.tree, seen) && seen.size === PANES.length) return v;
  } catch { /* Données locales invalides : retour sûr au défaut. */ }
  return preset('libre');
}
export function shown(layout: Layout, available: readonly PaneId[]): PaneId[] {
  const ids = available.filter(id => !layout.hidden.includes(id) && !layout.collapsed.includes(id));
  return ids.length ? ids : ['carte'];
}
export function reveal(layout: Layout, id: PaneId): Layout {
  return { ...layout, hidden: layout.hidden.filter(x => x !== id), collapsed: layout.collapsed.filter(x => x !== id) };
}
export function conceal(layout: Layout, id: PaneId, collapse = false): Layout {
  const next = reveal(layout, id);
  return { ...next, mode: 'personnalise', [collapse ? 'collapsed' : 'hidden']: [...next[collapse ? 'collapsed' : 'hidden'], id] };
}
function without(n: Tree, id: PaneId): Tree | null {
  if (typeof n === 'string') return n === id ? null : n;
  const a = without(n.a, id), b = without(n.b, id);
  return !a ? b : !b ? a : { ...n, a, b };
}
function insert(n: Tree, id: PaneId, target: PaneId, edge: Edge): Tree {
  if (typeof n === 'string') {
    if (n !== target) return n;
    const before = edge === 'left' || edge === 'top';
    return split(edge === 'left' || edge === 'right' ? 'x' : 'y', before ? .4 : .6, before ? id : n, before ? n : id);
  }
  return { ...n, a: insert(n.a, id, target, edge), b: insert(n.b, id, target, edge) };
}
export function dock(layout: Layout, id: PaneId, target: PaneId, edge: Edge): Layout {
  if (id === target) return layout;
  const rest = without(layout.tree, id);
  return rest ? { ...reveal(layout, id), mode: 'personnalise', tree: insert(rest, id, target, edge) } : layout;
}
export function resize(layout: Layout, path: string, value: number): Layout {
  if (!Number.isFinite(value)) return layout;
  const visit = (n: Tree, p: string): Tree => {
    if (typeof n === 'string') return n;
    if (!p) return { ...n, ratio: clampRatio(value) };
    return p[0] === 'a' ? { ...n, a: visit(n.a, p.slice(1)) } : { ...n, b: visit(n.b, p.slice(1)) };
  };
  return { ...layout, mode: 'personnalise', tree: visit(layout.tree, path) };
}
export function geometry(tree: Tree, visible: readonly PaneId[], size?: { width: number; height: number }) {
  const panes: Partial<Record<PaneId, Rect>> = {};
  const dividers: Divider[] = [];
  const has = (n: Tree): boolean => typeof n === 'string' ? visible.includes(n) : has(n.a) || has(n.b);
  // Bornes adaptatives : même six panneaux empilés conservent une zone de lecture.
  const count = Math.max(1, visible.length);
  const leaf = size && size.width > 0 && size.height > 0
    ? { w: Math.min(190 / size.width, 1 / count), h: Math.min(100 / size.height, 1 / count) }
    : { w: 0, h: 0 };
  const required = (n: Tree): { w: number; h: number } => {
    if (!has(n)) return { w: 0, h: 0 };
    if (typeof n === 'string') return leaf;
    const a = required(n.a), b = required(n.b);
    return n.axis === 'x' ? { w: a.w + b.w, h: Math.max(a.h, b.h) } : { w: Math.max(a.w, b.w), h: a.h + b.h };
  };
  const visit = (n: Tree, rect: Rect, path: string) => {
    if (typeof n === 'string') { if (visible.includes(n)) panes[n] = rect; return; }
    const a = has(n.a), b = has(n.b);
    if (!a && !b) return;
    if (!a || !b) { visit(a ? n.a : n.b, rect, path + (a ? 'a' : 'b')); return; }
    const { x, y, w, h } = rect;
    const ra = required(n.a), rb = required(n.b);
    const extent = n.axis === 'x' ? w : h;
    const minA = (n.axis === 'x' ? ra.w : ra.h) / extent;
    const minB = (n.axis === 'x' ? rb.w : rb.h) / extent;
    const lower = Math.max(.18, minA), upper = Math.min(.82, 1 - minB);
    const min = lower <= upper ? lower : minA;
    const max = lower <= upper ? upper : Math.max(minA, 1 - minB);
    const r = Math.min(max, Math.max(min, n.ratio));
    dividers.push({ path, axis: n.axis, ratio: r, min, max, rect });
    if (n.axis === 'x') {
      visit(n.a, { x, y, w: w * r, h }, path + 'a');
      visit(n.b, { x: x + w * r, y, w: w * (1 - r), h }, path + 'b');
    } else {
      visit(n.a, { x, y, w, h: h * r }, path + 'a');
      visit(n.b, { x, y: y + h * r, w, h: h * (1 - r) }, path + 'b');
    }
  };
  visit(tree, { x: 0, y: 0, w: 1, h: 1 }, '');
  return { panes, dividers };
}
