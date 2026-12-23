import { useEffect, useState } from 'react';

/**
 * Routage minimal sans dépendance : History API + événement popstate.
 * Chaque perspective (carte, époques, lieux, archives) a une URL partageable.
 */
let previous: string | null = null;
/** Page interne précédente (pour proposer « Retour à la carte » plutôt qu'un retour aveugle). */
export const previousPath = () => previous;

export function navigate(path: string, opts: { replace?: boolean; keepScroll?: boolean } = {}) {
  if (!opts.replace) previous = window.location.pathname + window.location.search;
  if (opts.replace) window.history.replaceState(null, '', path);
  else window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  if (!opts.keepScroll) window.scrollTo?.({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
}

/** Lien interne sans rechargement (clic molette et Ctrl+clic conservés). */
export function linkProps(path: string, onNavigate?: () => void) {
  return {
    href: path,
    onClick: (e: React.MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      onNavigate?.();
      navigate(path);
    },
  };
}

/** Un lien mal encodé ne doit pas provoquer une erreur de rendu globale. */
export function decodePathSegments(path: string): string[] | null {
  try {
    return path.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return null;
  }
}

export interface Location {
  path: string;
  search: string;
}

export function useLocation(): Location {
  const read = () => ({ path: window.location.pathname, search: window.location.search });
  const [loc, setLoc] = useState<Location>(read);
  useEffect(() => {
    const on = () => setLoc(read());
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  return loc;
}

/** Chemins des perspectives. */
export const paths = {
  home: '/',
  map: (q?: Record<string, string | undefined>) => {
    const s = new URLSearchParams(Object.entries(q ?? {}).filter(([, v]) => v) as [string, string][]).toString();
    return s ? `/explorer?${s}` : '/explorer';
  },
  periods: '/epoques',
  period: (id: string) => `/epoques/${encodeURIComponent(id)}`,
  places: '/lieux',
  place: (id: string) => `/lieux/${encodeURIComponent(id)}`,
  archives: (section?: string) => (section ? `/archives/${section}` : '/archives'),
};
