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
      <p className="eyebrow">Exploration 3D indisponible</p>
      <p className="fine">
        Ce lieu est actuellement présenté en images. Aucune visite en 3D n'est disponible.
      </p>
    </div>
  );
}
