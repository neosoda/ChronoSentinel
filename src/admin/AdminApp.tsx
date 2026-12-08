import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CERTAINTIES,
  EDITORIAL_STATUSES,
  ENTITY_TYPES,
  GEO_PRECISIONS,
  PLACE_CATEGORIES,
  SENSITIVITIES,
  type Corpus,
  type EntityType,
  type Geometry,
} from '../../shared/schema';
import { CATEGORY_LABELS, CERTAINTY_LABELS, PRECISION_LABELS, STATUS_LABELS } from '../../shared/logic';
import { api, ApiError, type HistoryEntry, type ImportReport } from '../api';
import { navigate } from '../App';
import { GeometryEditor } from './GeometryEditor';
import '../admin.css';

const TYPE_LABELS: Record<EntityType, string> = {
  places: 'Lieux',
  events: 'Événements',
  people: 'Personnages',
  periods: 'Périodes',
  stories: 'Récits',
  sources: 'Sources',
  claims: 'Affirmations',
  documents: 'Documents',
  media: 'Médias',
  reconstructions: 'Reconstitutions',
  mapLayers: 'Couches cartographiques',
  researchNotes: 'Notes de recherche (privées)',
  relationships: 'Relations',
};

const TEMPLATES: Partial<Record<EntityType, Record<string, unknown>>> = {
  places: { name: 'Nouveau lieu', category: 'repere_contemporain', certainty: 'inconnu' },
  events: { title: 'Nouvel événement', date: { start: null, end: null, label: '', certainty: 'inconnu' }, certainty: 'inconnu' },
  people: { name: 'Nouveau personnage' },
  stories: { title: 'Nouveau récit', kind: 'note_recherche', body: '', certainty: 'inconnu' },
  sources: { title: 'Nouvelle source', url: null, kind: 'autre' },
  claims: { statement: '', confidence: 'E', certainty: 'inconnu' },
  documents: { title: 'Nouveau document', kind: 'pdf' },
  media: { kind: 'photo_contemporaine', title: 'Nouveau média', url: '', alt: '', licence: '' },
  reconstructions: { title: 'Nouvelle reconstitution', kind: 'illustration', periodLabel: '', aiGenerated: true },
  mapLayers: { title: 'Nouvelle couche', group: 'historique', kind: 'raster', tiles: [], provider: '', attribution: '', licence: '' },
  researchNotes: { title: 'Nouvelle note', folder: 'Général', body: '' },
  relationships: { from: { type: 'place', id: '' }, to: { type: 'place', id: '' }, kind: 'lie_a' },
};

type Entity = Record<string, unknown> & { id: string; status?: string };
type View = { kind: 'list'; type: EntityType } | { kind: 'io' } | { kind: 'history' } | { kind: 'checks' };

const labelOf = (e: Entity) => String(e.name ?? e.title ?? e.statement ?? e.id).slice(0, 120);

function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    const b = e.body as { issues?: { path?: (string | number)[]; message: string; entity?: string }[]; details?: string[] } | null;
    const issues = b?.issues?.map((i) => `${i.entity ?? (i.path ?? []).join('.')} : ${i.message}`) ?? b?.details ?? [];
    return [e.message, ...issues].join('\n');
  }
  return String(e);
}

export default function AdminApp() {
  const [session, setSession] = useState<{ authenticated: boolean; enabled: boolean } | null>(null);
  useEffect(() => {
    api.session().then(setSession).catch(() => setSession({ authenticated: false, enabled: false }));
  }, []);
  if (!session) return <p className="loading">Vérification de la session…</p>;
  if (!session.authenticated) return <Login enabled={session.enabled} onDone={() => setSession({ ...session, authenticated: true })} />;
  return <Admin onLogout={() => setSession({ ...session, authenticated: false })} />;
}

function Login({ enabled, onDone }: { enabled: boolean; onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <main className="login">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setErr(null);
          try {
            await api.login(pw);
            onDone();
          } catch (x) {
            setErr(errorText(x));
          }
        }}
      >
        <h1>Administration ChronoSentinel</h1>
        {!enabled && <p className="warn">Administration désactivée : définissez ADMIN_PASSWORD_HASH sur le serveur.</p>}
        <label>
          Mot de passe
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
        </label>
        <button className="primary" type="submit" disabled={!enabled}>Se connecter</button>
        {err && <p role="alert" className="error">{err}</p>}
        <p className="muted small">Espace privé. Cinq tentatives par minute au maximum.</p>
        <p><a href="/explorer" onClick={(e) => { e.preventDefault(); navigate('/explorer'); }}>Retour à l’atlas</a></p>
      </form>
    </main>
  );
}

function Admin({ onLogout }: { onLogout: () => void }) {
  const [corpus, setCorpus] = useState<Corpus | null>(null);
  const [commune, setCommune] = useState<GeoJSON.FeatureCollection | null>(null);
  const [view, setView] = useState<View>({ kind: 'list', type: 'places' });
  const [editing, setEditing] = useState<{ type: EntityType; entity: Entity; isNew: boolean } | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const reload = useCallback(async () => {
    try {
      setCorpus(await api.corpus());
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onLogout();
      else setMsg({ kind: 'error', text: errorText(e) });
    }
  }, [onLogout]);
  useEffect(() => {
    reload();
    fetch('/geo/commune-54115.geojson').then((r) => r.json()).then(setCommune).catch(() => null);
  }, [reload]);

  if (!corpus) return <p className="loading">Chargement du corpus…</p>;

  return (
    <div className="admin">
      <header className="admin-top">
        <strong>ChronoSentinel · Administration</strong>
        <span className="muted small">Espace privé : brouillons, notes et données sensibles ne sont jamais diffusés au public.</span>
        <nav>
          <a href="/explorer" onClick={(e) => { e.preventDefault(); navigate('/explorer'); }}>Voir l’atlas public</a>
          <button onClick={async () => { await api.logout(); onLogout(); }}>Se déconnecter</button>
        </nav>
      </header>
      <aside className="admin-nav">
        <h2>Contenus</h2>
        <ul>
          {ENTITY_TYPES.map((t) => (
            <li key={t}>
              <button className={view.kind === 'list' && view.type === t ? 'on' : ''} onClick={() => { setView({ kind: 'list', type: t }); setEditing(null); }}>
                {TYPE_LABELS[t]} <small>{(corpus[t] as unknown[]).length}</small>
              </button>
            </li>
          ))}
        </ul>
        <h2>Outils</h2>
        <ul>
          <li><button className={view.kind === 'io' ? 'on' : ''} onClick={() => { setView({ kind: 'io' }); setEditing(null); }}>Import et export</button></li>
          <li><button className={view.kind === 'checks' ? 'on' : ''} onClick={() => { setView({ kind: 'checks' }); setEditing(null); }}>Contrôles d’intégrité</button></li>
          <li><button className={view.kind === 'history' ? 'on' : ''} onClick={() => { setView({ kind: 'history' }); setEditing(null); }}>Historique des modifications</button></li>
        </ul>
      </aside>
      <main className="admin-main">
        {msg && (
          <div className={`flash ${msg.kind}`} role={msg.kind === 'error' ? 'alert' : 'status'}>
            <pre>{msg.text}</pre>
            <button onClick={() => setMsg(null)} aria-label="Fermer le message">×</button>
          </div>
        )}
        {view.kind === 'list' && !editing && (
          <EntityList
            type={view.type}
            corpus={corpus}
            onEdit={(entity) => setEditing({ type: view.type, entity: structuredClone(entity), isNew: false })}
            onNew={() => setEditing({ type: view.type, entity: { id: '', status: 'brouillon', ...structuredClone(TEMPLATES[view.type] ?? {}) } as Entity, isNew: true })}
          />
        )}
        {editing && (
          <Editor
            key={`${editing.type}/${editing.entity.id}`}
            {...editing}
            corpus={corpus}
            commune={commune}
            onCancel={() => setEditing(null)}
            onSaved={async (text, next) => {
              setMsg({ kind: 'ok', text });
              await reload();
              setEditing(next ? { ...editing, entity: next, isNew: false } : null);
            }}
            onError={(text) => setMsg({ kind: 'error', text })}
          />
        )}
        {view.kind === 'io' && <ImportExport onDone={(t) => { setMsg({ kind: 'ok', text: t }); reload(); }} onError={(t) => setMsg({ kind: 'error', text: t })} />}
        {view.kind === 'checks' && <Checks />}
        {view.kind === 'history' && <History />}
      </main>
    </div>
  );
}

function EntityList({ type, corpus, onEdit, onNew }: { type: EntityType; corpus: Corpus; onEdit: (e: Entity) => void; onNew: () => void }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const list = (corpus[type] as unknown as Entity[]).filter(
    (e) => (!status || e.status === status) && (!q || `${e.id} ${labelOf(e)}`.toLowerCase().includes(q.toLowerCase())),
  );
  const folders = type === 'researchNotes' ? [...new Set(list.map((e) => String(e.folder ?? 'Général')))] : [''];
  return (
    <section>
      <div className="list-head">
        <h1>{TYPE_LABELS[type]}</h1>
        {type !== 'periods' && <button className="primary" onClick={onNew}>Créer</button>}
      </div>
      <div className="filters">
        <input type="search" placeholder="Filtrer…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filtrer la liste" />
        {type !== 'periods' && (
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrer par statut">
            <option value="">Tous les statuts</option>
            {EDITORIAL_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
        )}
      </div>
      {folders.map((f) => (
        <div key={f}>
          {f && <h2 className="folder">Dossier : {f}</h2>}
          <table className="table">
            <thead>
              <tr><th>Élément</th><th>Identifiant</th>{type !== 'periods' && <th>Statut</th>}<th>Modifié</th></tr>
            </thead>
            <tbody>
              {list.filter((e) => !f || String(e.folder ?? 'Général') === f).map((e) => (
                <tr key={e.id}>
                  <td><button className="link" onClick={() => onEdit(e)}>{labelOf(e)}</button></td>
                  <td><code>{e.id}</code></td>
                  {type !== 'periods' && <td><span className={`status st-${e.status}`}>{STATUS_LABELS[e.status ?? ''] ?? e.status}</span></td>}
                  <td className="small muted">{String(e.updatedAt ?? '').slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      {list.length === 0 && <p className="muted">Aucun élément.</p>}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function Editor({ type, entity, isNew, corpus, commune, onCancel, onSaved, onError }: {
  type: EntityType;
  entity: Entity;
  isNew: boolean;
  corpus: Corpus;
  commune: GeoJSON.FeatureCollection | null;
  onCancel: () => void;
  onSaved: (msg: string, next?: Entity) => void;
  onError: (msg: string) => void;
}) {
  const [draft, setDraft] = useState<Entity>(entity);
  const [json, setJson] = useState(() => JSON.stringify(entity, null, 2));
  const [jsonErr, setJsonErr] = useState<string | null>(null);
  const [hist, setHist] = useState<HistoryEntry[] | null>(null);
  const [busy, setBusy] = useState(false);
  const set = useCallback((k: string, v: unknown) => {
    setDraft((d) => {
      const next = { ...d, [k]: v };
      setJson(JSON.stringify(next, null, 2));
      return next;
    });
  }, []);
  const setGeometry = useCallback((g: Geometry | null) => set('geometry', g), [set]);

  const save = async () => {
    setBusy(true);
    try {
      const payload = { ...draft };
      if (isNew && !payload.id) delete (payload as Partial<Entity>).id;
      const saved = isNew ? await api.create(type, payload) : await api.update(type, entity.id, payload);
      onSaved(`Enregistré : ${type}/${saved.id}`, saved as Entity);
    } catch (e) {
      onError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const setStatus = async (s: string) => {
    try {
      await api.setStatus(type, entity.id, s);
      onSaved(`Statut de ${entity.id} : ${STATUS_LABELS[s]}`, { ...draft, status: s });
    } catch (e) {
      onError(errorText(e));
    }
  };
  const remove = async () => {
    if (!window.confirm(`Supprimer définitivement ${entity.id} ? L’historique conserve une copie.`)) return;
    try {
      await api.remove(type, entity.id);
      onSaved(`Supprimé : ${type}/${entity.id}`);
    } catch (e) {
      onError(errorText(e));
    }
  };

  const text = (k: string, label: string, rows = 0) =>
    k in draft || TEMPLATES[type]?.[k] !== undefined ? (
      <Field label={label}>
        {rows ? (
          <textarea rows={rows} value={String(draft[k] ?? '')} onChange={(e) => set(k, e.target.value)} />
        ) : (
          <input type="text" value={String(draft[k] ?? '')} onChange={(e) => set(k, e.target.value)} />
        )}
      </Field>
    ) : null;
  const loc = (draft.location as { precision: string; certainty: string; method: string; sourceIds: string[] }) ?? { precision: 'inconnue', certainty: 'inconnu', method: '', sourceIds: [] };

  const workflow = EDITORIAL_STATUSES;
  return (
    <section className="editor">
      <div className="list-head">
        <h1>{isNew ? 'Nouvel élément' : labelOf(entity)} <small className="muted">{TYPE_LABELS[type]}</small></h1>
        <button onClick={onCancel}>Retour à la liste</button>
      </div>

      {!isNew && type !== 'periods' && (
        <div className="workflow" role="group" aria-label="Statut éditorial">
          {workflow.map((s) => (
            <button key={s} aria-pressed={draft.status === s} onClick={() => setStatus(s)} disabled={draft.status === s}>
              {STATUS_LABELS[s]}
            </button>
          ))}
          <p className="small muted">Seul un élément « Validé » peut être publié. Les reconstitutions et images IA exigent une revue humaine avant validation.</p>
        </div>
      )}

      <div className="form-grid">
        {isNew && (
          <Field label="Identifiant (facultatif, minuscules et tirets)">
            <input type="text" value={draft.id} onChange={(e) => set('id', e.target.value)} pattern="[a-z0-9][a-z0-9-]*" />
          </Field>
        )}
        {text('name', 'Nom')}
        {text('title', 'Titre')}
        {text('statement', 'Affirmation', 3)}
        {type === 'places' && (
          <>
            <Field label="Catégorie">
              <select value={String(draft.category)} onChange={(e) => set('category', e.target.value)}>
                {PLACE_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
            </Field>
            <Field label="Historicité">
              <select value={String(draft.certainty ?? 'inconnu')} onChange={(e) => set('certainty', e.target.value)}>
                {CERTAINTIES.map((c) => <option key={c} value={c}>{CERTAINTY_LABELS[c]}</option>)}
              </select>
            </Field>
            <Field label="Précision de localisation">
              <select value={loc.precision} onChange={(e) => set('location', { ...loc, precision: e.target.value })}>
                {GEO_PRECISIONS.map((c) => <option key={c} value={c}>{PRECISION_LABELS[c]}</option>)}
              </select>
            </Field>
            <Field label="Certitude de l’emplacement">
              <select value={loc.certainty} onChange={(e) => set('location', { ...loc, certainty: e.target.value })}>
                {CERTAINTIES.map((c) => <option key={c} value={c}>{CERTAINTY_LABELS[c]}</option>)}
              </select>
            </Field>
            <Field label="Diffusion de la localisation">
              <select value={String(draft.sensitivity ?? 'public')} onChange={(e) => set('sensitivity', e.target.value)}>
                {SENSITIVITIES.map((c) => <option key={c} value={c}>{c === 'public' ? 'Publique' : c === 'generalise' ? 'Généralisée (zone publique)' : 'Masquée'}</option>)}
              </select>
            </Field>
            <Field label="Méthode de localisation">
              <textarea rows={2} value={loc.method} onChange={(e) => set('location', { ...loc, method: e.target.value })} />
            </Field>
          </>
        )}
        {text('summary', 'Résumé public', 3)}
        {text('history', 'Histoire', 8)}
        {text('body', 'Texte', 8)}
        {text('folder', 'Dossier de recherche')}
        {text('caption', 'Légende', 2)}
        {text('alt', 'Texte alternatif')}
        {text('licence', 'Licence')}
        {text('author', 'Auteur')}
        {text('dateLabel', 'Date (libellé, vide si inconnue)')}
        {(type === 'media' || type === 'documents') && (
          <Field label="Fichier (JPEG, PNG, WebP ou PDF, 20 Mo max)">
            <div className="upload">
              <input type="text" value={String(draft.url ?? '')} onChange={(e) => set('url', e.target.value || null)} placeholder="https://… ou /media/uploads/…" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const r = await api.upload(f);
                    set('url', r.url);
                  } catch (x) {
                    onError(errorText(x));
                  }
                }}
                aria-label="Téléverser un fichier"
              />
            </div>
          </Field>
        )}
        <Field label="Notes privées (jamais publiées)">
          <textarea rows={3} value={String(draft.privateNotes ?? '')} onChange={(e) => set('privateNotes', e.target.value)} />
        </Field>
      </div>

      {type === 'places' && (
        <div className="geo-block">
          <h2>Géométrie</h2>
          <GeometryEditor value={(draft.geometry as Geometry | null) ?? null} onChange={setGeometry} layers={corpus.mapLayers} commune={commune} />
          {draft.sensitivity === 'generalise' && (
            <p className="warn small">Localisation généralisée : le public ne voit que « publicGeometry » (à définir dans le JSON avancé).</p>
          )}
        </div>
      )}

      <details className="json">
        <summary>Édition avancée (JSON complet : dates, références, comparaisons…)</summary>
        <textarea
          rows={18}
          spellCheck={false}
          value={json}
          onChange={(e) => setJson(e.target.value)}
          onBlur={() => {
            try {
              setDraft(JSON.parse(json));
              setJsonErr(null);
            } catch (e) {
              setJsonErr(String(e));
            }
          }}
          aria-label="JSON de l’élément"
        />
        {jsonErr && <p className="error">{jsonErr}</p>}
      </details>

      <div className="actions">
        <button className="primary" onClick={save} disabled={busy || Boolean(jsonErr)}>{isNew ? 'Créer' : 'Enregistrer'}</button>
        <button onClick={onCancel}>Annuler</button>
        {!isNew && type !== 'periods' && <button className="danger" onClick={remove}>Supprimer</button>}
        {!isNew && <button onClick={async () => setHist(await api.history({ type, id: entity.id }))}>Historique de l’élément</button>}
      </div>
      {hist && <HistoryTable entries={hist} />}
    </section>
  );
}

function HistoryTable({ entries }: { entries: HistoryEntry[] }) {
  if (!entries.length) return <p className="muted">Aucune modification enregistrée.</p>;
  return (
    <table className="table">
      <thead><tr><th>Date</th><th>Action</th><th>Élément</th><th>Détail</th></tr></thead>
      <tbody>
        {entries.map((h, i) => (
          <tr key={i}>
            <td className="small">{new Date(h.at).toLocaleString('fr-FR')}</td>
            <td>{h.action}</td>
            <td><code>{h.type ? `${h.type}/${h.id}` : '—'}</code></td>
            <td className="small">{h.summary}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function History() {
  const [list, setList] = useState<HistoryEntry[] | null>(null);
  useEffect(() => {
    api.history({ limit: 200 }).then(setList);
  }, []);
  return (
    <section>
      <h1>Historique des modifications</h1>
      <p className="muted small">Journal en ajout seul (history.jsonl) : chaque modification conserve l’état avant et après.</p>
      {list ? <HistoryTable entries={list} /> : <p>Chargement…</p>}
    </section>
  );
}

function Checks() {
  const [issues, setIssues] = useState<{ level: string; entity: string; message: string }[] | null>(null);
  useEffect(() => {
    api.integrity().then(setIssues);
  }, []);
  return (
    <section>
      <h1>Contrôles d’intégrité</h1>
      {!issues ? <p>Analyse…</p> : issues.length === 0 ? <p>Aucun problème détecté : références, comparaisons et médias IA sont cohérents.</p> : (
        <ul>{issues.map((i, n) => <li key={n} className={i.level}><strong>{i.level === 'error' ? 'Erreur' : 'Avertissement'}</strong> {i.entity} : {i.message}</li>)}</ul>
      )}
    </section>
  );
}

function ImportExport({ onDone, onError }: { onDone: (t: string) => void; onError: (t: string) => void }) {
  const [payload, setPayload] = useState<{ format: 'corpus' | 'geojson'; data: unknown; name: string } | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [report, setReport] = useState<ImportReport | null>(null);
  const summary = useMemo(() => {
    if (!report) return null;
    return `${report.created.length} création(s), ${report.updated.length} mise(s) à jour, ${report.errors.length} erreur(s)`;
  }, [report]);
  return (
    <section className="io">
      <h1>Import et export</h1>
      <h2>Exporter</h2>
      <ul>
        <li><a href="/api/admin/export/corpus.json">Corpus complet (JSON, avec brouillons et notes privées)</a></li>
        <li><a href="/api/admin/export/places.geojson">Lieux complets (GeoJSON, compatible QGIS)</a></li>
        <li><a href="/api/atlas" download="chronosentinel-public.json">Corpus public (JSON, tel que diffusé)</a></li>
        <li><a href="/api/atlas/places.geojson">Lieux publics (GeoJSON)</a></li>
      </ul>
      <h2>Importer</h2>
      <p className="muted small">
        JSON au format « chronosentinel-corpus » ou FeatureCollection GeoJSON (WGS84). Chaque import est d’abord simulé et validé
        (schéma et références) ; rien n’est écrit avant confirmation. Les lieux créés par GeoJSON sont des brouillons.
      </p>
      <input
        type="file"
        accept=".json,.geojson,application/json,application/geo+json"
        aria-label="Fichier à importer"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          setReport(null);
          if (!f) return;
          try {
            const data = JSON.parse(await f.text());
            const format = data?.type === 'FeatureCollection' ? 'geojson' : 'corpus';
            setPayload({ format, data, name: f.name });
            setReport(await api.import({ format, mode, dryRun: true, data }));
          } catch (x) {
            onError(errorText(x));
          }
        }}
      />
      {payload?.format === 'corpus' && (
        <fieldset>
          <legend>Mode</legend>
          <label><input type="radio" checked={mode === 'merge'} onChange={() => setMode('merge')} /> Fusionner (ajoute ou remplace par identifiant)</label>
          <label><input type="radio" checked={mode === 'replace'} onChange={() => setMode('replace')} /> Remplacer tout le corpus</label>
        </fieldset>
      )}
      {report && payload && (
        <div className={`report ${report.valid ? 'ok' : 'ko'}`}>
          <p><strong>{payload.name}</strong> ({payload.format}) — simulation : {summary}. {report.valid ? 'Import valide.' : 'Import refusé.'}</p>
          {[...report.errors, ...(report.schemaIssues ?? []).map((i) => `${i.path.join('.')} : ${i.message}`), ...(report.issues ?? []).map((i) => `${i.level} ${i.entity} : ${i.message}`)].slice(0, 40).map((t, i) => (
            <p key={i} className="small">{t}</p>
          ))}
          <button
            className="primary"
            disabled={!report.valid}
            onClick={async () => {
              try {
                const r = await api.import({ format: payload.format, mode, dryRun: false, data: payload.data });
                setReport(null);
                setPayload(null);
                onDone(`Import appliqué : ${r.created.length} création(s), ${r.updated.length} mise(s) à jour.`);
              } catch (x) {
                onError(errorText(x));
              }
            }}
          >
            Appliquer l’import
          </button>
        </div>
      )}
    </section>
  );
}
