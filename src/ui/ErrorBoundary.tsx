import { Component, type ReactNode } from 'react';

/** Dernier filet : une erreur de rendu affiche un message et un bouton, jamais une page vide. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="state-error wrap" role="alert">
        <h1>Cette page n’a pas pu s’afficher</h1>
        <p>Vous pouvez réessayer ou revenir à l’accueil.</p>
        <p><a className="btn" href="/">Retour à l’accueil</a> <button className="btn" onClick={() => window.location.reload()}>Réessayer</button></p>
      </div>
    );
  }
}
