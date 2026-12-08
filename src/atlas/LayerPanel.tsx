import { useState } from 'react';
import type { MapLayer, Period } from '../../shared/schema';
import type { BasemapState, OverlayState } from '../map/atlasMap';
import type { CompareState } from './CompareView';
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
  onCompare: (c: CompareState) => void;
  basemapState: { state: BasemapState; active: string | null };
}) {
  const { layers, overlays, onOverlays } = props;
  const [info, setInfo] = useState<string | null>(null);
  const [cmp, setCmp] = useState({ before: 'cassini-bnf', after: 'ortho-ign' });
  const basemaps = layers.filter((l) => l.basemap);
  const rasters = layers.filter((l) => l.kind === 'raster');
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
      <section>
        <h2>Carte actuelle (référence)</h2>
        <div role="radiogroup" aria-label="Fond de carte">
          {basemaps.map((l) => (
            <div key={l.id} className="layer-row">
              <label>
                <input type="radio" name="basemap" checked={props.basemap === l.id} onChange={() => props.onBasemap(l.id)} />
                {l.title}
              </label>
              <InfoBtn l={l} />
              {info === l.id && <LayerMeta l={l} />}
            </div>
          ))}
        </div>
        {props.basemapState.state === 'offline' && <p className="warn">Aucun fond joignable : rendu hors ligne.</p>}
        {props.basemapState.state === 'fallback' && <p className="warn">Fond de secours actif (OpenStreetMap).</p>}
      </section>

      {props.time.mode !== 'tout' && (
        <section className="suggest">
          <h2>Cartes pour « {timeLabel(props.time, props.periods)} »</h2>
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
              Aucune carte d’époque n’existe pour cette période. La carte actuelle, le relief et les données archéologiques servent de référence.
            </p>
          )}
        </section>
      )}

      {GROUPS.map((g) => {
        const list = layers.filter((l) => l.group === g.id);
        if (!list.length) return null;
        return (
          <section key={g.id}>
            <h2>{g.title}</h2>
            {list.map((l) => {
              const o = overlays.find((x) => x.id === l.id);
              return (
                <div key={l.id} className="layer-row">
                  <label>
                    <input type="checkbox" checked={Boolean(o)} onChange={() => toggle(l)} />
                    {l.title}
                    {l.dateLabel && <small>{l.dateLabel}</small>}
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
            {g.id === 'relief' && (
              <label className="layer-row">
                <input type="checkbox" checked={props.terrain} onChange={(e) => props.onTerrain(e.target.checked)} /> Relief 3D (inclinaison)
              </label>
            )}
          </section>
        );
      })}

      <section>
        <h2>Comparer deux époques</h2>
        <p className="muted">Rideau avant/après entre deux cartes géoréférencées. La vue reste centrée au même endroit.</p>
        <div className="cmp-form">
          <label>
            Avant
            <select value={cmp.before} onChange={(e) => setCmp({ ...cmp, before: e.target.value })}>
              {rasters.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
          </label>
          <label>
            Après
            <select value={cmp.after} onChange={(e) => setCmp({ ...cmp, after: e.target.value })}>
              {rasters.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
          </label>
          <button
            className="primary"
            onClick={() => props.onCompare({ ...cmp, mode: 'swipe', label: 'Comparaison libre' })}
          >
            Lancer la comparaison
          </button>
        </div>
      </section>
      <p className="muted small">
        Tuiles servies en direct par l’IGN, OpenStreetMap, OpenHistoricalMap et AWS Open Data : aucune copie locale, aucun téléchargement massif.
      </p>
    </div>
  );
}
