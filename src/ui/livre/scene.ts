/**
 * Scène du livre : un registre relié posé sur un plan de la commune, éclairé par une fenêtre.
 * Chargée à la demande (three.js pèse plus que le reste de l'accueil). Rien n'est redessiné au repos :
 * une image n'est calculée que pendant un mouvement, un survol ou un redimensionnement.
 */
import {
  AmbientLight, BackSide, Color, DirectionalLight, DoubleSide, Fog, Group, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, NoColorSpace, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster,
  RepeatWrapping, Scene, SphereGeometry, SpotLight, SRGBColorSpace, Texture, TextureLoader, ACESFilmicToneMapping, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DemiBloc, Feuille, T, gammaDe } from './feuillets';
import { Atelier, preparer, type Cote, type Page, type Zone } from './pages';
import type { Planche } from './planches';
import modeleUrl from './assets/livre.glb?url';
import couvertureUrl from './assets/couverture.webp';
import couvertureNormaleUrl from './assets/couverture-normale.webp';
import couvertureOrmUrl from './assets/couverture-orm.webp';
import dosUrl from './assets/dos.webp';
import fenetreUrl from './assets/fenetre.webp';
import papierUrl from './assets/papier.webp';
import papierNormaleUrl from './assets/papier-normale.webp';
import planUrl from './assets/plan.webp';
import trancheUrl from './assets/tranche.webp';
import trancheNormaleUrl from './assets/tranche-normale.webp';

export type Phase = 'ferme' | 'mouvement' | 'ouvert';
export interface Reactions {
  /** Phase du livre, double page (0 : table des époques) et page regardée sur un écran étroit. */
  etat(e: { phase: Phase; planche: number; cote: Cote }): void;
  suivre(href: string): void;
  panne(): void;
}

const PI = Math.PI;
const FOND = 0x0e100d; // --c-charcoal-0
const SOLEIL = new Vector3(-2.5, 3.5, -1.5);
const borne = (t: number) => Math.min(1, Math.max(0, t));
const doux = (t: number) => { const x = borne(t); return x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2; };
const sinus = (t: number) => (1 - Math.cos(PI * borne(t))) / 2;
const rebond = (t: number) => { const x = borne(t) - 1; return 1 + 2.3 * x * x * x + 1.3 * x * x; };

/** Durée de l'ouverture (s). Chaque élément suit sa propre fenêtre de temps ; la fermeture remonte la même courbe. */
const OUVERTURE = 3.95;
const FEUILLETS = 5;

interface Tour { de: number; vers: number; t: number; pret: boolean }

export async function creerScene(hote: HTMLElement, planches: Planche[], reactions: Reactions, options: { leger: boolean; fixe: boolean }): Promise<LivreScene> {
  const tex = new TextureLoader();
  const [binaire, , ...textures] = await Promise.all([
    fetch(modeleUrl).then((r) => { if (!r.ok) throw new Error('livre.glb'); return r.arrayBuffer(); }),
    preparer(),
    ...[couvertureUrl, couvertureNormaleUrl, couvertureOrmUrl, dosUrl, planUrl, fenetreUrl, papierUrl, papierNormaleUrl, trancheUrl, trancheNormaleUrl].map((u) => tex.loadAsync(u)),
  ]);
  const { scene } = await new GLTFLoader().parseAsync(binaire, '');
  return new LivreScene(hote, scene, textures, new Atelier(planches, options.leger ? 1 : 1.4, 8), reactions, options);
}

export class LivreScene {
  private rendu: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(27, 1, 0.1, 30);
  private lampe: SpotLight;
  private ciel = new DirectionalLight(0xe6e4dc, 0.5);
  private avant: Object3D;
  private dos: Object3D;
  private fermoirs: Group[];
  private bg = new DemiBloc(true);
  private bd = new DemiBloc(false);
  private feuilles: { f: Feuille; recto: Mesh; verso: Mesh }[] = [];
  private pd: { f: Feuille; m: Mesh };
  private pg: { f: Feuille; m: Mesh };
  private vol: { f: Feuille; recto: Mesh; verso: Mesh };
  private mat: Record<'gauche' | 'droite' | 'recto' | 'verso' | 'vierge' | 'viergeV', MeshStandardMaterial>;
  private rayon = new Raycaster();
  private observateur: ResizeObserver;
  private visible: IntersectionObserver;
  private aVue = true;
  private demande = 0;
  private dernier = 0;
  private lent = 0;
  /** Définition au repos, et part conservée pendant un mouvement sur une machine lente. */
  private finesse: number;
  private allege = 1;

  private temps = 0;
  private sens = 0;
  private planche = 0;
  private tour: Tour | null = null;
  /** Geste reçu pendant un tour de page : la page finit plus vite, puis il est exécuté. */
  private suite: (() => void) | null = null;
  private cote: Cote = 'd';
  private regard = 1; // position latérale sur écran étroit : 0 à gauche, 1 à droite
  private souris = new Vector2();
  private lisse = new Vector2();
  private doigt: { x: number; y: number } | null = null;
  private fini = false;

  constructor(private hote: HTMLElement, modele: Object3D, textures: Texture[], private atelier: Atelier, private reactions: Reactions, private options: { leger: boolean; fixe: boolean }) {
    const [couverture, couvertureN, couvertureO, dosT, plan, fenetre, papier, papierN, tranche, trancheN] = textures;
    for (const t of [couverture, dosT, plan, fenetre, papier, tranche]) t.colorSpace = SRGBColorSpace;
    for (const t of [couvertureN, couvertureO, papierN, trancheN]) t.colorSpace = NoColorSpace;
    for (const t of [couverture, couvertureN, couvertureO, dosT]) t.flipY = false;
    for (const t of [tranche, trancheN]) t.wrapS = t.wrapT = RepeatWrapping;
    for (const t of textures) t.anisotropy = 8;

    const r = this.rendu = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
    r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap;
    this.finesse = Math.min(devicePixelRatio, options.leger ? 2 : 1.75);
    r.setPixelRatio(this.finesse);
    const s = this.scene;
    s.background = new Color(FOND);
    s.fog = new Fog(FOND, 4, 9);
    this.ambiance();

    /* Matières */
    const laiton = new MeshStandardMaterial({ color: 0xb98d4c, metalness: 0.95, roughness: 0.36 });
    const garde = new MeshStandardMaterial({ color: 0xcdbf9f, roughness: 0.95, side: DoubleSide });
    const matieres: Record<string, MeshStandardMaterial> = {
      laiton, garde,
      plat_avant: new MeshStandardMaterial({ map: couverture, normalMap: couvertureN, roughnessMap: couvertureO, metalnessMap: couvertureO, metalness: 1, roughness: 1, normalScale: new Vector2(0.9, 0.9) }),
      dos: new MeshStandardMaterial({ map: dosT, roughness: 0.62, side: DoubleSide }),
      fil_bordeaux: new MeshStandardMaterial({ color: 0x24483a, roughness: 0.85 }),
      fil_ecru: new MeshStandardMaterial({ color: 0xc9b88e, roughness: 0.85 }),
      ebene: new MeshStandardMaterial({ color: 0x1c1410, roughness: 0.32 }),
      verre: new MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.04, clearcoat: 1 }),
    };
    modele.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const nom = (o.material as MeshStandardMaterial).name;
      o.material = matieres[nom] ?? garde;
      o.castShadow = nom !== 'verre'; o.receiveShadow = true;
    });
    const n = (x: string) => modele.getObjectByName(x)!;
    // Le plat arrière partage le maillage de la couverture ; sa dorure ne se voit jamais.
    this.avant = n('plat_avant'); this.dos = n('dos');
    n('loupe').position.set(1.62, -0.024, 0.42);
    this.fermoirs = ['fermoir_haut', 'fermoir_bas'].map((nom) => {
      const f = n(nom), pivot = new Group();
      pivot.position.set(1.073, 0.036, f.position.z);
      f.parent!.add(pivot); pivot.attach(f);
      return pivot;
    });
    s.add(modele);

    /* Table et plan de la commune */
    const table = new Mesh(new PlaneGeometry(16, 12), new MeshStandardMaterial({ color: 0x33291f, roughness: 0.78 }));
    table.rotation.x = -PI / 2; table.position.y = -0.05; table.receiveShadow = true;
    const feuille = new Mesh(new PlaneGeometry(3.9, 3.065), new MeshStandardMaterial({ map: plan, roughness: 0.95 }));
    feuille.rotation.set(-PI / 2, 0, -0.13); feuille.position.set(0.62, -0.043, -0.12); feuille.receiveShadow = true;
    s.add(table, feuille);

    /* Pages. Le verso d'une feuille vierge se lit en miroir, comme le papier des pages de gauche. */
    const miroir = papier.clone(); miroir.wrapS = RepeatWrapping; miroir.repeat.x = -1; miroir.offset.x = 1;
    const page = (map: Texture) => new MeshStandardMaterial({ map, normalMap: papierN, normalScale: new Vector2(0.35, 0.35), roughness: 0.94, shadowSide: DoubleSide });
    this.mat = { gauche: page(miroir), droite: page(papier), recto: page(papier), verso: page(miroir), vierge: page(papier), viergeV: page(miroir) };
    const bloc = new MeshStandardMaterial({ map: tranche, normalMap: trancheN, roughness: 0.95, side: DoubleSide });
    const poser = (g: Mesh['geometry'], m: MeshStandardMaterial, ombre = true) => { const o = new Mesh(g, m); o.castShadow = ombre; o.receiveShadow = true; o.frustumCulled = false; s.add(o); return o; };
    poser(this.bd.geometrie, bloc); poser(this.bg.geometrie, bloc); poser(this.bg.garde, this.mat.vierge);
    const fd = new Feuille(), fg = new Feuille(), fv = new Feuille();
    this.pd = { f: fd, m: poser(fd.recto, this.mat.droite) };
    this.pg = { f: fg, m: poser(fg.verso, this.mat.gauche) };
    this.vol = { f: fv, recto: poser(fv.recto, this.mat.recto), verso: poser(fv.verso, this.mat.verso, false) };
    for (let i = 0; i < FEUILLETS; i++) {
      const f = new Feuille();
      this.feuilles.push({ f, recto: poser(f.recto, this.mat.vierge), verso: poser(f.verso, i === FEUILLETS - 1 ? this.mat.gauche : this.mat.viergeV, false) });
    }

    /* Lumière : le soleil traverse une fenêtre à petits carreaux. */
    const l = this.lampe = new SpotLight(0xffe2b8, 260, 0, 0.42, 0.5, 2);
    l.position.copy(SOLEIL); l.target.position.set(0.55, 0, 0); l.map = fenetre;
    l.castShadow = true; l.shadow.mapSize.setScalar(options.leger ? 1024 : 2048);
    l.shadow.bias = -0.0003; l.shadow.normalBias = 0.012; l.shadow.radius = 4; l.shadow.camera.near = 1.5; l.shadow.camera.far = 8;
    this.ciel.position.set(1.4, 4, 2.4);
    s.add(l, l.target, this.ciel, new AmbientLight(0xfff0dc, 0.35));

    const toile = r.domElement;
    toile.setAttribute('aria-hidden', 'true');
    hote.append(toile);
    toile.addEventListener('webglcontextlost', this.perdu);
    toile.addEventListener('click', this.clic);
    toile.addEventListener('pointerdown', this.appui);
    toile.addEventListener('pointerup', this.relache);
    toile.addEventListener('pointerleave', this.sortie);
    addEventListener('pointermove', this.bouge, { passive: true });
    this.observateur = new ResizeObserver(this.dimensionner);
    this.observateur.observe(hote);
    this.visible = new IntersectionObserver(([x]) => { this.aVue = x.isIntersecting; if (this.aVue) this.animer(); });
    this.visible.observe(hote);
    this.garnir();
    this.poserLivre();
    this.dimensionner();
  }

  /** Reflets : trois panneaux lumineux suffisent au laiton et à la dorure. */
  private ambiance() {
    const s = new Scene();
    s.add(new Mesh(new SphereGeometry(12, 16, 12), new MeshBasicMaterial({ color: 0x14130f, side: BackSide })));
    for (const [x, y, z, l, h, c, i] of [[-4, 4, -2, 3, 3, 0xffd9a8, 9], [5, 3, 1, 4, 3, 0xa9bfd8, 2.2], [0, 3, 6, 7, 2, 0xffe3bd, 1.4]]) {
      const p = new Mesh(new PlaneGeometry(l, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(i), side: DoubleSide }));
      p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p);
    }
    const g = new PMREMGenerator(this.rendu);
    this.scene.environment = g.fromScene(s, 0.03).texture;
    this.scene.environmentIntensity = 0.55;
    g.dispose();
  }

  /* ------------------------------------------------------------ Commandes */

  get phase(): Phase { return this.sens !== 0 ? 'mouvement' : this.temps > 0 ? 'ouvert' : 'ferme'; }
  private get etroit() { return this.camera.aspect < 0.95; }
  private annoncer() { this.reactions.etat({ phase: this.phase, planche: this.tour?.vers ?? this.planche, cote: this.cote }); }

  ouvrir() {
    if (this.temps > 0 || this.sens) return;
    this.planche = 0; this.cote = 'd'; this.regard = 1;
    this.garnir();
    this.sens = 1;
    if (this.options.fixe) this.temps = OUVERTURE;
    this.annoncer(); this.animer();
  }

  fermer() {
    if (this.tour) { this.suite = () => this.fermer(); return; }
    if (this.phase !== 'ouvert') return;
    this.designer(null);
    this.sens = -1;
    if (this.options.fixe) this.temps = 0;
    this.annoncer(); this.animer();
  }

  /** Tourne vers la double page k ; sur écran étroit, `arrivee` choisit la page montrée d'abord. */
  aller(k: number, arrivee: Cote = 'g') {
    if (this.tour) { this.suite = () => this.aller(k, arrivee); return; }
    if (this.phase !== 'ouvert' || k < 0 || k >= this.atelier.nombre) return;
    this.cote = arrivee;
    if (k === this.planche) { this.annoncer(); this.animer(); return; }
    this.designer(null);
    const tour: Tour = this.tour = { de: this.planche, vers: k, t: 0, pret: false };
    this.garnir(); this.annoncer(); this.animer();
    // La feuille ne se lève qu'une fois les pages d'arrivée peintes (au plus une demi-seconde d'attente).
    Promise.race([Promise.all([this.atelier.page(k, 'g').prete, this.atelier.page(k, 'd').prete]), new Promise((f) => setTimeout(f, 500))])
      .then(() => { tour.pret = true; if (this.options.fixe) tour.t = 1; this.animer(); });
  }

  /** Page suivante ou précédente. Sur écran étroit, on lit une page à la fois : on se déplace d'abord, puis on tourne. */
  pas(s: -1 | 1) {
    if (this.tour) { this.suite = () => this.pas(s); return; }
    const cote: Cote = s > 0 ? 'd' : 'g';
    if (this.etroit && this.cote !== cote) { this.cote = cote; this.annoncer(); this.animer(); return; }
    this.aller(this.planche + s, s > 0 ? 'g' : 'd');
  }

  detruire() {
    this.fini = true;
    cancelAnimationFrame(this.demande);
    removeEventListener('pointermove', this.bouge);
    this.observateur.disconnect(); this.visible.disconnect();
    this.atelier.liberer();
    this.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      const m = o.material as MeshStandardMaterial;
      for (const t of [m.map, m.normalMap, m.roughnessMap]) t?.dispose();
      m.dispose();
    });
    this.scene.environment?.dispose();
    this.rendu.domElement.style.cursor = '';
    this.rendu.dispose();
    this.rendu.domElement.remove();
  }

  /* ---------------------------------------------------------------- Pages */

  /** Pendant un tour, la feuille volante porte le recto quitté et le verso découvert. */
  private garnir() {
    const mettre = (m: MeshStandardMaterial, p: Page) => { m.map = p.texture; p.prete.then(() => this.animer()); };
    const { mat, atelier, tour } = this;
    if (tour) {
      const [a, b] = tour.vers > tour.de ? [tour.de, tour.vers] : [tour.vers, tour.de];
      mettre(mat.recto, atelier.page(a, 'd')); mettre(mat.verso, atelier.page(b, 'g'));
      mettre(mat.gauche, atelier.page(a, 'g')); mettre(mat.droite, atelier.page(b, 'd'));
      return;
    }
    mettre(mat.gauche, atelier.page(this.planche, 'g')); mettre(mat.droite, atelier.page(this.planche, 'd'));
    // Les pages voisines sont composées pendant la lecture, une fois le livre ouvert.
    if (this.temps > 0) {
      const k = this.planche;
      setTimeout(() => { if (!this.fini && this.planche === k) for (const v of [k + 1, k - 1]) if (v >= 0 && v < atelier.nombre) { atelier.page(v, 'g'); atelier.page(v, 'd'); } }, 400);
    }
  }

  private poserLivre() {
    const t = this.temps, plat = PI * doux((t - 0.5) / 2.5), bloc = PI * doux((t - 0.68) / 2.6), fermoir = t < 0.75 ? rebond(t / 0.75) : 1;
    const g = gammaDe(bloc), leve = t === 0 ? 0 : fermoir;
    this.avant.position.set(T * Math.cos(g), T * Math.sin(g), 0);
    this.avant.rotation.z = plat;
    this.dos.rotation.z = g - PI / 2;
    this.dos.scale.x = 1 - 0.5 * (bloc / PI);
    // Le fermoir s'écarte, puis se couche dans le prolongement du plat ouvert.
    this.fermoirs.forEach((f, i) => { f.rotation.z = leve * 0.95 + (plat / PI) * 0.62 + i * 0.03 * leve; });
    this.bg.poser(bloc); this.bd.poser(bloc);
    this.pd.f.poser(0, bloc); this.pg.f.poser(1, bloc);
    const u = this.feuilles.map((_, i) => sinus((t - 1.75 - i * 0.26) / 1.15));
    this.feuilles.forEach((x, i) => {
      const v = u[i] > 0 && u[i] < 1;
      x.recto.visible = x.verso.visible = v;
      if (v) x.f.poser(u[i], bloc, 0.0018 + (FEUILLETS - 1 - i) * 0.0006, 0.0018 + i * 0.0006, i * 1.9);
    });
    // Tant que les feuillets défilent, les deux piles montrent du papier vierge ; le dernier découvre la table.
    this.pd.m.material = u[FEUILLETS - 1] > 0 ? this.mat.droite : this.mat.vierge;
    this.pg.m.material = u[FEUILLETS - 1] < 1 ? this.mat.viergeV : this.mat.gauche;
    this.pd.m.visible = this.pg.m.visible = bloc > 0.02;
    const vole = this.tour !== null;
    this.vol.recto.visible = this.vol.verso.visible = vole;
    if (this.tour) this.vol.f.poser(this.tour.vers > this.tour.de ? sinus(this.tour.t) : 1 - sinus(this.tour.t), bloc, 0.0018, 0.0018, 2.4);
  }

  /* ---------------------------------------------------------------- Rendu */

  private dimensionner = () => {
    const { clientWidth: l, clientHeight: h } = this.hote;
    if (!l || !h) return;
    this.camera.aspect = l / h; this.camera.updateProjectionMatrix();
    this.rendu.setSize(l, h);
    this.dessiner();
  };

  private animer = () => {
    if (this.demande || this.fini || !this.aVue) return;
    this.dernier = 0;
    this.demande = requestAnimationFrame(this.image);
  };

  private image = (maintenant: number) => {
    this.demande = 0;
    if (this.fini) return;
    const ecart = this.dernier ? (maintenant - this.dernier) / 1000 : 1 / 60, dt = Math.min(0.05, ecart);
    this.dernier = maintenant;
    let bouge = false;
    if (this.sens) {
      this.temps = borne((this.temps + this.sens * dt * (this.sens < 0 ? 1.5 : 1)) / OUVERTURE) * OUVERTURE;
      if (this.temps === 0 || this.temps === OUVERTURE) {
        this.sens = 0;
        if (this.temps === 0) this.planche = 0;
        this.garnir(); this.annoncer();
      }
      bouge = true;
    }
    if (this.tour) {
      if (this.tour.pret) this.tour.t += (dt / 1.25) * (this.suite ? 2.4 : 1);
      if (this.tour.t >= 1) {
        this.planche = this.tour.vers; this.tour = null; this.garnir();
        const s = this.suite; this.suite = null; s?.();
      }
      bouge = true;
    }
    if (bouge) this.poserLivre();
    const but = this.cote === 'd' ? 1 : 0, k = 1 - Math.exp(-dt * 6);
    if (this.options.fixe || Math.abs(but - this.regard) < 0.002) this.regard = but; else { this.regard += (but - this.regard) * k; bouge = true; }
    if (!this.options.fixe && this.lisse.distanceTo(this.souris) > 0.004) { this.lisse.lerp(this.souris, 1 - Math.exp(-dt * 2.6)); bouge = true; }
    // Machine lente : le mouvement perd en définition plutôt qu'en fluidité ; l'image de repos reste nette.
    if (bouge && ecart > 0.032 && ++this.lent === 12) { this.lent = 0; this.allege = Math.max(0.45, this.allege * 0.75); }
    const finesse = this.finesse * (bouge ? this.allege : 1);
    if (Math.abs(this.rendu.getPixelRatio() - finesse) > 0.01) this.rendu.setPixelRatio(finesse);
    this.dessiner(this.phase === 'mouvement' || this.tour !== null || !bouge);
    if (bouge && this.aVue) this.demande = requestAnimationFrame(this.image);
  };

  private dessiner(ombres = true) {
    this.cadrer();
    this.rendu.shadowMap.autoUpdate = false;
    this.rendu.shadowMap.needsUpdate = ombres;
    const ouvert = doux((this.temps - 0.35) / 3.3);
    // Livre ouvert, la lumière s'étale et faiblit : le papier clair ne doit pas éblouir.
    this.lampe.intensity = 185 - 117 * ouvert;
    this.ciel.intensity = 0.5 + 0.75 * ouvert;
    this.lampe.angle = 0.42 + 0.14 * ouvert;
    this.rendu.render(this.scene, this.camera);
  }

  /** Caméra : livre clos décalé pour laisser la place au titre, puis livre ouvert vu de face. */
  private cadrer() {
    const cam = this.camera, a = cam.aspect, etroit = this.etroit, e = doux((this.temps - 0.35) / 3.3);
    const tv = Math.tan((cam.fov * PI) / 360), th = tv * a;
    const pose = (c: Vector3, dir: Vector3, l: number, h: number) => ({ c, p: c.clone().addScaledVector(dir.normalize(), Math.max(l / 2 / th, h / 2 / tv)) });
    const clos = pose(new Vector3(0.52, 0.12, 0), new Vector3(0.27, 0.72, 1), etroit ? 1.75 : 2.6, etroit ? 1.95 : 1.72);
    const dec = etroit ? new Vector3(0, -0.4, 0.14) : new Vector3(1, 0, -0.27).normalize().multiplyScalar(-0.54 * Math.min(1, a / 1.6));
    clos.c.add(dec); clos.p.add(dec);
    const x = etroit ? MathUtils.lerp(-0.62, 0.5, this.regard) : -0.12;
    const plat = pose(new Vector3(x, 0.06, etroit ? 0.12 : 0.07), new Vector3(0, 1, 0.36), etroit ? 1.1 : 2.5, etroit ? 1.95 : 2.08);
    const p = clos.p.lerp(plat.p, e), c = clos.c.lerp(plat.c, e);
    // Pendant l'ouverture, un léger recul garde la couverture dressée dans le cadre.
    const dresse = Math.sin(PI * e);
    p.addScaledVector(p.clone().sub(c).normalize(), dresse * (etroit ? 0.7 : 1.05)); c.y += dresse * 0.2; c.z -= dresse * 0.12;
    const amp = 1 - e * 0.8;
    p.x += this.lisse.x * 0.12 * amp; p.y -= this.lisse.y * 0.08 * amp;
    cam.position.copy(p); cam.lookAt(c);
    // Le brouillard suit la distance de cadrage, sinon le livre s'efface sur les écrans étroits.
    const f = this.scene.fog as Fog, d = p.distanceTo(c);
    f.near = d + 0.7; f.far = d + 4.6;
  }

  /* --------------------------------------------------------------- Gestes */

  private viser(ev: MouseEvent): { cote: Cote; n: number; zone: Zone } | 'livre' | null {
    const b = this.rendu.domElement.getBoundingClientRect();
    this.rayon.setFromCamera(new Vector2(((ev.clientX - b.left) / b.width) * 2 - 1, 1 - ((ev.clientY - b.top) / b.height) * 2), this.camera);
    if (this.phase === 'ferme') return this.rayon.intersectObjects([this.avant, this.dos], true).length ? 'livre' : null;
    if (this.phase !== 'ouvert' || this.tour) return null;
    const touche = this.rayon.intersectObjects([this.pd.m, this.pg.m])[0];
    if (!touche?.uv) return null;
    const cote: Cote = touche.object === this.pd.m ? 'd' : 'g', { x, y } = touche.uv;
    const zones = this.atelier.page(this.planche, cote).zones;
    const n = zones.findIndex((z) => x >= z.x && x <= z.x + z.w && 1 - y >= z.y && 1 - y <= z.y + z.h);
    return n < 0 ? null : { cote, n, zone: zones[n] };
  }

  private designer(v: { cote: Cote; n: number } | null) {
    for (const c of ['g', 'd'] as const) this.atelier.page(this.planche, c).designer(v?.cote === c ? v.n : -1);
  }

  private bouge = (ev: PointerEvent) => {
    if (ev.pointerType !== 'mouse' || !this.aVue) return;
    this.souris.set((ev.clientX / innerWidth) * 2 - 1, (ev.clientY / innerHeight) * 2 - 1);
    const v = ev.target === this.rendu.domElement ? this.viser(ev) : null;
    this.rendu.domElement.style.cursor = v ? 'pointer' : '';
    if (this.phase === 'ouvert' && !this.tour) this.designer(v === 'livre' ? null : v);
    this.animer();
  };
  private sortie = () => { if (this.phase === 'ouvert' && !this.tour) { this.designer(null); this.animer(); } };
  private appui = (ev: PointerEvent) => { this.doigt = { x: ev.clientX, y: ev.clientY }; };
  private relache = (ev: PointerEvent) => {
    const d = this.doigt; this.doigt = null;
    if (!d || ev.pointerType === 'mouse' || this.phase !== 'ouvert') return;
    const dx = ev.clientX - d.x;
    // Balayage horizontal pour tourner la page au doigt.
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.6 * Math.abs(ev.clientY - d.y)) this.pas(dx < 0 ? 1 : -1);
  };
  private clic = (ev: MouseEvent) => {
    const v = this.viser(ev);
    if (v === 'livre') this.ouvrir();
    else if (v?.zone.href) this.reactions.suivre(v.zone.href);
    else if (v?.zone.aller) this.aller(v.zone.aller);
  };
  private perdu = (ev: Event) => { ev.preventDefault(); this.reactions.panne(); };
}
