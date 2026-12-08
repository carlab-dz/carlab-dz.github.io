/* ==========================================================================
   CARLAB — Configurateur covering.
   1) Le client choisit son modèle dans le catalogue (assets/cars/cars.json, construit par work/site/build_cars.py),
      ou prend sa propre voiture en photo si elle n'y est pas.
   2) Il choisit la finition puis la couleur (nuancier de films) : la photo est repeinte (covering-photo.js).
   Couleurs : COLORS. Finitions : FIN.
   ========================================================================== */
import { createPhotoEngine } from './covering-photo.js?v=20261208d';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

export const COLORS = {
  noir: ['Noir', '#0c0d0f'], anthracite: ['Anthracite', '#34383b'], nardo: ['Gris Nardo', '#7d8387'], ciment: ['Gris ciment', '#9b9d97'],
  argent: ['Argent', '#c4c7c9'], blanc: ['Blanc', '#eeede8'], sable: ['Sable', '#b9a283'], or: ['Or Carlab', '#C68C2A'],
  bleunuit: ['Bleu nuit', '#15254a'], bleu: ['Bleu électrique', '#1f55c8'], vert: ['Vert anglais', '#123b2e'], olive: ['Vert olive', '#5e6a45'],
  rouge: ['Rouge', '#b0141c'], bordeaux: ['Bordeaux', '#5a1420'], orange: ['Orange', '#d8601e'], violet: ['Violet', '#4d2c70']
};
const FIN = {
  brillant: { label: 'Brillant', form: 'Brillant' },
  satine: { label: 'Satiné', form: 'Satiné' },
  mat: { label: 'Mat', form: 'Mat' },
  metal: { label: 'Métallisé', form: 'Brillant' }
};

const root = $('#covering-3d');
const stage = $('#c3dStage');
const state = { mode: 'cat', car: null, brand: 'Toutes', q: '', color: 'nardo', fin: 'satine', tool: 'add', model: '' };
let CARS = [], photo = null, busy = null, reqId = 0;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = window.matchMedia('(max-width: 980px)').matches;
const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/* ---------- commandes segmentées : la pastille glisse sous le choix (comme iOS) ---------- */
function moveThumb(seg) {
  const on = $('.is-on', seg), th = $('.seg-thumb', seg);
  if (!on || !th || !on.offsetWidth) return;
  th.style.width = on.offsetWidth + 'px';
  th.style.transform = 'translateX(' + on.offsetLeft + 'px)';
}
const thumbs = () => $$('.seg', root).forEach(moveThumb);

/* ---------- nuancier : échantillons de film (rendu selon la finition) ---------- */
function buildSwatches() {
  const box = $('#c3dChips'); if (!box) return;
  box.innerHTML = Object.entries(COLORS).map(([k, [name, hex]]) =>
    `<button class="fs" type="button" role="radio" data-cov="${k}" style="--c:${hex}" aria-label="${name}"><span class="fs-card"><span class="fs-chip"></span><span class="fs-peel"></span></span><span class="fs-name">${name}</span></button>`).join('');
}

/* ---------- catalogue ---------- */
function buildBrands() {
  const box = $('#c3dBrands'); if (!box) return;
  // par défaut : les voitures de luxe (tier « lux ») ; les modèles courants (tier « std ») seulement en recherche ou via « Autres modèles »
  const lux = Array.from(new Set(CARS.filter((c) => c.tier !== 'std').map((c) => c.brand))).sort((a, b) => a.localeCompare(b, 'fr'));
  const brands = ['Toutes', ...lux, 'Autres'];
  const label = { Toutes: 'Sélection', Autres: 'Autres modèles' };
  box.innerHTML = brands.map((b) => `<button type="button" class="c3d-brand${b === state.brand ? ' is-on' : ''}" data-brand="${b}">${label[b] || b}</button>`).join('');
}
function buildCars() {
  const box = $('#c3dCars'); if (!box) return;
  box.innerHTML = CARS.map((c) => `<button class="car" type="button" role="radio" data-car="${c.key}" aria-label="${c.brand} ${c.model}">
      <span class="car-img"><img src="assets/cars/${c.key}-s.webp?v=20261206" alt="" width="800" height="560" loading="lazy" decoding="async"></span>
      <span class="car-t"><small>${c.brand}</small>${c.model}</span></button>`).join('');
  filterCars();
}
function filterCars() {
  const q = norm(state.q); let n = 0;
  $$('.car', root).forEach((el) => {
    const c = CARS.find((x) => x.key === el.dataset.car);
    const hay = norm(c.brand + ' ' + c.model + ' ' + c.kind + ' ' + (c.alias || ''));
    const ok = q ? q.split(' ').every((w) => hay.includes(w)) // la recherche trouve tout le catalogue
      : state.brand === 'Toutes' ? c.tier !== 'std'
      : state.brand === 'Autres' ? c.tier === 'std'
      : c.brand === state.brand;
    el.hidden = !ok; if (ok) n++;
  });
  const e = $('#c3dEmpty'); if (e) e.hidden = n > 0;
  $$('.c3d-brand', root).forEach((b) => b.classList.toggle('is-on', b.dataset.brand === state.brand));
}

/* ---------- interface ---------- */
const curCar = () => CARS.find((c) => c.key === state.car);
function carName() {
  if (state.mode === 'own') return state.model || 'Votre voiture';
  const c = curCar(); return c ? c.brand + ' ' + c.model : 'Votre voiture';
}
function syncUI() {
  const [name, hex] = COLORS[state.color], fin = FIN[state.fin], c = curCar();
  root.classList.toggle('mode-cat', state.mode === 'cat');
  root.classList.toggle('mode-own', state.mode === 'own');
  $$('[data-cov]').forEach((b) => { const on = b.dataset.cov === state.color; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
  $$('[data-car]', root).forEach((b) => { const on = state.mode === 'cat' && b.dataset.car === state.car; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
  $$('[data-fin]', root).forEach((b) => { const on = b.dataset.fin === state.fin; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
  $$('[data-tool]', root).forEach((b) => b.classList.toggle('is-on', b.dataset.tool === state.tool));
  const own = $('[data-src="own"]', root); if (own) own.classList.toggle('is-on', state.mode === 'own');
  const sw = $('#c3dChips'); if (sw) sw.dataset.fin = state.fin;
  const panel = $('.c3d-panel', root); if (panel) panel.style.setProperty('--cur', hex);
  $$('.cov-name b').forEach((b) => { b.textContent = name; });
  const set = (id, t) => { const el = $(id); if (el && el.textContent !== t) { el.textContent = t; el.classList.remove('is-new'); void el.offsetWidth; el.classList.add('is-new'); } };
  set('#c3dName', name);
  set('#c3dBrand', state.mode === 'own' ? 'Votre photo' : (c ? c.brand : ''));
  set('#c3dCarName', state.mode === 'own' ? (state.model || 'Votre voiture') : (c ? c.model : ''));
  set('#c3dSpec', name + ' · ' + fin.label);
  set('#c3dSum', carName() + ' · ' + name + ' ' + fin.label.toLowerCase());
  const cr = $('#c3dCredit');
  if (cr) {
    if (state.mode === 'own' || !c) cr.textContent = 'Rendu indicatif : la teinte se valide sur échantillon, à l\'atelier. Votre photo reste sur votre appareil, elle n\'est envoyée nulle part.';
    else cr.textContent = 'Rendu 3D indicatif : la teinte se valide sur échantillon, à l\'atelier.';
  }
  thumbs();
  repaint();
}

// repeindre la voiture : le choix (échantillon entouré) s'affiche d'abord, puis la voiture change.
// Plusieurs touches rapides = un seul calcul, avec le dernier choix.
let paintT = 0;
function repaint() {
  if (!photo || !photo.ready() || paintT) return;
  paintT = setTimeout(() => {
    paintT = 0;
    if (photo && photo.ready()) fade(() => photo.set({ color: COLORS[state.color][1], fin: state.fin }));
  }, 24);
}

// fondu doux entre l'ancienne et la nouvelle image
function fade(fn) {
  const v = $('#phCanvas'), f = $('#phFade');
  if (!v || !f || reduce || !v.width) { fn(); return; }
  const fx = f.getContext('2d');
  if (f.width !== v.width || f.height !== v.height) { f.width = v.width; f.height = v.height; } else fx.clearRect(0, 0, f.width, f.height);
  fx.drawImage(v, 0, 0);
  f.style.transition = 'none'; f.style.opacity = '1';
  fn();
  requestAnimationFrame(() => { f.style.transition = 'opacity .42s ease'; f.style.opacity = '0'; });
}
function tip(text, show = true) {
  const t = $('#c3dTip'), x = $('#c3dTipText');
  if (x && text) x.textContent = text;
  if (t) t.classList.toggle('is-on', show);
}

/* ---------- photos ---------- */
const ensurePhoto = () => (photo || (photo = createPhotoEngine($('#phCanvas'))));
async function showCar(key) {
  const c = CARS.find((x) => x.key === key); if (!c) return;
  state.mode = 'cat'; state.car = key; tip('', false); syncUI();
  const ph = ensurePhoto(), id = ++reqId;
  root.classList.add('is-busy');
  // l'image actuelle reste affichée pendant le chargement, puis fondu vers la nouvelle voiture
  const v = $('#phCanvas'), f = $('#phFade');
  try {
    const snap = v && v.width && f ? (f.width = v.width, f.height = v.height, f.getContext('2d').drawImage(v, 0, 0), true) : false;
    ph.set({ color: COLORS[state.color][1], fin: state.fin });
    const asked = state.color + '|' + state.fin;
    const ver = '?v=20261206'; // voitures 3D studio (2026-12-06) : à changer à chaque reconstruction du catalogue
    await ph.loadPreset('assets/cars/' + key + '.webp' + ver, 'assets/cars/' + key + '-m.png' + ver, c.bbox, 'assets/cars/' + key + '-a.png' + ver);
    if (id !== reqId) return;
    // couleur ou finition touchée pendant le chargement : on l'applique maintenant (sinon la voiture garde l'ancienne teinte)
    if (state.color + '|' + state.fin !== asked) ph.set({ color: COLORS[state.color][1], fin: state.fin });
    if (snap && !reduce) { f.style.transition = 'none'; f.style.opacity = '1'; requestAnimationFrame(() => { f.style.transition = 'opacity .5s ease'; f.style.opacity = '0'; }); }
  } catch (e) { console.error(e); }
  if (id === reqId) { root.classList.remove('is-busy'); root.classList.add('is-ready'); }
}
async function showOwn(file) {
  state.mode = 'own'; syncUI();
  const ph = ensurePhoto(); ++reqId;
  root.classList.add('is-busy');
  try {
    await ph.load(file);
    ph.tolerance(+($('#c3dTol')?.value || 16));
    ph.set({ color: COLORS[state.color][1], fin: state.fin });
    // la carrosserie est trouvée toute seule : choisir une couleur ou une finition repeint la voiture tout de suite
    let found = false;
    fade(() => { found = ph.auto(); });
    if (found) {
      tip('Choisissez une couleur. Une partie oubliée ? Touchez-la', true);
      clearTimeout(bindPhotoTaps.t); bindPhotoTaps.t = setTimeout(() => tip('', false), 4200);
    } else tip('Touchez la carrosserie sur la photo', true);
  } catch (e) {
    console.error(e); tip('Cette photo ne s\'ouvre pas, essayez-en une autre', true);
  }
  root.classList.remove('is-busy'); root.classList.add('is-ready');
  scrollToStage();
}
function scrollToStage() {
  if (!small) return; // sur téléphone, la photo est collée en haut : on y remonte
  const y = $('.c3d', root).getBoundingClientRect().top + window.scrollY - 80;
  if (window.scrollY > y) window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
}

// photo du client : un tap (pas un glissement) choisit la carrosserie
function bindPhotoTaps() {
  const v = $('#phCanvas'); let d = null;
  v.addEventListener('pointerdown', (e) => { d = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  v.addEventListener('pointerup', (e) => {
    if (state.mode !== 'own' || !d || !photo || !photo.ready()) { d = null; return; }
    const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y), dt = performance.now() - d.t; d = null;
    if (moved > 10 || dt > 700) return;
    ripple(e.clientX, e.clientY);
    let ok = false;
    fade(() => { ok = photo.tap(e.clientX, e.clientY, state.tool === 'remove'); });
    if (ok) tip(state.tool === 'remove' ? 'Zone retirée' : 'Une partie oubliée ? Touchez-la aussi', true);
    else tip('Touchez bien la carrosserie, sur la photo', true);
    clearTimeout(bindPhotoTaps.t); bindPhotoTaps.t = setTimeout(() => tip('', false), 2600);
  });
}
function ripple(x, y) {
  const r = stage.getBoundingClientRect(), el = document.createElement('span');
  el.className = 'c3d-ripple'; el.style.left = (x - r.left) + 'px'; el.style.top = (y - r.top) + 'px';
  stage.appendChild(el); setTimeout(() => el.remove(), 700);
}

function bindUI() {
  document.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-cov]');
    if (chip) {
      state.color = chip.dataset.cov; syncUI();
      if (!chip.closest('#covering-3d')) { // depuis la carte « Covering » : on va voir la couleur sur une voiture
        const y = root.getBoundingClientRect().top + window.scrollY - 70;
        window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
        start();
      }
      return;
    }
    const car = e.target.closest('#covering-3d [data-car]'); if (car) { showCar(car.dataset.car); scrollToStage(); return; }
    const br = e.target.closest('#covering-3d [data-brand]'); if (br) { state.brand = br.dataset.brand; filterCars(); return; }
    const f = e.target.closest('#covering-3d [data-fin]'); if (f) { state.fin = f.dataset.fin; syncUI(); return; }
    const t = e.target.closest('#covering-3d [data-tool]'); if (t) { state.tool = t.dataset.tool; syncUI(); return; }
    const back = e.target.closest('#c3dBack'); if (back) { showCar(state.car || (CARS[0] && CARS[0].key)); return; }
  });
  $('#c3dSearch')?.addEventListener('input', (e) => { state.q = e.target.value; if (state.q && state.brand !== 'Toutes') state.brand = 'Toutes'; filterCars(); });
  $('#c3dFile')?.addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) showOwn(f); e.target.value = ''; });
  $('#c3dReset')?.addEventListener('click', () => { if (photo && state.mode === 'own') { fade(() => photo.reset()); tip('Touchez la carrosserie sur la photo', true); } });
  $('#c3dTol')?.addEventListener('input', (e) => { if (photo) photo.tolerance(+e.target.value); });
  $('#c3dModel')?.addEventListener('input', (e) => { state.model = e.target.value.trim(); syncUI(); });
  const cmp = $('#c3dCompare');
  if (cmp) {
    const on = (x) => { if (photo && photo.ready()) photo.compare(x); cmp.classList.toggle('is-on', x); };
    cmp.addEventListener('pointerdown', (e) => { e.preventDefault(); on(true); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => cmp.addEventListener(ev, () => on(false)));
    cmp.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') on(true); });
    cmp.addEventListener('keyup', () => on(false));
  }
  $('#c3dFull')?.addEventListener('click', () => {
    const el = $('.c3d', root);
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (el.requestFullscreen || el.webkitRequestFullscreen) (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    else el.classList.toggle('is-max');
  });
  $('#c3dCta')?.addEventListener('click', () => {
    const [name] = COLORS[state.color], fin = FIN[state.fin], c = curCar();
    const texts = { covering_couleur: name + (state.fin === 'metal' ? ' métallisé' : '') };
    const modele = state.mode === 'own' ? state.model : (c ? c.brand + ' ' + c.model : '');
    if (modele) texts.modele = modele;
    if (window.CarlabDevis) window.CarlabDevis.open('covering', { covering_finition: fin.form }, texts);
    else location.hash = '#devis';
  });
  bindPhotoTaps();
  new ResizeObserver(() => { if (photo) photo.redraw(); thumbs(); }).observe(stage);
  window.addEventListener('resize', thumbs);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(thumbs);
  document.addEventListener('fullscreenchange', () => { window.dispatchEvent(new Event('resize')); setTimeout(() => { thumbs(); if (photo) photo.redraw(); }, 60); });
}

/* ---------- démarrage : le catalogue se charge quand on approche de la section ---------- */
let started = null;
function start() {
  if (started) return started;
  started = fetch('assets/cars/cars.json?v=20261206').then((r) => r.json()).then((list) => {
    CARS = list; buildBrands(); buildCars();
    return showCar(state.car || (CARS[0] && CARS[0].key));
  }).catch((e) => { console.error(e); root.classList.add('is-error'); });
  return started;
}
if (root && stage) {
  buildSwatches(); bindUI(); syncUI();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '700px 0px' });
    io.observe(stage);
  } else start();
}
