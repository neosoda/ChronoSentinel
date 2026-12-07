// Registre des rendus 3D (V5, facultative — docs/ROADMAP.md CS-013).
// Aucun moteur 3D n'est embarqué en V1–V4. Pour une future expérience Three.js :
//   1. déposer src/features/scene3d/ThreeSceneRenderer.tsx (props ci-dessous) ;
//   2. l'enregistrer ici via registerScene3DRenderer('three', composant) ;
//   3. publier une scène avec `scene3d: true` dans data/scenes.json.
// Scene3DPlaceholder affiche sinon un état explicite, sans simuler la 3D.
import type { ComponentType } from 'react';

export interface Scene3DProps {
  sceneId: string;
  fallbackImage: string;
  alt: string;
}

const renderers = new Map<string, ComponentType<Scene3DProps>>();

export function registerScene3DRenderer(name: string, component: ComponentType<Scene3DProps>): void {
  renderers.set(name, component);
}

export function getScene3DRenderer(): ComponentType<Scene3DProps> | null {
  return renderers.get('three') ?? null;
}
