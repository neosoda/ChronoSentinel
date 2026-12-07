import type { Content } from '../../types/content';

export type SearchKind = 'lieu' | 'scene' | 'poi' | 'histoire' | 'source' | 'periode';

export interface SearchResult {
  kind: SearchKind;
  id: string;
  titre: string;
  extrait: string;
  to: string;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function searchContent(
  content: Content,
  query: string,
  kinds: SearchKind[],
  periodeId?: string,
): SearchResult[] {
  const q = norm(query.trim());
  if (!q) return [];
  const terms = q.split(/\s+/);
  const match = (text: string) => {
    const t = norm(text);
    return terms.every((term) => t.includes(term));
  };
  const results: SearchResult[] = [];

  if (kinds.includes('lieu')) {
    for (const p of content.places) {
      if (periodeId && p.periodeId !== periodeId) continue;
      if (match(`${p.titre} ${p.sousTitre} ${p.description} ${p.locationStatus}`)) {
        results.push({ kind: 'lieu', id: p.id, titre: p.titre, extrait: p.sousTitre, to: `/lieu/${p.id}` });
      }
    }
  }
  if (kinds.includes('periode')) {
    for (const p of content.periods) {
      if (periodeId && p.id !== periodeId) continue;
      if (match(`${p.label} ${p.sousTitre} ${p.resume}`)) {
        results.push({ kind: 'periode', id: p.id, titre: p.label, extrait: p.sousTitre, to: `/atlas?periode=${p.id}` });
      }
    }
  }
  if (kinds.includes('scene')) {
    for (const s of content.scenes) {
      if (match(`${s.titre} ${s.legende} ${s.periode} ${s.alt}`)) {
        results.push({ kind: 'scene', id: s.id, titre: s.titre, extrait: s.legende, to: `/visite/${s.visitId}/${s.id}` });
      }
    }
  }
  if (kinds.includes('poi')) {
    for (const poi of content.pois) {
      if (match(`${poi.titre} ${poi.statut} ${poi.texte}`)) {
        results.push({ kind: 'poi', id: poi.id, titre: poi.titre, extrait: poi.statut, to: `/visite/saint-barthelemy-1350` });
      }
    }
  }
  if (kinds.includes('histoire')) {
    for (const st of content.stories) {
      if (periodeId) {
        const place = content.places.find((p) => p.id === st.placeId);
        if (place && place.periodeId !== periodeId && st.placeId !== 'champigneulles') continue;
      }
      if (match(`${st.titre} ${st.dateLabel} ${st.texte}`)) {
        results.push({ kind: 'histoire', id: st.id, titre: `${st.dateLabel} — ${st.titre}`, extrait: st.texte.slice(0, 160) + '…', to: `/histoires#${st.id}` });
      }
    }
  }
  if (kinds.includes('source')) {
    for (const src of content.sources) {
      if (match(`${src.id} ${src.title} ${src.access}`)) {
        results.push({ kind: 'source', id: src.id, titre: src.title, extrait: src.access.slice(0, 140), to: `/archives#${src.id}` });
      }
    }
  }
  return results;
}
