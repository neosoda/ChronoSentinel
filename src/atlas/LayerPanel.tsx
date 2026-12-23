import { useState } from 'react';
import { linkProps, paths } from '../app/router';
import type { MapLayer, Period } from '../../shared/schema';
import type { BasemapState, OverlayState } from '../map/atlasMap';
import { layersForWindow, timeLabel, type TimeState } from './time';

const GROUPS: { id: MapLayer['group']; title: string }[] = [
  { id: 'historique', title: 'Cartes et photographies anciennes' },
  { id: 'relief', title: 'Relief et LiDAR' },
  { id: 'cadastre', title: 'Cadastre et toponymie' },
  { id: 'restitution', title: 'Restitutions (hypothèses)' },
  { id: 'donnees', title: 'Données' },
];

export function LayerMeta({ l }: { l: MapLayer }) {
  return (
    <dl className="meta">
      <dt>Date</dt>
      <dd>{l.dateLabel || 'Non précisée'}</dd>
      <dt>Source</dt>
      <dd>{l.provider}</dd>
      <dt>Crédit</dt>
      <dd>{l.attribution}</dd>
      <dt>Licence</dt>
      <dd>{l.licenceUrl ? <a href={l.licenceUrl} target="_blank" rel="noreferrer">{l.licence}</a> : l.licence}</dd>
      {l.precision && (<><dt>Précision</dt><dd>{l.precision}</dd></>)}
      {l.coverage && (<><dt>Couverture</dt><dd>{l.coverage}</dd></>)}
      {l.verification && (<><dt>Vérification</dt><dd>{l.verification}</dd></>)}
      {l.isRestitution && (<><dt>Nature</dt><dd>Restitution hypothétique, pas un document d’époque.</dd></>)}
    </dl>
  );
}

export function LayerPanel(props: {
  layers: MapLayer[];
  periods: Period[];
  time: TimeState;
  basemap: string;
  onBasemap: (id: string) => void;
  overlays: OverlayState[];
  onOverlays: (o: OverlayState[]) => void;
  terrain: boolean;
  onTerrain: (b: boolean) => void;
  basemapState: { state: BasemapState; active: string | null };
  rasterOnly?: boolean;
  hasNaudin?: boolean;
}) {
  const { overlays, onOverlays } = props;
  const layers = props.rasterOnly ? props.layers.filter((l) => l.kind === 'raster' && !l.pmtilesUrl) : props.layers;
  const [info, setInfo] = useState<string | null>(null);
  const basemaps = layers.filter((l) => l.basemap);
  const suggested = layersForWindow(layers, props.time, props.periods);
  const isOn = (id: string) => overlays.some((o) => o.id === id);
  const toggle = (l: MapLayer) =>
    onOverlays(isOn(l.id) ? overlays.filter((o) => o.id !== l.id) : [...overlays, { id: l.id, opacity: l.defaultOpacity }]);
  const setOpacity = (id: string, opacity: number) => onOverlays(overlays.map((o) => (o.id === id ? { ...o, opacity } : o)));

  const InfoBtn = ({ l }: { l: MapLayer }) => (
    <button className="info-btn" aria-expanded={info === l.id} aria-label={`Informations sur ${l.title}`} onClick={() => setInfo(info === l.id ? null : l.id)}>
      i
    </button>
  );

  return (
    <div className="layers">
      {props.time.mode !== 'tout' && (
        <section className="suggest">
          <h2>Cartes de l’époque « {timeLabel(props.time, props.periods)} »</h2>
          {suggested.length ? (
            <ul>
              {suggested.map((l) => (
                <li key={l.id}>
                  <button className={isOn(l.id) ? 'chip on' : 'chip'} aria-pressed={isOn(l.id)} onClick={() => toggle(l)}>
                    {l.title} <small>{l.dateLabel}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">
              Pour cette époque, explorez les lieux sur la carte actuelle.
            </p>
          )}
        </section>
      )}

      <section>
        <h2>Fond de carte actuel</h2>
        <div role="radiogroup" aria-label="Fond de carte" className="basemaps">
          {basemaps.map((l) => (
            <label key={l.id} className={props.basemap === l.id ? 'bm on' : 'bm'}>
              <input type="radio" name="basemap" checked={props.basemap === l.id} onChange={() => props.onBasemap(l.id)} />
              {l.title}
            </label>
          ))}
        </div>
        {props.basemapState.state === 'offline' && <p className="warn">Carte temporairement indisponible.</p>}
        {props.basemapState.state === 'fallback' && <p className="warn">Autre fond IGN affiché.</p>}
      </section>

      {props.hasNaudin && <section>
        <h2>Cartes des Naudin (XVIIIe siècle)</h2>
        <p>Trois cartes anciennes pour découvrir Champigneulles et ses environs avant Cassini.</p>
        <a className="btn btn-quiet" {...linkProps(paths.archives('naudin'))}>Explorer les cartes des Naudin</a>
      </section>}

      {GROUPS.map((g) => {
        const list = layers.filter((l) => l.group === g.id);
        if (!list.length) return null;
        return (
          <details key={g.id} open={g.id === 'historique' || list.some((l) => isOn(l.id)) || (g.id === 'relief' && props.terrain)}>
            <summary>
              <h2>{g.title}</h2>
              <small>{list.filter((l) => isOn(l.id)).length || ''}</small>
            </summary>
            {list.map((l) => {
              const o = overlays.find((x) => x.id === l.id);
              return (
                <div key={l.id} className="layer-row">
                  <label>
                    <input type="checkbox" checked={Boolean(o)} onChange={() => toggle(l)} />
                    <span>{l.title}{l.dateLabel && <small>{l.dateLabel}</small>}</span>
                  </label>
                  <InfoBtn l={l} />
                  {o && l.kind !== 'raster-dem' && (
                    <label className="opacity">
                      <span>Opacité {Math.round(o.opacity * 100)} %</span>
                      <input type="range" min={0} max={1} step={0.05} value={o.opacity} onChange={(e) => setOpacity(l.id, Number(e.target.value))} aria-label={`Opacité de ${l.title}`} />
                    </label>
                  )}
                  {info === l.id && <LayerMeta l={l} />}
                </div>
              );
            })}
            {g.id === 'relief' && !props.rasterOnly && (
              <label className="layer-row">
                <input type="checkbox" checked={props.terrain} onChange={(e) => props.onTerrain(e.target.checked)} /> Relief 3D (inclinaison)
              </label>
            )}
          </details>
        );
      })}
    </div>
  );
}
