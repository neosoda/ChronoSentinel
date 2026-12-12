import { useEffect, useState } from 'react';

/**
 * Époque active, partagée entre les perspectives (accueil, carte, époques).
 * Conservée pour la session : revenir à la carte depuis une fiche garde l'époque.
 */
const KEY = 'chronosentinel.periode';
const EVT = 'chronosentinel:periode';

export function getActivePeriod(): string | null {
  try { return sessionStorage.getItem(KEY); } catch { return null; }
}

export function setActivePeriod(id: string | null) {
  try {
    if (id) sessionStorage.setItem(KEY, id);
    else sessionStorage.removeItem(KEY);
  } catch { /* stockage indisponible : contexte non conservé */ }
  window.dispatchEvent(new Event(EVT));
}

export function useActivePeriod(): string | null {
  const [id, setId] = useState(getActivePeriod);
  useEffect(() => {
    const on = () => setId(getActivePeriod());
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  return id;
}
