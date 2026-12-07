import { describe, expect, it } from 'vitest';
import { searchContent, type SearchKind } from '../src/features/search/filter';
import type { Content } from '../src/types/content';

const content = {
  periods: [
    { id: 'moyen-age', label: 'Moyen Âge', sousTitre: 'vers 940 – XIVe siècle', resume: 'Église attestée en 1130', statut: 'visite' as const, placeIds: ['saint-barthelemy'], timelineIds: ['T11'] },
  ],
  places: [
    {
      id: 'saint-barthelemy', titre: 'Saint-Barthélemy', sousTitre: 'Vallon de Bellefontaine', periodeId: 'moyen-age',
      description: 'Église attestée en octobre 1130 dans une édition diplomatique.',
      locationStatus: 'Secteur attesté', reperes: [], claimIds: [], sourceIds: [], visitIds: ['v1'], galerieIds: [], statut: 'visite' as const,
    },
  ],
  scenes: [
    { id: 's1', visitId: 'v1', ordre: 0, titre: 'Vue générale', image: '/media/x.webp', alt: 'vallon', legende: 'hameau', statut: 'reconstitution-hypothétique', periode: 'vers 1350', hotspots: [], sourceIds: [] },
  ],
  pois: [
    { id: 'poi1', titre: 'Le lieu de culte', statut: 'Mention attestée', texte: 'église vers 1130', claimIds: [], sourceIds: [] },
  ],
  visits: [],
  comparisons: [],
  gallery: [],
  stories: [
    { id: 'st1', dateLabel: 'Octobre 1130', titre: 'Église consacrée', type: 'evenement' as const, confidence: 'A' as const, placeId: 'saint-barthelemy', texte: 'TELMA 118146', claimIds: [], sourceIds: [] },
  ],
  timeline: [],
  claims: [],
  sources: [
    { id: 'R01', title: 'TELMA 118146', url: 'https://telma.irht.cnrs.fr/chartes/118146', access: 'acte octobre 1130' },
  ],
  reperesGeojson: null,
} as unknown as Content;

const ALL: SearchKind[] = ['lieu', 'periode', 'scene', 'poi', 'histoire', 'source'];

describe('searchContent', () => {
  it('trouve le lieu par mot-clé', () => {
    const r = searchContent(content, 'bellefontaine', ALL);
    expect(r.some((x) => x.kind === 'lieu' && x.id === 'saint-barthelemy')).toBe(true);
  });
  it('trouve la source TELMA', () => {
    const r = searchContent(content, 'telma', ALL);
    expect(r.some((x) => x.kind === 'source' && x.id === 'R01')).toBe(true);
  });
  it('respecte le filtre par type', () => {
    const r = searchContent(content, '1130', ['lieu']);
    expect(r.every((x) => x.kind === 'lieu')).toBe(true);
    expect(r.length).toBeGreaterThan(0);
  });
  it('respecte le filtre par période', () => {
    const r = searchContent(content, 'église', ALL, 'moyen-age');
    expect(r.length).toBeGreaterThan(0);
    const r2 = searchContent(content, 'église', ALL, 'prehistoire');
    expect(r2.filter((x) => x.kind === 'lieu').length).toBe(0);
  });
  it('requête vide = aucun résultat', () => {
    expect(searchContent(content, '   ', ALL)).toEqual([]);
  });
  it('normalise les accents', () => {
    const r = searchContent(content, 'eglise', ALL);
    expect(r.length).toBeGreaterThan(0);
  });
});
