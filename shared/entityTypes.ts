/** Séparé du schéma : le client public l'utilise sans embarquer Zod. */
export const ENTITY_TYPES = [
  'places',
  'events',
  'people',
  'periods',
  'stories',
  'sources',
  'claims',
  'documents',
  'media',
  'reconstructions',
  'mapLayers',
  'researchNotes',
  'relationships',
] as const;
