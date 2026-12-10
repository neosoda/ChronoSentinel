import { describe, expect, it } from 'vitest';
import { PANES, MODES, preset, parseLayout, shown, conceal, reveal, dock, resize, geometry } from '../../src/atlas/workspaceLayout';

describe('disposition de l’atlas', () => {
  it('chaque mode possède un arbre complet et des rectangles sans recouvrement', () => {
    for (const mode of MODES) {
      const layout = preset(mode);
      expect(parseLayout(JSON.stringify(layout))).toEqual(layout);
      const visible = shown(layout, PANES);
      const { panes, dividers } = geometry(layout.tree, visible);
      expect(Object.keys(panes).sort()).toEqual([...visible].sort());
      const rects = Object.values(panes);
      expect(rects.reduce((sum, r) => sum + r.w * r.h, 0)).toBeCloseTo(1);
      for (const [i, a] of rects.entries()) {
        expect(a.w).toBeGreaterThan(0); expect(a.h).toBeGreaterThan(0);
        for (const b of rects.slice(i + 1)) {
          const overlap = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const height = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          expect(overlap <= 1e-8 || height <= 1e-8).toBe(true);
        }
      }
      expect(dividers).toHaveLength(visible.length - 1);
    }
  });
  it('lecture : une fiche majoritaire et carte secondaire', () => {
    const l = preset('lecture');
    const { panes } = geometry(l.tree, shown(l, PANES));
    expect(panes.fiche!.w).toBeGreaterThan(panes.carte!.w);
  });
  it('ancrage aux quatre bords sans perdre de panneau, même après sauvegarde', () => {
    for (const edge of ['left', 'right', 'top', 'bottom'] as const) {
      const l = dock(preset('libre'), 'images', 'carte', edge);
      expect(parseLayout(JSON.stringify(l))).toEqual(l);
      const { panes } = geometry(l.tree, PANES);
      expect(Object.keys(panes)).toHaveLength(PANES.length);
      const img = panes.images!, map = panes.carte!;
      expect(edge === 'left' ? img.x < map.x : edge === 'right' ? img.x > map.x : edge === 'top' ? img.y < map.y : img.y > map.y).toBe(true);
    }
  });
  it('réduction, masquage, restauration et repli sûr', () => {
    const l = conceal(preset('libre'), 'fiche', true);
    expect(l.collapsed).toContain('fiche');
    expect(shown(l, PANES)).not.toContain('fiche');
    expect(shown(reveal(l, 'fiche'), PANES)).toContain('fiche');
    expect(shown(preset('immersion'), ['carte', 'frise', 'outils'])).toEqual(['carte']);
  });
  it('les subdivisions imbriquées restent dimensionnées pour la fenêtre', () => {
    let l = preset('libre');
    for (const id of PANES.filter(id => id !== 'carte')) l = dock(l, id, 'carte', 'left');
    for (const d of geometry(l.tree, PANES).dividers) l = resize(l, d.path, .82);
    for (const r of Object.values(geometry(l.tree, PANES, { width: 1366, height: 650 }).panes)) {
      expect(r.w * 1366).toBeGreaterThanOrEqual(189.99);
      expect(r.h * 650).toBeGreaterThanOrEqual(99.99);
    }
  });
  it('redimensionnement borné et préférences corrompues rejetées', () => {
    const l = resize(preset('libre'), '', 100);
    expect(typeof l.tree !== 'string' && l.tree.ratio).toBe(.82);
    expect(resize(l, '', NaN)).toEqual(l);
    for (const invalid of ['{', 'null', JSON.stringify({ ...l, tree: 'carte' }), JSON.stringify({ ...l, hidden: ['inconnu'] })])
      expect(parseLayout(invalid)).toEqual(preset('libre'));
  });
});
