import { getScene3DRenderer, type Scene3DProps } from './registry';

/**
 * Emplacement réservé aux futures expériences 3D (V5).
 * Tant qu'aucun rendu Three.js n'est enregistré et validé (décision explicite
 * requise, prototype convaincant), affiche un état explicite avec l'illustration
 * 2D en repli — jamais de faux rendu 3D.
 */
export default function Scene3DPlaceholder({ sceneId, fallbackImage, alt }: Scene3DProps) {
  const Renderer = getScene3DRenderer();
  if (Renderer) return <Renderer sceneId={sceneId} fallbackImage={fallbackImage} alt={alt} />;
  return (
    <div className="scene3d-placeholder" role="note">
      <p className="eyebrow">Expérience 3D — à venir (V5)</p>
      <p className="fine">
        L'exploration 3D n'est pas engagée : elle requiert un prototype photoréaliste validé et une décision
        explicite (docs/ROADMAP.md, CS-013). Le composant est prêt : un rendu Three.js s'y enregistrera via
        <code> src/features/scene3d/registry.ts</code> sans modifier cette page. En attendant, la scène reste
        illustrée en 2D ci-dessus.
      </p>
    </div>
  );
}
